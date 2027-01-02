import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  atlasCellRect,
  drawGame,
  igniteFinisherFrame,
  igniteMarkFrame,
} from './renderer';
import {
  ENEMIES,
  MARK_TONE,
  MINION_CONFIGS,
  REN_IGNITE_MARK,
  REN_IGNITE_MARK_ATLAS,
  SOLAR_INFERNO,
  groundY,
} from './config';
import { applyGraphicsPreset } from './graphicsSettings';
import {
  basicHit,
  createGameState,
  igniteStacksOf,
  spawnEnemy,
  startSkill,
  startUltimate,
  updateGame,
} from './simulation';
import type { EnemyStateData, GameState, InputState } from './types';

/**
 * Ren's Ignite passive mark sheet (4×4, 512px cells):
 *   R1 F01–F04 Ignite 1 loop (1 stack)      120 ms each
 *   R2 F05–F06 Ignite 2 loop (2 stacks)     120 / 130 ms
 *      F07–F08 Ignite 3 loop (3 stacks, max) 120 / 130 ms
 *   R3 F09–F12 Finisher Lock — one-shot convergence when a dragon-fire
 *             finisher lands on a max-stack brand, chained into the pop
 *   R4 F13–F16 Inferno Pop — detonation burst, then the brand clears
 * One slicing rule for both sheet sizes: col = frame % 4, row = floor(frame / 4).
 */

type Mat = { a: number; b: number; c: number; d: number; e: number; f: number };
const identity = (): Mat => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });

interface Blit {
  key: string;
  sx: number;
  sy: number;
  sw: number;
  alpha: number;
  blend: string;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  w: number;
  h: number;
}

