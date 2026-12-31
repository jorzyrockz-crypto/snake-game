// The sovereign is the last boss in the game, so his numbers are a promise about
// rank: hardest hit in the roster, no phase that cannot answer, a gauntlet that
// ramps. His first pass failed all three — the biggest hit of any boss was 18
// (equal to the average lord's) on the slowest cycle in the game, phase 1 had one
// damaging move, and six of the seven waves sat at the same HP scale.
import { describe, expect, it, vi } from 'vitest';
import {
  ABYSS_WAVE_COUNT,
  ABYSS_WAVES,
  ARACHNID_BOSS_SKILLS,
  ARACHNID_STORY_HP,
  ASURA_BOSS_SKILLS,
  DEMON_GOD_BOSS_SKILLS,
  DRAGON_ONI_BOSS_SKILLS,
  KITSUNE_BOSS_SKILLS,
  KUROKAGE_BLINK_COOLDOWN,
  KUROKAGE_BLINK_LANDING,
  KUROKAGE_BLINK_RANGE,
  KUROKAGE_BOSS_SKILLS,
  KUROKAGE_MINI_BOSSES,
  KUROKAGE_PHASE_THREE_DAMAGE_TAKEN,
  KUROKAGE_PHASE_THREE_SPEED_MUL,
  KUROKAGE_STALK_SPEED,
  KUROKAGE_STORY_HP,
  SAMURAI_BOSS_SKILLS,
  STORY_CHAPTERS,
} from './config';
import {
  createGameState,
  damageEnemy,
  KUROKAGE_EXHAUST_DURATION,
  kurokageSkillPoolFor,
  spawnEnemy,
  updateGame,
} from './simulation';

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
    // Compared half-over-half rather than wave 1 × k, because the lords do not
    // share a base HP: the Demon God (600) is lighter than the Dragononi (650),
    // so an absolute climb through wave 4 would need a scale of 1.5 there and the
    // spec table would stop being readable.
    const front = hpFor(1) + hpFor(2) + hpFor(3);
    const back = hpFor(STORY_CHAPTERS - 2) + hpFor(STORY_CHAPTERS - 1) + hpFor(STORY_CHAPTERS);
    expect(back).toBeGreaterThan(front * 1.35);
    expect(hpFor(5)).toBeGreaterThan(hpFor(4));
    expect(hpFor(6)).toBeGreaterThan(hpFor(5));
    expect(hpFor(ABYSS_WAVE_COUNT)).toBe(KUROKAGE_STORY_HP);
  });

  it('never recaps a lord lighter than the story it recaps', () => {
    // The failure mode this guards: wave 1 was a 0.55-scale Samurai (330 HP on
    // Normal) against his own 600 in Story, and the only thing that padded that
    // into a "fight" was the hunter whiffing on a point-sized hit box. With the
    // hurt box following the drawn body, the gauntlet's weight has to come from
    // the numbers.
    for (let chapter = 1; chapter <= STORY_CHAPTERS; chapter += 1) {
      const story = createGameState('yuki', 'story', 'normal', false, 1);
      story.chapter = chapter;
      story.spawnIn = 99;
      spawnEnemy(story, { forceBoss: true });
      const storyBoss = story.enemies.find((enemy) => enemy.kind === 'boss')!;
      const abyss = createGameState('yuki', 'abyss', 'normal', false, 1);
      abyss.chapter = chapter;
      abyss.spawnIn = 0;
      updateGame(abyss, 0.016, IDLE);
      const wave = abyss.enemies.find((enemy) => enemy.kind === 'boss' && !enemy.calamityEcho)!;
      expect({ chapter, wave: wave.bossId, atLeastStory: wave.maxHp >= storyBoss.maxHp })
        .toEqual({ chapter, wave: wave.bossId, atLeastStory: true });
    }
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

/**
 * The Awakened Form is the answer to kiting. Phases 1–2 keep the regal 124px/s
 * stalk on purpose — a good kite is a real answer for two thirds of the fight — but
 * at <30% HP he warps in whenever the hunter opens more than KUROKAGE_BLINK_RANGE,
 * so the last third cannot be won by running away.
 */
describe('the Awakened Form does not walk to you', () => {
  const dt = 1 / 60;

  const finale = (phase: 1 | 2 | 3) => {
    const state = createGameState('yuki', 'abyss', 'normal', false, 6);
    state.chapter = ABYSS_WAVE_COUNT;
    state.spawnIn = 0;
    updateGame(state, 0.016, IDLE);
    state.bossIntro = null;
    const boss = state.enemies.find((enemy) => enemy.kind === 'boss' && !enemy.calamityEcho)!;
    boss.kurokagePhase = phase;
    boss.bossTransition = 0;
    boss.bossAttack = undefined;
    boss.blinkStepCd = 0;
    boss.attackCd = 99; // isolate movement from his casts
    boss.kurokageWaveFlags = new Set();
    boss.x = 820;
    state.player.x = 820 - 700;
    state.player.lane = boss.lane;
    return { state, boss };
  };

  it('blink-steps the gap shut when the hunter stays at long range', () => {
    const { state, boss } = finale(3);
    const gapBefore = Math.abs(state.player.x - boss.x);
    const from = boss.x;
    for (let frame = 0; frame < 6; frame += 1) updateGame(state, dt, IDLE);
    const gapAfter = Math.abs(state.player.x - boss.x);
    expect(gapAfter).toBeLessThan(gapBefore - 300);
    expect(gapAfter).toBeLessThanOrEqual(KUROKAGE_BLINK_RANGE);
    // He landed at his threat range, not on top of the hunter.
    expect(Math.abs(gapAfter - KUROKAGE_BLINK_LANDING)).toBeLessThan(60);
    // …and left an afterimage where he was standing.
    expect(boss.blinkStepCd).toBeGreaterThan(0);
    const ghosts = state.blinkGhosts ?? [];
    expect(ghosts.length).toBeGreaterThan(0);
    expect(Math.abs(ghosts[0].x - from)).toBeLessThan(1);
  });

  it('does not blink at all while the sealed form is on the throne (P1/P2)', () => {
    ([1, 2] as const).forEach((phase) => {
      const { state, boss } = finale(phase);
      const startX = boss.x;
      for (let frame = 0; frame < 60; frame += 1) updateGame(state, dt, IDLE);
      expect(state.blinkGhosts ?? []).toHaveLength(0);
      // He still closes — just at the measured 124px/s stalk, not a warp.
      expect(boss.x).toBeLessThan(startX);
      expect(startX - boss.x).toBeLessThanOrEqual(boss.speed + 1);
    });
  });

  it('holds the warp inside its range gate: inside 220px he walks like a lord', () => {
    const { state, boss } = finale(3);
    boss.x = state.player.x + KUROKAGE_BLINK_RANGE - 40; // already in threat range
    const startX = boss.x;
    for (let frame = 0; frame < 30; frame += 1) updateGame(state, dt, IDLE);
    expect(state.blinkGhosts ?? []).toHaveLength(0);
    expect(startX - boss.x).toBeLessThan(KUROKAGE_BLINK_RANGE);
  });

  it('refuses to warp out of a cast: the blink only happens between attacks', () => {
    const { state, boss } = finale(3);
    boss.hp = Math.round(boss.maxHp * 0.9);
    boss.bossAttack = {
      kind: 'calamityConvergence', time: 0, duration: 4.4, windup: 1.2,
      facing: 1, targetX: state.player.x, targetLane: state.player.lane,
      startX: boss.x, startLane: boss.lane, hit: false, pulse: 0, step: 0, airHeight: 0,
    };
    boss.bossUltimateUsed = true;
    for (let frame = 0; frame < 30; frame += 1) updateGame(state, dt, IDLE);
    expect(state.blinkGhosts ?? []).toHaveLength(0);
  });
});

/**
 * The Awakened Form's two body changes on top of the blink: he closes the gap on
 * foot faster than the sealed form, and his ō-yoroi shrugs off a tenth of every
 * hit — except through the exhausted kneel, which is the phase's whole reward.
 */
describe('the Awakened Form is faster and harder to hurt', () => {
  const dt = 1 / 60;

  const awakened = (phase: 1 | 2 | 3) => {
    const state = createGameState('yuki', 'abyss', 'normal', false, 6);
    state.chapter = ABYSS_WAVE_COUNT;
    state.spawnIn = 0;
    updateGame(state, 0.016, IDLE);
    state.bossIntro = null;
    const boss = state.enemies.find((enemy) => enemy.kind === 'boss' && !enemy.calamityEcho)!;
    boss.kurokagePhase = phase;
    boss.bossTransition = 0;
    boss.bossAttack = undefined;
    boss.blinkStepCd = 0;
    boss.attackCd = 99; // isolate footwork from his casts
    boss.kurokageWaveFlags = new Set();
    boss.x = 820;
    state.player.x = 820 - 180; // inside the warp gate: he has to walk
    state.player.lane = boss.lane;
    return { state, boss };
  };

  it('strides a third faster once the seventh seal breaks', () => {
    const sealed = awakened(2);
    const opened = awakened(3);
    // Measured from 400px out with the warp held on cooldown: he stops to attack
    // around 175px, so a shorter runway measures the stop rather than the stride —
    // and both fighters are parked inside the arena, since an out-of-bounds `x`
    // would spend the first frame being clamped instead of walking.
    for (const run of [sealed, opened]) {
      run.state.player.x = 500;
      run.boss.x = 900;
      run.boss.blinkStepCd = 999;
    }
    const fromSealed = sealed.boss.x;
    const fromOpened = opened.boss.x;
    for (let frame = 0; frame < 30; frame += 1) {
      updateGame(sealed.state, dt, IDLE);
      updateGame(opened.state, dt, IDLE);
    }
    const sealedStep = fromSealed - sealed.boss.x;
    const openedStep = fromOpened - opened.boss.x;
    expect(opened.boss.speed).toBe(Math.round(KUROKAGE_STALK_SPEED * KUROKAGE_PHASE_THREE_SPEED_MUL));
    expect(sealed.boss.speed).toBe(KUROKAGE_STALK_SPEED);
    expect(sealedStep).toBeGreaterThan(0); // both close the gap…
    expect(openedStep / sealedStep).toBeCloseTo(KUROKAGE_PHASE_THREE_SPEED_MUL, 1);
  });

  it('pressure-tests the warp on the 1.7s cadence, not the old 2.2s one', () => {
    // The cadence, not the 45px-wide stride band, is what actually presses a kiting
    // hunter. A warp teleports him hundreds of pixels in a single frame, so it is
    // counted directly: re-open the gap every time he closes it and check he cannot
    // warp again until the cooldown has run out.
    expect(KUROKAGE_BLINK_COOLDOWN).toBe(1.7);
    const { state, boss } = awakened(3);
    let warps = 0;
    let previousX = boss.x;
    const step = (seconds: number) => {
      for (let frame = 0; frame < Math.round(seconds / dt); frame += 1) {
        updateGame(state, dt, IDLE);
        if (Math.abs(boss.x - previousX) > 100) warps += 1;
        previousX = boss.x;
      }
    };
    boss.x = state.player.x + 600;
    step(3 * dt);
    expect(warps).toBe(1); // first warp fired

    // Re-open the gap immediately, then hold it through the cooldown.
    boss.x = 300;
    state.player.x = 900;
    previousX = boss.x;
    step(KUROKAGE_BLINK_COOLDOWN - 0.35);
    expect(warps).toBe(1); // walked, did not warp
    expect(boss.x).toBeLessThan(600);

    // Past the cadence, the next warp fires and lands at his threat range.
    step(0.6);
    expect(warps).toBe(2);
    expect(Math.abs(state.player.x - boss.x - KUROKAGE_BLINK_LANDING)).toBeLessThan(25);
  });

  it('takes exactly a tenth less damage than the sealed form', () => {
    const sealed = awakened(2);
    const opened = awakened(3);
    const sealedHp = sealed.boss.hp;
    const openedHp = opened.boss.hp;
    // Yuki's Frostbite crit (18%) is irrelevant to the phase math — pin it off.
    const noCrit = vi.spyOn(Math, 'random').mockReturnValue(0.99);
    try {
      damageEnemy(sealed.state, sealed.boss, 100);
      damageEnemy(opened.state, opened.boss, 100);
    } finally {
      noCrit.mockRestore();
    }
    const sealedLoss = sealedHp - sealed.boss.hp;
    const openedLoss = openedHp - opened.boss.hp;
    expect(sealedLoss).toBe(100);
    expect(openedLoss).toBeCloseTo(100 * KUROKAGE_PHASE_THREE_DAMAGE_TAKEN, 5);
  });

  it('keeps the exhausted kneel unarmoured, so the punish window still pays', () => {
    const { state, boss } = awakened(3);
    boss.exhaustTimer = KUROKAGE_EXHAUST_DURATION;
    const hp = boss.hp;
    const noCrit = vi.spyOn(Math, 'random').mockReturnValue(0.99);
    try {
      damageEnemy(state, boss, 100);
    } finally {
      noCrit.mockRestore();
    }
    expect(hp - boss.hp).toBe(100);
  });
});
