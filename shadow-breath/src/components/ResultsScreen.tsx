import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { AudioManager } from '../audio';
import { assetUrl, loadedImageHeight, loadedImageWidth, type AssetLibrary } from '../game/assets';
import { CurrencyIcon } from './CurrencyIcon';
import { computeRunCoinsEarned } from '../game/shop';
import { CHARACTERS, STATE_ATLASES, backdropForStage, stageContentFor } from '../game/config';
import { DIFFICULTY_CONFIG, rankFor, type DifficultyId } from '../game/difficulty';
import type { MissionSnapshot } from '../game/missions';
import { EQUIP_RARITY_META, type EquipTemplate } from '../game/equipment';
import type { AmbientParticlesMode } from '../game/graphicsSettings';
import { frameGate, previewCapMs } from '../game/frameGate';
import { drawCharacterPreview } from '../game/renderer';
import type { BossFightRecord, CharacterId, GameMode, RunStats } from '../game/types';

interface ResultsScreenProps {
  char: CharacterId;
  /** Optional Story companion hero posing cinematically alongside the player on Victory/Defeat. */
  companionChar?: CharacterId | null;
  companionLoot?: {
    char: CharacterId;
    xp: number;
    coins: number;
    essence: number;
    wonGear: Array<{ name: string; winner: CharacterId }>;
  } | null;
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
  /** Story clear CTA: exit dungeon straight to the World Map to animate hero progress & claim mission rewards. */
  onExitDungeon?: () => void;
  survivalBestScore?: number;
  survivalBestWave?: number;
  /** The wave / lord this run started at. Above 1 means it cannot set records. */
  entryStage?: number;
  /** Non-null when this clear unlocked a harder difficulty tier. */
  unlockedDifficulty?: DifficultyId | null;
  /** Suppresses global Enter action while a higher-z modal (unlock overlay) is visible. */
  suppressEnterShortcut?: boolean;
  /** Optional completed/active mission for this level so Victory can claim it inline. */
  levelMission?: MissionSnapshot | null;
  onClaimMission?: (missionId: string) => void;
  /** Unspent manual stat points for this hero (shown as a growth cue on Defeat). */
  unspentStatPoints?: number;
  /** Optional gear drop rolled on Victory. */
  droppedItems?: EquipTemplate[];
  /** Actual Sakura Mon coins collected from drops during the run (excl. completion bonus). */
  coinsCollected?: number;
  /** Exact total coins banked at run end (incl. completion bonus & overflow). */
  coinsEarnedOverride?: number;
  /** Exact total essence banked at run end (incl. Armory bonus & overflow). */
  essenceEarnedOverride?: number;
  /** Pet fragments dropped this run, shown with the fragment crystal icon. */
  petFragmentsDropped?: Array<{ petId: string; name: string; amount: number }>;
}

const COMPANION_DUO_QUOTES: Readonly<Record<string, string>> = {
  'asta+lumi': 'Lumi: “Hear that? Beyond the seals, the seventh bell still answers.”',
  'asta+hana': 'Hana: “Wisteria pollen… our blossoms remember the same garden.”',
  'hana+lumi': 'Hana: “A hundred years later, and you still don’t wait for me.”',
  'asta+theo': 'Theo: “If the Frontier’s bells fall silent, mine will ring twice as loud.”',
  'gwyn+vexa': 'Vexa: “That coin bears a dead king’s mint-mark — your legion’s?”',
  'jorux+ren': 'Ren: “Something across the eastern sea smells like brimstone.”',
};

