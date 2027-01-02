import type { UiCue } from '../audio';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent as ReactPointerEvent, RefObject } from 'react';
import { assetUrl } from '../game/assets';
import {
  DEFAULT_TOUCH_LAYOUT,
  TOUCH_BUTTON_MAX_OFFSET,
  TOUCH_DEADZONE_DEFAULT,
  TOUCH_MAX_SCALE,
  TOUCH_MIN_SCALE,
  buildHeroControls,
  touchFrameScale,
  sanitizeClusterLayout,
  type TouchButtonSlotId,
  type TouchClusterId,
  type TouchLayoutConfig,
  type TouchSkillIconSlot,
} from '../game/controls';
import { DEFAULT_KEYBINDINGS, formatKeyLabel, type Keybindings } from '../game/keybindings';
import type { DirectionAction, GameAction, GameRuntime } from '../game/runtime';
import { skillCooldown } from '../game/simulation';
import type { CharacterId, GameState } from '../game/types';

interface TouchControlsProps {
  char: CharacterId;
  active: boolean;
  paused?: boolean;
  keybindings?: Keybindings;
  showKeyHints?: boolean;
  layout?: TouchLayoutConfig;
  editing?: boolean;
  selectedCluster?: TouchClusterId;
  onSelectCluster?: (id: TouchClusterId) => void;
  selectedButton?: TouchButtonSlotId | null;
  onSelectButton?: (slot: TouchButtonSlotId | null) => void;
  onChangeLayout?: (next: TouchLayoutConfig) => void;
  /** Editor-panel hooks: fired when a cluster/button drag starts and ends,
   *  so the panel can auto-collapse out of the way while dragging. */
  onEditDragStart?: () => void;
  onEditDragEnd?: () => void;
  runtimeRef?: RefObject<GameRuntime | null>;
  /** True for the touch battle shell; desktop overlay keeps its original loop. */
  touchDevice?: boolean;
  onAction?: (action: GameAction) => void;
  onTouch?: (action: DirectionAction, pointerId: number, active: boolean) => void;
  onRelease?: (pointerId: number) => void;
  onUiCue?: (cue: UiCue, value?: number) => void;
}

type ControlAction = DirectionAction | GameAction;

/** Combat-cluster arc slots keyed by button slot (Dash now lives in the
 *  Utility cluster, so slots must not shift by array index). The default
 *  diagonal arrangement (skill1 lower-left of ATTACK, skills chaining
 *  up, ultimate top-right) is layered on top of this arc via the default
 *  layout's buttonOffsets — keep these slot positions stable so saved
 *  custom layouts never shift under their owners. */
const RADIAL_SLOTS: Partial<Record<TouchButtonSlotId, { angle: number; radius: number }>> = {
  skill1: { angle: 212, radius: 112 },
  skill2: { angle: 244, radius: 112 },
  skill3: { angle: 274, radius: 116 },
  ultimate: { angle: 242, radius: 174 },
};

/** Tiny guarded haptic tick (Android Chrome); no-op where unsupported (e.g. iOS). */
function buzzHaptics(milliseconds: number): void {
  try {
    navigator.vibrate?.(milliseconds);
  } catch {
    // Vibration unsupported/blocked — visual press feedback still applies.
  }
}

const CLUSTER_LABELS: Record<TouchClusterId, string> = {
  move: 'MOVE',
  combat: 'COMBAT',
  utility: 'UTILITY',
};

function isDirection(action: ControlAction): action is DirectionAction {
  return action === 'left' || action === 'right' || action === 'up' || action === 'down';
}

/**
 * Joystick axes from a pad delta. Keyboard movement has independent X/Y
 * axes (sim reads inputDirection as two booleans), so a held diagonal key
 * pair moves AND lane-hops at once — the stick must match that instead of
 * collapsing to a single dominant axis. An axis counts when its component
 * clears the deadzone AND is at least half the dominant component:
 * near-axis drags stay purely axial, a true diagonal engages both.
 */
export function directionsFromDelta(
  dx: number,
  dy: number,
  deadzone: number = TOUCH_DEADZONE_DEFAULT,
): DirectionAction[] {
  if (Math.hypot(dx, dy) < deadzone) return [];
  const adx = Math.abs(dx);
  const ady = Math.abs(dy);
  const max = Math.max(adx, ady);
  const out: DirectionAction[] = [];
  if (adx >= deadzone && adx >= max * 0.5) out.push(dx < 0 ? 'left' : 'right');
  if (ady >= deadzone && ady >= max * 0.5) out.push(dy < 0 ? 'up' : 'down');
  return out;
}

