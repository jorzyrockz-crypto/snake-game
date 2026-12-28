import { describe, expect, it } from 'vitest';
import { createGameState, sparkGuardCost, updateGame } from './simulation';
import type { BossHazardKind, CharacterId, GameState, InputState } from './types';

const INPUT: InputState = { left: false, right: false, up: false, down: false };

function stage(char: CharacterId): GameState {
  const state = createGameState(char, 'training');
  state.spawnIn = 999;
  state.player.x = 400;
  state.player.lane = 1;
  state.player.jump = 0;
  state.player.inv = 0;
  return state;
}

function volley(state: GameState, damage = 12, radius = 11): void {
  const list = state.enemyProjectiles ?? (state.enemyProjectiles = []);
  list.push({
    id: 9000 + list.length,
    x: state.player.x,
    lane: state.player.lane,
    vx: 0,
    life: 1,
    maxLife: 1,
    damage,
    radius,
    color: '#f87171',
    coreColor: '#fee2e2',
    style: 'bolt',
    minionId: 'shrineAcolyte',
  });
}

/** A boss hazard parked on the player, one tick from impact. */
function hazard(state: GameState, kind: BossHazardKind, radius: number, damage = 22): void {
  state.bossHazards.push({
    kind,
    x: state.player.x,
    lane: state.player.lane,
    time: 0,
    delay: 0,
    duration: 0.4,
    radius,
    damage,
    hit: false,
  });
}

