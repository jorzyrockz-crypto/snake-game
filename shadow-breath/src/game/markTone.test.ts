import { describe, expect, it } from 'vitest';
import { cloneMarkPulse, drawGame } from './renderer';
import { MARK_TONE, groundY } from './config';
import { applyGraphicsPreset } from './graphicsSettings';
import { createGameState, spawnEnemy, updateGame } from './simulation';
import type { EnemyStateData, GameState, InputState } from './types';

/**
 * Tone-down pass for the passive marks that are NOT sheet-driven (Vexa's Hex,
 * Theo's Earth Mark, Lumi's Spirit Threads), the PvP clone marks, and the pet
 * ambient motes. Everything here is cosmetic: `MARK_TONE` in config.ts holds
 * the knobs, and no gameplay number is touched.
 */

interface Shape {
  alpha: number;
  blend: string;
  shadowBlur: number;
  fill: string;
  stroke: string;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

type Mat = { a: number; b: number; c: number; d: number; e: number; f: number };
const identity = (): Mat => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });

/** Records every fill()/stroke() with its alpha, blend, glow and canvas-space bbox. */
function recordingCtx(shapes: Shape[]): CanvasRenderingContext2D {
  const stack: Mat[] = [];
  let m: Mat = identity();
  let path: Array<[number, number]> = [];
  const gradient = { addColorStop: () => undefined };
  const record = () => {
    if (path.length === 0) return;
    const xs = path.map(([x, y]) => m.a * x + m.c * y + m.e);
    const ys = path.map(([x, y]) => m.b * x + m.d * y + m.f);
    shapes.push({
      alpha: Number(target.globalAlpha ?? 1),
      blend: String(target.globalCompositeOperation ?? 'source-over'),
      shadowBlur: Number(target.shadowBlur ?? 0),
      fill: String(target.fillStyle ?? '#000'),
      stroke: String(target.strokeStyle ?? '#000'),
      x0: Math.min(...xs),
      x1: Math.max(...xs),
      y0: Math.min(...ys),
      y1: Math.max(...ys),
    });
  };
  const target: Record<string, unknown> = {
    canvas: { width: 960, height: 540 },
    measureText: () => ({ width: 10 }),
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
    save: () => stack.push({ ...m }),
    restore: () => {
      const prev = stack.pop();
      if (prev) m = prev;
    },
    translate: (tx: number, ty: number) => {
      m = { ...m, e: m.e + m.a * tx + m.c * ty, f: m.f + m.b * tx + m.d * ty };
    },
    scale: (sx: number, sy: number) => {
      m = { ...m, a: m.a * sx, b: m.b * sx, c: m.c * sy, d: m.d * sy };
    },
    rotate: (rad: number) => {
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      m = {
        a: m.a * cos + m.c * sin,
        b: m.b * cos + m.d * sin,
        c: -m.a * sin + m.c * cos,
        d: -m.b * sin + m.d * cos,
        e: m.e,
        f: m.f,
      };
    },
    setTransform: () => {
      m = identity();
    },
    beginPath: () => {
      path = [];
    },
    closePath: () => undefined,
    moveTo: (x: number, y: number) => path.push([x, y]),
    lineTo: (x: number, y: number) => path.push([x, y]),
    arc: (x: number, y: number, r: number) => {
      path.push([x - r, y - r], [x + r, y + r]);
    },
    ellipse: (x: number, y: number, rx: number, ry: number) => {
      path.push([x - rx, y - ry], [x + rx, y + ry]);
    },
    rect: (x: number, y: number, w: number, h: number) => {
      path.push([x, y], [x + w, y + h]);
    },
    roundRect: (x: number, y: number, w: number, h: number) => {
      path.push([x, y], [x + w, y + h]);
    },
    fill: record,
    stroke: record,
    fillRect: (x: number, y: number, w: number, h: number) => {
      path = [
        [x, y],
        [x + w, y + h],
      ];
      record();
    },
    strokeRect: (x: number, y: number, w: number, h: number) => {
      path = [
        [x, y],
        [x + w, y + h],
      ];
      record();
    },
    fillText: () => undefined,
    strokeText: () => undefined,
    drawImage: () => undefined,
  };
  return new Proxy(target, {
    get(t, prop) {
      if (prop in t) return t[prop as string];
      return () => undefined;
    },
    set(t, prop, value) {
      t[prop as string] = value;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
}

/**
 * Passive-mark sheets that arrived on `main` (lumi / vexa / hana / asta / gwyn).
 * Hidden here so the *procedural fallback* paths — the ones MARK_TONE tunes —
 * are the code under test; `renderBlits` covers the sheet path separately.
 */
const PASSIVE_SHEETS = new Set(['lumiPassive', 'vexaPassive', 'hanaPassive', 'astaPassive', 'gwynPassive']);

const fakeImage = (key: string) => ({ __key: key, complete: true, naturalWidth: 2048, naturalHeight: 2048, src: 'fake' });

const fakeAssets = {
  get: (key: string) => (PASSIVE_SHEETS.has(key) ? undefined : fakeImage(key)),
  ensureLoaded: () => Promise.resolve(),
} as unknown as Parameters<typeof drawGame>[2];

const sheetAssets = {
  get: (key: string) => fakeImage(key),
  ensureLoaded: () => Promise.resolve(),
} as unknown as Parameters<typeof drawGame>[2];

const GRAPHICS = applyGraphicsPreset('low');

function pinDemon(enemy: EnemyStateData): EnemyStateData {
  return Object.assign(enemy, {
    kind: 'demon',
    minionId: undefined,
    bossId: undefined,
    heroId: undefined,
    x: 360,
    lane: 1,
    speed: 0,
    attackCd: 999,
    state: 'chase',
    slow: 0,
    freeze: 0,
    burn: 0,
    burnTick: 0.5,
    igniteStacks: 0,
    dead: false,
  });
}

function renderWith(draw: (state: GameState) => void = () => undefined, assets: Parameters<typeof drawGame>[2] = fakeAssets): Shape[] {
  const shapes: Shape[] = [];
  const state = createGameState('ren', 'story');
  state.enemies = [];
  state.bossHazards = [];
  state.effects = [];
  state.pet = null;
  state.shake = 0;
  state.enemies = [pinDemon(spawnEnemy(state))];
  draw(state);
  drawGame(recordingCtx(shapes), state, assets, undefined, GRAPHICS);
  return shapes;
}

expect(MARK_TONE.stackAlpha).toBeLessThanOrEqual(0.78);
expect(MARK_TONE.stackScale).toBeGreaterThanOrEqual(0.55);
expect(MARK_TONE.stackScale).toBeLessThanOrEqual(0.7);
expect(MARK_TONE.breatheHz).toBeCloseTo(0.5, 9);
expect(MARK_TONE.maxBursts).toBeGreaterThanOrEqual(4);
expect(MARK_TONE.maxBursts).toBeLessThanOrEqual(6);

interface Blit {
  key: string;
  w: number;
  h: number;
}

/** Records drawImage() calls (key + canvas-space size) for the sheet-driven marks. */
function renderBlits(draw: (state: GameState) => void, assets: Parameters<typeof drawGame>[2] = sheetAssets): Blit[] {
  const blits: Blit[] = [];
  const grad = { addColorStop: () => undefined };
  const target: Record<string, unknown> = {
    canvas: { width: 960, height: 540 },
    measureText: () => ({ width: 10 }),
    createLinearGradient: () => grad,
    createRadialGradient: () => grad,
    drawImage: (...args: unknown[]) => {
      if (args.length < 9) return;
      const img = args[0] as { __key?: string };
      const dw = args[7] as number;
      const dh = args[8] as number;
      blits.push({ key: img.__key ?? 'unknown', w: dw, h: dh });
    },
  };
  const ctx = new Proxy(target, {
    get: (t, prop) => (prop in t ? t[prop as string] : () => undefined),
    set: (t, prop, value) => {
      t[prop as string] = value;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
  const state = createGameState('ren', 'story');
  state.enemies = [];
  state.bossHazards = [];
  state.effects = [];
  state.pet = null;
  state.shake = 0;
  state.enemies = [pinDemon(spawnEnemy(state))];
  draw(state);
  drawGame(ctx, state, assets, undefined, GRAPHICS);
  return blits;
}

const width = (s: Shape) => s.x1 - s.x0;
const height = (s: Shape) => s.y1 - s.y0;

describe('tone-down — procedural brands', () => {
  it('keeps Vexa’s Hex brand small, dim and slow-glow', () => {
    const shapes = renderWith((s) => {
      s.enemies[0].hexTimer = 3;
      s.enemies[0].hexStacks = 1;
    });
    const hex = shapes.filter((sh) => sh.fill === 'rgba(168,85,247,.28)');
    expect(hex.length).toBeGreaterThan(0);
    for (const sh of hex) {
      expect(sh.alpha).toBeLessThanOrEqual(0.78);
      expect(width(sh)).toBeLessThanOrEqual(24);
      expect(height(sh)).toBeLessThanOrEqual(24);
    }
  });

  it('keeps Theo’s Earth Mark small, dim and slow-glow', () => {
    const shapes = renderWith((s) => {
      s.enemies[0].earthMark = 3;
    });
    const earth = shapes.filter((sh) => sh.fill === '#34d399');
    expect(earth.length).toBeGreaterThan(0);
    for (const sh of earth) {
      expect(sh.alpha).toBeLessThanOrEqual(0.78);
      expect(width(sh)).toBeLessThanOrEqual(20);
      expect(height(sh)).toBeLessThanOrEqual(20);
    }
  });

  it('keeps Lumi’s Spirit Thread ring glow modest', () => {
    const shapes = renderWith((s) => {
      s.enemies[0].threadTimer = 3;
      s.enemies[0].threadStacks = 2;
    });
    const threads = shapes.filter((sh) => sh.fill === 'rgba(249,168,201,.95)');
    expect(threads.length).toBeGreaterThan(0);
    // The ring is a handful of small dots parked above the bar, not a sigil.
    for (const sh of threads) {
      expect(width(sh)).toBeLessThanOrEqual(12);
      expect(height(sh)).toBeLessThanOrEqual(12);
    }
  });
});

describe('passive marks — sheet path merged from main', () => {
  it('draws the canonical Hex / Spirit Flower sheets when they have loaded', () => {
    const blits = renderBlits((s) => {
      s.enemies[0].hexTimer = 3;
      s.enemies[0].hexStacks = 2;
      s.enemies[0].threadTimer = 3;
      s.enemies[0].threadStacks = 2;
    });
    const hex = blits.filter((b) => b.key === 'vexaPassive');
    const flower = blits.filter((b) => b.key === 'lumiPassive');
    expect(hex.length).toBeGreaterThan(0);
    expect(flower.length).toBeGreaterThan(0);
    // Sizes are the sheet branch's own (68 / 38 px), not the procedural fallback's.
    for (const b of hex) expect(b.w).toBe(68);
    for (const b of flower) expect(b.w).toBe(38);
  });
});

describe('tone-down — PvP clone marks', () => {
  it('breathes slowly and shallowly on low-stack opponent marks, and still draws them', () => {
    // Canvas shadowBlur is patched off game-wide (applyShadowPatch), so the
    // calm rule lives in the pulse: slow + shallow at ≤2 stacks, fast at max.
    const calmWave = Math.abs(cloneMarkPulse(1, 0.25, false) - 1);
    const maxedWave = Math.abs(cloneMarkPulse(3, 0.25, true) - 1);
    expect(calmWave).toBeLessThanOrEqual(0.08 + 1e-9);
    expect(maxedWave).toBeGreaterThan(calmWave);
    // A full calm breath takes ~2 s (3 rad/s), a maxed pulse ~0.6 s (10 rad/s).
    expect(cloneMarkPulse(1, 0, false)).toBeCloseTo(1, 9);
    expect(cloneMarkPulse(1, Math.PI / 3, false)).toBeCloseTo(1, 9);
    expect(cloneMarkPulse(1, Math.PI / 6, false)).toBeGreaterThan(1);

    const calm = renderWith((s) => {
      s.player.cloneIgniteTimer = 3;
      s.player.cloneIgniteStacks = 1;
    }).filter((sh) => sh.stroke === '#fb923c');
    expect(calm.length).toBeGreaterThan(0);
    const maxed = renderWith((s) => {
      s.player.cloneIgniteTimer = 3;
      s.player.cloneIgniteStacks = 3;
    }).filter((sh) => sh.stroke === '#fb923c');
    expect(maxed.length).toBeGreaterThan(0);
  });
});

describe('tone-down — pet ambient motes', () => {
  const idle: InputState = { left: false, right: false, up: false, down: false };

  it('keeps the idle garnish a subtle bob around the pet', () => {
    const state = createGameState('hana', 'story');
    state.enemies = [];
    state.pet = {
      id: 'petal-crane',
      rank: 1,
      x: 300,
      lane: 1,
      state: 'idle',
      assistCd: 99,
      assistTimer: 0,
      syncTimer: 0,
      syncCd: 0,
      quirkTimer: 0.001,
    };
    updateGame(state, 1 / 60, idle);
    const motes = state.particles.filter((p) => p.color === '#f9a8d4');
    expect(motes.length).toBeGreaterThan(0);
    const baseY = groundY(state.pet!.lane) - 78;
    for (const mote of motes) {
      expect(Math.abs(mote.x - state.pet!.x)).toBeLessThanOrEqual(6);
      expect(Math.abs(mote.y - baseY)).toBeLessThanOrEqual(6);
      // Drift stays gentle too: no mote is thrown across the lane.
      expect(Math.abs(mote.vx)).toBeLessThanOrEqual(4);
    }
  });
});