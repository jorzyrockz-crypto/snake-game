import { describe, expect, it } from 'vitest';
import {
  ARACHNID_BOSS_ATLASES,
  ARACHNID_BOSS_SIZE,
  ARACHNID_BOSS_SKILLS,
  ARACHNID_STORY_HP,
  BACKGROUNDS,
  BOSS_ATLASES,
  STAGE_DEFINITIONS,
  bossForStage,
} from './config';
import {
  basicHit,
  bossTriggerForState,
  createGameState,
  damageEnemy,
  isArachnidSubmerged,
  spawnEnemy,
  startArachnidBossAttack,
  updateGame,
} from './simulation';
import type { EnemyStateData, GameState, InputState } from './types';

const idleInput: InputState = { left: false, right: false, up: false, down: false };

function step(state: GameState, seconds: number): void {
  const frames = Math.ceil(seconds / (1 / 60));
  for (let i = 0; i < frames; i += 1) updateGame(state, 1 / 60, idleInput);
}

function setup(): GameState {
  const state = createGameState('yuki', 'story');
  state.spawnIn = 999;
  state.enemies = [];
  state.bossHazards = [];
  state.player.x = 300;
  state.player.lane = 1;
  state.player.facing = 1;
  state.player.hp = 1000;
  state.player.maxHp = 1000;
  state.player.inv = 0;
  state.player.attack = null;
  state.player.jump = 0;
  state.player.jumpVy = 0;
  state.player.webSnareTimer = 0;
  return state;
}

function addArachnid(state: GameState): EnemyStateData {
  state.chapter = 6;
  state.kills = bossTriggerForState(state);
  const boss = spawnEnemy(state);
  Object.assign(boss, {
    x: 620,
    lane: 1,
    speed: 0,
    attackCd: 999,
    state: 'chase',
    timer: 0,
    hp: boss.maxHp,
  });
  state.spawnIn = 999;
  return boss;
}

describe('Arachnid boss registration (Stage 6)', () => {
  it('takes over Stage 6 with her webbed cavern backdrop, 4x4 atlas contract, and calibrated 900 HP anchor', () => {
    expect(bossForStage(6)).toBe('arachnid');
    const stage = STAGE_DEFINITIONS[5];
    expect(stage).toMatchObject({
      stage: 6,
      name: 'Subterranean Webbed Cavern',
      backdrop: 'webbedCavern',
      boss: 'arachnid',
      bossTitle: 'Arachnid, Queen of the Webbed Abyss',
    });
    expect(stage.artFallback).toBeUndefined();
    expect(BACKGROUNDS.webbedCavern).toMatchObject({
      file: 'boss-6-webbed-cavern-backdrop.webp',
      width: 2688,
      height: 1512,
    });
    expect(BOSS_ATLASES.arachnid).toMatchObject({
      asset: 'boss6Arachnid',
      file: 'boss-6-arachnid-atlas.webp',
      width: 2048,
      height: 2048,
      columns: 4,
      rows: 4,
      cellSize: 512,
      rowMap: { idle: 0, run: 1, attack: 2, special: 3 },
    });
    expect(ARACHNID_STORY_HP).toBe(900);
    expect(ARACHNID_BOSS_SIZE).toBeGreaterThanOrEqual(335);
    expect(ARACHNID_BOSS_SKILLS.skitteringRush).toMatchObject({ phase: 1, windup: 0.55, duration: 1.6, damage: 22 });
    expect(ARACHNID_BOSS_SKILLS.crossCleave).toMatchObject({ phase: 1, windup: 0.65, duration: 1.9, damage: 14 });
    expect(ARACHNID_BOSS_SKILLS.venomCrystalStomp).toMatchObject({ phase: 1, windup: 0.8, duration: 2.2, damage: 30 });
    expect(ARACHNID_BOSS_SKILLS.shadowSilkSnare).toMatchObject({ phase: 2, windup: 0.6, duration: 2.4, damage: 16 });
    expect(ARACHNID_BOSS_SKILLS.subterraneanAmbush).toMatchObject({ phase: 2, windup: 0.7, duration: 2.6, damage: 16 });
    expect(ARACHNID_BOSS_SKILLS.abyssalBroodCataclysm).toMatchObject({ phase: 2, windup: 1.9, duration: 3.4, damage: 18 });
    expect(Object.keys(ARACHNID_BOSS_ATLASES)).toHaveLength(6);
    Object.values(ARACHNID_BOSS_ATLASES).forEach((atlas) => {
      expect(atlas).toMatchObject({
        width: 2048,
        height: 2048,
        columns: 4,
        rows: 4,
        cellSize: 512,
      });
    });
  });

  it('spawns tuned at 900 HP in Story Stage 6', () => {
    const state = setup();
    state.chapter = 6;
    state.kills = bossTriggerForState(state);
    const boss = spawnEnemy(state);
    expect(boss.bossId).toBe('arachnid');
    expect(boss.maxHp).toBe(ARACHNID_STORY_HP);
    expect(boss.bossPhase).toBe(1);
    expect(boss.speed).toBe(74);
  });

  it('gates phase-2 skills until Venomous Brood Awakening', () => {
    const state = setup();
    const boss = addArachnid(state);
    expect(startArachnidBossAttack(state, boss, 'shadowSilkSnare')).toBe(false);
    expect(startArachnidBossAttack(state, boss, 'subterraneanAmbush')).toBe(false);
    expect(startArachnidBossAttack(state, boss, 'abyssalBroodCataclysm')).toBe(false);
    expect(startArachnidBossAttack(state, boss, 'skitteringRush')).toBe(true);
  });

  it('awakens at 50% HP and unlocks phase-2 skills', () => {
    const state = setup();
    const boss = addArachnid(state);
    boss.hp = 350;
    damageEnemy(state, boss, 10, -1, false, 0);
    expect(boss.bossPhase).toBe(2);
    expect(state.banner).toBe('Venomous Brood Awakening');
    expect(startArachnidBossAttack(state, boss, 'crossCleave')).toBe(false);
    step(state, 1.6);
    expect(startArachnidBossAttack(state, boss, 'shadowSilkSnare')).toBe(true);
  });
});

