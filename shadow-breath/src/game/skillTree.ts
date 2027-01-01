import type { CharacterId } from './types';

export type SkillBranchId = 'blade' | 'step' | 'spirit';
export type SkillNodeTier = 1 | 2 | 3;

export interface SkillTreeBonuses {
  atkPct: number;
  hpPct: number;
  speedPct: number;
  critChance: number;
  dashCdPct: number;
  skillCdPct: number;
  energyGainPct: number;
  conditionalDmgPct: number;
  bossDmgPct: number;
  ultDmgPct: number;
}

export interface SkillNodeDef {
  id: string;
  branch: SkillBranchId;
  tier: SkillNodeTier;
  name: string;
  description: string;
  maxRank: number;
  prereqId?: string;
  essenceCosts: number[];
  medalCost: number;
  perRank: Partial<SkillTreeBonuses>;
}

export interface HeroSkillTreeSave {
  ranks: Record<string, number>;
  activeKeystone: string | null;
}

export interface SkillTreeSaveState {
  byHero: Partial<Record<CharacterId, HeroSkillTreeSave>>;
}

export const SKILL_BRANCHES: ReadonlyArray<{ id: SkillBranchId; label: string; accent: string }> = [
  { id: 'blade', label: 'Blade', accent: '#fb7185' },
  { id: 'step', label: 'Step', accent: '#7dd3fc' },
  { id: 'spirit', label: 'Spirit', accent: '#f6d58a' },
];

export function emptySkillTreeBonuses(): SkillTreeBonuses {
  return {
    atkPct: 0,
    hpPct: 0,
    speedPct: 0,
    critChance: 0,
    dashCdPct: 0,
    skillCdPct: 0,
    energyGainPct: 0,
    conditionalDmgPct: 0,
    bossDmgPct: 0,
    ultDmgPct: 0,
  };
}

export function emptyHeroSkillTreeSave(): HeroSkillTreeSave {
  return { ranks: {}, activeKeystone: null };
}

export function emptySkillTreeSave(): SkillTreeSaveState {
  return { byHero: {} };
}

const KEYSTONES: Record<
  CharacterId,
  Record<SkillBranchId, { name: string; description: string; bonus: Partial<SkillTreeBonuses> }>
