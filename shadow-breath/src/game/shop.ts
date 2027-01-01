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
  kind: 'title' | 'essence' | 'seal';
  label: string;
  description: string;
  marksCost: number;
  weeklyCap?: number;
  essenceGrant?: number;
  titleId?: string;
}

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

export const ARENA_EXCHANGE_OFFERS: readonly ArenaExchangeOffer[] = [
  {
    id: 'arena-seal',
    kind: 'seal',
    label: 'Keystone Seal',
    description: 'Unlocks one Tier-3 Skill Tree Keystone (counts as a Shrine Medal).',
    marksCost: 120,
    weeklyCap: 2,
  },
  {
    id: 'arena-essence-pouch',
    kind: 'essence',
    label: 'Essence Pouch (+500)',
    description: 'Adds 500 Demon Essence for permanent Armory, Pet, or Skill Tree upgrades.',
    marksCost: 90,
    weeklyCap: 2,
    essenceGrant: 500,
  },
  {
    id: 'arena-title-duelist',
    kind: 'title',
    label: 'Title: Shadow Duelist',
    description: 'Exclusive Arena prestige title displayed on your profile.',
    marksCost: 100,
    titleId: 'title-shadow-duelist',
  },
  {
    id: 'arena-title-champion',
    kind: 'title',
    label: 'Title: Blood Champion',
    description: 'Earned proof of sustained victories in Shadow Arena.',
    marksCost: 180,
    titleId: 'title-blood-champion',
  },
  {
    id: 'arena-title-sovereign',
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

export function generateDailyMarketOffers(dateKey: string, rerollCount: number): MarketGearOffer[] {
  const rarities: EquipRarity[] = ['common', 'rare', 'epic', 'sovereign'];
  return rarities.map((rarity, idx) => {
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
