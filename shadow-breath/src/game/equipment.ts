export type EquipSlot = 'weapon' | 'garment' | 'charm' | 'relic';
export type EquipRarity = 'common' | 'rare' | 'epic' | 'sovereign';

export const EQUIP_SLOTS: readonly EquipSlot[] = ['weapon', 'garment', 'charm', 'relic'];
export const EQUIP_MAX_LEVEL = 10;

export const EQUIP_RARITY_META: Readonly<Record<EquipRarity, { label: string; color: string; costMult: number; statMult: number; salvageBase: number }>> = {
  common: { label: 'Common', color: '#cbd5e1', costMult: 1.0, statMult: 1.0, salvageBase: 40 },
  rare: { label: 'Rare', color: '#7dd3fc', costMult: 1.35, statMult: 1.35, salvageBase: 90 },
  epic: { label: 'Epic', color: '#c084fc', costMult: 1.8, statMult: 1.75, salvageBase: 190 },
  sovereign: { label: 'Sovereign', color: '#f6d58a', costMult: 2.4, statMult: 2.25, salvageBase: 380 },
};

export interface EquipStatBonuses {
  atkPct: number;
  hpPct: number;
  speedPct: number;
  critChance: number;
  energyPct: number;
}

export type EquipSpecialId =
  | 'frostbite'
  | 'crimson-crescendo'
  | 'executioner'
  | 'windstep'
  | 'iron-resolve'
  | 'second-dawn'
  | 'clarity'
  | 'siphon-bell'
  | 'star-tuned'
  | 'bounty-hunter'
  | 'aegis-gale'
  | 'sovereign-tithe'
  // Per-dungeon set passives (Ch1-Ch5 completion sets, see EQUIPMENT_GEAR_SPEC).
  | 'still-water'
  | 'cinder-brand'
  | 'gale-edge'
  | 'tempest-heart'
  | 'eclipse-shroud'
  | 'blood-moon'
  | 'abyssal-heart'
  | 'phantom-fang'
  | 'mirage-weave'
  | 'foxfire-core';

export interface EquipSpecial {
  id: EquipSpecialId;
  name: string;
  description: string;
}

export interface EquipTemplate {
  id: string;
  name: string;
  slot: EquipSlot;
  rarity: EquipRarity;
  description: string;
  icon: string;
  baseStats: Partial<EquipStatBonuses>;
  special?: EquipSpecial;
  chapterDrop?: number;
}

export interface OwnedEquipItem {
  uid: string;
  templateId: string;
  level: number;
}

export interface EquipmentSaveState {
  inventory: OwnedEquipItem[];
  equippedByHero: Partial<Record<string, Partial<Record<EquipSlot, string>>>>;
  nextUid: number;
}

