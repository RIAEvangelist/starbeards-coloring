// Main controller for Starbeard's Coloring Studio PWA.
// Uses native <dialog> light-dismiss fallback, focusgroup toolbar fallback,
// authentic DBOPFS on-device storage, and 100% offline canvas coloring.

import { NORMAL_COLORS, GLITTER_SWATCHES, TEXTURE_SWATCHES } from './palettes.js';
import { COLORING_PAGES, renderPageThumbnail } from './pages.js';
import { ColoringEngine } from './coloring-engine.js';
import { LocalColoringStore } from './storage.js';
import { createParentHub } from './parent-hub.js';

const BADGE_META = {
    'first-star': { icon: '✦', label: 'First Star Colored' },
    'glitter-captain': { icon: '✧', label: 'Glitter Captain' },
    'texture-voyager': { icon: '❖', label: 'Texture Voyager' },
    'gallery-keeper': { icon: '★', label: 'Gallery Keeper' },
    'starbeard-artist': { icon: '♛', label: 'Master Starbeard Artist' },
    'rainbow-uni': { icon: '☾', label: 'Uni Rainbow Explorer' }
};

const BRUSH_SIZES = [
    { id: 'sm', label: 'Fine', px: 10 },
    { id: 'md', label: 'Medium', px: 22 },
    { id: 'lg', label: 'Big', px: 38 },
    { id: 'xl', label: 'Jumbo', px: 56 }
];

// Progressive fallback for <dialog closedby="any"> where unsupported (Modern Web Guidance)
function installDialogLightDismissFallback() {
    if ('closedBy' in HTMLDialogElement.prototype) return;
    const isOutside = (e, dialog) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    for (const dialog of document.querySelectorAll('dialog[closedby="any"]')) {
        let pressedOutside = false;
        dialog.addEventListener('pointerdown', (e) => {
            pressedOutside = isOutside(e, dialog);
        });
        dialog.addEventListener('pointerup', (e) => {
            if (pressedOutside && isOutside(e, dialog)) dialog.close();
        });
    }
}

// Progressive fallback for focusgroup on role="toolbar" where unsupported (Modern Web Guidance)
function installToolbarFocusgroupFallback() {
    if ('focusGroup' in HTMLElement.prototype) return;
    for (const bar of document.querySelectorAll('[role="toolbar"][focusgroup]')) {
        const getItems = () => Array.from(bar.querySelectorAll('button:not([hidden])'));
        const items = getItems();
        items.forEach((b, i) => { b.tabIndex = i === 0 ? 0 : -1; });

        bar.addEventListener('focusin', ({ target }) => {
            const currentItems = getItems();
            if (currentItems.includes(target)) {
                currentItems.forEach((b) => { b.tabIndex = b === target ? 0 : -1; });
            }
        });

        bar.addEventListener('keydown', (event) => {
            const currentItems = getItems();
            const idx = currentItems.indexOf(document.activeElement);
            if (idx === -1) return;
            const vertical = bar.getAttribute('aria-orientation') === 'vertical';
            const rtl = getComputedStyle(bar).direction === 'rtl';
            const steps = vertical
                ? { ArrowDown: 1, ArrowUp: -1 }
                : { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 };

            let next = -1;
            if (event.key in steps) {
                next = (idx + steps[event.key] + currentItems.length) % currentItems.length;
            } else if (event.key === 'Home') {
                next = 0;
            } else if (event.key === 'End') {
                next = currentItems.length - 1;
            }
            if (next !== -1) {
                event.preventDefault();
                currentItems[next].focus();
            }
        });
    }
}

// Local procedural chime (zero network/audio assets)
let audioCtx = null;
function playGentleChime(kind, enabled) {
    if (!enabled) return;
    try {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        if (!audioCtx) audioCtx = new Ctx();
        if (audioCtx.state === 'suspended') audioCtx.resume();

        const now = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = kind === 'glitter' ? 'triangle' : 'sine';
        const freq = kind === 'save' ? 660 : kind === 'glitter' ? 880 : 523.25;
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.25, now + 0.14);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.06, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.24);
    } catch {
        // Ignore audio restrictions until user gesture
    }
}

