import { describe, expect, it } from 'vitest';
import {
  SHRINE_MEDAL_CATALOG,
  TITLE_CATALOG,
  isTitleUnlocked,
  resolveEquippedMedal,
  resolveEquippedTitle,
} from '../titles';

describe('Badge, Medal & Title Equip Catalog', () => {
  it('contains all 28 titles (22 mission + 6 shop) and 8 Shrine Medals', () => {
    expect(TITLE_CATALOG.length).toBe(28);
    expect(TITLE_CATALOG.filter((t) => t.source === 'mission').length).toBe(22);
    // 3 Arena Exchange titles (Marks) + 3 Coin titles (Staples stall).
    expect(TITLE_CATALOG.filter((t) => t.source === 'shop').length).toBe(6);
    expect(SHRINE_MEDAL_CATALOG.length).toBe(8);
  });

  it('normalizes both mission plain strings and shop slug IDs', () => {
    const save = {
      equippedTitle: 'title-shadow-duelist',
      missions: { unlockedTitles: ['Frost Sentinel'] } as never,
      shop: { unlockedShopTitles: ['title-shadow-duelist'] } as never,
    };
    const eqShop = resolveEquippedTitle(save);
    expect(eqShop?.label).toBe('Shadow Duelist');

    const eqMission = resolveEquippedTitle({ ...save, equippedTitle: 'Frost Sentinel' });
    expect(eqMission?.label).toBe('Frost Sentinel');
  });

  it('returns null safely when equipped title or medal is locked or unknown', () => {
    const save = {
      equippedTitle: 'Immortal Sovereign',
      equippedMedal: 'ui/medal-shrine-8.webp',
      missions: { unlockedTitles: ['Pathfinder'], unlockedMedals: ['ui/medal-shrine-1.webp'] } as never,
      shop: { unlockedShopTitles: [] } as never,
    };
    expect(resolveEquippedTitle(save)).toBeNull();
    expect(resolveEquippedMedal(save)).toBeNull();

    expect(resolveEquippedMedal({ ...save, equippedMedal: 'ui/medal-shrine-1.webp' })?.name).toBe('Blossom Shrine Crest');
    expect(isTitleUnlocked(save, TITLE_CATALOG.find((t) => t.id === 'Pathfinder')!)).toBe(true);
  });
});
