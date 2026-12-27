import { describe, expect, it } from 'vitest';
import {
  ATLASES,
  CHARACTERS,
  HANA_BOLT_VFX_ATLAS,
  HERO_SKILL_IDS,
  SKILL_ATLASES,
} from './config';
import {
  basicHit,
  createGameState,
  spawnEnemy,
  startSkill,
  ultimateHit,
  updateGame,
} from './simulation';
import type { InputState } from './types';

const IDLE: InputState = { left: false, right: false, up: false, down: false };

describe('Hana — Sakura Arcanist', () => {
  it('is registered in CHARACTERS, ATLASES, and HERO_SKILL_IDS', () => {
    expect(CHARACTERS.hana.name).toBe('Hana');
    expect(CHARACTERS.hana.className).toBe('Sakura Arcanist');
    expect(CHARACTERS.hana.range).toBe(200); // SB_B10 balance pass (340 -> 200)
    expect(ATLASES.hana.file).toBe('hana-sakura-arcanist-spritesheet-v2.webp');
    expect(HERO_SKILL_IDS.hana).toEqual(['blossomSnare', 'starfallRibbon', 'dreamstepBloom']);
    expect(HANA_BOLT_VFX_ATLAS.file).toBe('hana-basic-petal-bolt.webp');
    expect(SKILL_ATLASES.blossomSnare.file).toBe('hana-skill1-blossom-snare.webp');
    expect(SKILL_ATLASES.starfallRibbon.file).toBe('hana-skill2-starfall-ribbon.webp');
    expect(SKILL_ATLASES.dreamstepBloom.file).toBe('hana-skill3-dreamstep-bloom.webp');
    expect(SKILL_ATLASES.thousandPetalEclipse.file).toBe('hana-skill4-thousand-petal-eclipse.webp');
  });

  it('basic Petal Bolt hits at range and Heavy Aegis Seal clears enemy projectiles', () => {
    const state = createGameState('hana', 'training', 'normal', false, 1);
    state.enemies = [];
    const enemy = spawnEnemy(state);
    enemy.x = state.player.x + 240; // inside the SB_B10 light reach (range 200 + 80)
    enemy.lane = state.player.lane;
    const hpBefore = enemy.hp;
    basicHit(state, 1, 'light');
    expect(enemy.hp).toBeLessThan(hpBefore);
    // Beyond the cut reach (280 light / 330 heavy) the bolt no longer connects.
    enemy.x = state.player.x + 340;
    const hpFar = enemy.hp;
    basicHit(state, 1, 'light');
    expect(enemy.hp).toBe(hpFar);
    expect(state.effects.find((e) => e.kind === 'petalBolt')?.delay).toBe(0);

    state.enemyProjectiles = [
      {
        id: 1,
        x: state.player.x + 90,
        lane: state.player.lane,
        vx: -280,
        damage: 10,
        radius: 10,
        life: 2,
        maxLife: 2,
        style: 'talisman',
        color: '#f87171',
        coreColor: '#fff',
        minionId: 'shrineAcolyte',
      },
    ];
    basicHit(state, 1, 'heavy');
    expect(state.enemyProjectiles?.length ?? 0).toBe(0);
  });

  it('Blossom Snare pulls nearby demons, Starfall Ribbon hits all 3 lanes, Dreamstep Bloom blinks & refills energy', () => {
    const state = createGameState('hana', 'training', 'normal', false, 1);
    state.enemies = [];

    const e0 = spawnEnemy(state);
    e0.x = state.player.x + 260;
    e0.lane = 0;
    e0.hp = 500;
    e0.maxHp = 500;
    const e2 = spawnEnemy(state);
    e2.x = state.player.x + 260;
    e2.lane = 2;
    e2.hp = 500;
    e2.maxHp = 500;

    // Blossom Snare
    expect(startSkill(state, 'blossomSnare')).toBe(true);
    for (let i = 0; i < 10; i++) updateGame(state, 0.025, IDLE);
    expect(e0.slow).toBeGreaterThan(0);

    // Starfall Ribbon clears across all 3 lanes
    state.player.attack = null;
    const hp0 = e0.hp;
    const hp2 = e2.hp;
    expect(startSkill(state, 'starfallRibbon')).toBe(true);
    for (let i = 0; i < 10; i++) updateGame(state, 0.025, IDLE);
    expect(e0.hp).toBeLessThan(hp0);
    expect(e2.hp).toBeLessThan(hp2);
    expect(state.effects.find((e) => e.kind === 'starfallRibbon')?.delay).toBe(0);

    // Dreamstep Bloom blinks forward and grants +14 energy
    state.player.attack = null;
    state.player.energy = 20;
    const startX = state.player.x;
    expect(startSkill(state, 'dreamstepBloom')).toBe(true);
    for (let i = 0; i < 8; i++) updateGame(state, 0.025, IDLE);
    expect(state.player.x).toBeGreaterThan(startX + 100);
    expect(state.player.energy).toBeGreaterThan(20);
  });

  it('Thousand-Petal Eclipse hits board-wide and restores Lantern HP in Lantern Defense', () => {
    const state = createGameState('hana', 'lanternDefense', 'normal', false, 1);
    state.enemies = [];
    state.lanternHp = 180;
    const farEnemy = spawnEnemy(state);
    farEnemy.x = 1100;
    const hpBefore = farEnemy.hp;
    state.player.hp = 50;

    ultimateHit(state);
    expect(farEnemy.hp).toBeLessThan(hpBefore);
    expect(state.player.hp).toBe(62); // Eclipse heal 18 → 12 (rebalance)
    expect(state.lanternHp).toBe(195); // +10 Eclipse heal + +5 Lantern kill bonus
  });
});
