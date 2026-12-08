// Starbeard's Coloring — Native Mobile PWA Controller
// Starling Academy tools, Starwater Crystal Glitter Jars, 80 canon Starbeard pages,
// DBOPFS on-device saving, and one-tap Save Photo / Download PNG!

import { NORMAL_COLORS, GLITTER_SWATCHES, TEXTURE_SWATCHES, getTextureTile } from './palettes.js';
import { COLORING_PAGES, loadLineArtImage, CANVAS_WIDTH, CANVAS_HEIGHT } from './pages.js';
import { BADGE_GROUPS, BADGE_TIERS, EXPLORER_BADGES } from './badges.js';
import { ColoringEngine } from './coloring-engine.js';
import { LocalColoringStore } from './storage.js';
import { createParentHub } from './parent-hub.js';
import { initPwaClient } from './pwa-client.js';
import { createMusicPlayer } from './music-player.js';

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

let supportsDisplayTransition;
function canTransitionDisplay() {
    if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
    if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
        return false;
    }
    const probe = document.createElement('div');
    probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
    document.body.appendChild(probe);
    getComputedStyle(probe).display;
    probe.style.display = 'none';
    supportsDisplayTransition = getComputedStyle(probe).display === 'block';
    probe.remove();
    return supportsDisplayTransition;
}

function showAnimatedElement(el) {
    if (!el) return;
    el.removeAttribute('data-closing');
    el.hidden = false;
}

async function hideAnimatedElement(el) {
    if (!el || el.hidden || el.hasAttribute('data-closing')) return;
    if (canTransitionDisplay()) {
        el.hidden = true;
        return;
    }
    el.setAttribute('data-closing', '');
    const animations = el.getAnimations ? el.getAnimations() : [];
    if (animations.length > 0) {
        await Promise.race([
            Promise.allSettled(animations.map((a) => a.finished)),
            new Promise((r) => setTimeout(r, 1000))
        ]);
    }
    if (el.hasAttribute('data-closing')) {
        el.removeAttribute('data-closing');
        el.hidden = true;
    }
}

const texturePreviewCache = new Map();
function getTexturePreviewUrl(swatch) {
    if (!texturePreviewCache.has(swatch.id)) {
        texturePreviewCache.set(swatch.id, getTextureTile(swatch).toDataURL('image/png'));
    }
    return texturePreviewCache.get(swatch.id);
}

// Save Photo / Download PNG helper:
// Uses native mobile Share Sheet ("Save to Photos") when supported, falling back to direct PNG download.
async function savePhotoToDevice(dataUrl, filename, title) {
    try {
        const res = await fetch(dataUrl);
        const blob = await res.blob();
        const file = new File([blob], filename, { type: 'image/png' });

        if (navigator.canShare && navigator.canShare({ files: [file] }) && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) {
            await navigator.share({
                title: `Starbeard's Coloring — ${title}`,
                files: [file]
            });
            return 'shared';
        }

        const blobUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = filename;
        document.body.append(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(blobUrl), 2000);
        return 'downloaded';
    } catch (err) {
        if (err?.name === 'AbortError') return 'cancelled';
        // Fallback direct dataUrl download
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = filename;
        a.click();
        return 'downloaded';
    }
}

