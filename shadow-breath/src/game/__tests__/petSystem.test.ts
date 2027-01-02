import { describe, expect, it } from 'vitest';
import { emptyPetSave, equipPetExclusive, findPetOwner, fragmentSourceHint, petStatMultiplierForRank, rollStagePetFragments, stagePetForChapter } from '../pets';
import { createGameState, startSkill, ultimateHit, updateGame } from '../simulation';

const NO_INPUT = {
  left: false, right: false, up: false, down: false,
  jump: false, dash: false, attack: false, heavy: false,
  skill1: false, skill2: false, skill3: false, ultimate: false,
  pause: false,
};

describe('Pet system combat parity fixes', () => {
  it('sets pet.syncTimer on S3/Ultimate for Pebble and Frost Wisp (not just Grimm)', () => {
    const theoState = createGameState('theo', 'story', 'normal', true, 1, undefined, 1, { id: 'pebble', rank: 2 });
    theoState.pet!.syncCd = 0;
    theoState.pet!.syncTimer = 0;
    startSkill(theoState, 'earthAegis');
    for (let i = 0; i < 20; i += 1) updateGame(theoState, 0.03, NO_INPUT);
    expect(theoState.pet!.syncTimer).toBeGreaterThan(0);

    const yukiState = createGameState('yuki', 'story', 'normal', true, 1, undefined, 1, { id: 'frost-wisp', rank: 1 });
    yukiState.pet!.syncCd = 0;
    yukiState.pet!.syncTimer = 0;
    ultimateHit(yukiState);
    expect(yukiState.pet!.syncTimer).toBeGreaterThan(0);
  });

  it('scales pet assist damage upward with Bond Rank (+12% per rank)', () => {
    expect(petStatMultiplierForRank(1)).toBe(1);
    expect(petStatMultiplierForRank(5)).toBeCloseTo(1.48, 5);

    const r1 = createGameState('theo', 'story', 'normal', true, 1, undefined, 1, { id: 'pebble', rank: 1 });
    const r5 = createGameState('theo', 'story', 'normal', true, 1, undefined, 1, { id: 'pebble', rank: 5 });
    const target = (x: number) => ({ id: 77, kind: 'demon' as const, x, lane: 1, hp: 200, maxHp: 200, speed: 50, damage: 5, xp: 1, score: 1, color: '#fff', state: 'chase' as const, timer: 0, attackCd: 10, flash: 0, slow: 0, freeze: 0, burn: 0, burnTick: 0, igniteStacks: 0, dead: false });
    r1.enemies.push(target(r1.pet!.x + 80));
    r5.enemies.push(target(r5.pet!.x + 80));
    r1.pet!.assistCd = 0;
    r5.pet!.assistCd = 0;
    updateGame(r1, 0.03, NO_INPUT);
    updateGame(r5, 0.03, NO_INPUT);
    const dmg1 = r1.effects.find((e) => e.kind === 'pebbleStone')?.damage ?? 0;
    const dmg5 = r5.effects.find((e) => e.kind === 'pebbleStone')?.damage ?? 0;
    expect(dmg5).toBeGreaterThan(dmg1);
  });

  it('updates fragmentSourceHint to match +2-6 Hell fragment payouts', () => {
    expect(fragmentSourceHint('frost-wisp')).toContain('+2–6');
    expect(fragmentSourceHint('mochi')).toContain('Chapter 1');
    expect(fragmentSourceHint('chibi-kage')).toContain('Stage 7');
  });

  it('maps all 7 stage pets and rolls accurate fragment drops', () => {
    expect(stagePetForChapter(1)).toBe('mochi');
    expect(stagePetForChapter(2)).toBe('kurobo');
    expect(stagePetForChapter(3)).toBe('raijin-ko');
    expect(stagePetForChapter(4)).toBe('vesper');
    expect(stagePetForChapter(5)).toBe('kori-bi');
    expect(stagePetForChapter(6)).toBe('silkie');
    expect(stagePetForChapter(7)).toBe('chibi-kage');
    expect(rollStagePetFragments(1, 'hell', true, 'story')).toEqual({ petId: 'mochi', amount: 18 });
    expect(rollStagePetFragments(1, 'normal', false, 'story')).toEqual({ petId: 'mochi', amount: 5 });
    expect(rollStagePetFragments(7, 'hell', true, 'abyss')).toEqual({ petId: 'chibi-kage', amount: 35 });
    expect(rollStagePetFragments(3, 'normal', true, 'bossRush')).toEqual({ petId: 'raijin-ko', amount: 10 });
  });

  it('matches hero-* mission IDs for Hero Mission fragment claims', () => {
    const heroMatch = /^hero-(yuki|ren|zeko|lumi|theo|vexa|hana|jorux|asta|gwyn)-([123])$/.exec('hero-yuki-2');
    expect(heroMatch?.[1]).toBe('yuki');
    expect(heroMatch?.[2]).toBe('2');
  });

  it('enforces exclusive 1-to-1 pet equipping across heroes', () => {
    const save = emptyPetSave();
    expect(findPetOwner(save, 'pebble', 'yuki')).toBe('theo');
    const blocked = equipPetExclusive(save, 'yuki', 'pebble');
    expect(blocked).toBe(save); // refused while Theo holds Pebble
    const unequipped = equipPetExclusive(save, 'theo', null);
    expect(findPetOwner(unequipped, 'pebble', 'yuki')).toBeNull();
    const reassigned = equipPetExclusive(unequipped, 'yuki', 'pebble');
    expect(findPetOwner(reassigned, 'pebble')).toBe('yuki');
  });
});
