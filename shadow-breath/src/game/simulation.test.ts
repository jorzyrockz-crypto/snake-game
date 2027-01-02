import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ASURA_BOSS_ATLASES,
  ASURA_BOSS_SIZE,
  ASURA_BOSS_SKILLS,
  ASURA_STORY_HP,
  DRAGON_ONI_BOSS_ATLASES,
  DRAGON_ONI_BOSS_SKILLS,
  KITSUNE_BOSS_SKILLS,
  DEMON_GOD_BOSS_ATLASES,
  GAME_WIDTH,
  DEMON_GOD_BOSS_SKILLS,
  DEMON_GOD_STORY_HP,
  DRAGON_ONI_STORY_HP,
  ATLASES,
  BACKGROUNDS,
  BOSS_ATLASES,
  DEMON_ATLASES,
  ENEMIES,
  GLACIAL_NOVA,
  HERO_RENDER_SIZE,
  REN_SKILLS,
  SAMURAI_BOSS_ATLASES,
  SAMURAI_BOSS_SKILLS,
  SAMURAI_BOSS_SIZE,
  SKILL_ATLASES,
  SKILL_DEFINITIONS,
  SOLAR_INFERNO,
  STAGE_DEFINITIONS,
  STORY_CHAPTERS,
  STAGE_1_TUNING,
  YUKI_SKILL_ATLASES,
  YUKI_SKILLS,
  YUKI_FROSTBITE,
  backdropForStage,
  bossForStage,
  demonPoolForStage,
  goalFor,
  stageRewardScale,
} from './config';
import { validateAtlas } from './assets';
import {
  advanceStage,
  bossTriggerForState,
  burst,
  createGameState,
  damageEnemy,
  hurtPlayer,
  killEnemy,
  basicHit,
  applyChill,
  chillStacksOf,
  chillSpeedMultiplier,
  restartStage,
  spawnEnemy,
  startAttack,
  startDash,
  startJump,
  startSkill,
  startUltimate,
  skillCooldown,
  startAsuraBossAttack,
  startDemonGodBossAttack,
  startDragonOniBossAttack,
  startSamuraiBossAttack,
  updateGame,
} from './simulation';
import { EQUIP_CATALOG } from './equipment';
import type { EnemyStateData, GameState, InputState } from './types';

const idleInput: InputState = { left: false, right: false, up: false, down: false };

function step(state: GameState, seconds: number): void {
  const frames = Math.ceil(seconds / (1 / 60));
  for (let i = 0; i < frames; i += 1) updateGame(state, 1 / 60, idleInput);
}

function setup(char: 'yuki' | 'ren' = 'yuki', mode: 'story' | 'survival' = 'story'): GameState {
  const state = createGameState(char, mode);
  state.spawnIn = 999;
  state.enemies = [];
  // Bonded pets resonate on the ultimate and grant energy on their own; these
  // tests measure the ultimate, so the pet stays out of the arena.
  state.pet = null;
  return state;
}

