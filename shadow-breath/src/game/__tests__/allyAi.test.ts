import { describe, expect, it } from 'vitest';
import { createGameState } from '../simulation';
import { createAllyState, resetAllyForStage, triggerAllyAssist, updateAlly, ALLY_TUNING } from '../allyAi';
import type { EnemyStateData } from '../types';

function makeBoss(x: number, hp: number): EnemyStateData {
  return {
    id: 99,
    kind: 'boss',
    bossId: 'samurai',
    asset: 'overlord',
    x,
    lane: 1,
    hp,
    maxHp: 500,
    speed: 60,
    damage: 12,
    range: 100,
    facing: -1,
    state: 'chase',
    timer: 0,
    attackCd: 1,
    hitFlash: 0,
    slow: 0,
    burn: 0,
    stun: 0,
    dead: false,
    deathTimer: 0,
  } as unknown as EnemyStateData;
}

describe('Story offline companion AI', () => {
  it('enforces floor parity max(rosterLevel, playerLevel - 3) and +30% HP buffer', () => {
    const ally = createAllyState('asta', 220, 1, 1, 10, 1);
    expect(ally.level).toBe(7);
    expect(ally.maxHp).toBeGreaterThan(94 * ALLY_TUNING.hpBufferMult - 2);
  });

  it('never drops a Story boss below 1 HP (boss last-hit guard)', () => {
    const state = createGameState('yuki', 'story', 'easy', true, 1, undefined, 1, undefined, undefined, undefined, undefined, undefined, { char: 'gwyn', rosterLevel: 10 });
    const boss = makeBoss(260, 5);
    state.enemies.push(boss);
    state.ally!.assistCd = 0;

    const damageEnemy = (_s: typeof state, e: EnemyStateData, dmg: number) => {
      e.hp -= dmg;
      if (e.hp <= 0) e.dead = true;
    };
    triggerAllyAssist(state, { damageEnemy, burst: () => {}, floatText: () => {}, addEnergy: () => {} });
    expect(boss.hp).toBe(1);
    expect(boss.dead).toBe(false);
  });

  it('auto-revives after downed timer expires and resets cleanly on stage clear', () => {
    const state = createGameState('yuki', 'story', 'easy', true, 1, undefined, 1, undefined, undefined, undefined, undefined, undefined, { char: 'asta', rosterLevel: 5 });
    state.ally!.aiState = 'downed';
    state.ally!.hp = 0;
    state.ally!.reviveTimer = 0.5;
    updateAlly(state, 0.6, { damageEnemy: () => {}, burst: () => {}, floatText: () => {}, addEnergy: () => {} });
    expect(state.ally!.aiState).toBe('follow');
    expect(state.ally!.hp).toBeGreaterThan(0);

    state.ally!.aiState = 'downed';
    state.ally!.hp = 0;
    resetAllyForStage(state);
    expect(state.ally!.aiState).toBe('follow');
    expect(state.ally!.hp).toBe(state.ally!.maxHp);
  });

  it('heals player with Asta signature Assist and enters cooldown', () => {
    const state = createGameState('yuki', 'story', 'easy', true, 1, undefined, 1, undefined, undefined, undefined, undefined, undefined, { char: 'asta', rosterLevel: 5 });
    state.player.hp = 40;
    const fired = triggerAllyAssist(state, { damageEnemy: () => {}, burst: () => {}, floatText: () => {}, addEnergy: () => {} });
    expect(fired).toBe(true);
    expect(state.player.hp).toBeGreaterThan(40);
    expect(state.ally!.assistCd).toBe(state.ally!.assistMaxCd);
  });
});
