import { describe, expect, it } from 'vitest';
import {
  DEFAULT_GRAPHICS_SETTINGS,
  GRAPHICS_PRESETS,
  MAX_DEGRADE_LEVEL,
  ambientParticleDensity,
  applyGraphicsPreset,
  detectMatchingPreset,
  isUntouchedDefaultGraphics,
  menuAmbientParticlesMode,
  migrateGraphicsForDevice,
  nextDegradeLevel,
  patchGraphicsSettings,
  sanitizeGraphicsSettings,
  withCrispHeroResolution,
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

  it('caps the canvas loop: 30 on Low, 60 everywhere else', () => {
    expect(GRAPHICS_PRESETS.low.frameCap).toBe(30);
    for (const id of ['medium', 'mobile', 'high', 'ultra'] as const) {
      expect(GRAPHICS_PRESETS[id].frameCap).toBe(60);
    }
    // A 30fps pick on High is a deliberate custom profile, not a silent preset.
    const capped = patchGraphicsSettings(DEFAULT_GRAPHICS_SETTINGS, { frameCap: 30 });
    expect(capped.frameCap).toBe(30);
    expect(capped.preset).toBe('custom');
    expect(patchGraphicsSettings(capped, { frameCap: 60 }).preset).toBe('high');
    // Garbage in the save never produces an uncapped or fractional loop.
    expect(sanitizeGraphicsSettings({ frameCap: 144 }).frameCap).toBe(60);
    expect(sanitizeGraphicsSettings({ frameCap: 0 }).frameCap).toBe(60);
    expect(sanitizeGraphicsSettings({ frameCap: 'fast' }).frameCap).toBe(60);
    expect(sanitizeGraphicsSettings({ frameCap: 30 }).frameCap).toBe(30);
  });

  it('keeps Hero Sprite Quality as a separate dial: crisp by default, preset-independent, sanitized', () => {
    // Low uses the flicker-free weak-GPU floor (balanced hero, 0.75x, DPR 1.0);
    // every other preset defaults to crisp. Users can still opt in to Crisp on Low.
    expect(GRAPHICS_PRESETS.low.heroSpriteQuality).toBe('balanced');
    expect(GRAPHICS_PRESETS.low.renderScale).toBe(0.75);
    expect(GRAPHICS_PRESETS.low.dprCap).toBe(1.0);
    for (const id of ['medium', 'mobile', 'high', 'ultra'] as const) {
      expect(GRAPHICS_PRESETS[id].heroSpriteQuality).toBe('crisp');
    }
    // Battle renderer is an independent dial defaulting to 'auto'.
    expect(applyGraphicsPreset('ultra', undefined, undefined, undefined, 'pixi').battleRenderer).toBe('pixi');
    expect(patchGraphicsSettings(applyGraphicsPreset('low'), { battleRenderer: 'pixi' }).preset).toBe('low');
    expect(sanitizeGraphicsSettings({ battleRenderer: 'invalid' }).battleRenderer).toBe('auto');
    // The cinematic grade likewise seeds OFF on Low (a full-screen CSS
    // filter pass per repaint); every other preset keeps the default-ON grade.
    expect(GRAPHICS_PRESETS.low.cinematicGrade).toBe(false);
    for (const id of ['medium', 'mobile', 'high', 'ultra'] as const) {
      expect(GRAPHICS_PRESETS[id].cinematicGrade).toBe(true);
    }
    // Changing only the hero dial does not flip the preset to Custom...
    const lowPerformance = patchGraphicsSettings(applyGraphicsPreset('low'), { heroSpriteQuality: 'performance' });
    expect(lowPerformance.heroSpriteQuality).toBe('performance');
    expect(lowPerformance.preset).toBe('low');
    // ...and switching presets with the keep-flag preserves the dial.
    expect(applyGraphicsPreset('ultra', undefined, 'performance').heroSpriteQuality).toBe('performance');
    expect(applyGraphicsPreset('low', true, 'balanced').heroSpriteQuality).toBe('balanced');
    // Old saves without the field (or with garbage) sanitize to crisp.
    expect(sanitizeGraphicsSettings({}).heroSpriteQuality).toBe('crisp');
    expect(sanitizeGraphicsSettings({ heroSpriteQuality: 'ultra-hd' }).heroSpriteQuality).toBe('crisp');
    expect(sanitizeGraphicsSettings({ heroSpriteQuality: 'balanced' }).heroSpriteQuality).toBe('balanced');
    // Device migrations preserve a deliberate hero pick.
    const deliberate = patchGraphicsSettings(applyGraphicsPreset('mobile'), { heroSpriteQuality: 'performance' });
    expect(migrateGraphicsForDevice(deliberate, 'low').heroSpriteQuality).toBe('performance');
  });

  it('Crisp hero lifts the DPR/renderScale caps through degrade 4; only the level-5 hard floor overrides it', () => {
    // Low now SEEDS balanced; set the hero dial crisp explicitly (what a
    // player who picked Crisp on the Low preset would carry).
    const low = patchGraphicsSettings(applyGraphicsPreset('low'), { heroSpriteQuality: 'crisp' }); // dprCap 1.5, renderScale 1.0 (new Low floor)
    const lifted = withCrispHeroResolution(low, 0);
    expect(lifted.dprCap).toBeGreaterThanOrEqual(3);
    expect(lifted.renderScale).toBe(1);
    // Mild degrade still sees the lifted caps (the runtime scales them).
    expect(withCrispHeroResolution(low, 3).dprCap).toBeGreaterThanOrEqual(3);
    // Degrade 4 (engages within a few slow frames in borderline fights) keeps
    // the lift — the runtime still scales renderScale x0.65 there — so Crisp
    // does not vanish mid-gameplay.
    expect(withCrispHeroResolution(low, 4).dprCap).toBeGreaterThanOrEqual(3);
    expect(withCrispHeroResolution(low, 4).renderScale).toBe(1);
    // Emergency hard floor wins over Crisp: settings pass through untouched.
    expect(withCrispHeroResolution(low, 5)).toEqual(low);
    // ...except on desktop, where the runtime passes preserveCrispAtHardFloor
    // so a busy wave can never strip the hero's sharpness at the hard floor.
    expect(withCrispHeroResolution(low, 5, true).dprCap).toBeGreaterThanOrEqual(3);
    expect(withCrispHeroResolution(low, 5, true).renderScale).toBe(1);
    // Low-tier devices take the BOUNDED lift (the runtime passes 'bounded'
    // for them): DPR floors at 1.5 / renderScale at 1.0 — enough backing
    // to stop the ~2.5x browser upscale blur — without the native-DPR
    // blow-up (~9x pixels) that sent the governor into resize pops.
    // An old saved Low (0.75x / DPR 1.0) lifts exactly to that floor.
    const oldSavedLow = patchGraphicsSettings(applyGraphicsPreset('low'), {
      heroSpriteQuality: 'crisp',
      dprCap: 1.0,
      renderScale: 0.75,
    });
    const bounded = withCrispHeroResolution(oldSavedLow, 0, false, 'bounded');
    expect(bounded.dprCap).toBe(1.5);
    expect(bounded.renderScale).toBe(1);
    // Bounded still yields at the emergency hard floor, like the full lift.
    expect(withCrispHeroResolution(oldSavedLow, 5, false, 'bounded')).toEqual(oldSavedLow);
    // ...and a higher user DPR is preserved, never lowered to the floor cap.
    const boundedHigh = withCrispHeroResolution(patchGraphicsSettings(oldSavedLow, { dprCap: 2.0 }), 0, false, 'bounded');
    expect(boundedHigh.dprCap).toBe(2.0);
    // Refusing the lift outright (allowLift=false) still passes settings
    // through untouched at every degrade level.
    expect(withCrispHeroResolution(low, 0, false, false)).toEqual(low);
    expect(withCrispHeroResolution(low, 4, false, false)).toEqual(low);
    // Ultra no longer stacks a 2.0 DPR cap under its 1.25 render scale.
    expect(GRAPHICS_PRESETS.ultra.dprCap).toBe(1.5);
    expect(GRAPHICS_PRESETS.ultra.renderScale).toBe(1.25);
    // Balanced / Performance never lift caps.
    const balanced = patchGraphicsSettings(low, { heroSpriteQuality: 'balanced' });
    expect(withCrispHeroResolution(balanced, 0)).toEqual(balanced);
    const performance = patchGraphicsSettings(low, { heroSpriteQuality: 'performance' });
    expect(withCrispHeroResolution(performance, 0)).toEqual(performance);
    // Higher user settings are preserved, never lowered.
    const ultra = withCrispHeroResolution(applyGraphicsPreset('ultra'), 0);
    expect(ultra.dprCap).toBeGreaterThanOrEqual(3);
    expect(ultra.renderScale).toBe(1.25);
  });

  it('maps ambient particle modes to density multipliers', () => {
    expect(ambientParticleDensity('off')).toBe(0);
    expect(ambientParticleDensity('low')).toBe(0.45);
    expect(ambientParticleDensity('full')).toBe(1);
  });
});

