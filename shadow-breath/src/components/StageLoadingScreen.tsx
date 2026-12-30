import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { AudioManager } from '../audio';
import { assetUrl, type AssetLibrary } from '../game/assets';
import {
  BOSS_ATLASES,
  BOSS_DEATH_SPRITES,
  BOSS_MINION_ROSTER,
  CHARACTERS,
  DEMON_ATLASES,
  ENEMIES,
  MINION_ATLASES,
  MINION_VFX_ATLASES,
  backdropForStage,
  demonPoolForStage,
  stageContentFor,
} from '../game/config';
import { DIFFICULTY_CONFIG, type DifficultyId } from '../game/difficulty';
import type { AmbientParticlesMode } from '../game/graphicsSettings';
import { DEFAULT_KEYBINDINGS, formatKeyLabel, type Keybindings } from '../game/keybindings';
import { drawBossPreview, drawCharacterPreview, drawEnemyPreview, type PreviewPose } from '../game/renderer';
import type { CharacterId, EnemyKind, GameMode } from '../game/types';
import { TitleBackdropParticles } from './TitleBackdropParticles';

export interface StageDecodeEntry {
  key: string;
  weight: number;
}

/**
 * Weighted decode readiness for a stage entry: backdrop 34%, boss atlas 28%,
 * boss death sprite 8%, demon-pool & clan minion atlases share the remaining 30%.
 *
 * A boss with a second form carries both sheets: the renderer swaps the body atlas
 * when that phase opens, so decoding only the sealed sheet left the Awakened Form
 * with nothing to draw — the boss kept his shadow, his telegraphs and his health
 * bar, and lost his body.
 */
export function stageDecodeEntries(stage: number, mode: GameMode = 'story'): StageDecodeEntry[] {
  const definition = stageContentFor(stage);
  const bossAtlas = BOSS_ATLASES[definition.boss];
  const entries: StageDecodeEntry[] = [
    { key: backdropForStage(stage, mode).asset, weight: 34 },
    { key: bossAtlas.asset, weight: 28 },
    { key: BOSS_DEATH_SPRITES[definition.boss].asset, weight: 8 },
  ];
  // Second form (Kurokage's Awakened Form) — part of this fight, not a later
  // stage's art, so it belongs in this entry's set.
  if (bossAtlas.phase3) {
    entries.push({ key: bossAtlas.phase3.asset, weight: 12 });
  }
  const poolAssets = [...new Set(demonPoolForStage(stage).map((kind) => DEMON_ATLASES[ENEMIES[kind].atlas].asset))];
  const clan = definition.boss === 'overlord' ? undefined : BOSS_MINION_ROSTER[definition.boss];
  const minionAssets = clan
    ? Object.values(clan).flatMap((id) => [MINION_ATLASES[id].asset, MINION_VFX_ATLASES[id].asset])
    : [];
  const extraAssets = [...new Set([...poolAssets, ...minionAssets])];
  const extraWeight = 30 / Math.max(1, extraAssets.length);
  extraAssets.forEach((key) => entries.push({ key, weight: extraWeight }));
  return entries;
}

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'] as const;

const ENEMY_LABELS: Partial<Record<EnemyKind, string>> = {
  demon: 'Demon',
  fast: 'Swift Demon',
  armored: 'Armored Demon',
  winged: 'Winged Demon',
  reaper: 'Reaper',
  inferno: 'Inferno Demon',
};

const MIN_DISPLAY_MS = 1500;
/**
 * Absolute safety ceiling ONLY — normal entry waits for art `ready`.
 * The old 3.8s hard cap force-entered chapters before cold-cache atlases
 * had downloaded, leaving enemies as fallback slabs for the whole fight.
 */
const MAX_DISPLAY_MS = 30_000;
const AUTO_ENTER_MS = 720;

interface StageLoadingScreenProps {
  stage: number;
  mode: GameMode;
  difficulty?: DifficultyId;
  char: CharacterId;
  assets: AssetLibrary;
  audio?: AudioManager;
  keybindings?: Keybindings;
  touchMode?: boolean;
  ambientParticles?: AmbientParticlesMode;
  onEnter: () => void;
  /** Escape / Back-to-menu affordance while loading (no dead-end waits). */
  onCancel?: () => void;
}

