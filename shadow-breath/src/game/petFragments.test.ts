import { describe, expect, it } from 'vitest';
import {
  PET_OVERFLOW_COINS_PER_FRAG,
  PET_OVERFLOW_ESSENCE_PER_FRAG,
  PET_UNLOCK_FRAGMENTS,
  canSummonPet,
  emptyPetSave,
  grantPetFragments,
  isPetUnlocked,
  petFragmentsFor,
  sanitizePetSave,
  summonPet,
  summonablePetsCount,
  targetFragmentPetForHero,
} from './pets';

describe('pet fragment unlock system', () => {
  it('unlocks only pebble and grimm on a fresh save', () => {
    const fresh = emptyPetSave();
    expect(isPetUnlocked(fresh, 'pebble')).toBe(true);
    expect(isPetUnlocked(fresh, 'grimm')).toBe(true);
    expect(isPetUnlocked(fresh, 'frost-wisp')).toBe(false);
    expect(isPetUnlocked(fresh, 'ruby-owl')).toBe(false);
  });

  it('accumulates fragments, summons at 100, and prevents double summon', () => {
    const s0 = emptyPetSave();
    const g1 = grantPetFragments(s0, 'frost-wisp', 45);
    expect(petFragmentsFor(g1.nextPetSave, 'frost-wisp')).toBe(45);
    expect(canSummonPet(g1.nextPetSave, 'frost-wisp')).toBe(false);

    const g2 = grantPetFragments(g1.nextPetSave, 'frost-wisp', 60);
    expect(canSummonPet(g2.nextPetSave, 'frost-wisp')).toBe(true);
    expect(summonablePetsCount(g2.nextPetSave)).toBe(1);

    const summoned = summonPet(g2.nextPetSave, 'frost-wisp')!;
    expect(isPetUnlocked(summoned, 'frost-wisp')).toBe(true);
    expect(petFragmentsFor(summoned, 'frost-wisp')).toBe(105 - PET_UNLOCK_FRAGMENTS);
    expect(summonPet(summoned, 'frost-wisp')).toBeNull();
  });

  it('auto-converts fragments for already-unlocked pets into coins and essence', () => {
    const s0 = emptyPetSave();
    const overflow = grantPetFragments(s0, 'pebble', 5);
    expect(overflow.added).toBe(0);
    expect(overflow.overflowCoins).toBe(5 * PET_OVERFLOW_COINS_PER_FRAG);
    expect(overflow.overflowEssence).toBe(5 * PET_OVERFLOW_ESSENCE_PER_FRAG);
  });

  it('routes Theo/Asta drops to the lowest-progress locked pet', () => {
    let s = emptyPetSave();
    s = grantPetFragments(s, 'frost-wisp', 50).nextPetSave;
    expect(targetFragmentPetForHero('yuki', s)).toBe('frost-wisp');
    expect(targetFragmentPetForHero('theo', s)).toBe('ember-pup');
  });

  it('preserves invested pets on legacy saves during sanitizePetSave', () => {
    const clean = sanitizePetSave({
      unlockedIds: ['pebble', 'grimm', 'frost-wisp', 'ember-pup', 'spark-kit', 'lotus-moth', 'petal-crane', 'ruby-owl'],
      ranks: { 'frost-wisp': 3 },
      equippedByHero: { ren: 'ember-pup' },
    });
    expect(isPetUnlocked(clean, 'frost-wisp')).toBe(true);
    expect(isPetUnlocked(clean, 'ember-pup')).toBe(true);
    expect(isPetUnlocked(clean, 'spark-kit')).toBe(false);
  });
});
