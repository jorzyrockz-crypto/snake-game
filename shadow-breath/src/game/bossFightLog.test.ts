import { afterEach, describe, expect, it, vi } from 'vitest';
import { ABYSS_WAVES, BOSS_NAMES } from './config';
import { createGameState, damageEnemy, finishRun, spawnAbyssWave, spawnEnemy } from './simulation';
import type { GameState } from './types';

function storyBoss(chapter = 1, difficulty: 'easy' | 'normal' = 'normal'): { state: GameState; boss: ReturnType<typeof spawnEnemy> } {
  // Yuki rolls an 18% crit for 1.5x. Left alone, a crit makes the damage
  // assertions read 1.5x the requested amount, so pin the roll off.
  vi.spyOn(Math, 'random').mockReturnValue(0.99);
  const state = createGameState('yuki', 'story', difficulty, false, 1);
  state.chapter = chapter;
  state.spawnIn = 99;
  const boss = spawnEnemy(state, { forceBoss: true });
  return { state, boss };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('boss fight log', () => {
  it('opens one record per lord, named and pooled as he actually spawned', () => {
    const { state, boss } = storyBoss(1);
    expect(state.stats.bossLog).toHaveLength(1);
    const [record] = state.stats.bossLog;
    expect(record.bossId).toBe('samurai');
    expect(record.name).toBe(BOSS_NAMES.samurai);
    expect(record.maxHp).toBe(boss.maxHp);
    expect(record.totalPhases).toBe(2);
    expect(record.slain).toBe(false);
    expect(record.damageDealt).toBe(0);
  });

  it('does not log hero clones or calamity echoes as lords', () => {
    // Both spawn as a plain enemy and are promoted afterwards (see
    // dojoSummonHero / spawnKurokageEcho), which is exactly why the guard reads
    // the flags rather than assuming every `kind: 'boss'` is a lord.
    const state = createGameState('yuki', 'training', 'normal', false, 1);
    const clone = spawnEnemy(state, { forceKind: 'demon' });
    clone.heroId = 'ren';
    clone.kind = 'boss';
    expect(state.stats.bossLog).toHaveLength(0);

    const abyss = createGameState('yuki', 'abyss', 'normal', false, 1);
    const echo = spawnEnemy(abyss, { forceKind: 'armored' });
    echo.kind = 'boss';
    echo.calamityEcho = true;
    expect(abyss.stats.bossLog).toHaveLength(0);
  });

  it('counts only health actually removed, so overkill never inflates the fight', () => {
    const { state, boss } = storyBoss(1);
    damageEnemy(state, boss, boss.maxHp * 0.4);
    const [record] = state.stats.bossLog;
    expect(record.damageDealt).toBeCloseTo(boss.maxHp * 0.4, 0);
    expect(record.playerLevel).toBe(1);
  });

  it('closes the record on the killing blow with the clock and the level', () => {
    const { state, boss } = storyBoss(1);
    state.stats.clearTime = 24.5;
    state.player.level = 6;
    damageEnemy(state, boss, boss.maxHp * 10);
    const [record] = state.stats.bossLog;
    expect(record.slain).toBe(true);
    expect(record.seconds).toBeCloseTo(24.5, 5);
    expect(record.playerLevel).toBe(6);
    expect(record.damageDealt).toBe(boss.maxHp);
  });

  it('records the phase a lord reached before he fell', () => {
    const { state, boss } = storyBoss(1);
    boss.bossPhase = 2;
    damageEnemy(state, boss, boss.maxHp * 0.5);
    damageEnemy(state, boss, boss.maxHp * 10);
    const [record] = state.stats.bossLog;
    expect(record.phaseReached).toBe(2);
    expect(record.totalPhases).toBe(2);
  });

  it('gives the sovereign a third phase and reads the Awakened Form', () => {
    const state = createGameState('yuki', 'abyss', 'normal', false, 7);
    spawnAbyssWave(state, 7);
    const boss = state.enemies.find((enemy) => enemy.kind === 'boss')!;
    boss.kurokagePhase = 3;
    damageEnemy(state, boss, 40);
    const record = state.stats.bossLog.find((entry) => entry.enemyId === boss.id)!;
    expect(record.bossId).toBe('kurokage');
    expect(record.totalPhases).toBe(3);
    expect(record.phaseReached).toBe(3);
  });

  it('logs the abyss pool after the wave scaling, not the spawn-time one', () => {
    const state = createGameState('yuki', 'abyss', 'normal', false, 1);
    spawnAbyssWave(state, 1);
    const boss = state.enemies.find((enemy) => enemy.kind === 'boss')!;
    const record = state.stats.bossLog.find((entry) => entry.enemyId === boss.id)!;
    expect(record.maxHp).toBe(boss.maxHp);
    expect(record.maxHp).toBe(Math.round(600 * ABYSS_WAVES[0].hpScale));
  });

  it('leaves a lord standing on the log when the hunter falls', () => {
    const { state, boss } = storyBoss(1);
    damageEnemy(state, boss, boss.maxHp * 0.75);
    state.stats.clearTime = 8.25;
    finishRun(state, false);
    const [record] = state.stats.bossLog;
    expect(record.slain).toBe(false);
    expect(record.seconds).toBeCloseTo(8.25, 5);
    expect(record.damageDealt).toBeCloseTo(boss.maxHp * 0.75, 0);
  });

  it('keeps the whole Abyss gauntlet in entry order', () => {
    const state = createGameState('yuki', 'abyss', 'normal', false, 1);
    for (let wave = 1; wave <= ABYSS_WAVES.length; wave += 1) {
      state.bossSpawned = false; // each wave is a fresh lord
      state.enemies = [];
      spawnAbyssWave(state, wave);
    }
    expect(state.stats.bossLog.map((record) => record.bossId)).toEqual(ABYSS_WAVES.map((wave) => wave.boss));
  });
});
