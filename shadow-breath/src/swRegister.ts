/**
 * Production Service Worker registration & persistent storage helpers.
 * Keeps game sprites, backdrops, and MP3 music cached on device disk across
 * sessions, refreshing ONLY files whose content hash changed in a new deploy.
 */
export function registerGameServiceWorker(): void {
  if (!import.meta.env.PROD || typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return;
  }

  const register = () => {
    const swUrl = `${import.meta.env.BASE_URL}sw.js`;
    navigator.serviceWorker
      .register(swUrl, { scope: import.meta.env.BASE_URL })
      .then((reg) => {
        // A new service worker appeared: re-check the bundle fingerprint now
        // so the "update available" pill can appear without waiting for polling.
        reg.addEventListener('updatefound', () => {
          const installing = reg.installing;
          installing?.addEventListener('statechange', () => {
            if (installing.state === 'activated' || installing.state === 'installed') {
              void checkForAppUpdate();
            }
          });
        });
        // Trigger a non-destructive hash-diff check when returning to the app
        reg.active?.postMessage({ type: 'SB_CHECK_UPDATES' });
        void reg.update().catch(() => undefined);
      })
      .catch(() => {
        // Silent failure: game runs normally without offline caching
      });

    // Politely request persistent storage so Android Chrome won't evict cached assets
    if (navigator.storage && typeof navigator.storage.persist === 'function') {
      void navigator.storage.persist().catch(() => undefined);
    }
  };

  if (document.readyState === 'complete') {
    register();
  } else {
    window.addEventListener('load', register, { once: true });
  }
}

export function supportsGameCache(): boolean {
  return typeof window !== 'undefined' && 'caches' in window;
}

export async function getGameCacheSizeBytes(): Promise<number | null> {
  if (typeof navigator === 'undefined' || !navigator.storage?.estimate) return null;
  try {
    const estimate = await navigator.storage.estimate();
    return typeof estimate.usage === 'number' ? estimate.usage : null;
  } catch {
    return null;
  }
}

export async function clearGameCaches(): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
      await new Promise<void>((resolve) => {
        const channel = new MessageChannel();
        const timeout = window.setTimeout(resolve, 2000);
        channel.port1.onmessage = () => {
          window.clearTimeout(timeout);
          resolve();
        };
        navigator.serviceWorker.controller!.postMessage({ type: 'SB_CLEAR_CACHE' }, [channel.port2]);
      });
    }
    if ('caches' in window) {
      const keys = await window.caches.keys();
      await Promise.all(keys.map((key) => window.caches.delete(key)));
    }
  } catch {
    // Ignore cleanup errors
  }
}

export function formatCacheBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/* ── App update detection (pull-to-refresh is disabled by design) ─────────
   The service worker serves index.html network-first, so a fresh deploy is
   picked up on the next launch — but the player needs to KNOW. We compare
   the hashed bundle fingerprint in the live index.html against the running
   page (JS + CSS hashes, so CSS-only deploys count too) and notify listeners;
   the UI shows a dismissible "Restart" pill. Nothing ever auto-reloads. */

const UPDATE_DISMISSED_KEY = 'sb-dismissed-update';
const UPDATE_CHECK_INTERVAL_MS = 120_000;
const UPDATE_CHECK_THROTTLE_MS = 20_000;

export function bundleFingerprintFromHtml(html: string): string | null {
  const js = /assets\/index-([A-Za-z0-9_-]+)\.js/.exec(html)?.[1];
  const css = /assets\/index-([A-Za-z0-9_-]+)\.css/.exec(html)?.[1];
  if (!js && !css) return null;
  return `${js ?? ''}.${css ?? ''}`;
}

export function currentBundleFingerprint(): string | null {
  if (typeof document === 'undefined') return null;
  const refs = [...document.querySelectorAll('script[src], link[href]')]
    .map((el) => el.getAttribute('src') ?? el.getAttribute('href') ?? '')
    .join('\n');
  return bundleFingerprintFromHtml(refs);
}

type AppUpdateListener = (fingerprint: string) => void;

const appUpdateListeners = new Set<AppUpdateListener>();
let lastNotifiedFingerprint: string | null = null;
let lastUpdateCheckAt = 0;
let updateChecksStarted = false;

export function onAppUpdateAvailable(listener: AppUpdateListener): () => void {
  appUpdateListeners.add(listener);
  return () => {
    appUpdateListeners.delete(listener);
  };
}

function notifyAppUpdate(fingerprint: string): void {
  if (fingerprint === lastNotifiedFingerprint) return;
  lastNotifiedFingerprint = fingerprint;
  appUpdateListeners.forEach((listener) => {
    try {
      listener(fingerprint);
    } catch {
      // Listener errors must never break update checking.
    }
  });
}

/**
 * Fetch the live index.html and compare its bundle fingerprint with the
 * running page. Notifies listeners when a newer deploy exists.
 * Returns the latest fingerprint found (or null when unavailable/no parsing).
 */
export async function checkForAppUpdate(): Promise<string | null> {
  if (typeof window === 'undefined') return null;
  const now = Date.now();
  if (now - lastUpdateCheckAt < UPDATE_CHECK_THROTTLE_MS) return lastNotifiedFingerprint;
  lastUpdateCheckAt = now;
  try {
    const url = `${import.meta.env.BASE_URL}index.html?sbupdate=${now}`;
    const response = await fetch(url, { cache: 'no-store' });
    if (!response.ok) return null;
    const latest = bundleFingerprintFromHtml(await response.text());
    const current = currentBundleFingerprint();
    if (latest && current && latest !== current) notifyAppUpdate(latest);
    return latest;
  } catch {
    return null;
  }
}

/** Start lifetime-of-page update polling (registration commit + interval + return-to-app). */
export function startAppUpdateChecks(): void {
  if (updateChecksStarted || !import.meta.env.PROD || typeof window === 'undefined') return;
  updateChecksStarted = true;
  void checkForAppUpdate();
  window.setInterval(() => {
    void checkForAppUpdate();
  }, UPDATE_CHECK_INTERVAL_MS);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void checkForAppUpdate();
  });
}

export function getDismissedUpdateFingerprint(): string | null {
  try {
    return localStorage.getItem(UPDATE_DISMISSED_KEY);
  } catch {
    return null;
  }
}

export function dismissAppUpdate(fingerprint: string): void {
  try {
    localStorage.setItem(UPDATE_DISMISSED_KEY, fingerprint);
  } catch {
    // Private mode / blocked storage: the reminder simply reappears next launch.
  }
}