describe("Zeko's orbiting sparks", () => {
  it('swats a ranged shot out of the air and spends a stack doing it', () => {
    const state = stage('zeko');
    state.player.momentum = 3;
    // One second left, not a full window: if blocking refreshed the aura this
    // would jump back to the full Momentum timeout and the guard would feed itself.
    state.player.momentumTimer = 1;
    const hp = state.player.hp;
    volley(state);
    updateGame(state, 1 / 60, INPUT);
    expect(state.player.hp).toBe(hp);
    expect(state.player.momentum).toBe(2);
    expect(state.enemyProjectiles ?? []).toHaveLength(0);
    // Blocking must not refresh the aura, or the guard would feed itself.
    expect(state.player.momentumTimer).toBeLessThanOrEqual(1);
  });

  it('cannot block with no momentum, and the shot lands', () => {
    const state = stage('zeko');
    state.player.momentum = 0;
    const hp = state.player.hp;
    volley(state);
    updateGame(state, 1 / 60, INPUT);
    expect(state.player.hp).toBeLessThan(hp);
  });

  it('is Zeko only — another hunter with momentum set is still hit', () => {
    const state = stage('yuki');
    // Momentum is Zeko's stat, but force a value anyway: the guard must key off
    // the character, not off the number.
    state.player.momentum = 3;
    const hp = state.player.hp;
    volley(state);
    updateGame(state, 1 / 60, INPUT);
    expect(state.player.hp).toBeLessThan(hp);
    expect(state.player.momentum).toBe(3);
  });

  it('charges by projectile size, and pays in full or not at all', () => {
    // Every ranged minion in the roster fires radius 11-12 today: one stack.
    expect(sparkGuardCost(11)).toBe(1);
    expect(sparkGuardCost(12)).toBe(1);
    expect(sparkGuardCost(13)).toBe(1);
    expect(sparkGuardCost(14)).toBe(2);
    expect(sparkGuardCost(26)).toBe(2);
    expect(sparkGuardCost(27)).toBe(3);
    expect(sparkGuardCost(40)).toBe(3);
    expect(sparkGuardCost(41)).toBe(4);
    expect(sparkGuardCost(235)).toBe(4);
  });

  it('a shot he cannot afford is not half-blocked — it lands', () => {
    const state = stage('zeko');
    state.player.momentum = 1;
    state.player.momentumTimer = 2.5;
    const hp = state.player.hp;
    volley(state, 12, 20); // 2-stack bolt against 1 stack
    updateGame(state, 1 / 60, INPUT);
    expect(state.player.hp).toBeLessThan(hp);
    expect(state.player.momentum).toBe(1);
    expect(state.enemyProjectiles ?? []).toHaveLength(0); // it flew through, not blocked
  });

  it('spends the exact size cost, leaving the rest of the orbit intact', () => {
    const state = stage('zeko');
    state.player.momentum = 5;
    state.player.momentumTimer = 2.5;
    volley(state, 20, 20); // 2-stack bolt
    updateGame(state, 1 / 60, INPUT);
    expect(state.player.momentum).toBe(3);
  });

  it('the full orbit buys six light shots, three medium or two heavy', () => {
    const light = stage('zeko');
    light.player.momentum = 6;
    for (let i = 0; i < 6; i += 1) volley(light, 12, 11);
    updateGame(light, 1 / 60, INPUT);
    expect(light.player.momentum).toBe(0);

    const medium = stage('zeko');
    medium.player.momentum = 6;
    for (let i = 0; i < 3; i += 1) volley(medium, 12, 20);
    updateGame(medium, 1 / 60, INPUT);
    expect(medium.player.momentum).toBe(0);

    const heavy = stage('zeko');
    heavy.player.momentum = 6;
    for (let i = 0; i < 2; i += 1) volley(heavy, 12, 30);
    updateGame(heavy, 1 / 60, INPUT);
    expect(heavy.player.momentum).toBe(0);
  });

  it('runs out: six stacks eat six shots, the seventh lands', () => {
    const state = stage('zeko');
    state.player.momentum = 6;
    state.player.momentumTimer = 2.5;
    const hp = state.player.hp;
    for (let i = 0; i < 6; i += 1) volley(state);
    updateGame(state, 1 / 60, INPUT);
    expect(state.player.momentum).toBe(0);
    expect(state.player.hp).toBe(hp);
    volley(state);
    updateGame(state, 1 / 60, INPUT);
    expect(state.player.hp).toBeLessThan(hp);
  });

  it('swats a boss bolt too: a 48px eclipse bolt costs 4 of 6', () => {
    const state = stage('zeko');
    state.player.momentum = 6;
    state.player.momentumTimer = 2.5;
    const hp = state.player.hp;
    hazard(state, 'eclipseBolt', 48);
    updateGame(state, 1 / 60, INPUT);
    expect(state.player.hp).toBe(hp);
    expect(state.player.momentum).toBe(2);
  });

  it('cannot afford the boss bolt, so it lands and the orbit is untouched', () => {
    const state = stage('zeko');
    state.player.momentum = 3;
    state.player.momentumTimer = 2.5;
    const hp = state.player.hp;
    hazard(state, 'eclipseBolt', 48);
    updateGame(state, 1 / 60, INPUT);
    expect(state.player.hp).toBeLessThan(hp);
    expect(state.player.momentum).toBe(3);
  });

  it('a homing wisp (40px) is 3 of 6, so two per orbit', () => {
    const state = stage('zeko');
    state.player.momentum = 6;
    state.player.momentumTimer = 2.5;
    const hp = state.player.hp;
    hazard(state, 'soulWisp', 40);
    hazard(state, 'soulWisp', 40);
    updateGame(state, 1 / 60, INPUT);
    expect(state.player.hp).toBe(hp);
    expect(state.player.momentum).toBe(0);
  });

  it('terrain is not a projectile: a fire pillar lands through a full orbit', () => {
    const state = stage('zeko');
    state.player.momentum = 6;
    state.player.momentumTimer = 2.5;
    const hp = state.player.hp;
    hazard(state, 'firePillar', 42);
    updateGame(state, 1 / 60, INPUT);
    expect(state.player.hp).toBeLessThan(hp);
    expect(state.player.momentum).toBe(6);
  });

  it('only Zeko gets the guard', () => {
    const state = stage('ren');
    state.player.momentum = 6;
    state.player.momentumTimer = 2.5;
    const hp = state.player.hp;
    hazard(state, 'eclipseBolt', 48);
    updateGame(state, 1 / 60, INPUT);
    expect(state.player.hp).toBeLessThan(hp);
  });

  it('a block leaves a visible flash on Zeko, and it fades', () => {
    const state = stage('zeko');
    state.player.momentum = 3;
    state.player.momentumTimer = 2.5;
    volley(state, 12, 11);
    updateGame(state, 1 / 60, INPUT);
    // The ring in the renderer reads this: without it the guard is invisible in a
    // busy fight, which is exactly what "I can barely see it" was.
    expect(state.player.guardFlash).toBeGreaterThan(0.2);
    for (let i = 0; i < 30; i += 1) updateGame(state, 1 / 60, INPUT);
    expect(state.player.guardFlash).toBe(0);
  });
});
