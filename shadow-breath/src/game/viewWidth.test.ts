import { describe, expect, it } from 'vitest';
import { GAME_WIDTH } from './config';
import { bossTriggerForState, createGameState, spawnEnemy, killEnemy } from './simulation';
import { drawGame } from './renderer';

/**
 * Dynamic battle view width: on wider-than-16:9 phones the canvas element
 * fills the screen and the renderer paints a wider logical view around the
 * 960 arena window instead of letterboxing. The default (no viewWidth arg)
 * must remain exactly the legacy 960-wide frame.
 */

interface RecordedRects {
  fillRect: number[][];
  clearRect: number[][];
}

function recordingCtx(record: RecordedRects, canvasWidth = 1280, canvasHeight = 720): CanvasRenderingContext2D {
  const gradient = { addColorStop: () => undefined };
  const target: Record<string, unknown> = {
    canvas: { width: canvasWidth, height: canvasHeight },
    measureText: () => ({ width: 10 }),
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
    fillRect: (...args: number[]) => { record.fillRect.push(args); },
    clearRect: (...args: number[]) => { record.clearRect.push(args); },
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

const noAssets = { get: () => undefined, ensureLoaded: () => Promise.resolve() } as unknown as Parameters<typeof drawGame>[2];

function maxFillWidth(record: RecordedRects): number {
  return record.fillRect.reduce((max, args) => Math.max(max, args[2] ?? 0), 0);
}

describe('dynamic battle view width', () => {
  it('defaults to the legacy 960-wide arena window', () => {
    const record: RecordedRects = { fillRect: [], clearRect: [] };
    const state = createGameState('yuki', 'story');
    drawGame(recordingCtx(record), state, noAssets);
    expect(maxFillWidth(record)).toBe(GAME_WIDTH);
    expect(record.clearRect[0]?.[2]).toBe(GAME_WIDTH);
  });

  it('paints the background across a widened 1200-wide view', () => {
    const record: RecordedRects = { fillRect: [], clearRect: [] };
    const state = createGameState('yuki', 'story');
    drawGame(recordingCtx(record), state, noAssets, undefined, undefined, 1200);
    expect(maxFillWidth(record)).toBeGreaterThanOrEqual(1200);
    expect(record.clearRect[0]?.[2]).toBe(1200);
  });

  it('renders the boss death cinematic wide without throwing', () => {
    const record: RecordedRects = { fillRect: [], clearRect: [] };
    const state = createGameState('ren', 'story');
    state.kills = bossTriggerForState(state);
    const boss = spawnEnemy(state);
    expect(boss.kind).toBe('boss');
    killEnemy(state, boss);
    expect(state.bossDeath).toBeTruthy();
    expect(() => drawGame(recordingCtx(record), state, noAssets, undefined, undefined, 1200)).not.toThrow();
    expect(maxFillWidth(record)).toBeGreaterThanOrEqual(1200);
  });
});
