import type { GameState } from './types';

// One-shot detonation sequence: F09–F16 (85+75+70+70+90+110+120+140 = 760 ms)
export const VEXA_HEX_BURST_DURATIONS_MS: readonly number[] = [85, 75, 70, 70, 90, 110, 120, 140];
export const VEXA_HEX_BURST_TOTAL_SEC = 0.76;

/** Stack-clamped cell index (0..8) for Vexa's Eclipse Hex seal on enemies. */
export function hexMarkCell(stacks: number, elapsedSec: number): number {
  const s = Math.max(1, Math.min(5, Math.floor(stacks)));
  const ms = elapsedSec * 1000;
  if (s === 1) return ms % 240 < 110 ? 0 : 1; // F01–F02 loop
  if (s === 2) return ms % 250 < 120 ? 2 : 3; // F03–F04 loop
  if (s === 3) return ms % 250 < 120 ? 4 : 5; // F05–F06 loop
  if (s === 4) return ms % 250 < 120 ? 6 : 7; // F07–F08 loop
  return 8;                                   // F09: 5-node Lock
}

/** One-shot detonation cell index (8..15) for F09–F16. */
export function hexBurstCell(timeSec: number): number {
  const ms = Math.max(0, timeSec * 1000);
  let acc = 0;
  for (let i = 0; i < VEXA_HEX_BURST_DURATIONS_MS.length; i += 1) {
    acc += VEXA_HEX_BURST_DURATIONS_MS[i];
    if (ms < acc) return 8 + i;
  }
  return 15;
}

export function spawnHexBurst(state: GameState, x: number, lane: number, stacks: number): void {
  if (stacks <= 0) return;
  if (!state.hexBursts) state.hexBursts = [];
  if (state.hexBursts.length >= 16) state.hexBursts.shift();
  state.hexBursts.push({
    id: state.nextEnemyId++,
    x,
    lane,
    stacks,
    time: 0,
  });
}

export function updateHexBursts(state: GameState, dt: number): void {
  const list = state.hexBursts;
  if (!list || list.length === 0) return;
  for (let i = list.length - 1; i >= 0; i -= 1) {
    list[i].time += dt;
    if (list[i].time >= VEXA_HEX_BURST_TOTAL_SEC) list.splice(i, 1);
  }
}
