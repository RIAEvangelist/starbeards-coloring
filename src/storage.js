// Local-only, sandboxed storage powered by DBOPFS (Origin Private File System).
// Nothing is ever sent to any server, cloud, analytics service, or external host.

const DEFAULT_STATS = Object.freeze({
    pagesStarted: [],
    pagesSaved: [],
    totalStrokes: 0,
    totalFills: 0,
    glitterUses: 0,
    textureUses: 0,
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
    brushSize: 22,
    lastPageId: 'juliet-and-uni'
});

function clone(value) {
    return JSON.parse(JSON.stringify(value));
}

function computeBadges(stats) {
    const earned = new Set(stats.badges || []);
    if ((stats.totalStrokes + stats.totalFills) >= 1) earned.add('first-star');
    if (stats.glitterUses >= 3) earned.add('glitter-captain');
    if (stats.textureUses >= 3) earned.add('texture-voyager');
    if ((stats.pagesSaved || []).length >= 1) earned.add('gallery-keeper');
    if ((stats.pagesSaved || []).length >= 3) earned.add('starbeard-artist');
    if (Object.keys(stats.colorCounts || {}).length >= 8) earned.add('rainbow-uni');
    return Array.from(earned);
}

class MemoryFallbackStore {
    constructor() {
        this.tables = { images: {}, scores: {}, notes: {} };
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
        this.tables = { images: {}, scores: {}, notes: {} };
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
        this.stats.badges = computeBadges(this.stats);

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

    async saveStats() {
        this.stats.lastActiveAt = new Date().toISOString();
        this.stats.badges = computeBadges(this.stats);
        await this.db.set('scores', 'stats.json', this.stats);
        return this.stats;
    }

    async saveSettings(patch = {}) {
        this.settings = { ...this.settings, ...patch };
        await this.db.set('notes', 'settings.json', this.settings);
        return this.settings;
    }

    async recordAction({ pageId, actionType, swatchId, swatchMode }) {
        if (pageId && !this.stats.pagesStarted.includes(pageId)) {
            this.stats.pagesStarted.push(pageId);
        }
        if (actionType === 'fill') this.stats.totalFills += 1;
        else if (actionType === 'stroke') this.stats.totalStrokes += 1;

        if (swatchMode === 'glitter') this.stats.glitterUses += 1;
        if (swatchMode === 'texture') this.stats.textureUses += 1;
        if (swatchId) {
            this.stats.colorCounts[swatchId] = (this.stats.colorCounts[swatchId] || 0) + 1;
        }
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

        if (!this.stats.pagesSaved.includes(pageId)) {
            this.stats.pagesSaved.push(pageId);
        }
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
        // Re-initialize default state cleanly
        this.stats = clone(DEFAULT_STATS);
        this.settings = clone(DEFAULT_SETTINGS);
        this.artworksIndex = {};
        if (window.dbopfs && this.db === window.dbopfs) {
            // Ensure default directories exist after clearAllStorage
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
