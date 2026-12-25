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

export type PetId = 'pebble';

export type PetAnimState = 'idle' | 'follow' | 'assist' | 'sync';

export interface PetConfig {
  id: PetId;
  name: string;
  title: string;
  element: 'earth' | 'fire' | 'ice' | 'lightning' | 'spirit';
  mode: 'automatic';
  followOffset: { x: number; y: number };
  scale: number;
  passive: {
    id: string;
    name: string;
    bonusMaxHpPct: number;
    staggerResistPct: number;
  };
  assist: {
    id: string;
    name: string;
    cooldownSec: number;
    rangePx: number;
    spawnFrameIndex: number;
    damageMultiplier: number;
    debuffTag: 'earth_mark';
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
    path: string;
    grid: { cols: number; rows: number };
    rows: Record<PetAnimState, number>;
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
};

/** Pebble's assist toss animation length and the moment (frame 2) the stone spawns. */
export const PEBBLE_ASSIST_ANIM = { animSec: 0.6, spawnDelaySec: 0.22, speed: 620 } as const;
