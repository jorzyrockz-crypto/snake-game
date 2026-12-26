import { useCallback, useEffect, useState } from 'react';
import type { RefObject } from 'react';

interface WebkitDocument extends Document {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
  webkitFullscreenEnabled?: boolean;
}

interface WebkitElement extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}

function getFullscreenElement(): Element | null {
  const doc = document as WebkitDocument;
  return document.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
}

export function canUseFullscreen(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as WebkitDocument;
  return Boolean(
    document.fullscreenEnabled
    || doc.webkitFullscreenEnabled
    || typeof HTMLElement.prototype.requestFullscreen === 'function'
    || typeof (HTMLElement.prototype as WebkitElement).webkitRequestFullscreen === 'function',
  );
}

export function useFullscreen(
  targetRef: RefObject<HTMLElement | null>,
  focusRef?: RefObject<HTMLElement | null>,
) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [supported] = useState(canUseFullscreen);

  useEffect(() => {
    const onChange = () => {
      const active = getFullscreenElement() === targetRef.current;
      setIsFullscreen(active);
      requestAnimationFrame(() => focusRef?.current?.focus({ preventScroll: true }));
    };
    document.addEventListener('fullscreenchange', onChange);
    document.addEventListener('webkitfullscreenchange', onChange);
    return () => {
      document.removeEventListener('fullscreenchange', onChange);
      document.removeEventListener('webkitfullscreenchange', onChange);
    };
  }, [targetRef, focusRef]);

  const toggleFullscreen = useCallback(async () => {
    const el = targetRef.current as WebkitElement | null;
    if (!el) return;

    const doc = document as WebkitDocument;
    try {
      if (getFullscreenElement()) {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if (doc.webkitExitFullscreen) {
          await doc.webkitExitFullscreen();
        }
      } else if (el.requestFullscreen) {
        await el.requestFullscreen({ navigationUI: 'hide' });
      } else if (el.webkitRequestFullscreen) {
        await el.webkitRequestFullscreen();
      }
    } catch {
      // Ignore if browser or iframe policy blocks Fullscreen API.
    }
  }, [targetRef]);

  return { isFullscreen, supported, toggleFullscreen };
}
