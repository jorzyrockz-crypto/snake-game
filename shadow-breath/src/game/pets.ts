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

export type PetId = 'pebble' | 'grimm';

export type PetAnimState = 'idle' | 'follow' | 'assist' | 'sync';

export interface PetConfig {
  id: PetId;
  name: string;
  title: string;
  element: 'earth' | 'fire' | 'ice' | 'lightning' | 'spirit' | 'shadow';
  mode: 'automatic';
  followOffset: { x: number; y: number };
  scale: number;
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
    debuffTag: 'earth_mark' | 'hex';
    debuffBonusDamagePct: number;
    debuffDurationSec: number;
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
  },
  grimm: {
    id: 'grimm',
    name: 'Grimm',
    title: 'Shadow-Cat Familiar',
    element: 'shadow',
    mode: 'automatic',
    followOffset: { x: -54, y: -34 },
    scale: 0.38,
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
  },
};

/** Pebble's assist toss animation length and the moment (frame 2) the stone spawns. */
export const PEBBLE_ASSIST_ANIM = { animSec: 0.6, spawnDelaySec: 0.22, speed: 620 } as const;
