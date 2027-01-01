import type { GameState, SpiritFlowerBurstState } from './types';

// One-shot harvest sequence: F09–F16 (75+75+70+70+90+110+120+140 = 750 ms)
export const LUMI_HARVEST_DURATIONS_MS: readonly number[] = [75, 75, 70, 70, 90, 110, 120, 140];
export const LUMI_HARVEST_TOTAL_SEC = 0.75;

/** Stack-driven cell index (0..7) for Lumi's Spirit Flower mark on enemies. */
export function spiritFlowerMarkCell(stacks: number, elapsedSec: number): number {
  const s = Math.max(0, Math.min(4, Math.floor(stacks)));
  if (s <= 0) return 0; // F01: Seed
  if (s === 1) return 1; // F02: Single petal (hold)
  if (s === 2) return (elapsedSec * 1000) % 270 < 130 ? 2 : 3; // F03–F04 loop
  if (s === 3) return (elapsedSec * 1000) % 270 < 130 ? 4 : 5; // F05–F06 loop
  return (elapsedSec * 1000) % 270 < 130 ? 6 : 7;              // F07–F08 Harvest-Ready loop
}

/** One-shot harvest burst cell index (8..15) for F09–F16. */
export function spiritFlowerBurstCell(timeSec: number): number {
  const ms = Math.max(0, timeSec * 1000);
  let acc = 0;
  for (let i = 0; i < LUMI_HARVEST_DURATIONS_MS.length; i += 1) {
    acc += LUMI_HARVEST_DURATIONS_MS[i];
    if (ms < acc) return 8 + i;
  }
  return 15;
}

export function spawnSpiritFlowerBurst(state: GameState, x: number, lane: number, stacks: number): void {
  if (stacks <= 0) return;
  if (!state.spiritFlowerBursts) state.spiritFlowerBursts = [];
  if (state.spiritFlowerBursts.length >= 16) state.spiritFlowerBursts.shift();
  const burst: SpiritFlowerBurstState = {
    id: state.nextEnemyId++,
    x,
    lane,
    stacks,
    time: 0,
  };
  state.spiritFlowerBursts.push(burst);
}

export function updateSpiritFlowerBursts(state: GameState, dt: number): void {
  const list = state.spiritFlowerBursts;
  if (!list || list.length === 0) return;
  for (let i = list.length - 1; i >= 0; i -= 1) {
    list[i].time += dt;
    if (list[i].time >= LUMI_HARVEST_TOTAL_SEC) list.splice(i, 1);
  }
}
