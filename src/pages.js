// Real illustrated Starbeard coloring book pages (3:4 portrait, 960x1280 transparent ink PNGs)
// generated directly from canon Starbeard's Library storybook illustrations.

export const CANVAS_WIDTH = 960;
export const CANVAS_HEIGHT = 1280;

export const COLORING_PAGES = [
    {
        id: '01-three-little-planets',
        title: 'Three Little Planets',
        book: 'Juliet’s Grand Adventures',
        category: 'adventures',
        accent: '#ffd36b',
        src: './assets/pages/01-three-little-planets.png',
        refSrc: './assets/pages/refs/01-three-little-planets-ref.jpg'
    },
    {
        id: '02-starwater-discovery',
        title: 'Starbeard & the Starwater',
        book: 'Juliet’s Grand Adventures',
        category: 'adventures',
        accent: '#4fd7c9',
        src: './assets/pages/02-starwater-discovery.png',
        refSrc: './assets/pages/refs/02-starwater-discovery-ref.jpg'
    },
    {
        id: '03-doughnut-planet-voyage',
        title: 'Doughnut Planet Voyage',
        book: 'Starbeard & the Doughnut Map',
        category: 'ships',
        accent: '#ff8574',
        src: './assets/pages/03-doughnut-planet-voyage.png',
        refSrc: './assets/pages/refs/03-doughnut-planet-voyage-ref.jpg'
    },
    {
        id: '04-moonlit-blossom-planet',
        title: 'Moonlit Blossom Planet',
        book: 'Starbeard & Uni · Book One',
        category: 'ships',
        accent: '#c1b0ff',
        src: './assets/pages/04-moonlit-blossom-planet.png',
        refSrc: './assets/pages/refs/04-moonlit-blossom-planet-ref.jpg'
    },
    {
        id: '05-pluto-luminous-labyrinth',
        title: 'Pluto’s Luminous Labyrinth',
        book: 'Starbeard & Uni · Book Three',
        category: 'ships',
        accent: '#7ac8ff',
        src: './assets/pages/05-pluto-luminous-labyrinth.png',
        refSrc: './assets/pages/refs/05-pluto-luminous-labyrinth-ref.jpg'
    },
    {
        id: '06-galactic-sock-caper',
        title: 'Great Galactic Sock Caper',
        book: 'Starbeard & Uni · Book Two',
        category: 'adventures',
        accent: '#ff7fb5',
        src: './assets/pages/06-galactic-sock-caper.png',
        refSrc: './assets/pages/refs/06-galactic-sock-caper-ref.jpg'
    }
];

const imageCache = new Map();

export function loadLineArtImage(src) {
    if (imageCache.has(src)) return imageCache.get(src);
    const promise = new Promise((resolve, reject) => {
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => resolve(img);
        img.onerror = (err) => reject(err);
        img.src = src;
    });
    imageCache.set(src, promise);
    return promise;
}
