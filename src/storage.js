// Local-only, sandboxed storage powered by DBOPFS (Origin Private File System).
// Nothing is ever sent to any server, cloud, analytics service, or external host.

import { evaluateBadges } from './badges.js';
import { COLORING_PAGES } from './pages.js';

const DEFAULT_STATS = Object.freeze({
    pagesStarted: [],
    pagesSaved: [],
    totalStrokes: 0,
    totalFills: 0,
    glitterUses: 0,
    textureUses: 0,
    photosSaved: 0,
    zoomUses: 0,
    zenUses: 0,
    refPeeks: 0,
    refinements: 0,
    glitterSwatchesUsed: [],
    textureSwatchesUsed: [],
    normalColorsUsed: [],
    toolsUsed: [],
    colorCounts: {},
    secondsColored: 0,
    badges: [],
    lastActiveAt: null
});

const DEFAULT_SETTINGS = Object.freeze({
    highContrastLines: false,
    largeControls: false,
    reducedMotion: false,
    soundEnabled: true,
    musicEnabled: true,
    brushSize: 22,
    lastPageId: '01-three-little-planets'
});

function clone(value) {
    return JSON.parse(JSON.stringify(value));
}

function addUnique(list, item) {
    if (!item) return;
    if (!list.includes(item)) list.push(item);
}

class MemoryFallbackStore {
    constructor() {
        this.tables = { images: {}, scores: {}, notes: {}, pwa: {} };
        this.storagePath = 'in-memory-fallback (OPFS unavailable)';
        this.applicationId = 'starbeards-coloring';
    }
    async set(table, key, value) {
        if (!this.tables[table]) this.tables[table] = {};
        this.tables[table][key] = clone(value);
    }
    async get(table, key) {
        return this.tables[table]?.[key] ?? null;
    }
    async delete(table, key) {
        if (this.tables[table]) delete this.tables[table][key];
    }
    async getAllKeys(table) {
        return Object.keys(this.tables[table] || {});
    }
    async clearAllStorage() {
        this.tables = { images: {}, scores: {}, notes: {}, pwa: {} };
    }
}

export class LocalColoringStore {
    constructor() {
        this.db = null;
        this.engine = 'initializing';
        this.storagePath = '/apps/starbeards-coloring';
        this.applicationId = 'starbeards-coloring';
        this.persisted = false;
        this.stats = clone(DEFAULT_STATS);
        this.settings = clone(DEFAULT_SETTINGS);
        this.artworksIndex = {};
        this.onBadgeUnlocked = null;
    }

    async init() {
        try {
            await import('../vendor/dbopfs/arcane/modules/DBOPFS.js');
            if (!window.dbopfs) throw new Error('window.dbopfs not initialized');
            await window.dbopfs.readyPromise;
            this.db = window.dbopfs;
            this.engine = 'DBOPFS (Origin Private File System)';
            this.storagePath = window.dbopfs.storagePath || '/apps/starbeards-coloring';
            this.applicationId = window.dbopfs.applicationId || 'starbeards-coloring';
            if (navigator.storage?.persisted) {
                this.persisted = await navigator.storage.persisted().catch(() => false);
            }
        } catch (err) {
            console.warn('[Starbeard Coloring] DBOPFS OPFS unavailable in this context, using local memory fallback:', err);
            this.db = new MemoryFallbackStore();
            this.engine = 'Local Sandboxed Fallback (OPFS restricted in this preview)';
            this.storagePath = this.db.storagePath;
        }

        await this.loadState();
        return this;
    }

    async loadState() {
        const savedStats = await this.#safeGet('scores', 'stats.json');
        this.stats = { ...clone(DEFAULT_STATS), ...(savedStats && typeof savedStats === 'object' ? savedStats : {}) };
        // Backfill unique color arrays cleanly from legacy colorCounts if upgrading
        if (!Array.isArray(this.stats.glitterSwatchesUsed)) this.stats.glitterSwatchesUsed = [];
        if (!Array.isArray(this.stats.textureSwatchesUsed)) this.stats.textureSwatchesUsed = [];
        if (!Array.isArray(this.stats.normalColorsUsed)) this.stats.normalColorsUsed = [];
        if (!Array.isArray(this.stats.toolsUsed)) this.stats.toolsUsed = [];
        for (const swId of Object.keys(this.stats.colorCounts || {})) {
            if (swId.startsWith('glitter-')) addUnique(this.stats.glitterSwatchesUsed, swId);
            else if (swId.startsWith('tex-')) addUnique(this.stats.textureSwatchesUsed, swId);
            else addUnique(this.stats.normalColorsUsed, swId);
        }

        const evalRes = evaluateBadges(this.stats, COLORING_PAGES);
        this.stats.badges = evalRes.earnedIds;

        const savedSettings = await this.#safeGet('notes', 'settings.json');
        this.settings = { ...clone(DEFAULT_SETTINGS), ...(savedSettings && typeof savedSettings === 'object' ? savedSettings : {}) };

        const savedIndex = await this.#safeGet('images', 'index.json');
        this.artworksIndex = (savedIndex && typeof savedIndex === 'object') ? savedIndex : {};
    }

