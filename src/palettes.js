// Starbeard-derived palettes: Normal storybook colors, Sparkling Glitter, and Cosmic Textures.
// All swatches are generated 100% locally on offscreen canvases (zero external assets).

export const NORMAL_COLORS = [
    { id: 'starlight-gold', name: 'Starlight Gold', hex: '#ffd36b', story: 'Starbeard’s Compass' },
    { id: 'juliet-cape-red', name: 'Juliet’s Cape Red', hex: '#e85258', story: 'Juliet’s Red Cape' },
    { id: 'starbeard-navy', name: 'Captain Navy', hex: '#1d3773', story: 'Juliet’s Star Coat' },
    { id: 'uni-snow', name: 'Uni Snow White', hex: '#fff9ee', story: 'Uni’s Coat' },
    { id: 'moonlit-lavender', name: 'Moonlit Lavender', hex: '#b69eff', story: 'Moonlit Blossom Planet' },
    { id: 'starwater-aqua', name: 'Starwater Aqua', hex: '#4fd7c9', story: 'Starbeard & the Starwater' },
    { id: 'blossom-pink', name: 'Blossom Pink', hex: '#ff7fb5', story: 'Moonlit Blossoms' },
    { id: 'doughnut-coral', name: 'Doughnut Coral', hex: '#ff8574', story: 'Doughnut Planet Map' },
    { id: 'comet-tangerine', name: 'Comet Tangerine', hex: '#ff9f43', story: 'Sprinkle Belt' },
    { id: 'nebula-mint', name: 'Nebula Mint', hex: '#7ee6b8', story: 'Celestial Isles' },
    { id: 'pluto-indigo', name: 'Pluto Indigo', hex: '#5c52c9', story: 'Luminous Labyrinth' },
    { id: 'sky-voyager', name: 'Voyager Blue', hex: '#49a6ff', story: 'Three Little Planets' },
    { id: 'sprout-green', name: 'Sprout Green', hex: '#46c471', story: 'Luma Bloom' },
    { id: 'sunbeam-yellow', name: 'Sunbeam Yellow', hex: '#ffe45e', story: 'Uni’s Golden Horn' },
    { id: 'ship-wood', name: 'Starship Wood', hex: '#9c5a44', story: 'Captain’s Deck' },
    { id: 'pigeon-slate', name: 'Admiral Slate', hex: '#7689a8', story: 'Admiral Pigeon' },
    { id: 'warm-cocoa', name: 'Cozy Cocoa', hex: '#633d32', story: 'Juliet’s Hair' },
    { id: 'midnight-ink', name: 'Midnight Space', hex: '#162044', story: 'Starry Sky' }
];

