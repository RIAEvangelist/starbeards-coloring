// Parent & Teacher Gate + Privacy Hub + Live DBOPFS Inspector.
// Follows Google Play Families Policy: grown-up gate before settings/export/reset,
// zero external links or tracking, crystal-clear local-only sandbox proof.

function formatBytes(bytes) {
    if (bytes === null || bytes === undefined) return 'Private on-device storage';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDuration(seconds) {
    const s = Math.max(0, Math.round(seconds || 0));
    if (s < 60) return `${s}s`;
    const mins = Math.floor(s / 60);
    const rem = s % 60;
    return rem ? `${mins}m ${rem}s` : `${mins}m`;
}

export function createParentHub({ store, onSettingsChange, onDataCleared, announce }) {
    const gateDialog = document.querySelector('#parent-gate-dialog');
    const gatePrompt = document.querySelector('#parent-gate-prompt');
    const gateInput = document.querySelector('#parent-gate-answer');
    const gateError = document.querySelector('#parent-gate-error');
    const gateForm = document.querySelector('#parent-gate-form');

    const hubDialog = document.querySelector('#parent-hub-dialog');
    const clearConfirmDialog = document.querySelector('#clear-local-data-dialog');

    const diagEngine = document.querySelector('#diag-engine');
    const diagScope = document.querySelector('#diag-scope');
    const diagUsage = document.querySelector('#diag-usage');
    const diagSaved = document.querySelector('#diag-saved');
    const diagUploads = document.querySelector('#diag-uploads');
    const diagActivity = document.querySelector('#diag-activity');
    const artCatalogSummary = document.querySelector('#parent-art-catalog-summary');

    const chkContrast = document.querySelector('#setting-high-contrast');
    const chkLarge = document.querySelector('#setting-large-controls');
    const chkMotion = document.querySelector('#setting-reduced-motion');
    const chkSound = document.querySelector('#setting-sound');

    const btnExportStats = document.querySelector('#btn-export-local-stats');
    const btnRequestClear = document.querySelector('#btn-request-clear-local');

    let expectedAnswer = 12;

    function newChallenge() {
        const a = 4 + Math.floor(Math.random() * 6); // 4..9
        const b = 3 + Math.floor(Math.random() * 6); // 3..8
        expectedAnswer = a + b;
        gatePrompt.textContent = `Grown-up check: What is ${a} + ${b}?`;
        gateInput.value = '';
        gateError.textContent = '';
    }

    function openGate() {
        newChallenge();
        gateDialog.showModal();
        gateInput.focus();
    }

    async function refreshHub() {
        const diag = await store.getDiagnostics();
        diagEngine.textContent = diag.engine;
        diagScope.textContent = diag.storagePath;
        diagUsage.textContent = diag.usageBytes !== null
            ? `${formatBytes(diag.usageBytes)} used locally`
            : 'Sandboxed in browser OPFS';
        diagSaved.textContent = `${diag.savedPagesCount} saved artwork${diag.savedPagesCount === 1 ? '' : 's'}`;
        diagUploads.textContent = '0 bytes uploaded · 0 ads · 0 trackers · 0 cloud accounts';
        diagActivity.textContent = `${store.stats.totalFills} magic fills · ${store.stats.totalStrokes} brush strokes · ${store.stats.glitterUses} glitter sparkles · ${store.stats.textureUses} textures · ${formatDuration(store.stats.secondsColored)} creative time`;

        chkContrast.checked = Boolean(store.settings.highContrastLines);
        chkLarge.checked = Boolean(store.settings.largeControls);
        chkMotion.checked = Boolean(store.settings.reducedMotion);
        chkSound.checked = Boolean(store.settings.soundEnabled);

        try {
            const resp = await fetch('./data/art-review-catalog.json');
            if (resp.ok) {
                const cat = await resp.json();
                artCatalogSummary.textContent = `${cat.total_collections} Starbeard story & comic collections cataloged (${cat.total_source_images.toLocaleString()} source illustrations ready for parent/creator curation into coloring sheets).`;
            }
        } catch {
            artCatalogSummary.textContent = '6 starter Starbeard scenes active locally; additional storybook & comic pages are curated offline.';
        }
    }

    async function openHub() {
        await refreshHub();
        hubDialog.showModal();
    }

    gateForm.addEventListener('submit', async (event) => {
        const submitter = event.submitter;
        if (submitter && submitter.value === 'cancel') {
            gateDialog.close('cancel');
            return;
        }
        event.preventDefault();
        const val = Number.parseInt(gateInput.value.trim(), 10);
        if (val === expectedAnswer) {
            gateDialog.close('unlocked');
            await openHub();
        } else {
            gateError.textContent = 'Not quite — try that quick sum again to open Parent & Teacher Controls.';
            gateInput.select();
        }
    });

    gateDialog.addEventListener('close', () => {
        gateDialog.returnValue = '';
    });

    hubDialog.addEventListener('close', () => {
        hubDialog.returnValue = '';
    });

    [
        [chkContrast, 'highContrastLines'],
        [chkLarge, 'largeControls'],
        [chkMotion, 'reducedMotion'],
        [chkSound, 'soundEnabled']
    ].forEach(([el, key]) => {
        el.addEventListener('change', async () => {
            await store.saveSettings({ [key]: el.checked });
            onSettingsChange(store.settings);
            announce('Classroom preference updated locally.');
        });
    });

    btnExportStats.addEventListener('click', () => {
        const json = store.exportLocalSummaryJson();
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'starbeards-coloring-local-stats.json';
        a.click();
        URL.revokeObjectURL(url);
        announce('Exported local stats JSON to your device.');
    });

    btnRequestClear.addEventListener('click', () => {
        clearConfirmDialog.showModal();
    });

    clearConfirmDialog.addEventListener('close', async () => {
        const action = clearConfirmDialog.returnValue;
        clearConfirmDialog.returnValue = '';
        if (action === 'confirm-clear') {
            await store.clearAllLocalData();
            await refreshHub();
            onSettingsChange(store.settings);
            onDataCleared();
            announce('All local drawings and stats were cleared from this device.');
        }
    });

    return {
        openGate,
        refreshHub
    };
}
