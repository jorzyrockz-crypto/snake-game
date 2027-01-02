import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { AudioManager } from '../audio';
import { assetUrl, type AssetLibrary } from '../game/assets';
import {
  ARACHNID_BOSS_ATLASES,
  ASURA_BOSS_ATLASES,
  BOSS_ATLASES,
  BOSS_DEATH_SPRITES,
  BOSS_MINION_ROSTER,
  DEMON_ATLASES,
  DEMON_GOD_BOSS_ATLASES,
  DRAGON_ONI_BOSS_ATLASES,
  ENEMIES,
  KITSUNE_BOSS_ATLASES,
  KUROKAGE_BOSS_ATLASES,
  KUROKAGE_PROJECTILE_ATLASES,
  MINION_ATLASES,
  MINION_VFX_ATLASES,
  SAMURAI_BOSS_ATLASES,
  backdropForStage,
  demonPoolForStage,
  stageContentFor,
} from '../game/config';
import { DIFFICULTY_CONFIG, type DifficultyId } from '../game/difficulty';
import { getEpisodeStageDef, type EpisodePart } from '../game/episodes';
import type { AmbientParticlesMode } from '../game/graphicsSettings';
import { DEFAULT_KEYBINDINGS, formatKeyLabel, type Keybindings } from '../game/keybindings';
import { frameGate, previewCapMs } from '../game/frameGate';
import { drawBossPreview, drawCharacterPreview, type PreviewPose } from '../game/renderer';
import type { CharacterId, GameMode } from '../game/types';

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

/** Every boss-skill/projectile atlas for this stage's boss (asset keys;
 *  the library resolves phone variants internally). These used to load
 *  only in the background waves, so a boss's first skill cast swapped a
 *  procedural fallback for the real sheet mid-fight: a visible pop/flicker
 *  that read as a rendering glitch on phones. Weight 0: the decode bar
 *  already reaches 100% on the weighted set, and these decode in parallel
 *  so entry is usually still gated by the slower weighted sheets. */
export function bossSkillEntries(stage: number): StageDecodeEntry[] {
  const definition = stageContentFor(stage);
  const registries: Record<string, Record<string, { asset: string }>> = {
    samurai: SAMURAI_BOSS_ATLASES,
    inferno: ASURA_BOSS_ATLASES,
    dragononi: DRAGON_ONI_BOSS_ATLASES,
    demongod: DEMON_GOD_BOSS_ATLASES,
    kitsune: KITSUNE_BOSS_ATLASES,
    arachnid: ARACHNID_BOSS_ATLASES,
    kurokage: KUROKAGE_BOSS_ATLASES,
  };
  const skills = registries[definition.boss] ?? {};
  const keys = Object.values(skills).map((r) => r.asset);
  if (definition.boss === 'kurokage') {
    keys.push(...Object.values(KUROKAGE_PROJECTILE_ATLASES).map((r) => r.asset));
  }
  return keys.map((key) => ({ key, weight: 0 }));
}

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
  episodePart?: EpisodePart;
  mode: GameMode;
  difficulty?: DifficultyId;
  char: CharacterId;
  /** Optional Story companion hero running alongside the player on the loading track. */
  companionChar?: CharacterId | null;
  assets: AssetLibrary;
  audio?: AudioManager;
  keybindings?: Keybindings;
  touchMode?: boolean;
  ambientParticles?: AmbientParticlesMode;
  onEnter: () => void;
  /** Escape / Back-to-menu affordance while loading (no dead-end waits). */
  onCancel?: () => void;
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
    let dueAt = 0;
    const capMs = previewCapMs();
    const draw = (timestamp: number) => {
      const gate = frameGate(dueAt, timestamp, capMs);
      dueAt = gate.dueAt;
      if (gate.draw) drawBossPreview(context, bossId, assets, timestamp);
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [assets, bossId]);
  return <canvas ref={canvasRef} className={className} width={320} height={320} aria-hidden="true" />;
}

