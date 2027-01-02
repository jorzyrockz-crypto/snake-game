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
  // Gradient factories are the one non-void call in the projectile code
  // (`ctx.createLinearGradient(...).addColorStop(...)`), so they hand back a
  // stub that records the stops instead of undefined.
  const gradientStub = { addColorStop: () => bump('addColorStop') };
  const handler: ProxyHandler<Record<string, unknown>> = {
    get(target, prop: string) {
      if (prop in target) return target[prop];
      if (prop === 'createRadialGradient' || prop === 'createLinearGradient') {
        return () => {
          bump(prop);
          return gradientStub;
        };
      }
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


// Kurokage's three projectile sheets (crescent, magatama, counter lance) went
// through the same "atlas then procedural" shape as his attack effects, and had
// the same bug: the procedural core painted on top of the decoded sheet. Every
// other projectile style picks one or the other; these three did both.
import { drawEnemyProjectiles } from './renderer';
import type { EnemyProjectile, EnemyProjectileStyle } from './types';

const PROJ_ATLAS_KEYS: Array<[EnemyProjectileStyle, string]> = [
  ['crescent', 'kurokageCrescent'],
  ['magatama', 'kurokageMagatama'],
  ['counterLance', 'kurokageCounterLance'],
];

const projectile = (style: EnemyProjectileStyle, life: number): EnemyProjectile => ({
  id: 7,
  x: 520,
  lane: 1,
  vx: 260,
  damage: 10,
  radius: 12,
  color: '#f59e0b',
  coreColor: '#fef08a',
  style,
  life,
  maxLife: 2.4,
  // Kurokage's own projectiles borrow a clan minion id for rendering; it is
  // deliberately not one of the six ranged casters, so the minion-sheet helper
  // declines and these styles reach their own atlas branches.
  minionId: 'ashigaruBrute',
});

/** `rotate` only ever comes from the crescent/magatama procedural core. */
const proceduralCoreCount = (style: EnemyProjectileStyle, counts: Counts): number =>
  style === 'counterLance' ? (counts.moveTo ?? 0) : (counts.rotate ?? 0);

const projState = (style: EnemyProjectileStyle, life: number): GameState => ({
  elapsed: 2,
  enemies: [],
  enemyProjectiles: [projectile(style, life)],
} as unknown as GameState);

describe('Kurokage projectile sheets: the procedural core is a fallback, not an overlay', () => {
  it('paints no procedural core once the sheet is decoded', () => {
    PROJ_ATLAS_KEYS.forEach(([style]) => {
      const { ctx, counts } = countingCtx();
      drawEnemyProjectiles(ctx, projState(style, 1.2), withSheets);
      expect({ style, draws: counts.drawImage ?? 0 }).toEqual({ style, draws: 1 });
      expect({ style, procedural: proceduralCoreCount(style, counts) }).toEqual({ style, procedural: 0 });
    });
  });

  it('still paints the procedural core when the sheet has not decoded', () => {
    PROJ_ATLAS_KEYS.forEach(([style]) => {
      const { ctx, counts } = countingCtx();
      drawEnemyProjectiles(ctx, projState(style, 1.2), withoutSheets);
      expect({ style, draws: counts.drawImage ?? 0 }).toEqual({ style, draws: 0 });
      expect({ style, procedural: proceduralCoreCount(style, counts) > 0 }).toEqual({ style, procedural: true });
    });
  });

  it('keeps the shared projectile underglow either way', () => {
    // Contact shadow, trail and halo are not the core and must not be gated on
    // the sheet — every projectile in the game gets them.
    PROJ_ATLAS_KEYS.forEach(([style]) => {
      const withArt = countingCtx();
      drawEnemyProjectiles(withArt.ctx, projState(style, 1.2), withSheets);
      const without = countingCtx();
      drawEnemyProjectiles(without.ctx, projState(style, 1.2), withoutSheets);
      const glow = (c: Counts) => (c.ellipse ?? 0) + (c.arc ?? 0);
      expect({ style, glow: glow(withArt.counts) > 0 }).toEqual({ style, glow: true });
      expect({ style, glow: glow(without.counts) > 0 }).toEqual({ style, glow: true });
    });
  });
});
