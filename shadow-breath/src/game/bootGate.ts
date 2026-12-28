/**
 * When the title screen may hand over to Home.
 *
 * Kept pure because it is the one rule that decides how long a player stares at a
 * loading bar, and it has been wrong in both directions: too eager (Home arrived
 * before the menu's own art, so portraits and backdrops popped in late) and too
 * patient (Home waited for every one of the ~110 MB background waves, which reads
 * as a stuck bar at 100 %).
 *
 * The rule: the boot checklist has been read *and shown*, and the first preload
 * wave — the one carrying stage 1 — has settled. Waves 2+ keep streaming behind
 * the menu; the download pill tracks them and nothing the menu paints is in them.
 */
export interface BootGateState {
  /** Every boot key has settled (loaded or failed — failures are their own path). */
  filesLoaded: boolean;
  /** Boot filenames revealed one at a time in the checklist. */
  shown: number;
  total: number;
  /** First preload wave settled. */
  firstWaveDone: boolean;
  /** Safety ceiling fired: the art may still be arriving, the player may not wait. */
  forced: boolean;
}

export function bootGateOpen(state: BootGateState): boolean {
  if (state.total <= 0) return state.filesLoaded;
  // The checklist always finishes its parade, even when the ceiling fires: the
  // bar must be seen reaching 100 % rather than jumping there.
  if (state.shown < state.total) return false;
  if (!state.filesLoaded) return false;
  return state.forced || state.firstWaveDone;
}

/** Progress is the reveal of the checklist, not the network: name and bar agree. */
export function bootProgressPct(shown: number, total: number, fallback = 0): number {
  const clamp = (value: number) => Math.round(Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0)));
  if (total <= 0) return clamp(fallback);
  return clamp((shown / total) * 100);
}
