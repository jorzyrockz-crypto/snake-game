import { describe, expect, it } from 'vitest';
import {
  BOSS_RUSH_FIGHTS,
  bossForBossRush,
  stageFor,
  stageRewardScale,
  STORY_XP_DIFF_SCALE,
  survivalArenaNameFor,
  survivalStartWaveForArena,
} from './config';
import { createGameState, damageEnemy, isRecordEligible, resultForState, spawnEnemy, stageForState } from './simulation';
import type { CharacterId } from './types';

const char: CharacterId = 'zeko';

describe('boss rush now follows its own chapter', () => {
  it('gives each of the seven fights a different Demon Lord', () => {
    const seen: string[] = [];
    for (let lord = 1; lord <= BOSS_RUSH_FIGHTS; lord += 1) {
      const state = createGameState(char, 'bossRush', 'normal', false, lord);
      // The run spawns its lord by fight index (`bossForBossRush`), so the seventh
      // fight is the sovereign rather than a wrapped chapter-1 arena.
      const boss = spawnEnemy(state, { forceBoss: true, forceBossId: bossForBossRush(lord) });
      expect(state.chapter).toBe(lord);
      seen.push(String(boss.bossId));
    }
    expect(seen).toHaveLength(BOSS_RUSH_FIGHTS);
    expect(seen).toHaveLength(7);
    expect(new Set(seen).size).toBe(BOSS_RUSH_FIGHTS);
    expect(seen[seen.length - 1]).toBe('kurokage');
  });

  it('resolves stage from the chapter, not the frozen wave', () => {
    expect(stageFor('bossRush', 4, 1)).toBe(4);
    expect(stageFor('survival', 1, 7)).toBe(7);
    expect(stageFor('story', 3, 1)).toBe(3);
  });

  it('starts at the chosen lord and counts the fights left', () => {
    const state = createGameState(char, 'bossRush', 'normal', false, 4);
    expect(state.chapter).toBe(4);
    expect(state.wave).toBe(4);
    expect(stageForState(state)).toBe(4);
    expect(state.banner).toContain('4 / 7');
    expect(state.bannerSub).toContain('4 bosses ahead');
  });
});

describe('survival entry waves', () => {
  it('maps the arena ladder onto waves', () => {
    for (let arena = 1; arena <= 6; arena += 1) {
      const wave = survivalStartWaveForArena(arena);
      expect(wave).toBe(arena);
      expect(survivalArenaNameFor(wave)).toBe(survivalArenaNameFor(arena));
    }
    expect(survivalStartWaveForArena(0)).toBe(1);
    expect(survivalStartWaveForArena(99)).toBe(6);
  });

  it('starts the run at that wave, in that arena', () => {
    const state = createGameState(char, 'survival', 'normal', false, 3);
    expect(state.wave).toBe(3);
    expect(state.entryStage).toBe(3);
    expect(state.banner).toContain('Wave 3');
    expect(state.bannerSub).toContain(survivalArenaNameFor(3));
  });

  it('leaves story and lantern entry alone', () => {
    const story = createGameState(char, 'story', 'normal', false, 5);
    expect(story.chapter).toBe(5);
    expect(story.wave).toBe(1);
    expect(story.entryStage).toBe(1);
    const lantern = createGameState(char, 'lanternDefense', 'normal', false, 4);
    expect(lantern.wave).toBe(1);
  });
});

describe('rewards follow the difficulty curve', () => {
  it('pays more for deeper survival waves, on the same curve as enemy HP', () => {
    expect(stageRewardScale('survival', 1)).toBe(1);
    expect(stageRewardScale('survival', 12)).toBeCloseTo(1 + 11 * 0.17, 5);
    // the multiplier is the HP curve, so a demon is worth what it costs to kill
    const demonHpScale = 1 + (12 - 1) * 0.17;
    expect(stageRewardScale('survival', 12)).toBeCloseTo(demonHpScale, 5);
  });

  it('leaves authored ladders at a flat 1x, and scales Story EXP by difficulty', () => {
    expect(stageRewardScale('bossRush', 6)).toBe(1);
    expect(stageRewardScale('training', 3)).toBe(1);
    // Story's ladder is authored like the rest, but Normal/Hell field more
    // waves per stage than Easy, so its EXP is calibrated per difficulty.
    expect(stageRewardScale('story', 6, 'easy')).toBe(STORY_XP_DIFF_SCALE.easy);
    expect(stageRewardScale('story', 6, 'normal')).toBe(STORY_XP_DIFF_SCALE.normal);
    expect(stageRewardScale('story', 6, 'hell')).toBe(STORY_XP_DIFF_SCALE.hell);
  });
});

describe('record eligibility', () => {
  it('only lets runs that started at the top post records', () => {
    expect(isRecordEligible({ entryStage: 1 })).toBe(true);
    expect(isRecordEligible({ entryStage: 3 })).toBe(false);
    expect(isRecordEligible({ entryStage: undefined as unknown as number })).toBe(true);
  });

  it('carries the entry stage into the result so it can be logged', () => {
    const state = createGameState(char, 'survival', 'normal', false, 5);
    const result = resultForState(state);
    expect(result.entryStage).toBe(5);
    expect(isRecordEligible(result)).toBe(false);
    const fresh = resultForState(createGameState(char, 'survival', 'normal', false, 1));
    expect(fresh.entryStage).toBe(1);
    expect(isRecordEligible(fresh)).toBe(true);
  });
});

describe('a paid-for kill', () => {
  it('pays a wave-3 demon more than a wave-1 demon, in score and XP', () => {
    const payAt = (entryWave: number) => {
      const state = createGameState(char, 'survival', 'normal', false, entryWave);
      const demon = spawnEnemy(state, { forceKind: 'demon' });
      const xpBefore = state.player.xp;
      damageEnemy(state, demon, 99999);
      return { score: state.score, xp: state.player.xp - xpBefore, gained: state.stats.expGained };
    };
    const wave1 = payAt(1);
    const wave3 = payAt(3);
    expect(wave1.score).toBe(100);
    expect(wave3.score).toBe(Math.round(100 * stageRewardScale('survival', 3)));
    expect(wave3.score).toBeGreaterThan(wave1.score);
    expect(wave3.gained).toBeGreaterThan(wave1.gained);
  });
});
