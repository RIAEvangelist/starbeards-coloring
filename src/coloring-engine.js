// Dual-layer Mobile-First Coloring Engine (960x1280 3:4 portrait coloring book pages):
// - Bottom canvas: colors, crayon, sparkling glitter, and Starbeard textures
// - Top canvas: crisp transparent-ink PNG line art (never painted over or erased)
// - Native-feeling pinch-to-zoom (1x..4x) + two-finger pan + accidental dot cancellation

import { CANVAS_WIDTH, CANVAS_HEIGHT, loadLineArtImage } from './pages.js';
import { getGlitterTile, getTextureTile } from './palettes.js';

const MAX_HISTORY = 25;
const MIN_ZOOM = 1;
const MAX_ZOOM = 4;

function hexToRgba(hex) {
    const clean = hex.replace('#', '');
    const num = parseInt(clean, 16);
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255, 255];
}

export class ColoringEngine {
    constructor({ stageEl, viewportEl, colorCanvas, lineCanvas, onHistoryChange, onAction, onZoomChange }) {
        this.stageEl = stageEl;
        this.viewportEl = viewportEl;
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
        this.onZoomChange = onZoomChange || (() => {});

        this.tool = 'fill'; // 'fill' | 'brush' | 'crayon' | 'glitter' | 'eraser'
        this.brushSize = 22;
        this.swatchMode = 'normal'; // 'normal' | 'glitter' | 'texture'
        this.activeSwatch = { id: 'starlight-gold', name: 'Starlight Gold', hex: '#ffd36b' };
        this.highContrastLines = false;
        this.currentPage = null;
        this.currentLineImage = null;

        this.history = [];
        this.historyIndex = -1;
        this.boundaryMask = null;

        // Zoom & pan transform state
        this.zoom = 1;
        this.panX = 0;
        this.panY = 0;

        // Multi-touch pointer tracking
        this.pointers = new Map();
        this.isPinching = false;
        this.pinchStartDist = 0;
        this.pinchStartZoom = 1;
        this.pinchStartCenter = null;
        this.pinchStartPan = { x: 0, y: 0 };

        // Single-finger draw state with pre-stroke snapshot (to cancel accidental dots on pinch)
        this.isDrawing = false;
        this.drawPointerId = null;
        this.lastPoint = null;
        this.preStrokeSnapshot = null;

        this.#bindEvents();
    }

    setTool(tool) {
        this.tool = tool;
    }

    setBrushSize(size) {
        this.brushSize = Math.max(6, Math.min(72, Number(size) || 22));
    }

    setSwatch(swatch, mode) {
        this.activeSwatch = swatch;
        this.swatchMode = mode;
    }

    setHighContrastLines(enabled) {
        this.highContrastLines = Boolean(enabled);
        if (this.currentLineImage) {
            this.#drawLineArtImage(this.currentLineImage);
        }
    }

    resetZoom() {
        this.zoom = 1;
        this.panX = 0;
        this.panY = 0;
        this.#applyTransform();
    }

