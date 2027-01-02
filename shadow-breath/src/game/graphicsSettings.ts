import { detectMobilePerfProfile } from './mobilePerf';

export type GraphicsPresetId = 'low' | 'medium' | 'mobile' | 'high' | 'ultra';
export type GraphicsPreset = GraphicsPresetId | 'custom';
export type AmbientParticlesMode = 'off' | 'low' | 'full';
export type CombatVfxMode = 'low' | 'full';
/** Hero-sprite quality, deliberately SEPARATE from the scene preset and the
 *  adaptive governor: the hero is the one sprite the player always looks at,
 *  so its filter/art resolution gets its own dial that preset switches and
 *  degrade levels never overwrite (only the player changing it, or Reset).
 *  - 'crisp': high-quality image smoothing + full-resolution hero/state
 *    atlas art even on phones/Low (full sheet self-heals in on first use;
 *    the mobile variant draws until it lands). Crisp ALSO lifts the
 *    effective DPR cap / renderScale floor (withCrispHeroResolution) —
 *    on a high-DPR phone screen the backing store is otherwise upscaled
 *    so far that the sharper hero art is invisible. The emergency
 *    governor's hard floor (degrade >= 5) overrides Crisp again: shot FPS beats
 *    sharpness. (Level 4 keeps Crisp, at the governor's x0.65 renderScale —
 *    yielding at 4 made Crisp vanish in ordinary fights, since level 4
 *    engages within a few slow frames on low-tier phones.)
 *  - 'balanced': high-quality smoothing with the device-default art variant
 *    (mobile half-res sheets on phones, full sheets elsewhere).
 *  - 'performance': low-quality smoothing (the pre-crisp-hero behaviour) —
 *    an escape hatch for the heaviest fights on the weakest GPUs. */
export type HeroSpriteQuality = 'crisp' | 'balanced' | 'performance';
/** Canvas loop cap. Two vsync divisors only: every display rate lands on one
 *  cleanly (60Hz→60, 120Hz→60, 90Hz→60 average), and 30 is the battery dial. */
export type FrameCap = 60 | 30;
/** Battle renderer selection, independent from presets:
 *  - 'auto': picks the recommended stable renderer (Canvas 2D until PixiJS parity completes, then PixiJS on capable devices).
 *  - 'pixi': opt in to the GPU-batched WebGL PixiJS renderer for razor-sharp sprites and 0-hitch frames (auto-falls back to Canvas 2D if WebGL fails).
 *  - 'canvas': always use the classic Canvas 2D renderer. */
export type BattleRendererMode = 'auto' | 'pixi' | 'canvas';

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
  /** Independent hero-sprite dial (see HeroSpriteQuality). Ignored by preset
   *  matching, like showFps, so picking Low + Crisp hero stays 'Low'. */
  heroSpriteQuality: HeroSpriteQuality;
  damageNumbers: boolean;
  showFps: boolean;
  /** Moonlit cinematic color grade over battles (CSS filter + split-tone
   *  overlay on the canvas shell, gated by the `#app.cine-grade` class).
   *  Independent dial like heroSpriteQuality: ignored by preset matching,
   *  preserved across preset switches, default ON — saves without the field
   *  sanitize to true. */
  cinematicGrade: boolean;
  /** Upper bound on canvas repaints per second. Uncapped, a 90/120Hz phone
   *  renders 90–120 full-canvas frames a second — double the heat and battery
   *  for no visual gain over 60. */
  frameCap: FrameCap;
  /** Independent battle renderer dial (ignored by preset matching, preserved across preset switches). */
  battleRenderer: BattleRendererMode;
}

export const GRAPHICS_PRESET_ORDER: readonly GraphicsPresetId[] = ['low', 'medium', 'mobile', 'high', 'ultra'];

