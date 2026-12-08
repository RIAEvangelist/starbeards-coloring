// Build script modeled directly on Arcane OS's PWA offline inventory & worker generator
// (arcane-os/src/pwa.mjs + arcane-os/src/pwa-worker.mjs).
// Generates `offline-manifest.json` and embeds the full inventory into `sw.js` so
// ALL registered coloring pages, Storybook Peek refs, Starling Academy UI art, DBOPFS, and app shell
// are precached up front and updated atomically via conditional If-Modified-Since checks.

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { COLORING_PAGES } from '../src/pages.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const APP_ID = 'starbeards-coloring';
const APP_VERSION = '1.0.0';
const SDK_VERSION = 'arcane-pwa-v1';

const INCLUDE_FILES = [
    'index.html',
    'privacy.html',
    'manifest.webmanifest',
    'offline-manifest.json',
    'styles/app.css',
    'src/app.js',
    'src/badges.js',
    'src/coloring-engine.js',
    'src/music-player.js',
    'src/pages.js',
    'src/palettes.js',
    'src/parent-hub.js',
    'src/pwa-client.js',
    'src/storage.js',
    'vendor/dbopfs/arcane/modules/DBOPFS.js',
    'vendor/dbopfs/arcane/modules/AppDataScope.js',
    'vendor/dbopfs/arcane/modules/DBOPFSWorker.js',
    'vendor/dbopfs/node_modules/strong-type/index.js'
];

const INCLUDE_DIRS = [
    'assets/icons',
    'assets/ui',
    'assets/badges',
    'assets/music'
];

function walkDirFiles(relDir) {
    const absDir = path.join(ROOT, relDir);
    if (!fs.existsSync(absDir)) return [];
    const entries = fs.readdirSync(absDir, { withFileTypes: true });
    const out = [];
    for (const entry of entries) {
        if (entry.isFile() && !entry.name.startsWith('.')) {
            out.push(`${relDir}/${entry.name}`);
        }
    }
    return out.sort();
}

