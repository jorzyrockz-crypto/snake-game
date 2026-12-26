import { describe, expect, it } from 'vitest';
import {
  emptyChapterStars,
  isChapterUnlocked,
  recordChapterStars,
  totalStarsFor,
  wavePlanFor,
} from './difficulty';
import { createGameState, hudForState } from './simulation';

describe('stage selector & direct chapter launch', () => {
  it('unlocks Story chapters sequentially per difficulty and sums total stars', () => {
    let stars = emptyChapterStars();
    expect(isChapterUnlocked(stars, 'easy', 1)).toBe(true);
    expect(isChapterUnlocked(stars, 'easy', 2)).toBe(false);
    expect(totalStarsFor(stars, 'easy')).toBe(0);

    // Clearing Ch 1 with 1 star unlocks Ch 2 on Easy, but NOT on Normal
    stars = recordChapterStars(stars, 'easy', 1, 1).next;
    expect(isChapterUnlocked(stars, 'easy', 2)).toBe(true);
    expect(isChapterUnlocked(stars, 'easy', 3)).toBe(false);
    expect(isChapterUnlocked(stars, 'normal', 2)).toBe(false);
    expect(totalStarsFor(stars, 'easy')).toBe(1);

    // Upgrade Ch 1 to 3★ and clear Ch 2 with 2★
    stars = recordChapterStars(stars, 'easy', 1, 3).next;
    stars = recordChapterStars(stars, 'easy', 2, 2).next;
    expect(isChapterUnlocked(stars, 'easy', 3)).toBe(true);
    expect(totalStarsFor(stars, 'easy')).toBe(5);
  });

  it('starts createGameState cleanly on any Story chapter in hard-clear wave mode', () => {
    for (let ch = 1; ch <= 6; ch += 1) {
      const state = createGameState('yuki', 'story', 'easy', true, ch);
      expect(state.chapter).toBe(ch);
      expect(state.banner).toBe(`Chapter ${ch}`);
      expect(state.stageWaveIndex).toBe(0);
      expect(state.stageWaveSpawned).toBe(0);
      expect(state.stageWaveKilled).toBe(0);
      expect(state.bossSpawned).toBe(false);
      expect(state.bossDefeated).toBe(false);
      const hud = hudForState(state);
      expect(hud.stage).toBe(ch);
      expect(hud.totalWaves).toBe(wavePlanFor('story', ch, 'easy').length);
    }

    // Bounds clamping & Survival mode stays unaffected
    expect(createGameState('ren', 'story', 'easy', true, 0).chapter).toBe(1);
    expect(createGameState('ren', 'story', 'easy', true, 99).chapter).toBe(6);
    expect(createGameState('ren', 'survival', 'easy', true, 4).chapter).toBe(1);
  });
});
