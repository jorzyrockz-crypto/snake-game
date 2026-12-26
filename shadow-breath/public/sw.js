/* ============================================================================
   Shadow Breath: Demon Hunter — Persistent Asset Service Worker
   - Caches sprites, backdrops, UI WebPs & MP3s on device storage (not RAM)
   - Only invalidates individual files whose SHA-256 hash changed on update
   - Network-first for HTML & sw-manifest.json so new deploys always arrive
   - Range-request-safe (206 Partial Content) for cached MP3 audio playback
   ============================================================================ */

const SHELL_CACHE = 'sb-shell-v1';
const RESOURCE_CACHE = 'sb-resources-v1';
const MANIFEST_KEY = './sw-manifest.json';

function scopeUrl(rel) {
  return new URL(rel, self.registration.scope).href;
}

function isResourceUrl(url) {
  const scopePath = new URL(self.registration.scope).pathname;
  return url.origin === self.location.origin && url.pathname.startsWith(`${scopePath}resources/`);
}

function isHashedAssetUrl(url) {
  const scopePath = new URL(self.registration.scope).pathname;
  return url.origin === self.location.origin && url.pathname.startsWith(`${scopePath}assets/`);
}

function canonicalRel(url) {
  const scopePath = new URL(self.registration.scope).pathname;
  return `./${url.pathname.slice(scopePath.length)}`;
}

async function pruneChangedResources() {
  try {
    const shell = await caches.open(SHELL_CACHE);
    const prevResp = await shell.match(scopeUrl(MANIFEST_KEY));
    const prevManifest = prevResp ? await prevResp.json() : null;

    const netResp = await fetch(scopeUrl(MANIFEST_KEY), { cache: 'no-store' });
    if (!netResp.ok) return;
    const nextManifest = await netResp.clone().json();
    await shell.put(scopeUrl(MANIFEST_KEY), netResp);

    const resCache = await caches.open(RESOURCE_CACHE);
    const prevAssets = prevManifest?.assets ?? {};
    const nextAssets = nextManifest?.assets ?? {};

    // Remove ONLY cached resources that were deleted or whose content hash changed.
    // Unchanged sprites & MP3s stay permanently on the phone/tablet!
    const removals = [];
    for (const [rel, oldHash] of Object.entries(prevAssets)) {
      if (!nextAssets[rel] || nextAssets[rel] !== oldHash) {
        removals.push(resCache.delete(scopeUrl(rel)));
      }
    }
    await Promise.all(removals);
  } catch {
    // Offline or manifest unavailable — keep existing cached assets intact.
  }
}

async function serveRangeFromCache(request, cachedResp) {
  const rangeHeader = request.headers.get('range');
  if (!rangeHeader) return cachedResp;
  const match = /bytes=(\d*)-(\d*)/.exec(rangeHeader);
  if (!match) return cachedResp;

  const buf = await cachedResp.arrayBuffer();
  const total = buf.byteLength;
  const start = match[1] ? Number.parseInt(match[1], 10) : 0;
  const end = match[2] ? Math.min(total - 1, Number.parseInt(match[2], 10)) : total - 1;
  if (!Number.isFinite(start) || !Number.isFinite(end) || start > end || start >= total) {
    return new Response(null, {
      status: 416,
      headers: { 'Content-Range': `bytes */${total}` },
    });
  }
  const chunk = buf.slice(start, end + 1);
  return new Response(chunk, {
    status: 206,
    statusText: 'Partial Content',
    headers: {
      'Content-Type': cachedResp.headers.get('Content-Type') || 'audio/mpeg',
      'Content-Range': `bytes ${start}-${end}/${total}`,
      'Content-Length': String(chunk.byteLength),
      'Accept-Ranges': 'bytes',
    },
  });
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) =>
      cache.addAll([scopeUrl('./'), scopeUrl('./index.html'), scopeUrl('./manifest.webmanifest'), scopeUrl('./icon.svg')]).catch(() => undefined),
    ),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key !== SHELL_CACHE && key !== RESOURCE_CACHE)
          .map((key) => caches.delete(key)),
      );
      await pruneChangedResources();
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || typeof data !== 'object') return;
  if (data.type === 'SB_CLEAR_CACHE') {
    event.waitUntil(
      (async () => {
        const keys = await caches.keys();
        await Promise.all(keys.map((key) => caches.delete(key)));
        event.ports?.[0]?.postMessage({ cleared: true });
      })(),
    );
  } else if (data.type === 'SB_CHECK_UPDATES') {
    event.waitUntil(pruneChangedResources());
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // 1. HTML / navigation requests: network-first so updates land immediately
  if (request.mode === 'navigate' || url.pathname.endsWith('/index.html')) {
    event.respondWith(
      fetch(request)
        .then((resp) => {
          if (resp.ok) {
            const copy = resp.clone();
            void caches.open(SHELL_CACHE).then((cache) => cache.put(scopeUrl('./index.html'), copy));
          }
          return resp;
        })
        .catch(async () => {
          const cached = await caches.match(scopeUrl('./index.html'));
          return cached || Response.error();
        }),
    );
    return;
  }

  // 2. sw-manifest.json: network-first so asset-hash diffs stay current
  if (canonicalRel(url) === MANIFEST_KEY) {
    event.respondWith(
      fetch(request, { cache: 'no-store' })
        .then((resp) => {
          if (resp.ok) {
            const copy = resp.clone();
            void caches.open(SHELL_CACHE).then((cache) => cache.put(scopeUrl(MANIFEST_KEY), copy));
          }
          return resp;
        })
        .catch(async () => (await caches.match(scopeUrl(MANIFEST_KEY))) || Response.error()),
    );
    return;
  }

  // 3. Game resources (sprites, backdrops, UI WebPs, MP3 music): persistent cache-first
  if (isResourceUrl(url)) {
    // HEAD probes (used by dungeonMusic.ts) — answer cleanly from cache if available
    event.respondWith(
      (async () => {
        const cache = await caches.open(RESOURCE_CACHE);
        const cacheKey = scopeUrl(canonicalRel(url));
        const cached = await cache.match(cacheKey);
        if (cached) {
          return request.headers.has('range') ? serveRangeFromCache(request, cached) : cached;
        }
        // Range requests miss cache on first stream — fetch full file cleanly in background if small/standard
        const resp = await fetch(request);
        if (resp.status === 200) {
          try {
            await cache.put(cacheKey, resp.clone());
          } catch {
            // Quota full — still return the live network response
          }
        }
        return resp;
      })(),
    );
    return;
  }

  // 4. Vite content-hashed JS/CSS bundles: cache-first
  if (isHashedAssetUrl(url)) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(SHELL_CACHE);
        const cached = await cache.match(request);
        if (cached) return cached;
        const resp = await fetch(request);
        if (resp.ok) {
          try {
            await cache.put(request, resp.clone());
          } catch {
            // Ignore quota errors
          }
        }
        return resp;
      })(),
    );
  }
});
