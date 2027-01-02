import { BASIC_ATTACK_NAMES, CHARACTERS, HERO_SKILL_IDS, SKILL_DEFINITIONS } from './config';
import { formatKeyLabel, type Keybindings } from './keybindings';
import type { CharacterId, SkillId } from './types';

export type TouchOverlayMode = 'auto' | 'on' | 'off';

export type TouchClusterId = 'move' | 'combat' | 'utility';

export type TouchButtonSlotId =
  | 'slash'
  | 'dash'
  | 'skill1'
  | 'skill2'
  | 'skill3'
  | 'ultimate'
  | 'jump'
  | 'heavy';

export type TouchJoystickMode = 'fixed' | 'floating';
export type TouchJoystickStyle = 'plate' | 'ring';

export interface TouchButtonOffset {
  /** Pixel offset X from the button's default slot inside its cluster (-320..320). */
  x: number;
  /** Pixel offset Y from the button's default slot inside its cluster (-320..320). */
  y: number;
  /** Optional individual scale multiplier (0.7..1.4). */
  scale: number;
  /** Optional opacity multiplier (0.35..1), multiplied with the global overlay opacity. */
  opacity?: number;
}

export type TouchButtonOffsetsMap = Partial<Record<TouchButtonSlotId, TouchButtonOffset>>;

export type TouchSkillIconSlot = 'basic' | 'skill1' | 'skill2' | 'skill3' | 'ult';

export interface TouchClusterLayout {
  /** Horizontal center position as percentage of the 16:9 overlay box (6..94). */
  xPct: number;
  /** Vertical center position as percentage of the 16:9 overlay box (14..94). */
  yPct: number;
  /** Uniform scale multiplier (0.7..1.4). */
  scale: number;
}

export interface TouchLayoutConfig {
  move: TouchClusterLayout;
  combat: TouchClusterLayout;
  utility: TouchClusterLayout;
  /** Overall overlay opacity (0.35..1.0). */
  opacity: number;
  /** Optional per-button drag/scale offsets (hero-agnostic slot IDs). */
  buttonOffsets?: TouchButtonOffsetsMap;
  /** Joystick deadzone in px (4..36, default 12). */
  joystickDeadzone?: number;
  /** Joystick origin: fixed pad centre, or floating (stick spawns at the thumb). */
  joystickMode?: TouchJoystickMode;
  /** Joystick pad finish: filled 'plate' (default) or see-through 'ring'. */
  joystickStyle?: TouchJoystickStyle;
}

export type CombatControlAction = 'jump' | 'slash' | 'heavy' | 'ultimate' | 'dash' | SkillId;

export interface HeroControlDescriptor {
  action: CombatControlAction;
  slotId: TouchButtonSlotId;
  label: string;
  shortLabel: string;
  keyLabel: string;
  title: string;
  group: 'utility' | 'primary' | 'radial';
  cooldownDuration: number;
  /** Matching painted icon slot under public/resources/skills/{hero}-{slot}.webp */
  iconSlot?: TouchSkillIconSlot;
  /** Fallback glyph when no painted icon exists or fails to load. */
  glyph: string;
}

export const TOUCH_BUTTON_SLOT_IDS: readonly TouchButtonSlotId[] = [
  'slash',
  'dash',
  'skill1',
  'skill2',
  'skill3',
  'ultimate',
  'jump',
  'heavy',
];

export const TOUCH_BUTTON_SLOT_LABELS: Record<TouchButtonSlotId, string> = {
  slash: 'Attack',
  dash: 'Dash',
  skill1: 'Skill 1',
  skill2: 'Skill 2',
  skill3: 'Skill 3',
  ultimate: 'Ultimate',
  jump: 'Jump',
  heavy: 'Heavy',
};

export const TOUCH_BUTTON_MAX_OFFSET = 320;

export const DASH_COOLDOWN_SEC = 1.1;
export const HEAVY_COOLDOWN_SEC = 1.1;