function recordingCtx(blits: Blit[]): CanvasRenderingContext2D {
  const stack: Mat[] = [];
  let m: Mat = identity();
  const gradient = { addColorStop: () => undefined };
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
    drawImage: (...args: unknown[]) => {
      if (args.length < 9) return;
      const img = args[0] as { __key?: string };
      const [sx, sy, sw, , dx, dy, dw, dh] = args.slice(1, 9) as number[];
      const corners: Array<[number, number]> = [
        [dx, dy],
        [dx + dw, dy],
        [dx, dy + dh],
        [dx + dw, dy + dh],
      ];
      const xs = corners.map(([x, y]) => m.a * x + m.c * y + m.e);
      const ys = corners.map(([x, y]) => m.b * x + m.d * y + m.f);
      blits.push({
        key: img.__key ?? 'unknown',
        sx,
        sy,
        sw,
        alpha: typeof target.globalAlpha === 'number' ? target.globalAlpha : 1,
        blend: typeof target.globalCompositeOperation === 'string' ? target.globalCompositeOperation : 'source-over',
        x0: Math.min(...xs),
        x1: Math.max(...xs),
        y0: Math.min(...ys),
        y1: Math.max(...ys),
        w: Math.max(...xs) - Math.min(...xs),
        h: Math.max(...ys) - Math.min(...ys),
      });
    },
    fillText: () => undefined,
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

const fakeImage = (size: number, key = REN_IGNITE_MARK_ATLAS.asset) =>
  ({ __key: key, complete: true, naturalWidth: size, naturalHeight: size, src: 'fake-atlas' }) as unknown as HTMLImageElement;

const fakeAssets = {
  get: (key: string) => fakeImage(2048, key),
  ensureLoaded: () => Promise.resolve(),
} as unknown as Parameters<typeof drawGame>[2];

const GRAPHICS = applyGraphicsPreset('low');
const RES = join(dirname(fileURLToPath(import.meta.url)), '../../public/resources');

/** VP8X header: canvas width/height are 24-bit little-endian, stored minus one. */
function webpHeader(file: string): { fourcc: string; width: number; height: number; bytes: number } {
  const buf = readFileSync(join(RES, file));
  const fourcc = String.fromCharCode(...buf.subarray(12, 16));
  const width = 1 + buf[24] + (buf[25] << 8) + (buf[26] << 16);
  const height = 1 + buf[27] + (buf[28] << 8) + (buf[29] << 16);
  return { fourcc, width, height, bytes: buf.length };
}

/** `spawnEnemy` rolls a random kind; pin one so sizes and lanes are deterministic. */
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

function renderThe(draw: (state: GameState) => void = () => undefined) {
  const blits: Blit[] = [];
  const state = createGameState('ren', 'story');
  state.enemies = [];
  state.bossHazards = [];
  state.effects = [];
  state.pet = null;
  state.shake = 0;
  const enemy = pinDemon(spawnEnemy(state));
  state.enemies = [enemy];
  draw(state);
  drawGame(recordingCtx(blits), state, fakeAssets, undefined, GRAPHICS);
  return { state, enemy, blits };
}

const markBlits = (blits: Blit[]) => blits.filter((b) => b.key === REN_IGNITE_MARK_ATLAS.asset);
const frameOf = (b: Blit) => Math.round(b.sy / b.sw) * 4 + Math.round(b.sx / b.sw);
const bodySizeOf = (enemy: EnemyStateData) =>
  enemy.minionId ? MINION_CONFIGS[enemy.minionId].size : ENEMIES[enemy.kind].size;

/* ---------------------------------------------------------------- sim harness */

const idleInput: InputState = { left: false, right: false, up: false, down: false };

function step(state: GameState, seconds: number): void {
  const frames = Math.ceil(seconds / (1 / 60));
  for (let i = 0; i < frames; i += 1) updateGame(state, 1 / 60, idleInput);
}

function setup(): GameState {
  const state = createGameState('ren', 'story');
  state.spawnIn = 999;
  state.enemies = [];
  return state;
}

function addEnemy(state: GameState, hp = 1000, x = 430, lane = 1): EnemyStateData {
  const enemy = spawnEnemy(state);
  Object.assign(enemy, {
    kind: 'demon',
    x,
    lane,
    hp,
    maxHp: hp,
    speed: 0,
    damage: 8,
    attackCd: 999,
    state: 'chase',
    slow: 0,
    freeze: 0,
    burn: 0,
    burnTick: 0.5,
    igniteStacks: 0,
    dead: false,
  });
  // `spawnEnemy` already pushed the demon into `state.enemies`.
  state.player.x = 300;
  state.player.lane = 1;
  state.player.facing = 1;
  state.player.attack = null;
  state.player.queued = false;
  state.player.inv = 0;
  state.player.jump = 0;
  state.player.jumpVy = 0;
  return enemy;
}

describe('Ignite mark sheet — frame contract', () => {
  it('ships the 2048² sheet and its half-size phone sibling as lossy alpha WebPs', () => {
    expect(REN_IGNITE_MARK_ATLAS).toMatchObject({ width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512 });
    const full = webpHeader(REN_IGNITE_MARK_ATLAS.file);
    expect(full.fourcc).toBe('VP8X'); // lossy + alpha, never VP8L lossless
    expect(full.width).toBe(2048);
    expect(full.height).toBe(2048);
    const mobile = webpHeader(REN_IGNITE_MARK_ATLAS.file.replace('.webp', '-mobile.webp'));
    expect(mobile.width).toBe(1024);
    expect(mobile.height).toBe(1024);
    expect(existsSync(join(RES, REN_IGNITE_MARK_ATLAS.file))).toBe(true);
  });

  it('loops four frames at 120 ms for Ignite 1, and a 120/130 pair for Ignite 2 and 3', () => {
    // Ignite 1 → F01–F04, 480 ms period.
    expect(igniteMarkFrame(1, 0)).toBe(0);
    expect(igniteMarkFrame(1, 119)).toBe(0);
    expect(igniteMarkFrame(1, 120)).toBe(1);
    expect(igniteMarkFrame(1, 240)).toBe(2);
    expect(igniteMarkFrame(1, 360)).toBe(3);
    expect(igniteMarkFrame(1, 479)).toBe(3);
    expect(igniteMarkFrame(1, 480)).toBe(0);
    // Ignite 2 → F05/F06 on a 250 ms period; Ignite 3 → F07/F08.
    expect(igniteMarkFrame(2, 0)).toBe(4);
    expect(igniteMarkFrame(2, 119)).toBe(4);
    expect(igniteMarkFrame(2, 120)).toBe(5);
    expect(igniteMarkFrame(2, 249)).toBe(5);
    expect(igniteMarkFrame(2, 250)).toBe(4);
    expect(igniteMarkFrame(3, 0)).toBe(6);
    expect(igniteMarkFrame(3, 120)).toBe(7);
    expect(igniteMarkFrame(3, 250)).toBe(6);
    // No burn → no mark; stacks above the cap clamp to the max tier.
    expect(igniteMarkFrame(0, 0)).toBeNull();
    expect(igniteMarkFrame(9, 0)).toBe(6);
  });

  it('chains Finisher Lock (80/75/70/70) into Inferno Pop (90/110/120/140)', () => {
    // Lock row: F09–F12 over 295 ms.
    expect(igniteFinisherFrame(0, true)).toEqual({ frame: 8, phase: 'lock' });
    expect(igniteFinisherFrame(79, true)).toEqual({ frame: 8, phase: 'lock' });
    expect(igniteFinisherFrame(80, true)).toEqual({ frame: 9, phase: 'lock' });
    expect(igniteFinisherFrame(154, true)).toEqual({ frame: 9, phase: 'lock' });
    expect(igniteFinisherFrame(155, true)).toEqual({ frame: 10, phase: 'lock' });
    expect(igniteFinisherFrame(224, true)).toEqual({ frame: 10, phase: 'lock' });
    expect(igniteFinisherFrame(225, true)).toEqual({ frame: 11, phase: 'lock' });
    expect(igniteFinisherFrame(294, true)).toEqual({ frame: 11, phase: 'lock' });
    // …then the pop row takes over at 295 ms and runs 460 ms.
    expect(igniteFinisherFrame(295, true)).toEqual({ frame: 12, phase: 'pop' });
    expect(igniteFinisherFrame(384, true)).toEqual({ frame: 12, phase: 'pop' });
    expect(igniteFinisherFrame(385, true)).toEqual({ frame: 13, phase: 'pop' });
    expect(igniteFinisherFrame(494, true)).toEqual({ frame: 13, phase: 'pop' });
    expect(igniteFinisherFrame(495, true)).toEqual({ frame: 14, phase: 'pop' });
    expect(igniteFinisherFrame(614, true)).toEqual({ frame: 14, phase: 'pop' });
    expect(igniteFinisherFrame(615, true)).toEqual({ frame: 15, phase: 'pop' });
    expect(igniteFinisherFrame(754, true)).toEqual({ frame: 15, phase: 'pop' });
    expect(igniteFinisherFrame(755, true)).toBeNull();
    // Without a max-stack brand the pop starts immediately.
    expect(igniteFinisherFrame(0, false)).toEqual({ frame: 12, phase: 'pop' });
    expect(igniteFinisherFrame(89, false)).toEqual({ frame: 12, phase: 'pop' });
    expect(igniteFinisherFrame(90, false)).toEqual({ frame: 13, phase: 'pop' });
    expect(igniteFinisherFrame(319, false)).toEqual({ frame: 14, phase: 'pop' });
    expect(igniteFinisherFrame(459, false)).toEqual({ frame: 15, phase: 'pop' });
    expect(igniteFinisherFrame(460, false)).toBeNull();
    expect(REN_IGNITE_MARK.finisherLockMs).toBe(295);
    expect(REN_IGNITE_MARK.infernoPopMs).toBe(460);
  });
});

describe('Ignite mark sheet — one slicing rule for both sheet sizes', () => {
  it('maps frame → col = frame % 4, row = floor(frame / 4) on the 2048² sheet', () => {
    const image = fakeImage(2048);
    for (let frame = 0; frame < 16; frame += 1) {
      expect(atlasCellRect(image, frame)).toEqual({
        sx: (frame % 4) * 512,
        sy: Math.floor(frame / 4) * 512,
        cell: 512,
      });
    }
    expect(atlasCellRect(image, 0)).toMatchObject({ sx: 0, sy: 0 });
    expect(atlasCellRect(image, 3)).toMatchObject({ sx: 1536, sy: 0 });
    expect(atlasCellRect(image, 4)).toMatchObject({ sx: 0, sy: 512 });
    expect(atlasCellRect(image, 15)).toMatchObject({ sx: 1536, sy: 1536 });
  });

  it('slices the 1024² phone sibling with the same rule, at 256px cells', () => {
    const image = fakeImage(1024);
    for (let frame = 0; frame < 16; frame += 1) {
      expect(atlasCellRect(image, frame)).toEqual({
        sx: (frame % 4) * 256,
        sy: Math.floor(frame / 4) * 256,
        cell: 256,
      });
    }
  });

  it('blits the matching source cell for the brand loop and the one-shot rows on either sheet size', () => {
    const seen: Array<{ sheetSize: number; body: number; brandW: number; lockW: number; popW: number }> = [];
    for (const sheetSize of [2048, 1024]) {
      const cell = sheetSize / 4;
      const assetsFor = {
        get: (key: string) => fakeImage(key === REN_IGNITE_MARK_ATLAS.asset ? sheetSize : 2048, key),
        ensureLoaded: () => Promise.resolve(),
      } as unknown as Parameters<typeof drawGame>[2];
      const blits: Blit[] = [];
      const state = createGameState('ren', 'story');
      state.enemies = [];
      state.bossHazards = [];
      state.effects = [];
      state.pet = null;
      const enemy = pinDemon(spawnEnemy(state));
      enemy.burn = 5;
      enemy.igniteStacks = 2;
      state.enemies = [enemy];
      state.elapsed = 0; // Ignite 2, first frame of the pair → F05 (frame 4)
      // One detonation at age 0 (Finisher Lock row) and one 400 ms old (Inferno Pop row).
      state.ignitePopBursts = [
        { x: enemy.x, lane: enemy.lane, at: 0, lock: true, size: bodySizeOf(enemy) },
        { x: enemy.x, lane: enemy.lane, at: -0.4, lock: true, size: bodySizeOf(enemy) },
      ];
      drawGame(recordingCtx(blits), state, assetsFor, undefined, GRAPHICS);
      const marks = markBlits(blits);
      const brand = marks.filter((b) => frameOf(b) < 8);
      const lock = marks.filter((b) => frameOf(b) >= 8 && frameOf(b) < 12);
      const pop = marks.filter((b) => frameOf(b) >= 12);
      expect(brand.length).toBeGreaterThan(0);
      expect(lock.length).toBeGreaterThan(0);
      expect(pop.length).toBeGreaterThan(0);
      for (const b of marks) {
        expect(b.sw).toBe(cell);
        expect(b.sx).toBe((frameOf(b) % 4) * cell);
        expect(b.sy).toBe(Math.floor(frameOf(b) / 4) * cell);
      }
      seen.push({ sheetSize, body: bodySizeOf(enemy), brandW: brand[0].w, lockW: lock[0].w, popW: pop[0].w });
    }
    // The cell is the only thing that halves: destination sizes are sheet-independent.
    const { body } = seen[0];
    expect(seen[0].brandW).toBeCloseTo(body * MARK_TONE.stackScale, 6);
    expect(seen[0].lockW).toBeCloseTo(body * REN_IGNITE_MARK.markScale, 6);
    expect(seen[0].popW).toBeCloseTo(body * REN_IGNITE_MARK.popScale, 6);
    expect(seen[1].brandW).toBeCloseTo(seen[0].brandW, 6);
    expect(seen[1].lockW).toBeCloseTo(seen[0].lockW, 6);
    expect(seen[1].popW).toBeCloseTo(seen[0].popW, 6);
  });
});

describe('Ignite mark sheet — on the demon', () => {
  it('draws the stack-appropriate loop cell, bottom-anchored on the lane line', () => {
    const { enemy, blits } = renderThe((s) => {
      s.enemies[0].burn = 5;
      s.enemies[0].igniteStacks = 3;
    });
    const marks = markBlits(blits);
    expect(marks.length).toBeGreaterThan(0);
    const size = bodySizeOf(enemy) * MARK_TONE.stackScale; // tone-down: a fraction of the body, not a full cell
    for (const b of marks) {
      expect(frameOf(b)).toBeGreaterThanOrEqual(6);
      expect(frameOf(b)).toBeLessThanOrEqual(7); // Ignite 3 pair — clamped while maxed
      expect(b.w).toBeCloseTo(size, 6);
      expect(b.h).toBeCloseTo(size, 6);
      expect(b.y1).toBeCloseTo(groundY(enemy.lane), 6);
      expect((b.x0 + b.x1) / 2).toBeCloseTo(enemy.x, 6);
    }
    expect(igniteStacksOf(enemy)).toBe(3); // drawing never mutates the fight
  });

  it('shows a two-frame pair at 2 stacks and nothing on a demon that is not burning', () => {
    const two = renderThe((s) => {
      s.enemies[0].burn = 5;
      s.enemies[0].igniteStacks = 2;
    });
    const marks = markBlits(two.blits);
    expect(marks.length).toBeGreaterThan(0);
    for (const b of marks) {
      expect(frameOf(b)).toBeGreaterThanOrEqual(4);
      expect(frameOf(b)).toBeLessThanOrEqual(5);
    }
    const clean = renderThe();
    expect(markBlits(clean.blits)).toHaveLength(0);
  });

  it('plays the Finisher Lock → Inferno Pop chain where a max-stack brand detonated', () => {
    const { state, enemy, blits } = renderThe((s) => {
      const e = s.enemies[0];
      // Fresh detonation → Finisher Lock row; one 400 ms old → Inferno Pop row.
      s.ignitePopBursts = [
        { x: e.x, lane: e.lane, at: s.elapsed, lock: true, size: bodySizeOf(e) },
        { x: e.x, lane: e.lane, at: s.elapsed - 0.4, lock: true, size: bodySizeOf(e) },
      ];
    });
    const marks = markBlits(blits);
    const lock = marks.filter((b) => frameOf(b) < 12);
    const pop = marks.filter((b) => frameOf(b) >= 12);
    expect(lock.length).toBeGreaterThan(0);
    expect(pop.length).toBeGreaterThan(0);
    const body = bodySizeOf(enemy);
    for (const b of lock) {
      expect(frameOf(b)).toBeGreaterThanOrEqual(8);
      expect(b.w).toBeCloseTo(body * REN_IGNITE_MARK.markScale, 6);
      expect(b.y1).toBeCloseTo(groundY(enemy.lane), 6);
    }
    for (const b of pop) {
      expect(frameOf(b)).toBeGreaterThanOrEqual(12);
      expect(b.w).toBeCloseTo(body * REN_IGNITE_MARK.popScale, 6);
      expect((b.x0 + b.x1) / 2).toBeCloseTo(enemy.x, 6);
    }
    // Below the cap the brand pops without the lock row.
    const plain = renderThe((s) => {
      s.ignitePopBursts = [{ x: s.enemies[0].x, lane: s.enemies[0].lane, at: s.elapsed, lock: false, size: bodySizeOf(s.enemies[0]) }];
    });
    const plainMarks = markBlits(plain.blits);
    expect(plainMarks.length).toBeGreaterThan(0);
    for (const b of plainMarks) expect(frameOf(b)).toBeGreaterThanOrEqual(12);
    // Once the smoke has faded nothing is left.
    const faded = renderThe((s) => {
      s.ignitePopBursts = [{ x: s.enemies[0].x, lane: s.enemies[0].lane, at: s.elapsed - 1, lock: true, size: bodySizeOf(s.enemies[0]) }];
    });
    expect(markBlits(faded.blits)).toHaveLength(0);
    expect(state.ignitePopBursts).toHaveLength(2);
  });

  it('draws nothing (and never throws) when the sheet has not loaded', () => {
    const blits: Blit[] = [];
    const state = createGameState('ren', 'story');
    state.enemies = [];
    state.bossHazards = [];
    state.effects = [];
    state.pet = null;
    const enemy = pinDemon(spawnEnemy(state));
    enemy.burn = 5;
    enemy.igniteStacks = 3;
    state.enemies = [enemy];
    const missing = {
      get: (key: string) => (key === REN_IGNITE_MARK_ATLAS.asset ? undefined : fakeImage(2048, key)),
      ensureLoaded: () => Promise.resolve(),
    } as unknown as Parameters<typeof drawGame>[2];
    expect(() => drawGame(recordingCtx(blits), state, missing, undefined, GRAPHICS)).not.toThrow();
    expect(markBlits(blits)).toHaveLength(0);
  });
});

describe('Ignite mark sheet — mechanics', () => {
  it('keeps the authored Ignite numbers', () => {
    // The -20% base-stat pass (d41dbe5) moved these from 82/8.
    expect(SOLAR_INFERNO.burn).toBe(6);
    expect(SOLAR_INFERNO.damage).toBe(66);
  });

  it("detonates a max-stack brand with Dragon's Breath: lock → pop, brand cleared, +10 a stack", () => {
    const state = setup();
    const burning = addEnemy(state, 1000, 430, 1);
    burning.burn = 5;
    burning.igniteStacks = 3;
    expect(startSkill(state, 'dragonsBreath')).toBe(true);
    step(state, 0.14);
    expect(state.ignitePopBursts).toHaveLength(1);
    expect(state.ignitePopBursts?.[0]).toMatchObject({ x: burning.x, lane: burning.lane, lock: true });
    expect(igniteStacksOf(burning)).toBe(0);
    expect(burning.burn).toBe(0);
  });

  it("pops a brand below the cap without the lock row", () => {
    const state = setup();
    const enemy = addEnemy(state, 1000, 430, 1);
    enemy.burn = 5;
    enemy.igniteStacks = 1;
    expect(startSkill(state, 'dragonsBreath')).toBe(true);
    step(state, 0.14);
    expect(state.ignitePopBursts).toHaveLength(1);
    expect(state.ignitePopBursts?.[0].lock).toBe(false);
    expect(igniteStacksOf(enemy)).toBe(0);
  });

  it('Solar Inferno locks and consumes a max-stack brand instead of refreshing it', () => {
    const state = setup();
    const enemy = addEnemy(state, 500, 360, 1);
    enemy.burn = 5;
    enemy.igniteStacks = 3;
    state.player.energy = 100;
    expect(startUltimate(state)).toBe(true);
    step(state, 0.32);
    expect(state.ignitePopBursts).toHaveLength(1);
    expect(state.ignitePopBursts?.[0].lock).toBe(true);
    expect(enemy.igniteStacks).toBe(0);
    expect(enemy.burn).toBe(0);
  });

  it('Solar Inferno still primes a brand that is below the cap', () => {
    const state = setup();
    const enemy = addEnemy(state, 500, 360, 1);
    enemy.burn = 2;
    enemy.igniteStacks = 1;
    state.player.energy = 100;
    expect(startUltimate(state)).toBe(true);
    step(state, 0.32);
    expect(state.ignitePopBursts ?? []).toHaveLength(0);
    expect(enemy.igniteStacks).toBe(3);
    expect(enemy.burn).toBeGreaterThan(0);
  });

  it('leaves a max-stack brand alone on normal hits — it stays clamped on the Ignite 3 loop', () => {
    const state = setup();
    const enemy = addEnemy(state, 500, 360, 1);
    enemy.burn = 5;
    enemy.igniteStacks = 3;
    basicHit(state, 3, 'light');
    expect(state.ignitePopBursts ?? []).toHaveLength(0);
    expect(enemy.igniteStacks).toBe(3);
    expect(enemy.burn).toBeGreaterThan(0);
    expect(igniteMarkFrame(igniteStacksOf(enemy), 0)).toBe(6);
    expect(igniteMarkFrame(igniteStacksOf(enemy), 120)).toBe(7);
  });
});
describe('Ignite mark sheet — tone-down knobs (MARK_TONE)', () => {
  it('draws brand rows at ≤0.78 alpha with normal blending; lock and pop rows glow', () => {
    const burning = renderThe((s) => {
      s.enemies[0].burn = 5;
      s.enemies[0].igniteStacks = 3;
    });
    const brand = markBlits(burning.blits);
    expect(brand.length).toBeGreaterThan(0);
    for (const b of brand) {
      expect(b.alpha).toBeLessThanOrEqual(0.78);
      expect(b.blend).toBe('source-over');
    }
    const burst = renderThe((s) => {
      const e = s.enemies[0];
      s.ignitePopBursts = [
        { x: e.x, lane: e.lane, at: s.elapsed, lock: true, size: bodySizeOf(e) },
        { x: e.x, lane: e.lane, at: s.elapsed - 0.4, lock: true, size: bodySizeOf(e) },
      ];
    });
    const rows = markBlits(burst.blits);
    expect(rows.length).toBeGreaterThan(0);
    for (const b of rows) expect(b.blend).toBe('lighter');
  });

  it('holds 1–2 stacks on a static frame and only animates the max tier', () => {
    const framesAt = (stacks: number, elapsed: number) => {
      const { blits } = renderThe((s) => {
        s.enemies[0].burn = 5;
        s.enemies[0].igniteStacks = stacks;
        s.elapsed = elapsed;
      });
      return markBlits(blits).map(frameOf);
    };
    expect([...new Set([...framesAt(1, 0), ...framesAt(1, 0.13), ...framesAt(1, 0.39)])]).toEqual([0]);
    expect([...new Set([...framesAt(2, 0), ...framesAt(2, 0.13)])]).toEqual([4]);
    expect([...new Set([...framesAt(3, 0), ...framesAt(3, 0.13)])].sort()).toEqual([6, 7]);
  });

  it('caps simultaneous bursts and fades a dying demon’s brand', () => {
    const many = renderThe((s) => {
      s.ignitePopBursts = Array.from({ length: 8 }, (_, i) => ({
        x: 200 + i * 40,
        lane: 1,
        at: s.elapsed,
        lock: false,
        size: bodySizeOf(s.enemies[0]),
      }));
    });
    const bursts = markBlits(many.blits);
    expect(bursts.length).toBeGreaterThan(0);
    expect(bursts.length).toBeLessThanOrEqual(MARK_TONE.maxBursts);

    const dying = renderThe((s) => {
      s.enemies[0].burn = 5;
      s.enemies[0].igniteStacks = 3;
      s.enemies[0].hp = 0;
    });
    const marks = markBlits(dying.blits);
    expect(marks.length).toBeGreaterThan(0);
    for (const b of marks) expect(b.alpha).toBeCloseTo(MARK_TONE.dyingMarkAlpha * MARK_TONE.stackAlpha, 6);
  });
});
