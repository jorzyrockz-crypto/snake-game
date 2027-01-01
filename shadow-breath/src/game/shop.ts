import { EQUIP_CATALOG, EQUIP_RARITY_META, type EquipRarity, type EquipTemplate } from './equipment';
import type { DifficultyId } from './difficulty';

export type ShopTabId = 'market' | 'arena' | 'seals';

export interface ShopSaveState {
  dateKey: string;
  weekKey: string;
  rerollCount: number;
  purchasedOfferIds: string[];
  weeklyPurchases: Record<string, number>;
  unlockedShopTitles: string[];
  keystoneSeals: number;
}

export interface MarketGearOffer {
  id: string;
  kind: 'gear';
  templateId: string;
  rarity: EquipRarity;
  coinPrice: number;
}

export interface ArenaExchangeOffer {
  id: string;
  kind: 'title' | 'essence' | 'seal' | 'coins' | 'fragments';
  label: string;
  description: string;
  marksCost: number;
  weeklyCap?: number;
  essenceGrant?: number;
  coinGrant?: number;
  fragmentGrant?: number;
  titleId?: string;
  /** Painted 256px WebP under public/resources/ui/shop/. */
  icon: string;
}

/** One-time prestige titles bought with Coins from the Staples stall.
 *  IDs must exist in TITLE_CATALOG (source 'shop') so the profile's
 *  title grid unlocks them everywhere. */
export interface CoinTitleOffer {
  titleId: string;
  label: string;
  coinPrice: number;
  icon: string;
}

export const COIN_TITLE_OFFERS: readonly CoinTitleOffer[] = [
  { titleId: 'title-dawn-pilgrim', label: 'Title: Dawn Pilgrim', coinPrice: 350, icon: 'ui/shop/title-dawn-pilgrim.webp' },
  { titleId: 'title-lantern-bearer', label: 'Title: Lantern Bearer', coinPrice: 750, icon: 'ui/shop/title-lantern-bearer.webp' },
  { titleId: 'title-shrine-tycoon', label: 'Title: Shrine Tycoon', coinPrice: 2000, icon: 'ui/shop/title-shrine-tycoon.webp' },
];

export const SHOP_GEAR_COIN_PRICE: Readonly<Record<EquipRarity, number>> = {
  common: 250,
  rare: 600,
  epic: 1300,
  sovereign: 2800,
};

export const EQUIP_SELL_COIN_BASE: Readonly<Record<EquipRarity, number>> = {
  common: 50,
  rare: 120,
  epic: 260,
  sovereign: 550,
};

export const MARKET_REROLL_BASE = 100;
export const MARKET_REROLL_MAX_PER_DAY = 4;
export const ESSENCE_POUCH_COIN_PRICE = 450;
export const ESSENCE_POUCH_AMOUNT = 150;
export const KEYSTONE_SEAL_COIN_PRICE = 1500;
export const KEYSTONE_SEAL_WEEKLY_CAP = 2;
export const PET_FRAGMENT_BUNDLE_COIN_PRICE = 650;
export const PET_FRAGMENT_BUNDLE_AMOUNT = 10;
export const PET_FRAGMENT_BUNDLE_WEEKLY_CAP = 2;
// Bulk pouch: better essence rate than repeated small pouches (2.8 vs 3.0
// Coins per Essence) — the wide-wallet convenience tier.
export const GRAND_ESSENCE_POUCH_COIN_PRICE = 1400;
export const GRAND_ESSENCE_POUCH_AMOUNT = 500;
// Reverse converter. Deliberately worse than the pouch buy rate (2.5 Coins
// per Essence vs 3.0) so buy->sell loops always lose Coins.
export const ESSENCE_SELL_AMOUNT = 100;
export const ESSENCE_SELL_COIN_GAIN = 250;
// Mystery crate: weighted random gear straight into the Armory.
export const GEAR_CRATE_COIN_PRICE = 750;
export const GEAR_CRATE_WEEKLY_CAP = 3;
export const GEAR_CRATE_RARITY_WEIGHTS: Readonly<Record<EquipRarity, number>> = {
  common: 0.4,
  rare: 0.35,
  epic: 0.2,
  sovereign: 0.05,
};
// Hero XP tonic for the currently selected hero (uses grantHeroXp).
export const HERO_TONIC_COIN_PRICE = 400;
export const HERO_TONIC_XP = 250;
export const HERO_TONIC_WEEKLY_CAP = 2;
// Keystone Seal priced in Essence — a late-game Essence sink beside the
// Coins (1500) and Marks (120) seal routes, each with its own weekly cap.
export const KEYSTONE_SEAL_ESSENCE_PRICE = 800;
export const KEYSTONE_SEAL_ESSENCE_WEEKLY_CAP = 2;

