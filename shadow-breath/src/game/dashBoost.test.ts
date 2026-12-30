import { describe, expect, it } from 'vitest';
import { DASH_BOOST_DURATION } from './config';
import { createGameState, startDash, updateGame } from './simulation';
import type { GameState, InputState } from './types';

const idle: InputState = { left: false, right: false, up: false, down: false };
const rightInput: InputState = { ...idle, right: true };

function setup(): GameState {
  const state = createGameState('yuki', 'story');
  // Hold enemy spawns off (spawnIn is the spawn timer, not a player gate).
  state.spawnIn = 999;
  state.enemies = [];
  state.player.x = 400;
  state.player.lane = 1;
  state.player.laneY = 1;
  state.player.facing = 1;
  state.player.jump = 0;
  state.player.jumpVy = 0;
  state.player.dashBoost = 0;
  state.player.dash = 0;
  state.player.dashCd = 0;
  return state;
}

function stepFrames(state: GameState, frames: number, input: InputState = idle): void {
  for (let i = 0; i < frames; i += 1) updateGame(state, 1 / 60, input);
}

/** Distance covered holding right for one second from a fixed start. */
function oneSecondRun(state: GameState): number {
  state.player.x = 400;
  stepFrames(state, 60, rightInput);
  return state.player.x - 400;
}

describe('post-dash speed boost', () => {
  it('boosts movement speed right after a dash, then decays back to baseline over 5s', () => {
    const baselineState = setup();
    const baseline = oneSecondRun(baselineState);
    expect(baseline).toBeGreaterThan(150);

    const state = setup();
    expect(startDash(state, rightInput)).toBe(true);
    expect(state.player.dashBoost).toBe(DASH_BOOST_DURATION);
    // Let the 0.18s dash burst itself finish; the boost keeps decaying after it.
    stepFrames(state, 12);
    expect(state.player.dash).toBeLessThanOrEqual(0);
    expect(state.player.dashBoost ?? 0).toBeGreaterThan(DASH_BOOST_DURATION - 0.5);

    const boosted = oneSecondRun(state);
    // Peak +45% decaying linearly: the 1s window averages roughly +35-40%.
    expect(boosted).toBeGreaterThan(baseline * 1.25);
    expect(boosted).toBeLessThan(baseline * 1.6);

    // After the full 5s decay window, speed is back to baseline.
    stepFrames(state, 360);
    expect(state.player.dashBoost).toBe(0);
    const decayed = oneSecondRun(state);
    expect(Math.abs(decayed - baseline) / baseline).toBeLessThan(0.08);
  });

  it('refreshes to full on the next dash', () => {
    const state = setup();
    expect(startDash(state, rightInput)).toBe(true);
    stepFrames(state, 180); // 3s: boost partly decayed, dash cooldown long gone
    expect(state.player.dashBoost ?? 0).toBeLessThan(DASH_BOOST_DURATION * 0.5);
    expect(startDash(state, rightInput)).toBe(true);
    expect(state.player.dashBoost).toBe(DASH_BOOST_DURATION);
  });
});
