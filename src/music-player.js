// Starbeard's Coloring — Persistent Background Music Player & Track List
// - Plays continuously across Book Shelf, Badges, and Coloring Studio (including Zen mode)
// - Always resumes where it left off (exact track, timestamp, queue order, volume, loop/shuffle)
// - Dual local persistence: synchronous localStorage (crash/unload safe) + DBOPFS private sandbox
// - Handles browser autoplay restrictions smoothly by resuming on the very first user tap/keypress
// - Media Session API integration for Android TWA / OS lock-screen controls

export const MUSIC_STORAGE_KEY = 'starbeards-coloring.music.v1';

export const MUSIC_TRACKS = Object.freeze([
    {
        id: '01-home',
        title: 'Starbeard’s Home',
        subtitle: 'Book Shelf Theme',
        src: './assets/music/01-home.mp3',
        art: './assets/pages/refs/71-place-home-porch-ref.jpg',
        durationSec: 194
    },
    {
        id: '02-planets',
        title: 'The Three Little Planets',
        subtitle: 'The Three Little Planets',
        src: './assets/music/02-planets.mp3',
        art: './assets/pages/refs/01-three-little-planets-ref.jpg',
        durationSec: 204
    },
    {
        id: '03-doughnut',
        title: 'Doughnut Planet',
        subtitle: 'Starbeard & the Doughnut Map',
        src: './assets/music/03-doughnut.mp3',
        art: './assets/pages/refs/03-doughnut-planet-voyage-ref.jpg',
        durationSec: 204
    },
    {
        id: '04-starwater',
        title: 'Starwater',
        subtitle: 'Starbeard & the Starwater',
        src: './assets/music/04-starwater.mp3',
        art: './assets/pages/refs/02-starwater-discovery-ref.jpg',
        durationSec: 239
    },
    {
        id: '05-moonlit',
        title: 'Moonlit Blossom',
        subtitle: 'Song of the Moonlit Blossom',
        src: './assets/music/05-moonlit.mp3',
        art: './assets/pages/refs/04-moonlit-blossom-planet-ref.jpg',
        durationSec: 189
    },
    {
        id: '06-sock-caper',
        title: 'Great Galactic Sock Caper',
        subtitle: 'Great Galactic Sock Caper',
        src: './assets/music/06-sock-caper.mp3',
        art: './assets/pages/refs/06-galactic-sock-caper-ref.jpg',
        durationSec: 69
    },
    {
        id: '07-pluto',
        title: 'Pluto’s Labyrinth',
        subtitle: 'Treasure of Pluto',
        src: './assets/music/07-pluto.mp3',
        art: './assets/pages/refs/05-pluto-luminous-labyrinth-ref.jpg',
        durationSec: 213
    },
    {
        id: '08-prism-galaxy',
        title: 'Prism Galaxy',
        subtitle: 'Starling Academy · The Runaway Cup',
        src: './assets/music/08-prism-galaxy.mp3',
        art: './assets/pages/refs/10-giant-prism-crystal-ref.jpg',
        durationSec: 198
    },
    {
        id: '09-admiral-pigeon-great-stone-wall',
        title: 'Admiral Pigeon: Great Stone Wall',
        subtitle: 'Admiral Pigeon Origins · Book 1',
        src: './assets/music/09-admiral-pigeon-great-stone-wall.mp3',
        art: './assets/pages/refs/13-pigeon-stone-wall-ref.jpg',
        durationSec: 213
    },
    {
        id: '10-admiral-pigeon-beyond-the-sky',
        title: 'Admiral Pigeon: Beyond the Sky',
        subtitle: 'Admiral Pigeon Origins · Book 2',
        src: './assets/music/10-admiral-pigeon-beyond-the-sky.mp3',
        art: './assets/pages/refs/14-pigeon-sky-squadron-ref.jpg',
        durationSec: 123
    },
    {
        id: '11-admiral-pigeon-on-the-poop-deck',
        title: 'Admiral Pigeon: On the Poop Deck',
        subtitle: 'Admiral Pigeon Origins · Book 3',
        src: './assets/music/11-admiral-pigeon-on-the-poop-deck.mp3',
        art: './assets/pages/refs/15-admiral-poop-deck-ref.jpg',
        durationSec: 213
    }
]);

const TRACK_BY_ID = new Map(MUSIC_TRACKS.map((t) => [t.id, t]));
const DEFAULT_QUEUE = MUSIC_TRACKS.map((t) => t.id);

