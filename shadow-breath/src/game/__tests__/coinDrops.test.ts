import { describe, expect, it } from 'vitest';
import {
  COIN_DROP_CAP_DESKTOP,
  COIN_DROP_CAP_MOBILE,
  baseCoinValueForEnemy,
  flushAllCoins,
  primaryTierForEnemy,
  spawnEnemyCoins,
  splitPayoutIntoCoins,
  updateCoinDrops,
} from '../coinDrops';
import { createGameState } from '../simulation';
import type { EnemyStateData } from '../types';

function makeEnemy(overrides: Partial<EnemyStateData>): EnemyStateData {
  return {
    id: 1,
    kind: 'demon',
    x: 400,
    lane: 1,
    hp: 40,
    maxHp: 40,
    speed: 60,
    damage: 10,
    xp: 18,
    score: 100,
    size: 150,
    color: '#fff',
    attackCd: 1,
    attackTimer: 0,
    hitFlash: 0,
    hurtTimer: 0,
    dead: false,
    ...overrides,
  } as EnemyStateData;
}

describe('Sakura Mon coinDrops', () => {
  it('assigns tiered visual sizes and differentiated base values across monster archetypes', () => {
    expect(primaryTierForEnemy(makeEnemy({ kind: 'fast' }))).toBe('sm');
    expect(primaryTierForEnemy(makeEnemy({ kind: 'demon' }))).toBe('sm');
    expect(primaryTierForEnemy(makeEnemy({ kind: 'winged' }))).toBe('md');
    expect(primaryTierForEnemy(makeEnemy({ kind: 'reaper' }))).toBe('md');
    expect(primaryTierForEnemy(makeEnemy({ kind: 'armored' }))).toBe('lg');
    expect(primaryTierForEnemy(makeEnemy({ kind: 'inferno' }))).toBe('lg');
    expect(primaryTierForEnemy(makeEnemy({ kind: 'boss', bossId: 'samurai' }))).toBe('boss');

    expect(baseCoinValueForEnemy(makeEnemy({ kind: 'fast' }))).toBe(8);
    expect(baseCoinValueForEnemy(makeEnemy({ kind: 'demon' }))).toBe(10);
    expect(baseCoinValueForEnemy(makeEnemy({ kind: 'winged' }))).toBe(13);
    expect(baseCoinValueForEnemy(makeEnemy({ kind: 'reaper' }))).toBe(15);
    expect(baseCoinValueForEnemy(makeEnemy({ kind: 'armored' }))).toBe(20);
    expect(baseCoinValueForEnemy(makeEnemy({ kind: 'inferno' }))).toBe(24);
    expect(baseCoinValueForEnemy(makeEnemy({ kind: 'boss', bossId: 'samurai' }))).toBe(112);
    expect(baseCoinValueForEnemy(makeEnemy({ kind: 'boss', bossId: 'kurokage' }))).toBe(200);
    expect(baseCoinValueForEnemy(makeEnemy({ kind: 'boss', bossId: 'samurai', calamityEcho: true }))).toBe(0);
  });

  it('preserves exact integer payout sums when splitting into tiered coin chunks', () => {
    for (const [payout, tier, isKurokage] of [
      [8, 'sm', false],
      [10, 'sm', false],
      [15, 'md', false],
      [24, 'lg', false],
      [112, 'boss', false],
      [200, 'boss', true],
      [1, 'sm', false],
    ] as const) {
      const chunks = splitPayoutIntoCoins(payout, tier, isKurokage);
      const sum = chunks.reduce((acc, c) => acc + c.value, 0);
      expect(sum).toBe(payout);
    }
  });

  it('skips coin drops in training, arena, and for calamityEchoes', () => {
    const training = createGameState('ren', 'training', 'normal');
    expect(spawnEnemyCoins(training, makeEnemy({ kind: 'boss', bossId: 'samurai' }))).toBe(0);
    expect(training.coinDrops.length).toBe(0);

    const arena = createGameState('ren', 'arena', 'normal');
    expect(spawnEnemyCoins(arena, makeEnemy({ kind: 'demon' }))).toBe(0);

    const story = createGameState('ren', 'story', 'normal');
    expect(spawnEnemyCoins(story, makeEnemy({ kind: 'boss', bossId: 'samurai', calamityEcho: true }))).toBe(0);
  });

  it('enforces entity caps with zero-loss overflow merging or direct credit', () => {
    const state = createGameState('ren', 'story', 'normal');
    let expectedTotal = 0;
    for (let i = 0; i < 8; i += 1) {
      expectedTotal += spawnEnemyCoins(state, makeEnemy({ kind: 'boss', bossId: 'samurai' }), {
        isMobile: false,
        rng: () => 0.5,
      });
    }
    expect(state.coinDrops.length).toBeLessThanOrEqual(COIN_DROP_CAP_DESKTOP);
    flushAllCoins(state);
    expect(state.runCoins).toBe(expectedTotal);

    const mobileState = createGameState('ren', 'story', 'normal');
    let mobileExpected = 0;
    for (let i = 0; i < 6; i += 1) {
      mobileExpected += spawnEnemyCoins(mobileState, makeEnemy({ kind: 'boss', bossId: 'kurokage' }), {
        isMobile: true,
        rng: () => 0.5,
      });
    }
    expect(mobileState.coinDrops.length).toBeLessThanOrEqual(COIN_DROP_CAP_MOBILE);
    flushAllCoins(mobileState);
    expect(mobileState.runCoins).toBe(mobileExpected);
  });

  it('bounces coins to ground, magnetizes into the hero, and banks 100% of value', () => {
    const state = createGameState('ren', 'story', 'normal');
    state.player.x = 220;
    state.player.lane = 1;
    const spawned = spawnEnemyCoins(state, makeEnemy({ kind: 'armored', x: 300, lane: 1 }), {
      rng: () => 0.5,
    });
    expect(spawned).toBe(20);
    expect(state.coinDrops.length).toBeGreaterThanOrEqual(2);

    // Step through bounce, linger, magnet pull, and collect VFX.
    for (let i = 0; i < 180; i += 1) {
      updateCoinDrops(state, 1 / 60, false);
    }
    expect(state.runCoins).toBe(20);
    expect(state.coinPickupSeq).toBeGreaterThan(0);
    expect(state.coinDrops.length).toBe(0);
  });

  it('flushes all remaining uncollected coins cleanly on stage clear / run end', () => {
    const state = createGameState('ren', 'story', 'normal');
    const spawned = spawnEnemyCoins(state, makeEnemy({ kind: 'boss', bossId: 'samurai', x: 900 }), {
      rng: () => 0.5,
    });
    expect(state.coinDrops.length).toBeGreaterThan(0);
    const banked = flushAllCoins(state);
    expect(banked).toBe(spawned);
    expect(state.runCoins).toBe(spawned);
    expect(state.coinDrops.length).toBe(0);
  });
});
