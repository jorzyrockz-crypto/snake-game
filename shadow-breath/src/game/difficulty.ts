import { ABYSS_WAVE_COUNT, STORY_CHAPTERS } from './config';
import type { GameMode, RunStats } from './types';
import { isDevUnlocked } from './devUnlocks';

export type DifficultyId = 'easy' | 'normal' | 'hell';

export const DIFFICULTY_ORDER: readonly DifficultyId[] = ['easy', 'normal', 'hell'];

export type ChapterStarsMap = Record<DifficultyId, Record<number, number>>;

export interface DifficultyConfig {
  id: DifficultyId;
  label: string;
  badge: string;
  color: string;
  enemyHpMul: number;
  enemyFlatHpBonus: number;
  enemyDmgMul: number;
  bossHpMul: number;
  enemySpeedMul: number;
  windupMul: number;
  recoverMul: number;
  attackCdMul: number;
  projectileSpeedMul: number;
  bossPhaseTwoFrac: number;
  bossUltFrac: number;
  eliteChance: number;
  /** Pre-boss wave kill arrays for Story Chapters 1..6. */
  storyWaves: Readonly<Record<number, readonly number[]>>;
  /** Number of pre-boss waves inside each Endless Survival arena wave. */
  survivalWaveCount: number;
  /** Optional prerequisite difficulty requiring 3 stars on all 6 Story chapters. */
  requires?: DifficultyId;
  unlockHint: string;
}

export const DIFFICULTY_CONFIG: Readonly<Record<DifficultyId, DifficultyConfig>> = {
  easy: {
    id: 'easy',
    label: 'Easy',
    badge: 'EASY',
    color: '#7dd3fc',
    enemyHpMul: 0.85,
    enemyFlatHpBonus: 50,
    enemyDmgMul: 0.75,
    bossHpMul: 0.85,
    enemySpeedMul: 0.95,
    windupMul: 1.1,
    recoverMul: 1.1,
    attackCdMul: 1.12,
    projectileSpeedMul: 0.92,
    bossPhaseTwoFrac: 0.45,
    bossUltFrac: 0.2,
    eliteChance: 0,
    storyWaves: {
      1: [10, 12, 12],      // 3 waves -> 34 kills
      2: [8, 8],          // 2 waves -> 16 kills
      3: [7, 8, 9],       // 3 waves -> 24 kills
      4: [8, 9, 10],      // 3 waves -> 27 kills
      5: [9, 10, 11],     // 3 waves -> 30 kills
      6: [10, 11, 12],    // 3 waves -> 33 kills
    },
    survivalWaveCount: 2,
    unlockHint: 'Always unlocked',
  },
  normal: {
    id: 'normal',
    label: 'Normal',
    badge: 'NORMAL',
    color: '#fbbf24',
    enemyHpMul: 1.0,
    enemyFlatHpBonus: 200,
    enemyDmgMul: 1.0,
    bossHpMul: 1.0,
    enemySpeedMul: 1.0,
    windupMul: 1.0,
    recoverMul: 1.0,
    attackCdMul: 1.0,
    projectileSpeedMul: 1.0,
    bossPhaseTwoFrac: 0.5,
    bossUltFrac: 0.25,
    eliteChance: 0.05,
    storyWaves: {
      1: [12, 14, 14],        // 3 waves -> 40 kills
      2: [8, 10, 10],         // 3 waves -> 28 kills
      3: [8, 9, 10, 10],      // 4 waves -> 37 kills
      4: [10, 10, 12, 12],    // 4 waves -> 44 kills
      5: [9, 10, 10, 11, 12], // 5 waves -> 52 kills
      6: [10, 11, 12, 12, 13],// 5 waves -> 58 kills
    },
    survivalWaveCount: 3,
    requires: 'easy',
    unlockHint: 'Clear all 6 Story chapters in Easy mode',
  },
  hell: {
    id: 'hell',
    label: 'Hell',
    badge: 'HELL',
    color: '#fb7185',
    enemyHpMul: 1.85,
    enemyFlatHpBonus: 500,
    enemyDmgMul: 1.3,
    bossHpMul: 1.3,
    enemySpeedMul: 1.12,
    windupMul: 0.84,
    recoverMul: 0.78,
    attackCdMul: 0.8,
    projectileSpeedMul: 1.18,
    bossPhaseTwoFrac: 0.6,
    bossUltFrac: 0.33,
    eliteChance: 0.22,
    storyWaves: {
      1: [14, 15, 16, 17],          // 4 waves -> 62 kills
      2: [9, 10, 11, 12],           // 4 waves -> 42 kills
      3: [9, 10, 11, 12, 12],       // 5 waves -> 54 kills
      4: [10, 11, 12, 13, 14],      // 5 waves -> 60 kills
      5: [10, 11, 12, 12, 13, 14],  // 6 waves -> 72 kills
      6: [11, 12, 13, 13, 14, 15],  // 6 waves -> 78 kills
    },
    survivalWaveCount: 4,
    requires: 'normal',
    unlockHint: 'Earn ★★★ on all 6 Story chapters in Easy & Normal',
  },
};