const DEFAULT_STATE = Object.freeze({
    trackId: DEFAULT_QUEUE[0],
    currentTime: 0,
    wasPlaying: true,
    volume: 0.22,
    muted: false,
    shuffle: false,
    repeatMode: 'all', // 'all' | 'one'
    queue: DEFAULT_QUEUE,
    updatedAt: 0
});

export function formatTrackTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
    const total = Math.floor(seconds);
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    return `${mins}:${String(secs).padStart(2, '0')}`;
}

function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
}

function sanitizeQueue(rawQueue) {
    const valid = [];
    const seen = new Set();
    if (Array.isArray(rawQueue)) {
        for (const id of rawQueue) {
            if (TRACK_BY_ID.has(id) && !seen.has(id)) {
                seen.add(id);
                valid.push(id);
            }
        }
    }
    for (const id of DEFAULT_QUEUE) {
        if (!seen.has(id)) {
            seen.add(id);
            valid.push(id);
        }
    }
    return valid;
}

function sanitizeState(raw) {
    if (!raw || typeof raw !== 'object') {
        return { ...DEFAULT_STATE, queue: [...DEFAULT_QUEUE] };
    }
    const queue = sanitizeQueue(raw.queue);
    const trackId = TRACK_BY_ID.has(raw.trackId) ? raw.trackId : queue[0];
    const track = TRACK_BY_ID.get(trackId);
    const maxSec = Math.max(0, (track?.durationSec || 600) - 0.5);
    const currentTime = Number.isFinite(raw.currentTime)
        ? clamp(raw.currentTime, 0, maxSec)
        : 0;
    const volume = Number.isFinite(raw.volume) ? clamp(raw.volume, 0, 1) : DEFAULT_STATE.volume;
    return {
        trackId,
        currentTime,
        wasPlaying: typeof raw.wasPlaying === 'boolean' ? raw.wasPlaying : DEFAULT_STATE.wasPlaying,
        volume,
        muted: Boolean(raw.muted),
        shuffle: Boolean(raw.shuffle),
        repeatMode: raw.repeatMode === 'one' ? 'one' : 'all',
        queue,
        updatedAt: Number.isFinite(raw.updatedAt) ? raw.updatedAt : 0
    };
}

function shuffleWithCurrentFirst(currentId) {
    const rest = DEFAULT_QUEUE.filter((id) => id !== currentId);
    for (let i = rest.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [rest[i], rest[j]] = [rest[j], rest[i]];
    }
    return [currentId, ...rest];
}