> = {
  yuki: {
    blade: {
      name: 'Glacial Execution',
      description: '+12% damage vs slowed, stunned, or low-HP foes.',
      bonus: { conditionalDmgPct: 0.12, critChance: 0.03 },
    },
    step: {
      name: 'Winter Veil',
      description: '-12% dash cooldown and +8% max HP.',
      bonus: { dashCdPct: 0.12, hpPct: 0.08 },
    },
    spirit: {
      name: 'Frostbite Sovereign',
      description: '+16% ultimate damage and +8% energy gain.',
      bonus: { ultDmgPct: 0.16, energyGainPct: 0.08 },
    },
  },
  ren: {
    blade: {
      name: 'Cinder Sovereign',
      description: '+10% attack and +6% boss damage.',
      bonus: { atkPct: 0.1, bossDmgPct: 0.06 },
    },
    step: {
      name: 'Ashward Stride',
      description: '+10% max HP and +5% move speed.',
      bonus: { hpPct: 0.1, speedPct: 0.05 },
    },
    spirit: {
      name: 'Solar Tempest',
      description: '+18% ultimate damage and -6% skill cooldown.',
      bonus: { ultDmgPct: 0.18, skillCdPct: 0.06 },
    },
  },
  zeko: {
    blade: {
      name: 'Arc Fang',
      description: '+8% attack and +5% crit chance.',
      bonus: { atkPct: 0.08, critChance: 0.05 },
    },
    step: {
      name: 'Tempest Step',
      description: '-16% dash cooldown and +6% move speed.',
      bonus: { dashCdPct: 0.16, speedPct: 0.06 },
    },
    spirit: {
      name: 'Thunder Refrain',
      description: '-10% skill cooldown and +10% energy gain.',
      bonus: { skillCdPct: 0.1, energyGainPct: 0.1 },
    },
  },
  theo: {
    blade: {
      name: 'Granite Breaker',
      description: '+10% boss damage and +6% attack.',
      bonus: { bossDmgPct: 0.1, atkPct: 0.06 },
    },
    step: {
      name: 'Bastion Oath',
      description: '+14% max HP and -6% dash cooldown.',
      bonus: { hpPct: 0.14, dashCdPct: 0.06 },
    },
    spirit: {
      name: 'Earthcaller Seal',
      description: '+14% ultimate damage and +10% energy gain.',
      bonus: { ultDmgPct: 0.14, energyGainPct: 0.1 },
    },
  },
  vexa: {
    blade: {
      name: 'Nightfall Echo',
      description: '+6% crit chance and +10% conditional damage.',
      bonus: { critChance: 0.06, conditionalDmgPct: 0.1 },
    },
    step: {
      name: 'Mirror Phantom',
      description: '-14% dash cooldown and +5% move speed.',
      bonus: { dashCdPct: 0.14, speedPct: 0.05 },
    },
    spirit: {
      name: 'Eclipse Dominion',
      description: '+18% ultimate damage and -6% skill cooldown.',
      bonus: { ultDmgPct: 0.18, skillCdPct: 0.06 },
    },
  },
  lumi: {
    blade: {
      name: 'Starlight Edge',
      description: '+8% attack and +10% conditional damage.',
      bonus: { atkPct: 0.08, conditionalDmgPct: 0.1 },
    },
    step: {
      name: 'Glade Sanctuary',
      description: '+12% max HP and -8% dash cooldown.',
      bonus: { hpPct: 0.12, dashCdPct: 0.08 },
    },
    spirit: {
      name: 'Astral Chorus',
      description: '-10% skill cooldown and +14% energy gain.',
      bonus: { skillCdPct: 0.1, energyGainPct: 0.14 },
    },
  },
  hana: {
    blade: {
      name: 'Petal Vortex',
      description: '+12% conditional damage and +5% attack.',
      bonus: { conditionalDmgPct: 0.12, atkPct: 0.05 },
    },
    step: {
      name: 'Dreamstep Drift',
      description: '-12% dash cooldown and +6% move speed.',
      bonus: { dashCdPct: 0.12, speedPct: 0.06 },
    },
    spirit: {
      name: 'Bloom Ascendant',
      description: '+16% ultimate damage and -8% skill cooldown.',
      bonus: { ultDmgPct: 0.16, skillCdPct: 0.08 },
    },
  },
  jorux: {
    blade: {
      name: 'Scarlet Cadence',
      description: '+9% attack and +5% crit chance.',
      bonus: { atkPct: 0.09, critChance: 0.05 },
    },
    step: {
      name: 'Crimson Stride',
      description: '+10% max HP and -10% dash cooldown.',
      bonus: { hpPct: 0.1, dashCdPct: 0.1 },
    },
    spirit: {
      name: 'Starfall Decree',
      description: '+18% ultimate damage and +10% energy gain.',
      bonus: { ultDmgPct: 0.18, energyGainPct: 0.1 },
    },
  },
  asta: {
    blade: {
      name: 'Verdant Thorns',
      description: '+8% attack and +6% crit chance.',
      bonus: { atkPct: 0.08, critChance: 0.06 },
    },
    step: {
      name: 'Grove Step',
      description: '+12% max HP and +6% move speed.',
      bonus: { hpPct: 0.12, speedPct: 0.06 },
    },
    spirit: {
      name: 'First Bloom',
      description: '+15% ultimate power and +12% energy gain.',
      bonus: { ultDmgPct: 0.15, energyGainPct: 0.12 },
    },
  },
  gwyn: {
    blade: {
      name: 'Monarch’s Ash',
      description: '+10% attack and +8% crit chance.',
      bonus: { atkPct: 0.1, critChance: 0.08 },
    },
    step: {
      name: 'Shadow Exchange',
      description: '+8% move speed and +10% energy gain.',
      bonus: { speedPct: 0.08, energyGainPct: 0.1 },
    },
    spirit: {
      name: 'Legion of Ash',
      description: '+20% ultimate damage and +8% crit chance.',
      bonus: { ultDmgPct: 0.2, critChance: 0.08 },
    },
  },
};

