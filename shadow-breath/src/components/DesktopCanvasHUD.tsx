import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, MouseEvent, PointerEvent, RefObject } from 'react';
import { assetUrl } from '../game/assets';
import { CurrencyIcon } from './CurrencyIcon';
import type { AssetLibrary } from '../game/assets';
import {
  ABYSS_WAVE_COUNT,
  BASIC_ATTACK_NAMES,
  BOSS_RUSH_FIGHTS,
  CELESTIAL_SOUL_WEAVER,
  CHARACTERS,
  GLACIAL_NOVA,
  GOLEM_AWAKENING,
  HERO_SKILL_IDS,
  PHANTOM_ECLIPSE,
  THOUSAND_PETAL_ECLIPSE,
  SCARLET_STARFALL,
  SKILL_DEFINITIONS,
  SOLAR_INFERNO,
  TEMPEST_FANG_OVERDRIVE,
  stageContentFor,
} from '../game/config';
import { drawCharacterPreview } from '../game/renderer';
import { DIFFICULTY_CONFIG, totalPreBossKills, wavePlanFor } from '../game/difficulty';
import { DEFAULT_KEYBINDINGS, formatKeyLabel, type Keybindings } from '../game/keybindings';
import type { GameAction, GameRuntime } from '../game/runtime';
import { goalForState, skillCooldown, stageForState } from '../game/simulation';
import type { CharacterId, HudSnapshot, SkillId } from '../game/types';

interface DesktopCanvasHUDProps {
  snapshot: HudSnapshot;
  assets: AssetLibrary;
  runtimeRef: RefObject<GameRuntime | null>;
  paused: boolean;
  disabled: boolean;
  muted: boolean;
  keybindings?: Keybindings;
  onToggleMute: () => void;
  isFullscreen: boolean;
  canFullscreen: boolean;
  onToggleFullscreen: () => void;
  onPause: () => void;
  onRestoreFocus: () => void;
  survivalBestWave?: number;
}

