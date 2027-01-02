import { describe, expect, it } from 'vitest';
import { CHARACTERS, HERO_SKILL_IDS, JORUX_SKILLS, JORUX_TUNING, SCARLET_STARFALL } from './config';
import { createGameState, startAttack, startSkill, startUltimate, updateGame } from './simulation';
import { joruxBasicPose } from './renderer';

function step(state: ReturnType<typeof createGameState>, seconds: number, dt = 1 / 60): void {
  const ticks = Math.ceil(seconds / dt);
  for (let i = 0; i < ticks; i += 1) {
    updateGame(state, dt, { left: false, right: false, up: false, down: false });
  }
}

function dummyEnemy(_state: ReturnType<typeof createGameState>, id: number, x: number, lane: number, hp = 500) {
  return {
    id,
    kind: 'demon',
    x,
    lane,
    hp,
    maxHp: hp,
    speed: 0,
    damage: 0,
    attackCd: 99,
    slow: 0,
    burn: 0,
    hitFlash: 0,
    dead: false,
    state: 'chase',
    stateTimer: 0,
  } as never;
}

describe('Jorux (The Azure Dragon Fist)', () => {
  it('registers metadata, stats, palette, and 3 skills + ultimate', () => {
    const j = CHARACTERS.jorux;
    expect(j.id).toBe('jorux');
    expect(j.name).toBe('Jorux');
    expect(j.className).toBe('The Azure Dragon Fist');
    expect(j.age).toBe(25);
    expect(j.hp).toBe(77); // -20% base stats pass (was 96)
    expect(j.speed).toBe(228);
    expect(j.damage).toBe(14); // -20% base stats pass (was 18)
    expect(j.range).toBe(240);
    expect(j.color).toBe('#dc2626');
    expect(j.secondary).toBe('#38bdf8');
    expect(HERO_SKILL_IDS.jorux).toEqual(['sigilSpread', 'rubyLance', 'crimsonSwap']);
    expect(JORUX_SKILLS.sigilSpread.cooldown).toBe(6.5);
    expect(JORUX_SKILLS.rubyLance.cooldown).toBe(7.0);
    expect(JORUX_SKILLS.crimsonSwap.cooldown).toBe(8.5);
    expect(SCARLET_STARFALL.damage).toBe(70); // -20% skill/ult pass (was 88)
  });

  it('Azure Dragon Sphere fires a piercing orb that detonates in a starburst', () => {
    const state = createGameState('jorux', 'training', 'normal', true);
    state.player.lane = 1;
    const enemy = dummyEnemy(state, 101, state.player.x + 300, 1);
    state.enemies = [enemy];
    const enemyRef = state.enemies[0];

    expect(startSkill(state, 'sigilSpread')).toBe(true);
    step(state, 0.25);
    // The orb is in flight down the lane.
    expect(state.effects.some((e) => e.kind === 'joruxDragonOrb')).toBe(true);

    // Orb contact + eventual starburst detonation at max range.
    step(state, 1.6);
    expect(enemyRef.hp).toBeLessThan(500);
    expect(state.effects.some((e) => e.kind === 'joruxDragonOrb')).toBe(false);
    expect(state.effects.some((e) => e.kind === 'joruxSigilErupt')).toBe(true);
    // A connecting skill hit granted 1 Dragon Ki.
    expect(state.player.joruxKi ?? 0).toBeGreaterThanOrEqual(1);
    void enemy;
  });

  it('Tri-Dragon Barrage launches three dragon heads across the lanes', () => {
    const state = createGameState('jorux', 'training', 'normal', true);
    state.player.lane = 1;
    const top = dummyEnemy(state, 201, state.player.x + 300, 0);
    const bottom = dummyEnemy(state, 202, state.player.x + 300, 2);
    state.enemies = [top, bottom];

    expect(startSkill(state, 'crimsonSwap')).toBe(true);
    step(state, 0.2);
    const headLanes = state.effects.filter((e) => e.kind === 'joruxDragonHead').map((e) => e.lane);
    expect(new Set(headLanes)).toEqual(new Set([0, 1, 2]));

    // Heads travel and strike the outer lanes.
    step(state, 0.55);
    expect(state.enemies[0].hp).toBeLessThan(500);
    expect(state.enemies[1].hp).toBeLessThan(500);
    expect(state.player.joruxKi ?? 0).toBeGreaterThanOrEqual(1);
  });

  it('Coiling Dragon Rush dashes through enemies and strikes on pass-through', () => {
    const state = createGameState('jorux', 'training', 'normal', true);
    state.player.lane = 1;
    const startX = state.player.x;
    state.enemies = [dummyEnemy(state, 501, startX + 300, 1)];

    expect(startSkill(state, 'rubyLance')).toBe(true);
    step(state, 0.55);

    // The dash carried Jorux well past his starting point...
    expect(state.player.x).toBeGreaterThan(startX + 200);
    // ...and the enemy took the rush strike + wake pillar damage.
    expect(state.enemies[0].hp).toBeLessThan(500);
    expect(state.player.joruxKi ?? 0).toBeGreaterThanOrEqual(1);
  });

  it('Dragon Ki builds on combo finishers; at 5 stacks Azure Overdrive arms barrier + empowerment', () => {
    const state = createGameState('jorux', 'training', 'normal', true);
    state.player.lane = 1;
    const enemy = dummyEnemy(state, 301, state.player.x + 150, 1, 9999);
    state.enemies = [enemy];

    for (let i = 0; i < JORUX_TUNING.kiMaxStacks; i += 1) {
      state.enemies[0].x = state.player.x + 150;
      state.player.combo = 2;
      state.player.lastAttack = state.elapsed;
      state.player.attack = null;
      expect(startAttack(state, 'light')).toBe(true);
      step(state, 0.4);
    }
    expect(state.player.joruxKi).toBe(JORUX_TUNING.kiMaxStacks);
    expect(state.player.joruxEmpowered).toBe(true);
    expect(state.player.joruxBarrier ?? 0).toBeGreaterThan(0);

    // His next skill consumes the empowerment.
    expect(startSkill(state, 'sigilSpread')).toBe(true);
    step(state, 0.25);
    expect(state.player.joruxEmpowered).toBe(false);
  });

  it('light basic sequence loops uppercut -> roundhouse -> palm finisher -> uppercut', () => {
    const state = createGameState('jorux', 'training', 'normal', true);
    state.player.lane = 1;
    state.enemies = [dummyEnemy(state, 601, state.player.x + 150, 1, 9999)];

    const tiers = [
      { combo: 1, effect: 'joruxBasicHit' },
      { combo: 2, effect: 'joruxSwapStreak' },
      { combo: 3, effect: 'joruxDragonHead' },
      { combo: 1, effect: 'joruxBasicHit' },
    ] as const;

    tiers.forEach((tier, idx) => {
      state.enemies[0].x = state.player.x + 150;
      state.enemies[0].lane = 1;
      state.effects.length = 0;
      expect(startAttack(state, 'light')).toBe(true);
      expect(state.player.attack?.combo).toBe(tier.combo);
      step(state, 0.18);
      expect(state.effects.some((e) => e.kind === tier.effect)).toBe(true);
      if (idx === 2) expect(state.effects.some((e) => e.kind === 'joruxSigilErupt')).toBe(true);
      step(state, 0.35);
      // Dragon Ki comes only from the palm finisher (tier 3), not tiers 1-2.
      expect(state.player.joruxKi ?? 0).toBe(idx >= 2 ? 1 : 0);
    });
  });

  it('basics turn toward a left-side opponent so the kick strikes left', () => {
    const state = createGameState('jorux', 'training', 'normal', true);
    state.player.lane = 1;
    state.player.facing = 1; // facing right, opponent on the left
    state.enemies = [dummyEnemy(state, 701, state.player.x - 150, 1, 9999)];

    // Tier 1: turns left at attack start and lands.
    expect(startAttack(state, 'light')).toBe(true);
    expect(state.player.facing).toBe(-1);
    expect(state.player.attack?.combo).toBe(1);
    step(state, 0.5);
    expect(state.enemies[0].hp).toBeLessThan(9999);

    // Tier 2 (roundhouse kick): still left — pose, streak VFX and hit all mirror.
    state.enemies[0].x = state.player.x - 150;
    state.effects.length = 0;
    expect(startAttack(state, 'light')).toBe(true);
    expect(state.player.facing).toBe(-1);
    expect(state.player.attack?.combo).toBe(2);
    step(state, 0.18);
    const streak = state.effects.find((e) => e.kind === 'joruxSwapStreak');
    expect(streak).toBeTruthy();
    expect(streak?.facing).toBe(-1);
    expect(streak?.x).toBeLessThan(state.player.x);
    step(state, 0.35);
    expect(state.enemies[0].hp).toBeLessThan(9999);

    // Far-away demons never steal his facing.
    const far = createGameState('jorux', 'training', 'normal', true);
    far.player.lane = 1;
    far.player.facing = 1;
    far.enemies = [dummyEnemy(far, 702, far.player.x - 1200, 1, 9999)];
    expect(startAttack(far, 'light')).toBe(true);
    expect(far.player.facing).toBe(1);
  });

  it('basic poses come from the skill-pose sheet cells per tier', () => {
    expect(joruxBasicPose({ kind: 'light', combo: 1 })).toEqual({ row: 0, col: 0 }); // rising uppercut
    expect(joruxBasicPose({ kind: 'light', combo: 2 })).toEqual({ row: 0, col: 2 }); // roundhouse kick
    expect(joruxBasicPose({ kind: 'light', combo: 3 })).toEqual({ row: 0, col: 1 }); // palm thrust
    expect(joruxBasicPose({ kind: 'heavy', combo: 0 })).toEqual({ row: 1, col: 2 }); // triple-dragon punch
    expect(joruxBasicPose({ kind: 'sigilSpread', combo: 0 })).toBeUndefined();
    expect(joruxBasicPose(undefined)).toBeUndefined();
  });

  it('Sky Dragon Descent drops a 14-comet shower + dragon dive finisher', () => {
    const state = createGameState('jorux', 'training', 'normal', true);
    state.player.energy = 100;
    state.player.lane = 2;
    const startX = state.player.x;
    // Enemy pack sits far ahead: the ult anchor must stay close to the caster,
    // not drift to the enemy centroid.
    const enemy = dummyEnemy(state, 401, startX + 700, 1);
    const nearEnemy = dummyEnemy(state, 402, startX + 180, 2);
    state.enemies = [enemy, nearEnemy];

    expect(startUltimate(state)).toBe(true);
    // Sequence snapshot at the press: dive target 220px ahead, Phase 1-3
    // i-frames granted, dragon sequence already playing.
    expect(state.joruxUltSeq?.targetX).toBe(startX + JORUX_TUNING.starfallAnchorAheadPx);
    expect(state.player.inv).toBeGreaterThanOrEqual(1.15);
    expect(state.effects.some((e) => e.kind === 'scarletStarfall')).toBe(true);
    // Phase 1 pull pulse (250ms): the near demon is dragged toward the caster.
    step(state, 0.3);
    expect(state.enemies[1].x).toBeLessThan(startX + 180);
    expect(state.enemies[1].slow).toBeGreaterThan(0);
    // Mid-sequence: dragon aloft toward the target — no meteor barrage.
    step(state, 0.45);
    const dragon = state.effects.find((e) => e.kind === 'scarletStarfall');
    expect(dragon).toBeTruthy();
    expect(Math.abs((dragon?.x ?? 0) - startX)).toBeLessThanOrEqual(JORUX_TUNING.starfallAnchorAheadPx + 40);
    expect(dragon?.lane).toBe(2);
    expect(state.joruxStarfall?.centerLane).toBe(2);
    expect(state.effects.filter((e) => e.kind === 'joruxStarfallMeteor').length).toBe(0);

    // Dive touchdown (~0.76s) + finisher slam (~0.8s): the far dummy has
    // already eaten the 56-damage surge before the old 1.6s mark.
    step(state, 0.3);
    expect(state.enemies[0].hp).toBeLessThanOrEqual(500 - 45); // -20% finisher (was 56)
    step(state, 1.5);
    expect(state.joruxStarfall).toBeNull();
  });
});
