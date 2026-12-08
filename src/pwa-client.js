// Arcane OS-pattern PWA Client Controller for Starbeard's Coloring
// Ported from arcane-os/browser-runtime/pwa.mjs + pwa-install.mjs:
// - Registers ./sw.js with updateViaCache: 'none'
// - Coordinates DBOPFS-backed `lastChecked` revalidation under navigator.locks (15-min cooldown, zero polling timers)
// - Requests persistent storage (`navigator.storage.persist()`) so Android/Chrome keeps all coloring pages across days offline
// - Reports live verified offline cache readiness (pages + total files) and non-disruptive update notifications

export function initPwaClient({ store, workerUrl = './sw.js', scope = './' } = {}) {
    const container = globalThis.navigator?.serviceWorker;
    const subscribers = new Set();
    const workers = new Map();
    const queriedWorkers = new WeakSet();
    const refreshedWorkers = new WeakSet();

    let registration = null;
    let activeCacheName = null;
    let state = {
        status: container ? 'registering' : 'unsupported',
        online: typeof navigator !== 'undefined' ? navigator.onLine !== false : true,
        persisted: Boolean(store?.persisted),
        updateAvailable: false,
        waitingWorker: false,
        checking: false,
        lastChecked: null,
        offlineStatus: null,
        error: null
    };

    function snapshot() {
        return {
            ...state,
            offlineStatus: state.offlineStatus ? { ...state.offlineStatus } : null
        };
    }

    function emit(patch = {}) {
        state = { ...state, ...patch };
        const snap = snapshot();
        for (const fn of subscribers) {
            try {
                fn(snap);
            } catch (err) {
                console.error('[Starbeard PWA] subscriber error:', err);
            }
        }
    }

    async function ensurePersistentStorage() {
        try {
            if (navigator.storage?.persisted) {
                let already = await navigator.storage.persisted();
                if (!already && navigator.storage?.persist) {
                    already = await navigator.storage.persist();
                }
                if (store) store.persisted = Boolean(already);
                emit({ persisted: Boolean(already) });
            }
        } catch {
            // Ignore restricted preview contexts
        }
    }

    function getActiveWorker() {
        return registration?.active ?? container?.controller ?? null;
    }

    function postWithReply(worker, payload, replyType, timeoutMs = 45000) {
        return new Promise((resolve, reject) => {
            const channel = new MessageChannel();
            const timer = setTimeout(() => {
                cleanup();
                reject(new Error(`PWA worker reply timed out for ${payload.type}`));
            }, timeoutMs);

            function cleanup() {
                clearTimeout(timer);
                channel.port1.onmessage = null;
                channel.port1.onmessageerror = null;
                channel.port1.close();
                channel.port2.close();
            }

            channel.port1.onmessage = (event) => {
                if (event.data?.type === replyType) {
                    cleanup();
                    resolve(event.data);
                }
            };
            channel.port1.onmessageerror = () => {
                cleanup();
                reject(new Error('Unreadable PWA worker reply.'));
            };
            channel.port1.start();
            try {
                worker.postMessage(payload, [channel.port2]);
            } catch (err) {
                cleanup();
                reject(err);
            }
        });
    }

    async function readCheckRecord(cacheName) {
        const db = store?.db;
        if (!db || !cacheName) return null;
        const key = `${encodeURIComponent(cacheName)}.json`;
        try {
            return await db.get('pwa', key, true);
        } catch {
            return null;
        }
    }

    async function writeCheckRecord(cacheName, lastChecked) {
        const db = store?.db;
        if (!db || !cacheName || !Number.isFinite(lastChecked)) return;
        const key = `${encodeURIComponent(cacheName)}.json`;
        try {
            await db.set('pwa', key, { lastChecked });
        } catch (err) {
            console.warn('[Starbeard PWA] Could not persist lastChecked to DBOPFS:', err);
        }
    }

    async function refreshOfflineStatus() {
        const worker = getActiveWorker();
        if (!worker || worker.state !== 'activated') {
            return state.offlineStatus;
        }
        try {
            const status = await postWithReply(worker, { type: 'arcane.pwa.status' }, 'arcane.pwa.status', 10000);
            if (!status.error) {
                activeCacheName = status.cacheName || activeCacheName;
                const stored = activeCacheName ? await readCheckRecord(activeCacheName) : null;
                const mergedLastChecked = Math.max(
                    Number.isFinite(status.lastChecked) ? status.lastChecked : 0,
                    Number.isFinite(stored?.lastChecked) ? stored.lastChecked : 0
                ) || null;
                emit({
                    offlineStatus: status,
                    lastChecked: mergedLastChecked
                });
                return status;
            }
        } catch {
            // Keep prior status if worker is busy
        }
        return state.offlineStatus;
    }

    async function runResourceRefresh(worker, cacheName, force = false) {
        if (!worker || worker.state !== 'activated') return null;
        const keyLock = `arcane-pwa-checks|${cacheName || 'default'}`;

        const task = async () => {
            emit({ checking: true, error: null });
            try {
                const record = await readCheckRecord(cacheName);
                const result = await postWithReply(
                    worker,
                    { type: 'arcane.pwa.refresh', lastChecked: record?.lastChecked ?? null, force },
                    'arcane.pwa.refreshed',
                    60000
                );
                if (!result.error && Number.isFinite(result.lastChecked) && result.lastChecked !== record?.lastChecked) {
                    await writeCheckRecord(cacheName, result.lastChecked);
                }
                const nextUpdate = Boolean(state.updateAvailable || (!result.error && result.updateAvailable === true));
                emit({
                    checking: false,
                    lastChecked: Number.isFinite(result.lastChecked) ? result.lastChecked : (record?.lastChecked ?? state.lastChecked),
                    updateAvailable: nextUpdate,
                    error: result.error || null
                });
                await refreshOfflineStatus();
                return result;
            } catch (err) {
                emit({ checking: false, error: err });
                return null;
            }
        };

        if (navigator.locks?.request) {
            return navigator.locks.request(keyLock, task);
        }
        return task();
    }

    function watchWorker(worker) {
        if (!worker || workers.has(worker)) return;
        workers.set(worker, worker.state);
        worker.addEventListener('statechange', () => {
            workers.set(worker, worker.state);
            syncRegistrationState();
        });
    }

    function syncRegistrationState() {
        if (!registration) return;
        watchWorker(registration.installing);
        watchWorker(registration.waiting);
        watchWorker(registration.active);
        watchWorker(container?.controller);

        const waitingWorker = Boolean(registration.waiting);
        const status = waitingWorker
            ? 'waiting'
            : registration.installing
                ? 'installing'
                : registration.active
                    ? 'active'
                    : 'registered';

        emit({
            status,
            waitingWorker,
            updateAvailable: state.updateAvailable || waitingWorker
        });

        const worker = getActiveWorker();
        if (worker?.state === 'activated') {
            if (!queriedWorkers.has(worker)) {
                queriedWorkers.add(worker);
                try {
                    worker.postMessage({ type: 'arcane.pwa.capabilities' });
                } catch (err) {
                    emit({ error: err });
                }
            }
            refreshOfflineStatus();
        }
    }

    function onWorkerMessage(event) {
        const data = event.data;
        if (!data || typeof data !== 'object') return;
        if (data.type === 'arcane.pwa.capabilities' && data.refresh === true && workers.has(event.source)) {
            activeCacheName = data.cacheName || activeCacheName;
            if (!refreshedWorkers.has(event.source)) {
                refreshedWorkers.add(event.source);
                runResourceRefresh(event.source, activeCacheName, false);
            }
        } else if (data.type === 'arcane.pwa.refreshed' && workers.has(event.source)) {
            if (!data.error && data.updateAvailable === true && !state.updateAvailable) {
                emit({ updateAvailable: true, lastChecked: data.lastChecked ?? state.lastChecked });
            }
        }
    }

    async function checkForUpdatesNow() {
        if (!registration) return { ok: false, reason: 'unregistered' };
        emit({ checking: true, error: null });
        try {
            await registration.update();
        } catch {
            // Offline or host unreachable; fall through to report cleanly
        }
        syncRegistrationState();
        if (registration.waiting) {
            emit({ checking: false, waitingWorker: true, updateAvailable: true });
            return { ok: true, updateAvailable: true };
        }
        const worker = getActiveWorker();
        if (worker?.state === 'activated') {
            const res = await runResourceRefresh(worker, activeCacheName, true);
            return {
                ok: Boolean(res && !res.error),
                updateAvailable: Boolean(state.updateAvailable || res?.updateAvailable),
                offline: !navigator.onLine
            };
        }
        emit({ checking: false });
        return { ok: false, offline: !navigator.onLine };
    }

    async function applyUpdate({ beforeReload } = {}) {
        try {
            if (typeof beforeReload === 'function') {
                await beforeReload();
            }
        } catch {
            // Do not block reload if save hook throws
        }
        if (registration?.waiting) {
            const waiting = registration.waiting;
            const reloaded = new Promise((resolve) => {
                container?.addEventListener('controllerchange', () => resolve(), { once: true });
                setTimeout(resolve, 1200);
            });
            try {
                waiting.postMessage({ type: 'arcane.pwa.applyWaiting' });
            } catch {
                // ignore
            }
            await reloaded;
        }
        globalThis.location.reload();
    }

    function subscribe(listener) {
        subscribers.add(listener);
        listener(snapshot());
        return () => subscribers.delete(listener);
    }

    window.addEventListener('online', () => {
        emit({ online: true });
        // Back online after days offline? Silently run the due conditional check!
        const worker = getActiveWorker();
        if (worker?.state === 'activated' && activeCacheName) {
            runResourceRefresh(worker, activeCacheName, false);
        }
    });
    window.addEventListener('offline', () => emit({ online: false }));

    const canRegister = Boolean(
        container && (location.protocol === 'https:' || location.hostname === '127.0.0.1' || location.hostname === 'localhost')
    );

    const ready = (async () => {
        await ensurePersistentStorage();
        if (!canRegister) {
            emit({ status: 'unsupported' });
            return null;
        }
        try {
            const url = new URL(workerUrl, document.baseURI);
            const scopeUrl = new URL(scope, url);
            registration = await container.register(url.href, {
                scope: scopeUrl.href,
                updateViaCache: 'none'
            });
            registration.addEventListener('updatefound', syncRegistrationState);
            container.addEventListener('controllerchange', syncRegistrationState);
            container.addEventListener('message', onWorkerMessage);
            syncRegistrationState();
            return registration;
        } catch (err) {
            emit({ status: 'error', error: err });
            return null;
        }
    })();

    return {
        get state() { return snapshot(); },
        ready,
        subscribe,
        refreshOfflineStatus,
        checkForUpdatesNow,
        applyUpdate
    };
}
