import { describe, expect, it } from 'vitest';
import { createGameState, updateGame } from './simulation';
import type { CharacterId, GameState, InputState } from './types';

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

function volley(state: GameState, damage = 12): void {
  const list = state.enemyProjectiles ?? (state.enemyProjectiles = []);
  list.push({
    id: 9000 + list.length,
    x: state.player.x,
    lane: state.player.lane,
    vx: 0,
    life: 1,
    maxLife: 1,
    damage,
    radius: 8,
    color: '#f87171',
    coreColor: '#fee2e2',
    style: 'bolt',
    minionId: 'shrineAcolyte',
  });
}

describe("Zeko's orbiting sparks", () => {
  it('swats a ranged shot out of the air and spends a stack doing it', () => {
    const state = stage('zeko');
    state.player.momentum = 3;
    state.player.momentumTimer = 2.5;
    const hp = state.player.hp;
    volley(state);
    updateGame(state, 1 / 60, INPUT);
    expect(state.player.hp).toBe(hp);
    expect(state.player.momentum).toBe(2);
    expect(state.enemyProjectiles ?? []).toHaveLength(0);
    // Blocking must not refresh the aura, or the guard would feed itself.
    expect(state.player.momentumTimer).toBeLessThanOrEqual(2.5);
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
});
