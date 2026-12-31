import { afterEach, describe, expect, it, vi } from 'vitest';
import { frameGate, previewCapMs } from './frameGate';

/** Feeds `durationMs` of callbacks at `refreshHz` through the gate and measures
 *  the sustained repaint rate between the first and last paint. */
function measuredFps(refreshHz: number, capMs: number, durationMs = 2000): number {
  const step = 1000 / refreshHz;
  let dueAt = 0;
  let draws = 0;
  let first = -1;
  let last = -1;
  for (let t = 0; t < durationMs; t += step) {
    const gate = frameGate(dueAt, t, capMs);
    dueAt = gate.dueAt;
    if (gate.draw) {
      draws += 1;
      if (first < 0) first = t;
      last = t;
    }
  }
  return Math.round(((draws - 1) * 1000) / (last - first));
}

describe('frameGate', () => {
  it('leaves a 60Hz display untouched at a 60 cap', () => {
    expect(measuredFps(60, 1000 / 60)).toBe(60);
  });

  it('halves work on 120Hz phones instead of rendering twice as often', () => {
    // The whole point: an uncapped loop would paint 120 frames a second here.
    expect(measuredFps(120, 1000 / 60)).toBe(60);
  });

  it('holds the cap on 90Hz displays without drifting', () => {
    const fps = measuredFps(90, 1000 / 60);
    expect(fps).toBeGreaterThanOrEqual(55);
    expect(fps).toBeLessThanOrEqual(60);
  });

  it('locks to the 30fps battery cap on any display', () => {
    expect(measuredFps(60, 1000 / 30)).toBe(30);
    expect(measuredFps(120, 1000 / 30)).toBe(30);
    expect(measuredFps(90, 1000 / 30)).toBe(30);
  });

  it('resyncs after a stall instead of bursting to catch up', () => {
    const capMs = 1000 / 60;
    let dueAt = 0;
    // First paint schedules the deadline.
    let gate = frameGate(dueAt, 0, capMs);
    dueAt = gate.dueAt;
    expect(gate.draw).toBe(true);
    // Tab was hidden for 5s: the next callback must paint once...
    gate = frameGate(dueAt, 5000, capMs);
    dueAt = gate.dueAt;
    expect(gate.draw).toBe(true);
    // ...and then resume a normal 60fps cadence rather than drawing on every
    // subsequent callback to make up for lost time.
    expect(dueAt).toBeGreaterThan(5000);
    gate = frameGate(dueAt, 5000 + 8, capMs);
    expect(gate.draw).toBe(false);
  });

  it('never starves: a callback exactly on the deadline paints', () => {
    const capMs = 1000 / 60;
    const first = frameGate(0, 0, capMs);
    expect(frameGate(first.dueAt, first.dueAt, capMs).draw).toBe(true);
  });
});

describe('previewCapMs', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('caps decorative previews at 30fps on coarse pointers only', () => {
    vi.stubGlobal('window', {
      matchMedia: (query: string) => ({ matches: query.includes('coarse') }),
    });
    expect(previewCapMs()).toBeCloseTo(1000 / 30);

    vi.stubGlobal('window', {
      matchMedia: () => ({ matches: false }),
    });
    expect(previewCapMs()).toBe(0);
  });
});
