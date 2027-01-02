// Companion pet configs (fully automatic — zero extra inputs).
// Pebble is the first playable pet, bonded to Theo. The PetConfig shape is
// deliberately generic so future pets (hero-exclusive or equippable) can run
// on the same PetState entity, update loop, and renderer without new code.
//
// Adaptations from the design stub to this codebase:
// - atlas.path uses the shipped atlas filename (theo-pebble-pet-atlas-v2.webp),
//   matching the PEBBLE_PET registry entry in config.ts used by the loader.
// - assist damage is damageMultiplier × the bonded hero's basic damage
//   (0.35 × Theo's 19 = 7), spawn timing is assistAnimSec/spawnDelaySec.

export type PetId =
  | 'pebble'
  | 'grimm'
  | 'frost-wisp'
  | 'ember-pup'
  | 'spark-kit'
  | 'lotus-moth'
  | 'petal-crane'
  | 'ruby-owl'
  | 'mochi'
  | 'kurobo'
  | 'raijin-ko'
  | 'vesper'
  | 'kori-bi'
  | 'silkie'
  | 'chibi-kage';

export type PetAnimState = 'idle' | 'follow' | 'assist' | 'sync';

export interface PetConfig {
  id: PetId;
  name: string;
  title: string;
  /** Optional 1-line world-building lore shown inside Pet Sanctuary. */
  lore?: string;
  element: 'earth' | 'fire' | 'ice' | 'lightning' | 'spirit' | 'shadow';
  mode: 'automatic';
  followOffset: { x: number; y: number };
  scale: number;
  /** Optional signature hero paired with this pet for an extra Signature Bond effect. */
  signatureHeroId?: string;
  /** Optional Story Chapter / Abyss Stage (1–7) where this Stage Pet's fragments drop. */
  sourceStage?: number;
  signatureBond?: {
    id: string;
    name: string;
    description: string;
    bonusMaxHpPct?: number;
    bonusSpeedPct?: number;
    bonusCritChance?: number;
    syncShieldBonusPct?: number;
  };
  passive: {
    id: string;
    name: string;
    bonusMaxHpPct: number;
    staggerResistPct: number;
    /** Bonded-hero movement speed bonus (Grimm's Guile); absent = none. */
    bonusSpeedPct?: number;
    /** Bonded-hero crit chance 0-1 (Grimm's Guile); absent = none. */
    critChance?: number;
  };
  assist: {
    id: string;
    name: string;
    cooldownSec: number;
    rangePx: number;
    spawnFrameIndex: number;
    damageMultiplier: number;
    /** How the assist lands: Pebble lobs a stone, Grimm blinks in with a claw pounce. */
    behavior?: 'toss' | 'pounce';
    debuffTag: 'earth_mark' | 'hex' | 'chill' | 'ignite' | 'vuln' | 'gust' | 'shock';
    debuffBonusDamagePct: number;
    debuffDurationSec: number;
    /** Floating combat-text caption on a landed assist (defaults per pet). */
    label?: string;
    /** Burst/shot accent color for generic companion visuals. */
    accentColor?: string;
  };
  sync: {
    id: string;
    name: string;
    triggersOn: Array<'s3' | 'ultimate'>;
    internalCooldownSec: number;
    shieldPctMaxHp: number;
    bonusEnergy: number;
    radiusPx: number;
  };
  atlas: {
    asset: string;
    path: string;
    grid: { cols: number; rows: number };
    rows: Record<PetAnimState, number>;
  };
  /**
   * Optional per-pet sheet playback. Every field falls back to the original
   * Pebble timing, so pets without an override render exactly as before.
   */
  anim?: {
    /** Idle bob loop rate (default 2fps). */
    idleFps?: number;
    /** Follow/glide loop rate (default 10fps). */
    followFps?: number;
    /** Sync one-shot rate; the sequence holds its last frame (default 5fps). */
    syncFps?: number;
    /** Sync frame order played once per sync window (default: alternate 2/3). */
    syncFrames?: number[];
    /** Length of the sync window the sequence is spread over (default 0.9s). */
    syncAnimSec?: number;
    /** First assist frame to play (default 0 = the whole row). */
    assistStartFrame?: number;
  };
  /**
   * Ambient idle garnish shed while trailing the hero (snow, embers,
   * pollen...). Absent = no ambient motes.
   */
  quirk?: {
    /** Seconds between puffs. */
    interval: number;
    color: string;
    count: number;
    /** True: motes rise like embers/wisps. False: they drift down (snow/petals). */
    rise: boolean;
  };
}

