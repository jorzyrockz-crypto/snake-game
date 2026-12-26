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
