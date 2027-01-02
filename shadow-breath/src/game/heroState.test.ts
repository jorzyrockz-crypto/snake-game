import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { heroPoseOverride, pickHeroState } from './renderer';
import { STATE_ATLASES, ATLASES, CHARACTERS, DEATH_ANIM_MS } from './config';

const base = {
  hp: 100,
  maxHp: 100,
  hurtT: 0,
  jump: 0,
  jumpVy: 0,
  attacking: false,
  moving: false,
  over: false,
  elapsed: 0,
};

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
    expect(pickHeroState({ ...base, attacking: true, hurtT: 0.4 })).toBeNull();
    expect(pickHeroState({ ...base, attacking: true, jump: 60, jumpVy: 200 })).toBeNull();
  });

  it('plays the knockback row for the length of the hurt pose', () => {
    const HURT = 0.45;
    expect(pickHeroState({ ...base, hurtT: HURT })).toEqual({ slot: 'knock', frame: 0 });
    expect(pickHeroState({ ...base, hurtT: HURT * 0.7 })).toEqual({ slot: 'knock', frame: 1 });
    expect(pickHeroState({ ...base, hurtT: HURT * 0.45 })).toEqual({ slot: 'knock', frame: 2 });
    expect(pickHeroState({ ...base, hurtT: HURT * 0.2 })).toEqual({ slot: 'knock', frame: 3 });
    expect(pickHeroState({ ...base, hurtT: 0 })).toBeNull();
  });

  it('does not flinch for i-frames that are not damage', () => {
    // Boss intro grace, boss death grace, dashes and ultimates all hand out
    // i-frames through `inv`. None of them may play the hurt row.
    for (const inv of [0.55, 0.72, 2.4, 0.35]) {
      expect(pickHeroState({ ...base, hurtT: 0, inv } as never)).toBeNull();
    }
  });

  it('knockback outranks the jump row while airborne', () => {
    expect(pickHeroState({ ...base, hurtT: 0.4, jump: 120, jumpVy: -200 })?.slot).toBe('knock');
  });

  it('plays the jump row as an arc: push-off, rise, apex, fall', () => {
    expect(pickHeroState({ ...base, jump: 60, jumpVy: 300 })).toEqual({ slot: 'air', frame: 0 });
    expect(pickHeroState({ ...base, jump: 120, jumpVy: 150 })).toEqual({ slot: 'air', frame: 1 });
    expect(pickHeroState({ ...base, jump: 150, jumpVy: 0 })).toEqual({ slot: 'air', frame: 2 });
    expect(pickHeroState({ ...base, jump: 80, jumpVy: -260 })).toEqual({ slot: 'air', frame: 3 });
    // Grounded: no jump row.
    expect(pickHeroState({ ...base, jump: 12 })).toBeNull();
  });

  it('plays the jump row during a lane-swap hop, without outranking swings or flinches', () => {
    // Hop progress drives the same push-off -> rise -> apex -> fall frames.
    expect(pickHeroState({ ...base, laneHop: 0.1 })).toEqual({ slot: 'air', frame: 0 });
    expect(pickHeroState({ ...base, laneHop: 0.4 })).toEqual({ slot: 'air', frame: 1 });
    expect(pickHeroState({ ...base, laneHop: 0.6 })).toEqual({ slot: 'air', frame: 2 });
    expect(pickHeroState({ ...base, laneHop: 0.95 })).toEqual({ slot: 'air', frame: 3 });
    // Landed / not hopping: no pose (and the low-HP idle still applies at rest).
    expect(pickHeroState({ ...base, laneHop: 1 })).toBeNull();
    expect(pickHeroState({ ...base, laneHop: 0 })).toBeNull();
    // Attack telegraphs and hurt flinches still outrank the hop.
    expect(pickHeroState({ ...base, laneHop: 0.4, attacking: true })).toBeNull();
    expect(pickHeroState({ ...base, laneHop: 0.4, hurtT: 0.4 })?.slot).toBe('knock');
  });

  it('substitutes the critical idle below 30% health while standing still', () => {
    const low = { ...base, hp: 29 };
    const first = pickHeroState(low);
    expect(first?.slot).toBe('lowHp');
    expect([1, 2]).toContain(first?.frame);
    expect(pickHeroState({ ...low, elapsed: 1.0 })?.frame).toBe(2);
    expect(pickHeroState({ ...low, elapsed: 0.1 })?.frame).toBe(1);
    // A moving low-HP hero still runs on the base row, and 30% is not yet critical.
    expect(pickHeroState({ ...low, moving: true })).toBeNull();
    expect(pickHeroState({ ...base, hp: 30 })).toBeNull();
  });

  it('hurt outranks the critical idle so a killing blow still shows the knockback', () => {
    expect(pickHeroState({ ...base, hp: 5, hurtT: 0.4 })?.slot).toBe('knock');
  });
});