describe('Arachnid Phase 1 — Queen of the Webbed Abyss', () => {
  it('Skittering Scythe Rush surges across the floor and hits with a rush/uppercut', () => {
    const state = setup();
    const boss = addArachnid(state);
    state.player.x = 460;
    expect(startArachnidBossAttack(state, boss, 'skitteringRush')).toBe(true);
    step(state, 0.55 + 0.8);
    expect(boss.x).toBeLessThan(500);
    expect(state.player.hp).toBeLessThan(1000);
  });

  it('Skittering Scythe Rush can be parried by a timed heavy strike', () => {
    const state = setup();
    const boss = addArachnid(state);
    boss.x = 520;
    state.player.x = 320;
    state.player.facing = 1;
    expect(startArachnidBossAttack(state, boss, 'skitteringRush')).toBe(true);
    step(state, 0.55 + 0.12);
    state.player.attack = { time: 0.2, duration: 0.5, hitAt: 0.12, combo: 0, hit: true, kind: 'heavy' };
    step(state, 0.15);
    expect(boss.bossAttack).toBeUndefined();
    expect(boss.state).toBe('recover');
    expect(state.player.hp).toBe(1000);
  });

  it('Crimson-Violet Cross Cleave sends intersecting crescent waves forward', () => {
    const state = setup();
    const boss = addArachnid(state);
    expect(startArachnidBossAttack(state, boss, 'crossCleave')).toBe(true);
    step(state, 0.65 + 0.15);
    const waves = state.bossHazards.filter((hazard) => hazard.kind === 'crimsonCrossWave');
    expect(waves.length).toBeGreaterThanOrEqual(3);
    const startX = waves[0].x;
    step(state, 0.35);
    expect(waves[0].x).toBeLessThan(startX);
  });

  it('Venom-Crystal Stomp erupts radial crystals that can be jumped', () => {
    const grounded = setup();
    const bossA = addArachnid(grounded);
    grounded.player.x = bossA.x - 115;
    expect(startArachnidBossAttack(grounded, bossA, 'venomCrystalStomp')).toBe(true);
    step(grounded, 0.8 + 0.5);
    expect(grounded.bossHazards.some((h) => h.kind === 'venomCrystal')).toBe(true);
    expect(grounded.player.hp).toBeLessThan(1000);

    const leaping = setup();
    const bossB = addArachnid(leaping);
    leaping.player.x = bossB.x - 115;
    expect(startArachnidBossAttack(leaping, bossB, 'venomCrystalStomp')).toBe(true);
    step(leaping, 0.8 + 0.05);
    leaping.player.jump = 75;
    leaping.player.jumpVy = 320;
    step(leaping, 0.45);
    expect(leaping.player.hp).toBe(1000);
  });
});

