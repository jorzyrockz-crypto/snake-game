import { CHARACTERS } from './config';
import type { CharacterId, DojoHeroDifficulty } from './types';

export type ArenaTierId = 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond' | 'sovereign';
export type ArenaRuleset = 'equalized' | 'softCapped';
export type ArenaAiStyle = 'rushdown' | 'zoner' | 'balanced';

export interface ArenaTierDef {
  id: ArenaTierId;
  label: string;
  minTrophies: number;
  floorTrophies: number;
  color: string;
  marksReward: number;
  essenceReward: number;
}

export interface ArenaRivalProfile {
  id: string;
  label: string;
  heroId: CharacterId;
  difficulty: DojoHeroDifficulty;
  aiStyle: ArenaAiStyle;
  trophies: number;
  source: 'rival' | 'duelCode';
  note?: string;
}

export interface ArenaDuelCodePayload {
  v: 1;
  heroId: CharacterId;
  label: string;
  difficulty: DojoHeroDifficulty;
  aiStyle: ArenaAiStyle;
  trophies: number;
}

export interface ArenaSaveState {
  trophies: number;
  rating: number;
  peakTrophies: number;
  marks: number;
  wins: number;
  losses: number;
  streak: number;
  bestStreak: number;
  dailyTickets: number;
  ticketsDate: string;
  ruleset: ArenaRuleset;
  claimedTierRewards: ArenaTierId[];
}

export const ARENA_RULES = {
  pvpHpMult: 2.6,
  comboScalePerHit: 0.08,
  comboScaleFloor: 0.45,
  softCapFactor: 0.25,
  maxMatchSeconds: 90,
  dailyTicketsMax: 8,
  startingTrophies: 1000,
  disabledSpecials: ['second-dawn', 'sovereign-tithe', 'bounty-hunter', 'iron-resolve'] as const,
};

export const ARENA_TIERS: ArenaTierDef[] = [
  { id: 'bronze', label: 'Bronze', minTrophies: 0, floorTrophies: 0, color: '#d4a373', marksReward: 0, essenceReward: 0 },
  { id: 'silver', label: 'Silver', minTrophies: 1150, floorTrophies: 1150, color: '#cbd5e1', marksReward: 40, essenceReward: 120 },
  { id: 'gold', label: 'Gold', minTrophies: 1350, floorTrophies: 1350, color: '#f6d58a', marksReward: 75, essenceReward: 220 },
  { id: 'platinum', label: 'Platinum', minTrophies: 1600, floorTrophies: 1600, color: '#7dd3fc', marksReward: 120, essenceReward: 340 },
  { id: 'diamond', label: 'Diamond', minTrophies: 1900, floorTrophies: 1900, color: '#c084fc', marksReward: 180, essenceReward: 500 },
  { id: 'sovereign', label: 'Sovereign', minTrophies: 2250, floorTrophies: 2250, color: '#fb7185', marksReward: 260, essenceReward: 750 },
];

const ALL_HERO_IDS = Object.keys(CHARACTERS) as CharacterId[];

const HERO_DEFAULT_STYLE: Record<CharacterId, ArenaAiStyle> = {
  yuki: 'balanced',
  ren: 'rushdown',
  zeko: 'rushdown',
  theo: 'balanced',
  vexa: 'zoner',
  lumi: 'zoner',
  hana: 'zoner',
  jorux: 'zoner',
  asta: 'zoner',
  gwyn: 'rushdown',
};

export function todayDateKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function emptyArenaSave(todayKey: string = todayDateKey()): ArenaSaveState {
  return {
    trophies: ARENA_RULES.startingTrophies,
    rating: ARENA_RULES.startingTrophies,
    peakTrophies: ARENA_RULES.startingTrophies,
    marks: 0,
    wins: 0,
    losses: 0,
    streak: 0,
    bestStreak: 0,
    dailyTickets: ARENA_RULES.dailyTicketsMax,
    ticketsDate: todayKey,
    ruleset: 'equalized',
    claimedTierRewards: ['bronze'],
  };
}

function nonNegInt(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.max(0, Math.floor(value))
    : fallback;
}