export const EQUIP_CATALOG: readonly EquipTemplate[] = [
  // Weapons (7)
  { id: 'iron-blade', name: 'Iron Hunter Blade', slot: 'weapon', rarity: 'common', description: 'Reliable forged steel tuned for long shrine patrols.', icon: 'ui/equip/iron-blade.webp', baseStats: { atkPct: 0.05 } },
  { id: 'frost-edge', name: 'Rime-Etched Wakizashi', slot: 'weapon', rarity: 'rare', description: 'Carved from highland ice; cuts cleanly through demon wards.', icon: 'ui/equip/frost-edge.webp', baseStats: { atkPct: 0.08, critChance: 0.02 }, special: { id: 'frostbite', name: 'Frostbite', description: '+12% damage vs. slowed or frozen enemies' }, chapterDrop: 1 },
  { id: 'cinder-cleaver', name: 'Cinder Cleaver', slot: 'weapon', rarity: 'rare', description: 'A foundry cleaver that never fully cools between swings.', icon: 'ui/equip/cinder-cleaver.webp', baseStats: { atkPct: 0.08, critChance: 0.02 }, special: { id: 'cinder-brand', name: 'Cinder Brand', description: '+12% damage to bosses' }, chapterDrop: 2 },
  { id: 'gale-tanto', name: 'Gale Tanto', slot: 'weapon', rarity: 'rare', description: 'Light dragon-peak steel that frets in high mountain wind.', icon: 'ui/equip/gale-tanto.webp', baseStats: { atkPct: 0.06, speedPct: 0.03 }, special: { id: 'gale-edge', name: 'Gale Edge', description: '+12% damage for 2s after dashing' }, chapterDrop: 3 },
  { id: 'crimson-katana', name: 'Bloodmoon Katana', slot: 'weapon', rarity: 'epic', description: 'Hums fiercely whenever a Shadow Art is ready.', icon: 'ui/equip/crimson-katana.webp', baseStats: { atkPct: 0.12, critChance: 0.04 }, special: { id: 'crimson-crescendo', name: 'Crimson Crescendo', description: '+16% Ultimate damage' }, chapterDrop: 4 },
  { id: 'phantom-fang', name: 'Phantom Fang', slot: 'weapon', rarity: 'epic', description: 'A mirage-forged dagger that tastes untouched prey first.', icon: 'ui/equip/phantom-fang.webp', baseStats: { atkPct: 0.12, critChance: 0.04 }, special: { id: 'phantom-fang', name: 'Phantom Fang', description: '+15% damage to enemies above 50% HP' }, chapterDrop: 5 },
  { id: 'eclipse-sovereign', name: 'Sovereign Fang', slot: 'weapon', rarity: 'sovereign', description: 'Tempered from Kurokage’s broken seal.', icon: 'ui/equip/eclipse-sovereign.webp', baseStats: { atkPct: 0.18, critChance: 0.06, energyPct: 0.06 }, special: { id: 'executioner', name: "Executioner's Edge", description: '+20% damage to enemies below 35% HP' }, chapterDrop: 6 },
  // Garments (7)
  { id: 'travel-haori', name: 'Traveller’s Haori', slot: 'garment', rarity: 'common', description: 'Reinforced cloth offering light protection on the road.', icon: 'ui/equip/travel-haori.webp', baseStats: { hpPct: 0.06 } },
  { id: 'pilgrim-cape', name: 'Pilgrim’s Rain-Cape', slot: 'garment', rarity: 'common', description: 'Waxed straw and cloth that shed shrine rain and demon ichor.', icon: 'ui/equip/pilgrim-cape.webp', baseStats: { hpPct: 0.06 }, chapterDrop: 1 },
  { id: 'shrine-cloak', name: 'Blossom-Woven Cloak', slot: 'garment', rarity: 'rare', description: 'Blessed silk that cushions heavy blows.', icon: 'ui/equip/shrine-cloak.webp', baseStats: { hpPct: 0.1, speedPct: 0.02 }, special: { id: 'windstep', name: 'Windstep', description: 'Dash cooldown reduced by 15%' }, chapterDrop: 2 },
  { id: 'mirage-weave', name: 'Mirage-Weave Garb', slot: 'garment', rarity: 'rare', description: 'Foxfire-dyed silk that shimmers at the edge of sight.', icon: 'ui/equip/mirage-weave.webp', baseStats: { hpPct: 0.08, speedPct: 0.03 }, special: { id: 'mirage-weave', name: 'Mirage Weave', description: '+12% movement speed for 2s after dashing' }, chapterDrop: 5 },
  { id: 'asura-mantle', name: 'Asura’s Cinder Mantle', slot: 'garment', rarity: 'epic', description: 'Forged to withstand foundry heat and lord slams.', icon: 'ui/equip/asura-mantle.webp', baseStats: { hpPct: 0.15, atkPct: 0.03 }, special: { id: 'iron-resolve', name: 'Iron Resolve', description: 'Take 10% less damage from bosses' }, chapterDrop: 3 },
  { id: 'eclipse-vestment', name: 'Eclipse Shroud', slot: 'garment', rarity: 'epic', description: 'Citadel mourning silk that drinks the light around its wearer.', icon: 'ui/equip/eclipse-vestment.webp', baseStats: { hpPct: 0.15, speedPct: 0.03 }, special: { id: 'eclipse-shroud', name: 'Eclipse Shroud', description: 'Take 15% less damage while below 35% HP' }, chapterDrop: 4 },
  { id: 'dawn-vestment', name: 'Dawnbreaker Vestment', slot: 'garment', rarity: 'sovereign', description: 'Royal mantle worn by the sanctuary’s finest.', icon: 'ui/equip/dawn-vestment.webp', baseStats: { hpPct: 0.22, speedPct: 0.05 }, special: { id: 'second-dawn', name: 'Second Dawn', description: 'Survive a lethal blow once per run at 20% HP' }, chapterDrop: 6 },
  // Charms (7)
  { id: 'wooden-ofuda', name: 'Cedar Ofuda', slot: 'charm', rarity: 'common', description: 'Simple paper talisman that steadies your breath.', icon: 'ui/equip/wooden-ofuda.webp', baseStats: { energyPct: 0.06 } },
  { id: 'jade-knot', name: 'Jade Spirit Knot', slot: 'charm', rarity: 'rare', description: 'Focuses spiritual flow into sharper strikes.', icon: 'ui/equip/jade-knot.webp', baseStats: { energyPct: 0.09, critChance: 0.03 }, special: { id: 'clarity', name: 'Clarity', description: 'Skill cooldowns recover 8% faster' }, chapterDrop: 2 },
  { id: 'still-water-charm', name: 'Charm of Still Water', slot: 'charm', rarity: 'rare', description: 'A shrine well-charm that settles the breath between strikes.', icon: 'ui/equip/still-water-charm.webp', baseStats: { energyPct: 0.09, hpPct: 0.06 }, special: { id: 'still-water', name: 'Still Water', description: '+15% Shadow Art energy from hits' }, chapterDrop: 1 },
  { id: 'bloodmoon-charm', name: 'Bloodmoon Charm', slot: 'charm', rarity: 'rare', description: 'A citadel moon-disc that drinks deep crimson light.', icon: 'ui/equip/bloodmoon-charm.webp', baseStats: { energyPct: 0.09, critChance: 0.02 }, special: { id: 'blood-moon', name: 'Blood Moon', description: 'Critical hits restore 1% Max HP (2s CD)' }, chapterDrop: 4 },
  { id: 'kitsune-bell', name: 'Nine-Tail Chime', slot: 'charm', rarity: 'epic', description: 'Rings softly when landing critical blows.', icon: 'ui/equip/kitsune-bell.webp', baseStats: { energyPct: 0.14, critChance: 0.05, speedPct: 0.03 }, special: { id: 'siphon-bell', name: 'Siphon Bell', description: 'Critical hits restore 2% Max HP (2s CD)' }, chapterDrop: 5 },
  { id: 'dragon-pearl', name: 'Tempest Dragon Pearl', slot: 'charm', rarity: 'epic', description: 'A storm pearl that hums louder while its bearer stands tall.', icon: 'ui/equip/dragon-pearl.webp', baseStats: { energyPct: 0.12, atkPct: 0.09 }, special: { id: 'tempest-heart', name: 'Tempest Heart', description: '+15% damage while above 50% HP' }, chapterDrop: 3 },
  { id: 'astral-compass', name: 'Astral Seal Compass', slot: 'charm', rarity: 'sovereign', description: 'Aligns your Shadow Art directly with the stars.', icon: 'ui/equip/astral-compass.webp', baseStats: { energyPct: 0.2, critChance: 0.07 }, special: { id: 'star-tuned', name: 'Star-Tuned', description: 'Start every stage with +25% Shadow Art Energy' }, chapterDrop: 6 },
  // Relics (7 — Boss Signatures)
  { id: 'pebble-token', name: 'Mossy Stone Idol', slot: 'relic', rarity: 'common', description: 'A warm mountain token carrying faint stamina.', icon: 'ui/equip/pebble-token.webp', baseStats: { hpPct: 0.04, atkPct: 0.02 } },
  { id: 'foundry-core', name: 'Foundry Heart Core', slot: 'relic', rarity: 'common', description: 'A still-warm furnace heart from the Inferno foundry.', icon: 'ui/equip/foundry-core.webp', baseStats: { atkPct: 0.04 }, chapterDrop: 2 },
  { id: 'oni-talisman', name: 'Oni’s Cracked Talisman', slot: 'relic', rarity: 'rare', description: 'Pulses with lingering shrine guardian might.', icon: 'ui/equip/oni-talisman.webp', baseStats: { atkPct: 0.06, hpPct: 0.06 }, special: { id: 'bounty-hunter', name: 'Bounty Hunter', description: '+12% Demon Essence earned on clear' }, chapterDrop: 1 },
  { id: 'dragon-scale', name: 'Tempest Dragon Scale', slot: 'relic', rarity: 'epic', description: 'Light as wind, tough as iron plate.', icon: 'ui/equip/dragon-scale.webp', baseStats: { atkPct: 0.09, speedPct: 0.05, hpPct: 0.08 }, special: { id: 'aegis-gale', name: 'Aegis Gale', description: 'Dashing grants a 6% Max HP shield (8s CD)' }, chapterDrop: 3 },
  { id: 'abyss-heart', name: 'Abyss Heart', slot: 'relic', rarity: 'epic', description: 'A citadel heart-crystal that beats with every ultimate cast.', icon: 'ui/equip/abyss-heart.webp', baseStats: { atkPct: 0.09, energyPct: 0.1 }, special: { id: 'abyssal-heart', name: 'Abyssal Heart', description: '+20% Ultimate damage' }, chapterDrop: 4 },
  { id: 'foxfire-core', name: 'Foxfire Core', slot: 'relic', rarity: 'epic', description: 'A kitsune shrine ember that returns tithed shadow energy.', icon: 'ui/equip/foxfire-core.webp', baseStats: { atkPct: 0.09, critChance: 0.04 }, special: { id: 'foxfire-core', name: 'Foxfire Core', description: 'Ultimates refund 25 Energy on cast' }, chapterDrop: 5 },
  { id: 'silk-crown', name: 'Abyssal Silk Crown', slot: 'relic', rarity: 'sovereign', description: 'Woven from the sovereign brood’s golden thread.', icon: 'ui/equip/silk-crown.webp', baseStats: { atkPct: 0.14, hpPct: 0.14, critChance: 0.05, energyPct: 0.1 }, special: { id: 'sovereign-tithe', name: "Sovereign's Tithe", description: '+22% Demon Essence & +10% boss damage' }, chapterDrop: 6 },
];