export const ARENA_EXCHANGE_OFFERS: readonly ArenaExchangeOffer[] = [
  {
    id: 'arena-seal',
    icon: 'ui/shop/keystone-seal.webp',
    kind: 'seal',
    label: 'Keystone Seal',
    description: 'Unlocks one Tier-3 Skill Tree Keystone (counts as a Shrine Medal).',
    marksCost: 120,
    weeklyCap: 2,
  },
  {
    id: 'arena-essence-pouch',
    icon: 'ui/shop/essence-pouch.webp',
    kind: 'essence',
    label: 'Essence Pouch (+500)',
    description: 'Adds 500 Demon Essence for permanent Armory, Pet, or Skill Tree upgrades.',
    marksCost: 90,
    weeklyCap: 2,
    essenceGrant: 500,
  },
  {
    id: 'arena-title-duelist',
    icon: 'ui/shop/title-shadow-duelist.webp',
    kind: 'title',
    label: 'Title: Shadow Duelist',
    description: 'Exclusive Arena prestige title displayed on your profile.',
    marksCost: 100,
    titleId: 'title-shadow-duelist',
  },
  {
    id: 'arena-title-champion',
    icon: 'ui/shop/title-blood-champion.webp',
    kind: 'title',
    label: 'Title: Blood Champion',
    description: 'Earned proof of sustained victories in Shadow Arena.',
    marksCost: 180,
    titleId: 'title-blood-champion',
  },
  {
    id: 'arena-coin-purse',
    icon: 'ui/shop/coin-purse.webp',
    kind: 'coins',
    label: 'Coin Purse (+800 Coins)',
    description: 'Bank a fat pouch of Sakura Mon Coins for the Gear Stall and Staples.',
    marksCost: 60,
    weeklyCap: 2,
    coinGrant: 800,
  },
  {
    id: 'arena-pet-frag',
    icon: 'ui/shop/pet-fragment-bundle.webp',
    kind: 'fragments',
    label: 'Pet Fragment Bundle (+10)',
    description: 'Grants 10 fragments toward your active hero\'s locked companion (or lowest-progress pet).',
    marksCost: 75,
    weeklyCap: 2,
    fragmentGrant: 10,
  },
  {
    id: 'arena-title-sovereign',
    icon: 'ui/shop/title-sovereign-blade.webp',
    kind: 'title',
    label: 'Title: Sovereign Blade',
    description: 'The highest Arena Exchange honor.',
    marksCost: 250,
    titleId: 'title-sovereign-blade',
  },
];

export function equipSellCoinValue(rarity: EquipRarity, level: number): number {
  const mult = EQUIP_RARITY_META[rarity].costMult;
  return Math.round(EQUIP_SELL_COIN_BASE[rarity] + Math.max(0, level - 1) * 40 * mult);
}

export function computeRunCoinsEarned(
  slain: number,
  bosses: number,
  victory: boolean,
  difficulty: DifficultyId,
  mode: string,
): number {
  if (mode === 'training') return 0;
  const diffMult = difficulty === 'hell' ? 1.3 : difficulty === 'normal' ? 1.0 : 0.8;
  const raw = Math.max(0, slain) * 12 + Math.max(0, bosses) * 100 + (victory ? 120 : 25);
  return Math.round(raw * diffMult);
}