// Composite a full-res 960x1280 PNG from a saved DBOPFS record directly from the Book Shelf
async function buildFullResPhotoFromSaved(page, savedRecord) {
    const out = document.createElement('canvas');
    out.width = CANVAS_WIDTH;
    out.height = CANVAS_HEIGHT;
    const ctx = out.getContext('2d');
    ctx.fillStyle = '#fffdf8';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    if (savedRecord?.colorDataUrl) {
        await new Promise((resolve) => {
            const img = new Image();
            img.onload = () => { ctx.drawImage(img, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT); resolve(); };
            img.onerror = resolve;
            img.src = savedRecord.colorDataUrl;
        });
    }
    const lineImg = await loadLineArtImage(page.src);
    ctx.drawImage(lineImg, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    return out.toDataURL('image/png');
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
    const studioToast = document.querySelector('#studio-toast');
    let toastTimer = null;

    const showToast = (msg) => {
        if (!studioToast) return;
        studioToast.textContent = msg;
        studioToast.hidden = false;
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(() => { studioToast.hidden = true; }, 2100);
    };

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
    const badgeGroupTabs = document.querySelector('#badge-group-tabs');
    const badgesList = document.querySelector('#badges-list');
    const badgeDetailDialog = document.querySelector('#badge-detail-dialog');
    const badgeDetailHero = badgeDetailDialog?.querySelector('.badge-detail-hero');
    const badgeDetailImg = document.querySelector('#badge-detail-img');
    const badgeDetailTier = document.querySelector('#badge-detail-tier');
    const badgeDetailTitle = document.querySelector('#badge-detail-title');
    const badgeDetailHow = document.querySelector('#badge-detail-how');
    const badgeDetailBar = document.querySelector('#badge-detail-bar');
    const badgeDetailStatus = document.querySelector('#badge-detail-status');
    const statPagesCount = document.querySelector('#stat-pages-count');
    const statSparklesCount = document.querySelector('#stat-sparkles-count');
    const statBadgesCount = document.querySelector('#stat-badges-count');
    const statStorageBadge = document.querySelector('#stat-storage-badge');
    const floatingOfflineWrap = document.querySelector('#floating-offline-wrap');
    const btnParentHome = document.querySelector('#btn-parent-home');
    const btnOfflinePill = document.querySelector('#btn-offline-pill');
    const pwaUpdateBanner = document.querySelector('#pwa-update-banner');
    const btnBannerUpdate = document.querySelector('#btn-banner-update');
    const btnBannerDismiss = document.querySelector('#btn-banner-dismiss');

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
    const btnSavePhoto = document.querySelector('#btn-save-photo');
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
    let activeBadgeGroup = 'all';
    let currentPage = COLORING_PAGES[0];
    let currentSwatchMode = 'normal';
    let selectedNormal = NORMAL_COLORS[0];
    let selectedGlitter = GLITTER_SWATCHES[1];
    let selectedTexture = TEXTURE_SWATCHES[0];
    let saveTimer = null;
    let sessionStartedAt = 0;
    let updateBannerDismissed = false;
    let latestPwaState = null;

    // Sync total page count badge on "All" tab
    const allTab = shelfTabs.find((t) => t.dataset.filter === 'all');
    if (allTab) allTab.textContent = `All ${COLORING_PAGES.length}`;

    function applySettings(settings) {
        document.documentElement.classList.toggle('large-controls', Boolean(settings.largeControls));
        document.documentElement.classList.toggle('reduced-motion', Boolean(settings.reducedMotion));
        engine.setHighContrastLines(Boolean(settings.highContrastLines));
    }

    // Celebrate newly unlocked Explorer Badges with a golden chime & toast!
    store.onBadgeUnlocked = (unlockedList) => {
        if (!unlockedList || unlockedList.length === 0) return;
        const first = unlockedList[0];
        playGentleChime('save', store.settings.soundEnabled);
        showToast(unlockedList.length === 1
            ? `★ Badge Unlocked: ${first.name}!`
            : `★ ${unlockedList.length} Badges Unlocked! (${first.name})`);
        announce(`Badge unlocked: ${first.name}.`);
    };

    let zoomRecordedForPage = false;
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
            if (z > 1.2 && !zoomRecordedForPage) {
                zoomRecordedForPage = true;
                store.recordHabit('zoom');
            }
        },
        async onAction({ actionType, toolId, swatchId, swatchMode }) {
            playGentleChime(swatchMode === 'glitter' ? 'glitter' : 'fill', store.settings.soundEnabled);
            await store.recordAction({
                pageId: currentPage.id,
                actionType,
                toolId,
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
            showToast('★ Saved to My Art!');
            announce(`Saved "${currentPage.title}" on this device.`);
        }
    }

    async function handleStudioSavePhoto() {
        if (!currentPage) return;
        await persistCurrentPage(false);
        const fullUrl = engine.exportCompositeDataUrl(1);
        const result = await savePhotoToDevice(fullUrl, `starbeard-${currentPage.id}.png`, currentPage.title);
        if (result !== 'cancelled') {
            await store.recordHabit('photo');
            updateBadgesView();
            playGentleChime('save', store.settings.soundEnabled);
            showToast(result === 'shared' ? '✓ Photo Ready to Save!' : '⬇ Photo Downloaded!');
            announce(`Saved photo of ${currentPage.title}.`);
        }
    }

    function updateOfflinePillText() {
        const off = latestPwaState?.offlineStatus;
        if (off && off.allReady) {
            shelfView?.classList.remove('has-offline-pill');
            hideAnimatedElement(floatingOfflineWrap);
            return;
        }
        if (off && off.totalPages > 0) {
            statStorageBadge.textContent = `Caching Offline (${off.cachedPages}/${off.totalPages} Pages)…`;
            shelfView?.classList.add('has-offline-pill');
            showAnimatedElement(floatingOfflineWrap);
            return;
        }
        if (latestPwaState?.status === 'installing') {
            statStorageBadge.textContent = `Saving All ${COLORING_PAGES.length} Pages Offline…`;
            shelfView?.classList.add('has-offline-pill');
            showAnimatedElement(floatingOfflineWrap);
            return;
        }
        shelfView?.classList.remove('has-offline-pill');
        hideAnimatedElement(floatingOfflineWrap);
    }

    function openBadgeDetail(badge) {
        const tierMeta = BADGE_TIERS[badge.tier] || BADGE_TIERS.bronze;
        const progressRatio = badge.earned ? 1 : Math.max(0, Math.min(0.99, (badge.pct || 0) / 100));
        badgeDetailImg.src = badge.art;
        badgeDetailImg.alt = badge.name;
        badgeDetailImg.classList.toggle('is-locked', !badge.earned);
        badgeDetailHero?.style.setProperty('--badge-progress', progressRatio.toFixed(3));
        badgeDetailHero?.classList.toggle('is-locked', !badge.earned);
        badgeDetailHero?.classList.toggle('is-in-progress', !badge.earned && progressRatio > 0);
        badgeDetailHero?.classList.toggle('is-earned', Boolean(badge.earned));
        badgeDetailTier.textContent = tierMeta.label;
        badgeDetailTier.className = `badge-tier-pill tier-${badge.tier}`;
        badgeDetailTitle.textContent = badge.name;
        badgeDetailHow.textContent = badge.earned
            ? badge.howToEarn
            : `How to earn: ${badge.howToEarn}`;
        badgeDetailBar.style.width = `${badge.pct}%`;
        badgeDetailStatus.textContent = badge.earned
            ? `✓ Earned! (${badge.progressLabel})`
            : `Locked · ${badge.progressLabel} (${badge.pct}%)`;
        badgeDetailDialog.showModal();
    }

    function renderBadgeGroupTabs() {
        if (!badgeGroupTabs) return;
        const frag = document.createDocumentFragment();
        for (const grp of BADGE_GROUPS) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'badge-group-pill';
            btn.textContent = grp.label;
            btn.setAttribute('aria-pressed', activeBadgeGroup === grp.id ? 'true' : 'false');
            btn.addEventListener('click', () => {
                activeBadgeGroup = grp.id;
                updateBadgesView();
            });
            frag.append(btn);
        }
        badgeGroupTabs.replaceChildren(frag);
    }

    function updateBadgesView() {
        const savedCount = (store.stats.pagesSaved || []).length;
        const evalRes = store.getBadgeEvaluation();
        const earnedCount = evalRes.details.filter((d) => d.earned).length;
        statPagesCount.textContent = String(savedCount);
        statSparklesCount.textContent = String((store.stats.glitterUses || 0) + (store.stats.textureUses || 0));
        statBadgesCount.textContent = `${earnedCount}/${EXPLORER_BADGES.length}`;
        updateOfflinePillText();

        const badgesTab = shelfTabs.find((t) => t.dataset.filter === 'badges');
        if (badgesTab) badgesTab.textContent = `Badges (${earnedCount}/${EXPLORER_BADGES.length})`;

        renderBadgeGroupTabs();

        const visible = activeBadgeGroup === 'all'
            ? evalRes.details
            : evalRes.details.filter((b) => b.group === activeBadgeGroup);

        // Sort unlocked badges first within the selected group, preserving natural order within each state
        const sorted = [...visible].sort((a, b) => Number(b.earned) - Number(a.earned));

        const lockIconSvg = '<svg class="badge-lock-icon" viewBox="0 0 24 24" width="11" height="11" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
        const frag = document.createDocumentFragment();
        for (const b of sorted) {
            const tierMeta = BADGE_TIERS[b.tier] || BADGE_TIERS.bronze;
            const progressRatio = b.earned ? 1 : Math.max(0, Math.min(0.99, (b.pct || 0) / 100));
            const li = document.createElement('li');
            const stateClass = b.earned
                ? 'is-earned'
                : (progressRatio > 0 ? 'is-locked is-in-progress' : 'is-locked');
            li.className = `badge-medal-card tier-${b.tier} ${stateClass}`;
            li.style.setProperty('--badge-progress', progressRatio.toFixed(3));
            const statusText = b.earned ? `Earned (${b.progressLabel})` : `Locked, ${b.progressLabel} (${b.pct}%)`;
            li.innerHTML = `
                <button type="button" class="badge-medal-btn" aria-label="${b.name} (${statusText}): ${b.howToEarn}">
                    <div class="badge-medal-top">
                        <img src="${b.art}" alt="" width="68" height="68" class="badge-medal-img" loading="lazy" aria-hidden="true">
                        <span class="badge-tier-pill tier-${b.tier}">${tierMeta.label}</span>
                    </div>
                    <strong class="badge-medal-name">${b.name}</strong>
                    <p class="badge-medal-how">${b.howToEarn}</p>
                    <div class="badge-bar-track" aria-hidden="true">
                        <div class="badge-bar-fill" style="width:${b.pct}%"></div>
                    </div>
                    <span class="badge-medal-progress">${b.earned ? '✓ Earned' : `${lockIconSvg}<span>Locked · ${b.progressLabel}</span>`}</span>
                </button>
            `;
            li.querySelector('button').addEventListener('click', () => openBadgeDetail(b));
            frag.append(li);
        }
        badgesList.replaceChildren(frag);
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
            if (activeFilter !== 'all') return page.category === activeFilter;
            return true;
        });

        const frag = document.createDocumentFragment();
        if (filtered.length === 0) {
            const empty = document.createElement('div');
            empty.className = 'empty-shelf';
            empty.innerHTML = `<p>No saved drawings yet — tap any Starbeard page in <strong>All ${COLORING_PAGES.length}</strong> to start coloring!</p>`;
            frag.append(empty);
        } else {
            for (const page of filtered) {
                const saved = store.artworksIndex[page.id];
                const card = document.createElement('div');
                card.className = saved ? 'page-card is-saved' : 'page-card';
                card.setAttribute('role', 'button');
                card.tabIndex = 0;
                card.dataset.openPage = page.id;

                const imgSrc = saved?.thumbDataUrl || page.src;
                card.innerHTML = `
                    <div class="page-card-art">
                        <img src="${imgSrc}" alt="${page.title} coloring page" loading="lazy">
                        ${saved ? '<span class="saved-star-pill">★ Saved</span>' : ''}
                    </div>
                    <div class="page-card-caption">
                        <strong>${page.title}</strong>
                        ${saved ? `<button type="button" class="card-download-btn" data-download-page="${page.id}" aria-label="Save photo of ${page.title}" title="Save Photo / Download PNG">
                            <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M4 19h16"/></svg>
                        </button>` : ''}
                    </div>
                `;
                frag.append(card);
            }
        }
        pageGrid.replaceChildren(frag);
    }

    async function openPage(pageId) {
        const found = COLORING_PAGES.find((p) => p.id === pageId) || COLORING_PAGES[0];
        currentPage = found;
        zoomRecordedForPage = false;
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
                btn.innerHTML = `<img src="./assets/ui/jar-${item.id}.png" alt="" width="42" height="42" class="glitter-jar-img" aria-hidden="true"><span>${shortName}</span>`;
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

    // Shelf interactions (including direct Save Photo button on saved cards!)
    shelfTabs.forEach((tab) => {
        tab.addEventListener('click', () => {
            activeFilter = tab.dataset.filter;
            shelfTabs.forEach((t) => t.setAttribute('aria-pressed', t === tab ? 'true' : 'false'));
            renderShelf();
        });
    });

    pageGrid.addEventListener('click', async (event) => {
        const dlBtn = event.target.closest('[data-download-page]');
        if (dlBtn) {
            event.stopPropagation();
            const pid = dlBtn.dataset.downloadPage;
            const page = COLORING_PAGES.find((p) => p.id === pid);
            if (!page) return;
            const rec = await store.loadArtwork(pid);
            const fullUrl = await buildFullResPhotoFromSaved(page, rec);
            const result = await savePhotoToDevice(fullUrl, `starbeard-${page.id}.png`, page.title);
            if (result !== 'cancelled') {
                await store.recordHabit('photo');
                updateBadgesView();
                playGentleChime('save', store.settings.soundEnabled);
                announce(`Saved photo of ${page.title}.`);
            }
            return;
        }
        const card = event.target.closest('[data-open-page]');
        if (card) openPage(card.dataset.openPage);
    });

    pageGrid.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
            const card = event.target.closest('[data-open-page]');
            if (card && !event.target.closest('button')) {
                event.preventDefault();
                openPage(card.dataset.openPage);
            }
        }
    });

    btnBack.addEventListener('click', () => returnToShelf());

    btnUndo.addEventListener('click', () => {
        if (btnUndo.getAttribute('aria-disabled') === 'true') return;
        if (engine.undo()) {
            store.recordHabit('undo');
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
        if (show) store.recordHabit('peek');
    });

    btnCloseRef.addEventListener('click', () => {
        refPeekCard.hidden = true;
        btnRefPeek.setAttribute('aria-pressed', 'false');
    });

    btnSave.addEventListener('click', () => persistCurrentPage(true));
    btnSavePhoto.addEventListener('click', () => handleStudioSavePhoto());

    btnZenToggle.addEventListener('click', () => {
        const nextZen = !studioView.classList.contains('is-zen');
        setZenMode(nextZen);
        if (nextZen) store.recordHabit('zen');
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

    btnDownloadPng.addEventListener('click', async () => {
        pageActionsDialog.close();
        await handleStudioSavePhoto();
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

    const pwa = initPwaClient({ store });

    const musicPlayer = await createMusicPlayer({
        store,
        announce,
        onPlayStateChange({ enabled }) {
            if (store.settings.musicEnabled !== enabled) {
                store.saveSettings({ musicEnabled: enabled });
            }
        }
    });

    const parentHub = createParentHub({
        store,
        pwa,
        musicPlayer,
        onSettingsChange(settings) { applySettings(settings); },
        async onDataCleared() {
            musicPlayer.resetAll();
            engine.clearPaper(false);
            if (currentPage && !studioView.hidden) await engine.loadPage(currentPage, null);
            renderShelf();
            updateBadgesView();
        },
        beforeUpdateReload: () => {
            musicPlayer.flushNow();
            return !studioView.hidden ? persistCurrentPage(false) : Promise.resolve();
        },
        announce
    });

    btnBannerUpdate.addEventListener('click', () => {
        pwa.applyUpdate({
            beforeReload: () => {
                musicPlayer.flushNow();
                return !studioView.hidden ? persistCurrentPage(false) : Promise.resolve();
            }
        });
    });

    btnBannerDismiss.addEventListener('click', () => {
        updateBannerDismissed = true;
        pwaUpdateBanner.hidden = true;
    });

    pwa.subscribe((pwaState) => {
        latestPwaState = pwaState;
        updateOfflinePillText();
        pwaUpdateBanner.hidden = !(pwaState.updateAvailable && !updateBannerDismissed);
        parentHub.syncPwaState?.(pwaState);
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
}

boot();
