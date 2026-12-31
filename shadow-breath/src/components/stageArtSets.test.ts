// What a stage's entrance decodes is a promise: after the card has counted to
// 100%, the fight must not be missing a sheet it is about to draw. Kurokage's
// second form broke that promise — the entry decoded the sealed sheet only, and
// the Awakened Form swap at 30% HP had nothing to draw, so the boss lost his body
// and kept his shadow, his telegraphs and his health bar.
import { describe, expect, it } from 'vitest';
import { bossSkillEntries, stageDecodeEntries } from './StageLoadingScreen';
import {
  ABYSS_WAVE_COUNT,
  ASURA_BOSS_ATLASES,
  BOSS_ATLASES,
  KUROKAGE_BOSS_ATLASES,
  KUROKAGE_PROJECTILE_ATLASES,
  SAMURAI_BOSS_ATLASES,
  STAGE_DEFINITIONS,
  stageContentFor,
} from '../game/config';

const keysFor = (stage: number, mode: 'story' | 'abyss' | 'bossRush' | 'survival' = 'story') =>
  stageDecodeEntries(stage, mode).map((entry) => entry.key);

describe('a boss with two sheets has both decoded', () => {
  it('includes the Awakened Form sheet on the stage that fights Kurokage', () => {
    const keys = keysFor(ABYSS_WAVE_COUNT, 'abyss');
    expect(keys).toContain(BOSS_ATLASES.kurokage.asset);
    expect(BOSS_ATLASES.kurokage.phase3).toBeDefined();
    expect(keys).toContain(BOSS_ATLASES.kurokage.phase3!.asset);
  });

  it('every boss sheet in the game is covered by its own stage set', () => {
    // One rule, applied generally: if a boss carries a second form, the stage
    // that spawns it decodes that form too. Otherwise the next dual-sheet boss
    // repeats the bug.
    STAGE_DEFINITIONS.forEach((definition, index) => {
      const stage = index + 1;
      const keys = keysFor(stage, definition.boss === 'kurokage' ? 'abyss' : 'story');
      expect(keys).toContain(BOSS_ATLASES[definition.boss].asset);
      const phase3 = BOSS_ATLASES[definition.boss].phase3;
      if (phase3) expect(keys).toContain(phase3.asset);
    });
  });

  it('does not smuggle the Awakened Form into stages that never fight him', () => {
    const phase3Key = BOSS_ATLASES.kurokage.phase3!.asset;
    for (let stage = 1; stage < ABYSS_WAVE_COUNT; stage += 1) {
      expect(keysFor(stage, 'abyss')).not.toContain(phase3Key);
      expect(keysFor(stage, 'story')).not.toContain(phase3Key);
    }
    // Boss Rush's rail starts at chapter VI, which is the Arachnid, not Kurokage.
    expect(keysFor(6, 'bossRush')).not.toContain(phase3Key);
  });

  it('weighs every entry, so no file can be skipped as zero-cost', () => {
    const entries = stageDecodeEntries(ABYSS_WAVE_COUNT, 'abyss');
    entries.forEach((entry) => {
      expect(entry.key.length).toBeGreaterThan(0);
      expect(entry.weight).toBeGreaterThan(0);
    });
  });

  it('decodes the boss skill sheets at entry, so first casts never pop in', () => {
    // Stage 1 → Samurai, stage 2 → Inferno (Asura sheets): the mapping must
    // follow the stage's boss, never fall through to another boss's art.
    expect(bossSkillEntries(1).map((e) => e.key)).toEqual(
      Object.values(SAMURAI_BOSS_ATLASES).map((r) => r.asset),
    );
    expect(bossSkillEntries(2).map((e) => e.key)).toEqual(
      Object.values(ASURA_BOSS_ATLASES).map((r) => r.asset),
    );
    expect(bossSkillEntries(2).map((e) => e.key)).not.toContain(
      Object.values(KUROKAGE_BOSS_ATLASES)[0].asset,
    );
    // Kurokage adds his projectile sheets on top of his seven skills.
    const lordKeys = bossSkillEntries(ABYSS_WAVE_COUNT).map((e) => e.key);
    expect(lordKeys).toEqual([
      ...Object.values(KUROKAGE_BOSS_ATLASES).map((r) => r.asset),
      ...Object.values(KUROKAGE_PROJECTILE_ATLASES).map((r) => r.asset),
    ]);
    // Weightless by design: the bar stays honest to the weighted set.
    bossSkillEntries(1).forEach((entry) => expect(entry.weight).toBe(0));
  });

  it('keeps the six story chapters and six Boss Rush entries free of it', () => {
    const phase3Key = BOSS_ATLASES.kurokage.phase3!.asset;
    for (let stage = 1; stage <= 6; stage += 1) {
      expect(keysFor(stage, 'bossRush')).not.toContain(phase3Key);
    }
    expect(stageContentFor(ABYSS_WAVE_COUNT).boss).toBe('kurokage');
  });
});