export const GLITTER_SWATCHES = [
    {
        id: 'glitter-starlight-gold',
        name: 'Starlight Gold Glitter',
        base: '#f2b73b',
        tones: ['#ffd36b', '#fff2b2', '#d98a1c', '#ffffff'],
        sparkle: '#fffdf2',
        previewCss: 'radial-gradient(circle at 28% 28%, #fffbe0 0 12%, transparent 16%), radial-gradient(circle at 72% 65%, #ffffff 0 10%, transparent 15%), linear-gradient(135deg, #d98a1c, #ffd36b 48%, #fff1a8 78%, #e8a427)'
    },
    {
        id: 'glitter-uni-rainbow',
        name: 'Uni Rainbow Dust',
        base: '#f094e8',
        tones: ['#ff85a2', '#ffd36b', '#7ee6b8', '#7ac8ff', '#c1b0ff', '#ffffff'],
        sparkle: '#ffffff',
        previewCss: 'radial-gradient(circle at 30% 35%, #fff 0 10%, transparent 15%), linear-gradient(135deg, #ff7fb5, #ffd36b 30%, #7ee6b8 60%, #7ac8ff 82%, #c1b0ff)'
    },
    {
        id: 'glitter-starwater',
        name: 'Starwater Shimmer',
        base: '#36c2be',
        tones: ['#3fd6d0', '#9ee7d2', '#2689b8', '#e6ffff', '#ffffff'],
        sparkle: '#e8ffff',
        previewCss: 'radial-gradient(circle at 65% 30%, #fff 0 10%, transparent 15%), linear-gradient(135deg, #1f7da8, #4fd7c9 52%, #b9fff4)'
    },
    {
        id: 'glitter-moonlit-amethyst',
        name: 'Moonlit Amethyst',
        base: '#9575f5',
        tones: ['#c1b0ff', '#7d56e0', '#e3d9ff', '#ff9cd2', '#ffffff'],
        sparkle: '#f6f0ff',
        previewCss: 'radial-gradient(circle at 25% 70%, #fff 0 10%, transparent 15%), linear-gradient(135deg, #5d3ec9, #a68cff 52%, #f0c9ff)'
    },
    {
        id: 'glitter-juliet-ruby',
        name: 'Juliet Ruby Sparkle',
        base: '#df4560',
        tones: ['#ff6b81', '#c72c48', '#ffadbd', '#ffd36b', '#ffffff'],
        sparkle: '#fff3f6',
        previewCss: 'radial-gradient(circle at 70% 28%, #fff 0 10%, transparent 15%), linear-gradient(135deg, #b52440, #f55972 55%, #ffc4d0)'
    },
    {
        id: 'glitter-blossom-rose',
        name: 'Blossom Petal Shimmer',
        base: '#ff7bb8',
        tones: ['#ffa6d1', '#e84f95', '#ffd8ec', '#ffe8a1', '#ffffff'],
        sparkle: '#fff5fa',
        previewCss: 'radial-gradient(circle at 35% 28%, #fff 0 10%, transparent 15%), linear-gradient(135deg, #db498c, #ff8ac2 52%, #ffe0f0)'
    },
    {
        id: 'glitter-nebula-emerald',
        name: 'Nebula Mint Sparkle',
        base: '#3fc48c',
        tones: ['#7ee6b8', '#229a6b', '#c6ffdf', '#ffe8a1', '#ffffff'],
        sparkle: '#f2fff8',
        previewCss: 'radial-gradient(circle at 68% 68%, #fff 0 10%, transparent 15%), linear-gradient(135deg, #1d8f62, #5adba2 55%, #d6ffea)'
    },
    {
        id: 'glitter-cosmic-sapphire',
        name: 'Cosmic Sapphire',
        base: '#316be0',
        tones: ['#5da1ff', '#1b419c', '#b7dbff', '#ffd36b', '#ffffff'],
        sparkle: '#eef6ff',
        previewCss: 'radial-gradient(circle at 30% 65%, #fff 0 10%, transparent 15%), linear-gradient(135deg, #19388c, #498cff 52%, #c9e4ff)'
    }
];

export const TEXTURE_SWATCHES = [
    {
        id: 'tex-starfield-coat',
        name: 'Juliet’s Star Coat',
        kind: 'starfield',
        bg: '#1c346e',
        accent: '#ffd36b',
        accent2: '#fff4c2',
        previewCss: 'radial-gradient(circle at 26% 30%, #ffd36b 0 10%, transparent 12%), radial-gradient(circle at 74% 66%, #fff4c2 0 8%, transparent 10%), #1c346e'
    },
    {
        id: 'tex-doughnut-sprinkles',
        name: 'Doughnut Sprinkles',
        kind: 'sprinkles',
        bg: '#ff98b7',
        colors: ['#ffd36b', '#4fd7c9', '#ffffff', '#7a6bff', '#ff6454'],
        previewCss: 'repeating-linear-gradient(45deg, #ff98b7 0 8px, #ffb3ca 8px 10px), #ff98b7'
    },
    {
        id: 'tex-starwater-waves',
        name: 'Starwater Ripples',
        kind: 'waves',
        bg: '#28a9b8',
        accent: '#9ee7d2',
        accent2: '#e2ffff',
        previewCss: 'repeating-radial-gradient(circle at 50% 100%, #9ee7d2 0 3px, #28a9b8 3px 10px)'
    },
    {
        id: 'tex-uni-rainbow-stripes',
        name: 'Uni Mane Stripes',
        kind: 'rainbow',
        colors: ['#ff85a2', '#ffd36b', '#7ee6b8', '#6bc4ff', '#c1b0ff'],
        previewCss: 'repeating-linear-gradient(135deg, #ff85a2 0 6px, #ffd36b 6px 12px, #7ee6b8 12px 18px, #6bc4ff 18px 24px, #c1b0ff 24px 30px)'
    },
    {
        id: 'tex-moonlit-blossoms',
        name: 'Moonlit Blossoms',
        kind: 'blossoms',
        bg: '#4b3688',
        petal: '#ff9ad0',
        center: '#ffe47a',
        previewCss: 'radial-gradient(circle at 30% 35%, #ff9ad0 0 18%, transparent 20%), radial-gradient(circle at 72% 68%, #ffe47a 0 12%, transparent 15%), #4b3688'
    },
    {
        id: 'tex-cosmic-polka',
        name: 'Planet Polka Dots',
        kind: 'dots',
        bg: '#5942b8',
        colors: ['#ffd36b', '#ff8574', '#9ee7d2'],
        previewCss: 'radial-gradient(circle at 28% 30%, #ffd36b 0 14%, transparent 16%), radial-gradient(circle at 72% 68%, #9ee7d2 0 14%, transparent 16%), #5942b8'
    },
    {
        id: 'tex-compass-weave',
        name: 'Golden Compass Quilt',
        kind: 'diamonds',
        bg: '#e8a838',
        accent: '#fff1b8',
        accent2: '#b86e18',
        previewCss: 'repeating-linear-gradient(45deg, #e8a838 0 7px, #f7c75d 7px 14px)'
    },
    {
        id: 'tex-nebula-clouds',
        name: 'Nebula Velvet',
        kind: 'nebula',
        bg: '#2c1e66',
        colors: ['#8a63f2', '#ff7fb5', '#4fd7c9'],
        previewCss: 'radial-gradient(circle at 25% 25%, #ff7fb5 0 28%, transparent 58%), radial-gradient(circle at 78% 74%, #4fd7c9 0 28%, transparent 60%), #2c1e66'
    }
];

