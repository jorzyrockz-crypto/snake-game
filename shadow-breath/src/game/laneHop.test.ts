import { describe, expect, it } from 'vitest';
import { LANE_HOP_DURATION } from './config';
import { createGameState, updateGame } from './simulation';
import type { GameState, InputState } from './types';

const idle: InputState = { left: false, right: false, up: false, down: false };
const upInput: InputState = { ...idle, up: true };
const downInput: InputState = { ...idle, down: true };

function setup(): GameState {
  const state = createGameState('yuki', 'story');
  // Hold enemy spawns off (spawnIn is the spawn timer, not a player gate).
  state.spawnIn = 999;
  state.enemies = [];
  state.player.x = 400;
  state.player.lane = 1;
  state.player.laneY = 1;
  state.player.laneHopFrom = 1;
  state.player.laneHop = 0;
  state.player.jump = 0;
  state.player.jumpVy = 0;
  state.player.knockTimer = 0;
  return state;
}

function step(state: GameState, seconds: number, input: InputState = idle): void {
  const frames = Math.max(1, Math.ceil(seconds / (1 / 60)));
  for (let i = 0; i < frames; i += 1) updateGame(state, 1 / 60, input);
}

describe('lane-swap hop', () => {
  it('switches the gameplay lane instantly but glides the visual lane', () => {
    const state = setup();
    step(state, 1 / 60, upInput);
    // Gameplay (hit detection, targeting) sees the new lane immediately...
    expect(state.player.lane).toBe(0);
    expect(state.player.laneHop ?? 0).toBeGreaterThan(0);
    // ...while the drawn lane glides 1 -> 0 over the hop duration.
    step(state, LANE_HOP_DURATION / 2);
    expect(state.player.laneY ?? -1).toBeGreaterThan(0.2);
    expect(state.player.laneY ?? -1).toBeLessThan(0.8);
    step(state, LANE_HOP_DURATION);
    expect(state.player.laneY).toBe(0);
    expect(state.player.laneHop).toBe(0);
  });

  it('hops down a lane too, and re-targets cleanly on a quick reverse swap', () => {
    const state = setup();
    step(state, 1 / 60, downInput);
    expect(state.player.lane).toBe(2);
    step(state, LANE_HOP_DURATION + 0.05);
    expect(state.player.laneY).toBe(2);

    // Swap back up mid-hop (after the 0.14s lane cooldown): the glide
    // re-targets from wherever the sprite currently is, landing exactly.
    const state2 = setup();
    step(state2, 1 / 60, downInput);
    step(state2, 0.15);
    expect(state2.player.laneHop ?? 0).toBeGreaterThan(0);
    step(state2, 1 / 60, upInput);
    expect(state2.player.lane).toBe(1);
    step(state2, LANE_HOP_DURATION + 0.05);
    expect(state2.player.laneY).toBe(1);
    expect(state2.player.laneHop).toBe(0);
  });

  it('does not hop when already at the edge lane', () => {
    const state = setup();
    state.player.lane = 0;
    state.player.laneY = 0;
    state.player.laneHopFrom = 0;
    step(state, 1 / 60, upInput);
    expect(state.player.lane).toBe(0);
    expect(state.player.laneHop ?? 0).toBe(0);
    expect(state.player.laneY).toBe(0);
  });
});
