import { stageContentFor } from './config';
import {
  isAbyssPlayable,
  isChapterUnlocked,
  twoStarCountFor,
  type ChapterStarsMap,
  type DifficultyId,
} from './difficulty';
import type { BossId } from './types';

export interface WorldMapRegion {
  id: string;
  label: string;
  /** Label anchor in normalized 0..100 map coordinates. */
  x: number;
  y: number;
  accent: string;
  /** Renders atmospheric fog-of-war clouds over unbuilt expansion regions. */
  fogged?: boolean;
}

export type WorldMapNodeKind = 'chapter' | 'abyss' | 'comingSoon';
export type WorldMapNodeStatus = 'cleared' | 'unlocked' | 'locked' | 'comingSoon';

export interface WorldMapNode {
  id: string;
  kind: WorldMapNodeKind;
  /** 1-based Story chapter index (set for `kind === 'chapter'`). */
  chapter?: number;
  roman: string;
  regionId: string;
  label: string;
  /** Pin position in normalized 0..100 map coordinates. */
  x: number;
  y: number;
  /** Directed edges to subsequent nodes on the map. */
  connectsTo: string[];
  accent: string;
  bossId?: BossId;
  teaserTitle?: string;
  teaserSubtitle?: string;
}

/**
 * Named realms drawn across the World Map canvas.
 *
 * Adding a new chapter / dungeon later:
 *   1. Add its stage & backdrop entry to `STAGE_DEFINITIONS` / `BACKGROUNDS` in `config.ts`.
 *   2. Bump `STORY_CHAPTERS` and add its boss/minion roster.
 *   3. Add one node entry to `WORLD_MAP_NODES` below (and point the previous node's `connectsTo` at it).
 */
export const WORLD_MAP_REGIONS: readonly WorldMapRegion[] = [
  { id: 'shrine-lands', label: 'Shrine Lands', x: 22, y: 12, accent: '#f472b6' },
  { id: 'eclipse-reach', label: 'Eclipse Reach', x: 52, y: 12, accent: '#c084fc' },
  { id: 'seal-sanctum', label: 'Sanctum of Six Seals', x: 80, y: 18, accent: '#f6d58a' },
  { id: 'uncharted-east', label: 'Uncharted East', x: 89, y: 80, accent: '#94a3b8', fogged: true },
];

export const WORLD_MAP_NODES: readonly WorldMapNode[] = [
  {
    id: 'ch-1',
    kind: 'chapter',
    chapter: 1,
    roman: 'I',
    regionId: 'shrine-lands',
    label: 'Blossom Shrine',
    x: 15,
    y: 62,
    connectsTo: ['ch-2'],
    accent: '#f472b6',
    bossId: 'samurai',
  },
  {
    id: 'ch-2',
    kind: 'chapter',
    chapter: 2,
    roman: 'II',
    regionId: 'shrine-lands',
    label: 'Inferno Fortress',
    x: 21,
    y: 27,
    connectsTo: ['ch-3'],
    accent: '#fb923c',
    bossId: 'inferno',
  },
  {
    id: 'ch-3',
    kind: 'chapter',
    chapter: 3,
    roman: 'III',
    regionId: 'shrine-lands',
    label: 'Dragon Peak',
    x: 40,
    y: 68,
    connectsTo: ['ch-4'],
    accent: '#67e8f9',
    bossId: 'dragononi',
  },
  {
    id: 'ch-4',
    kind: 'chapter',
    chapter: 4,
    roman: 'IV',
    regionId: 'eclipse-reach',
    label: 'Blood Citadel',
    x: 49,
    y: 30,
    connectsTo: ['ch-5'],
    accent: '#ef4444',
    bossId: 'demongod',
  },
  {
    id: 'ch-5',
    kind: 'chapter',
    chapter: 5,
    roman: 'V',
    regionId: 'eclipse-reach',
    label: 'Kitsune Shrine',
    x: 61,
    y: 47,
    connectsTo: ['ch-6'],
    accent: '#e879f9',
    bossId: 'kitsune',
  },
  {
    id: 'ch-6',
    kind: 'chapter',
    chapter: 6,
    roman: 'VI',
    regionId: 'eclipse-reach',
    label: 'Webbed Cavern',
    x: 66,
    y: 68,
    connectsTo: ['ch-7-abyss'],
    accent: '#34d399',
    bossId: 'arachnid',
  },
  {
    id: 'ch-7-abyss',
    kind: 'abyss',
    roman: 'VII',
    regionId: 'seal-sanctum',
    label: 'Abyss Gate',
    x: 81,
    y: 52,
    connectsTo: ['exp-1'],
    accent: '#f6d58a',
    bossId: 'kurokage',
  },
  {
    id: 'exp-1',
    kind: 'comingSoon',
    roman: 'VIII',
    regionId: 'uncharted-east',
    label: 'Wisteria Frontier',
    x: 93,
    y: 46,
    connectsTo: [],
    accent: '#c084fc',
    teaserTitle: 'Wisteria Frontier',
    teaserSubtitle: 'Continent II (Ch. VIII–X) · Beyond the broken seals, ward-bells fall silent under a dreaming violet canopy.',
  },
];

export function nodeById(id: string): WorldMapNode | undefined {
  return WORLD_MAP_NODES.find((node) => node.id === id);
}

export function nodeForChapter(chapter: number): WorldMapNode | undefined {
  return WORLD_MAP_NODES.find((node) => node.kind === 'chapter' && node.chapter === chapter);
}

export function nodeStatusFor(
  node: WorldMapNode,
  chapterStars: ChapterStarsMap,
  difficulty: DifficultyId,
): WorldMapNodeStatus {
  if (node.kind === 'comingSoon') return 'comingSoon';
  if (node.kind === 'abyss') {
    return isAbyssPlayable(chapterStars, difficulty) ? 'unlocked' : 'locked';
  }
  const ch = node.chapter ?? 1;
  const stars = chapterStars[difficulty]?.[ch] ?? 0;
  if (stars >= 1) return 'cleared';
  return isChapterUnlocked(chapterStars, difficulty, ch) ? 'unlocked' : 'locked';
}

export function nodeTitleFor(node: WorldMapNode): string {
  if (node.kind === 'chapter' && node.chapter) {
    return stageContentFor(node.chapter).name;
  }
  if (node.kind === 'abyss') return 'Abyss · Sovereign Gauntlet';
  return node.teaserTitle ?? 'Uncharted Realm';
}

export function abyssProgressFor(
  chapterStars: ChapterStarsMap,
  difficulty: DifficultyId,
): number {
  return twoStarCountFor(chapterStars, difficulty);
}
