/**
 * Mobile / tablet Android performance profiling — kept SEPARATE from the
 * desktop path so desktop rendering is never touched by mobile tuning.
 *
 * Why this exists: the old `detectRecommendedGraphicsPreset()` only looked at
 * `hardwareConcurrency` + `deviceMemory`. On Android that misclassifies a
 * large share of real devices:
 *  - 8-core phones with a weak Mali GPU (cores say "fast", fill rate says "hot")
 *  - `deviceMemory` is Chrome-Android-only (Firefox Android reports undefined)
 *  - tablets (minSide ≥ 500) were lumped with phones for art but with desktops
 *    for canvas size, so a 2560×1600 backing store ran on a Mali-G31 tablet
 *  - Save-Data / slow connections and battery-saver were ignored for graphics
 *
 * This module adds GPU-renderer classification, Android form-factor split
 * (phone vs tablet), and a canvas pixel budget. Everything is pure and
 * injectable so it can be unit-tested without a device.
 */

export type AndroidFormFactor = 'phone' | 'tablet' | 'desktop' | 'unknown';
export type GpuTier = 'low' | 'medium' | 'high';

export interface MobilePerfEnv {
  userAgent?: string;
  platform?: string;
  maxTouchPoints?: number;
  pointerCoarse?: boolean;
  screenWidth?: number;
  screenHeight?: number;
  hardwareConcurrency?: number;
  deviceMemory?: number;
  saveData?: boolean;
  effectiveType?: string;
  prefersReducedMotion?: boolean;
  gpuRenderer?: string | null;
}

export interface MobilePerfProfile {
  formFactor: AndroidFormFactor;
  isAndroid: boolean;
  isTouch: boolean;
  gpuTier: GpuTier;
  /** Recommended graphics preset id (matches GRAPHICS_PRESETS keys). */
  recommendedPreset: 'low' | 'mobile' | 'high';
  /** Canvas backing-store pixel budget (width × height). Desktop = 4.1M. */
  maxCanvasPixels: number;
  /** DPR cap override for this device (already folded into presets, kept for runtime clamping). */
  dprCap: number;
  /** Render-scale override (1.0 = preset value). Low-GPU phones render at 0.85×. */
  renderScaleFactor: number;
  /** Frame cap the loop should target. Low-GPU / battery-saver phones get 30. */
  frameCap: 30 | 60;
  /** Particle density multiplier for title/menu ambient canvases (1 = full). */
  ambientScale: number;
  /** True when the device should use -mobile.webp art variants. */
  useMobileArt: boolean;
  /** True when backdrops should use the 2/3-size variant even on tablets. */
  useMobileBackdrops: boolean;
  /** HUD DOM-write interval in ms (mobile 50ms = 20Hz, desktop 0 = every frame). */
  hudIntervalMs: number;
}

function mediaMatches(query: string): boolean {
  try {
    return typeof window.matchMedia === 'function' && window.matchMedia(query).matches;
  } catch {
    return false;
  }
}

function envFromNavigator(): MobilePerfEnv {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return {};
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean; effectiveType?: string };
    userAgentData?: { mobile?: boolean };
  };
  const pointerCoarse = mediaMatches('(pointer: coarse)');
  const prefersReducedMotion = mediaMatches('(prefers-reduced-motion: reduce)');
  return {
    userAgent: nav.userAgent,
    platform: nav.platform,
    maxTouchPoints: nav.maxTouchPoints,
    pointerCoarse,
    screenWidth: typeof screen !== 'undefined' ? screen.width : undefined,
    screenHeight: typeof screen !== 'undefined' ? screen.height : undefined,
    hardwareConcurrency: nav.hardwareConcurrency,
    deviceMemory: nav.deviceMemory,
    saveData: nav.connection?.saveData,
    effectiveType: nav.connection?.effectiveType,
    prefersReducedMotion,
    gpuRenderer: detectGpuRenderer(),
  };
}

/**
 * Lightweight coarse-touch check for menu/title canvases. Deliberately does
 * NOT probe the GPU (no WebGL context) — it is called on every menu mount,
 * whereas detectMobilePerfProfile() is for the battle runtime.
 */