export const PET_CONFIGS: Record<PetId, PetConfig> = {
  pebble: {
    id: 'pebble',
    name: 'Pebble',
    title: 'Earth-Sprite Guardian',
    element: 'earth',
    mode: 'automatic',
    followOffset: { x: -46, y: -38 },
    scale: 0.42,
    signatureHeroId: 'theo',
    signatureBond: {
      id: 'mountains_vow',
      name: "Mountain's Vow",
      description: '+6% Max HP & +25% stronger Earth-Spirit Resonance shield',
      bonusMaxHpPct: 0.06,
      syncShieldBonusPct: 0.25,
    },
    passive: {
      id: 'mossy_bulwark',
      name: 'Mossy Bulwark',
      bonusMaxHpPct: 0.08,
      staggerResistPct: 0.15,
    },
    assist: {
      id: 'jade_stone_toss',
      name: 'Jade Stone Toss',
      cooldownSec: 4.5,
      rangePx: 340,
      spawnFrameIndex: 2,
      damageMultiplier: 0.35,
      debuffTag: 'earth_mark',
      debuffBonusDamagePct: 0.12,
      debuffDurationSec: 3.0,
    },
    sync: {
      id: 'earth_spirit_resonance',
      name: 'Earth-Spirit Resonance',
      triggersOn: ['s3', 'ultimate'],
      internalCooldownSec: 10.0,
      shieldPctMaxHp: 0.1,
      bonusEnergy: 8,
      radiusPx: 120,
    },
    atlas: {
      asset: 'pebblePet',
      path: 'theo-pebble-pet-atlas-v2.webp',
      grid: { cols: 4, rows: 4 },
      rows: {
        idle: 0,
        follow: 1,
        assist: 2,
        sync: 3,
      },
    },
    quirk: { interval: 2.6, color: '#6ee7b7', count: 2, rise: false },
  },
  grimm: {
    id: 'grimm',
    name: 'Grimm',
    title: 'Shadow-Cat Familiar',
    element: 'shadow',
    mode: 'automatic',
    followOffset: { x: -54, y: -34 },
    scale: 0.38,
    signatureHeroId: 'vexa',
    signatureBond: {
      id: 'lunar_pact',
      name: 'Lunar Pact',
      description: '+4% Crit Chance & +3% Movement Speed',
      bonusCritChance: 0.04,
      bonusSpeedPct: 0.03,
    },
    passive: {
      id: 'nightstalkers_guile',
      name: "Nightstalker's Guile",
      bonusMaxHpPct: 0,
      staggerResistPct: 0,
      bonusSpeedPct: 0.06,
      critChance: 0.08,
    },
    assist: {
      id: 'shadow_pounce',
      name: 'Shadow Pounce',
      cooldownSec: 4.0,
      rangePx: 340,
      spawnFrameIndex: 0,
      damageMultiplier: 0.5,
      behavior: 'pounce',
      debuffTag: 'hex',
      debuffBonusDamagePct: 0,
      debuffDurationSec: 4.0,
    },
    sync: {
      id: 'eclipse_howl',
      name: 'Eclipse Howl',
      triggersOn: ['s3', 'ultimate'],
      internalCooldownSec: 10.0,
      shieldPctMaxHp: 0,
      bonusEnergy: 8,
      radiusPx: 150,
    },
    atlas: {
      asset: 'grimmPet',
      path: 'vexa-grimm-pet-atlas.webp',
      grid: { cols: 4, rows: 4 },
      rows: {
        idle: 0,
        follow: 1,
        assist: 2,
        sync: 3,
      },
    },
    // Supplied Grimm sheet: row 0 floating bob with orbiting wisps (0-3),
    // row 1 wing-swept glide (4-7), row 2 Shadow Pounce — claw charge, lunge,
    // violet claw slash, rebound (8-11), row 3 Eclipse Howl — gather, eye/crescent
    // flare, expanding eclipse ring (12-15). The pounce damage lands the instant
    // Grimm blinks in, so playback starts on the lunge and the slash frame reads
    // as the impact; the Eclipse Howl window (0.9s) plays the whole row once and
    // holds the final ring frame.
    anim: {
      idleFps: 9,
      followFps: 11,
      syncFps: 9,
      syncFrames: [0, 1, 2, 3],
      syncAnimSec: 0.9,
      assistStartFrame: 1,
    },
    quirk: { interval: 2.4, color: '#c084fc', count: 2, rise: true },
  },
  'frost-wisp': {
    id: 'frost-wisp',
    name: 'Frost Wisp',
    title: 'Rime Spirit',
    element: 'ice',
    mode: 'automatic',
    followOffset: { x: -40, y: -64 },
    scale: 0.4,
    signatureHeroId: 'yuki',
    signatureBond: {
      id: 'rime_covenant',
      name: 'Rime Covenant',
      description: '+5% Crit Chance & +25% stronger sync shield',
      bonusCritChance: 0.05,
      syncShieldBonusPct: 0.25,
    },
    passive: {
      id: 'hoarfrost_calm',
      name: 'Hoarfrost Calm',
      bonusMaxHpPct: 0.05,
      staggerResistPct: 0.1,
      critChance: 0.04,
    },
    assist: {
      id: 'rime_breath',
      name: 'Rime Breath',
      cooldownSec: 4.5,
      rangePx: 340,
      spawnFrameIndex: 1,
      damageMultiplier: 0.35,
      debuffTag: 'chill',
      debuffBonusDamagePct: 0,
      debuffDurationSec: 2.0,
      label: 'Rime Breath!',
      accentColor: '#8de7ff',
    },
    sync: {
      id: 'glacial_halo',
      name: 'Glacial Halo',
      triggersOn: ['s3', 'ultimate'],
      internalCooldownSec: 10.0,
      shieldPctMaxHp: 0.1,
      bonusEnergy: 8,
      radiusPx: 130,
    },
    atlas: {
      asset: 'frostWispPet',
      path: 'yuki-frost-wisp-pet-atlas.webp',
      grid: { cols: 4, rows: 4 },
      rows: { idle: 0, follow: 1, assist: 2, sync: 3 },
    },
    anim: { idleFps: 3, followFps: 9, syncFps: 6, syncFrames: [2, 3], syncAnimSec: 0.9 },
    quirk: { interval: 1.5, color: '#bfe9ff', count: 3, rise: false },
  },
  'ember-pup': {
    id: 'ember-pup',
    name: 'Ember Pup',
    title: 'Cinder Hound',
    element: 'fire',
    mode: 'automatic',
    followOffset: { x: -48, y: -30 },
    scale: 0.44,
    signatureHeroId: 'ren',
    signatureBond: {
      id: 'cinder_oath',
      name: 'Cinder Oath',
      description: '+6% Max HP & +25% stronger sync shield',
      bonusMaxHpPct: 0.06,
      syncShieldBonusPct: 0.25,
    },
    passive: {
      id: 'emberbound',
      name: 'Emberbound',
      bonusMaxHpPct: 0.08,
      staggerResistPct: 0.1,
    },
    assist: {
      id: 'cinder_pounce',
      name: 'Cinder Pounce',
      cooldownSec: 4.5,
      rangePx: 320,
      spawnFrameIndex: 1,
      damageMultiplier: 0.4,
      behavior: 'pounce',
      debuffTag: 'ignite',
      debuffBonusDamagePct: 0,
      debuffDurationSec: 3.2,
      label: 'Cinder Pounce!',
      accentColor: '#ffad66',
    },
    sync: {
      id: 'ember_guard',
      name: 'Ember Guard',
      triggersOn: ['s3', 'ultimate'],
      internalCooldownSec: 10.0,
      shieldPctMaxHp: 0.1,
      bonusEnergy: 8,
      radiusPx: 120,
    },
    atlas: {
      asset: 'emberPupPet',
      path: 'ren-ember-pup-pet-atlas.webp',
      grid: { cols: 4, rows: 4 },
      rows: { idle: 0, follow: 1, assist: 2, sync: 3 },
    },
    anim: { idleFps: 4, followFps: 12, syncFps: 6, syncFrames: [2, 3], syncAnimSec: 0.9 },
    quirk: { interval: 1.8, color: '#ffb066', count: 3, rise: true },
  },
  'spark-kit': {
    id: 'spark-kit',
    name: 'Spark Kit',
    title: 'Storm Fox',
    element: 'lightning',
    mode: 'automatic',
    followOffset: { x: -44, y: -40 },
    scale: 0.42,
    signatureHeroId: 'zeko',
    signatureBond: {
      id: 'stormcall_pact',
      name: 'Stormcall Pact',
      description: '+4% Movement Speed & +5% Crit Chance',
      bonusSpeedPct: 0.04,
      bonusCritChance: 0.05,
    },
    passive: {
      id: 'static_surge',
      name: 'Static Surge',
      bonusMaxHpPct: 0,
      staggerResistPct: 0,
      bonusSpeedPct: 0.05,
      critChance: 0.05,
    },
    assist: {
      id: 'arc_blink',
      name: 'Arc Blink',
      cooldownSec: 4.0,
      rangePx: 340,
      spawnFrameIndex: 1,
      damageMultiplier: 0.4,
      behavior: 'pounce',
      debuffTag: 'shock',
      debuffBonusDamagePct: 0,
      debuffDurationSec: 0.8,
      label: 'Arc Blink!',
      accentColor: '#67e8f9',
    },
    sync: {
      id: 'stormroll',
      name: 'Stormroll',
      triggersOn: ['s3', 'ultimate'],
      internalCooldownSec: 10.0,
      shieldPctMaxHp: 0.08,
      bonusEnergy: 10,
      radiusPx: 120,
    },
    atlas: {
      asset: 'sparkKitPet',
      path: 'zeko-spark-kit-pet-atlas.webp',
      grid: { cols: 4, rows: 4 },
      rows: { idle: 0, follow: 1, assist: 2, sync: 3 },
    },
    anim: { idleFps: 6, followFps: 12, syncFps: 7, syncFrames: [2, 3], syncAnimSec: 0.9 },
    quirk: { interval: 2.6, color: '#67e8f9', count: 2, rise: true },
  },
  'lotus-moth': {
    id: 'lotus-moth',
    name: 'Lotus Moth',
    title: 'Dawn Wing',
    element: 'spirit',
    mode: 'automatic',
    followOffset: { x: -36, y: -66 },
    scale: 0.42,
    signatureHeroId: 'lumi',
    signatureBond: {
      id: 'dawn_lattice',
      name: 'Dawn Lattice',
      description: '+25% stronger sync shield',
      syncShieldBonusPct: 0.25,
    },
    passive: {
      id: 'dewlight_drift',
      name: 'Dewlight Drift',
      bonusMaxHpPct: 0.06,
      staggerResistPct: 0.1,
    },
    assist: {
      id: 'dawn_pollen',
      name: 'Dawn Pollen',
      cooldownSec: 4.5,
      rangePx: 340,
      spawnFrameIndex: 1,
      damageMultiplier: 0.3,
      debuffTag: 'vuln',
      debuffBonusDamagePct: 0.12,
      debuffDurationSec: 3.0,
      label: 'Dawn Pollen!',
      accentColor: '#f9c5d5',
    },
    sync: {
      id: 'lattice_bloom',
      name: 'Lattice Bloom',
      triggersOn: ['s3', 'ultimate'],
      internalCooldownSec: 10.0,
      shieldPctMaxHp: 0.12,
      bonusEnergy: 12,
      radiusPx: 140,
    },
    atlas: {
      asset: 'lotusMothPet',
      path: 'lumi-lotus-moth-pet-atlas.webp',
      grid: { cols: 4, rows: 4 },
      rows: { idle: 0, follow: 1, assist: 2, sync: 3 },
    },
    anim: { idleFps: 3, followFps: 9, syncFps: 6, syncFrames: [2, 3], syncAnimSec: 0.9 },
    quirk: { interval: 2.2, color: '#f6d58a', count: 3, rise: false },
  },
  'petal-crane': {
    id: 'petal-crane',
    name: 'Petal Crane',
    title: 'Sakura Herald',
    element: 'spirit',
    mode: 'automatic',
    followOffset: { x: -42, y: -38 },
    scale: 0.42,
    signatureHeroId: 'hana',
    signatureBond: {
      id: 'sakura_heraldry',
      name: 'Sakura Heraldry',
      description: '+5% Crit Chance & +25% stronger sync shield',
      bonusCritChance: 0.05,
      syncShieldBonusPct: 0.25,
    },
    passive: {
      id: 'petal_poise',
      name: 'Petal Poise',
      bonusMaxHpPct: 0.04,
      staggerResistPct: 0.12,
      critChance: 0.04,
    },
    assist: {
      id: 'petal_flurry',
      name: 'Petal Flurry',
      cooldownSec: 4.5,
      rangePx: 340,
      spawnFrameIndex: 1,
      damageMultiplier: 0.35,
      debuffTag: 'gust',
      debuffBonusDamagePct: 0,
      debuffDurationSec: 1.6,
      label: 'Petal Flurry!',
      accentColor: '#f472b6',
    },
    sync: {
      id: 'sakura_veil',
      name: 'Sakura Veil',
      triggersOn: ['s3', 'ultimate'],
      internalCooldownSec: 10.0,
      shieldPctMaxHp: 0.1,
      bonusEnergy: 8,
      radiusPx: 130,
    },
    atlas: {
      asset: 'petalCranePet',
      path: 'hana-petal-crane-pet-atlas.webp',
      grid: { cols: 4, rows: 4 },
      rows: { idle: 0, follow: 1, assist: 2, sync: 3 },
    },
    anim: { idleFps: 4, followFps: 10, syncFps: 6, syncFrames: [2, 3], syncAnimSec: 0.9 },
    quirk: { interval: 2.8, color: '#f9a8d4', count: 2, rise: false },
  },
  'ruby-owl': {
    id: 'ruby-owl',
    name: 'Ruby Owl',
    title: 'Astral Familiar',
    element: 'spirit',
    mode: 'automatic',
    followOffset: { x: -34, y: -70 },
    scale: 0.42,
    signatureHeroId: 'jorux',
    signatureBond: {
      id: 'dragons_gaze',
      name: "Dragon's Gaze",
      description: '+4% Crit Chance & +4% Max HP',
      bonusCritChance: 0.04,
      bonusMaxHpPct: 0.04,
    },
    passive: {
      id: 'astral_vigil',
      name: 'Astral Vigil',
      bonusMaxHpPct: 0.05,
      staggerResistPct: 0.08,
      critChance: 0.03,
    },
    assist: {
      id: 'astral_dive',
      name: 'Astral Dive',
      cooldownSec: 4.5,
      rangePx: 340,
      spawnFrameIndex: 1,
      damageMultiplier: 0.45,
      behavior: 'pounce',
      debuffTag: 'hex',
      debuffBonusDamagePct: 0,
      debuffDurationSec: 4.0,
      label: 'Astral Dive!',
      accentColor: '#38bdf8',
    },
    sync: {
      id: 'dragons_watch',
      name: "Dragon's Watch",
      triggersOn: ['s3', 'ultimate'],
      internalCooldownSec: 10.0,
      shieldPctMaxHp: 0.1,
      bonusEnergy: 8,
      radiusPx: 140,
    },
    atlas: {
      asset: 'rubyOwlPet',
      path: 'jorux-ruby-owl-pet-atlas.webp',
      grid: { cols: 4, rows: 4 },
      rows: { idle: 0, follow: 1, assist: 2, sync: 3 },
    },
    anim: { idleFps: 3, followFps: 9, syncFps: 6, syncFrames: [2, 3], syncAnimSec: 0.9 },
    quirk: { interval: 3.0, color: '#7dd3fc', count: 2, rise: false },
  },
  // ── 7 Stage-Exclusive Companion Pets (Stages 1–6 Story + Stage 7 Abyss) ──
  mochi: {
    id: 'mochi',
    name: 'Mochi',
    title: 'Shrine Tanuki',
    lore: 'Guards the outer torii of the Shrine Lands; tilts its head whenever distant bells ring.',
    element: 'earth',
    mode: 'automatic',
    followOffset: { x: -58, y: -12 },
    scale: 0.3,
    sourceStage: 1,
    passive: { id: 'mochi_ward', name: 'Torii Cushion', bonusMaxHpPct: 0.06, staggerResistPct: 0.1 },
    assist: {
      id: 'petal_bonk',
      name: 'Petal Bonk',
      cooldownSec: 4.8,
      rangePx: 300,
      spawnFrameIndex: 2,
      damageMultiplier: 0.32,
      debuffTag: 'gust',
      debuffBonusDamagePct: 0.08,
      debuffDurationSec: 2.2,
      label: 'Petal Bonk!',
      accentColor: '#f9a8d4',
    },
    sync: {
      id: 'torii_guard',
      name: 'Torii Guard',
      triggersOn: ['s3', 'ultimate'],
      internalCooldownSec: 12,
      shieldPctMaxHp: 0.08,
      bonusEnergy: 4,
      radiusPx: 140,
    },
    atlas: {
      asset: 'mochiPet',
      path: 'stage-1-mochi-pet-atlas.webp',
      grid: { cols: 4, rows: 4 },
      rows: { idle: 0, follow: 1, assist: 2, sync: 3 },
    },
    anim: { idleFps: 3, followFps: 10, syncFps: 6, syncFrames: [2, 3], syncAnimSec: 0.9 },
    quirk: { interval: 2.6, color: '#fbcfe8', count: 2, rise: false },
  },
  kurobo: {
    id: 'kurobo',
    name: 'Kurobō',
    title: 'Coal Daruma',
    lore: 'Born from the Inferno Fortress forge where old shrine bell-metal was once smelted.',
    element: 'fire',
    mode: 'automatic',
    followOffset: { x: -58, y: -10 },
    scale: 0.28,
    sourceStage: 2,
    passive: { id: 'daruma_grit', name: 'Kiln Grit', bonusMaxHpPct: 0.04, staggerResistPct: 0.12 },
    assist: {
      id: 'soot_hop',
      name: 'Soot Hop',
      cooldownSec: 4.5,
      rangePx: 290,
      spawnFrameIndex: 2,
      damageMultiplier: 0.36,
      debuffTag: 'ignite',
      debuffBonusDamagePct: 0.1,
      debuffDurationSec: 2.5,
      label: 'Soot Hop!',
      accentColor: '#fb923c',
    },
    sync: {
      id: 'kiln_burst',
      name: 'Kiln Burst',
      triggersOn: ['s3', 'ultimate'],
      internalCooldownSec: 12,
      shieldPctMaxHp: 0.07,
      bonusEnergy: 5,
      radiusPx: 145,
    },
    atlas: {
      asset: 'kuroboPet',
      path: 'stage-2-kurobo-pet-atlas.webp',
      grid: { cols: 4, rows: 4 },
      rows: { idle: 0, follow: 1, assist: 2, sync: 3 },
    },
    anim: { idleFps: 3, followFps: 10, syncFps: 6, syncFrames: [2, 3], syncAnimSec: 0.9 },
    quirk: { interval: 2.4, color: '#fb923c', count: 2, rise: true },
  },
  'raijin-ko': {
    id: 'raijin-ko',
    name: 'Raijin-ko',
    title: 'Cloud Carp',
    lore: 'Carries a tiny taiko ring tuned to Dragon-Peak’s storm chimes.',
    element: 'lightning',
    mode: 'automatic',
    followOffset: { x: -54, y: -22 },
    scale: 0.3,
    sourceStage: 3,
    passive: { id: 'cloud_stride', name: 'Cloud Stride', bonusMaxHpPct: 0.02, staggerResistPct: 0.05, bonusSpeedPct: 0.05 },
    assist: {
      id: 'snap_drizzle',
      name: 'Snap Drizzle',
      cooldownSec: 4.4,
      rangePx: 330,
      spawnFrameIndex: 2,
      damageMultiplier: 0.34,
      debuffTag: 'shock',
      debuffBonusDamagePct: 0.1,
      debuffDurationSec: 2.4,
      label: 'Snap Drizzle!',
      accentColor: '#67e8f9',
    },
    sync: {
      id: 'thunder_cloud',
      name: 'Thunder Cloud',
      triggersOn: ['s3', 'ultimate'],
      internalCooldownSec: 12,
      shieldPctMaxHp: 0.06,
      bonusEnergy: 6,
      radiusPx: 150,
    },
    atlas: {
      asset: 'raijinKoPet',
      path: 'stage-3-raijin-ko-pet-atlas.webp',
      grid: { cols: 4, rows: 4 },
      rows: { idle: 0, follow: 1, assist: 2, sync: 3 },
    },
    anim: { idleFps: 3, followFps: 10, syncFps: 6, syncFrames: [2, 3], syncAnimSec: 0.9 },
    quirk: { interval: 2.2, color: '#67e8f9', count: 2, rise: true },
  },
  vesper: {
    id: 'vesper',
    name: 'Vesper',
    title: 'Eclipse Bat',
    lore: 'Perches inside the Eclipse Citadel, flinching only at violet pollen on the east wind.',
    element: 'shadow',
    mode: 'automatic',
    followOffset: { x: -56, y: -26 },
    scale: 0.29,
    sourceStage: 4,
    passive: { id: 'dusk_eye', name: 'Dusk Gaze', bonusMaxHpPct: 0.02, staggerResistPct: 0.04, critChance: 0.05 },
    assist: {
      id: 'dusk_swoop',
      name: 'Dusk Swoop',
      cooldownSec: 4.5,
      rangePx: 320,
      spawnFrameIndex: 2,
      damageMultiplier: 0.36,
      debuffTag: 'vuln',
      debuffBonusDamagePct: 0.12,
      debuffDurationSec: 2.6,
      label: 'Dusk Swoop!',
      accentColor: '#c084fc',
    },
    sync: {
      id: 'blood_moon',
      name: 'Blood Moon',
      triggersOn: ['s3', 'ultimate'],
      internalCooldownSec: 12,
      shieldPctMaxHp: 0.06,
      bonusEnergy: 7,
      radiusPx: 150,
    },
    atlas: {
      asset: 'vesperPet',
      path: 'stage-4-vesper-pet-atlas.webp',
      grid: { cols: 4, rows: 4 },
      rows: { idle: 0, follow: 1, assist: 2, sync: 3 },
    },
    anim: { idleFps: 3, followFps: 10, syncFps: 6, syncFrames: [2, 3], syncAnimSec: 0.9 },
    quirk: { interval: 2.6, color: '#e879f9', count: 2, rise: true },
  },
  'kori-bi': {
    id: 'kori-bi',
    name: 'Kōri-bi',
    title: 'Teacup Fox',
    lore: 'Warm lantern-flame from the Kitsune Shrine; reminds sleepers of the way home.',
    element: 'spirit',
    mode: 'automatic',
    followOffset: { x: -56, y: -18 },
    scale: 0.29,
    sourceStage: 5,
    passive: { id: 'shrine_tea', name: 'Warm Tea', bonusMaxHpPct: 0.04, staggerResistPct: 0.06 },
    assist: {
      id: 'lantern_blink',
      name: 'Lantern Blink',
      cooldownSec: 4.6,
      rangePx: 330,
      spawnFrameIndex: 2,
      damageMultiplier: 0.32,
      debuffTag: 'vuln',
      debuffBonusDamagePct: 0.1,
      debuffDurationSec: 2.8,
      label: 'Fox-Fire!',
      accentColor: '#93c5fd',
    },
    sync: {
      id: 'shrine_glow',
      name: 'Shrine Glow',
      triggersOn: ['s3', 'ultimate'],
      internalCooldownSec: 11,
      shieldPctMaxHp: 0.06,
      bonusEnergy: 10,
      radiusPx: 150,
    },
    atlas: {
      asset: 'koriBiPet',
      path: 'stage-5-kori-bi-pet-atlas.webp',
      grid: { cols: 4, rows: 4 },
      rows: { idle: 0, follow: 1, assist: 2, sync: 3 },
    },
    anim: { idleFps: 3, followFps: 10, syncFps: 6, syncFrames: [2, 3], syncAnimSec: 0.9 },
    quirk: { interval: 2.4, color: '#93c5fd', count: 2, rise: true },
  },
  silkie: {
    id: 'silkie',
    name: 'Silkie',
    title: 'Velvet Jumper',
    lore: 'Weaves dew-bright silk across the Webbed Abyss, untouched by Arachnid’s gloom.',
    element: 'shadow',
    mode: 'automatic',
    followOffset: { x: -56, y: -14 },
    scale: 0.28,
    sourceStage: 6,
    passive: { id: 'silk_brace', name: 'Silk Weave', bonusMaxHpPct: 0.05, staggerResistPct: 0.14 },
    assist: {
      id: 'dew_snare',
      name: 'Dew Snare',
      cooldownSec: 4.7,
      rangePx: 310,
      spawnFrameIndex: 2,
      damageMultiplier: 0.32,
      debuffTag: 'chill',
      debuffBonusDamagePct: 0.1,
      debuffDurationSec: 2.6,
      label: 'Dew Snare!',
      accentColor: '#a78bfa',
    },
    sync: {
      id: 'cocoon_ward',
      name: 'Cocoon Ward',
      triggersOn: ['s3', 'ultimate'],
      internalCooldownSec: 12,
      shieldPctMaxHp: 0.1,
      bonusEnergy: 4,
      radiusPx: 145,
    },
    atlas: {
      asset: 'silkiePet',
      path: 'stage-6-silkie-pet-atlas.webp',
      grid: { cols: 4, rows: 4 },
      rows: { idle: 0, follow: 1, assist: 2, sync: 3 },
    },
    anim: { idleFps: 3, followFps: 10, syncFps: 6, syncFrames: [2, 3], syncAnimSec: 0.9 },
    quirk: { interval: 2.8, color: '#c4b5fd', count: 2, rise: false },
  },
  'chibi-kage': {
    id: 'chibi-kage',
    name: 'Chibi-Kage',
    title: 'Seal Pup',
    lore: 'A quiet echo bound to the Sixth Seal; gazes east across the water since Kurokage fell.',
    element: 'shadow',
    mode: 'automatic',
    followOffset: { x: -60, y: -12 },
    scale: 0.31,
    sourceStage: 7,
    passive: { id: 'seal_pact', name: 'Tiny Sovereign', bonusMaxHpPct: 0.06, staggerResistPct: 0.1, critChance: 0.05 },
    assist: {
      id: 'baby_iaido',
      name: 'Baby Iaido',
      cooldownSec: 4.2,
      rangePx: 340,
      spawnFrameIndex: 2,
      damageMultiplier: 0.4,
      debuffTag: 'vuln',
      debuffBonusDamagePct: 0.12,
      debuffDurationSec: 2.8,
      label: 'Tiny Iaido!',
      accentColor: '#fb7185',
    },
    sync: {
      id: 'six_seal_halo',
      name: 'Six-Seal Halo',
      triggersOn: ['s3', 'ultimate'],
      internalCooldownSec: 11,
      shieldPctMaxHp: 0.11,
      bonusEnergy: 8,
      radiusPx: 160,
    },
    atlas: {
      asset: 'chibiKagePet',
      path: 'stage-7-chibi-kage-pet-atlas.webp',
      grid: { cols: 4, rows: 4 },
      rows: { idle: 0, follow: 1, assist: 2, sync: 3 },
    },
    anim: { idleFps: 3, followFps: 10, syncFps: 6, syncFrames: [2, 3], syncAnimSec: 0.9 },
    quirk: { interval: 2.4, color: '#fb7185', count: 2, rise: true },
  },
};

