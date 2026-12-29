export type GraphicsPresetId = 'low' | 'medium' | 'mobile' | 'high' | 'ultra';
export type GraphicsPreset = GraphicsPresetId | 'custom';
export type AmbientParticlesMode = 'off' | 'low' | 'full';
export type CombatVfxMode = 'low' | 'full';
/** Canvas loop cap. Two vsync divisors only: every display rate lands on one
 *  cleanly (60Hz→60, 120Hz→60, 90Hz→60 average), and 30 is the battery dial. */
export type FrameCap = 60 | 30;

export interface GraphicsSettings {
  preset: GraphicsPreset;
  /** Render resolution multiplier applied on top of canvas CSS size (0.65 .. 1.25). */
  renderScale: number;
  /** Maximum devicePixelRatio cap (1.0 .. 2.0). */
  dprCap: number;
  ambientParticles: AmbientParticlesMode;
  glowEnabled: boolean;
  /** Camera screen-shake multiplier (0 .. 1). */
  shakeIntensity: number;
  combatVfx: CombatVfxMode;
  damageNumbers: boolean;
  showFps: boolean;
  /** Upper bound on canvas repaints per second. Uncapped, a 90/120Hz phone
   *  renders 90–120 full-canvas frames a second — double the heat and battery
   *  for no visual gain over 60. */
  frameCap: FrameCap;
}

export const GRAPHICS_PRESET_ORDER: readonly GraphicsPresetId[] = ['low', 'medium', 'mobile', 'high', 'ultra'];

export const GRAPHICS_PRESETS: Readonly<Record<GraphicsPresetId, Omit<GraphicsSettings, 'preset'>>> = {
  low: {
    renderScale: 0.75,
    dprCap: 1.0,
    ambientParticles: 'off',
    glowEnabled: false,
    shakeIntensity: 0.5,
    combatVfx: 'low',
    damageNumbers: true,
    showFps: false,
    frameCap: 30,
  },
  medium: {
    renderScale: 0.9,
    dprCap: 1.25,
    ambientParticles: 'low',
    glowEnabled: false,
    shakeIntensity: 0.75,
    combatVfx: 'full',
    damageNumbers: true,
    showFps: false,
    frameCap: 60,
  },
  // Dedicated touch preset: a 1.5x backing store with the CPU-rasterized
  // effects off — shadow blur + ctx.filter are what cost framerate on phones,
  // not resolution itself. On a DPR-3 phone a 2.0 cap meant a 4x backing store
  // (fill cost scales with the square), and at 1.5 the art is still 1.5x
  // supersampled against its display size, which is indistinguishable in
  // motion. The adaptive governor still guards weaker devices (and weak
  // hardware gets 'low' below instead).
  mobile: {
    renderScale: 1.0,
    dprCap: 1.5,
    ambientParticles: 'low',
    glowEnabled: false,
    shakeIntensity: 0.75,
    combatVfx: 'full',
    damageNumbers: true,
    showFps: false,
    frameCap: 60,
  },
  high: {
    renderScale: 1.0,
    dprCap: 1.5,
    ambientParticles: 'full',
    glowEnabled: true,
    shakeIntensity: 1.0,
    combatVfx: 'full',
    damageNumbers: true,
    showFps: false,
    frameCap: 60,
  },
  ultra: {
    renderScale: 1.25,
    dprCap: 2.0,
    ambientParticles: 'full',
    glowEnabled: true,
    shakeIntensity: 1.0,
    combatVfx: 'full',
    damageNumbers: true,
    showFps: false,
    frameCap: 60,
  },
};

export const DEFAULT_GRAPHICS_SETTINGS: GraphicsSettings = {
  preset: 'high',
  ...GRAPHICS_PRESETS.high,
};

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function roundStep(value: number, step = 0.05): number {
  return Math.round(value / step) * step;
}

/**
 * Recommends a first-time default preset based on device capability.
 * Capable touch devices get the dedicated 'mobile' preset (sharp 2x canvas,
 * glow off), constrained ones 'low', desktop browsers 'high'.
 */
export function detectRecommendedGraphicsPreset(): GraphicsPresetId {
  if (typeof window === 'undefined') return 'high';
  const isTouch =
    (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0) ||
    (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches);
  if (!isTouch) return 'high';

  const nav = navigator as Navigator & { deviceMemory?: number };
  const cores = typeof nav.hardwareConcurrency === 'number' ? nav.hardwareConcurrency : 4;
  const mem = typeof nav.deviceMemory === 'number' ? nav.deviceMemory : 4;
  if (cores <= 4 || mem <= 3) return 'low';
  return 'mobile';
}