export function stageDropsForChapter(chapter: number): EquipTemplate[] {
  return EQUIP_CATALOG.filter((t) => t.chapterDrop === chapter);
}

export function activeSpecialIds(heroId: string, equipSave: EquipmentSaveState | undefined): EquipSpecialId[] {
  if (!equipSave) return [];
  const slots = equipSave.equippedByHero?.[heroId];
  if (!slots) return [];
  const out: EquipSpecialId[] = [];
  for (const slot of EQUIP_SLOTS) {
    const uid = slots[slot];
    if (!uid) continue;
    const item = equipSave.inventory.find((i) => i.uid === uid);
    const tpl = item ? TEMPLATE_BY_ID[item.templateId] : undefined;
    if (tpl?.special) out.push(tpl.special.id);
  }
  return out;
}

export function equipEssenceBonusPct(specials: readonly string[]): number {
  let bonus = 0;
  if (specials.includes('bounty-hunter')) bonus += 0.12;
  if (specials.includes('sovereign-tithe')) bonus += 0.22;
  return bonus;
}

const TEMPLATE_BY_ID: Readonly<Record<string, EquipTemplate>> = Object.fromEntries(
  EQUIP_CATALOG.map((t) => [t.id, t]),
);

export function getEquipTemplate(id: string): EquipTemplate | undefined {
  return TEMPLATE_BY_ID[id];
}

