import { useEffect, useRef } from 'react';
import type { CSSProperties, RefObject } from 'react';
import type { AssetLibrary } from '../game/assets';
import { CurrencyIcon } from './CurrencyIcon';
import { CHARACTERS, stageContentFor } from '../game/config';
import { drawCharacterPreview } from '../game/renderer';
import { DIFFICULTY_CONFIG, wavePlanFor } from '../game/difficulty';
import type { GameRuntime } from '../game/runtime';
import { goalForState, stageForState } from '../game/simulation';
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
function setTextContent(ref: RefObject<HTMLElement | null>, value: string): void {
  const el = ref.current;
  if (el && el.textContent !== value) el.textContent = value;
}

/** Half-percent quantized bar widths, written only on change: fractional
 *  stops shimmered/repainted the HUD bars behind the canvas every tick. */
function setPercentProperty(el: HTMLElement, name: string, value: number): void {
  const next = `${Math.round(value * 2) / 2}%`;
  if (el.style.getPropertyValue(name) !== next) el.style.setProperty(name, next);
}

export function MobileHUD({ snapshot, assets, runtimeRef, paused, disabled, onPause }: MobileHUDProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const portraitRef = useRef<HTMLCanvasElement>(null);
  const levelRef = useRef<HTMLSpanElement>(null);
  const hpTextRef = useRef<HTMLSpanElement>(null);
  const energyTextRef = useRef<HTMLSpanElement>(null);
  const scoreTextRef = useRef<HTMLElement>(null);
  const coinsTextRef = useRef<HTMLElement>(null);
  const killsTextRef = useRef<HTMLElement>(null);
  const comboRef = useRef<HTMLDivElement>(null);
  const comboTextRef = useRef<HTMLElement>(null);
  const hpBarRef = useRef<HTMLDivElement>(null);
  const energyBarRef = useRef<HTMLDivElement>(null);
  const objectiveBarRef = useRef<HTMLDivElement>(null);
  const waveMapRef = useRef<HTMLDivElement>(null);
  const waveLabelRef = useRef<HTMLSpanElement>(null);
  const waveNodeRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const waveBossNodeRef = useRef<HTMLSpanElement | null>(null);
  const character = CHARACTERS[snapshot.char];
  const stage = stageContentFor(snapshot.stage);
  const hpPercent = percent(snapshot.hp, snapshot.maxHp);
  const energyPercent = percent(snapshot.energy, 100);
  const objectivePercent = percent(snapshot.kills, snapshot.goal);
  const xpPercent = percent(snapshot.xp, snapshot.nextXp);

  useEffect(() => {
    if (paused) return undefined;
    let frame = 0;
    let lastPortraitDraw = 0;
    let lastUpdate = -Infinity;
    // MobileHUD is mounted only for touch mode. Coalesce its DOM writes to
    // 20Hz so it does not compete with the canvas and input handlers for the
    // main thread; the portrait already uses the same 100ms cadence.
    const updateInterval = 50;
    const update = (timestamp: number) => {
      if (timestamp - lastUpdate < updateInterval) {
        frame = requestAnimationFrame(update);
        return;
      }
      lastUpdate = timestamp;
      const state = runtimeRef.current?.state;
      const root = rootRef.current;
      if (state && root) {
        const hp = percent(state.player.hp, state.player.maxHp);
        const energy = percent(state.player.energy, 100);
        const goal = goalForState(state);
        const objective = percent(state.kills, goal);
        const xp = percent(state.player.xp, state.player.nextXp);
        const stageNum = stageForState(state);
        const plan = wavePlanFor(state.mode, stageNum, state.difficulty ?? 'normal');
        const totalW = Math.max(1, plan.length);
        const wIdx = Math.min(totalW - 1, state.stageWaveIndex ?? 0);
        const wGoal = plan[wIdx] ?? 1;
        const wKilled = state.bossSpawned
          ? wGoal
          : state.hardWaveMode
            ? Math.min(wGoal, state.stageWaveKilled ?? 0)
            : Math.min(wGoal, state.kills);
        const waveFrac = state.bossSpawned ? 1 : (wIdx + wKilled / Math.max(1, wGoal)) / totalW;
        setPercentProperty(root, '--wave-pct', Math.max(0, Math.min(100, waveFrac * 100)));
        if (waveMapRef.current) waveMapRef.current.classList.toggle('is-boss', state.bossSpawned);
        if (state.bossSpawned) {
          setTextContent(waveLabelRef, 'BOSS ENCOUNTER');
        } else {
          const left = Math.max(0, wGoal - wKilled);
          setTextContent(waveLabelRef, left > 0 ? `W${wIdx + 1}/${totalW} · ${left} LEFT` : `W${wIdx + 1}/${totalW} CLEAR`);
        }
        for (let i = 0; i < totalW; i += 1) {
          const node = waveNodeRefs.current[i];
          if (!node) continue;
          node.classList.toggle('is-done', state.bossSpawned || i < wIdx);
          node.classList.toggle('is-current', !state.bossSpawned && i === wIdx);
        }
        waveBossNodeRef.current?.classList.toggle('is-boss-active', state.bossSpawned);
        setPercentProperty(root, '--hp-pct', hp);
        setPercentProperty(root, '--energy-pct', energy);
        setPercentProperty(root, '--objective-pct', objective);
        setPercentProperty(root, '--xp-pct', xp);
        hpBarRef.current?.setAttribute('aria-valuenow', String(Math.max(0, Math.ceil(state.player.hp))));
        energyBarRef.current?.setAttribute('aria-valuenow', String(Math.floor(state.player.energy)));
        objectiveBarRef.current?.setAttribute('aria-valuenow', String(Math.min(state.kills, goal)));

        setTextContent(levelRef, `Lv. ${state.player.level}`);
        setTextContent(hpTextRef, `${Math.max(0, Math.ceil(state.player.hp))} / ${state.player.maxHp}`);
        setTextContent(energyTextRef, `${Math.floor(state.player.energy)}%`);
        setTextContent(scoreTextRef, state.score.toLocaleString());
        setTextContent(coinsTextRef, (state.runCoins ?? 0).toLocaleString());
        setTextContent(killsTextRef, `${Math.min(state.kills, goal)} / ${goal}`);

        const combo = state.stats.comboChain ?? 0;
        setTextContent(comboTextRef, `${combo} COMBO!`);
        comboRef.current?.classList.toggle('visible', combo > 1);

        if (timestamp - lastPortraitDraw >= 100) {
          lastPortraitDraw = timestamp;
          const context = portraitRef.current?.getContext('2d');
          if (context) drawCharacterPreview(context, state.char, assets, timestamp);
        }
      }
      frame = requestAnimationFrame(update);
    };
    frame = requestAnimationFrame(update);
    return () => cancelAnimationFrame(frame);
  }, [assets, paused, runtimeRef, snapshot.char]);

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

      {/* Dojo/training and arena duels have no waves or survival clock —
          stage/wave readout not needed there (it leaked into arena as a
          false WAVE readout over the duel). */}
      {snapshot.mode !== 'training' && snapshot.mode !== 'arena' && (
      <div className="mobile-stage-hud">
        <div className="mobile-stage-kicker">
          <span style={{ color: DIFFICULTY_CONFIG[snapshot.difficulty ?? 'easy'].color, marginRight: 6 }}>
            {DIFFICULTY_CONFIG[snapshot.difficulty ?? 'easy'].label.toUpperCase()}
          </span>
          {snapshot.mode === 'story' ? 'CHAPTER' : 'WAVE'} {snapshot.stage}
        </div>
        <div className="mobile-stage-name">{stage.name}</div>
        <div className="desktop-wave-map is-mobile" ref={waveMapRef} aria-label="Stage wave progress">
          <div className="desktop-wave-track">
            <div className="desktop-wave-fill" />
            {Array.from({ length: Math.max(1, snapshot.totalWaves ?? wavePlanFor(snapshot.mode, snapshot.stage, snapshot.difficulty ?? 'easy').length) }).map((_, i) => (
              <span
                key={i}
                ref={(el) => { waveNodeRefs.current[i] = el; }}
                className={`desktop-wave-node${i === 0 ? ' is-current' : ''}`}
                aria-hidden="true"
              />
            ))}
            <span
              ref={waveBossNodeRef}
              className="desktop-wave-node is-boss-node"
              aria-hidden="true"
            >
              ☠
            </span>
          </div>
          <span className="desktop-wave-label" ref={waveLabelRef}>
            {snapshot.bossSpawned ? 'BOSS ENCOUNTER' : `W${(snapshot.waveIndex ?? 0) + 1}/${snapshot.totalWaves ?? 1}`}
          </span>
        </div>
        <div className="mobile-objective" style={{ display: 'none' }}>Defeat incoming demons <strong ref={killsTextRef}>{Math.min(snapshot.kills, snapshot.goal)} / {snapshot.goal}</strong></div>
        <div className="mobile-objective-bar" ref={objectiveBarRef} role="progressbar" aria-label="Stage objective" aria-valuemin={0} aria-valuemax={snapshot.goal} aria-valuenow={Math.min(snapshot.kills, snapshot.goal)} style={{ display: 'none' }}><i /></div>
      </div>
      )}

      <div className="mobile-score-hud">
        <span>SCORE</span>
        <strong ref={scoreTextRef}>{snapshot.score.toLocaleString()}</strong>
        {snapshot.mode !== 'training' && snapshot.mode !== 'arena' && (
          <span className="ui-currency-inline" style={{ fontSize: '0.68rem', color: '#f6d58a', marginTop: 2 }}>
            <CurrencyIcon kind="coin" size={11} />
            <strong ref={coinsTextRef} style={{ fontSize: '0.72rem', color: '#f6d58a' }}>{(snapshot.runCoins ?? 0).toLocaleString()}</strong>
          </span>
        )}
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
