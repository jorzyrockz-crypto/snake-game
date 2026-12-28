// Every lord is one square sheet cell scaled to 310–400px, but his `x` is a single
// point. Melee hit tests measured from that point alone left a dead zone *inside* a
// big lord — the hunter stood in Kurokage's cloak and hit nothing — and unclamped
// knockback could shove a lord into the wall, a few pixels past the hunter's reach,
// where he was unhittable while visibly on top of him. These tests pin the geometry:
// a blade that overlaps the body connects, and nothing pushes a lord out of range.
import { describe, expect, it } from 'vitest';
import {
  ABYSS_WAVE_COUNT,
  BOSS_HURTBOX_HALF_FRACTION,
  BOSS_RENDER_SIZES,
  BOSS_WALL_PAD,
  CHARACTERS,
  GAME_WIDTH,
  KUROKAGE_BOSS_SIZE,
  KUROKAGE_KNOCKBACK_RESIST,
  STORY_CHAPTERS,
  bossHurtboxHalfWidth,
} from './config';
import {
  createGameState,
  enemyHurtboxHalfWidth,
  spawnEnemy,
  startAttack,
  startKurokageBossAttack,
  updateGame,
} from './simulation';
import type { EnemyStateData, GameState } from './types';

const IDLE = {
  left: false, right: false, up: false, down: false,
  attack: false, skill: false, ult: false,
} as never;

const dt = 1 / 60;

/** The Abyss finale, past his intro and with his AI held still for geometry tests. */
function frozenKurokage(): { state: GameState; boss: EnemyStateData } {
  const state = createGameState('yuki', 'abyss', 'normal', false, 6);
  state.chapter = ABYSS_WAVE_COUNT;
  state.spawnIn = 0;
  updateGame(state, 0.016, IDLE);
  state.bossIntro = null;
  const boss = state.enemies.find((enemy) => enemy.kind === 'boss' && !enemy.calamityEcho)!;
  boss.freeze = 9999; // no AI: pure hit geometry
  boss.bossAttack = undefined;
  return { state, boss };
}

/** Land one light attack with the hunter parked `gap` px in front of the boss's centre. */
function swingAt(state: GameState, boss: EnemyStateData, gap: number): number {
  state.player.x = boss.x - gap;
  state.player.lane = boss.lane;
  state.player.facing = 1;
  state.player.hp = state.player.maxHp;
  const before = boss.hp;
  startAttack(state, 'light');
  for (let frame = 0; frame < 24; frame += 1) {
    state.player.x = boss.x - gap;
    state.player.facing = 1;
    updateGame(state, dt, IDLE);
  }
  return before - boss.hp;
}

