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
  ARACHNID_STORY_HP,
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
import { createGameState, KUROKAGE_EXHAUST_DURATION, kurokageSkillPoolFor, spawnEnemy, updateGame } from './simulation';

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

/**
 * The sovereign's problem was never his numbers — it was that he stood still.
 * Measured before the movement pass: in motion in 13% of frames (the six lords sit
 * at 35–56%), one attack every 3.75s, and a 1800 HP bar that a level-6 hunter
 * emptied in 22 seconds of contact — a shorter finale than the walk up to it.
 * These tests pin the behaviour, not the constants: he has to close, keep moving,
 * and outlast every other lord by a wide margin.
 */
describe('the sovereign does not stand still', () => {
  const dt = 1 / 60;
  const kite = (frame: number) => {
    const phase = Math.floor(frame / 120) % 3;
    return { ...(IDLE as object), left: phase === 0, right: phase === 2 } as never;
  };

  const abyssKurokage = () => {
    const state = createGameState('yuki', 'abyss', 'normal', false, 1);
    state.chapter = ABYSS_WAVE_COUNT;
    state.spawnIn = 0;
    updateGame(state, 0.016, IDLE);
    state.bossIntro = null;
    const boss = state.enemies.find((enemy) => enemy.kind === 'boss' && !enemy.calamityEcho);
    if (!boss) throw new Error('the Abyss finale did not spawn');
    return { state, boss };
  };

  it('closes on the hunter faster than any of the six lords below him', () => {
    const { boss } = abyssKurokage();
    const lordSpeeds = Array.from({ length: STORY_CHAPTERS }, (_, index) => {
      const state = createGameState('yuki', 'story', 'normal', false, 1);
      state.chapter = index + 1;
      state.spawnIn = 99;
      spawnEnemy(state, { forceBoss: true });
      return state.enemies.find((enemy) => enemy.kind === 'boss')?.speed ?? 0;
    });
    expect(lordSpeeds.every((speed) => speed > 0)).toBe(true);
    expect(boss.speed).toBeGreaterThan(Math.max(...lordSpeeds));
  });

  it('is in motion between blows instead of planting for the fight', () => {
    const { state, boss } = abyssKurokage();
    let attacks = 0;
    let lastKind: string | undefined;
    let frames = 0;
    let moved = 0;
    let travel = 0;
    let lastX = boss.x;
    let lastLane = boss.lane;
    for (let frame = 0; frame < 60 * 30; frame += 1) {
      updateGame(state, dt, kite(frame));
      if (boss.dead) break;
      const kind = boss.bossAttack?.kind;
      if (kind && kind !== lastKind) attacks += 1;
      lastKind = kind;
      frames += 1;
      const step = Math.abs(boss.x - lastX) + Math.abs(boss.lane - lastLane) * 85;
      travel += step;
      if (step > 0.5) moved += 1;
      lastX = boss.x;
      lastLane = boss.lane;
    }
    expect(attacks).toBeGreaterThanOrEqual(9);          // was 8 in 30s
    expect(moved / frames).toBeGreaterThan(0.2);        // was 0.13
    expect(travel).toBeGreaterThan(500);                // he crosses half the arena
  });

  it('never holds a single cast long enough to read as standing still', () => {
    const cycles = Object.values(KUROKAGE_BOSS_SKILLS).map((skill) => skill.windup + skill.duration);
    const mean = cycles.reduce((sum, value) => sum + value, 0) / cycles.length;
    expect(mean).toBeLessThan(4);
    expect(Math.max(...Object.values(KUROKAGE_BOSS_SKILLS).map((skill) => skill.windup))).toBeLessThanOrEqual(1.3);
  });

  it('outlasts the walk up to him: 3x the Stage-6 anchor', () => {
    expect(KUROKAGE_STORY_HP).toBeGreaterThanOrEqual(ARACHNID_STORY_HP * 3);
  });
});