export function isCoarseTouchDevice(env?: MobilePerfEnv): boolean {
  if (env) return (env.maxTouchPoints ?? 0) > 0 || env.pointerCoarse === true;
  // Direct read — must not fall through to envFromNavigator(), which probes
  // the GPU renderer. This runs on every menu mount.
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  return (navigator.maxTouchPoints ?? 0) > 0 || mediaMatches('(pointer: coarse)');
}

/** True when the UA/platform identifies an Android device. */
export function isAndroidDevice(env: MobilePerfEnv = envFromNavigator()): boolean {
  const ua = (env.userAgent ?? '').toLowerCase();
  const platform = (env.platform ?? '').toLowerCase();
  return ua.includes('android') || platform.includes('android');
}

/**
 * Phone vs tablet vs desktop. Mirrors the existing `isPhoneDevice()` rule
 * (coarse + touch + minSide < 500) but adds the tablet tier explicitly so
 * tablets get their own canvas budget instead of the desktop one.
 */
export function detectAndroidFormFactor(env: MobilePerfEnv = envFromNavigator()): AndroidFormFactor {
  const touch = (env.maxTouchPoints ?? 0) > 0 || env.pointerCoarse === true;
  if (!touch) return 'desktop';
  const w = env.screenWidth ?? 0;
  const h = env.screenHeight ?? 0;
  const minSide = Math.min(w, h);
  const maxSide = Math.max(w, h);
  if (minSide > 0 && minSide < 500) return 'phone';
  // Tablet: large short side, or Android with a big screen. Convertibles with
  // a fine pointer report pointerCoarse=false and land on 'desktop' above.
  if (minSide >= 500) return 'tablet';
  // No screen metrics (SSR / tests): fall back to UA + touch.
  if (isAndroidDevice(env)) {
    // Android phones report a small viewport via screen; without it, assume
    // phone (the safer, cheaper default) unless the UA says "tablet"/"sm-t".
    const ua = (env.userAgent ?? '').toLowerCase();
    if (ua.includes('tablet') || ua.includes('sm-t') || ua.includes('ipad')) return 'tablet';
    return 'phone';
  }
  if (maxSide > 0) return 'tablet';
  return 'unknown';
}

/**
 * Classify a WebGL renderer string into a fill-rate tier.
 * Examples seen on Android Chrome:
 *  - "Mali-G31", "Mali-G52 MC2", "Adreno (TM) 610", "Adreno (TM) 640"
 *  - "Mali-G57 MC2" (now low, see classifyGpuRenderer), "Mali-G68 MC4", "Adreno (TM) 610" (Snapdragon 665)
 *  - "Adreno (TM) 750", "Mali-G720 MC10", "Immortalis-G720"
 * Unknown / empty → 'medium' (never assume high on mobile).
 */
export function classifyGpuRenderer(renderer: string | null | undefined): GpuTier {
  if (!renderer) return 'medium';
  const r = renderer.toLowerCase();
  // High-end: flagship Adreno / Immortalis / Mali-G7xx
  if (
    /adreno \(tm\) (7[4-9]\d|8\d\d)/.test(r) ||
    /adreno \(tm\) 7[4-9]\d/.test(r) ||
    r.includes('immortalis') ||
    /mali-g7[12]\d/.test(r) ||
    r.includes('apple a1') ||
    r.includes('apple a2')
  ) {
    return 'high';
  }
  // Low-end: Mali-G31/G52/G57, Adreno ≤640, PowerVR GE, Unisoc low.
  // Mali-G57 (Helio G99 / Dimensity 700-6020 class, e.g. Tecno Camon 20 Pro 4G)
  // was originally tiered medium, but a real-device report showed this game's
  // canvas workload collapsing to ~9fps on Mali-G57 MC2 hardware at the
  // medium preset/budget — Chrome Canvas2D raster on that driver class is
  // far slower than its spec-sheet fill rate suggests. It now profiles as
  // low (low preset, 1280x720 crisp-floor phone budget, 30fps cap) until on-device
  // numbers say otherwise. G68 and up stay medium.
  if (
    r.includes('mali-g57') ||
    r.includes('mali-g31') ||
    r.includes('mali-g52') ||
    r.includes('mali-g51') ||
    r.includes('mali-g71') ||
    r.includes('mali-g61') ||
    /adreno \(tm\) (3\d\d|4\d\d|5\d\d|6[0-3]\d)/.test(r) ||
    r.includes('powervr ge') ||
    r.includes('powervr gr65') ||
    r.includes('videocore') ||
    r.includes('unisoc')
  ) {
    return 'low';
  }
  // Medium: Mali-G68/G610/G615, Adreno 640–740, everything else
  if (
    r.includes('mali-g68') ||
    r.includes('mali-g610') ||
    r.includes('mali-g615') ||
    r.includes('mali-g620') ||
    r.includes('mali-g715') ||
    /adreno \(tm\) (6[4-9]\d|7[0-3]\d)/.test(r) ||
    r.includes('adreno')
  ) {
    return 'medium';
  }
  return 'medium';
}

