/* Offline support.
   Pages, styles and code: try the network first, so an update shows up straight
   away, and fall back to the saved copy when there's no signal.
   Fonts, icons and photos: saved copy first, because they never change. A photo
   is kept once it has been seen.
   Change the number in CACHE whenever a file is added to SHELL.              */
const CACHE = 'natsuku-v3';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'assets/planner.css', 'assets/guide.js', 'assets/qr.js', 'assets/store.js',
  'assets/pages.js', 'assets/planner.js', 'assets/grain.png', 'assets/fonts/cormorant-garamond-latin-wght-normal.woff2',
  'assets/fonts/cormorant-garamond-latin-wght-italic.woff2', 'assets/fonts/figtree-latin-wght-normal.woff2',
  'assets/fonts/jp-kai-300.woff2', 'assets/fonts/jp-ku-300.woff2', 'icons/badge.png', 'icons/icon-192.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(SHELL.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => { })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('natsuku-v') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  const keep = res => { if (res.status === 200) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(r.mode === 'navigate' ? u.pathname : r, copy)).catch(() => { }); } return res; };
  const saved = () => caches.match(r.mode === 'navigate' ? u.pathname : r, { ignoreSearch: true });
  if (/\.(woff2|png|jpg|webp)$/.test(u.pathname)) { e.respondWith(saved().then(c => c || fetch(r).then(keep))); return; }
  e.respondWith(fetch(r).then(keep).catch(() => saved().then(c => c || (r.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
