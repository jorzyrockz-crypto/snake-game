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

export interface TouchButtonOffset {
  /** Pixel offset X from the button's default slot inside its cluster (-320..320). */
  x: number;
  /** Pixel offset Y from the button's default slot inside its cluster (-320..320). */
  y: number;
  /** Optional individual scale multiplier (0.7..1.4). */
  scale: number;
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
export const TOUCH_MIN_OPACITY = 0.35;
export const TOUCH_MAX_OPACITY = 1.0;

export const DEFAULT_TOUCH_LAYOUT: TouchLayoutConfig = {
  move: { xPct: 12, yPct: 78, scale: 1.0 },
  combat: { xPct: 86, yPct: 77, scale: 1.0 },
  utility: { xPct: 50, yPct: 89, scale: 1.0 },
  opacity: 0.92,
  buttonOffsets: {},
};

export const TOUCH_LAYOUT_PRESETS: Readonly<Record<'default' | 'compact' | 'large', TouchLayoutConfig>> = {
  default: DEFAULT_TOUCH_LAYOUT,
  compact: {
    move: { xPct: 10, yPct: 82, scale: 0.84 },
    combat: { xPct: 88, yPct: 81, scale: 0.84 },
    utility: { xPct: 50, yPct: 91, scale: 0.86 },
    opacity: 0.78,
  },
  large: {
    move: { xPct: 14, yPct: 76, scale: 1.18 },
    combat: { xPct: 84, yPct: 75, scale: 1.16 },
    utility: { xPct: 50, yPct: 88, scale: 1.15 },
    opacity: 0.96,
  },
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
    const clampedX = round2(clamp(x, -TOUCH_BUTTON_MAX_OFFSET, TOUCH_BUTTON_MAX_OFFSET));
    const clampedY = round2(clamp(y, -TOUCH_BUTTON_MAX_OFFSET, TOUCH_BUTTON_MAX_OFFSET));
    const clampedScale = round2(clamp(scale, TOUCH_MIN_SCALE, TOUCH_MAX_SCALE));
    if (clampedX !== 0 || clampedY !== 0 || clampedScale !== 1) {
      result[slotId] = { x: clampedX, y: clampedY, scale: clampedScale };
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
  };
}

export function sanitizeClusterLayout(
  raw: unknown,
  fallback: TouchClusterLayout,
): TouchClusterLayout {
  if (!raw || typeof raw !== 'object') return { ...fallback };
  const rec = raw as Record<string, unknown>;
  const x = typeof rec.xPct === 'number' && Number.isFinite(rec.xPct) ? rec.xPct : fallback.xPct;
  const y = typeof rec.yPct === 'number' && Number.isFinite(rec.yPct) ? rec.yPct : fallback.yPct;
  const scale = typeof rec.scale === 'number' && Number.isFinite(rec.scale) ? rec.scale : fallback.scale;
  return {
    xPct: round2(clamp(x, 6, 94)),
    yPct: round2(clamp(y, 14, 94)),
    scale: round2(clamp(scale, TOUCH_MIN_SCALE, TOUCH_MAX_SCALE)),
  };
}

export function sanitizeTouchLayout(raw: unknown): TouchLayoutConfig {
  if (!raw || typeof raw !== 'object') return cloneTouchLayout(DEFAULT_TOUCH_LAYOUT);
  const rec = raw as Record<string, unknown>;
  const opacityRaw = typeof rec.opacity === 'number' && Number.isFinite(rec.opacity)
    ? rec.opacity
    : DEFAULT_TOUCH_LAYOUT.opacity;
  return {
    move: sanitizeClusterLayout(rec.move, DEFAULT_TOUCH_LAYOUT.move),
    combat: sanitizeClusterLayout(rec.combat, DEFAULT_TOUCH_LAYOUT.combat),
    utility: sanitizeClusterLayout(rec.utility, DEFAULT_TOUCH_LAYOUT.utility),
    opacity: round2(clamp(opacityRaw, TOUCH_MIN_OPACITY, TOUCH_MAX_OPACITY)),
    buttonOffsets: sanitizeButtonOffsets(rec.buttonOffsets),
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
  };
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