/** Best-effort GPU renderer string via WEBGL_debug_renderer_info. Null when unavailable. */
export function detectGpuRenderer(): string | null {
  try {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    const gl = (canvas.getContext('webgl') ??
      canvas.getContext('webgl2') ??
      canvas.getContext('experimental-webgl')) as WebGLRenderingContext | WebGL2RenderingContext | null;
    if (!gl) return null;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) {
      const renderer = gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);
      if (typeof renderer === 'string' && renderer.length > 0) return renderer;
    }
    const debugRendererInfo = gl.getParameter(0x9246);
    if (typeof debugRendererInfo === 'string' && debugRendererInfo.length > 0) {
      return debugRendererInfo;
    }
    return null;
  } catch {
    return null;
  }
}

/** Canvas backing-store budget per form factor + GPU tier. */
export function canvasPixelBudget(formFactor: AndroidFormFactor, gpuTier: GpuTier): number {
  if (formFactor === 'desktop') return 2560 * 1600; // 4.1M — unchanged desktop ceiling
  if (formFactor === 'tablet') {
    if (gpuTier === 'low') return 1280 * 800; // 1.02M — low-GPU 4GB tablets (e.g. TECNO MegaPad 10)
    if (gpuTier === 'medium') return 2200 * 1240; // ~2.7M
    return 2560 * 1440; // ~3.7M high-end tablet
  }
  // phone / unknown touch
  if (gpuTier === 'low') return 1280 * 720; // 0.92M — bounded-crisp floor: a 960x540 ceiling forced a ~2.5x browser upscale on landscape phones (permanent blur); the savings stay in effects/frame-cap, and the governor trims resolution under load
  if (gpuTier === 'medium') return 1280 * 720; // 0.92M
  return 1600 * 900; // 1.44M high-end phone
}

/**
 * Full mobile profile. Desktop (fine pointer, no touch) always returns the
 * desktop profile so the desktop experience is byte-identical to before.
 */