export function applyGraphicsPreset(preset: GraphicsPresetId, keepShowFps?: boolean): GraphicsSettings {
  const base = GRAPHICS_PRESETS[preset];
  return {
    preset,
    ...base,
    ...(keepShowFps !== undefined ? { showFps: keepShowFps } : {}),
  };
}

/** Match a concrete settings object back to one of the 4 named presets (ignoring showFps). */
export function detectMatchingPreset(settings: Omit<GraphicsSettings, 'preset'>): GraphicsPreset {
  for (const id of GRAPHICS_PRESET_ORDER) {
    const p = GRAPHICS_PRESETS[id];
    if (
      Math.abs(settings.renderScale - p.renderScale) < 0.011 &&
      Math.abs(settings.dprCap - p.dprCap) < 0.05 &&
      settings.ambientParticles === p.ambientParticles &&
      settings.glowEnabled === p.glowEnabled &&
      Math.abs(settings.shakeIntensity - p.shakeIntensity) < 0.011 &&
      settings.combatVfx === p.combatVfx &&
      settings.damageNumbers === p.damageNumbers &&
      settings.frameCap === p.frameCap
    ) {
      return id;
    }
  }
  return 'custom';
}

/** Applies a partial patch and recomputes the active preset tag automatically. */
export function patchGraphicsSettings(
  current: GraphicsSettings,
  patch: Partial<Omit<GraphicsSettings, 'preset'>>,
): GraphicsSettings {
  const merged = {
    renderScale: clamp(roundStep(patch.renderScale ?? current.renderScale, 0.05), 0.65, 1.25),
    dprCap: clamp(roundStep(patch.dprCap ?? current.dprCap, 0.25), 1.0, 2.0),
    ambientParticles: patch.ambientParticles ?? current.ambientParticles,
    glowEnabled: patch.glowEnabled ?? current.glowEnabled,
    shakeIntensity: clamp(roundStep(patch.shakeIntensity ?? current.shakeIntensity, 0.05), 0, 1),
    combatVfx: patch.combatVfx ?? current.combatVfx,
    damageNumbers: patch.damageNumbers ?? current.damageNumbers,
    showFps: patch.showFps ?? current.showFps,
    frameCap: patch.frameCap === 30 ? 30 : patch.frameCap === 60 ? 60 : current.frameCap,
  };
  return {
    ...merged,
    preset: detectMatchingPreset(merged),
  };
}

export function sanitizeGraphicsSettings(
  raw: unknown,
  useRecommendedOnMissing = false,
): GraphicsSettings {
  if (!raw || typeof raw !== 'object') {
    const preset = useRecommendedOnMissing ? detectRecommendedGraphicsPreset() : 'high';
    return applyGraphicsPreset(preset);
  }
  const input = raw as Partial<GraphicsSettings>;
  const fallback = GRAPHICS_PRESETS.high;
  const ambientParticles: AmbientParticlesMode =
    input.ambientParticles === 'off' || input.ambientParticles === 'low' || input.ambientParticles === 'full'
      ? input.ambientParticles
      : fallback.ambientParticles;
  const combatVfx: CombatVfxMode =
    input.combatVfx === 'low' || input.combatVfx === 'full' ? input.combatVfx : fallback.combatVfx;
  const renderScale =
    typeof input.renderScale === 'number' && Number.isFinite(input.renderScale)
      ? clamp(roundStep(input.renderScale, 0.05), 0.65, 1.25)
      : fallback.renderScale;
  const dprCap =
    typeof input.dprCap === 'number' && Number.isFinite(input.dprCap)
      ? clamp(roundStep(input.dprCap, 0.25), 1.0, 2.0)
      : fallback.dprCap;
  const shakeIntensity =
    typeof input.shakeIntensity === 'number' && Number.isFinite(input.shakeIntensity)
      ? clamp(roundStep(input.shakeIntensity, 0.05), 0, 1)
      : fallback.shakeIntensity;

  const merged = {
    renderScale,
    dprCap,
    ambientParticles,
    glowEnabled: typeof input.glowEnabled === 'boolean' ? input.glowEnabled : fallback.glowEnabled,
    shakeIntensity,
    combatVfx,
    damageNumbers: typeof input.damageNumbers === 'boolean' ? input.damageNumbers : fallback.damageNumbers,
    showFps: typeof input.showFps === 'boolean' ? input.showFps : fallback.showFps,
    frameCap: input.frameCap === 30 ? 30 : input.frameCap === 60 ? 60 : fallback.frameCap,
  };

  return {
    ...merged,
    preset: detectMatchingPreset(merged),
  };
}

