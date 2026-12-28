import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import type { AudioManager } from '../audio';
import { assetUrl, type AssetLibrary } from '../game/assets';
import { CHARACTERS, backdropForStage, survivalArenaNameFor } from '../game/config';
import { DIFFICULTY_CONFIG, type DifficultyId } from '../game/difficulty';
import type { AmbientParticlesMode } from '../game/graphicsSettings';
import type { CharacterId } from '../game/types';
import { HunterCanvas, stageDecodeEntries } from './StageLoadingScreen';
import { TitleBackdropParticles } from './TitleBackdropParticles';

/** Same hold and ceiling as the story/boss-rush loading card — Survival is a
 *  different screen, not a different promise about when the fight is safe. */
const MIN_DISPLAY_MS = 1500;
const MAX_DISPLAY_MS = 30_000;
const AUTO_ENTER_MS = 720;

export interface SurvivalEntryScreenProps {
  wave: number;
  char: CharacterId;
  difficulty: DifficultyId;
  assets: AssetLibrary;
  audio?: AudioManager;
  ambientParticles?: AmbientParticlesMode;
  onEnter: () => void;
  onCancel?: () => void;
}

/**
 * The one timing rule that matters: never drop the player into the arena before
 * the wave's art has actually decoded, and never before the card has been on
 * screen long enough to read. Kept pure so it can be asserted without a DOM.
 */
export function survivalEntryCanEnter(ready: boolean, elapsedMs: number): boolean {
  return ready && elapsedMs >= MIN_DISPLAY_MS;
}

/**
 * Survival's own entrance. The story loading card is editorial: chapter name,
 * a boss portrait, that chapter's tips. Survival has none of those things - it
 * has an arena, a wave count that never ends, and the hunter you brought.
 *
 * Beats (see styles/survival-entry.css):
 *   Drop   0.0-0.6s  arena backdrop lands, letterbox snaps in, SURVIVAL stamps
 *   Arena  0.6-1.4s  arena name over a ghost wave numeral
 *   Hunter 1.4-2.0s  hero portrait steps in
 *   Ready           decode gate opens, progress line fills, auto-enter
 */
export function SurvivalEntryScreen({
  wave,
  char,
  difficulty,
  assets,
  audio,
  ambientParticles = 'full',
  onEnter,
  onCancel,
}: SurvivalEntryScreenProps) {
  const hunter = CHARACTERS[char];
  const backdrop = backdropForStage(wave, 'survival');
  const arenaName = survivalArenaNameFor(wave);
  const diffCfg = DIFFICULTY_CONFIG[difficulty];
  const entries = stageDecodeEntries(wave, 'survival');

  const enteredRef = useRef(false);
  const canEnterRef = useRef(false);
  const startRef = useRef(Date.now());
  const [ready, setReady] = useState(false);
  const [decoded, setDecoded] = useState(0);
  const [elapsed, setElapsed] = useState(0);

  const enter = useCallback(() => {
    if (enteredRef.current) return;
    enteredRef.current = true;
    audio?.playStageEnter();
    onEnter();
  }, [audio, onEnter]);

  // Real decode gate: the same weighted entries the story card uses, so a cold
  // phone cache still resolves the arena, boss atlas and this wave's demons
  // before the player is dropped in.
  useEffect(() => {
    let cancelled = false;
    void assets.ensureDecoded(entries, (value) => {
      if (!cancelled) setDecoded(value);
    }).then(() => {
      if (cancelled) return;
      setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [assets, entries]);

  useEffect(() => {
    const tick = window.setInterval(() => setElapsed(Date.now() - startRef.current), 90);
    return () => window.clearInterval(tick);
  }, []);

  const canEnter = survivalEntryCanEnter(ready, elapsed);
  canEnterRef.current = canEnter;

  useEffect(() => {
    if (!canEnter) return;
    const timer = window.setTimeout(enter, AUTO_ENTER_MS);
    return () => window.clearTimeout(timer);
  }, [canEnter, enter]);

  useEffect(() => {
    const timer = window.setTimeout(enter, MAX_DISPLAY_MS);
    return () => window.clearTimeout(timer);
  }, [enter]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onCancel?.();
        return;
      }
      if (event.key === 'Enter' && canEnterRef.current) {
        event.preventDefault();
        event.stopPropagation();
        enter();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [enter, onCancel]);

  const progress = canEnter ? 100 : Math.min(92, Math.round(decoded * 100));
  const waveLabel = String(Math.max(1, Math.floor(wave))).padStart(2, '0');

  return (
    <div
      className="survival-entry"
      role="dialog"
      aria-label={`${arenaName} survival entrance`}
      style={{ '--sv-accent': diffCfg.color } as CSSProperties}
      onClick={() => {
        if (canEnterRef.current) enter();
      }}
    >
      <div
        className="sv-bg"
        style={{ backgroundImage: `url("${assetUrl(backdrop.file)}")` }}
        aria-hidden="true"
      />
      <div className="sv-veil" aria-hidden="true" />
      <div className="sv-bar sv-bar-top" aria-hidden="true" />
      <div className="sv-bar sv-bar-bottom" aria-hidden="true" />
      <TitleBackdropParticles mode={ambientParticles} />

      <div className="sv-inner">
        <header className="sv-head">
          <div className="sv-kicker">
            <span className="sv-kicker-word">Survival</span>
            <span className="sv-kicker-dot" aria-hidden="true">·</span>
            <span style={{ color: diffCfg.color }}>{diffCfg.label}</span>
          </div>
          <div className="sv-arena">
            <span className="sv-wave-numeral" aria-hidden="true">{waveLabel}</span>
            <h1 className="sv-arena-name">{arenaName}</h1>
            <div className="sv-wave-line">Wave {waveLabel}</div>
          </div>
        </header>

        <div className="sv-hunter">
          <figure className="sv-figure">
            <HunterCanvas char={char} assets={assets} />
            <figcaption>
              <div className="sv-name">{hunter.name}</div>
              <div className="sv-sub">{hunter.className}</div>
            </figcaption>
          </figure>
        </div>

        <footer className="sv-foot">
          <div className="sv-progress" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Preparing the arena">
            <i style={{ width: `${progress}%` }} />
          </div>
          <div className="sv-status" aria-live="polite">
            {canEnter ? 'Ready — entering the arena' : `Preparing the arena · ${progress}%`}
          </div>
        </footer>
      </div>
    </div>
  );
}
