import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { AudioManager } from '../audio';
import { assetUrl, type AssetLibrary } from '../game/assets';
import { CHARACTERS, backdropForStage, stageContentFor } from '../game/config';
import { DIFFICULTY_CONFIG, rankFor, type DifficultyId } from '../game/difficulty';
import type { AmbientParticlesMode } from '../game/graphicsSettings';
import { drawCharacterPreview } from '../game/renderer';
import type { BossFightRecord, CharacterId, GameMode, RunStats } from '../game/types';
import { TitleBackdropParticles } from './TitleBackdropParticles';

interface ResultsScreenProps {
  char: CharacterId;
  mode: GameMode;
  difficulty?: DifficultyId;
  stage: number;
  victory: boolean;
  /** True when the whole story campaign was cleared (no next stage exists). */
  finalVictory: boolean;
  stats: RunStats;
  level: number;
  maxHp: number;
  xp: number;
  nextXp: number;
  /** Kills required by this stage (boss included) — for bar scaling/subtext. */
  stageGoal: number;
  assets: AssetLibrary;
  audio?: AudioManager;
  ambientParticles?: AmbientParticlesMode;
  onReturnCamp: () => void;
  onReplay: () => void;
  onNextStage?: () => void;
  survivalBestScore?: number;
  survivalBestWave?: number;
  /** The wave / lord this run started at. Above 1 means it cannot set records. */
  entryStage?: number;
  /** Non-null when this clear unlocked a harder difficulty tier. */
  unlockedDifficulty?: DifficultyId | null;
  /** Suppresses global Enter action while a higher-z modal (unlock overlay) is visible. */
  suppressEnterShortcut?: boolean;
}

const STAR_LIT_SRC = assetUrl('ui/star-lit.webp');
const STAR_DIM_SRC = assetUrl('ui/star-dim.webp');
const VICTORY_EMBLEM_SRC = assetUrl('ui/victory-emblem.webp');

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function formatTime(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

function formatNumber(value: number): string {
  return Math.round(value).toLocaleString('en-US');
}

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined'
    && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Counts 0 → target with a quartic ease-out glide and exposes `done`
 * so numbers can flash/settle with a subtle spring pulse upon landing.
 */
function useCountUp(target: number, delayMs = 0, durationMs = 1050): { value: number; done: boolean } {
  const [state, setState] = useState(() => (
    prefersReducedMotion()
      ? { value: target, done: true }
      : { value: 0, done: false }
  ));

  useEffect(() => {
    if (prefersReducedMotion()) {
      setState({ value: target, done: true });
      return undefined;
    }
    let raf = 0;
    let start: number | null = null;
    const tick = (now: number) => {
      if (start === null) start = now;
      const elapsed = now - start - delayMs;
      if (elapsed <= 0) {
        raf = requestAnimationFrame(tick);
        return;
      }
      const progress = Math.min(1, elapsed / durationMs);
      // Quintic ease-out: races fast, then suspensefully decelerates into the final number.
      const eased = 1 - Math.pow(1 - progress, 5);
      const value = progress >= 1 ? target : Math.round(target * eased);
      setState({ value, done: progress >= 1 });
      if (progress < 1) raf = requestAnimationFrame(tick);
    };
    setState({ value: 0, done: false });
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, delayMs, durationMs]);

  return state;
}

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      className="vres-stat-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const ICONS = {
  time: <Icon><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></Icon>,
  damage: <Icon><path d="M5 19L15.5 8.5" /><path d="M13.5 4.5L19 3l-1.5 5.5L8 19l-2.5.5L6 17l7.5-12.5z" /></Icon>,
  combo: <Icon><path d="M12 3c.8 2.8-1.8 3.9-1.8 6.3a3.6 3.6 0 0 0 7.2 0c0-1.3-.5-2.2-1-3.1 1.5 1.2 2.6 3 2.6 5.3a7 7 0 1 1-14 0C5 7.6 8.7 5.7 12 3z" /></Icon>,
  taken: <Icon><path d="M12 3l7 2.6V12c0 4.6-3 7.7-7 9-4-1.3-7-4.4-7-9V5.6L12 3z" /><path d="M9 9.5h6M12 9.5V15" opacity="0.65" /></Icon>,
  demons: <Icon><path d="M7 4.5C5.5 3 4.5 3 4 3c.3 1.8 1 3 2 4M17 4.5C18.5 3 19.5 3 20 3c-.3 1.8-1 3-2 4" /><path d="M12 4a7 7 0 0 1 7 7c0 2.4-1.1 3.9-2.6 4.9V19h-2.3M12 4a7 7 0 0 0-7 7c0 2.4 1.1 3.9 2.6 4.9V19h2.3" /><circle cx="9.3" cy="11.5" r="1" fill="currentColor" stroke="none" /><circle cx="14.7" cy="11.5" r="1" fill="currentColor" stroke="none" /></Icon>,
  skills: <Icon><path d="M12 3l1.9 6.1L20 11l-6.1 1.9L12 19l-1.9-6.1L4 11l6.1-1.9L12 3z" /></Icon>,
  shadowArt: <Icon><circle cx="12" cy="12" r="8.5" strokeDasharray="4 3" /><circle cx="12" cy="12" r="3.4" /></Icon>,
};

