import { describe, expect, it } from 'vitest';
import {
  DASH_COOLDOWN_SEC,
  DEFAULT_TOUCH_LAYOUT,
  HEAVY_COOLDOWN_SEC,
  TOUCH_BUTTON_MAX_OFFSET,
  TOUCH_LAYOUT_PRESETS,
  TOUCH_MAX_OPACITY,
  TOUCH_MAX_SCALE,
  TOUCH_MIN_OPACITY,
  TOUCH_MIN_SCALE,
  buildHeroControls,
  defaultTouchLayoutForDevice,
  flipTouchLayoutHorizontal,
  nextTouchLayoutProfileName,
  resolveTouchLayoutProfile,
  resolveTouchOverlay,
  sanitizeTouchLayoutProfilesState,
  touchCapableDevice,
  touchFrameScale,
  sanitizeButtonOffsets,
  sanitizeClusterLayout,
  sanitizeTouchLayout,
  sanitizeTouchOverlay,
} from './controls';
import { DEFAULT_KEYBINDINGS, rebindKey } from './keybindings';
import { HERO_SKILL_IDS, SKILL_DEFINITIONS } from './config';
import type { CharacterId } from './types';
import { DEFAULT_SAVE, defaultShowTouchKeyHints, loadSave, persistSave } from '../save';

const HEROES: readonly CharacterId[] = ['yuki', 'ren', 'zeko', 'lumi', 'theo', 'vexa'];

