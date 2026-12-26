import { useEffect, useRef } from 'react';

export const IN_APP_BACK_EVENT = 'sb:in-app-back';

interface TouchSafeguardHostProps {
  /** Current top-level screen id, used to decide whether edge swipe/back is active. */
  screen: 'title' | 'menu' | 'battle' | 'credits';
  /** Fallback back action when no active modal/overlay cancels `sb:in-app-back`. */
  onFallbackBack: () => void;
}

const EDGE_GUARD_PX = 26;
const SWIPE_START_ZONE_PX = 84;
const SWIPE_TRIGGER_PX = 76;
const SWIPE_CANCEL_RATIO = 1.45;
const HISTORY_SENTINEL = { sbGuard: true };

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  if (target.closest('textarea, select, [contenteditable="true"]')) return true;
  const input = target.closest('input');
  if (!input) return false;
  const type = input.getAttribute('type')?.toLowerCase() ?? 'text';
  return type === 'text' || type === 'search' || type === 'email' || type === 'password' || type === 'number';
}

function isGameplayControl(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest(
      '.touch-controls, .touch-layout-editor-bar, #game, input[type="range"], .stage-selector-map, .spotlight-rail-scroll',
    ),
  );
}

/** Finds the nearest vertically scrollable container (if any) containing the touch target. */
function findScrollableY(target: EventTarget | null): HTMLElement | null {
  let node: Element | null = target instanceof Element ? target : null;
  while (node && node !== document.body && node !== document.documentElement) {
    if (node instanceof HTMLElement) {
      const style = window.getComputedStyle(node);
      const oy = style.overflowY;
      if ((oy === 'auto' || oy === 'scroll' || oy === 'overlay') && node.scrollHeight > node.clientHeight + 1) {
        return node;
      }
    }
    node = node.parentElement;
  }
  return null;
}

/**
 * Installs device-wide touch safeguards for Android Chrome / mobile browsers:
 *  - Suppresses long-press context menus, text highlight & ghost image drags
 *  - Blocks native left/right edge swipe-to-close / back gestures
 *  - Traps browser/system back button via a single history sentinel
 *  - Provides smooth in-app left-edge swipe-right back navigation with indicator pill
 */