/** Pebble's assist toss animation length and the moment (frame 2) the stone spawns. */
export const PEBBLE_ASSIST_ANIM = { animSec: 0.6, spawnDelaySec: 0.22, speed: 620 } as const;

export const STAGE_PET_IDS: readonly PetId[] = [
  'mochi',
  'kurobo',
  'raijin-ko',
  'vesper',
  'kori-bi',
  'silkie',
  'chibi-kage',
];

export const HERO_PET_IDS: readonly PetId[] = [
  'pebble',
  'grimm',
  'frost-wisp',
  'ember-pup',
  'spark-kit',
  'lotus-moth',
  'petal-crane',
  'ruby-owl',
];

export const PET_IDS: readonly PetId[] = [...HERO_PET_IDS, ...STAGE_PET_IDS];

export function stagePetForChapter(chapter: number): PetId | null {
  const ch = Math.floor(chapter);
  if (ch < 1 || ch > STAGE_PET_IDS.length) return null;
  return STAGE_PET_IDS[ch - 1];
}

export function rollStagePetFragments(
  chapter: number,
  difficulty: 'easy' | 'normal' | 'hell',
  isBoss: boolean,
  mode: string,
): { petId: PetId; amount: number } | null {
  if (mode === 'abyss') return { petId: 'chibi-kage', amount: difficulty === 'hell' ? 35 : 20 };
  if (mode === 'bossRush') {
    const ch = Math.max(1, Math.min(7, Math.floor(chapter) || 1));
    return { petId: STAGE_PET_IDS[ch - 1], amount: 10 };
  }
  if (mode !== 'story') return null;
  const petId = stagePetForChapter(chapter);
  if (!petId) return null;
  const amount = isBoss
    ? (difficulty === 'hell' ? 18 : 10)
    : (difficulty === 'hell' ? 8 : 5);
  return { petId, amount };
}
export const PET_MAX_RANK = 5;
/** Demon Essence cost to upgrade from Rank N -> N+1 (index = current rank). */
export const PET_UPGRADE_COSTS: readonly number[] = [0, 300, 600, 1000, 1600];
/** Free starter companions (Theo's Pebble & Vexa's Grimm). */
export const STARTER_PET_IDS: readonly PetId[] = ['pebble', 'grimm'];
export const PET_UNLOCK_FRAGMENTS = 100;
export const PET_OVERFLOW_COINS_PER_FRAG = 20;
export const PET_OVERFLOW_ESSENCE_PER_FRAG = 8;
export const HERO_MISSION_FRAGMENTS: readonly number[] = [10, 15, 20];