export const TOUCH_MIN_SCALE = 0.7;
export const TOUCH_MAX_SCALE = 1.4;
/** Design height (canvas px) the fixed-size touch clusters are authored for.
 *  Retuned 480 -> 380 after a live 844x390 audit measured direction buttons
 *  at 33px and skill medallions at 40px (44/58px bases x 0.75-0.81 frame
 *  factor): the stacked clusters total only ~222px at scale 1, so common
 *  landscape phones fit full size comfortably and only genuinely short
 *  frames (<380px) shrink. */
export const TOUCH_FRAME_REFERENCE_HEIGHT = 380;
/** Smallest frame factor applied on short screens (keeps buttons tappable). */
export const TOUCH_FRAME_MIN_SCALE = 0.7;
/** Joystick deadzone bounds (px of travel before a direction engages). */
export const TOUCH_DEADZONE_MIN = 4;
export const TOUCH_DEADZONE_MAX = 36;
export const TOUCH_DEADZONE_DEFAULT = 12;

/**
 * Viewport-aware factor for cluster rendering: on a short landscape phone
 * (~390-430px tall) the fixed-px clusters (140px joystick, 88px attack)
 * would otherwise cover half the screen at scale 1. Short frames shrink
 * proportionally toward the 380px design height; tall frames stay at 1.
 * The saved layout scale is untouched — this only affects rendering.
 * The floor/reference were raised after a touch audit measured skill
 * buttons at ~30-35px on phone landscape tiers (58px base × 0.84 compact
 * layout × frame factor) — well under a comfortable touch target.
 */
export function touchFrameScale(frameHeightPx: number): number {
  if (!Number.isFinite(frameHeightPx) || frameHeightPx <= 0) return 1;
  return Math.max(TOUCH_FRAME_MIN_SCALE, Math.min(1, frameHeightPx / TOUCH_FRAME_REFERENCE_HEIGHT));
}
export const TOUCH_MIN_OPACITY = 0.35;
export const TOUCH_MAX_OPACITY = 1.0;

/**
 * Default combat arrangement: a diagonal chain from ATTACK — skill1 at
 * its lower-left, skill2/skill3 stepping up, ultimate at the top-right.
 * Encoded as per-button offsets on top of the classic radial arc slots
 * (see RADIAL_SLOTS in TouchControls.tsx) rather than by moving the
 * slots themselves, so layouts saved before this default existed keep
 * rendering exactly where their owners dragged them.
 */
const DEFAULT_COMBAT_BUTTON_OFFSETS: TouchButtonOffsetsMap = {
  skill1: { x: -6, y: 75, scale: 1 },
  skill2: { x: -35, y: 56, scale: 1 },
  skill3: { x: -48, y: 16, scale: 1 },
  ultimate: { x: 104, y: 45, scale: 1 },
};

export const DEFAULT_TOUCH_LAYOUT: TouchLayoutConfig = {
  move: { xPct: 12, yPct: 78, scale: 1.0 },
  combat: { xPct: 86, yPct: 77, scale: 1.0 },
  utility: { xPct: 50, yPct: 89, scale: 1.0 },
  opacity: 0.92,
  buttonOffsets: DEFAULT_COMBAT_BUTTON_OFFSETS,
  joystickDeadzone: TOUCH_DEADZONE_DEFAULT,
  joystickMode: 'fixed',
  joystickStyle: 'plate',
};