function addEnemy(state: GameState, hp = 100, x = 360, lane = 1): EnemyStateData {
  const enemy = spawnEnemy(state);
  Object.assign(enemy, {
    kind: 'demon',
    x,
    lane,
    hp,
    maxHp: hp,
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
  // `spawnEnemy` already pushed the demon into `state.enemies`.
  state.player.x = 300;
  state.player.lane = 1;
  state.player.facing = 1;
  state.player.attack = null;
  state.player.queued = false;
  state.player.inv = 0;
  state.player.jump = 0;
  state.player.jumpVy = 0;
  return enemy;
}

function addSamurai(state: GameState): EnemyStateData {
  state.chapter = 1;
  state.kills = bossTriggerForState(state);
  const boss = spawnEnemy(state);
  Object.assign(boss, {
    x: 650,
    lane: 1,
    speed: 0,
    attackCd: 999,
    state: 'chase',
    timer: 0,
    hp: boss.maxHp,
  });
  state.spawnIn = 999;
  state.player.x = 300;
  state.player.lane = 1;
  state.player.hp = 1000;
  state.player.maxHp = 1000;
  state.player.inv = 0;
  state.player.attack = null;
  state.player.jump = 0;
  state.player.jumpVy = 0;
  return boss;
}

describe('verified sprite metadata', () => {
  it('uses the inspected atlas dimensions and four animation rows', () => {
    // Yuki's v3 sheet grew two cast rows (Glacial Spire / Blizzard Tempest)
    // beyond the shared four — 2048x3072, still rowMap idle/run/attack/special.
    expect(ATLASES.yuki).toMatchObject({ width: 2048, height: 3072, cellSize: 512, columns: 4, rows: 6 });
    expect(ATLASES.ren).toMatchObject({ width: 2048, height: 2048, cellSize: 512, columns: 4, rows: 4 });
    expect(ATLASES.zeko).toMatchObject({
      file: 'zeko-thunder-spark-spritesheet-v3.webp',
      width: 2048, height: 2048, cellSize: 512, columns: 4, rows: 4,
    });
    expect(ATLASES.yuki.rowMap).toEqual({ idle: 0, run: 1, attack: 2, special: 3 });
    expect(ATLASES.ren.rowMap).toEqual({ idle: 0, run: 1, attack: 2, special: 3 });
    expect(ATLASES.zeko.rowMap).toEqual({ idle: 0, run: 1, attack: 2, special: 3 });
    expect(ATLASES.lumi).toMatchObject({
      file: 'lumi-spirit-weaver-spritesheet-v2.webp',
      width: 2048, height: 2048, cellSize: 512, columns: 4, rows: 4,
    });
    expect(ATLASES.lumi.rowMap).toEqual({ idle: 0, run: 1, attack: 2, special: 3 });
    expect(validateAtlas({ width: 2048, height: 2048 }, { width: 2048, height: 2048 })).toEqual([]);
    expect(validateAtlas({ width: 1024, height: 1024 }, { width: 2048, height: 2048 })).toHaveLength(2);
  });

  it('maps all six verified demon sheets to their enemy archetypes', () => {
    expect(Object.values(DEMON_ATLASES)).toHaveLength(6);
    Object.values(DEMON_ATLASES).forEach((atlas) => {
      expect(atlas).toMatchObject({ width: 2048, height: 2048, cellSize: 512, columns: 4, rows: 4 });
      expect(atlas.rowMap).toEqual({ idle: 0, run: 1, attack: 2, special: 3 });
    });
    expect(ENEMIES.demon.atlas).toBe('forestDemon');
    expect(ENEMIES.fast.atlas).toBe('forestDemon');
    expect(ENEMIES.armored.atlas).toBe('crimsonElite');
    expect(ENEMIES.winged.atlas).toBe('purpleWinged');
    expect(ENEMIES.reaper.atlas).toBe('tealReaper');
    expect(ENEMIES.inferno.atlas).toBe('fireArmored');
    expect(ENEMIES.boss.atlas).toBe('overlord');
  });

  it('maps six story stages plus the Kurokage finale to backdrops and boss atlases', () => {
    expect(STORY_CHAPTERS).toBe(6);
    // 6 story stages + 1 Kurokage finale (Stage 7 / Abyss Mode)
    expect(STAGE_DEFINITIONS).toHaveLength(7);
    expect(STAGE_DEFINITIONS[6].boss).toBe('kurokage');
    expect(Object.keys(BACKGROUNDS)).toHaveLength(8);
    expect(BOSS_ATLASES.samurai).toMatchObject({
      file: 'boss-1-samurai-atlas.webp', width: 2048, height: 2048, cellSize: 512,
    });
    expect(BOSS_ATLASES.inferno).toMatchObject({
      file: 'boss-2-asura-atlas.webp', width: 2048, height: 2048, cellSize: 512,
    });
    expect(backdropForStage(1).file).toBe('boss-1-shrine-backdrop.webp');
    expect(backdropForStage(2).file).toBe('boss-2-inferno-backdrop.webp');
    expect(backdropForStage(3).file).toBe('boss-3-dragon-peak-backdrop.webp');
    expect(backdropForStage(4).file).toBe('boss-4-blood-citadel-backdrop.webp');
    expect(backdropForStage(5).file).toBe('boss-5-kitsune-shrine-backdrop.webp');
    expect(backdropForStage(6).file).toBe('boss-6-webbed-cavern-backdrop.webp');
    expect(bossForStage(4)).toBe('demongod');
    expect(bossForStage(5)).toBe('kitsune');
    expect(bossForStage(1)).toBe('samurai');
    expect(bossForStage(2)).toBe('inferno');
    expect(bossForStage(6)).toBe('arachnid');
    Object.values(BOSS_ATLASES).forEach((atlas) => {
      expect(atlas).toMatchObject({ columns: 4, rows: 4, cellSize: 512 });
      expect(atlas.rowMap).toEqual({ idle: 0, run: 1, attack: 2, special: 3 });
    });
  });
});

describe('stage-based demon roster', () => {
  it('unlocks and spawns the new demon sheets cumulatively', () => {
    expect(demonPoolForStage(1)).toEqual(['demon', 'fast']);
    expect(demonPoolForStage(3)).toEqual(['demon', 'fast', 'armored']);
    expect(demonPoolForStage(4)).toContain('winged');
    expect(demonPoolForStage(5)).toContain('reaper');
    expect(demonPoolForStage(6)).toContain('inferno');

    const random = vi.spyOn(Math, 'random').mockReturnValue(0.99);
    try {
      for (const [stage, kind] of [[4, 'winged'], [5, 'reaper'], [6, 'inferno']] as const) {
        const state = setup();
        state.chapter = stage;
        state.bossSpawned = true;
        expect(spawnEnemy(state).kind).toBe(kind);
      }
    } finally {
      random.mockRestore();
    }
  });
});

describe('stage boss encounters', () => {
  it('selects the boss variant for every stage and waits for its defeat', () => {
    for (let stage = 1; stage <= STORY_CHAPTERS; stage += 1) {
      const state = setup();
      state.chapter = stage;
      state.kills = bossTriggerForState(state);
      const boss = spawnEnemy(state);
      expect(boss.kind).toBe('boss');
      expect(boss.bossId).toBe(bossForStage(stage));
      expect(state.bossSpawned).toBe(true);
    }

    const state = setup();
    state.kills = bossTriggerForState(state);
    const boss = spawnEnemy(state);
    state.kills = goalFor('story', 1);
    step(state, 0.05);
    expect(state.chapter).toBe(1);
    damageEnemy(state, boss, 10000);
    step(state, 0.1);
    // Boss death cinematic holds Stage Clear until the 2.65s sequence finishes.
    expect(state.bossDeath).toBeTruthy();
    expect(state.stageCleared).toBe(false);
    for (let i = 0; i < 155; i += 1) step(state, 0.03);
    // Stage-clear freeze: the results screen shows before advancing.
    expect(state.bossDeath).toBeNull();
    expect(state.stageCleared).toBe(true);
    expect(state.chapter).toBe(1);
    advanceStage(state);
    expect(state.chapter).toBe(2);
  });

  it('forces the boss encounter if the quota is reached before its spawn', () => {
    const state = setup();
    state.kills = goalFor('story', 1);
    step(state, 0.02);
    expect(state.bossSpawned).toBe(true);
    expect(state.enemies.some((enemy) => enemy.kind === 'boss')).toBe(true);
    expect(state.chapter).toBe(1);
  });

  it('gives every stage loading-screen copy (subtitle, boss title/threat, accent, tips)', () => {
    expect(STAGE_DEFINITIONS.every((stage) => stage.subtitle && stage.bossTitle && stage.bossThreat && stage.accent && (stage.tips?.length ?? 0) > 0)).toBe(true);
  });

  it('throttles adds to 2 alive / 2.0s while the Stage 1 boss lives (SB_Stage1)', () => {
    const state = setup();
    state.kills = bossTriggerForState(state);
    const boss = spawnEnemy(state);
    expect(boss.kind).toBe('boss');
    const add = addEnemy(state, 100);
    state.spawnIn = 0;
    step(state, 0.05);
    expect(state.enemies).toHaveLength(2);
    expect(state.enemies).toContain(add);
    state.enemies = state.enemies.filter((enemy) => enemy.id !== add.id);
    state.spawnIn = 0;
    step(state, 1 / 60);
    expect(state.enemies).toHaveLength(2);
    expect(state.spawnIn).toBeCloseTo(STAGE_1_TUNING.bossAliveSpawnInterval);
  });
});

describe('Corrupted Shrine Guardian kit', () => {
  it('defines the requested phase-one and phase-two skill names', () => {
    expect(Object.values(SAMURAI_BOSS_SKILLS).map((skill) => skill.name)).toEqual([
      'Kanabō Cleave',
      'Corrupted Charge',
      'Shrine Slammer',
      'Hell-Flame Ground Pound',
      'Demonic Cyclone',
      'Cataclysmic Shrine Shatter',
    ]);
    expect(SAMURAI_BOSS_SKILLS.kanaboCleave.phase).toBe(1);
    expect(SAMURAI_BOSS_SKILLS.shrineSlammer.phase).toBe(1);
    expect(SAMURAI_BOSS_SKILLS.hellFlameGroundPound.phase).toBe(2);
    expect(SAMURAI_BOSS_SKILLS.demonicCyclone.phase).toBe(2);
    expect(SAMURAI_BOSS_SKILLS.cataclysmicShatter.phase).toBe(2);
  });

  it('uses all six supplied Boss 1 atlases and enlarges only the samurai', () => {
    expect(Object.keys(SAMURAI_BOSS_ATLASES)).toEqual(Object.keys(SAMURAI_BOSS_SKILLS));
    Object.values(SAMURAI_BOSS_ATLASES).forEach((atlas) => {
      expect(atlas).toMatchObject({ width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512 });
    });
    expect(SAMURAI_BOSS_SIZE).toBeGreaterThan(HERO_RENDER_SIZE);
    const regularSizes = Object.entries(ENEMIES)
      .filter(([kind]) => kind !== 'boss')
      .map(([, definition]) => definition.size);
    expect(SAMURAI_BOSS_SIZE).toBeGreaterThan(Math.max(...regularSizes));
    // The dedicated samurai scale must not change the other boss or regular demon configs.
    expect(ENEMIES.boss.size).toBe(230);
    expect(ENEMIES.demon.size).toBe(153);
    expect(ENEMIES.fast.size).toBe(130);
  });

  it('awakens at 50% HP and enters a readable phase-transition recovery', () => {
    const state = setup();
    const boss = addSamurai(state);
    state.bossHazards.push({ kind: 'rock', x: 400, lane: 1, time: 0, delay: 0, duration: 1, radius: 50, damage: 0, hit: false });
    damageEnemy(state, boss, boss.maxHp * 0.5);
    expect(boss.bossPhase).toBe(2);
    expect(boss.bossTransition).toBeGreaterThan(0);
    expect(boss.bossAttack).toBeUndefined();
    expect(state.banner).toBe('Demon Awakening');
    expect(state.bossHazards).toHaveLength(0);
    step(state, 1.4);
    expect(boss.bossTransition).toBe(0);
  });

  it('telegraphs Kanabo Cleave before creating its directional shockwave', () => {
    const state = setup();
    const boss = addSamurai(state);
    state.player.x = 560;
    expect(startSamuraiBossAttack(state, boss, 'kanaboCleave')).toBe(true);
    expect(boss.state).toBe('windup');
    step(state, 0.6);
    expect(state.bossHazards.some((hazard) => hazard.kind === 'groundShockwave')).toBe(false);
    step(state, 0.15);
    expect(state.bossHazards.some((hazard) => hazard.kind === 'groundShockwave')).toBe(true);
    expect(state.player.hp).toBeLessThan(1000);
  });

  it('lets a player dodge a cleave by moving behind the guardian', () => {
    const state = setup();
    const boss = addSamurai(state);
    state.player.x = 300;
    startSamuraiBossAttack(state, boss, 'kanaboCleave');
    state.player.x = 700;
    step(state, 0.8);
    expect(state.player.hp).toBe(1000);
  });

  it('parries Corrupted Charge with a timed heavy strike', () => {
    const state = setup();
    const boss = addSamurai(state);
    state.player.x = 400;
    state.player.facing = 1;
    startSamuraiBossAttack(state, boss, 'corruptedCharge');
    step(state, 0.65);
    expect(startAttack(state, 'heavy')).toBe(true);
    if (state.player.attack) state.player.attack.hit = true;
    step(state, 0.35);
    expect(boss.bossAttack).toBeUndefined();
    expect(state.player.hp).toBe(1000);
    expect(state.texts.some((text) => text.text.includes('Parried'))).toBe(true);
  });

  it('launches a grounded player hit by Corrupted Charge', () => {
    const state = setup();
    const boss = addSamurai(state);
    state.player.x = 400;
    startSamuraiBossAttack(state, boss, 'corruptedCharge');
    step(state, 1.05);
    expect(state.player.hp).toBeLessThan(1000);
    expect(state.player.jump > 0 || state.player.jumpVy > 0).toBe(true);
  });

  it('targets Shrine Slammer at the player and drops cursed roof debris', () => {
    const state = setup();
    const boss = addSamurai(state);
    state.player.x = 420;
    startSamuraiBossAttack(state, boss, 'shrineSlammer');
    expect(boss.bossAttack?.targetX).toBe(420);
    step(state, 0.9);
    expect(boss.bossAttack?.airHeight).toBeGreaterThan(0);
    step(state, 0.55);
    expect(state.bossHazards.some((hazard) => hazard.kind === 'roofDebris')).toBe(true);
  });

  it('runs three sequential Hell-Flame pounds and a pulling Demonic Cyclone', () => {
    const pounds = setup();
    const poundBoss = addSamurai(pounds);
    poundBoss.bossPhase = 2;
    poundBoss.hp = poundBoss.maxHp * 0.6;
    startSamuraiBossAttack(pounds, poundBoss, 'hellFlameGroundPound');
    step(pounds, 0.7);
    expect(pounds.bossHazards.filter((hazard) => hazard.kind === 'firePillar')).toHaveLength(3);
    step(pounds, 1.0);
    expect(poundBoss.bossAttack?.step ?? 3).toBe(3);

    const cyclone = setup();
    const cycloneBoss = addSamurai(cyclone);
    cycloneBoss.bossPhase = 2;
    cycloneBoss.hp = cycloneBoss.maxHp * 0.6;
    cyclone.player.x = 600;
    startSamuraiBossAttack(cyclone, cycloneBoss, 'demonicCyclone');
    step(cyclone, 0.85);
    expect(cycloneBoss.x).toBeLessThan(650);
    expect(cyclone.player.x).toBeGreaterThan(600);
  });

  it('automatically starts the ultimate below 25% HP in phase two', () => {
    const state = setup();
    const boss = addSamurai(state);
    boss.bossPhase = 2;
    boss.hp = boss.maxHp * 0.2;
    boss.bossTransition = 0;
    boss.state = 'chase';
    step(state, 0.02);
    expect(boss.bossAttack?.kind).toBe('cataclysmicShatter');
    expect(boss.bossUltimateUsed).toBe(true);
  });

  it('highlights safe zones and spares players inside them during the ultimate', () => {
    const safe = setup();
    const safeBoss = addSamurai(safe);
    safeBoss.bossPhase = 2;
    safeBoss.hp = safeBoss.maxHp * 0.2;
    safe.player.x = 140;
    startSamuraiBossAttack(safe, safeBoss, 'cataclysmicShatter');
    expect(safe.bossHazards.filter((hazard) => hazard.kind === 'safeZone')).toHaveLength(2);
    step(safe, 2.1);
    expect(safe.player.hp).toBe(1000);
    expect(safe.bossHazards.some((hazard) => hazard.kind === 'cursedShockwave')).toBe(true);

    const exposed = setup();
    const exposedBoss = addSamurai(exposed);
    exposedBoss.bossPhase = 2;
    exposedBoss.hp = exposedBoss.maxHp * 0.2;
    exposed.player.x = 480;
    startSamuraiBossAttack(exposed, exposedBoss, 'cataclysmicShatter');
    step(exposed, 2.1);
    expect(exposed.player.hp).toBeLessThan(1000);
  });
});

describe('combat and character identity', () => {
  it('gives Yuki damage, energy, and Chilled on a light hit', () => {
    const state = setup('yuki');
    const enemy = addEnemy(state);
    startAttack(state);
    step(state, 0.14);
    expect(enemy.hp).toBeLessThan(100);
    // Frostbite: a basic strike applies one Chilled stack (8% slow each).
    expect(chillStacksOf(enemy)).toBe(1);
    expect(state.player.energy).toBeGreaterThan(0);
  });

  it('gives Ren burn pressure and continues burn damage over time', () => {
    const state = setup('ren');
    const enemy = addEnemy(state);
    startAttack(state);
    step(state, 0.14);
    const afterSlash = enemy.hp;
    expect(enemy.burn).toBeGreaterThan(0);
    step(state, 0.6);
    expect(enemy.hp).toBeLessThan(afterSlash);
  });

  it('queues a light attack into the next combo hit', () => {
    const state = setup();
    addEnemy(state, 500);
    startAttack(state);
    step(state, 0.12);
    startAttack(state);
    expect(state.player.queued).toBe(true);
    step(state, 0.5);
    expect(state.player.combo).toBeGreaterThanOrEqual(2);
  });

  it('makes heavy strikes stronger and applies their cooldown', () => {
    const state = setup('ren');
    const enemy = addEnemy(state, 500);
    expect(startAttack(state, 'heavy')).toBe(true);
    step(state, 0.3);
    expect(enemy.hp).toBeLessThan(500 - 22);
    expect(state.player.heavyCd).toBeGreaterThan(0);
  });

  it('runs Glacial Nova as a freezing area burst', () => {
    const state = setup('yuki');
    const enemy = addEnemy(state, 200);
    state.player.energy = 100;
    expect(startUltimate(state)).toBe(true);
    step(state, 1.0);
    expect(enemy.hp).toBeLessThan(200);
    expect(enemy.slow).toBeGreaterThan(0);
    expect(enemy.freeze).toBeGreaterThan(0);
    expect(state.player.energy).toBe(0);
    expect(state.effects.some((effect) => effect.kind === 'glacialNova')).toBe(true);
  });

  it('runs Solar Inferno as a heavy arena burst with heavy Ignite', () => {
    const state = setup('ren');
    const near = addEnemy(state, 500, 360, 1);
    const far = addEnemy(state, 500, 1100, 0);
    far.state = 'recover';
    far.timer = 999;
    state.player.energy = 100;
    expect(startUltimate(state)).toBe(true);
    step(state, 0.32);
    expect(near.hp).toBeLessThanOrEqual(500 - SOLAR_INFERNO.damage);
    expect(near.igniteStacks).toBe(3);
    expect(near.burn).toBeGreaterThan(0);
    expect(far.hp).toBeLessThan(500);
    expect(state.player.energy).toBe(0);
    expect(state.effects.some((effect) => effect.kind === 'solarInferno')).toBe(true);
  });

  it('does not repeatedly damage one enemy from a single attack', () => {
    const state = setup();
    const enemy = addEnemy(state, 500);
    startAttack(state);
    step(state, 0.14);
    const hpAfterHit = enemy.hp;
    step(state, 0.1);
    expect(enemy.hp).toBe(hpAfterHit);
  });
});

describe('Yuki frost skill kit', () => {
  it('uses the requested names, keys, cooldowns, and normalized effect atlases', () => {
    expect(YUKI_SKILLS.frostCrescent).toMatchObject({ name: 'Frost Crescent', key: 'U / 1', cooldown: 6.5 });
    expect(YUKI_SKILLS.glacialSpire).toMatchObject({ name: 'Glacial Spire', key: 'I / 2', cooldown: 9 });
    expect(YUKI_SKILLS.blizzardTempest).toMatchObject({ name: 'Blizzard Tempest', key: 'O / 3', cooldown: 12 });
    expect(GLACIAL_NOVA).toMatchObject({ name: 'Glacial Nova (Shadow Burst)', key: 'E / K' });
    expect(Object.keys(YUKI_SKILL_ATLASES)).toHaveLength(4);
    expect(Object.keys(SKILL_ATLASES)).toHaveLength(28); // 7 hero kits × 4 sheets (incl. Hana's 1024² VFX sheets)
    Object.values(SKILL_ATLASES).forEach((atlas) => {
      expect(atlas).toMatchObject({ columns: 4, rows: 4 });
      expect([1024, 2048]).toContain(atlas.width);
      expect(atlas.height).toBe(atlas.width);
      expect(atlas.cellSize).toBe(atlas.width / 4);
    });
  });

  it('pierces along the crescent lane, chills, and starts its cooldown', () => {
    const state = setup('yuki');
    const enemy = addEnemy(state, 500, 400, 1);
    const otherLane = addEnemy(state, 500, 400, 0);
    otherLane.state = 'recover';
    otherLane.timer = 999;
    expect(startSkill(state, 'frostCrescent')).toBe(true);
    expect(skillCooldown(state, 'frostCrescent')).toBe(6.5);
    expect(startSkill(state, 'frostCrescent')).toBe(false);
    step(state, 0.3);
    expect(enemy.hp).toBeLessThan(500);
    // The crescent's chill is now Chilled stacks (8% slow each), not a flat slow.
    expect(chillStacksOf(enemy)).toBe(1);
    expect(otherLane.hp).toBe(500);
    expect(skillCooldown(state, 'frostCrescent')).toBeLessThan(6.5);
  });

  it('erupts five staggered spires ahead that chill twice and launch the demon', () => {
    const state = setup('yuki');
    // 340 puts him inside the first spire's 62px reach and outside the second
    // (68px further on), so the "2 Chilled stacks" spec is measured on one hit.
    const enemy = addEnemy(state, 500, 340, 1);
    expect(startSkill(state, 'glacialSpire')).toBe(true);
    expect(skillCooldown(state, 'glacialSpire')).toBe(9);
    step(state, 0.3);
    const spires = state.effects.filter((effect) => effect.kind === 'glacialSpire');
    // Five spires in a rolling line, 68px apart, each 0.08s behind the last.
    expect(spires).toHaveLength(5);
    expect(spires[0].x).toBe(state.player.x + 60);
    expect(spires[4].x).toBe(state.player.x + 60 + 4 * 68);
    expect(spires.map((spire) => spire.x)).toEqual(
      [0, 1, 2, 3, 4].map((i) => state.player.x + 60 + i * 68),
    );
    expect(enemy.hp).toBeLessThan(500);
    // Spec S2: instantly applies 2 Chilled stacks and knock-up launch — no instant freeze.
    expect(chillStacksOf(enemy)).toBe(2);
    expect(enemy.launchT ?? 0).toBeGreaterThan(0);
    expect(enemy.freeze).toBe(0);
  });

  it('pulses storm damage around Yuki for three seconds', () => {
    const state = setup('yuki');
    const enemy = addEnemy(state, 500, 380, 1);
    expect(startSkill(state, 'blizzardTempest')).toBe(true);
    expect(skillCooldown(state, 'blizzardTempest')).toBe(12);
    step(state, 0.12);
    expect(state.effects.some((effect) => effect.kind === 'blizzardTempest' && effect.duration === 3)).toBe(true);
    expect(enemy.hp).toBeLessThan(500);
    const afterFirstPulse = enemy.hp;
    step(state, 0.65);
    expect(enemy.hp).toBeLessThan(afterFirstPulse);
  });

  it('boosts movement while the tempest is active', () => {
    const normal = setup('yuki');
    const boosted = setup('yuki');
    const right: InputState = { ...idleInput, right: true };
    for (let i = 0; i < 12; i += 1) updateGame(normal, 1 / 60, right);
    expect(startSkill(boosted, 'blizzardTempest')).toBe(true);
    step(boosted, 0.1);
    const startX = boosted.player.x;
    for (let i = 0; i < 12; i += 1) updateGame(boosted, 1 / 60, right);
    const normalDistance = normal.player.x - 220;
    const boostedDistance = boosted.player.x - startX;
    expect(boostedDistance).toBeGreaterThan(normalDistance + 10);
  });

  it('requires full Shadow Art for nova and freezes every on-screen enemy at touchdown', () => {
    const state = setup('yuki');
    const near = addEnemy(state, 500, 360, 1);
    const far = addEnemy(state, 500, 700, 1);
    state.player.energy = 99;
    expect(startUltimate(state)).toBe(false);
    state.player.energy = 100;
    expect(startUltimate(state)).toBe(true);
    expect(state.player.energy).toBe(0);
    // The cast pose holds for the full 1.76s sequence (slam frame on touchdown).
    expect(state.player.attack?.duration).toBe(YUKI_FROSTBITE.novaDuration);
    expect(state.player.inv).toBeGreaterThanOrEqual(YUKI_FROSTBITE.novaDuration - 0.01);
    // The 16-frame sequence runs first; damage lands at the frame-8 touchdown (0.88s).
    step(state, 0.8);
    expect(near.hp).toBe(500);
    step(state, 0.2);
    expect(near.hp).toBeLessThan(500);
    expect(near.freeze).toBeGreaterThan(2);
    // Screen-wide wave: even the far demon is caught and frozen.
    expect(far.hp).toBeLessThan(500);
    expect(far.freeze).toBeGreaterThan(2);
  });

  it('does not give Ren Yuki’s frost skills', () => {
    const state = setup('ren');
    addEnemy(state);
    expect(startSkill(state, 'frostCrescent')).toBe(false);
    expect(skillCooldown(state, 'frostCrescent')).toBe(0);
  });

  it('keeps a frozen demon’s wind-up paused', () => {
    const state = setup('yuki');
    const enemy = addEnemy(state, 500, 340, 1);
    enemy.state = 'windup';
    enemy.timer = 0.3;
    enemy.freeze = 2;
    step(state, 0.1);
    expect(enemy.timer).toBe(0.3);
    expect(state.player.hp).toBe(state.player.maxHp);
  });
});

describe('Yuki Frostbite & Shatter (integration spec)', () => {
  it('freezes a demon solid at five Chilled stacks and spends them', () => {
    const state = setup('yuki');
    const enemy = addEnemy(state, 500, 340, 1);
    const freezeSeqBefore = state.frostFreezeSeq ?? 0;
    for (let i = 0; i < 4; i += 1) applyChill(state, enemy, 1);
    expect(chillStacksOf(enemy)).toBe(4);
    expect(enemy.freeze).toBe(0);
    applyChill(state, enemy, 1);
    expect(enemy.freeze).toBeGreaterThan(1.4);
    expect(chillStacksOf(enemy)).toBe(0);
    expect(state.frostFreezeSeq).toBeGreaterThan(freezeSeqBefore);
  });

  it('slows movement and attack speed by 8% per Chilled stack', () => {
    const state = setup('yuki');
    const enemy = addEnemy(state, 500, 340, 1);
    applyChill(state, enemy, 2);
    expect(chillSpeedMultiplier(enemy)).toBeCloseTo(1 - 2 * YUKI_FROSTBITE.slowPerStack, 5);
    applyChill(state, enemy, 2);
    expect(chillSpeedMultiplier(enemy)).toBeCloseTo(1 - 4 * YUKI_FROSTBITE.slowPerStack, 5);
  });

  it('expires Chilled stacks after their duration', () => {
    const state = setup('yuki');
    const enemy = addEnemy(state, 500, 1400, 1);
    applyChill(state, enemy, 3);
    expect(chillStacksOf(enemy)).toBe(3);
    step(state, YUKI_FROSTBITE.chillDuration + 0.2);
    expect(chillStacksOf(enemy)).toBe(0);
  });

  it('shatters: striking a frozen demon bursts nearby demons', () => {
    const state = setup('yuki');
    const frozen = addEnemy(state, 500, 340, 1);
    const bystander = addEnemy(state, 500, 390, 1);
    frozen.freeze = 2;
    const shatterSeqBefore = state.frostShatterSeq ?? 0;
    damageEnemy(state, frozen, 10, 1, false, 0);
    expect(bystander.hp).toBeLessThan(500);
    expect(state.frostShatterSeq).toBeGreaterThan(shatterSeqBefore);
  });

  it('grants Yuki extra critical damage against frozen demons', () => {
    const state = setup('yuki');
    const enemy = addEnemy(state, 500, 340, 1);
    const spy = vi.spyOn(Math, 'random').mockReturnValue(0.05); // always below the crit chance
    try {
      const before = enemy.hp;
      damageEnemy(state, enemy, 10, 1, false, 0);
      const unfrozenHit = before - enemy.hp;
      enemy.freeze = 2;
      const beforeFrozen = enemy.hp;
      damageEnemy(state, enemy, 10, 1, false, 0);
      const frozenHit = beforeFrozen - enemy.hp;
      expect(unfrozenHit).toBeGreaterThan(10);
      expect(frozenHit).toBeGreaterThan(unfrozenHit);
    } finally {
      spy.mockRestore();
    }
  });

  it('Blizzard Tempest raises a Hexagonal Ice Barrier that absorbs hits', () => {
    const state = setup('yuki');
    addEnemy(state, 500, 1400, 1);
    expect(startSkill(state, 'blizzardTempest')).toBe(true);
    step(state, 0.4);
    expect(state.player.frostBarrier ?? 0).toBeGreaterThan(0);
    expect(state.player.frostWardTimer ?? 0).toBeGreaterThan(0);
    const hpBefore = state.player.hp;
    state.player.frostBarrier = 50;
    hurtPlayer(state, 20);
    // Ward trims the hit 20% (20 -> 16); the barrier soaks the rest before HP.
    expect(state.player.frostBarrier).toBe(34);
    expect(state.player.hp).toBe(hpBefore);
  });

  it('basic hits apply Chilled, and hit 3 fires the small ice projectile', () => {
    const state = setup('yuki');
    const enemy = addEnemy(state, 500, 340, 1);
    basicHit(state, 1, 'light');
    expect(chillStacksOf(enemy)).toBe(1);
    const effectsBefore = state.effects.length;
    basicHit(state, 3, 'light');
    expect(chillStacksOf(enemy)).toBe(2);
    expect(state.effects.some((effect) => effect.kind === 'frostCrescent')).toBe(true);
    expect(state.effects.length).toBeGreaterThan(effectsBefore);
  });
});

describe('Ren flame skill kit', () => {
  it('uses the requested names, keys, cooldowns, and four supplied effect atlases', () => {
    expect(REN_SKILLS.blazingLunge).toMatchObject({ name: 'Blazing Lunge', key: 'U / 1', cooldown: 3 });
    expect(REN_SKILLS.flameWheel).toMatchObject({ name: 'Flame Wheel', key: 'I / 2', cooldown: 6 });
    expect(REN_SKILLS.dragonsBreath).toMatchObject({ name: 'Dragon’s Breath', key: 'O / 3', cooldown: 8.5 });
    expect(SOLAR_INFERNO).toMatchObject({ name: 'Solar Inferno (Shadow Burst)', key: 'E / K' });
    expect(SKILL_ATLASES.blazingLunge.file).toBe('ren-blazing-lunge-atlas.webp');
    expect(SKILL_ATLASES.flameWheel.file).toBe('ren-flame-wheel-atlas.webp');
    expect(SKILL_ATLASES.dragonsBreath.file).toBe('ren-dragons-breath-atlas.webp');
    expect(SKILL_ATLASES.solarInferno.file).toBe('ren-solar-inferno-atlas.webp');
  });

  it('makes Ember Slash free, refreshes Ignite, and grants bonus energy on burning demons', () => {
    const state = setup('ren');
    const enemy = addEnemy(state, 500);
    enemy.burn = 2;
    enemy.igniteStacks = 2;
    state.player.energy = 10;
    expect(startAttack(state, 'light')).toBe(true);
    step(state, 0.12);
    expect(enemy.hp).toBeLessThan(500);
    expect(enemy.burn).toBeGreaterThan(2);
    expect(enemy.igniteStacks).toBe(2);
    expect(state.player.energy).toBeCloseTo(10 + 15 * 0.61, 2); // +9 hit, +6 ignite — Ren wide-band ×0.61 ult economy
    expect(state.player.attack?.kind).toBe('light');
    expect(startAttack(state, 'light')).toBe(false);
    expect(state.player.queued).toBe(true);
    expect(state.player.energy).toBeCloseTo(10 + 15 * 0.61, 2); // +9 hit, +6 ignite — Ren wide-band ×0.61 ult economy
  });

  it('dashes through a piercing lane and applies stackable Ignite', () => {
    const state = setup('ren');
    const first = addEnemy(state, 500, 400, 1);
    const second = addEnemy(state, 500, 520, 1);
    first.state = 'recover';
    first.timer = 999;
    second.state = 'recover';
    second.timer = 999;
    first.burn = 3;
    first.igniteStacks = 1;
    state.player.x = 300;
    expect(startSkill(state, 'blazingLunge')).toBe(true);
    expect(skillCooldown(state, 'blazingLunge')).toBe(3);
    step(state, 0.7);
    expect(state.player.x).toBeGreaterThan(300);
    expect(first.hp).toBeLessThan(500);
    expect(second.hp).toBeLessThan(500);
    expect(first.igniteStacks).toBe(2);
    expect(second.igniteStacks).toBe(1);
    expect(skillCooldown(state, 'blazingLunge')).toBeLessThan(3);
  });

  it('leaps in a surrounding wheel, knocks demons back, and leaves a burning trail', () => {
    const state = setup('ren');
    const enemy = addEnemy(state, 500, 340, 1);
    expect(startSkill(state, 'flameWheel')).toBe(true);
    expect(skillCooldown(state, 'flameWheel')).toBe(6);
    step(state, 0.16);
    expect(state.player.jump).toBeGreaterThan(0);
    expect(enemy.x).toBeGreaterThan(340);
    expect(enemy.hp).toBeLessThan(500);
    enemy.burn = 0;
    enemy.igniteStacks = 0;
    const afterRing = enemy.hp;
    step(state, 0.5);
    expect(enemy.hp).toBeLessThan(afterRing);
    expect(state.effects.some((effect) => effect.kind === 'flameWheel')).toBe(true);
  });

  it('pulses a serpentine dragon and detonates active Ignite stacks for bonus damage', () => {
    const burning = setup('ren');
    const plain = setup('ren');
    const burningEnemy = addEnemy(burning, 1000, 430, 1);
    const plainEnemy = addEnemy(plain, 1000, 430, 1);
    burningEnemy.burn = 5;
    burningEnemy.igniteStacks = 3;
    expect(startSkill(burning, 'dragonsBreath')).toBe(true);
    expect(startSkill(plain, 'dragonsBreath')).toBe(true);
    expect(skillCooldown(burning, 'dragonsBreath')).toBe(8.5);
    step(burning, 0.14);
    step(plain, 0.14);
    expect(burningEnemy.hp).toBeLessThanOrEqual(plainEnemy.hp - 30);
    expect(burningEnemy.igniteStacks).toBe(0);
    expect(burningEnemy.burn).toBe(0);
    const afterDetonation = burningEnemy.hp;
    step(burning, 0.35);
    expect(burningEnemy.hp).toBeLessThan(afterDetonation);
    expect(burningEnemy.igniteStacks).toBe(0);
  });

  it('clears Ignite stacks when the burn duration expires', () => {
    const state = setup('ren');
    const enemy = addEnemy(state, 500);
    enemy.burn = 0.05;
    enemy.igniteStacks = 3;
    step(state, 0.1);
    expect(enemy.burn).toBeLessThanOrEqual(0);
    expect(enemy.igniteStacks).toBe(0);
  });

  it('requires full energy for Solar Inferno and keeps skill kits character-specific', () => {
    const ren = setup('ren');
    expect(startUltimate(ren)).toBe(false);
    ren.player.energy = 100;
    expect(startUltimate(ren)).toBe(true);
    expect(startSkill(ren, 'frostCrescent')).toBe(false);
    const yuki = setup('yuki');
    expect(startSkill(yuki, 'blazingLunge')).toBe(false);
    expect(skillCooldown(yuki, 'blazingLunge')).toBe(0);
  });
});

describe('movement, defense, and enemy telegraphs', () => {
  it('jump leaves the ground', () => {
    const state = setup();
    expect(startJump(state)).toBe(true);
    step(state, 0.1);
    expect(state.player.jump).toBeGreaterThan(0);
  });

  it('dash grants invulnerability and a cooldown', () => {
    const state = setup();
    const hp = state.player.hp;
    expect(startDash(state, { ...idleInput, right: true })).toBe(true);
    hurtPlayer(state, 10);
    expect(state.player.hp).toBe(hp);
    expect(state.player.dashCd).toBeGreaterThan(0);
    state.player.inv = 0;
    hurtPlayer(state, 10);
    expect(state.player.hp).toBeLessThan(hp);
  });

  it('telegraphs an enemy strike before dealing damage', () => {
    const state = setup();
    const enemy = addEnemy(state);
    enemy.x = 340;
    enemy.attackCd = 0;
    updateGame(state, 1 / 60, idleInput);
    expect(enemy.state).toBe('windup');
    const hp = state.player.hp;
    step(state, 0.3);
    expect(state.player.hp).toBe(hp);
    step(state, 0.4);
    expect(state.player.hp).toBeLessThan(hp);
  });
});

describe('mode progression and results', () => {
  it('clears Story chapter 1 when its boss dies, not at the kill quota (SB_Stage1)', () => {
    const state = setup('yuki', 'story');
    expect(goalFor('story', 1)).toBe(STAGE_1_TUNING.goal);
    state.kills = bossTriggerForState(state);
    expect(state.kills).toBe(STAGE_1_TUNING.bossAtKills);
    const boss = spawnEnemy(state);
    expect(boss.kind).toBe('boss');
    expect(boss.maxHp).toBe(STAGE_1_TUNING.bossHp);
    step(state, 0.05);
    expect(state.chapter).toBe(1);
    damageEnemy(state, boss, 100000);
    step(state, 0.1);
    expect(state.bossDeath).toBeTruthy();
    expect(state.stageCleared).toBe(false);
    for (let i = 0; i < 155; i += 1) step(state, 0.03);
    expect(state.bossDeath).toBeNull();
    expect(state.stageCleared).toBe(true);
    expect(state.chapter).toBe(1);
    advanceStage(state);
    expect(state.chapter).toBe(2);
  });

  it('advances Survival seamlessly into the next wave without pausing into a results screen', () => {
    const state = setup('ren', 'survival');
    state.player.hp = 40;
    addEnemy(state, 1);
    state.bossSpawned = true;
    state.kills = goalFor('survival', 1) - 1;
    const scoreBefore = state.score;
    startAttack(state);
    step(state, 0.14);
    expect(state.kills).toBe(goalFor('survival', 1));
    expect(state.stageCleared).toBe(false);
    expect(state.paused).toBe(false);
    expect(state.wave).toBe(2);
    expect(state.bossSpawned).toBe(false);
    expect(state.player.hp).toBeGreaterThan(40);
    expect(state.score).toBeGreaterThan(scoreBefore + 200);
  });

  it('gives Survival bosses calibrated HP with cycle scaling and an earlier mixed demon pool', () => {
    const wave1 = setup('yuki', 'survival');
    wave1.kills = goalFor('survival', 1);
    const wave1Boss = spawnEnemy(wave1);
    expect(wave1Boss.kind).toBe('boss');
    expect(wave1Boss.maxHp).toBe(600);

    const wave7 = setup('yuki', 'survival');
    wave7.wave = 7;
    wave7.kills = goalFor('survival', 7);
    const wave7Boss = spawnEnemy(wave7);
    expect(wave7Boss.kind).toBe('boss');
    expect(wave7Boss.maxHp).toBe(750); // 600 * 1.25 cycle scaling

    expect(demonPoolForStage(1, 'survival')).toContain('armored');
    expect(demonPoolForStage(2, 'survival')).toContain('winged');
    expect(demonPoolForStage(3, 'survival')).toContain('reaper');
    expect(demonPoolForStage(4, 'survival')).toContain('inferno');
    expect(demonPoolForStage(1, 'story')).not.toContain('armored');
  });

  it('cycles dedicated Endless Survival backdrops distinct from Story arenas', () => {
    for (let wave = 1; wave <= 6; wave += 1) {
      const survivalBg = backdropForStage(wave, 'survival');
      const storyBg = backdropForStage(wave, 'story');
      expect(survivalBg.width).toBe(1920);
      expect(survivalBg.height).toBe(1080);
      expect(survivalBg.file).toMatch(/^survival-/);
      expect(survivalBg.file).not.toBe(storyBg.file);
    }
    expect(backdropForStage(7, 'survival').file).toBe(backdropForStage(1, 'survival').file);
  });

  it('spawns regular demons from both left and right edges in Story and Survival', () => {
    const spy = vi.spyOn(Math, 'random');
    try {
      for (const mode of ['story', 'survival'] as const) {
        const state = setup('yuki', mode);
        state.bossSpawned = true;
        spy.mockReturnValue(0.1);
        const leftEnemy = spawnEnemy(state);
        expect(leftEnemy.x).toBeLessThan(0);

        spy.mockReturnValue(0.9);
        const rightEnemy = spawnEnemy(state);
        expect(rightEnemy.x).toBeGreaterThan(GAME_WIDTH);
      }

      // Boss enters from the far edge opposite the player.
      const rightSidePlayer = setup('yuki', 'story');
      rightSidePlayer.player.x = GAME_WIDTH - 120;
      rightSidePlayer.kills = bossTriggerForState(rightSidePlayer);
      expect(spawnEnemy(rightSidePlayer).x).toBeLessThan(0);

      const leftSidePlayer = setup('yuki', 'survival');
      leftSidePlayer.player.x = 120;
      leftSidePlayer.kills = goalFor('survival', 1);
      expect(spawnEnemy(leftSidePlayer).x).toBeGreaterThan(GAME_WIDTH);
    } finally {
      spy.mockRestore();
    }
  });

  it('starts every Story chapter fresh with zero lingering monsters on stage clear and advance', () => {
    const state = setup('yuki', 'story');
    state.chapter = 2;
    state.bossSpawned = true;
    state.kills = goalFor('story', 2) - 1;
    const dyingTarget = addEnemy(state, 1, 340, 1);
    addEnemy(state, 200, 720, 0); // leftover mob still alive on screen
    state.player.x = 640;
    state.player.lane = 2;
    state.kills = goalFor('story', 2);
    dyingTarget.dead = true;
    step(state, 0.016);

    // Stage clear freezes the sim and wipes lingering enemies/hazards.
    expect(state.stageCleared).toBe(true);
    expect(state.paused).toBe(true);
    expect(state.enemies).toHaveLength(0);

    // Stepping while results screen is displayed never spawns or attacks.
    const hpAtClear = state.player.hp;
    step(state, 1.0);
    expect(state.enemies).toHaveLength(0);
    expect(state.player.hp).toBe(hpAtClear);

    // Advancing to Chapter 3 starts fresh at the baseline position & kills.
    advanceStage(state);
    expect(state.chapter).toBe(3);
    expect(state.enemies).toHaveLength(0);
    expect(state.bossHazards).toHaveLength(0);
    expect(state.effects).toHaveLength(0);
    expect(state.kills).toBe(goalFor('story', 2));
    expect(state.player.x).toBe(220);
    expect(state.player.lane).toBe(1);
    expect(state.spawnIn).toBeGreaterThan(0);
  });

  it('clears the campaign after chapter six', () => {
    const state = setup('yuki', 'story');
    addEnemy(state, 1);
    state.chapter = STORY_CHAPTERS;
    state.bossSpawned = true;
    state.kills = goalFor('story', STORY_CHAPTERS) - 1;
    startAttack(state);
    step(state, 0.14);
    expect(state.over).toBe(true);
    expect(state.victory).toBe(true);
  });

  it('ends a run when vitality reaches zero', () => {
    const state = setup();
    state.player.hp = 1;
    hurtPlayer(state, 10);
    expect(state.over).toBe(true);
    expect(state.victory).toBe(false);
  });

  it('applies damage only to living enemies', () => {
    const state = setup();
    const enemy = addEnemy(state, 1);
    damageEnemy(state, enemy, 10);
    const kills = state.kills;
    damageEnemy(state, enemy, 10);
    expect(state.kills).toBe(kills);
    expect(enemy.dead).toBe(true);
  });
});

function addAsura(state: GameState): EnemyStateData {
  state.chapter = 2;
  state.kills = bossTriggerForState(state);
  const boss = spawnEnemy(state);
  Object.assign(boss, {
    x: 650,
    lane: 1,
    speed: 0,
    attackCd: 999,
    state: 'chase',
    timer: 0,
    hp: boss.maxHp,
  });
  state.spawnIn = 999;
  state.player.x = 300;
  state.player.lane = 1;
  state.player.facing = 1;
  state.player.hp = 1000;
  state.player.maxHp = 1000;
  state.player.inv = 0;
  state.player.attack = null;
  state.player.jump = 0;
  state.player.jumpVy = 0;
  return boss;
}

describe('Boss 2: Asura, Six-Armed Warlord', () => {
  it('defines the six stance skills with their phase split', () => {
    expect(Object.values(ASURA_BOSS_SKILLS).map((skill) => skill.name)).toEqual([
      'Twin-Blade Six-Fold Flurry',
      'Molten Chain Snare',
      'Brazier Leap & Magma Spear Volley',
      'Volcanic Wheel: Ash Tempest',
      'Titan’s Shatter & Magma Surge',
      'Asura’s Thousand-Arm Cataclysm',
    ]);
    expect(Object.values(ASURA_BOSS_SKILLS).map((skill) => skill.phase)).toEqual([1, 1, 1, 2, 2, 2]);
    expect(ASURA_BOSS_SIZE).toBeGreaterThan(HERO_RENDER_SIZE);
    const stage2 = STAGE_DEFINITIONS[1];
    expect(stage2.bossTitle).toContain('Asura');
    expect(stage2.tips?.length).toBeGreaterThanOrEqual(3);
  });

  it('registers the generated Asura model and six VFX atlases', () => {
    expect(Object.keys(ASURA_BOSS_ATLASES)).toEqual(Object.keys(ASURA_BOSS_SKILLS));
    Object.values(ASURA_BOSS_ATLASES).forEach((atlas) => {
      expect(atlas).toMatchObject({ width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512 });
    });
    expect(BOSS_ATLASES.inferno.file).toBe('boss-2-asura-atlas.webp');
  });

  it('spawns Asura in Vanguard stance with Story Stage 2 HP', () => {
    const state = createGameState('yuki', 'story');
    state.chapter = 2;
    state.kills = bossTriggerForState(state);
    const boss = spawnEnemy(state);
    expect(boss.bossId).toBe('inferno');
    expect(boss.maxHp).toBe(ASURA_STORY_HP);
    expect(boss.bossStance).toBe('vanguard');
    expect(boss.speed).toBe(54);
  });

  it('rotates Flurry → Chain Snare → Volley, then back to Flurry', () => {
    const state = setup();
    const boss = addAsura(state);
    const attackKind = () => boss.bossAttack?.kind;
    expect(startAsuraBossAttack(state, boss)).toBe(true);
    expect(attackKind()).toBe('twinFlurry');
    expect(boss.bossStance).toBe('vanguard');
    boss.bossAttack = undefined;
    expect(startAsuraBossAttack(state, boss)).toBe(true);
    expect(attackKind()).toBe('chainSnare');
    expect(boss.bossStance).toBe('siege');
    boss.bossAttack = undefined;
    expect(startAsuraBossAttack(state, boss)).toBe(true);
    expect(attackKind()).toBe('brazierVolley');
    boss.bossAttack = undefined;
    expect(startAsuraBossAttack(state, boss)).toBe(true);
    expect(attackKind()).toBe('twinFlurry');
  });

  it('shatters his shackles at 50% HP and enters phase-two recovery', () => {
    const state = setup();
    const boss = addAsura(state);
    state.bossHazards.push({ kind: 'rock', x: 400, lane: 1, time: 0, delay: 0, duration: 1, radius: 50, damage: 0, hit: false });
    damageEnemy(state, boss, boss.maxHp * 0.5);
    expect(boss.bossPhase).toBe(2);
    expect(boss.bossTransition).toBeGreaterThan(0);
    expect(boss.bossAttack).toBeUndefined();
    expect(state.banner).toBe('Shackles Shattered');
    expect(state.bossHazards).toHaveLength(0);
  });

  it('steps the flurry in from range so ranged hunters meet the combo', () => {
    const state = setup();
    const boss = addAsura(state);
    boss.speed = 54;
    boss.attackCd = 0;
    state.player.x = 300;
    step(state, 0.1);
    expect(boss.bossAttack?.kind).toBe('twinFlurry');
    step(state, 1.3);
    expect(boss.x).toBeLessThan(560);
  });

  it('lets a timed heavy parry break the Twin-Blade Flurry', () => {
    const state = setup();
    const boss = addAsura(state);
    state.player.x = 520;
    state.player.facing = 1;
    expect(startAsuraBossAttack(state, boss, 'twinFlurry')).toBe(true);
    step(state, 0.75);
    expect(startAttack(state, 'heavy')).toBe(true);
    if (state.player.attack) state.player.attack.hit = true;
    step(state, 0.3);
    expect(boss.bossAttack).toBeUndefined();
    expect(state.player.hp).toBe(1000);
    expect(state.texts.some((text) => text.text.includes('Parried'))).toBe(true);
  });

  it('spares a hunter standing behind the flurry’s overhead smash', () => {
    const state = setup();
    const boss = addAsura(state);
    state.player.x = 300;
    startAsuraBossAttack(state, boss, 'twinFlurry');
    step(state, 1.9);
    const hpBeforeSmash = state.player.hp;
    state.player.x = boss.x + 160;
    state.player.lane = boss.lane;
    state.player.inv = 0;
    step(state, 0.5);
    const smash = state.bossHazards.find((hazard) => hazard.kind === 'groundShockwave');
    expect(smash).toBeTruthy();
    expect(state.player.x).toBeGreaterThan(smash?.sourceX ?? 0);
    expect(state.player.hp).toBe(hpBeforeSmash);
  });

  it('drags a grounded hunter into a knee strike with the Chain Snare', () => {
    const state = setup();
    const boss = addAsura(state);
    state.player.x = 520;
    startAsuraBossAttack(state, boss, 'chainSnare');
    step(state, 0.9);
    expect(boss.bossAttack?.hit).toBe(true);
    expect(state.player.hp).toBeLessThan(1000);
    expect(state.player.x).toBeCloseTo(boss.x - 88);
    expect(state.player.lane).toBe(boss.lane);
  });

  it('lets a hunter jump the Chains Snare and leaves a spark line on miss', () => {
    const state = setup();
    const boss = addAsura(state);
    state.player.x = 520;
    startAsuraBossAttack(state, boss, 'chainSnare');
    step(state, 0.8);
    state.player.jump = 140;
    state.player.jumpVy = 420;
    step(state, 0.2);
    expect(state.player.hp).toBe(1000);
    expect(state.player.x).toBe(520);
    step(state, 0.9);
    expect(state.bossHazards.some((hazard) => hazard.kind === 'chainSpark')).toBe(true);
    expect(state.player.hp).toBe(1000);
  });

  it('leaps back and stakes three delayed magma spears around the hunter', () => {
    const state = setup();
    const boss = addAsura(state);
    state.player.x = 400;
    startAsuraBossAttack(state, boss, 'brazierVolley');
    step(state, 1.2);
    expect(boss.x).toBeGreaterThan(650);
    const spears = state.bossHazards.filter((hazard) => hazard.kind === 'magmaSpear');
    expect(spears).toHaveLength(3);
    expect(spears.map((spear) => spear.x)).toEqual([215, 400, 585]);
    expect(spears.every((spear) => spear.delay === 1.5 && spear.lane === 1 && spear.radius === 50)).toBe(true);
    step(state, 1.6);
    expect(state.player.hp).toBeLessThan(1000);
  });

  it('surges across the arena in Ash Tempest and leaves 4-second lava puddles', () => {
    const state = setup();
    const boss = addAsura(state);
    boss.bossPhase = 2;
    boss.hp = boss.maxHp * 0.6;
    state.player.x = 520;
    startAsuraBossAttack(state, boss, 'ashTempest');
    step(state, 1.6);
    expect(boss.x).toBeLessThan(650);
    const puddles = state.bossHazards.filter((hazard) => hazard.kind === 'lavaPuddle');
    expect(puddles.length).toBeGreaterThanOrEqual(2);
    expect(puddles[0].duration).toBe(4);
    step(state, 1.5);
    expect(state.bossHazards.some((hazard) => hazard.kind === 'lavaPuddle')).toBe(true);
  });

  it('locks three staggered geysers onto the hunter’s moving position', () => {
    const state = setup();
    const boss = addAsura(state);
    boss.bossPhase = 2;
    boss.hp = boss.maxHp * 0.6;
    state.player.x = 400;
    state.player.lane = 1;
    startAsuraBossAttack(state, boss, 'titansShatter');
    step(state, 0.7);
    state.player.x = 650;
    state.player.lane = 2;
    step(state, 0.6);
    const geysers = state.bossHazards.filter((hazard) => hazard.kind === 'magmaGeyser');
    expect(geysers).toHaveLength(2);
    expect(geysers[0]).toMatchObject({ x: 400, lane: 1, delay: 0.7 });
    expect(geysers[1]).toMatchObject({ x: 650, lane: 2, delay: 0.7 });
  });

  it('guards his front during Titan’s Shatter but takes full damage from behind', () => {
    const state = setup();
    const boss = addAsura(state);
    boss.bossPhase = 2;
    boss.hp = boss.maxHp;
    state.player.x = 520;
    startAsuraBossAttack(state, boss, 'titansShatter');
    step(state, 0.7);
    // Yuki's Frostbite crit (18%) would otherwise flake the guarded-hit math.
    const noCrit = vi.spyOn(Math, 'random').mockReturnValue(0.99);
    try {
      const frontHp = boss.hp;
      damageEnemy(state, boss, 100);
      expect(frontHp - boss.hp).toBeLessThan(50);
      state.player.x = boss.x + 180;
      const backHp = boss.hp;
      damageEnemy(state, boss, 100);
      expect(backHp - boss.hp).toBeCloseTo(100);
    } finally {
      noCrit.mockRestore();
    }
  });

  it('unleashes the Thousand-Arm Cataclysm once below 25% HP', () => {
    const state = setup();
    const boss = addAsura(state);
    boss.bossPhase = 2;
    boss.hp = boss.maxHp * 0.2;
    state.player.x = 520;
    step(state, 0.05);
    expect(boss.bossAttack?.kind).toBe('thousandArmCataclysm');
    expect(boss.bossUltimateUsed).toBe(true);
    step(state, 2.0);
    expect(boss.x).toBeCloseTo(480);
    expect(state.bossHazards.filter((hazard) => hazard.kind === 'bladeWave').length).toBeGreaterThanOrEqual(7);
    step(state, 3.6);
    expect(state.bossHazards.some((hazard) => hazard.kind === 'groundShockwave' && hazard.radius === 175)).toBe(true);
    expect(startAsuraBossAttack(state, boss, 'thousandArmCataclysm')).toBe(false);
  });
});

describe('skill tick counts (SB_B02 §5.1 verification)', () => {
  it('ticks Spirit Bloom Barrage repeatedly inside its zone', () => {
    const state = createGameState('lumi', 'story');
    state.spawnIn = 999;
    state.enemies = [];
    const enemy = addEnemy(state, 2000, 560, 1);
    state.player.x = 300;
    state.player.facing = 1;
    expect(startSkill(state, 'spiritBloomBarrage')).toBe(true);
    step(state, 0.2);
    const afterFirstTicks = enemy.hp;
    expect(state.effects.some((effect) => effect.kind === 'spiritBloomBarrage')).toBe(true);
    expect(afterFirstTicks).toBeLessThan(2000);
    step(state, 1.4);
    // 9 damage per 0.3s tick (plus thread blooms) — far more than one cast's worth.
    expect(enemy.hp).toBeLessThan(afterFirstTicks - 25);
  });

  it('pulses Blizzard Tempest on enemies around Yuki', () => {
    const state = setup('yuki');
    const enemy = addEnemy(state, 2000, 380, 1);
    state.player.x = 300;
    state.player.facing = 1;
    expect(startSkill(state, 'blizzardTempest')).toBe(true);
    step(state, 0.2);
    const afterFirstPulse = enemy.hp;
    expect(afterFirstPulse).toBeLessThan(2000);
    step(state, 1.8);
    expect(enemy.hp).toBeLessThan(afterFirstPulse - 35);
  });

  it('lands Flame Wheel up front, then ticks its burning trail', () => {
    const state = setup('ren');
    const enemy = addEnemy(state, 2000, 360, 1);
    state.player.x = 300;
    state.player.facing = 1;
    expect(startSkill(state, 'flameWheel')).toBe(true);
    step(state, 0.15);
    const afterUpfront = enemy.hp;
    expect(afterUpfront).toBe(2000 - SKILL_DEFINITIONS.flameWheel.damage);
    step(state, 0.9);
    expect(enemy.hp).toBeLessThan(afterUpfront - 8);
  });

  it('chains Crackling Barrage across distinct targets', () => {
    const state = createGameState('zeko', 'story');
    state.spawnIn = 999;
    state.enemies = [];
    const first = addEnemy(state, 2000, 420, 1);
    const second = addEnemy(state, 2000, 560, 1);
    const third = addEnemy(state, 2000, 700, 1);
    const fourth = addEnemy(state, 2000, 820, 1);
    state.player.x = 300;
    state.player.facing = 1;
    expect(startSkill(state, 'cracklingBarrage')).toBe(true);
    step(state, 2.0);
    const totalDamage = [first, second, third, fourth].reduce((sum, enemy) => sum + (2000 - enemy.hp), 0);
    expect(first.hp).toBeLessThan(2000);
    expect(second.hp).toBeLessThan(2000);
    expect(totalDamage).toBeGreaterThanOrEqual(72);
  });
});

describe('run statistics (results screen)', () => {
  it('tracks damage dealt, taken and the max combo chain', () => {
    const state = setup('yuki');
    addEnemy(state, 500, 300, 1);
    state.player.x = 260;
    state.player.facing = 1;
    startAttack(state);
    step(state, 0.2);
    expect(state.stats.damageDealt).toBeGreaterThan(0);
    expect(state.stats.maxCombo).toBeGreaterThanOrEqual(1);
    expect(state.stats.comboChain).toBeGreaterThanOrEqual(1);

    const hpBefore = state.player.hp;
    hurtPlayer(state, 7);
    expect(state.player.hp).toBe(hpBefore - 7);
    expect(state.stats.damageTaken).toBe(7);
    // Invulnerability blocks the follow-up hit, so nothing more is recorded.
    hurtPlayer(state, 7);
    expect(state.stats.damageTaken).toBe(7);
  });

  it('counts the killing blow at the HP that remained (death accounting)', () => {
    const state = setup('yuki');
    state.player.hp = 10;
    state.player.inv = 0;
    hurtPlayer(state, 25);
    expect(state.over).toBe(true);
    expect(state.stats.damageTaken).toBe(10);
  });

  it('accounts a full-HP death exactly: damageTaken equals max HP', () => {
    const state = setup('yuki');
    const maxHp = state.player.maxHp;
    state.player.inv = 0;
    hurtPlayer(state, maxHp);
    expect(state.over).toBe(true);
    expect(state.stats.damageTaken).toBe(maxHp);
  });

  it('does not count shield-absorbed damage, only HP actually lost', () => {
    const state = setup('yuki');
    state.player.inv = 0;
    state.player.aegisShield = 50;
    const hpBefore = state.player.hp;
    hurtPlayer(state, 30); // fully absorbed
    expect(state.player.hp).toBe(hpBefore);
    expect(state.stats.damageTaken).toBe(0);

    const state2 = setup('yuki');
    state2.player.inv = 0;
    state2.player.aegisShield = 50;
    hurtPlayer(state2, 80); // 50 absorbed, 30 reaches HP
    expect(state2.player.hp).toBe(hpBefore - 30);
    expect(state2.stats.damageTaken).toBe(30);
  });

  it('expires the combo chain after the 2.2s window', () => {
    const state = setup('yuki');
    state.pet = null; // isolate combo timing from Frost Wisp's assists
    addEnemy(state, 5000, 300, 1);
    state.player.x = 260;
    state.player.facing = 1;
    startAttack(state);
    step(state, 0.2);
    expect(state.stats.comboChain).toBeGreaterThanOrEqual(1);
    step(state, 2.6);
    expect(state.stats.comboChain).toBe(0);
    expect(state.stats.maxCombo).toBeGreaterThanOrEqual(1);
  });

  it('counts skills, ultimates and Shadow Art charge', () => {
    const state = setup('yuki');
    const enemy = addEnemy(state, 2000, 300, 1);
    state.player.x = 260;
    state.player.facing = 1;
    expect(startSkill(state, 'frostCrescent')).toBe(true);
    expect(state.stats.skillsCast).toBe(1);
    step(state, 0.6);
    state.player.energy = 100;
    expect(startUltimate(state)).toBe(true);
    expect(state.stats.ultimatesCast).toBe(1);
    expect(state.stats.skillsCast).toBe(1);
    expect(state.stats.shadowArtCharge).toBeGreaterThan(0);
    expect(enemy).toBeDefined();
  });

  it('breaks kills down into demons and bosses and records exp gained', () => {
    const state = setup('yuki');
    const demon = addEnemy(state, 10, 300, 1);
    const demonXp = demon.xp;
    damageEnemy(state, demon, 9999);
    expect(state.stats.demonsSlain).toBe(1);
    expect(state.stats.bossesSlain).toBe(0);
    // Story pays the difficulty-calibrated share, not a flat 80%.
    expect(state.stats.expGained).toBe(
      Math.round(demonXp * stageRewardScale('story', 1, 'normal')),
    );

    const bossState = setup('yuki');
    const boss = addSamurai(bossState);
    damageEnemy(bossState, boss, 999999);
    expect(bossState.stats.bossesSlain).toBe(1);
    expect(bossState.stats.demonsSlain).toBe(0);
  });

  it('preserves stats at stage clear and resets them on advanceStage', () => {
    const state = setup('yuki');
    state.kills = bossTriggerForState(state);
    const boss = spawnEnemy(state);
    state.player.x = 260;
    state.player.facing = 1;
    damageEnemy(state, boss, 100000);
    step(state, 0.1);
    expect(state.bossDeath).toBeTruthy();
    expect(state.stageCleared).toBe(false);
    for (let i = 0; i < 155; i += 1) step(state, 0.03);
    expect(state.stageCleared).toBe(true);
    expect(state.chapter).toBe(1);
    expect(state.stats.bossesSlain).toBe(1);
    expect(state.stats.damageDealt).toBeGreaterThanOrEqual(100000);
    expect(state.stats.clearTime).toBeGreaterThan(0);
    // Frozen while cleared: stepping changes nothing.
    const frozenTime = state.stats.clearTime;
    step(state, 0.5);
    expect(state.stats.clearTime).toBe(frozenTime);
    expect(state.chapter).toBe(1);

    advanceStage(state);
    expect(state.chapter).toBe(2);
    expect(state.stageCleared).toBe(false);
    expect(state.stats.bossesSlain).toBe(0);
    expect(state.stats.damageDealt).toBe(0);
    expect(state.stats.levelAtStart).toBe(state.player.level);
  });

  it('restartStage resets the current stage in place after defeat', () => {
    const state = setup('yuki');
    state.chapter = 2;
    state.kills = goalFor('story', 2);
    state.player.hp = 1;
    state.player.level = 4;
    hurtPlayer(state, 10);
    expect(state.over).toBe(true);

    restartStage(state);
    expect(state.over).toBe(false);
    expect(state.victory).toBe(false);
    expect(state.chapter).toBe(2);
    expect(state.kills).toBe(goalFor('story', 1));
    expect(state.player.hp).toBe(state.player.maxHp);
    expect(state.player.energy).toBe(0);
    expect(state.enemies).toHaveLength(0);
    expect(state.stats.levelAtStart).toBe(4);
    expect(state.stats.clearTime).toBe(0);
  });
});

function addDragonOni(state: GameState): EnemyStateData {
  state.chapter = 3;
  state.kills = bossTriggerForState(state);
  const boss = spawnEnemy(state);
  Object.assign(boss, {
    x: 650,
    lane: 1,
    speed: 0,
    attackCd: 999,
    state: 'chase',
    timer: 0,
    hp: boss.maxHp,
  });
  state.spawnIn = 999;
  state.player.x = 300;
  state.player.lane = 1;
  state.player.facing = 1;
  state.player.hp = 1000;
  state.player.maxHp = 1000;
  state.player.inv = 0;
  state.player.attack = null;
  state.player.jump = 0;
  state.player.jumpVy = 0;
  return boss;
}

describe('Boss 3: Dragon-Oni, Warlord of the Cursed Storm', () => {
  it('registers the Dragon-Oni model and six VFX atlases', () => {
    expect(Object.keys(DRAGON_ONI_BOSS_ATLASES)).toEqual(Object.keys(DRAGON_ONI_BOSS_SKILLS));
    Object.values(DRAGON_ONI_BOSS_ATLASES).forEach((atlas) => {
      expect(atlas).toMatchObject({ width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512 });
    });
    expect(BOSS_ATLASES.dragononi.file).toBe('boss-3-dragon-oni-atlas-v2.webp');
    expect(Object.values(DRAGON_ONI_BOSS_SKILLS).map((skill) => skill.phase)).toEqual([1, 1, 1, 2, 2, 2]);
  });

  it('spawns for Story stage 3 with calibrated HP and speed', () => {
    const state = setup();
    state.chapter = 3;
    state.kills = bossTriggerForState(state);
    const boss = spawnEnemy(state);
    expect(boss.kind).toBe('boss');
    expect(boss.bossId).toBe('dragononi');
    expect(DRAGON_ONI_STORY_HP).toBe(650); // SB_B05 recalibration (flat 600–650 band)
    expect(boss.maxHp).toBe(DRAGON_ONI_STORY_HP);
    expect(boss.bossPhase).toBe(1);
    expect(boss.speed).toBe(58);
  });

  it('picks phase-one attacks by range band without repeating', () => {
    const state = setup();
    const boss = addDragonOni(state);
    const attackKind = () => boss.bossAttack?.kind;
    const pick = () => {
      boss.bossAttack = undefined;
      boss.bossLastKind = undefined;
      expect(startDragonOniBossAttack(state, boss)).toBe(true);
      return attackKind();
    };
    state.player.x = 600; // point blank → crescent lunge
    expect(pick()).toBe('shadowGlaiveCrescent');
    state.player.x = 350; // mid range → dive gap-closer
    expect(pick()).toBe('stormGlaiveDive');
    state.player.x = 100; // far → maw projection
    expect(pick()).toBe('draconicMaw');

    // Anti-repeat: far again right after a maw picks the next band instead.
    boss.bossAttack = undefined;
    expect(startDragonOniBossAttack(state, boss)).toBe(true);
    expect(attackKind()).not.toBe('draconicMaw');
  });

  it('rejects phase-mismatched attack requests', () => {
    const state = setup();
    const boss = addDragonOni(state);
    expect(startDragonOniBossAttack(state, boss, 'twinVortex')).toBe(false);
    boss.bossPhase = 2;
    expect(startDragonOniBossAttack(state, boss, 'draconicMaw')).toBe(false);
    expect(startDragonOniBossAttack(state, boss, 'twinVortex')).toBe(true);
  });

  it('awakens the Cursed Storm at 50% HP and enters punishable recovery', () => {
    const state = setup();
    const boss = addDragonOni(state);
    damageEnemy(state, boss, boss.maxHp * 0.5);
    expect(boss.bossPhase).toBe(2);
    expect(boss.bossTransition).toBeGreaterThan(0);
    expect(boss.bossAttack).toBeUndefined();
    expect(state.banner).toBe('Cursed Storm Awakening');
  });

  it('lunges with Shadow-Glaive Crescent and lays shadow waves', () => {
    const state = setup();
    const boss = addDragonOni(state);
    expect(startDragonOniBossAttack(state, boss, 'shadowGlaiveCrescent')).toBe(true);
    step(state, 1.05); // windup 0.7 + active 0.35
    expect(boss.x).toBeLessThan(650 - 60); // closed distance during the lunge
    const waves = state.bossHazards.filter((hazard) => hazard.kind === 'shadowWave');
    expect(waves.length).toBeGreaterThanOrEqual(3);
    expect(waves.every((hazard) => hazard.lane === boss.lane)).toBe(true);
  });

  it('surges the Draconic Maw across his lane in staggered waves', () => {
    const state = setup();
    const boss = addDragonOni(state);
    expect(startDragonOniBossAttack(state, boss, 'draconicMaw')).toBe(true);
    step(state, 0.95);
    const surges = state.bossHazards.filter((hazard) => hazard.kind === 'dragonMaw');
    expect(surges.length).toBe(5);
    expect(surges.every((hazard) => hazard.lane === boss.lane && hazard.damage === 16)).toBe(true);
    const delays = surges.map((hazard) => hazard.delay);
    expect(delays).toEqual([...delays].sort((a, b) => a - b));
  });

  it('dives to the marked position and electrifies the landing', () => {
    const state = setup();
    const boss = addDragonOni(state);
    state.player.x = 320;
    expect(startDragonOniBossAttack(state, boss, 'stormGlaiveDive')).toBe(true);
    step(state, 1.3); // windup 0.75 + dive 0.45 + margin
    expect(Math.abs(boss.x - 320)).toBeLessThan(35);
    expect(boss.bossAttack?.airHeight ?? 0).toBe(0);
    const trail = state.bossHazards.filter((hazard) => hazard.kind === 'stormTrail');
    expect(trail.length).toBeGreaterThanOrEqual(1);
    expect(trail[0].lane).toBe(boss.lane);
  });

  it('Twin Abyssal Vortex pulls a grounded hunter inward before orb volleys', () => {
    const state = setup();
    const boss = addDragonOni(state);
    boss.bossPhase = 2;
    expect(startDragonOniBossAttack(state, boss, 'twinVortex')).toBe(true);
    step(state, 0.95);
    const vortices = state.bossHazards.filter((hazard) => hazard.kind === 'abyssalVortex');
    expect(vortices).toHaveLength(2);
    expect(vortices.every((hazard) => hazard.damage === 0)).toBe(true);

    state.player.x = 430;
    state.player.lane = 1;
    state.player.jump = 0;
    state.player.jumpVy = 0;
    step(state, 0.4);
    expect(state.player.x).toBeLessThan(400); // dragged toward the 316px vortex

    step(state, 0.6);
    expect(state.bossHazards.some((hazard) => hazard.kind === 'stormOrb')).toBe(true);
  });

  it('Obsidian Fang Eruption rings immediately and telegraphs spikes with a fuse', () => {
    const state = setup();
    const boss = addDragonOni(state);
    boss.bossPhase = 2;
    expect(startDragonOniBossAttack(state, boss, 'obsidianFangs')).toBe(true);
    step(state, 0.9);
    expect(state.bossHazards.some((hazard) => hazard.kind === 'obsidianRing')).toBe(true);
    const spikes = state.bossHazards.filter((hazard) => hazard.kind === 'obsidianSpike');
    expect(spikes.length).toBeGreaterThanOrEqual(4);
    expect(spikes.every((hazard) => hazard.delay === 0.85 && hazard.damage === 16)).toBe(true);
  });

  it('Crescent Eclipse ascends, strikes lightning lanes, then crashes at center — once', () => {
    const state = setup();
    const boss = addDragonOni(state);
    boss.bossPhase = 2;
    boss.hp = boss.maxHp * 0.2;
    expect(startDragonOniBossAttack(state, boss, 'crescentEclipse')).toBe(true);
    expect(boss.bossUltimateUsed).toBe(true);
    step(state, 0.8);
    expect(boss.bossAttack?.airHeight ?? 0).toBeGreaterThan(40); // ascending during windup
    step(state, 2.4); // total 3.2s: past the first bolt volley (active 1.5)
    const bolts = state.bossHazards.filter((hazard) => hazard.kind === 'eclipseBolt');
    expect(bolts.length).toBeGreaterThanOrEqual(3);
    step(state, 2.65); // total 5.85s: just past the active-4.1 center crash
    expect(state.bossHazards.some((hazard) => hazard.kind === 'obsidianRing')).toBe(true);
    boss.bossAttack = undefined;
    expect(startDragonOniBossAttack(state, boss, 'crescentEclipse')).toBe(false);
  });
});

describe('SB_B03 verification (jump physics + aerial answers)', () => {
  it('jumps higher and longer than the calibration model assumed', () => {
    const state = setup('yuki');
    expect(startJump(state)).toBe(true);
    let apex = 0;
    let frames = 0;
    for (let i = 0; i < 90; i += 1) {
      step(state, 1 / 60);
      frames += 1;
      apex = Math.max(apex, state.player.jump);
      if (state.player.jump === 0 && state.player.jumpVy === 0) break;
    }
    // Shipped: vy 330 / gravity 900 → ~60px apex, ~0.73s airtime.
    // The 34px line is the low-hazard jump-clear threshold (ASURA_JUMP_CLEAR).
    expect(apex).toBeGreaterThan(34);
    expect(frames / 60).toBeGreaterThan(0.55);
  });

  it('low Dragon-Oni hazards hit a grounded hunter but not one above the clear line', () => {
    const grounded = setup('yuki');
    grounded.player.x = 400;
    grounded.player.lane = 1;
    grounded.player.jump = 0;
    grounded.player.jumpVy = 0;
    const hpBefore = grounded.player.hp;
    grounded.bossHazards.push({ kind: 'obsidianSpike', x: 400, lane: 1, time: 0, delay: 0, duration: 0.5, radius: 56, damage: 16, hit: false });
    step(grounded, 0.05);
    expect(grounded.player.hp).toBe(hpBefore - 16);

    const airborne = setup('yuki');
    airborne.player.x = 400;
    airborne.player.lane = 1;
    airborne.player.jump = 50;
    airborne.player.jumpVy = 0;
    const hpAir = airborne.player.hp;
    airborne.bossHazards.push({ kind: 'obsidianRing', x: 400, lane: 1, time: 0, delay: 0, duration: 0.45, radius: 195, damage: 12, hit: false });
    step(airborne, 0.05);
    expect(airborne.player.hp).toBe(hpAir);
  });

  it('keeps Dragon-Oni hittable while airborne (no melee denial in shipped code)', () => {
    const state = setup('yuki');
    const boss = addDragonOni(state);
    boss.x = 400;
    state.player.x = 330;
    boss.bossAttack = {
      kind: 'stormGlaiveDive', time: 0.4, duration: 1.9, windup: 0.75, facing: -1,
      targetX: 300, targetLane: 1, startX: 650, startLane: 1, hit: false, pulse: 0, step: 0, airHeight: 120,
    };
    const hpBefore = boss.hp;
    startAttack(state);
    step(state, 0.2);
    expect(boss.hp).toBeLessThan(hpBefore);
  });
});
function addDemonGod(state: GameState): EnemyStateData {
  state.chapter = 4;
  state.kills = bossTriggerForState(state);
  const boss = spawnEnemy(state);
  Object.assign(boss, {
    x: 650,
    lane: 1,
    speed: 0,
    attackCd: 999,
    state: 'chase',
    timer: 0,
    hp: boss.maxHp,
  });
  state.spawnIn = 999;
  state.player.x = 300;
  state.player.lane = 1;
  state.player.facing = 1;
  state.player.hp = 1000;
  state.player.maxHp = 1000;
  state.player.inv = 0;
  state.player.attack = null;
  state.player.jump = 0;
  state.player.jumpVy = 0;
  return boss;
}

describe('Demon God sovereign boss (Stage 4)', () => {
  it('spawns tuned at the 600 HP ramp anchor with all six VFX atlases', () => {
    const state = setup();
    const boss = addDemonGod(state);
    expect(boss.bossId).toBe('demongod');
    expect(DEMON_GOD_STORY_HP).toBe(600); // SB_B05 recalibration keeps Demon God at 600
    expect(boss.maxHp).toBe(DEMON_GOD_STORY_HP);
    expect(boss.bossPhase).toBe(1);
    expect(Object.keys(DEMON_GOD_BOSS_ATLASES).sort())
      .toEqual(Object.keys(DEMON_GOD_BOSS_SKILLS).sort());
    expect(Object.values(DEMON_GOD_BOSS_ATLASES).every((atlas) =>
      atlas.width === 2048 && atlas.height === 2048 && atlas.columns === 4 && atlas.rows === 4 && atlas.cellSize === 512)).toBe(true);
  });

  it('gates phase-2 skills until Blood Eclipse Ascension', () => {
    const state = setup();
    const boss = addDemonGod(state);
    expect(startDemonGodBossAttack(state, boss, 'crimsonBarrage')).toBe(false);
    expect(startDemonGodBossAttack(state, boss, 'abyssRiftSnare')).toBe(false);
    expect(startDemonGodBossAttack(state, boss, 'bloodEclipseCataclysm')).toBe(false);
    expect(startDemonGodBossAttack(state, boss, 'bloodMoonCrescent')).toBe(true);
  });

  it('picks the phase-1 skill by range band', () => {
    const state = setup();
    const boss = addDemonGod(state);
    state.player.x = 60; // far → judgment plunge
    expect(startDemonGodBossAttack(state, boss)).toBe(true);
    expect(boss.bossAttack?.kind).toBe('judgmentPlunge');

    const state2 = setup();
    const boss2 = addDemonGod(state2);
    state2.player.x = 620; // close → abyssal glide
    state2.player.lane = 1;
    expect(startDemonGodBossAttack(state2, boss2)).toBe(true);
    expect(boss2.bossAttack?.kind).toBe('abyssalGlide');
  });

  it('lets a timed heavy parry break the Abyssal Eclipse Glide sweep', () => {
    const state = setup();
    const boss = addDemonGod(state);
    state.player.x = 480;
    state.player.lane = 1;
    state.player.facing = 1;
    expect(startDemonGodBossAttack(state, boss, 'abyssalGlide')).toBe(true);
    step(state, 0.65);
    expect(startAttack(state, 'heavy')).toBe(true);
    if (state.player.attack) state.player.attack.hit = true;
    step(state, 0.3);
    expect(boss.bossAttack).toBeUndefined();
    expect(state.player.hp).toBe(1000);
    expect(state.texts.some((text) => text.text.includes('Parried'))).toBe(true);
  });

  it('lays delayed afterimage slashes behind the glide', () => {
    const state = setup();
    const boss = addDemonGod(state);
    state.player.x = 900; // out of the sweep's way, inside its trail
    expect(startDemonGodBossAttack(state, boss, 'abyssalGlide')).toBe(true);
    step(state, 1.2); // windup 0.65 + active 0.55
    const afterimages = state.bossHazards.filter((hazard) => hazard.kind === 'shadowWave');
    expect(afterimages.length).toBe(3);
  });

  it('sends the Blood-Moon ground wave after the horizontal arc', () => {
    const state = setup();
    const boss = addDemonGod(state);
    state.player.x = 900;
    expect(startDemonGodBossAttack(state, boss, 'bloodMoonCrescent')).toBe(true);
    step(state, 1.2); // windup 0.8 + active 0.4
    const waves = state.bossHazards.filter((hazard) => hazard.kind === 'bloodWave');
    expect(waves.length).toBeGreaterThanOrEqual(5);
    expect(waves.every((hazard) => hazard.lane === 1)).toBe(true);
  });

  it('erupts the Judgment Plunge crystal bloom on the marked floor', () => {
    const state = setup();
    const boss = addDemonGod(state);
    state.player.x = 650;
    state.player.lane = 1;
    expect(startDemonGodBossAttack(state, boss, 'judgmentPlunge')).toBe(true);
    step(state, 1.3); // windup 0.9 + descent 0.35 + a beat
    const crystals = state.bossHazards.filter((hazard) => hazard.kind === 'bloodCrystal');
    expect(crystals.length).toBeGreaterThanOrEqual(5);
    expect(state.player.hp).toBeLessThan(1000);
  });

  it('lets a real jump clear low Demon God hazards but not a grounded hunter', () => {
    const state = setup();
    addDemonGod(state);
    state.player.x = 480;
    state.player.lane = 1;
    state.player.inv = 0;
    state.player.jump = 0;
    state.bossHazards.push({
      kind: 'bloodCrystal', x: 480, lane: 1, time: 0.1, delay: 0, duration: 0.5, radius: 58, damage: 14, hit: false,
    });
    step(state, 0.05);
    expect(state.player.hp).toBeLessThan(1000);

    const state2 = setup();
    addDemonGod(state2);
    state2.player.x = 480;
    state2.player.lane = 1;
    state2.player.inv = 0;
    state2.player.jump = 80;
    state2.bossHazards.push({
      kind: 'bloodCrystal', x: 480, lane: 1, time: 0.1, delay: 0, duration: 0.5, radius: 58, damage: 14, hit: false,
    });
    step(state2, 0.05);
    expect(state2.player.hp).toBe(1000);
  });

  it('drags a grounded hunter toward the abyss rift heart', () => {
    const state = setup();
    addDemonGod(state);
    state.player.x = 430;
    state.player.lane = 1;
    state.player.jump = 0;
    state.bossHazards.push({
      kind: 'abyssRift', x: 300, lane: 1, time: 0.1, delay: 0, duration: 1.05, radius: 150, damage: 0, hit: true, facing: 1,
    });
    step(state, 0.15);
    expect(state.player.x).toBeLessThan(430);
  });

  it('ascends at 50% HP and opens the Cataclysm at 25% HP with all beats', () => {
    const state = setup();
    const boss = addDemonGod(state);
    damageEnemy(state, boss, boss.maxHp * 0.55);
    expect(boss.bossPhase).toBe(2);
    expect(boss.bossTransition).toBeGreaterThan(0);
    expect(boss.bossAttack).toBeUndefined();
    expect(state.banner).toBe('Blood Eclipse Ascension');

    step(state, 1.6); // transition recovery ends
    boss.hp = boss.maxHp * 0.2;
    step(state, 0.2);
    expect(boss.bossAttack?.kind).toBe('bloodEclipseCataclysm');

    state.player.x = 60; // outer edge: safe from the center pillar
    step(state, 2.0); // windup 1.7 + active 0.3
    const pillar = state.bossHazards.find((hazard) => hazard.kind === 'bloodBolt' && hazard.radius > 100);
    expect(pillar?.x).toBe(GAME_WIDTH / 2);

    step(state, 1.5); // active ~1.8: side bolts have fired
    const sideBolts = state.bossHazards.filter((hazard) => hazard.kind === 'bloodBolt' && hazard.radius < 100);
    expect(sideBolts.length).toBeGreaterThanOrEqual(2);

    // Outward crystal shatter: eight crystals in four staggered inner/outer
    // pairs. Each lives 0.5s, so the outer pairs have already burst by the end
    // of the beat — sample the whole window instead of one instant.
    let peakCrystals = 0;
    for (let i = 0; i < 26; i += 1) {
      step(state, 0.05);
      peakCrystals = Math.max(
        peakCrystals,
        state.bossHazards.filter((hazard) => hazard.kind === 'bloodCrystal').length,
      );
    }
    expect(peakCrystals).toBeGreaterThanOrEqual(8);

    step(state, 0.8); // active ~4.1: shockwave ring (alive 3.9-4.4, attack ends 4.3)
    const ring = state.bossHazards.find((hazard) => hazard.kind === 'obsidianRing');
    expect(ring).toBeTruthy();
  });
});

describe('SB_B04 verification (HP anchor + flight tax)', () => {
  it('pins the Demon God Story HP anchor at 600', () => {
    const state = setup();
    const boss = addDemonGod(state);
    expect(DEMON_GOD_STORY_HP).toBe(600);
    expect(boss.maxHp).toBe(600);
  });

  it('lets melee strike the Demon God while he climbs for the Judgment Plunge', () => {
    // SB_B04's flight-tax finding assumes melee cannot hit an airborne boss.
    // The shipped game has no such rule (verified for Dragon-Oni in SB_B03):
    // airHeight only moves sprites, so Zeko's tempo kit is never denied.
    const state = setup();
    const boss = addDemonGod(state);
    state.player.x = 600;
    state.player.lane = 1;
    state.player.facing = 1;
    expect(startDemonGodBossAttack(state, boss, 'judgmentPlunge')).toBe(true);
    step(state, 0.5); // mid-climb toward the marked spot
    expect(boss.bossAttack?.airHeight).toBeGreaterThan(80);
    const hpBefore = boss.hp;
    expect(startAttack(state)).toBe(true);
    step(state, 0.2);
    expect(boss.hp).toBeLessThan(hpBefore);
  });

  it('hovers airborne during the Glide windup too', () => {
    const state = setup();
    const boss = addDemonGod(state);
    state.player.x = 620;
    state.player.lane = 1;
    expect(startDemonGodBossAttack(state, boss, 'abyssalGlide')).toBe(true);
    step(state, 0.35); // halfway through the 0.65s windup
    expect(boss.bossAttack?.airHeight).toBeGreaterThan(0);
  });
});

describe('SB_B08b_Corrections hero attack timing', () => {
  it('sets Yuki light attack duration to 0.30s while keeping Theo at 0.34s', () => {
    const yuki = createGameState('yuki', 'story');
    expect(startAttack(yuki, 'light')).toBe(true);
    expect(yuki.player.attack?.duration).toBeCloseTo(0.3, 5);

    const theo = createGameState('theo', 'story');
    expect(startAttack(theo, 'light')).toBe(true);
    expect(theo.player.attack?.duration).toBeCloseTo(0.34, 5);
  });
});

describe('Boss skill timing & hitbox audit fixes', () => {
  it('gives Kitsune Requiem, Dragon-Oni Twin Vortex, and Asura Cataclysm enough active time for every step', () => {
    expect(KITSUNE_BOSS_SKILLS.kitsuneRequiem.duration - KITSUNE_BOSS_SKILLS.kitsuneRequiem.windup).toBeGreaterThanOrEqual(2.8);
    expect(DRAGON_ONI_BOSS_SKILLS.twinVortex.duration - DRAGON_ONI_BOSS_SKILLS.twinVortex.windup).toBeGreaterThanOrEqual(2.1);
    expect(ASURA_BOSS_SKILLS.thousandArmCataclysm.duration - ASURA_BOSS_SKILLS.thousandArmCataclysm.windup).toBeGreaterThanOrEqual(4.3);
  });

  it('prevents Samurai corruptedCharge from double-hitting after a mid-charge hit', () => {
    const state = setup();
    const boss = addSamurai(state);
    boss.x = 400;
    boss.lane = 1;
    state.player.x = 450;
    state.player.lane = 1;
    const hpStart = state.player.hp;
    expect(startSamuraiBossAttack(state, boss, 'corruptedCharge')).toBe(true);
    step(state, 0.72); // triggers mid-charge collision
    const hpAfterFirstHit = state.player.hp;
    expect(hpAfterFirstHit).toBeLessThan(hpStart);
    state.player.inv = 0; // simulate i-frames expiring before the end slam
    step(state, 0.85);
    expect(state.player.hp).toBe(hpAfterFirstHit);
  });

  it('retires Arachnid crimsonCrossWave once it reaches the arena wall', () => {
    const state = setup();
    state.bossHazards.push({
      kind: 'crimsonCrossWave',
      x: GAME_WIDTH - 30,
      lane: 1,
      time: 0.05,
      delay: 0.02,
      duration: 1.0,
      radius: 56,
      damage: 12,
      facing: 1,
      vx: 400,
      hit: false,
    });
    step(state, 0.03);
    expect(state.bossHazards.some((h) => h.kind === 'crimsonCrossWave')).toBe(false);
  });
});

describe('particle budget', () => {
  it('caps particles so ult spam cannot spiral frame cost', () => {
    const state = setup();
    burst(state, 100, 100, '#ffffff', 1000);
    expect(state.particles.length).toBeLessThanOrEqual(280); // MAX_PARTICLES
    // Direct pushes that bypass burst() are trimmed each frame, oldest first.
    for (let i = 0; i < 400; i += 1) {
      state.particles.push({ x: 0, y: 0, vx: 0, vy: 0, life: 5, max: 5, color: '#ffffff', size: 3 });
    }
    step(state, 1 / 60);
    expect(state.particles.length).toBeLessThanOrEqual(280);
  });
});

describe('monster gear drops', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('banks drops on lucky kills and caps at five per run', () => {
    vi.spyOn(Math, 'random').mockImplementation(() => 0);
    const state = setup();
    for (let i = 0; i < 8; i += 1) {
      killEnemy(state, addEnemy(state));
    }
    expect(state.gearDrops).toHaveLength(5);
    expect(EQUIP_CATALOG.some((t) => t.id === state.gearDrops?.[0].id)).toBe(true);
  });

  it('banks nothing on unlucky kills', () => {
    vi.spyOn(Math, 'random').mockImplementation(() => 0.99);
    const state = setup();
    killEnemy(state, addEnemy(state));
    expect(state.gearDrops ?? []).toHaveLength(0);
  });

  it('never drops from stage bosses or in the Training Dojo', () => {
    vi.spyOn(Math, 'random').mockImplementation(() => 0);
    const bossState = setup();
    const boss = addEnemy(bossState);
    boss.kind = 'boss';
    killEnemy(bossState, boss);
    expect(bossState.gearDrops ?? []).toHaveLength(0);

    const dojo = createGameState('yuki', 'training');
    dojo.spawnIn = 999;
    dojo.enemies = [];
    killEnemy(dojo, addEnemy(dojo));
    expect(dojo.gearDrops ?? []).toHaveLength(0);
  });

  it('banks Calamity Echo drops through the early-return kill path', () => {
    vi.spyOn(Math, 'random').mockImplementation(() => 0);
    const state = setup();
    const echo = addEnemy(state);
    echo.calamityEcho = true;
    killEnemy(state, echo);
    expect(state.gearDrops).toHaveLength(1);
  });
});
