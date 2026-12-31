import { describe, expect, it } from 'vitest';
import { formatBonusLines } from '../components/SkillTreeOverlay';
import {
  canUnlockNode,
  computeSkillTreeBonuses,
  emptySkillTreeSave,
  getHeroSkillTree,
  sanitizeSkillTreeSave,
  spentOnHeroTree,
  type SkillTreeSaveState,
} from './skillTree';
import type { CharacterId } from './types';

const HEROES: CharacterId[] = ['yuki', 'ren', 'zeko', 'lumi', 'theo', 'vexa', 'hana', 'jorux'];

describe('skillTree domain', () => {
  it('defines 9 valid nodes (3 branches x 3 tiers) for every hero', () => {
    for (const heroId of HEROES) {
      const nodes = getHeroSkillTree(heroId);
      expect(nodes).toHaveLength(9);
      const ids = new Set(nodes.map((n) => n.id));
      expect(ids.size).toBe(9);
      for (const n of nodes) {
        if (n.prereqId) expect(ids.has(n.prereqId)).toBe(true);
      }
    }
  });

  it('enforces prerequisites, essence/medal costs, and active keystone exclusivity', () => {
    const nodes = getHeroSkillTree('yuki');
    const b1 = nodes.find((n) => n.id === 'blade-1')!;
    const b2 = nodes.find((n) => n.id === 'blade-2')!;
    const b3 = nodes.find((n) => n.id === 'blade-3')!;
    const empty = emptySkillTreeSave();

    expect(canUnlockNode(empty, 'yuki', b1, 60, 0)).toBe(true);
    expect(canUnlockNode(empty, 'yuki', b1, 59, 0)).toBe(false);
    expect(canUnlockNode(empty, 'yuki', b2, 500, 5)).toBe(false);

    const progressed: SkillTreeSaveState = {
      byHero: {
        yuki: {
          ranks: { 'blade-1': 3, 'blade-2': 2, 'blade-3': 1, 'spirit-1': 1, 'spirit-2': 1, 'spirit-3': 1 },
          activeKeystone: 'blade-3',
        },
      },
    };
    expect(canUnlockNode(progressed, 'yuki', b3, 999, 9)).toBe(false); // maxed

    const bladeBonuses = computeSkillTreeBonuses('yuki', progressed, 1);
    expect(bladeBonuses.atkPct).toBeCloseTo(0.09);
    expect(bladeBonuses.conditionalDmgPct).toBeCloseTo(0.22); // 2*0.05 + 0.12 keystone
    expect(bladeBonuses.ultDmgPct).toBe(0); // spirit-3 unlocked but not active

    const scaled = computeSkillTreeBonuses('yuki', progressed, 0.25);
    expect(scaled.atkPct).toBeCloseTo(0.09 * 0.25);

    const spent = spentOnHeroTree(progressed, 'yuki');
    expect(spent.medals).toBe(2);
    expect(spent.essence).toBeGreaterThan(600);
  });

  it('sanitizes invalid ranks and clears unowned activeKeystone', () => {
    const clean = sanitizeSkillTreeSave({
      byHero: {
        ren: {
          ranks: { 'blade-1': 99, 'bad-node': 2, 'step-1': -1 },
          activeKeystone: 'blade-3',
        },
      },
    });
    expect(clean.byHero.ren?.ranks).toEqual({ 'blade-1': 3 });
    expect(clean.byHero.ren?.activeKeystone).toBeNull();
  });
});

describe('formatBonusLines (unlock floaters)', () => {
  it('formats gains and cooldown reductions in table order', () => {
    expect(formatBonusLines({ atkPct: 0.03 })).toEqual(['+3% Attack']);
    expect(formatBonusLines({ dashCdPct: 0.04, speedPct: 0.02 })).toEqual(['+2% Move Speed', '-4% Dash Cooldown']);
    expect(formatBonusLines({ conditionalDmgPct: 0.12, critChance: 0.03 })).toEqual(['+3% Crit Chance', '+12% Conditional Damage']);
    expect(formatBonusLines({})).toEqual([]);
  });
});
