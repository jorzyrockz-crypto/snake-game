import { describe, expect, it } from 'vitest';
import {
  BOSS_INTRO_ARRIVE_AT,
  BOSS_INTRO_DURATION,
  BOSS_INTRO_FIGHT_AT,
  BOSS_INTRO_SPECS,
} from './config';
import {
  advanceStage,
  bossTriggerForState,
  createGameState,
  restartStage,
  skipBossIntro,
  spawnEnemy,
  updateGame,
} from './simulation';
import type { BossId, InputState } from './types';

const NO_INPUT: InputState = { left: false, right: false, up: false, down: false };

function step(state: ReturnType<typeof createGameState>, seconds: number, dt = 0.03): void {
  const frames = Math.ceil(seconds / dt);
  for (let i = 0; i < frames; i += 1) {
    updateGame(state, dt, NO_INPUT);
  }
}

describe('Boss Intro Staging Sequence', () => {
  it('defines distinct arrival styles, colors, and kanji seals for all bosses', () => {
    const bossIds: BossId[] = ['samurai', 'inferno', 'dragononi', 'demongod', 'kitsune', 'arachnid', 'overlord'];
    for (const bossId of bossIds) {
      const spec = BOSS_INTRO_SPECS[bossId];
      expect(spec.arrival).toBeTruthy();
      expect(spec.primaryColor).toMatch(/^#/);
      expect(spec.secondaryColor).toMatch(/^#/);
      expect(spec.kanji.length).toBeGreaterThan(0);
    }
  });

  it('plays the 3-act omen -> arrive -> fight staging cleanly when triggered by gameplay', () => {
    const state = createGameState('yuki', 'story');
    state.kills = bossTriggerForState(state);
    state.spawnIn = 0;
    state.enemies = [];

    // Trigger live spawn through updateGame -> cinematic intro activates
    updateGame(state, 0.02, NO_INPUT);
    expect(state.bossSpawned).toBe(true);
    expect(state.bossIntro).toBeTruthy();
    expect(state.bossIntro!.phase).toBe('omen');
    expect(state.bossIntro!.duration).toBe(BOSS_INTRO_DURATION);
    expect(state.player.inv).toBeGreaterThan(BOSS_INTRO_DURATION);

    // Act 1 skip guard: cannot skip before the boss arrives (0.85s)
    expect(skipBossIntro(state)).toBe(false);
    expect(state.bossIntro).toBeTruthy();

    // Advance into Act 2 (arrival + title card)
    step(state, BOSS_INTRO_ARRIVE_AT + 0.15);
    expect(state.bossIntro?.phase).toBe('arrive');
    expect(state.bossIntro?.arriveTriggered).toBe(true);

    // Advance into Act 3 (FIGHT! callout)
    step(state, BOSS_INTRO_FIGHT_AT - BOSS_INTRO_ARRIVE_AT);
    expect(state.bossIntro?.phase).toBe('fight');
    expect(state.bossIntro?.fightTriggered).toBe(true);

    // Finish sequence -> combat releases cleanly with brief grace invulnerability
    step(state, 1.1);
    expect(state.bossIntro).toBeNull();
    expect(state.player.inv).toBeGreaterThan(0);
  });

  it('allows skipping straight to FIGHT! after Act 1 arrival', () => {
    const state = createGameState('ren', 'survival');
    state.wave = 2;
    state.kills = bossTriggerForState(state);
    const boss = spawnEnemy(state, { cinematicIntro: true });
    expect(boss.kind).toBe('boss');
    expect(state.bossIntro).toBeTruthy();

    // Sweeps stray hazards & keeps boss staged at center-right
    expect(boss.x).toBe(730);
    expect(state.bossHazards).toHaveLength(0);

    step(state, BOSS_INTRO_ARRIVE_AT + 0.1);
    expect(skipBossIntro(state)).toBe(true);
    expect(state.bossIntro).toBeNull();
    expect(state.player.inv).toBeGreaterThan(0);
  });

  it('clears bossIntro cleanly on restartStage and advanceStage', () => {
    const state = createGameState('theo', 'story');
    state.kills = bossTriggerForState(state);
    spawnEnemy(state, { cinematicIntro: true });
    expect(state.bossIntro).toBeTruthy();

    restartStage(state);
    expect(state.bossIntro).toBeNull();

    state.kills = bossTriggerForState(state);
    spawnEnemy(state, { cinematicIntro: true });
    expect(state.bossIntro).toBeTruthy();
    state.stageCleared = true;
    advanceStage(state);
    expect(state.bossIntro).toBeNull();
  });
});