function WarningGlyph() {
  return (
    <svg
      className="sload-threat-icon"
      viewBox="0 0 16 16"
      width="12"
      height="12"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M8 2.2 14.2 13H1.8L8 2.2z" />
      <path d="M8 6.4v3.1" />
      <circle cx="8" cy="11.4" r="0.5" fill="currentColor" stroke="none" />
    </svg>
  );
}

function KeyCap({ children }: { children: ReactNode }) {
  return <kbd className="sload-keycap">{children}</kbd>;
}

/** Builds live tips bound to the player's actual keybindings (or touch-friendly copy). */
function buildTips(
  keybindings: Keybindings,
  touchMode: boolean,
  stageTips?: readonly string[],
): ReactNode[] {
  const dashKey = formatKeyLabel(keybindings.dash);
  const ultKey = formatKeyLabel(keybindings.ultimate);
  const skill1Key = formatKeyLabel(keybindings.skill1);
  const jumpKey = formatKeyLabel(keybindings.jump);

  const liveTips: ReactNode[] = touchMode
    ? [
        <>Tap <strong>Dash</strong> to slip cleanly through boss telegraphs with brief invulnerability.</>,
        <>A full <strong>Shadow Gauge</strong> unlocks your Ultimate — spend it before the boss enrages.</>,
        <>Chain your <strong>Skill</strong> medallions between lane dodges to sustain high combo flow.</>,
      ]
    : [
        <>Dash <KeyCap>{dashKey}</KeyCap> grants brief invulnerability — slip through telegraphs, not into them.</>,
        <>A full Shadow Gauge unleashes your Ultimate <KeyCap>{ultKey}</KeyCap>. Spend it before the boss does.</>,
        <>Weave <KeyCap>{skill1Key}</KeyCap> between lane swaps and jump <KeyCap>{jumpKey}</KeyCap> shockwaves to keep combos alive.</>,
      ];

  if (!stageTips || stageTips.length === 0) return liveTips;

  // Replace hardcoded legacy key hints inside stage tips if present
  const dynamicStageTips = stageTips.map((raw) => {
    let text = raw;
    if (touchMode) {
      text = text.replace(/\s*\((?:Shift|Space|E\/K|E|K)\)/gi, '');
      return text;
    }
    return text
      .replace(/\(Shift\)/gi, `(${dashKey})`)
      .replace(/\(E\/K\)/gi, `(${ultKey})`);
  });

  return [...dynamicStageTips, liveTips[0], liveTips[1]];
}

/**
 * Animated boss preview (idle, then an attack swing). Shared by the stage loading
 * card and the Boss Rush gauntlet, so the boss you pick is the boss you meet.
 */
