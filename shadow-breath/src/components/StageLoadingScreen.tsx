import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import type { AssetLibrary } from '../game/assets';
import { assetUrl } from '../game/assets';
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
import { drawBossPreview, drawCharacterPreview, drawEnemyPreview } from '../game/renderer';
import type { CharacterId, EnemyKind, GameMode } from '../game/types';

export interface StageDecodeEntry {
  key: string;
  weight: number;
}

/**
 * Weighted decode readiness for a stage entry: backdrop 40%, boss atlas 35%,
 * demon-pool atlases share the remaining 25%. Used by the loading screen for
 * progress and by BattleScreen to prefetch the next stage during the boss fight.
 */
export function stageDecodeEntries(stage: number): StageDecodeEntry[] {
  const definition = stageContentFor(stage);
  const entries: StageDecodeEntry[] = [
    { key: backdropForStage(stage).asset, weight: 34 },
    { key: BOSS_ATLASES[definition.boss].asset, weight: 28 },
    { key: BOSS_DEATH_SPRITES[definition.boss].asset, weight: 8 },
  ];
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

const FALLBACK_TIPS = [
  'Dash (Shift) grants brief invulnerability — slip through telegraphs, not into them.',
  'A full Shadow Gauge (E/K) unleashes your ultimate. Spend it before the boss does.',
];

const ENEMY_LABELS: Partial<Record<EnemyKind, string>> = {
  demon: 'Demon',
  fast: 'Swift Demon',
  armored: 'Armored Demon',
  winged: 'Winged Demon',
  reaper: 'Reaper',
  inferno: 'Inferno Demon',
};

const MIN_DISPLAY_MS = 1200;
const MAX_DISPLAY_MS = 4000;
const AUTO_ENTER_MS = 800;

interface StageLoadingScreenProps {
  stage: number;
  mode: GameMode;
  char: CharacterId;
  assets: AssetLibrary;
  onEnter: () => void;
}

function BossCanvas({ bossId, assets }: { bossId: ReturnType<typeof stageContentFor>['boss']; assets: AssetLibrary }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    let frame = 0;
    const draw = (timestamp: number) => {
      drawBossPreview(context, bossId, assets, timestamp);
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [assets, bossId]);
  return <canvas ref={canvasRef} className="stage-loading-boss-canvas" width={320} height={320} aria-hidden="true" />;
}

function HunterCanvas({ char, assets }: { char: CharacterId; assets: AssetLibrary }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    let frame = 0;
    const draw = (timestamp: number) => {
      drawCharacterPreview(context, char, assets, timestamp);
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [assets, char]);
  return <canvas ref={canvasRef} className="stage-loading-hunter-canvas" width={256} height={256} aria-hidden="true" />;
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
    <span className="stage-loading-chip" title={ENEMY_LABELS[kind] ?? kind}>
      <canvas ref={canvasRef} width={96} height={96} aria-hidden="true" />
      <span>{ENEMY_LABELS[kind] ?? kind}</span>
    </span>
  );
}

