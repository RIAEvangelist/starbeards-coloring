// Offline-first Service Worker for Starbeard's Coloring PWA / Play Store TWA.
// Network-first for code assets (instant updates when online, offline fallback),
// cache-first for static coloring pages & Starling Academy UI art.

const CACHE_NAME = 'starbeards-coloring-v0.4.0';

const PRECACHE_ASSETS = [
    './',
    './index.html',
    './manifest.webmanifest',
    './styles/app.css?v=4',
    './src/app.js',
    './src/coloring-engine.js',
    './src/pages.js',
    './src/palettes.js',
    './src/parent-hub.js',
    './src/storage.js',
    './assets/icons/icon-192.png',
    './assets/icons/icon-512.png',
    './assets/icons/icon-maskable-512.png',
    './assets/ui/starbeard-compass.png',
    './assets/ui/tool-fill.png',
    './assets/ui/tool-brush.png',
    './assets/ui/tool-crayon.png',
    './assets/ui/tool-glitter.png',
    './assets/ui/tool-eraser.png',
    './assets/ui/jar-glitter-starlight-gold.png',
    './assets/ui/jar-glitter-uni-rainbow.png',
    './assets/ui/jar-glitter-starwater.png',
    './assets/ui/jar-glitter-moonlit-amethyst.png',
    './assets/ui/jar-glitter-juliet-ruby.png',
    './assets/ui/jar-glitter-blossom-rose.png',
    './assets/ui/jar-glitter-nebula-emerald.png',
    './assets/ui/jar-glitter-cosmic-sapphire.png',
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
