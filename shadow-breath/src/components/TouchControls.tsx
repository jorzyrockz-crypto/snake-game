import { useEffect, useRef } from 'react';
import type { CSSProperties, PointerEvent as ReactPointerEvent, RefObject } from 'react';
import { SKILL_DEFINITIONS } from '../game/config';
import type { DirectionAction, GameAction, GameRuntime } from '../game/runtime';
import { skillCooldown } from '../game/simulation';
import type { CharacterId, GameState, SkillId } from '../game/types';

interface TouchControlsProps {
  char: CharacterId;
  active: boolean;
  runtimeRef: RefObject<GameRuntime | null>;
  onAction: (action: GameAction) => void;
  onTouch: (action: DirectionAction, pointerId: number, active: boolean) => void;
  onRelease: (pointerId: number) => void;
}

type ControlAction = DirectionAction | GameAction;
interface ActionItem {
  action: GameAction;
  label: string;
  title?: string;
}

const directions: { action: DirectionAction; label: string; arrow: string }[] = [
  { action: 'up', label: 'Move up', arrow: '↑' },
  { action: 'left', label: 'Move left', arrow: '←' },
  { action: 'down', label: 'Move down', arrow: '↓' },
  { action: 'right', label: 'Move right', arrow: '→' },
];

const actions: ActionItem[] = [
  { action: 'jump', label: 'Jump' },
  { action: 'slash', label: 'Slash' },
  { action: 'heavy', label: 'Heavy' },
  { action: 'ultimate', label: 'Ultimate' },
  { action: 'dash', label: 'Dash' },
];

const yukiActions: ActionItem[] = [
  { action: 'jump', label: 'Jump' },
  { action: 'slash', label: 'Katana', title: 'Basic Katana Slash (J)' },
  { action: 'heavy', label: 'Heavy' },
  { action: 'frostCrescent', label: 'Crescent', title: 'Frost Crescent (U or 1)' },
  { action: 'glacialSpire', label: 'Spire', title: 'Glacial Spire (I or 2)' },
  { action: 'blizzardTempest', label: 'Tempest', title: 'Blizzard Tempest (O or 3)' },
  { action: 'ultimate', label: 'Nova', title: 'Glacial Nova (Shadow Burst) (E or K)' },
  { action: 'dash', label: 'Dash' },
];

const renActions: ActionItem[] = [
  { action: 'jump', label: 'Jump' },
  { action: 'slash', label: 'Ember', title: 'Basic Ember Slash (J)' },
  { action: 'heavy', label: 'Heavy' },
  { action: 'blazingLunge', label: 'Lunge', title: 'Blazing Lunge (U or 1)' },
  { action: 'flameWheel', label: 'Wheel', title: 'Flame Wheel (I or 2)' },
  { action: 'dragonsBreath', label: 'Dragon', title: 'Dragon’s Breath (O or 3)' },
  { action: 'ultimate', label: 'Inferno', title: 'Solar Inferno (Shadow Burst) (E or K)' },
  { action: 'dash', label: 'Dash' },
];

const zekoActions: ActionItem[] = [
  { action: 'jump', label: 'Jump' },
  { action: 'slash', label: 'Daggers', title: 'Dagger Slash (J)' },
  { action: 'heavy', label: 'Heavy' },
  { action: 'voltDash', label: 'Volt', title: 'Volt Dash (U or 1)' },
  { action: 'stormbellSpin', label: 'Spin', title: 'Stormbell Spin (I or 2)' },
  { action: 'cracklingBarrage', label: 'Barrage', title: 'Crackling Barrage (O or 3)' },
  { action: 'ultimate', label: 'Overdrive', title: 'Tempest Fang Overdrive (E or K)' },
  { action: 'dash', label: 'Dash' },
];

const lumiActions: ActionItem[] = [
  { action: 'jump', label: 'Jump' },
  { action: 'slash', label: 'Arrow', title: 'Spirit Arrow (J)' },
  { action: 'heavy', label: 'Heavy' },
  { action: 'spiritBloomBarrage', label: 'Bloom', title: 'Spirit Bloom Barrage (U or 1)' },
  { action: 'spiritLattice', label: 'Lattice', title: 'Spirit Lattice (I or 2)' },
  { action: 'faerieWard', label: 'Ward', title: 'Faerie Ward (O or 3)' },
  { action: 'ultimate', label: 'Weaver', title: 'Celestial Soul Weaver (E or K)' },
  { action: 'dash', label: 'Dash' },
];

