const CACHE = 'snake-v1';
const PARTS = ['manifest.webmanifest', 'icon.svg'];
for (let i = 1; i <= 12; i++) PARTS.push('p' + String(i).padStart(2, '0') + '.txt');

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => Promise.all(['./', ...PARTS].map((u) => cache.add(u).catch(() => {})))).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((cache) => cache.put(event.request, copy)).catch(() => {});
      return res;
    }).catch(async () => {
      if (event.request.mode === 'navigate') return (await caches.match('./')) || Response.error();
      throw new Error('offline');
    }))
  );
});
