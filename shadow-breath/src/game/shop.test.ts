import { describe, expect, it } from 'vitest';
import {
  ARENA_EXCHANGE_OFFERS,
  MARKET_REROLL_MAX_PER_DAY,
  SHOP_GEAR_COIN_PRICE,
  computeRunCoinsEarned,
  equipSellCoinValue,
  generateDailyMarketOffers,
  marketRerollCost,
  sanitizeShopSave,
} from './shop';
import type { EquipRarity } from './equipment';

describe('shop economy domain', () => {
  it('enforces >= 4x anti-arbitrage buy/sell ratio across every rarity', () => {
    const rarities: EquipRarity[] = ['common', 'rare', 'epic', 'sovereign'];
    for (const r of rarities) {
      const buy = SHOP_GEAR_COIN_PRICE[r];
      const sell = equipSellCoinValue(r, 1);
      expect(buy / sell).toBeGreaterThanOrEqual(4);
    }
  });

  it('computes run coins matching difficulty multipliers and skips training', () => {
    expect(computeRunCoinsEarned(10, 0, true, 'easy', 'story')).toBe(192);
    expect(computeRunCoinsEarned(15, 0, true, 'normal', 'story')).toBe(300);
    expect(computeRunCoinsEarned(24, 1, true, 'normal', 'story')).toBe(508);
    expect(computeRunCoinsEarned(50, 5, true, 'hell', 'training')).toBe(0);
  });

  it('scales reroll cost exponentially and caps daily rerolls', () => {
    expect(marketRerollCost(0)).toBe(100);
    expect(marketRerollCost(1)).toBe(200);
    expect(marketRerollCost(2)).toBe(400);
    expect(marketRerollCost(3)).toBe(800);
    expect(marketRerollCost(MARKET_REROLL_MAX_PER_DAY)).toBeNull();
  });

  it('generates deterministic daily rotating market offers covering all 4 rarities', () => {
    const a = generateDailyMarketOffers('2027-01-01', 0);
    const b = generateDailyMarketOffers('2027-01-01', 0);
    expect(a).toHaveLength(4);
    expect(a).toEqual(b);
    expect(a.map((o) => o.rarity)).toEqual(['common', 'rare', 'epic', 'sovereign']);
    expect(ARENA_EXCHANGE_OFFERS.some((o) => o.kind === 'seal')).toBe(true);
  });

  it('resets daily/weekly counters on new date/week while keeping permanent seals and titles', () => {
    const now = new Date('2027-01-01T12:00:00Z');
    const clean = sanitizeShopSave(
      {
        dateKey: '2026-12-01',
        weekKey: '2026-W49',
        rerollCount: 3,
        purchasedOfferIds: ['old'],
        weeklyPurchases: { 'arena-seal': 2 },
        unlockedShopTitles: ['title-shadow-duelist'],
        keystoneSeals: 3,
      },
      now,
    );
    expect(clean.rerollCount).toBe(0);
    expect(clean.purchasedOfferIds).toEqual([]);
    expect(clean.weeklyPurchases).toEqual({});
    expect(clean.unlockedShopTitles).toEqual(['title-shadow-duelist']);
    expect(clean.keystoneSeals).toBe(3);
  });
});