export const TOUCH_LAYOUT_PRESETS: Readonly<Record<'default' | 'compact' | 'large', TouchLayoutConfig>> = {
  default: DEFAULT_TOUCH_LAYOUT,
  compact: {
    move: { xPct: 10, yPct: 82, scale: 0.84 },
    combat: { xPct: 88, yPct: 81, scale: 0.84 },
    utility: { xPct: 50, yPct: 91, scale: 0.86 },
    opacity: 0.78,
    buttonOffsets: DEFAULT_COMBAT_BUTTON_OFFSETS,
    joystickDeadzone: TOUCH_DEADZONE_DEFAULT,
    joystickMode: 'fixed',
    joystickStyle: 'plate',
  },
  large: {
    move: { xPct: 14, yPct: 76, scale: 1.18 },
    combat: { xPct: 84, yPct: 75, scale: 1.16 },
    utility: { xPct: 50, yPct: 88, scale: 1.15 },
    opacity: 0.96,
    buttonOffsets: DEFAULT_COMBAT_BUTTON_OFFSETS,
    joystickDeadzone: TOUCH_DEADZONE_DEFAULT,
    joystickMode: 'fixed',
    joystickStyle: 'plate',
  },
};

/**
 * Device default for first-run layouts and editor resets: the Compact
 * preset on coarse-primary (touch-first) devices, Large elsewhere
 * (desktop/fine-pointer). Existing saved layouts are never migrated —
 * this only seeds new saves and the editor's Reset All.
 */
export function defaultTouchLayoutForDevice(): TouchLayoutConfig {
  const canQueryPointer = typeof window !== 'undefined' && typeof window.matchMedia === 'function';
  const coarsePrimary = canQueryPointer ? window.matchMedia('(pointer: coarse)').matches : false;
  const finePrimary = canQueryPointer ? window.matchMedia('(pointer: fine)').matches : false;
  return cloneTouchLayout(coarsePrimary && !finePrimary ? TOUCH_LAYOUT_PRESETS.compact : TOUCH_LAYOUT_PRESETS.large);
}

export interface TouchFrameSize {
  width: number;
  height: number;
}

export interface TouchClusterBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

/**
 * Content extents (CSS px at scale 1) of each cluster around its centre.
 * Move is the 140px pad; combat is the diagonal skill chain (extents
 * measured from the radial slots + default button offsets + medallion
 * radii, hence asymmetric); utility is the two-button row. Used to keep
 * whole clusters inside the touch frame.
 */
export const TOUCH_CLUSTER_BOUNDS: Record<TouchClusterId, TouchClusterBounds> = {
  move: { minX: -70, maxX: 70, minY: -70, maxY: 70 },
  combat: { minX: -130, maxX: 60, minY: -140, maxY: 48 },
  utility: { minX: -72, maxX: 72, minY: -28, maxY: 28 },
};

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function sanitizeButtonOffsets(raw: unknown): TouchButtonOffsetsMap {
  if (!raw || typeof raw !== 'object') return {};
  const source = raw as Record<string, unknown>;
  const result: TouchButtonOffsetsMap = {};
  for (const slotId of TOUCH_BUTTON_SLOT_IDS) {
    const entry = source[slotId];
    if (!entry || typeof entry !== 'object') continue;
    const rec = entry as Record<string, unknown>;
    const x = typeof rec.x === 'number' && Number.isFinite(rec.x) ? rec.x : 0;
    const y = typeof rec.y === 'number' && Number.isFinite(rec.y) ? rec.y : 0;
    const scale = typeof rec.scale === 'number' && Number.isFinite(rec.scale) ? rec.scale : 1;
    const opacity = typeof rec.opacity === 'number' && Number.isFinite(rec.opacity)
      ? round2(clamp(rec.opacity, TOUCH_MIN_OPACITY, TOUCH_MAX_OPACITY))
      : 1;
    const clampedX = round2(clamp(x, -TOUCH_BUTTON_MAX_OFFSET, TOUCH_BUTTON_MAX_OFFSET));
    const clampedY = round2(clamp(y, -TOUCH_BUTTON_MAX_OFFSET, TOUCH_BUTTON_MAX_OFFSET));
    const clampedScale = round2(clamp(scale, TOUCH_MIN_SCALE, TOUCH_MAX_SCALE));
    if (clampedX !== 0 || clampedY !== 0 || clampedScale !== 1 || opacity !== 1) {
      const entry: TouchButtonOffset = { x: clampedX, y: clampedY, scale: clampedScale };
      if (opacity !== 1) entry.opacity = opacity;
      result[slotId] = entry;
    }
  }
  return result;
}

