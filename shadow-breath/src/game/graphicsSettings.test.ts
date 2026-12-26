import { describe, expect, it } from 'vitest';
import {
  DEFAULT_GRAPHICS_SETTINGS,
  GRAPHICS_PRESETS,
  ambientParticleDensity,
  applyGraphicsPreset,
  detectMatchingPreset,
  patchGraphicsSettings,
  sanitizeGraphicsSettings,
} from './graphicsSettings';

describe('graphicsSettings', () => {
  it('defaults to the High preset', () => {
    expect(DEFAULT_GRAPHICS_SETTINGS.preset).toBe('high');
    expect(DEFAULT_GRAPHICS_SETTINGS.glowEnabled).toBe(true);
    expect(DEFAULT_GRAPHICS_SETTINGS.ambientParticles).toBe('full');
    expect(DEFAULT_GRAPHICS_SETTINGS.renderScale).toBe(1.0);
  });

  it('applies named presets cleanly and optionally preserves showFps', () => {
    const low = applyGraphicsPreset('low', true);
    expect(low.preset).toBe('low');
    expect(low.glowEnabled).toBe(false);
    expect(low.ambientParticles).toBe('off');
    expect(low.combatVfx).toBe('low');
    expect(low.showFps).toBe(true);
    expect(detectMatchingPreset(low)).toBe('low');
  });

  it('switches preset to custom when an individual control diverges, and snaps back when matched', () => {
    const tweaked = patchGraphicsSettings(DEFAULT_GRAPHICS_SETTINGS, { glowEnabled: false });
    expect(tweaked.preset).toBe('custom');
    expect(tweaked.glowEnabled).toBe(false);

    const backToHigh = patchGraphicsSettings(tweaked, { glowEnabled: true });
    expect(backToHigh.preset).toBe('high');
  });

  it('ignores showFps when matching named presets', () => {
    const withFps = patchGraphicsSettings(applyGraphicsPreset('ultra'), { showFps: true });
    expect(withFps.preset).toBe('ultra');
    expect(withFps.showFps).toBe(true);
  });

  it('sanitizes corrupted or out-of-range save values safely', () => {
    const cleaned = sanitizeGraphicsSettings({
      renderScale: 99,
      dprCap: 0.1,
      ambientParticles: 'extreme',
      glowEnabled: 'yes',
      shakeIntensity: -5,
      combatVfx: 'mega',
      damageNumbers: 42,
      showFps: true,
    });

    expect(cleaned.renderScale).toBe(1.25);
    expect(cleaned.dprCap).toBe(1.0);
    expect(cleaned.ambientParticles).toBe(GRAPHICS_PRESETS.high.ambientParticles);
    expect(cleaned.glowEnabled).toBe(true);
    expect(cleaned.shakeIntensity).toBe(0);
    expect(cleaned.combatVfx).toBe('full');
    expect(cleaned.damageNumbers).toBe(true);
    expect(cleaned.showFps).toBe(true);
    expect(cleaned.preset).toBe('custom');
  });

  it('maps ambient particle modes to density multipliers', () => {
    expect(ambientParticleDensity('off')).toBe(0);
    expect(ambientParticleDensity('low')).toBe(0.45);
    expect(ambientParticleDensity('full')).toBe(1);
  });
});