const theoActions: ActionItem[] = [
  { action: 'jump', label: 'Jump' },
  { action: 'slash', label: 'Fists', title: 'Basic Spirit-Fist Combo (J)' },
  { action: 'heavy', label: 'Heavy' },
  { action: 'spiritFistBarrage', label: 'Barrage', title: 'Spirit Fist Barrage (U or 1)' },
  { action: 'seismicCounter', label: 'Counter', title: 'Seismic Counter (I or 2)' },
  { action: 'earthAegis', label: 'Aegis', title: 'Earth-Spirit Aegis (O or 3)' },
  { action: 'ultimate', label: 'Awakening', title: 'Colossal Golem Awakening (E or K)' },
  { action: 'dash', label: 'Dash' },
];

const vexaActions: ActionItem[] = [
  { action: 'jump', label: 'Jump' },
  { action: 'slash', label: 'Bolts', title: 'Basic Crescent Hex Bolt (J)' },
  { action: 'heavy', label: 'Heavy' },
  { action: 'shadowBlink', label: 'Blink', title: 'Shadow Blink (U or 1)' },
  { action: 'crescentSweep', label: 'Sweep', title: 'Crescent Sweep (I or 2)' },
  { action: 'hallOfMirrors', label: 'Mirrors', title: 'Hall of Mirrors (O or 3)' },
  { action: 'ultimate', label: 'Eclipse', title: 'Phantom Eclipse (E or K)' },
  { action: 'dash', label: 'Dash' },
];

const radialLayout = [
  { angle: 180, radius: 170 },
  { angle: 205, radius: 115 },
  { angle: 245, radius: 140 },
  { angle: 270, radius: 130 },
  { angle: 270, radius: 190 },
];

const directionOffsets: Record<DirectionAction, { x: number; y: number }> = {
  up: { x: 0, y: -18 },
  down: { x: 0, y: 18 },
  left: { x: -18, y: 0 },
  right: { x: 18, y: 0 },
};

function isDirection(action: ControlAction): action is DirectionAction {
  return action === 'left' || action === 'right' || action === 'up' || action === 'down';
}

function directionFromDelta(x: number, y: number): DirectionAction {
  if (Math.abs(x) > Math.abs(y)) return x < 0 ? 'left' : 'right';
  return y < 0 ? 'up' : 'down';
}

function stateCooldown(state: GameState, action: GameAction): number {
  if (action === 'dash') return state.player.dashCd;
  if (action === 'heavy') return state.player.heavyCd;
  if (action === 'jump' || action === 'slash' || action === 'ultimate') return 0;
  return skillCooldown(state, action);
}

function cooldownDuration(action: GameAction): number {
  if (action === 'dash' || action === 'heavy') return 1.1;
  if (action in SKILL_DEFINITIONS) return SKILL_DEFINITIONS[action as SkillId].cooldown;
  return 0;
}

