import type { SaveData } from './types';

export type TitleSource = 'mission' | 'shop';
export type TitleCategory = 'story' | 'modes' | 'heroes' | 'feats' | 'arena' | 'market';

export interface TitleDef {
  /** Storage key: plain display string for mission titles, slug ID for shop titles. */
  id: string;
  label: string;
  source: TitleSource;
  category: TitleCategory;
  hint: string;
  accent: string;
}

export interface ShrineMedalDef {
  path: string;
  name: string;
  hint: string;
}

export const SHRINE_MEDAL_CATALOG: readonly ShrineMedalDef[] = [
  { path: 'ui/medal-shrine-1.webp', name: 'Blossom Shrine Crest', hint: 'Clear Chapter 1-3 (Easy)' },
  { path: 'ui/medal-shrine-2.webp', name: 'Inferno Fortress Crest', hint: 'Clear Chapter 2-3 (Easy)' },
  { path: 'ui/medal-shrine-3.webp', name: 'Dragon-Peak Crest', hint: 'Clear Chapter 3-3 (Easy)' },
  { path: 'ui/medal-shrine-4.webp', name: 'Blood Eclipse Crest', hint: 'Clear Chapter 4-3 (Easy)' },
  { path: 'ui/medal-shrine-5.webp', name: 'Kitsune Shrine Crest', hint: 'Clear Chapter 5-3 (Easy)' },
  { path: 'ui/medal-shrine-6.webp', name: 'Webbed Cavern Crest', hint: 'Clear Chapter 6-3 (Easy)' },
  { path: 'ui/medal-shrine-7.webp', name: 'Abyssal Seal Crest', hint: 'Clear the 7-Boss Abyss gauntlet' },
  { path: 'ui/medal-shrine-8.webp', name: 'Lordslayer Crest', hint: 'Complete a full Boss Rush run' },
];

