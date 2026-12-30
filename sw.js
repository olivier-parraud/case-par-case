/* SuGoy : garde l'appli disponible hors ligne. Les tomes eux-mêmes sont gardés par l'appli (IndexedDB). */
const VERSION = 'cpc-v122';
const SHELL = [
  './',
  'index.html',
  'styles.css?v=122',
  'sugoy.css?v=122',
  'ct.css?v=122',
  'v5.css?v=122', 'logos/marvel.webp?v=122', 'logos/dc.webp?v=122', 'logos/starwars.webp?v=122',
  'fonts/bebas-neue.woff2',
  'core.js?v=122',
  'panels.js?v=122',
  'reader.js?v=122',
  'catalog.js?v=122',
  'book.js?v=122',
  'audio.js?v=122',
  'booktext.js?v=4.9.2',
  'prep.js?v=122',
  'listen.js?v=122',
  'comics.js?v=122',
  'views.js?v=122',
  'ui.js?v=122',
  'guides.js?v=122',
  'ctdata.js?v=122',
  'ctheroes.js?v=122',
  'ct.js?v=122',
  'evmag.js?v=122',
  'v5.js?v=122',
  'manifest.webmanifest',
  'icons/icon-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/favicon.png',
  'vendor/pdf.min.js?v=122',
  'vendor/pdf.worker.min.js?v=122',
  'vendor/jszip.min.js?v=122',
  'vendor/libarchive/src/libarchive.js',
  'vendor/unrar/unrar.bundle.js',
  'vendor/unrar/unrar.wasm',
  'vendor/libarchive/src/compressed-file.js',
  'vendor/libarchive/dist/worker-bundle.js',
  'vendor/libarchive/dist/wasm-gen/libarchive.wasm'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION && k !== 'cpc-auth').map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // Google Drive et Google sign-in : jamais en cache
  // Livres audio lus en continu depuis le Drive : le service worker ajoute la connexion Google à chaque morceau demandé
  if (url.pathname.includes('/__drive/')) { e.respondWith(driveProxy(req, url)); return; }
  if (url.pathname.endsWith('asr-worker.js')) return;
  if (req.mode === 'navigate') {
    // Page : le réseau d'abord (mises à jour rapides), la copie en cache hors ligne
    e.respondWith(fetch(req.url, { cache: 'no-store', credentials: 'same-origin' }).then((r) => {
      const copy = r.clone(); caches.open(VERSION).then((c) => c.put('index.html', copy)).catch(() => {});
      return r;
    }).catch(() => caches.match('index.html')));
    return;
  }
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((r) => {
    if (r.ok) { const copy = r.clone(); caches.open(VERSION).then((c) => c.put(req, copy)).catch(() => {}); }
    return r;
  })));
});

async function driveProxy(req, url) {
  const id = url.pathname.split('/__drive/')[1].split('/')[0];
  let tok = '';
  try { const r = await (await caches.open('cpc-auth')).match('tok'); if (r) tok = await r.text(); } catch (e) {}
  const h = { Authorization: 'Bearer ' + tok };
  const rg = req.headers.get('range'); if (rg) h.Range = rg;
  try { return await fetch('https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(id) + '?alt=media&supportsAllDrives=true', { headers: h }); }
  catch (e) { return new Response('', { status: 504 }); }
}