export const GRAPHICS_PRESETS: Readonly<Record<GraphicsPresetId, Omit<GraphicsSettings, 'preset'>>> = {
  // Low is the weak-device tier: truly low backing store (0.75x, DPR cap 1.0,
  // balanced hero sprites) so weak phones stop hitting fill-rate cliffs and
  // triggering adaptive-governor canvas-resize flicker.
  low: {
    renderScale: 0.75,
    dprCap: 1.0,
    ambientParticles: 'off',
    glowEnabled: false,
    shakeIntensity: 0.5,
    combatVfx: 'low',
    heroSpriteQuality: 'balanced',
    damageNumbers: true,
    showFps: false,
    cinematicGrade: false,
    frameCap: 30,
    battleRenderer: 'auto',
  },
  medium: {
    renderScale: 0.9,
    dprCap: 1.25,
    ambientParticles: 'low',
    glowEnabled: false,
    shakeIntensity: 0.75,
    combatVfx: 'full',
    heroSpriteQuality: 'crisp',
    damageNumbers: true,
    showFps: false,
    cinematicGrade: true,
    frameCap: 60,
    battleRenderer: 'auto',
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
    heroSpriteQuality: 'crisp',
    damageNumbers: true,
    showFps: false,
    cinematicGrade: true,
    frameCap: 60,
    battleRenderer: 'auto',
  },
  high: {
    renderScale: 1.0,
    dprCap: 1.5,
    ambientParticles: 'full',
    glowEnabled: true,
    shakeIntensity: 1.0,
    combatVfx: 'full',
    heroSpriteQuality: 'crisp',
    damageNumbers: true,
    showFps: false,
    cinematicGrade: true,
    frameCap: 60,
    battleRenderer: 'auto',
  },
  // Ultra keeps the extra render scale but no longer stacks a 2.0 DPR cap on
  // top of it (2.0 × 1.25 = a 2.5× backing store ≈ 6.25× pixel fill). At
  // 1.5 × 1.25 the canvas is indistinguishable on collision-sized sprites at
  // roughly half the fill cost; the runtime pixel budget caps the rest.
  ultra: {
    renderScale: 1.25,
    dprCap: 1.5,
    ambientParticles: 'full',
    glowEnabled: true,
    shakeIntensity: 1.0,
    combatVfx: 'full',
    heroSpriteQuality: 'crisp',
    damageNumbers: true,
    showFps: false,
    cinematicGrade: true,
    frameCap: 60,
    battleRenderer: 'auto',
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
 *
 * Mobile/tablet Android is profiled separately (see mobilePerf.ts): GPU
 * renderer tier, phone-vs-tablet form factor, Save-Data and reduced-motion
 * all feed the recommendation. Desktop (fine pointer) always returns 'high'
 * so the desktop experience is unchanged.
 */
export function detectRecommendedGraphicsPreset(): GraphicsPresetId {
  if (typeof window === 'undefined') return 'high';
  return detectMobilePerfProfile().recommendedPreset;
}

export function applyGraphicsPreset(
  preset: GraphicsPresetId,
  keepShowFps?: boolean,
  keepHeroSpriteQuality?: HeroSpriteQuality,
  keepCinematicGrade?: boolean,
  keepBattleRenderer?: BattleRendererMode,
): GraphicsSettings {
  const base = GRAPHICS_PRESETS[preset];
  return {
    preset,
    ...base,
    ...(keepShowFps !== undefined ? { showFps: keepShowFps } : {}),
    // Hero quality is a separate dial: preset switches preserve it unless
    // the caller is a full Reset (which passes neither keep-flag).
    ...(keepHeroSpriteQuality !== undefined ? { heroSpriteQuality: keepHeroSpriteQuality } : {}),
    // Cinematic grade is the same kind of dial: preserved across preset
    // switches and device migrations; only the player (or a full Reset,
    // which falls back to the preset default ON) changes it.
    ...(keepCinematicGrade !== undefined ? { cinematicGrade: keepCinematicGrade } : {}),
    ...(keepBattleRenderer !== undefined ? { battleRenderer: keepBattleRenderer } : {}),
  };
}

/** Match a concrete settings object back to one of the 4 named presets
 *  (ignoring showFps and heroSpriteQuality — both are independent dials). */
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
    heroSpriteQuality:
      patch.heroSpriteQuality === 'crisp' || patch.heroSpriteQuality === 'balanced' || patch.heroSpriteQuality === 'performance'
        ? patch.heroSpriteQuality
        : current.heroSpriteQuality,
    damageNumbers: patch.damageNumbers ?? current.damageNumbers,
    showFps: patch.showFps ?? current.showFps,
    cinematicGrade: patch.cinematicGrade ?? current.cinematicGrade,
    frameCap: patch.frameCap === 30 ? 30 : patch.frameCap === 60 ? 60 : current.frameCap,
    battleRenderer:
      patch.battleRenderer === 'pixi' || patch.battleRenderer === 'canvas' || patch.battleRenderer === 'auto'
        ? patch.battleRenderer
        : current.battleRenderer,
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
  // Existing saves have no hero dial: default to 'crisp' so the hero stays
  // sharp after the update, exactly as the always-crisp build behaved.
  const heroSpriteQuality: HeroSpriteQuality =
    input.heroSpriteQuality === 'balanced' || input.heroSpriteQuality === 'performance' || input.heroSpriteQuality === 'crisp'
      ? input.heroSpriteQuality
      : 'crisp';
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
    heroSpriteQuality,
    damageNumbers: typeof input.damageNumbers === 'boolean' ? input.damageNumbers : fallback.damageNumbers,
    showFps: typeof input.showFps === 'boolean' ? input.showFps : fallback.showFps,
    // Saves from before the grade existed have no field: default ON so the
    // moonlit look is simply there (players can switch it off in Graphics).
    cinematicGrade: typeof input.cinematicGrade === 'boolean' ? input.cinematicGrade : true,
    frameCap: input.frameCap === 30 ? 30 : input.frameCap === 60 ? 60 : fallback.frameCap,
    battleRenderer:
      input.battleRenderer === 'pixi' || input.battleRenderer === 'canvas' || input.battleRenderer === 'auto'
        ? input.battleRenderer
        : 'auto',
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
    return applyGraphicsPreset(recommended, settings.showFps, settings.heroSpriteQuality, settings.cinematicGrade);
  }
  // Wave 2: saves auto-defaulted to 'medium' before the dedicated Mobile
  // preset existed adopt it — same cost profile (glow off), sharper canvas.
  if (recommended === 'mobile' && detectMatchingPreset(settings) === 'medium') {
    return applyGraphicsPreset('mobile', settings.showFps, settings.heroSpriteQuality, settings.cinematicGrade);
  }
  // Wave 3: devices reclassified DOWN to 'low' (e.g. Mali-G57 phones, proven
  // at ~9fps on the mobile preset by a real-device report) move auto-defaulted
  // mobile/medium saves to 'low' once. Deliberate high/ultra picks are
  // untouched, and callers persist a wave marker so a player who manually
  // re-picks Mobile afterwards keeps it.
  if (recommended === 'low') {
    const current = detectMatchingPreset(settings);
    if (current === 'mobile' || current === 'medium') {
      return applyGraphicsPreset('low', settings.showFps, settings.heroSpriteQuality, settings.cinematicGrade);
    }
  }
  return settings;
}

