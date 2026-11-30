/* Offline cache. Bump VERSION whenever files change so devices pick up updates
   (including when you add or replace puzzle pictures). */
const VERSION = 'brain-sparks-v4';
const FILES = [
  './', './index.html', './css/styles.css', './manifest.webmanifest',
  './js/core.js', './js/app.js',
  './js/games/memory.js', './js/games/words.js', './js/games/math.js', './js/games/focus.js', './js/games/reading.js', './js/games/puzzle.js',
  './data/words.js', './data/passages.js', './data/puzzles.js',
  './fonts/bungee-latin.woff2', './fonts/nunito-latin.woff2',
  './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'
];

// Read the puzzle picture list from the same file the game uses, so there is only one list to edit.
function puzzleImages() {
  try {
    self.window = self;
    importScripts('./data/puzzles.js');
    return (self.BS_PUZZLES || []).map(p => './images/puzzles/' + encodeURI(p.file));
  } catch (e) { return []; }
}

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    await cache.addAll(FILES);
    // Pictures are cached one by one so a single missing file never breaks the app.
    await Promise.all(puzzleImages().map(u => cache.add(u).catch(() => {})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  const isPicture = url.pathname.includes('/images/');
  if (isPicture) {
    // Pictures: show the cached copy instantly, refresh it in the background.
    e.respondWith(caches.open(VERSION).then(async cache => {
      const hit = await cache.match(e.request);
      const net = fetch(e.request).then(res => { if (res.ok) cache.put(e.request, res.clone()); return res; }).catch(() => hit);
      return hit || net;
    }));
    return;
  }
  // Everything else: network first (so updates show up), cache when offline.
  e.respondWith(
    fetch(e.request).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match(e.request).then(r => r || caches.match('./index.html')))
  );
});
