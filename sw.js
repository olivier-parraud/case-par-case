/* SuGoy : garde l'appli disponible hors ligne. Les tomes eux-mêmes sont gardés par l'appli (IndexedDB). */
const VERSION = 'cpc-v112';
const SHELL = [
  './',
  'index.html',
  'styles.css?v=112',
  'sugoy.css?v=112',
  'ct.css?v=112',
  'v5.css?v=112',
  'fonts/bebas-neue.woff2',
  'fonts/ibm-plex-mono-latin-400-normal.woff2',
  'fonts/ibm-plex-mono-latin-600-normal.woff2',
  'fonts/roboto-condensed-latin-400-normal.woff2',
  'fonts/roboto-condensed-latin-700-normal.woff2',
  'core.js?v=112',
  'panels.js?v=112',
  'reader.js?v=112',
  'catalog.js?v=112',
  'book.js?v=112',
  'audio.js?v=112',
  'booktext.js?v=4.9.2',
  'prep.js?v=112',
  'listen.js?v=112',
  'comics.js?v=112',
  'views.js?v=112',
  'ui.js?v=112',
  'guides.js?v=112',
  'ctdata.js?v=112',
  'ctheroes.js?v=112',
  'ct.js?v=112',
  'evmag.js?v=112',
  'v5.js?v=112',
  'manifest.webmanifest',
  'icons/icon-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/favicon.png',
  'vendor/pdf.min.js?v=112',
  'vendor/pdf.worker.min.js?v=112',
  'vendor/jszip.min.js?v=112',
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
