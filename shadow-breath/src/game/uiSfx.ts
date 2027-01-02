import type { UiCue } from '../audio';

/**
 * Helpers for the small tactile UI cues (`AudioManager.uiCue`).
 *
 * Sliders are `<input type="range">`, which the delegated click handler in
 * `App.tsx` never matches, so they need their own cue — and that cue should
 * follow the thumb, not fire at a fixed pitch. This maps a range input to 0..1
 * so `detent` can rise as the value climbs.
 */

/** Slider position 0..1, clamped; 0.5 when the input has no usable range. */
export function sliderValue01(input: HTMLInputElement): number {
  const min = Number(input.min);
  const max = Number(input.max);
  const value = Number(input.value);
  if (!Number.isFinite(min) || !Number.isFinite(max) || max <= min || !Number.isFinite(value)) {
    return 0.5;
  }
  return Math.max(0, Math.min(1, (value - min) / (max - min)));
}
/** Fire the `detent` cue for a range input's current position. */
export function detentFromSlider(
  input: HTMLInputElement,
  cue?: (cue: UiCue, value?: number) => void,
): void {
  cue?.('detent', sliderValue01(input));
}
