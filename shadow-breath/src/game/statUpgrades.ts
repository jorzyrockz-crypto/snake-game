import type { CharacterId } from './types';
import type { ChapterStarsMap } from './difficulty';
import { STORY_CHAPTERS } from './config';

export type StatUpgradeId = 'hp' | 'attack' | 'speed' | 'crit' | 'energy';

export const STAT_UPGRADE_IDS: readonly StatUpgradeId[] = ['hp', 'attack', 'speed', 'crit', 'energy'];
export const STAT_MAX_RANK = 5;
export const STAT_SOFT_CAP_RANK = 3;
export const STARTER_STAT_POINTS = 3;
export const MAX_STAT_POINTS = 12;

export interface StatUpgradeSpec {
  id: StatUpgradeId;
  label: string;
  shortLabel: string;
  description: string;
  accent: string;
  /** Per-rank bonus fraction for ranks 1..softCap. */
  perRank: number;
  /** Diminished per-rank bonus fraction after softCap (ranks 4..5). */
  afterSoftCapPerRank: number;
  unit: '%';
}

export const STAT_UPGRADE_SPECS: Record<StatUpgradeId, StatUpgradeSpec> = {
  hp: {
    id: 'hp',
    label: 'Vitality',
    shortLabel: 'HP',
    description: 'Increases maximum HP and heals more on level-up.',
    accent: '#34d399',
    perRank: 0.04,
    afterSoftCapPerRank: 0.02,
    unit: '%',
  },
  attack: {
    id: 'attack',
    label: 'Might',
    shortLabel: 'ATK',
    description: 'Boosts basic attacks, skills, and ultimates.',
    accent: '#fb923c',
    perRank: 0.04,
    afterSoftCapPerRank: 0.02,
    unit: '%',
  },
  speed: {
    id: 'speed',
    label: 'Agility',
    shortLabel: 'SPD',
    description: 'Increases base movement speed for tighter dodging.',
    accent: '#67e8f9',
    perRank: 0.02,
    afterSoftCapPerRank: 0.01,
    unit: '%',
  },
  crit: {
    id: 'crit',
    label: 'Precision',
    shortLabel: 'CRIT',
    description: 'Adds critical-hit chance (1.5× damage) to all attacks.',
    accent: '#c084fc',
    perRank: 0.02,
    afterSoftCapPerRank: 0.01,
    unit: '%',
  },
  energy: {
    id: 'energy',
    label: 'Spirit',
    shortLabel: 'ENG',
    description: 'Increases Ultimate (Shadow Art) charge gained from combat.',
    accent: '#f6d58a',
    perRank: 0.03,
    afterSoftCapPerRank: 0.015,
    unit: '%',
  },
};

export type HeroStatAllocation = Record<StatUpgradeId, number>;
export type HeroAllocationsMap = Partial<Record<CharacterId, Partial<HeroStatAllocation>>>;

export function emptyAllocation(): HeroStatAllocation {
  return { hp: 0, attack: 0, speed: 0, crit: 0, energy: 0 };
}

export function clampRank(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(STAT_MAX_RANK, Math.floor(value)));
}

export function normalizeAllocation(raw?: Partial<HeroStatAllocation>): HeroStatAllocation {
  return {
    hp: clampRank(raw?.hp),
    attack: clampRank(raw?.attack),
    speed: clampRank(raw?.speed),
    crit: clampRank(raw?.crit),
    energy: clampRank(raw?.energy),
  };
}

export function sanitizeHeroAllocations(raw: unknown): HeroAllocationsMap {
  if (!raw || typeof raw !== 'object') return {};
  const src = raw as Record<string, unknown>;
  const out: HeroAllocationsMap = {};
  for (const [charId, entry] of Object.entries(src)) {
    if (!entry || typeof entry !== 'object') continue;
    const alloc = normalizeAllocation(entry as Partial<HeroStatAllocation>);
    if (totalAllocatedPoints(alloc) > 0) {
      out[charId as CharacterId] = alloc;
    }
  }
  return out;
}

export function totalAllocatedPoints(alloc: HeroStatAllocation): number {
  return alloc.hp + alloc.attack + alloc.speed + alloc.crit + alloc.energy;
}

/** Total stat points available to each hero from Story progress (clamped to keep build choices meaningful). */
export function earnedStatPointsFor(chapterStars: ChapterStarsMap | undefined): number {
  let cleared = 0;
  if (chapterStars) {
    for (const diff of ['easy', 'normal', 'hell'] as const) {
      const bucket = chapterStars[diff] ?? {};
      for (let ch = 1; ch <= STORY_CHAPTERS; ch += 1) {
        if ((bucket[ch] ?? 0) >= 1) cleared += 1;
      }
    }
  }
  return Math.min(MAX_STAT_POINTS, STARTER_STAT_POINTS + cleared);
}

/** Effective fractional bonus for a stat at a given rank, respecting the soft cap. */
export function statBonusPct(id: StatUpgradeId, rank: number): number {
  const r = clampRank(rank);
  const spec = STAT_UPGRADE_SPECS[id];
  const baseRanks = Math.min(r, STAT_SOFT_CAP_RANK);
  const softRanks = Math.max(0, r - STAT_SOFT_CAP_RANK);
  return Math.round((baseRanks * spec.perRank + softRanks * spec.afterSoftCapPerRank) * 1000) / 1000;
}

export function formatStatBonus(id: StatUpgradeId, rank: number): string {
  const pct = Math.round(statBonusPct(id, rank) * 100);
  return `+${pct}%`;
}

export function heroAllocationFor(
  map: HeroAllocationsMap | undefined,
  char: CharacterId,
): HeroStatAllocation {
  return normalizeAllocation(map?.[char]);
}
