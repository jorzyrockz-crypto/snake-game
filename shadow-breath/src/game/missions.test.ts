import { describe, expect, it } from 'vitest';
import { emptyChapterStars } from './difficulty';
import {
  claimAllReadyMissions,
  claimMissionById,
  emptyMissionsState,
  evaluateRunForMissions,
  getDailyMissions,
  getMissionSnapshots,
  rerollDailyMissions,
  unclaimedMissionsCount,
} from './missions';
import { DEFAULT_SAVE } from '../save';
import type { RunStats, SaveData } from './types';

function makeSave(overrides: Partial<SaveData> = {}): SaveData {
  return {
    ...DEFAULT_SAVE,
    chapterStars: emptyChapterStars(),
    missions: emptyMissionsState('2026-12-31'),
    ...overrides,
  };
}

function makeStats(overrides: Partial<RunStats> = {}): RunStats {
  return {
    clearTime: 45,
    damageDealt: 500,
    damageTaken: 0,
    maxCombo: 42,
    barrageParries: 3,
    demonsSlain: 25,
    bossesSlain: 1,
    skillsCast: 5,
    ultimatesCast: 2,
    shadowArtCharge: 220,
    expGained: 180,
    levelAtStart: 1,
    comboChain: 0,
    comboTimer: 0,
    bossLog: [
      {
        enemyId: 1,
        bossId: 'samurai',
        name: 'Oni Lord',
        stage: 1,
        maxHp: 600,
        damageDealt: 600,
        startedAt: 20,
        seconds: 25,
        phaseReached: 2,
        totalPhases: 2,
        playerLevel: 2,
        slain: true,
      },
    ],
    ...overrides,
  };
}

describe('Missions system', () => {
  it('generates 3 deterministic daily missions per date and supports 1 free reroll', () => {
    const stars = emptyChapterStars();
    const a = getDailyMissions(stars, '2026-12-31', 0).map((d) => d.id);
    const b = getDailyMissions(stars, '2026-12-31', 0).map((d) => d.id);
    expect(a.length).toBe(3);
    expect(a).toEqual(b);

    const save = makeSave();
    const rerolled = rerollDailyMissions(save, '2026-12-31');
    expect(rerolled.daily.rerollCount).toBe(1);
    expect(rerollDailyMissions({ ...save, missions: rerolled }, '2026-12-31').daily.rerollCount).toBe(1);
  });

  it('evaluates run telemetry, awards Essence, unlocks Story medals & Feats, and claims cleanly', () => {
    const stars = emptyChapterStars();
    stars.easy[1] = 3;
    const base = makeSave({ chapterStars: stars });
    const { nextMissions, essenceEarned } = evaluateRunForMissions(base, {
      mode: 'story',
      difficulty: 'easy',
      char: 'jorux',
      chapter: 1,
      episodePart: 3,
      victory: true,
      stats: makeStats(),
      dateKey: '2026-12-31',
    });
    expect(essenceEarned).toBeGreaterThan(0);

    const updated = { ...base, missions: nextMissions };
    expect(unclaimedMissionsCount(updated, '2026-12-31')).toBeGreaterThan(0);

    const afterOne = claimMissionById(updated, 'story-easy-ch-1', '2026-12-31');
    expect(afterOne.unlockedMedals).toContain('ui/medal-shrine-1.webp');
    expect(afterOne.claimedIds).toContain('story-easy-ch-1');

    const afterAll = claimAllReadyMissions({ ...updated, missions: afterOne }, '2026-12-31');
    expect(unclaimedMissionsCount({ ...updated, missions: afterAll }, '2026-12-31')).toBe(0);
    expect(afterAll.essence).toBeGreaterThan(afterOne.essence);

    const feats = getMissionSnapshots({ ...updated, missions: afterAll }, 'feats', '2026-12-31');
    expect(feats.find((f) => f.def.id === 'feat-no-hit')?.claimed).toBe(true);
    expect(feats.find((f) => f.def.id === 'feat-combo-40')?.claimed).toBe(true);
  });
});
