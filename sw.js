/* Simple offline cache. Bump VERSION whenever files change so devices pick up updates. */
const VERSION = 'brain-sparks-v2';
const FILES = [
  './', './index.html', './css/styles.css', './manifest.webmanifest',
  './js/core.js', './js/app.js',
  './js/games/memory.js', './js/games/words.js', './js/games/math.js', './js/games/focus.js', './js/games/reading.js',
  './data/words.js', './data/passages.js',
  './fonts/bungee-latin.woff2', './fonts/nunito-latin.woff2',
  './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Network first (so updates show up), falling back to the cache when offline.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then(res => {
      const copy = res.clone();
      caches.open(VERSION).then(c => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match(e.request).then(r => r || caches.match('./index.html')))
  );
});
