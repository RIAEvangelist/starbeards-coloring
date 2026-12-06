// Offline-first Service Worker for Starbeard's Coloring Studio PWA / Play Store TWA.
// Strictly caches local same-origin app assets only — zero external telemetry or fetches.

const CACHE_NAME = 'starbeards-coloring-v0.3.0';

const PRECACHE_ASSETS = [
    './',
    './index.html',
    './manifest.webmanifest',
    './styles/app.css?v=3',
    './src/app.js',
    './src/coloring-engine.js',
    './src/pages.js',
    './src/palettes.js',
    './src/parent-hub.js',
    './src/storage.js',
    './data/art-review-catalog.json',
    './assets/icons/icon.svg',
    './assets/icons/icon-192.png',
    './assets/icons/icon-512.png',
    './assets/icons/icon-maskable-512.png',
    './assets/pages/01-three-little-planets.png',
    './assets/pages/02-starwater-discovery.png',
    './assets/pages/03-doughnut-planet-voyage.png',
    './assets/pages/04-moonlit-blossom-planet.png',
    './assets/pages/05-pluto-luminous-labyrinth.png',
    './assets/pages/06-galactic-sock-caper.png',
    './assets/pages/refs/01-three-little-planets-ref.jpg',
    './assets/pages/refs/02-starwater-discovery-ref.jpg',
    './assets/pages/refs/03-doughnut-planet-voyage-ref.jpg',
    './assets/pages/refs/04-moonlit-blossom-planet-ref.jpg',
    './assets/pages/refs/05-pluto-luminous-labyrinth-ref.jpg',
    './assets/pages/refs/06-galactic-sock-caper-ref.jpg',
    './vendor/dbopfs/arcane/modules/DBOPFS.js',
    './vendor/dbopfs/arcane/modules/AppDataScope.js',
    './vendor/dbopfs/arcane/modules/DBOPFSWorker.js',
    './vendor/dbopfs/node_modules/strong-type/index.js'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => cache.addAll(PRECACHE_ASSETS))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(
                keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
            ))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    if (event.request.method !== 'GET') return;
    const url = new URL(event.request.url);
    if (url.origin !== self.location.origin) return;

    // Network-first for HTML/CSS/JS so updates land immediately while staying 100% offline-capable;
    // Cache-first for static image assets.
    const isCodeAsset = url.pathname.endsWith('.html') || url.pathname.endsWith('.css') || url.pathname.endsWith('.js') || url.pathname === '/';
    if (isCodeAsset) {
        event.respondWith(
            fetch(event.request)
                .then((response) => {
                    if (response && response.status === 200 && response.type === 'basic') {
                        const copy = response.clone();
                        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
                    }
                    return response;
                })
                .catch(() => caches.match(event.request))
        );
        return;
    }

    event.respondWith(
        caches.match(event.request).then((cached) => {
            if (cached) return cached;
            return fetch(event.request).then((response) => {
                if (response && response.status === 200 && response.type === 'basic') {
                    const copy = response.clone();
                    caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
                }
                return response;
            });
        })
    );
});