    stepZoom(delta) {
        const next = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, +(this.zoom + delta).toFixed(2)));
        this.zoom = next;
        if (this.zoom <= 1.01) {
            this.zoom = 1;
            this.panX = 0;
            this.panY = 0;
        } else {
            this.#clampPan();
        }
        this.#applyTransform();
    }

    #clampPan() {
        const rect = this.stageEl.getBoundingClientRect();
        const maxX = (rect.width * (this.zoom - 1)) * 0.55;
        const maxY = (rect.height * (this.zoom - 1)) * 0.55;
        this.panX = Math.max(-maxX, Math.min(maxX, this.panX));
        this.panY = Math.max(-maxY, Math.min(maxY, this.panY));
    }

    #applyTransform() {
        this.viewportEl.style.transform = `translate3d(${this.panX}px, ${this.panY}px, 0) scale(${this.zoom})`;
        this.onZoomChange(this.zoom);
    }

    async loadPage(page, savedColorDataUrl = null) {
        this.currentPage = page;
        this.resetZoom();
        this.clearPaper(false);

        const img = await loadLineArtImage(page.src);
        this.currentLineImage = img;
        this.#drawLineArtImage(img);

        if (savedColorDataUrl) {
            await new Promise((resolve) => {
                const savedImg = new Image();
                savedImg.onload = () => {
                    this.ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
                    this.ctx.drawImage(savedImg, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
                    resolve(true);
                };
                savedImg.onerror = () => resolve(false);
                savedImg.src = savedColorDataUrl;
            });
        }

        this.#resetHistory();
        return true;
    }

    #drawLineArtImage(img) {
        this.lineCtx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        this.lineCtx.save();
        this.lineCtx.drawImage(img, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        if (this.highContrastLines) {
            // Crisp darker reinforcement for classroom / high-contrast mode
            this.lineCtx.drawImage(img, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
            this.lineCtx.filter = 'drop-shadow(0 0 1px #000)';
            this.lineCtx.drawImage(img, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
            this.lineCtx.filter = 'none';
        }
        this.lineCtx.restore();

        // Compute tight boundary mask from ink alpha channel for leak-free Magic Fill
        const lineData = this.lineCtx.getImageData(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT).data;
        const mask = new Uint8Array(CANVAS_WIDTH * CANVAS_HEIGHT);
        for (let i = 0; i < mask.length; i++) {
            mask[i] = lineData[i * 4 + 3] >= 75 ? 1 : 0;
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

    canUndo() { return this.historyIndex > 0; }
    canRedo() { return this.historyIndex < this.history.length - 1; }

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

    exportCompositeDataUrl(scale = 1) {
        const out = document.createElement('canvas');
        out.width = Math.round(CANVAS_WIDTH * scale);
        out.height = Math.round(CANVAS_HEIGHT * scale);
        const octx = out.getContext('2d');
        octx.fillStyle = '#fffdf8';
        octx.fillRect(0, 0, out.width, out.height);
        octx.drawImage(this.colorCanvas, 0, 0, out.width, out.height);
        octx.drawImage(this.lineCanvas, 0, 0, out.width, out.height);
        return out.toDataURL('image/png');
    }

    #getCanvasPoint(clientX, clientY) {
        const rect = this.colorCanvas.getBoundingClientRect();
        const scaleX = CANVAS_WIDTH / rect.width;
        const scaleY = CANVAS_HEIGHT / rect.height;
        return {
            x: Math.max(0, Math.min(CANVAS_WIDTH - 1, (clientX - rect.left) * scaleX)),
            y: Math.max(0, Math.min(CANVAS_HEIGHT - 1, (clientY - rect.top) * scaleY))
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

    #bindEvents() {
        // Wheel zoom on desktop / trackpad
        this.stageEl.addEventListener('wheel', (event) => {
            event.preventDefault();
            const delta = event.deltaY < 0 ? 0.25 : -0.25;
            this.stepZoom(delta);
        }, { passive: false });

        this.stageEl.addEventListener('pointerdown', (event) => {
            if (event.button !== 0 && event.pointerType === 'mouse') return;
            event.preventDefault();
            this.stageEl.setPointerCapture(event.pointerId);
            this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

            // Two fingers down -> start pinch-to-zoom & pan, cancelling any in-progress accidental 1-finger dot
            if (this.pointers.size === 2) {
                if (this.isDrawing && this.preStrokeSnapshot) {
                    this.ctx.putImageData(this.preStrokeSnapshot, 0, 0);
                }
                this.isDrawing = false;
                this.drawPointerId = null;
                this.preStrokeSnapshot = null;
                this.isPinching = true;

                const [p1, p2] = Array.from(this.pointers.values());
                this.pinchStartDist = Math.hypot(p2.x - p1.x, p2.y - p1.y) || 1;
                this.pinchStartZoom = this.zoom;
                this.pinchStartCenter = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
                this.pinchStartPan = { x: this.panX, y: this.panY };
                return;
            }

            if (this.pointers.size > 2 || this.isPinching) return;

            // Check if tap landed inside the paper bounds
            const rect = this.colorCanvas.getBoundingClientRect();
            if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) {
                return;
            }

            const pt = this.#getCanvasPoint(event.clientX, event.clientY);

            if (this.tool === 'fill') {
                const filled = this.#floodFill(Math.round(pt.x), Math.round(pt.y));
                if (filled) {
                    this.#pushHistory();
                    this.onAction({
                        actionType: 'fill',
                        toolId: 'fill',
                        swatchId: this.activeSwatch?.id,
                        swatchMode: this.swatchMode,
                        clientX: event.clientX,
                        clientY: event.clientY
                    });
                }
                return;
            }

            this.preStrokeSnapshot = this.ctx.getImageData(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
            this.isDrawing = true;
            this.drawPointerId = event.pointerId;
            this.lastPoint = pt;
            this.#drawSegment(pt, pt);
        });

        this.stageEl.addEventListener('pointermove', (event) => {
            if (!this.pointers.has(event.pointerId)) return;
            this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

            if (this.isPinching && this.pointers.size >= 2) {
                event.preventDefault();
                const [p1, p2] = Array.from(this.pointers.values());
                const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y) || 1;
                const center = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
                const scaleFactor = dist / this.pinchStartDist;

                this.zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, this.pinchStartZoom * scaleFactor));
                if (this.zoom <= 1.02) {
                    this.zoom = 1;
                    this.panX = 0;
                    this.panY = 0;
                } else {
                    this.panX = this.pinchStartPan.x + (center.x - this.pinchStartCenter.x);
                    this.panY = this.pinchStartPan.y + (center.y - this.pinchStartCenter.y);
                    this.#clampPan();
                }
                this.#applyTransform();
                return;
            }

            if (!this.isDrawing || event.pointerId !== this.drawPointerId) return;
            event.preventDefault();
            const pt = this.#getCanvasPoint(event.clientX, event.clientY);
            this.#drawSegment(this.lastPoint, pt);
            this.lastPoint = pt;
        });

        const endPointer = (event) => {
            this.pointers.delete(event.pointerId);

            if (this.isPinching) {
                if (this.pointers.size === 0) {
                    this.isPinching = false;
                }
                return;
            }

            if (this.isDrawing && event.pointerId === this.drawPointerId) {
                this.isDrawing = false;
                this.drawPointerId = null;
                this.lastPoint = null;
                this.preStrokeSnapshot = null;
                this.#pushHistory();
                this.onAction({
                    actionType: 'stroke',
                    toolId: this.tool,
                    swatchId: this.tool === 'eraser' ? null : this.activeSwatch?.id,
                    swatchMode: this.tool === 'glitter' ? 'glitter' : this.swatchMode
                });
            }
        };

        this.stageEl.addEventListener('pointerup', endPointer);
        this.stageEl.addEventListener('pointercancel', endPointer);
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

        // Expand 1px beneath anti-aliased ink edge for seamless zero-halo edges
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
