// Dual-layer Canvas Coloring Engine:
// - Bottom canvas: color, glitter, and Starbeard textures (1024x768)
// - Top overlay canvas: crisp black line-art outlines (transparent interior)
//   so children can color freely without accidentally painting over lines.

import { CANVAS_WIDTH, CANVAS_HEIGHT } from './pages.js';
import { getGlitterTile, getTextureTile } from './palettes.js';

const MAX_HISTORY = 25;

function hexToRgba(hex) {
    const clean = hex.replace('#', '');
    const num = parseInt(clean, 16);
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255, 255];
}

export class ColoringEngine {
    constructor({ colorCanvas, lineCanvas, onHistoryChange, onAction }) {
        this.colorCanvas = colorCanvas;
        this.lineCanvas = lineCanvas;
        this.colorCanvas.width = CANVAS_WIDTH;
        this.colorCanvas.height = CANVAS_HEIGHT;
        this.lineCanvas.width = CANVAS_WIDTH;
        this.lineCanvas.height = CANVAS_HEIGHT;

        this.ctx = colorCanvas.getContext('2d', { willReadFrequently: true });
        this.lineCtx = lineCanvas.getContext('2d', { willReadFrequently: true });

        this.onHistoryChange = onHistoryChange || (() => {});
        this.onAction = onAction || (() => {});

        this.tool = 'fill'; // 'fill' | 'brush' | 'crayon' | 'glitter' | 'eraser'
        this.brushSize = 24;
        this.swatchMode = 'normal'; // 'normal' | 'glitter' | 'texture'
        this.activeSwatch = { id: 'starlight-gold', name: 'Starlight Gold', hex: '#ffd36b' };
        this.highContrastLines = false;
        this.currentPage = null;

        this.history = [];
        this.historyIndex = -1;
        this.isDrawing = false;
        this.lastPoint = null;
        this.activePointerId = null;
        this.boundaryMask = null; // Uint8Array(W*H): 1 if line-art boundary pixel

        this.#bindPointerEvents();
    }

    setTool(tool) {
        this.tool = tool;
    }

    setBrushSize(size) {
        this.brushSize = Math.max(6, Math.min(72, Number(size) || 24));
    }

    setSwatch(swatch, mode) {
        this.activeSwatch = swatch;
        this.swatchMode = mode;
    }

    setHighContrastLines(enabled) {
        this.highContrastLines = Boolean(enabled);
        if (this.currentPage) {
            this.#renderLineArt(this.currentPage);
        }
    }

    loadPage(page, savedColorDataUrl = null) {
        this.currentPage = page;
        this.#renderLineArt(page);
        this.clearPaper(false);

        if (savedColorDataUrl) {
            return new Promise((resolve) => {
                const img = new Image();
                img.onload = () => {
                    this.ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
                    this.ctx.drawImage(img, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
                    this.#resetHistory();
                    resolve(true);
                };
                img.onerror = () => {
                    this.#resetHistory();
                    resolve(false);
                };
                img.src = savedColorDataUrl;
            });
        }

        this.#resetHistory();
        return Promise.resolve(true);
    }

    #renderLineArt(page) {
        this.lineCtx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        this.lineCtx.save();
        page.draw(this.lineCtx);
        if (this.highContrastLines) {
            // Re-stroke slightly bolder for high-contrast classroom/accessibility mode
            this.lineCtx.globalCompositeOperation = 'source-over';
            this.lineCtx.filter = 'drop-shadow(0 0 1.4px #000)';
            page.draw(this.lineCtx);
            this.lineCtx.filter = 'none';
        }
        this.lineCtx.restore();

        // Precompute binary line-art boundary mask for ultra-clean flood fill
        const lineData = this.lineCtx.getImageData(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT).data;
        const mask = new Uint8Array(CANVAS_WIDTH * CANVAS_HEIGHT);
        for (let i = 0; i < mask.length; i++) {
            mask[i] = lineData[i * 4 + 3] > 80 ? 1 : 0;
        }
        this.boundaryMask = mask;
    }

    clearPaper(pushHistory = true) {
        this.ctx.save();
        this.ctx.globalCompositeOperation = 'source-over';
        this.ctx.fillStyle = '#fffdf8';
        this.ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        this.ctx.restore();
        if (pushHistory) this.#pushHistory();
    }