export function emptyEquipSave(): EquipmentSaveState {
  return {
    inventory: [
      { uid: 'eq-1', templateId: 'iron-blade', level: 1 },
      { uid: 'eq-2', templateId: 'travel-haori', level: 1 },
    ],
    equippedByHero: {},
    nextUid: 3,
  };
}

export function sanitizeEquipSave(raw: unknown): EquipmentSaveState {
  if (!raw || typeof raw !== 'object') return emptyEquipSave();
  const src = raw as Partial<EquipmentSaveState>;
  const inventory: OwnedEquipItem[] = [];
  const seenUids = new Set<string>();
  if (Array.isArray(src.inventory)) {
    for (const item of src.inventory) {
      if (!item || typeof item !== 'object') continue;
      const uid = typeof item.uid === 'string' && item.uid ? item.uid : '';
      const templateId = typeof item.templateId === 'string' ? item.templateId : '';
      if (!uid || seenUids.has(uid) || !TEMPLATE_BY_ID[templateId]) continue;
      seenUids.add(uid);
      const level = typeof item.level === 'number' && Number.isFinite(item.level)
        ? Math.max(1, Math.min(EQUIP_MAX_LEVEL, Math.floor(item.level)))
        : 1;
      inventory.push({ uid, templateId, level });
    }
  }
  const equippedByHero: EquipmentSaveState['equippedByHero'] = {};
  if (src.equippedByHero && typeof src.equippedByHero === 'object') {
    for (const [hero, slots] of Object.entries(src.equippedByHero)) {
      if (!slots || typeof slots !== 'object') continue;
      const cleanSlots: Partial<Record<EquipSlot, string>> = {};
      for (const slot of EQUIP_SLOTS) {
        const uid = (slots as Record<string, unknown>)[slot];
        if (typeof uid === 'string' && seenUids.has(uid)) {
          cleanSlots[slot] = uid;
        }
      }
      if (Object.keys(cleanSlots).length > 0) equippedByHero[hero] = cleanSlots;
    }
  }
  const nextUid = typeof src.nextUid === 'number' && Number.isFinite(src.nextUid) && src.nextUid > inventory.length
    ? Math.floor(src.nextUid)
    : inventory.length + 1;
  return { inventory, equippedByHero, nextUid };
}

