import { describe, expect, it } from 'vitest';
import { STORY_CHAPTERS } from './config';
import { emptyChapterStars } from './difficulty';
import {
  episodeStageId,
  getEpisodeStageDef,
  getEpisodeStages,
  isEpisodeStageUnlocked,
  sanitizeEpisodeStars,
} from './episodes';

describe('Boss Episodes (3-stage arcs)', () => {
  it('defines 3 ordered stages per episode with boss strictly on part 3', () => {
    for (let ep = 1; ep <= STORY_CHAPTERS; ep += 1) {
      const stages = getEpisodeStages(ep);
      expect(stages.length).toBe(3);
      expect(stages[0].hasBoss).toBe(false);
      expect(stages[1].hasBoss).toBe(false);
      expect(stages[2].hasBoss).toBe(true);
      expect(stages[0].id).toBe(episodeStageId(ep, 1));
      expect(stages[2].id).toBe(episodeStageId(ep, 3));
      expect(getEpisodeStageDef(ep, 3).title.length).toBeGreaterThan(0);
    }
  });

  it('unlocks progressively: 1-1 -> 1-2 -> 1-3 -> 2-1', () => {
    const chapterStars = emptyChapterStars();
    expect(isEpisodeStageUnlocked(1, 1, 'easy', chapterStars, {})).toBe(true);
    expect(isEpisodeStageUnlocked(1, 2, 'easy', chapterStars, {})).toBe(false);
    expect(isEpisodeStageUnlocked(1, 3, 'easy', chapterStars, {})).toBe(false);
    expect(isEpisodeStageUnlocked(2, 1, 'easy', chapterStars, {})).toBe(false);

    const epStars1 = sanitizeEpisodeStars({ easy: { '1-1': 2 } });
    expect(isEpisodeStageUnlocked(1, 2, 'easy', chapterStars, epStars1)).toBe(true);
    expect(isEpisodeStageUnlocked(1, 3, 'easy', chapterStars, epStars1)).toBe(false);

    const epStars2 = sanitizeEpisodeStars({ easy: { '1-1': 2, '1-2': 1 } });
    expect(isEpisodeStageUnlocked(1, 3, 'easy', chapterStars, epStars2)).toBe(true);
    expect(isEpisodeStageUnlocked(2, 1, 'easy', chapterStars, epStars2)).toBe(false);

    chapterStars.easy[1] = 2;
    expect(isEpisodeStageUnlocked(2, 1, 'easy', chapterStars, epStars2)).toBe(true);
  });

  it('keeps legacy saves with cleared chapterStars able to replay all 3 parts', () => {
    const chapterStars = emptyChapterStars();
    chapterStars.easy[1] = 3;
    expect(isEpisodeStageUnlocked(1, 1, 'easy', chapterStars, {})).toBe(true);
    expect(isEpisodeStageUnlocked(1, 2, 'easy', chapterStars, {})).toBe(true);
    expect(isEpisodeStageUnlocked(1, 3, 'easy', chapterStars, {})).toBe(true);
  });
});
