// Parents & Teachers Gate + Concept C Native Privacy Sheet + Live DBOPFS Meter.

function formatBytes(bytes) {
    if (bytes === null || bytes === undefined) return 'Local OPFS';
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

    const diagScope = document.querySelector('#diag-scope');
    const diagMeterFill = document.querySelector('#diag-meter-fill');
    const diagSummaryLine = document.querySelector('#diag-summary-line');
    const diagEngineLine = document.querySelector('#diag-engine-line');
    const diagActivity = document.querySelector('#diag-activity');

    const chkContrast = document.querySelector('#setting-high-contrast');
    const chkLarge = document.querySelector('#setting-large-controls');
    const chkMotion = document.querySelector('#setting-reduced-motion');
    const chkSound = document.querySelector('#setting-sound');

    const btnExportStats = document.querySelector('#btn-export-local-stats');
    const btnRequestClear = document.querySelector('#btn-request-clear-local');

    let expectedAnswer = 12;

    function newChallenge() {
        const a = 4 + Math.floor(Math.random() * 6);
        const b = 3 + Math.floor(Math.random() * 6);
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
        diagScope.textContent = diag.storagePath;
        diagSummaryLine.textContent = `Saved locally: ${diag.savedPagesCount} artwork${diag.savedPagesCount === 1 ? '' : 's'} · 0 bytes uploaded`;
        diagEngineLine.textContent = `${diag.engine} · ${formatBytes(diag.usageBytes)} used on device`;
        diagActivity.textContent = `${store.stats.totalFills} fills · ${store.stats.totalStrokes} strokes · ${store.stats.glitterUses} glitter · ${store.stats.textureUses} textures · ${formatDuration(store.stats.secondsColored)}`;

        const fillPct = Math.min(92, Math.max(10, 10 + diag.savedPagesCount * 14));
        diagMeterFill.style.width = `${fillPct}%`;

        chkContrast.checked = Boolean(store.settings.highContrastLines);
        chkLarge.checked = Boolean(store.settings.largeControls);
        chkMotion.checked = Boolean(store.settings.reducedMotion);
        chkSound.checked = Boolean(store.settings.soundEnabled);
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
            gateError.textContent = 'Not quite — try that quick sum again.';
            gateInput.select();
        }
    });

    gateDialog.addEventListener('close', () => { gateDialog.returnValue = ''; });
    hubDialog.addEventListener('close', () => { hubDialog.returnValue = ''; });

    [
        [chkContrast, 'highContrastLines'],
        [chkLarge, 'largeControls'],
        [chkMotion, 'reducedMotion'],
        [chkSound, 'soundEnabled']
    ].forEach(([el, key]) => {
        el.addEventListener('change', async () => {
            await store.saveSettings({ [key]: el.checked });
            onSettingsChange(store.settings);
            announce('Preference updated locally.');
        });
    });

    btnExportStats.addEventListener('click', () => {
        const json = store.exportLocalSummaryJson();
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'starbeards-coloring-backup.json';
        a.click();
        URL.revokeObjectURL(url);
        announce('Exported local backup JSON to device.');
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
            announce('All local drawings and stats erased.');
        }
    });

    return { openGate, refreshHub };
}