function formatRunClock(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function percent(value: number, total: number): number {
  if (total <= 0) return 0;
  return Math.max(0, Math.min(100, (value / total) * 100));
}

function ultimateFor(char: CharacterId) {
  if (char === 'yuki') return GLACIAL_NOVA;
  if (char === 'ren') return SOLAR_INFERNO;
  if (char === 'lumi') return CELESTIAL_SOUL_WEAVER;
  if (char === 'theo') return GOLEM_AWAKENING;
  if (char === 'vexa') return PHANTOM_ECLIPSE;
  if (char === 'hana') return THOUSAND_PETAL_ECLIPSE;
  if (char === 'jorux') return SCARLET_STARFALL;
  return TEMPEST_FANG_OVERDRIVE;
}

function energyLabelFor(char: CharacterId): string {
  if (char === 'yuki') return 'Shadow Art';
  if (char === 'ren') return 'Energy · Ignite';
  if (char === 'zeko') return 'Energy · Static';
  if (char === 'lumi') return 'Energy · Threads';
  if (char === 'theo') return 'Energy · Spirit Echo';
  if (char === 'jorux') return 'Energy · Dragon Ki';
  return 'Energy · Hex';
}

function ultimateEffectFor(char: CharacterId): string {
  if (char === 'yuki') return 'glacialNova';
  if (char === 'ren') return 'solarInferno';
  if (char === 'lumi') return 'celestialSoulWeaver';
  if (char === 'theo') return 'golemAwakening';
  if (char === 'vexa') return 'phantomEclipse';
  if (char === 'hana') return 'thousandPetalEclipse';
  if (char === 'jorux') return 'scarletStarfall';
  return 'tempestFangOverdrive';
}

function basicHintFor(char: CharacterId, momentum: number): string {
  if (char === 'yuki') return 'Builds Shadow Art';
  if (char === 'ren') return 'Refresh Ignite';
  if (char === 'zeko') return `Momentum ${momentum}/6`;
  if (char === 'lumi') return 'Threads 1-4';
  if (char === 'theo') return '3rd · Spirit Echo';
  if (char === 'jorux') return '3rd · Snap · Heavy Fan';
  return 'Hex Bolts';
}

type SkillSlotKey = 'basic' | 'skill1' | 'skill2' | 'skill3' | 'ult';

/**
 * Shipped 128x128 skill icons under public/resources/skills/.
 * Slots not listed here (e.g. heroes whose icons haven't been generated yet)
 * skip image requests and fall back cleanly to glyph + keycap badges.
 */
const AVAILABLE_SKILL_ICONS = new Set<string>([
  'lumi-basic',
  'lumi-skill1',
  'lumi-skill2',
  'lumi-skill3',
  'lumi-ult',
  'vexa-basic',
  'vexa-skill1',
  'vexa-skill2',
  'vexa-skill3',
  'vexa-ult',
  'yuki-basic',
  'yuki-skill1',
  'yuki-skill2',
  'yuki-skill3',
  'yuki-ult',
  'ren-basic',
  'ren-skill1',
  'ren-skill2',
  'ren-skill3',
  'ren-ult',
  'zeko-basic',
  'zeko-skill1',
  'zeko-skill2',
  'zeko-skill3',
  'zeko-ult',
  'theo-basic',
  'theo-skill1',
  'theo-skill2',
  'theo-skill3',
  'theo-ult',
  'hana-basic',
  'hana-skill1',
  'hana-skill2',
  'hana-skill3',
  'hana-ult',
  'jorux-basic',
  'jorux-skill1',
  'jorux-skill2',
  'jorux-skill3',
  'jorux-ult',
]);

function skillIconUrl(char: CharacterId, slot: SkillSlotKey): string | null {
  const key = `${char}-${slot}`;
  if (!AVAILABLE_SKILL_ICONS.has(key)) return null;
  return assetUrl(`skills/${key}.webp`);
}

function energyTooltipFor(char: CharacterId): string | undefined {
  if (char === 'ren') return 'Ignite stacks detonate with Dragon’s Breath';
  if (char === 'zeko') return 'Static detonates with Tempest Fang Overdrive';
  if (char === 'lumi') return 'Spirit Threads slow · Lattice and Weaver detonate them';
  if (char === 'theo') return 'Pebble marks demons · your next hit bites +12%';
  if (char === 'vexa') return 'Hexed demons take +15% damage · Eclipse detonates every Hex';
  if (char === 'hana') return 'Sakura spells pull waves, clear projectiles & heal the Lantern';
  if (char === 'jorux') return 'Dragon Ki stacks (max 5) — at full stacks, Azure Overdrive grants a barrier and empowers his next skill';
  return undefined;
}

/**
 * Desktop in-canvas HUD rendered inside .canvas-shell when !touchMode.
 * Fast-changing values (portrait animation, bars, score, objective, cooldown
 * sweeps) are written straight to the DOM in requestAnimationFrame via refs
 * and CSS variables so React does not re-render per frame.
 */
export function DesktopCanvasHUD({
  snapshot,
  assets,
  runtimeRef,
  paused,
  disabled,
  muted,
  keybindings = DEFAULT_KEYBINDINGS,
  onToggleMute,
  isFullscreen,
  canFullscreen,
  onToggleFullscreen,
  onPause,
  onRestoreFocus,
  survivalBestWave = 0,
}: DesktopCanvasHUDProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const portraitRef = useRef<HTMLCanvasElement>(null);
  const levelRef = useRef<HTMLSpanElement>(null);
  const hpTextRef = useRef<HTMLSpanElement>(null);
  const energyTextRef = useRef<HTMLSpanElement>(null);
  const energyGroupRef = useRef<HTMLDivElement>(null);
  const hpBarRef = useRef<HTMLDivElement>(null);
  const energyBarRef = useRef<HTMLDivElement>(null);
  const objectiveBarRef = useRef<HTMLDivElement>(null);
  const xpBarRef = useRef<HTMLDivElement>(null);
  const waveMapRef = useRef<HTMLDivElement>(null);
  const waveLabelRef = useRef<HTMLSpanElement>(null);
  const waveNodeRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const waveBossNodeRef = useRef<HTMLSpanElement | null>(null);
  const killsTextRef = useRef<HTMLElement>(null);
  const scoreTextRef = useRef<HTMLElement>(null);
  const coinsTextRef = useRef<HTMLElement>(null);
  const timerTextRef = useRef<HTMLElement>(null);
  const basicHintRef = useRef<HTMLElement>(null);
  const skillSlotRefs = useRef<Partial<Record<SkillId, HTMLButtonElement | null>>>({});
  const skillStatusRefs = useRef<Partial<Record<SkillId, HTMLElement | null>>>({});
  const ultSlotRef = useRef<HTMLButtonElement>(null);
  const ultStatusRef = useRef<HTMLElement>(null);
  const [failedIcons, setFailedIcons] = useState<Record<string, true>>({});

  const markIconFailed = (key: string) => {
    setFailedIcons((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
  };

  const renderSlotVisual = (slot: SkillSlotKey, glyph: string, keyLabel: string) => {
    const key = `${snapshot.char}-${slot}`;
    const src = !failedIcons[key] ? skillIconUrl(snapshot.char, slot) : null;
    return (
      <span className={`desktop-skill-frame${src ? ' has-icon' : ''}`}>
        <span className="desktop-skill-icon-clip">
          {src ? (
            <img
              className="desktop-skill-icon"
              src={src}
              alt=""
              draggable={false}
              onError={() => markIconFailed(key)}
            />
          ) : (
            <span className="desktop-skill-glyph" aria-hidden="true">{glyph}</span>
          )}
          <span className="desktop-skill-sweep" aria-hidden="true" />
        </span>
        <kbd className="desktop-skill-key">{keyLabel}</kbd>
      </span>
    );
  };

  const character = CHARACTERS[snapshot.char];
  const stage = stageContentFor(snapshot.stage);
  const skillIds = HERO_SKILL_IDS[snapshot.char];
  const ultimate = ultimateFor(snapshot.char);
  const ultimateName = ultimate.name.replace(' (Shadow Burst)', '');
  const energyLabel = energyLabelFor(snapshot.char);
  const ultimateEffect = ultimateEffectFor(snapshot.char);
  const basicName = BASIC_ATTACK_NAMES[snapshot.char];

  const diffCfg = DIFFICULTY_CONFIG[snapshot.difficulty ?? 'easy'];
  const waveTotal = Math.max(1, snapshot.totalWaves ?? wavePlanFor(snapshot.mode, snapshot.stage, snapshot.difficulty ?? 'easy').length);

  const hpPercent = percent(snapshot.hp, snapshot.maxHp);
  const energyPercent = percent(snapshot.energy, 100);
  const objectivePercent = percent(snapshot.kills, snapshot.goal);
  const xpPercent = percent(snapshot.xp, snapshot.nextXp);
  const ultReady = snapshot.energy >= 100;

  useEffect(() => {
    if (paused) return undefined;
    let frame = 0;
    let lastPortraitDraw = 0;
    const update = (timestamp: number) => {
      const state = runtimeRef.current?.state;
      const root = rootRef.current;
      if (state && root) {
        const hp = percent(state.player.hp, state.player.maxHp);
        const energy = percent(state.player.energy, 100);
        const goal = state.hardWaveMode
          ? totalPreBossKills(wavePlanFor(state.mode, stageForState(state), state.difficulty ?? 'normal'))
          : goalForState(state);
        const objective = percent(state.kills, goal);
        const xp = percent(state.player.xp, state.player.nextXp);
        const energyWhole = Math.floor(state.player.energy);
        const isUltReady = state.player.energy >= 100;

        // Live Wave -> Boss node map update (zero React re-renders)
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
        root.style.setProperty('--wave-pct', `${Math.max(0, Math.min(100, waveFrac * 100))}%`);
        if (waveMapRef.current) {
          waveMapRef.current.classList.toggle('is-boss', state.bossSpawned);
        }
        if (waveLabelRef.current) {
          if (state.bossSpawned) {
            waveLabelRef.current.textContent = 'BOSS ENCOUNTER';
          } else {
            const left = Math.max(0, wGoal - wKilled);
            waveLabelRef.current.textContent = left > 0 ? `WAVE ${wIdx + 1}/${totalW} · ${left} LEFT` : `WAVE ${wIdx + 1}/${totalW} CLEAR`;
          }
        }
        for (let i = 0; i < totalW; i += 1) {
          const node = waveNodeRefs.current[i];
          if (!node) continue;
          node.classList.toggle('is-done', state.bossSpawned || i < wIdx);
          node.classList.toggle('is-current', !state.bossSpawned && i === wIdx);
        }
        waveBossNodeRef.current?.classList.toggle('is-boss-active', state.bossSpawned);

        root.style.setProperty('--hp-pct', `${hp}%`);
        root.style.setProperty('--energy-pct', `${energy}%`);
        root.style.setProperty('--objective-pct', `${objective}%`);
        root.style.setProperty('--xp-pct', `${xp}%`);

        hpBarRef.current?.setAttribute('aria-valuenow', String(Math.max(0, Math.ceil(state.player.hp))));
        hpBarRef.current?.setAttribute('aria-valuemax', String(state.player.maxHp));
        energyBarRef.current?.setAttribute('aria-valuenow', String(energyWhole));
        objectiveBarRef.current?.setAttribute('aria-valuenow', String(Math.min(state.kills, goal)));
        objectiveBarRef.current?.setAttribute('aria-valuemax', String(goal));
        xpBarRef.current?.setAttribute('aria-valuenow', String(Math.floor(state.player.xp)));
        xpBarRef.current?.setAttribute('aria-valuemax', String(state.player.nextXp));
        if (xpBarRef.current) xpBarRef.current.title = `${state.player.xp} / ${state.player.nextXp} XP`;

        if (levelRef.current) levelRef.current.textContent = `Lv. ${state.player.level}`;
        if (hpTextRef.current) hpTextRef.current.textContent = `${Math.max(0, Math.ceil(state.player.hp))} / ${state.player.maxHp}`;
        if (energyTextRef.current) energyTextRef.current.textContent = `${energyWhole}%`;
        energyGroupRef.current?.classList.toggle('is-ready', isUltReady);
        if (killsTextRef.current) killsTextRef.current.textContent = `${Math.min(state.kills, goal)} / ${goal}`;
        if (scoreTextRef.current) scoreTextRef.current.textContent = state.score.toLocaleString();
        if (coinsTextRef.current) coinsTextRef.current.textContent = (state.runCoins ?? 0).toLocaleString();
        if (timerTextRef.current && state.mode === 'survival') {
          timerTextRef.current.textContent = formatRunClock(state.elapsed);
        }
        if (basicHintRef.current && state.char === 'zeko') {
          basicHintRef.current.textContent = basicHintFor(state.char, state.player.momentum);
        }

        for (const id of HERO_SKILL_IDS[state.char]) {
          const def = SKILL_DEFINITIONS[id];
          const cd = Math.max(0, skillCooldown(state, id));
          const cdPct = def.cooldown > 0 ? Math.min(100, (cd / def.cooldown) * 100) : 0;
          const btn = skillSlotRefs.current[id];
          const status = skillStatusRefs.current[id];
          if (btn) {
            btn.style.setProperty('--cd-pct', `${cdPct}%`);
            btn.classList.toggle('is-cooling', cd > 0);
            btn.classList.toggle('is-ready', cd <= 0);
          }
          if (status) status.textContent = cd > 0 ? `${cd.toFixed(1)}s` : 'Ready';
        }

        if (ultSlotRef.current) {
          ultSlotRef.current.style.setProperty('--cd-pct', `${isUltReady ? 0 : Math.max(0, 100 - energy)}%`);
          ultSlotRef.current.classList.toggle('is-ready', isUltReady);
          ultSlotRef.current.classList.toggle('is-cooling', !isUltReady);
        }
        if (ultStatusRef.current) {
          ultStatusRef.current.textContent = isUltReady ? 'Ready' : `${energyWhole}%`;
        }

        if (timestamp - lastPortraitDraw >= 100) {
          lastPortraitDraw = timestamp;
          const ctx = portraitRef.current?.getContext('2d');
          if (ctx) drawCharacterPreview(ctx, state.char, assets, timestamp, 'bust');
        }
      }
      frame = requestAnimationFrame(update);
    };
    frame = requestAnimationFrame(update);
    return () => cancelAnimationFrame(frame);
  }, [assets, paused, runtimeRef, snapshot.char]);

  const preserveCanvasFocus = (event: MouseEvent<HTMLButtonElement>, action: () => void) => {
    action();
    event.currentTarget.blur();
    onRestoreFocus();
  };

  // Fire combat buttons on pointerdown so laptop touchpad taps respond instantly
  // even with slight finger drift that would otherwise cancel a click event.
  const triggerSkillPointerDown = (event: PointerEvent<HTMLButtonElement>, action: GameAction) => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    event.preventDefault();
    dispatchAction(action);
    event.currentTarget.blur();
    onRestoreFocus();
  };

  const triggerSkillClick = (event: MouseEvent<HTMLButtonElement>, action: GameAction) => {
    // Only handle keyboard activation (Enter/Space) here to avoid double-firing.
    if (event.detail !== 0) return;
    preserveCanvasFocus(event, () => dispatchAction(action));
  };

  const dispatchAction = (action: GameAction) => {
    if (disabled || paused) return;
    runtimeRef.current?.dispatch(action);
  };

  const initialStyle = {
    '--hero': character.color,
    '--hp-pct': `${hpPercent}%`,
    '--energy-pct': `${energyPercent}%`,
    '--objective-pct': `${objectivePercent}%`,
    '--xp-pct': `${xpPercent}%`,
  } as CSSProperties;

  return (
    <div className="desktop-canvas-hud" ref={rootRef} style={initialStyle} aria-label="Battle status">
      <div className="desktop-hud-top">
        <div className="desktop-hero-card">
          <div className="desktop-portrait-wrap">
            <div className="desktop-portrait-ring">
              <canvas className="desktop-portrait" ref={portraitRef} width={96} height={96} aria-hidden="true" />
            </div>
            <span className="desktop-level-badge" ref={levelRef}>Lv. {snapshot.level}</span>
          </div>
          <div className="desktop-hero-bars">
            <div className="desktop-hero-row">
              <strong className="desktop-hero-name">{character.name} · <span>{character.className}</span></strong>
              <span className="desktop-hp-text" ref={hpTextRef}>{Math.max(0, Math.ceil(snapshot.hp))} / {snapshot.maxHp}</span>
            </div>
            <div
              className="desktop-bar hp-bar"
              ref={hpBarRef}
              role="progressbar"
              aria-label="Health"
              aria-valuemin={0}
              aria-valuemax={snapshot.maxHp}
              aria-valuenow={Math.max(0, Math.ceil(snapshot.hp))}
            >
              <i />
            </div>
            <div
              className={`desktop-energy-group${ultReady ? ' is-ready' : ''}`}
              ref={energyGroupRef}
              title={energyTooltipFor(snapshot.char)}
            >
              <div className="desktop-energy-meta">
                <span>{energyLabel}</span>
                <span className="desktop-energy-pct" ref={energyTextRef}>{Math.floor(snapshot.energy)}%</span>
              </div>
              <div
                className="desktop-bar energy-bar"
                ref={energyBarRef}
                role="progressbar"
                aria-label={energyLabel}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.floor(snapshot.energy)}
              >
                <i />
              </div>
            </div>
            <div
              className="desktop-bar xp-bar"
              ref={xpBarRef}
              role="progressbar"
              aria-label="Experience"
              aria-valuemin={0}
              aria-valuemax={snapshot.nextXp}
              aria-valuenow={Math.floor(snapshot.xp)}
              title={`${snapshot.xp} / ${snapshot.nextXp} XP`}
            >
              <i />
            </div>
          </div>
        </div>

        {/* Dojo/training and arena duels have no waves, boss or survival
            clock — the objective pill (WAVE readout + wave map) is not
            needed there. In arena it leaked in as a false SURVIVAL label. */}
        {snapshot.mode !== 'training' && snapshot.mode !== 'arena' && (
        <div className={`desktop-objective-pill${snapshot.mode === 'survival' ? ' is-survival' : ''}`}>
          <div className="desktop-stage-kicker">
            <span
              className="desktop-diff-badge"
              style={{ color: diffCfg.color, borderColor: `${diffCfg.color}80` }}
            >
              {diffCfg.label.toUpperCase()}
            </span>
            {snapshot.mode === 'story' ? (
              <>CHAPTER {snapshot.stage} · {stage.name}</>
            ) : (
              <>
                <span className="desktop-survival-tag">
                  {snapshot.mode === 'bossRush' ? 'BOSS RUSH' : snapshot.mode === 'abyss' ? 'ABYSS' : 'SURVIVAL'}
                </span>
                <span>
                  {snapshot.mode === 'abyss'
                    ? `WAVE ${snapshot.stage} / ${ABYSS_WAVE_COUNT}`
                    : snapshot.mode === 'bossRush'
                      ? `LORD ${snapshot.stage} / ${BOSS_RUSH_FIGHTS}`
                      : `WAVE ${snapshot.stage}`}
                </span>
                <span aria-hidden="true" style={{ opacity: 0.45 }}>·</span>
                <span className="desktop-survival-clock" ref={timerTextRef}>{formatRunClock(snapshot.elapsed)}</span>
                {snapshot.mode === 'survival' && survivalBestWave > 0 && (
                  <span className="desktop-survival-best">BEST W{survivalBestWave}</span>
                )}
              </>
            )}
          </div>
          <div className="desktop-wave-map" ref={waveMapRef} aria-label="Stage wave progress">
            <div className="desktop-wave-track">
              <div className="desktop-wave-fill" />
              {Array.from({ length: waveTotal }).map((_, i) => (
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
                title="Stage Boss"
                aria-hidden="true"
              >
                ☠
              </span>
            </div>
            <span className="desktop-wave-label" ref={waveLabelRef}>
              {snapshot.bossSpawned
                ? 'BOSS ENCOUNTER'
                : `WAVE ${(snapshot.waveIndex ?? 0) + 1}/${waveTotal} · ${Math.max(0, (snapshot.waveGoal ?? 1) - (snapshot.waveKills ?? 0))} LEFT`}
            </span>
          </div>
          <div className="desktop-objective-meta" style={{ display: 'none' }}>
            <strong ref={killsTextRef}>{Math.min(snapshot.kills, snapshot.goal)} / {snapshot.goal}</strong>
            <span>KILLS</span>
          </div>
          <div
            className="desktop-bar objective-bar"
            ref={objectiveBarRef}
            role="progressbar"
            aria-label="Stage objective"
            aria-valuemin={0}
            aria-valuemax={snapshot.goal}
            aria-valuenow={Math.min(snapshot.kills, snapshot.goal)}
            style={{ display: 'none' }}
          >
            <i />
          </div>
        </div>
        )}

        {/* gridColumn 3: when training hides the objective pill (column 2),
            auto-placement would otherwise slide the score box into the middle. */}
        <div className="desktop-score-box" style={{ gridColumn: '3' }}>
          <div className="desktop-score-readout">
            <span>SCORE</span>
            <strong ref={scoreTextRef}>{snapshot.score.toLocaleString()}</strong>
          </div>
          {snapshot.mode !== 'training' && snapshot.mode !== 'arena' && (
            <div className="desktop-score-readout desktop-coin-readout" title="Sakura Mon Coins collected this run">
              <span className="ui-currency-inline">
                <CurrencyIcon kind="coin" size={12} />
                COINS
              </span>
              <strong ref={coinsTextRef} style={{ color: '#f6d58a' }}>{(snapshot.runCoins ?? 0).toLocaleString()}</strong>
            </div>
          )}
          <button
            className="desktop-hud-btn hud-interactive"
            type="button"
            data-role="sound-btn"
            aria-label={muted ? 'Unmute sound' : 'Mute sound'}
            title={muted ? 'Sound off' : 'Sound on'}
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => preserveCanvasFocus(e, onToggleMute)}
          >
            {muted ? '🔇' : '🔊'}
          </button>
          {canFullscreen && (
            <button
              className="desktop-hud-btn desktop-fullscreen-btn hud-interactive"
              type="button"
              data-role="fullscreen-btn"
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
              onMouseDown={(e) => e.preventDefault()}
              onClick={(e) => preserveCanvasFocus(e, onToggleFullscreen)}
            >
              {isFullscreen ? '✕' : '⛶'}
            </button>
          )}
          <button
            className="desktop-hud-btn desktop-pause-btn hud-interactive"
            type="button"
            data-role="pause-btn"
            aria-label={paused ? 'Resume game' : 'Pause game'}
            title={paused ? 'Resume' : 'Pause'}
            disabled={disabled}
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => preserveCanvasFocus(e, onPause)}
          >
            {paused ? '▶' : '❚❚'}
          </button>
        </div>
      </div>

      <div className="desktop-skill-dock" aria-label={`${character.name} skill controls`}>
        <button
          className="desktop-skill-slot is-ready hud-interactive"
          type="button"
          data-skill="basic"
          onPointerDown={(e) => triggerSkillPointerDown(e, 'slash')}
          onClick={(e) => triggerSkillClick(e, 'slash')}
        >
          {renderSlotVisual('basic', '⚔', formatKeyLabel(keybindings.slash))}
          <span className="desktop-skill-meta">
            <span className="desktop-skill-name">{basicName}</span>
            <small className="desktop-skill-status" ref={basicHintRef}>{basicHintFor(snapshot.char, snapshot.momentum)}</small>
          </span>
        </button>

        {skillIds.map((id, index) => {
          const def = SKILL_DEFINITIONS[id];
          const cd = Math.max(0, snapshot.skillCooldowns[id]);
          const cdPct = def.cooldown > 0 ? Math.min(100, (cd / def.cooldown) * 100) : 0;
          const slotKey: SkillSlotKey = index === 0 ? 'skill1' : index === 1 ? 'skill2' : 'skill3';
          const boundKey = formatKeyLabel(index === 0 ? keybindings.skill1 : index === 1 ? keybindings.skill2 : keybindings.skill3);
          const glyph = index === 0 ? '◈' : index === 1 ? '◆' : '✦';
          return (
            <button
              key={id}
              ref={(node) => { skillSlotRefs.current[id] = node; }}
              className={`desktop-skill-slot hud-interactive${cd > 0 ? ' is-cooling' : ' is-ready'}`}
              style={{ '--cd-pct': `${cdPct}%` } as CSSProperties}
              type="button"
              data-skill={id}
              onPointerDown={(e) => triggerSkillPointerDown(e, id)}
              onClick={(e) => triggerSkillClick(e, id)}
            >
              {renderSlotVisual(slotKey, glyph, boundKey)}
              <span className="desktop-skill-meta">
                <span className="desktop-skill-name">{def.name}</span>
                <small
                  className="desktop-skill-status"
                  ref={(node) => { skillStatusRefs.current[id] = node; }}
                >
                  {cd > 0 ? `${cd.toFixed(1)}s` : 'Ready'}
                </small>
              </span>
            </button>
          );
        })}

        <button
          ref={ultSlotRef}
          className={`desktop-skill-slot is-ult hud-interactive${ultReady ? ' is-ready' : ' is-cooling'}`}
          style={{ '--cd-pct': `${ultReady ? 0 : Math.max(0, 100 - energyPercent)}%` } as CSSProperties}
          type="button"
          data-skill={ultimateEffect}
          onPointerDown={(e) => triggerSkillPointerDown(e, 'ultimate')}
          onClick={(e) => triggerSkillClick(e, 'ultimate')}
        >
          {renderSlotVisual('ult', '★', formatKeyLabel(keybindings.ultimate))}
          <span className="desktop-skill-meta">
            <span className="desktop-skill-name">{ultimateName}</span>
            <small className="desktop-skill-status" ref={ultStatusRef}>
              {ultReady ? 'Ready' : `${Math.floor(snapshot.energy)}%`}
            </small>
          </span>
        </button>
      </div>
    </div>
  );
}