export function getHeroSkillTree(heroId: CharacterId): SkillNodeDef[] {
  const keys = KEYSTONES[heroId] ?? KEYSTONES.yuki;
  return [
    {
      id: 'blade-1',
      branch: 'blade',
      tier: 1,
      name: 'Keen Edge',
      description: '+3% attack per rank.',
      maxRank: 3,
      essenceCosts: [60, 90, 120],
      medalCost: 0,
      perRank: { atkPct: 0.03 },
    },
    {
      id: 'blade-2',
      branch: 'blade',
      tier: 2,
      name: 'Armor Breaker',
      description: '+5% damage vs slowed, stunned, or low-HP foes per rank.',
      maxRank: 2,
      prereqId: 'blade-1',
      essenceCosts: [150, 220],
      medalCost: 0,
      perRank: { conditionalDmgPct: 0.05 },
    },
    {
      id: 'blade-3',
      branch: 'blade',
      tier: 3,
      name: keys.blade.name,
      description: keys.blade.description,
      maxRank: 1,
      prereqId: 'blade-2',
      essenceCosts: [320],
      medalCost: 1,
      perRank: keys.blade.bonus,
    },
    {
      id: 'step-1',
      branch: 'step',
      tier: 1,
      name: 'Fleet Foot',
      description: '-4% dash cooldown and +2% move speed per rank.',
      maxRank: 3,
      essenceCosts: [60, 90, 120],
      medalCost: 0,
      perRank: { dashCdPct: 0.04, speedPct: 0.02 },
    },
    {
      id: 'step-2',
      branch: 'step',
      tier: 2,
      name: 'Iron Will',
      description: '+5% max HP per rank.',
      maxRank: 2,
      prereqId: 'step-1',
      essenceCosts: [150, 220],
      medalCost: 0,
      perRank: { hpPct: 0.05 },
    },
    {
      id: 'step-3',
      branch: 'step',
      tier: 3,
      name: keys.step.name,
      description: keys.step.description,
      maxRank: 1,
      prereqId: 'step-2',
      essenceCosts: [320],
      medalCost: 1,
      perRank: keys.step.bonus,
    },
    {
      id: 'spirit-1',
      branch: 'spirit',
      tier: 1,
      name: 'Quiet Breath',
      description: '-3% skill cooldown per rank.',
      maxRank: 3,
      essenceCosts: [60, 90, 120],
      medalCost: 0,
      perRank: { skillCdPct: 0.03 },
    },
    {
      id: 'spirit-2',
      branch: 'spirit',
      tier: 2,
      name: 'Radiant Surge',
      description: '+6% energy gain per rank.',
      maxRank: 2,
      prereqId: 'spirit-1',
      essenceCosts: [150, 220],
      medalCost: 0,
      perRank: { energyGainPct: 0.06 },
    },
    {
      id: 'spirit-3',
      branch: 'spirit',
      tier: 3,
      name: keys.spirit.name,
      description: keys.spirit.description,
      maxRank: 1,
      prereqId: 'spirit-2',
      essenceCosts: [320],
      medalCost: 1,
      perRank: keys.spirit.bonus,
    },
  ];
}

const VALID_HERO_IDS: CharacterId[] = ['yuki', 'ren', 'zeko', 'lumi', 'theo', 'vexa', 'hana', 'jorux', 'asta', 'gwyn'];