function MvpPortrait({ char, assets }: { char: CharacterId; assets: AssetLibrary }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return undefined;
    let frame = 0;
    const draw = (timestamp: number) => {
      drawCharacterPreview(context, char, assets, timestamp);
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [assets, char]);

  return <canvas className="vres-portrait" ref={canvasRef} width={512} height={512} aria-hidden="true" />;
}

const STAT_TALLY_START_MS = 100;
const STAT_TALLY_DURATION_MS = 1400;
const STAR_FLIGHT_START_MS = [1780, 2240, 2700] as const;
const STAR_FLIGHT_DURATION_MS = 520;
const STAR_STAMP_IMPACT_OFFSET_MS = 385; // stamp happens at ~74% of flight keyframe

function CustomStars({
  stars,
  audio,
  size = 'lg',
  label,
}: {
  stars: number;
  audio?: AudioManager;
  size?: 'lg' | 'sm';
  label?: string;
}) {
  const [stamped, setStamped] = useState<boolean[]>(() => (
    prefersReducedMotion() ? [true, true, true] : [false, false, false]
  ));

  useEffect(() => {
    if (size !== 'lg' || stars <= 0 || prefersReducedMotion()) return undefined;
    const timers: number[] = [];

    for (let i = 0; i < Math.min(3, stars); i += 1) {
      const startMs = STAR_FLIGHT_START_MS[i];
      // Flight whoosh sound as star launches toward its seal
      timers.push(window.setTimeout(() => {
        audio?.playStarFly(i);
      }, startMs));

      // Impact stamp sound + visual burst trigger right as the star slams down
      timers.push(window.setTimeout(() => {
        setStamped((prev) => {
          const next = [...prev];
          next[i] = true;
          return next;
        });
        audio?.playStarStamp(i);
      }, startMs + STAR_STAMP_IMPACT_OFFSET_MS));
    }

    // Triumphant warm chord shimmer when all 3/3 stars land
    if (stars >= 3) {
      timers.push(window.setTimeout(() => {
        audio?.playStarChord();
      }, STAR_FLIGHT_START_MS[2] + STAR_STAMP_IMPACT_OFFSET_MS + 160));
    }

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [audio, size, stars]);

  return (
    <div className={`vres-stars vres-stars-${size}`} role="img" aria-label={label ?? `${stars} of 3 stars`}>
      {[0, 1, 2].map((index) => {
        const earned = index < stars;
        const startMs = STAR_FLIGHT_START_MS[index];
        const stampMs = startMs + STAR_STAMP_IMPACT_OFFSET_MS;
        return (
          <span
            key={index}
            className={`vres-star-slot${earned ? ' is-lit' : ' is-dim'}${index === 1 ? ' is-center' : ''}${earned && stamped[index] ? ' is-stamped' : ''} star-pos-${index}`}
            style={
              {
                '--star-delay': `${startMs}ms`,
                '--star-flight-dur': `${STAR_FLIGHT_DURATION_MS}ms`,
                '--star-stamp-delay': `${stampMs}ms`,
              } as CSSProperties
            }
          >
            {earned && <span className="vres-star-burst" aria-hidden="true" />}
            {earned && <span className="vres-star-glint" aria-hidden="true" />}
            {earned && <span className="vres-star-halo" aria-hidden="true" />}
            <img
              src={earned ? STAR_LIT_SRC : STAR_DIM_SRC}
              alt=""
              draggable={false}
              className="vres-star-img"
            />
          </span>
        );
      })}
    </div>
  );
}

interface TelemetryMetric {
  label: string;
  value: number; // 0..1
  color: string;
}

/**
 * Editorial combat performance readout:
 * - Animated radial efficiency gauge with dial ticks & glowing tip
 * - 5-axis horizontal/mini-bar radar profile that glides open on mount
 */
function PerformanceChart({
  scorePct,
  metrics,
  victory,
}: {
  scorePct: number;
  metrics: TelemetryMetric[];
  victory: boolean;
}) {
  const { value: animatedPct, done } = useCountUp(scorePct, STAT_TALLY_START_MS, 1350);
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamp01(scorePct / 100));

  return (
    <div className="vres-chart-strip" aria-label={`Performance rating ${scorePct} percent`}>
      <div className="vres-gauge-wrap">
        <svg className="vres-gauge" viewBox="0 0 100 100" aria-hidden="true">
          <defs>
            <linearGradient id="vresGaugeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={victory ? '#fde68a' : '#fda4af'} />
              <stop offset="60%" stopColor={victory ? '#f59e0b' : '#fb7185'} />
              <stop offset="100%" stopColor={victory ? '#8de7ff' : '#9f1239'} />
            </linearGradient>
          </defs>
          {/* Subtle architectural dial ticks */}
          {Array.from({ length: 24 }, (_, i) => {
            const angle = (i / 24) * 360 - 90;
            const r1 = i % 6 === 0 ? 45 : 46.2;
            const r2 = 48.2;
            const rad = (angle * Math.PI) / 180;
            return (
              <line
                key={i}
                x1={50 + Math.cos(rad) * r1}
                y1={50 + Math.sin(rad) * r1}
                x2={50 + Math.cos(rad) * r2}
                y2={50 + Math.sin(rad) * r2}
                className="vres-gauge-tick"
              />
            );
          })}
          <circle cx="50" cy="50" r={radius} className="vres-gauge-track" />
          <circle
            cx="50"
            cy="50"
            r={radius}
            className="vres-gauge-arc"
            stroke="url(#vresGaugeGrad)"
            strokeDasharray={circumference}
            style={
              {
                '--gauge-circ': `${circumference}`,
                '--gauge-target': `${offset}`,
              } as CSSProperties
            }
          />
        </svg>
        <div className="vres-gauge-center">
          <span className={`vres-gauge-num${done ? ' is-landed' : ''}`}>{animatedPct}%</span>
          <span className="vres-gauge-cap">Score</span>
        </div>
      </div>

      <div className="vres-mini-chart">
        <div className="vres-mini-chart-head">
          <span>Combat Profile</span>
          <em>Normalized vs. Par</em>
        </div>
        <div className="vres-mini-bars">
          {metrics.map((metric, idx) => {
            const pct = Math.round(clamp01(metric.value) * 100);
            return (
              <div
                key={metric.label}
                className="vres-mini-bar-row"
                style={
                  {
                    '--mini-fill': clamp01(metric.value).toFixed(3),
                    '--mini-color': metric.color,
                    '--mini-delay': `${0.32 + idx * 0.09}s`,
                  } as CSSProperties
                }
              >
                <span className="vres-mini-label">{metric.label}</span>
                <span className="vres-mini-track" aria-hidden="true">
                  <i className="vres-mini-fill" />
                </span>
                <MiniPct value={pct} delayMs={320 + idx * 90} />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function MiniPct({ value, delayMs }: { value: number; delayMs: number }) {
  const { value: shown } = useCountUp(value, delayMs, 950);
  return <span className="vres-mini-pct">{shown}%</span>;
}

interface StatRowProps {
  icon: ReactNode;
  label: string;
  value: string;
  fill: number;
  subtext?: string;
  badge?: string;
  tone?: 'gold' | 'cyan' | 'rose' | 'violet' | 'amber';
  countTo?: number;
  format?: (value: number) => string;
  delay?: number;
}

function StatRow({
  icon, label, value, fill, subtext, badge, tone = 'gold', countTo, format = formatNumber, delay = 0,
}: StatRowProps) {
  const { value: animated, done } = useCountUp(countTo ?? 0, Math.min(delay * 1000, 220), 1150);
  const shown = countTo === undefined ? value : format(animated);
  const clamped = clamp01(fill);
  return (
    <div
      className={`vres-stat-row tone-${tone}`}
      style={{ '--vres-delay': `${delay}s`, '--vres-fill': clamped.toFixed(3) } as CSSProperties}
    >
      <div className="vres-stat-top">
        <span className="vres-stat-label">{icon}{label}</span>
        <span className={`vres-stat-value${done && countTo !== undefined ? ' is-landed' : ''}`}>
          {shown}
          {badge && <span className="vres-record-tag">{badge}</span>}
        </span>
      </div>
      <div className="vres-track" aria-hidden="true">
        <span className="vres-track-fill">
          <i className="vres-track-spark" />
        </span>
      </div>
      {subtext && <div className="vres-stat-sub">{subtext}</div>}
    </div>
  );
}

/**
 * The lord fight log: one row per lord faced, with the numbers a boss run
 * actually raises — how long he lasted, how much of his pool the hunter took,
 * the resulting DPS, the phase he reached and the level the hunter was when the
 * fight ended.
 *
 * Collapsed by default on narrow screens, where the results page is already
 * height-bound; the summary line still carries "felled" and the longest fight so
 * nothing important sits behind the toggle.
 */
function LordFightLog({ records }: { records: BossFightRecord[] }) {
  const [open, setOpen] = useState(() => (
    typeof window === 'undefined' || typeof window.matchMedia !== 'function'
      ? true
      : window.matchMedia('(min-width: 900px)').matches
  ));
  if (records.length === 0) return null;
  const felled = records.filter((record) => record.slain).length;
  const longest = records.reduce(
    (slowest, record) => (record.seconds > slowest.seconds ? record : slowest),
    records[0],
  );
  return (
    <div className={`vres-lords${open ? ' is-open' : ''}`}>
      <button
        type="button"
        className="vres-lords-head"
        aria-expanded={open}
        data-sfx="toggle"
        onClick={() => setOpen((value) => !value)}
      >
        <span>Lords Fought</span>
        <em>
          {felled}/{records.length} felled · longest {formatTime(longest.seconds)} ({longest.name})
        </em>
        <i className="vres-lords-caret" aria-hidden="true" />
      </button>
      {open && (
        <ul className="vres-lords-list">
          {records.map((record) => {
            const share = clamp01(record.damageDealt / Math.max(1, record.maxHp));
            const dps = Math.round(record.damageDealt / Math.max(0.5, record.seconds));
            return (
              <li
                key={`${record.enemyId}-${record.bossId}`}
                className={`vres-lords-row${record.slain ? '' : ' is-standing'}`}
              >
                <span className="vres-lords-name">
                  {record.name}
                  {!record.slain && <span className="vres-lords-standing"> still standing</span>}
                </span>
                <span className="vres-lords-figures">
                  <b>{formatTime(record.seconds)}</b>
                  <span>{formatNumber(record.damageDealt)} dmg</span>
                  <span>{formatNumber(dps)} dps</span>
                  <span>P{record.phaseReached}/{record.totalPhases}</span>
                  <span>Lv. {record.playerLevel}</span>
                </span>
                <span className="vres-lords-track" aria-hidden="true">
                  <span
                    className="vres-lords-fill"
                    style={{ width: `${(share * 100).toFixed(1)}%` }}
                  />
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function RewardAmount({ amount, countTo, prefix, delay }: { amount: string; countTo?: number; prefix?: string; delay: number }) {
  const { value: animated, done } = useCountUp(countTo ?? 0, delay * 1000, 900);
  return (
    <span className={`vres-reward-amount${done && countTo !== undefined ? ' is-landed' : ''}`}>
      {countTo === undefined ? amount : `${prefix ?? ''}${formatNumber(animated)}`}
    </span>
  );
}

const RANK_COPY: Readonly<Record<string, string>> = {
  S: 'Masterful clear',
  A: 'Exemplary hunt',
  B: 'Resolute clear',
  C: 'Hard-won victory',
  D: 'Survived the night',
};

export function ResultsScreen({
  char, mode, difficulty = 'easy', stage, victory, finalVictory, stats, level, maxHp, xp, nextXp, stageGoal,
  assets, audio, ambientParticles = 'full', onReturnCamp, onReplay, onNextStage, survivalBestScore = 0, survivalBestWave = 0, entryStage = 1, unlockedDifficulty = null, suppressEnterShortcut = false,
}: ResultsScreenProps) {
  const isEntryRun = (entryStage ?? 1) > 1;
  const character = CHARACTERS[char];
  const stageContent = stageContentFor(stage);
  const diffCfg = DIFFICULTY_CONFIG[difficulty];
  const { rank, stars } = rankFor(stats, stageGoal, maxHp, mode === 'survival' ? stage : 1);
  const [isRecord, setIsRecord] = useState(false);
  const recordKey = `sb-best-time-${mode}-${difficulty}-${stage}`;
  const backdropFile = backdropForStage(stage, mode).file;

  useEffect(() => {
    if (!victory || stats.clearTime <= 0) return;
    const previous = Number(window.localStorage.getItem(recordKey));
    if (Number.isFinite(previous) && previous > 0 && stats.clearTime >= previous) return;
    setIsRecord(true);
    window.localStorage.setItem(recordKey, String(stats.clearTime));
  }, [recordKey, stats.clearTime, victory]);

  useEffect(() => {
    if (!audio) return undefined;
    audio.startResultLoop(victory ? 'victory' : 'defeat', 1.4);
    return () => audio.stopResultLoop();
  }, [audio, victory]);

  // Dramatic decelerating tick cadence while stat numbers roll from 0 to their final values,
  // finishing with a grand lock-in chime right before the 3 stars slam in.
  useEffect(() => {
    if (!audio || prefersReducedMotion()) return undefined;
    const timers: number[] = [];
    const totalTicks = 20;
    for (let i = 0; i < totalTicks; i += 1) {
      const p = i / Math.max(1, totalTicks - 1);
      // Ease-in delay curve: rapid ticks at the start, suspensefully slowing down near the end.
      const offsetMs = Math.round(Math.pow(p, 1.55) * STAT_TALLY_DURATION_MS);
      timers.push(window.setTimeout(() => {
        audio.playStatTick(p);
      }, STAT_TALLY_START_MS + offsetMs));
    }
    timers.push(window.setTimeout(() => {
      audio.playStatDone();
    }, STAT_TALLY_START_MS + STAT_TALLY_DURATION_MS + 60));
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [audio]);

  useEffect(() => {
    if (suppressEnterShortcut) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Enter' || event.repeat) return;
      if (onNextStage) onNextStage();
      else if (!victory) onReplay();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onNextStage, onReplay, suppressEnterShortcut, victory]);

  const bossDefeated = stats.bossesSlain > 0;
  const bossTitle = mode === 'abyss' ? 'Abyss Lord' : (stageContent.bossTitle ?? 'the Boss');
  const isNewSurvivalWave = mode === 'survival' && stage > survivalBestWave && stage >= 1;
  const bestSurvivalLabel = mode === 'survival'
    ? ` · ${isNewSurvivalWave ? `New Best W${stage}` : `Best W${Math.max(survivalBestWave, stage)}`}`
    : '';
  const bestScoreNote = mode === 'survival' && survivalBestScore > 0
    ? ` · Best ${survivalBestScore.toLocaleString()}`
    : '';

  const subtitle = !victory
    ? mode === 'survival'
      ? `Endless Survival · Wave ${stage} · ${formatTime(stats.clearTime)}${bestSurvivalLabel}${bestScoreNote}`
      : mode === 'abyss'
        ? `Fallen at Wave ${stage} · Abyss Mode · ${formatTime(stats.clearTime)}`
        : `Fallen at Chapter ${stage} · ${stageContent.name}`
    : mode === 'abyss'
      ? `Abyss Cleared · ${bossTitle} Defeated · ${formatTime(stats.clearTime)}`
      : finalVictory
        ? `Campaign Clear · ${bossTitle} Defeated`
        : mode === 'story'
          ? `Chapter ${stage} · ${stageContent.name}${bossDefeated ? ` — ${bossTitle} Defeated` : ' Cleared'}`
          : `Wave ${stage} · ${stageContent.name} Cleared`;

  const parTime = 30 + stageGoal * 1.6;
  const damagePool = Math.max(1, maxHp * 6);
  const xpPct = nextXp > 0 ? clamp01(xp / nextXp) : 0;

  const expCount = useCountUp(stats.expGained, 180, 1220);
  const xpCount = useCountUp(xp, 160, 1250);

  const metrics = useMemo<TelemetryMetric[]>(() => {
    // Survival clearTime spans the WHOLE endless run; scale par by waves
    // survived so Pace measures per-wave pace, not run length (a flat
    // per-stage par against an 8-minute run read a bogus 9–14%).
    const effectivePar = mode === 'survival' ? parTime * Math.max(1, stage) : parTime;
    const pace = stats.clearTime > 0 ? clamp01(effectivePar / stats.clearTime) : 0;
    const dmg = clamp01(stats.damageDealt / Math.max(1000, stageGoal * 3000));
    const combo = clamp01(stats.maxCombo / 200); // long runs chain far past the old 60 cap
    const guard = clamp01(1 - stats.damageTaken / damagePool);
    const tempo = clamp01(stats.skillsCast / 45);
    return [
      { label: 'Pace', value: pace, color: '#fde68a' },
      { label: 'Power', value: dmg, color: '#f59e0b' },
      { label: 'Combo', value: combo, color: '#fb7185' },
      { label: 'Guard', value: guard, color: '#7dd3fc' },
      { label: 'Tempo', value: tempo, color: '#c4b5fd' },
    ];
  }, [damagePool, parTime, stageGoal, mode, stage, stats.clearTime, stats.damageDealt, stats.damageTaken, stats.maxCombo, stats.skillsCast]);

  const compositeScore = useMemo(() => {
    const avg = metrics.reduce((sum, m) => sum + m.value, 0) / metrics.length;
    const bonus = victory ? 0.14 + stars * 0.04 : 0;
    return Math.round(clamp01(avg * 0.86 + bonus) * 100);
  }, [metrics, stars, victory]);

  return (
    <div
      className={`vres-overlay${victory ? ' is-victory' : ' is-defeat'}`}
      role="dialog"
      aria-label={victory ? 'Stage clear results' : 'Run results'}
    >
      <div
        className="vres-backdrop-art"
        style={{ backgroundImage: `url("${assetUrl(backdropFile)}")` }}
        aria-hidden="true"
      />
      <div className="vres-veil" aria-hidden="true" />
      <TitleBackdropParticles mode={ambientParticles} />

      <div className="vres-scroll">
        <div className="vres-stage">
          <header className="vres-header">
            <img
              src={VICTORY_EMBLEM_SRC}
              alt=""
              className="vres-emblem"
              draggable={false}
              aria-hidden="true"
            />
            <div className="vres-kicker">
              {victory ? (finalVictory ? 'Campaign Complete' : 'Stage Clear') : 'The Hunt Ends'}
            </div>
            <h1 className="vres-title">{victory ? 'Victory' : 'Defeated'}</h1>
            <p className="vres-subtitle">
              <span style={{ color: diffCfg.color }}>{diffCfg.label}</span>
              <span aria-hidden="true"> · </span>
              <span>{subtitle}</span>
            </p>
            {/* Entry runs are logged but never ranked: a best wave only means
                something if every qualifying run started from the top. */}
            {isEntryRun && (
              <p className="vres-entry-note">
                Entry run · started at {mode === 'survival' ? 'wave' : 'lord'} {entryStage} · not a record
              </p>
            )}

            {victory && (
              <div className="vres-stars-hero">
                <CustomStars stars={stars} audio={audio} size="lg" label={`${stars} of 3 victory stars`} />
              </div>
            )}

            {unlockedDifficulty && (
              <div
                className="vres-unlock-line"
                role="status"
                style={{ '--unlock-color': DIFFICULTY_CONFIG[unlockedDifficulty].color } as CSSProperties}
              >
                <img src={STAR_LIT_SRC} alt="" className="vres-unlock-star" aria-hidden="true" />
                <span>{DIFFICULTY_CONFIG[unlockedDifficulty].label} Mode Unlocked</span>
                <img src={STAR_LIT_SRC} alt="" className="vres-unlock-star" aria-hidden="true" />
              </div>
            )}
          </header>

          <div className={`vres-body${victory ? '' : ' no-rewards'}`}>
            <section className="vres-mvp">
              <div className="vres-portrait-stage">
                <span className="vres-orbit-ring" aria-hidden="true" />
                <MvpPortrait char={char} assets={assets} />
                {victory && (
                  <div className={`vres-rank-seal rank-${rank.toLowerCase()}`} aria-label={`Rank ${rank}`}>
                    <span className="vres-rank-letter">{rank}</span>
                    <span className="vres-rank-caption">Rank</span>
                  </div>
                )}
              </div>

              <div className="vres-mvp-name">{character.name}</div>
              <div className="vres-mvp-class">{character.className}</div>
              <div className="vres-mvp-level">
                Lv. {level}
                {stats.expGained > 0 && (
                  <span className={expCount.done ? 'is-landed' : ''}>
                    {' '}(+{formatNumber(expCount.value)} EXP)
                  </span>
                )}
              </div>
              {victory && (
                <div className="vres-rank-note">
                  {RANK_COPY[rank] ?? `${rank}-Rank Clear`}
                </div>
              )}
            </section>

            <section className="vres-stats" aria-label="Run statistics">
              <PerformanceChart scorePct={compositeScore} metrics={metrics} victory={victory} />

              <div className="vres-stat-list">
                <StatRow
                  icon={ICONS.time}
                  label="Clear Time"
                  value={formatTime(stats.clearTime)}
                  countTo={stats.clearTime}
                  format={formatTime}
                  delay={0.26}
                  fill={stats.clearTime > 0 ? parTime / stats.clearTime : 0}
                  badge={isRecord ? 'New Record' : undefined}
                  tone="amber"
                />
                <StatRow
                  icon={ICONS.damage}
                  label="Damage Dealt"
                  value={formatNumber(stats.damageDealt)}
                  countTo={stats.damageDealt}
                  delay={0.34}
                  fill={stats.damageDealt / Math.max(1000, stageGoal * 3000)}
                  tone="gold"
                />
                <StatRow
                  icon={ICONS.combo}
                  label="Max Combo"
                  value={formatNumber(stats.maxCombo)}
                  countTo={stats.maxCombo}
                  delay={0.42}
                  fill={stats.maxCombo / 60}
                  tone="rose"
                />
                <StatRow
                  icon={ICONS.taken}
                  label="Damage Taken"
                  value={formatNumber(stats.damageTaken)}
                  countTo={stats.damageTaken}
                  delay={0.5}
                  fill={stats.damageTaken / damagePool}
                  tone="cyan"
                />
                <StatRow
                  icon={ICONS.demons}
                  label="Demons Slain"
                  value={formatNumber(stats.demonsSlain + stats.bossesSlain)}
                  countTo={stats.demonsSlain + stats.bossesSlain}
                  delay={0.58}
                  fill={(stats.demonsSlain + stats.bossesSlain) / Math.max(1, stageGoal)}
                  subtext={`${formatNumber(stats.demonsSlain)} minions · ${formatNumber(stats.bossesSlain)} boss${stats.bossesSlain === 1 ? '' : 'es'} defeated`}
                  tone="violet"
                />
                <StatRow
                  icon={ICONS.skills}
                  label="Skills Cast"
                  value={formatNumber(stats.skillsCast)}
                  countTo={stats.skillsCast}
                  delay={0.66}
                  fill={stats.skillsCast / 50}
                  subtext={`Ultimate cast ×${formatNumber(stats.ultimatesCast)}`}
                  tone="cyan"
                />
                <StatRow
                  icon={ICONS.shadowArt}
                  label="Shadow Art Charge"
                  value={formatNumber(stats.shadowArtCharge)}
                  countTo={stats.shadowArtCharge}
                  delay={0.74}
                  fill={stats.shadowArtCharge / 1600}
                  tone="violet"
                />
              </div>

              <LordFightLog records={stats.bossLog ?? []} />
            </section>

            {victory && (() => {
              const diffMult = difficulty === 'hell' ? 1.3 : difficulty === 'normal' ? 1.0 : 0.8;
              const demonsCount = Math.max(0, Math.floor(stats.demonsSlain || 0));
              const bossesCount = Math.max(0, Math.floor(stats.bossesSlain || 0));
              const realEssence = Math.round((demonsCount * 8 + bossesCount * 65 + 90) * diffMult);
              const spoils = [
                { name: 'Demon Essence', color: '#38bdf8', amount: `+${realEssence.toLocaleString()}`, countTo: realEssence, prefix: '+' },
                ...(bossesCount > 0
                  ? [{ name: 'Lord Bounty Bonus', color: '#f6d58a', amount: `+${Math.round(bossesCount * 65 * diffMult)}`, countTo: Math.round(bossesCount * 65 * diffMult), prefix: '+', tag: 'BOSS' }]
                  : []),
                { name: 'Missions & Medals', color: '#c084fc', amount: 'Check Board' },
              ];
              return (
              <aside className="vres-rewards" aria-label="Spoils and progression">
                <div className="vres-section-head">
                  <span>Spoils Earned</span>
                  <em>{DIFFICULTY_CONFIG[difficulty].label}</em>
                </div>
                <ul className="vres-reward-list">
                  {spoils.map((reward, index) => (
                    <li
                      key={reward.name}
                      className="vres-reward-row"
                      style={
                        {
                          '--vres-delay': `${0.48 + index * 0.1}s`,
                          '--reward-color': reward.color,
                        } as CSSProperties
                      }
                    >
                      <span className="vres-reward-dot" aria-hidden="true" />
                      <span className="vres-reward-name">{reward.name}</span>
                      {'tag' in reward && reward.tag && <span className="vres-reward-tag">{reward.tag}</span>}
                      <RewardAmount
                        amount={reward.amount}
                        countTo={'countTo' in reward ? reward.countTo : undefined}
                        prefix={'prefix' in reward ? reward.prefix : undefined}
                        delay={0.48 + index * 0.1}
                      />
                    </li>
                  ))}
                </ul>

                <div className="vres-xp-block">
                  <div className="vres-section-head">
                    <span>Hunter Progression</span>
                    <em>Lv. {stats.levelAtStart} {level > stats.levelAtStart ? `→ Lv. ${level}` : `· Lv. ${level}`}</em>
                  </div>
                  <div className="vres-track vres-xp-track" aria-hidden="true" style={{ '--vres-fill': xpPct.toFixed(3), '--vres-delay': '0.78s' } as CSSProperties}>
                    <span className="vres-track-fill">
                      <i className="vres-track-spark" />
                    </span>
                  </div>
                  <div className={`vres-xp-words${xpCount.done ? ' is-landed' : ''}`}>
                    {formatNumber(xpCount.value)} / {formatNumber(nextXp)} EXP
                  </div>
                </div>
              </aside>
              );
            })()}
          </div>

          <footer className="vres-actions">
            <button type="button" className="vres-link" data-sfx="toggle" onClick={onReturnCamp}>
              ← Return to Camp
            </button>
            <button type="button" className="vres-link" data-sfx="toggle" onClick={onReplay}>
              {victory ? 'Replay Stage' : 'Retry Stage'}
            </button>
            {onNextStage && (
              <button type="button" className="vres-cta" onClick={onNextStage}>
                <span>Next Stage</span>
                <span aria-hidden="true">→</span>
              </button>
            )}
          </footer>
        </div>
      </div>
    </div>
  );
}
