import { describe, expect, it } from 'vitest';
import {
  ATLASES,
  CELESTIAL_SOUL_WEAVER,
  CHARACTERS,
  HERO_SKILL_IDS,
  LUMI_SKILL_ATLASES,
  LUMI_SKILLS,
  SKILL_ATLASES,
  SKILL_DEFINITIONS,
  SPIRIT_THREAD,
} from './config';
import {
  applySpiritThread,
  basicHit,
  createGameState,
  hasSpiritThread,
  skillCooldown,
  spawnEnemy,
  startAttack,
  startSkill,
  startUltimate,
  updateGame,
} from './simulation';
import type { CharacterId, EnemyStateData, GameState, InputState } from './types';

const idleInput: InputState = { left: false, right: false, up: false, down: false };

function step(state: GameState, seconds: number): void {
  const frames = Math.ceil(seconds / (1 / 60));
  for (let i = 0; i < frames; i += 1) updateGame(state, 1 / 60, idleInput);
}

function setup(char: CharacterId = 'lumi'): GameState {
  const state = createGameState(char, 'story');
  state.spawnIn = 999;
  state.enemies = [];
  state.player.x = 300;
  state.player.lane = 1;
  state.player.facing = 1;
  state.player.inv = 0;
  state.player.attack = null;
  state.player.queued = false;
  state.player.jump = 0;
  state.player.jumpVy = 0;
  return state;
}

function addEnemy(state: GameState, hp = 1000, x = 400, lane = 1): EnemyStateData {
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
    state: 'recover',
    timer: 999,
    slow: 0,
    freeze: 0,
    burn: 0,
    burnTick: 0.5,
    igniteStacks: 0,
    staticStacks: 0,
    staticTimer: 0,
    threadTimer: 0,
    stun: 0,
    dead: false,
  });
  return enemy;
}