const tileCache = new Map();

function seededRandom(seed) {
    let s = seed >>> 0;
    return () => {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
    };
}

function drawMiniStar(ctx, x, y, r, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
        const angle = (i * Math.PI) / 4;
        const rad = i % 2 === 0 ? r : r * 0.32;
        const px = x + Math.cos(angle) * rad;
        const py = y + Math.sin(angle) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
}

export function getGlitterTile(swatch) {
    if (tileCache.has(swatch.id)) return tileCache.get(swatch.id);

    const size = 96;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = swatch.base;
    ctx.fillRect(0, 0, size, size);

    // Subtle metallic sheen gradient
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, 'rgba(255,255,255,0.22)');
    grad.addColorStop(0.5, 'rgba(255,255,255,0.02)');
    grad.addColorStop(1, 'rgba(0,0,0,0.14)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    let seed = 17;
    for (let i = 0; i < swatch.id.length; i++) seed = (seed * 31 + swatch.id.charCodeAt(i)) >>> 0;
    const rand = seededRandom(seed);

    // Dense micro-glitter facets
    for (let i = 0; i < 360; i++) {
        const x = rand() * size;
        const y = rand() * size;
        const w = 1.4 + rand() * 2.8;
        const h = 1.4 + rand() * 2.8;
        ctx.fillStyle = swatch.tones[Math.floor(rand() * swatch.tones.length)];
        ctx.globalAlpha = 0.45 + rand() * 0.55;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rand() * Math.PI);
        ctx.fillRect(-w / 2, -h / 2, w, h);
        ctx.restore();
    }

    // Crisp 4-point star specular glints
    ctx.globalAlpha = 0.96;
    for (let i = 0; i < 16; i++) {
        const x = 6 + rand() * (size - 12);
        const y = 6 + rand() * (size - 12);
        const r = 3 + rand() * 4.5;
        drawMiniStar(ctx, x, y, r, swatch.sparkle);
    }

    ctx.globalAlpha = 1;
    tileCache.set(swatch.id, canvas);
    return canvas;
}

