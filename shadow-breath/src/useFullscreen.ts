import { useCallback, useEffect, useRef, useState } from 'react';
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

const PSEUDO_CLASS = 'is-pseudo-fullscreen';
const BODY_LOCK_CLASS = 'pseudo-fullscreen-active';

export function useFullscreen(
  targetRef: RefObject<HTMLElement | null>,
  focusRef?: RefObject<HTMLElement | null>,
) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const pseudoRef = useRef(false);

  const setPseudo = useCallback((active: boolean) => {
    const el = targetRef.current;
    pseudoRef.current = active;
    el?.classList.toggle(PSEUDO_CLASS, active);
    document.body.classList.toggle(BODY_LOCK_CLASS, active);
    setIsFullscreen(active);
    requestAnimationFrame(() => focusRef?.current?.focus({ preventScroll: true }));
  }, [targetRef, focusRef]);

  useEffect(() => {
    const onChange = () => {
      const nativeActive = getFullscreenElement() === targetRef.current;
      if (nativeActive) {
        pseudoRef.current = false;
        targetRef.current?.classList.remove(PSEUDO_CLASS);
        document.body.classList.remove(BODY_LOCK_CLASS);
        setIsFullscreen(true);
      } else if (!pseudoRef.current) {
        setIsFullscreen(false);
      }
      requestAnimationFrame(() => focusRef?.current?.focus({ preventScroll: true }));
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && pseudoRef.current) {
        setPseudo(false);
      }
    };

    document.addEventListener('fullscreenchange', onChange);
    document.addEventListener('webkitfullscreenchange', onChange);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', onChange);
      document.removeEventListener('webkitfullscreenchange', onChange);
      window.removeEventListener('keydown', onKeyDown);
      targetRef.current?.classList.remove(PSEUDO_CLASS);
      document.body.classList.remove(BODY_LOCK_CLASS);
    };
  }, [targetRef, focusRef, setPseudo]);

  const toggleFullscreen = useCallback(async () => {
    const el = targetRef.current as WebkitElement | null;
    if (!el) return;

    const doc = document as WebkitDocument;
    if (pseudoRef.current) {
      setPseudo(false);
      return;
    }

    if (getFullscreenElement()) {
      try {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if (doc.webkitExitFullscreen) {
          await doc.webkitExitFullscreen();
        }
      } catch {
        setPseudo(false);
      }
      return;
    }

    const canNative = Boolean(
      (document.fullscreenEnabled || doc.webkitFullscreenEnabled)
      && (el.requestFullscreen || el.webkitRequestFullscreen),
    );
    if (!canNative) {
      setPseudo(true);
      return;
    }

    try {
      if (el.requestFullscreen) {
        await el.requestFullscreen({ navigationUI: 'hide' });
      } else if (el.webkitRequestFullscreen) {
        await el.webkitRequestFullscreen();
      }
    } catch {
      // Embedded iframe or browser policy blocked native fullscreen; use CSS fallback.
      setPseudo(true);
    }
  }, [targetRef, setPseudo]);

  return { isFullscreen, supported: true, toggleFullscreen };
}
