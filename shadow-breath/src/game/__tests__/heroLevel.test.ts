import { describe, expect, it } from 'vitest';
import {
  HERO_ATK_PCT_PER_LEVEL,
  HERO_HP_PER_LEVEL,
  HERO_LEVEL_CAP,
  applyAltCatchUpXp,
  grantHeroXp,
  heroLevelBonuses,
  heroXpForNextLevel,
  maxRosterHeroLevel,
} from '../heroLevel';

describe('Persistent Hero Leveling (heroLevel)', () => {
  it('uses a strictly increasing polynomial XP curve', () => {
    expect(heroXpForNextLevel(1)).toBe(120);
    let prev = heroXpForNextLevel(1);
    for (let lvl = 2; lvl <= HERO_LEVEL_CAP; lvl += 1) {
      const next = heroXpForNextLevel(lvl);
      expect(next).toBeGreaterThan(prev);
      prev = next;
    }
  });

  it('caps stat bonuses cleanly at Lv 25', () => {
    expect(heroLevelBonuses(1)).toEqual({ hpBonus: 0, atkMult: 1 });
    expect(heroLevelBonuses(25)).toEqual({
      hpBonus: 24 * HERO_HP_PER_LEVEL,
      atkMult: 1 + 24 * HERO_ATK_PCT_PER_LEVEL,
    });
    expect(heroLevelBonuses(99)).toEqual(heroLevelBonuses(25));
  });

  it('grants +100% alt catch-up XP only below roster max level', () => {
    expect(applyAltCatchUpXp(50, 1, 5)).toBe(100);
    expect(applyAltCatchUpXp(50, 4, 5)).toBe(100);
    expect(applyAltCatchUpXp(50, 5, 5)).toBe(50);
    expect(applyAltCatchUpXp(50, 8, 5)).toBe(50);
  });

  it('handles multi-level-up and clamps cleanly at HERO_LEVEL_CAP', () => {
    const r = grantHeroXp(1, 0, 500);
    expect(r.level).toBe(3);
    expect(r.levelsGained).toBe(2);
    expect(r.xp).toBeGreaterThanOrEqual(0);
    expect(r.overflowXp).toBe(0);

    const capped = grantHeroXp(24, 0, 999999);
    expect(capped.level).toBe(HERO_LEVEL_CAP);
    expect(capped.xp).toBe(0);
    expect(capped.overflowXp).toBeGreaterThan(0);
  });

  it('finds maxRosterHeroLevel safely', () => {
    expect(maxRosterHeroLevel(undefined)).toBe(1);
    expect(maxRosterHeroLevel({ yuki: 3, ren: 12, zeko: 7 })).toBe(12);
    expect(maxRosterHeroLevel({ yuki: 99 })).toBe(HERO_LEVEL_CAP);
  });
});