export function todayShopDateKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function currentShopWeekKey(now: Date = new Date()): string {
  const d = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function emptyShopSave(now: Date = new Date()): ShopSaveState {
  return {
    dateKey: todayShopDateKey(now),
    weekKey: currentShopWeekKey(now),
    rerollCount: 0,
    purchasedOfferIds: [],
    weeklyPurchases: {},
    unlockedShopTitles: [],
    keystoneSeals: 0,
  };
}

export function sanitizeShopSave(raw: unknown, now: Date = new Date()): ShopSaveState {
  const dateKey = todayShopDateKey(now);
  const weekKey = currentShopWeekKey(now);
  if (!raw || typeof raw !== 'object') return emptyShopSave(now);
  const src = raw as Partial<ShopSaveState>;
  const sameDay = src.dateKey === dateKey;
  const sameWeek = src.weekKey === weekKey;
  return {
    dateKey,
    weekKey,
    rerollCount:
      sameDay && typeof src.rerollCount === 'number' && Number.isFinite(src.rerollCount)
        ? Math.max(0, Math.min(MARKET_REROLL_MAX_PER_DAY, Math.floor(src.rerollCount)))
        : 0,
    purchasedOfferIds:
      sameDay && Array.isArray(src.purchasedOfferIds)
        ? src.purchasedOfferIds.filter((s): s is string => typeof s === 'string')
        : [],
    weeklyPurchases:
      sameWeek && src.weeklyPurchases && typeof src.weeklyPurchases === 'object'
        ? Object.fromEntries(
            Object.entries(src.weeklyPurchases).filter(
              ([, v]) => typeof v === 'number' && Number.isFinite(v) && v >= 0,
            ),
          )
        : {},
    unlockedShopTitles: Array.isArray(src.unlockedShopTitles)
      ? Array.from(new Set(src.unlockedShopTitles.filter((s): s is string => typeof s === 'string')))
      : [],
    keystoneSeals:
      typeof src.keystoneSeals === 'number' && Number.isFinite(src.keystoneSeals)
        ? Math.max(0, Math.floor(src.keystoneSeals))
        : 0,
  };
}

export function marketRerollCost(rerollCount: number): number | null {
  if (rerollCount >= MARKET_REROLL_MAX_PER_DAY) return null;
  return MARKET_REROLL_BASE * Math.pow(2, Math.max(0, Math.floor(rerollCount)));
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h || 1;
}

function pickFromRarity(rarity: EquipRarity, seed: number): EquipTemplate {
  const pool = EQUIP_CATALOG.filter((t) => t.rarity === rarity);
  const safePool = pool.length > 0 ? pool : EQUIP_CATALOG;
  return safePool[Math.abs(seed) % safePool.length];
}

/**
 * Six daily slots: one of each rarity up front (the original four, kept in
 * the same order/indices so offers already purchased today stay valid),
 * then a second Rare and Epic for builders chasing a specific passive.
 */
export const DAILY_MARKET_RARITIES: readonly EquipRarity[] = [
  'common', 'rare', 'epic', 'sovereign', 'rare', 'epic',
];

export function generateDailyMarketOffers(dateKey: string, rerollCount: number): MarketGearOffer[] {
  return DAILY_MARKET_RARITIES.map((rarity, idx) => {
    const seed = hashSeed(`${dateKey}:${rerollCount}:${rarity}:${idx}`);
    const tpl = pickFromRarity(rarity, seed);
    return {
      id: `mkt-${dateKey}-r${rerollCount}-${idx}-${tpl.id}`,
      kind: 'gear',
      templateId: tpl.id,
      rarity: tpl.rarity,
      coinPrice: SHOP_GEAR_COIN_PRICE[tpl.rarity],
    };
  });
}

/**
 * Roll one Shrine Gear Crate result: rarity by GEAR_CRATE_RARITY_WEIGHTS,
 * then a uniform template of that rarity. Expected shop value of the roll
 * (~710 Coins at GEAR_CRATE_COIN_PRICE) sits below the 750-Coin price, and
 * the weekly cap bounds farming — the crate sells convenience/surprise,
 * not arbitrage. `rng` is injectable for tests.
 */
export function rollGearCrateTemplate(rng: () => number = Math.random): EquipTemplate {
  const roll = Math.min(0.999999, Math.max(0, rng()));
  let rarity: EquipRarity = 'sovereign';
  let cumulative = 0;
  for (const r of ['common', 'rare', 'epic', 'sovereign'] as const) {
    cumulative += GEAR_CRATE_RARITY_WEIGHTS[r];
    if (roll < cumulative) {
      rarity = r;
      break;
    }
  }
  const pool = EQUIP_CATALOG.filter((t) => t.rarity === rarity);
  const idx = Math.min(pool.length - 1, Math.floor(Math.max(0, rng()) * pool.length));
  return pool[idx];
}
