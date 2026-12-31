import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { AudioManager } from '../audio';
import { assetUrl, type AssetLibrary } from '../game/assets';
import { arenaDecodeEntries } from '../game/arenaDecode';
import { tierForTrophies, type ArenaRivalProfile, type ArenaSaveState } from '../game/arena';
import { CHARACTERS, HERO_SKILL_IDS, HUNTER_BACKDROPS, SKILL_DEFINITIONS, backdropForStage } from '../game/config';
import { frameGate, previewCapMs } from '../game/frameGate';
import { drawCharacterPreview } from '../game/renderer';
import type { CharacterId } from '../game/types';
import '../styles/editorial-arena-vs.css';

const MIN_DISPLAY_MS = 3200;
const AUTO_ENTER_MS = 800;
const EXIT_MS = 320;
const MAX_DISPLAY_MS = 20_000;

const DUEL_TIPS = [
  'Dash through attacks — you are invulnerable mid-dash.',
  'Leap over ground strikes while airborne; they cannot reach you.',
  'Ultimates end duels. Save your Shadow Art for a clean punish.',
] as const;

function skillLine(char: CharacterId): string {
  return HERO_SKILL_IDS[char].map((id) => SKILL_DEFINITIONS[id].name).join(' · ');
}

interface ArenaVsLoadingScreenProps {
  playerChar: CharacterId;
  rival: ArenaRivalProfile;
  arenaSave: ArenaSaveState;
  ranked: boolean;
  stage: number;
  assets: AssetLibrary;
  audio?: AudioManager;
  onEnter: () => void;
}

