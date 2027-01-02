import { describe, expect, it } from 'vitest';
import {
  canvasPixelBudget,
  clampToPixelBudget,
  crispHeroPixelBudget,
  classifyGpuRenderer,
  detectAndroidFormFactor,
  detectMobilePerfProfile,
  isAndroidDevice,
  isCoarseTouchDevice,
  stabilizeCanvasSize,
} from './mobilePerf';

describe('mobilePerf — Android form factor', () => {
  it('classifies phones by short side < 500', () => {
    expect(
      detectAndroidFormFactor({ maxTouchPoints: 5, pointerCoarse: true, screenWidth: 412, screenHeight: 915 }),
    ).toBe('phone');
    expect(
      detectAndroidFormFactor({ maxTouchPoints: 10, pointerCoarse: true, screenWidth: 800, screenHeight: 1280 }),
    ).toBe('tablet');
  });

  it('keeps fine-pointer desktops on the desktop path', () => {
    expect(detectAndroidFormFactor({ maxTouchPoints: 0, pointerCoarse: false, screenWidth: 1920, screenHeight: 1080 })).toBe(
      'desktop',
    );
  });

  it('reports coarse touch from an injected env (menu throttle gate)', () => {
    expect(isCoarseTouchDevice({ pointerCoarse: true })).toBe(true);
    expect(isCoarseTouchDevice({ maxTouchPoints: 5 })).toBe(true);
    expect(isCoarseTouchDevice({ maxTouchPoints: 0, pointerCoarse: false })).toBe(false);
  });

  it('detects Android from the UA', () => {
    expect(isAndroidDevice({ userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8)' })).toBe(true);
    expect(isAndroidDevice({ userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' })).toBe(false);
  });
});

describe('mobilePerf — GPU tier', () => {
  it('maps Mali-G31 / old Adreno to low', () => {
    // Mali-G57 (Helio G99 / Dimensity 700 class): reclassified low after a
    // real Camon 20 Pro 4G report of ~9fps at the medium profile.
    expect(classifyGpuRenderer('Mali-G57 MC2')).toBe('low');
    expect(classifyGpuRenderer('Mali-G57 MC1')).toBe('low');
    expect(classifyGpuRenderer('Mali-G31')).toBe('low');
    expect(classifyGpuRenderer('Adreno (TM) 610')).toBe('low');
    expect(classifyGpuRenderer('Adreno (TM) 640')).toBe('medium');
  });

  it('maps mid Mali / Adreno to medium', () => {
    expect(classifyGpuRenderer('Mali-G68 MC4')).toBe('medium');
    expect(classifyGpuRenderer('Adreno (TM) 730')).toBe('medium');
  });

  it('maps flagship Adreno / Immortalis to high', () => {
    expect(classifyGpuRenderer('Adreno (TM) 750')).toBe('high');
    expect(classifyGpuRenderer('Immortalis-G720 MC10')).toBe('high');
  });

  it('defaults unknown renderers to medium (never assume high on mobile)', () => {
    expect(classifyGpuRenderer(null)).toBe('medium');
    expect(classifyGpuRenderer('')).toBe('medium');
    expect(classifyGpuRenderer('SomeUnknownGPU')).toBe('medium');
  });
});

describe('mobilePerf — profile & pixel budget', () => {
  it('returns the desktop profile untouched for fine-pointer devices', () => {
    const p = detectMobilePerfProfile({ maxTouchPoints: 0, pointerCoarse: false, screenWidth: 1920, screenHeight: 1080 });
    expect(p.formFactor).toBe('desktop');
    expect(p.recommendedPreset).toBe('high');
    expect(p.maxCanvasPixels).toBe(2560 * 1600);
    expect(p.hudIntervalMs).toBe(0);
  });

  it('gives low-GPU phones the low preset, 30fps cap and a small budget', () => {
    const p = detectMobilePerfProfile({
      maxTouchPoints: 5,
      pointerCoarse: true,
      screenWidth: 360,
      screenHeight: 800,
      hardwareConcurrency: 8,
      deviceMemory: 6,
      gpuRenderer: 'Mali-G31',
      userAgent: 'Mozilla/5.0 (Linux; Android 12; SM-A125F)',
    });
    expect(p.formFactor).toBe('phone');
    expect(p.gpuTier).toBe('low');
    expect(p.recommendedPreset).toBe('low');
    expect(p.frameCap).toBe(30);
    expect(p.maxCanvasPixels).toBe(1280 * 720);
    expect(p.useMobileArt).toBe(true);
    expect(p.hudIntervalMs).toBe(50);
  });

  it('gives capable phones the mobile preset at 60fps', () => {
    const p = detectMobilePerfProfile({
      maxTouchPoints: 5,
      pointerCoarse: true,
      screenWidth: 412,
      screenHeight: 915,
      hardwareConcurrency: 8,
      deviceMemory: 8,
      gpuRenderer: 'Adreno (TM) 730',
      userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8)',
    });
    expect(p.recommendedPreset).toBe('mobile');
    expect(p.frameCap).toBe(60);
    expect(p.maxCanvasPixels).toBe(1280 * 720);
  });

  it('gives tablets a larger budget than phones but mobile backdrops', () => {
    const p = detectMobilePerfProfile({
      maxTouchPoints: 10,
      pointerCoarse: true,
      screenWidth: 800,
      screenHeight: 1280,
      hardwareConcurrency: 8,
      deviceMemory: 8,
      gpuRenderer: 'Adreno (TM) 730',
      userAgent: 'Mozilla/5.0 (Linux; Android 14; SM-X710)',
    });
    expect(p.formFactor).toBe('tablet');
    expect(p.maxCanvasPixels).toBeGreaterThan(1280 * 720);
    expect(p.useMobileBackdrops).toBe(true);
    // Medium-GPU tablets keep full-res atlases (sharp on the big screen).
    expect(p.useMobileArt).toBe(false);
  });

  it('profiles a TECNO MegaPad 10 (Helio G80 / Mali-G52 MC2, 4GB) as a low-tier tablet', () => {
    const p = detectMobilePerfProfile({
      maxTouchPoints: 10,
      pointerCoarse: true,
      screenWidth: 800,
      screenHeight: 1280,
      hardwareConcurrency: 8,
      deviceMemory: 4,
      gpuRenderer: 'Mali-G52 MC2',
      userAgent: 'Mozilla/5.0 (Linux; Android 14; TECNO T1010)',
    });
    expect(p.formFactor).toBe('tablet');
    expect(p.gpuTier).toBe('low');
    expect(p.recommendedPreset).toBe('low');
    expect(p.frameCap).toBe(30);
    expect(p.maxCanvasPixels).toBe(1280 * 800);
    expect(p.useMobileArt).toBe(true);
    expect(p.useMobileBackdrops).toBe(true);
  });

  it('profiles a Tecno Camon 20 Pro 4G (Helio G99 / Mali-G57 MC2) as low-tier phone', () => {
    const p = detectMobilePerfProfile({
      maxTouchPoints: 5,
      pointerCoarse: true,
      screenWidth: 412,
      screenHeight: 915,
      hardwareConcurrency: 8,
      deviceMemory: 8,
      gpuRenderer: 'Mali-G57 MC2',
      userAgent: 'Mozilla/5.0 (Linux; Android 14; TECNO CK7n)',
    });
    expect(p.formFactor).toBe('phone');
    expect(p.gpuTier).toBe('low');
    expect(p.recommendedPreset).toBe('low');
    expect(p.frameCap).toBe(30);
    expect(p.maxCanvasPixels).toBe(1280 * 720);
  });

  it('treats Save-Data as constrained even on fast hardware', () => {
    const p = detectMobilePerfProfile({
      maxTouchPoints: 5,
      pointerCoarse: true,
      screenWidth: 412,
      screenHeight: 915,
      hardwareConcurrency: 8,
      deviceMemory: 8,
      gpuRenderer: 'Adreno (TM) 750',
      saveData: true,
    });
    expect(p.recommendedPreset).toBe('low');
  });

  it('clamps canvas sizes to the budget preserving aspect', () => {
    const clamped = clampToPixelBudget(2560, 1600, 1280 * 720);
    expect(clamped.width * clamped.height).toBeLessThanOrEqual(1280 * 720 + 1000);
    expect(clamped.width / clamped.height).toBeCloseTo(2560 / 1600, 1);
    // Already under budget → untouched.
    expect(clampToPixelBudget(800, 450, 1280 * 720)).toEqual({ width: 800, height: 450 });
  });

  it('Crisp hero budget lifts the low-tier phone ceiling (Camon profile), desktop unchanged', () => {
    const camon = detectMobilePerfProfile({
      maxTouchPoints: 5,
      pointerCoarse: true,
      screenWidth: 412,
      screenHeight: 915,
      hardwareConcurrency: 8,
      deviceMemory: 8,
      gpuRenderer: 'Mali-G57 MC2',
    });
    expect(camon.maxCanvasPixels).toBe(1280 * 720);
    // Crisp opt-in: ceiling rises to the canvas sizer's mobile max (1920x1080),
    // so the lifted DPR is not clamped straight back to the 1280x720 budget.
    expect(crispHeroPixelBudget(camon)).toBe(1920 * 1080);
    const desktop = detectMobilePerfProfile({ maxTouchPoints: 0, pointerCoarse: false, screenWidth: 1920, screenHeight: 1080 });
    expect(crispHeroPixelBudget(desktop)).toBe(desktop.maxCanvasPixels);
  });

  it('keeps mobile canvas backing stores stable through sub-visible resize jitter', () => {
    // A few CSS pixels of dynamic-toolbar/DPR churn must not clear the bitmap.
    expect(stabilizeCanvasSize(1280, 720, 1287, 713)).toEqual({ width: 1280, height: 720 });
    expect(stabilizeCanvasSize(1280, 720, 1299, 739)).toEqual({ width: 1280, height: 720 });
    // Real size changes snap to the 16px grid instead of arbitrary integers.
    expect(stabilizeCanvasSize(1280, 720, 1101, 619)).toEqual({ width: 1104, height: 624 });
    // An uninitialised canvas takes the snapped size...
    expect(stabilizeCanvasSize(0, 0, 1101, 619)).toEqual({ width: 1104, height: 624 });
    // ...while desktop callers keep exact sizes.
    expect(stabilizeCanvasSize(1280, 720, 1287, 713, false)).toEqual({ width: 1287, height: 713 });
  });

  it('budgets are ordered phone < tablet < desktop', () => {
    expect(canvasPixelBudget('phone', 'medium')).toBeLessThan(canvasPixelBudget('tablet', 'medium'));
    expect(canvasPixelBudget('tablet', 'medium')).toBeLessThan(canvasPixelBudget('desktop', 'high'));
  });
});
