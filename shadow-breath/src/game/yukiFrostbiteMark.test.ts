import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  drawGame,
  frostbiteMarkCell,
  frostbiteMarkFrame,
  frostbiteShatterFrame,
} from './renderer';
import {
  ENEMIES,
  MARK_TONE,
  MINION_CONFIGS,
  YUKI_FROSTBITE,
  YUKI_FROSTBITE_MARK,
  YUKI_FROSTBITE_MARK_ATLAS,
  groundY,
} from './config';
import { applyChill, createGameState, spawnEnemy } from './simulation';
import { applyGraphicsPreset } from './graphicsSettings';
import type { EnemyStateData } from './types';

/**
 * Yuki's Frostbite passive mark sheet (4×4, 512px cells):
 *   R1 F01–F02 Chill 1 · F03–F04 Chill 2
 *   R2 F05–F06 Chill 3 · F07–F08 Chill 4
 *   R3 F09–F12 Stack-5 Freeze lock
 *   R4 F13–F16 Ice Shatter burst (one-shot, then the mark clears)
 * The sheet is a readout: Chill/Frozen/Shatter mechanics stay in the sim.
 */

type Mat = { a: number; b: number; c: number; d: number; e: number; f: number };
const identity = (): Mat => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });

interface Blit {
  key: string;
  /** Source cell (atlas px). */
  sx: number;
  sy: number;
  /** Canvas state at the blit, for the tone-down assertions. */
  alpha: number;
  blend: string;
  sw: number;
  /** Canvas-space destination box, after the transform stack. */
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

const fakeAssets = {
  get: (key: string) => ({
    __key: key,
    complete: true,
    naturalWidth: 2048,
    naturalHeight: 2048,
    src: 'fake-atlas',
  }),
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

function renderThe(draw: (state: ReturnType<typeof createGameState>) => void = () => undefined) {
  const blits: Blit[] = [];
  const state = createGameState('yuki', 'story');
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

const bodySizeOf = (enemy: EnemyStateData) =>
  enemy.minionId ? MINION_CONFIGS[enemy.minionId].size : ENEMIES[enemy.kind].size;
const markBlits = (blits: Blit[]) => blits.filter((b) => b.key === YUKI_FROSTBITE_MARK_ATLAS.asset);
const frameOf = (b: Blit) => Math.round(b.sy / b.sw) * 4 + Math.round(b.sx / b.sw);

describe('Frostbite mark sheet — frame contract', () => {
  it('ships the 2048² sheet and its half-size phone sibling as lossy alpha WebPs', () => {
    expect(YUKI_FROSTBITE_MARK_ATLAS).toMatchObject({ width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512 });
    const full = webpHeader(YUKI_FROSTBITE_MARK_ATLAS.file);
    expect(full.fourcc).toBe('VP8X'); // lossy + alpha, never VP8L lossless
    expect(full.width).toBe(2048);
    expect(full.height).toBe(2048);
    const mobile = webpHeader(YUKI_FROSTBITE_MARK_ATLAS.file.replace('.webp', '-mobile.webp'));
    expect(mobile.width).toBe(1024);
    expect(mobile.height).toBe(1024);
    expect(existsSync(join(RES, YUKI_FROSTBITE_MARK_ATLAS.file))).toBe(true);
  });

  it('loops a two-frame pair per Chill stack at 120 ms / 130 ms', () => {
    // Stack 1 → F01/F02, stack 4 → F07/F08; the pair alternates on the
    // authored 120/130 split, and the period is 250 ms.
    expect(frostbiteMarkFrame(1, false, 0)).toBe(0);
    expect(frostbiteMarkFrame(1, false, 119)).toBe(0);
    expect(frostbiteMarkFrame(1, false, 120)).toBe(1);
    expect(frostbiteMarkFrame(1, false, 249)).toBe(1);
    expect(frostbiteMarkFrame(1, false, 250)).toBe(0);
    expect(frostbiteMarkFrame(2, false, 0)).toBe(2);
    expect(frostbiteMarkFrame(2, false, 120)).toBe(3);
    expect(frostbiteMarkFrame(3, false, 0)).toBe(4);
    expect(frostbiteMarkFrame(4, false, 120)).toBe(7);
    // No stacks and not frozen → no mark at all.
    expect(frostbiteMarkFrame(0, false, 0)).toBeNull();
  });

  it('locks onto the four Freeze-frames at 90 ms each while the demon is frozen', () => {
    expect(frostbiteMarkFrame(0, true, 0)).toBe(8);
    expect(frostbiteMarkFrame(0, true, 89)).toBe(8);
    expect(frostbiteMarkFrame(0, true, 90)).toBe(9);
    expect(frostbiteMarkFrame(0, true, 180)).toBe(10);
    expect(frostbiteMarkFrame(0, true, 270)).toBe(11);
    expect(frostbiteMarkFrame(0, true, 360)).toBe(8);
    // Freeze outranks whatever Chill stacks are left on the timer.
    expect(frostbiteMarkFrame(3, true, 90)).toBe(9);
  });

  it('plays the Ice Shatter burst once at 90/110/120/140 ms, then clears', () => {
    expect(frostbiteShatterFrame(0)).toBe(12);
    expect(frostbiteShatterFrame(89)).toBe(12);
    expect(frostbiteShatterFrame(90)).toBe(13);
    expect(frostbiteShatterFrame(199)).toBe(13);
    expect(frostbiteShatterFrame(200)).toBe(14);
    expect(frostbiteShatterFrame(319)).toBe(14);
    expect(frostbiteShatterFrame(320)).toBe(15);
    expect(frostbiteShatterFrame(459)).toBe(15);
    expect(frostbiteShatterFrame(460)).toBeNull();
    expect(YUKI_FROSTBITE_MARK.shatterBurstMs).toBe(460);
  });
});

describe('Frostbite mark sheet — one slicing rule for both sheet sizes', () => {
  const fakeImage = (size: number, key = YUKI_FROSTBITE_MARK_ATLAS.asset) =>
    ({ __key: key, complete: true, naturalWidth: size, naturalHeight: size, src: 'fake' }) as unknown as HTMLImageElement;

  it('maps frame → col = frame % 4, row = floor(frame / 4) on the 2048² sheet', () => {
    const image = fakeImage(2048);
    for (let frame = 0; frame < 16; frame += 1) {
      expect(frostbiteMarkCell(image, frame)).toEqual({
        sx: (frame % 4) * 512,
        sy: Math.floor(frame / 4) * 512,
        cell: 512,
      });
    }
    // Row-major walk: F01 top-left … F16 bottom-right, no wrap surprises.
    expect(frostbiteMarkCell(image, 0)).toMatchObject({ sx: 0, sy: 0 });
    expect(frostbiteMarkCell(image, 3)).toMatchObject({ sx: 1536, sy: 0 });
    expect(frostbiteMarkCell(image, 4)).toMatchObject({ sx: 0, sy: 512 });
    expect(frostbiteMarkCell(image, 15)).toMatchObject({ sx: 1536, sy: 1536 });
  });

  it('slices the 1024² phone sibling with the same rule, at 256px cells', () => {
    const image = fakeImage(1024);
    for (let frame = 0; frame < 16; frame += 1) {
      expect(frostbiteMarkCell(image, frame)).toEqual({
        sx: (frame % 4) * 256,
        sy: Math.floor(frame / 4) * 256,
        cell: 256,
      });
    }
  });

  it('blits the matching source cell for both the mark loop and the burst on either sheet size', () => {
    const seen: Array<{ sheetSize: number; loopW: number; burstW: number }> = [];
    for (const sheetSize of [2048, 1024]) {
      const cell = sheetSize / 4;
      const assetsFor = {
        get: (key: string) =>
          key === YUKI_FROSTBITE_MARK_ATLAS.asset ? fakeImage(sheetSize) : fakeImage(2048, key),
        ensureLoaded: () => Promise.resolve(),
      } as unknown as Parameters<typeof drawGame>[2];
      const blits: Blit[] = [];
      const state = createGameState('yuki', 'story');
      state.enemies = [];
      state.bossHazards = [];
      state.effects = [];
      state.pet = null;
      const enemy = pinDemon(spawnEnemy(state));
      enemy.chillStacks = 3;
      enemy.chillTimer = 5;
      state.enemies = [enemy];
      state.elapsed = 0; // Chill 3, first frame of the pair → F05 (frame 4)
      state.frostShatterBursts = [{ x: enemy.x, lane: enemy.lane, at: 0 }];
      drawGame(recordingCtx(blits), state, assetsFor, undefined, GRAPHICS);
      const marks = markBlits(blits);
      const loop = marks.filter((b) => frameOf(b) < 12);
      const burst = marks.filter((b) => frameOf(b) >= 12);
      expect(loop.length).toBeGreaterThan(0);
      expect(burst.length).toBeGreaterThan(0);
      for (const b of loop) {
        expect(b.sw).toBe(cell);
        expect(b.sx).toBe((frameOf(b) % 4) * cell);
        expect(b.sy).toBe(Math.floor(frameOf(b) / 4) * cell);
      }
      for (const b of burst) {
        expect(b.sw).toBe(cell);
        expect(b.sx).toBe((frameOf(b) % 4) * cell);
        expect(b.sy).toBe(Math.floor(frameOf(b) / 4) * cell);
      }
      seen.push({ sheetSize, loopW: loop[0].w, burstW: burst[0].w });
    }
    // The cell is the only thing that halves: destination size is sheet-independent.
    const bodySize = ENEMIES.demon.size; // the pinned demon above
    expect(seen[0].loopW).toBeCloseTo(bodySize * MARK_TONE.stackScale, 6);
    expect(seen[0].burstW).toBeCloseTo(YUKI_FROSTBITE.shatterBurstRadius * 2 * YUKI_FROSTBITE_MARK.burstDiameterScale, 6);
    expect(seen[1].loopW).toBeCloseTo(seen[0].loopW, 6);
    expect(seen[1].burstW).toBeCloseTo(seen[0].burstW, 6);
  });
});

describe('Frostbite mark sheet — on the demon', () => {
  it('draws the stack-appropriate loop cell, bottom-anchored on the lane line', () => {
    const { state, enemy, blits } = renderThe((s) => {
      const e = s.enemies[0];
      e.chillStacks = 3;
      e.chillTimer = 5;
    });
    const marks = markBlits(blits);
    expect(marks.length).toBeGreaterThan(0);
    const bodySize = bodySizeOf(enemy);
    const size = bodySize * MARK_TONE.stackScale; // tone-down: a fraction of the body, not a full cell
    for (const b of marks) {
      expect(frameOf(b)).toBeGreaterThanOrEqual(4);
      expect(frameOf(b)).toBeLessThanOrEqual(5); // Chill 3 pair
      expect(b.w).toBeCloseTo(size, 6);
      expect(b.h).toBeCloseTo(size, 6);
      // Cell bottom sits on the enemy's lane line, centred on the demon.
      expect(b.y1).toBeCloseTo(groundY(enemy.lane), 6);
      expect((b.x0 + b.x1) / 2).toBeCloseTo(enemy.x, 6);
    }
    expect(state.enemies[0].chillStacks).toBe(3); // drawing never mutates the fight
  });

  it('shows the Freeze lock row for a frozen demon and nothing for a clean one', () => {
    const frozen = renderThe((s) => {
      s.enemies[0].freeze = 1.2;
    });
    const frozenMarks = markBlits(frozen.blits);
    expect(frozenMarks.length).toBeGreaterThan(0);
    for (const b of frozenMarks) {
      expect(frameOf(b)).toBeGreaterThanOrEqual(8);
      expect(frameOf(b)).toBeLessThanOrEqual(11);
    }
    const clean = renderThe();
    expect(markBlits(clean.blits)).toHaveLength(0);
  });

  it('plays the one-shot shatter burst where the frozen demon detonated, sized to the 95 px AoE', () => {
    const { state, enemy, blits } = renderThe((s) => {
      s.frostShatterBursts = [{ x: s.enemies[0].x, lane: s.enemies[0].lane, at: s.elapsed }];
    });
    const burst = markBlits(blits).filter((b) => frameOf(b) >= 12);
    expect(burst.length).toBeGreaterThan(0);
    const diameter = YUKI_FROSTBITE.shatterBurstRadius * 2 * YUKI_FROSTBITE_MARK.burstDiameterScale;
    for (const b of burst) {
      expect(frameOf(b)).toBeGreaterThanOrEqual(12);
      expect(frameOf(b)).toBeLessThanOrEqual(15);
      expect(b.w).toBeCloseTo(diameter, 6);
      expect(b.y1).toBeCloseTo(groundY(enemy.lane), 6);
      expect((b.x0 + b.x1) / 2).toBeCloseTo(enemy.x, 6);
    }
    // Once the burst has faded the mark is gone (the sim clears it with the stacks).
    const faded = renderThe((s) => {
      s.frostShatterBursts = [{ x: s.enemies[0].x, lane: s.enemies[0].lane, at: s.elapsed - 1 }];
    });
    expect(markBlits(faded.blits).filter((b) => frameOf(b) >= 12)).toHaveLength(0);
    expect(state.frostShatterBursts).toHaveLength(1);
  });

  it('falls back to the old pip row when the sheet has not loaded', () => {
    const blits: Blit[] = [];
    const state = createGameState('yuki', 'story');
    state.enemies = [];
    state.bossHazards = [];
    state.effects = [];
    state.pet = null;
    const enemy = pinDemon(spawnEnemy(state));
    enemy.chillStacks = 2;
    enemy.chillTimer = 5;
    state.enemies = [enemy];
    const missing = {
      get: (key: string) =>
        key === YUKI_FROSTBITE_MARK_ATLAS.asset
          ? undefined
          : { __key: key, complete: true, naturalWidth: 2048, naturalHeight: 2048, src: 'fake' },
      ensureLoaded: () => Promise.resolve(),
    } as unknown as Parameters<typeof drawGame>[2];
    expect(() => drawGame(recordingCtx(blits), state, missing, undefined, GRAPHICS)).not.toThrow();
    expect(markBlits(blits)).toHaveLength(0);
  });
});

describe('Frostbite mark sheet — mechanics untouched', () => {
  it('keeps the authored Chill / Freeze / Shatter numbers', () => {
    expect(YUKI_FROSTBITE.maxStacks).toBe(5);
    expect(YUKI_FROSTBITE.slowPerStack).toBe(0.08);
    expect(YUKI_FROSTBITE.freezeDuration).toBe(1.5);
    // The -20% base-stat pass (d41dbe5) moved this from 14.
    expect(YUKI_FROSTBITE.shatterBurstDamage).toBe(11);
    expect(YUKI_FROSTBITE.shatterBurstRadius).toBe(95);
  });

  it('still spends the stacks into a 1.5 s freeze at the cap', () => {
    const state = createGameState('yuki', 'story');
    const enemy = spawnEnemy(state);
    state.enemies = [enemy];
    for (let i = 0; i < 4; i += 1) applyChill(state, enemy);
    expect(enemy.chillStacks).toBe(4);
    expect(enemy.freeze).toBe(0);
    applyChill(state, enemy);
    expect(enemy.chillStacks).toBe(0);
    expect(enemy.chillTimer).toBe(0);
    expect(enemy.freeze).toBeCloseTo(1.5, 6);
  });
});
describe('Frostbite mark sheet — tone-down knobs (MARK_TONE)', () => {
  it('draws stack rows at ≤0.78 alpha with normal blending; only the Freeze lock row glows', () => {
    const chilled = renderThe((s) => {
      s.enemies[0].chillStacks = 3;
      s.enemies[0].chillTimer = 5;
    });
    const marks = markBlits(chilled.blits);
    expect(marks.length).toBeGreaterThan(0);
    for (const b of marks) {
      expect(b.alpha).toBeLessThanOrEqual(0.78);
      expect(b.blend).toBe('source-over');
    }
    const frozen = renderThe((s) => {
      s.enemies[0].freeze = 1.2;
    });
    const lock = markBlits(frozen.blits);
    expect(lock.length).toBeGreaterThan(0);
    for (const b of lock) expect(b.blend).toBe('lighter');
  });

  it('holds 1–2 stacks on a static frame and only animates the top tiers', () => {
    const framesAt = (stacks: number, elapsed: number) => {
      const { blits } = renderThe((s) => {
        s.enemies[0].chillStacks = stacks;
        s.enemies[0].chillTimer = 5;
        s.elapsed = elapsed;
      });
      return markBlits(blits).map(frameOf);
    };
    expect([...new Set([...framesAt(1, 0), ...framesAt(1, 0.13), ...framesAt(1, 0.26)])]).toEqual([0]);
    expect([...new Set([...framesAt(2, 0), ...framesAt(2, 0.13)])]).toEqual([2]);
    expect([...new Set([...framesAt(3, 0), ...framesAt(3, 0.13)])].sort()).toEqual([4, 5]);
  });

  it('caps simultaneous shatter bursts and fades a dying demon’s mark', () => {
    const many = renderThe((s) => {
      s.frostShatterBursts = Array.from({ length: 8 }, (_, i) => ({ x: 200 + i * 40, lane: 1, at: s.elapsed }));
    });
    const bursts = markBlits(many.blits).filter((b) => frameOf(b) >= 12);
    expect(bursts.length).toBeGreaterThan(0);
    expect(bursts.length).toBeLessThanOrEqual(MARK_TONE.maxBursts);
    for (const b of bursts) expect(b.blend).toBe('lighter');

    const dying = renderThe((s) => {
      s.enemies[0].chillStacks = 3;
      s.enemies[0].chillTimer = 5;
      s.enemies[0].hp = 0;
    });
    const marks = markBlits(dying.blits);
    expect(marks.length).toBeGreaterThan(0);
    for (const b of marks) expect(b.alpha).toBeCloseTo(MARK_TONE.dyingMarkAlpha * MARK_TONE.stackAlpha, 6);
  });
});
