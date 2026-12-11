// Bump CACHE when the list below changes; old caches are deleted on activate.
const CACHE = 'greenhouse-v42';

// Relative to this file, so the app works from any path (e.g. GitHub Pages
// project sites), not only from the site root.
const APP_SHELL_FILES = [
    './',
    './index.html',
    './reference.html',
    './bitmap.html',
    './style.css',
    './refresh.css',
    './achene.css',
    './welcome.css',
    './patch.css',
    './trellis.css',
    './bitmap.css',
    './lua/blocks.lua',
    './lua/blocks_achene.lua',
    './lua/blocks_grid.lua',
    './vendor/drawflow.js',
    './vendor/fengari.js',
    './vendor/iii-lib.lua',
    './vendor/drawflow.css',
    './img/achene.webp',
    './img/open-grid.svg',
    './img/patcher.webp',
    './diii.js',
    './js/achene.js',
    './js/achene-layout.js',
    './js/achene-panel.js',
    './js/app-update.js',
    './js/backup.js',
    './js/bitmap.js',
    './js/bitmap-tool.js',
    './js/backup-ui.js',
    './js/completions.js',
    './js/connection.js',
    './js/console.js',
    './js/device.js',
    './js/editor.js',
    './js/editor-ui.js',
    './js/files.js',
    './js/firmware.js',
    './js/firmware-ui.js',
    './js/grid.js',
    './js/iii-api.js',
    './js/init-lua.js',
    './js/layout.js',
    './js/dividers.js',
    './js/lua.js',
    './js/midi-decode.js',
    './js/midi-monitor.js',
    './js/midi-ui.js',
    './js/oled.js',
    './js/patch.js',
    './js/patch-screen.js',
    './js/patch-grid.js',
    './js/patch-blocks.js',
    './js/reference.js',
    './js/repl-complete.js',
    './js/trellis-preset.js',
    './js/trellis-ui.js',
    './js/uploads.js',
    './js/virtual-device.js',
    './js/zip.js',
    './vendor/prism-code-editor.js',
    './vendor/prism-code-editor.css',
    './manifest.webmanifest',
    './icons/logo.svg',
    './icons/favicon.svg',
    './icons/icon-192.png',
    './icons/icon-512.png',
    './icons/icon-maskable-512.png'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches
            .open(CACHE)
            .then((cache) => cache.addAll(APP_SHELL_FILES))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches
            .keys()
            .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
            .then(() => self.clients.claim())
    );
});

// Stale-while-revalidate: answer from the cache right away (fast, works
// offline) and refresh the cached copy in the background, so a new release
// shows up on the next load instead of never.
self.addEventListener('fetch', (event) => {
    if (event.request.method !== 'GET') return;

    const requestUrl = new URL(event.request.url);
    if (requestUrl.origin !== self.location.origin) return;

    event.respondWith(
        caches.open(CACHE).then(async (cache) => {
            const cached = await cache.match(event.request, { ignoreSearch: true });
            const network = fetch(event.request)
                .then((response) => {
                    if (response.ok) cache.put(event.request, response.clone());
                    return response;
                })
                .catch(() => cached || Response.error());

            if (cached) {
                event.waitUntil(network);
                return cached;
            }
            return network;
        })
    );
});
