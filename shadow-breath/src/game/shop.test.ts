import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  ARENA_EXCHANGE_OFFERS,
  COIN_TITLE_OFFERS,
  DAILY_MARKET_RARITIES,
  ESSENCE_POUCH_AMOUNT,
  ESSENCE_POUCH_COIN_PRICE,
  ESSENCE_SELL_AMOUNT,
  ESSENCE_SELL_COIN_GAIN,
  GEAR_CRATE_COIN_PRICE,
  GEAR_CRATE_RARITY_WEIGHTS,
  GRAND_ESSENCE_POUCH_AMOUNT,
  GRAND_ESSENCE_POUCH_COIN_PRICE,
  MARKET_REROLL_MAX_PER_DAY,
  SHOP_GEAR_COIN_PRICE,
  computeRunCoinsEarned,
  equipSellCoinValue,
  generateDailyMarketOffers,
  marketRerollCost,
  rollGearCrateTemplate,
  sanitizeShopSave,
} from './shop';
import { TITLE_CATALOG } from './titles';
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
    expect(a).toHaveLength(6);
    expect(a).toEqual(b);
    expect(a.map((o) => o.rarity)).toEqual([...DAILY_MARKET_RARITIES]);
    // First four slots keep the original layout so offers purchased before
    // the expansion remain valid for the rest of the day.
    expect(a.slice(0, 4).map((o) => o.rarity)).toEqual(['common', 'rare', 'epic', 'sovereign']);
    expect(ARENA_EXCHANGE_OFFERS.some((o) => o.kind === 'seal')).toBe(true);
  });

  it('keeps currency conversion rates arbitrage-free', () => {
    // Selling Essence back pays less per unit than buying it costs.
    expect(ESSENCE_SELL_COIN_GAIN / ESSENCE_SELL_AMOUNT)
      .toBeLessThan(ESSENCE_POUCH_COIN_PRICE / ESSENCE_POUCH_AMOUNT);
    // Bulk pouch beats the small pouch rate (convenience tier, not a loop:
    // selling a grand pouch back still loses Coins).
    expect(GRAND_ESSENCE_POUCH_COIN_PRICE / GRAND_ESSENCE_POUCH_AMOUNT)
      .toBeLessThan(ESSENCE_POUCH_COIN_PRICE / ESSENCE_POUCH_AMOUNT);
    expect(GRAND_ESSENCE_POUCH_AMOUNT * (ESSENCE_SELL_COIN_GAIN / ESSENCE_SELL_AMOUNT))
      .toBeLessThan(GRAND_ESSENCE_POUCH_COIN_PRICE);
  });

  it('prices the gear crate above its expected roll value with sane weights', () => {
    const weights = Object.values(GEAR_CRATE_RARITY_WEIGHTS);
    expect(weights.reduce((a, b) => a + b, 0)).toBeCloseTo(1);
    const ev = (Object.entries(GEAR_CRATE_RARITY_WEIGHTS) as [EquipRarity, number][])
      .reduce((sum, [rarity, w]) => sum + w * SHOP_GEAR_COIN_PRICE[rarity], 0);
    expect(ev).toBeLessThan(GEAR_CRATE_COIN_PRICE);
  });

  it('rolls crate templates from the weighted rarity pools', () => {
    const seq = (values: number[]) => {
      let i = 0;
      return () => values[Math.min(i++, values.length - 1)];
    };
    // roll 0.10 -> common pool, pick idx 0
    expect(rollGearCrateTemplate(seq([0.1, 0])).rarity).toBe('common');
    // roll 0.99 -> sovereign pool, pick last
    const sov = rollGearCrateTemplate(seq([0.99, 0.99]));
    expect(sov.rarity).toBe('sovereign');
    // Boundary: exactly 0.4 falls into rare (cumulative is exclusive).
    expect(rollGearCrateTemplate(seq([0.4, 0])).rarity).toBe('rare');
  });

  it('offers coins and fragments in the Arena Exchange with weekly caps', () => {
    const coins = ARENA_EXCHANGE_OFFERS.find((o) => o.kind === 'coins');
    const frags = ARENA_EXCHANGE_OFFERS.find((o) => o.kind === 'fragments');
    expect(coins?.coinGrant).toBeGreaterThan(0);
    expect(coins?.weeklyCap).toBeGreaterThan(0);
    expect(frags?.fragmentGrant).toBeGreaterThan(0);
    expect(frags?.weeklyCap).toBeGreaterThan(0);
  });

  it('sells coin titles that exist in the title catalog as shop titles', () => {
    expect(COIN_TITLE_OFFERS.length).toBeGreaterThanOrEqual(3);
    for (const offer of COIN_TITLE_OFFERS) {
      const def = TITLE_CATALOG.find((t) => t.id === offer.titleId);
      expect(def, offer.titleId).toBeDefined();
      expect(def?.source).toBe('shop');
      expect(offer.coinPrice).toBeGreaterThan(0);
    }
    const ids = COIN_TITLE_OFFERS.map((o) => o.titleId);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('ships a WebP icon file for every arena, coin-title, and staple item', () => {
    const publicDir = fileURLToPath(new URL('../../public/', import.meta.url));
    const icons = [
      ...ARENA_EXCHANGE_OFFERS.map((o) => o.icon),
      ...COIN_TITLE_OFFERS.map((o) => o.icon),
      // Shared staple artwork (seal/pouches also serve the Arena tab).
      'ui/shop/keystone-seal.webp',
      'ui/shop/essence-pouch.webp',
      'ui/shop/coin-purse.webp',
      'ui/shop/gear-crate.webp',
      'ui/shop/hero-heart-tonic.webp',
      'ui/shop/pet-fragment-bundle.webp',
    ];
    for (const icon of icons) {
      expect(existsSync(join(publicDir, 'resources', icon)), icon).toBe(true);
    }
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