describe('device default migration & adaptive governor', () => {
  it('recognizes only the untouched high default (showFps excluded)', () => {
    expect(isUntouchedDefaultGraphics(DEFAULT_GRAPHICS_SETTINGS)).toBe(true);
    expect(isUntouchedDefaultGraphics({ ...DEFAULT_GRAPHICS_SETTINGS, showFps: true })).toBe(true);
    expect(isUntouchedDefaultGraphics(applyGraphicsPreset('medium'))).toBe(false);
    expect(isUntouchedDefaultGraphics(patchGraphicsSettings(DEFAULT_GRAPHICS_SETTINGS, { glowEnabled: false }))).toBe(false);
  });

  it('migrates untouched defaults to the recommended preset, preserving showFps', () => {
    const migrated = migrateGraphicsForDevice(DEFAULT_GRAPHICS_SETTINGS, 'medium');
    expect(migrated.preset).toBe('medium');
    expect(migrated.glowEnabled).toBe(false);
    const withFps = migrateGraphicsForDevice({ ...DEFAULT_GRAPHICS_SETTINGS, showFps: true }, 'low');
    expect(withFps.preset).toBe('low');
    expect(withFps.showFps).toBe(true);
  });

  it('never migrates customized settings or when high is the recommendation', () => {
    const custom = patchGraphicsSettings(DEFAULT_GRAPHICS_SETTINGS, { renderScale: 1.1 });
    expect(migrateGraphicsForDevice(custom, 'low')).toBe(custom);
    expect(migrateGraphicsForDevice(DEFAULT_GRAPHICS_SETTINGS, 'high')).toBe(DEFAULT_GRAPHICS_SETTINGS);
  });

  it('wave 2: auto-medium saves adopt the dedicated Mobile preset', () => {
    const mobile = applyGraphicsPreset('mobile');
    expect(mobile.preset).toBe('mobile');
    expect(mobile.dprCap).toBe(1.5);
    expect(mobile.renderScale).toBe(1.0);
    expect(mobile.glowEnabled).toBe(false); // sharp without the CPU-rasterized effects
    expect(detectMatchingPreset(GRAPHICS_PRESETS.mobile)).toBe('mobile');
    const migrated = migrateGraphicsForDevice(applyGraphicsPreset('medium'), 'mobile');
    expect(migrated.preset).toBe('mobile');
    // Desktop recommendation leaves a deliberate Medium untouched...
    const medium = applyGraphicsPreset('medium');
    expect(migrateGraphicsForDevice(medium, 'high')).toBe(medium);
    // ...and a deliberate 'high' (wave-1 marker present) is never re-migrated.
    expect(migrateGraphicsForDevice(DEFAULT_GRAPHICS_SETTINGS, 'mobile', true)).toBe(DEFAULT_GRAPHICS_SETTINGS);
  });

  it('wave 3: reclassified-low devices move auto mobile/medium saves to low', () => {
    // e.g. Mali-G57 phones reclassified medium -> low after a ~9fps report.
    expect(migrateGraphicsForDevice(applyGraphicsPreset('mobile'), 'low').preset).toBe('low');
    expect(migrateGraphicsForDevice(applyGraphicsPreset('medium'), 'low').preset).toBe('low');
    // A deliberate FPS-counter toggle survives the rescue.
    expect(migrateGraphicsForDevice(applyGraphicsPreset('mobile', true), 'low').showFps).toBe(true);
    // Deliberate high/ultra picks are never touched by wave 3. (Deliberate
    // High is represented with the wave-1 marker set, as save.ts passes it;
    // a pristine untouched High default legitimately migrates via wave 1.)
    expect(migrateGraphicsForDevice(applyGraphicsPreset('high'), 'low', true).preset).toBe('high');
    expect(migrateGraphicsForDevice(applyGraphicsPreset('ultra'), 'low').preset).toBe('ultra');
    // Already-low saves stay put.
    expect(migrateGraphicsForDevice(applyGraphicsPreset('low'), 'low').preset).toBe('low');
  });

  it('degrades on sustained slow frames, recovers resolution after ~10s of 60fps, caps at max', () => {
    // Desktop waits out a ~3s burst (180 frames) before stepping down, so a
    // brief skill/GC spike can never cascade into a mid-stage downgrade.
    expect(nextDegradeLevel(0, 33, 181)).toBe(1);
    expect(nextDegradeLevel(0, 33, 180)).toBe(0);
    expect(nextDegradeLevel(0, 33, 100)).toBe(0);
    expect(nextDegradeLevel(1, 26, 500)).toBe(1);
    // Resolution/ambient recover after long healthy stretches...
    expect(nextDegradeLevel(3, 16.7, 601)).toBe(2);
    expect(nextDegradeLevel(2, 16.7, 1000)).toBe(1);
    expect(nextDegradeLevel(2, 16.7, 600)).toBe(2);
    // ...including level 1: glow re-enables after the full healthy window
    // instead of staying off for the rest of the stage.
    expect(nextDegradeLevel(1, 16.7, 601)).toBe(0);
    expect(nextDegradeLevel(1, 16.7, 600)).toBe(1);
    expect(nextDegradeLevel(1, 16.7, 5000)).toBe(0);
    // Level 4 is the resolution floor: a 20fps phone steps all the way down and
    // then stays there instead of overflowing the ceiling.
    expect(MAX_DEGRADE_LEVEL).toBe(5);
    expect(nextDegradeLevel(3, 33, 500)).toBe(4);
    expect(nextDegradeLevel(4, 16.7, 5000)).toBe(3);
    expect(nextDegradeLevel(MAX_DEGRADE_LEVEL, 40, 500)).toBe(MAX_DEGRADE_LEVEL);
  });

  it('reads a 30fps budget as healthy instead of degrading into it', () => {
    const cap30 = 1000 / 30;
    // A steady 33ms frame IS the cap — no degrade, and recovery still works.
    expect(nextDegradeLevel(0, cap30, 1000, cap30)).toBe(0);
    expect(nextDegradeLevel(3, cap30, 700, cap30)).toBe(2);
    // Real overrun past the 30fps budget still steps down.
    expect(nextDegradeLevel(0, 60, 200, cap30)).toBe(1);
    // And the default argument keeps the historical 60fps thresholds.
    expect(nextDegradeLevel(0, 26.1, 181, 1000 / 60)).toBe(1);
    expect(nextDegradeLevel(0, 26.1, 180, 1000 / 60)).toBe(0);
    expect(nextDegradeLevel(0, 25.9, 1000, 1000 / 60)).toBe(0);
  });

  it('mobile emergency floor: a collapsed loop jumps straight to max degrade', () => {
    const cap60Frame = 1000 / 60;
    // EMA ≥44ms sustained (the runtime clamps samples at 50ms, so a loop
    // collapsed to ~9fps saturates its EMA just under 50) → straight to level 4.
    expect(nextDegradeLevel(0, 44, 13, cap60Frame, true)).toBe(4);
    expect(nextDegradeLevel(1, 49, 100, cap60Frame, true)).toBe(4);
    // Still collapsed 30+ frames AFTER level 4 → level 5 hard floor, then stays.
    expect(nextDegradeLevel(4, 44, 30, cap60Frame, true)).toBe(4);
    expect(nextDegradeLevel(4, 44, 31, cap60Frame, true)).toBe(MAX_DEGRADE_LEVEL);
    expect(nextDegradeLevel(MAX_DEGRADE_LEVEL, 44, 13, cap60Frame, true)).toBe(MAX_DEGRADE_LEVEL);
    // Not before the EMA could have proven the collapse...
    expect(nextDegradeLevel(0, 44, 12, cap60Frame, true)).toBe(0);
    // ...not at merely-bad frame times (normal +1 step still needs 45 frames)...
    expect(nextDegradeLevel(0, 40, 13, cap60Frame, true)).toBe(0);
    expect(nextDegradeLevel(0, 40, 46, cap60Frame, true)).toBe(1);
    // ...and never on desktop, whatever the frame time (desktop still needs
    // its 180-frame sustained stretch for even a single step).
    expect(nextDegradeLevel(0, 49, 100, cap60Frame, false)).toBe(0);
    expect(nextDegradeLevel(0, 49, 200, cap60Frame, false)).toBe(1);
    // Recovery from the floor is still gradual (one level per healthy stretch),
    // but mobile now waits out 1200 healthy frames per step: a borderline phone
    // must not pop resolution/glow back every quiet wave (visible flicker).
    expect(nextDegradeLevel(MAX_DEGRADE_LEVEL, 16.7, 301, cap60Frame, true)).toBe(MAX_DEGRADE_LEVEL);
    expect(nextDegradeLevel(MAX_DEGRADE_LEVEL, 16.7, 1200, cap60Frame, true)).toBe(MAX_DEGRADE_LEVEL);
    expect(nextDegradeLevel(MAX_DEGRADE_LEVEL, 16.7, 1201, cap60Frame, true)).toBe(4);
  });

  it('degrade threshold stays reachable at a 30fps cap under the 50ms EMA clamp', () => {
    const cap30Frame = 1000 / 30;
    // Budget + 9.4ms ≈ 42.7ms: a ~23fps loop degrades after the desktop
    // 180-frame stretch; a steady 33ms cap does not.
    expect(nextDegradeLevel(0, 43, 181, cap30Frame)).toBe(1);
    expect(nextDegradeLevel(0, 43, 100, cap30Frame)).toBe(0);
    expect(nextDegradeLevel(0, 42, 1000, cap30Frame)).toBe(0);
  });
});