const STAR_LIT_SRC = assetUrl('ui/star-lit.webp');
const STAR_DIM_SRC = assetUrl('ui/star-dim.webp');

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
function useCountUp(target: number, delayMs = 0, durationMs = 1050, skip = false): { value: number; done: boolean } {
  const [state, setState] = useState(() => (
    skip || prefersReducedMotion()
      ? { value: target, done: true }
      : { value: 0, done: false }
  ));

  useEffect(() => {
    if (skip || prefersReducedMotion()) {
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
  }, [target, delayMs, durationMs, skip]);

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

function MvpPortrait({
  char,
  assets,
  victory = true,
  finalVictory = false,
  skip = false,
}: {
  char: CharacterId;
  /** Optional Story companion hero posing cinematically alongside the player on Victory/Defeat. */
  companionChar?: CharacterId | null;
  companionLoot?: {
    char: CharacterId;
    xp: number;
    coins: number;
    essence: number;
    wonGear: Array<{ name: string; winner: CharacterId }>;
  } | null;
  assets: AssetLibrary;
  victory?: boolean;
  finalVictory?: boolean;
  skip?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return undefined;

    if (victory) {
      const victoryPose = finalVictory ? 'celebrate' : 'battle';
      let frame = 0;
      let dueAt = 0;
      const capMs = previewCapMs();
      const draw = (timestamp: number) => {
        const gate = frameGate(dueAt, timestamp, capMs);
        dueAt = gate.dueAt;
        if (gate.draw) drawCharacterPreview(context, char, assets, timestamp, 'full', undefined, victoryPose);
        frame = requestAnimationFrame(draw);
      };
      frame = requestAnimationFrame(draw);
      return () => cancelAnimationFrame(frame);
    }

    const meta = STATE_ATLASES[char];
    if (!meta) {
      drawCharacterPreview(context, char, assets, 0);
      return undefined;
    }

    let cancelled = false;
    let raf = 0;
    const startAt = performance.now();
    const frameMs = 220;
    const lastIdx = Math.max(0, meta.columns - 1);

    const drawDeathFrame = (idx: number) => {
      const img = assets.get(meta.asset);
      context.clearRect(0, 0, canvas.width, canvas.height);
      if (!img) {
        drawCharacterPreview(context, char, assets, 0);
        return false;
      }
      const imgW = loadedImageWidth(img);
      const imgH = loadedImageHeight(img);
      const cellW = imgW / meta.columns;
      const cellH = imgH / meta.rows;
      const row = meta.rowMap.death;

      // Subtle grounded contact shadow beneath the fallen hero
      context.save();
      context.translate(canvas.width / 2, canvas.height - 28);
      context.scale(1, 0.2);
      const shadow = context.createRadialGradient(0, 0, 12, 0, 0, 175);
      shadow.addColorStop(0, 'rgba(0,0,0,0.58)');
      shadow.addColorStop(1, 'rgba(0,0,0,0)');
      context.fillStyle = shadow;
      context.beginPath();
      context.arc(0, 0, 175, 0, Math.PI * 2);
      context.fill();
      context.restore();

      const drawSize = canvas.width * 0.92;
      const dx = (canvas.width - drawSize) / 2;
      const dy = canvas.height - drawSize - 10;
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = 'high';
      context.drawImage(img, idx * cellW, row * cellH, cellW, cellH, dx, dy, drawSize, drawSize);
      return true;
    };

    const tick = (now: number) => {
      if (cancelled) return;
      const idx = skip || prefersReducedMotion()
        ? lastIdx
        : Math.min(lastIdx, Math.floor((now - startAt) / frameMs));
      const drawn = drawDeathFrame(idx);
      if (!drawn || idx < lastIdx) {
        raf = requestAnimationFrame(tick);
      }
    };

    void assets.ensureLoaded(meta.asset).then(() => {
      if (!cancelled) raf = requestAnimationFrame(tick);
    });
    raf = requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
  }, [assets, char, skip, victory]);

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
  skip = false,
}: {
  stars: number;
  audio?: AudioManager;
  size?: 'lg' | 'sm';
  label?: string;
  skip?: boolean;
}) {
  const [stamped, setStamped] = useState<boolean[]>(() => (
    skip || prefersReducedMotion() ? [true, true, true] : [false, false, false]
  ));

  useEffect(() => {
    if (skip) {
      setStamped([true, true, true]);
      return undefined;
    }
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
  }, [audio, size, skip, stars]);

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
export function LordFightLog({ records }: { records: BossFightRecord[] }) {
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

const RESULT_QUOTES: Readonly<Record<CharacterId, { victory: readonly [string, string]; defeat: readonly [string, string] }>> = {
  yuki: {
    victory: ['The cold... prevails.', 'Done. Sheathe the blade.'],
    defeat: ['The cold... takes me...', 'My blade... rests here now.'],
  },
  ren: {
    victory: ['Nothing left but ashes.', 'Heh… barely broke a sweat!'],
    defeat: ['No… my flame… is fading…', "Gah… I couldn't… hold on…"],
  },
  zeko: {
    victory: ['Ha! Told you I was too fast.', 'All charged up and nowhere to go.'],
    defeat: ['No way… caught… off guard…', "Ugh… my spark's… out…"],
  },
  lumi: {
    victory: ['Peace returns once more.', 'See? The dawn always wins.'],
    defeat: ['My light… is fading… forgive me…', "Ah… I'm… falling…"],
  },
  theo: {
    victory: ['Hah! Good job, Pebble — you earned a shiny rock.', 'Still standing. Just like always.'],
    defeat: ["Run… Pebble… I'm… sorry…", 'Ugh… the mountain… falls…'],
  },
  vexa: {
    victory: ['All bark, no shadow. Well done, Grimm.', 'Heh… did you really think the light would save you?'],
    defeat: ['No… the dark… is taking me…', 'Grimm… back to the void…'],
  },
  hana: {
    victory: ["All done already? And my hair didn't even move.", 'Rest under the moonlight. You fought well.'],
    defeat: ['My lotus… is closing…', 'Ah… time to… sleep…'],
  },
  jorux: {
    victory: ['The stars bowed to their rightful master.', 'A flawless performance, wouldn’t you say?'],
    defeat: ['My sigils… shattered…', 'Even a noble star must dim…'],
  },
  asta: {
    victory: ['A single clover still blooms through the dark!', 'Everyone safe? Take a deep breath with me.'],
    defeat: ['My clovers… faded…', 'Hold on… I can still mend this…'],
  },
  gwyn: {
    victory: ['Return to the dark. You served well.', 'Their war ended. Mine only grows stronger.'],
    defeat: ['The lantern… dims…', 'Not yet… the shadows still answer me…'],
  },
};

export function ResultsScreen({
  char, companionChar = null, companionLoot = null, mode, difficulty = 'easy', stage, victory, finalVictory, stats, level, maxHp, xp, nextXp, stageGoal,
  assets, audio, ambientParticles: _ambientParticles = 'full', onReturnCamp, onReplay, onNextStage, onExitDungeon, survivalBestScore = 0, survivalBestWave = 0, entryStage = 1, unlockedDifficulty = null, suppressEnterShortcut = false,
  levelMission = null, onClaimMission, unspentStatPoints = 0, droppedItems = [], coinsCollected,
  coinsEarnedOverride, essenceEarnedOverride, petFragmentsDropped,
}: ResultsScreenProps) {
  const isEntryRun = (entryStage ?? 1) > 1;
  const character = CHARACTERS[char];
  const stageContent = stageContentFor(stage);
  const diffCfg = DIFFICULTY_CONFIG[difficulty];
  const { rank, stars } = rankFor(stats, stageGoal, maxHp, mode === 'survival' ? stage : 1);
  const [isRecord, setIsRecord] = useState(false);
  const [animSkipped, setAnimSkipped] = useState(() => prefersReducedMotion());
  const [showDetails, setShowDetails] = useState(false);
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
      if (event.repeat) return;
      if (event.key === ' ') {
        setAnimSkipped(true);
        return;
      }
      if (event.key !== 'Enter') return;
      if (mode === 'story' && victory && onExitDungeon) onExitDungeon();
      else if (onNextStage) onNextStage();
      else if (!victory) onReplay();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, onExitDungeon, onNextStage, onReplay, suppressEnterShortcut, victory]);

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

  const expCount = useCountUp(stats.expGained, 180, 1220, animSkipped);
  const xpCount = useCountUp(xp, 160, 1250, animSkipped);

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

  const diffMult = difficulty === 'hell' ? 1.3 : difficulty === 'normal' ? 1.0 : 0.8;
  const demonsCount = Math.max(0, Math.floor(stats.demonsSlain || 0));
  const bossesCount = Math.max(0, Math.floor(stats.bossesSlain || 0));
  const computedEssence = Math.round((demonsCount * 8 + bossesCount * 65 + (victory ? 90 : 20)) * diffMult);
  const realEssence = essenceEarnedOverride !== undefined
    ? Math.max(0, Math.round(essenceEarnedOverride))
    : computedEssence;
  const completionBonusCoins = mode === 'training' ? 0 : Math.round((victory ? 120 : 25) * diffMult);
  const realCoins = mode === 'training'
    ? 0
    : coinsEarnedOverride !== undefined
      ? Math.max(0, Math.round(coinsEarnedOverride))
      : coinsCollected !== undefined
        ? Math.max(0, Math.round(coinsCollected)) + completionBonusCoins
        : computeRunCoinsEarned(demonsCount, bossesCount, victory, difficulty ?? 'normal', mode);
  const lastBoss = [...(stats.bossLog ?? [])].reverse().find((b) => !b.slain && b.maxHp > 0);
  const pctLeft = lastBoss
    ? Math.max(1, Math.round((1 - Math.min(1, lastBoss.damageDealt / lastBoss.maxHp)) * 100))
    : null;
  const tip = stageContent.tips?.[0] ?? 'Weave skills between combos and dodge red telegraphs.';
  const heroQuotes = RESULT_QUOTES[char];
  const quotePool = victory ? heroQuotes.victory : heroQuotes.defeat;
  const quoteIndex = Math.floor(stats.clearTime + stats.demonsSlain) % quotePool.length;
  const quoteLine = quotePool[quoteIndex];

  // Speak the exact matching victory/defeat line shown beneath the portrait.
  useEffect(() => {
    if (!audio) return;
    audio.playVoice(victory ? 'victory' : 'death', 0.55, char, quoteIndex);
  }, [audio, char, quoteIndex, victory]);

  return (
    <div
      className={`vres-overlay${victory ? ' is-victory' : ' is-defeat'}${animSkipped ? ' is-skipped' : ''}`}
      role="dialog"
      aria-label={victory ? 'Stage clear results' : 'Run results'}
      onClick={() => {
        // Tap anywhere skips the reveal. Not a dismiss — the screen is not
        // closing — so the tactile tick rather than the closing whoosh.
        if (animSkipped) return;
        audio?.uiCue('press');
        setAnimSkipped(true);
      }}
    >
      <div
        className="vres-backdrop-art"
        style={{ backgroundImage: `url("${assetUrl(backdropFile)}")` }}
        aria-hidden="true"
      />
      <div className="vres-veil" aria-hidden="true" />

      <div className="vres-gfd-shell">
        <div className="vres-gfd-main">
          <div className="vres-hero-anchor">
            {companionChar && companionChar !== char ? (
              <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'center', position: 'relative' }}>
                <div style={{ transform: 'translateX(26px) scale(0.84)', opacity: victory ? 0.96 : 0.78, filter: victory ? 'none' : 'saturate(0.65)' }}>
                  <MvpPortrait char={companionChar} assets={assets} victory={victory} finalVictory={finalVictory} skip={animSkipped} />
                </div>
                <div style={{ position: 'relative', zIndex: 2, marginLeft: '-52px' }}>
                  <MvpPortrait char={char} assets={assets} victory={victory} finalVictory={finalVictory} skip={animSkipped} />
                </div>
              </div>
            ) : (
              <MvpPortrait char={char} assets={assets} victory={victory} finalVictory={finalVictory} skip={animSkipped} />
            )}
            <blockquote
              className="vres-hero-quote"
              title="Click to replay voice line"
              onClick={(e) => {
                e.stopPropagation();
                audio?.playVoice(victory ? 'victory' : 'death', 0, char, quoteIndex);
              }}
            >
              “{quoteLine}”
            </blockquote>
            {victory && companionChar && companionChar !== char && (() => {
              const pairKey = [char, companionChar].sort().join('+');
              const duoLine = COMPANION_DUO_QUOTES[pairKey];
              return duoLine ? (
                <p style={{ margin: '4px 0 0', fontSize: '11px', fontStyle: 'italic', color: 'rgba(196, 181, 253, 0.92)', textAlign: 'center', maxWidth: '300px' }}>
                  {duoLine}
                </p>
              ) : null;
            })()}
          </div>

          <div className="vres-content">
            <header className="vres-header">
              <h1 className="vres-title">{victory ? 'Victory' : 'Defeat'}</h1>
              <p className="vres-subtitle">
                <span>{subtitle}</span>
                <span aria-hidden="true"> · </span>
                <span style={{ color: diffCfg.color }}>{diffCfg.label}</span>
                {victory && (
                  <>
                    <span aria-hidden="true"> · </span>
                    <span className="vres-rank-inline">Rank {rank}</span>
                  </>
                )}
              </p>
              {isEntryRun && (
                <p className="vres-entry-note">
                  Entry run started at {mode === 'survival' ? 'wave' : 'lord'} {entryStage}. Not ranked.
                </p>
              )}
              {victory && (
                <div className="vres-stars-row">
                  <CustomStars stars={stars} audio={audio} size="lg" skip={animSkipped} label={`${stars} of 3 victory stars`} />
                </div>
              )}
              {companionChar && companionChar !== char && companionLoot && (
                <div style={{ margin: '6px 0 0', display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '11px', color: '#cbd5e1' }}>
                  <span style={{ color: '#86efac', fontWeight: 700 }}>
                    80/20 Share · {CHARACTERS[companionChar].name}: +{companionLoot.xp} XP · {companionLoot.coins} Coins · {companionLoot.essence} Essence
                  </span>
                  {companionLoot.wonGear.length > 0 && (
                    <span style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', justifyContent: 'center' }}>
                      {companionLoot.wonGear.map((g, idx) => (
                        <span
                          key={`${g.name}-${idx}`}
                          style={{
                            padding: '2px 8px',
                            borderRadius: '999px',
                            border: `1px solid ${CHARACTERS[g.winner].color}`,
                            background: 'rgba(8,15,28,0.75)',
                            color: CHARACTERS[g.winner].color,
                            fontSize: '10px',
                            fontWeight: 800,
                          }}
                        >
                          {g.name} → Won by {CHARACTERS[g.winner].name}
                        </span>
                      ))}
                    </span>
                  )}
                </div>
              )}
              {unlockedDifficulty && (
                <p
                  className="vres-unlock-note"
                  role="status"
                  style={{ color: DIFFICULTY_CONFIG[unlockedDifficulty].color }}
                >
                  {DIFFICULTY_CONFIG[unlockedDifficulty].label} mode unlocked.
                </p>
              )}
            </header>

            <div className="vres-tabs" role="tablist" aria-label="Result breakdown">
              <button
                type="button"
                role="tab"
                aria-selected={!showDetails}
                data-sfx="toggle"
                className={`vres-tab${!showDetails ? ' is-active' : ''}`}
                onClick={(e) => { e.stopPropagation(); setShowDetails(false); }}
              >
                Overview
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={showDetails}
                data-sfx="toggle"
                className={`vres-tab${showDetails ? ' is-active' : ''}`}
                onClick={(e) => { e.stopPropagation(); setShowDetails(true); }}
              >
                Details
              </button>
            </div>

            {!showDetails ? (
              <div className="vres-overview">
                <div className="vres-kpis">
                  <div className="vres-kpi">
                    <span className="vres-kpi-val">{formatTime(stats.clearTime)}</span>
                    <span className="vres-kpi-label">time</span>
                  </div>
                  <div className="vres-kpi">
                    <span className="vres-kpi-val">{formatNumber(stats.maxCombo)}</span>
                    <span className="vres-kpi-label">max combo</span>
                  </div>
                  <div className="vres-kpi">
                    <span className="vres-kpi-val">{formatNumber(stats.damageTaken)}</span>
                    <span className="vres-kpi-label">taken</span>
                  </div>
                </div>

                {!victory && (
                  <div className="vres-coach">
                    {lastBoss && pctLeft !== null && (
                      <p className="vres-near-miss">
                        So close. {lastBoss.name} had <strong>{pctLeft}% HP</strong> remaining.
                      </p>
                    )}
                    <p className="vres-coach-tip">Tip: {tip}</p>
                    {unspentStatPoints > 0 && (
                      <p className="vres-stat-hint">
                        {unspentStatPoints} unspent stat point{unspentStatPoints === 1 ? '' : 's'} waiting at camp.
                      </p>
                    )}
                  </div>
                )}

                <div className="vres-ledger">
                  <div className="vres-ledger-row">
                    <span className="ui-currency-inline">
                      <CurrencyIcon kind="essence" size={16} />
                      {victory ? 'Demon Essence' : 'Consolation Essence'}
                    </span>
                    <RewardAmount amount={`+${realEssence.toLocaleString()}`} countTo={realEssence} prefix="+" delay={0.3} />
                  </div>
                  {realCoins > 0 && (
                    <div className="vres-ledger-row">
                      <span className="ui-currency-inline">
                        <CurrencyIcon kind="coin" size={16} />
                        Sakura Mon Coins
                      </span>
                      <RewardAmount amount={`+${realCoins.toLocaleString()}`} countTo={realCoins} prefix="+" delay={0.38} />
                    </div>
                  )}
                  {(petFragmentsDropped ?? []).map((drop, idx) => (
                    <div className="vres-ledger-row vres-drop-row" key={`frag-${drop.petId}-${idx}`}>
                      <span className="ui-currency-inline">
                        <CurrencyIcon kind="fragment" size={16} />
                        <span>{drop.name} Fragments</span>
                      </span>
                      <RewardAmount amount={`+${drop.amount}`} countTo={drop.amount} prefix="+" delay={0.42 + idx * 0.05} />
                    </div>
                  ))}
                  {droppedItems.map((item, idx) => (
                    <div className="vres-ledger-row vres-drop-row" key={`${item.id}-${idx}`}>
                      <span className="vres-drop-label">
                        <img src={assetUrl(item.icon)} alt="" aria-hidden="true" className="vres-drop-icon" />
                        <span style={{ color: EQUIP_RARITY_META[item.rarity].color }}>{item.name}</span>
                      </span>
                      <span className="vres-ledger-val" style={{ color: EQUIP_RARITY_META[item.rarity].color }}>
                        {EQUIP_RARITY_META[item.rarity].label}
                      </span>
                    </div>
                  ))}
                  {levelMission && (
                    <div className="vres-ledger-row">
                      <span>{levelMission.def.title}</span>
                      {levelMission.claimed ? (
                        <span className="vres-claimed-text">Claimed</span>
                      ) : levelMission.complete && onClaimMission ? (
                        <button
                          type="button"
                          className="vres-claim-link ui-currency-inline"
                          data-sfx="custom"
                          onClick={(e) => {
                            e.stopPropagation();
                            audio?.playLevelUp();
                            onClaimMission(levelMission.def.id);
                          }}
                        >
                          Claim <CurrencyIcon kind="essence" size={13} /> +{levelMission.def.reward.essence}
                        </button>
                      ) : (
                        <span className="vres-ledger-val">{levelMission.progress}/{levelMission.def.target}</span>
                      )}
                    </div>
                  )}
                </div>

                <div className="vres-xp-row">
                  <div className="vres-xp-meta">
                    <span>
                      {character.name} · Lv. {stats.levelAtStart}
                      {level > stats.levelAtStart ? ` → ${level}` : ''}
                    </span>
                    <span className={`vres-xp-num${xpCount.done ? ' is-landed' : ''}`}>
                      {formatNumber(xpCount.value)} / {formatNumber(nextXp)} EXP
                      {stats.expGained > 0 ? ` (+${formatNumber(expCount.value)})` : ''}
                    </span>
                  </div>
                  <div className="vres-xp-track" aria-hidden="true">
                    <span className="vres-xp-fill" style={{ transform: `scaleX(${xpPct.toFixed(3)})` }} />
                  </div>
                </div>
              </div>
            ) : (
              <div className="vres-details-pane" onClick={(e) => e.stopPropagation()}>
                <PerformanceChart scorePct={compositeScore} metrics={metrics} victory={victory} />
                <div className="vres-stat-list">
                  <StatRow
                    icon={ICONS.time}
                    label="Clear time"
                    value={formatTime(stats.clearTime)}
                    countTo={stats.clearTime}
                    format={formatTime}
                    delay={0.05}
                    fill={stats.clearTime > 0 ? parTime / stats.clearTime : 0}
                    badge={isRecord ? 'New record' : undefined}
                    tone="amber"
                  />
                  <StatRow
                    icon={ICONS.damage}
                    label="Damage dealt"
                    value={formatNumber(stats.damageDealt)}
                    countTo={stats.damageDealt}
                    delay={0.1}
                    fill={stats.damageDealt / Math.max(1000, stageGoal * 3000)}
                    tone="gold"
                  />
                  <StatRow
                    icon={ICONS.combo}
                    label="Max combo"
                    value={formatNumber(stats.maxCombo)}
                    countTo={stats.maxCombo}
                    delay={0.15}
                    fill={stats.maxCombo / 60}
                    tone="rose"
                  />
                  <StatRow
                    icon={ICONS.taken}
                    label="Damage taken"
                    value={formatNumber(stats.damageTaken)}
                    countTo={stats.damageTaken}
                    delay={0.2}
                    fill={stats.damageTaken / damagePool}
                    tone="cyan"
                  />
                  <StatRow
                    icon={ICONS.demons}
                    label="Demons slain"
                    value={formatNumber(stats.demonsSlain + stats.bossesSlain)}
                    countTo={stats.demonsSlain + stats.bossesSlain}
                    delay={0.25}
                    fill={(stats.demonsSlain + stats.bossesSlain) / Math.max(1, stageGoal)}
                    subtext={`${formatNumber(stats.demonsSlain)} minions · ${formatNumber(stats.bossesSlain)} boss${stats.bossesSlain === 1 ? '' : 'es'}`}
                    tone="violet"
                  />
                  <StatRow
                    icon={ICONS.skills}
                    label="Skills cast"
                    value={formatNumber(stats.skillsCast)}
                    countTo={stats.skillsCast}
                    delay={0.3}
                    fill={stats.skillsCast / 50}
                    subtext={`Ultimate ×${formatNumber(stats.ultimatesCast)}`}
                    tone="cyan"
                  />
                  <StatRow
                    icon={ICONS.shadowArt}
                    label="Shadow Art charge"
                    value={formatNumber(stats.shadowArtCharge)}
                    countTo={stats.shadowArtCharge}
                    delay={0.35}
                    fill={stats.shadowArtCharge / 1600}
                    tone="violet"
                  />
                </div>
                <LordFightLog records={stats.bossLog ?? []} />
              </div>
            )}
          </div>
        </div>

        <footer className="vres-actions">
          <div className="vres-actions-left">
            <button type="button" className="vres-link" data-sfx="toggle" onClick={onReturnCamp}>
              Return to camp
            </button>
            {(onNextStage || (mode === 'story' && victory && onExitDungeon)) && (
              <button type="button" className="vres-link" data-sfx="toggle" onClick={onReplay}>
                Replay stage
              </button>
            )}
          </div>
          {mode === 'story' && victory && onExitDungeon ? (
            <button type="button" className="vres-cta" onClick={onExitDungeon}>
              Exit Dungeon
            </button>
          ) : onNextStage ? (
            <button type="button" className="vres-cta" onClick={onNextStage}>
              Next stage
            </button>
          ) : (
            <button type="button" className="vres-cta" onClick={onReplay}>
              {victory ? 'Replay stage' : 'Retry stage'}
            </button>
          )}
        </footer>
      </div>
    </div>
  );
}