export const TITLE_CATALOG: readonly TitleDef[] = [
  // Story & Difficulty (6)
  { id: 'Pathfinder', label: 'Pathfinder', source: 'mission', category: 'story', hint: 'Clear all 18 Easy episodes', accent: '#7dd3fc' },
  { id: 'Dawn Warden', label: 'Dawn Warden', source: 'mission', category: 'story', hint: 'Earn ★★★ on all 6 Easy chapters', accent: '#f6d58a' },
  { id: 'Night Hunter', label: 'Night Hunter', source: 'mission', category: 'story', hint: 'Clear all 18 Normal episodes', accent: '#c084fc' },
  { id: 'Moonblade', label: 'Moonblade', source: 'mission', category: 'story', hint: 'Earn ★★★ on all 6 Normal chapters', accent: '#a5b4fc' },
  { id: 'Calamity Bane', label: 'Calamity Bane', source: 'mission', category: 'story', hint: 'Clear all 18 Hell episodes', accent: '#fb7185' },
  { id: 'Immortal Sovereign', label: 'Immortal Sovereign', source: 'mission', category: 'story', hint: 'Earn ★★★ on all 6 Hell chapters', accent: '#fbbf24' },
  // Modes (5)
  { id: 'Abyss Walker', label: 'Abyss Walker', source: 'mission', category: 'modes', hint: 'Clear the 7-Boss Abyss gauntlet', accent: '#c084fc' },
  { id: 'Wavebreaker', label: 'Wavebreaker', source: 'mission', category: 'modes', hint: 'Reach Wave 5 in Survival', accent: '#38bdf8' },
  { id: 'Night Eternal', label: 'Night Eternal', source: 'mission', category: 'modes', hint: 'Reach Wave 7 in Survival', accent: '#818cf8' },
  { id: 'Lordslayer', label: 'Lordslayer', source: 'mission', category: 'modes', hint: 'Complete a full Boss Rush run', accent: '#f59e0b' },
  { id: 'Lantern Keeper', label: 'Lantern Keeper', source: 'mission', category: 'modes', hint: 'Reach Wave 3 in Lantern Defense', accent: '#34d399' },
  // Hero Mastery (8)
  { id: 'Frost Sentinel', label: 'Frost Sentinel', source: 'mission', category: 'heroes', hint: 'Win Normal+ or Boss Rush as Yuki', accent: '#7dd3fc' },
  { id: 'Ember Blade', label: 'Ember Blade', source: 'mission', category: 'heroes', hint: 'Win Normal+ or Boss Rush as Ren', accent: '#fb923c' },
  { id: 'Tempest Fang', label: 'Tempest Fang', source: 'mission', category: 'heroes', hint: 'Win Normal+ or Boss Rush as Zeko', accent: '#facc15' },
  { id: 'Spirit Weaver', label: 'Spirit Weaver', source: 'mission', category: 'heroes', hint: 'Win Normal+ or Boss Rush as Lumi', accent: '#f472b6' },
  { id: 'Stone Bulwark', label: 'Stone Bulwark', source: 'mission', category: 'heroes', hint: 'Win Normal+ or Boss Rush as Theo', accent: '#a8a29e' },
  { id: 'Mirror Witch', label: 'Mirror Witch', source: 'mission', category: 'heroes', hint: 'Win Normal+ or Boss Rush as Vexa', accent: '#c084fc' },
  { id: 'Sakura Sage', label: 'Sakura Sage', source: 'mission', category: 'heroes', hint: 'Win Normal+ or Boss Rush as Hana', accent: '#f9a8d4' },
  { id: 'Astral Sovereign', label: 'Astral Sovereign', source: 'mission', category: 'heroes', hint: 'Win Normal+ or Boss Rush as Jorux', accent: '#60a5fa' },
  // Feats (3)
  { id: 'Ghost Step', label: 'Ghost Step', source: 'mission', category: 'feats', hint: 'Clear a stage/run taking 0 damage', accent: '#5eead4' },
  { id: 'Combo Virtuoso', label: 'Combo Virtuoso', source: 'mission', category: 'feats', hint: 'Reach a 40-hit combo', accent: '#f6d58a' },
  { id: 'Demon Scourge', label: 'Demon Scourge', source: 'mission', category: 'feats', hint: 'Slay 200 demons lifetime', accent: '#f87171' },
  // Shop Arena Exchange (3)
  { id: 'title-shadow-duelist', label: 'Shadow Duelist', source: 'shop', category: 'arena', hint: 'Shop Arena Exchange (100 Marks)', accent: '#cbd5e1' },
  { id: 'title-blood-champion', label: 'Blood Champion', source: 'shop', category: 'arena', hint: 'Shop Arena Exchange (180 Marks)', accent: '#fb7185' },
  { id: 'title-sovereign-blade', label: 'Sovereign Blade', source: 'shop', category: 'arena', hint: 'Shop Arena Exchange (250 Marks)', accent: '#f6d58a' },
  // Shop Coin Titles (Staples stall)
  { id: 'title-dawn-pilgrim', label: 'Dawn Pilgrim', source: 'shop', category: 'market', hint: 'Shrine Market Staples (350 Coins)', accent: '#fde68a' },
  { id: 'title-lantern-bearer', label: 'Lantern Bearer', source: 'shop', category: 'market', hint: 'Shrine Market Staples (750 Coins)', accent: '#34d399' },
  { id: 'title-shrine-tycoon', label: 'Shrine Tycoon', source: 'shop', category: 'market', hint: 'Shrine Market Staples (2,000 Coins)', accent: '#f59e0b' },
];

export function isTitleUnlocked(
  save: Pick<SaveData, 'missions' | 'shop'>,
  title: TitleDef,
): boolean {
  if (title.source === 'shop') {
    return Boolean(save.shop?.unlockedShopTitles?.includes(title.id));
  }
  return Boolean(save.missions?.unlockedTitles?.includes(title.id));
}

export function resolveEquippedTitle(
  save: Pick<SaveData, 'equippedTitle' | 'missions' | 'shop'>,
): TitleDef | null {
  const raw = save.equippedTitle;
  if (!raw) return null;
  const entry = TITLE_CATALOG.find((t) => t.id === raw || t.label === raw);
  if (!entry) return null;
  return isTitleUnlocked(save, entry) ? entry : null;
}

export function resolveEquippedMedal(
  save: Pick<SaveData, 'equippedMedal' | 'missions'>,
): ShrineMedalDef | null {
  const raw = save.equippedMedal;
  if (!raw) return null;
  if (!save.missions?.unlockedMedals?.includes(raw)) return null;
  return SHRINE_MEDAL_CATALOG.find((m) => m.path === raw) ?? null;
}
