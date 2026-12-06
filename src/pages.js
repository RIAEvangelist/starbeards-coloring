// Curated Starbeard Coloring Pages.
// These 6 crisp closed-region vector starter scenes let kids color immediately
// with solid colors, textures, and sparkling glitter while we review & convert
// the full Starbeard's Library storybook & comic art catalog into coloring sheets.

export const CANVAS_WIDTH = 1024;
export const CANVAS_HEIGHT = 768;

function strokeSetup(ctx, lineWidth = 7) {
    ctx.strokeStyle = '#111626';
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
}

function drawStarOutline(ctx, cx, cy, outerR, innerR, points = 5) {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
        const ang = (i * Math.PI) / points - Math.PI / 2;
        const r = i % 2 === 0 ? outerR : innerR;
        const x = cx + Math.cos(ang) * r;
        const y = cy + Math.sin(ang) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
}

function drawCloudOutline(ctx, cx, cy, scale = 1) {
    ctx.beginPath();
    ctx.moveTo(cx - 85 * scale, cy + 28 * scale);
    ctx.bezierCurveTo(cx - 115 * scale, cy + 28 * scale, cx - 118 * scale, cy - 22 * scale, cx - 72 * scale, cy - 24 * scale);
    ctx.bezierCurveTo(cx - 64 * scale, cy - 68 * scale, cx - 4 * scale, cy - 74 * scale, cx + 16 * scale, cy - 38 * scale);
    ctx.bezierCurveTo(cx + 55 * scale, cy - 60 * scale, cx + 104 * scale, cy - 26 * scale, cx + 88 * scale, cy + 12 * scale);
    ctx.bezierCurveTo(cx + 114 * scale, cy + 26 * scale, cx + 92 * scale, cy + 44 * scale, cx + 64 * scale, cy + 44 * scale);
    ctx.lineTo(cx - 72 * scale, cy + 44 * scale);
    ctx.bezierCurveTo(cx - 94 * scale, cy + 44 * scale, cx - 98 * scale, cy + 28 * scale, cx - 85 * scale, cy + 28 * scale);
    ctx.closePath();
    ctx.stroke();
}

function drawFrameBorder(ctx) {
    ctx.save();
    strokeSetup(ctx, 8);
    ctx.beginPath();
    ctx.roundRect(26, 26, CANVAS_WIDTH - 52, CANVAS_HEIGHT - 52, 28);
    ctx.stroke();
    ctx.restore();
}