function collectInventory() {
    const files = new Set();
    for (const rel of INCLUDE_FILES) {
        if (rel === 'offline-manifest.json' || fs.existsSync(path.join(ROOT, rel))) {
            files.add(rel);
        }
    }
    for (const dir of INCLUDE_DIRS) {
        for (const rel of walkDirFiles(dir)) {
            files.add(rel);
        }
    }

    // Derive coloring pages & Storybook Peek refs directly from COLORING_PAGES
    // so the offline cache page count always matches the "All N" shelf catalog 1-to-1.
    const registeredPages = new Set();
    const registeredRefs = new Set();
    for (const page of COLORING_PAGES) {
        for (const [field, bucket] of [['src', registeredPages], ['refSrc', registeredRefs]]) {
            const rel = String(page[field] || '').replace(/^\.\//, '');
            if (!rel) continue;
            const abs = path.join(ROOT, rel);
            if (!fs.existsSync(abs)) {
                throw new Error(`Registered page "${page.id}" is missing ${field} on disk: ${rel}`);
            }
            bucket.add(rel);
        }
    }
    for (const rel of Array.from(registeredPages).sort()) files.add(rel);
    for (const rel of Array.from(registeredRefs).sort()) files.add(rel);

    const unregisteredPages = walkDirFiles('assets/pages').filter((rel) => rel.endsWith('.png') && !registeredPages.has(rel));
    if (unregisteredPages.length > 0) {
        console.warn(`Warning: ${unregisteredPages.length} PNG(s) in assets/pages/ are not registered in src/pages.js and were excluded from the offline manifest: ${unregisteredPages.join(', ')}`);
    }

    return Array.from(files).map((f) => `./${f}`);
}

function computeContentRevision(assets) {
    const hash = crypto.createHash('sha256');
    hash.update(`${APP_ID}@${APP_VERSION}\n`);
    for (const asset of assets) {
        const rel = asset.replace(/^\.\//, '');
        if (rel === 'offline-manifest.json') continue;
        const abs = path.join(ROOT, rel);
        if (fs.existsSync(abs)) {
            hash.update(rel);
            hash.update('\0');
            hash.update(fs.readFileSync(abs));
            hash.update('\n');
        }
    }
    return hash.digest('hex').slice(0, 12);
}

// Faithful standalone port of Arcane OS's installPwaWorker (arcane-os/src/pwa-worker.mjs)
// with zero-disruption caching, full-inventory precaching, conditional If-Modified-Since
// revalidation, crash-safe .arcane-pwa/refresh-state update detection, and live offline status.
function installPwaWorker(manifest) {
    const scope = self.registration.scope;
    const scopeOrigin = new URL(scope).origin;
    const cachePrefix = `arcane-pwa|${JSON.stringify([manifest.appId, scope])}|`;
    const cacheName = `${cachePrefix}resources`;
    const manifestUrl = cacheUrl('offline-manifest.json');
    const refreshStateUrl = cacheUrl('.arcane-pwa/refresh-state');
    const installationAssets = [...new Set(manifest.assets.map(cacheUrl))];
    const resourceJobs = new Map();
    const pendingChecks = new Set();
    const refreshJobs = new Map();
    const ownedUrls = new Set();
    const navigationAliases = new Map();
    let currentManifest = manifest;
    let refreshTask = null;
    let previousCaches = null;
    let manifestRestored = false;
    let lastChecked = null;
    let refreshState = null;
    let priorUrls = null;
    let priorRevision = null;
    let changeSaved = null;
    let refreshStateWrite = Promise.resolve();

    function cacheUrl(value) {
        const url = new URL(value, scope);
        url.hash = '';
        return url.href;
    }

    function manifestResources(value) {
        if (!Array.isArray(value.assets) || !value.navigationAliases || typeof value.navigationAliases !== 'object') {
            throw new TypeError('The PWA offline inventory requires assets and navigationAliases.');
        }
        const assets = value.assets.map(cacheUrl);
        const aliases = Object.entries(value.navigationAliases).map(
            function navigationAlias([alias, asset]) {
                return [cacheUrl(alias), new URL(asset, scope).href];
            }
        );
        return { value, assets, aliases };
    }

    function useManifest({ value, assets, aliases }) {
        currentManifest = value;
        ownedUrls.clear();
        for (const asset of assets) {
            ownedUrls.add(asset);
        }
        navigationAliases.clear();
        for (const [alias, asset] of aliases) {
            navigationAliases.set(alias, asset);
        }
    }

    async function readManifest(response) {
        return manifestResources(await response.json());
    }

    function errorDetails(error) {
        if (!(error instanceof Error)) {
            return error;
        }
        const detail = { name: error.name, message: error.message, stack: error.stack };
        if ('cause' in error) detail.cause = errorDetails(error.cause);
        if ('errors' in error) detail.errors = Array.from(error.errors, errorDetails);
        if ('url' in error) detail.url = error.url;
        return detail;
    }

    async function reportFailure(error) {
        const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
        const message = { type: 'arcane.pwa.error', error: errorDetails(error) };
        for (const client of clients) {
            if (client.url.startsWith(scope)) {
                client.postMessage(message);
            }
        }
    }

    async function reportUpdate(result) {
        const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
        for (const client of clients) {
            if (client.url.startsWith(scope)) {
                client.postMessage({ type: 'arcane.pwa.refreshed', ...result });
            }
        }
    }

    async function reportFailureAndReject(error) {
        try {
            await reportFailure(error);
        } catch (reportError) {
            console.error('PWA failure could not be sent to application clients.', reportError, error);
        }
        throw error;
    }

    function resourceError(url, cause) {
        const error = new Error(`PWA resource could not be cached: ${url}`, { cause });
        error.url = url;
        return error;
    }

    async function findCachedResource(url) {
        const cache = await caches.open(cacheName);
        const response = await cache.match(url);
        if (response) {
            return { cache, response, current: true };
        }
        // Carry existing app resources forward without deleting older Arcane generations.
        previousCaches ??= caches.keys().then(
            function openPriorCaches(names) {
                return Promise.all(
                    names.reverse().filter(
                        function priorAppCache(name) {
                            return name.startsWith(cachePrefix) && name !== cacheName;
                        }
                    ).map(
                        function openPriorCache(name) {
                            return caches.open(name);
                        }
                    )
                );
            }
        );
        for (const previous of await previousCaches) {
            const retained = await previous.match(url);
            if (retained) {
                return { cache, response: retained, current: false };
            }
        }
        return { cache, response: null, current: true };
    }

    async function restoreManifest() {
        const cached = await findCachedResource(manifestUrl);
        if (cached.response) {
            const inventory = await readManifest(cached.response);
            if (['appVersion', 'sdkVersion', 'mode', 'revision'].every(
                function sameWorkerDeclaration(field) {
                    return inventory.value[field] === manifest[field];
                }
            )) {
                useManifest(inventory);
            }
        }
    }

    useManifest(manifestResources(manifest));
    const restored = restoreManifest().catch(
        async function reportManifestRestoreFailure(error) {
            try {
                await reportFailure(error);
            } catch (reportError) {
                console.error('PWA manifest restore failure could not be reported.', reportError, error);
            }
        }
    ).finally(
        function manifestRestoreComplete() {
            manifestRestored = true;
        }
    );

    async function fetchResource(request, url, validate) {
        const cached = await findCachedResource(url);
        if (cached.response && !validate) {
            return {
                response: cached.response,
                saved: cached.current ? Promise.resolve() : cached.cache.put(url, cached.response.clone()),
                checked: false,
                error: null
            };
        }
        try {
            const headers = new Headers(request.headers);
            const modified = cached.response?.headers.get('last-modified');
            headers.delete('if-none-match');
            if (modified) {
                headers.set('if-modified-since', modified);
            } else {
                headers.delete('if-modified-since');
            }
            // Conditional request owns validation; CacheStorage owns the durable offline body.
            const response = await fetch(new Request(request, { headers, cache: 'no-store' }));
            if (response.status === 304 && cached.response) {
                return {
                    response: cached.response,
                    saved: cached.current ? Promise.resolve() : cached.cache.put(url, cached.response.clone()),
                    checked: true,
                    error: null
                };
            }
            if (!response.ok) {
                throw new Error(`PWA resource returned HTTP ${response.status} ${response.statusText}: ${url}`);
            }
            let manifestRevisionChanged = false;
            if (url === manifestUrl) {
                const parsed = await readManifest(response.clone());
                if (priorRevision && parsed.value.revision && parsed.value.revision !== priorRevision) {
                    manifestRevisionChanged = true;
                }
            }
            const previousModified = Date.parse(cached.response?.headers.get('last-modified'));
            const nextModified = Date.parse(response.headers.get('last-modified'));
            const changed = manifestRevisionChanged
                || (Number.isFinite(previousModified) && Number.isFinite(nextModified)
                    && previousModified !== nextModified);
            if (validate && priorUrls && changed) {
                refreshState.previousModified ??= {};
                if (Number.isFinite(previousModified)) {
                    refreshState.previousModified[url] ??= previousModified;
                }
                if (manifestRevisionChanged) {
                    refreshState.changed = true;
                }
                await saveRefreshState();
            }
            return {
                response,
                saved: cached.cache.put(url, response.clone()),
                checked: true,
                modified: changed,
                error: null
            };
        } catch (cause) {
            const error = resourceError(url, cause);
            if (!cached.response) {
                throw error;
            }
            // Offline or network failure: retain complete existing offline copy!
            return { response: cached.response, saved: Promise.resolve(), checked: false, error };
        }
    }

    function resourceJob(request, url, validate = false) {
        if (resourceJobs.has(url)) {
            return resourceJobs.get(url);
        }
        const job = { result: fetchResource(request, url, validate), done: null, checked: false };
        resourceJobs.set(url, job);
        if (pendingChecks.has(url)) {
            refreshJobs.set(url, job);
        }
        job.done = job.result.then(
            async function finishResource(result) {
                job.checked = result.checked;
                try {
                    await result.saved;
                    if (!result.error && result.checked && priorUrls
                        && (result.modified || (url !== manifestUrl && !priorUrls.has(url)))) {
                        refreshState.changed = true;
                        changeSaved ??= saveRefreshState();
                        await changeSaved;
                    }
                    return result.error;
                } catch (cause) {
                    return resourceError(url, cause);
                }
            },
            function missingResource(error) {
                return error;
            }
        ).then(
            function releaseResource(error) {
                resourceJobs.delete(url);
                pendingChecks.delete(url);
                if (refreshJobs.get(url) === job) {
                    refreshJobs.set(url, {
                        result: Promise.resolve({ checked: job.checked }),
                        done: Promise.resolve(error)
                    });
                }
                return error;
            }
        );
        return job;
    }

    function resourceResponse(result) {
        return result.response.clone();
    }

    async function populateResources(urls, validate = false) {
        let nextAsset = 0;
        const failures = [];
        let allChecked = true;
        async function fetchAssets() {
            while (nextAsset < urls.length) {
                const url = urls[nextAsset++];
                let job = (validate ? refreshJobs.get(url) : null) ?? resourceJob(new Request(url), url, validate);
                let error = await job.done;
                if (validate && !error && !(await job.result).checked) {
                    job = resourceJob(new Request(url), url, true);
                    error = await job.done;
                }
                if (error) {
                    failures.push(error);
                }
                if (error || !(await job.result).checked) {
                    allChecked = false;
                }
            }
        }
        const workers = [];
        // Bounded 4-worker concurrency matches Arcane OS's gentle resource budget.
        for (let index = 0; index < Math.min(4, urls.length); index += 1) {
            workers.push(fetchAssets());
        }
        await Promise.all(workers);
        return { failures, allChecked };
    }

    async function populateCache() {
        await restored;
        // Conditionally revalidate cached assets (If-Modified-Since) when a new SW revision installs
        // so updated HTML/CSS/JS bundles are immediately refreshed while unchanged art returns 304.
        const { failures, allChecked } = await populateResources(installationAssets, true);
        if (failures.length > 0) {
            throw new AggregateError(failures, 'The PWA resource generation could not be installed.');
        }
        if (allChecked) {
            lastChecked = Date.now();
        }
    }

    function onInstall(event) {
        // Precache all registered coloring pages + refs + UI + DBOPFS before activation.
        // Does NOT call skipWaiting() automatically so an open drawing is never disrupted.
        event.waitUntil(populateCache().catch(reportFailureAndReject));
    }

    function onActivate(event) {
        // Remove only legacy pre-Arcane cache buckets; preserve all arcane-pwa|* caches.
        event.waitUntil(
            caches.keys().then(function pruneLegacyCaches(names) {
                return Promise.all(
                    names
                        .filter(function legacyBucket(name) {
                            return name.startsWith('starbeards-coloring-v');
                        })
                        .map(function deleteLegacy(name) {
                            return caches.delete(name);
                        })
                );
            })
        );
    }

    function checkDue(force = false) {
        if (force) return true;
        const interval = currentManifest.mode === 'development' ? 120000 : 900000;
        return lastChecked === null || Date.now() - lastChecked > interval;
    }

    function saveRefreshState() {
        const content = JSON.stringify(refreshState);
        async function writeRefreshState() {
            const cache = await caches.open(cacheName);
            await cache.put(refreshStateUrl, new Response(content));
        }
        refreshStateWrite = refreshStateWrite.then(writeRefreshState, writeRefreshState);
        return refreshStateWrite;
    }

    async function beginRefresh() {
        const cache = await caches.open(cacheName);
        const pending = await cache.match(refreshStateUrl);
        if (pending) {
            refreshState = await pending.json();
            for (const [url, previousModified] of Object.entries(refreshState.previousModified ?? {})) {
                const response = await cache.match(url);
                const modified = Date.parse(response?.headers.get('last-modified'));
                if (Number.isFinite(modified) && modified !== previousModified) {
                    refreshState.changed = true;
                }
            }
            priorRevision = refreshState.revision ?? currentManifest.revision ?? null;
        } else {
            const cached = await findCachedResource(manifestUrl);
            let prior = null;
            if (cached.response) {
                try {
                    prior = await readManifest(cached.response);
                } catch (error) {
                    console.error('PWA update detection could not read the prior inventory.', error);
                }
            }
            priorRevision = prior?.value?.revision ?? currentManifest.revision ?? null;
            refreshState = {
                assets: prior?.assets ?? null,
                revision: priorRevision,
                changed: false
            };
            await saveRefreshState();
        }
        priorUrls = refreshState.assets === null ? null : new Set(refreshState.assets);
        changeSaved = null;
    }

    async function refreshResources(force = false) {
        await restored;
        if (!checkDue(force)) {
            return { lastChecked, updateAvailable: false, skipped: true, error: null };
        }
        await beginRefresh();
        const failures = [];
        let inventory = resourceJob(new Request(manifestUrl), manifestUrl, true);
        let error = await inventory.done;
        if (!error && !(await inventory.result).checked) {
            inventory = resourceJob(new Request(manifestUrl), manifestUrl, true);
            error = await inventory.done;
        }
        if (error) {
            failures.push(error);
        } else {
            try {
                const result = await inventory.result;
                useManifest(await readManifest(result.response.clone()));
            } catch (cause) {
                failures.push(resourceError(manifestUrl, cause));
            }
        }
        const urls = [...ownedUrls].filter(
            function selectedResource(url) {
                return url !== manifestUrl;
            }
        );
        for (const url of urls) {
            pendingChecks.add(url);
        }
        const checked = await populateResources(urls, true);
        failures.push(...checked.failures);
        let updateAvailable = false;
        if (failures.length === 0) {
            const cache = await caches.open(cacheName);
            await cache.delete(refreshStateUrl);
            updateAvailable = refreshState.changed;
            lastChecked = Date.now();
        }
        return {
            lastChecked,
            updateAvailable,
            skipped: false,
            error: failures.length > 0
                ? errorDetails(new AggregateError(failures, 'PWA resources could not all be updated.'))
                : null
        };
    }

    function refresh(checked, force = false) {
        if (Number.isFinite(checked)) {
            lastChecked = Math.max(lastChecked ?? 0, checked);
        }
        if (!refreshTask) {
            refreshTask = refreshResources(force).finally(
                function releaseRefresh() {
                    refreshTask = null;
                    refreshJobs.clear();
                    refreshState = null;
                    priorUrls = null;
                    priorRevision = null;
                    changeSaved = null;
                }
            );
        }
        return refreshTask;
    }

    async function getOfflineStatus() {
        await restored;
        const cache = await caches.open(cacheName);
        const keys = await cache.keys();
        const cachedSet = new Set(keys.map((req) => cacheUrl(req.url)));
        const allOwned = [...ownedUrls];
        const pageUrls = allOwned.filter((u) => /\/assets\/pages\/[^/]+\.png$/iu.test(new URL(u).pathname));
        const refUrls = allOwned.filter((u) => /\/assets\/pages\/refs\/[^/]+\.jpg$/iu.test(new URL(u).pathname));
        let cachedAssets = 0;
        for (const url of allOwned) {
            if (cachedSet.has(url)) cachedAssets += 1;
        }
        let cachedPages = 0;
        for (const url of pageUrls) {
            if (cachedSet.has(url)) cachedPages += 1;
        }
        let cachedRefs = 0;
        for (const url of refUrls) {
            if (cachedSet.has(url)) cachedRefs += 1;
        }
        return {
            cacheName,
            appId: currentManifest.appId,
            appVersion: currentManifest.appVersion,
            revision: currentManifest.revision,
            totalAssets: allOwned.length,
            cachedAssets,
            totalPages: pageUrls.length,
            cachedPages,
            totalRefs: refUrls.length,
            cachedRefs,
            allReady: allOwned.length > 0 && cachedAssets >= allOwned.length,
            lastChecked
        };
    }

    function onMessage(event) {
        if (event.data?.type === 'arcane.pwa.capabilities') {
            try {
                event.source?.postMessage({
                    type: 'arcane.pwa.capabilities',
                    refresh: true,
                    cacheName,
                    appVersion: currentManifest.appVersion,
                    revision: currentManifest.revision
                });
            } catch (error) {
                event.waitUntil(reportFailureAndReject(error));
            }
            return;
        }
        if (event.data?.type === 'arcane.pwa.status') {
            const port = event.ports?.[0];
            event.waitUntil(
                getOfflineStatus().then(
                    function sendStatus(status) {
                        port?.postMessage({ type: 'arcane.pwa.status', ...status });
                        port?.close();
                    },
                    function failStatus(error) {
                        port?.postMessage({ type: 'arcane.pwa.status', error: errorDetails(error) });
                        port?.close();
                    }
                )
            );
            return;
        }
        if (event.data?.type === 'arcane.pwa.applyWaiting') {
            // Only activate a waiting worker when the user explicitly clicked Update.
            event.waitUntil(self.skipWaiting());
            return;
        }
        if (event.data?.type !== 'arcane.pwa.refresh') {
            return;
        }
        const port = event.ports?.[0];
        event.waitUntil(
            refresh(event.data.lastChecked, Boolean(event.data.force)).then(
                async function completeRefresh(result) {
                    port?.postMessage({ type: 'arcane.pwa.refreshed', ...result });
                    port?.close();
                    if (result.error) {
                        await reportFailure(result.error);
                    } else if (result.updateAvailable) {
                        await reportUpdate(result);
                    }
                },
                async function failRefresh(error) {
                    port?.postMessage({
                        type: 'arcane.pwa.refreshed',
                        lastChecked,
                        updateAvailable: false,
                        error: errorDetails(error)
                    });
                    port?.close();
                    await reportFailure(error);
                }
            ).catch(reportFailureAndReject)
        );
    }

    function staticNavigationResource(url) {
        const doc = new URL(url);
        if (doc.origin !== scopeOrigin) return null;
        if (doc.pathname.endsWith('/')) {
            doc.pathname += 'index.html';
        } else if (!/\.html?$/iu.test(doc.pathname)) {
            return null;
        }
        doc.search = '';
        return ownedUrls.has(doc.href) ? doc.href : null;
    }

    async function requestedResource(request, url) {
        await restored;
        if (!ownedUrls.has(url)) {
            const doc = request.mode === 'navigate' ? staticNavigationResource(url) : null;
            if (doc) {
                const cached = await findCachedResource(doc);
                if (cached.response) {
                    return {
                        response: cached.response,
                        done: cached.current ? Promise.resolve(null)
                            : cached.cache.put(doc, cached.response.clone()).then(() => null)
                    };
                }
            }
            return { response: await fetch(request), done: Promise.resolve(null) };
        }
        const cache = await caches.open(cacheName);
        const cached = await cache.match(url);
        if (cached) {
            // Instant offline-first hit from CacheStorage!
            return { response: cached, done: Promise.resolve(null) };
        }
        const job = resourceJob(request, url, pendingChecks.has(url));
        return { response: resourceResponse(await job.result), done: job.done };
    }

    async function serveRangeResponse(request, url) {
        await restored;
        const cached = await findCachedResource(url);
        if (!cached.response) {
            return fetch(request);
        }
        const rangeHeader = request.headers.get('range') || '';
        const match = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader.trim());
        if (!match) {
            return cached.response.clone();
        }
        const buf = await cached.response.clone().arrayBuffer();
        const total = buf.byteLength;
        let start = match[1] === '' ? 0 : Number.parseInt(match[1], 10);
        let end = match[2] === '' ? total - 1 : Number.parseInt(match[2], 10);
        if (match[1] === '' && match[2] !== '') {
            const suffix = Number.parseInt(match[2], 10);
            start = Math.max(0, total - suffix);
            end = total - 1;
        }
        if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start >= total || start > end) {
            return new Response(null, {
                status: 416,
                headers: { 'Content-Range': `bytes */${total}` }
            });
        }
        end = Math.min(end, total - 1);
        const sliced = buf.slice(start, end + 1);
        const headers = new Headers(cached.response.headers);
        headers.set('Content-Range', `bytes ${start}-${end}/${total}`);
        headers.set('Content-Length', String(sliced.byteLength));
        headers.set('Accept-Ranges', 'bytes');
        return new Response(sliced, {
            status: 206,
            statusText: 'Partial Content',
            headers
        });
    }

    function onFetch(event) {
        const request = event.request;
        if (request.method !== 'GET') {
            return;
        }
        const url = cacheUrl(request.url);
        if (request.headers.has('range')) {
            if (new URL(url).origin === scopeOrigin && ownedUrls.has(url)) {
                event.respondWith(serveRangeResponse(request, url));
            }
            return;
        }
        if (new URL(url).origin !== scopeOrigin && !ownedUrls.has(url)) {
            return;
        }
        if (manifestRestored && !ownedUrls.has(url)
            && !(request.mode === 'navigate' && staticNavigationResource(url))) {
            return;
        }
        const resource = requestedResource(request, url);
        event.respondWith(
            resource.then(function requestedResponse(result) {
                return result.response;
            })
        );
        event.waitUntil(
            resource.then(async function completeRequestedResource(result) {
                const error = await result.done;
                if (error) throw error;
            }).catch(reportFailureAndReject)
        );
    }

    self.addEventListener('install', onInstall);
    self.addEventListener('activate', onActivate);
    self.addEventListener('fetch', onFetch);
    self.addEventListener('message', onMessage);
}

