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

type GestureMode = 'none' | 'back' | 'scroll';

/** Classify a gesture only after it has moved far enough to have intent. */
export function classifyTouchGesture(dx: number, dy: number): GestureMode {
  if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return 'none';
  if (dx > 8 && Math.abs(dx) > Math.abs(dy) * SWIPE_CANCEL_RATIO) return 'back';
  return 'scroll';
}

/** True only when a vertical pan is at the edge that would cause overscroll. */
export function isVerticalOverscroll(
  stepDy: number,
  scrollTop: number,
  clientHeight: number,
  scrollHeight: number,
): boolean {
  const pullingDown = stepDy > 0;
  const pullingUp = stepDy < 0;
  return (
    (pullingDown && scrollTop <= 0)
    || (pullingUp && scrollTop + clientHeight >= scrollHeight - 1)
  );
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  if (target.closest('textarea, select, [contenteditable="true"]')) return true;
  const input = target.closest('input');
  if (!input) return false;
  const type = input.getAttribute('type')?.toLowerCase() ?? 'text';
  return type === 'text' || type === 'search' || type === 'email' || type === 'password' || type === 'number';
}

function isInteractiveTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(target.closest(
    'button, a, input, textarea, select, [role="button"], [role="slider"], [contenteditable="true"]',
  ));
}

function isGameplayControl(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest(
      '.touch-controls, .touch-editor-bar, .touch-layout-editor-bar, #game, input[type="range"], .stage-selector-map, .spotlight-rail-scroll, .spotlight-update-card',
    ),
  );
}

/** Navigation swipes must never steal a gesture from a button or game control. */
function canStartBackSwipe(target: EventTarget | null, screen: TouchSafeguardHostProps['screen']): boolean {
  if (isInteractiveTarget(target)) return false;
  if (isGameplayControl(target)) {
    // The canvas is a navigation surface during battle, but the overlay above
    // it (joystick, editor, buttons) is not.
    return screen === 'battle' && target instanceof Element && Boolean(target.closest('#game'));
  }
  return true;
}

function isScrollableY(node: HTMLElement): boolean {
  // Cheap dimensional check first: most ancestors are not scrollable at all,
  // and getComputedStyle on each of them forces style recalculation.
  if (node.scrollHeight <= node.clientHeight + 1) return false;
  const style = window.getComputedStyle(node);
  const overflowY = style.overflowY;
  const canScroll = overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay';
  const isDocumentScroller = node === document.scrollingElement;
  return canScroll || isDocumentScroller;
}

/** Finds the nearest vertically scrollable container, including the document. */
function findScrollableY(target: EventTarget | null): HTMLElement | null {
  let node: Element | null = target instanceof Element ? target : null;
  while (node) {
    if (node instanceof HTMLElement && isScrollableY(node)) return node;
    if (node === document.body || node === document.documentElement) break;
    node = node.parentElement;
  }
  const scrollingElement = document.scrollingElement;
  if (scrollingElement instanceof HTMLElement && isScrollableY(scrollingElement)) return scrollingElement;
  return null;
}

