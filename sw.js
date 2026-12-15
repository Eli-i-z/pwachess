// Network first (so updates arrive), cache as the offline fallback.
// Everything the app needs, bots and puzzles included, is cached on install so it works offline.
const CACHE = 'ipad-chess-v6';
const FILES = ['./', 'index.html', 'style.css', 'manifest.webmanifest',
  'js/app.js', 'js/board.js', 'js/bots.js', 'js/config.js', 'js/editor.js', 'js/endgames.js', 'js/evaluation.js', 'js/game.js', 'js/games-io.js',
  'js/icons.js', 'js/lessons.js', 'js/lessons-data.js', 'js/lessons-tier2.js', 'js/lessons-tier3.js', 'js/modes.js', 'js/net.js',
  'js/openings.js', 'js/pgn.js', 'js/pieces.js', 'js/play.js', 'js/position.js', 'js/puzzles.js', 'js/puzzle-data.js', 'js/review.js',
  'js/settings.js', 'js/sound.js', 'js/store.js', 'js/teach.js', 'js/train.js', 'js/ui.js',
  'js/engine/client.js', 'js/engine/engine.js', 'js/engine/worker.js',
  'vendor/chess.js', 'vendor/peerjs.min.js',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('ipad-chess-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(fetch(e.request)
    .then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
      return res;
    })
    .catch(() => caches.match(e.request, { ignoreSearch: true })));
});