describe("a blade that overlaps a lord's body connects", () => {
  it('gives every lord a hurt box as wide as his drawn torso', () => {
    const { boss } = frozenKurokage();
    // Measured off the sheets: 0.28 of the render size per side.
    expect(enemyHurtboxHalfWidth(boss)).toBeCloseTo(KUROKAGE_BOSS_SIZE * BOSS_HURTBOX_HALF_FRACTION, 5);
    expect(enemyHurtboxHalfWidth(boss)).toBeGreaterThan(100);
    // …and every other lord carries his own, scaled to his own sheet.
    for (let chapter = 1; chapter <= STORY_CHAPTERS; chapter += 1) {
      const state = createGameState('yuki', 'story', 'normal', false, 6);
      state.chapter = chapter;
      state.spawnIn = 99;
      spawnEnemy(state, { forceBoss: true });
      const lord = state.enemies.find((enemy) => enemy.kind === 'boss')!;
      expect(enemyHurtboxHalfWidth(lord)).toBeCloseTo(BOSS_RENDER_SIZES[lord.bossId!] * BOSS_HURTBOX_HALF_FRACTION, 5);
      expect(enemyHurtboxHalfWidth(lord)).toBeGreaterThan(80);
    }
  });

  it('lands a katana hit inside the cloak, where the old point test whiffed', () => {
    const { state, boss } = frozenKurokage();
    const reach = CHARACTERS.yuki.range;
    const half = enemyHurtboxHalfWidth(boss);
    // Well past the raw katana reach, well inside his body's silhouette.
    const gap = reach + half * 0.75;
    expect(gap).toBeGreaterThan(reach + 60);
    expect(gap).toBeLessThan(reach + half);
    expect(swingAt(state, boss, gap)).toBeGreaterThan(0);
  });

  it('still whiffs beyond the body, so the box has an edge', () => {
    const { state, boss } = frozenKurokage();
    const reach = CHARACTERS.yuki.range;
    const beyond = reach + enemyHurtboxHalfWidth(boss) + 60;
    expect(swingAt(state, boss, beyond)).toBe(0);
  });

  it('leaves ordinary demons on the point-style body', () => {
    const state = createGameState('yuki', 'story', 'normal', false, 6);
    state.spawnIn = 99;
    const demon = spawnEnemy(state, { forceKind: 'demon' });
    expect(enemyHurtboxHalfWidth(demon)).toBe(0);
  });

  it('scales the echo hurt box with the echo, not the lord', () => {
    expect(bossHurtboxHalfWidth('kurokage', 0.5)).toBeCloseTo(KUROKAGE_BOSS_SIZE * BOSS_HURTBOX_HALF_FRACTION * 0.5, 5);
    expect(bossHurtboxHalfWidth(undefined)).toBe(0);
  });
});

describe('knockback cannot shove a lord out of reach', () => {
  it('clamps boss knockback to the arena wall band', () => {
    const { state, boss } = frozenKurokage();
    boss.x = GAME_WIDTH - BOSS_WALL_PAD - 4;
    for (let hit = 0; hit < 12; hit += 1) {
      swingAt(state, boss, 120);
      expect(boss.x).toBeLessThanOrEqual(GAME_WIDTH - BOSS_WALL_PAD);
    }
    // The hunter clamped to the same band can still reach the pinned lord.
    state.player.x = GAME_WIDTH - BOSS_WALL_PAD - 60;
    state.player.lane = boss.lane;
    state.player.facing = 1;
    const before = boss.hp;
    startAttack(state, 'light');
    for (let frame = 0; frame < 24; frame += 1) {
      state.player.x = GAME_WIDTH - BOSS_WALL_PAD - 60;
      state.player.facing = 1;
      updateGame(state, dt, IDLE);
    }
    expect(before - boss.hp).toBeGreaterThan(0);
  });

  it('barely moves the sovereign at all: 80% of it is shrugged off', () => {
    const { state, boss } = frozenKurokage();
    boss.x = 480;
    const startX = boss.x;
    swingAt(state, boss, 120);
    const push = boss.x - startX;
    expect(push).toBeGreaterThan(0);
    expect(push).toBeLessThanOrEqual(9 * (1 - KUROKAGE_KNOCKBACK_RESIST) + 0.001);
  });

  it('gives him full super-armour while casting the Awakened Form', () => {
    const { state, boss } = frozenKurokage();
    boss.freeze = 0;
    boss.kurokagePhase = 3;
    boss.bossTransition = 0;
    boss.blinkStepCd = 99; // isolate the armour from the blink
    boss.x = 480;
    expect(startKurokageBossAttack(state, boss, 'judgmentSixSeals')).toBe(true);
    const startX = boss.x;
    state.player.hp = state.player.maxHp;
    // Hit him mid-cast: he takes the damage and does not move a pixel.
    state.player.x = boss.x - 120;
    state.player.lane = boss.lane;
    state.player.facing = 1;
    startAttack(state, 'light');
    for (let frame = 0; frame < 20; frame += 1) {
      state.player.x = boss.x - 120;
      state.player.facing = 1;
      state.player.hp = state.player.maxHp;
      updateGame(state, dt, IDLE);
      expect(boss.x).toBe(startX);
    }
  });
});
