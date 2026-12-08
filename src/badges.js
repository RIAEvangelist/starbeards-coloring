// 32 Illustrated Starbeard & Starling Academy Collector Badges
// Every badge includes its custom medallion art, rarity tier, clear how-to-earn instructions,
// and an honest on-device DBOPFS progress calculator (current / target).

export const BADGE_TIERS = Object.freeze({
    bronze: { label: 'Bronze Star', rank: 1 },
    silver: { label: 'Silver Comet', rank: 2 },
    gold: { label: 'Gold Nebula', rank: 3 },
    prism: { label: 'Prism Legendary', rank: 4 }
});

export const BADGE_GROUPS = Object.freeze([
    { id: 'all', label: 'All 32' },
    { id: 'milestones', label: 'Milestones' },
    { id: 'mastery', label: 'Glitter & Art' },
    { id: 'universe', label: 'Universe' },
    { id: 'legends', label: 'Focus & Legends' }
]);

export const EXPLORER_BADGES = [
    // ==================== GROUP 1: STARBEARD MILESTONES (8) ====================
    {
        id: 'first-star',
        group: 'milestones',
        tier: 'bronze',
        name: 'First Star',
        art: './assets/badges/first-star.png',
        howToEarn: 'Make your very first color fill or brushstroke on any page.',
        target: 1,
        unit: 'color action',
        progress: (s) => (s.totalFills || 0) + (s.totalStrokes || 0)
    },
    {
        id: 'color-splasher',
        group: 'milestones',
        tier: 'bronze',
        name: 'Academy Paint Splasher',
        art: './assets/badges/color-splasher.png',
        howToEarn: 'Fill 25 spaces using the Starling Academy Paint Pot.',
        target: 25,
        unit: 'fills',
        progress: (s) => s.totalFills || 0
    },
    {
        id: 'brush-apprentice',
        group: 'milestones',
        tier: 'bronze',
        name: 'Star Brush Apprentice',
        art: './assets/badges/brush-apprentice.png',
        howToEarn: 'Paint 40 brushstrokes or prism crayon strokes.',
        target: 40,
        unit: 'strokes',
        progress: (s) => s.totalStrokes || 0
    },
    {
        id: 'gallery-keeper',
        group: 'milestones',
        tier: 'bronze',
        name: 'Gallery Keeper',
        art: './assets/badges/gallery-keeper.png',
        howToEarn: 'Save your very first colored artwork to My Art.',
        target: 1,
        unit: 'saved page',
        progress: (s) => (s.pagesSaved || []).length
    },
    {
        id: 'starbeard-artist',
        group: 'milestones',
        tier: 'silver',
        name: 'Captain’s Artist',
        art: './assets/badges/starbeard-artist.png',
        howToEarn: 'Save 5 different colored Starbeard pages to My Art.',
        target: 5,
        unit: 'saved pages',
        progress: (s) => (s.pagesSaved || []).length
    },
    {
        id: 'master-illustrator',
        group: 'milestones',
        tier: 'gold',
        name: 'Master Illustrator',
        art: './assets/badges/master-illustrator.png',
        howToEarn: 'Save 15 different colored pages across the Starbeard universe.',
        target: 15,
        unit: 'saved pages',
        progress: (s) => (s.pagesSaved || []).length
    },
    {
        id: 'grand-archivist',
        group: 'milestones',
        tier: 'prism',
        name: 'Grand Library Archivist',
        art: './assets/badges/grand-archivist.png',
        howToEarn: 'Save 30 different colored pages in your personal My Art gallery.',
        target: 30,
        unit: 'saved pages',
        progress: (s) => (s.pagesSaved || []).length
    },
    {
        id: 'photo-sharer',
        group: 'milestones',
        tier: 'bronze',
        name: 'Memory Keeper',
        art: './assets/badges/photo-sharer.png',
        howToEarn: 'Tap Save Photo / Download PNG to keep a finished picture on your device.',
        target: 1,
        unit: 'photo saved',
        progress: (s) => s.photosSaved || 0
    },

    // ==================== GROUP 2: GLITTER, COLORS & TEXTURES MASTERY (8) ====================
    {
        id: 'glitter-captain',
        group: 'mastery',
        tier: 'bronze',
        name: 'Glitter Captain',
        art: './assets/badges/glitter-captain.png',
        howToEarn: 'Sprinkle sparkling Starwater Glitter Jars 5 times.',
        target: 5,
        unit: 'glitter uses',
        progress: (s) => s.glitterUses || 0
    },
    {
        id: 'starwater-alchemist',
        group: 'mastery',
        tier: 'silver',
        name: 'Starwater Alchemist',
        art: './assets/badges/starwater-alchemist.png',
        howToEarn: 'Try 5 different Crystal Starwater Glitter Jars.',
        target: 5,
        unit: 'glitter jars',
        progress: (s) => (s.glitterSwatchesUsed || []).length
    },
    {
        id: 'glitter-supernova',
        group: 'mastery',
        tier: 'gold',
        name: 'Glitter Supernova',
        art: './assets/badges/glitter-supernova.png',
        howToEarn: 'Use Starwater Glitter Jars 30 times across your coloring pages.',
        target: 30,
        unit: 'glitter uses',
        progress: (s) => s.glitterUses || 0
    },
    {
        id: 'texture-voyager',
        group: 'mastery',
        tier: 'bronze',
        name: 'Texture Voyager',
        art: './assets/badges/texture-voyager.png',
        howToEarn: 'Paint with Starbeard Cosmic Textures 5 times.',
        target: 5,
        unit: 'texture uses',
        progress: (s) => s.textureUses || 0
    },
    {
        id: 'cosmic-weaver',
        group: 'mastery',
        tier: 'silver',
        name: 'Cosmic Texture Weaver',
        art: './assets/badges/cosmic-weaver.png',
        howToEarn: 'Paint with 5 different Starbeard Cosmic Textures.',
        target: 5,
        unit: 'textures',
        progress: (s) => (s.textureSwatchesUsed || []).length
    },
    {
        id: 'rainbow-uni',
        group: 'mastery',
        tier: 'silver',
        name: 'Uni’s Rainbow Mane',
        art: './assets/badges/rainbow-uni.png',
        howToEarn: 'Explore 10 different normal Starbeard storybook colors.',
        target: 10,
        unit: 'colors',
        progress: (s) => (s.normalColorsUsed || []).length
    },
    {
        id: 'full-palette',
        group: 'mastery',
        tier: 'gold',
        name: 'Prism Palette Master',
        art: './assets/badges/full-palette.png',
        howToEarn: 'Try every single normal color in the Starbeard palette (all 18 colors).',
        target: 18,
        unit: 'colors',
        progress: (s) => (s.normalColorsUsed || []).length
    },
    {
        id: 'tool-collector',
        group: 'mastery',
        tier: 'silver',
        name: 'Academy Tool Tinkerer',
        art: './assets/badges/tool-collector.png',
        howToEarn: 'Try all 5 Starling Academy tools: Fill, Brush, Crayon, Glitter, and Eraser.',
        target: 5,
        unit: 'tools',
        progress: (s) => (s.toolsUsed || []).length
    },

    // ==================== GROUP 3: STARBEARD UNIVERSE EXPLORER (8) ====================
    {
        id: 'bookworm-explorer',
        group: 'universe',
        tier: 'bronze',
        name: 'Starbeard Bookworm',
        art: './assets/badges/bookworm-explorer.png',
        howToEarn: 'Color 3 different Storybook Covers & Classic Scenes.',
        target: 3,
        unit: 'book pages',
        progress: (s, ctx) => ctx.countStartedInCategory('books')
    },
    {
        id: 'character-friend',
        group: 'universe',
        tier: 'silver',
        name: 'Crew Best Friend',
        art: './assets/badges/character-friend.png',
        howToEarn: 'Color 5 different Starbeard Character portraits.',
        target: 5,
        unit: 'characters',
        progress: (s, ctx) => ctx.countStartedInCategory('characters')
    },
    {
        id: 'fleet-commander',
        group: 'universe',
        tier: 'silver',
        name: 'Starship Fleet Commander',
        art: './assets/badges/fleet-commander.png',
        howToEarn: 'Color 4 different Starships & Vehicles (Herbie, Blue Pearl, Golden Whale, etc.).',
        target: 4,
        unit: 'vehicles',
        progress: (s, ctx) => ctx.countStartedInCategory('vehicles')
    },
    {
        id: 'academy-honor',
        group: 'universe',
        tier: 'silver',
        name: 'Starling Academy Honor Roll',
        art: './assets/badges/academy-honor.png',
        howToEarn: 'Color 4 Starling Academy & Prism Galaxy pages.',
        target: 4,
        unit: 'academy pages',
        progress: (s, ctx) => ctx.countStartedInCategory('academy')
    },
    {
        id: 'admiral-wings',
        group: 'universe',
        tier: 'silver',
        name: 'Admiral Pigeon’s Squadron',
        art: './assets/badges/admiral-wings.png',
        howToEarn: 'Color 4 Admiral Pigeon Origins pages.',
        target: 4,
        unit: 'pigeon pages',
        progress: (s, ctx) => ctx.countStartedInCategory('pigeon')
    },
    {
        id: 'world-cartographer',
        group: 'universe',
        tier: 'silver',
        name: 'Master Mapper’s Compass',
        art: './assets/badges/world-cartographer.png',
        howToEarn: 'Color 5 different Places, Planets & Cosmic Worlds.',
        target: 5,
        unit: 'places',
        progress: (s, ctx) => ctx.countStartedInCategory('places')
    },
    {
        id: 'botanist-bloom',
        group: 'universe',
        tier: 'silver',
        name: 'Cosmic Botanist',
        art: './assets/badges/botanist-bloom.png',
        howToEarn: 'Color 3 Magical Plants, Flora & Cosmic Creatures pages.',
        target: 3,
        unit: 'flora pages',
        progress: (s, ctx) => ctx.countStartedInCategory('flora')
    },
    {
        id: 'universe-voyager',
        group: 'universe',
        tier: 'prism',
        name: 'Grand Universe Voyager',
        art: './assets/badges/universe-voyager.png',
        howToEarn: 'Color at least 1 page from all 7 Starbeard categories (Books, Characters, Vehicles, Places, Plants, Academy & Pigeon).',
        target: 7,
        unit: 'categories',
        progress: (s, ctx) => ctx.distinctCategoriesStarted()
    },

    // ==================== GROUP 4: FOCUS, HABITS & STARBEARD LEGENDS (8) ====================
    {
        id: 'detail-detective',
        group: 'legends',
        tier: 'bronze',
        name: 'Detail Zoom Detective',
        art: './assets/badges/detail-detective.png',
        howToEarn: 'Pinch or tap the Zoom button to color tiny details up close.',
        target: 1,
        unit: 'zoom',
        progress: (s) => s.zoomUses || 0
    },
    {
        id: 'zen-artist',
        group: 'legends',
        tier: 'bronze',
        name: 'Cosmic Mudra Focus',
        art: './assets/badges/zen-artist.png',
        howToEarn: 'Try full-screen Focus Mode by tapping the down arrow to hide the tray.',
        target: 1,
        unit: 'focus mode',
        progress: (s) => s.zenUses || 0
    },
    {
        id: 'storybook-scholar',
        group: 'legends',
        tier: 'bronze',
        name: 'Storybook Peek Scholar',
        art: './assets/badges/storybook-scholar.png',
        howToEarn: 'Open the Storybook Peek button 3 times to see the original Starbeard art.',
        target: 3,
        unit: 'peeks',
        progress: (s) => s.refPeeks || 0
    },
    {
        id: 'patient-painter',
        group: 'legends',
        tier: 'silver',
        name: 'Patient Stargazer',
        art: './assets/badges/patient-painter.png',
        howToEarn: 'Spend 10 cozy minutes coloring in Starbeard’s Coloring Studio.',
        target: 600,
        unit: 'seconds',
        formatProgress: (cur) => `${Math.min(10, Math.floor(cur / 60))}/10 min`,
        progress: (s) => s.secondsColored || 0
    },
    {
        id: 'marathon-creator',
        group: 'legends',
        tier: 'gold',
        name: 'Nebula Marathon Artist',
        art: './assets/badges/marathon-creator.png',
        howToEarn: 'Spend 30 total minutes coloring across all your adventures.',
        target: 1800,
        unit: 'seconds',
        formatProgress: (cur) => `${Math.min(30, Math.floor(cur / 60))}/30 min`,
        progress: (s) => s.secondsColored || 0
    },
    {
        id: 'happy-accidents',
        group: 'legends',
        tier: 'bronze',
        name: 'Second-Chance Tinkerer',
        art: './assets/badges/happy-accidents.png',
        howToEarn: 'Use Undo or the Academy Crystal Eraser 5 times to refine your artwork.',
        target: 5,
        unit: 'refinements',
        progress: (s) => s.refinements || 0
    },
    {
        id: 'blackbeard-buccaneer',
        group: 'legends',
        tier: 'gold',
        name: 'Black Beard’s Buccaneer',
        art: './assets/badges/blackbeard-buccaneer.png',
        howToEarn: 'Color Captain Black Beard, The Golden Whale, The Blue Pearl, or Port Galleon.',
        target: 1,
        unit: 'buccaneer page',
        progress: (s, ctx) => ctx.countBlackbeardPages()
    },
    {
        id: 'starbeard-legend',
        group: 'legends',
        tier: 'prism',
        name: 'Starbeard’s Grand Legend',
        art: './assets/badges/starbeard-legend.png',
        howToEarn: 'Unlock 20 other Starbeard Explorer Badges to earn the ultimate collector crest!',
        target: 20,
        unit: 'badges',
        progress: (s, ctx) => ctx.otherBadgesEarnedCount
    }
];