export function equipUpgradeCost(rarity: EquipRarity, currentLevel: number): number | null {
  const lv = Math.max(1, Math.floor(currentLevel));
  if (lv >= EQUIP_MAX_LEVEL) return null;
  const mult = EQUIP_RARITY_META[rarity].costMult;
  return Math.round((70 + lv * 55) * mult);
}

export function equipSalvageValue(rarity: EquipRarity, level: number): number {
  const meta = EQUIP_RARITY_META[rarity];
  return Math.round(meta.salvageBase + Math.max(0, level - 1) * 30 * meta.costMult);
}

export function scaledItemStats(template: EquipTemplate, level: number): EquipStatBonuses {
  const lvMult = 1 + (Math.max(1, Math.min(EQUIP_MAX_LEVEL, level)) - 1) * 0.14;
  return {
    atkPct: (template.baseStats.atkPct ?? 0) * lvMult,
    hpPct: (template.baseStats.hpPct ?? 0) * lvMult,
    speedPct: (template.baseStats.speedPct ?? 0) * lvMult,
    critChance: (template.baseStats.critChance ?? 0) * lvMult,
    energyPct: (template.baseStats.energyPct ?? 0) * lvMult,
  };
}

export function zeroEquipBonuses(): EquipStatBonuses {
  return { atkPct: 0, hpPct: 0, speedPct: 0, critChance: 0, energyPct: 0 };
}

