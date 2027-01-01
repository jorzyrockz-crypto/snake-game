import { describe, expect, it } from 'vitest';
import { sampleCurvedPath } from '../mapJourney';

describe('sampleCurvedPath', () => {
  it('returns exact endpoints at t=0 and t=1 and smooth midpoint arc', () => {
    const a = { x: 15, y: 62 };
    const b = { x: 21, y: 27 };
    expect(sampleCurvedPath(a, b, 0)).toEqual(a);
    expect(sampleCurvedPath(a, b, 1)).toEqual(b);
    const mid = sampleCurvedPath(a, b, 0.5);
    expect(mid.x).toBeCloseTo(18, 2);
    expect(mid.y).toBeGreaterThan(27);
    expect(mid.y).toBeLessThan(62);
  });

  it('clamps t safely outside [0, 1]', () => {
    const a = { x: 20, y: 30 };
    const b = { x: 40, y: 60 };
    expect(sampleCurvedPath(a, b, -2)).toEqual(a);
    expect(sampleCurvedPath(a, b, 5)).toEqual(b);
  });
});
