import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import type { AudioManager } from '../audio';
import { assetUrl, type AssetLibrary } from '../game/assets';
import { CHARACTERS, backdropForStage, survivalArenaBlurbFor, survivalArenaNameFor } from '../game/config';
import { DIFFICULTY_CONFIG, type DifficultyId } from '../game/difficulty';
import type { AmbientParticlesMode } from '../game/graphicsSettings';
import type { CharacterId } from '../game/types';
import { HunterCanvas, stageDecodeEntries } from './StageLoadingScreen';
import { TitleBackdropParticles } from './TitleBackdropParticles';

/** Same hold and ceiling as the story/boss-rush loading card — Survival is a
 *  different screen, not a different promise about when the fight is safe. */
export const MIN_DISPLAY_MS = 1800;
const MAX_DISPLAY_MS = 30_000;
const AUTO_ENTER_MS = 650;
/** Filenames are revealed one at a time, at this pace, like the story card. */
const FILE_REVEAL_MS = 140;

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
 * Camera distance for the entrance, 0 (wide) -> 1 (on the hero).
 *
 * Two inputs on purpose. Real decode progress drives it when the cache is cold,
 * and a hold-paced ramp drives it when the cache is warm, so a fully cached load
 * still gets the push-in instead of snapping straight to the portrait. Whichever
 * finishes last is what lands the camera; it never runs backwards and never
 * exceeds 1.
 */
export function survivalDolly(decoded: number, elapsedMs: number): number {
  const holdRamp = Math.min(1, Math.max(0, (elapsedMs - 250) / (MIN_DISPLAY_MS - 350)));
  const target = Math.max(Math.min(1, Math.max(0, decoded)), holdRamp);
  return Math.min(1, Math.max(0, target));
}

/**
 * Survival's own entrance. The story card is editorial — a chapter name, a boss
 * portrait, that chapter's tips. Survival has an arena, a wave count that never
 * ends, and the hunter you brought.
 *
 * Structure: a scene (title, blurb, hero) that the camera pushes into, and a
 * decode readout pinned outside that transform so it stays legible at every
 * zoom. The readout is not decoration: it is the same gate that decides when
 * `onEnter` may fire.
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
  const blurb = survivalArenaBlurbFor(wave);
  const diffCfg = DIFFICULTY_CONFIG[difficulty];
  const entries = stageDecodeEntries(wave, 'survival');

  const enteredRef = useRef(false);
  const canEnterRef = useRef(false);
  const startRef = useRef(Date.now());
  const seenRef = useRef<Set<string>>(new Set());
  const [ready, setReady] = useState(false);
  const [decoded, setDecoded] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [files, setFiles] = useState<string[]>([]);
  const [shown, setShown] = useState(0);
  const [activeFile, setActiveFile] = useState<string | null>(null);

  const enter = useCallback(() => {
    if (enteredRef.current) return;
    enteredRef.current = true;
    audio?.playStageEnter();
    onEnter();
  }, [audio, onEnter]);

  // Real decode gate: the same weighted entries the story card uses, so a cold
  // phone cache still resolves the arena, boss atlas and this wave's demons
  // before the player is dropped in. Every number on screen comes from here.
  useEffect(() => {
    let cancelled = false;
    seenRef.current = new Set();
    setFiles([]);
    setShown(0);
    setActiveFile(null);
    void assets.ensureDecoded(entries, (value) => {
      if (!cancelled) setDecoded(value);
    }, (key, file, status) => {
      if (cancelled) return;
      if (status === 'loading') {
        setActiveFile(file);
        return;
      }
      if (seenRef.current.has(key)) return;
      seenRef.current.add(key);
      setFiles((prev) => [...prev, file]);
    }).then(() => {
      if (!cancelled) setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [assets, entries]);

  // Reveal settled files one at a time: on a warm cache everything lands in the
  // same frame, and a readout that appears all at once is not a readout.
  useEffect(() => {
    if (shown >= files.length) return;
    const timer = window.setTimeout(() => setShown((count) => count + 1), FILE_REVEAL_MS);
    return () => window.clearTimeout(timer);
  }, [files.length, shown]);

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

  const dolly = survivalDolly(decoded, elapsed);
  const total = new Set(entries.map((entry) => entry.key)).size;
  const shownFile = shown > 0 ? files[shown - 1] : undefined;
  const readout = canEnter
    ? 'Arena ready — entering'
    : shownFile
      ? `${shownFile} · ${Math.min(shown, total)}/${total}`
      : activeFile
        ? `Reading ${activeFile}…`
        : 'Reading arena files…';
  const progress = canEnter ? 100 : Math.min(96, Math.round(decoded * 100));
  const showReadout = Boolean(activeFile || files.length || ready);
  const waveLabel = String(Math.max(1, Math.floor(wave))).padStart(2, '0');

  return (
    <div
      className="survival-entry"
      role="dialog"
      aria-label={`${arenaName} survival entrance`}
      style={{ '--sv-accent': diffCfg.color, '--sv-dolly': dolly } as CSSProperties}
      onClick={() => {
        if (canEnterRef.current) enter();
      }}
    >
      <div className="sv-scene" aria-hidden="false">
        <div
          className="sv-bg"
          style={{ backgroundImage: `url("${assetUrl(backdrop.file)}")` }}
          aria-hidden="true"
        />
        <div className="sv-veil" aria-hidden="true" />
        <div className="sv-bar sv-bar-top" aria-hidden="true" />
        <div className="sv-bar sv-bar-bottom" aria-hidden="true" />

        <div className="sv-plate">
          <header className="sv-head">
            <div className="sv-kicker">
              <span className="sv-kicker-word">Survival</span>
              <span className="sv-kicker-dot" aria-hidden="true">·</span>
              <span style={{ color: diffCfg.color }}>{diffCfg.label}</span>
            </div>
            <h1 className="sv-arena-name">{arenaName}</h1>
            <p className="sv-blurb">{blurb}</p>
            <div className="sv-wave-line">Wave {waveLabel}</div>
          </header>

          <figure className="sv-figure">
            {/* He is walking into an arena, not posing for a menu: battle stance
                from the first frame, so there is no pose pop mid-push-in. */}
            <HunterCanvas char={char} assets={assets} pose="battle" />
            <figcaption>
              <div className="sv-name">{hunter.name}</div>
              <div className="sv-sub">{hunter.className}</div>
            </figcaption>
          </figure>
        </div>
      </div>

      <TitleBackdropParticles mode={ambientParticles} />

      {/* Pinned outside .sv-scene: the readout must stay legible while the
          camera pushes in, and it is the same gate that opens the door. */}
      <footer className="sv-foot">
        <div className="sv-readout" aria-live="polite">
          {showReadout ? (
            <span className={canEnter ? 'is-ready' : undefined}>
              {canEnter ? '✓ ' : ''}
              {readout}
            </span>
          ) : (
            <span>Preparing the arena…</span>
          )}
        </div>
        <div
          className="sv-progress"
          role="progressbar"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Preparing the arena"
        >
          <i style={{ width: `${progress}%` }} />
        </div>
      </footer>
    </div>
  );
}