const assets = collectInventory();
const revision = computeContentRevision(assets);

const offlineManifest = {
    schemaVersion: 1,
    appId: APP_ID,
    appVersion: APP_VERSION,
    sdkVersion: SDK_VERSION,
    revision,
    mode: 'release',
    assets,
    navigationAliases: {
        './': './index.html'
    }
};

fs.writeFileSync(
    path.join(ROOT, 'offline-manifest.json'),
    `${JSON.stringify(offlineManifest, null, 2)}\n`,
    'utf8'
);

const pageCount = assets.filter((a) => /^\.\/assets\/pages\/[^/]+\.png$/iu.test(a)).length;
const refCount = assets.filter((a) => /^\.\/assets\/pages\/refs\/[^/]+\.jpg$/iu.test(a)).length;

const workerSource = `// Starbeard's Coloring — Arcane OS-pattern Offline-First Service Worker
// Generated by scripts/build-offline-manifest.mjs (App ${APP_VERSION}, rev ${revision}).
// Precaches all ${pageCount} coloring pages + Storybook Peek refs + Starling Academy UI art + DBOPFS,
// never expires cached assets across days offline, and revalidates conditionally via If-Modified-Since.

(${installPwaWorker.toString()})(${JSON.stringify(offlineManifest, null, 4)});
`;

fs.writeFileSync(path.join(ROOT, 'sw.js'), workerSource, 'utf8');

console.log(`Built offline-manifest.json & sw.js: ${assets.length} total assets (${pageCount} pages, ${refCount} refs), rev=${revision}`);