export function sanitizeArenaSave(raw: unknown, todayKey: string = todayDateKey()): ArenaSaveState {
  const base = emptyArenaSave(todayKey);
  if (!raw || typeof raw !== 'object') return base;
  const src = raw as Partial<ArenaSaveState>;
  const validTiers = new Set<ArenaTierId>(ARENA_TIERS.map((t) => t.id));
  const trophies = typeof src.trophies === 'number' && Number.isFinite(src.trophies)
    ? Math.max(0, Math.floor(src.trophies))
    : base.trophies;
  const rating = typeof src.rating === 'number' && Number.isFinite(src.rating)
    ? Math.max(400, Math.floor(src.rating))
    : trophies;
  const peakTrophies = Math.max(trophies, nonNegInt(src.peakTrophies, trophies));
  const ruleset: ArenaRuleset = src.ruleset === 'softCapped' ? 'softCapped' : 'equalized';
  const claimed = Array.isArray(src.claimedTierRewards)
    ? src.claimedTierRewards.filter((id): id is ArenaTierId => typeof id === 'string' && validTiers.has(id as ArenaTierId))
    : ['bronze'];
  const ticketsDate = typeof src.ticketsDate === 'string' && src.ticketsDate.length >= 8
    ? src.ticketsDate
    : todayKey;
  const dailyTickets = ticketsDate === todayKey
    ? Math.min(ARENA_RULES.dailyTicketsMax, nonNegInt(src.dailyTickets, ARENA_RULES.dailyTicketsMax))
    : ARENA_RULES.dailyTicketsMax;
  return {
    trophies,
    rating,
    peakTrophies,
    marks: nonNegInt(src.marks, 0),
    wins: nonNegInt(src.wins, 0),
    losses: nonNegInt(src.losses, 0),
    streak: nonNegInt(src.streak, 0),
    bestStreak: Math.max(nonNegInt(src.streak, 0), nonNegInt(src.bestStreak, 0)),
    dailyTickets,
    ticketsDate: todayKey,
    ruleset,
    claimedTierRewards: Array.from(new Set<ArenaTierId>(['bronze' as ArenaTierId, ...(claimed as ArenaTierId[])])),
  };
}

export interface ArenaTierStatus {
  tier: ArenaTierDef;
  nextTier: ArenaTierDef | null;
  progress: number;
}

export function tierForTrophies(trophies: number): ArenaTierStatus {
  const safe = Math.max(0, Math.floor(trophies));
  let idx = 0;
  for (let i = 0; i < ARENA_TIERS.length; i++) {
    if (safe >= ARENA_TIERS[i].minTrophies) idx = i;
  }
  const tier = ARENA_TIERS[idx];
  const nextTier = idx + 1 < ARENA_TIERS.length ? ARENA_TIERS[idx + 1] : null;
  const progress = nextTier
    ? Math.max(0, Math.min(1, (safe - tier.minTrophies) / Math.max(1, nextTier.minTrophies - tier.minTrophies)))
    : 1;
  return { tier, nextTier, progress };
}

export interface ArenaMatchOutcome {
  trophyDelta: number;
  ratingDelta: number;
  newTrophies: number;
  newRating: number;
  newStreak: number;
  marksEarned: number;
  promotedTo: ArenaTierDef | null;
}

export function computeArenaMatchDelta(
  won: boolean,
  playerTrophies: number,
  playerRating: number,
  rivalTrophies: number,
  currentStreak: number,
  ranked = true,
): ArenaMatchOutcome {
  if (!ranked) {
    return {
      trophyDelta: 0,
      ratingDelta: 0,
      newTrophies: Math.max(0, Math.floor(playerTrophies)),
      newRating: Math.max(400, Math.floor(playerRating)),
      newStreak: currentStreak,
      marksEarned: 0,
      promotedTo: null,
    };
  }
  const before = tierForTrophies(playerTrophies).tier;
  const expected = 1 / (1 + Math.pow(10, (rivalTrophies - playerRating) / 400));
  const k = 32;
  const ratingDelta = Math.round(k * ((won ? 1 : 0) - expected));
  const newRating = Math.max(400, Math.round(playerRating + ratingDelta));

  let trophyDelta: number;
  let newStreak: number;
  let marksEarned: number;

  if (won) {
    newStreak = currentStreak + 1;
    const diffAdj = Math.max(-6, Math.min(12, Math.round((rivalTrophies - playerTrophies) / 35)));
    const streakBonus = newStreak >= 3 ? Math.min(10, (newStreak - 2) * 3) : 0;
    trophyDelta = Math.max(16, 26 + diffAdj + streakBonus);
    marksEarned = 14 + (newStreak >= 3 ? 4 : 0) + (rivalTrophies > playerTrophies + 60 ? 5 : 0);
  } else {
    newStreak = 0;
    const floorPenalty = before.id === 'bronze' ? -8 : before.id === 'silver' ? -12 : -16;
    const diffAdj = Math.max(-6, Math.min(6, Math.round((rivalTrophies - playerTrophies) / 50)));
    trophyDelta = Math.min(-4, floorPenalty + diffAdj);
    marksEarned = 4; // small consolation reward
  }

  const unclamped = Math.max(0, Math.round(playerTrophies + trophyDelta));
  const newTrophies = Math.max(before.floorTrophies, unclamped);
  const actualDelta = newTrophies - Math.round(playerTrophies);
  const after = tierForTrophies(newTrophies).tier;
  const promotedTo = after.minTrophies > before.minTrophies ? after : null;

  return {
    trophyDelta: actualDelta,
    ratingDelta,
    newTrophies,
    newRating,
    newStreak,
    marksEarned,
    promotedTo,
  };
}

