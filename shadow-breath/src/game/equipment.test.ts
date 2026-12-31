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
  rollKillGearDrop,
  sanitizeEquipSave,
} from './equipment';
import { createGameState } from './simulation';

describe('Equipment system', () => {
  it('seeds starter weapon & garment and sanitizes tampered save data', () => {
    const base = emptyEquipSave();
    expect(base.inventory).toHaveLength(2);
    expect(EQUIP_CATALOG).toHaveLength(28);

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

  it('rolls rare mid-run monster drops with a difficulty multiplier', () => {
    // A failed drop roll yields nothing at every class rate (echo is highest).
    expect(rollKillGearDrop(1, 'easy', 'echo', 0.1, 0.99)).toBeNull();
    expect(rollKillGearDrop(1, 'easy', 'regular', 0.3, 0.005)).toBeNull();
    // Hell multiplies the regular rate ×1.6 (0.4% → 0.64%): 0.5% now succeeds.
    const hellRegular = rollKillGearDrop(1, 'hell', 'regular', 0.1, 0.005);
    expect(hellRegular?.rarity).toBe('common');
    // Per-class rates (Easy base): regular .4% / armored 1.2% / tough 2.5% / minion 1% / echo 30%.
    expect(rollKillGearDrop(1, 'easy', 'regular', 0.1, 0.003)?.rarity).toBe('common');
    expect(rollKillGearDrop(1, 'easy', 'armored', 0.1, 0.003)?.rarity).toBe('common');
    expect(rollKillGearDrop(1, 'easy', 'armored', 0.1, 0.015)).toBeNull();
    expect(rollKillGearDrop(1, 'easy', 'tough', 0.1, 0.02)?.rarity).toBe('common');
    expect(rollKillGearDrop(1, 'easy', 'minion', 0.1, 0.009)?.rarity).toBe('common');
    expect(rollKillGearDrop(1, 'easy', 'echo', 0.1, 0.29)?.rarity).toBe('common');
    // Class rarity perks: echo +0.15 lands a .74 roll in epic; tough +0.05 in rare.
    expect(rollKillGearDrop(1, 'easy', 'echo', 0.74, 0.1)?.rarity).toBe('epic');
    expect(rollKillGearDrop(1, 'easy', 'regular', 0.53, 0.001)?.rarity).toBe('common');
    expect(rollKillGearDrop(1, 'easy', 'tough', 0.53, 0.001)?.rarity).toBe('rare');
  });

  it('gives every slot seven items and tags the new per-chapter set pieces', () => {
    expect(new Set(EQUIP_CATALOG.map((i) => i.id)).size).toBe(EQUIP_CATALOG.length);
    for (const slot of ['weapon', 'garment', 'charm', 'relic'] as const) {
      expect(EQUIP_CATALOG.filter((i) => i.slot === slot)).toHaveLength(7);
    }
    const chapterTagged = EQUIP_CATALOG.filter((i) => i.chapterDrop !== undefined);
    expect(chapterTagged.length).toBeGreaterThanOrEqual(20);
    for (const item of chapterTagged) {
      expect(item.chapterDrop).toBeGreaterThanOrEqual(1);
      expect(item.chapterDrop).toBeLessThanOrEqual(6);
    }
    expect(EQUIP_CATALOG.find((i) => i.id === 'gale-tanto')?.chapterDrop).toBe(3);
    expect(EQUIP_CATALOG.find((i) => i.id === 'phantom-fang')?.chapterDrop).toBe(5);
    expect(EQUIP_CATALOG.find((i) => i.id === 'dragon-pearl')?.chapterDrop).toBe(3);
    expect(EQUIP_CATALOG.find((i) => i.id === 'foxfire-core')?.chapterDrop).toBe(5);
  });

  it('defines 22 unique special passives and applies star-tuned + Essence bonuses', () => {
    const withSpecial = EQUIP_CATALOG.filter((i) => i.rarity !== 'common');
    expect(withSpecial).toHaveLength(22);
    expect(new Set(withSpecial.map((i) => i.special?.id)).size).toBe(22);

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