export interface PetSaveState {
  unlockedIds: PetId[];
  ranks: Partial<Record<PetId, number>>;
  equippedByHero: Partial<Record<string, PetId | null>>;
  fragments?: Partial<Record<PetId, number>>;
}

export function emptyPetSave(): PetSaveState {
  return {
    unlockedIds: [...STARTER_PET_IDS],
    ranks: { pebble: 1, grimm: 1 },
    equippedByHero: { theo: 'pebble', vexa: 'grimm' },
    fragments: {},
  };
}

export function sanitizePetSave(raw: unknown): PetSaveState {
  const base = emptyPetSave();
  if (!raw || typeof raw !== 'object') return base;
  const src = raw as Partial<PetSaveState>;
  const validIds = new Set<PetId>(PET_IDS);
  const unlocked = new Set<PetId>(STARTER_PET_IDS);
  const ranks: Partial<Record<PetId, number>> = { ...base.ranks };
  if (src.ranks && typeof src.ranks === 'object') {
    for (const [k, v] of Object.entries(src.ranks)) {
      if (!validIds.has(k as PetId)) continue;
      if (typeof v === 'number' && Number.isFinite(v) && v >= 1) {
        const clamped = Math.min(PET_MAX_RANK, Math.floor(v));
        ranks[k as PetId] = clamped;
        // Preserve already-invested companions from pre-fragment saves.
        if (clamped > 1) unlocked.add(k as PetId);
      }
    }
  }
  if (Array.isArray(src.unlockedIds)) {
    for (const id of src.unlockedIds) {
      if (typeof id === 'string' && validIds.has(id as PetId)) {
        const isStarter = STARTER_PET_IDS.includes(id as PetId);
        // The pre-fragment auto-list wrote exactly HERO_PET_IDS (the eight pets of
        // that era). Only starters and explicitly upgraded pets survive migration;
        // heroes that originally had no starter pet must earn 100 fragments first.
        const isLegacyAllEight = HERO_PET_IDS.every((heroPet) => src.unlockedIds!.includes(heroPet))
          && !src.fragments;
        if (isStarter || !isLegacyAllEight) {
          unlocked.add(id as PetId);
        }
      }
    }
  }
  const equippedByHero: Partial<Record<string, PetId | null>> = { ...base.equippedByHero };
  if (src.equippedByHero && typeof src.equippedByHero === 'object') {
    for (const [hero, pet] of Object.entries(src.equippedByHero)) {
      if (pet === null) {
        equippedByHero[hero] = null;
      } else if (typeof pet === 'string' && validIds.has(pet as PetId) && unlocked.has(pet as PetId)) {
        equippedByHero[hero] = pet as PetId;
      } else {
        // Locked pet (<100 fragments, not a starter): unmount cleanly.
        equippedByHero[hero] = null;
      }
    }
  }
  const fragments: Partial<Record<PetId, number>> = {};
  if (src.fragments && typeof src.fragments === 'object') {
    for (const [k, v] of Object.entries(src.fragments)) {
      if (!validIds.has(k as PetId)) continue;
      if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
        fragments[k as PetId] = Math.floor(v);
      }
    }
  }
  return {
    unlockedIds: [...unlocked],
    ranks,
    equippedByHero,
    fragments,
  };
}