export function emptyChapterStars(): ChapterStarsMap {
  return { easy: {}, normal: {}, hell: {} };
}

export function sanitizeDifficulty(raw: unknown): DifficultyId {
  if (raw === 'easy' || raw === 'normal' || raw === 'hell') return raw;
  return 'easy';
}

export function sanitizeChapterStars(raw: unknown): ChapterStarsMap {
  const result = emptyChapterStars();
  if (!raw || typeof raw !== 'object') return result;
  const source = raw as Record<string, unknown>;
  for (const diff of DIFFICULTY_ORDER) {
    const bucket = source[diff];
    if (!bucket || typeof bucket !== 'object') continue;
    for (const [k, v] of Object.entries(bucket as Record<string, unknown>)) {
      const ch = Math.floor(Number(k));
      const stars = Math.floor(Number(v));
      if (ch >= 1 && ch <= STORY_CHAPTERS && Number.isFinite(stars) && stars > 0) {
        result[diff][ch] = Math.min(3, stars);
      }
    }
  }
  return result;
}

export function clearedCountFor(chapterStars: ChapterStarsMap | undefined, difficulty: DifficultyId): number {
  if (!chapterStars) return 0;
  const bucket = chapterStars[difficulty] ?? {};
  let count = 0;
  for (let ch = 1; ch <= STORY_CHAPTERS; ch += 1) {
    if ((bucket[ch] ?? 0) >= 1) count += 1;
  }
  return count;
}

export function twoStarCountFor(chapterStars: ChapterStarsMap | undefined, difficulty: DifficultyId): number {
  if (!chapterStars) return 0;
  const bucket = chapterStars[difficulty] ?? {};
  let count = 0;
  for (let ch = 1; ch <= STORY_CHAPTERS; ch += 1) {
    if ((bucket[ch] ?? 0) >= 2) count += 1;
  }
  return count;
}

export function threeStarCountFor(chapterStars: ChapterStarsMap | undefined, difficulty: DifficultyId): number {
  if (!chapterStars) return 0;
  const bucket = chapterStars[difficulty] ?? {};
  let count = 0;
  for (let ch = 1; ch <= STORY_CHAPTERS; ch += 1) {
    if ((bucket[ch] ?? 0) >= 3) count += 1;
  }
  return count;
}

export function isDifficultyUnlocked(chapterStars: ChapterStarsMap | undefined, difficulty: DifficultyId): boolean {
  if (difficulty === 'easy') return true;
  // Branch-only override (`?unlock=normal` / `?unlock=hell`): the Abyss is tuned
  // against Normal and Hell boss budgets, and reaching either honestly needs the
  // whole Easy campaign (plus ★★★ in Easy and Normal for Hell). The real rules
  // below are untouched — shipping means dropping those tokens from the query.
  if (isDevUnlocked(difficulty)) return true;
  if (difficulty === 'normal') {
    return clearedCountFor(chapterStars, 'easy') >= STORY_CHAPTERS;
  }
  // Hell requires ★★★ mastery across ALL 6 Story chapters in both Easy AND Normal.
  return (
    threeStarCountFor(chapterStars, 'easy') >= STORY_CHAPTERS
    && threeStarCountFor(chapterStars, 'normal') >= STORY_CHAPTERS
  );
}

