import { describe, expect, it } from 'vitest';
import { backdropForStage } from './config';
import {
  createGameState,
  damageEnemy,
  dojoClearArena,
  dojoSpawnBoss,
  dojoSpawnCaster,
  dojoSpawnDummy,
  hurtLantern,
  hurtPlayer,
  spawnEnemy,
  updateGame,
} from './simulation';
import type { InputState } from './types';

const IDLE: InputState = { left: false, right: false, up: false, down: false };

describe('New game modes: Boss Rush, Training Dojo, Lantern Defense', () => {
  it('Boss Rush spawns bosses directly with zero mob adds and advances 1→6 to victory', () => {
    const state = createGameState('vexa', 'bossRush', 'normal', false, 1);
    expect(state.mode).toBe('bossRush');
    expect(state.chapter).toBe(1);
    expect(state.banner).toContain('Boss Rush · 1 / 6');

    state.spawnIn = 0;
    updateGame(state, 0.016, IDLE);
    const bosses = state.enemies.filter((e) => e.kind === 'boss');
    const mobs = state.enemies.filter((e) => e.kind !== 'boss');
    expect(bosses.length).toBe(1);
    expect(mobs.length).toBe(0);

    // Clear Boss 1 through Boss 6
    for (let chapter = 1; chapter <= 6; chapter++) {
      expect(state.chapter).toBe(chapter);
      if (!state.bossSpawned) {
        spawnEnemy(state, { forceBoss: true });
      }
      state.bossIntro = null;
      state.player.hp = 50;
      const boss = state.enemies.find((e) => e.kind === 'boss')!;
      expect(boss).toBeDefined();
      damageEnemy(state, boss, boss.hp + 9999, 1);
      // Fast-forward hitStop & boss death cinematic
      state.hitStop = 0;
      if (state.bossDeath) state.bossDeath.timer = state.bossDeath.duration + 0.1;
      updateGame(state, 0.016, IDLE);
      if (chapter < 6) {
        expect(state.over).toBe(false);
        expect(state.chapter).toBe(chapter + 1);
        expect(state.player.hp).toBeGreaterThan(50);
      } else {
        expect(state.over).toBe(true);
        expect(state.victory).toBe(true);
      }
    }
  });

  it('Training Dojo grants infinite HP, energy/cooldown toggles, and sandbox spawners', () => {
    const state = createGameState('lumi', 'training', 'normal', false, 1);
    expect(state.mode).toBe('training');
    expect(state.dojoInfiniteEnergy).toBe(true);

    // Lethal damage respawns instantly without ending the run
    hurtPlayer(state, 99999);
    expect(state.over).toBe(false);
    expect(state.player.hp).toBe(state.player.maxHp);

    dojoClearArena(state);
    expect(state.enemies.length).toBe(0);

    dojoSpawnDummy(state);
    dojoSpawnCaster(state);
    expect(state.enemies.length).toBe(2);
    expect(state.enemies.some((e) => e.minionId === 'shrineAcolyte')).toBe(true);

    dojoSpawnBoss(state);
    expect(state.enemies.some((e) => e.kind === 'boss')).toBe(true);
    expect(state.dojoBossIndex).toBe(1);

    // Infinite energy refill + fast cooldown decay (~3.5x faster across 0.1s)
    state.player.energy = 10;
    state.player.dashCd = 1.0;
    state.dojoFastCooldowns = true;
    for (let i = 0; i < 4; i++) updateGame(state, 0.025, IDLE);
    expect(state.player.energy).toBe(100);
    expect(state.player.dashCd).toBeLessThan(0.7);

    dojoClearArena(state);
    expect(state.enemies.length).toBe(0);
    expect(state.bossSpawned).toBe(false);
  });

  it('Lantern Defense restores +5 HP on kills, chips on hit, and defeats at 0 HP', () => {
    const state = createGameState('theo', 'lanternDefense', 'normal', false, 1);
    expect(state.mode).toBe('lanternDefense');
    expect(backdropForStage(1, 'lanternDefense').file).toBe('lantern-shrine-bg.webp');
    expect(backdropForStage(4, 'lanternDefense').file).toBe('lantern-shrine-bg.webp');
    expect(state.lanternHp).toBe(220);
    expect(state.lanternMaxHp).toBe(220);

    // Damage the lantern
    hurtLantern(state, 40);
    expect(state.lanternHp).toBe(180);
    expect(state.over).toBe(false);

    // Kill an enemy -> +5 HP restored to lantern
    const enemy = spawnEnemy(state);
    damageEnemy(state, enemy, enemy.hp + 9999, 1);
    expect(state.lanternHp).toBe(185);

    // Draining lantern to 0 ends the run as defeat
    hurtLantern(state, 500);
    expect(state.lanternHp).toBe(0);
    expect(state.over).toBe(true);
    expect(state.victory).toBe(false);
  });
});
