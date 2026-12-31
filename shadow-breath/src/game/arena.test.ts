import { describe, expect, it } from 'vitest';
import {
  ARENA_RULES,
  arenaComboMultiplier,
  computeArenaMatchDelta,
  decodeDuelCode,
  encodeDuelCode,
  generateArenaRivals,
  sanitizeArenaSave,
  tierForTrophies,
} from './arena';

describe('arena domain', () => {
  it('maps trophy thresholds and tier progress accurately', () => {
    expect(tierForTrophies(0).tier.id).toBe('bronze');
    expect(tierForTrophies(1000).tier.id).toBe('bronze');
    expect(tierForTrophies(1150).tier.id).toBe('silver');
    expect(tierForTrophies(1350).tier.id).toBe('gold');
    expect(tierForTrophies(2250).tier.id).toBe('sovereign');
    expect(tierForTrophies(2400).nextTier).toBeNull();
    expect(tierForTrophies(2400).progress).toBe(1);
  });

  it('computes trophy delta, win streak bonus, and tier floor protection', () => {
    const win = computeArenaMatchDelta(true, 1135, 1135, 1200, 2, true);
    expect(win.trophyDelta).toBeGreaterThanOrEqual(20);
    expect(win.newStreak).toBe(3);
    expect(win.marksEarned).toBeGreaterThan(14);
    expect(win.promotedTo?.id).toBe('silver');

    const protectedLoss = computeArenaMatchDelta(false, 1154, 1154, 1050, 2, true);
    expect(protectedLoss.newTrophies).toBe(1150); // silver floor protection
    expect(protectedLoss.newStreak).toBe(0);

    const practice = computeArenaMatchDelta(true, 1200, 1200, 1400, 1, false);
    expect(practice.trophyDelta).toBe(0);
    expect(practice.marksEarned).toBe(0);
  });

  it('generates 3 distinct hero rivals deterministically for a seed', () => {
    const a = generateArenaRivals(1200, 42);
    const b = generateArenaRivals(1200, 42);
    expect(a).toHaveLength(3);
    expect(a.map((r) => r.heroId)).toEqual(b.map((r) => r.heroId));
    expect(new Set(a.map((r) => r.heroId)).size).toBe(3);
  });

  it('round-trips duel codes and rejects corrupted payloads', () => {
    const code = encodeDuelCode({
      v: 1,
      heroId: 'hana',
      label: 'Petal Master',
      difficulty: 'hard',
      aiStyle: 'zoner',
      trophies: 1720,
    });
    const decoded = decodeDuelCode(code);
    expect(decoded).not.toBeNull();
    expect(decoded?.heroId).toBe('hana');
    expect(decoded?.difficulty).toBe('hard');
    expect(decoded?.trophies).toBe(1720);
    expect(decoded?.source).toBe('duelCode');

    expect(decodeDuelCode(`${code}x`)).toBeNull();
    expect(decodeDuelCode('invalid')).toBeNull();
  });

  it('scales combo damage down with a floor and sanitizes saves', () => {
    expect(arenaComboMultiplier(0)).toBe(1);
    expect(arenaComboMultiplier(5)).toBeCloseTo(0.6);
    expect(arenaComboMultiplier(20)).toBe(ARENA_RULES.comboScaleFloor);

    const clean = sanitizeArenaSave({ trophies: -5, ruleset: 'invalid' }, '2026-12-31');
    expect(clean.trophies).toBe(0);
    expect(clean.ruleset).toBe('equalized');
    expect(clean.dailyTickets).toBe(ARENA_RULES.dailyTicketsMax);
  });
});