describe('Lumi roster and Spirit Thread', () => {
  it('adds a fragile long-range fourth hunter with the supplied atlas', () => {
    expect(Object.keys(CHARACTERS)).toEqual(['yuki', 'ren', 'zeko', 'lumi', 'theo', 'vexa']);
    expect(CHARACTERS.lumi.hp).toBeLessThan(CHARACTERS.zeko.hp);
    expect(CHARACTERS.lumi.range).toBeGreaterThan(CHARACTERS.ren.range);
    expect(HERO_SKILL_IDS.lumi).toEqual(['astralPierce', 'spiritBloomBarrage', 'faerieWard']);
    expect(ATLASES.lumi).toMatchObject({
      file: 'lumi-spirit-weaver-spritesheet.webp',
      width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
    });
    expect(ATLASES.lumi.rowMap).toEqual({ idle: 0, run: 1, attack: 2, special: 3 });
    expect(SKILL_DEFINITIONS.astralPierce.name).toBe('Astral Pierce');
    expect(SKILL_DEFINITIONS.spiritBloomBarrage.name).toBe('Spirit Bloom Barrage');
    expect(SKILL_DEFINITIONS.faerieWard.name).toBe('Faerie Ward');
    expect(Object.keys(LUMI_SKILL_ATLASES)).toEqual([
      'spiritArrow', 'tridentShot', 'astralPierce', 'spiritBloomBarrage', 'faerieWard', 'celestialSoulWeaver',
    ]);
    expect(SKILL_ATLASES.spiritArrow.file).toBe('lumi-spirit-arrow-atlas.webp');
    expect(SKILL_ATLASES.tridentShot.file).toBe('lumi-trident-shot-atlas.webp');
    expect(SKILL_ATLASES.astralPierce.file).toBe('lumi-astral-pierce-atlas-v2.webp');
    expect(SKILL_ATLASES.spiritBloomBarrage.file).toBe('lumi-spirit-bloom-barrage-atlas-v2.webp');
    expect(SKILL_ATLASES.faerieWard.file).toBe('lumi-faerie-ward-atlas-v2.webp');
    expect(SKILL_ATLASES.celestialSoulWeaver.file).toBe('lumi-celestial-soul-weaver-atlas-v2.webp');
    Object.values(LUMI_SKILL_ATLASES).forEach((atlas) => {
      expect(atlas).toMatchObject({ width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512 });
    });
    expect(CELESTIAL_SOUL_WEAVER).toMatchObject({ damage: 58, stun: 2 });
  });

  it('plants a thread that amplifies damage taken, slows movement, then expires', () => {
    const state = setup();
    const enemy = addEnemy(state, 1000, 400);
    applySpiritThread(state, enemy);
    expect(hasSpiritThread(enemy)).toBe(true);
    const threadedHp = enemy.hp;
    basicHit(state, 1, 'light');
    step(state, 0.5);
    // Basic arrow damage (9 + 3) amplified by the thread, then the hit blooms it.
    expect(threadedHp - enemy.hp).toBeGreaterThan(20);
    expect(hasSpiritThread(enemy)).toBe(false);

    const control = setup();
    const plain = addEnemy(control, 1000, 400);
    const plainHp = plain.hp;
    basicHit(control, 1, 'light');
    step(control, 0.35);
    expect(plainHp - plain.hp).toBeCloseTo(12);
    expect(hasSpiritThread(plain)).toBe(true);

    const mover = addEnemy(state, 1000, 700);
    mover.speed = 100;
    mover.state = 'chase';
    mover.timer = 0;
    applySpiritThread(state, mover);
    const moverStart = mover.x;
    step(state, 1);
    // 100 speed over 1s at the 15% thread slow leaves roughly 85px of travel.
    expect(moverStart - mover.x).toBeLessThan(95);
    expect(moverStart - mover.x).toBeGreaterThan(75);

    const expiring = addEnemy(state, 1000, 600);
    applySpiritThread(state, expiring);
    step(state, SPIRIT_THREAD.duration + 0.5);
    expect(hasSpiritThread(expiring)).toBe(false);
  });

  it('blooms a threaded target: burst damage, splash thread spread, and energy refund', () => {
    const state = setup();
    const source = addEnemy(state, 1000, 400);
    const neighbour = addEnemy(state, 1000, 470);
    applySpiritThread(state, source);
    state.player.energy = 50;
    basicHit(state, 1, 'light');
    step(state, 0.5);
    expect(source.hp).toBeLessThan(1000 - 20);
    expect(hasSpiritThread(source)).toBe(false);
    expect(neighbour.hp).toBeLessThan(1000);
    expect(hasSpiritThread(neighbour)).toBe(true);
    // +6 when the arrow first lands, +3 for the bloom itself.
    expect(state.player.energy).toBe(59);
    expect(state.effects.some((effect) => effect.kind === 'spiritBloom')).toBe(true);
  });

  it('empowers every fourth landed basic into a Trident Shot that threads the fan', () => {
    const state = setup();
    const main = addEnemy(state, 5000, 400, 1);
    const adjacent = addEnemy(state, 1000, 450, 0);
    for (let i = 0; i < 3; i += 1) {
      main.threadTimer = 0;
      basicHit(state, 1, 'light');
    }
    expect(adjacent.hp).toBe(1000);
    expect(hasSpiritThread(adjacent)).toBe(false);
    main.threadTimer = 0;
    basicHit(state, 1, 'light');
    step(state, 0.25);
    expect(state.player.basicAttackCount).toBe(4);
    expect(adjacent.hp).toBeLessThan(1000);
    expect(hasSpiritThread(adjacent)).toBe(true);
    expect(state.effects.some((effect) => effect.kind === 'tridentShot')).toBe(true);
  });

  it('looses a visible travelling Spirit Arrow on every basic swing, hit or miss', () => {
    const hitState = setup();
    addEnemy(hitState, 1000, 400);
    basicHit(hitState, 1, 'light');
    const arrow = hitState.effects.find((effect) => effect.kind === 'spiritArrow');
    expect(arrow).toBeDefined();
    expect(hitState.player.basicAttackCount).toBe(1);
    const arrowStartX = arrow!.x;
    step(hitState, 0.2);
    expect(arrow!.x).toBeGreaterThan(arrowStartX + 120);

    const missState = setup();
    addEnemy(missState, 1000, 850);
    basicHit(missState, 1, 'light');
    expect(missState.effects.some((effect) => effect.kind === 'spiritArrow')).toBe(true);
    expect(missState.player.basicAttackCount).toBe(0);

    const heavyState = setup();
    addEnemy(heavyState, 1000, 400);
    basicHit(heavyState, 0, 'heavy');
    expect(heavyState.effects.some((effect) => effect.kind === 'spiritArrow')).toBe(true);
  });

  it('hits on contact at long range and pierces down the lane', () => {
    const state = setup();
    const near = addEnemy(state, 1000, 520, 1);
    const far = addEnemy(state, 1000, 680, 1);
    const neighbourLane = addEnemy(state, 1000, 560, 0);
    basicHit(state, 1, 'light');
    // No instant damage: the arrow still has to fly to its targets.
    expect(near.hp).toBe(1000);
    step(state, 0.5);
    expect(near.hp).toBeLessThan(1000);
    expect(far.hp).toBeLessThan(1000);
    expect(neighbourLane.hp).toBe(1000);
    expect(hasSpiritThread(near)).toBe(true);
    expect(hasSpiritThread(far)).toBe(true);
  });

  it('enforces an arrow cooldown between Spirit Arrow shots', () => {
    const state = setup();
    addEnemy(state, 1000, 400);
    expect(startAttack(state, 'light')).toBe(true);
    step(state, 0.5);
    // The arrow loosed at hitAt (0.22s) started a 0.5s cooldown, so an immediate
    // second shot is refused (but buffered) even though the animation ended.
    expect(state.player.arrowCd).toBeGreaterThan(0.05);
    expect(startAttack(state, 'light')).toBe(false);
    step(state, 0.3);
    // Once the cooldown expires the buffered shot fires on its own.
    expect(state.player.attack?.kind).toBe('light');
  });
});

