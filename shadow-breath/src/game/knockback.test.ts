import { describe, expect, it } from 'vitest';
import { PLAYER_KNOCKBACK, GAME_WIDTH } from './config';
import { PET_CONFIGS } from './pets';
import {
  createGameState,
  damagePlayerFromBoss,
  spawnEnemy,
  updateGame,
  worldBoundsX,
} from './simulation';
import type { GameState } from './types';

const idle = { left: false, right: false, up: false, down: false };

function setup(): GameState {
  const state = createGameState('lumi', 'story');
  state.spawnIn = 999;
  state.enemies = [];
  state.player.x = 400;
  state.player.lane = 1;
  state.player.facing = 1;
  state.player.inv = 0;
  state.player.jump = 0;
  state.player.jumpVy = 0;
  state.player.dash = 0;
  state.player.knockTimer = 0;
  state.player.knockVx = 0;
  state.pet = null; // Lumi ships with a bonded pet; "plain" means no stagger resist
  return state;
}

/** A stationary enemy sitting to the hero's right. */
function addEnemyAt(state: GameState, x: number, lane = 1) {
  const enemy = spawnEnemy(state);
  Object.assign(enemy, {
    kind: 'demon',
    x,
    lane,
    hp: 999,
    maxHp: 999,
    speed: 0,
    damage: 8,
    attackCd: 999,
    state: 'chase',
    slow: 0,
    freeze: 0,
    burn: 0,
    burnTick: 0.5,
    igniteStacks: 0,
    dead: false,
  });
  return enemy;
}

function step(state: GameState, seconds: number): void {
  const frames = Math.ceil(seconds / (1 / 60));
  for (let i = 0; i < frames; i += 1) updateGame(state, 1 / 60, idle);
}

describe('boss-hit knockback', () => {
  it('shoves the hero away from the enemy that hit her', () => {
    const state = setup();
    addEnemyAt(state, 520);
    const startX = state.player.x;
    damagePlayerFromBoss(state, 6);
    expect(state.player.knockTimer).toBeCloseTo(PLAYER_KNOCKBACK.duration, 5);
    expect(state.player.knockVx).toBeLessThan(0); // enemy is to the right → pushed left
    step(state, PLAYER_KNOCKBACK.duration + 0.05);
    expect(state.player.x).toBeLessThan(startX);
    // ~speed * duration / 2 of travel, never more.
    expect(startX - state.player.x).toBeGreaterThan(8);
    expect(startX - state.player.x).toBeLessThan(PLAYER_KNOCKBACK.speed * PLAYER_KNOCKBACK.duration);
  });

  it('is direction-aware: an enemy on the left pushes her right', () => {
    const state = setup();
    addEnemyAt(state, 200);
    damagePlayerFromBoss(state, 6);
    expect(state.player.knockVx).toBeGreaterThan(0);
  });

  it('never fires on a hit that was fully negated', () => {
    const state = setup();
    addEnemyAt(state, 520);
    state.player.inv = 0.5; // still in i-frames → hurtPlayer returns early
    damagePlayerFromBoss(state, 6);
    expect(state.player.knockTimer ?? 0).toBe(0);
  });

  it('never fires while dashing — she is moving under her own power', () => {
    const state = setup();
    addEnemyAt(state, 520);
    state.player.dash = 0.2;
    damagePlayerFromBoss(state, 6);
    expect(state.player.knockTimer ?? 0).toBe(0);
  });

  it('scales with the pet stagger-resist passive', () => {
    const plain = setup();
    addEnemyAt(plain, 520);
    damagePlayerFromBoss(plain, 6);

    const resisted = setup();
    addEnemyAt(resisted, 520);
    const petId = Object.keys(PET_CONFIGS).find(
      (id) => PET_CONFIGS[id as keyof typeof PET_CONFIGS].passive.staggerResistPct > 0,
    ) as keyof typeof PET_CONFIGS | undefined;
    expect(petId).toBeDefined();
    if (petId) {
      resisted.pet = { id: petId, rank: 1 } as GameState['pet'];
      damagePlayerFromBoss(resisted, 6);
      const resist = PET_CONFIGS[petId].passive.staggerResistPct;
      expect(Math.abs(resisted.player.knockVx ?? 0)).toBeCloseTo(
        Math.abs(plain.player.knockVx ?? 0) * (1 - resist),
        3,
      );
    }
  });

  it('cannot shove her out of the arena', () => {
    const state = setup();
    addEnemyAt(state, GAME_WIDTH - 40);
    // Shove from just inside the left wall, then walk into it.
    state.player.x = 62;
    state.player.facing = 1;
    const enemy = state.enemies[0];
    enemy.x = 200; // left of her → pushed right, away from the wall
    damagePlayerFromBoss(state, 6);
    step(state, PLAYER_KNOCKBACK.duration + 0.1);
    const bounds = worldBoundsX(state);
    expect(state.player.x).toBeGreaterThanOrEqual(bounds.min + 60);
    expect(state.player.x).toBeLessThanOrEqual(bounds.max - 60);
  });

  it('clears the impulse when it expires', () => {
    const state = setup();
    addEnemyAt(state, 520);
    damagePlayerFromBoss(state, 6);
    step(state, PLAYER_KNOCKBACK.duration + 0.1);
    expect(state.player.knockTimer ?? 0).toBe(0);
    expect(state.player.knockVx ?? 0).toBe(0);
  });

  it('stays out of the way of a field that is already dragging her in', () => {
    const state = setup();
    addEnemyAt(state, 520);
    state.bossHazards = [{
      kind: 'abyssalVortex', x: state.player.x + 40, lane: state.player.lane,
      delay: 0, duration: 2, radius: 200, damage: 5, time: 0.4, hit: false, facing: 1,
    } as GameState['bossHazards'][number]];
    damagePlayerFromBoss(state, 6);
    // The pull owns her position; a shove would fight it frame for frame.
    expect(state.player.knockTimer ?? 0).toBe(0);
  });

  it('marks the hurt pose for real damage only — i-frames are not a hit', () => {
    const state = setup();
    addEnemyAt(state, 520);
    // Boss intros, boss deaths, dashes and ultimates all grant i-frames.
    state.player.inv = 0.55;
    step(state, 0.1);
    expect(state.player.hurtT ?? 0).toBe(0);
    // Real damage is what stamps the pose.
    state.player.inv = 0;
    damagePlayerFromBoss(state, 6);
    expect(state.player.hurtT ?? 0).toBeGreaterThan(0.4);
    step(state, 0.5);
    expect(state.player.hurtT ?? 0).toBe(0);
  });

  it('falls back to a backwards shove when nothing is near her', () => {
    const state = setup();
    state.player.facing = 1;
    damagePlayerFromBoss(state, 6);
    expect(state.player.knockVx).toBeLessThan(0);
  });
});