function readLocalState() {
    try {
        const raw = localStorage.getItem(MUSIC_STORAGE_KEY);
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

function writeLocalState(state) {
    try {
        localStorage.setItem(MUSIC_STORAGE_KEY, JSON.stringify(state));
    } catch {
        // Ignore private browsing / quota restrictions
    }
}

function clearLocalState() {
    try {
        localStorage.removeItem(MUSIC_STORAGE_KEY);
    } catch {
        // Ignore
    }
}

function syncRangeCssVars(slider) {
    if (!slider) return;
    slider.style.setProperty('--attr-min', slider.min || '0');
    slider.style.setProperty('--attr-max', slider.max || '100');
    slider.style.setProperty('--control-value', slider.value);
}

export async function createMusicPlayer({ store, announce, onPlayStateChange } = {}) {
    // DOM elements
    const dialog = document.querySelector('#music-player-dialog');
    const btnHome = document.querySelector('#btn-music-home');
    const btnHomeLabel = document.querySelector('#music-home-label');
    const btnStudio = document.querySelector('#btn-music-studio');
    const btnOptions = document.querySelector('#btn-music-options');

    const nowArt = document.querySelector('#music-now-art');
    const nowTitle = document.querySelector('#music-now-title');
    const nowSubtitle = document.querySelector('#music-now-subtitle');
    const nowStatus = document.querySelector('#music-now-status');
    const nowEq = document.querySelector('#music-now-eq');

    const seekSlider = document.querySelector('#music-seek-slider');
    const timeElapsed = document.querySelector('#music-time-elapsed');
    const timeDuration = document.querySelector('#music-time-duration');

    const btnShuffle = document.querySelector('#btn-music-shuffle');
    const btnPrev = document.querySelector('#btn-music-prev');
    const btnPlayPause = document.querySelector('#btn-music-play-pause');
    const btnNext = document.querySelector('#btn-music-next');
    const btnRepeat = document.querySelector('#btn-music-repeat');
    const btnMute = document.querySelector('#btn-music-mute');
    const volumeSlider = document.querySelector('#music-volume-slider');
    const volumeValue = document.querySelector('#music-volume-value');

    const trackListSummary = document.querySelector('#music-track-list-summary');
    const trackListOrderPill = document.querySelector('#music-order-pill');
    const trackListEl = document.querySelector('#music-track-list');

    // Merge freshest persisted state between localStorage & DBOPFS
    const [dbState, lsState] = await Promise.all([
        store?.loadMusicState?.().catch(() => null) ?? Promise.resolve(null),
        Promise.resolve(readLocalState())
    ]);
    let chosenRaw = null;
    if (dbState && lsState) {
        chosenRaw = (lsState.updatedAt || 0) >= (dbState.updatedAt || 0) ? lsState : dbState;
    } else {
        chosenRaw = lsState || dbState;
    }

    let state = sanitizeState(chosenRaw);
    // Respect parent hub musicEnabled toggle if no explicit music state has been saved yet
    if (!chosenRaw && store?.settings && store.settings.musicEnabled === false) {
        state.wasPlaying = false;
    }

    const audio = new Audio();
    audio.preload = state.currentTime > 0 ? 'auto' : 'metadata';
    audio.crossOrigin = 'anonymous';
    audio.volume = state.volume;
    audio.muted = state.muted;

    let pendingSeekTime = state.currentTime > 0 ? state.currentTime : null;
    let isSeeking = false;
    let awaitingGesture = false;
    let isPlaying = false;
    let lastLocalSaveMs = 0;
    let dbSaveTimer = null;
    let playRequestSeq = 0;

    function getCurrentTrack() {
        return TRACK_BY_ID.get(state.trackId) || MUSIC_TRACKS[0];
    }

    function getEffectiveTime() {
        if (pendingSeekTime !== null) return pendingSeekTime;
        return Number.isFinite(audio.currentTime) ? audio.currentTime : state.currentTime;
    }

    function getEffectiveDuration() {
        if (Number.isFinite(audio.duration) && audio.duration > 0) return audio.duration;
        return getCurrentTrack().durationSec || 0;
    }

    function buildPersistPayload() {
        const dur = getEffectiveDuration();
        const rawTime = getEffectiveTime();
        const clampedTime = dur > 0 ? clamp(rawTime, 0, Math.max(0, dur - 0.25)) : Math.max(0, rawTime);
        return {
            trackId: state.trackId,
            currentTime: Math.round(clampedTime * 100) / 100,
            wasPlaying: Boolean(state.wasPlaying),
            volume: Math.round(state.volume * 100) / 100,
            muted: Boolean(state.muted),
            shuffle: Boolean(state.shuffle),
            repeatMode: state.repeatMode,
            queue: [...state.queue],
            updatedAt: Date.now()
        };
    }

    function persistState({ immediateDb = false } = {}) {
        const payload = buildPersistPayload();
        state.currentTime = payload.currentTime;
        state.updatedAt = payload.updatedAt;
        writeLocalState(payload);
        lastLocalSaveMs = performance.now();

        if (!store?.saveMusicState) return;
        if (immediateDb) {
            if (dbSaveTimer) clearTimeout(dbSaveTimer);
            dbSaveTimer = null;
            store.saveMusicState(payload);
        } else if (!dbSaveTimer) {
            dbSaveTimer = setTimeout(() => {
                dbSaveTimer = null;
                store.saveMusicState(buildPersistPayload());
            }, 1800);
        }
    }

    function updateMediaSession() {
        if (!('mediaSession' in navigator)) return;
        const track = getCurrentTrack();
        try {
            const absArt = new URL(track.art, document.baseURI).href;
            navigator.mediaSession.metadata = new MediaMetadata({
                title: track.title,
                artist: "Starbeard's Coloring",
                album: track.subtitle,
                artwork: [{ src: absArt, sizes: '512x512', type: 'image/jpeg' }]
            });
            navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';
            if (typeof navigator.mediaSession.setPositionState === 'function') {
                const duration = getEffectiveDuration();
                const position = clamp(getEffectiveTime(), 0, duration || 0);
                if (duration > 0) {
                    navigator.mediaSession.setPositionState({
                        duration,
                        playbackRate: audio.playbackRate || 1,
                        position
                    });
                }
            }
        } catch {
            // Ignore unsupported MediaSession edge cases
        }
    }

    function syncProgressUi() {
        const dur = getEffectiveDuration();
        const cur = clamp(getEffectiveTime(), 0, dur || 0);
        if (seekSlider && !isSeeking) {
            seekSlider.min = '0';
            seekSlider.max = String(Math.max(1, Math.round(dur)));
            seekSlider.value = String(Math.round(cur));
            seekSlider.setAttribute(
                'aria-valuetext',
                `${formatTrackTime(cur)} of ${formatTrackTime(dur)}`
            );
            syncRangeCssVars(seekSlider);
        }
        if (timeElapsed) timeElapsed.textContent = formatTrackTime(cur);
        if (timeDuration) timeDuration.textContent = formatTrackTime(dur);
    }

    function syncTransportAndBadgesUi() {
        const track = getCurrentTrack();
        const active = isPlaying && !state.muted;

        if (btnHome) {
            btnHome.classList.toggle('is-playing', active);
            btnHome.classList.toggle('is-awaiting-resume', awaitingGesture && state.wasPlaying);
            btnHome.setAttribute(
                'aria-label',
                active
                    ? `Music Player — Playing ${track.title}. Tap to view track list.`
                    : awaitingGesture && state.wasPlaying
                        ? `Music Player — Ready to resume ${track.title} at ${formatTrackTime(getEffectiveTime())}`
                        : `Music Player — Paused on ${track.title}. Tap to open.`
            );
        }
        if (btnHomeLabel) {
            btnHomeLabel.textContent = active
                ? track.title
                : awaitingGesture && state.wasPlaying
                    ? 'Resume Music'
                    : 'Music';
        }
        if (btnStudio) {
            btnStudio.classList.toggle('is-playing', active);
            btnStudio.classList.toggle('is-awaiting-resume', awaitingGesture && state.wasPlaying);
            btnStudio.setAttribute('aria-pressed', active ? 'true' : 'false');
            btnStudio.setAttribute(
                'aria-label',
                active
                    ? `Music Player — Playing ${track.title}`
                    : `Open Background Music Player (${track.title})`
            );
        }

        if (nowArt) {
            nowArt.src = track.art;
            nowArt.alt = `${track.title} storybook cover`;
        }
        if (nowTitle) nowTitle.textContent = track.title;
        if (nowSubtitle) nowSubtitle.textContent = track.subtitle;
        if (nowEq) nowEq.classList.toggle('is-playing', active);

        if (nowStatus) {
            if (isPlaying && state.muted) {
                nowStatus.textContent = 'Playing · Muted';
                nowStatus.className = 'music-status-pill is-muted';
            } else if (isPlaying) {
                nowStatus.textContent = 'Now Playing';
                nowStatus.className = 'music-status-pill is-playing';
            } else if (awaitingGesture && state.wasPlaying) {
                const resumeAt = formatTrackTime(getEffectiveTime());
                nowStatus.textContent = resumeAt !== '0:00'
                    ? `Resumes at ${resumeAt} · Tap Play`
                    : 'Ready to Play · Tap Play';
                nowStatus.className = 'music-status-pill is-ready';
            } else {
                const pausedAt = formatTrackTime(getEffectiveTime());
                nowStatus.textContent = pausedAt !== '0:00'
                    ? `Paused · Saved at ${pausedAt}`
                    : 'Paused';
                nowStatus.className = 'music-status-pill';
            }
        }

        if (btnPlayPause) {
            btnPlayPause.classList.toggle('is-playing', isPlaying);
            btnPlayPause.setAttribute('aria-label', isPlaying ? 'Pause background music' : 'Play background music');
            btnPlayPause.setAttribute('title', isPlaying ? 'Pause' : 'Play');
            btnPlayPause.innerHTML = isPlaying
                ? '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="currentColor"><rect x="6" y="4" width="4.5" height="16" rx="1.5"/><rect x="13.5" y="4" width="4.5" height="16" rx="1.5"/></svg>'
                : '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="currentColor"><path d="M7.5 4.8a1 1 0 0 1 1.52-.85l10.6 7.2a1 1 0 0 1 0 1.7l-10.6 7.2A1 1 0 0 1 7.5 19.2V4.8z"/></svg>';
        }

        if (btnShuffle) {
            btnShuffle.setAttribute('aria-pressed', state.shuffle ? 'true' : 'false');
            btnShuffle.setAttribute('title', state.shuffle ? 'Shuffle On' : 'Shuffle Off');
        }

        if (btnRepeat) {
            const isOne = state.repeatMode === 'one';
            btnRepeat.setAttribute('aria-pressed', isOne ? 'true' : 'false');
            btnRepeat.setAttribute('aria-label', isOne ? 'Repeat current track (switch to loop all)' : 'Loop all tracks (switch to repeat one)');
            btnRepeat.setAttribute('title', isOne ? 'Repeat One' : 'Loop Track List');
            btnRepeat.classList.toggle('is-repeat-one', isOne);
        }

        const effectiveVol = state.muted ? 0 : Math.round(state.volume * 100);
        if (volumeSlider) {
            volumeSlider.value = String(effectiveVol);
            volumeSlider.setAttribute('aria-valuetext', state.muted ? 'Muted' : `${effectiveVol}%`);
            syncRangeCssVars(volumeSlider);
        }
        if (volumeValue) volumeValue.textContent = state.muted ? 'Muted' : `${effectiveVol}%`;
        if (btnMute) {
            btnMute.setAttribute('aria-pressed', state.muted ? 'true' : 'false');
            btnMute.setAttribute('aria-label', state.muted ? 'Unmute background music' : 'Mute background music');
            btnMute.innerHTML = state.muted || effectiveVol === 0
                ? '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H3v6h3l5 4V5z"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg>'
                : '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.8 5.8a9 9 0 0 1 0 12.4"/></svg>';
        }

        if (trackListSummary) {
            const idx = Math.max(0, state.queue.indexOf(state.trackId)) + 1;
            trackListSummary.textContent = `Track ${idx} of ${state.queue.length}`;
        }
        if (trackListOrderPill) {
            trackListOrderPill.textContent = state.shuffle ? 'Shuffled Order' : 'Story Order';
            trackListOrderPill.classList.toggle('is-shuffled', state.shuffle);
        }
    }

    function renderTrackList() {
        if (!trackListEl) return;
        const frag = document.createDocumentFragment();
        state.queue.forEach((id, index) => {
            const track = TRACK_BY_ID.get(id);
            if (!track) return;
            const isCurrent = id === state.trackId;
            const li = document.createElement('li');
            li.className = isCurrent ? 'music-track-item is-active' : 'music-track-item';
            if (isCurrent && isPlaying && !state.muted) li.classList.add('is-playing');
            li.dataset.trackId = track.id;

            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'music-track-btn';
            if (isCurrent) btn.setAttribute('aria-current', 'true');
            btn.setAttribute(
                'aria-label',
                isCurrent
                    ? `${track.title}, ${isPlaying ? 'now playing' : 'current track'}, ${formatTrackTime(track.durationSec)}`
                    : `Play ${track.title} — ${track.subtitle}, ${formatTrackTime(track.durationSec)}`
            );

            btn.innerHTML = `
                <span class="music-track-num" aria-hidden="true">${
                    isCurrent && isPlaying && !state.muted
                        ? '<span class="mini-eq is-playing"><i></i><i></i><i></i></span>'
                        : String(index + 1)
                }</span>
                <img src="${track.art}" alt="" width="40" height="40" class="music-track-thumb" loading="lazy" aria-hidden="true">
                <span class="music-track-meta">
                    <strong class="music-track-title">${track.title}</strong>
                    <small class="music-track-sub">${track.subtitle}</small>
                </span>
                <span class="music-track-right">
                    ${isCurrent ? `<span class="music-track-badge">${isPlaying ? 'Playing' : 'Here'}</span>` : ''}
                    <span class="music-track-dur">${formatTrackTime(track.durationSec)}</span>
                </span>
            `;

            btn.addEventListener('click', () => {
                if (track.id === state.trackId) {
                    togglePlayPause();
                } else {
                    loadTrack(track.id, { startTime: 0, autoPlay: true });
                    announce?.(`Playing ${track.title}.`);
                }
            });

            li.append(btn);
            frag.append(li);
        });
        trackListEl.replaceChildren(frag);
    }

    function scrollActiveTrackIntoView() {
        const activeRow = trackListEl?.querySelector('.music-track-item.is-active');
        activeRow?.scrollIntoView({ block: 'nearest', behavior: 'auto' });
    }

    function syncAllUi() {
        syncTransportAndBadgesUi();
        syncProgressUi();
        renderTrackList();
        updateMediaSession();
    }

    function canSeekTo(targetSec) {
        if (!audio.seekable || audio.seekable.length === 0) return false;
        for (let i = 0; i < audio.seekable.length; i += 1) {
            if (audio.seekable.start(i) <= targetSec && audio.seekable.end(i) >= targetSec) {
                return true;
            }
        }
        return false;
    }

    function applyPendingSeek() {
        if (pendingSeekTime === null) return;
        const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : null;
        if (dur === null) return;
        const target = clamp(pendingSeekTime, 0, Math.max(0, dur - 0.25));
        if (target > 0 && !canSeekTo(target)) {
            return;
        }
        try {
            if (Math.abs(audio.currentTime - target) > 0.25) {
                audio.currentTime = target;
            }
            if (Math.abs(audio.currentTime - target) <= 1.5 || target === 0) {
                pendingSeekTime = null;
            }
        } catch {
            // Keep pendingSeekTime until seekable range covers target
        }
        syncProgressUi();
    }

    let gestureListenersArmed = false;
    function disarmGestureResume() {
        if (!gestureListenersArmed) return;
        gestureListenersArmed = false;
        window.removeEventListener('pointerdown', onFirstGestureResume, true);
        window.removeEventListener('keydown', onFirstGestureResume, true);
    }

    function onFirstGestureResume(event) {
        // Let the explicit Play/Pause or Mute buttons handle their own click cleanly
        if (event.target?.closest?.('#btn-music-play-pause, #btn-music-mute, #setting-music')) {
            disarmGestureResume();
            return;
        }
        disarmGestureResume();
        if (awaitingGesture && state.wasPlaying) {
            attemptPlay({ fromGesture: true });
        }
    }

    function armGestureResume() {
        if (gestureListenersArmed) return;
        gestureListenersArmed = true;
        window.addEventListener('pointerdown', onFirstGestureResume, { capture: true, passive: true });
        window.addEventListener('keydown', onFirstGestureResume, { capture: true, passive: true });
    }

    async function attemptPlay({ fromGesture = false } = {}) {
        const seq = ++playRequestSeq;
        state.wasPlaying = true;
        applyPendingSeek();
        try {
            await audio.play();
            if (seq !== playRequestSeq) return true;
            isPlaying = true;
            awaitingGesture = false;
            disarmGestureResume();
            applyPendingSeek();
            syncAllUi();
            persistState({ immediateDb: true });
            onPlayStateChange?.({ playing: true, enabled: true });
            return true;
        } catch (err) {
            if (seq !== playRequestSeq) return false;
            if (err?.name === 'NotAllowedError') {
                isPlaying = false;
                awaitingGesture = true;
                armGestureResume();
                syncAllUi();
                if (!fromGesture) {
                    // Preserve wasPlaying = true so first tap resumes seamlessly
                    persistState({ immediateDb: false });
                }
                return false;
            }
            isPlaying = false;
            syncAllUi();
            return false;
        }
    }

    function pauseMusic({ persist = true } = {}) {
        playRequestSeq += 1;
        state.wasPlaying = false;
        awaitingGesture = false;
        disarmGestureResume();
        audio.pause();
        isPlaying = false;
        syncAllUi();
        if (persist) persistState({ immediateDb: true });
        onPlayStateChange?.({ playing: false, enabled: false });
    }

    function togglePlayPause() {
        if (isPlaying) {
            pauseMusic();
            announce?.('Background music paused.');
        } else {
            attemptPlay({ fromGesture: true });
            announce?.(`Playing ${getCurrentTrack().title}.`);
        }
    }

    function loadTrack(trackId, { startTime = 0, autoPlay = false } = {}) {
        const track = TRACK_BY_ID.get(trackId) || MUSIC_TRACKS[0];
        state.trackId = track.id;
        state.currentTime = Math.max(0, startTime);
        pendingSeekTime = startTime > 0 ? startTime : null;

        const targetUrl = new URL(track.src, document.baseURI).href;
        if (audio.src !== targetUrl) {
            audio.src = track.src;
            audio.load();
        } else if (startTime === 0) {
            try {
                audio.currentTime = 0;
            } catch {
                pendingSeekTime = 0;
            }
        } else {
            applyPendingSeek();
        }

        syncAllUi();
        if (autoPlay) {
            attemptPlay({ fromGesture: true });
        } else {
            persistState({ immediateDb: true });
        }
    }

    function stepTrack(delta, { keepPlaying = isPlaying || state.wasPlaying } = {}) {
        const idx = state.queue.indexOf(state.trackId);
        const cur = idx === -1 ? 0 : idx;
        // If pressing Previous more than 3.5s into a song, restart the current track first
        if (delta < 0 && getEffectiveTime() > 3.5) {
            pendingSeekTime = null;
            try {
                audio.currentTime = 0;
            } catch {
                // ignore
            }
            state.currentTime = 0;
            syncProgressUi();
            persistState({ immediateDb: true });
            if (keepPlaying && !isPlaying) attemptPlay({ fromGesture: true });
            return;
        }
        const nextIdx = (cur + delta + state.queue.length) % state.queue.length;
        const nextId = state.queue[nextIdx];
        loadTrack(nextId, { startTime: 0, autoPlay: keepPlaying });
        announce?.(`Track: ${TRACK_BY_ID.get(nextId)?.title || ''}.`);
    }

    function toggleShuffle() {
        state.shuffle = !state.shuffle;
        state.queue = state.shuffle
            ? shuffleWithCurrentFirst(state.trackId)
            : [...DEFAULT_QUEUE];
        syncAllUi();
        scrollActiveTrackIntoView();
        persistState({ immediateDb: true });
        announce?.(state.shuffle ? 'Track list shuffled.' : 'Track list in story order.');
    }

    function toggleRepeat() {
        state.repeatMode = state.repeatMode === 'all' ? 'one' : 'all';
        syncTransportAndBadgesUi();
        persistState({ immediateDb: true });
        announce?.(state.repeatMode === 'one' ? 'Repeating current track.' : 'Looping full track list.');
    }

    function setVolume(vol01) {
        state.volume = clamp(vol01, 0, 1);
        if (state.volume > 0 && state.muted) {
            state.muted = false;
            audio.muted = false;
        }
        audio.volume = state.volume;
        syncTransportAndBadgesUi();
        persistState({ immediateDb: false });
    }

    function toggleMute() {
        state.muted = !state.muted;
        audio.muted = state.muted;
        syncAllUi();
        persistState({ immediateDb: true });
        announce?.(state.muted ? 'Music muted.' : 'Music unmuted.');
    }

    function setEnabledFromParentHub(enabled) {
        if (enabled) {
            if (!isPlaying) attemptPlay({ fromGesture: true });
        } else {
            pauseMusic();
        }
    }

    function openPlayer() {
        if (!dialog) return;
        syncAllUi();
        if (!dialog.open) dialog.showModal();
        requestAnimationFrame(() => scrollActiveTrackIntoView());
    }

    function resetAll() {
        pauseMusic({ persist: false });
        clearLocalState();
        state = { ...DEFAULT_STATE, queue: [...DEFAULT_QUEUE], wasPlaying: false };
        audio.volume = state.volume;
        audio.muted = false;
        loadTrack(state.trackId, { startTime: 0, autoPlay: false });
    }

    // Audio lifecycle events
    audio.addEventListener('loadedmetadata', () => {
        applyPendingSeek();
        syncProgressUi();
        updateMediaSession();
    });

    audio.addEventListener('canplay', () => {
        applyPendingSeek();
    });

    audio.addEventListener('progress', () => {
        applyPendingSeek();
    });

    audio.addEventListener('canplaythrough', () => {
        applyPendingSeek();
    });

    audio.addEventListener('play', () => {
        isPlaying = true;
        awaitingGesture = false;
        disarmGestureResume();
        syncAllUi();
        persistState({ immediateDb: false });
        onPlayStateChange?.({ playing: true, enabled: true });
    });

    audio.addEventListener('pause', () => {
        // Ignore transient pause fired at track end before advancing
        if (audio.ended) return;
        isPlaying = false;
        syncAllUi();
        persistState({ immediateDb: true });
        onPlayStateChange?.({ playing: false, enabled: state.wasPlaying });
    });

    audio.addEventListener('timeupdate', () => {
        if (pendingSeekTime !== null) return;
        syncProgressUi();
        if (performance.now() - lastLocalSaveMs >= 1000) {
            persistState({ immediateDb: false });
        }
    });

    audio.addEventListener('seeked', () => {
        syncProgressUi();
        persistState({ immediateDb: true });
        updateMediaSession();
    });

    audio.addEventListener('ended', () => {
        pendingSeekTime = null;
        if (state.repeatMode === 'one') {
            audio.currentTime = 0;
            attemptPlay({ fromGesture: false });
        } else {
            stepTrack(1, { keepPlaying: true });
        }
    });

    audio.addEventListener('error', () => {
        isPlaying = false;
        syncTransportAndBadgesUi();
    });

    // Save exact playback position before app backgrounds or unloads
    const flushNow = () => {
        persistState({ immediateDb: true });
    };
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') flushNow();
    });
    window.addEventListener('pagehide', flushNow);
    window.addEventListener('beforeunload', flushNow);

    // Wire UI buttons & range sliders
    btnHome?.addEventListener('click', openPlayer);
    btnStudio?.addEventListener('click', openPlayer);
    btnOptions?.addEventListener('click', () => {
        const pageActionsDialog = document.querySelector('#page-actions-dialog');
        pageActionsDialog?.close();
        openPlayer();
    });

    dialog?.addEventListener('close', () => {
        dialog.returnValue = '';
    });

    btnPlayPause?.addEventListener('click', togglePlayPause);
    btnPrev?.addEventListener('click', () => stepTrack(-1));
    btnNext?.addEventListener('click', () => stepTrack(1));
    btnShuffle?.addEventListener('click', toggleShuffle);
    btnRepeat?.addEventListener('click', toggleRepeat);
    btnMute?.addEventListener('click', toggleMute);

    if (seekSlider) {
        seekSlider.addEventListener('pointerdown', () => { isSeeking = true; });
        seekSlider.addEventListener('input', () => {
            isSeeking = true;
            const sec = Number(seekSlider.value);
            syncRangeCssVars(seekSlider);
            if (timeElapsed) timeElapsed.textContent = formatTrackTime(sec);
            seekSlider.setAttribute(
                'aria-valuetext',
                `${formatTrackTime(sec)} of ${formatTrackTime(getEffectiveDuration())}`
            );
        });
        const commitSeek = () => {
            const sec = Number(seekSlider.value);
            isSeeking = false;
            pendingSeekTime = null;
            if (Number.isFinite(audio.duration) && audio.duration > 0) {
                audio.currentTime = clamp(sec, 0, Math.max(0, audio.duration - 0.25));
            } else {
                pendingSeekTime = sec;
                state.currentTime = sec;
            }
            syncProgressUi();
            persistState({ immediateDb: true });
        };
        seekSlider.addEventListener('change', commitSeek);
        seekSlider.addEventListener('pointerup', () => {
            if (isSeeking) commitSeek();
        });
    }

    if (volumeSlider) {
        volumeSlider.addEventListener('input', () => {
            const pct = Number(volumeSlider.value);
            setVolume(pct / 100);
        });
        volumeSlider.addEventListener('change', () => {
            persistState({ immediateDb: true });
        });
    }

    // Wire OS / Lock-screen Media Session actions
    if ('mediaSession' in navigator) {
        const safeHandler = (action, fn) => {
            try { navigator.mediaSession.setActionHandler(action, fn); } catch { /* unsupported */ }
        };
        safeHandler('play', () => attemptPlay({ fromGesture: true }));
        safeHandler('pause', () => pauseMusic());
        safeHandler('previoustrack', () => stepTrack(-1));
        safeHandler('nexttrack', () => stepTrack(1));
        safeHandler('seekto', (details) => {
            if (Number.isFinite(details?.seekTime)) {
                pendingSeekTime = null;
                audio.currentTime = clamp(details.seekTime, 0, getEffectiveDuration());
                persistState({ immediateDb: true });
            }
        });
    }

    // Boot: load the exact saved track & timestamp and auto-resume if it was playing
    const initialTrack = getCurrentTrack();
    audio.src = initialTrack.src;
    syncAllUi();

    if (state.wasPlaying) {
        attemptPlay({ fromGesture: false });
    }

    return {
        get state() { return buildPersistPayload(); },
        get isPlaying() { return isPlaying; },
        get wantsPlayback() { return Boolean(state.wasPlaying); },
        openPlayer,
        togglePlayPause,
        pauseMusic,
        attemptPlay,
        setEnabledFromParentHub,
        flushNow,
        resetAll
    };
}
