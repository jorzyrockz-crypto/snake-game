import type { PointerEvent as ReactPointerEvent } from 'react';
import type { DirectionAction, GameAction } from '../game/runtime';
import type { CharacterId } from '../game/types';

interface TouchControlsProps {
  char: CharacterId;
  onAction: (action: GameAction) => void;
  onTouch: (action: DirectionAction, pointerId: number, active: boolean) => void;
  onRelease: (pointerId: number) => void;
}

const directions: { action: DirectionAction; label: string; arrow: string }[] = [
  { action: 'up', label: 'Move up', arrow: '↑' },
  { action: 'left', label: 'Move left', arrow: '←' },
  { action: 'down', label: 'Move down', arrow: '↓' },
  { action: 'right', label: 'Move right', arrow: '→' },
];

const actions: { action: GameAction; label: string; title?: string }[] = [
  { action: 'jump', label: 'Jump' },
  { action: 'slash', label: 'Slash' },
  { action: 'heavy', label: 'Heavy' },
  { action: 'ultimate', label: 'Ultimate' },
  { action: 'dash', label: 'Dash' },
];

const yukiActions: { action: GameAction; label: string; title?: string }[] = [
  { action: 'jump', label: 'Jump' },
  { action: 'slash', label: 'Katana', title: 'Basic Katana Slash (J)' },
  { action: 'heavy', label: 'Heavy' },
  { action: 'frostCrescent', label: 'Crescent', title: 'Frost Crescent (U or 1)' },
  { action: 'glacialSpire', label: 'Spire', title: 'Glacial Spire (I or 2)' },
  { action: 'blizzardTempest', label: 'Tempest', title: 'Blizzard Tempest (O or 3)' },
  { action: 'ultimate', label: 'Nova', title: 'Glacial Nova (Shadow Burst) (E or K)' },
  { action: 'dash', label: 'Dash' },
];

const renActions: { action: GameAction; label: string; title?: string }[] = [
  { action: 'jump', label: 'Jump' },
  { action: 'slash', label: 'Ember', title: 'Basic Ember Slash (J)' },
  { action: 'heavy', label: 'Heavy' },
  { action: 'blazingLunge', label: 'Lunge', title: 'Blazing Lunge (U or 1)' },
  { action: 'flameWheel', label: 'Wheel', title: 'Flame Wheel (I or 2)' },
  { action: 'dragonsBreath', label: 'Dragon', title: 'Dragon’s Breath (O or 3)' },
  { action: 'ultimate', label: 'Inferno', title: 'Solar Inferno (Shadow Burst) (E or K)' },
  { action: 'dash', label: 'Dash' },
];

const zekoActions: { action: GameAction; label: string; title?: string }[] = [
  { action: 'jump', label: 'Jump' },
  { action: 'slash', label: 'Daggers', title: 'Dagger Slash (J)' },
  { action: 'heavy', label: 'Heavy' },
  { action: 'voltDash', label: 'Volt', title: 'Volt Dash (U or 1)' },
  { action: 'stormbellSpin', label: 'Spin', title: 'Stormbell Spin (I or 2)' },
  { action: 'cracklingBarrage', label: 'Barrage', title: 'Crackling Barrage (O or 3)' },
  { action: 'ultimate', label: 'Overdrive', title: 'Tempest Fang Overdrive (E or K)' },
  { action: 'dash', label: 'Dash' },
];

const lumiActions: { action: GameAction; label: string; title?: string }[] = [
  { action: 'jump', label: 'Jump' },
  { action: 'slash', label: 'Arrow', title: 'Spirit Arrow (J)' },
  { action: 'heavy', label: 'Heavy' },
  { action: 'astralPierce', label: 'Pierce', title: 'Astral Pierce (U or 1)' },
  { action: 'spiritBloomBarrage', label: 'Bloom', title: 'Spirit Bloom Barrage (I or 2)' },
  { action: 'faerieWard', label: 'Ward', title: 'Faerie Ward (O or 3)' },
  { action: 'ultimate', label: 'Weaver', title: 'Celestial Soul Weaver (E or K)' },
  { action: 'dash', label: 'Dash' },
];

const theoActions: { action: GameAction; label: string; title?: string }[] = [
  { action: 'jump', label: 'Jump' },
  { action: 'slash', label: 'Fists', title: 'Basic Spirit-Fist Combo (J)' },
  { action: 'heavy', label: 'Heavy' },
  { action: 'spiritFistBarrage', label: 'Barrage', title: 'Spirit Fist Barrage (U or 1)' },
  { action: 'seismicCounter', label: 'Counter', title: 'Seismic Counter (I or 2)' },
  { action: 'earthAegis', label: 'Aegis', title: 'Earth-Spirit Aegis (O or 3)' },
  { action: 'ultimate', label: 'Awakening', title: 'Colossal Golem Awakening (E or K)' },
  { action: 'dash', label: 'Dash' },
];

export function TouchControls({ char, onAction, onTouch, onRelease }: TouchControlsProps) {
  const visibleActions = char === 'yuki' ? yukiActions : char === 'ren' ? renActions : char === 'zeko' ? zekoActions : char === 'lumi' ? lumiActions : char === 'theo' ? theoActions : actions;
  const press = (event: ReactPointerEvent<HTMLButtonElement>, action: DirectionAction | GameAction) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    if (['left', 'right', 'up', 'down'].includes(action)) onTouch(action as DirectionAction, event.pointerId, true);
    else onAction(action as GameAction);
  };
  const release = (event: ReactPointerEvent<HTMLButtonElement>, action: DirectionAction | GameAction) => {
    if (['left', 'right', 'up', 'down'].includes(action)) onTouch(action as DirectionAction, event.pointerId, false);
    onRelease(event.pointerId);
  };

  return (
    <div className="touch-controls" aria-label="Touch controls">
      <div className="move-pad">
        {directions.map(({ action, label, arrow }) => (
          <button
            key={action}
            type="button"
            data-action={action}
            aria-label={label}
            onPointerDown={(event) => press(event, action)}
            onPointerUp={(event) => release(event, action)}
            onPointerCancel={(event) => release(event, action)}
            onLostPointerCapture={(event) => release(event, action)}
            onContextMenu={(event) => event.preventDefault()}
          >{arrow}</button>
        ))}
      </div>
      <div className="action-pad">
        {visibleActions.map(({ action, label, title }) => (
          <button
            key={action}
            type="button"
            data-action={action}
            aria-label={title ?? label}
            title={title}
            onPointerDown={(event) => press(event, action)}
            onPointerUp={(event) => release(event, action)}
            onPointerCancel={(event) => release(event, action)}
            onLostPointerCapture={(event) => release(event, action)}
            onContextMenu={(event) => event.preventDefault()}
          >{label}</button>
        ))}
      </div>
    </div>
  );
}