const CUSTOM_ACTION_ICONS: Partial<Record<GameAction, string>> = {
  jump: 'ui/icon-jump.webp',
  heavy: 'ui/icon-heavy.webp',
  dash: 'ui/icon-dash.webp',
};

function stateCooldown(state: GameState, action: GameAction): number {
  if (action === 'dash') return state.player.dashCd;
  if (action === 'heavy') return state.player.heavyCd;
  if (action === 'jump' || action === 'slash' || action === 'ultimate') return 0;
  return skillCooldown(state, action);
}

interface DragState {
  kind: 'cluster' | 'button';
  cluster: TouchClusterId;
  slotId?: TouchButtonSlotId;
  mode: 'move' | 'resize';
  pointerId: number;
  startX: number;
  startY: number;
  startXPct: number;
  startYPct: number;
  startOffsetX: number;
  startOffsetY: number;
  startScale: number;
  parentScale: number;
  rectWidth: number;
  rectHeight: number;
}

export function TouchControls({
  char,
  active,
  paused = false,
  keybindings = DEFAULT_KEYBINDINGS,
  showKeyHints = true,
  layout = DEFAULT_TOUCH_LAYOUT,
  editing = false,
  selectedCluster = 'combat',
  onSelectCluster,
  selectedButton = null,
  onSelectButton,
  onChangeLayout,
  onEditDragStart,
  onEditDragEnd,
  runtimeRef,
  touchDevice = false,
  onAction,
  onTouch,
  onRelease,
  onUiCue,
}: TouchControlsProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const movePadRef = useRef<HTMLDivElement>(null);
  const knobRef = useRef<HTMLSpanElement>(null);
  const joystickCoreRef = useRef<HTMLSpanElement>(null);
  const joystickOriginRef = useRef<{ x: number; y: number } | null>(null);
  const directionPointers = useRef(new Map<number, DirectionAction[]>());
  const actionRefs = useRef(new Map<GameAction, HTMLButtonElement>());
  const cooldownTextRefs = useRef(new Map<GameAction, HTMLSpanElement>());
  const dragRef = useRef<DragState | null>(null);
  const layoutRef = useRef(layout);
  layoutRef.current = layout;

  const [failedIcons, setFailedIcons] = useState<Record<string, boolean>>({});
  // Short screens (landscape phones ~400px tall) shrink the fixed-px
  // clusters proportionally; see touchFrameScale in game/controls.
  const [frameScale, setFrameScale] = useState(1);
  const frameScaleRef = useRef(1);
  frameScaleRef.current = frameScale;

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    const update = () => {
      const h = root.clientHeight;
      if (h <= 0) return;
      // Quantize + hysteresis: touchFrameScale is continuous, so under a
      // resizing dynamic viewport (Chrome toolbar) every 1px height change
      // re-rendered the whole control cluster at a marginally different
      // scale — visible shimmering while the bar animated. Step in 0.02
      // increments (about 11px of frame height) instead.
      const next = Math.round(touchFrameScale(h) / 0.02) * 0.02;
      if (Math.abs(next - frameScaleRef.current) > 0.001) {
        frameScaleRef.current = next;
        setFrameScale(next);
      }
    };
    update();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', update);
      return () => window.removeEventListener('resize', update);
    }
    const observer = new ResizeObserver(update);
    observer.observe(root);
    return () => observer.disconnect();
  }, []);
  const onTouchRef = useRef(onTouch);
  const onReleaseRef = useRef(onRelease);
  onTouchRef.current = onTouch;
  onReleaseRef.current = onRelease;

  useEffect(() => {
    setFailedIcons({});
  }, [char]);

  // Unified hero combat controls driven by the same config + live keybindings as desktop HUD
  const controls = useMemo(() => buildHeroControls(char, keybindings), [char, keybindings]);
  const primary = controls.find((item) => item.group === 'primary');
  // Dash renders in the Utility cluster on touch (device request). Its
  // descriptor group stays 'radial' for the shared desktop HUD; cooldown
  // tracking is unaffected (dynamicControls picks it up via utility).
  const { radialActions, utilityActions } = useMemo(() => {
    const dash = controls.find((item) => item.action === 'dash');
    return {
      radialActions: controls.filter((item) => item.group === 'radial' && item.action !== 'dash'),
      utilityActions: [
        ...controls.filter((item) => item.group === 'utility'),
        ...(dash ? [dash] : []),
      ],
    };
  }, [controls]);
  const dynamicControls = useMemo(
    () => [
      ...radialActions,
      ...utilityActions.filter((item) => item.cooldownDuration > 0),
    ],
    [radialActions, utilityActions],
  );
  const directions = useMemo<{ action: DirectionAction; label: string; arrow: string; keyLabel: string }[]>(
    () => [
      { action: 'up', label: 'Move up', arrow: '▲', keyLabel: formatKeyLabel(keybindings.moveUp) },
      { action: 'left', label: 'Move left', arrow: '◀', keyLabel: formatKeyLabel(keybindings.moveLeft) },
      { action: 'down', label: 'Move down', arrow: '▼', keyLabel: formatKeyLabel(keybindings.moveDown) },
      { action: 'right', label: 'Move right', arrow: '▶', keyLabel: formatKeyLabel(keybindings.moveRight) },
    ],
    [keybindings.moveDown, keybindings.moveLeft, keybindings.moveRight, keybindings.moveUp],
  );

  const setKnob = (x = 0, y = 0) => {
    if (knobRef.current) knobRef.current.style.transform = `translate(${x}px, ${y}px)`;
  };

  const resetJoystickCore = () => {
    if (joystickCoreRef.current) joystickCoreRef.current.style.transform = '';
    joystickOriginRef.current = null;
  };

  const releaseAllDirections = () => {
    resetJoystickCore();
    if (directionPointers.current.size === 0) return;
    for (const [pointerId, current] of directionPointers.current.entries()) {
      for (const dir of current) onTouchRef.current?.(dir, pointerId, false);
      onReleaseRef.current?.(pointerId);
    }
    directionPointers.current.clear();
    setKnob();
  };

  const releaseDirection = (pointerId: number) => {
    if (!directionPointers.current.has(pointerId)) return;
    const current = directionPointers.current.get(pointerId) ?? [];
    for (const dir of current) onTouch?.(dir, pointerId, false);
    directionPointers.current.delete(pointerId);
    onRelease?.(pointerId);
    if (directionPointers.current.size === 0) {
      setKnob();
      resetJoystickCore();
    }
  };

  // Release any held touch/joystick inputs when disabled or entering layout edit mode
  useEffect(() => {
    if (active && !editing) return;
    releaseAllDirections();
  }, [active, editing]);

  const updateJoystick = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (editing) return;
    const pointerId = event.pointerId;
    if (!directionPointers.current.has(pointerId)) return;
    const pad = movePadRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const origin = joystickOriginRef.current;
    const dx = event.clientX - (origin ? origin.x : rect.left + rect.width / 2);
    const dy = event.clientY - (origin ? origin.y : rect.top + rect.height / 2);
    const distance = Math.hypot(dx, dy);
    const deadzone = layoutRef.current.joystickDeadzone ?? TOUCH_DEADZONE_DEFAULT;
    const next = directionsFromDelta(dx, dy, deadzone);
    const previous = directionPointers.current.get(pointerId) ?? [];
    // Diff the axis sets so a diagonal roll adds/drops one axis at a time
    // without re-firing (or double-tap-dash registering) the held axis.
    for (const dir of previous) {
      if (!next.includes(dir)) onTouch?.(dir, pointerId, false);
    }
    for (const dir of next) {
      if (!previous.includes(dir)) onTouch?.(dir, pointerId, true);
    }
    directionPointers.current.set(pointerId, next);
    const maxOffset = Math.max(24, rect.width * 0.28);
    const clamped = Math.min(distance, maxOffset);
    const angle = Math.atan2(dy, dx);
    if (distance < deadzone) setKnob();
    else setKnob(Math.cos(angle) * clamped, Math.sin(angle) * clamped);
  };

  const startJoystick = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (editing) return;
    event.preventDefault();
    onUiCue?.('press');
    event.currentTarget.setPointerCapture(event.pointerId);
    const pad = movePadRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    // Floating stick: the pad core jumps so its centre sits under the thumb
    // (clamped inside the frame), and deltas are relative to that origin.
    // The core translate is in local (pre-cluster-scale) px, so the
    // client-px offset is divided by the cluster's effective scale.
    if ((layoutRef.current.joystickMode ?? 'fixed') === 'floating' && !joystickOriginRef.current) {
      const root = rootRef.current?.getBoundingClientRect();
      let ox = event.clientX;
      let oy = event.clientY;
      if (root && root.width > 0 && root.height > 0) {
        ox = Math.max(root.left + rect.width / 2, Math.min(root.right - rect.width / 2, ox));
        oy = Math.max(root.top + rect.height / 2, Math.min(root.bottom - rect.height / 2, oy));
      }
      joystickOriginRef.current = { x: ox, y: oy };
      const effectiveScale = Math.max(0.1, layoutRef.current.move.scale * frameScaleRef.current);
      const coreDx = (ox - (rect.left + rect.width / 2)) / effectiveScale;
      const coreDy = (oy - (rect.top + rect.height / 2)) / effectiveScale;
      if (joystickCoreRef.current) {
        joystickCoreRef.current.style.transform = `translate(${coreDx}px, ${coreDy}px)`;
      }
    }
    const origin = joystickOriginRef.current;
    const dx = event.clientX - (origin ? origin.x : rect.left + rect.width / 2);
    const dy = event.clientY - (origin ? origin.y : rect.top + rect.height / 2);
    const next = directionsFromDelta(dx, dy, layoutRef.current.joystickDeadzone ?? TOUCH_DEADZONE_DEFAULT);
    directionPointers.current.set(event.pointerId, next);
    for (const dir of next) onTouch?.(dir, event.pointerId, true);
    updateJoystick(event);
  };

  const finishJoystick = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (directionPointers.current.has(event.pointerId)) releaseDirection(event.pointerId);
  };

  const pressAction = (event: ReactPointerEvent<HTMLButtonElement>, action: GameAction) => {
    if (editing) return;
    event.preventDefault();
    event.stopPropagation();
    onUiCue?.('press');
    event.currentTarget.setPointerCapture(event.pointerId);
    buzzHaptics(action === 'ultimate' ? 22 : 12);
    onAction?.(action);
  };

  const release = (event: ReactPointerEvent<HTMLButtonElement>, action: ControlAction) => {
    if (editing) return;
    if (isDirection(action)) releaseDirection(event.pointerId);
    else onRelease?.(event.pointerId);
  };

  // Drag-to-move & corner-drag-to-resize handlers for clusters AND individual buttons
  const startClusterDrag = (
    event: ReactPointerEvent<HTMLElement>,
    cluster: TouchClusterId,
    mode: 'move' | 'resize',
  ) => {
    if (!editing || !onChangeLayout) return;
    event.preventDefault();
    event.stopPropagation();
    onSelectButton?.(null);
    onSelectCluster?.(cluster);
    onUiCue?.('lift');
    const rootRect = rootRef.current?.getBoundingClientRect();
    if (!rootRect || rootRect.width <= 0 || rootRect.height <= 0) return;
    const current = layoutRef.current[cluster];
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      kind: 'cluster',
      cluster,
      mode,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startXPct: current.xPct,
      startYPct: current.yPct,
      startOffsetX: 0,
      startOffsetY: 0,
      startScale: current.scale,
      parentScale: current.scale * frameScaleRef.current,
      rectWidth: rootRect.width,
      rectHeight: rootRect.height,
    };
    onEditDragStart?.();
  };

  const startButtonDrag = (
    event: ReactPointerEvent<HTMLElement>,
    cluster: TouchClusterId,
    slotId: TouchButtonSlotId,
    mode: 'move' | 'resize',
  ) => {
    if (!editing || !onChangeLayout) return;
    event.preventDefault();
    event.stopPropagation();
    onSelectCluster?.(cluster);
    onSelectButton?.(slotId);
    onUiCue?.('lift');
    const current = layoutRef.current;
    const offset = current.buttonOffsets?.[slotId] ?? { x: 0, y: 0, scale: 1 };
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      kind: 'button',
      cluster,
      slotId,
      mode,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startXPct: 0,
      startYPct: 0,
      startOffsetX: offset.x,
      startOffsetY: offset.y,
      startScale: offset.scale ?? 1,
      parentScale: Math.max(0.5, current[cluster].scale * frameScaleRef.current),
      rectWidth: 1,
      rectHeight: 1,
    };
    onEditDragStart?.();
  };

  const moveClusterDrag = (event: ReactPointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId || !onChangeLayout) return;
    event.preventDefault();
    event.stopPropagation();
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    const prev = layoutRef.current;

    if (drag.kind === 'button' && drag.slotId) {
      const prevOffsets = prev.buttonOffsets ?? {};
      if (drag.mode === 'move') {
        const nextX = Math.max(-TOUCH_BUTTON_MAX_OFFSET, Math.min(TOUCH_BUTTON_MAX_OFFSET, drag.startOffsetX + dx / drag.parentScale));
        const nextY = Math.max(-TOUCH_BUTTON_MAX_OFFSET, Math.min(TOUCH_BUTTON_MAX_OFFSET, drag.startOffsetY + dy / drag.parentScale));
        onChangeLayout({
          ...prev,
          buttonOffsets: {
            ...prevOffsets,
            [drag.slotId]: {
              x: Math.round(nextX * 100) / 100,
              y: Math.round(nextY * 100) / 100,
              scale: drag.startScale,
            },
          },
        });
      } else {
        const delta = (dx - dy * 0.25) / (180 * drag.parentScale);
        const nextScale = Math.round(Math.max(TOUCH_MIN_SCALE, Math.min(TOUCH_MAX_SCALE, drag.startScale + delta)) * 100) / 100;
        onChangeLayout({
          ...prev,
          buttonOffsets: {
            ...prevOffsets,
            [drag.slotId]: {
              x: drag.startOffsetX,
              y: drag.startOffsetY,
              scale: nextScale,
            },
          },
        });
      }
      return;
    }

    if (drag.mode === 'move') {
      const nextCluster = sanitizeClusterLayout(
        {
          xPct: drag.startXPct + (dx / drag.rectWidth) * 100,
          yPct: drag.startYPct + (dy / drag.rectHeight) * 100,
          scale: drag.startScale,
        },
        prev[drag.cluster],
        { frame: { width: drag.rectWidth, height: drag.rectHeight }, clusterId: drag.cluster },
      );
      onChangeLayout({ ...prev, [drag.cluster]: nextCluster });
    } else {
      const delta = (dx - dy * 0.25) / 240;
      const nextScale = Math.max(TOUCH_MIN_SCALE, Math.min(TOUCH_MAX_SCALE, drag.startScale + delta));
      const nextCluster = sanitizeClusterLayout(
        {
          xPct: drag.startXPct,
          yPct: drag.startYPct,
          scale: nextScale,
        },
        prev[drag.cluster],
        { frame: { width: drag.rectWidth, height: drag.rectHeight }, clusterId: drag.cluster },
      );
      onChangeLayout({ ...prev, [drag.cluster]: nextCluster });
    }
  };

  const endClusterDrag = (event: ReactPointerEvent<HTMLElement>) => {
    if (dragRef.current && dragRef.current.pointerId === event.pointerId) {
      dragRef.current = null;
      onUiCue?.('drop');
      onEditDragEnd?.();
    }
  };

  useEffect(() => {
    if (!active || editing || paused || !runtimeRef) return undefined;
    let frame = 0;
    let wasUltReady = false;
    let ultPrimed = false;
    let lastUpdate = -Infinity;
    // Cooldown chrome does not need display-rate DOM writes. Keep the game
    // canvas at rAF, but synchronize this overlay at 20Hz on touch devices.
    const updateInterval = touchDevice ? 50 : 0;
    const update = (timestamp: number) => {
      if (updateInterval > 0 && timestamp - lastUpdate < updateInterval) {
        frame = requestAnimationFrame(update);
        return;
      }
      lastUpdate = timestamp;
      const state = runtimeRef.current?.state;
      if (state) {
        for (const item of dynamicControls) {
          const button = actionRefs.current.get(item.action);
          if (!button) continue;
          const cooldown = stateCooldown(state, item.action);
          const ultimate = item.action === 'ultimate';
          const energy = state.player.energy;
          const cooling = ultimate ? energy < 100 : cooldown > 0;
          if (ultimate) {
            const ultReady = energy >= 100;
            if (!ultPrimed) {
              ultPrimed = true;
              wasUltReady = ultReady;
            } else if (ultReady && !wasUltReady) {
              buzzHaptics(20);
            }
            wasUltReady = ultReady;
          }
          const cooldownPercent = !ultimate && cooldown > 0 && item.cooldownDuration > 0
            ? Math.min(100, (cooldown / item.cooldownDuration) * 100)
            : 0;
          const chargePercent = ultimate ? Math.max(0, 100 - energy) : 0;
          // Whole-percent steps: a fractional conic-gradient stop repainted
          // the medallion sweep every 50ms tick even when the visible sweep
          // had not moved a full percent.
          const pctValue = `${Math.round(ultimate ? chargePercent : cooldownPercent)}%`;
          if (button.style.getPropertyValue('--cd-pct') !== pctValue) {
            button.style.setProperty('--cd-pct', pctValue);
          }
          button.classList.toggle('on-cd', cooling);
          button.classList.toggle('ready', !cooling);
          const text = cooldownTextRefs.current.get(item.action);
          if (text) {
            const nextText = cooldown > 0
              ? `${cooldown.toFixed(1)}s`
              : ultimate && energy < 100
                ? `${Math.floor(energy)}%`
                : '';
            if (text.textContent !== nextText) text.textContent = nextText;
          }
        }
      }
      frame = requestAnimationFrame(update);
    };
    frame = requestAnimationFrame(update);
    return () => cancelAnimationFrame(frame);
  }, [active, dynamicControls, editing, paused, runtimeRef, touchDevice]);

  const setActionRef = (action: GameAction, node: HTMLButtonElement | null) => {
    if (node) actionRefs.current.set(action, node);
    else actionRefs.current.delete(action);
  };

  const setCooldownTextRef = (action: GameAction, node: HTMLSpanElement | null) => {
    if (node) cooldownTextRefs.current.set(action, node);
    else cooldownTextRefs.current.delete(action);
  };

  const buttonOffsetStyle = (slotId: TouchButtonSlotId): CSSProperties => {
    const offset = layout.buttonOffsets?.[slotId];
    return {
      '--bx': `${offset?.x ?? 0}px`,
      '--by': `${offset?.y ?? 0}px`,
      '--bs': String(offset?.scale ?? 1),
      ...(offset?.opacity !== undefined ? { opacity: offset.opacity } : {}),
    } as CSSProperties;
  };

  const radialStyle = (slotId: TouchButtonSlotId): CSSProperties => {
    const pos = RADIAL_SLOTS[slotId] ?? RADIAL_SLOTS.ultimate ?? { angle: 242, radius: 174 };
    const angle = (pos.angle * Math.PI) / 180;
    return {
      '--x': `${Math.cos(angle) * pos.radius}px`,
      '--y': `${Math.sin(angle) * pos.radius}px`,
      '--cd-pct': '0%',
      ...buttonOffsetStyle(slotId),
    } as CSSProperties;
  };

  const clusterStyle = (id: TouchClusterId): CSSProperties => ({
    '--cx': `${layout[id].xPct}%`,
    '--cy': `${layout[id].yPct}%`,
    '--cs': String(layout[id].scale * frameScale),
  } as CSSProperties);

  const renderIcon = (
    iconSlot: TouchSkillIconSlot | undefined,
    glyph: string,
    label: string,
    isPrimary = false,
    action?: GameAction,
  ) => {
    const customFile = action ? CUSTOM_ACTION_ICONS[action] : undefined;
    const key = customFile ?? (iconSlot ? `skills/${char}-${iconSlot}.webp` : '');
    const src = key ? assetUrl(key) : '';
    const showImg = Boolean(src) && !failedIcons[src];
    return (
      <>
        {showImg ? (
          <img
            key={src}
            className="touch-medallion-img"
            src={src}
            alt=""
            draggable={false}
            onError={() => setFailedIcons((prev) => ({ ...prev, [src]: true }))}
          />
        ) : (
          <span className={`touch-medallion-glyph${isPrimary ? ' is-primary' : ''}`} aria-hidden="true">
            {glyph}
          </span>
        )}
        <span className="touch-medallion-scrim" aria-hidden="true" />
        <span className="touch-medallion-label">{label}</span>
      </>
    );
  };

  const renderEditorChrome = (id: TouchClusterId) => {
    if (!editing) return null;
    const isSelected = selectedCluster === id && !selectedButton;
    const isIndividualGroup = id === 'combat' || id === 'utility';
    return (
      <div
        className={`touch-edit-frame${isSelected ? ' is-selected' : ''}${isIndividualGroup ? ' is-passthrough' : ''}`}
        role={isIndividualGroup ? undefined : 'button'}
        tabIndex={isIndividualGroup ? undefined : 0}
        aria-label={isIndividualGroup ? undefined : `Drag to move ${CLUSTER_LABELS[id]} controls`}
        onPointerDown={isIndividualGroup ? undefined : (e) => startClusterDrag(e, id, 'move')}
        onPointerMove={isIndividualGroup ? undefined : moveClusterDrag}
        onPointerUp={isIndividualGroup ? undefined : endClusterDrag}
        onPointerCancel={isIndividualGroup ? undefined : endClusterDrag}
      >
        <span
          className={`touch-edit-tag${isIndividualGroup ? ' is-draggable-handle' : ''}`}
          role={isIndividualGroup ? 'button' : undefined}
          tabIndex={isIndividualGroup ? 0 : undefined}
          title={isIndividualGroup ? `Drag to move entire ${CLUSTER_LABELS[id]} group` : undefined}
          onPointerDown={isIndividualGroup ? (e) => startClusterDrag(e, id, 'move') : undefined}
          onPointerMove={isIndividualGroup ? moveClusterDrag : undefined}
          onPointerUp={isIndividualGroup ? endClusterDrag : undefined}
          onPointerCancel={isIndividualGroup ? endClusterDrag : undefined}
        >
          {isIndividualGroup ? '⠿ ' : ''}{CLUSTER_LABELS[id]} · {Math.round(layout[id].scale * 100)}%
        </span>
        <span
          className="touch-resize-handle"
          title={`Drag to resize ${CLUSTER_LABELS[id]} group`}
          aria-label={`Resize ${CLUSTER_LABELS[id]} controls`}
          onPointerDown={(e) => startClusterDrag(e, id, 'resize')}
          onPointerMove={moveClusterDrag}
          onPointerUp={endClusterDrag}
          onPointerCancel={endClusterDrag}
        >
          ↘
        </span>
      </div>
    );
  };

  return (
    <div
      ref={rootRef}
      className={`touch-controls${showKeyHints ? ' show-key-hints' : ''}${editing ? ' is-editing' : ''}${paused && !editing ? ' is-paused-dim' : ''}`}
      style={{ '--touch-opacity': String(layout.opacity) } as CSSProperties}
      aria-label="Touch controls"
      aria-hidden={!active && !editing}
    >
      {/* MOVE CLUSTER */}
      <div
        className={`touch-cluster touch-cluster-move${editing ? ' is-editable' : ''}${editing && selectedCluster === 'move' ? ' is-selected' : ''}`}
        style={clusterStyle('move')}
      >
        <div
          className={`move-pad joystick${(layout.joystickStyle ?? 'plate') === 'ring' ? ' is-ring' : ''}`}
          ref={movePadRef}
          role="group"
          aria-label="Movement joystick"
          onPointerDown={startJoystick}
          onPointerMove={updateJoystick}
          onPointerUp={finishJoystick}
          onPointerCancel={finishJoystick}
          onLostPointerCapture={finishJoystick}
          onContextMenu={(event) => event.preventDefault()}
        >
          <span className="joystick-core" ref={joystickCoreRef}>
          <span className="joystick-ring" aria-hidden="true" />
          {directions.map(({ action, label, arrow, keyLabel }) => (
            <button
              key={action}
              type="button"
              className="direction-button"
              data-action={action}
              data-sfx="none"
              aria-label={`${label} (${keyLabel})`}
              title={`${label} (${keyLabel})`}
              onContextMenu={(event) => event.preventDefault()}
            >
              <span>{arrow}</span>
              {showKeyHints && <kbd className="touch-key-hint is-dir">{keyLabel}</kbd>}
            </button>
          ))}
          <span className="joystick-knob" ref={knobRef} aria-hidden="true" />
          </span>
        </div>
        {renderEditorChrome('move')}
      </div>

      {/* UTILITY CLUSTER */}
      <div
        className={`touch-cluster touch-cluster-utility${editing ? ' is-editable' : ''}${editing && selectedCluster === 'utility' ? ' is-selected' : ''}`}
        style={clusterStyle('utility')}
      >
        <div className="utility-actions" aria-label="Utility actions">
          {utilityActions.map((item) => {
            const isBtnSelected = editing && selectedButton === item.slotId;
            const customIcon = CUSTOM_ACTION_ICONS[item.action];
            const showCustom = Boolean(customIcon) && !failedIcons[customIcon!];
            return (
              <button
                key={item.action}
                type="button"
                className={`utility-btn touch-medallion is-utility${showCustom ? ' has-custom-icon' : ''}${editing ? ' is-btn-editable' : ''}${isBtnSelected ? ' is-btn-selected' : ''}`}
                data-action={item.action}
                data-slot={item.slotId}
                data-sfx="none"
                style={buttonOffsetStyle(item.slotId)}
                aria-label={editing ? `Drag to move ${item.label}` : item.title}
                title={editing ? `Drag to move ${item.label}` : item.title}
                ref={item.cooldownDuration > 0 ? (node) => setActionRef(item.action, node) : undefined}
                onPointerDown={(event) => (editing ? startButtonDrag(event, 'utility', item.slotId, 'move') : pressAction(event, item.action))}
                onPointerMove={editing ? moveClusterDrag : undefined}
                onPointerUp={(event) => (editing ? endClusterDrag(event) : release(event, item.action))}
                onPointerCancel={(event) => (editing ? endClusterDrag(event) : release(event, item.action))}
                onLostPointerCapture={(event) => (editing ? endClusterDrag(event) : release(event, item.action))}
                onContextMenu={(event) => event.preventDefault()}
              >
                {showCustom ? (
                  <>
                    <img
                      className="touch-medallion-img"
                      src={assetUrl(customIcon!)}
                      alt=""
                      draggable={false}
                      onError={() => setFailedIcons((prev) => ({ ...prev, [customIcon!]: true }))}
                    />
                    <span className="touch-medallion-scrim" aria-hidden="true" />
                    <span className="touch-medallion-label">{item.shortLabel}</span>
                  </>
                ) : (
                  <>
                    <span className="utility-glyph" aria-hidden="true">{item.glyph}</span>
                    <span className="utility-text">{item.shortLabel}</span>
                  </>
                )}
                {showKeyHints && <kbd className={`touch-key-hint${showCustom ? ' is-medallion' : ''}`}>{item.keyLabel}</kbd>}
                {item.cooldownDuration > 0 && (
                  <span className="cd-text" ref={(node) => setCooldownTextRef(item.action, node)} />
                )}
              </button>
            );
          })}
        </div>
        {renderEditorChrome('utility')}
      </div>

      {/* COMBAT CLUSTER */}
      <div
        className={`touch-cluster touch-cluster-combat${editing ? ' is-editable' : ''}${editing && selectedCluster === 'combat' ? ' is-selected' : ''}`}
        style={clusterStyle('combat')}
      >
        <div className="action-pad combat-cluster" aria-label="Combat actions">
          {primary && (
            <button
              type="button"
              className={`btn-attack touch-medallion is-primary${editing ? ' is-btn-editable' : ''}${editing && selectedButton === primary.slotId ? ' is-btn-selected' : ''}`}
              data-action={primary.action}
              data-slot={primary.slotId}
              data-sfx="none"
              style={buttonOffsetStyle(primary.slotId)}
              aria-label={editing ? `Drag to move ${primary.label}` : primary.title}
              title={editing ? `Drag to move ${primary.label}` : primary.title}
              onPointerDown={(event) => (editing ? startButtonDrag(event, 'combat', primary.slotId, 'move') : pressAction(event, primary.action))}
              onPointerMove={editing ? moveClusterDrag : undefined}
              onPointerUp={(event) => (editing ? endClusterDrag(event) : release(event, primary.action))}
              onPointerCancel={(event) => (editing ? endClusterDrag(event) : release(event, primary.action))}
              onLostPointerCapture={(event) => (editing ? endClusterDrag(event) : release(event, primary.action))}
              onContextMenu={(event) => event.preventDefault()}
            >
              {renderIcon(primary.iconSlot, primary.glyph, primary.shortLabel, true)}
              {showKeyHints && <kbd className="touch-key-hint is-medallion">{primary.keyLabel}</kbd>}
            </button>
          )}
          {radialActions.map((item) => {
            const isBtnSelected = editing && selectedButton === item.slotId;
            return (
              <button
                key={item.action}
                type="button"
                className={`btn-skill touch-medallion${item.action === 'ultimate' ? ' is-ult' : item.action === 'dash' ? ' is-dash' : ''}${editing ? ' is-btn-editable' : ''}${isBtnSelected ? ' is-btn-selected' : ''}`}
                data-action={item.action}
                data-slot={item.slotId}
                data-sfx="none"
                aria-label={editing ? `Drag to move ${item.label}` : item.title}
                title={editing ? `Drag to move ${item.label}` : item.title}
                style={radialStyle(item.slotId)}
                ref={(node) => setActionRef(item.action, node)}
                onPointerDown={(event) => (editing ? startButtonDrag(event, 'combat', item.slotId, 'move') : pressAction(event, item.action))}
                onPointerMove={editing ? moveClusterDrag : undefined}
                onPointerUp={(event) => (editing ? endClusterDrag(event) : release(event, item.action))}
                onPointerCancel={(event) => (editing ? endClusterDrag(event) : release(event, item.action))}
                onLostPointerCapture={(event) => (editing ? endClusterDrag(event) : release(event, item.action))}
                onContextMenu={(event) => event.preventDefault()}
              >
                {renderIcon(item.iconSlot, item.glyph, item.shortLabel, false, item.action)}
                {showKeyHints && <kbd className="touch-key-hint is-medallion">{item.keyLabel}</kbd>}
                <span className="cd-text" ref={(node) => setCooldownTextRef(item.action, node)} />
              </button>
            );
          })}
        </div>
        {renderEditorChrome('combat')}
      </div>
    </div>
  );
}
