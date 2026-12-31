/** Frame pacing for the canvas loop.
 *
 *  `requestAnimationFrame` fires at the display's refresh rate — 90 or 120 on a
 *  modern phone — and the loop used to paint on every callback. That is double
 *  the GPU/CPU work of 60fps for no visible benefit on a 2D game, and on a phone
 *  it is the difference between warm and hot. This gate turns any refresh rate
 *  into at most `capMs` milliseconds between repaints.
 *
 *  The deadline advances by exactly one frame per repaint rather than snapping
 *  to the current timestamp, so the average stays locked to the cap whatever
 *  the refresh rate is (120Hz draws every other callback, 90Hz alternates 2-1).
 *  A long stall — a backgrounded tab, a GC pause — resyncs instead of bursting
 *  through every missed frame to catch up. */

export interface FrameGateResult {
  /** True when this callback should run the sim + paint. */
  draw: boolean;
  /** Deadline to carry into the next callback. */
  dueAt: number;
}

/** Interval for decorative preview canvases (loading/menu portraits). Fine
 *  pointers keep the display rate; coarse pointers cap at 30fps. Painting a
 *  4–8fps sprite sheet or a slow idle sway at 90–120Hz only burns fill-rate
 *  and can make the surrounding screen look like it is flickering. */
export function previewCapMs(): number {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return 0;
  return window.matchMedia('(pointer: coarse)').matches ? 1000 / 30 : 0;
}

/** `dueAt` is 0 on the first call and after a settings change. */
export function frameGate(dueAt: number, timestamp: number, capMs: number): FrameGateResult {
  if (dueAt === 0) return { draw: true, dueAt: timestamp + capMs };
  // 1ms of slack absorbs float error in the display's frame interval; without
  // it a 60Hz display (16.67ms) can miss its deadline by a rounding hair and
  // halve the frame rate.
  if (timestamp + 1 < dueAt) return { draw: false, dueAt };
  let next = dueAt + capMs;
  if (next < timestamp - capMs) next = timestamp + capMs;
  return { draw: true, dueAt: next };
}