/** Static frame-0 boss cutout anchored on the left of the loading screen. */
function StaticBossCanvas({ bossId, assets }: {
  bossId: ReturnType<typeof stageContentFor>['boss'];
  assets: AssetLibrary;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let cancelled = false;
    const drawOnce = () => {
      if (cancelled) return;
      const canvas = canvasRef.current;
      const context = canvas?.getContext('2d');
      if (!canvas || !context) return;
      drawBossPreview(context, bossId, assets, 0);
    };
    drawOnce();
    void assets.ensureLoaded(BOSS_ATLASES[bossId].asset).then(drawOnce);
    return () => { cancelled = true; };
  }, [assets, bossId]);
  return <canvas ref={canvasRef} className="sload-boss-hero" width={512} height={512} aria-hidden="true" />;
}

/** Animated hero portrait. Shared with the Survival entry screen. */
export function HunterCanvas({ char, assets, pose = 'spotlight' }: { char: CharacterId; assets: AssetLibrary; pose?: PreviewPose }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    let frame = 0;
    let dueAt = 0;
    const capMs = previewCapMs();
    const draw = (timestamp: number) => {
      const gate = frameGate(dueAt, timestamp, capMs);
      dueAt = gate.dueAt;
      if (gate.draw) drawCharacterPreview(context, char, assets, timestamp, 'full', undefined, pose);
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [assets, char, pose]);
  return <canvas ref={canvasRef} className="sload-hunter-canvas" width={256} height={256} aria-hidden="true" />;
}

/** Miniature sprinting hero anchored to the leading edge of the progress bar. */
function RunnerCanvas({ char, assets }: { char: CharacterId; assets: AssetLibrary }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    let frame = 0;
    let dueAt = 0;
    const capMs = previewCapMs();
    const draw = (timestamp: number) => {
      const gate = frameGate(dueAt, timestamp, capMs);
      dueAt = gate.dueAt;
      if (gate.draw) drawCharacterPreview(context, char, assets, timestamp, 'full', undefined, 'running');
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [assets, char]);
  return <canvas ref={canvasRef} className="sload-runner-canvas" width={128} height={128} aria-hidden="true" />;
}

