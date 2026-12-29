import { describe, expect, it } from 'vitest';
import {
  ARACHNID_BOSS_SIZE,
  ASURA_BOSS_SIZE,
  KUROKAGE_BOSS_SIZE,
  BOSS_MINION_ROSTER,
  DEMON_GOD_BOSS_SIZE,
  DRAGON_ONI_BOSS_SIZE,
  KITSUNE_BOSS_SIZE,
  MINION_ATLASES,
  MINION_CONFIGS,
  MINION_VFX_ATLASES,
  RANGED_MINION_SPECS,
  SAMURAI_BOSS_SIZE,
  bossForStage,
  pickMinionForStage,
} from './config';
import { advanceStage, createGameState, killEnemy, restartStage, spawnEnemy, updateGame } from './simulation';
import type { BossId, MinionId } from './types';

const BOSS_SIZE_MAP: Record<Exclude<BossId, 'overlord'>, number> = {
  samurai: SAMURAI_BOSS_SIZE,
  inferno: ASURA_BOSS_SIZE,
  dragononi: DRAGON_ONI_BOSS_SIZE,
  demongod: DEMON_GOD_BOSS_SIZE,
  kitsune: KITSUNE_BOSS_SIZE,
  arachnid: ARACHNID_BOSS_SIZE,
  kurokage: KUROKAGE_BOSS_SIZE,
};

const NO_INPUT = { left: false, right: false, up: false, down: false };