describe('unified desktop & touch controls', () => {
  it('sanitizes and resolves touch overlay modes deterministically', () => {
    expect(sanitizeTouchOverlay('auto')).toBe('auto');
    expect(sanitizeTouchOverlay('on')).toBe('on');
    expect(sanitizeTouchOverlay('off')).toBe('off');
    expect(sanitizeTouchOverlay('invalid')).toBe('auto');
    expect(sanitizeTouchOverlay(undefined)).toBe('auto');

    expect(resolveTouchOverlay('auto', false)).toBe(false);
    expect(resolveTouchOverlay('auto', true)).toBe(true);
    expect(resolveTouchOverlay('on', false)).toBe(true);
    expect(resolveTouchOverlay('on', true)).toBe(true);
    expect(resolveTouchOverlay('off', false)).toBe(false);
    expect(resolveTouchOverlay('off', true)).toBe(false);

    // Hybrid devices: fine primary pointer but touch hardware present
    // (phone + Bluetooth keyboard, touchscreen laptop) must still mount
    // the overlay under `auto`; only truly touchless devices opt out.
    expect(touchCapableDevice(true, 0)).toBe(true);
    expect(touchCapableDevice(false, 5)).toBe(true);
    expect(touchCapableDevice(false, 0)).toBe(false);
    expect(resolveTouchOverlay('auto', touchCapableDevice(false, 5))).toBe(true);
    expect(resolveTouchOverlay('auto', touchCapableDevice(false, 0))).toBe(false);
  });

  it('scales touch clusters down on short frames, never below the floor', () => {
    expect(touchFrameScale(540)).toBe(1);
    expect(touchFrameScale(1080)).toBe(1);
    // Common landscape phones (390px tall) fit the stacked clusters at full
    // size (~222px at scale 1), so the frame factor stays 1 there — the
    // audit measured 33px direction buttons under the old 480 reference.
    expect(touchFrameScale(390)).toBe(1);
    expect(touchFrameScale(404)).toBe(1);
    // Genuinely short frames shrink toward the 380px reference, floored.
    expect(touchFrameScale(342)).toBeCloseTo(342 / 380, 5);
    expect(Math.round(140 * 1.4 * touchFrameScale(342))).toBe(176);
    expect(touchFrameScale(200)).toBe(0.7); // floor keeps buttons tappable
    expect(touchFrameScale(0)).toBe(1); // unmeasured frame: no scaling
  });

  it('builds complete hero controls with accurate cooldowns for all 6 heroes', () => {
    for (const hero of HEROES) {
      const controls = buildHeroControls(hero, DEFAULT_KEYBINDINGS);
      expect(controls.length).toBe(8);

      const byAction = new Map(controls.map((c) => [c.action, c]));
      expect(byAction.get('jump')?.group).toBe('utility');
      expect(byAction.get('heavy')?.cooldownDuration).toBe(HEAVY_COOLDOWN_SEC);
      expect(byAction.get('slash')?.group).toBe('primary');
      expect(byAction.get('dash')?.cooldownDuration).toBe(DASH_COOLDOWN_SEC);
      expect(byAction.get('ultimate')?.group).toBe('radial');

      for (const skillId of HERO_SKILL_IDS[hero]) {
        const ctrl = byAction.get(skillId);
        expect(ctrl).toBeDefined();
        expect(ctrl?.cooldownDuration).toBe(SKILL_DEFINITIONS[skillId].cooldown);
        expect(ctrl?.label).toBe(SKILL_DEFINITIONS[skillId].name);
      }
    }
  });

  it('propagates rebound keybindings into shared control labels and titles', () => {
    const rebound = rebindKey(
      rebindKey(DEFAULT_KEYBINDINGS, 'skill1', 'q'),
      'slash',
      'z',
    );
    const controls = buildHeroControls('yuki', rebound);
    const skill1 = controls.find((c) => c.action === 'frostCrescent');
    const slash = controls.find((c) => c.action === 'slash');

    expect(skill1?.keyLabel).toBe('Q');
    expect(skill1?.title).toBe('Frost Crescent (Q)');
    expect(slash?.keyLabel).toBe('Z');
    expect(slash?.title).toContain('(Z)');
  });

  it('defaults touch overlay preferences cleanly in save.ts', () => {
    expect(DEFAULT_SAVE.touchOverlay).toBe('auto');
    expect(DEFAULT_SAVE.showTouchKeyHints).toBe(true);
    expect(DEFAULT_SAVE.touchLayout).toEqual(defaultTouchLayoutForDevice());
    // In Node without localStorage, loadSave/persistSave must return defaults safely
    const loaded = loadSave();
    expect(loaded.touchOverlay).toBe('auto');
    expect(loaded.showTouchKeyHints).toBe(true);
    expect(loaded.touchLayout).toEqual(defaultTouchLayoutForDevice());
    expect(() => persistSave(loaded)).not.toThrow();
  });

  it('clamps customized touch layouts safely and flips horizontally for left-handed play', () => {
    const clamped = sanitizeTouchLayout({
      move: { xPct: -20, yPct: 120, scale: 9 },
      combat: { xPct: 200, yPct: -5, scale: 0.1 },
      utility: { xPct: Number.NaN, yPct: 80, scale: 1.05 },
      opacity: 0.05,
    });
    expect(clamped.move).toEqual({ xPct: 6, yPct: 94, scale: TOUCH_MAX_SCALE });
    expect(clamped.combat).toEqual({ xPct: 94, yPct: 14, scale: TOUCH_MIN_SCALE });
    expect(clamped.utility).toEqual({ xPct: DEFAULT_TOUCH_LAYOUT.utility.xPct, yPct: 80, scale: 1.05 });
    expect(clamped.opacity).toBe(TOUCH_MIN_OPACITY);

    const tooOpaque = sanitizeTouchLayout({ opacity: 5 });
    expect(tooOpaque.opacity).toBe(TOUCH_MAX_OPACITY);

    const flipped = flipTouchLayoutHorizontal(DEFAULT_TOUCH_LAYOUT);
    expect(flipped.move.xPct).toBe(100 - DEFAULT_TOUCH_LAYOUT.move.xPct);
    expect(flipped.combat.xPct).toBe(100 - DEFAULT_TOUCH_LAYOUT.combat.xPct);
    expect(flipped.utility.xPct).toBe(DEFAULT_TOUCH_LAYOUT.utility.xPct);
    expect(DEFAULT_TOUCH_LAYOUT.move.xPct).toBe(12); // unchanged

    for (const preset of Object.values(TOUCH_LAYOUT_PRESETS)) {
      // Every preset ships the default diagonal combat arrangement, so
      // sanitizing a preset returns it unchanged (offsets included).
      expect(sanitizeTouchLayout(preset)).toEqual(preset);
    }
    expect(DEFAULT_TOUCH_LAYOUT.buttonOffsets?.ultimate?.x).toBeGreaterThan(0);
    expect(DEFAULT_TOUCH_LAYOUT.buttonOffsets?.skill1?.y).toBeGreaterThan(0);
  });

  it('keeps whole clusters inside the frame with radius-aware bounds', () => {
    const small = { width: 568, height: 320 };
    // Combat chain extends up to 140px above its centre: y must rise to 43.75%.
    expect(sanitizeClusterLayout({ xPct: 94, yPct: 14, scale: 1 }, DEFAULT_TOUCH_LAYOUT.combat, { frame: small, clusterId: 'combat' }))
      .toEqual({ xPct: 89.44, yPct: 43.75, scale: 1 });
    // Move pad at max scale: 98px radius on a 568px frame pushes x in to 17.25%.
    expect(sanitizeClusterLayout({ xPct: 6, yPct: 94, scale: 1.4 }, DEFAULT_TOUCH_LAYOUT.move, { frame: small, clusterId: 'move' }))
      .toEqual({ xPct: 17.25, yPct: 69.38, scale: 1.4 });
    // Utility row on a wide phone: bottom clamp follows its 28px half-height.
    expect(sanitizeClusterLayout({ xPct: 50, yPct: 94, scale: 1 }, DEFAULT_TOUCH_LAYOUT.utility, { frame: { width: 915, height: 412 }, clusterId: 'utility' }))
      .toEqual({ xPct: 50, yPct: 93.2, scale: 1 });
    // Full-layout sanitize with a frame migrates only what would clip.
    const migrated = sanitizeTouchLayout(DEFAULT_TOUCH_LAYOUT, small);
    expect(migrated.move.xPct).toBe(12.32);
    expect(migrated.combat).toEqual(DEFAULT_TOUCH_LAYOUT.combat);
    expect(migrated.utility).toEqual(DEFAULT_TOUCH_LAYOUT.utility);
    // Without a frame, the legacy percentage box still applies.
    expect(sanitizeClusterLayout({ xPct: 94, yPct: 14, scale: 1 }, DEFAULT_TOUCH_LAYOUT.combat).xPct).toBe(94);
  });

  it('defaults touch key hints off only for coarse-primary devices', () => {
    const g = globalThis as { window?: unknown };
    const previous = g.window;
    try {
      g.window = { matchMedia: (query: string) => ({ matches: query.includes('coarse') }) };
      expect(defaultShowTouchKeyHints()).toBe(false);
      g.window = { matchMedia: (query: string) => ({ matches: query.includes('fine') }) };
      expect(defaultShowTouchKeyHints()).toBe(true);
      g.window = undefined;
      expect(defaultShowTouchKeyHints()).toBe(true);
    } finally {
      g.window = previous;
    }
  });

  it('seeds the compact preset on coarse-primary devices and large elsewhere', () => {
    const g = globalThis as { window?: unknown };
    const previous = g.window;
    try {
      g.window = { matchMedia: (query: string) => ({ matches: query.includes('coarse') }) };
      expect(defaultTouchLayoutForDevice()).toEqual(TOUCH_LAYOUT_PRESETS.compact);
      g.window = { matchMedia: (query: string) => ({ matches: query.includes('fine') }) };
      expect(defaultTouchLayoutForDevice()).toEqual(TOUCH_LAYOUT_PRESETS.large);
      g.window = undefined;
      expect(defaultTouchLayoutForDevice()).toEqual(TOUCH_LAYOUT_PRESETS.large);
    } finally {
      g.window = previous;
    }
  });

  it('sanitizes and mirrors individual per-button offsets across combat skills', () => {
    const offsets = sanitizeButtonOffsets({
      skill1: { x: 999, y: -999, scale: 2.5 },
      ultimate: { x: -42, y: 18, scale: 1.15 },
      slash: { x: 0, y: 0, scale: 1 }, // identity entry omitted
      unknown: { x: 10, y: 10, scale: 1 },
    });
    expect(offsets.skill1).toEqual({
      x: TOUCH_BUTTON_MAX_OFFSET,
      y: -TOUCH_BUTTON_MAX_OFFSET,
      scale: TOUCH_MAX_SCALE,
    });
    expect(offsets.ultimate).toEqual({ x: -42, y: 18, scale: 1.15 });
    expect(offsets.slash).toBeUndefined();

    const flipped = flipTouchLayoutHorizontal({
      ...DEFAULT_TOUCH_LAYOUT,
      buttonOffsets: offsets,
    });
    expect(flipped.buttonOffsets?.ultimate).toEqual({ x: 42, y: 18, scale: 1.15 });
    expect(flipped.buttonOffsets?.skill1?.x).toBe(-TOUCH_BUTTON_MAX_OFFSET);
  });

  it('maps all 5 painted skill icon slots for every hero', () => {
    for (const hero of HEROES) {
      const slots = buildHeroControls(hero, DEFAULT_KEYBINDINGS)
        .map((c) => c.iconSlot)
        .filter(Boolean);
      expect(slots).toEqual(['basic', 'skill1', 'skill2', 'skill3', 'ult']);
    }
  });
});