export function StageLoadingScreen({
  stage,
  episodePart,
  mode,
  difficulty = 'easy',
  char,
  companionChar = null,
  assets,
  audio,
  keybindings = DEFAULT_KEYBINDINGS,
  touchMode = false,
  ambientParticles: _ambientParticles = 'full',
  onEnter,
  onCancel,
}: StageLoadingScreenProps) {
  const definition = stageContentFor(stage);
  const backdrop = backdropForStage(stage, mode);
  const diffCfg = DIFFICULTY_CONFIG[difficulty];
  const isSkirmish = mode === 'story' && episodePart !== undefined && episodePart !== 3;
  const episodeDef = mode === 'story' && episodePart ? getEpisodeStageDef(stage, episodePart) : null;
  const minDisplayMs = isSkirmish ? 950 : MIN_DISPLAY_MS;
  const accent = definition.accent ?? '#fde68a';
  const tips = useMemo(
    () => buildTips(keybindings, touchMode, definition.tips),
    [definition.tips, keybindings, touchMode],
  );

  // Weighted entry set + weightless boss-skill/projectile sheets, decoded
  // in the same foreground batch so no other art competes mid-fight.
  const entries = useMemo(
    () => [...stageDecodeEntries(stage, mode), ...bossSkillEntries(stage)],
    [stage, mode],
  );
  const startRef = useRef(Date.now());
  const readyAtRef = useRef<number | null>(null);
  const enteredRef = useRef(false);
  const canEnterRef = useRef(false);
  const [decodeProgress, setDecodeProgress] = useState(0);
  const [readFiles, setReadFiles] = useState<Array<{ key: string; label: string }>>([]);
  const [shownCount, setShownCount] = useState(0);
  const seenFilesRef = useRef<Set<string>>(new Set());
  const [ready, setReady] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [tipIndex, setTipIndex] = useState(0);

  const enter = useCallback(() => {
    if (enteredRef.current) return;
    enteredRef.current = true;
    setExiting(true);
    audio?.playScreenTransition();
    audio?.playFightStart();
    audio?.preloadAnnouncerVoice();
    audio?.playAnnouncer('fight', 0.15);
    if (char === 'yuki' || char === 'ren' || char === 'zeko' || char === 'lumi' || char === 'theo' || char === 'vexa' || char === 'hana' || char === 'jorux') {
      audio?.preloadHeroVoice(char);
      audio?.preloadBasicSfx(char);
      audio?.playVoice('battleStart', 1.0, char);
    }
    const reduced = typeof window !== 'undefined'
      && typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      onEnter();
    } else {
      window.setTimeout(onEnter, 300);
    }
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
    void assets.ensureDecoded(entries, (value) => {
      if (!cancelled) setDecodeProgress(value);
    }, (key, file, status) => {
      if (cancelled) return;
      if (status === 'loading') return;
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

  // Reveal queued filenames one at a time at a readable pace. The boss-skill
  // sheets joined the entry set (anti pop-in), so larger sets reveal faster:
  // the readout must never be what holds the player on this screen.
  useEffect(() => {
    if (shownCount >= readFiles.length) return;
    const revealMs = entries.length > 20 ? 80 : 140;
    const timer = window.setTimeout(() => setShownCount((count) => count + 1), revealMs);
    return () => window.clearTimeout(timer);
  }, [entries.length, readFiles.length, shownCount]);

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
  const canEnter = ready && elapsed >= minDisplayMs && shownCount >= totalFiles;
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
  const showRawFile = elapsed >= 6000 && !ready;
  const stageTitle = episodeDef && isSkirmish ? episodeDef.title : definition.name;
  const stageSubtitle = episodeDef ? episodeDef.lore : definition.subtitle;
  const statusLine = canEnter
    ? touchMode ? 'Tap to enter' : 'Press Enter to start'
    : showRawFile && shownFile
      ? `${shownFile.label} (${shownCount}/${totalFiles})`
      : `${clamped}%`;

  return (
    <div
      className={`stage-loading sload-editorial${exiting ? ' is-exiting' : ''}`}
      role="dialog"
      aria-label={`${stageTitle} loading`}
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

      <div className="sload-gfd-shell">
        <div className="sload-gfd-stage">
          <div className="sload-boss-anchor">
            <StaticBossCanvas bossId={definition.boss} assets={assets} />
          </div>

          <header className="sload-copy">
            <h1 className="sload-title">{stageTitle}</h1>
            {stageSubtitle && <p className="sload-subtitle">{stageSubtitle}</p>}
            <div className="sload-boss-line">
              <span className="sload-boss-name">{definition.bossTitle ?? definition.boss}</span>
              <span className="sload-boss-sep" aria-hidden="true">·</span>
              <span style={{ color: diffCfg.color }}>{diffCfg.label}</span>
            </div>
            {definition.bossThreat && (
              <p className="sload-threat-line">{definition.bossThreat}</p>
            )}
          </header>
        </div>

        <footer className="sload-horizon">
          <div className="sload-meta-row">
            <p className="sload-tip" key={tipIndex}>{tips[tipIndex]}</p>
            <div className="sload-progress-label" aria-live="polite">
              {statusLine}
            </div>
          </div>

          <div
            className="sload-track"
            role="progressbar"
            aria-valuenow={clamped}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Stage loading progress"
          >
            <span
              className="sload-runner-wrap"
              style={{
                transform: companionChar && companionChar !== char
                  ? `translateX(calc(${clamped}cqw - 50%))`
                  : `translateX(${clamped}cqw)`,
                display: 'inline-flex',
                flexDirection: 'row',
                alignItems: 'flex-end',
                gap: '0px',
                whiteSpace: 'nowrap',
              }}
              aria-hidden="true"
            >
              {companionChar && companionChar !== char && (
                <RunnerCanvas char={companionChar} assets={assets} />
              )}
              <RunnerCanvas char={char} assets={assets} />
            </span>
            <span
              className="sload-track-fill"
              style={{ transform: `scaleX(${(clamped / 100).toFixed(3)})` }}
            />
          </div>
        </footer>
      </div>
    </div>
  );
}
