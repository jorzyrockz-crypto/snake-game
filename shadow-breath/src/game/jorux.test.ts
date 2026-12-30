import { describe, expect, it } from 'vitest';
import { CHARACTERS, HERO_SKILL_IDS, JORUX_SKILLS, JORUX_TUNING, SCARLET_STARFALL } from './config';
import { createGameState, startSkill, startUltimate, updateGame } from './simulation';

function step(state: ReturnType<typeof createGameState>, seconds: number, dt = 1 / 60): void {
  const ticks = Math.ceil(seconds / dt);
  for (let i = 0; i < ticks; i += 1) {
    updateGame(state, dt, { left: false, right: false, up: false, down: false });
  }
}

describe('Jorux (The Crimson Dragon Fist)', () => {
  it('registers metadata, stats, palette, and 3 skills + ultimate', () => {
    const j = CHARACTERS.jorux;
    expect(j.id).toBe('jorux');
    expect(j.name).toBe('Jorux');
    expect(j.className).toBe('The Crimson Dragon Fist');
    expect(j.age).toBe(32);
    expect(j.hp).toBe(96);
    expect(j.speed).toBe(228);
    expect(j.damage).toBe(18);
    expect(j.range).toBe(240);
    expect(j.color).toBe('#dc2626');
    expect(j.secondary).toBe('#d97706');
    expect(HERO_SKILL_IDS.jorux).toEqual(['sigilSpread', 'rubyLance', 'crimsonSwap']);
    expect(JORUX_SKILLS.sigilSpread.cooldown).toBe(6.0);
    expect(JORUX_SKILLS.rubyLance.cooldown).toBe(6.5);
    expect(JORUX_SKILLS.crimsonSwap.cooldown).toBe(8.0);
    expect(SCARLET_STARFALL.damage).toBe(110);
  });

  it('Sigil Spread arms up to 4 ground sigils and replaces oldest on re-cast', () => {
    const state = createGameState('jorux', 'training', 'normal', true);
    state.enemies = [];
    expect(startSkill(state, 'sigilSpread')).toBe(true);
    step(state, 0.2);
    expect(state.joruxSigils?.length).toBe(JORUX_TUNING.maxActiveSigils);
    const firstId = state.joruxSigils![0].id;

    state.player.sigilSpreadCd = 0;
    state.player.attack = null;
    expect(startSkill(state, 'sigilSpread')).toBe(true);
    step(state, 0.2);
    expect(state.joruxSigils?.length).toBe(JORUX_TUNING.maxActiveSigils);
    expect(state.joruxSigils!.some((s) => s.id === firstId)).toBe(false);
  });

  it('Crimson Swap triggers Sigil-Swap double-hit synergy without swapping enemy away', () => {
    const state = createGameState('jorux', 'training', 'normal', true);
    state.enemies = [
      {
        id: 101,
        kind: 'demon',
        x: state.player.x + 260,
        lane: 1,
        hp: 200,
        maxHp: 200,
        speed: 0,
        damage: 0,
        attackCd: 99,
        slow: 0,
        burn: 0,
        hitFlash: 0,
        dead: false,
        state: 'chase',
        stateTimer: 0,
      } as never,
    ];
    state.joruxSigils = [
      { id: 1, x: state.player.x + 260, lane: 1, life: 6, maxLife: 7, radius: 72, armed: true, facing: 1 },
      { id: 2, x: state.player.x + 420, lane: 0, life: 6, maxLife: 7, radius: 72, armed: true, facing: 1 },
    ];
    const enemy = state.enemies[0];
    const startEnemyX = enemy.x;
    expect(startSkill(state, 'crimsonSwap')).toBe(true);
    step(state, 0.25);

    // Only the triggered sigil (#1) is consumed; #2 stays active.
    expect(state.joruxSigils?.map((s) => s.id)).toEqual([2]);
    // Enemy stayed on the sigil instead of being swapped back to Jorux's origin.
    expect(enemy.x).toBeGreaterThanOrEqual(startEnemyX);
    // Both damage ticks applied (26 + 22 = 48 before any crit/variance).
    expect(enemy.hp).toBeLessThanOrEqual(200 - (JORUX_TUNING.sigilDamage + JORUX_TUNING.swapDamage));
  });

  it('Crimson Swap blinks beside Boss instead of swapping Boss position', () => {
    const state = createGameState('jorux', 'training', 'normal', true);
    state.joruxSigils = [];
    state.enemies = [
      {
        id: 201,
        kind: 'boss',
        bossId: 'samurai',
        x: 700,
        lane: 1,
        hp: 800,
        maxHp: 800,
        speed: 0,
        damage: 0,
        attackCd: 99,
        slow: 0,
        burn: 0,
        hitFlash: 0,
        dead: false,
        state: 'chase',
        stateTimer: 0,
      } as never,
    ];
    const boss = state.enemies[0];
    expect(startSkill(state, 'crimsonSwap')).toBe(true);
    step(state, 0.15);
    expect(boss.x).toBe(700);
    expect(Math.abs(state.player.x - boss.x)).toBeLessThanOrEqual(160);
  });

  it('Scarlet Starfall drops meteor barrage + colossal centerpiece finisher', () => {
    const state = createGameState('jorux', 'training', 'normal', true);
    state.player.energy = 100;
    state.enemies = [
      {
        id: 301,
        kind: 'demon',
        x: state.player.x + 200,
        lane: 1,
        hp: 500,
        maxHp: 500,
        speed: 0,
        damage: 0,
        attackCd: 99,
        slow: 0,
        burn: 0,
        hitFlash: 0,
        dead: false,
        state: 'chase',
        stateTimer: 0,
      } as never,
    ];
    expect(startUltimate(state)).toBe(true);
    step(state, 2.2);
    expect(state.enemies[0].hp).toBeLessThan(500);
    expect(state.joruxStarfall).toBeNull();
  });
});
