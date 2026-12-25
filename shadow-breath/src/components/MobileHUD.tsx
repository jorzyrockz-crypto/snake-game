import { useEffect, useRef } from 'react';
import type { CSSProperties, RefObject } from 'react';
import type { AssetLibrary } from '../game/assets';
import { CHARACTERS, stageContentFor } from '../game/config';
import { drawCharacterPreview } from '../game/renderer';
import type { GameRuntime } from '../game/runtime';
import { goalForState } from '../game/simulation';
import type { HudSnapshot } from '../game/types';

interface MobileHUDProps {
  snapshot: HudSnapshot;
  assets: AssetLibrary;
  runtimeRef: RefObject<GameRuntime | null>;
  paused: boolean;
  disabled: boolean;
  onPause: () => void;
}

function percent(value: number, total: number): number {
  if (total <= 0) return 0;
  return Math.max(0, Math.min(100, (value / total) * 100));
}

/**
 * Battle-only DOM HUD. The simulation remains the source of truth; this
 * component reads it in an animation frame and writes only the fast-changing
 * values to the DOM instead of asking React to render sixty times a second.
 */
export function MobileHUD({ snapshot, assets, runtimeRef, paused, disabled, onPause }: MobileHUDProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const portraitRef = useRef<HTMLCanvasElement>(null);
  const levelRef = useRef<HTMLSpanElement>(null);
  const hpTextRef = useRef<HTMLSpanElement>(null);
  const energyTextRef = useRef<HTMLSpanElement>(null);
  const scoreTextRef = useRef<HTMLElement>(null);
  const killsTextRef = useRef<HTMLElement>(null);
  const comboRef = useRef<HTMLDivElement>(null);
  const comboTextRef = useRef<HTMLElement>(null);
  const hpBarRef = useRef<HTMLDivElement>(null);
  const energyBarRef = useRef<HTMLDivElement>(null);
  const objectiveBarRef = useRef<HTMLDivElement>(null);
  const character = CHARACTERS[snapshot.char];
  const stage = stageContentFor(snapshot.stage);
  const hpPercent = percent(snapshot.hp, snapshot.maxHp);
  const energyPercent = percent(snapshot.energy, 100);
  const objectivePercent = percent(snapshot.kills, snapshot.goal);
  const xpPercent = percent(snapshot.xp, snapshot.nextXp);

  useEffect(() => {
    let frame = 0;
    const update = (timestamp: number) => {
      const state = runtimeRef.current?.state;
      const root = rootRef.current;
      if (state && root) {
        const hp = percent(state.player.hp, state.player.maxHp);
        const energy = percent(state.player.energy, 100);
        const goal = goalForState(state);
        const objective = percent(state.kills, goal);
        const xp = percent(state.player.xp, state.player.nextXp);
        root.style.setProperty('--hp-pct', `${hp}%`);
        root.style.setProperty('--energy-pct', `${energy}%`);
        root.style.setProperty('--objective-pct', `${objective}%`);
        root.style.setProperty('--xp-pct', `${xp}%`);
        hpBarRef.current?.setAttribute('aria-valuenow', String(Math.max(0, Math.ceil(state.player.hp))));
        energyBarRef.current?.setAttribute('aria-valuenow', String(Math.floor(state.player.energy)));
        objectiveBarRef.current?.setAttribute('aria-valuenow', String(Math.min(state.kills, goal)));

        if (levelRef.current) levelRef.current.textContent = `Lv. ${state.player.level}`;
        if (hpTextRef.current) hpTextRef.current.textContent = `${Math.max(0, Math.ceil(state.player.hp))} / ${state.player.maxHp}`;
        if (energyTextRef.current) energyTextRef.current.textContent = `${Math.floor(state.player.energy)}%`;
        if (scoreTextRef.current) scoreTextRef.current.textContent = state.score.toLocaleString();
        if (killsTextRef.current) killsTextRef.current.textContent = `${Math.min(state.kills, goal)} / ${goal}`;

        const combo = state.stats.comboChain ?? 0;
        if (comboTextRef.current) comboTextRef.current.textContent = `${combo} COMBO!`;
        comboRef.current?.classList.toggle('visible', combo > 1);

        const canvas = portraitRef.current;
        const context = canvas?.getContext('2d');
        if (context) drawCharacterPreview(context, state.char, assets, timestamp);
      }
      frame = requestAnimationFrame(update);
    };
    frame = requestAnimationFrame(update);
    return () => cancelAnimationFrame(frame);
  }, [assets, runtimeRef, snapshot.char]);

  const initialStyle = {
    '--hp-pct': `${hpPercent}%`,
    '--energy-pct': `${energyPercent}%`,
    '--objective-pct': `${objectivePercent}%`,
    '--xp-pct': `${xpPercent}%`,
  } as CSSProperties;

  return (
    <div className="mobile-hud" ref={rootRef} style={initialStyle} aria-label="Battle status">
      <div className="mobile-hero-hud">
        <canvas className="mobile-portrait" ref={portraitRef} width={128} height={128} aria-hidden="true" />
        <div className="mobile-hero-copy">
          <div className="mobile-hero-title"><strong>{character.name}</strong><span ref={levelRef}>Lv. {snapshot.level}</span></div>
          <div className="mobile-bar hp-bar" ref={hpBarRef} role="progressbar" aria-label="Health" aria-valuemin={0} aria-valuemax={snapshot.maxHp} aria-valuenow={Math.ceil(snapshot.hp)}><i /></div>
          <div className="mobile-bar energy-bar" ref={energyBarRef} role="progressbar" aria-label="Shadow art energy" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.floor(snapshot.energy)}><i /></div>
          <div className="mobile-bar-labels"><span ref={hpTextRef}>{Math.ceil(snapshot.hp)} / {snapshot.maxHp}</span><span ref={energyTextRef}>{Math.floor(snapshot.energy)}%</span></div>
        </div>
      </div>

      <div className="mobile-stage-hud">
        <div className="mobile-stage-kicker">{snapshot.mode === 'story' ? 'CHAPTER' : 'WAVE'} {snapshot.stage}</div>
        <div className="mobile-stage-name">{stage.name}</div>
        <div className="mobile-objective">Defeat incoming demons <strong ref={killsTextRef}>{Math.min(snapshot.kills, snapshot.goal)} / {snapshot.goal}</strong></div>
        <div className="mobile-objective-bar" ref={objectiveBarRef} role="progressbar" aria-label="Stage objective" aria-valuemin={0} aria-valuemax={snapshot.goal} aria-valuenow={Math.min(snapshot.kills, snapshot.goal)}><i /></div>
      </div>

      <div className="mobile-score-hud">
        <span>SCORE</span>
        <strong ref={scoreTextRef}>{snapshot.score.toLocaleString()}</strong>
        <div className="mobile-bar xp-bar"><i /></div>
      </div>

      <div className="mobile-combo" ref={comboRef} aria-live="off">
        <strong ref={comboTextRef}>0 COMBO!</strong>
        <small>COMBO MULTIPLIER</small>
      </div>

      <button id="pauseBtn" className="mobile-pause" type="button" onClick={onPause} disabled={disabled}>{paused ? 'Resume' : 'Pause'}</button>
    </div>
  );
}