describe('touch customization: deadzone, stick mode, per-button opacity, profiles', () => {
  it('sanitizes deadzone and joystick mode with safe fallbacks', () => {
    const custom = sanitizeTouchLayout({ ...DEFAULT_TOUCH_LAYOUT, joystickDeadzone: 24, joystickMode: 'floating' });
    expect(custom.joystickDeadzone).toBe(24);
    expect(custom.joystickMode).toBe('floating');
    const clamped = sanitizeTouchLayout({ ...DEFAULT_TOUCH_LAYOUT, joystickDeadzone: 999, joystickMode: 'bogus' });
    expect(clamped.joystickDeadzone).toBe(36);
    expect(clamped.joystickMode).toBe('fixed');
    const missing = sanitizeTouchLayout({ ...DEFAULT_TOUCH_LAYOUT });
    expect(missing.joystickDeadzone).toBe(12);
    expect(missing.joystickMode).toBe('fixed');
    const ring = sanitizeTouchLayout({ ...DEFAULT_TOUCH_LAYOUT, joystickStyle: 'ring' });
    expect(ring.joystickStyle).toBe('ring');
    const bogusStyle = sanitizeTouchLayout({ ...DEFAULT_TOUCH_LAYOUT, joystickStyle: 'disc' });
    expect(bogusStyle.joystickStyle).toBe('plate');
    expect(missing.joystickStyle).toBe('plate');
  });

  it('sanitizes per-button opacity and keeps entries that only change opacity', () => {
    const offsets = sanitizeButtonOffsets({
      skill1: { x: 0, y: 0, scale: 1, opacity: 0.5 },
      skill2: { x: 10, y: 0, scale: 1, opacity: 0.1 },
      skill3: { x: 0, y: 0, scale: 1, opacity: 1 },
    });
    expect(offsets.skill1).toEqual({ x: 0, y: 0, scale: 1, opacity: 0.5 });
    expect(offsets.skill2?.opacity).toBe(TOUCH_MIN_OPACITY);
    expect(offsets.skill3).toBeUndefined();
  });

  it('flip preserves per-button opacity and joystick fields', () => {
    const flipped = flipTouchLayoutHorizontal({
      ...DEFAULT_TOUCH_LAYOUT,
      joystickDeadzone: 20,
      joystickMode: 'floating',
      buttonOffsets: { ultimate: { x: 12, y: 4, scale: 1.2, opacity: 0.6 } },
    });
    expect(flipped.buttonOffsets?.ultimate).toEqual({ x: -12, y: 4, scale: 1.2, opacity: 0.6 });
    expect(flipped.joystickDeadzone).toBe(20);
    expect(flipped.joystickMode).toBe('floating');
  });

  it('migrates a legacy single layout into a Default profile', () => {
    const legacy = sanitizeTouchLayout({ ...DEFAULT_TOUCH_LAYOUT, opacity: 0.5 });
    const state = sanitizeTouchLayoutProfilesState(undefined, undefined, undefined, legacy);
    expect(state.profiles).toHaveLength(1);
    expect(state.profiles[0].id).toBe('default');
    expect(state.profiles[0].layout.opacity).toBe(0.5);
    expect(state.activeId).toBe('default');
    expect(state.byHero).toEqual({});
  });

  it('validates profiles: caps at four, dedupes ids, repairs active and byHero', () => {
    const legacy = sanitizeTouchLayout(DEFAULT_TOUCH_LAYOUT);
    const mk = (id: string) => ({ id, name: id, layout: { ...DEFAULT_TOUCH_LAYOUT } });
    const state = sanitizeTouchLayoutProfilesState(
      [mk('a'), mk('a'), mk('b'), mk('c'), mk('d'), mk('e')],
      'missing',
      { yuki: 'b', ren: 'gone', zeko: 42 },
      legacy,
    );
    expect(state.profiles.map((p) => p.id)).toEqual(['a', 'b', 'c', 'd']);
    expect(state.activeId).toBe('a');
    expect(state.byHero).toEqual({ yuki: 'b' });
  });

  it('resolves the hero-assigned profile over the active one', () => {
    const legacy = sanitizeTouchLayout(DEFAULT_TOUCH_LAYOUT);
    const state = sanitizeTouchLayoutProfilesState(
      [
        { id: 'a', name: 'A', layout: { ...DEFAULT_TOUCH_LAYOUT, opacity: 0.4 } },
        { id: 'b', name: 'B', layout: { ...DEFAULT_TOUCH_LAYOUT, opacity: 0.9 } },
      ],
      'a',
      { gwyn: 'b' },
      legacy,
    );
    expect(resolveTouchLayoutProfile(state, 'gwyn').id).toBe('b');
    expect(resolveTouchLayoutProfile(state, 'yuki').id).toBe('a');
    expect(resolveTouchLayoutProfile(state, '').id).toBe('a');
  });

  it('names new profiles without collisions', () => {
    expect(nextTouchLayoutProfileName([])).toBe('Layout 1');
    const profiles = [
      { id: 'a', name: 'Layout 2', layout: DEFAULT_TOUCH_LAYOUT },
      { id: 'b', name: 'Layout 3', layout: DEFAULT_TOUCH_LAYOUT },
    ];
    expect(nextTouchLayoutProfileName(profiles)).toBe('Layout 4');
  });
});
