import { describe, expect, it } from 'vitest';
import {
  PET_MAX_RANK,
  emptyPetSave,
  isSignatureBondActive,
  petRankFor,
  petStatMultiplierForRank,
  petUpgradeCost,
  resolveActivePetId,
  sanitizePetSave,
} from './pets';
import { createGameState } from './simulation';

describe('Pet Sanctuary system', () => {
  it('seeds Pebble and Grimm unlocked at Rank 1 and bonded to Theo and Vexa', () => {
    const save = emptyPetSave();
    expect(save.unlockedIds).toEqual(['pebble', 'grimm', 'frost-wisp', 'ember-pup', 'spark-kit', 'lotus-moth', 'petal-crane', 'ruby-owl']);
    expect(petRankFor(save, 'pebble')).toBe(1);
    expect(petRankFor(save, 'grimm')).toBe(1);
    expect(resolveActivePetId('theo', save, 'pebble')).toBe('pebble');
    expect(resolveActivePetId('vexa', save, 'grimm')).toBe('grimm');
    expect(resolveActivePetId('ren', save)).toBeNull();
  });

  it('sanitizes tampered ranks, allows unequipping, and caps at Rank 5', () => {
    const clean = sanitizePetSave({
      unlockedIds: ['pebble', 'bogus'],
      ranks: { pebble: 99, grimm: -2 },
      equippedByHero: { ren: 'grimm', theo: null },
    });
    expect(clean.ranks.pebble).toBe(PET_MAX_RANK);
    expect(clean.ranks.grimm).toBe(1);
    expect(resolveActivePetId('ren', clean)).toBe('grimm');
    expect(resolveActivePetId('theo', clean, 'pebble')).toBeNull();
    expect(petUpgradeCost(PET_MAX_RANK)).toBeNull();
    expect(petStatMultiplierForRank(5)).toBeCloseTo(1.48);
  });

  it('supports universal pet equip and rank scaling inside createGameState', () => {
    const r1 = createGameState('ren', 'story', 'easy', true, 1, undefined, 1, { id: 'pebble', rank: 1 });
    const r5 = createGameState('ren', 'story', 'easy', true, 1, undefined, 1, { id: 'pebble', rank: 5 });
    expect(r1.pet?.id).toBe('pebble');
    expect(r1.pet?.rank).toBe(1);
    expect(r5.player.maxHp).toBeGreaterThan(r1.player.maxHp);
  });

  it('activates Signature Bond bonus only when paired with the rightful hero', () => {
    expect(isSignatureBondActive('pebble', 'theo')).toBe(true);
    expect(isSignatureBondActive('pebble', 'ren')).toBe(false);
    expect(isSignatureBondActive('grimm', 'vexa')).toBe(true);

    const theoWithPebble = createGameState('theo', 'story', 'easy', true, 1, undefined, 1, { id: 'pebble', rank: 1 });
    const theoBare = createGameState('theo', 'story', 'easy', true, 1, undefined, 1, { id: null, rank: 1 });
    const renWithPebble = createGameState('ren', 'story', 'easy', true, 1, undefined, 1, { id: 'pebble', rank: 1 });
    const renBare = createGameState('ren', 'story', 'easy', true, 1, undefined, 1, { id: null, rank: 1 });

    // Theo gets +8% passive + 6% Mountain's Vow = +14%; Ren gets only +8%.
    expect(theoWithPebble.player.maxHp / theoBare.player.maxHp).toBeGreaterThan(
      renWithPebble.player.maxHp / renBare.player.maxHp,
    );
  });
});
