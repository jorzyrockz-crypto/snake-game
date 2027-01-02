export const HERO_LEVEL_CAP = 25;
export const HERO_HP_PER_LEVEL = 4;
export const HERO_ATK_PCT_PER_LEVEL = 0.012;

export const ENDGAME_MODE_XP_WIN = 120;
export const ENDGAME_MODE_XP_LOSS = 40;

/**
 * Smooth polynomial XP curve for persistent Hero Levels (1 -> 25).
 * Lv 1->2 = 280, Lv 2->3 = 879, Lv 5->6 = 3,984, Lv 10->11 = 12,508.
 */
export function heroXpForNextLevel(level: number): number {
  const clamped = Math.max(1, Math.min(HERO_LEVEL_CAP, Math.floor(level)));
  return Math.round(280 * Math.pow(clamped, 1.65));
}

export interface HeroLevelBonuses {
  hpBonus: number;
  atkMult: number;
}

/**
 * Dampened, capped stat bonuses per persistent Hero Level so skill, gear,
 * and Skill Tree Keystones remain the primary power levers.
 * At Lv 1: +0 HP, 1.000x ATK. At Lv 25: +96 HP, 1.288x ATK.
 */
export function heroLevelBonuses(level: number): HeroLevelBonuses {
  const steps = Math.min(HERO_LEVEL_CAP - 1, Math.max(0, Math.floor(level) - 1));
  return {
    hpBonus: steps * HERO_HP_PER_LEVEL,
    atkMult: 1 + steps * HERO_ATK_PCT_PER_LEVEL,
  };
}

/**
 * FFXIV Armoury-style catch-up: any hero below your account's highest Hero Level
 * earns +100% XP until they reach parity.
 */
export function applyAltCatchUpXp(rawXp: number, heroLevel: number, maxRosterLevel: number): number {
  const safeXp = Math.max(0, Math.round(rawXp));
  if (safeXp === 0) return 0;
  return heroLevel < maxRosterLevel ? Math.round(safeXp * 2) : safeXp;
}

export interface GrantHeroXpResult {
  level: number;
  xp: number;
  levelsGained: number;
  overflowXp: number;
}

/**
 * Pure helper to grant XP to a hero, handling multi-level-ups and capping cleanly
 * at HERO_LEVEL_CAP.
 */
export function grantHeroXp(currentLevel: number, currentXp: number, amount: number): GrantHeroXpResult {
  let level = Math.max(1, Math.min(HERO_LEVEL_CAP, Math.floor(currentLevel || 1)));
  let xp = Math.max(0, Math.floor(currentXp || 0)) + Math.max(0, Math.round(amount || 0));
  let levelsGained = 0;

  while (level < HERO_LEVEL_CAP) {
    const needed = heroXpForNextLevel(level);
    if (xp < needed) break;
    xp -= needed;
    level += 1;
    levelsGained += 1;
  }

  let overflowXp = 0;
  if (level >= HERO_LEVEL_CAP) {
    overflowXp = xp;
    xp = 0;
  }

  return { level, xp, levelsGained, overflowXp };
}

export function maxRosterHeroLevel(heroLevels?: Partial<Record<string, number>>): number {
  let max = 1;
  if (!heroLevels) return max;
  for (const val of Object.values(heroLevels)) {
    if (typeof val === 'number' && Number.isFinite(val) && val > max) {
      max = Math.floor(val);
    }
  }
  return Math.min(HERO_LEVEL_CAP, max);
}
