// Lord 1's ten VFX sheets have been in the repo since the boss landed, so the
// procedural layer in drawKurokageAttackEffects is a *fallback* — but until this
// pass it painted on top of the loaded sheets anyway, doubling every effect. These
// tests pin both halves of the contract: the fallback is silent when a sheet is
// decoded, it draws when one is missing, and the ground telegraph never depends on
// the art at all.
import { describe, expect, it } from 'vitest';
import { drawKurokageAttackEffects, drawKurokageTelegraph } from './renderer';
import type { KurokageBossAttackKind } from './types';
import type { GameState } from './types';

type Counts = Record<string, number>;

const DRAW_CALLS = ['stroke', 'fill', 'fillRect', 'arc', 'ellipse', 'moveTo', 'lineTo', 'drawImage', 'setLineDash'] as const;

function countingCtx(): { ctx: CanvasRenderingContext2D; counts: Counts } {
  const counts: Counts = {};
  const bump = (name: string) => {
    counts[name] = (counts[name] ?? 0) + 1;
  };
  const handler: ProxyHandler<Record<string, unknown>> = {
    get(target, prop: string) {
      if (prop in target) return target[prop];
      return () => {
        bump(prop);
      };
    },
    set(target, prop: string, value) {
      target[prop] = value;
      return true;
    },
  };
  // Any property that is not explicitly set resolves to a counting no-op, so
  // `ctx.globalAlpha = ...` assignments land on the plain object and every draw
  // verb is counted without stubbing each one by hand.
  const ctx = new Proxy<Record<string, unknown>>({}, handler) as unknown as CanvasRenderingContext2D;
  return { ctx, counts };
}

const drawTotal = (counts: Counts) => DRAW_CALLS.reduce((sum, key) => sum + (counts[key] ?? 0), 0);

const bossAttack = (kind: KurokageBossAttackKind, time: number) => ({
  kind,
  time,
  duration: 3,
  windup: 0.8,
  facing: 1,
  targetX: 520,
  targetLane: 1,
  startX: 500,
  startLane: 1,
  hit: false,
  pulse: 0,
  step: 0,
  airHeight: 0,
});

const bossState = (kind: KurokageBossAttackKind, time: number): GameState => ({
  elapsed: 4,
  enemies: [{
    id: 1,
    kind: 'boss',
    bossId: 'kurokage',
    kurokagePhase: 1,
    dead: false,
    x: 500,
    lane: 1,
    bossAttack: bossAttack(kind, time),
  }],
} as unknown as GameState);

const decodedSheet = { complete: true, naturalWidth: 2048, naturalHeight: 2048 };
const withSheets = { get: () => decodedSheet } as never;
const withoutSheets = { get: () => undefined } as never;

// A moment inside each skill's active window where its procedural branch is open:
// S1's slash arcs only fire in the 0.2s after a 0.25s beat, S7's rings only inside
// half a second of a 0.5/1.5/2.5s beat, the rest paint for the whole window.
const ACTIVE_AT: Record<string, number> = {
  severingIaido: 0.05,
  calamityConvergence: 0.6,
};

const SKILLS: KurokageBossAttackKind[] = [
  'severingIaido', 'twinFlameEdict', 'tempestEclipse',
  'mirageSilkSnare', 'sovereignsDecree', 'judgmentSixSeals', 'calamityConvergence',
];

describe('Kurokage VFX: the procedural layer is a fallback, not an overlay', () => {
  it('paints nothing once the supplied sheet is decoded', () => {
    SKILLS.forEach((kind) => {
      const { ctx, counts } = countingCtx();
      drawKurokageAttackEffects(ctx, bossState(kind, 0.8 + (ACTIVE_AT[kind] ?? 1.4)), withSheets);
      expect({ kind, draws: drawTotal(counts) }).toEqual({ kind, draws: 0 });
    });
  });

  it('still paints when the sheet is missing or not yet decoded', () => {
    SKILLS.forEach((kind) => {
      const { ctx, counts } = countingCtx();
      drawKurokageAttackEffects(ctx, bossState(kind, 0.8 + (ACTIVE_AT[kind] ?? 1.4)), withoutSheets);
      // S2 Twin-Flame has no procedural layer (its orbs are projectiles).
      if (kind === 'twinFlameEdict') expect(drawTotal(counts)).toBe(0);
      else expect({ kind, draws: drawTotal(counts) > 0 }).toEqual({ kind, draws: true });
    });
  });

  it('keeps the ground telegraph on regardless of the sheet', () => {
    SKILLS.forEach((kind) => {
      const attack = bossAttack(kind, 0.4); // inside the windup
      const enemy = { x: 500, lane: 1 } as never;
      const { ctx, counts } = countingCtx();
      drawKurokageTelegraph(ctx, enemy, attack as never, 4);
      expect({ kind, draws: drawTotal(counts) > 0 }).toEqual({ kind, draws: true });
    });
  });
});