export function isPetUnlocked(petSave: PetSaveState | undefined, petId: PetId): boolean {
  if (STARTER_PET_IDS.includes(petId)) return true;
  return Boolean(petSave?.unlockedIds.includes(petId));
}

export function petFragmentsFor(petSave: PetSaveState | undefined, petId: PetId): number {
  const raw = petSave?.fragments?.[petId] ?? 0;
  return Number.isFinite(raw) ? Math.max(0, Math.floor(raw)) : 0;
}

export function canSummonPet(petSave: PetSaveState | undefined, petId: PetId): boolean {
  return !isPetUnlocked(petSave, petId) && petFragmentsFor(petSave, petId) >= PET_UNLOCK_FRAGMENTS;
}

export function summonablePetsCount(petSave: PetSaveState | undefined): number {
  return PET_IDS.filter((id) => canSummonPet(petSave, id)).length;
}

export function signaturePetForHero(heroId: string): PetId | null {
  for (const id of PET_IDS) {
    if (PET_CONFIGS[id]?.signatureHeroId === heroId) return id;
  }
  return null;
}

export function targetFragmentPetForHero(heroId: string, petSave: PetSaveState | undefined): PetId | null {
  const sig = signaturePetForHero(heroId);
  if (sig && !isPetUnlocked(petSave, sig)) return sig;
  const locked = PET_IDS.filter((id) => !isPetUnlocked(petSave, id));
  if (locked.length === 0) return null;
  locked.sort((a, b) => petFragmentsFor(petSave, a) - petFragmentsFor(petSave, b));
  return locked[0];
}

