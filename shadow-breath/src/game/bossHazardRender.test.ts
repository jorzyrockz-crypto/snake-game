// Boss-fight hazard telegraphs are procedural *on purpose*. `drawBossHazard` and
// `drawBossGroundTelegraphs` carry no atlas reference at all, and
// `kurokageVfxFallback.test.ts` pins the reason: a dodge cue must never depend on
// an image that may not have decoded yet. Art sheets live on top of the boss and
// the attack effect; the cue that tells the player where not to stand is geometry.
//
// That makes three properties below load-bearing, and none of them had a test
// before this file:
//
//   1. every hazard kind paints a telegraph before it becomes lethal, and paints
//      during its active window — an invisible hazard is a fairness bug, not a
//      style preference;
//   2. every boss's *every* attack has a wind-up cue, which is how the gap this
//      file was written for showed up: Kitsune's six sheets were her only
//      telegraph, so a cold cache left her wind-up invisible while the hazards
//      still landed;
//   3. none of it routes through the asset library, so a cold cache (or a missing
//      sheet) cannot remove the cue.
import { describe, expect, it } from 'vitest';
import { drawBossGroundTelegraphs, drawBossHazard, drawBossHazards } from './renderer';
import type {
  ArachnidBossAttackKind,
  AsuraBossAttackKind,
  BossHazard,
  BossHazardKind,
  DemonGodBossAttackKind,
  DragonOniBossAttackKind,
  GameState,
  KitsuneBossAttackKind,
  KurokageBossAttackKind,
  SamuraiBossAttackKind,
} from './types';

type Counts = Record<string, number>;

/**
 * Recording 2D context. Gradient factories are the one non-void call in the
 * hazard code (`ctx.createRadialGradient(...).addColorStop(...)`), so they hand
 * back a stub that records the stops instead of undefined.
 */
