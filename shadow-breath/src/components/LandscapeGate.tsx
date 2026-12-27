import { useEffect, useState } from 'react';

type OrientationWithLock = ScreenOrientation & {
  lock?: (orientation: 'landscape' | 'portrait' | 'any') => Promise<void>;
};

export async function requestLandscapeFullscreen(): Promise<void> {
  try {
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
      await document.documentElement.requestFullscreen();
    }
  } catch {
    // Browser may block fullscreen outside supported gestures/contexts.
  }
  try {
    const orientation = screen.orientation as OrientationWithLock | undefined;
    if (orientation?.lock) {
      await orientation.lock('landscape');
    }
  } catch {
    // iOS Safari and most desktop browsers ignore programmatic orientation lock.
  }
}

export async function toggleDocumentFullscreen(): Promise<boolean> {
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
      return false;
    }
    await requestLandscapeFullscreen();
    return Boolean(document.fullscreenElement);
  } catch {
    return Boolean(document.fullscreenElement);
  }
}

function hasFinePrimaryPointer(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(pointer: fine)').matches && window.matchMedia('(hover: hover)').matches;
}

function isPortraitViewport(): boolean {
  if (typeof window === 'undefined') return false;
  // Mouse-primary windows (desktop, touchscreen laptops) scale normally —
  // the gate exists for coarse-pointer phones/tablets held in portrait.
  if (hasFinePrimaryPointer()) return false;
  return window.innerHeight > window.innerWidth && window.innerWidth < 1024;
}

function canLockLandscape(): boolean {
  if (typeof document === 'undefined') return false;
  if (typeof document.documentElement.requestFullscreen === 'function') return true;
  const orientation = screen.orientation as OrientationWithLock | undefined;
  return typeof orientation?.lock === 'function';
}

/** Prevents the app from rendering squished in portrait; enforces landscape experience. */
export function LandscapeGate() {
  const [portrait, setPortrait] = useState<boolean>(isPortraitViewport);
  const [lockSupported] = useState<boolean>(canLockLandscape);

  useEffect(() => {
    let timer: number | undefined;
    const update = () => {
      if (timer !== undefined) {
        window.clearTimeout(timer);
        timer = undefined;
      }
      if (isPortraitViewport()) {
        // Grace period: a mid-battle grip adjustment (brief portrait) must
        // not instantly cover live gameplay.
        timer = window.setTimeout(() => setPortrait(true), 600);
      } else {
        setPortrait(false);
      }
    };
    const mq = window.matchMedia('(orientation: portrait)');
    mq.addEventListener?.('change', update);
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    update();
    return () => {
      if (timer !== undefined) window.clearTimeout(timer);
      mq.removeEventListener?.('change', update);
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, []);

  if (!portrait) return null;

  return (
    <div className="landscape-gate" role="dialog" aria-modal="true" aria-label="Rotate device to landscape">
      <div className="landscape-gate-card">
        <div className="landscape-phone-icon" aria-hidden="true">
          <div className="landscape-phone-body">
            <span className="landscape-phone-notch" />
          </div>
        </div>
        <div className="landscape-gate-kicker">Shadow Breath · Demon Hunter</div>
        <h2 className="landscape-gate-title">Rotate to Landscape</h2>
        <p className="landscape-gate-copy">
          This game is built exclusively for widescreen landscape play. Turn your device sideways to enter the hunt.
        </p>
        {lockSupported ? (
          <button
            type="button"
            className="landscape-gate-btn"
            onClick={() => void requestLandscapeFullscreen()}
          >
            Lock Landscape &amp; Fullscreen
          </button>
        ) : (
          <div className="landscape-gate-btn is-static" aria-hidden="true">
            Rotate your device
          </div>
        )}
      </div>
    </div>
  );
}