export function TouchSafeguardHost({ screen, onFallbackBack }: TouchSafeguardHostProps) {
  const indicatorRef = useRef<HTMLDivElement | null>(null);
  const screenRef = useRef(screen);
  const fallbackRef = useRef(onFallbackBack);
  screenRef.current = screen;
  fallbackRef.current = onFallbackBack;

  useEffect(() => {
    const dispatchBack = () => {
      const event = new CustomEvent(IN_APP_BACK_EVENT, { cancelable: true });
      const notCancelled = window.dispatchEvent(event);
      if (notCancelled) {
        fallbackRef.current();
      }
    };

    // 1. Suppress Chrome long-press menu, text selection highlight & ghost image drags
    const onContextMenu = (e: Event) => {
      if (isEditableTarget(e.target)) return;
      e.preventDefault();
    };
    const onSelectStart = (e: Event) => {
      if (isEditableTarget(e.target)) return;
      e.preventDefault();
    };
    const onDragStart = (e: Event) => {
      if (isEditableTarget(e.target)) return;
      e.preventDefault();
    };

    // 2. Trap native Android swipe-back / hardware Back via history sentinel
    try {
      if (!window.history.state || !window.history.state.sbGuard) {
        window.history.pushState(HISTORY_SENTINEL, '', window.location.href);
      }
    } catch {
      // History API may be restricted in sandboxed iframes
    }
    const onPopState = () => {
      // Immediately restore sentinel so accidental edge swipes never close the game tab
      try {
        window.history.pushState(HISTORY_SENTINEL, '', window.location.href);
      } catch {
        // Ignore
      }
      dispatchBack();
    };

    // 3. Edge-swipe shield + anti-pull-to-refresh + smooth in-app swipe-right back gesture
    let tracking = false;
    let startX = 0;
    let startY = 0;
    let currentDx = 0;
    let pointerId: number | null = null;
    let gestureLocked: 'none' | 'back' | 'scroll' = 'none';
    let lastTouchY = 0;
    let activeScrollEl: HTMLElement | null = null;

    const updateIndicator = (dx: number, visible: boolean) => {
      const el = indicatorRef.current;
      if (!el) return;
      if (!visible || dx <= 4) {
        el.style.opacity = '0';
        el.style.transform = 'translateX(-110%)';
        el.classList.remove('is-armed');
        return;
      }
      const progress = Math.min(1, dx / SWIPE_TRIGGER_PX);
      const tx = -100 + progress * 100;
      el.style.opacity = String(0.32 + progress * 0.68);
      el.style.transform = `translateX(${tx}%)`;
      el.classList.toggle('is-armed', dx >= SWIPE_TRIGGER_PX);
    };

    // Non-passive touchstart strictly on left/right edges blocks Chrome's native swipe-to-close
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1 || isEditableTarget(e.target)) return;
      const touch = e.touches[0];
      const vw = window.innerWidth;
      const nearLeftEdge = touch.clientX <= EDGE_GUARD_PX;
      const nearRightEdge = touch.clientX >= vw - EDGE_GUARD_PX;
      lastTouchY = touch.clientY;
      activeScrollEl = findScrollableY(e.target);

      if ((nearLeftEdge || nearRightEdge) && e.cancelable && !isGameplayControl(e.target)) {
        e.preventDefault();
      }

      // Start tracking in-app swipe-right navigation:
      //  - During battle: strictly from far-left edge (0..26px) so gameplay touches are untouched
      //  - On menus/title/credits: from left zone (0..84px) outside sliders/scroll rails
      const activeScreen = screenRef.current;
      const allowZone = activeScreen === 'battle' ? nearLeftEdge : touch.clientX <= SWIPE_START_ZONE_PX;
      if (allowZone && (activeScreen === 'battle' || !isGameplayControl(e.target))) {
        tracking = true;
        startX = touch.clientX;
        startY = touch.clientY;
        currentDx = 0;
        pointerId = touch.identifier;
        gestureLocked = nearLeftEdge ? 'back' : 'none';
      } else {
        tracking = false;
        pointerId = null;
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      const touch = e.touches[0];

      // Bulletproof anti-pull-to-refresh & overscroll bounce guard for Android Chrome
      const stepDy = touch.clientY - lastTouchY;
      lastTouchY = touch.clientY;
      const pullingDown = stepDy > 0;
      const pullingUp = stepDy < 0;
      if (e.cancelable && !isEditableTarget(e.target) && !isGameplayControl(e.target)) {
        if (!activeScrollEl) {
          // Non-scrollable screen — block vertical pull-to-refresh / bounce completely
          if (Math.abs(stepDy) > 0 && !tracking) {
            e.preventDefault();
          }
        } else if (pullingDown && activeScrollEl.scrollTop <= 0) {
          // Inner list/modal already at top — swallow downward pull so Chrome never refreshes
          e.preventDefault();
        } else if (
          pullingUp &&
          activeScrollEl.scrollTop + activeScrollEl.clientHeight >= activeScrollEl.scrollHeight - 1
        ) {
          e.preventDefault();
        }
      }

      if (!tracking) return;
      if (pointerId !== null && touch.identifier !== pointerId) return;

      const dx = touch.clientX - startX;
      const dy = touch.clientY - startY;

      if (gestureLocked === 'none') {
        if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
        if (dx > 8 && Math.abs(dx) > Math.abs(dy) * SWIPE_CANCEL_RATIO) {
          gestureLocked = 'back';
        } else {
          gestureLocked = 'scroll';
          tracking = false;
          updateIndicator(0, false);
          if (!activeScrollEl && e.cancelable && !isEditableTarget(e.target) && !isGameplayControl(e.target)) {
            e.preventDefault();
          }
          return;
        }
      }

      if (gestureLocked === 'back') {
        currentDx = Math.max(0, dx);
        if (e.cancelable) e.preventDefault();
        updateIndicator(currentDx, currentDx > 10);
      }
    };

    const finishTouch = () => {
      activeScrollEl = null;
      if (!tracking) return;
      const shouldBack = gestureLocked === 'back' && currentDx >= SWIPE_TRIGGER_PX;
      tracking = false;
      pointerId = null;
      gestureLocked = 'none';
      currentDx = 0;
      updateIndicator(0, false);
      if (shouldBack) {
        dispatchBack();
      }
    };

    document.addEventListener('contextmenu', onContextMenu, { capture: true });
    document.addEventListener('selectstart', onSelectStart, { capture: true });
    document.addEventListener('dragstart', onDragStart, { capture: true });
    window.addEventListener('popstate', onPopState);
    window.addEventListener('touchstart', onTouchStart, { passive: false });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', finishTouch, { passive: true });
    window.addEventListener('touchcancel', finishTouch, { passive: true });

    return () => {
      document.removeEventListener('contextmenu', onContextMenu, { capture: true });
      document.removeEventListener('selectstart', onSelectStart, { capture: true });
      document.removeEventListener('dragstart', onDragStart, { capture: true });
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', finishTouch);
      window.removeEventListener('touchcancel', finishTouch);
    };
  }, []);

  return (
    <div
      ref={indicatorRef}
      className="swipe-back-indicator"
      aria-hidden="true"
    >
      ←
    </div>
  );
}
