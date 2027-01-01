import type { EpisodePart } from './episodes';
import type { CharacterId } from './types';

export interface MapJourneyEvent {
  char: CharacterId;
  fromChapter: number;
  toChapter: number;
  episodePart?: EpisodePart;
  unlockedNewChapter: boolean;
}

export interface Point2D {
  x: number;
  y: number;
}

/**
 * Pure fallback quadratic Bezier sampler in map percentage coordinates (0..100).
 * Used when no SVG DOM path element is available (e.g., SSR / unit tests).
 */
export function sampleCurvedPath(a: Point2D, b: Point2D, t: number): Point2D {
  const u = Math.max(0, Math.min(1, t));
  const inv = 1 - u;
  const mx = (a.x + b.x) / 2;
  const bend = a.y < b.y ? -6 : 6;
  const cy = (a.y + b.y) / 2 + bend;
  return {
    x: inv * inv * a.x + 2 * inv * u * mx + u * u * b.x,
    y: inv * inv * a.y + 2 * inv * u * cy + u * u * b.y,
  };
}
