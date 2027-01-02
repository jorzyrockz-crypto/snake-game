import { describe, expect, it, vi } from 'vitest';
import { AudioManager } from './audio';
import { DEFAULT_AUDIO_SETTINGS } from './game/audioSettings';
import { sliderValue01 } from './game/uiSfx';

/**
 * The two tactile cues for controls the delegated click skips on purpose:
 * `detent` follows a slider's thumb, `press` gives touch pads a physical tick.
 * Both must be rate-limited (a drag is dozens of changes a second) and must
 * obey the same UI-click bus as `click()` — master mute, SFX switch and the
 * "UI Click & Hover Sounds" toggle all gate them.
 */

type Synth = { tone: (...args: unknown[]) => void; noiseBurst: (...args: unknown[]) => void };

function spySynth(audio: AudioManager) {
  const synth = audio as unknown as Synth;
  return {
    tone: vi.spyOn(synth, 'tone').mockImplementation(() => undefined),
    noise: vi.spyOn(synth, 'noiseBurst').mockImplementation(() => undefined),
  };
}

describe('AudioManager.uiCue', () => {
  it('plays a detent whose pitch follows the slider value', () => {
    const audio = new AudioManager(DEFAULT_AUDIO_SETTINGS);
    const { tone, noise } = spySynth(audio);
    audio.uiCue('detent', 0);
    const low = tone.mock.calls[0][0] as number;
    // clear the rate limit so the second tick is not swallowed
    (audio as unknown as { lastDetentAt: number }).lastDetentAt = 0;
    audio.uiCue('detent', 1);
    const high = tone.mock.calls[1][0] as number;
    expect(noise).toHaveBeenCalledTimes(2);
    expect(high).toBeGreaterThan(low);
  });

  it('rate-limits a drag to one tick per 45 ms', () => {
    const audio = new AudioManager(DEFAULT_AUDIO_SETTINGS);
    const { noise } = spySynth(audio);
    audio.uiCue('detent', 0.2);
    audio.uiCue('detent', 0.4);
    audio.uiCue('detent', 0.6);
    expect(noise).toHaveBeenCalledTimes(1);
  });

  it('plays a short press tick on its own rate limit', () => {
    const audio = new AudioManager(DEFAULT_AUDIO_SETTINGS);
    const { tone, noise } = spySynth(audio);
    audio.uiCue('press');
    audio.uiCue('press');
    expect(noise).toHaveBeenCalledTimes(1);
    expect(tone).toHaveBeenCalledTimes(1);
    // a detent straight after a press still plays: separate windows
    audio.uiCue('detent', 0.5);
    expect(noise).toHaveBeenCalledTimes(2);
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
      audio.uiCue('detent', 0.5);
      audio.uiCue('press');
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