describe('hero pose overrides', () => {
  const heroState = (char: string, patch: Record<string, unknown> = {}) =>
    ({ char, player: { guardTimer: 0, attack: null, ...patch } }) as never;

  it('keeps Theo\'s Seismic Counter brace above every state row', () => {
    expect(heroPoseOverride(heroState('theo', { guardTimer: 0.4 }))).toBe(true);
    // Mid-swing the brace yields to the attack, exactly as it did before.
    expect(heroPoseOverride(heroState('theo', { guardTimer: 0.4, attack: { kind: 'light' } }))).toBe(false);
    // No brace window: states are free to play.
    expect(heroPoseOverride(heroState('theo'))).toBe(false);
  });

  it('outranks Theo\'s state sheet rows as well as the base idle', () => {
    expect(STATE_ATLASES.theo).toBeDefined();
    expect(heroPoseOverride(heroState('theo', { guardTimer: 0.3 }))).toBe(true);
  });

  it('leaves other heroes alone', () => {
    for (const char of ['lumi', 'yuki', 'ren', 'zeko', 'vexa', 'hana']) {
      expect(heroPoseOverride(heroState(char, { guardTimer: 0.4 }))).toBe(false);
    }
  });
});

describe('state sheet wiring', () => {
  it('registers a sheet for the drawn heroes and none for the rest', () => {
    // Every playable hero's reaction sheet, in the order they were authored.
    expect(Object.keys(STATE_ATLASES)).toEqual([
      'lumi', 'hana', 'vexa', 'theo', 'zeko', 'ren', 'yuki', 'jorux', 'asta', 'gwyn',
    ]);
    // The roster is complete: every playable hero has reaction art, so a new
    // hero id without a sheet is the only way this can regress.
    expect(Object.keys(STATE_ATLASES).sort()).toEqual(Object.keys(CHARACTERS).sort());
  });

  it('keeps every state sheet well-formed and its base contract untouched', () => {
    for (const [hero, meta] of Object.entries(STATE_ATLASES)) {
      expect(meta).toBeDefined();
      const sheet = meta!;
      // Rows 2 and 3 are always low-HP and death; row 1 is always the knock row.
      // The air row is either its own (0) or the knock row reused — Asta's sheet
      // spends row 0 on a Celebrate pose instead, so his air pose falls back to 1.
      expect(sheet.rowMap.knock).toBe(1);
      expect(sheet.rowMap.lowHp).toBe(2);
      expect(sheet.rowMap.death).toBe(3);
      expect([0, 1]).toContain(sheet.rowMap.air);
      expect(sheet.width).toBe(2048);
      expect(sheet.height).toBe(2048);
      expect(sheet.cellSize * sheet.columns).toBe(sheet.width);
      expect(sheet.cellSize * sheet.rows).toBe(sheet.height);
      expect(existsSync(`public/resources/${sheet.file}`)).toBe(true);
      // The base atlas each state sheet augments is idle/run/attack/special.
      // Asta and Gwyn authored theirs as Idle/Run/Jump/Basic Attack, so their
      // special falls back to the attack row (see their config comments).
      const base = ATLASES[hero as keyof typeof ATLASES];
      expect(base.rowMap.idle).toBe(0);
      expect(base.rowMap.run).toBe(1);
      expect([2, 3]).toContain(base.rowMap.attack);
      expect([2, 3]).toContain(base.rowMap.special);
      expect(base.file).not.toBe(sheet.file);
    }
    expect(ATLASES.lumi.file).toBe('lumi-spirit-weaver-spritesheet-v2.webp');
  });

  it('gives the results overlay time to wait for the death row', () => {
    expect(DEATH_ANIM_MS).toBe(1000);
  });
});