export function getTextureTile(swatch) {
    if (tileCache.has(swatch.id)) return tileCache.get(swatch.id);

    const size = 96;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    if (swatch.kind === 'starfield') {
        ctx.fillStyle = swatch.bg;
        ctx.fillRect(0, 0, size, size);
        drawMiniStar(ctx, 20, 22, 9, swatch.accent);
        drawMiniStar(ctx, 68, 66, 10, swatch.accent);
        drawMiniStar(ctx, 72, 20, 5.5, swatch.accent2);
        drawMiniStar(ctx, 24, 74, 6, swatch.accent2);
        ctx.fillStyle = swatch.accent2;
        [[46, 44], [10, 48], [86, 42], [48, 86], [46, 10]].forEach(([x, y]) => {
            ctx.beginPath();
            ctx.arc(x, y, 1.8, 0, Math.PI * 2);
            ctx.fill();
        });
    } else if (swatch.kind === 'sprinkles') {
        ctx.fillStyle = swatch.bg;
        ctx.fillRect(0, 0, size, size);
        const rand = seededRandom(4242);
        for (let i = 0; i < 42; i++) {
            const x = rand() * size;
            const y = rand() * size;
            const ang = rand() * Math.PI;
            const col = swatch.colors[i % swatch.colors.length];
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(ang);
            ctx.fillStyle = col;
            ctx.beginPath();
            ctx.roundRect(-6, -2.2, 12, 4.4, 2.2);
            ctx.fill();
            ctx.restore();
        }
    } else if (swatch.kind === 'waves') {
        ctx.fillStyle = swatch.bg;
        ctx.fillRect(0, 0, size, size);
        ctx.lineWidth = 4;
        for (let row = 0; row < 4; row++) {
            const y = row * 24 + 12;
            ctx.strokeStyle = row % 2 === 0 ? swatch.accent : swatch.accent2;
            ctx.beginPath();
            for (let x = 0; x <= size; x += 4) {
                const wy = y + Math.sin((x / size) * Math.PI * 4 + row) * 5;
                if (x === 0) ctx.moveTo(x, wy);
                else ctx.lineTo(x, wy);
            }
            ctx.stroke();
        }
    } else if (swatch.kind === 'rainbow') {
        const stripe = size / swatch.colors.length;
        ctx.save();
        ctx.translate(size / 2, size / 2);
        ctx.rotate(-Math.PI / 4);
        ctx.translate(-size, -size);
        for (let i = 0; i < 16; i++) {
            ctx.fillStyle = swatch.colors[i % swatch.colors.length];
            ctx.fillRect(0, i * stripe, size * 3, stripe + 1);
        }
        ctx.restore();
    } else if (swatch.kind === 'blossoms') {
        ctx.fillStyle = swatch.bg;
        ctx.fillRect(0, 0, size, size);
        const centers = [[24, 24], [72, 72], [72, 24], [24, 72]];
        centers.forEach(([cx, cy], idx) => {
            const r = idx < 2 ? 7 : 5;
            ctx.fillStyle = swatch.petal;
            for (let p = 0; p < 5; p++) {
                const a = (p * Math.PI * 2) / 5;
                ctx.beginPath();
                ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, r * 0.72, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.fillStyle = swatch.center;
            ctx.beginPath();
            ctx.arc(cx, cy, r * 0.55, 0, Math.PI * 2);
            ctx.fill();
        });
    } else if (swatch.kind === 'dots') {
        ctx.fillStyle = swatch.bg;
        ctx.fillRect(0, 0, size, size);
        const pts = [[20, 20, 10, 0], [68, 22, 8, 1], [44, 50, 11, 2], [18, 76, 8, 1], [74, 74, 10, 0]];
        pts.forEach(([x, y, r, ci]) => {
            ctx.fillStyle = swatch.colors[ci];
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fill();
            if (r >= 10) {
                ctx.strokeStyle = 'rgba(255,255,255,0.45)';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.ellipse(x, y, r + 5, r * 0.42, -0.35, 0, Math.PI * 2);
                ctx.stroke();
            }
        });
    } else if (swatch.kind === 'diamonds') {
        ctx.fillStyle = swatch.bg;
        ctx.fillRect(0, 0, size, size);
        ctx.strokeStyle = swatch.accent;
        ctx.lineWidth = 2.5;
        for (let y = 0; y < size; y += 32) {
            for (let x = 0; x < size; x += 32) {
                ctx.beginPath();
                ctx.moveTo(x + 16, y + 2);
                ctx.lineTo(x + 30, y + 16);
                ctx.lineTo(x + 16, y + 30);
                ctx.lineTo(x + 2, y + 16);
                ctx.closePath();
                ctx.stroke();
                ctx.fillStyle = swatch.accent2;
                ctx.beginPath();
                ctx.arc(x + 16, y + 16, 3, 0, Math.PI * 2);
                ctx.fill();
            }
        }
    } else if (swatch.kind === 'nebula') {
        ctx.fillStyle = swatch.bg;
        ctx.fillRect(0, 0, size, size);
        const puffs = [
            [24, 24, 34, swatch.colors[0]],
            [74, 30, 32, swatch.colors[1]],
            [48, 74, 36, swatch.colors[2]],
            [12, 78, 26, swatch.colors[1]]
        ];
        puffs.forEach(([x, y, r, col]) => {
            const g = ctx.createRadialGradient(x, y, 2, x, y, r);
            g.addColorStop(0, col);
            g.addColorStop(1, 'rgba(44, 30, 102, 0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fill();
        });
        drawMiniStar(ctx, 48, 22, 4.5, '#fff9e9');
        drawMiniStar(ctx, 80, 76, 4, '#ffd36b');
    }

    tileCache.set(swatch.id, canvas);
    return canvas;
}
