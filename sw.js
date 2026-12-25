const CACHE = 'snake-v3';
const SCOPE = self.registration.scope;
const SNAKE_PAGE = new URL('snake.html', SCOPE).href;
const SNAKE_PATH = new URL(SNAKE_PAGE).pathname;
const PARTS = ['manifest.webmanifest', 'icon.svg'];
for (let i = 1; i <= 12; i++) PARTS.push('p' + String(i).padStart(2, '0') + '.txt');
const PART_URLS = PARTS.map((path) => new URL(path, SCOPE).href);
const PART_PATHS = new Set(PART_URLS.map((url) => new URL(url).pathname));

// Cache only Snake. The repository root is now the game chooser and must stay live.
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => Promise.all(
      [SNAKE_PAGE, ...PART_URLS].map((url) => cache.add(url).catch(() => {})),
    )).then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.filter((key) => key.startsWith('snake-') && key !== CACHE).map((key) => caches.delete(key)),
    )).then(() => self.clients.claim()),
  );
});

async function networkFirst(request, fallback) {
  try {
    const response = await fetch(request);
    if (response.ok) {
      const copy = response.clone();
      caches.open(CACHE).then((cache) => cache.put(request, copy)).catch(() => {});
    }
    return response;
  } catch (_) {
    const cached = await caches.match(request);
    if (cached) return cached;
    if (fallback) {
      const fallbackResponse = await caches.match(fallback);
      if (fallbackResponse) return fallbackResponse;
    }
    return Response.error();
  }
}

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  const isSnakePage = url.pathname === SNAKE_PATH;
  const isSnakePart = PART_PATHS.has(url.pathname);
  // Do not intercept the chooser, Shadow Breath, or unrelated navigations.
  if (!isSnakePage && !isSnakePart) return;

  event.respondWith(networkFirst(event.request, isSnakePage ? SNAKE_PAGE : undefined));
});
