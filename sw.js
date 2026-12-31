// Offline play. Always tries the network first, so an update is never stuck behind an old copy.
const CACHE = 'pingpong-4';
const FILES = ['./', 'style.css', 'manifest.webmanifest', 'src/main.js', 'src/app.js', 'src/game.js', 'src/places.js', 'src/looks.js', 'src/people.js', 'src/print.js', 'src/sound.js', 'src/store.js', 'vendor/three.js', 'assets/familjen.woff2', 'assets/shoulders.woff2', 'assets/icon.svg'];
addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('pingpong-') && k !== CACHE).map(k => caches.delete(k)))).then(() => clients.claim())));
addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !FILES.some(f => new URL(f, registration.scope).pathname === u.pathname)) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
