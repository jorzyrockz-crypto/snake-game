export interface AudioSettings {
  muted: boolean;
  masterVolume: number;
  musicEnabled: boolean;
  musicVolume: number;
  sfxEnabled: boolean;
  sfxVolume: number;
  voiceVolume: number;
  uiClicksEnabled: boolean;
}

export const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  muted: false,
  masterVolume: 1,
  musicEnabled: true,
  musicVolume: 0.6,
  sfxEnabled: true,
  sfxVolume: 0.85,
  voiceVolume: 1,
  uiClicksEnabled: true,
};

function clamp01(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(0, Math.min(1, value));
}

/**
 * Safely migrate legacy saves (which only stored `muted: boolean`) and clamp
 * untrusted persisted audio settings into valid [0, 1] ranges.
 */
export function sanitizeAudioSettings(raw: unknown, legacyMuted?: boolean): AudioSettings {
  const baseMuted = legacyMuted === true;
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_AUDIO_SETTINGS, muted: baseMuted };
  }
  const r = raw as Record<string, unknown>;
  return {
    muted: typeof r.muted === 'boolean' ? r.muted : baseMuted,
    masterVolume: clamp01(r.masterVolume, DEFAULT_AUDIO_SETTINGS.masterVolume),
    musicEnabled: typeof r.musicEnabled === 'boolean' ? r.musicEnabled : DEFAULT_AUDIO_SETTINGS.musicEnabled,
    musicVolume: clamp01(r.musicVolume, DEFAULT_AUDIO_SETTINGS.musicVolume),
    sfxEnabled: typeof r.sfxEnabled === 'boolean' ? r.sfxEnabled : DEFAULT_AUDIO_SETTINGS.sfxEnabled,
    sfxVolume: clamp01(r.sfxVolume, DEFAULT_AUDIO_SETTINGS.sfxVolume),
    voiceVolume: clamp01(r.voiceVolume, DEFAULT_AUDIO_SETTINGS.voiceVolume),
    uiClicksEnabled: typeof r.uiClicksEnabled === 'boolean' ? r.uiClicksEnabled : DEFAULT_AUDIO_SETTINGS.uiClicksEnabled,
  };
}

export function effectiveMusicMultiplier(settings: AudioSettings): number {
  if (settings.muted || !settings.musicEnabled) return 0;
  return clamp01(settings.masterVolume, 1) * clamp01(settings.musicVolume, 0.8);
}

export function effectiveSfxMultiplier(settings: AudioSettings, isUiClick = false): number {
  if (settings.muted || !settings.sfxEnabled) return 0;
  if (isUiClick && !settings.uiClicksEnabled) return 0;
  return clamp01(settings.masterVolume, 1) * clamp01(settings.sfxVolume, 0.9);
}

/**
 * Voice lines follow the master mute + SFX enable switch (their channel
 * gate), then scale by master × the dedicated voice volume — adjusting
 * the SFX slider alone does not change voice loudness.
 */
export function effectiveVoiceMultiplier(settings: AudioSettings): number {
  if (settings.muted || !settings.sfxEnabled) return 0;
  return clamp01(settings.masterVolume, 1) * clamp01(settings.voiceVolume, 1);
}
