// The sovereign is the last boss in the game, so his numbers are a promise about
// rank: hardest hit in the roster, no phase that cannot answer, a gauntlet that
// ramps. His first pass failed all three — the biggest hit of any boss was 18
// (equal to the average lord's) on the slowest cycle in the game, phase 1 had one
// damaging move, and six of the seven waves sat at the same HP scale.
import { describe, expect, it } from 'vitest';
import {
  ABYSS_WAVE_COUNT,
  ABYSS_WAVES,
  ARACHNID_BOSS_SKILLS,
  ASURA_BOSS_SKILLS,
  DEMON_GOD_BOSS_SKILLS,
  DRAGON_ONI_BOSS_SKILLS,
  KITSUNE_BOSS_SKILLS,
  KUROKAGE_BOSS_SKILLS,
  KUROKAGE_MINI_BOSSES,
  KUROKAGE_STORY_HP,
  SAMURAI_BOSS_SKILLS,
  STORY_CHAPTERS,
} from './config';
import { createGameState, KUROKAGE_EXHAUST_DURATION, kurokageSkillPoolFor, updateGame } from './simulation';

const IDLE = {
  left: false, right: false, up: false, down: false,
  attack: false, skill: false, ult: false,
} as never;

const maxHit = (table: Record<string, { damage: number }>) =>
  Math.max(...Object.values(table).map((skill) => skill.damage));

describe('Kurokage is the hardest boss in the game', () => {
  const others = [
    SAMURAI_BOSS_SKILLS, ASURA_BOSS_SKILLS, DRAGON_ONI_BOSS_SKILLS,
    DEMON_GOD_BOSS_SKILLS, KITSUNE_BOSS_SKILLS, ARACHNID_BOSS_SKILLS,
  ];

  it('owns the biggest single hit', () => {
    const his = maxHit(KUROKAGE_BOSS_SKILLS);
    others.forEach((table) => expect(his).toBeGreaterThanOrEqual(maxHit(table)));
    // Tied with the Oni Lord's one-time shrine shatter is the floor, not the aim.
    expect(his).toBeGreaterThanOrEqual(32);
  });

  it('no longer averages the lowest hit in the roster', () => {
    const mean = (table: Record<string, { damage: number }>) => {
      const values = Object.values(table).map((skill) => skill.damage);
      return values.reduce((sum, value) => sum + value, 0) / values.length;
    };
    const his = mean(KUROKAGE_BOSS_SKILLS);
    const lordAvg = others.map(mean).reduce((sum, value) => sum + value, 0) / others.length;
    expect(his).toBeGreaterThan(lordAvg);
  });

  it('can answer in every phase: each pool holds at least two damaging skills', () => {
    ([1, 2, 3] as const).forEach((phase) => {
      const damaging = kurokageSkillPoolFor(phase)
        .filter((kind) => KUROKAGE_BOSS_SKILLS[kind].damage > 0);
      expect(damaging.length).toBeGreaterThanOrEqual(2);
    });
  });

  it('keeps the counter barrier in the phase-1 rotation at range', () => {
    // The barrier is his only defensive answer, and the pool is a *rotation*:
    // adding a third skill must not quietly retire it.
    expect(kurokageSkillPoolFor(1)).toContain('sovereignsDecree');
  });

  it('shortens the free windows instead of handing over the fight', () => {
    expect(KUROKAGE_EXHAUST_DURATION).toBeLessThanOrEqual(1.5);
  });
});

describe('the gauntlet ramps into him', () => {
  it('climbs its HP scale instead of holding one value across six waves', () => {
    const scales = ABYSS_WAVES.slice(0, STORY_CHAPTERS).map((wave) => wave.hpScale);
    for (let index = 1; index < scales.length; index += 1) {
      expect(scales[index]).toBeGreaterThan(scales[index - 1]);
    }
    expect(ABYSS_WAVES[ABYSS_WAVE_COUNT - 1].hpScale).toBe(1);
  });

  it('makes the last three lord waves visibly heavier than the first three', () => {
    const hpFor = (wave: number) => {
      const state = createGameState('yuki', 'abyss', 'normal', false, 1);
      state.chapter = wave;
      state.spawnIn = 0;
      updateGame(state, 0.016, IDLE);
      state.bossIntro = null;
      return state.enemies.find((enemy) => enemy.kind === 'boss')?.maxHp ?? 0;
    };
    const early = hpFor(1);
    expect(hpFor(4)).toBeGreaterThan(early * 1.3);
    expect(hpFor(5)).toBeGreaterThan(hpFor(4));
    expect(hpFor(6)).toBeGreaterThan(hpFor(5));
    expect(hpFor(ABYSS_WAVE_COUNT)).toBe(KUROKAGE_STORY_HP);
  });

  it('doubles the echoes so the signature mechanic costs something', () => {
    Object.values(KUROKAGE_MINI_BOSSES).forEach((echo) => {
      expect(echo.hp).toBeGreaterThanOrEqual(100);
    });
  });
});