export function cloneTouchLayout(layout: TouchLayoutConfig): TouchLayoutConfig {
  const clonedOffsets: TouchButtonOffsetsMap = {};
  if (layout.buttonOffsets) {
    for (const [k, v] of Object.entries(layout.buttonOffsets)) {
      if (v) clonedOffsets[k as TouchButtonSlotId] = { ...v };
    }
  }
  return {
    move: { ...layout.move },
    combat: { ...layout.combat },
    utility: { ...layout.utility },
    opacity: layout.opacity,
    buttonOffsets: clonedOffsets,
    joystickDeadzone: layout.joystickDeadzone,
    joystickMode: layout.joystickMode,
    joystickStyle: layout.joystickStyle,
  };
}

export interface SanitizeClusterOptions {
  frame?: TouchFrameSize;
  clusterId?: TouchClusterId;
}

export function sanitizeClusterLayout(
  raw: unknown,
  fallback: TouchClusterLayout,
  options?: SanitizeClusterOptions,
): TouchClusterLayout {
  if (!raw || typeof raw !== 'object') return { ...fallback };
  const rec = raw as Record<string, unknown>;
  const x = typeof rec.xPct === 'number' && Number.isFinite(rec.xPct) ? rec.xPct : fallback.xPct;
  const y = typeof rec.yPct === 'number' && Number.isFinite(rec.yPct) ? rec.yPct : fallback.yPct;
  const scale = typeof rec.scale === 'number' && Number.isFinite(rec.scale) ? rec.scale : fallback.scale;
  const scaleClamped = clamp(scale, TOUCH_MIN_SCALE, TOUCH_MAX_SCALE);
  let minX = 6;
  let maxX = 94;
  let minY = 14;
  let maxY = 94;
  const frame = options?.frame;
  const bounds = options?.clusterId ? TOUCH_CLUSTER_BOUNDS[options.clusterId] : undefined;
  if (frame && bounds && frame.width > 0 && frame.height > 0) {
    const fMinX = (-bounds.minX * scaleClamped / frame.width) * 100;
    const fMaxX = ((frame.width - bounds.maxX * scaleClamped) / frame.width) * 100;
    const fMinY = (-bounds.minY * scaleClamped / frame.height) * 100;
    const fMaxY = ((frame.height - bounds.maxY * scaleClamped) / frame.height) * 100;
    minX = Math.max(minX, fMinX);
    maxX = Math.min(maxX, fMaxX);
    minY = Math.max(minY, fMinY);
    maxY = Math.min(maxY, fMaxY);
    if (minX > maxX) minX = maxX = clamp((fMinX + fMaxX) / 2, 6, 94);
    if (minY > maxY) minY = maxY = clamp((fMinY + fMaxY) / 2, 14, 94);
  }
  return {
    xPct: round2(clamp(x, minX, maxX)),
    yPct: round2(clamp(y, minY, maxY)),
    scale: round2(scaleClamped),
  };
}