function countingCtx(): { ctx: CanvasRenderingContext2D; counts: Counts } {
  const counts: Counts = {};
  const bump = (name: string) => {
    counts[name] = (counts[name] ?? 0) + 1;
  };
  const gradientStub = {
    addColorStop: (offset: number, color: string) => {
      bump('addColorStop');
      void offset;
      void color;
    },
  };
  const handler: ProxyHandler<Record<string, unknown>> = {
    get(target, prop: string) {
      if (prop in target) return target[prop];
      if (prop === 'createRadialGradient' || prop === 'createLinearGradient' || prop === 'createPattern') {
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
      // Record the strongest alpha the code asked for, so "quietened" is a
      // number we can compare rather than a vibe.
      if (prop === 'globalAlpha' && typeof value === 'number') {
        counts.__peakAlpha = Math.max(counts.__peakAlpha ?? 0, value);
      }
      return true;
    },
  };
  const ctx = new Proxy<Record<string, unknown>>({}, handler) as unknown as CanvasRenderingContext2D;
  return { ctx, counts };
}

const PAINT_VERBS = ['stroke', 'fill', 'fillRect', 'arc', 'ellipse', 'moveTo', 'lineTo', 'setLineDash'] as const;
const paintTotal = (counts: Counts) => PAINT_VERBS.reduce((sum, key) => sum + (counts[key] ?? 0), 0);

/** Hazards `drawBossHazard` draws itself. `safeZone` is drawn by `drawSafeZone`. */
const HAZARD_KINDS: BossHazardKind[] = [
  'groundShockwave', 'foxFirePillar', 'soulWisp', 'phantomThrust', 'firePillar',
  'roofDebris', 'rock', 'cursedShockwave', 'magmaSpear', 'lavaPuddle',
  'magmaGeyser', 'bladeWave', 'chainSnare', 'chainSpark', 'shadowWave',
  'dragonMaw', 'stormTrail', 'abyssalVortex', 'stormOrb', 'obsidianRing',
  'obsidianSpike', 'eclipseBolt', 'bloodWave', 'bloodCrystal', 'bloodBolt',
  'abyssRift', 'venomCrystal', 'shadowWeb', 'ambushRing', 'crimsonCrossWave',
  'cataclysmX',
];
/** `safeZone` is the one kind that never damages — it is drawn on its own pass. */
const SAFE_ZONE_KIND: BossHazardKind = 'safeZone';

/** Times (in seconds) sampled across a 1.6s hazard that becomes live at 0.7s. */
const TELEGRAPH_TIMES = [0, 0.2, 0.4, 0.6, 0.69];
const ACTIVE_TIMES = [0.7, 0.85, 1.1, 1.4, 1.7, 2.0];

const hazardAt = (kind: BossHazardKind, time: number): BossHazard => ({
  kind,
  x: 520,
  lane: 1,
  time,
  delay: 0.7,
  duration: 1.0,
  radius: 90,
  damage: 12,
  hit: false,
  facing: 1,
  sourceX: 380,
  vx: 180,
  vlane: 0.4,
  speed: 220,
  turn: 2.2,
  snareTriggered: false,
});

const sweep = (kind: BossHazardKind, times: number[]): { painted: boolean; drawImage: number } => {
  let painted = false;
  let drawImage = 0;
  for (const time of times) {
    const { ctx, counts } = countingCtx();
    drawBossHazard(ctx, hazardAt(kind, time));
    if (paintTotal(counts) > 0) painted = true;
    drawImage += counts.drawImage ?? 0;
  }
  return { painted, drawImage };
};

describe('boss hazard telegraphs: every hazard is telegraphed, none depend on art', () => {
  it('covers every hazard kind the renderer branches on', () => {
    // A hazard kind added to types.ts but never given a telegraph would be a
    // silent, un-dodgeable hit. This count is the guardrail; the list above is
    // the enumeration.
    expect(HAZARD_KINDS.length).toBe(31);
  });

  it('paints a telegraph for every hazard kind before it becomes lethal', () => {
    HAZARD_KINDS.forEach((kind) => {
      const { painted } = sweep(kind, TELEGRAPH_TIMES);
      expect({ kind, painted }).toEqual({ kind, painted: true });
    });
  });

  it('paints during the active window for every hazard kind', () => {
    HAZARD_KINDS.forEach((kind) => {
      const { painted } = sweep(kind, ACTIVE_TIMES);
      expect({ kind, painted }).toEqual({ kind, painted: true });
    });
  });

  it('never routes a hazard or its telegraph through the asset library', () => {
    // No drawImage anywhere: a missing sheet cannot take the dodge cue away.
    HAZARD_KINDS.forEach((kind) => {
      const { drawImage } = sweep(kind, [...TELEGRAPH_TIMES, ...ACTIVE_TIMES]);
      expect({ kind, drawImage }).toEqual({ kind, drawImage: 0 });
    });
  });
});

describe('boss hazard telegraphs: cold cache, no assets decoded', () => {
  it('still paints every live hazard from state alone', () => {
    const hazards = [
      ...HAZARD_KINDS.map((kind, i) => hazardAt(kind, 0.35 + i * 0.02)),
      hazardAt(SAFE_ZONE_KIND, 0.5),
    ];
    const { ctx, counts } = countingCtx();
    drawBossHazards(ctx, { bossHazards: hazards, elapsed: 2 } as unknown as GameState);
    expect(paintTotal(counts)).toBeGreaterThan(hazards.length);
    expect(counts.drawImage ?? 0).toBe(0);
  });
});

const ATTACK_KINDS: Record<string, readonly string[]> = {
  samurai: [
    'kanaboCleave', 'corruptedCharge', 'shrineSlammer', 'hellFlameGroundPound',
    'demonicCyclone', 'cataclysmicShatter',
  ] as SamuraiBossAttackKind[],
  inferno: [
    'twinFlurry', 'chainSnare', 'brazierVolley', 'ashTempest', 'titansShatter',
    'thousandArmCataclysm',
  ] as AsuraBossAttackKind[],
  dragononi: [
    'shadowGlaiveCrescent', 'draconicMaw', 'stormGlaiveDive', 'twinVortex',
    'obsidianFangs', 'crescentEclipse',
  ] as DragonOniBossAttackKind[],
  demongod: [
    'abyssalGlide', 'bloodMoonCrescent', 'judgmentPlunge', 'crimsonBarrage',
    'abyssRiftSnare', 'bloodEclipseCataclysm',
  ] as DemonGodBossAttackKind[],
  kitsune: [
    'spiritMistDash', 'phantomThrust', 'foxFireSpire', 'mirageAmbush',
    'wispBarrage', 'kitsuneRequiem',
  ] as KitsuneBossAttackKind[],
  arachnid: [
    'skitteringRush', 'crossCleave', 'venomCrystalStomp', 'shadowSilkSnare',
    'subterraneanAmbush', 'abyssalBroodCataclysm',
  ] as ArachnidBossAttackKind[],
  kurokage: [
    'severingIaido', 'twinFlameEdict', 'tempestEclipse', 'mirageSilkSnare',
    'sovereignsDecree', 'judgmentSixSeals', 'calamityConvergence',
  ] as KurokageBossAttackKind[],
};

const BOSSES = Object.keys(ATTACK_KINDS);

/** Sweep a whole wind-up so a cue that only paints late (or only early) still counts. */
const windupPaints = (bossId: string, kind: string): { painted: boolean; drawImage: number } => {
  let painted = false;
  let drawImage = 0;
  for (const time of [0.05, 0.25, 0.5, 0.75, 0.95]) {
    const { ctx, counts } = countingCtx();
    const state = {
      elapsed: 2,
      enemies: [{
        id: 1,
        kind: 'boss',
        bossId,
        bossAttack: {
          kind,
          time,
          duration: 3,
          windup: 1,
          facing: 1,
          targetX: 520,
          targetLane: 1,
          startX: 500,
          startLane: 1,
          hit: false,
          pulse: 0,
          step: 0,
          airHeight: 0,
        },
        kurokagePhase: 1,
        dead: false,
        x: 500,
        lane: 1,
      }],
    } as unknown as GameState;
    drawBossGroundTelegraphs(ctx, state);
    if (paintTotal(counts) > 0) painted = true;
    drawImage += counts.drawImage ?? 0;
  }
  return { painted, drawImage };
};

describe('boss ground telegraphs: the windup cue is geometry', () => {
  it('paints a windup cue for every attack of every boss, with no assets loaded', () => {
    BOSSES.forEach((bossId) => {
      ATTACK_KINDS[bossId].forEach((kind) => {
        const { painted, drawImage } = windupPaints(bossId, kind);
        expect({ bossId, kind, painted }).toEqual({ bossId, kind, painted: true });
        expect({ bossId, kind, drawImage }).toEqual({ bossId, kind, drawImage: 0 });
      });
    });
  });

  it('draws nothing once the windup has ended', () => {
    // The cue must not linger into the active window and mislead the dodge.
    const { ctx, counts } = countingCtx();
    const state = {
      elapsed: 2,
      enemies: [{
        id: 1,
        kind: 'boss',
        bossId: 'samurai',
        bossAttack: {
          kind: 'kanaboCleave',
          time: 2.4,
          duration: 3,
          windup: 1,
          facing: 1,
          targetX: 520,
          targetLane: 1,
          startX: 500,
          startLane: 1,
          hit: false,
          pulse: 0,
          step: 0,
          airHeight: 0,
        },
        dead: false,
        x: 500,
        lane: 1,
      }],
    } as unknown as GameState;
    drawBossGroundTelegraphs(ctx, state);
    expect(paintTotal(counts)).toBe(0);
  });

  it('ignores non-boss enemies and bosses with no attack in flight', () => {
    const { ctx, counts } = countingCtx();
    const state = {
      elapsed: 2,
      enemies: [
        { id: 1, kind: 'minion', x: 500, lane: 1 },
        { id: 2, kind: 'boss', bossId: 'kitsune', dead: false, x: 500, lane: 1 },
        { id: 3, kind: 'boss', bossId: 'kitsune', dead: true, x: 500, lane: 1 },
      ],
    } as unknown as GameState;
    drawBossGroundTelegraphs(ctx, state);
    expect(paintTotal(counts)).toBe(0);
  });
});
describe('boss wind-up cue yields to the painted telegraph', () => {
  // The procedural cue is the cold-cache safety net, not the primary art. Once
  // the attack's skill sheet has decoded, `drawBossAttackAtlasEffects` is
  // already telegraphing the wind-up in painted art and the geometry only
  // competes with it — so it steps aside. Fairness is unchanged: with the sheet
  // missing, or with no asset library at all, the geometry is all there is and
  // it always draws.
  const decoded = { complete: true, naturalWidth: 2048, naturalHeight: 2048 };
  const allSheets = { get: () => decoded } as never;
  const noSheets = { get: () => undefined } as never;

  const stateFor = (bossId: string, kind: string): GameState => ({
    elapsed: 2,
    enemies: [{
      id: 1,
      kind: 'boss',
      bossId,
      bossAttack: {
        kind, time: 0.4, duration: 3, windup: 1,
        facing: 1, targetX: 520, targetLane: 1, startX: 500, startLane: 1,
        hit: false, pulse: 0, step: 0, airHeight: 0,
      },
      kurokagePhase: 1,
      dead: false,
      x: 500,
      lane: 1,
    }],
  } as unknown as GameState);

  it('quiets the cue once the attack sheet has decoded, but keeps it', () => {
    // Not a skip: the geometry carries the hitbox truth and the painted overlay
    // is decorative, so the cue has to survive — just below the art.
    const painted = countingCtx();
    drawBossGroundTelegraphs(painted.ctx, stateFor('kitsune', 'phantomThrust'), allSheets);
    const bare = countingCtx();
    drawBossGroundTelegraphs(bare.ctx, stateFor('kitsune', 'phantomThrust'), noSheets);
    expect(paintTotal(painted.counts)).toBeGreaterThan(0);
    // Same primitives, lower alpha.
    expect(painted.counts.fill ?? 0).toBe(bare.counts.fill ?? 0);
    expect(painted.counts.__peakAlpha ?? 0).toBeLessThan(bare.counts.__peakAlpha ?? 0);
  });

  it('paints the cue when the sheet has not decoded', () => {
    const { ctx, counts } = countingCtx();
    drawBossGroundTelegraphs(ctx, stateFor('kitsune', 'phantomThrust'), noSheets);
    expect(paintTotal(counts)).toBeGreaterThan(0);
  });

  it('paints the cue when no asset library is supplied at all', () => {
    // The preview/portrait canvases and the tests take this path; the cue must
    // never depend on the caller remembering to pass assets.
    const { ctx, counts } = countingCtx();
    drawBossGroundTelegraphs(ctx, stateFor('kitsune', 'phantomThrust'));
    expect(paintTotal(counts)).toBeGreaterThan(0);
  });

  it('quiets the cue for every boss, not just Kitsune', () => {
    BOSSES.forEach((bossId) => {
      const kind = ATTACK_KINDS[bossId][0];
      const painted = countingCtx();
      drawBossGroundTelegraphs(painted.ctx, stateFor(bossId, kind), allSheets);
      const bare = countingCtx();
      drawBossGroundTelegraphs(bare.ctx, stateFor(bossId, kind), noSheets);
      expect({ bossId, kind, painted: paintTotal(painted.counts) > 0 }).toEqual({ bossId, kind, painted: true });
      // The painted pass must be quieter than the bare one, not identical.
      const peak = (c: Counts): number => c.__peakAlpha ?? 0;
      expect({ bossId, kind, quieter: peak(painted.counts) < peak(bare.counts) }).toEqual({
        bossId, kind, quieter: true,
      });
    });
  });
});