function drawJulietAndUni(ctx) {
    drawFrameBorder(ctx);
    strokeSetup(ctx, 7);

    // Horizon / hill
    ctx.beginPath();
    ctx.moveTo(26, 610);
    ctx.quadraticCurveTo(320, 540, 560, 600);
    ctx.quadraticCurveTo(790, 650, CANVAS_WIDTH - 26, 585);
    ctx.stroke();

    // Crescent Moon upper right
    ctx.beginPath();
    ctx.arc(845, 145, 68, 0.35 * Math.PI, 1.85 * Math.PI, false);
    ctx.quadraticCurveTo(812, 165, 845 + 68 * Math.cos(0.35 * Math.PI), 145 + 68 * Math.sin(0.35 * Math.PI));
    ctx.closePath();
    ctx.stroke();

    // Big twinkling stars
    drawStarOutline(ctx, 130, 130, 42, 18, 5);
    drawStarOutline(ctx, 510, 118, 34, 15, 5);
    drawStarOutline(ctx, 690, 210, 26, 12, 5);
    drawStarOutline(ctx, 165, 255, 22, 10, 5);

    // === JULIET (left explorer with starry coat & flowing cape) ===
    // Flowing red cape behind
    ctx.beginPath();
    ctx.moveTo(265, 345);
    ctx.quadraticCurveTo(155, 420, 135, 575);
    ctx.quadraticCurveTo(210, 588, 285, 560);
    ctx.lineTo(295, 355);
    ctx.closePath();
    ctx.stroke();

    // Explorer coat (A-line)
    ctx.beginPath();
    ctx.moveTo(285, 345);
    ctx.lineTo(355, 345);
    ctx.lineTo(390, 540);
    ctx.lineTo(250, 540);
    ctx.closePath();
    ctx.stroke();

    // Coat collar & belt & star buttons
    ctx.beginPath();
    ctx.moveTo(264, 445);
    ctx.lineTo(376, 445);
    ctx.lineTo(380, 472);
    ctx.lineTo(260, 472);
    ctx.closePath();
    ctx.stroke();
    drawStarOutline(ctx, 320, 400, 18, 8, 5);
    drawStarOutline(ctx, 292, 505, 13, 6, 5);
    drawStarOutline(ctx, 352, 505, 13, 6, 5);

    // Boots
    ctx.beginPath();
    ctx.roundRect(272, 540, 38, 72, 12);
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(332, 540, 38, 72, 12);
    ctx.stroke();

    // Arms (waving toward Uni)
    ctx.beginPath();
    ctx.moveTo(285, 360);
    ctx.quadraticCurveTo(222, 388, 212, 430);
    ctx.quadraticCurveTo(234, 448, 252, 426);
    ctx.lineTo(278, 395);
    ctx.closePath();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(355, 360);
    ctx.quadraticCurveTo(422, 378, 452, 360);
    ctx.quadraticCurveTo(465, 382, 442, 398);
    ctx.lineTo(362, 398);
    ctx.closePath();
    ctx.stroke();

    // Juliet's head & wavy hair
    ctx.beginPath();
    ctx.arc(320, 272, 62, 0, Math.PI * 2);
    ctx.stroke();

    // Wavy hair crown & side locks
    ctx.beginPath();
    ctx.moveTo(258, 272);
    ctx.bezierCurveTo(240, 215, 290, 182, 345, 196);
    ctx.bezierCurveTo(395, 206, 405, 275, 386, 336);
    ctx.quadraticCurveTo(366, 340, 364, 314);
    ctx.quadraticCurveTo(382, 260, 356, 234);
    ctx.quadraticCurveTo(318, 248, 278, 236);
    ctx.quadraticCurveTo(268, 286, 276, 326);
    ctx.quadraticCurveTo(246, 328, 258, 272);
    ctx.closePath();
    ctx.stroke();

    // Eyes & smile
    ctx.fillStyle = '#111626';
    ctx.beginPath();
    ctx.arc(300, 274, 7, 0, Math.PI * 2);
    ctx.arc(342, 274, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(321, 292, 18, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    // === UNI (right magical unicorn with golden horn & flowing mane) ===
    // Body
    ctx.beginPath();
    ctx.ellipse(680, 488, 118, 72, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Saddle blanket with star
    ctx.beginPath();
    ctx.moveTo(626, 420);
    ctx.quadraticCurveTo(680, 412, 734, 420);
    ctx.lineTo(744, 502);
    ctx.quadraticCurveTo(680, 520, 616, 502);
    ctx.closePath();
    ctx.stroke();
    drawStarOutline(ctx, 680, 466, 24, 11, 5);

    // 4 Legs + hooves
    [594, 636, 712, 754].forEach((lx) => {
        ctx.beginPath();
        ctx.roundRect(lx, 544, 30, 88, 10);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(lx, 608);
        ctx.lineTo(lx + 30, 608);
        ctx.stroke();
    });

    // Neck & Head
    ctx.beginPath();
    ctx.moveTo(596, 444);
    ctx.quadraticCurveTo(568, 360, 598, 302);
    ctx.quadraticCurveTo(648, 294, 658, 364);
    ctx.lineTo(648, 426);
    ctx.closePath();
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(574, 314, 62, 42, -0.18, 0, Math.PI * 2);
    ctx.stroke();

    // Ear
    ctx.beginPath();
    ctx.moveTo(604, 276);
    ctx.lineTo(624, 232);
    ctx.lineTo(638, 282);
    ctx.closePath();
    ctx.stroke();

    // Golden Spiral Horn
    ctx.beginPath();
    ctx.moveTo(576, 275);
    ctx.lineTo(548, 174);
    ctx.lineTo(604, 266);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(564, 238);
    ctx.lineTo(592, 244);
    ctx.moveTo(558, 210);
    ctx.lineTo(582, 216);
    ctx.stroke();

    // Flowing Rainbow Mane (3 distinct colorable bands)
    ctx.beginPath();
    ctx.moveTo(626, 280);
    ctx.bezierCurveTo(682, 270, 704, 326, 680, 360);
    ctx.bezierCurveTo(724, 354, 728, 405, 672, 418);
    ctx.quadraticCurveTo(656, 376, 652, 336);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(644, 318);
    ctx.quadraticCurveTo(684, 322, 680, 358);
    ctx.moveTo(650, 362);
    ctx.quadraticCurveTo(695, 370, 696, 396);
    ctx.stroke();

    // Fluffy Tail (3 bands)
    ctx.beginPath();
    ctx.moveTo(796, 468);
    ctx.bezierCurveTo(875, 434, 922, 496, 876, 560);
    ctx.bezierCurveTo(845, 594, 796, 576, 814, 522);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(816, 488);
    ctx.quadraticCurveTo(866, 492, 878, 530);
    ctx.stroke();

    // Uni's eye & cheerful muzzle
    ctx.fillStyle = '#111626';
    ctx.beginPath();
    ctx.arc(566, 304, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(526, 328);
    ctx.quadraticCurveTo(548, 342, 564, 328);
    ctx.stroke();

    // Little flowers on hill
    [[140, 650], [450, 645], [880, 655]].forEach(([fx, fy]) => {
        ctx.beginPath();
        ctx.arc(fx, fy, 12, 0, Math.PI * 2);
        ctx.stroke();
        for (let p = 0; p < 5; p++) {
            const a = (p * Math.PI * 2) / 5;
            ctx.beginPath();
            ctx.arc(fx + Math.cos(a) * 18, fy + Math.sin(a) * 18, 10, 0, Math.PI * 2);
            ctx.stroke();
        }
    });
}

function drawStarbeardsCompassShip(ctx) {
    drawFrameBorder(ctx);
    strokeSetup(ctx, 7);

    // Starwater waves at bottom (3 colorable bands)
    [575, 635, 695].forEach((y, idx) => {
        ctx.beginPath();
        ctx.moveTo(26, y);
        for (let x = 26; x <= CANVAS_WIDTH - 26; x += 96) {
            ctx.quadraticCurveTo(x + 48, y - 26 + idx * 4, Math.min(CANVAS_WIDTH - 26, x + 96), y);
        }
        ctx.stroke();
    });

    // Ship Hull
    ctx.beginPath();
    ctx.moveTo(210, 448);
    ctx.lineTo(810, 448);
    ctx.quadraticCurveTo(780, 565, 690, 585);
    ctx.lineTo(320, 585);
    ctx.quadraticCurveTo(235, 565, 210, 448);
    ctx.closePath();
    ctx.stroke();

    // Hull decorative stripe & portholes
    ctx.beginPath();
    ctx.moveTo(222, 492);
    ctx.lineTo(796, 492);
    ctx.stroke();
    [350, 455, 560, 665].forEach((px) => {
        ctx.beginPath();
        ctx.arc(px, 536, 22, 0, Math.PI * 2);
        ctx.stroke();
    });

    // Mast
    ctx.beginPath();
    ctx.roundRect(496, 126, 28, 322, 8);
    ctx.stroke();

    // Main Cosmic Sail (billowing)
    ctx.beginPath();
    ctx.moveTo(524, 160);
    ctx.quadraticCurveTo(745, 200, 740, 396);
    ctx.quadraticCurveTo(615, 376, 524, 404);
    ctx.closePath();
    ctx.stroke();

    // Compass Star Emblem on Main Sail
    drawStarOutline(ctx, 626, 290, 68, 28, 8);
    ctx.beginPath();
    ctx.arc(626, 290, 22, 0, Math.PI * 2);
    ctx.stroke();

    // Front Triangular Sail
    ctx.beginPath();
    ctx.moveTo(496, 178);
    ctx.quadraticCurveTo(335, 250, 260, 405);
    ctx.quadraticCurveTo(380, 385, 496, 405);
    ctx.closePath();
    ctx.stroke();
    drawStarOutline(ctx, 412, 328, 34, 15, 5);

    // Pennant Flag at top
    ctx.beginPath();
    ctx.moveTo(524, 128);
    ctx.lineTo(648, 100);
    ctx.lineTo(620, 128);
    ctx.lineTo(648, 154);
    ctx.lineTo(524, 154);
    ctx.closePath();
    ctx.stroke();

    // Clouds & stars
    drawCloudOutline(ctx, 185, 165, 0.85);
    drawCloudOutline(ctx, 845, 175, 0.82);
    drawStarOutline(ctx, 320, 125, 28, 12, 5);
    drawStarOutline(ctx, 845, 330, 30, 13, 5);
}

function drawThreeLittlePlanets(ctx) {
    drawFrameBorder(ctx);
    strokeSetup(ctx, 7);

    // Big Center Ringed Planet
    ctx.beginPath();
    ctx.arc(512, 384, 146, 0, Math.PI * 2);
    ctx.stroke();

    // Tilted Ring (upper/lower loop bands)
    ctx.beginPath();
    ctx.ellipse(512, 384, 245, 54, -0.22, -0.15 * Math.PI, 1.15 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(512, 384, 212, 36, -0.22, -0.1 * Math.PI, 1.1 * Math.PI);
    ctx.stroke();

    // Happy planet craters & stripe
    ctx.beginPath();
    ctx.arc(465, 324, 24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(562, 312, 18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(548, 464, 28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#111626';
    ctx.beginPath();
    ctx.arc(482, 378, 8, 0, Math.PI * 2);
    ctx.arc(542, 378, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(512, 394, 24, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    // Top-left Cozy Cloud Planet (Naptune)
    ctx.beginPath();
    ctx.arc(215, 218, 92, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(126, 200);
    ctx.quadraticCurveTo(215, 165, 304, 200);
    ctx.moveTo(130, 248);
    ctx.quadraticCurveTo(215, 282, 300, 248);
    ctx.stroke();
    drawCloudOutline(ctx, 215, 224, 0.52);

    // Bottom-right Swirl Planet (Tumble Turn)
    ctx.beginPath();
    ctx.arc(815, 540, 102, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(718, 512);
    ctx.quadraticCurveTo(815, 470, 912, 512);
    ctx.moveTo(718, 568);
    ctx.quadraticCurveTo(815, 610, 912, 568);
    ctx.stroke();
    drawStarOutline(ctx, 815, 540, 28, 12, 5);

    // Little Rocket Ship (lower-left)
    ctx.save();
    ctx.translate(220, 560);
    ctx.rotate(-0.45);
    ctx.beginPath();
    ctx.moveTo(0, -82);
    ctx.quadraticCurveTo(46, -24, 40, 56);
    ctx.lineTo(-40, 56);
    ctx.quadraticCurveTo(-46, -24, 0, -82);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -8, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-40, 22);
    ctx.lineTo(-70, 68);
    ctx.lineTo(-34, 56);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(40, 22);
    ctx.lineTo(70, 68);
    ctx.lineTo(34, 56);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-22, 56);
    ctx.quadraticCurveTo(0, 118, 22, 56);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    // Cosmic Stars
    drawStarOutline(ctx, 795, 165, 46, 20, 5);
    drawStarOutline(ctx, 645, 125, 26, 12, 5);
    drawStarOutline(ctx, 130, 410, 30, 13, 5);
    drawStarOutline(ctx, 412, 648, 34, 15, 5);
}

function drawDoughnutPlanet(ctx) {
    drawFrameBorder(ctx);
    strokeSetup(ctx, 7);

    // Giant Doughnut Planet Outer & Inner Hole
    ctx.beginPath();
    ctx.arc(512, 388, 228, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(512, 388, 78, 0, Math.PI * 2);
    ctx.stroke();

    // Wavy Icing Drip Ring
    ctx.beginPath();
    const drips = 14;
    for (let i = 0; i <= drips; i++) {
        const a1 = (i / drips) * Math.PI * 2;
        const a2 = ((i + 0.5) / drips) * Math.PI * 2;
        const a3 = ((i + 1) / drips) * Math.PI * 2;
        const rOuter = 192;
        const rDip = i % 2 === 0 ? 156 : 170;
        const x1 = 512 + Math.cos(a1) * rOuter;
        const y1 = 388 + Math.sin(a1) * rOuter;
        const cx = 512 + Math.cos(a2) * rDip;
        const cy = 388 + Math.sin(a2) * rDip;
        const x2 = 512 + Math.cos(a3) * rOuter;
        const y2 = 388 + Math.sin(a3) * rOuter;
        if (i === 0) ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo(cx, cy, x2, y2);
    }
    ctx.closePath();
    ctx.stroke();

    // Big Colorable Sprinkles all around the icing
    const sprinkles = [
        [395, 278, 0.5], [472, 232, -0.3], [568, 236, 0.8], [642, 286, -0.5],
        [670, 382, 0.2], [634, 488, 0.9], [548, 536, -0.2], [442, 530, 0.6],
        [366, 466, -0.7], [348, 366, 0.3], [434, 302, -0.8], [595, 315, 0.4]
    ];
    sprinkles.forEach(([sx, sy, rot]) => {
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(rot);
        ctx.beginPath();
        ctx.roundRect(-22, -9, 44, 18, 9);
        ctx.stroke();
        ctx.restore();
    });

    // Floating Sprinkle Belt Moons & Stars
    drawStarOutline(ctx, 165, 165, 48, 20, 5);
    drawStarOutline(ctx, 865, 175, 44, 19, 5);
    drawStarOutline(ctx, 160, 590, 38, 16, 5);
    drawStarOutline(ctx, 855, 585, 46, 20, 5);

    // Mini frosted moon
    ctx.beginPath();
    ctx.arc(855, 385, 54, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(855, 385, 20, 0, Math.PI * 2);
    ctx.stroke();

    // Mini starship teacup
    ctx.beginPath();
    ctx.arc(165, 375, 52, 0, Math.PI * 2);
    ctx.stroke();
    drawStarOutline(ctx, 165, 375, 26, 11, 5);
}

function drawMoonlitBlossomClearing(ctx) {
    drawFrameBorder(ctx);
    strokeSetup(ctx, 7);

    // Rolling moonlit meadow
    ctx.beginPath();
    ctx.moveTo(26, 595);
    ctx.quadraticCurveTo(280, 525, 520, 595);
    ctx.quadraticCurveTo(760, 660, CANVAS_WIDTH - 26, 575);
    ctx.stroke();

    // Big Smiling Full Moon
    ctx.beginPath();
    ctx.arc(512, 168, 86, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(475, 140, 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(554, 198, 20, 0, Math.PI * 2);
    ctx.stroke();

    // Three Giant Musical Blossoms
    const flowers = [
        { x: 250, y: 375, r: 58, stemY: 565 },
        { x: 512, y: 395, r: 70, stemY: 595 },
        { x: 774, y: 365, r: 58, stemY: 608 }
    ];

    flowers.forEach((f) => {
        // Stem
        ctx.beginPath();
        ctx.roundRect(f.x - 10, f.y + f.r * 0.7, 20, f.stemY - (f.y + f.r * 0.7), 8);
        ctx.stroke();

        // Leaves
        ctx.beginPath();
        ctx.ellipse(f.x - 42, f.y + f.r * 1.6, 36, 18, -0.45, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(f.x + 42, f.y + f.r * 1.9, 36, 18, 0.45, 0, Math.PI * 2);
        ctx.stroke();

        // 6 Petals
        for (let p = 0; p < 6; p++) {
            const a = (p * Math.PI * 2) / 6;
            const px = f.x + Math.cos(a) * (f.r * 0.95);
            const py = f.y + Math.sin(a) * (f.r * 0.95);
            ctx.beginPath();
            ctx.arc(px, py, f.r * 0.56, 0, Math.PI * 2);
            ctx.stroke();
        }

        // Flower Center
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r * 0.52, 0, Math.PI * 2);
        ctx.stroke();
        drawStarOutline(ctx, f.x, f.y, f.r * 0.34, f.r * 0.15, 5);
    });

    // Floating Musical Notes
    [[145, 195], [350, 145], [685, 145], [875, 205]].forEach(([nx, ny]) => {
        ctx.beginPath();
        ctx.ellipse(nx, ny, 22, 16, -0.35, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(nx + 18, ny - 4);
        ctx.lineTo(nx + 18, ny - 64);
        ctx.quadraticCurveTo(nx + 48, ny - 54, nx + 42, ny - 28);
        ctx.stroke();
    });

    drawStarOutline(ctx, 130, 665, 28, 12, 5);
    drawStarOutline(ctx, 888, 660, 28, 12, 5);
}

function drawPlutoLuminousLabyrinth(ctx) {
    drawFrameBorder(ctx);
    strokeSetup(ctx, 7);

    // Crystal Archway behind Treasure
    ctx.beginPath();
    ctx.arc(512, 470, 275, Math.PI, 0, false);
    ctx.lineTo(787, 560);
    ctx.lineTo(725, 560);
    ctx.lineTo(725, 470);
    ctx.arc(512, 470, 213, 0, Math.PI, true);
    ctx.lineTo(299, 560);
    ctx.lineTo(237, 560);
    ctx.closePath();
    ctx.stroke();

    // Luminous Stepping Stones
    ctx.beginPath();
    ctx.moveTo(26, 560);
    ctx.lineTo(CANVAS_WIDTH - 26, 560);
    ctx.stroke();
    [[260, 645, 76, 32], [512, 650, 96, 36], [764, 645, 76, 32]].forEach(([x, y, rx, ry]) => {
        ctx.beginPath();
        ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
    });

    // Treasure Chest Base
    ctx.beginPath();
    ctx.roundRect(356, 404, 312, 156, 18);
    ctx.stroke();

    // Chest Bands & Lock Emblem
    ctx.beginPath();
    ctx.rect(418, 404, 36, 156);
    ctx.rect(570, 404, 36, 156);
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(480, 444, 64, 62, 14);
    ctx.stroke();
    drawStarOutline(ctx, 512, 475, 20, 9, 5);

    // Open Chest Lid
    ctx.beginPath();
    ctx.moveTo(356, 404);
    ctx.quadraticCurveTo(512, 274, 668, 404);
    ctx.closePath();
    ctx.stroke();

    // Glowing Starlight Gems spilling out
    [[430, 384, 30], [512, 344, 42], [594, 384, 30]].forEach(([gx, gy, r]) => {
        ctx.beginPath();
        ctx.moveTo(gx, gy - r);
        ctx.lineTo(gx + r * 0.85, gy);
        ctx.lineTo(gx, gy + r * 0.72);
        ctx.lineTo(gx - r * 0.85, gy);
        ctx.closePath();
        ctx.stroke();
    });

    // Crystal Spires on left and right
    const crystals = [
        [130, 560, 88, 250],
        [192, 560, 66, 175],
        [894, 560, 88, 250],
        [832, 560, 66, 175]
    ];
    crystals.forEach(([cx, baseY, w, h]) => {
        ctx.beginPath();
        ctx.moveTo(cx - w / 2, baseY);
        ctx.lineTo(cx - w / 2, baseY - h * 0.68);
        ctx.lineTo(cx, baseY - h);
        ctx.lineTo(cx + w / 2, baseY - h * 0.68);
        ctx.lineTo(cx + w / 2, baseY);
        ctx.closePath();
        ctx.stroke();
    });

    drawStarOutline(ctx, 512, 128, 44, 19, 8);
    drawStarOutline(ctx, 185, 165, 32, 14, 5);
    drawStarOutline(ctx, 840, 165, 32, 14, 5);
}

export const COLORING_PAGES = [
    {
        id: 'juliet-and-uni',
        title: 'Juliet & Uni Under the Stars',
        book: 'Juliet’s Grand Adventures',
        badge: 'Starter Page',
        source: 'starter-vector',
        accent: '#ff8574',
        draw: drawJulietAndUni
    },
    {
        id: 'starbeards-compass-ship',
        title: 'Captain Starbeard’s Cosmic Ship',
        book: 'Starbeard and the Starwater',
        badge: 'Starter Page',
        source: 'starter-vector',
        accent: '#ffd36b',
        draw: drawStarbeardsCompassShip
    },
    {
        id: 'three-little-planets',
        title: 'The Three Little Planets',
        book: 'The Three Little Planets',
        badge: 'Starter Page',
        source: 'starter-vector',
        accent: '#49a6ff',
        draw: drawThreeLittlePlanets
    },
    {
        id: 'doughnut-planet-map',
        title: 'Doughnut Planet & Sprinkle Belt',
        book: 'Starbeard & the Doughnut Planet Map',
        badge: 'Starter Page',
        source: 'starter-vector',
        accent: '#ff7fb5',
        draw: drawDoughnutPlanet
    },
    {
        id: 'moonlit-blossom-clearing',
        title: 'Moonlit Blossom Orchestra',
        book: 'Song of the Moonlit Blossom Planet',
        badge: 'Starter Page',
        source: 'starter-vector',
        accent: '#c1b0ff',
        draw: drawMoonlitBlossomClearing
    },
    {
        id: 'pluto-luminous-labyrinth',
        title: 'Pluto’s Luminous Treasure',
        book: 'Treasure of Pluto & the Luminous Labyrinth',
        badge: 'Starter Page',
        source: 'starter-vector',
        accent: '#9ee7d2',
        draw: drawPlutoLuminousLabyrinth
    }
];

export function renderPageThumbnail(page, width = 320, height = 240) {
    const src = document.createElement('canvas');
    src.width = CANVAS_WIDTH;
    src.height = CANVAS_HEIGHT;
    const sctx = src.getContext('2d');
    sctx.fillStyle = '#fffdf8';
    sctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    page.draw(sctx);

    const out = document.createElement('canvas');
    out.width = width;
    out.height = height;
    const octx = out.getContext('2d');
    octx.drawImage(src, 0, 0, width, height);
    return out.toDataURL('image/png');
}