function FighterCanvas({
  char,
  assets,
  mirrored = false,
}: {
  char: CharacterId;
  assets: AssetLibrary;
  mirrored?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let raf = 0;
    let dueAt = 0;
    const capMs = previewCapMs();
    const draw = (now: number) => {
      const gate = frameGate(dueAt, now, capMs);
      dueAt = gate.dueAt;
      if (gate.draw) {
        const canvas = ref.current;
        const ctx = canvas?.getContext('2d');
        if (canvas && ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          drawCharacterPreview(ctx, char, assets, now, 'full', undefined, 'battle', null);
        }
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [assets, char]);

  return (
    <canvas
      ref={ref}
      width={360}
      height={360}
      className={`avs-fighter-canvas ${mirrored ? 'is-mirrored' : ''}`}
      aria-hidden="true"
    />
  );
}

export function ArenaVsLoadingScreen({
  playerChar,
  rival,
  arenaSave,
  ranked,
  stage,
  assets,
  audio,
  onEnter,
}: ArenaVsLoadingScreenProps) {
  const [progress, setProgress] = useState(0);
  const [ready, setReady] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [tipIdx, setTipIdx] = useState(0);

  // Rotate duel tips while the versus screen holds (stops on exit).
  useEffect(() => {
    if (exiting) return undefined;
    const id = window.setInterval(
      () => setTipIdx((i) => (i + 1) % DUEL_TIPS.length),
      2800,
    );
    return () => window.clearInterval(id);
  }, [exiting]);
  const enteredRef = useRef(false);
  const mountedAtRef = useRef(performance.now());

  const playerHero = CHARACTERS[playerChar];
  const rivalHero = CHARACTERS[rival.heroId];
  const playerTier = useMemo(() => tierForTrophies(arenaSave.trophies).tier, [arenaSave.trophies]);
  const rivalTier = useMemo(() => tierForTrophies(rival.trophies).tier, [rival.trophies]);
  const backdropUrl = useMemo(() => assetUrl(backdropForStage(stage, 'arena').asset), [stage]);
  // Each fighter stands on their own dossier backdrop art (the menu
  // spotlight art), with the side's blue/rose tint retained above it.
  const playerBackdropUrl = useMemo(() => assetUrl(HUNTER_BACKDROPS[playerChar]), [playerChar]);
  const rivalBackdropUrl = useMemo(() => assetUrl(HUNTER_BACKDROPS[rival.heroId]), [rival.heroId]);

  const entries = useMemo(
    () => arenaDecodeEntries(stage, playerChar, rival.heroId, 'arena'),
    [stage, playerChar, rival.heroId],
  );

  const finish = useCallback(() => {
    if (enteredRef.current) return;
    enteredRef.current = true;
    setExiting(true);
    audio?.playScreenTransition?.();
    window.setTimeout(onEnter, EXIT_MS);
  }, [audio, onEnter]);

  useEffect(() => {
    let active = true;
    void assets
      .ensureDecoded(entries, (pct) => {
        if (active) setProgress(Math.max(0.08, Math.min(1, pct)));
      })
      .finally(() => {
        if (!active) return;
        setProgress(1);
        setReady(true);
      });
    const safety = window.setTimeout(() => {
      if (active) {
        setProgress(1);
        setReady(true);
      }
    }, MAX_DISPLAY_MS);
    return () => {
      active = false;
      window.clearTimeout(safety);
    };
  }, [assets, entries]);

  useEffect(() => {
    if (!ready || exiting) return;
    const elapsed = performance.now() - mountedAtRef.current;
    const wait = Math.max(AUTO_ENTER_MS, MIN_DISPLAY_MS - elapsed);
    const id = window.setTimeout(finish, wait);
    return () => window.clearTimeout(id);
  }, [ready, exiting, finish]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (ready && (e.key === ' ' || e.key === 'Enter')) {
        e.preventDefault();
        finish();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [ready, finish]);

  const rulesetLabel = arenaSave.ruleset === 'softCapped' ? 'Soft-Capped' : 'Equalized';
  const queueLabel = ranked ? 'Ranked' : 'Sparring';

  return (
    <div
      className={`avs-root ${exiting ? 'is-exiting' : ''}`}
      role="status"
      aria-live="polite"
      aria-label={`${playerHero.name} versus ${rival.label}`}
      onClick={() => {
        if (ready) finish();
      }}
    >
      <div className="avs-backdrop" style={{ backgroundImage: `url(${backdropUrl})` }} />
      <div className="avs-vignette" />

      <div className="avs-top-bar">
        {rulesetLabel} · {queueLabel}
      </div>

      <section className="avs-side is-left">
        <div className="avs-side-bg" style={{ backgroundImage: `url(${playerBackdropUrl})` }} aria-hidden="true" />
        <div className="avs-side-tint" aria-hidden="true" />
        <div className="avs-fighter-stage">
          <FighterCanvas char={playerChar} assets={assets} />
        </div>
        <div className="avs-meta">
          <div className="avs-side-tag">You</div>
          <h2 className="avs-name">{playerHero.name}</h2>
          <p className="avs-sub">
            <span className="avs-dot" style={{ background: playerTier.color }} />
            {playerTier.label} · {arenaSave.trophies} trophies · {playerHero.className}
          </p>
          <p className="avs-skills">{skillLine(playerChar)}</p>
          {arenaSave.streak >= 2 && (
            <span className="avs-streak">{arenaSave.streak} Win Streak</span>
          )}
        </div>
      </section>

      <div className="avs-seam" aria-hidden="true" />
      <div className="avs-crest" aria-hidden="true">
        <span className="avs-crest-text">VS</span>
      </div>

      <section className="avs-side is-right">
        <div className="avs-side-bg" style={{ backgroundImage: `url(${rivalBackdropUrl})` }} aria-hidden="true" />
        <div className="avs-side-tint" aria-hidden="true" />
        <div className="avs-fighter-stage">
          <FighterCanvas char={rival.heroId} assets={assets} mirrored />
        </div>
        <div className="avs-meta">
          <div className="avs-side-tag">
            {rival.source === 'duelCode' ? 'Duel Code' : 'Shadow Rival'}
          </div>
          <h2 className="avs-name">{rival.label}</h2>
          <p className="avs-sub">
            <span className="avs-dot" style={{ background: rivalTier.color }} />
            {rival.trophies} trophies · {rivalHero.className} · {rival.difficulty} {rival.aiStyle}
          </p>
          <p className="avs-skills">{skillLine(rival.heroId)}</p>
        </div>
      </section>

      {ready && !exiting && (
        <div className="avs-skip-hint">Tap or press Space to enter</div>
      )}

      {!exiting && (
        <div key={tipIdx} className="avs-tip" aria-hidden="true">
          {DUEL_TIPS[tipIdx]}
        </div>
      )}

      <div className="avs-progress-wrap">
        <div
          className="avs-progress-fill"
          style={{ transform: `scaleX(${Math.max(0.05, Math.min(1, progress))})` }}
        />
      </div>
    </div>
  );
}