describe('menuAmbientParticlesMode', () => {
  it('keeps menus alive on devices that start on the stock Low preset', () => {
    const low = applyGraphicsPreset('low');
    // Weak device: the Medium-density layer instead of the battle 'off'.
    expect(menuAmbientParticlesMode(low, 'low')).toBe('low');
    // Supported device that merely runs the Low battle preset: full menus.
    expect(menuAmbientParticlesMode(low, 'mobile')).toBe('full');
  });

  it('lifts stock medium/mobile menus to full only where supported', () => {
    expect(menuAmbientParticlesMode(applyGraphicsPreset('medium'), 'mobile')).toBe('full');
    expect(menuAmbientParticlesMode(applyGraphicsPreset('mobile'), 'mobile')).toBe('full');
    expect(menuAmbientParticlesMode(applyGraphicsPreset('medium'), 'low')).toBe('low');
  });

  it('never downgrades a stock full dial', () => {
    expect(menuAmbientParticlesMode(applyGraphicsPreset('high'), 'low')).toBe('full');
    expect(menuAmbientParticlesMode(applyGraphicsPreset('ultra'), 'low')).toBe('full');
  });

  it('respects hand-tuned custom dials verbatim', () => {
    const dialOff = patchGraphicsSettings(applyGraphicsPreset('high'), { ambientParticles: 'off' });
    expect(detectMatchingPreset(dialOff)).toBe('custom');
    expect(menuAmbientParticlesMode(dialOff, 'high')).toBe('off');

    const dialLow = patchGraphicsSettings(applyGraphicsPreset('high'), { ambientParticles: 'low' });
    expect(menuAmbientParticlesMode(dialLow, 'high')).toBe('low');
  });
});