/** Adaptive-quality governor ceiling. Levels: 0 = player settings →
 *  1 = glow off (kills the canvas shadow-blur pass + ctx.filter) →
 *  2 = + renderScale ×0.8 → 3 = + ambient particles off →
 *  4 = + renderScale ×0.65 (last resort: painting fewer pixels is the only dial
 *  that helps when a device is fill-rate bound, which is what a hard 20fps
 *  canvas almost always is). */
export const MAX_DEGRADE_LEVEL = 5;

/** Governor step: degrade one level when the smoothed frame time has stayed
 *  above ~26ms (≈38fps) for a sustained stretch (180 frames on desktop, 45 on
 *  mobile). Every level RECOVERS one step after a long healthy stretch
 *  (ema < budget × 1.05) so a calm stretch turns sharp again — including
 *  level 1, whose glow returns once the loop has proven healthy for the full
 *  recovery window (600 desktop / 1200 mobile frames). Mobile recovery is
 *  deliberately slower than degradation: recovering after only a few calm
 *  seconds made resolution/glow pop back and forth between waves, which
 *  reads as screen flicker on phones. The runtime also resets to level 0 on
 *  stage/settings change.
 *
 * Mobile/tablet Android (`isMobile=true`) still degrades twice as fast
 * (45 frames): a phone that is already at 38fps is thermally throttling,
 * and waiting 1.5s per level × 4 levels = 6s of slideshow before reaching
 * the floor is the difference between playable and unplayable. Recovery is
 * the asymmetric half — 1200 healthy frames (20s at 60fps, 40s at the
 * governor's own 30fps cap) per step — because a borderline phone otherwise
 * oscillates quality every quiet wave.
 * Desktop waits 180 frames (~3s) to degrade so a brief skill/GC burst can
 * never cascade into a permanent mid-stage downgrade.
 *
 * Emergency floor (mobile only): the runtime clamps each frame sample at
 * 50ms before the EMA, so a fully collapsed loop's EMA saturates just under
 * 50ms. If it is still ≥44ms after 13+ frames without an adjustment, the
 * loop is sustaining ≤~20fps — walking down one level per 45 frames would
 * take ~15–20s of slideshow at 9fps to reach the floor, so jump straight to
 * level 4. Level 5 is the last resort: if the EMA is STILL ≥44ms 30+ frames
 * after reaching level 4, drop to the hard floor (0.5x scale — see the
 * runtime for the exact dials). Recovery stays gradual (1200 healthy frames
 * per step on mobile), so neither emergency step can oscillate. NOTE: this bounds how
 * long a collapse lasts; it cannot guarantee a frame rate on hardware whose
 * minimum per-frame work (simulation + raster) exceeds the budget even at
 * the floor/settings — reported on a real Mali-G57 phone at ~9fps despite
 * the medium profile, which is why that GPU now profiles as low. */