export function computeEquipBonuses(heroId: string, equipSave: EquipmentSaveState | undefined): EquipStatBonuses {
  const total = zeroEquipBonuses();
  if (!equipSave) return total;
  const slots = equipSave.equippedByHero?.[heroId];
  if (!slots) return total;
  for (const slot of EQUIP_SLOTS) {
    const uid = slots[slot];
    if (!uid) continue;
    const item = equipSave.inventory.find((i) => i.uid === uid);
    if (!item) continue;
    const tpl = TEMPLATE_BY_ID[item.templateId];
    if (!tpl) continue;
    const s = scaledItemStats(tpl, item.level);
    total.atkPct += s.atkPct;
    total.hpPct += s.hpPct;
    total.speedPct += s.speedPct;
    total.critChance += s.critChance;
    total.energyPct += s.energyPct;
  }
  return total;
}

function pickRarityTemplate(score: number, rng: number): EquipTemplate {
  const rarity: EquipRarity = score >= 1.19 ? 'sovereign' : score >= 0.88 ? 'epic' : score >= 0.58 ? 'rare' : 'common';
  const pool = EQUIP_CATALOG.filter((t) => t.rarity === rarity);
  const idx = Math.floor((rng * 997) % pool.length);
  return pool[Math.max(0, Math.min(pool.length - 1, idx))];
}

export function rollStageDrop(
  chapter: number,
  difficulty: 'easy' | 'normal' | 'hell',
  hasBoss: boolean,
  rng = Math.random(),
  dropRoll = Math.random(),
): EquipTemplate | null {
  // Skirmishes (X-1 / X-2) have a chance to drop nothing (still award Essence + EXP).
  // Boss finales (X-3), Boss Rush, and Abyss always guarantee 1 drop.
  const dropChance = hasBoss ? 1 : (difficulty === 'hell' ? 0.78 : difficulty === 'normal' ? 0.55 : 0.45);
  if (dropRoll >= dropChance) return null;

  const baseScore =
    rng
    + (difficulty === 'hell' ? 0.16 : difficulty === 'normal' ? 0.06 : 0)
    + (hasBoss ? 0.1 : 0)
    + Math.min(0.1, Math.max(0, chapter - 1) * 0.02);
  // Hell boss kills guarantee at least Rare gear (no Common drops from Hell lords).
  const score = difficulty === 'hell' && hasBoss ? Math.max(0.58, baseScore) : baseScore;
  return pickRarityTemplate(score, rng);
}

/** Mid-run monster drop classes (see rollKillGearDrop). Stage bosses are
 *  deliberately excluded — the stage-clear roll above already covers them. */
export type KillGearClass = 'regular' | 'armored' | 'tough' | 'minion' | 'echo';

/** Base per-kill gear chance by monster class (Easy). Normal ×1.25, Hell ×1.6. */
export const KILL_GEAR_DROP_CHANCE: Readonly<Record<KillGearClass, number>> = {
  regular: 0.004,
  armored: 0.012,
  tough: 0.025,
  minion: 0.01,
  echo: 0.3,
};

/** Hard cap on banked monster drops per run (Survival waves included). */
export const MAX_KILL_GEAR_DROPS_PER_RUN = 5;

export function rollKillGearDrop(
  chapter: number,
  difficulty: 'easy' | 'normal' | 'hell',
  cls: KillGearClass,
  rng = Math.random(),
  dropRoll = Math.random(),
): EquipTemplate | null {
  const diffMult = difficulty === 'hell' ? 1.6 : difficulty === 'normal' ? 1.25 : 1;
  if (dropRoll >= KILL_GEAR_DROP_CHANCE[cls] * diffMult) return null;
  const classBonus = cls === 'echo' ? 0.15 : cls === 'tough' || cls === 'minion' ? 0.05 : 0;
  const score =
    rng
    + (difficulty === 'hell' ? 0.14 : difficulty === 'normal' ? 0.06 : 0)
    + classBonus
    + Math.min(0.1, Math.max(0, chapter - 1) * 0.02);
  return pickRarityTemplate(score, rng);
}
