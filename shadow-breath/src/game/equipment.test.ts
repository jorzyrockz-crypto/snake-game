import { describe, expect, it } from 'vitest';
import {
  EQUIP_CATALOG,
  EQUIP_MAX_LEVEL,
  activeSpecialIds,
  computeEquipBonuses,
  emptyEquipSave,
  equipEssenceBonusPct,
  equipSalvageValue,
  equipUpgradeCost,
  rollStageDrop,
  sanitizeEquipSave,
} from './equipment';
import { createGameState } from './simulation';

describe('Equipment system', () => {
  it('seeds starter weapon & garment and sanitizes tampered save data', () => {
    const base = emptyEquipSave();
    expect(base.inventory).toHaveLength(2);
    expect(EQUIP_CATALOG).toHaveLength(16);

    const clean = sanitizeEquipSave({
      inventory: [
        { uid: 'eq-1', templateId: 'iron-blade', level: 99 },
        { uid: 'eq-2', templateId: 'nonexistent', level: 2 },
      ],
      equippedByHero: { ren: { weapon: 'eq-1', charm: 'missing' } },
      nextUid: 1,
    });
    expect(clean.inventory).toHaveLength(1);
    expect(clean.inventory[0].level).toBe(EQUIP_MAX_LEVEL);
    expect(clean.equippedByHero.ren?.weapon).toBe('eq-1');
    expect(clean.equippedByHero.ren?.charm).toBeUndefined();
    expect(equipUpgradeCost('common', EQUIP_MAX_LEVEL)).toBeNull();
    expect(equipSalvageValue('sovereign', 1)).toBeGreaterThan(equipSalvageValue('common', 1));
  });

  it('computes equip bonuses and applies hpPct/speedPct in createGameState', () => {
    const save = {
      inventory: [
        { uid: 'eq-1', templateId: 'dawn-vestment', level: 3 },
        { uid: 'eq-2', templateId: 'eclipse-sovereign', level: 1 },
      ],
      equippedByHero: { ren: { garment: 'eq-1', weapon: 'eq-2' } },
      nextUid: 3,
    };
    const bonuses = computeEquipBonuses('ren', save);
    expect(bonuses.hpPct).toBeGreaterThan(0.2);
    expect(bonuses.atkPct).toBeGreaterThan(0.15);

    const baseState = createGameState('ren', 'story', 'easy', true, 1);
    const gearedState = createGameState('ren', 'story', 'easy', true, 1, undefined, 1, undefined, bonuses);
    expect(gearedState.player.maxHp).toBeGreaterThan(baseState.player.maxHp);
    expect(gearedState.player.speed).toBeGreaterThan(baseState.player.speed);
  });

  it('rolls valid rarity-scaled drops for episodes and bosses (tighter grind)', () => {
    expect(rollStageDrop(1, 'easy', false, 0.1, 0.9)).toBeNull();
    const easyDrop = rollStageDrop(1, 'easy', false, 0.1, 0.1);
    const hellBossDrop = rollStageDrop(6, 'hell', true, 0.9, 0.99);
    expect(easyDrop?.rarity).toBe('common');
    expect(hellBossDrop?.rarity).toBe('sovereign');
  });

  it('defines 12 unique special passives and applies star-tuned + Essence bonuses', () => {
    const withSpecial = EQUIP_CATALOG.filter((i) => i.rarity !== 'common');
    expect(withSpecial).toHaveLength(12);
    expect(new Set(withSpecial.map((i) => i.special?.id)).size).toBe(12);

    const save = {
      inventory: [
        { uid: 'eq-1', templateId: 'astral-compass', level: 1 },
        { uid: 'eq-2', templateId: 'silk-crown', level: 1 },
      ],
      equippedByHero: { ren: { charm: 'eq-1', relic: 'eq-2' } },
      nextUid: 3,
    };
    const specs = activeSpecialIds('ren', save);
    expect(specs).toContain('star-tuned');
    expect(specs).toContain('sovereign-tithe');
    expect(equipEssenceBonusPct(specs)).toBeCloseTo(0.22);

    const state = createGameState('ren', 'story', 'easy', true, 1, undefined, 1, undefined, undefined, specs);
    expect(state.player.energy).toBe(25);
  });
});