describe('Boss-clan minion wiring (Sets 1–3)', () => {
  it('defines 18 unique minion character atlases and 18 unique VFX atlases (2048x2048 4x4)', () => {
    const minionIds = Object.keys(MINION_CONFIGS) as MinionId[];
    expect(minionIds).toHaveLength(18);
    expect(Object.keys(MINION_ATLASES)).toHaveLength(18);
    expect(Object.keys(MINION_VFX_ATLASES)).toHaveLength(18);

    const uniqueFiles = new Set<string>();
    const uniqueAssets = new Set<string>();
    for (const id of minionIds) {
      const charAtlas = MINION_ATLASES[id];
      const vfxAtlas = MINION_VFX_ATLASES[id];
      expect(charAtlas.width).toBe(2048);
      expect(charAtlas.height).toBe(2048);
      expect(charAtlas.columns).toBe(4);
      expect(charAtlas.rows).toBe(4);
      expect(charAtlas.cellSize).toBe(512);
      expect(charAtlas.file).toMatch(/^minion[23]?-[1-6]-.+-atlas\.webp$/);

      expect(vfxAtlas.width).toBe(2048);
      expect(vfxAtlas.height).toBe(2048);
      expect(vfxAtlas.columns).toBe(4);
      expect(vfxAtlas.rows).toBe(4);
      expect(vfxAtlas.cellSize).toBe(512);
      expect(vfxAtlas.file).toMatch(/^minion[23]?-[1-6]-.+-vfx-atlas\.webp$/);

      uniqueFiles.add(charAtlas.file);
      uniqueFiles.add(vfxAtlas.file);
      uniqueAssets.add(charAtlas.asset);
      uniqueAssets.add(vfxAtlas.asset);
    }
    expect(uniqueFiles.size).toBe(36);
    expect(uniqueAssets.size).toBe(36);
  });

  it('enforces the 45%–55% boss height scale lock across all 18 minions', () => {
    for (const cfg of Object.values(MINION_CONFIGS)) {
      const bossHeight = BOSS_SIZE_MAP[cfg.bossId];
      const ratio = cfg.size / bossHeight;
      expect(ratio).toBeGreaterThanOrEqual(0.45);
      expect(ratio).toBeLessThanOrEqual(0.55);
    }
  });

  it('maps every stage 1–6 strictly to its own boss clan 3-tier roster', () => {
    for (let stage = 1; stage <= 6; stage += 1) {
      const bossId = bossForStage(stage) as Exclude<BossId, 'overlord'>;
      const roster = BOSS_MINION_ROSTER[bossId];
      expect(new Set([roster.scout, roster.striker, roster.elite]).size).toBe(3);

      expect(pickMinionForStage(stage, 'armored')).toBe(roster.elite);
      expect(pickMinionForStage(stage, 'inferno')).toBe(roster.elite);
      expect(pickMinionForStage(stage, 'boss')).toBeUndefined();
      for (const sample of [0.1, 0.4, 0.7, 0.95]) {
        const picked = pickMinionForStage(stage, 'demon', () => sample);
        expect(picked).toBeDefined();
        expect(MINION_CONFIGS[picked!].bossId).toBe(bossId);
      }
      for (const sample of [0.2, 0.8]) {
        const picked = pickMinionForStage(stage, 'fast', () => sample);
        expect(picked).toBeDefined();
        expect(MINION_CONFIGS[picked!].bossId).toBe(bossId);
      }
    }
  });

  it('assigns minionId on spawn, triggers defeat VFX bursts, and clears bursts on transitions', () => {
    const state = createGameState('yuki', 'story');
    state.chapter = 3; // Dragon-Oni
    const enemy = spawnEnemy(state);
    expect(enemy.kind).not.toBe('boss');
    expect(enemy.minionId).toBeDefined();
    expect(MINION_CONFIGS[enemy.minionId!].bossId).toBe('dragononi');

    killEnemy(state, enemy);
    expect(state.minionVfxBursts).toHaveLength(1);
    expect(state.minionVfxBursts![0].row).toBe(3);
    expect(state.minionVfxBursts![0].minionId).toBe(enemy.minionId);

    for (let i = 0; i < 20; i += 1) {
      updateGame(state, 0.033, NO_INPUT);
    }
    expect(state.minionVfxBursts).toHaveLength(0);

    const nextEnemy = spawnEnemy(state);
    killEnemy(state, nextEnemy);
    expect(state.minionVfxBursts!.length).toBeGreaterThan(0);
    restartStage(state);
    expect(state.minionVfxBursts).toHaveLength(0);

    state.stageCleared = true;
    const leftover = spawnEnemy(state);
    killEnemy(state, leftover);
    advanceStage(state);
    expect(state.minionVfxBursts).toHaveLength(0);
  });

  it('gives each boss clan one ranged caster minion that fires dodgeable projectiles', () => {
    const casters = Object.keys(RANGED_MINION_SPECS);
    expect(casters).toHaveLength(6);

    const state = createGameState('yuki', 'story', 'normal', false, 1);
    const enemy = spawnEnemy(state);
    enemy.minionId = 'shrineAcolyte';
    enemy.x = state.player.x + 260;
    enemy.lane = state.player.lane;
    enemy.state = 'chase';
    enemy.attackCd = 0;

    // Caster winds up from range (well outside 54px melee) and launches a projectile
    for (let i = 0; i < 30; i += 1) {
      updateGame(state, 0.03, NO_INPUT);
      if ((state.enemyProjectiles?.length ?? 0) > 0) break;
    }
    expect(state.enemyProjectiles?.length).toBeGreaterThan(0);
    const proj = state.enemyProjectiles![0];
    expect(proj.vx).toBeLessThan(0);

    // Jumping over the projectile cleanly avoids damage
    const hpBeforeJump = state.player.hp;
    proj.x = state.player.x;
    proj.lane = state.player.lane;
    state.player.jump = 70;
    updateGame(state, 0.016, NO_INPUT);
    expect(state.player.hp).toBe(hpBeforeJump);

    // Dash i-frames cleanly pass through without taking damage
    proj.x = state.player.x;
    state.player.jump = 0;
    state.player.inv = 0.25;
    updateGame(state, 0.016, NO_INPUT);
    expect(state.player.hp).toBe(hpBeforeJump);

    // Standing unshielded takes damage and consumes the projectile
    proj.x = state.player.x;
    state.player.inv = 0;
    updateGame(state, 0.016, NO_INPUT);
    expect(state.player.hp).toBeLessThan(hpBeforeJump);
  });
});
