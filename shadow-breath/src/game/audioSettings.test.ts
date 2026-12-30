import { describe, expect, it } from 'vitest';
import {
  DEFAULT_AUDIO_SETTINGS,
  effectiveMusicMultiplier,
  effectiveSfxMultiplier,
  effectiveVoiceMultiplier,
  sanitizeAudioSettings,
} from './audioSettings';

describe('audioSettings', () => {
  it('migrates legacy saves that only stored muted', () => {
    expect(sanitizeAudioSettings(undefined, true)).toEqual({
      ...DEFAULT_AUDIO_SETTINGS,
      muted: true,
    });
    expect(sanitizeAudioSettings(undefined, false)).toEqual(DEFAULT_AUDIO_SETTINGS);
  });

  it('clamps out-of-range and non-finite volumes cleanly', () => {
    const out = sanitizeAudioSettings({
      muted: false,
      masterVolume: 2.5,
      musicVolume: -0.4,
      sfxVolume: Number.NaN,
      voiceVolume: 1.7,
      musicEnabled: false,
      sfxEnabled: true,
      uiClicksEnabled: false,
    });
    expect(out.masterVolume).toBe(1);
    expect(out.musicVolume).toBe(0);
    expect(out.sfxVolume).toBe(DEFAULT_AUDIO_SETTINGS.sfxVolume);
    expect(out.voiceVolume).toBe(1);
    expect(out.musicEnabled).toBe(false);
    expect(out.uiClicksEnabled).toBe(false);
  });

  it('computes master, channel, and UI click mute matrix accurately', () => {
    const active = { ...DEFAULT_AUDIO_SETTINGS, masterVolume: 0.5, musicVolume: 0.8, sfxVolume: 0.6 };
    expect(effectiveMusicMultiplier(active)).toBeCloseTo(0.4);
    expect(effectiveSfxMultiplier(active)).toBeCloseTo(0.3);
    expect(effectiveSfxMultiplier(active, true)).toBeCloseTo(0.3);

    expect(effectiveMusicMultiplier({ ...active, muted: true })).toBe(0);
    expect(effectiveSfxMultiplier({ ...active, muted: true })).toBe(0);

    expect(effectiveMusicMultiplier({ ...active, musicEnabled: false })).toBe(0);
    expect(effectiveSfxMultiplier({ ...active, musicEnabled: false })).toBeCloseTo(0.3);

    expect(effectiveSfxMultiplier({ ...active, sfxEnabled: false })).toBe(0);
    expect(effectiveSfxMultiplier({ ...active, sfxEnabled: false }, true)).toBe(0);

    expect(effectiveSfxMultiplier({ ...active, uiClicksEnabled: false }, false)).toBeCloseTo(0.3);
    expect(effectiveSfxMultiplier({ ...active, uiClicksEnabled: false }, true)).toBe(0);
  });

  it('computes the voice multiplier from master × voice volume, gated by mute/SFX', () => {
    const active = { ...DEFAULT_AUDIO_SETTINGS, masterVolume: 0.5, voiceVolume: 0.4 };
    expect(effectiveVoiceMultiplier(active)).toBeCloseTo(0.2);
    expect(DEFAULT_AUDIO_SETTINGS.voiceVolume).toBe(1);
    expect(effectiveVoiceMultiplier({ ...active, sfxVolume: 0.1 })).toBeCloseTo(0.2);
    expect(effectiveVoiceMultiplier({ ...active, muted: true })).toBe(0);
    expect(effectiveVoiceMultiplier({ ...active, sfxEnabled: false })).toBe(0);
    expect(effectiveVoiceMultiplier({ ...active, voiceVolume: 0 })).toBe(0);
  });
});