    async #safeGet(table, key) {
        try {
            return await this.db.get(table, key);
        } catch {
            return null;
        }
    }

    getBadgeEvaluation() {
        return evaluateBadges(this.stats, COLORING_PAGES);
    }

    async saveStats() {
        const before = new Set(this.stats.badges || []);
        this.stats.lastActiveAt = new Date().toISOString();
        const evalRes = evaluateBadges(this.stats, COLORING_PAGES);
        this.stats.badges = evalRes.earnedIds;
        await this.db.set('scores', 'stats.json', this.stats);

        const newlyUnlocked = evalRes.details.filter((b) => b.earned && !before.has(b.id));
        if (newlyUnlocked.length > 0 && typeof this.onBadgeUnlocked === 'function') {
            this.onBadgeUnlocked(newlyUnlocked);
        }
        return this.stats;
    }

    async saveSettings(patch = {}) {
        this.settings = { ...this.settings, ...patch };
        await this.db.set('notes', 'settings.json', this.settings);
        return this.settings;
    }

    async loadMusicState() {
        return this.#safeGet('notes', 'music-state.json');
    }

    async saveMusicState(musicState) {
        if (!musicState || typeof musicState !== 'object') return null;
        try {
            await this.db.set('notes', 'music-state.json', musicState);
        } catch {
            // Keep silent if OPFS is mid-teardown; localStorage mirror already has the state
        }
        return musicState;
    }

    async recordAction({ pageId, actionType, toolId, swatchId, swatchMode }) {
        addUnique(this.stats.pagesStarted, pageId);
        addUnique(this.stats.toolsUsed, toolId);

        if (actionType === 'fill') this.stats.totalFills += 1;
        else if (actionType === 'stroke') this.stats.totalStrokes += 1;
        if (toolId === 'eraser') this.stats.refinements = (this.stats.refinements || 0) + 1;

        if (swatchMode === 'glitter') {
            this.stats.glitterUses += 1;
            addUnique(this.stats.glitterSwatchesUsed, swatchId);
        } else if (swatchMode === 'texture') {
            this.stats.textureUses += 1;
            addUnique(this.stats.textureSwatchesUsed, swatchId);
        } else if (swatchMode === 'normal' && toolId !== 'eraser') {
            addUnique(this.stats.normalColorsUsed, swatchId);
        }

        if (swatchId && toolId !== 'eraser') {
            this.stats.colorCounts[swatchId] = (this.stats.colorCounts[swatchId] || 0) + 1;
        }
        return this.saveStats();
    }

    async recordHabit(kind) {
        if (kind === 'photo') this.stats.photosSaved = (this.stats.photosSaved || 0) + 1;
        else if (kind === 'zoom') this.stats.zoomUses = (this.stats.zoomUses || 0) + 1;
        else if (kind === 'zen') this.stats.zenUses = (this.stats.zenUses || 0) + 1;
        else if (kind === 'peek') this.stats.refPeeks = (this.stats.refPeeks || 0) + 1;
        else if (kind === 'undo') this.stats.refinements = (this.stats.refinements || 0) + 1;
        else return this.stats;
        return this.saveStats();
    }

    async addColoringSeconds(deltaSec) {
        if (!deltaSec || deltaSec <= 0) return;
        this.stats.secondsColored = Math.round((this.stats.secondsColored || 0) + deltaSec);
        await this.saveStats();
    }

    async saveArtwork(pageId, { colorDataUrl, compositeDataUrl, title }) {
        const key = `artwork-${pageId}.json`;
        const record = {
            pageId,
            title: title || pageId,
            colorDataUrl,
            compositeDataUrl,
            updatedAt: new Date().toISOString()
        };
        await this.db.set('images', key, record);
        this.artworksIndex[pageId] = {
            pageId,
            title: record.title,
            updatedAt: record.updatedAt,
            thumbDataUrl: compositeDataUrl
        };
        await this.db.set('images', 'index.json', this.artworksIndex);

        addUnique(this.stats.pagesStarted, pageId);
        addUnique(this.stats.pagesSaved, pageId);
        await this.saveStats();
        return record;
    }

    async loadArtwork(pageId) {
        return this.#safeGet('images', `artwork-${pageId}.json`);
    }

    async deleteArtwork(pageId) {
        try {
            await this.db.delete('images', `artwork-${pageId}.json`);
        } catch {
            // ignore missing record
        }
        delete this.artworksIndex[pageId];
        await this.db.set('images', 'index.json', this.artworksIndex);
        this.stats.pagesSaved = (this.stats.pagesSaved || []).filter((id) => id !== pageId);
        await this.saveStats();
    }

    async clearAllLocalData() {
        if (typeof this.db.clearAllStorage === 'function') {
            await this.db.clearAllStorage();
        }
        this.stats = clone(DEFAULT_STATS);
        this.settings = clone(DEFAULT_SETTINGS);
        this.artworksIndex = {};
        if (window.dbopfs && this.db === window.dbopfs) {
            await this.saveStats();
            await this.saveSettings();
        }
    }

    async getDiagnostics() {
        let usageBytes = null;
        let quotaBytes = null;
        if (navigator.storage?.estimate) {
            try {
                const est = await navigator.storage.estimate();
                usageBytes = typeof est.usage === 'number' ? est.usage : null;
                quotaBytes = typeof est.quota === 'number' ? est.quota : null;
            } catch {
                // ignore estimate restrictions
            }
        }
        return {
            engine: this.engine,
            applicationId: this.applicationId,
            storagePath: this.storagePath,
            persisted: this.persisted,
            savedPagesCount: Object.keys(this.artworksIndex).length,
            usageBytes,
            quotaBytes,
            networkUploadsBytes: 0,
            cloudAccounts: 0,
            trackersOrAds: 0
        };
    }

    exportLocalSummaryJson() {
        return JSON.stringify(
            {
                app: "Starbeard's Coloring Studio",
                exportedAt: new Date().toISOString(),
                privacy: '100% local on-device export from DBOPFS. Never uploaded.',
                stats: this.stats,
                settings: this.settings,
                savedArtworkPages: Object.keys(this.artworksIndex)
            },
            null,
            2
        );
    }
}