/**
 * Installs device-wide touch safeguards for Android Chrome / mobile browsers:
 *  - Suppresses long-press context menus, text highlight & ghost image drags
 *  - Blocks native left/right edge swipe-to-close / back gestures
 *  - Traps browser/system back button via a single history sentinel
 *  - Provides smooth in-app left-edge swipe-right back navigation with indicator pill
 *
 * Vertical panning always wins over navigation. In particular, touching a
 * joystick or an editable button must not arm the edge-back gesture.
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
    let gestureLocked: GestureMode = 'none';
    let lastTouchY = 0;
    let activeScrollEl: HTMLElement | null = null;
    // Target classification cached once per gesture (the touch target cannot
    // change mid-gesture). Previously every touchmove paid three closest()
    // DOM walks — a big part of why scrolling felt heavy on touch devices:
    // this listener is non-passive (it must be, to guard edges/overscroll),
    // so the browser routes every move through here before scrolling.
    let gestureEditable = false;
    let gestureGameplay = false;
    let gestureInteractive = false;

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

    const resetGesture = () => {
      tracking = false;
      pointerId = null;
      gestureLocked = 'none';
      currentDx = 0;
      updateIndicator(0, false);
    };

    // Non-passive touchstart strictly on left/right edges blocks Chrome's native swipe-to-close.
    // Do not cancel the initial touch when a real scroll container is present: doing so would
    // prevent the very vertical pan the player is trying to perform.
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) {
        resetGesture();
        activeScrollEl = null;
        return;
      }
      gestureEditable = isEditableTarget(e.target);
      gestureGameplay = isGameplayControl(e.target);
      gestureInteractive = isInteractiveTarget(e.target);
      if (gestureEditable) {
        resetGesture();
        activeScrollEl = null;
        return;
      }
      const touch = e.touches[0];
      const vw = window.innerWidth;
      const nearLeftEdge = touch.clientX <= EDGE_GUARD_PX;
      const nearRightEdge = touch.clientX >= vw - EDGE_GUARD_PX;
      lastTouchY = touch.clientY;
      activeScrollEl = findScrollableY(e.target);
      const gameplayControl = gestureGameplay;
      const interactive = gestureInteractive;

      if (
        (nearLeftEdge || nearRightEdge)
        && e.cancelable
        && !gameplayControl
        && !interactive
        && !activeScrollEl
      ) {
        e.preventDefault();
      }

      // Start tracking in-app swipe-right navigation only from a non-control surface.
      // During battle the canvas is allowed; touch controls and editor chrome are not.
      const activeScreen = screenRef.current;
      const allowZone = activeScreen === 'battle' ? nearLeftEdge : touch.clientX <= SWIPE_START_ZONE_PX;
      if (allowZone && canStartBackSwipe(e.target, activeScreen)) {
        tracking = true;
        startX = touch.clientX;
        startY = touch.clientY;
        currentDx = 0;
        pointerId = touch.identifier;
        // Always wait for direction. Arming immediately at the edge would cancel
        // vertical scrolling before the browser can tell it was a pan.
        gestureLocked = 'none';
      } else {
        resetGesture();
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length !== 1) {
        resetGesture();
        activeScrollEl = null;
        return;
      }
      const touch = e.touches[0];
      const stepDy = touch.clientY - lastTouchY;
      lastTouchY = touch.clientY;
      const editable = gestureEditable;
      const gameplayControl = gestureGameplay;
      const interactive = gestureInteractive;
      const canGuardPan = e.cancelable && !editable && !gameplayControl && !interactive;

      if (canGuardPan && activeScrollEl) {
        // Let native scrolling run in the middle of a container. Only swallow
        // the gesture at its top/bottom edge to prevent refresh/bounce chaining.
        if (isVerticalOverscroll(
          stepDy,
          activeScrollEl.scrollTop,
          activeScrollEl.clientHeight,
          activeScrollEl.scrollHeight,
        )) {
          e.preventDefault();
        }
      } else if (canGuardPan && !activeScrollEl && !tracking && stepDy !== 0) {
        // Non-scrollable screen: block vertical pull-to-refresh / bounce.
        e.preventDefault();
      }

      if (!tracking) return;
      if (pointerId !== null && touch.identifier !== pointerId) {
        resetGesture();
        return;
      }

      const dx = touch.clientX - startX;
      const dy = touch.clientY - startY;

      if (gestureLocked === 'none') {
        const mode = classifyTouchGesture(dx, dy);
        if (mode === 'none') return;
        if (mode === 'scroll') {
          // The pan belongs to the browser/native scroll container. Do not
          // preventDefault here when a scroll container exists; the touch may
          // be the start of a swipe scroll. A genuinely non-scrollable screen
          // still gets the pull-to-refresh guard.
          if (!activeScrollEl && e.cancelable && !editable && !gameplayControl && !interactive) {
            e.preventDefault();
          }
          resetGesture();
          return;
        }
        gestureLocked = 'back';
      }

      if (gestureLocked === 'back') {
        currentDx = Math.max(0, dx);
        if (e.cancelable) e.preventDefault();
        updateIndicator(currentDx, currentDx > 10);
      }
    };

    const finishTouch = (e: TouchEvent, allowBack = true) => {
      if (
        pointerId !== null
        && !Array.from(e.changedTouches).some((touch) => touch.identifier === pointerId)
      ) return;
      // A remaining finger still owns the gesture; wait for the final touchend.
      if (e.touches.length > 0) {
        resetGesture();
        return;
      }
      activeScrollEl = null;
      if (!tracking) {
        resetGesture();
        return;
      }
      const shouldBack = allowBack && gestureLocked === 'back' && currentDx >= SWIPE_TRIGGER_PX;
      resetGesture();
      if (shouldBack) {
        dispatchBack();
      }
    };

    const cancelTouch = (e: TouchEvent) => finishTouch(e, false);

    document.addEventListener('contextmenu', onContextMenu, { capture: true });
    document.addEventListener('selectstart', onSelectStart, { capture: true });
    document.addEventListener('dragstart', onDragStart, { capture: true });
    window.addEventListener('popstate', onPopState);
    window.addEventListener('touchstart', onTouchStart, { passive: false });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', finishTouch, { passive: true });
    window.addEventListener('touchcancel', cancelTouch, { passive: true });

    return () => {
      document.removeEventListener('contextmenu', onContextMenu, { capture: true });
      document.removeEventListener('selectstart', onSelectStart, { capture: true });
      document.removeEventListener('dragstart', onDragStart, { capture: true });
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', finishTouch);
      window.removeEventListener('touchcancel', cancelTouch);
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
