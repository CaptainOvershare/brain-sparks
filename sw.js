/* Offline cache. Bump VERSION whenever files change so devices pick up updates
   (including when you add or replace puzzle pictures). */
const VERSION = 'brain-sparks-v11';
const FILES = [
  './', './index.html', './css/styles.css', './manifest.webmanifest',
  './js/core.js', './js/music.js', './js/app.js',
  './js/games/memory.js', './js/games/words.js', './js/games/math.js', './js/games/focus.js', './js/games/reading.js', './js/games/puzzle.js',
  './data/words.js', './data/passages.js', './data/puzzles.js', './data/memory-faces.js',
  './fonts/bungee-latin.woff2', './fonts/nunito-latin.woff2',
  './audio/brain-sparks-theme.mp3',
  // Memory card art (images/memory/)
  './images/memory/walnut.webp', './images/memory/clark.webp', './images/memory/eeyore.webp', './images/memory/raven.webp', './images/memory/abby.webp', './images/memory/norman.webp', './images/memory/cardinal.webp', './images/memory/chickadee.webp', './images/memory/bluejay.webp', './images/memory/robin.webp', './images/memory/goldfinch.webp', './images/memory/bluebird.webp', './images/memory/hummingbird.webp', './images/memory/starlife.webp', './images/memory/book.webp', './images/memory/tree.webp', './images/memory/projector.webp', './images/memory/sourdough.webp', './images/memory/chainsaw.webp', './images/memory/skidder.webp', './images/memory/butterfly.webp',
  './images/brand/brain-hero.webp', './images/brand/brain-logo.webp',
  './favicon.ico', './icons/favicon-32.png', './icons/favicon-48.png', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'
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

// Music: serve from the cache, answering "Range" requests with 206 (Safari needs this for media).
async function audioResponse(req) {
  const cache = await caches.open(VERSION);
  let res = await cache.match(req.url);
  if (!res) {
    try {
      res = await fetch(req.url);               // full file, no Range header
      if (res.ok && res.status === 200) await cache.put(req.url, res.clone());
    } catch (e) { return fetch(req); }
  }
  const range = req.headers.get('range');
  if (!range || !res.ok) return res;
  const buf = await res.arrayBuffer();
  const m = /bytes=(\d*)-(\d*)/.exec(range) || [];
  let start = m[1] ? parseInt(m[1], 10) : 0, end = m[2] ? parseInt(m[2], 10) : buf.byteLength - 1;
  if (!m[1] && m[2]) { start = buf.byteLength - parseInt(m[2], 10); end = buf.byteLength - 1; }
  end = Math.min(end, buf.byteLength - 1);
  return new Response(buf.slice(start, end + 1), {
    status: 206, statusText: 'Partial Content',
    headers: { 'Content-Type': res.headers.get('Content-Type') || 'audio/mpeg', 'Content-Range': `bytes ${start}-${end}/${buf.byteLength}`, 'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes' }
  });
}

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  if (url.pathname.includes('/audio/')) { e.respondWith(audioResponse(e.request)); return; }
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
      if (res.status === 200) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)).catch(() => {}); }
      return res;
    }).catch(() => caches.match(e.request).then(r => r || caches.match('./index.html')))
  );
});