/**
 * How many Story chapters have been cleared on Hell (any star count).
 *
 * Hell is a step, not a destination: the Abyss picks up where it ends, so this is
 * the story's progress counter, not a mastery score.
 */
export function hellChaptersCleared(chapterStars: ChapterStarsMap | undefined): number {
  const bucket = chapterStars?.hell ?? {};
  let cleared = 0;
  for (let chapter = 1; chapter <= STORY_CHAPTERS; chapter += 1) {
    if ((bucket[chapter] ?? 0) > 0) cleared += 1;
  }
  return cleared;
}

/**
 * The Abyss is the Story's seventh step, **per difficulty**.
 *
 * It used to be a sibling mode gated on Hell being cleared outright, and it also
 * had its own tile in the mode switch — two locks for one mode, sitting next to
 * Boss Rush as if it were a fourth game type. Now there is exactly one gate and
 * it is a chapter: each difficulty carries its own Abyss, and clearing Chapter VI
 * on Easy hands you to the gauntlet on Easy, the same on Normal and on Hell. One
 * chain of progress per tier, one door (Story VII), no mode to unlock separately.
 */
export function isAbyssUnlockedFor(
  chapterStars: ChapterStarsMap | undefined,
  difficulty: DifficultyId,
): boolean {
  return twoStarCountFor(chapterStars, difficulty) >= STORY_CHAPTERS;
}

/** Does *any* difficulty have its Abyss open? (Progress readout, not a gate.) */
export function isAbyssUnlocked(chapterStars: ChapterStarsMap | undefined): boolean {
  return DIFFICULTY_ORDER.some((difficulty) => isAbyssUnlockedFor(chapterStars, difficulty));
}

/**
 * Whether the Abyss can be entered *now* on this difficulty: the real gate, or a
 * development override (`?unlock=abyss`).
 *
 * Every surface asks this one — the Story's Chapter VII card, the Chapter VI
 * handoff and the start point — so they can never disagree. There is no mode
 * switch entry: the Abyss is the Story's seventh chapter, not a sibling mode.
 */
export function isAbyssPlayable(
  chapterStars: ChapterStarsMap | undefined,
  difficulty: DifficultyId,
): boolean {
  return isAbyssUnlockedFor(chapterStars, difficulty) || isDevUnlocked('abyss');
}

/**
 * Did this chapter clear finish a Story run and open that difficulty's Abyss?
 *
 * Kept pure because it is the one moment the handoff happens: the first Chapter VI
 * clear on that difficulty, and only that one — replaying a cleared chapter must
 * not teleport the hunter again.
 */
export function chapterClearOpensAbyss(
  before: ChapterStarsMap | undefined,
  after: ChapterStarsMap | undefined,
  difficulty: DifficultyId,
): boolean {
  return !isAbyssUnlockedFor(before, difficulty) && isAbyssUnlockedFor(after, difficulty);
}

export function recordChapterStars(
  chapterStars: ChapterStarsMap,
  difficulty: DifficultyId,
  chapter: number,
  stars: number,
): { next: ChapterStarsMap; unlocked: DifficultyId | null; improved: boolean } {
  const clampedChapter = Math.max(1, Math.min(STORY_CHAPTERS, Math.floor(chapter)));
  const clampedStars = Math.max(0, Math.min(3, Math.floor(stars)));
  const prevBucket = chapterStars[difficulty] ?? {};
  const prevStars = prevBucket[clampedChapter] ?? 0;
  if (clampedStars <= prevStars) {
    return { next: chapterStars, unlocked: null, improved: false };
  }

  const beforeNormal = isDifficultyUnlocked(chapterStars, 'normal');
  const beforeHell = isDifficultyUnlocked(chapterStars, 'hell');

  const next: ChapterStarsMap = {
    easy: { ...chapterStars.easy },
    normal: { ...chapterStars.normal },
    hell: { ...chapterStars.hell },
  };
  next[difficulty][clampedChapter] = clampedStars;

  let unlocked: DifficultyId | null = null;
  if (!beforeNormal && isDifficultyUnlocked(next, 'normal')) unlocked = 'normal';
  else if (!beforeHell && isDifficultyUnlocked(next, 'hell')) unlocked = 'hell';

  return { next, unlocked, improved: true };
}