export function nextDegradeLevel(
  level: number,
  emaFrameMs: number,
  framesSinceAdjust: number,
  /** Frame budget the loop is actually targeting (1000 / frameCap). At the
   *  default 60 this keeps the historical 26ms / 17.5ms thresholds; at a 30fps
   *  cap a healthy 33ms frame must not read as "the device is struggling". */
  targetFrameMs = 1000 / 60,
  isMobile = false,
): number {
  const degradeAfter = isMobile ? 45 : 180;
  const recoverAfter = isMobile ? 1200 : 600;
  // Emergency floor (see header comment): EMA ≥44ms sustained = loop collapse.
  if (isMobile && emaFrameMs >= 44 && framesSinceAdjust > 12) {
    if (level >= MAX_DEGRADE_LEVEL) return MAX_DEGRADE_LEVEL;
    if (level >= 4) return framesSinceAdjust > 30 ? MAX_DEGRADE_LEVEL : 4;
    return 4;
  }
  // Budget + 9.4ms (≈26ms at a 60fps budget, as before). The old ×1.56 form
  // needed 52ms at a 30fps budget — unreachable when the runtime clamps EMA
  // samples at 50ms, so the weakest phones on the low preset never degraded.
  if (emaFrameMs > targetFrameMs + 9.4 && framesSinceAdjust > degradeAfter) return Math.min(MAX_DEGRADE_LEVEL, level + 1);
  if (level > 0 && emaFrameMs < targetFrameMs * 1.05 && framesSinceAdjust > recoverAfter) return level - 1;
  return level;
}

/**
 * Effective frame cap after governor degradation. On mobile/tablet Android,
 * degrade level ≥ 3 (resolution already at ×0.65, particles off) drops the
 * loop to 30fps — halving fill-rate heat is the only remaining dial when a
 * device is thermally throttled, and 30fps with sharp-enough pixels beats
 * 60fps slideshow. Desktop never drops the cap automatically.
 */
export function effectiveFrameCap(settings: GraphicsSettings, degradeLevel: number, isMobile: boolean): FrameCap {
  if (isMobile && degradeLevel >= 3) return 30;
  return settings.frameCap;
}

/** Effective DPR ceiling while the Crisp hero dial is active: the device's
 *  own DPR (the canvas sizer takes min(devicePixelRatio, dprCap)), i.e.
 *  native backing pixels up to this cap. Deliberately above the settings
 *  sliders' 2.0 max — Crisp is the "make it actually look crisp" opt-in. */