const BLACKBEARD_PAGE_KEYWORDS = ['blackbeard', 'golden-whale', 'blue-pearl', 'yose-might', 'port-galleon', 'caramel-cove'];

export function evaluateBadges(stats, pagesCatalog = []) {
    const startedSet = new Set([...(stats.pagesStarted || []), ...(stats.pagesSaved || [])]);
    const pageById = new Map(pagesCatalog.map((p) => [p.id, p]));

    const ctx = {
        countStartedInCategory(cat) {
            let n = 0;
            for (const id of startedSet) {
                const p = pageById.get(id);
                if (p && p.category === cat) n += 1;
            }
            return n;
        },
        distinctCategoriesStarted() {
            const cats = new Set();
            for (const id of startedSet) {
                const p = pageById.get(id);
                if (p?.category) cats.add(p.category);
            }
            return cats.size;
        },
        countBlackbeardPages() {
            let n = 0;
            for (const id of startedSet) {
                if (BLACKBEARD_PAGE_KEYWORDS.some((kw) => id.includes(kw))) n += 1;
            }
            return n;
        },
        otherBadgesEarnedCount: 0
    };

    const earned = new Set(stats.badges || []);
    const details = [];

    // First pass: evaluate all non-meta badges
    for (const badge of EXPLORER_BADGES) {
        if (badge.id === 'starbeard-legend') continue;
        const current = Math.max(0, Number(badge.progress(stats, ctx)) || 0);
        if (current >= badge.target) earned.add(badge.id);
        const isEarned = earned.has(badge.id);
        details.push({
            ...badge,
            current,
            earned: isEarned,
            pct: isEarned ? 100 : Math.min(100, Math.round((current / badge.target) * 100)),
            progressLabel: badge.formatProgress
                ? badge.formatProgress(current, badge.target)
                : `${Math.min(current, badge.target)}/${badge.target} ${badge.unit}`
        });
    }

    // Second pass: evaluate Grand Legend meta-badge
    const otherEarned = details.filter((d) => d.earned).length;
    ctx.otherBadgesEarnedCount = otherEarned;
    const legend = EXPLORER_BADGES.find((b) => b.id === 'starbeard-legend');
    if (legend) {
        if (otherEarned >= legend.target) earned.add(legend.id);
        const legendEarned = earned.has(legend.id);
        details.push({
            ...legend,
            current: otherEarned,
            earned: legendEarned,
            pct: legendEarned ? 100 : Math.min(100, Math.round((otherEarned / legend.target) * 100)),
            progressLabel: `${Math.min(otherEarned, legend.target)}/${legend.target} badges`
        });
    }

    return {
        earnedIds: Array.from(earned),
        details
    };
}