/** Pre-boss wave kill targets for a given mode, stage/wave, and difficulty. */
export function wavePlanFor(mode: GameMode, stage: number, difficulty: DifficultyId): readonly number[] {
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const clampedStage = Math.max(1, Math.floor(stage));
  if (mode === 'story') {
    const storyIdx = ((clampedStage - 1) % STORY_CHAPTERS) + 1;
    return cfg.storyWaves[storyIdx] ?? cfg.storyWaves[1];
  }
  // Abyss Mode: 7 boss waves (6 minified lords + Kurokage). The sim
  // drives its own spawns; this plan only feeds the HUD's wave counter.
  if (mode === 'abyss') {
    return Array.from({ length: ABYSS_WAVE_COUNT }, () => 1);
  }
  // Endless Survival: structured escalating sub-waves before each arena boss
  const count = cfg.survivalWaveCount;
  const base = Math.max(4, Math.round((4 + clampedStage * 0.9) * (difficulty === 'hell' ? 1.15 : difficulty === 'easy' ? 0.85 : 1)));
  return Array.from({ length: count }, (_, idx) => base + idx);
}

export function totalPreBossKills(plan: readonly number[]): number {
  return plan.reduce((sum, n) => sum + n, 0);
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

export function totalStarsFor(chapterStars: ChapterStarsMap | undefined, difficulty: DifficultyId): number {
  if (!chapterStars) return 0;
  const bucket = chapterStars[difficulty] ?? {};
  let sum = 0;
  for (let ch = 1; ch <= STORY_CHAPTERS; ch += 1) {
    sum += Math.max(0, Math.min(3, bucket[ch] ?? 0));
  }
  return sum;
}

/** Chapter 1 is always unlocked; Chapter N unlocks once Chapter N-1 is cleared on this difficulty. */
export function isChapterUnlocked(
  chapterStars: ChapterStarsMap | undefined,
  difficulty: DifficultyId,
  chapter: number,
): boolean {
  const ch = Math.max(1, Math.min(STORY_CHAPTERS, Math.floor(chapter)));
  if (ch <= 1) return true;
  if (!chapterStars) return false;
  return (chapterStars[difficulty]?.[ch - 1] ?? 0) >= 1;
}

export type Rank = 'S' | 'A' | 'B' | 'C' | 'D';

/** Deterministic stage rank from clear pace, damage taken and combo peak. */
export function rankFor(stats: RunStats, stageGoal: number, maxHp: number, wavesSurvived = 1, difficulty: DifficultyId = 'normal'): { rank: Rank; stars: number } {
  // Survival clearTime spans the whole endless run; scale par by waves
  // survived so pace is per-wave (story callers leave the default 1).
  const hpPace = Math.sqrt(DIFFICULTY_CONFIG[difficulty].enemyHpMul);
  const parTime = (30 + stageGoal * 1.6) * Math.max(1, wavesSurvived) * hpPace;
  const timeScore = (stats.clearTime > 0 ? clamp01(parTime / stats.clearTime) : 0) * 40;
  const damagePool = Math.max(1, maxHp * 6);
  const damageScore = clamp01(1 - stats.damageTaken / damagePool) * 40;
  const comboScore = clamp01(stats.maxCombo / 40) * 20;
  const total = timeScore + damageScore + comboScore;
  if (total >= 88) return { rank: 'S', stars: 3 };
  if (total >= 72) return { rank: 'A', stars: 2 };
  if (total >= 56) return { rank: 'B', stars: 2 };
  if (total >= 40) return { rank: 'C', stars: 1 };
  return { rank: 'D', stars: 0 };
}
