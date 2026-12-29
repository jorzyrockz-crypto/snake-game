import { describe, expect, it } from 'vitest';
import { BOSS_DEATH_DURATION, BOSS_DEATH_SPRITES, goalFor } from './config';
import {
  advanceStage,
  bossTriggerForState,
  createGameState,
  damageEnemy,
  killEnemy,
  restartStage,
  spawnEnemy,
  startSkill,
  startUltimate,
  updateGame,
} from './simulation';
import { drawGame } from './renderer';
import type { BossId, InputState } from './types';

const NO_INPUT: InputState = { left: false, right: false, up: false, down: false };

function step(state: ReturnType<typeof createGameState>, seconds: number, dt = 0.03): void {
  const frames = Math.ceil(seconds / dt);
  for (let i = 0; i < frames; i += 1) {
    updateGame(state, dt, NO_INPUT);
  }
}

describe('Boss Death Scene & Dedicated Death Sprites', () => {
  it('registers valid 512x512 death sprites for every boss ID', () => {
    // Kurokage and the Overlord are named by their art family (`lord1-…`,
    // `overlord-…`) rather than by a story chapter number, so the rule that
    // matters is the shape of the name, not `boss-<n>-`: every boss owns a
    // `<something>-death.webp` of its own (see lordDeathArt.test.ts, which also
    // proves the files exist and no two bosses share one).
    const bossIds: BossId[] = ['samurai', 'inferno', 'dragononi', 'demongod', 'kitsune', 'arachnid', 'kurokage', 'overlord'];
    for (const bossId of bossIds) {
      const spec = BOSS_DEATH_SPRITES[bossId];
      expect(spec.file).toMatch(/^[a-z0-9-]+-death\.webp$/);
      expect(spec.width).toBe(512);
      expect(spec.height).toBe(512);
      expect(spec.asset.length).toBeGreaterThan(0);
      expect(spec.kanji.length).toBeGreaterThan(0);
    }
  });

  it('plays the 3-act impact -> fall -> dissolve cinematic before clearing Story stage', () => {
    const state = createGameState('yuki', 'story');
    state.kills = bossTriggerForState(state);
    const boss = spawnEnemy(state);
    expect(boss.kind).toBe('boss');

    killEnemy(state, boss);
    expect(state.bossDeath).toBeTruthy();
    expect(state.bossDeath!.phase).toBe('impact');
    expect(state.bossDeath!.duration).toBe(BOSS_DEATH_DURATION);
    expect(state.player.inv).toBeGreaterThan(BOSS_DEATH_DURATION);
    expect(state.stageCleared).toBe(false);

    // Advance past hitStop (0.26s) into Act 2 (kneeling fall & hold)
    step(state, 1.0);
    expect(state.bossDeath?.phase).toBe('fall');
    expect(state.bossDeath?.fallTriggered).toBe(true);
    expect(state.stageCleared).toBe(false);

    // Advance into Act 3 (dissolve & soul shatter)
    step(state, 1.9);
    expect(state.bossDeath?.phase).toBe('dissolve');
    expect(state.bossDeath?.shatterTriggered).toBe(true);
    expect(state.stageCleared).toBe(false);

    // Finish cinematic -> Stage Clear triggers cleanly
    step(state, 1.6);
    expect(state.bossDeath).toBeNull();
    expect(state.stageCleared).toBe(true);
    expect(state.chapter).toBe(1);
    advanceStage(state);
    expect(state.chapter).toBe(2);
    expect(state.bossDeath).toBeNull();
  });

  it('holds Endless Survival wave transition until the boss death cinematic finishes', () => {
    const state = createGameState('ren', 'survival');
    state.kills = goalFor('survival', 1);
    const boss = spawnEnemy(state);
    expect(boss.kind).toBe('boss');

    killEnemy(state, boss);
    expect(state.bossDeath).toBeTruthy();
    expect(state.wave).toBe(1);

    step(state, 1.0);
    expect(state.wave).toBe(1);

    step(state, 3.6);
    expect(state.bossDeath).toBeNull();
    expect(state.wave).toBe(2);
    expect(state.minionVfxBursts).toHaveLength(0);
  });

  it('clears active bossDeath cleanly on restartStage', () => {
    const state = createGameState('theo', 'story');
    state.kills = bossTriggerForState(state);
    const boss = spawnEnemy(state);
    killEnemy(state, boss);
    expect(state.bossDeath).toBeTruthy();

    restartStage(state);
    expect(state.bossDeath).toBeNull();
    expect(state.bossDefeated).toBe(false);
    expect(state.stageCleared).toBe(false);
  });

  it('clears Story chapters 2-5 cleanly even if the boss dies before hitting the kill quota', () => {
    for (const chapter of [2, 3, 4, 5]) {
      const state = createGameState('ren', 'story');
      state.chapter = chapter;
      // Trigger boss right at 60% threshold (strictly below the chapter kill quota).
      state.kills = bossTriggerForState(state);
      expect(state.kills).toBeLessThan(goalFor('story', chapter));
      const boss = spawnEnemy(state);
      expect(boss.kind).toBe('boss');

      killEnemy(state, boss);
      expect(state.bossDefeated).toBe(true);
      expect(state.bossDeath).toBeTruthy();
      expect(state.kills).toBeLessThan(goalFor('story', chapter));

      step(state, BOSS_DEATH_DURATION + 0.5);
      expect(state.bossDeath).toBeNull();
      expect(state.stageCleared).toBe(true);
      expect(state.chapter).toBe(chapter);

      advanceStage(state);
      expect(state.chapter).toBe(chapter + 1);
      expect(state.bossDeath).toBeNull();
      expect(state.bossDefeated).toBe(false);
      expect(state.stageCleared).toBe(false);
    }
  });

  it('Hana clears Story chapter 1 (Samurai) with her ult live, rendering throughout the death cinematic', () => {
    const gradient = { addColorStop: () => undefined };
    const ctxTarget: Record<string, unknown> = {
      canvas: { width: 1280, height: 720 },
      measureText: () => ({ width: 10 }),
      createRadialGradient: () => gradient,
      createLinearGradient: () => gradient,
    };
    const ctx = new Proxy(ctxTarget,
      {
        get(target, prop) {
          if (prop in target) return target[prop as string];
          return () => undefined;
        },
        set(target, prop, value) {
          target[prop as string] = value;
          return true;
        },
      },
    ) as unknown as CanvasRenderingContext2D;
    const noAssets = { get: () => undefined, ensureLoaded: () => Promise.resolve() } as unknown as Parameters<typeof drawGame>[2];
    const renderStep = (gameState: ReturnType<typeof createGameState>, seconds: number) => {
      const frames = Math.ceil(seconds / (1 / 60));
      for (let i = 0; i < frames; i += 1) {
        updateGame(gameState, 1 / 60, NO_INPUT);
        drawGame(ctx, gameState, noAssets);
      }
    };

    const state = createGameState('hana', 'story');
    state.kills = bossTriggerForState(state);
    const boss = spawnEnemy(state);
    expect(boss.kind).toBe('boss');
    expect(boss.bossId).toBe('samurai');
    Object.assign(boss, { speed: 0, state: 'recover', timer: 999, attackCd: 999 });
    state.player.lane = boss.lane;
    state.player.x = boss.x - 100;
    state.player.facing = 1;
    state.player.energy = 100;

    expect(startSkill(state, 'blossomSnare')).toBe(true);
    renderStep(state, 0.6);
    expect(startUltimate(state)).toBe(true);
    renderStep(state, 0.4);
    // Killing blow lands while Hana's eclipse effect is still live.
    damageEnemy(state, boss, 999999);
    expect(state.bossDefeated).toBe(true);
    expect(state.bossDeath).toBeTruthy();

    renderStep(state, BOSS_DEATH_DURATION + 0.6);
    expect(state.bossDeath).toBeNull();
    expect(state.stageCleared).toBe(true);
    expect(state.chapter).toBe(1);
    // The runtime redraws the cleared frame once while paused; that must not throw.
    drawGame(ctx, state, noAssets);
    advanceStage(state);
    expect(state.chapter).toBe(2);
  });
});
