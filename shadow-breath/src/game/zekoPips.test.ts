import { describe, expect, it } from 'vitest';
import { ZEKO_BOLT_PATH, drawZekoStaticPips, zekoStaticPipView } from './renderer';
import { STATIC_CAP } from './simulation';
import type { EnemyStateData, GameState } from './types';

interface Call { name: string; args: unknown[] }

interface Write { prop: string; value: string }

function recordingCtx(): {
  ctx: CanvasRenderingContext2D;
  calls: Call[];
  props: Record<string, unknown>;
  writes: Write[];
} {
  const calls: Call[] = [];
  const props: Record<string, unknown> = {};
  const writes: Write[] = [];
  const target: Record<string, unknown> = {};
  const ctx = new Proxy(target, {
    get(t, prop: string) {
      if (prop in props) return props[prop];
      if (prop in t) return t[prop];
      return (...args: unknown[]) => { calls.push({ name: prop, args }); };
    },
    set(_t, prop: string, value) {
      props[prop] = value;
      writes.push({ prop, value: String(value) });
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
  return { ctx, calls, props, writes };
}

/** `#ecfeff` or `rgba(2,6,14,.95)` -> [r,g,b] */
function channels(color: string): number[] {
  const hex = color.match(/^#([0-9a-f]{6})$/i);
  if (hex) {
    const value = parseInt(hex[1], 16);
    return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
  }
  const match = color.match(/-?\d+(\.\d+)?/g) ?? [];
  return match.slice(0, 3).map(Number);
}

/** Is this an ink-dark colour, i.e. usable as an outline on any backdrop? */
function isInk(color: string): boolean {
  const [r, g, b] = channels(color);
  return Math.max(r, g, b) < 40;
}

/** Is this a near-white, high-contrast fill? */
function isBright(color: string): boolean {
  const [r, g, b] = channels(color);
  return Math.min(r, g, b) > 220;
}

/** Blazing yellow: saturated, not a pastel that reads as warmed-up white. */
function isBlazingYellow(color: string): boolean {
  const [r, g, b] = channels(color);
  return r >= 240 && g >= 180 && b <= 90;
}

const state = { elapsed: 0 } as GameState;
const enemy = (stacks: number, timer = 5) => ({ staticStacks: stacks, staticTimer: timer } as unknown as EnemyStateData);

describe('Zeko Static mark', () => {
  it('shows nothing without stacks or with a lapsed timer', () => {
    expect(zekoStaticPipView(enemy(0))).toBeNull();
    expect(zekoStaticPipView({ staticStacks: 3, staticTimer: 0 })).toBeNull();
  });

  it('lights a fixed five-slot row so a partial mark is countable', () => {
    const view = zekoStaticPipView(enemy(3));
    expect(view).toEqual({ slots: STATIC_CAP, lit: 3, maxed: false, alpha: 1 });
  });

  it('marks the row as loaded exactly when a heavy attack would detonate', () => {
    expect(zekoStaticPipView(enemy(4))?.maxed).toBe(false);
    expect(zekoStaticPipView(enemy(5))?.maxed).toBe(true);
    // Over-stacked input is clamped rather than drawing a sixth pip.
    expect(zekoStaticPipView(enemy(9))).toEqual({ slots: 5, lit: 5, maxed: true, alpha: 1 });
  });

  it('fades over the last second of the timer instead of blinking out', () => {
    const early = zekoStaticPipView(enemy(3, 1.3));
    const late = zekoStaticPipView(enemy(3, 0.3));
    expect(early?.alpha).toBe(1);
    expect(late!.alpha).toBeLessThan(early!.alpha);
    expect(late!.alpha).toBeGreaterThan(0.4);
  });

  it('draws solid bolts with an ink rim behind them, not floating dots', () => {
    const { ctx, calls, writes } = recordingCtx();
    drawZekoStaticPips(ctx, state, enemy(3), 100, 200);
    // One path per slot, plus a second (rim) path behind every lit pip.
    const paths = 5 + 3;
    expect(calls.filter((c) => c.name === 'moveTo')).toHaveLength(paths);
    expect(calls.filter((c) => c.name === 'closePath')).toHaveLength(paths);
    expect(calls.filter((c) => c.name === 'lineTo')).toHaveLength(paths * (ZEKO_BOLT_PATH.length - 1));
    // No arcs: a round dot at this size reads as a particle.
    expect(calls.some((c) => c.name === 'arc')).toBe(false);
    // The rim is a filled silhouette, never a hairline stroke - a 1px stroke on
    // a glyph this small is what made the row read as five slashes.
    // No stroked edges at all: the rim is a filled silhouette, so nothing in
    // the mark can collapse into a hairline.
    expect(calls.some((c) => c.name === 'stroke')).toBe(false);
    const fillWrites = writes.filter((w) => w.prop === 'fillStyle');
    expect(fillWrites.length).toBeGreaterThanOrEqual(paths);
    expect(fillWrites.some((w) => isInk(w.value))).toBe(true);
  });

  it('floats free - no plate, no border, the rim carries the contrast', () => {
    const { ctx, calls, writes } = recordingCtx();
    drawZekoStaticPips(ctx, state, enemy(3), 100, 200);
    // Nothing is drawn behind or around the row any more.
    expect(calls.some((c) => c.name === 'roundRect')).toBe(false);
    expect(calls.some((c) => c.name === 'rect')).toBe(false);
    expect(calls.some((c) => c.name === 'stroke')).toBe(false);
    // ...so the glyphs still get an ink rim of their own.
    expect(writes.some((w) => w.prop === 'fillStyle' && isInk(w.value))).toBe(true);
    // And the first thing painted is a glyph, not a backing.
    expect(calls.find((c) => c.name === 'moveTo' || c.name === 'fill')?.name).toBe('moveTo');
  });

  it('fills lit pips near-white — a mid-tone glyph has no contrast at this size', () => {
    const lit = recordingCtx();
    drawZekoStaticPips(lit.ctx, state, enemy(3), 100, 200);
    expect(lit.writes.some((w) => w.prop === 'fillStyle' && isBright(w.value))).toBe(true);
  });

  it('goes blazing yellow at full, with no chevron above the row', () => {
    const loaded = recordingCtx();
    drawZekoStaticPips(loaded.ctx, state, enemy(5), 100, 200);
    // Saturated yellow, not a pale gold: the state has to read as a colour jump.
    expect(loaded.writes.some((w) => w.prop === 'fillStyle' && isBlazingYellow(w.value))).toBe(true);
    // Only the pips are drawn - five slots plus a rim behind each of the five.
    expect(loaded.calls.filter((c) => c.name === 'moveTo')).toHaveLength(10);
    expect(loaded.calls.some((c) => c.name === 'lineTo' && Math.abs(Number(c.args[1])) > 9)).toBe(false);
  });

  it('is a bolt, not a rod and not a diamond', () => {
    // Six vertices with the top tip off-centre and a low, wide base: a rod
    // would be a straight vertical run, a diamond four symmetric points.
    expect(ZEKO_BOLT_PATH).toHaveLength(6);
    const xs = ZEKO_BOLT_PATH.map(([x]) => x);
    const ys = ZEKO_BOLT_PATH.map(([, y]) => y);
    expect(Math.min(...xs)).toBeLessThan(0);
    expect(Math.max(...xs)).toBeGreaterThan(0);
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(8);
    // No single vertical line through the shape: every x is used by a turn.
    expect(new Set(xs).size).toBeGreaterThan(3);
  });

  it('keeps the same geometry loaded as unloaded — only the colour changes', () => {
    const three = recordingCtx();
    drawZekoStaticPips(three.ctx, state, enemy(3), 100, 200);
    const five = recordingCtx();
    drawZekoStaticPips(five.ctx, state, enemy(5), 100, 200);
    // Two more rims at full (5 lit vs 3 lit), and nothing else: no badge, no
    // caret, no extra ornament competing with the row.
    expect(five.calls.filter((c) => c.name === 'moveTo')).toHaveLength(
      three.calls.filter((c) => c.name === 'moveTo').length + 2,
    );
  });

  it('draws every vertex in the translated frame, not offset by the bar', () => {
    // Regression: the bolt rewrite added the row's absolute y to each vertex,
    // double-applying the translate and pushing the whole mark out of sight.
    const { ctx, calls } = recordingCtx();
    drawZekoStaticPips(ctx, state, enemy(3), 100, 220);
    const translated = calls.find((c) => c.name === 'translate');
    const originY = Number(translated?.args[1]);
    expect(originY).toBe(195);
    const paths = calls.filter((c) => c.name === 'moveTo').length;
    const points = calls.filter((c) => c.name === 'moveTo' || c.name === 'lineTo');
    expect(points.length).toBe(paths * ZEKO_BOLT_PATH.length);
    for (const point of points) {
      // Local coordinates: within a pip's reach of the origin, never near barY.
      expect(Math.abs(Number(point.args[1]))).toBeLessThanOrEqual(14);
      expect(Math.abs(Number(point.args[0]))).toBeLessThanOrEqual(30);
    }
  });

  it('sits above the bar and never off the top of the screen', () => {
    const high = recordingCtx();
    drawZekoStaticPips(high.ctx, state, enemy(2), 100, 4);
    const translate = high.calls.find((c) => c.name === 'translate');
    expect(translate?.args[1]).toBe(14);
    const low = recordingCtx();
    drawZekoStaticPips(low.ctx, state, enemy(2), 100, 220);
    expect(low.calls.find((c) => c.name === 'translate')?.args[1]).toBe(195);
  });
});
