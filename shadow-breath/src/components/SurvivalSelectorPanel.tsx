import { type CSSProperties } from 'react';
import { assetUrl, type AssetLibrary } from '../game/assets';
import {
  SURVIVAL_ARENA_BLURBS,
  SURVIVAL_ARENA_NAMES,
  backdropForStage,
  stageRewardScale,
  survivalArenaBlurbFor,
  survivalArenaNameFor,
  survivalStartWaveForArena,
} from '../game/config';
import { DIFFICULTY_CONFIG, type DifficultyId } from '../game/difficulty';
import { stageDecodeEntries } from './StageLoadingScreen';
import {
  MAX_DISPLAY_MS,
  MIN_DISPLAY_MS,
  entryDecoderLine,
  entryLoadCanEnter,
  entryLoadProgress,
  entryMeterLabel,
  useEntryLoader,
  type EntryCopy,
} from './entryLoader';

// The timings and the gate live in `entryLoader` now, because Boss Rush enters
// through its own panel too and the two must not drift. Re-exported here so the
// Survival contract keeps its own name at the call site.
export { MAX_DISPLAY_MS, MIN_DISPLAY_MS };
export { AUTO_ENTER_MS } from './entryLoader';

/** Survival's own words for the shared mechanism. */
const SURVIVAL_COPY: EntryCopy = {
  preparing: 'Preparing the arena',
  loading: 'Loading Survival Mode…',
  readyWord: 'Arena',
  idleText: 'Reading arena files…',
};

// Aliases, not wrappers: the same function object, so "one gate" is literal.
export const survivalLoadCanEnter = entryLoadCanEnter;
export const survivalLoadProgress = entryLoadProgress;

export function survivalMeterLabel(canEnter: boolean): string {
  return entryMeterLabel(canEnter, SURVIVAL_COPY);
}

export function survivalDecoderLine(args: {
  canEnter: boolean;
  revealed: number;
  total: number;
  file?: string;
  activeFile?: string | null;
}): string {
  return entryDecoderLine({ ...args, readyWord: SURVIVAL_COPY.readyWord, idleText: SURVIVAL_COPY.idleText });
}

/** Kept for the order the constants are asserted in, and for callers that want
 *  the Survival wording rather than the mechanism. */
export const SURVIVAL_ENTRY_COPY = SURVIVAL_COPY;

interface SurvivalSelectorPanelProps {
  difficulty: DifficultyId;
  /** Arena the run will enter at (arena n = wave n). */
  selectedWave: number;
  /** Deepest wave this save has reached, for the rail's progress mark. */
  bestWave?: number;
  assets: AssetLibrary;
  onSelectWave: (wave: number) => void;
  onStartWave: (wave: number) => void;
  onBackToHunter: () => void;
}

/** The six arenas, in the order the endless mode cycles them. */
const ARENAS = SURVIVAL_ARENA_NAMES.map((_, index) => index + 1);

function pad2(value: number): string {
  return String(Math.max(1, Math.floor(value))).padStart(2, '0');
}

/**
 * Survival's "chapter select" — and, since there is only one screen's worth of
 * space for it, its loading screen too.
 *
 * Choosing an arena and loading the arena are the same moment: press the CTA and
 * this panel becomes the loader. The CTA *is* the meter (an accent fill growing
 * inside the pill), and the line under it is the decoder, reporting the file the
 * asset library is actually resolving. Nothing here is decorative — the same
 * `ensureDecoded` promise that lights the pill is what allows the run to start.
 */
