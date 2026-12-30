import { describe, expect, it } from 'vitest';
import { STORY_CHAPTERS, stageContentFor } from './config';
import { WORLD_MAP_NODES, WORLD_MAP_REGIONS, nodeById, nodeStatusFor } from './worldMap';
import { emptyChapterStars } from './difficulty';

describe('World Map schema', () => {
  it('contains valid nodes for every Story chapter plus Abyss and expansion teaser', () => {
    for (let ch = 1; ch <= STORY_CHAPTERS; ch += 1) {
      const node = WORLD_MAP_NODES.find((n) => n.kind === 'chapter' && n.chapter === ch);
      expect(node).toBeDefined();
      expect(stageContentFor(ch).name.length).toBeGreaterThan(0);
    }
    expect(WORLD_MAP_NODES.some((n) => n.kind === 'abyss')).toBe(true);
    expect(WORLD_MAP_NODES.some((n) => n.kind === 'comingSoon')).toBe(true);
  });

  it('keeps all coordinates in 0..100 and all edges & region references valid', () => {
    const regionIds = new Set(WORLD_MAP_REGIONS.map((r) => r.id));
    for (const node of WORLD_MAP_NODES) {
      expect(node.x).toBeGreaterThanOrEqual(0);
      expect(node.x).toBeLessThanOrEqual(100);
      expect(node.y).toBeGreaterThanOrEqual(0);
      expect(node.y).toBeLessThanOrEqual(100);
      expect(regionIds.has(node.regionId)).toBe(true);
      for (const target of node.connectsTo) {
        expect(nodeById(target)).toBeDefined();
      }
    }
  });

  it('enforces chapter unlock progression and 2-star Abyss gate', () => {
    const stars = emptyChapterStars();
    const ch1 = nodeById('ch-1')!;
    const ch2 = nodeById('ch-2')!;
    const abyss = nodeById('ch-7-abyss')!;
    const exp = nodeById('exp-1')!;

    expect(nodeStatusFor(ch1, stars, 'easy')).toBe('unlocked');
    expect(nodeStatusFor(ch2, stars, 'easy')).toBe('locked');
    expect(nodeStatusFor(abyss, stars, 'easy')).toBe('locked');
    expect(nodeStatusFor(exp, stars, 'easy')).toBe('comingSoon');

    // Earn 2 stars on all 6 chapters -> Abyss unlocks.
    for (let ch = 1; ch <= STORY_CHAPTERS; ch += 1) {
      stars.easy[ch] = 2;
    }
    expect(nodeStatusFor(ch1, stars, 'easy')).toBe('cleared');
    expect(nodeStatusFor(abyss, stars, 'easy')).toBe('unlocked');
  });
});
