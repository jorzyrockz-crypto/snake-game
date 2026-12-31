import { describe, expect, it } from 'vitest';
import { DEFAULT_SAVE } from '../save';
import { emptyArenaSave } from './arena';
import { emptyMissionsState } from './missions';
import { computeMenuNotifications } from './notifications';
import { emptyPetSave } from './pets';
import { emptySkillTreeSave } from './skillTree';
import type { SaveData } from './types';

function freshSave(): SaveData {
  return {
    ...DEFAULT_SAVE,
    char: 'yuki',
    arena: emptyArenaSave('2026-12-31'),
    equipment: { inventory: [], equippedByHero: {}, nextUid: 1 },
    pets: emptyPetSave(),
    skillTrees: emptySkillTreeSave(),
    missions: emptyMissionsState(),
  };
}

describe('computeMenuNotifications', () => {
  it('stays quiet on a fresh save with no claimables or affordable upgrades', () => {
    const n = computeMenuNotifications(freshSave());
    expect(n.arena.kind).toBe('none');
    expect(n.skills.kind).toBe('none');
    expect(n.armory.kind).toBe('none');
    expect(n.pets.kind).toBe('none');
  });

  it('shows count pill for unclaimed Arena milestones and clears after claim', () => {
    const save = freshSave();
    save.arena = { ...save.arena!, trophies: 1400, claimedTierRewards: ['bronze'] };
    const before = computeMenuNotifications(save);
    expect(before.arena.kind).toBe('count');
    expect(before.arena.count).toBe(2); // silver + gold

    save.arena.claimedTierRewards = ['bronze', 'silver', 'gold'];
    const after = computeMenuNotifications(save);
    expect(after.arena.kind).toBe('none');
  });

  it('shows quiet dots for unlockable Skill node and empty Armory slot', () => {
    const save = freshSave();
    save.missions!.essence = 100;
    save.equipment = {
      inventory: [{ uid: 'u1', templateId: 'iron-blade', level: 1 }],
      equippedByHero: {},
      nextUid: 2,
    };
    const n = computeMenuNotifications(save);
    expect(n.skills.kind).toBe('dot');
    expect(n.armory.kind).toBe('dot');

    save.equipment!.equippedByHero.yuki = { weapon: 'u1' };
    expect(computeMenuNotifications(save).armory.kind).toBe('none');
  });
});