/** True when a settings object matches the historical desktop-first default
 *  on every field except showFps — i.e. the player has never touched graphics
 *  settings, so a phone is still rendering at desktop 'high' quality. */
export function isUntouchedDefaultGraphics(settings: GraphicsSettings): boolean {
  const d = DEFAULT_GRAPHICS_SETTINGS;
  return (
    settings.renderScale === d.renderScale &&
    settings.dprCap === d.dprCap &&
    settings.ambientParticles === d.ambientParticles &&
    settings.glowEnabled === d.glowEnabled &&
    settings.shakeIntensity === d.shakeIntensity &&
    settings.combatVfx === d.combatVfx &&
    settings.damageNumbers === d.damageNumbers &&
    settings.frameCap === d.frameCap
  );
}

/** One-shot default migration for phones/tablets still carrying the untouched
 *  'high' default — or an auto-assigned 'medium' from before the Mobile
 *  preset existed — adopts the device-recommended preset (preserving an
 *  enabled FPS counter). Callers persist wave markers so deliberate picks
 *  are never overridden again. Returns the SAME object when nothing applies. */
export function migrateGraphicsForDevice(
  settings: GraphicsSettings,
  recommended: GraphicsPresetId,
  alreadyMigratedDefault = false,
): GraphicsSettings {
  if (recommended === 'high') return settings;
  // Wave 1: untouched desktop 'high' default → device recommendation.
  // Skipped once the wave-1 marker exists: a 'high' picked deliberately
  // after migration must stick.
  if (!alreadyMigratedDefault && isUntouchedDefaultGraphics(settings)) {
    return applyGraphicsPreset(recommended, settings.showFps);
  }
  // Wave 2: saves auto-defaulted to 'medium' before the dedicated Mobile
  // preset existed adopt it — same cost profile (glow off), sharper canvas.
  if (recommended === 'mobile' && detectMatchingPreset(settings) === 'medium') {
    return applyGraphicsPreset('mobile', settings.showFps);
  }
  return settings;
}

/** Adaptive-quality governor ceiling. Levels: 0 = player settings →
 *  1 = glow off (kills the canvas shadow-blur pass + ctx.filter) →
 *  2 = + renderScale ×0.8 → 3 = + ambient particles off →
 *  4 = + renderScale ×0.65 (last resort: painting fewer pixels is the only dial
 *  that helps when a device is fill-rate bound, which is what a hard 20fps
 *  canvas almost always is). */
export const MAX_DEGRADE_LEVEL = 4;

/** Governor step: degrade one level when the smoothed frame time has stayed
 *  above ~26ms (≈38fps) for 90+ frames. Resolution/ambient levels RECOVER one
 *  step after ~10s of solid 60fps (ema < 17.5ms) so a calm stretch turns sharp
 *  again — but glow (level 1) never re-enables mid-stage: it is the expensive
 *  effect that caused the drop, and toggling it would hitch every recovery.
 *  The runtime resets to level 0 on stage/settings change. */
export function nextDegradeLevel(
  level: number,
  emaFrameMs: number,
  framesSinceAdjust: number,
  /** Frame budget the loop is actually targeting (1000 / frameCap). At the
   *  default 60 this keeps the historical 26ms / 17.5ms thresholds; at a 30fps
   *  cap a healthy 33ms frame must not read as "the device is struggling". */
  targetFrameMs = 1000 / 60,
): number {
  if (emaFrameMs > targetFrameMs * 1.56 && framesSinceAdjust > 90) return Math.min(MAX_DEGRADE_LEVEL, level + 1);
  if (level > 1 && emaFrameMs < targetFrameMs * 1.05 && framesSinceAdjust > 600) return level - 1;
  return level;
}

export function ambientParticleDensity(mode: AmbientParticlesMode): number {
  if (mode === 'off') return 0;
  if (mode === 'low') return 0.45;
  return 1;
}