export function BossPreviewCanvas({ bossId, assets, className = 'sload-boss-canvas' }: {
  bossId: ReturnType<typeof stageContentFor>['boss'];
  assets: AssetLibrary;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    // The atlas may not be resident yet (cold cache, or a boss the boot tier
    // skipped): ask for it, and keep drawing the glow until it lands.
    void assets.ensureLoaded(BOSS_ATLASES[bossId].asset);
    let frame = 0;
    const draw = (timestamp: number) => {
      drawBossPreview(context, bossId, assets, timestamp);
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [assets, bossId]);
  return <canvas ref={canvasRef} className={className} width={320} height={320} aria-hidden="true" />;
}

function BossCanvas({ bossId, assets }: { bossId: ReturnType<typeof stageContentFor>['boss']; assets: AssetLibrary }) {
  return <BossPreviewCanvas bossId={bossId} assets={assets} />;
}

/** Animated hero portrait. Shared with the Survival entry screen. */
export function HunterCanvas({ char, assets, pose = 'spotlight' }: { char: CharacterId; assets: AssetLibrary; pose?: PreviewPose }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    let frame = 0;
    const draw = (timestamp: number) => {
      drawCharacterPreview(context, char, assets, timestamp, 'full', undefined, pose);
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [assets, char, pose]);
  return <canvas ref={canvasRef} className="sload-hunter-canvas" width={256} height={256} aria-hidden="true" />;
}

function EnemyChip({ kind, assets }: { kind: EnemyKind; assets: AssetLibrary }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    let frame = 0;
    const draw = (timestamp: number) => {
      drawEnemyPreview(context, kind, assets, timestamp);
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [assets, kind]);
  return (
    <span className="sload-chip" title={ENEMY_LABELS[kind] ?? kind}>
      <canvas ref={canvasRef} width={88} height={88} aria-hidden="true" />
      <span>{ENEMY_LABELS[kind] ?? kind}</span>
    </span>
  );
}

export function StageLoadingScreen({
  stage,
  mode,
  difficulty = 'easy',
  char,
  assets,
  audio,
  keybindings = DEFAULT_KEYBINDINGS,
  touchMode = false,
  ambientParticles = 'full',
  onEnter,
  onCancel,
}: StageLoadingScreenProps) {
  const definition = stageContentFor(stage);
  const backdrop = backdropForStage(stage, mode);
  const diffCfg = DIFFICULTY_CONFIG[difficulty];
  const pool = demonPoolForStage(stage);
  const hunter = CHARACTERS[char];
  const accent = definition.accent ?? '#fde68a';
  const tips = useMemo(
    () => buildTips(keybindings, touchMode, definition.tips),
    [definition.tips, keybindings, touchMode],
  );

  const entries = useMemo(() => stageDecodeEntries(stage, mode), [stage, mode]);
  const startRef = useRef(Date.now());
  const readyAtRef = useRef<number | null>(null);
  const enteredRef = useRef(false);
  const canEnterRef = useRef(false);
  const [decodeProgress, setDecodeProgress] = useState(0);
  const [readFiles, setReadFiles] = useState<Array<{ key: string; label: string }>>([]);
  const [shownCount, setShownCount] = useState(0);
  const [activeFile, setActiveFile] = useState<string | null>(null);
  const seenFilesRef = useRef<Set<string>>(new Set());
  const [ready, setReady] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [tipIndex, setTipIndex] = useState(0);

  const enter = useCallback(() => {
    if (enteredRef.current) return;
    enteredRef.current = true;
    audio?.playFightStart();
    audio?.preloadAnnouncerVoice();
    audio?.playAnnouncer('fight', 0.15);
    if (char === 'yuki' || char === 'ren' || char === 'zeko' || char === 'lumi' || char === 'theo' || char === 'vexa' || char === 'hana' || char === 'jorux') {
      audio?.preloadHeroVoice(char);
      audio?.preloadBasicSfx(char);
      audio?.playVoice('battleStart', 1.0, char);
    }
    onEnter();
  }, [audio, char, onEnter]);

  // Real readiness: decode this stage's backdrop/boss/pool art. Each file
  // queues its name on settle; the pacing effect below reveals them one at
  // a time, so the readout is visible even when every file came from cache
  // and settled in milliseconds.
  useEffect(() => {
    let cancelled = false;
    seenFilesRef.current = new Set();
    setReadFiles([]);
    setShownCount(0);
    setActiveFile(null);
    void assets.ensureDecoded(entries, (value) => {
      if (!cancelled) setDecodeProgress(value);
    }, (key, file, status) => {
      if (cancelled) return;
      if (status === 'loading') {
        setActiveFile(file);
        return;
      }
      if (seenFilesRef.current.has(key)) return;
      seenFilesRef.current.add(key);
      setReadFiles((prev) => [...prev, { key, label: file }]);
    }).then(() => {
      if (cancelled) return;
      readyAtRef.current = Date.now() - startRef.current;
      setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [assets, entries]);

  // Reveal queued filenames one at a time at a readable pace.
  useEffect(() => {
    if (shownCount >= readFiles.length) return;
    const timer = window.setTimeout(() => setShownCount((count) => count + 1), 140);
    return () => window.clearTimeout(timer);
  }, [readFiles.length, shownCount]);

  useEffect(() => {
    const tick = window.setInterval(() => setElapsed(Date.now() - startRef.current), 100);
    const tipTimer = window.setInterval(() => setTipIndex((current) => (current + 1) % tips.length), 3200);
    return () => {
      window.clearInterval(tick);
      window.clearInterval(tipTimer);
    };
  }, [tips.length]);

  const totalFiles = useMemo(() => new Set(entries.map((entry) => entry.key)).size, [entries]);
  const shownFile = shownCount > 0 ? readFiles[shownCount - 1] : undefined;
  // Entry waits for decode AND the one-at-a-time readout to finish.
  const canEnter = ready && elapsed >= MIN_DISPLAY_MS && shownCount >= totalFiles;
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

  const rawProgress = ready
    ? Math.min(100, 90 + (Math.max(0, elapsed - (readyAtRef.current ?? elapsed)) / 260) * 10)
    : decodeProgress * 0.9;
  // Never display 100% before entry is actually allowed (min-display hold).
  const progress = canEnter ? 100 : Math.min(90, rawProgress);
  const clamped = Math.max(0, Math.min(100, Math.round(progress)));
  const chapterLabel = mode === 'story'
    ? `Chapter ${ROMAN[stage - 1] ?? stage}`
    : mode === 'survival'
      ? `Wave ${stage} · Survival`
      : mode === 'bossRush'
        ? `Boss Rush · ${stage}`
        : mode === 'lanternDefense'
          ? `Wave ${stage} · Lantern Defense`
          : mode === 'abyss'
            ? `Abyss · Wave ${stage}`
            : 'Training Dojo';

  return (
    <div
      className="stage-loading sload-editorial"
      role="dialog"
      aria-label={`${definition.name} loading`}
      style={{ '--stage-accent': accent } as CSSProperties}
      onClick={() => {
        if (canEnterRef.current) enter();
      }}
    >
      <div
        className="sload-bg"
        style={{ backgroundImage: `url("${assetUrl(backdrop.file)}")` }}
        aria-hidden="true"
      />
      <div className="sload-veil" aria-hidden="true" />
      <TitleBackdropParticles mode={ambientParticles} />

      <div className="sload-inner">
        <header className="sload-head">
          <div className="sload-kicker">
            <span>{chapterLabel}</span>
            <span aria-hidden="true">·</span>
            <span style={{ color: diffCfg.color }}>{diffCfg.label}</span>
          </div>
          <h1 className="sload-title">{definition.name}</h1>
          {definition.subtitle && <div className="sload-subtitle">{definition.subtitle}</div>}
        </header>

        <div className="sload-versus">
          <figure className="sload-figure" style={{ animationDelay: '60ms' }}>
            <span className="sload-role-label sload-role-hunter">Hunter</span>
            <HunterCanvas char={char} assets={assets} />
            <figcaption>
              <div className="sload-name">{hunter.name}</div>
              <div className="sload-sub">{hunter.className}</div>
            </figcaption>
          </figure>

          <div className="sload-vs" aria-hidden="true">
            <span className="sload-slash" />
            <span className="sload-vs-word">vs</span>
          </div>

          <figure className="sload-figure" style={{ animationDelay: '150ms' }}>
            <span className="sload-role-label sload-role-boss">Boss</span>
            <BossCanvas bossId={definition.boss} assets={assets} />
            <figcaption>
              <div className="sload-name">{definition.bossTitle ?? definition.boss}</div>
              {definition.bossThreat && (
                <div className="sload-sub sload-threat">
                  <WarningGlyph />
                  <span>{definition.bossThreat}</span>
                </div>
              )}
            </figcaption>
          </figure>
        </div>

        <div className="sload-ahead">
          <span className="sload-ahead-label">Demons Ahead</span>
          <span className="sload-chips">
            {pool.map((kind) => <EnemyChip key={kind} kind={kind} assets={assets} />)}
          </span>
        </div>

        <div className="sload-reading" aria-live="polite">
          {shownFile ? (
            <span>✓ <span className="sload-reading-name">{shownFile.label}</span> · {shownCount}/{totalFiles} files</span>
          ) : activeFile ? (
            <span>Reading <span className="sload-reading-name">{activeFile}</span>…</span>
          ) : (
            <span>Reading game files…</span>
          )}
        </div>

        <footer className="sload-bottom">
          <div className="sload-tip" key={tipIndex}>
            <span className="sload-tip-label">Tip</span>
            <span className="sload-tip-text">{tips[tipIndex]}</span>
          </div>

          <div className="sload-bar-row">
            <div
              className="sload-track"
              role="progressbar"
              aria-valuenow={clamped}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Stage loading progress"
            >
              <span className="sload-track-fill" style={{ width: `${clamped}%` }}>
                <i className="sload-track-spark" aria-hidden="true" />
              </span>
            </div>
            <div className="sload-percent">{clamped}%</div>
          </div>

          {onCancel && (
            <button
              type="button"
              className="sload-cancel"
              onClick={(event) => {
                event.stopPropagation();
                onCancel();
              }}
            >
              ← Back to menu
            </button>
          )}

          <div className="sload-status" aria-live="polite">
            {canEnter ? (
              <span className="sload-ready-link">
                {touchMode ? 'Tap to enter →' : <>Press <KeyCap>Enter</KeyCap> to challenge →</>}
              </span>
            ) : ready ? (
              'Entering the arena…'
            ) : (
              'Preparing the arena…'
            )}
          </div>
        </footer>
      </div>
    </div>
  );
}