export function grantPetFragments(
  petSave: PetSaveState | undefined,
  petId: PetId,
  amount: number,
): { nextPetSave: PetSaveState; added: number; overflowCoins: number; overflowEssence: number } {
  const base = petSave ?? emptyPetSave();
  const safe = Math.max(0, Math.floor(amount));
  if (safe === 0) {
    return { nextPetSave: base, added: 0, overflowCoins: 0, overflowEssence: 0 };
  }
  if (isPetUnlocked(base, petId)) {
    return {
      nextPetSave: base,
      added: 0,
      overflowCoins: safe * PET_OVERFLOW_COINS_PER_FRAG,
      overflowEssence: safe * PET_OVERFLOW_ESSENCE_PER_FRAG,
    };
  }
  const prev = petFragmentsFor(base, petId);
  const nextVal = prev + safe;
  return {
    nextPetSave: {
      ...base,
      fragments: { ...(base.fragments ?? {}), [petId]: nextVal },
    },
    added: safe,
    overflowCoins: 0,
    overflowEssence: 0,
  };
}

export function summonPet(petSave: PetSaveState | undefined, petId: PetId): PetSaveState | null {
  const base = petSave ?? emptyPetSave();
  if (!canSummonPet(base, petId)) return null;
  const remaining = Math.max(0, petFragmentsFor(base, petId) - PET_UNLOCK_FRAGMENTS);
  return {
    ...base,
    unlockedIds: Array.from(new Set<PetId>([...base.unlockedIds, petId])),
    ranks: { ...base.ranks, [petId]: Math.max(1, base.ranks[petId] ?? 1) },
    fragments: { ...(base.fragments ?? {}), [petId]: remaining },
  };
}