export function sanitizeTouchLayout(raw: unknown, frame?: TouchFrameSize): TouchLayoutConfig {
  if (!raw || typeof raw !== 'object') return cloneTouchLayout(DEFAULT_TOUCH_LAYOUT);
  const rec = raw as Record<string, unknown>;
  const opacityRaw = typeof rec.opacity === 'number' && Number.isFinite(rec.opacity)
    ? rec.opacity
    : DEFAULT_TOUCH_LAYOUT.opacity;
  return {
    move: sanitizeClusterLayout(rec.move, DEFAULT_TOUCH_LAYOUT.move, { frame, clusterId: 'move' }),
    combat: sanitizeClusterLayout(rec.combat, DEFAULT_TOUCH_LAYOUT.combat, { frame, clusterId: 'combat' }),
    utility: sanitizeClusterLayout(rec.utility, DEFAULT_TOUCH_LAYOUT.utility, { frame, clusterId: 'utility' }),
    opacity: round2(clamp(opacityRaw, TOUCH_MIN_OPACITY, TOUCH_MAX_OPACITY)),
    buttonOffsets: sanitizeButtonOffsets(rec.buttonOffsets),
    joystickDeadzone: round2(clamp(
      typeof rec.joystickDeadzone === 'number' && Number.isFinite(rec.joystickDeadzone)
        ? rec.joystickDeadzone
        : TOUCH_DEADZONE_DEFAULT,
      TOUCH_DEADZONE_MIN,
      TOUCH_DEADZONE_MAX,
    )),
    joystickMode: rec.joystickMode === 'floating' ? 'floating' : 'fixed',
    joystickStyle: rec.joystickStyle === 'ring' ? 'ring' : 'plate',
  };
}

/** Swap Move & Combat horizontally for comfortable left-handed play. */
export function flipTouchLayoutHorizontal(layout: TouchLayoutConfig): TouchLayoutConfig {
  const flippedOffsets: TouchButtonOffsetsMap = {};
  if (layout.buttonOffsets) {
    for (const [k, v] of Object.entries(layout.buttonOffsets)) {
      if (!v) continue;
      flippedOffsets[k as TouchButtonSlotId] = {
        x: round2(-v.x),
        y: v.y,
        scale: v.scale,
        ...(v.opacity !== undefined ? { opacity: v.opacity } : {}),
      };
    }
  }
  return {
    move: {
      xPct: round2(clamp(100 - layout.move.xPct, 6, 94)),
      yPct: layout.move.yPct,
      scale: layout.move.scale,
    },
    combat: {
      xPct: round2(clamp(100 - layout.combat.xPct, 6, 94)),
      yPct: layout.combat.yPct,
      scale: layout.combat.scale,
    },
    utility: {
      xPct: round2(clamp(100 - layout.utility.xPct, 6, 94)),
      yPct: layout.utility.yPct,
      scale: layout.utility.scale,
    },
    opacity: layout.opacity,
    buttonOffsets: flippedOffsets,
    joystickDeadzone: layout.joystickDeadzone,
    joystickMode: layout.joystickMode,
    joystickStyle: layout.joystickStyle,
  };
}

/* ------------------------------------------------------------------ */
/* Named layout profiles + per-hero assignment                        */
/* ------------------------------------------------------------------ */

export interface TouchLayoutProfile {
  id: string;
  name: string;
  layout: TouchLayoutConfig;
}

export interface TouchLayoutProfilesState {
  profiles: TouchLayoutProfile[];
  activeId: string;
  byHero: Record<string, string>;
}

export const TOUCH_PROFILE_MAX = 4;

