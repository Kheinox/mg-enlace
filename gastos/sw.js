// Service worker de Gastos: guarda solo la pagina y los iconos para abrir sin red.
// Nunca toca los datos (/api/...), el enlace del tunel ni otras webs.
const CACHE = 'gastos-e9f5d3de6459'; // publicar_web.py pone aqui la version del contenido
const SHELL = ['./', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.includes('/api/') || url.pathname.endsWith('enlace.json') || url.pathname.endsWith('version.json')) return;
  // Primero la red (para tener siempre la ultima version); si no hay, la copia guardada.
  e.respondWith(fetch(req, {cache: 'no-cache'}).then(res => {
    if (res.ok) {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(req.mode === 'navigate' ? './' : req, copy));
    }
    return res;
  }).catch(() => caches.match(req.mode === 'navigate' ? './' : req, {ignoreSearch: true})));
});