export function sanitizeSkillTreeSave(raw: unknown): SkillTreeSaveState {
  if (!raw || typeof raw !== 'object') return emptySkillTreeSave();
  const byHeroRaw = (raw as Partial<SkillTreeSaveState>).byHero;
  if (!byHeroRaw || typeof byHeroRaw !== 'object') return emptySkillTreeSave();
  const byHero: Partial<Record<CharacterId, HeroSkillTreeSave>> = {};
  for (const heroId of VALID_HERO_IDS) {
    const entry = byHeroRaw[heroId];
    if (!entry || typeof entry !== 'object') continue;
    const nodes = getHeroSkillTree(heroId);
    const maxMap = new Map(nodes.map((n) => [n.id, n.maxRank]));
    const ranks: Record<string, number> = {};
    if (entry.ranks && typeof entry.ranks === 'object') {
      for (const [nodeId, val] of Object.entries(entry.ranks)) {
        const max = maxMap.get(nodeId);
        if (!max || typeof val !== 'number' || !Number.isFinite(val)) continue;
        const clamped = Math.max(0, Math.min(max, Math.floor(val)));
        if (clamped > 0) ranks[nodeId] = clamped;
      }
    }
    const keystoneId =
      typeof entry.activeKeystone === 'string' &&
      (entry.activeKeystone === 'blade-3' || entry.activeKeystone === 'step-3' || entry.activeKeystone === 'spirit-3') &&
      (ranks[entry.activeKeystone] ?? 0) >= 1
        ? entry.activeKeystone
        : null;
    if (Object.keys(ranks).length > 0 || keystoneId) {
      byHero[heroId] = { ranks, activeKeystone: keystoneId };
    }
  }
  return { byHero };
}

export function heroSkillTreeSaveFor(save: SkillTreeSaveState | undefined, heroId: CharacterId): HeroSkillTreeSave {
  return save?.byHero[heroId] ?? emptyHeroSkillTreeSave();
}

export function nodeRankFor(save: SkillTreeSaveState | undefined, heroId: CharacterId, nodeId: string): number {
  return heroSkillTreeSaveFor(save, heroId).ranks[nodeId] ?? 0;
}

export function isPrereqMet(save: SkillTreeSaveState | undefined, heroId: CharacterId, node: SkillNodeDef): boolean {
  if (!node.prereqId) return true;
  return nodeRankFor(save, heroId, node.prereqId) >= 1;
}

export function nextNodeCost(
  save: SkillTreeSaveState | undefined,
  heroId: CharacterId,
  node: SkillNodeDef,
): { essence: number; medals: number } | null {
  const rank = nodeRankFor(save, heroId, node.id);
  if (rank >= node.maxRank) return null;
  return {
    essence: node.essenceCosts[rank] ?? node.essenceCosts[node.essenceCosts.length - 1],
    medals: rank === 0 ? node.medalCost : 0,
  };
}

export function canUnlockNode(
  save: SkillTreeSaveState | undefined,
  heroId: CharacterId,
  node: SkillNodeDef,
  essence: number,
  medals: number,
): boolean {
  const cost = nextNodeCost(save, heroId, node);
  if (!cost) return false;
  if (!isPrereqMet(save, heroId, node)) return false;
  return essence >= cost.essence && medals >= cost.medals;
}

export function computeSkillTreeBonuses(
  heroId: CharacterId,
  save: SkillTreeSaveState | undefined,
  scaleFactor = 1,
): SkillTreeBonuses {
  const out = emptySkillTreeBonuses();
  if (!save || scaleFactor <= 0) return out;
  const heroSave = heroSkillTreeSaveFor(save, heroId);
  const nodes = getHeroSkillTree(heroId);
  for (const node of nodes) {
    const rank = heroSave.ranks[node.id] ?? 0;
    if (rank <= 0) continue;
    // Only the equipped Tier-3 Keystone contributes its bonus.
    if (node.tier === 3 && heroSave.activeKeystone !== node.id) continue;
    for (const [k, v] of Object.entries(node.perRank) as Array<[keyof SkillTreeBonuses, number]>) {
      out[k] += v * rank * scaleFactor;
    }
  }
  return out;
}

export function spentOnHeroTree(save: SkillTreeSaveState | undefined, heroId: CharacterId): { essence: number; medals: number } {
  const heroSave = heroSkillTreeSaveFor(save, heroId);
  const nodes = getHeroSkillTree(heroId);
  let essence = 0;
  let medals = 0;
  for (const node of nodes) {
    const rank = heroSave.ranks[node.id] ?? 0;
    for (let r = 0; r < rank; r++) {
      essence += node.essenceCosts[r] ?? node.essenceCosts[node.essenceCosts.length - 1];
      if (r === 0) medals += node.medalCost;
    }
  }
  return { essence, medals };
}