/** Simple deterministic PRNG for rival card selection. */
function mulberry32(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function difficultyForTrophies(trophies: number): DojoHeroDifficulty {
  if (trophies < 1250) return 'easy';
  if (trophies < 1700) return 'normal';
  return 'hard';
}

export function generateArenaRivals(playerTrophies: number, seed: number): ArenaRivalProfile[] {
  const rng = mulberry32(seed || 1);
  const pool = [...ALL_HERO_IDS];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const offsets = [-85, 0, 110];
  const tags = ['Warm-up', 'Matched', 'Stretch'];
  return offsets.map((offset, idx) => {
    const heroId = pool[idx % pool.length];
    const hero = CHARACTERS[heroId];
    const trophies = Math.max(400, Math.round(playerTrophies + offset));
    const baseDiff = difficultyForTrophies(trophies);
    const difficulty: DojoHeroDifficulty =
      idx === 0 && baseDiff === 'normal' ? 'easy'
        : idx === 2 && baseDiff === 'easy' ? 'normal'
          : idx === 2 && baseDiff === 'normal' ? 'hard'
            : baseDiff;
    return {
      id: `rival-${seed}-${idx}-${heroId}`,
      label: `Shadow ${hero.name}`,
      heroId,
      difficulty,
      aiStyle: HERO_DEFAULT_STYLE[heroId],
      trophies,
      source: 'rival',
      note: tags[idx],
    };
  });
}

/** Deterministic combo damage multiplier for anti-one-shot PvP pacing. */
export function arenaComboMultiplier(comboHits: number): number {
  const hits = Math.max(0, Math.floor(comboHits));
  return Math.max(ARENA_RULES.comboScaleFloor, 1 - hits * ARENA_RULES.comboScalePerHit);
}

/** Compact FNV-1a 32-bit hash for Duel Code integrity checks. */
function fnv1a(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(36);
}

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(b64: string): string {
  const padded = b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4);
  const bin = atob(padded);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export function encodeDuelCode(payload: ArenaDuelCodePayload): string {
  const body = JSON.stringify({
    v: 1,
    h: payload.heroId,
    l: payload.label.slice(0, 24).trim() || `Shadow ${CHARACTERS[payload.heroId].name}`,
    d: payload.difficulty,
    s: payload.aiStyle,
    t: Math.max(0, Math.round(payload.trophies)),
  });
  return `SB1.${toBase64Url(body)}.${fnv1a(body)}`;
}

export function decodeDuelCode(raw: string): ArenaRivalProfile | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  const parts = trimmed.split('.');
  if (parts.length !== 3 || parts[0] !== 'SB1') return null;
  let body: string;
  try {
    body = fromBase64Url(parts[1]);
  } catch {
    return null;
  }
  if (fnv1a(body) !== parts[2]) return null;
  try {
    const parsed = JSON.parse(body) as { v?: number; h?: string; l?: string; d?: string; s?: string; t?: number };
    if (parsed.v !== 1 || !parsed.h || !(parsed.h in CHARACTERS)) return null;
    const heroId = parsed.h as CharacterId;
    const difficulty: DojoHeroDifficulty =
      parsed.d === 'easy' || parsed.d === 'hard' ? parsed.d : 'normal';
    const aiStyle: ArenaAiStyle =
      parsed.s === 'rushdown' || parsed.s === 'zoner' ? parsed.s : 'balanced';
    const trophies = typeof parsed.t === 'number' && Number.isFinite(parsed.t)
      ? Math.max(0, Math.min(9999, Math.round(parsed.t)))
      : ARENA_RULES.startingTrophies;
    const label = typeof parsed.l === 'string' && parsed.l.trim()
      ? parsed.l.trim().slice(0, 24)
      : `Shadow ${CHARACTERS[heroId].name}`;
    return {
      id: `duelcode-${parts[2]}`,
      label,
      heroId,
      difficulty,
      aiStyle,
      trophies,
      source: 'duelCode',
      note: 'Duel Code',
    };
  } catch {
    return null;
  }
}

export function duelCodeFromBuild(heroId: CharacterId, trophies: number): string {
  return encodeDuelCode({
    v: 1,
    heroId,
    label: `Shadow ${CHARACTERS[heroId].name}`,
    difficulty: difficultyForTrophies(trophies),
    aiStyle: HERO_DEFAULT_STYLE[heroId],
    trophies,
  });
}