export function createTouchLayoutProfileId(): string {
  return `tp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function sanitizeProfileName(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim().replace(/\s+/g, ' ').slice(0, 24);
  return trimmed || fallback;
}

export function nextTouchLayoutProfileName(profiles: readonly TouchLayoutProfile[]): string {
  let n = profiles.length + 1;
  let name = `Layout ${n}`;
  while (profiles.some((p) => p.name === name)) {
    n += 1;
    name = `Layout ${n}`;
  }
  return name;
}

/**
 * Validate/repair the stored profile set. Legacy saves only carry a single
 * `touchLayout`; it becomes the "Default" profile so existing players keep
 * their exact setup untouched.
 */
export function sanitizeTouchLayoutProfilesState(
  rawProfiles: unknown,
  rawActiveId: unknown,
  rawByHero: unknown,
  legacyLayout: TouchLayoutConfig,
): TouchLayoutProfilesState {
  const profiles: TouchLayoutProfile[] = [];
  if (Array.isArray(rawProfiles)) {
    const seen = new Set<string>();
    for (const entry of rawProfiles) {
      if (profiles.length >= TOUCH_PROFILE_MAX) break;
      if (!entry || typeof entry !== 'object') continue;
      const rec = entry as Record<string, unknown>;
      const id = typeof rec.id === 'string' ? rec.id.trim().slice(0, 40) : '';
      if (!id || seen.has(id)) continue;
      seen.add(id);
      profiles.push({
        id,
        name: sanitizeProfileName(rec.name, `Layout ${profiles.length + 1}`),
        layout: rec.layout && typeof rec.layout === 'object'
          ? sanitizeTouchLayout(rec.layout)
          : cloneTouchLayout(legacyLayout),
      });
    }
  }
  if (profiles.length === 0) {
    profiles.push({ id: 'default', name: 'Default', layout: cloneTouchLayout(legacyLayout) });
  }
  const activeId = typeof rawActiveId === 'string' && profiles.some((p) => p.id === rawActiveId)
    ? rawActiveId
    : profiles[0].id;
  const byHero: Record<string, string> = {};
  if (rawByHero && typeof rawByHero === 'object') {
    for (const [hero, profileId] of Object.entries(rawByHero as Record<string, unknown>)) {
      if (!hero || hero.length > 32) continue;
      if (typeof profileId === 'string' && profiles.some((p) => p.id === profileId)) {
        byHero[hero] = profileId;
      }
    }
  }
  return { profiles, activeId, byHero };
}

/** The profile whose layout is in effect for a hero: their assignment if
 *  any, otherwise the active profile. */
export function resolveTouchLayoutProfile(
  state: TouchLayoutProfilesState,
  heroId: string,
): TouchLayoutProfile {
  const assignedId = heroId ? state.byHero[heroId] : undefined;
  const assigned = assignedId ? state.profiles.find((p) => p.id === assignedId) : undefined;
  if (assigned) return assigned;
  return state.profiles.find((p) => p.id === state.activeId)
    ?? state.profiles[0]
    ?? { id: 'default', name: 'Default', layout: cloneTouchLayout(DEFAULT_TOUCH_LAYOUT) };
}

const SHORT_SKILL_LABELS: Partial<Record<SkillId, string>> = {
  frostCrescent: 'Crescent',
  glacialSpire: 'Spire',
  blizzardTempest: 'Tempest',
  blazingLunge: 'Lunge',
  flameWheel: 'Wheel',
  dragonsBreath: 'Dragon',
  voltDash: 'Volt',
  stormbellSpin: 'Spin',
  cracklingBarrage: 'Barrage',
  spiritBloomBarrage: 'Bloom',
  spiritLattice: 'Lattice',
  faerieWard: 'Ward',
  spiritFistBarrage: 'Barrage',
  seismicCounter: 'Counter',
  earthAegis: 'Aegis',
  shadowBlink: 'Blink',
  crescentSweep: 'Sweep',
  hallOfMirrors: 'Mirrors',
  blossomSnare: 'Snare',
  starfallRibbon: 'Ribbon',
  dreamstepBloom: 'Bloom',
};

export function sanitizeTouchOverlay(raw: unknown): TouchOverlayMode {
  if (raw === 'on' || raw === 'off' || raw === 'auto') return raw;
  return 'auto';
}

export function resolveTouchOverlay(mode: TouchOverlayMode, deviceHasTouch: boolean): boolean {
  if (mode === 'on') return true;
  if (mode === 'off') return false;
  return deviceHasTouch;
}

/**
 * True when the device can produce touch input at all: a coarse primary
 * pointer (phones/tablets) OR any touch points (fine-primary hybrids such
 * as a phone with a Bluetooth keyboard, a tablet with a keyboard case, or
 * a touchscreen laptop). This is what lets `auto` mount the overlay on
 * hybrid devices instead of waiting for the first actual touch.
 */
export function touchCapableDevice(coarsePrimary: boolean, maxTouchPoints: number): boolean {
  return coarsePrimary || maxTouchPoints > 0;
}

/**
 * Single source of truth for hero combat actions shared across Desktop HUD,
 * battle footer shortcuts, and the on-screen Touch Controls overlay.
 */
export function buildHeroControls(
  char: CharacterId,
  keybindings: Keybindings,
): HeroControlDescriptor[] {
  const basicName = BASIC_ATTACK_NAMES[char];
  const ultName = CHARACTERS[char].ultimate.replace(' (Shadow Burst)', '');
  const skillIds = HERO_SKILL_IDS[char];

  const slashKey = formatKeyLabel(keybindings.slash);
  const heavyKey = formatKeyLabel(keybindings.heavy);
  const jumpKey = formatKeyLabel(keybindings.jump);
  const dashKey = formatKeyLabel(keybindings.dash);
  const ultKey = formatKeyLabel(keybindings.ultimate);

  const controls: HeroControlDescriptor[] = [
    {
      action: 'jump',
      slotId: 'jump',
      label: 'Jump',
      shortLabel: 'JUMP',
      keyLabel: jumpKey,
      title: `Jump (${jumpKey})`,
      group: 'utility',
      cooldownDuration: 0,
      glyph: '⤴',
    },
    {
      action: 'heavy',
      slotId: 'heavy',
      label: 'Heavy Slash',
      shortLabel: 'HEAVY',
      keyLabel: heavyKey,
      title: `Heavy Slash (${heavyKey})`,
      group: 'utility',
      cooldownDuration: HEAVY_COOLDOWN_SEC,
      glyph: '⚔',
    },
    {
      action: 'slash',
      slotId: 'slash',
      label: basicName,
      shortLabel: 'ATTACK',
      keyLabel: slashKey,
      title: `${basicName} (${slashKey})`,
      group: 'primary',
      cooldownDuration: 0,
      iconSlot: 'basic',
      glyph: '⚔',
    },
    {
      action: 'dash',
      slotId: 'dash',
      label: 'Dash',
      shortLabel: 'DASH',
      keyLabel: dashKey,
      title: `Dash (${dashKey})`,
      group: 'radial',
      cooldownDuration: DASH_COOLDOWN_SEC,
      glyph: '»',
    },
  ];

  const skillKeyActions: readonly (keyof Keybindings)[] = ['skill1', 'skill2', 'skill3'];
  const skillIconSlots: readonly TouchSkillIconSlot[] = ['skill1', 'skill2', 'skill3'];
  const skillSlotIds: readonly TouchButtonSlotId[] = ['skill1', 'skill2', 'skill3'];
  const skillGlyphs: readonly string[] = ['◈', '◆', '✦'];
  skillIds.forEach((skillId, idx) => {
    const def = SKILL_DEFINITIONS[skillId];
    const keyLabel = formatKeyLabel(keybindings[skillKeyActions[idx] ?? 'skill1']);
    controls.push({
      action: skillId,
      slotId: skillSlotIds[idx] ?? 'skill1',
      label: def.name,
      shortLabel: SHORT_SKILL_LABELS[skillId] ?? def.name,
      keyLabel,
      title: `${def.name} (${keyLabel})`,
      group: 'radial',
      cooldownDuration: def.cooldown,
      iconSlot: skillIconSlots[idx],
      glyph: skillGlyphs[idx] ?? '◈',
    });
  });

  controls.push({
    action: 'ultimate',
    slotId: 'ultimate',
    label: ultName,
    shortLabel: 'ULT',
    keyLabel: ultKey,
    title: `${ultName} (${ultKey})`,
    group: 'radial',
    cooldownDuration: 0,
    iconSlot: 'ult',
    glyph: '✧',
  });

  return controls;
}
