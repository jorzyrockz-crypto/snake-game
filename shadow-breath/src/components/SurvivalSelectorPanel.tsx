import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { assetUrl, type AssetLibrary } from '../game/assets';
import {
  CHARACTERS,
  SURVIVAL_ARENA_BLURBS,
  SURVIVAL_ARENA_NAMES,
  backdropForStage,
  stageRewardScale,
  survivalArenaBlurbFor,
  survivalArenaNameFor,
  survivalStartWaveForArena,
} from '../game/config';
import { DIFFICULTY_CONFIG, type DifficultyId } from '../game/difficulty';
import type { CharacterId } from '../game/types';
import { HunterCanvas, stageDecodeEntries } from './StageLoadingScreen';

/** Same hold and ceiling the entrance screen used: the menu now owns loading, so
 *  the timing contract has to come with it. */
export const MIN_DISPLAY_MS = 1800;
export const MAX_DISPLAY_MS = 30_000;
export const AUTO_ENTER_MS = 650;
/** Filenames are revealed one at a time, at this pace. */
const FILE_REVEAL_MS = 140;

interface SurvivalSelectorPanelProps {
  difficulty: DifficultyId;
  /** Arena the run will enter at (arena n = wave n). */
  selectedWave: number;
  /** Deepest wave this save has reached, for the rail's progress mark. */
  bestWave?: number;
  char: CharacterId;
  assets: AssetLibrary;
  onSelectWave: (wave: number) => void;
  onStartWave: (wave: number) => void;
  onBackToHunter: () => void;
}

/** The six arenas, in the order the endless mode cycles them. */
const ARENAS = SURVIVAL_ARENA_NAMES.map((_, index) => index + 1);

/**
 * The gate, kept pure so it can be asserted without a DOM: the panel may only
 * hand off to the arena once this wave's art has decoded AND the panel has been
 * on screen long enough to read.
 */
export function survivalLoadCanEnter(ready: boolean, elapsedMs: number): boolean {
  return ready && elapsedMs >= MIN_DISPLAY_MS;
}

/** The pill's fill. Capped below 100 until the gate opens, so it cannot claim
 *  readiness the decode has not delivered. */
export function survivalLoadProgress(canEnter: boolean, decoded: number): number {
  return canEnter ? 100 : Math.min(96, Math.round(decoded * 100));
}

/**
 * The decoder line under the pill: which file is being resolved, and how far in
 * we are. Pure, because this is the one string that must never lie about what
 * the game is doing.
 */