    #resetHistory() {
        this.history = [this.ctx.getImageData(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)];
        this.historyIndex = 0;
        this.onHistoryChange({ canUndo: false, canRedo: false });
    }

    #pushHistory() {
        if (this.historyIndex < this.history.length - 1) {
            this.history = this.history.slice(0, this.historyIndex + 1);
        }
        this.history.push(this.ctx.getImageData(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT));
        if (this.history.length > MAX_HISTORY) {
            this.history.shift();
        }
        this.historyIndex = this.history.length - 1;
        this.onHistoryChange({
            canUndo: this.historyIndex > 0,
            canRedo: this.historyIndex < this.history.length - 1
        });
    }

    canUndo() {
        return this.historyIndex > 0;
    }

    canRedo() {
        return this.historyIndex < this.history.length - 1;
    }

    undo() {
        if (!this.canUndo()) return false;
        this.historyIndex -= 1;
        this.ctx.putImageData(this.history[this.historyIndex], 0, 0);
        this.onHistoryChange({ canUndo: this.canUndo(), canRedo: this.canRedo() });
        return true;
    }

    redo() {
        if (!this.canRedo()) return false;
        this.historyIndex += 1;
        this.ctx.putImageData(this.history[this.historyIndex], 0, 0);
        this.onHistoryChange({ canUndo: this.canUndo(), canRedo: this.canRedo() });
        return true;
    }

    exportColorLayerDataUrl() {
        return this.colorCanvas.toDataURL('image/png');
    }

    exportCompositeDataUrl() {
        const out = document.createElement('canvas');
        out.width = CANVAS_WIDTH;
        out.height = CANVAS_HEIGHT;
        const octx = out.getContext('2d');
        octx.fillStyle = '#fffdf8';
        octx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        octx.drawImage(this.colorCanvas, 0, 0);
        octx.drawImage(this.lineCanvas, 0, 0);
        return out.toDataURL('image/png');
    }

    #getCanvasPoint(event) {
        const rect = this.colorCanvas.getBoundingClientRect();
        const scaleX = CANVAS_WIDTH / rect.width;
        const scaleY = CANVAS_HEIGHT / rect.height;
        return {
            x: Math.max(0, Math.min(CANVAS_WIDTH - 1, (event.clientX - rect.left) * scaleX)),
            y: Math.max(0, Math.min(CANVAS_HEIGHT - 1, (event.clientY - rect.top) * scaleY))
        };
    }

    #getActiveFillStyle() {
        if (this.tool === 'eraser') return '#fffdf8';
        if (this.swatchMode === 'glitter') {
            return this.ctx.createPattern(getGlitterTile(this.activeSwatch), 'repeat');
        }
        if (this.swatchMode === 'texture') {
            return this.ctx.createPattern(getTextureTile(this.activeSwatch), 'repeat');
        }
        return this.activeSwatch.hex || '#ffd36b';
    }

    #bindPointerEvents() {
        this.colorCanvas.addEventListener('pointerdown', (event) => {
            if (event.button !== 0 && event.pointerType === 'mouse') return;
            event.preventDefault();
            this.colorCanvas.setPointerCapture(event.pointerId);
            this.activePointerId = event.pointerId;
            const pt = this.#getCanvasPoint(event);

            if (this.tool === 'fill') {
                const filled = this.#floodFill(Math.round(pt.x), Math.round(pt.y));
                if (filled) {
                    this.#pushHistory();
                    this.onAction({
                        actionType: 'fill',
                        swatchId: this.activeSwatch?.id,
                        swatchMode: this.swatchMode
                    });
                }
                return;
            }

            this.isDrawing = true;
            this.lastPoint = pt;
            this.#drawSegment(pt, pt);
        });

        this.colorCanvas.addEventListener('pointermove', (event) => {
            if (!this.isDrawing || event.pointerId !== this.activePointerId) return;
            event.preventDefault();
            const pt = this.#getCanvasPoint(event);
            this.#drawSegment(this.lastPoint, pt);
            this.lastPoint = pt;
        });

        const finishStroke = (event) => {
            if (!this.isDrawing || event.pointerId !== this.activePointerId) return;
            this.isDrawing = false;
            this.lastPoint = null;
            this.activePointerId = null;
            this.#pushHistory();
            this.onAction({
                actionType: 'stroke',
                swatchId: this.tool === 'eraser' ? null : this.activeSwatch?.id,
                swatchMode: this.tool === 'glitter' ? 'glitter' : this.swatchMode
            });
        };

        this.colorCanvas.addEventListener('pointerup', finishStroke);
        this.colorCanvas.addEventListener('pointercancel', finishStroke);
    }

    #drawSegment(from, to) {
        const ctx = this.ctx;
        const size = this.brushSize;
        const style = this.#getActiveFillStyle();

        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        if (this.tool === 'eraser' || this.tool === 'brush') {
            ctx.strokeStyle = style;
            ctx.fillStyle = style;
            ctx.lineWidth = size;
            ctx.beginPath();
            ctx.moveTo(from.x, from.y);
            ctx.lineTo(to.x, to.y);
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(to.x, to.y, size / 2, 0, Math.PI * 2);
            ctx.fill();
        } else if (this.tool === 'crayon') {
            // Organic storybook chalk/crayon stipple along segment
            const dist = Math.hypot(to.x - from.x, to.y - from.y);
            const steps = Math.max(1, Math.ceil(dist / 3));
            ctx.fillStyle = style;
            for (let s = 0; s <= steps; s++) {
                const t = s / steps;
                const x = from.x + (to.x - from.x) * t;
                const y = from.y + (to.y - from.y) * t;
                const grains = Math.max(12, Math.floor(size * 0.9));
                for (let g = 0; g < grains; g++) {
                    const ang = Math.random() * Math.PI * 2;
                    const rad = Math.sqrt(Math.random()) * (size * 0.55);
                    ctx.globalAlpha = 0.25 + Math.random() * 0.55;
                    const dot = 1.4 + Math.random() * 2.4;
                    ctx.fillRect(x + Math.cos(ang) * rad, y + Math.sin(ang) * rad, dot, dot);
                }
            }
        } else if (this.tool === 'glitter') {
            // Sparkling glitter stroke + crisp floating star glints!
            const glitterStyle = this.swatchMode === 'glitter'
                ? style
                : (this.swatchMode === 'texture' ? style : this.activeSwatch.hex || '#ffd36b');
            ctx.strokeStyle = glitterStyle;
            ctx.lineWidth = size;
            ctx.beginPath();
            ctx.moveTo(from.x, from.y);
            ctx.lineTo(to.x, to.y);
            ctx.stroke();

            const dist = Math.hypot(to.x - from.x, to.y - from.y);
            const steps = Math.max(1, Math.ceil(dist / 8));
            for (let s = 0; s <= steps; s++) {
                const t = s / steps;
                const x = from.x + (to.x - from.x) * t;
                const y = from.y + (to.y - from.y) * t;
                for (let k = 0; k < 5; k++) {
                    const ang = Math.random() * Math.PI * 2;
                    const rad = Math.random() * (size * 0.58);
                    const gx = x + Math.cos(ang) * rad;
                    const gy = y + Math.sin(ang) * rad;
                    ctx.fillStyle = k === 0 ? '#ffffff' : (k % 2 === 0 ? '#fff6bd' : '#d6f9ff');
                    ctx.globalAlpha = 0.72 + Math.random() * 0.28;
                    if (k === 0 && Math.random() > 0.35) {
                        const r = 2.5 + Math.random() * 4.5;
                        ctx.beginPath();
                        ctx.moveTo(gx, gy - r);
                        ctx.lineTo(gx + r * 0.28, gy - r * 0.28);
                        ctx.lineTo(gx + r, gy);
                        ctx.lineTo(gx + r * 0.28, gy + r * 0.28);
                        ctx.lineTo(gx, gy + r);
                        ctx.lineTo(gx - r * 0.28, gy + r * 0.28);
                        ctx.lineTo(gx - r, gy);
                        ctx.lineTo(gx - r * 0.28, gy - r * 0.28);
                        ctx.closePath();
                        ctx.fill();
                    } else {
                        const d = 1.6 + Math.random() * 2.5;
                        ctx.fillRect(gx, gy, d, d);
                    }
                }
            }
        }

        ctx.restore();
    }

    #floodFill(startX, startY) {
        const w = CANVAS_WIDTH;
        const h = CANVAS_HEIGHT;
        const startIdx = startY * w + startX;
        if (!this.boundaryMask || this.boundaryMask[startIdx] === 1) return false;

        const imgData = this.ctx.getImageData(0, 0, w, h);
        const data = imgData.data;

        // Prepare source pixel buffer for solid, glitter, or Starbeard texture fills!
        let patternData = null;
        let patW = 0;
        let patH = 0;
        let solidRgba = null;

        if (this.swatchMode === 'glitter') {
            const tile = getGlitterTile(this.activeSwatch);
            patW = tile.width;
            patH = tile.height;
            patternData = tile.getContext('2d').getImageData(0, 0, patW, patH).data;
        } else if (this.swatchMode === 'texture') {
            const tile = getTextureTile(this.activeSwatch);
            patW = tile.width;
            patH = tile.height;
            patternData = tile.getContext('2d').getImageData(0, 0, patW, patH).data;
        } else {
            solidRgba = hexToRgba(this.activeSwatch.hex || '#ffd36b');
        }

        // Fast scanline flood-fill bounded strictly by the crisp line-art mask!
        // That means tapping a region fills the entire enclosed line-art shape even if
        // the child previously painted glitter or textures inside it!
        const visited = new Uint8Array(w * h);
        const stack = [startX, startY];
        const mask = this.boundaryMask;

        while (stack.length > 0) {
            const y = stack.pop();
            let x = stack.pop();
            let rowOffset = y * w;

            while (x >= 0 && !mask[rowOffset + x] && !visited[rowOffset + x]) {
                x -= 1;
            }
            x += 1;

            let spanAbove = false;
            let spanBelow = false;

            while (x < w && !mask[rowOffset + x] && !visited[rowOffset + x]) {
                const idx = rowOffset + x;
                visited[idx] = 1;
                const p = idx * 4;

                if (patternData) {
                    const tp = ((y % patH) * patW + (x % patW)) * 4;
                    data[p] = patternData[tp];
                    data[p + 1] = patternData[tp + 1];
                    data[p + 2] = patternData[tp + 2];
                    data[p + 3] = 255;
                } else {
                    data[p] = solidRgba[0];
                    data[p + 1] = solidRgba[1];
                    data[p + 2] = solidRgba[2];
                    data[p + 3] = 255;
                }

                if (y > 0) {
                    const up = (y - 1) * w + x;
                    const openUp = !mask[up] && !visited[up];
                    if (!spanAbove && openUp) {
                        stack.push(x, y - 1);
                        spanAbove = true;
                    } else if (spanAbove && !openUp) {
                        spanAbove = false;
                    }
                }

                if (y < h - 1) {
                    const down = (y + 1) * w + x;
                    const openDown = !mask[down] && !visited[down];
                    if (!spanBelow && openDown) {
                        stack.push(x, y + 1);
                        spanBelow = true;
                    } else if (spanBelow && !openDown) {
                        spanBelow = false;
                    }
                }
                x += 1;
            }
        }

        // Expand fill 1px under the semi-transparent anti-aliased edge of line art to avoid white halos
        for (let y = 1; y < h - 1; y++) {
            const row = y * w;
            for (let x = 1; x < w - 1; x++) {
                const idx = row + x;
                if (mask[idx] === 1 && (visited[idx - 1] || visited[idx + 1] || visited[idx - w] || visited[idx + w])) {
                    const p = idx * 4;
                    if (patternData) {
                        const tp = ((y % patH) * patW + (x % patW)) * 4;
                        data[p] = patternData[tp];
                        data[p + 1] = patternData[tp + 1];
                        data[p + 2] = patternData[tp + 2];
                        data[p + 3] = 255;
                    } else {
                        data[p] = solidRgba[0];
                        data[p + 1] = solidRgba[1];
                        data[p + 2] = solidRgba[2];
                        data[p + 3] = 255;
                    }
                }
            }
        }

        this.ctx.putImageData(imgData, 0, 0);
        return true;
    }
}
