import { describe, expect, it } from 'vitest';
import { DIFFICULTY_CONFIG, rankFor } from '../difficulty';
import { rollStageDrop } from '../equipment';
import { coinDiffMult } from '../coinDrops';
import { STORY_XP_DIFF_SCALE } from '../config';
import { createGameState, updateGame } from '../simulation';

const NO_INPUT = {
  left: false, right: false, up: false, down: false,
  jump: false, dash: false, attack: false, heavy: false,
  skill1: false, skill2: false, skill3: false, ultimate: false,
  pause: false,
};

describe('Enhanced Hell Mode — stats, elite minions, bosses & rewards', () => {
  it('exposes real mechanical AI scaling multipliers on Hell (less sponge HP, faster cadence)', () => {
    const hell = DIFFICULTY_CONFIG.hell;
    expect(hell.enemyHpMul).toBe(1.85);
    expect(DIFFICULTY_CONFIG.easy.enemyFlatHpBonus).toBe(50);
    expect(DIFFICULTY_CONFIG.normal.enemyFlatHpBonus).toBe(200);
    expect(hell.enemyFlatHpBonus).toBe(500);
    expect(hell.windupMul).toBeLessThan(1);
    expect(hell.recoverMul).toBeLessThan(1);
    expect(hell.attackCdMul).toBeLessThan(1);
    expect(hell.projectileSpeedMul).toBeGreaterThan(1);
    expect(hell.bossPhaseTwoFrac).toBe(0.6);
    expect(hell.eliteChance).toBe(0.22);
  });

  it('rewards Hell with Rare+ boss gear floor, 1.6x coins, and 0.9x Story XP scale', () => {
    expect(coinDiffMult('hell')).toBe(1.6);
    expect(STORY_XP_DIFF_SCALE.hell).toBe(0.9);
    // Even on worst possible rng (0.0), a Hell Ch1 boss NEVER drops Common gear.
    const drop = rollStageDrop(1, 'hell', true, 0.0, 0.0);
    expect(drop).not.toBeNull();
    expect(drop!.rarity).not.toBe('common');
  });

  it('scales rankFor parTime mildly by enemyHpMul so Hell 2/3-star gates stay fair', () => {
    const stats = { clearTime: 85, damageTaken: 0, maxCombo: 45, kills: 36, bossesSlain: 1, wavesSurvived: 1, coinsEarned: 0, xpEarned: 0, levelAtStart: 1, levelAtEnd: 1, skillsUsed: 0, ultUsed: 0, dodges: 0, parries: 0, hitCount: 0 } as never;
    const normalRank = rankFor(stats, 36, 100, 1, 'normal');
    const hellRank = rankFor(stats, 36, 100, 1, 'hell');
    expect(hellRank.stars).toBeGreaterThanOrEqual(normalRank.stars);
  });

  it('triggers Venomous DoT (non-lethal) and Hexed Weaken timer cleanly in simulation', () => {
    const state = createGameState('yuki', 'story', 'hell', true, 1);
    state.player.hp = 2;
    state.player.poisonTimer = 2.0;
    state.player.poisonTick = 0.98;
    state.player.weakenTimer = 3.0;
    updateGame(state, 0.03, NO_INPUT);
    expect(state.player.hp).toBe(1); // non-lethal floor
    expect(state.player.weakenTimer).toBeLessThan(3.0);
  });
});