export function SurvivalSelectorPanel({
  difficulty,
  selectedWave,
  bestWave = 0,
  assets,
  onSelectWave,
  onStartWave,
  onBackToHunter,
}: SurvivalSelectorPanelProps) {
  const diffCfg = DIFFICULTY_CONFIG[difficulty];
  const startWave = survivalStartWaveForArena(selectedWave);
  const rewardMul = stageRewardScale('survival', startWave);
  // Enemy HP uses the same curve as the reward scale, so one number explains both.
  const hpMul = rewardMul;

  const entries = stageDecodeEntries(startWave, 'survival');
  const loader = useEntryLoader({
    assets,
    entries,
    onEnter: () => onStartWave(startWave),
  });
  const { loading, canEnter, progress } = loader;

  const readout = entryDecoderLine({
    canEnter,
    revealed: loader.revealed,
    total: loader.total,
    file: loader.file,
    activeFile: loader.activeFile,
    readyWord: SURVIVAL_COPY.readyWord,
    idleText: SURVIVAL_COPY.idleText,
  });

  const reachedIndex = bestWave > 0 ? Math.min(ARENAS.length, ((bestWave - 1) % 6) + 1) : 0;
  const cycles = bestWave > 6 ? Math.floor((bestWave - 1) / 6) : 0;
  const arenaName = survivalArenaNameFor(startWave);

  return (
    <div
      className={`stage-selector-panel spotlight-dossier-stage sv-ladder-panel${loading ? ' is-loading' : ''}`}
      role="region"
      aria-label="Survival arena selector"
      style={{ '--sv-fill': `${progress}%` } as CSSProperties}
    >
      <div className="stage-selector-kicker-row">
        <div className="spotlight-kicker stage-kicker">
          Endless Survival · {bestWave > 0 ? `Best Wave ${pad2(bestWave)}` : 'No run yet'}
          {cycles > 0 ? ` · ${cycles} cycle${cycles === 1 ? '' : 's'}` : ''}
        </div>
        <button
          type="button"
          className="stage-back-link"
          data-sfx="toggle"
          onClick={() => (loading ? loader.cancel() : onBackToHunter())}
        >
          {loading ? '← Cancel' : '← Hunter'}
        </button>
      </div>

      <div className="spotlight-title-group stage-title-group" key={`sv-head-${startWave}`}>
        <h1 className="stage-hero-title">{arenaName}</h1>
        <div className="stage-hero-subtitle">
          Starts at Wave {pad2(startWave)} · demons ×{hpMul.toFixed(2)} HP · bosses ×{hpMul.toFixed(2)}
        </div>
      </div>

      <p className="sv-ladder-blurb">{survivalArenaBlurbFor(startWave)}</p>

      {/* The ladder itself: one backdrop sliver per arena, wave numeral over it.
          Visible (but inert) while loading, so the choice stays legible. */}
      <div className="sv-ladder" role="listbox" aria-label="Arena entry point" aria-busy={loading}>
        {ARENAS.map((arena) => {
          const wave = survivalStartWaveForArena(arena);
          const name = survivalArenaNameFor(wave);
          const tileBackdrop = backdropForStage(wave, 'survival');
          const isSelected = startWave === wave;
          const isReached = reachedIndex > 0 && arena <= reachedIndex;
          return (
            <button
              key={arena}
              type="button"
              role="option"
              aria-selected={isSelected}
              disabled={loading}
              data-wave={wave}
              data-sfx="toggle"
              title={`${name} — starts at wave ${wave}`}
              className={`sv-ladder-tile${isSelected ? ' is-selected' : ''}${isReached ? ' is-reached' : ''}`}
              style={{
                backgroundImage: `linear-gradient(180deg, rgba(4,6,12,0.18), rgba(4,6,12,0.88)), url("${assetUrl(tileBackdrop.file)}")`,
                '--tile-accent': diffCfg.color,
              } as CSSProperties}
              onClick={() => onSelectWave(wave)}
              onDoubleClick={() => {
                if (!loading) loader.start();
              }}
            >
              <span className="sv-ladder-wave">{pad2(wave)}</span>
              <span className="sv-ladder-copy">
                <span className="sv-ladder-name">{name}</span>
                <span className="sv-ladder-line">{SURVIVAL_ARENA_BLURBS[(wave - 1) % SURVIVAL_ARENA_BLURBS.length]}</span>
              </span>
            </button>
          );
        })}

        {/* The tail: the ladder does not end at six, it loops. */}
        <div className="sv-ladder-endless" aria-hidden="true">
          <span className="sv-ladder-infinity">∞</span>
          <span className="sv-ladder-endless-copy">Then back to 01, harder</span>
        </div>
      </div>

      <div className="sv-cta">
        {loading ? (
          <button
            type="button"
            className={`sv-pill is-meter${canEnter ? ' is-ready' : ''}`}
            // While loading the pill reports progress; once the gate opens it is
            // the button that starts the run.
            role={canEnter ? undefined : 'progressbar'}
            aria-valuenow={canEnter ? undefined : progress}
            aria-valuemin={canEnter ? undefined : 0}
            aria-valuemax={canEnter ? undefined : 100}
            aria-label={canEnter ? 'Enter the arena' : 'Preparing the arena'}
            disabled={!canEnter}
            onClick={loader.enter}
          >
            <span className="sv-pill-fill" aria-hidden="true" />
            <span className="sv-pill-label">{survivalMeterLabel(canEnter)}</span>
          </button>
        ) : (
          <button type="button" className="sv-pill" data-sfx="custom" onClick={loader.start}>
            Enter at Wave {pad2(startWave)} →
          </button>
        )}
        <p className="sv-cta-sub" aria-live="polite">
          {loading
            ? readout
            : `Double-click an arena to start · entry runs are logged but never set records · rewards ×${rewardMul.toFixed(2)}`}
        </p>
      </div>
    </div>
  );
}