export function TouchControls({ char, active, runtimeRef, onAction, onTouch, onRelease }: TouchControlsProps) {
  const movePadRef = useRef<HTMLDivElement>(null);
  const knobRef = useRef<HTMLSpanElement>(null);
  const directionPointers = useRef(new Map<number, DirectionAction | null>());
  const actionRefs = useRef(new Map<GameAction, HTMLButtonElement>());
  const cooldownTextRefs = useRef(new Map<GameAction, HTMLSpanElement>());
  const dynamicActionsRef = useRef<GameAction[]>([]);
  const visibleActions = char === 'yuki' ? yukiActions : char === 'ren' ? renActions : char === 'zeko' ? zekoActions : char === 'lumi' ? lumiActions : char === 'theo' ? theoActions : char === 'vexa' ? vexaActions : actions;

  const setKnob = (x = 0, y = 0) => {
    if (knobRef.current) knobRef.current.style.transform = `translate(${x}px, ${y}px)`;
  };

  const releaseDirection = (pointerId: number) => {
    if (!directionPointers.current.has(pointerId)) return;
    const current = directionPointers.current.get(pointerId);
    if (current) onTouch(current, pointerId, false);
    directionPointers.current.delete(pointerId);
    onRelease(pointerId);
    if (directionPointers.current.size === 0) setKnob();
  };

  const updateJoystick = (event: ReactPointerEvent<HTMLDivElement>) => {
    const pointerId = event.pointerId;
    if (!directionPointers.current.has(pointerId)) return;
    const pad = movePadRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);
    const distance = Math.hypot(dx, dy);
    const next = distance < 12 ? null : directionFromDelta(dx, dy);
    const previous = directionPointers.current.get(pointerId);
    if (previous !== next) {
      if (previous) onTouch(previous, pointerId, false);
      if (next) onTouch(next, pointerId, true);
      directionPointers.current.set(pointerId, next);
    }
    const clamped = Math.min(distance, 42);
    const angle = Math.atan2(dy, dx);
    if (distance < 12) setKnob();
    else setKnob(Math.cos(angle) * clamped, Math.sin(angle) * clamped);
  };

  const startJoystick = (event: ReactPointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest('button')) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const pad = movePadRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);
    const next = Math.hypot(dx, dy) < 12 ? null : directionFromDelta(dx, dy);
    directionPointers.current.set(event.pointerId, next);
    if (next) onTouch(next, event.pointerId, true);
    updateJoystick(event);
  };

  const finishJoystick = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (directionPointers.current.has(event.pointerId)) releaseDirection(event.pointerId);
  };

  const pressDirection = (event: ReactPointerEvent<HTMLButtonElement>, action: DirectionAction) => {
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    const previous = directionPointers.current.get(event.pointerId);
    if (previous && previous !== action) onTouch(previous, event.pointerId, false);
    directionPointers.current.set(event.pointerId, action);
    onTouch(action, event.pointerId, true);
    const offset = directionOffsets[action];
    setKnob(offset.x, offset.y);
  };

  const pressAction = (event: ReactPointerEvent<HTMLButtonElement>, action: GameAction) => {
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    onAction(action);
  };

  const release = (event: ReactPointerEvent<HTMLButtonElement>, action: ControlAction) => {
    if (isDirection(action)) releaseDirection(event.pointerId);
    else onRelease(event.pointerId);
  };

  const primary = visibleActions.find((item) => item.action === 'slash') ?? visibleActions[0];
  const heroSkills = visibleActions.filter((item) => !['jump', 'slash', 'heavy', 'ultimate', 'dash'].includes(item.action));
  const radialActions = [
    ...visibleActions.filter((item) => item.action === 'dash'),
    ...heroSkills,
    ...visibleActions.filter((item) => item.action === 'ultimate'),
  ];
  const utilityActions = visibleActions.filter((item) => item.action === 'jump' || item.action === 'heavy');
  dynamicActionsRef.current = [
    ...radialActions.map((item) => item.action),
    ...utilityActions.filter((item) => item.action === 'heavy').map((item) => item.action),
  ];

  useEffect(() => {
    if (!active) return undefined;
    let frame = 0;
    const update = () => {
      const state = runtimeRef.current?.state;
      if (state) {
        for (const action of dynamicActionsRef.current) {
          const button = actionRefs.current.get(action);
          if (!button) continue;
          const cooldown = stateCooldown(state, action);
          const ultimate = action === 'ultimate';
          const energy = state.player.energy;
          const cooling = ultimate ? energy < 100 : cooldown > 0;
          const duration = cooldownDuration(action);
          const cooldownPercent = !ultimate && cooldown > 0 && duration > 0
            ? Math.min(100, (cooldown / duration) * 100)
            : 0;
          const chargePercent = ultimate ? Math.max(0, 100 - energy) : 0;
          button.style.setProperty('--cd-pct', `${ultimate ? chargePercent : cooldownPercent}%`);
          button.classList.toggle('on-cd', cooling);
          button.classList.toggle('ready', !cooling);
          const text = cooldownTextRefs.current.get(action);
          if (text) {
            text.textContent = cooldown > 0
              ? `${cooldown.toFixed(1)}s`
              : ultimate && energy < 100
                ? `${Math.floor(energy)}%`
                : '';
          }
        }
      }
      frame = requestAnimationFrame(update);
    };
    frame = requestAnimationFrame(update);
    return () => cancelAnimationFrame(frame);
  }, [active, runtimeRef]);

  const setActionRef = (action: GameAction, node: HTMLButtonElement | null) => {
    if (node) actionRefs.current.set(action, node);
    else actionRefs.current.delete(action);
  };

  const setCooldownTextRef = (action: GameAction, node: HTMLSpanElement | null) => {
    if (node) cooldownTextRefs.current.set(action, node);
    else cooldownTextRefs.current.delete(action);
  };

  const radialStyle = (index: number): CSSProperties => {
    const layout = radialLayout[index] ?? radialLayout[radialLayout.length - 1];
    const angle = (layout.angle * Math.PI) / 180;
    return {
      '--x': `${Math.cos(angle) * layout.radius}px`,
      '--y': `${Math.sin(angle) * layout.radius}px`,
      '--cd-pct': '0%',
    } as CSSProperties;
  };

  return (
    <div className="touch-controls" aria-label="Touch controls">
      <div
        className="move-pad joystick"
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
        {directions.map(({ action, label, arrow }) => (
          <button
            key={action}
            type="button"
            className="direction-button"
            data-action={action}
            aria-label={label}
            onPointerDown={(event) => pressDirection(event, action)}
            onPointerUp={(event) => release(event, action)}
            onPointerCancel={(event) => release(event, action)}
            onLostPointerCapture={(event) => release(event, action)}
            onContextMenu={(event) => event.preventDefault()}
          >{arrow}</button>
        ))}
        <span className="joystick-knob" ref={knobRef} aria-hidden="true" />
      </div>

      <div className="utility-actions" aria-label="Utility actions">
        {utilityActions.map((item) => (
          <button
            key={item.action}
            type="button"
            className="utility-btn"
            data-action={item.action}
            aria-label={item.title ?? item.label}
            title={item.title}
            ref={item.action === 'heavy' ? (node) => setActionRef(item.action, node) : undefined}
            onPointerDown={(event) => pressAction(event, item.action)}
            onPointerUp={(event) => release(event, item.action)}
            onPointerCancel={(event) => release(event, item.action)}
            onLostPointerCapture={(event) => release(event, item.action)}
            onContextMenu={(event) => event.preventDefault()}
          >
            <span>{item.action === 'jump' ? 'JUMP' : 'HEAVY'}</span>
            {item.action === 'heavy' && <span className="cd-text" ref={(node) => setCooldownTextRef(item.action, node)} />}
          </button>
        ))}
      </div>

      <div className="action-pad combat-cluster" aria-label="Combat actions">
        {primary && (
          <button
            type="button"
            className="btn-attack"
            data-action={primary.action}
            aria-label={primary.title ?? 'Attack'}
            title={primary.title}
            onPointerDown={(event) => pressAction(event, primary.action)}
            onPointerUp={(event) => release(event, primary.action)}
            onPointerCancel={(event) => release(event, primary.action)}
            onLostPointerCapture={(event) => release(event, primary.action)}
            onContextMenu={(event) => event.preventDefault()}
          ><span>ATTACK</span></button>
        )}
        {radialActions.map((item, index) => (
          <button
            key={item.action}
            type="button"
            className="btn-skill"
            data-action={item.action}
            aria-label={item.title ?? item.label}
            title={item.title}
            style={radialStyle(index)}
            ref={(node) => setActionRef(item.action, node)}
            onPointerDown={(event) => pressAction(event, item.action)}
            onPointerUp={(event) => release(event, item.action)}
            onPointerCancel={(event) => release(event, item.action)}
            onLostPointerCapture={(event) => release(event, item.action)}
            onContextMenu={(event) => event.preventDefault()}
          >
            <span className="skill-label">{item.action === 'ultimate' ? 'ULT' : item.action === 'dash' ? 'DASH' : item.label}</span>
            <span className="cd-text" ref={(node) => setCooldownTextRef(item.action, node)} />
          </button>
        ))}
      </div>
    </div>
  );
}