export function fragmentSourceHint(petId: PetId): string {
  const cfg = PET_CONFIGS[petId];
  if (cfg?.sourceStage === 7) return 'Abyss & Throne of Six Seals (Stage 7 · +20 Normal / +35 Hell).';
  if (cfg?.sourceStage) {
    return `Story Chapter ${cfg.sourceStage} (+5–8 skirmish · +10–18 boss · +35 first ★★★).`;
  }
  const sigHero = cfg?.signatureHeroId;
  const heroLabel = sigHero ? sigHero.charAt(0).toUpperCase() + sigHero.slice(1) : 'Any hero';
  return `Play ${heroLabel} (stages +2–6), Hero Missions (+45), or Shop (+10/wk).`;
}

export function petRankFor(petSave: PetSaveState | undefined, petId: PetId): number {
  const raw = petSave?.ranks?.[petId] ?? 1;
  return Math.max(1, Math.min(PET_MAX_RANK, Math.floor(raw)));
}

/** Scales passive, assist damage, and sync shield potency by Bond Rank (+12% per rank). */
export function petStatMultiplierForRank(rank: number): number {
  const clamped = Math.max(1, Math.min(PET_MAX_RANK, Math.floor(rank)));
  return 1 + (clamped - 1) * 0.12;
}

export function petUpgradeCost(currentRank: number): number | null {
  const r = Math.max(1, Math.floor(currentRank));
  if (r >= PET_MAX_RANK) return null;
  return PET_UPGRADE_COSTS[r] ?? null;
}