export function StageLoadingScreen({ stage, mode, char, assets, onEnter }: StageLoadingScreenProps) {
  const definition = stageContentFor(stage);
  const backdrop = backdropForStage(stage);
  const pool = demonPoolForStage(stage);
  const hunter = CHARACTERS[char];
  const accent = definition.accent ?? '#f6d58a';
  const tips = definition.tips && definition.tips.length > 0 ? definition.tips : FALLBACK_TIPS;

  const entries = useMemo(() => stageDecodeEntries(stage), [stage]);
  const startRef = useRef(Date.now());
  const readyAtRef = useRef<number | null>(null);
  const enteredRef = useRef(false);
  const canEnterRef = useRef(false);
  const [decodeProgress, setDecodeProgress] = useState(0);
  const [ready, setReady] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [tipIndex, setTipIndex] = useState(0);

  const enter = useCallback(() => {
    if (enteredRef.current) return;
    enteredRef.current = true;
    onEnter();
  }, [onEnter]);

  // Real readiness: decode this stage's backdrop/boss/pool art.
  useEffect(() => {
    let cancelled = false;
    void assets.ensureDecoded(entries, (value) => {
      if (!cancelled) setDecodeProgress(value);
    }).then(() => {
      if (cancelled) return;
      readyAtRef.current = Date.now() - startRef.current;
      setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [assets, entries]);

  // Display clock (minimum-show floor) + tip rotation.
  useEffect(() => {
    const tick = window.setInterval(() => setElapsed(Date.now() - startRef.current), 100);
    const tipTimer = window.setInterval(() => setTipIndex((current) => (current + 1) % tips.length), 3000);
    return () => {
      window.clearInterval(tick);
      window.clearInterval(tipTimer);
    };
  }, [tips.length]);

  const canEnter = ready && elapsed >= MIN_DISPLAY_MS;
  canEnterRef.current = canEnter;

  // Auto-enter shortly after becoming ready; hard ceiling so play is never trapped.
  useEffect(() => {
    if (!canEnter) return;
    const timer = window.setTimeout(enter, AUTO_ENTER_MS);
    return () => window.clearTimeout(timer);
  }, [canEnter, enter]);

  useEffect(() => {
    const timer = window.setTimeout(enter, MAX_DISPLAY_MS);
    return () => window.clearTimeout(timer);
  }, [enter]);

  // Enter to continue; Escape is swallowed so the game cannot unpause behind this screen.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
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
  }, [enter]);

  const progress = ready
    ? Math.min(100, 90 + (Math.max(0, elapsed - (readyAtRef.current ?? elapsed)) / 300) * 10)
    : decodeProgress * 0.9;
  const clamped = Math.max(0, Math.min(100, Math.round(progress)));

  return (
    <div
      className="stage-loading"
      role="dialog"
      aria-label={`${definition.name} loading`}
      style={{ '--stage-accent': accent } as CSSProperties}
      onClick={() => {
        if (canEnterRef.current) enter();
      }}
    >
      <div
        className="stage-loading-bg"
        style={{ backgroundImage: `url(${assetUrl(backdrop.file)})` }}
        aria-hidden="true"
      />
      <div className="stage-loading-shade" aria-hidden="true" />
      <div className="stage-loading-inner">
        <header className="stage-loading-head">
          <div className="stage-loading-eyebrow">{mode === 'story' ? `Chapter ${stage} · Story` : `Wave ${stage} · Survival`}</div>
          <h1 className="stage-loading-title">{definition.name}</h1>
          {definition.subtitle && <div className="stage-loading-subtitle">{definition.subtitle}</div>}
        </header>

        <div className="stage-loading-versus">
          <figure className="stage-loading-figure stage-loading-hunter" style={{ animationDelay: '60ms' }}>
            <div className="stage-loading-badge stage-loading-badge-left">Your Hunter</div>
            <HunterCanvas char={char} assets={assets} />
            <figcaption>
              <div className="stage-loading-name">{hunter.name}</div>
              <div className="stage-loading-sub">{hunter.className}</div>
            </figcaption>
          </figure>
          <div className="stage-loading-vs" aria-hidden="true">VS</div>
          <figure className="stage-loading-figure stage-loading-boss" style={{ animationDelay: '160ms' }}>
            <div className="stage-loading-badge stage-loading-badge-right">🔥 Boss</div>
            <BossCanvas bossId={definition.boss} assets={assets} />
            <figcaption>
              <div className="stage-loading-name">{definition.bossTitle ?? definition.boss}</div>
              {definition.bossThreat && (
                <div className="stage-loading-sub stage-loading-threat">
                  <span aria-hidden="true">⚠</span> {definition.bossThreat}
                </div>
              )}
            </figcaption>
          </figure>
        </div>

        <div className="stage-loading-ahead" style={{ animationDelay: '260ms' }}>
          <span className="stage-loading-ahead-label">Demons ahead</span>
          <span className="stage-loading-chips">
            {pool.map((kind) => <EnemyChip key={kind} kind={kind} assets={assets} />)}
          </span>
        </div>

        <div className="loading-bottom stage-loading-bottom">
          <div className="loading-tip stage-loading-tip" key={tipIndex}>
            <span className="loading-tip-label">Tip</span>
            <span>{tips[tipIndex]}</span>
          </div>
          <div className="loading-bar-row">
            <div
              className="loading-bar stage-loading-bar"
              role="progressbar"
              aria-valuenow={clamped}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Stage loading progress"
            >
              <i style={{ width: `${clamped}%` }} />
            </div>
            <div className="loading-percent">{clamped}%</div>
          </div>
          <div className="stage-loading-status" aria-live="polite">
            {canEnter ? (
              <>Press <span className="stage-loading-key">Enter</span> to challenge<span className="stage-loading-tap">Tap to enter</span></>
            ) : ready ? 'Entering…' : 'Preparing the arena…'}
          </div>
        </div>
      </div>
    </div>
  );
}
