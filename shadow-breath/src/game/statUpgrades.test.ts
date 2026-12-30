import { describe, expect, it } from 'vitest';
import {
  MAX_STAT_POINTS,
  STARTER_STAT_POINTS,
  STAT_MAX_RANK,
  earnedStatPointsFor,
  emptyAllocation,
  normalizeAllocation,
  sanitizeHeroAllocations,
  statBonusPct,
  totalAllocatedPoints,
} from './statUpgrades';
import { emptyChapterStars, recordChapterStars } from './difficulty';
import { createGameState } from './simulation';

describe('stat upgrades (manual point allocation)', () => {
  it('applies soft-cap diminishing returns after rank 3', () => {
    expect(statBonusPct('hp', 0)).toBe(0);
    expect(statBonusPct('hp', 1)).toBeCloseTo(0.04, 4);
    expect(statBonusPct('hp', 3)).toBeCloseTo(0.12, 4);
    // Soft cap: ranks 4 and 5 add +2% each instead of +4%.
    expect(statBonusPct('hp', 4)).toBeCloseTo(0.14, 4);
    expect(statBonusPct('hp', STAT_MAX_RANK)).toBeCloseTo(0.16, 4);
  });

  it('starts with starter points and caps total points from chapter clears', () => {
    expect(earnedStatPointsFor(emptyChapterStars())).toBe(STARTER_STAT_POINTS);
    let stars = emptyChapterStars();
    for (let ch = 1; ch <= 6; ch += 1) stars = recordChapterStars(stars, 'easy', ch, 1).next;
    expect(earnedStatPointsFor(stars)).toBe(STARTER_STAT_POINTS + 6);
    for (const diff of ['normal', 'hell'] as const) {
      for (let ch = 1; ch <= 6; ch += 1) stars = recordChapterStars(stars, diff, ch, 1).next;
    }
    expect(earnedStatPointsFor(stars)).toBe(MAX_STAT_POINTS);
  });

  it('sanitizes untrusted save allocations and strips empty heroes', () => {
    const clean = sanitizeHeroAllocations({
      yuki: { hp: 99, attack: -2, speed: 2.8, crit: 'bad', energy: 1 },
      ren: emptyAllocation(),
    });
    expect(clean.yuki).toEqual({ hp: STAT_MAX_RANK, attack: 0, speed: 2, crit: 0, energy: 1 });
    expect(clean.ren).toBeUndefined();
    expect(totalAllocatedPoints(normalizeAllocation(clean.yuki))).toBe(8);
  });

  it('applies Vitality and Agility allocations in createGameState', () => {
    const base = createGameState('yuki', 'story', 'normal', true, 1);
    const boosted = createGameState('yuki', 'story', 'normal', true, 1, {
      hp: 3, // +12%
      attack: 0,
      speed: 3, // +6%
      crit: 0,
      energy: 0,
    });
    expect(boosted.player.maxHp).toBeGreaterThan(base.player.maxHp);
    expect(boosted.player.speed).toBeGreaterThan(base.player.speed);
    expect(boosted.player.hp).toBe(boosted.player.maxHp);
  });
});