describe('Arachnid Phase 2 — Venomous Brood Awakening', () => {
  it('Shadow-Silk Snare drops 3 floor webs (8 bite dmg each) that slow, trigger a lunge, and can be cut by attacking', () => {
    const state = setup();
    const boss = addArachnid(state);
    boss.bossPhase = 2;
    expect(startArachnidBossAttack(state, boss, 'shadowSilkSnare')).toBe(true);
    step(state, 0.6 + 0.6);
    const webs = state.bossHazards.filter((h) => h.kind === 'shadowWeb');
    expect(webs).toHaveLength(3);
    expect(webs.every((h) => h.damage === 8)).toBe(true);
    expect(state.player.hp).toBeLessThan(1000);
    expect(state.player.webSnareTimer ?? 0).toBeGreaterThan(0);

    // Attacking slices nearby webs and clears the snare.
    state.player.x = webs[0].x - 30;
    state.player.lane = webs[0].lane;
    state.player.facing = 1;
    basicHit(state, 0, 'light');
    expect(state.bossHazards.filter((h) => h.kind === 'shadowWeb').length).toBeLessThan(webs.length);
    expect(state.player.webSnareTimer).toBe(0);
  });

  it('Subterranean Ambush hides Arachnid, drops two staggered 16-dmg rings, and slams back onto the player', () => {
    const state = setup();
    const boss = addArachnid(state);
    boss.bossPhase = 2;
    expect(startArachnidBossAttack(state, boss, 'subterraneanAmbush')).toBe(true);
    step(state, 0.7 + 0.25);
    expect(isArachnidSubmerged(boss)).toBe(true);
    const hpBefore = boss.hp;
    damageEnemy(state, boss, 100, 1, false, 0);
    expect(boss.hp).toBe(hpBefore); // untargetable beneath the ruins
    const rings = state.bossHazards.filter((h) => h.kind === 'ambushRing');
    expect(rings.length).toBeGreaterThanOrEqual(1);
    expect(rings.every((h) => h.damage === 16)).toBe(true);

    step(state, 1.35);
    expect(isArachnidSubmerged(boss)).toBe(false);
    expect(state.player.hp).toBeLessThan(1000);
    expect(Math.abs(boss.x - state.player.x)).toBeLessThan(60);
  });

  it('Abyssal Brood Cataclysm glows the center SAFE zone, cascades outer crystals inward, then fires the X-cleave — once', () => {
    const state = setup();
    const boss = addArachnid(state);
    boss.bossPhase = 2;
    boss.hp = 160;
    expect(startArachnidBossAttack(state, boss, 'abyssalBroodCataclysm')).toBe(true);
    const safeZone = state.bossHazards.find((h) => h.kind === 'safeZone');
    expect(safeZone).toBeDefined();
    expect(safeZone?.x).toBe(480);

    step(state, 1.9 + 0.2);
    const crystals = state.bossHazards.filter((h) => h.kind === 'venomCrystal');
    expect(crystals.length).toBeGreaterThan(0);
    // Center safe zone stays crystal-free while the outer edges erupt.
    expect(crystals.every((h) => Math.abs(h.x - 480) > (safeZone?.radius ?? 0))).toBe(true);

    step(state, 0.95);
    const cleave = state.bossHazards.find((h) => h.kind === 'cataclysmX');
    expect(cleave).toBeDefined();
    expect(cleave?.damage).toBe(18);
    expect(state.player.hp).toBeLessThan(1000);

    boss.bossAttack = undefined;
    expect(startArachnidBossAttack(state, boss, 'abyssalBroodCataclysm')).toBe(false);
  });
});
