// Starbeard's Coloring — Native Mobile PWA Controller (Concepts A + B + C synthesis)

import { NORMAL_COLORS, GLITTER_SWATCHES, TEXTURE_SWATCHES, getTextureTile } from './palettes.js';
import { COLORING_PAGES } from './pages.js';
import { ColoringEngine } from './coloring-engine.js';
import { LocalColoringStore } from './storage.js';
import { createParentHub } from './parent-hub.js';

const BADGE_META = [
    { id: 'first-star', icon: '✦', label: 'First Star', desc: 'Color your very first spot' },
    { id: 'glitter-captain', icon: '✧', label: 'Glitter Captain', desc: 'Use Starwater glitter 3 times' },
    { id: 'texture-voyager', icon: '❖', label: 'Texture Voyager', desc: 'Paint with 3 Starbeard textures' },
    { id: 'gallery-keeper', icon: '★', label: 'Gallery Keeper', desc: 'Save your first artwork' },
    { id: 'starbeard-artist', icon: '♛', label: 'Master Artist', desc: 'Save 3 Starbeard pages' },
    { id: 'rainbow-uni', icon: '☾', label: 'Uni Rainbow', desc: 'Explore 8 different swatches' }
];

const BRUSH_DOTS = [
    { label: 'Fine', px: 10, dot: 7 },
    { label: 'Medium', px: 22, dot: 12 },
    { label: 'Big', px: 42, dot: 17 }
];

function installDialogLightDismissFallback() {
    if ('closedBy' in HTMLDialogElement.prototype) return;
    const isOutside = (e, dialog) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    for (const dialog of document.querySelectorAll('dialog[closedby="any"]')) {
        let pressedOutside = false;
        dialog.addEventListener('pointerdown', (e) => { pressedOutside = isOutside(e, dialog); });
        dialog.addEventListener('pointerup', (e) => { if (pressedOutside && isOutside(e, dialog)) dialog.close(); });
    }
}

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
            const steps = { ArrowRight: 1, ArrowLeft: -1 };
            let next = -1;
            if (event.key in steps) next = (idx + steps[event.key] + currentItems.length) % currentItems.length;
            else if (event.key === 'Home') next = 0;
            else if (event.key === 'End') next = currentItems.length - 1;
            if (next !== -1) {
                event.preventDefault();
                currentItems[next].focus();
            }
        });
    }
}

// Starwater crystal jar SVG icon for Glitter Jars (Concept B)
function glitterJarSvg(swatch) {
    const c1 = swatch.tones[0] || swatch.base;
    const c2 = swatch.tones[1] || '#ffffff';
    const c3 = swatch.tones[2] || swatch.base;
    const gradId = `jar-${swatch.id}`;
    return `
        <svg viewBox="0 0 36 42" width="32" height="36" aria-hidden="true">
            <defs>
                <linearGradient id="${gradId}" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="${c1}"/>
                    <stop offset="50%" stop-color="${c2}"/>
                    <stop offset="100%" stop-color="${c3}"/>
                </linearGradient>
            </defs>
            <polygon points="18,2 23,6 20,10 16,10 13,6" fill="#ffd36b" stroke="#fff3c4" stroke-width="1"/>
            <rect x="14" y="10" width="8" height="4" rx="1.5" fill="#d7e4ff" stroke="#ffffff" stroke-width="0.8"/>
            <rect x="7" y="14" width="22" height="24" rx="7" fill="url(#${gradId})" stroke="rgba(255,255,255,0.75)" stroke-width="1.6"/>
            <path d="M11 19v13" stroke="rgba(255,255,255,0.55)" stroke-width="2" stroke-linecap="round"/>
            <circle cx="21" cy="22" r="1.7" fill="#ffffff"/>
            <circle cx="16" cy="29" r="1.4" fill="#fff9c4"/>
            <circle cx="23" cy="31" r="1.2" fill="#ffffff"/>
        </svg>
    `;
}