export function detectMobilePerfProfile(env: MobilePerfEnv = envFromNavigator()): MobilePerfProfile {
  const formFactor = detectAndroidFormFactor(env);
  const isTouch = (env.maxTouchPoints ?? 0) > 0 || env.pointerCoarse === true;
  const isAndroid = isAndroidDevice(env);
  const gpuTier = classifyGpuRenderer(env.gpuRenderer ?? null);
  const cores = env.hardwareConcurrency ?? 4;
  const mem = env.deviceMemory ?? 4;
  const slowNet =
    env.saveData === true ||
    env.effectiveType === 'slow-2g' ||
    env.effectiveType === '2g' ||
    env.effectiveType === '3g';

  if (formFactor === 'desktop' || !isTouch) {
    return {
      formFactor: 'desktop',
      isAndroid,
      isTouch: false,
      gpuTier: 'high',
      recommendedPreset: 'high',
      maxCanvasPixels: canvasPixelBudget('desktop', 'high'),
      dprCap: 1.5,
      renderScaleFactor: 1,
      frameCap: 60,
      ambientScale: 1,
      useMobileArt: false,
      useMobileBackdrops: false,
      hudIntervalMs: 0,
    };
  }

  const constrained = cores <= 4 || mem <= 3 || gpuTier === 'low' || slowNet || env.prefersReducedMotion === true;
  const recommendedPreset: 'low' | 'mobile' | 'high' = constrained ? 'low' : 'mobile';

  // Low-GPU phones now render AT preset scale (the bounded-crisp floor):
  // the old 0.85x factor compounded the Low preset's 0.75x into a heavily
  // upscaled backing store. Tablets keep preset scale with a pixel budget.
  const renderScaleFactor = 1;
  const frameCap: 30 | 60 = gpuTier === 'low' ? 30 : 60;
  const ambientScale = gpuTier === 'low' ? 0.45 : formFactor === 'phone' ? 0.7 : 1;

  return {
    formFactor,
    isAndroid,
    isTouch: true,
    gpuTier,
    recommendedPreset,
    maxCanvasPixels: canvasPixelBudget(formFactor, gpuTier),
    // Low phones share the bounded-crisp 1.5 floor (see canvasPixelBudget);
    // the runtime's lowPhoneCap applies the same bound to effective settings.
    dprCap: 1.5,
    renderScaleFactor,
    frameCap,
    ambientScale,
    // Phones: full mobile art. Tablets: mobile backdrops (invisible under the
    // shade) + full atlases unless low-GPU, where atlases also go mobile.
    useMobileArt: formFactor === 'phone' || (formFactor === 'tablet' && gpuTier === 'low'),
    useMobileBackdrops: formFactor === 'phone' || formFactor === 'tablet',
    hudIntervalMs: 50,
  };
}

/** Clamp a canvas size to the pixel budget, preserving aspect ratio. */
/**
 * Pixel ceiling while the Crisp hero dial lifts the DPR cap: the device
 * profile budget (e.g. 1280x720 on a low-GPU phone) would otherwise clamp
 * the raised DPR straight back down and Crisp would stay invisible. Crisp
 * is an explicit opt-in, so the ceiling rises to the same 1920x1080 the
 * canvas sizer already allows on mobile; the emergency governor still
 * wins (the runtime only uses this below the level-5 hard floor).
 */
export function crispHeroPixelBudget(profile: MobilePerfProfile): number {
  if (profile.formFactor === 'desktop') return profile.maxCanvasPixels;
  return Math.max(profile.maxCanvasPixels, 1920 * 1080);
}

export function clampToPixelBudget(width: number, height: number, budget: number): { width: number; height: number } {
  const pixels = width * height;
  if (pixels <= budget || pixels <= 0) return { width, height };
  const scale = Math.sqrt(budget / pixels);
  return {
    width: Math.max(320, Math.round(width * scale)),
    height: Math.max(180, Math.round(height * scale)),
  };
}

/**
 * Keep a mobile canvas backing store from churning on sub-visible size
 * changes. Assigning `canvas.width/height` clears the bitmap, so a 1px
 * change caused by Chrome's dynamic toolbar, a fractional DPR, or the
 * pixel-budget square root reads as a flash even though the CSS box barely
 * moved. Desired sizes snap to a 16px grid and the current bitmap is kept
 * while the snapped request is within 20px on both axes. A real rotation,
 * fullscreen change, or governor resolution step is far larger and applies
 * immediately. Desktop callers pass `enabled=false` and keep exact sizes.
 */
export function stabilizeCanvasSize(
  currentWidth: number,
  currentHeight: number,
  desiredWidth: number,
  desiredHeight: number,
  enabled = true,
): { width: number; height: number } {
  if (!enabled) {
    return {
      width: Math.max(1, Math.round(desiredWidth)),
      height: Math.max(1, Math.round(desiredHeight)),
    };
  }
  const snap = (value: number) => Math.max(16, Math.round(value / 16) * 16);
  const width = snap(desiredWidth);
  const height = snap(desiredHeight);
  if (
    currentWidth > 0
    && currentHeight > 0
    && Math.abs(width - currentWidth) <= 20
    && Math.abs(height - currentHeight) <= 20
  ) {
    return { width: currentWidth, height: currentHeight };
  }
  return { width, height };
}
