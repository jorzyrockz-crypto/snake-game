import { describe, expect, it, vi } from 'vitest';
import { AudioManager, UI_CUE_GAP_MS, type UiCue } from './audio';
import { DEFAULT_AUDIO_SETTINGS } from './game/audioSettings';
import { sliderValue01 } from './game/uiSfx';

/**
 * Tactile cues for controls the delegated click skips on purpose: `detent`
 * follows a slider's thumb, `press` gives touch pads a physical tick, and the
 * batch-2 set (`dismiss` / `lift` / `drop` / `retry`) covers backdrop taps,
 * edit-mode drags and the update pill. Every cue must be rate-limited (a drag
 * is dozens of events a second) and must obey the same UI-click bus as
 * `click()` — master mute, the SFX switch and "UI Click & Hover Sounds" gate
 * them all.
 */

type Synth = { tone: (...args: unknown[]) => void; noiseBurst: (...args: unknown[]) => void };
type CueState = { lastUiCueAt: Map<UiCue, number> };

function spySynth(audio: AudioManager) {
  const synth = audio as unknown as Synth;
  return {
    tone: vi.spyOn(synth, 'tone').mockImplementation(() => undefined),
    noise: vi.spyOn(synth, 'noiseBurst').mockImplementation(() => undefined),
  };
}

/** Drop the rate-limit window so the next cue is not swallowed. */
function clearLimits(audio: AudioManager) {
  (audio as unknown as CueState).lastUiCueAt.clear();
}

describe('AudioManager.uiCue', () => {
  it('plays a detent whose pitch follows the slider value', () => {
    const audio = new AudioManager(DEFAULT_AUDIO_SETTINGS);
    const { tone, noise } = spySynth(audio);
    audio.uiCue('detent', 0);
    const low = tone.mock.calls[0][0] as number;
    clearLimits(audio);
    audio.uiCue('detent', 1);
    const high = tone.mock.calls[1][0] as number;
    expect(noise).toHaveBeenCalledTimes(2);
    expect(high).toBeGreaterThan(low);
  });

  it('rate-limits a drag to one tick per detent window', () => {
    const audio = new AudioManager(DEFAULT_AUDIO_SETTINGS);
    const { noise } = spySynth(audio);
    audio.uiCue('detent', 0.2);
    audio.uiCue('detent', 0.4);
    audio.uiCue('detent', 0.6);
    expect(noise).toHaveBeenCalledTimes(1);
    expect(UI_CUE_GAP_MS.detent).toBeGreaterThanOrEqual(40);
  });

  it('gives every cue its own rate-limit window', () => {
    const audio = new AudioManager(DEFAULT_AUDIO_SETTINGS);
    const { noise } = spySynth(audio);
    audio.uiCue('press');
    audio.uiCue('press');
    expect(noise).toHaveBeenCalledTimes(1);
    // a detent straight after a press still plays: separate windows
    audio.uiCue('detent', 0.5);
    expect(noise).toHaveBeenCalledTimes(2);
  });

  it('plays the batch-2 cues (dismiss / lift / drop / retry)', () => {
    const audio = new AudioManager(DEFAULT_AUDIO_SETTINGS);
    const { tone, noise } = spySynth(audio);
    for (const cue of ['dismiss', 'lift', 'drop', 'retry', 'card'] as const) {
      clearLimits(audio);
      audio.uiCue(cue);
    }
    // dismiss whooshes, drop lands with a tick, card is paper; the rest are tones
    expect(noise).toHaveBeenCalledTimes(3);
    expect(tone.mock.calls.length).toBe(5);
  });

  it('plays the batch-3 cues (purchase / equip / salvage / pip / sweep-back / stamp)', () => {
    const audio = new AudioManager(DEFAULT_AUDIO_SETTINGS);
    const { tone, noise } = spySynth(audio);
    for (const cue of ['purchase', 'equip', 'salvage', 'pip', 'sweep-back', 'stamp'] as const) {
      clearLimits(audio);
      audio.uiCue(cue, 1);
    }
    // purchase 1N+2T, equip 2N+1T, salvage 1N+2T, pip 1N+1T, sweep-back 1N, stamp 2T
    expect(noise).toHaveBeenCalledTimes(6);
    expect(tone).toHaveBeenCalledTimes(8);
  });

  it('pitches the pip up on the up-step and down on the down-step', () => {
    const audio = new AudioManager(DEFAULT_AUDIO_SETTINGS);
    const { tone } = spySynth(audio);
    audio.uiCue('pip', 0);
    const down = tone.mock.calls[0][0] as number;
    clearLimits(audio);
    audio.uiCue('pip', 1);
    const up = tone.mock.calls[1][0] as number;
    expect(up).toBeGreaterThan(down);
  });

  it('rate-limits a repeated dismiss and retry', () => {
    const audio = new AudioManager(DEFAULT_AUDIO_SETTINGS);
    const { tone, noise } = spySynth(audio);
    audio.uiCue('dismiss');
    audio.uiCue('dismiss');
    expect(noise).toHaveBeenCalledTimes(1);
    audio.uiCue('retry');
    audio.uiCue('retry');
    expect(tone).toHaveBeenCalledTimes(2); // the double blip, once
  });

  it('stays silent when muted, SFX-off or UI clicks are disabled', () => {
    const variants = [
      { ...DEFAULT_AUDIO_SETTINGS, muted: true },
      { ...DEFAULT_AUDIO_SETTINGS, sfxEnabled: false },
      { ...DEFAULT_AUDIO_SETTINGS, uiClicksEnabled: false },
    ];
    for (const settings of variants) {
      const audio = new AudioManager(settings);
      const { tone, noise } = spySynth(audio);
      const cues = [
        'detent', 'press', 'dismiss', 'lift', 'drop', 'retry', 'card',
        'purchase', 'equip', 'salvage', 'pip', 'sweep-back', 'stamp',
      ] as const;
      for (const cue of cues) {
        clearLimits(audio);
        audio.uiCue(cue, 0.5);
      }
      expect(noise).not.toHaveBeenCalled();
      expect(tone).not.toHaveBeenCalled();
    }
  });
});

describe('sliderValue01', () => {
  const input = (value: string, min: string, max: string) => ({ value, min, max }) as HTMLInputElement;

  it('maps a range input to 0..1 and clamps to the ends', () => {
    expect(sliderValue01(input('50', '0', '100'))).toBeCloseTo(0.5);
    expect(sliderValue01(input('125', '65', '125'))).toBe(1);
    expect(sliderValue01(input('10', '65', '125'))).toBe(0);
  });

  it('falls back to the middle when the range is unusable', () => {
    expect(sliderValue01(input('5', '5', '5'))).toBe(0.5);
    expect(sliderValue01(input('x', '0', '100'))).toBe(0.5);
  });
});