describe('Lumi skill kit', () => {
  it('pierces the lane with Astral Pierce, applies a thread, and opens the starlight trail', () => {
    const state = setup();
    const enemy = addEnemy(state, 1000, 600);
    expect(startSkill(state, 'astralPierce')).toBe(true);
    expect(skillCooldown(state, 'astralPierce')).toBe(LUMI_SKILLS.astralPierce.cooldown);
    step(state, 0.9);
    expect(enemy.hp).toBeLessThanOrEqual(1000 - LUMI_SKILLS.astralPierce.damage);
    expect(hasSpiritThread(enemy)).toBe(true);
    expect(state.player.starlightTimer).toBeGreaterThan(0);
  });

  it('rains Spirit Bloom Barrage over a fixed zone: ticks, slows, and blooms marked demons', () => {
    const state = setup();
    const enemy = addEnemy(state, 2000, 600);
    applySpiritThread(state, enemy);
    expect(startSkill(state, 'spiritBloomBarrage')).toBe(true);
    step(state, 0.35);
    expect(enemy.hp).toBeLessThan(2000 - LUMI_SKILLS.spiritBloomBarrage.damage * 2);
    expect(enemy.slow).toBeGreaterThan(0);
    expect(state.effects.some((effect) => effect.kind === 'spiritBloomBarrage')).toBe(true);
    expect(state.effects.some((effect) => effect.kind === 'spiritBloom')).toBe(true);
  });

  it('floats backwards with Faerie Ward and bursts the glyph on contact', () => {
    const state = setup();
    const enemy = addEnemy(state, 1000, 700);
    expect(startSkill(state, 'faerieWard')).toBe(true);
    step(state, 0.15);
    expect(state.player.x).toBeLessThan(300 - 100);
    expect(state.player.inv).toBeGreaterThan(0);
    const glyph = state.effects.find((effect) => effect.kind === 'faerieWard');
    expect(glyph?.x).toBe(300);
    enemy.x = 330;
    const hp = enemy.hp;
    step(state, 0.1);
    expect(enemy.hp).toBeLessThan(hp);
    expect(enemy.x).toBeGreaterThan(330);
  });

  it('weaves the whole battlefield in the ultimate, blooming threads and stunning survivors', () => {
    const state = setup();
    const near = addEnemy(state, 2000, 400, 1);
    const far = addEnemy(state, 2000, 850, 0);
    applySpiritThread(state, near);
    applySpiritThread(state, far);
    state.player.energy = 100;
    expect(startUltimate(state)).toBe(true);
    step(state, 1.3);
    expect(near.hp).toBeLessThan(2000);
    expect(far.hp).toBeLessThan(2000);
    expect(hasSpiritThread(near)).toBe(false);
    expect(hasSpiritThread(far)).toBe(false);
    // Stun decays from the 1.0s channel point, so ~0.3s has already elapsed by assertion time.
    expect(near.stun).toBeGreaterThan(CELESTIAL_SOUL_WEAVER.stun - 0.5);
    expect(far.stun).toBeGreaterThan(CELESTIAL_SOUL_WEAVER.stun - 0.5);
    expect(state.player.energy).toBeLessThan(10);
    expect(state.effects.some((effect) => effect.kind === 'celestialSoulWeaver')).toBe(true);
  });

  it('hovers over small ground hazards but not over fire pillars', () => {
    const lumi = setup();
    lumi.bossHazards.push({
      kind: 'groundShockwave', x: lumi.player.x, lane: lumi.player.lane,
      time: 0, delay: 0, duration: 1, radius: 100, damage: 15, hit: false,
    });
    const hpBefore = lumi.player.hp;
    step(lumi, 0.2);
    expect(lumi.player.hp).toBe(hpBefore);

    const yuki = setup('yuki');
    yuki.bossHazards.push({
      kind: 'groundShockwave', x: yuki.player.x, lane: yuki.player.lane,
      time: 0, delay: 0, duration: 1, radius: 100, damage: 15, hit: false,
    });
    step(yuki, 0.2);
    expect(yuki.player.hp).toBeLessThan(yuki.player.maxHp);

    const pillar = setup();
    pillar.bossHazards.push({
      kind: 'firePillar', x: pillar.player.x, lane: pillar.player.lane,
      time: 0, delay: 0, duration: 1, radius: 80, damage: 15, hit: false,
    });
    step(pillar, 0.2);
    expect(pillar.player.hp).toBeLessThan(pillar.player.maxHp);
  });

  it('does not let other hunters use Lumi skills or Lumi use theirs', () => {
    const lumi = setup();
    const yuki = setup('yuki');
    const enemy = addEnemy(yuki);
    applySpiritThread(yuki, enemy);
    expect(enemy.threadTimer ?? 0).toBe(0);
    expect(startSkill(lumi, 'frostCrescent')).toBe(false);
    expect(startSkill(lumi, 'voltDash')).toBe(false);
    expect(startSkill(yuki, 'astralPierce')).toBe(false);
    expect(skillCooldown(lumi, 'astralPierce')).toBe(0);
  });
});