async function boot() {
    installDialogLightDismissFallback();
    installToolbarFocusgroupFallback();

    const statusLive = document.querySelector('#studio-status');
    const announce = (msg) => {
        statusLive.textContent = '';
        requestAnimationFrame(() => { statusLive.textContent = msg; });
    };

    const store = await new LocalColoringStore().init();

    // DOM elements
    const galleryView = document.querySelector('#gallery-view');
    const studioView = document.querySelector('#studio-view');
    const pageGrid = document.querySelector('#page-grid');
    const badgesList = document.querySelector('#badges-list');
    const statPagesCount = document.querySelector('#stat-pages-count');
    const statSparklesCount = document.querySelector('#stat-sparkles-count');
    const statStorageBadge = document.querySelector('#stat-storage-badge');

    const studioPageTitle = document.querySelector('#studio-page-title');
    const studioPageBook = document.querySelector('#studio-page-book');
    const btnBackGallery = document.querySelector('#btn-back-gallery');
    const btnParentFromHome = document.querySelector('#btn-parent-home');
    const btnParentFromStudio = document.querySelector('#btn-parent-studio');

    const colorCanvas = document.querySelector('#coloring-canvas');
    const lineCanvas = document.querySelector('#lineart-canvas');
    const toolButtons = Array.from(document.querySelectorAll('[data-tool]'));
    const modeButtons = Array.from(document.querySelectorAll('[data-swatch-mode]'));
    const swatchGrid = document.querySelector('#swatch-grid');
    const activeSwatchChip = document.querySelector('#active-swatch-chip');
    const activeSwatchName = document.querySelector('#active-swatch-name');
    const sizeGroup = document.querySelector('#brush-size-group');

    const btnUndo = document.querySelector('#btn-undo');
    const btnRedo = document.querySelector('#btn-redo');
    const btnSave = document.querySelector('#btn-save-artwork');
    const btnDownload = document.querySelector('#btn-download-png');
    const btnClearPage = document.querySelector('#btn-clear-page');
    const clearPageDialog = document.querySelector('#clear-page-dialog');

    let currentPage = COLORING_PAGES[0];
    let currentSwatchMode = 'normal';
    let selectedNormal = NORMAL_COLORS[0];
    let selectedGlitter = GLITTER_SWATCHES[0];
    let selectedTexture = TEXTURE_SWATCHES[0];
    let saveTimer = null;
    let sessionStartedAt = 0;

    function applySettings(settings) {
        document.documentElement.classList.toggle('large-controls', Boolean(settings.largeControls));
        document.documentElement.classList.toggle('reduced-motion', Boolean(settings.reducedMotion));
        engine.setHighContrastLines(Boolean(settings.highContrastLines));
    }

    const engine = new ColoringEngine({
        colorCanvas,
        lineCanvas,
        onHistoryChange({ canUndo, canRedo }) {
            btnUndo.setAttribute('aria-disabled', canUndo ? 'false' : 'true');
            btnRedo.setAttribute('aria-disabled', canRedo ? 'false' : 'true');
        },
        async onAction({ actionType, swatchId, swatchMode }) {
            playGentleChime(swatchMode === 'glitter' ? 'glitter' : 'fill', store.settings.soundEnabled);
            await store.recordAction({
                pageId: currentPage.id,
                actionType,
                swatchId,
                swatchMode
            });
            updateHomeStats();
            scheduleAutoSave();
        }
    });

    function scheduleAutoSave() {
        if (saveTimer) clearTimeout(saveTimer);
        saveTimer = setTimeout(async () => {
            await persistCurrentPage(false);
        }, 900);
    }

    async function persistCurrentPage(explicitToast = true) {
        if (!currentPage) return;
        await store.saveArtwork(currentPage.id, {
            title: currentPage.title,
            colorDataUrl: engine.exportColorLayerDataUrl(),
            compositeDataUrl: engine.exportCompositeDataUrl()
        });
        updateHomeStats();
        renderGallery();
        if (explicitToast) {
            playGentleChime('save', store.settings.soundEnabled);
            announce(`Saved "${currentPage.title}" privately on this device.`);
        }
    }

    function updateHomeStats() {
        statPagesCount.textContent = String((store.stats.pagesSaved || []).length);
        statSparklesCount.textContent = String((store.stats.glitterUses || 0) + (store.stats.textureUses || 0));
        statStorageBadge.textContent = store.engine.includes('DBOPFS')
            ? 'DBOPFS Local Sandbox Active · 0 Uploads'
            : 'Local Sandbox Active · 0 Uploads';

        badgesList.replaceChildren();
        const earned = new Set(store.stats.badges || []);
        for (const [id, info] of Object.entries(BADGE_META)) {
            const li = document.createElement('li');
            li.className = earned.has(id) ? 'badge-pill is-earned' : 'badge-pill';
            li.innerHTML = `<span aria-hidden="true">${info.icon}</span><span>${info.label}</span>`;
            badgesList.append(li);
        }
    }

    // Thumbnail cache for fast gallery rendering
    const baseThumbnails = new Map();
    function getBaseThumbnail(page) {
        if (!baseThumbnails.has(page.id)) {
            baseThumbnails.set(page.id, renderPageThumbnail(page, 360, 270));
        }
        return baseThumbnails.get(page.id);
    }

    function renderGallery() {
        const frag = document.createDocumentFragment();
        for (const page of COLORING_PAGES) {
            const saved = store.artworksIndex[page.id];
            const card = document.createElement('article');
            card.className = 'page-card';
            card.style.setProperty('--card-accent', page.accent);

            const thumbSrc = saved?.thumbDataUrl || getBaseThumbnail(page);
            const statusLabel = saved ? 'Saved on device' : page.badge;

            card.innerHTML = `
                <button type="button" class="page-card-trigger" data-open-page="${page.id}">
                    <div class="page-thumb-frame">
                        <img src="${thumbSrc}" alt="Coloring page preview: ${page.title}" width="360" height="270" loading="lazy">
                        <span class="page-badge ${saved ? 'is-saved' : ''}">${statusLabel}</span>
                    </div>
                    <div class="page-card-meta">
                        <p class="page-book">${page.book}</p>
                        <h2>${page.title}</h2>
                        <span class="page-cta">${saved ? 'Keep coloring →' : 'Start coloring →'}</span>
                    </div>
                </button>
            `;
            frag.append(card);
        }
        pageGrid.replaceChildren(frag);
    }

    async function openPage(pageId) {
        const found = COLORING_PAGES.find((p) => p.id === pageId) || COLORING_PAGES[0];
        currentPage = found;
        studioPageTitle.textContent = found.title;
        studioPageBook.textContent = found.book;

        const saved = await store.loadArtwork(found.id);
        await engine.loadPage(found, saved?.colorDataUrl || null);
        await store.saveSettings({ lastPageId: found.id });

        galleryView.hidden = true;
        studioView.hidden = false;
        sessionStartedAt = Date.now();
        announce(`Opened ${found.title}. Tap a shape with Magic Fill or draw with Brush, Crayon, or Glitter.`);
    }

    async function returnToGallery() {
        if (sessionStartedAt) {
            const elapsed = Math.max(0, Math.round((Date.now() - sessionStartedAt) / 1000));
            sessionStartedAt = 0;
            await store.addColoringSeconds(elapsed);
        }
        await persistCurrentPage(false);
        studioView.hidden = true;
        galleryView.hidden = false;
        renderGallery();
        updateHomeStats();
    }

    function getActiveSwatchForMode(mode) {
        if (mode === 'glitter') return selectedGlitter;
        if (mode === 'texture') return selectedTexture;
        return selectedNormal;
    }

    function syncActiveSwatchUi() {
        const swatch = getActiveSwatchForMode(currentSwatchMode);
        engine.setSwatch(swatch, currentSwatchMode);
        activeSwatchName.textContent = swatch.name;
        activeSwatchChip.style.background = currentSwatchMode === 'normal' ? swatch.hex : swatch.previewCss;
        activeSwatchChip.classList.toggle('is-glitter', currentSwatchMode === 'glitter');
    }

    function renderSwatches() {
        const list = currentSwatchMode === 'glitter'
            ? GLITTER_SWATCHES
            : currentSwatchMode === 'texture'
                ? TEXTURE_SWATCHES
                : NORMAL_COLORS;
        const current = getActiveSwatchForMode(currentSwatchMode);
        const frag = document.createDocumentFragment();

        for (const item of list) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = `swatch-btn swatch-${currentSwatchMode}`;
            btn.setAttribute('aria-label', item.name);
            btn.setAttribute('title', item.story ? `${item.name} — ${item.story}` : item.name);
            btn.setAttribute('aria-pressed', item.id === current.id ? 'true' : 'false');
            btn.style.background = currentSwatchMode === 'normal' ? item.hex : item.previewCss;

            btn.addEventListener('click', () => {
                if (currentSwatchMode === 'glitter') selectedGlitter = item;
                else if (currentSwatchMode === 'texture') selectedTexture = item;
                else selectedNormal = item;

                if (engine.tool === 'eraser') selectTool('fill');
                syncActiveSwatchUi();
                renderSwatches();
                announce(`Selected ${item.name}.`);
            });

            frag.append(btn);
        }
        swatchGrid.replaceChildren(frag);
    }

    function selectTool(toolId) {
        engine.setTool(toolId);
        for (const btn of toolButtons) {
            btn.setAttribute('aria-pressed', btn.dataset.tool === toolId ? 'true' : 'false');
        }
        if (toolId === 'glitter' && currentSwatchMode !== 'glitter') {
            selectSwatchMode('glitter');
        }
    }

    function selectSwatchMode(mode) {
        currentSwatchMode = mode;
        for (const btn of modeButtons) {
            btn.setAttribute('aria-pressed', btn.dataset.swatchMode === mode ? 'true' : 'false');
        }
        syncActiveSwatchUi();
        renderSwatches();
    }

    function renderBrushSizes() {
        const frag = document.createDocumentFragment();
        for (const sz of BRUSH_SIZES) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'size-btn';
            btn.setAttribute('aria-label', `${sz.label} brush size`);
            btn.setAttribute('title', `${sz.label} (${sz.px}px)`);
            btn.setAttribute('aria-pressed', store.settings.brushSize === sz.px ? 'true' : 'false');
            const dotSize = Math.max(8, Math.round(sz.px * 0.44));
            btn.innerHTML = `<span class="size-dot" style="width:${dotSize}px;height:${dotSize}px" aria-hidden="true"></span>`;
            btn.addEventListener('click', async () => {
                engine.setBrushSize(sz.px);
                await store.saveSettings({ brushSize: sz.px });
                sizeGroup.querySelectorAll('.size-btn').forEach((el) => el.setAttribute('aria-pressed', 'false'));
                btn.setAttribute('aria-pressed', 'true');
                announce(`${sz.label} brush size.`);
            });
            frag.append(btn);
        }
        sizeGroup.replaceChildren(frag);
    }

    // Event bindings
    pageGrid.addEventListener('click', (event) => {
        const trigger = event.target.closest('[data-open-page]');
        if (trigger) openPage(trigger.dataset.openPage);
    });

    btnBackGallery.addEventListener('click', () => { returnToGallery(); });

    toolButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            selectTool(btn.dataset.tool);
            announce(`Tool: ${btn.getAttribute('aria-label')}`);
        });
    });

    modeButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            selectSwatchMode(btn.dataset.swatchMode);
            announce(`${btn.textContent.trim()} palette selected.`);
        });
    });

    btnUndo.addEventListener('click', () => {
        if (btnUndo.getAttribute('aria-disabled') === 'true') return;
        if (engine.undo()) {
            scheduleAutoSave();
            announce('Undid last step.');
        }
    });

    btnRedo.addEventListener('click', () => {
        if (btnRedo.getAttribute('aria-disabled') === 'true') return;
        if (engine.redo()) {
            scheduleAutoSave();
            announce('Redid step.');
        }
    });

    btnSave.addEventListener('click', () => {
        persistCurrentPage(true);
    });

    btnDownload.addEventListener('click', () => {
        const url = engine.exportCompositeDataUrl();
        const a = document.createElement('a');
        a.href = url;
        a.download = `starbeard-${currentPage.id}.png`;
        a.click();
        playGentleChime('save', store.settings.soundEnabled);
        announce(`Downloaded ${currentPage.title} as PNG to your device.`);
    });

    btnClearPage.addEventListener('click', () => {
        clearPageDialog.showModal();
    });

    clearPageDialog.addEventListener('close', async () => {
        const val = clearPageDialog.returnValue;
        clearPageDialog.returnValue = '';
        if (val === 'clear') {
            engine.clearPaper(true);
            await persistCurrentPage(false);
            announce('Page cleared back to fresh paper.');
        }
    });

    // Parent & Teacher Hub
    const parentHub = createParentHub({
        store,
        onSettingsChange(settings) {
            applySettings(settings);
        },
        async onDataCleared() {
            engine.clearPaper(false);
            if (currentPage) await engine.loadPage(currentPage, null);
            renderGallery();
            updateHomeStats();
        },
        announce
    });

    btnParentFromHome.addEventListener('click', () => parentHub.openGate());
    btnParentFromStudio.addEventListener('click', () => parentHub.openGate());

    // Initial render
    applySettings(store.settings);
    engine.setBrushSize(store.settings.brushSize || 22);
    selectTool('fill');
    selectSwatchMode('normal');
    renderBrushSizes();
    renderGallery();
    updateHomeStats();

    // Register offline-first Service Worker for PWA / Play Store TWA
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === '127.0.0.1' || location.hostname === 'localhost')) {
        navigator.serviceWorker.register('./sw.js').catch((err) => {
            console.warn('[Starbeard Coloring] Service Worker registration skipped:', err);
        });
    }
}

boot();
