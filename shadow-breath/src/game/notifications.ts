import { ARENA_TIERS } from './arena';
import { CHARACTERS } from './config';
import { EQUIP_SLOTS, getEquipTemplate } from './equipment';
import { unclaimedMissionsCount } from './missions';
import { petRankFor, petUpgradeCost, resolveActivePetId, summonablePetsCount, type PetId } from './pets';
import { canUnlockNode, getHeroSkillTree, spentOnHeroTree } from './skillTree';
import { earnedStatPointsFor, heroAllocationFor, totalAllocatedPoints } from './statUpgrades';
import type { CharacterId, SaveData } from './types';

export type NotificationKind = 'none' | 'dot' | 'count';

export interface MenuBadgeState {
  kind: NotificationKind;
  count: number;
  ariaSuffix: string;
}

export interface MenuNotifications {
  missions: MenuBadgeState;
  arena: MenuBadgeState;
  skills: MenuBadgeState;
  armory: MenuBadgeState;
  pets: MenuBadgeState;
  stats: MenuBadgeState;
  totalActionable: number;
}

const NONE_BADGE: MenuBadgeState = { kind: 'none', count: 0, ariaSuffix: '' };

function countBadge(count: number, noun: string): MenuBadgeState {
  if (count <= 0) return NONE_BADGE;
  return {
    kind: 'count',
    count,
    ariaSuffix: ` (${count} ${noun})`,
  };
}

function dotBadge(ariaSuffix: string): MenuBadgeState {
  return { kind: 'dot', count: 1, ariaSuffix };
}

export function computeMenuNotifications(save: SaveData): MenuNotifications {
  // 1. Missions — loud numeric count for claimable rewards
  const missionReady = unclaimedMissionsCount(save);
  const missions = countBadge(missionReady, 'ready to claim');

  // 2. Arena — loud numeric count for unclaimed division milestones
  const arenaSave = save.arena;
  const arenaMilestones = arenaSave
    ? ARENA_TIERS.filter(
        (t) =>
          arenaSave.trophies >= t.minTrophies &&
          !arenaSave.claimedTierRewards.includes(t.id) &&
          (t.marksReward > 0 || t.essenceReward > 0),
      ).length
    : 0;
  const arena = countBadge(arenaMilestones, 'milestone ready');

  // 3. Skills — quiet dot if active hero can unlock/upgrade a node
  const essence = save.missions?.essence ?? 0;
  const totalMedals = save.missions?.unlockedMedals?.length ?? 0;
  const spentMedals = (Object.keys(save.skillTrees?.byHero ?? {}) as CharacterId[]).reduce(
    (sum, h) => sum + spentOnHeroTree(save.skillTrees, h).medals,
    0,
  );
  const availableMedals = Math.max(0, totalMedals - spentMedals);
  const canUnlockAnySkill = getHeroSkillTree(save.char).some((node) =>
    canUnlockNode(save.skillTrees, save.char, node, essence, availableMedals),
  );
  const skills = canUnlockAnySkill ? dotBadge(' (skill unlock available)') : NONE_BADGE;

  // 4. Armory — quiet dot if active hero has an empty slot with an owned item for that slot
  const eq = save.equipment;
  let hasEmptySlotUpgrade = false;
  if (eq && eq.inventory.length > 0) {
    const heroSlots = eq.equippedByHero[save.char] ?? {};
    for (const slot of EQUIP_SLOTS) {
      if (heroSlots[slot]) continue;
      if (eq.inventory.some((item) => getEquipTemplate(item.templateId)?.slot === slot)) {
        hasEmptySlotUpgrade = true;
        break;
      }
    }
  }
  const armory = hasEmptySlotUpgrade ? dotBadge(' (gear ready to equip)') : NONE_BADGE;

  // 5. Pets — gold count pill if any pet can be summoned (100+ fragments), else quiet dot if rank upgrade ready
  const readyToSummon = summonablePetsCount(save.pets);
  const defaultPet = CHARACTERS[save.char].petId as PetId | undefined;
  const activePetId = resolveActivePetId(save.char, save.pets, defaultPet);
  const petCost = activePetId ? petUpgradeCost(petRankFor(save.pets, activePetId)) : null;
  const pets = readyToSummon > 0
    ? countBadge(readyToSummon, 'ready to summon')
    : petCost !== null && essence >= petCost
      ? dotBadge(' (rank upgrade ready)')
      : NONE_BADGE;

  // 6. Stats — count of unspent manual stat points for active hero
  const alloc = heroAllocationFor(save.heroAllocations, save.char);
  const unspentStats = Math.max(0, earnedStatPointsFor(save.chapterStars) - totalAllocatedPoints(alloc));
  const stats = countBadge(unspentStats, 'unspent stat points');

  return {
    missions,
    arena,
    skills,
    armory,
    pets,
    stats,
    totalActionable: missionReady + arenaMilestones + (canUnlockAnySkill ? 1 : 0) + (hasEmptySlotUpgrade ? 1 : 0) + (pets.kind !== 'none' ? 1 : 0),
  };
}
