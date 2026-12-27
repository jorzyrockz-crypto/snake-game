import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { pickHeroState } from './renderer';
import { STATE_ATLASES, ATLASES, DEATH_ANIM_MS } from './config';

const base = { hp: 100, maxHp: 100, inv: 0, jump: 0, attacking: false, over: false, elapsed: 0 };

describe('hero state sheet selection', () => {
  it('plays the death row on defeat, one frame per quarter second', () => {
    expect(pickHeroState({ ...base, over: true }, 0)).toEqual({ slot: 'death', frame: 0 });
    expect(pickHeroState({ ...base, over: true }, 0.3)).toEqual({ slot: 'death', frame: 1 });
    expect(pickHeroState({ ...base, over: true }, 0.6)).toEqual({ slot: 'death', frame: 2 });
    expect(pickHeroState({ ...base, over: true }, 0.9)).toEqual({ slot: 'death', frame: 3 });
    // Holds the last frame if the overlay is ever late.
    expect(pickHeroState({ ...base, over: true }, 5)).toEqual({ slot: 'death', frame: 3 });
  });

  it('never plays a corpse on a cleared stage', () => {
    expect(pickHeroState({ ...base, over: true, victory: true }, 0.4)).toBeNull();
  });

  it('will not interrupt a swing — attack telegraphs are gameplay information', () => {
    expect(pickHeroState({ ...base, attacking: true, inv: 0.7, over: false })).toBeNull();
  });

  it('flinches while the i-frame window is fresh, then returns to the base sheet', () => {
    expect(pickHeroState({ ...base, inv: 0.7 })).toEqual({ slot: 'hurt', frame: 0 });
    expect(pickHeroState({ ...base, inv: 0.4 })).toEqual({ slot: 'hurt', frame: 1 });
    // Tailing i-frames read as a normal hero again.
    expect(pickHeroState({ ...base, inv: 0.2 })).toBeNull();
  });

  it('substitutes the low-HP idle below 30% health', () => {
    const low = { ...base, hp: 29 };
    const first = pickHeroState(low);
    expect(first?.slot).toBe('lowHp');
    expect([1, 2]).toContain(first?.frame);
    // Frame 3 is the stunned pose — never used for a plain low-HP idle.
    expect(pickHeroState({ ...low, elapsed: 1.0 })?.frame).toBe(2);
    expect(pickHeroState({ ...low, elapsed: 0.1 })?.frame).toBe(1);
    expect(pickHeroState({ ...base, hp: 30 })).toBeNull();
  });

  it('uses the airborne pose off the ground', () => {
    expect(pickHeroState({ ...base, jump: 40 })).toEqual({ slot: 'air', frame: 2 });
    expect(pickHeroState({ ...base, jump: 12 })).toBeNull();
  });

  it('hurt outranks low HP so a killing blow still shows the flinch', () => {
    expect(pickHeroState({ ...base, hp: 5, inv: 0.7 })?.slot).toBe('hurt');
  });
});

describe('state sheet wiring', () => {
  it('registers Lumi only, and leaves the base row contract alone', () => {
    expect(Object.keys(STATE_ATLASES)).toEqual(['lumi']);
    const meta = STATE_ATLASES.lumi!;
    expect(meta.rowMap).toEqual({ hurt: 2, lowHp: 2, death: 3, air: 0 });
    // The base sheet is untouched: still a 4×4 idle/run/attack/special atlas.
    expect(ATLASES.lumi.rowMap).toEqual({ idle: 0, run: 1, attack: 2, special: 3 });
    expect(ATLASES.lumi.file).toBe('lumi-spirit-weaver-spritesheet-v2.webp');
  });

  it('ships the atlas file at the declared size', () => {
    const meta = STATE_ATLASES.lumi!;
    expect(meta.width).toBe(2048);
    expect(meta.height).toBe(2048);
    expect(meta.cellSize * meta.columns).toBe(meta.width);
    expect(meta.cellSize * meta.rows).toBe(meta.height);
    expect(existsSync(`public/resources/${meta.file}`)).toBe(true);
  });

  it('gives the results overlay time to wait for the death row', () => {
    expect(DEATH_ANIM_MS).toBe(1000);
  });
});
