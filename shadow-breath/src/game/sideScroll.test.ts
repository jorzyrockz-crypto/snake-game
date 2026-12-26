import { describe, expect, it } from 'vitest';
import { GAME_WIDTH, SIDE_SCROLL_PAD } from './config';
import { createGameState, hurtPlayer, spawnEnemy, updateGame, worldBoundsX } from './simulation';
import type { InputState } from './types';

function emptyInput(overrides: Partial<InputState> = {}): InputState {
  return {
    left: false,
    right: false,
    up: false,
    down: false,
    ...overrides,
  };
}

describe('side-scrolling world & camera (waves-first)', () => {
  it('expands horizontal bounds to 1600px during mob waves and tracks cameraX smoothly', () => {
    const state = createGameState('yuki', 'story', 'normal', false, 1);
    expect(worldBoundsX(state)).toEqual({ min: -SIDE_SCROLL_PAD, max: GAME_WIDTH + SIDE_SCROLL_PAD });

    // Hold right long enough to travel past the original GAME_WIDTH (960)
    const right = emptyInput({ right: true });
    for (let i = 0; i < 200; i += 1) {
      updateGame(state, 0.03, right);
    }
    expect(state.player.x).toBeGreaterThan(GAME_WIDTH);
    expect(state.player.x).toBeLessThanOrEqual(GAME_WIDTH + SIDE_SCROLL_PAD - 60);
    expect(state.cameraX ?? 0).toBeGreaterThan(150);
    expect(state.cameraX ?? 0).toBeLessThanOrEqual(SIDE_SCROLL_PAD);

    // Hold left long enough to travel past x = 0 into the left wing
    const left = emptyInput({ left: true });
    for (let i = 0; i < 320; i += 1) {
      updateGame(state, 0.03, left);
    }
    expect(state.player.x).toBeLessThan(0);
    expect(state.player.x).toBeGreaterThanOrEqual(-SIDE_SCROLL_PAD + 60);
    expect(state.cameraX ?? 0).toBeLessThan(-150);
    expect(state.cameraX ?? 0).toBeGreaterThanOrEqual(-SIDE_SCROLL_PAD);
  });

  it('smoothly tightens back to the fair [0, GAME_WIDTH] arena when a boss spawns', () => {
    const state = createGameState('yuki', 'story', 'normal', false, 1);
    state.player.x = GAME_WIDTH + 240;
    state.cameraX = 280;

    spawnEnemy(state, { forceBoss: true });
    expect(worldBoundsX(state)).toEqual({ min: 0, max: GAME_WIDTH });

    const idle = emptyInput();
    for (let i = 0; i < 80; i += 1) {
      updateGame(state, 0.03, idle);
    }
    expect(state.player.x).toBeLessThanOrEqual(GAME_WIDTH - 60);
    expect(Math.abs(state.cameraX ?? 0)).toBeLessThan(2);
  });

  it('completely freezes enemy movement, attacks, and player damage while paused', () => {
    const state = createGameState('yuki', 'story', 'normal', false, 1);
    spawnEnemy(state, { forceBoss: true });
    const enemy = state.enemies[0];
    enemy.x = state.player.x + 20;
    enemy.lane = state.player.lane;
    enemy.state = 'windup';
    enemy.timer = 0.01;
    const hpBefore = state.player.hp;
    const enemyXBefore = enemy.x;
    const elapsedBefore = state.elapsed;

    state.paused = true;
    for (let i = 0; i < 300; i += 1) {
      updateGame(state, 1 / 60, emptyInput({ right: true }));
    }
    hurtPlayer(state, 50);

    expect(state.player.hp).toBe(hpBefore);
    expect(enemy.x).toBe(enemyXBefore);
    expect(enemy.state).toBe('windup');
    expect(state.elapsed).toBe(elapsedBefore);
  });
});
