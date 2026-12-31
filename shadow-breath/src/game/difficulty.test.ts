import { describe, expect, it } from 'vitest';
import {
  DIFFICULTY_CONFIG,
  clearedCountFor,
  emptyChapterStars,
  isDifficultyUnlocked,
  recordChapterStars,
  sanitizeChapterStars,
  sanitizeDifficulty,
  rankFor,
  threeStarCountFor,
  totalPreBossKills,
  wavePlanFor,
} from './difficulty';
import { createGameState, hudForState, spawnEnemy, updateGame } from './simulation';
import type { InputState, RunStats } from './types';

const IDLE: InputState = { left: false, right: false, up: false, down: false };

describe('difficulty & pre-boss wave plan', () => {
  it('scales pre-boss wave counts and kill totals from Easy -> Normal -> Hell', () => {
    for (let ch = 1; ch <= 6; ch += 1) {
      const easy = wavePlanFor('story', ch, 'easy');
      const normal = wavePlanFor('story', ch, 'normal');
      const hell = wavePlanFor('story', ch, 'hell');
      expect(totalPreBossKills(easy)).toBeLessThan(totalPreBossKills(normal));
      expect(totalPreBossKills(normal)).toBeLessThan(totalPreBossKills(hell));
      expect(easy.length).toBeLessThanOrEqual(normal.length);
      expect(normal.length).toBeLessThanOrEqual(hell.length);
    }
    expect(wavePlanFor('survival', 1, 'easy').length).toBe(2);
    expect(wavePlanFor('survival', 1, 'normal').length).toBe(3);
    expect(wavePlanFor('survival', 1, 'hell').length).toBe(4);
    expect(totalPreBossKills(wavePlanFor('survival', 4, 'normal'))).toBeGreaterThan(
      totalPreBossKills(wavePlanFor('survival', 1, 'normal')),
    );
  });

  it('unlocks Normal on clearing all 6 Easy chapters and Hell on 3★ in both Easy and Normal', () => {
    let map = emptyChapterStars();
    expect(isDifficultyUnlocked(map, 'easy')).toBe(true);
    expect(isDifficultyUnlocked(map, 'normal')).toBe(false);
    expect(isDifficultyUnlocked(map, 'hell')).toBe(false);

    // Clearing chapters 1–5 (1★ each) keeps Normal locked
    for (let ch = 1; ch <= 5; ch += 1) map = recordChapterStars(map, 'easy', ch, 1).next;
    expect(clearedCountFor(map, 'easy')).toBe(5);
    expect(isDifficultyUnlocked(map, 'normal')).toBe(false);

    // Clearing chapter 6 with even 1★ unlocks Normal (while Hell stays locked)
    const unlockNormal = recordChapterStars(map, 'easy', 6, 1);
    map = unlockNormal.next;
    expect(unlockNormal.unlocked).toBe('normal');
    expect(unlockNormal.improved).toBe(true);
    expect(isDifficultyUnlocked(map, 'normal')).toBe(true);
    expect(isDifficultyUnlocked(map, 'hell')).toBe(false);

    // Getting 3★ on all 6 Normal chapters still keeps Hell locked until Easy is also all 3★
    for (let ch = 1; ch <= 6; ch += 1) {
      const res = recordChapterStars(map, 'normal', ch, 3);
      expect(res.unlocked).toBeNull();
      map = res.next;
    }
    expect(threeStarCountFor(map, 'normal')).toBe(6);
    expect(threeStarCountFor(map, 'easy')).toBe(0);
    expect(isDifficultyUnlocked(map, 'hell')).toBe(false);

    // Upgrading Easy chapters 1–5 to 3★ keeps Hell locked; finishing Ch. 6 3★ unlocks Hell
    for (let ch = 1; ch <= 5; ch += 1) {
      const res = recordChapterStars(map, 'easy', ch, 3);
      expect(res.unlocked).toBeNull();
      map = res.next;
    }
    const unlockHell = recordChapterStars(map, 'easy', 6, 3);
    map = unlockHell.next;
    expect(unlockHell.unlocked).toBe('hell');
    expect(isDifficultyUnlocked(map, 'hell')).toBe(true);

    // Recording a lower score later must never downgrade 3★
    const downgrade = recordChapterStars(map, 'easy', 6, 1);
    map = downgrade.next;
    expect(downgrade.improved).toBe(false);
    expect(map.easy[6]).toBe(3);
    expect(isDifficultyUnlocked(map, 'normal')).toBe(true);
    expect(isDifficultyUnlocked(map, 'hell')).toBe(true);
  });

  it('sanitizes legacy or tampered save difficulty values', () => {
    const empty = sanitizeChapterStars(undefined);
    expect(sanitizeDifficulty('unknown')).toBe('easy');
    expect(isDifficultyUnlocked(empty, sanitizeDifficulty('hell'))).toBe(false);
    expect(isDifficultyUnlocked(empty, sanitizeDifficulty('normal'))).toBe(false);

    let unlockedNormal = emptyChapterStars();
    for (let ch = 1; ch <= 6; ch += 1) unlockedNormal = recordChapterStars(unlockedNormal, 'easy', ch, 3).next;
    expect(isDifficultyUnlocked(unlockedNormal, 'normal')).toBe(true);
    expect(isDifficultyUnlocked(unlockedNormal, 'hell')).toBe(false);
  });

  it('scales spawned enemy HP and damage by difficulty multiplier', () => {
    const easy = createGameState('yuki', 'story', 'easy', true);
    const normal = createGameState('yuki', 'story', 'normal', true);
    const hell = createGameState('yuki', 'story', 'hell', true);
    // Force the same mob kind: a random kind per spawn would compare
    // different base HP values and flake (hell demon < normal brute, etc.).
    const eMob = spawnEnemy(easy, { forceKind: 'demon' });
    const nMob = spawnEnemy(normal, { forceKind: 'demon' });
    const hMob = spawnEnemy(hell, { forceKind: 'demon' });

    expect(eMob.maxHp).toBeLessThan(nMob.maxHp);
    expect(hMob.maxHp).toBeGreaterThan(nMob.maxHp);
    expect(DIFFICULTY_CONFIG.easy.enemyHpMul).toBe(0.85);
    expect(DIFFICULTY_CONFIG.hell.enemyHpMul).toBe(1.65);
  });

  it('enforces hard-clear pre-boss waves and triggers Boss Intro after the final wave', () => {
    const state = createGameState('yuki', 'story', 'easy', true);
    state.player.inv = 999; // keep player alive while advancing ticks
    const plan = wavePlanFor('story', 1, 'easy'); // [6, 8]
    expect(plan.length).toBe(2);

    // Exhaust Wave 1 quota — Wave 2 must NOT start while a mob is still alive
    for (let i = 0; i < plan[0]; i += 1) spawnEnemy(state);
    expect(state.stageWaveSpawned).toBe(plan[0]);
    state.spawnIn = 0;
    updateGame(state, 0.05, IDLE);
    expect(state.stageWaveIndex).toBe(0);
    expect(state.enemies.filter((e) => !e.dead).length).toBe(plan[0]);

    // Kill all Wave 1 enemies -> triggers breather -> advances to Wave 2 with chime seq
    for (const enemy of state.enemies) {
      enemy.dead = true;
      enemy.hp = 0;
    }
    state.stageWaveKilled = plan[0];
    for (let i = 0; i < 40; i += 1) updateGame(state, 0.04, IDLE);
    expect(state.stageWaveIndex).toBe(1);
    expect(state.waveBannerSeq).toBeGreaterThanOrEqual(1);
    expect(state.bossSpawned).toBe(false);

    // Exhaust & hard-clear final Wave 2 -> launches 3-act Boss Intro
    state.enemies = [];
    for (let i = 0; i < plan[1]; i += 1) spawnEnemy(state);
    for (const enemy of state.enemies) {
      enemy.dead = true;
      enemy.hp = 0;
    }
    state.stageWaveKilled = plan[1];
    for (let i = 0; i < 40; i += 1) updateGame(state, 0.04, IDLE);
    expect(state.bossSpawned).toBe(true);
    expect(state.bossIntro).not.toBeNull();
    expect(hudForState(state).bossSpawned).toBe(true);
  });

  it('unlocks Normal and Hell exactly once whether completed via Ch. 6 or an earlier replay', () => {
    let stars = emptyChapterStars();
    // Complete Easy with Ch. 2 un-cleared
    for (let ch = 1; ch <= 6; ch += 1) {
      if (ch === 2) continue;
      const rec = recordChapterStars(stars, 'easy', ch, 2);
      expect(rec.unlocked).toBeNull();
      stars = rec.next;
    }
    // Clearing Ch. 2 (even at 1★) triggers Normal unlock immediately
    const unlockNormal = recordChapterStars(stars, 'easy', 2, 1);
    expect(unlockNormal.unlocked).toBe('normal');
    stars = unlockNormal.next;
    // Replaying Easy Ch. 6 after unlock does not re-trigger Normal
    expect(recordChapterStars(stars, 'easy', 6, 3).unlocked).toBeNull();

    // Finish Easy 3★ on all 6 chapters (still no Hell yet until Normal is also all 3★)
    for (let ch = 1; ch <= 6; ch += 1) {
      const rec = recordChapterStars(stars, 'easy', ch, 3);
      expect(rec.unlocked).toBeNull();
      stars = rec.next;
    }
    // Complete Normal with Ch. 6 earning the final 3rd star -> unlocks Hell
    for (let ch = 1; ch <= 5; ch += 1) {
      const rec = recordChapterStars(stars, 'normal', ch, 3);
      expect(rec.unlocked).toBeNull();
      stars = rec.next;
    }
    const unlockHell = recordChapterStars(stars, 'normal', 6, 3);
    expect(unlockHell.unlocked).toBe('hell');
    stars = unlockHell.next;

    // Completing Hell returns null (no tier beyond Hell)
    for (let ch = 1; ch <= 6; ch += 1) {
      const rec = recordChapterStars(stars, 'hell', ch, 3);
      expect(rec.unlocked).toBeNull();
      stars = rec.next;
    }
  });

  it('reports a positive per-stage kill quota (incl. boss) for results scaling', () => {
    // Regression: BattleScreen used to difference the per-stage hard-wave
    // goal against the previous *cumulative* goal, yielding negative quotas
    // on later chapters (Easy Ch3: 24 - 40 = -16) and corrupting the
    // Pace/Power/rank bars.
    for (const difficulty of ['easy', 'normal', 'hell'] as const) {
      for (let ch = 1; ch <= 6; ch += 1) {
        const hard = hudForState(createGameState('zeko', 'story', difficulty, true, ch));
        expect(hard.stageGoal).toBe(totalPreBossKills(wavePlanFor('story', ch, difficulty)) + 1);
        expect(hard.stageGoal).toBeGreaterThan(0);
        const legacy = hudForState(createGameState('zeko', 'story', difficulty, false, ch));
        expect(legacy.stageGoal).toBeGreaterThan(0);
      }
    }
    expect(hudForState(createGameState('zeko', 'story', 'easy', true, 3)).stageGoal).toBe(25);
  });
});

describe('rankFor survival pace scaling', () => {
  const stats = (): RunStats => ({
    clearTime: 480,
    damageDealt: 0,
    damageTaken: 0,
    maxCombo: 80,
    barrageParries: 0,
    demonsSlain: 0,
    bossesSlain: 0,
    skillsCast: 0,
    ultimatesCast: 0,
    shadowArtCharge: 0,
    expGained: 0,
    levelAtStart: 1,
    comboChain: 0,
    comboTimer: 0,
    bossLog: [],
  });

  it('scales survival par by waves survived so long runs are not pace-punished', () => {
    // 8-minute run, stageGoal 40: the flat 94s par reads pace 0.20 (the bug
    // that showed 9–14% on long survival runs); ×8 waves the par is 752s
    // and pace credits fully.
    const flat = rankFor(stats(), 40, 1000, 1);
    const scaled = rankFor(stats(), 40, 1000, 8);
    expect(scaled.stars).toBeGreaterThan(flat.stars);
    // Story callers omit the argument and keep the flat par.
    expect(rankFor(stats(), 40, 1000).stars).toBe(flat.stars);
  });
});