export function survivalDecoderLine(args: {
  canEnter: boolean;
  revealed: number;
  total: number;
  file?: string;
  activeFile?: string | null;
}): string {
  if (args.canEnter) return `Arena ready · ${args.total}/${args.total}`;
  if (args.file) return `Decoding ${args.file} · ${Math.min(args.revealed, args.total)}/${args.total}`;
  if (args.activeFile) return `Decoding ${args.activeFile}…`;
  return 'Reading arena files…';
}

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
  char,
  assets,
  onSelectWave,
  onStartWave,
  onBackToHunter,
}: SurvivalSelectorPanelProps) {
  const diffCfg = DIFFICULTY_CONFIG[difficulty];
  const hunter = CHARACTERS[char];
  const startWave = survivalStartWaveForArena(selectedWave);
  const rewardMul = stageRewardScale('survival', startWave);
  // Enemy HP uses the same curve as the reward scale, so one number explains both.
  const hpMul = rewardMul;

  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);
  const [decoded, setDecoded] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [shownFiles, setShownFiles] = useState<string[]>([]);
  const [activeFile, setActiveFile] = useState<string | null>(null);

  const startRef = useRef(0);
  const enteredRef = useRef(false);
  const seenRef = useRef<Set<string>>(new Set());

  const entries = stageDecodeEntries(startWave, 'survival');
  const total = new Set(entries.map((entry) => entry.key)).size;

  const enter = useCallback(() => {
    if (enteredRef.current) return;
    enteredRef.current = true;
    onStartWave(startWave);
  }, [onStartWave, startWave]);

  const cancel = useCallback(() => {
    setLoading(false);
    setReady(false);
    setDecoded(0);
    setElapsed(0);
    setShownFiles([]);
    setActiveFile(null);
    enteredRef.current = false;
  }, []);

  // The gate: decode this wave's art, hold the panel long enough to read it, then
  // start. This used to live in BattleScreen's entrance screen; the panel is the
  // loading screen now, so the promise and its timings come with it.
  useEffect(() => {
    if (!loading) return;
    let cancelled = false;
    startRef.current = Date.now();
    enteredRef.current = false;
    seenRef.current = new Set();
    setReady(false);
    setDecoded(0);
    setElapsed(0);
    setShownFiles([]);
    setActiveFile(null);

    void assets
      .ensureDecoded(
        entries,
        (value) => {
          if (!cancelled) setDecoded(value);
        },
        (key, file, status) => {
          if (cancelled) return;
          if (status === 'loading') {
            setActiveFile(file);
            return;
          }
          if (seenRef.current.has(key)) return;
          seenRef.current.add(key);
          setShownFiles((prev) => [...prev, file]);
        },
      )
      .then(() => {
        if (!cancelled) setReady(true);
      });

    const tick = window.setInterval(() => setElapsed(Date.now() - startRef.current), 90);
    // Never strand the player on the menu: the same 30s ceiling the entrance had.
    const ceiling = window.setTimeout(() => {
      if (!cancelled) enter();
    }, MAX_DISPLAY_MS);
    return () => {
      cancelled = true;
      window.clearInterval(tick);
      window.clearTimeout(ceiling);
    };
    // `entries` is derived from startWave, which cannot change while loading.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, startWave, assets, enter]);

  // Reveal settled files one at a time: on a warm cache they all land in the same
  // frame, and a decoder that does not tick is not a decoder.
  const [revealed, setRevealed] = useState(0);
  useEffect(() => {
    if (revealed >= shownFiles.length) return;
    const timer = window.setTimeout(() => setRevealed((count) => count + 1), FILE_REVEAL_MS);
    return () => window.clearTimeout(timer);
  }, [shownFiles.length, revealed]);
  useEffect(() => {
    setRevealed(0);
  }, [loading]);

  const canEnter = survivalLoadCanEnter(ready, elapsed);
  const progress = survivalLoadProgress(canEnter, decoded);

  useEffect(() => {
    if (!loading || !canEnter) return;
    const timer = window.setTimeout(enter, AUTO_ENTER_MS);
    return () => window.clearTimeout(timer);
  }, [loading, canEnter, enter]);

  // Escape backs out of loading without starting; the menu's own handler (which
  // closes the panel) must not also fire.
  useEffect(() => {
    if (!loading) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      cancel();
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [loading, cancel]);

  const shownFile = revealed > 0 ? shownFiles[revealed - 1] : undefined;
  const readout = survivalDecoderLine({ canEnter, revealed, total, file: shownFile, activeFile });

  const reachedIndex = bestWave > 0 ? Math.min(ARENAS.length, ((bestWave - 1) % 6) + 1) : 0;
  const cycles = bestWave > 6 ? Math.floor((bestWave - 1) / 6) : 0;
  const arenaName = survivalArenaNameFor(startWave);
  const backdrop = backdropForStage(startWave, 'survival');

  return (
    <div
      className={`stage-selector-panel spotlight-dossier-stage sv-ladder-panel${loading ? ' is-loading' : ''}`}
      role="region"
      aria-label="Survival arena selector"
      style={{ '--sv-fill': `${progress}%` } as CSSProperties}
    >
      {loading && (
        <div
          className="sv-load-wash"
          aria-hidden="true"
          style={{ backgroundImage: `url("${assetUrl(backdrop.file)}")` }}
        />
      )}

      <div className="stage-selector-kicker-row">
        <div className="spotlight-kicker stage-kicker">
          Endless Survival · {bestWave > 0 ? `Best Wave ${pad2(bestWave)}` : 'No run yet'}
          {cycles > 0 ? ` · ${cycles} cycle${cycles === 1 ? '' : 's'}` : ''}
        </div>
        <button
          type="button"
          className="stage-back-link"
          data-sfx="toggle"
          onClick={() => (loading ? cancel() : onBackToHunter())}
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

      {/* The hunter you are bringing, in the stance he is bringing. */}
      {loading && (
        <div className="sv-load-hero">
          <HunterCanvas char={char} assets={assets} pose="battle" />
          <span className="sv-load-hero-name">{hunter.name}</span>
        </div>
      )}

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
                if (!loading) setLoading(true);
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
            onClick={enter}
          >
            <span className="sv-pill-fill" aria-hidden="true" />
            <span className="sv-pill-label">{canEnter ? 'Enter the hunt →' : 'Preparing the arena'}</span>
          </button>
        ) : (
          <button type="button" className="sv-pill" data-sfx="custom" onClick={() => setLoading(true)}>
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