/** Return the heroId currently holding `petId` (excluding `excludeHeroId` if provided), or null. */
export function findPetOwner(
  petSave: PetSaveState | undefined,
  petId: PetId,
  excludeHeroId?: string,
): string | null {
  const map = petSave?.equippedByHero;
  if (!map) return null;
  for (const [owner, assigned] of Object.entries(map)) {
    if (assigned === petId && owner !== excludeHeroId) return owner;
  }
  return null;
}

/**
 * Equip `petId` to `heroId` strictly 1-to-1: if another hero already holds
 * `petId`, refuse the equip and return the save unchanged until unequipped.
 */
export function equipPetExclusive(
  petSave: PetSaveState | undefined,
  heroId: string,
  petId: PetId | null,
): PetSaveState {
  const base = petSave ?? emptyPetSave();
  if (petId !== null && !isPetUnlocked(base, petId)) {
    return base;
  }
  if (petId !== null && findPetOwner(base, petId, heroId) !== null) {
    return base;
  }
  return {
    ...base,
    equippedByHero: { ...base.equippedByHero, [heroId]: petId },
  };
}

export function resolveActivePetId(
  heroId: string,
  petSave: PetSaveState | undefined,
  defaultPetId?: PetId,
): PetId | null {
  const hasExplicit = petSave?.equippedByHero && Object.prototype.hasOwnProperty.call(petSave.equippedByHero, heroId);
  const candidate = hasExplicit ? (petSave!.equippedByHero[heroId] ?? null) : (defaultPetId ?? null);
  if (!candidate) return null;
  // Never spawn a non-starter pet unless it has been unlocked (100 fragments).
  return isPetUnlocked(petSave, candidate) ? candidate : null;
}

export function isSignatureBondActive(petId: PetId | null | undefined, heroId: string): boolean {
  if (!petId) return false;
  return PET_CONFIGS[petId]?.signatureHeroId === heroId;
}

export function signatureBondFor(petId: PetId, heroId: string) {
  const cfg = PET_CONFIGS[petId];
  return cfg?.signatureHeroId === heroId ? cfg.signatureBond ?? null : null;
}