export const CRISP_HERO_DPR_CAP = 3;

/**
 * Resolution side of the Crisp hero dial, applied to the runtime's EFFECTIVE
 * settings copy only (the saved settings — and preset matching — keep the
 * user's own dprCap/renderScale). Without this, a Low preset / low-tier
 * phone hard cap shrinks the backing store,
 * the browser upscales it ~2-3x to the physical screen, and the full-res
 * hero art + 'high' smoothing are blurred away by that final upscale — the
 * exact "Crisp looks the same" report this fixes. Only at the emergency
 * hard floor (>= 5) does Crisp yield completely; at degrade 4 the governor
 * still scales the lifted renderScale (x0.65) but keeps the lifted DPR cap,
 * so Crisp does not vanish in ordinary borderline fights (level 4 engages
 * within a few slow frames on low-tier phones — the "barely benefits during
 * gameplay" device report this threshold answers). The one exception is
 * desktop (`preserveCrispAtHardFloor`): a desktop that merely had a busy
 * wave must not lose the hero's sharpness at the hard floor either — the
 * runtime keeps the lifted caps there and bounds the scale drop instead
 * (see refreshEffectiveGraphics' desktop scale floor).
 */
export function withCrispHeroResolution(
  settings: GraphicsSettings,
  degradeLevel: number,
  preserveCrispAtHardFloor = false,
  /** Low-tier devices pass 'bounded': Crisp still sharpens the hero
   *  art/smoothing AND lifts the backing store to the bounded floor
   *  (DPR 1.5, renderScale 1.0) instead of refusing the lift outright —
   *  refusing it left low-end phones with a ~640px backing upscaled 2-3x
   *  to the physical screen, i.e. permanently blurry. Bounded keeps the
   *  anti-flicker protection: no native-DPR blow-up to ~9x the tier-cap
   *  pixels, so the governor's degrade/recover steps stay small instead
   *  of resize-popping between extremes. Pass false to refuse entirely
   *  (kept for callers/tests that need the old pass-through). */
  allowLift: boolean | 'bounded' = true,
): GraphicsSettings {
  if (!allowLift || settings.heroSpriteQuality !== 'crisp' || (degradeLevel >= 5 && !preserveCrispAtHardFloor)) return settings;
  const dprFloor = allowLift === 'bounded' ? 1.5 : CRISP_HERO_DPR_CAP;
  if (settings.dprCap >= dprFloor && settings.renderScale >= 1) return settings;
  return {
    ...settings,
    dprCap: Math.max(settings.dprCap, dprFloor),
    renderScale: Math.max(settings.renderScale, 1),
  };
}

export function ambientParticleDensity(mode: AmbientParticlesMode): number {
  if (mode === 'off') return 0;
  if (mode === 'low') return 0.45;
  return 1;
}

/** Ambient-particle mode for MENU screens (title, credits, unlock overlays).
 *  Battle keeps `settings.ambientParticles` verbatim — it is perf-critical
 *  canvas work — but menus are DOM plus one small 2D canvas, so the stock
 *  Low preset's battle-driven 'off' should not strip them bare on devices
 *  that merely START on Low. Stock presets therefore run menus one tier up:
 *  weak devices (recommended 'low') get the Medium-density layer instead of
 *  nothing, supported devices get 'full'. Hand-tuned ('custom') settings
 *  keep their dial exactly — including a deliberate Off — and a stock 'full'
 *  dial is never downgraded. `recommended` is injectable for tests; the live
 *  value is probed once and cached (the probe spins up a WebGL context, and
 *  device capability cannot change mid-session). */
let cachedRecommendedPreset: GraphicsPresetId | null = null;

export function menuAmbientParticlesMode(
  settings: GraphicsSettings,
  recommended: GraphicsPresetId = (cachedRecommendedPreset ??= detectRecommendedGraphicsPreset()),
): AmbientParticlesMode {
  if (detectMatchingPreset(settings) === 'custom') return settings.ambientParticles;
  if (settings.ambientParticles === 'full') return 'full';
  return recommended === 'low' ? 'low' : 'full';
}
