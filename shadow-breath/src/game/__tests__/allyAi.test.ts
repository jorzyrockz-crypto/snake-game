import { describe, expect, it } from 'vitest';
import { createGameState } from '../simulation';
import { createAllyState, damageAlly, drawGearLot, resetAllyForStage, splitCompanionResources, triggerAllyAssist, updateAlly, ALLY_TUNING } from '../allyAi';
import type { EnemyStateData } from '../types';

function makeBoss(x: number, hp: number, state: 'chase' | 'windup' = 'chase'): EnemyStateData {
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
    state,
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

describe('Story offline companion AI v2', () => {
  it('enforces floor parity max(rosterLevel, playerLevel - 3), +30% HP buffer, and 20% XP share', () => {
    const ally = createAllyState('asta', 220, 1, 1, 10, 1);
    expect(ally.level).toBe(7);
    expect(ally.maxHp).toBeGreaterThan(94 * ALLY_TUNING.hpBufferMult - 2);
    expect(ALLY_TUNING.xpShareRatio).toBe(0.2);
    expect(ally.autoAssist).toBe(true);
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

  it('takes real damage with 45% AI DR, stays fallen during the stage, and revives ONLY on next stage', () => {
    const state = createGameState('yuki', 'story', 'easy', true, 1, undefined, 1, undefined, undefined, undefined, undefined, undefined, { char: 'asta', rosterLevel: 5 });
    state.ally!.inv = 0;
    const before = state.ally!.hp;
    damageAlly(state, 20, { burst: () => {}, floatText: () => {} });
    expect(state.ally!.hp).toBe(before - 11);

    // Fatal blow fells companion for the remainder of the stage (no pet auto-revive).
    state.ally!.inv = 0;
    const fell = damageAlly(state, 9999, { burst: () => {}, floatText: () => {} });
    expect(fell).toBe(true);
    expect(state.ally!.aiState).toBe('downed');
    expect(state.ally!.hp).toBe(0);

    updateAlly(state, 30, { damageEnemy: () => {}, burst: () => {}, floatText: () => {}, addEnergy: () => {} });
    expect(state.ally!.aiState).toBe('downed');
    expect(state.ally!.hp).toBe(0);

    // Revives back to full HP on the NEXT stage.
    resetAllyForStage(state);
    expect(state.ally!.aiState).toBe('follow');
    expect(state.ally!.hp).toBe(state.ally!.maxHp);
  });

  it('enters active evade state when a boss hazard threatens the companion lane', () => {
    const state = createGameState('yuki', 'story', 'easy', true, 1, undefined, 1, undefined, undefined, undefined, undefined, undefined, { char: 'hana', rosterLevel: 5 });
    state.ally!.lane = 1;
    state.ally!.assistCd = 10;
    state.bossHazards.push({
      id: 1,
      kind: 'firePillar',
      x: state.ally!.x,
      lane: 1,
      radius: 80,
      damage: 20,
      time: 0.2,
      delay: 0.6,
      duration: 0.5,
      hit: false,
    } as never);
    updateAlly(state, 0.1, { damageEnemy: () => {}, burst: () => {}, floatText: () => {}, addEnergy: () => {} });
    expect(state.ally!.aiState).toBe('evade');
  });

  it('heals player with Asta signature Assist and enters cooldown', () => {
    const state = createGameState('yuki', 'story', 'easy', true, 1, undefined, 1, undefined, undefined, undefined, undefined, undefined, { char: 'asta', rosterLevel: 5 });
    state.player.hp = 40;
    const fired = triggerAllyAssist(state, { damageEnemy: () => {}, burst: () => {}, floatText: () => {}, addEnergy: () => {} });
    expect(fired).toBe(true);
    expect(state.player.hp).toBeGreaterThan(40);
    expect(state.ally!.assistCd).toBe(state.ally!.assistMaxCd);
  });

  it('splits resources 80/20 fairly and draws gear lots between main and companion', () => {
    expect(splitCompanionResources(100, 0.2)).toEqual({ main: 80, companion: 20 });
    expect(splitCompanionResources(105, 0.2)).toEqual({ main: 84, companion: 21 });
    expect(splitCompanionResources(0, 0.2)).toEqual({ main: 0, companion: 0 });
    expect(drawGearLot('yuki', 'asta', 0.25)).toBe('yuki');
    expect(drawGearLot('yuki', 'asta', 0.75)).toBe('asta');
  });

  it('respects MAN (autoAssist = false) strictly for Asta companion', () => {
    const state = createGameState('yuki', 'story', 'easy', true, 1, undefined, 1, undefined, undefined, undefined, undefined, undefined, { char: 'asta', rosterLevel: 5, autoAssist: false });
    state.player.hp = Math.round(state.player.maxHp * 0.4);
    state.ally!.assistCd = 0;
    const hpBefore = state.player.hp;
    updateAlly(state, 0.1, { damageEnemy: () => {}, burst: () => {}, floatText: () => {}, addEnergy: () => {} });
    expect(state.player.hp).toBe(hpBefore);
    expect(state.ally!.assistCd).toBe(0);
  });

  it('lets Yuki companion freeze at 4 chill stacks and Vexa companion stack Hex', () => {
    const yukiState = createGameState('ren', 'story', 'easy', true, 1, undefined, 1, undefined, undefined, undefined, undefined, undefined, { char: 'yuki', rosterLevel: 5, autoAssist: false });
    const yukiTarget = { id: 901, kind: 'demon', x: yukiState.ally!.x + 60, lane: yukiState.ally!.lane, hp: 500, maxHp: 500, dead: false, slow: 0, chillStacks: 3, chillTimer: 2 } as never;
    yukiState.enemies.push(yukiTarget);
    yukiState.ally!.attackCd = 0;
    yukiState.ally!.attack = null;
    updateAlly(yukiState, 0.05, { damageEnemy: () => {}, burst: () => {}, floatText: () => {}, addEnergy: () => {} });
    expect((yukiTarget as { freeze?: number }).freeze ?? 0).toBeGreaterThan(0);

    const vexaState = createGameState('ren', 'story', 'easy', true, 1, undefined, 1, undefined, undefined, undefined, undefined, undefined, { char: 'vexa', rosterLevel: 5, autoAssist: false });
    const vexaTarget = { id: 902, kind: 'demon', x: vexaState.ally!.x + 60, lane: vexaState.ally!.lane, hp: 500, maxHp: 500, dead: false, slow: 0, hexStacks: 1, hexTimer: 2 } as never;
    vexaState.enemies.push(vexaTarget);
    vexaState.ally!.attackCd = 0;
    vexaState.ally!.attack = null;
    updateAlly(vexaState, 0.05, { damageEnemy: () => {}, burst: () => {}, floatText: () => {}, addEnergy: () => {} });
    expect((vexaTarget as { hexStacks?: number }).hexStacks).toBe(2);
  });
});