const texturePreviewCache = new Map();
function getTexturePreviewUrl(swatch) {
    if (!texturePreviewCache.has(swatch.id)) {
        texturePreviewCache.set(swatch.id, getTextureTile(swatch).toDataURL('image/png'));
    }
    return texturePreviewCache.get(swatch.id);
}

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
        osc.frequency.exponentialRampToValueAtTime(freq * 1.25, now + 0.13);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.055, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.21);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.22);
    } catch {
        // Ignore until user interaction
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

    // Shelf elements
    const shelfView = document.querySelector('#shelf-view');
    const studioView = document.querySelector('#studio-view');
    const shelfTabs = Array.from(document.querySelectorAll('.shelf-tab'));
    const pageGrid = document.querySelector('#page-grid');
    const badgesPanel = document.querySelector('#badges-panel');
    const badgesList = document.querySelector('#badges-list');
    const statPagesCount = document.querySelector('#stat-pages-count');
    const statSparklesCount = document.querySelector('#stat-sparkles-count');
    const statBadgesCount = document.querySelector('#stat-badges-count');
    const statStorageBadge = document.querySelector('#stat-storage-badge');
    const btnParentHome = document.querySelector('#btn-parent-home');
    const btnOfflinePill = document.querySelector('#btn-offline-pill');

    // Studio elements
    const canvasStage = document.querySelector('#canvas-stage');
    const canvasViewport = document.querySelector('#canvas-viewport');
    const colorCanvas = document.querySelector('#coloring-canvas');
    const lineCanvas = document.querySelector('#lineart-canvas');
    const btnBack = document.querySelector('#btn-back-gallery');
    const btnUndo = document.querySelector('#btn-undo');
    const btnRedo = document.querySelector('#btn-redo');
    const btnZoomPill = document.querySelector('#btn-zoom-pill');
    const btnRefPeek = document.querySelector('#btn-ref-peek');
    const refPeekCard = document.querySelector('#ref-peek-card');
    const refPeekImg = document.querySelector('#ref-peek-img');
    const btnCloseRef = document.querySelector('#btn-close-ref');
    const btnSave = document.querySelector('#btn-save-artwork');
    const btnMoreActions = document.querySelector('#btn-more-actions');
    const btnZenToggle = document.querySelector('#btn-zen-toggle');
    const btnRestoreTray = document.querySelector('#btn-restore-tray');
    const restoreOrbSwatch = document.querySelector('#restore-orb-swatch');

    const artTray = document.querySelector('#art-tray');
    const toolButtons = Array.from(document.querySelectorAll('[data-tool]'));
    const modeButtons = Array.from(document.querySelectorAll('[data-swatch-mode]'));
    const sizeDotsGroup = document.querySelector('#brush-size-group');
    const btnExpandPalette = document.querySelector('#btn-expand-palette');
    const expandedPaletteBar = document.querySelector('#expanded-palette-bar');
    const activeSwatchChip = document.querySelector('#active-swatch-chip');
    const activeSwatchName = document.querySelector('#active-swatch-name');
    const brushSizeSlider = document.querySelector('#brush-size-slider');
    const swatchRibbon = document.querySelector('#swatch-ribbon');

    const pageActionsDialog = document.querySelector('#page-actions-dialog');
    const pageActionsSubtitle = document.querySelector('#page-actions-subtitle');
    const btnDownloadPng = document.querySelector('#btn-download-png');
    const btnParentStudio = document.querySelector('#btn-parent-studio');
    const btnClearPage = document.querySelector('#btn-clear-page');
    const clearPageDialog = document.querySelector('#clear-page-dialog');

    let activeFilter = 'all';
    let currentPage = COLORING_PAGES[0];
    let currentSwatchMode = 'normal';
    let selectedNormal = NORMAL_COLORS[0];
    let selectedGlitter = GLITTER_SWATCHES[1]; // Uni Rainbow Dust default
    let selectedTexture = TEXTURE_SWATCHES[0]; // Juliet's Star Coat default
    let saveTimer = null;
    let sessionStartedAt = 0;

    function applySettings(settings) {
        document.documentElement.classList.toggle('large-controls', Boolean(settings.largeControls));
        document.documentElement.classList.toggle('reduced-motion', Boolean(settings.reducedMotion));
        engine.setHighContrastLines(Boolean(settings.highContrastLines));
    }

    const engine = new ColoringEngine({
        stageEl: canvasStage,
        viewportEl: canvasViewport,
        colorCanvas,
        lineCanvas,
        onHistoryChange({ canUndo, canRedo }) {
            btnUndo.setAttribute('aria-disabled', canUndo ? 'false' : 'true');
            btnRedo.setAttribute('aria-disabled', canRedo ? 'false' : 'true');
        },
        onZoomChange(z) {
            btnZoomPill.textContent = z > 1.02 ? `${z.toFixed(1)}×` : '100%';
        },
        async onAction({ actionType, swatchId, swatchMode }) {
            playGentleChime(swatchMode === 'glitter' ? 'glitter' : 'fill', store.settings.soundEnabled);
            await store.recordAction({
                pageId: currentPage.id,
                actionType,
                swatchId,
                swatchMode
            });
            updateBadgesView();
            scheduleAutoSave();
        }
    });

    function scheduleAutoSave() {
        if (saveTimer) clearTimeout(saveTimer);
        saveTimer = setTimeout(() => { persistCurrentPage(false); }, 850);
    }

    async function persistCurrentPage(flash = true) {
        if (!currentPage) return;
        await store.saveArtwork(currentPage.id, {
            title: currentPage.title,
            colorDataUrl: engine.exportColorLayerDataUrl(),
            compositeDataUrl: engine.exportCompositeDataUrl(0.45)
        });
        updateBadgesView();
        if (flash) {
            playGentleChime('save', store.settings.soundEnabled);
            btnSave.classList.add('is-saved-flash');
            setTimeout(() => btnSave.classList.remove('is-saved-flash'), 650);
            announce(`Saved "${currentPage.title}" on this device.`);
        }
    }

    function updateBadgesView() {
        const savedCount = (store.stats.pagesSaved || []).length;
        const earned = new Set(store.stats.badges || []);
        statPagesCount.textContent = String(savedCount);
        statSparklesCount.textContent = String((store.stats.glitterUses || 0) + (store.stats.textureUses || 0));
        statBadgesCount.textContent = `${earned.size}/${BADGE_META.length}`;
        statStorageBadge.textContent = store.engine.includes('DBOPFS')
            ? 'Offline · Saved on Device (DBOPFS)'
            : 'Offline · Saved on Device';

        badgesList.replaceChildren();
        for (const b of BADGE_META) {
            const li = document.createElement('li');
            li.className = earned.has(b.id) ? 'badge-card is-earned' : 'badge-card';
            li.innerHTML = `
                <span class="badge-icon-orb" aria-hidden="true">${b.icon}</span>
                <div>
                    <strong>${b.label}</strong>
                    <small>${b.desc}</small>
                </div>
            `;
            badgesList.append(li);
        }
    }

    function renderShelf() {
        if (activeFilter === 'badges') {
            pageGrid.hidden = true;
            badgesPanel.hidden = false;
            updateBadgesView();
            return;
        }
        badgesPanel.hidden = true;
        pageGrid.hidden = false;

        const filtered = COLORING_PAGES.filter((page) => {
            if (activeFilter === 'saved') return Boolean(store.artworksIndex[page.id]);
            if (activeFilter === 'adventures' || activeFilter === 'ships') return page.category === activeFilter;
            return true;
        });

        const frag = document.createDocumentFragment();
        if (filtered.length === 0) {
            const empty = document.createElement('div');
            empty.className = 'empty-shelf';
            empty.innerHTML = `<p>No saved drawings yet — tap any Starbeard page in <strong>All Pages</strong> to start coloring!</p>`;
            frag.append(empty);
        } else {
            for (const page of filtered) {
                const saved = store.artworksIndex[page.id];
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = saved ? 'page-card is-saved' : 'page-card';
                btn.dataset.openPage = page.id;

                const imgSrc = saved?.thumbDataUrl || page.src;
                btn.innerHTML = `
                    <div class="page-card-art">
                        <img src="${imgSrc}" alt="${page.title} coloring page" loading="lazy">
                        ${saved ? '<span class="saved-star-pill">★ Saved</span>' : ''}
                    </div>
                    <div class="page-card-caption">
                        <strong>${page.title}</strong>
                    </div>
                `;
                frag.append(btn);
            }
        }
        pageGrid.replaceChildren(frag);
    }

    async function openPage(pageId) {
        const found = COLORING_PAGES.find((p) => p.id === pageId) || COLORING_PAGES[0];
        currentPage = found;
        refPeekImg.src = found.refSrc;
        refPeekCard.hidden = true;
        btnRefPeek.setAttribute('aria-pressed', 'false');
        setZenMode(false);
        setPaletteExpanded(false);

        const saved = await store.loadArtwork(found.id);
        await engine.loadPage(found, saved?.colorDataUrl || null);
        await store.saveSettings({ lastPageId: found.id });

        shelfView.hidden = true;
        studioView.hidden = false;
        sessionStartedAt = Date.now();
        announce(`Opened ${found.title}.`);
    }

    async function returnToShelf() {
        if (sessionStartedAt) {
            const elapsed = Math.max(0, Math.round((Date.now() - sessionStartedAt) / 1000));
            sessionStartedAt = 0;
            await store.addColoringSeconds(elapsed);
        }
        await persistCurrentPage(false);
        studioView.hidden = true;
        shelfView.hidden = false;
        renderShelf();
        updateBadgesView();
    }

    function getActiveSwatch(mode) {
        if (mode === 'glitter') return selectedGlitter;
        if (mode === 'texture') return selectedTexture;
        return selectedNormal;
    }

    function syncActiveSwatchUi() {
        const sw = getActiveSwatch(currentSwatchMode);
        engine.setSwatch(sw, currentSwatchMode);
        activeSwatchName.textContent = sw.name;
        const bg = currentSwatchMode === 'normal'
            ? sw.hex
            : currentSwatchMode === 'texture'
                ? `url(${getTexturePreviewUrl(sw)}) center/cover`
                : sw.previewCss;
        activeSwatchChip.style.background = bg;
        restoreOrbSwatch.style.background = bg;
    }

    function renderSwatchRibbon() {
        const frag = document.createDocumentFragment();
        const active = getActiveSwatch(currentSwatchMode);

        if (currentSwatchMode === 'normal') {
            for (const item of NORMAL_COLORS) {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'swatch-pod';
                btn.setAttribute('aria-label', item.name);
                btn.setAttribute('title', item.name);
                btn.setAttribute('aria-pressed', item.id === active.id ? 'true' : 'false');
                btn.style.background = item.hex;
                btn.addEventListener('click', () => {
                    selectedNormal = item;
                    if (engine.tool === 'eraser') selectTool('fill');
                    syncActiveSwatchUi();
                    renderSwatchRibbon();
                    announce(item.name);
                });
                frag.append(btn);
            }
        } else if (currentSwatchMode === 'glitter') {
            for (const item of GLITTER_SWATCHES) {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'glitter-jar-btn';
                btn.setAttribute('aria-label', item.name);
                btn.setAttribute('title', item.name);
                btn.setAttribute('aria-pressed', item.id === active.id ? 'true' : 'false');
                const shortName = item.name.replace(/\s+(Glitter|Shimmer|Sparkle|Dust)$/i, '');
                btn.innerHTML = `${glitterJarSvg(item)}<span>${shortName}</span>`;
                btn.addEventListener('click', () => {
                    selectedGlitter = item;
                    if (engine.tool === 'eraser') selectTool('fill');
                    syncActiveSwatchUi();
                    renderSwatchRibbon();
                    announce(item.name);
                });
                frag.append(btn);
            }
        } else {
            for (const item of TEXTURE_SWATCHES) {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'texture-tile-btn';
                btn.setAttribute('aria-label', item.name);
                btn.setAttribute('title', item.name);
                btn.setAttribute('aria-pressed', item.id === active.id ? 'true' : 'false');
                const shortName = item.name.replace(/^Juliet’s\s+/i, '').split(' ')[0];
                btn.innerHTML = `<img src="${getTexturePreviewUrl(item)}" alt="" class="texture-tile-img" aria-hidden="true"><span>${shortName}</span>`;
                btn.addEventListener('click', () => {
                    selectedTexture = item;
                    if (engine.tool === 'eraser') selectTool('fill');
                    syncActiveSwatchUi();
                    renderSwatchRibbon();
                    announce(item.name);
                });
                frag.append(btn);
            }
        }

        swatchRibbon.replaceChildren(frag);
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
        renderSwatchRibbon();
    }

    function renderBrushDots() {
        const frag = document.createDocumentFragment();
        for (const d of BRUSH_DOTS) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'size-dot-btn';
            btn.setAttribute('aria-label', `${d.label} brush size`);
            btn.setAttribute('aria-pressed', Math.abs((store.settings.brushSize || 22) - d.px) < 6 ? 'true' : 'false');
            btn.innerHTML = `<span class="size-dot" style="width:${d.dot}px;height:${d.dot}px" aria-hidden="true"></span>`;
            btn.addEventListener('click', async () => {
                engine.setBrushSize(d.px);
                brushSizeSlider.value = String(d.px);
                await store.saveSettings({ brushSize: d.px });
                renderBrushDots();
            });
            frag.append(btn);
        }
        sizeDotsGroup.replaceChildren(frag);
    }

    function setPaletteExpanded(expanded) {
        artTray.classList.toggle('is-expanded', expanded);
        expandedPaletteBar.hidden = !expanded;
        btnExpandPalette.setAttribute('aria-expanded', expanded ? 'true' : 'false');
    }

    function setZenMode(enabled) {
        studioView.classList.toggle('is-zen', enabled);
        btnZenToggle.setAttribute('aria-pressed', enabled ? 'true' : 'false');
        btnRestoreTray.hidden = !enabled;
    }

    // Event wiring
    shelfTabs.forEach((tab) => {
        tab.addEventListener('click', () => {
            activeFilter = tab.dataset.filter;
            shelfTabs.forEach((t) => t.setAttribute('aria-pressed', t === tab ? 'true' : 'false'));
            renderShelf();
        });
    });

    pageGrid.addEventListener('click', (event) => {
        const card = event.target.closest('[data-open-page]');
        if (card) openPage(card.dataset.openPage);
    });

    btnBack.addEventListener('click', () => returnToShelf());

    btnUndo.addEventListener('click', () => {
        if (btnUndo.getAttribute('aria-disabled') === 'true') return;
        if (engine.undo()) {
            scheduleAutoSave();
            announce('Undid step.');
        }
    });

    btnRedo.addEventListener('click', () => {
        if (btnRedo.getAttribute('aria-disabled') === 'true') return;
        if (engine.redo()) {
            scheduleAutoSave();
            announce('Redid step.');
        }
    });

    btnZoomPill.addEventListener('click', () => {
        if (engine.zoom > 1.05) {
            engine.resetZoom();
            announce('Zoom reset to 100%.');
        } else {
            engine.stepZoom(0.8);
            announce('Zoomed in for details.');
        }
    });

    btnRefPeek.addEventListener('click', () => {
        const show = refPeekCard.hidden;
        refPeekCard.hidden = !show;
        btnRefPeek.setAttribute('aria-pressed', show ? 'true' : 'false');
    });

    btnCloseRef.addEventListener('click', () => {
        refPeekCard.hidden = true;
        btnRefPeek.setAttribute('aria-pressed', 'false');
    });

    btnSave.addEventListener('click', () => persistCurrentPage(true));

    btnZenToggle.addEventListener('click', () => {
        setZenMode(!studioView.classList.contains('is-zen'));
    });

    btnRestoreTray.addEventListener('click', () => setZenMode(false));

    btnExpandPalette.addEventListener('click', () => {
        setPaletteExpanded(!artTray.classList.contains('is-expanded'));
    });

    brushSizeSlider.addEventListener('input', async () => {
        const val = Number(brushSizeSlider.value);
        engine.setBrushSize(val);
        await store.saveSettings({ brushSize: val });
        renderBrushDots();
    });

    toolButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            selectTool(btn.dataset.tool);
            announce(btn.getAttribute('aria-label'));
        });
    });

    modeButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            selectSwatchMode(btn.dataset.swatchMode);
        });
    });

    btnMoreActions.addEventListener('click', () => {
        pageActionsSubtitle.textContent = `${currentPage.title} · ${currentPage.book}`;
        pageActionsDialog.showModal();
    });

    pageActionsDialog.addEventListener('close', () => { pageActionsDialog.returnValue = ''; });

    btnDownloadPng.addEventListener('click', () => {
        pageActionsDialog.close();
        const url = engine.exportCompositeDataUrl(1);
        const a = document.createElement('a');
        a.href = url;
        a.download = `starbeard-${currentPage.id}.png`;
        a.click();
        playGentleChime('save', store.settings.soundEnabled);
        announce('Downloaded PNG image.');
    });

    btnClearPage.addEventListener('click', () => {
        pageActionsDialog.close();
        clearPageDialog.showModal();
    });

    clearPageDialog.addEventListener('close', async () => {
        const val = clearPageDialog.returnValue;
        clearPageDialog.returnValue = '';
        if (val === 'clear') {
            engine.clearPaper(true);
            await persistCurrentPage(false);
            announce('Page cleared.');
        }
    });

    const parentHub = createParentHub({
        store,
        onSettingsChange(settings) { applySettings(settings); },
        async onDataCleared() {
            engine.clearPaper(false);
            if (currentPage && !studioView.hidden) await engine.loadPage(currentPage, null);
            renderShelf();
            updateBadgesView();
        },
        announce
    });

    btnParentHome.addEventListener('click', () => parentHub.openGate());
    btnOfflinePill.addEventListener('click', () => parentHub.openGate());
    btnParentStudio.addEventListener('click', () => {
        pageActionsDialog.close();
        parentHub.openGate();
    });

    // Boot state
    applySettings(store.settings);
    const initSize = store.settings.brushSize || 22;
    engine.setBrushSize(initSize);
    brushSizeSlider.value = String(initSize);
    selectTool('fill');
    selectSwatchMode('normal');
    renderBrushDots();
    renderShelf();
    updateBadgesView();

    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === '127.0.0.1' || location.hostname === 'localhost')) {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
}

boot();
