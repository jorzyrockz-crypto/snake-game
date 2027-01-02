import { describe, expect, it } from 'vitest';
import {
  ATLASES,
  CELESTIAL_SOUL_WEAVER,
  CHARACTERS,
  FAERIE_WARD,
  HERO_SKILL_IDS,
  LUMI_ARROW_VFX_FRAMES,
  LUMI_SKILL_ATLASES,
  LUMI_SKILLS,
  SKILL_ATLASES,
  SKILL_DEFINITIONS,
  SPIRIT_ARROW,
  SPIRIT_BLOOM_BARRAGE,
  SPIRIT_LATTICE,
  SPIRIT_THREAD,
} from './config';
import {
  applySpiritThread,
  basicHit,
  createGameState,
  hasSpiritThread,
  skillCooldown,
  spawnEnemy,
  spiritLatticePack,
  spiritLatticePrimary,
  spiritThreadStacks,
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
  state.pet = null; // these are skill tests; the bonded pet's auto-assist must not land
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
    threadStacks: 0,
    stun: 0,
    dead: false,
  });
  return enemy;
}

describe('Lumi roster, sheets and figures', () => {
  it('registers the new kit, the four skill atlases and the Spirit Arrow sheet', () => {
    expect(Object.keys(CHARACTERS)).toEqual(['yuki', 'ren', 'zeko', 'lumi', 'theo', 'vexa', 'hana', 'jorux', 'asta', 'gwyn']); // roster order — also the Dojo summon cycle
    expect(CHARACTERS.lumi.hp).toBeLessThan(CHARACTERS.zeko.hp);
    expect(CHARACTERS.lumi.damage).toBe(16); // -20% base stats pass (was 20)
    expect(CHARACTERS.lumi.range).toBeGreaterThan(CHARACTERS.ren.range);
    expect(HERO_SKILL_IDS.lumi).toEqual(['spiritBloomBarrage', 'spiritLattice', 'faerieWard']);
    expect(ATLASES.lumi).toMatchObject({
      file: 'lumi-spirit-weaver-spritesheet-v2.webp',
      width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
    });
    expect(ATLASES.lumi.rowMap).toEqual({ idle: 0, run: 1, attack: 2, special: 3 });

    expect(SKILL_DEFINITIONS.spiritBloomBarrage.name).toBe('Spirit Bloom Barrage');
    expect(SKILL_DEFINITIONS.spiritLattice.name).toBe('Spirit Lattice');
    expect(SKILL_DEFINITIONS.faerieWard.name).toBe('Faerie Ward');
    expect(Object.keys(LUMI_SKILL_ATLASES)).toEqual([
      'spiritBloomBarrage', 'spiritLattice', 'faerieWard', 'celestialSoulWeaver',
    ]);
    expect(SKILL_ATLASES.spiritBloomBarrage.file).toBe('lumi-spirit-bloom-barrage-atlas-v3.webp');
    expect(SKILL_ATLASES.spiritLattice.file).toBe('lumi-spirit-lattice-atlas.webp');
    expect(SKILL_ATLASES.faerieWard.file).toBe('lumi-faerie-ward-atlas-v3.webp');
    expect(SKILL_ATLASES.celestialSoulWeaver.file).toBe('lumi-celestial-soul-weaver-atlas-v3.webp');
    Object.values(LUMI_SKILL_ATLASES).forEach((atlas) => {
      expect(atlas).toMatchObject({ width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512 });
    });
  });

  it('windows the Spirit Arrow sheet into cast, flight, impact and fade', () => {
    expect(LUMI_ARROW_VFX_FRAMES.lumiArrowCast).toMatchObject({ first: 0, last: 3, fps: 16 });
    expect(LUMI_ARROW_VFX_FRAMES.spiritArrow).toMatchObject({ first: 4, last: 7, fps: 14, loop: true });
    expect(LUMI_ARROW_VFX_FRAMES.lumiArrowHit).toMatchObject({ first: 8, last: 11, fps: 14 });
    expect(LUMI_ARROW_VFX_FRAMES.lumiArrowFade).toMatchObject({ first: 12, last: 15, fps: 14 });
    // Damage framing from the spec sheet.
    // traded 14 -> 11, then the -20% base-stat pass, to pay for the ~902px archer reach
    expect(SPIRIT_ARROW.damage).toBe(9);
    expect(SPIRIT_ARROW.cooldown).toBe(0.42);
    // 30 + 760 x 1.04 + 82 puts the arrow's reach at ~902px — archer spec 850-950,
    // far beyond the old ~509px band and every melee/ranged rival in the roster.
    const reach = SPIRIT_ARROW.spawnOffset + SPIRIT_ARROW.speed * SPIRIT_ARROW.duration + SPIRIT_ARROW.contactAhead;
    expect(reach).toBeGreaterThan(850);
    expect(reach).toBeLessThan(950);
    expect(SPIRIT_THREAD).toMatchObject({ maxStacks: 4, duration: 5, slowPerStack: 0.05, skillBonusPerStack: 5, latticeShatterPerStack: 6, weaverBonusPerStack: 0.25 });
    expect(LUMI_SKILLS.spiritBloomBarrage.cooldown).toBe(5.5);
    expect(LUMI_SKILLS.spiritLattice.cooldown).toBe(8.5);
    expect(LUMI_SKILLS.faerieWard.cooldown).toBe(11);
  });
});

describe('Spirit Thread stacks', () => {
  it('weaves up to four stacks, drags movement per stack, and unravels after 5s', () => {
    const state = setup();
    const enemy = addEnemy(state, 1000, 400);
    applySpiritThread(state, enemy);
    expect(hasSpiritThread(enemy)).toBe(true);
    expect(spiritThreadStacks(enemy)).toBe(1);
    for (let i = 0; i < 5; i += 1) applySpiritThread(state, enemy);
    expect(spiritThreadStacks(enemy)).toBe(SPIRIT_THREAD.maxStacks);

    const mover = addEnemy(state, 1000, 900);
    mover.speed = 100;
    mover.state = 'chase';
    mover.timer = 0;
    applySpiritThread(state, mover, 4);
    const moverStart = mover.x;
    step(state, 1);
    // Four stacks cost 20% of the walk: ~80px of travel in a second.
    expect(moverStart - mover.x).toBeLessThan(88);
    expect(moverStart - mover.x).toBeGreaterThan(72);

    const expiring = addEnemy(state, 1000, 700);
    applySpiritThread(state, expiring, 2);
    step(state, SPIRIT_THREAD.duration + 0.5);
    expect(hasSpiritThread(expiring)).toBe(false);
    expect(spiritThreadStacks(expiring)).toBe(0);
  });

  it('threads on contact without amplifying the arrow damage', () => {
    const state = setup();
    const enemy = addEnemy(state, 1000, 400);
    basicHit(state, 1, 'light');
    step(state, 0.4);
    expect(enemy.hp).toBe(1000 - SPIRIT_ARROW.damage);
    expect(spiritThreadStacks(enemy)).toBe(1);

    const heavyState = setup();
    const heavyTarget = addEnemy(heavyState, 1000, 400);
    basicHit(heavyState, 0, 'heavy');
    step(heavyState, 0.4);
    expect(heavyTarget.hp).toBe(1000 - Math.round(SPIRIT_ARROW.damage * 1.5));
  });
});

describe('Spirit Arrow basics', () => {
  it('looses the cast row and a travelling arrow, hit or miss', () => {
    const hitState = setup();
    addEnemy(hitState, 1000, 400);
    basicHit(hitState, 1, 'light');
    expect(hitState.effects.some((effect) => effect.kind === 'lumiArrowCast')).toBe(true);
    const arrow = hitState.effects.find((effect) => effect.kind === 'spiritArrow');
    expect(arrow).toBeDefined();
    expect(hitState.player.basicAttackCount).toBe(1);
    const arrowStartX = arrow!.x;
    step(hitState, 0.2);
    expect(arrow!.x).toBeGreaterThan(arrowStartX + 90);

    const missState = setup();
    addEnemy(missState, 1000, 1350);
    basicHit(missState, 1, 'light');
    expect(missState.effects.some((effect) => effect.kind === 'spiritArrow')).toBe(true);
    expect(missState.player.basicAttackCount).toBe(0);
    step(missState, SPIRIT_ARROW.duration + 0.05);
    expect(missState.effects.some((effect) => effect.kind === 'lumiArrowFade')).toBe(true);
  });

  it('pierces one extra demon, spilling a thread and 4 energy on each victim', () => {
    const state = setup();
    const near = addEnemy(state, 1000, 400, 1);
    const far = addEnemy(state, 1000, 520, 1);
    const beyond = addEnemy(state, 1000, 640, 1);
    const neighbourLane = addEnemy(state, 1000, 440, 0);
    state.player.energy = 20;
    basicHit(state, 1, 'light');
    // No instant damage: the shaft still has to fly.
    expect(near.hp).toBe(1000);
    step(state, 0.3);
    expect(near.hp).toBe(1000 - SPIRIT_ARROW.damage);
    expect(far.hp).toBe(1000 - SPIRIT_ARROW.damage);
    expect(beyond.hp).toBe(1000);
    expect(neighbourLane.hp).toBe(1000);
    expect(hasSpiritThread(near)).toBe(true);
    expect(hasSpiritThread(far)).toBe(true);
    expect(state.player.energy).toBe(20 + SPIRIT_ARROW.energyPerHit * 2);
    // Frames 8-11 of the arrow sheet flash on the first demon struck.
    expect(state.effects.some((effect) => effect.kind === 'lumiArrowHit')).toBe(true);
  });

  it('reaches demons far beyond the old ~509px limit, but not past ~902px', () => {
    // Player x=300: a demon at 1150 (850px out) was untouchable at the old reach.
    const farState = setup();
    const far = addEnemy(farState, 1000, 1150);
    basicHit(farState, 1, 'light');
    expect(farState.player.basicAttackCount).toBe(1);
    step(farState, 1.1);
    expect(far.hp).toBe(1000 - SPIRIT_ARROW.damage);
    expect(spiritThreadStacks(far)).toBe(1);

    // 1050px out: past the new reach even after approaching during the flight.
    const beyondState = setup();
    const beyond = addEnemy(beyondState, 1000, 1350);
    basicHit(beyondState, 1, 'light');
    expect(beyondState.player.basicAttackCount).toBe(0);
    step(beyondState, SPIRIT_ARROW.duration + 0.1);
    expect(beyond.hp).toBe(1000);
  });

  it('enforces the 0.42s between-shot cooldown', () => {
    const state = setup();
    addEnemy(state, 1000, 400);
    expect(startAttack(state, 'light')).toBe(true);
    step(state, 0.25);
    // The arrow loosed at hitAt (0.22s) started the 0.42s cooldown, so an
    // immediate second shot is refused (but buffered).
    expect(state.player.arrowCd).toBeGreaterThan(0.05);
    expect(startAttack(state, 'light')).toBe(false);
    step(state, 0.55);
    // Once the cooldown expires the buffered shot fires on its own.
    expect(state.player.attack?.kind).toBe('light');
  });
});

describe('Lumi skill kit', () => {
  it('rains Spirit Bloom Barrage: three 9-damage ticks, a slow, then an 18 lotus pop', () => {
    const state = setup();
    const enemy = addEnemy(state, 2000, 580);
    state.player.energy = 0;
    expect(startSkill(state, 'spiritBloomBarrage')).toBe(true);
    expect(skillCooldown(state, 'spiritBloomBarrage')).toBe(5.5);
    step(state, 0.1); // the volley looses on the strike's hit frame
    const zone = state.effects.find((effect) => effect.kind === 'spiritBloomBarrage');
    expect(zone).toBeDefined();
    expect(zone!.x).toBeGreaterThan(300 + 200);
    expect(state.player.energy).toBe(SPIRIT_BLOOM_BARRAGE.energy);

    step(state, 0.1);
    // Frame 2 of the 14fps sheet: first fan tick only.
    expect(enemy.hp).toBe(2000 - SPIRIT_BLOOM_BARRAGE.tickDamage);
    step(state, 0.28);
    // Frames 4 and 5: three ticks down (27 total) before the bloom opens.
    expect(enemy.hp).toBe(2000 - SPIRIT_BLOOM_BARRAGE.tickDamage * 3);
    step(state, 0.16);
    // Frame 6 blooms the lotus: a 25% slow for 2s. Flowers come only from
    // basic arrows now — the bloom plants none.
    expect(enemy.slow).toBeGreaterThan(1.5);
    expect(enemy.slowFactor).toBe(SPIRIT_BLOOM_BARRAGE.slowFactor);
    expect(spiritThreadStacks(enemy)).toBe(0);

    step(state, 0.25);
    // Frame 8: the lotus detonation takes the cast to 45 on a single demon.
    expect(enemy.hp).toBe(2000 - (SPIRIT_BLOOM_BARRAGE.tickDamage * 3 + SPIRIT_BLOOM_BARRAGE.detonateDamage));
  });

  it('binds with Spirit Lattice, roots for 1.6s, then shatters for 6 per thread spent', () => {
    const state = setup();
    const enemy = addEnemy(state, 2000, 560);
    applySpiritThread(state, enemy, 3); // arrows-only flowers: the bind adds none, it stays 3
    expect(startSkill(state, 'spiritLattice')).toBe(true);
    expect(skillCooldown(state, 'spiritLattice')).toBe(8.5);

    step(state, 0.3);
    // Frame 3 of the 12fps sheet: 12 bind damage and the root (no flower planted).
    expect(enemy.hp).toBe(2000 - SPIRIT_LATTICE.bindDamage);
    expect(spiritThreadStacks(enemy)).toBe(3);
    expect(enemy.freeze).toBeGreaterThan(1.4);

    step(state, 0.55);
    // Frame 9: 22 + 3 x 6 = 40 (primary's flowers), so the whole cast tops out at 52.
    expect(enemy.hp).toBe(2000 - (SPIRIT_LATTICE.bindDamage + SPIRIT_LATTICE.shatterDamage + SPIRIT_THREAD.latticeShatterPerStack * 3));
    expect(hasSpiritThread(enemy)).toBe(false);
  });

  it('targets the closest demon even behind Lumi — close combat is her weakness', () => {
    const state = setup();
    const behind = addEnemy(state, 1000, 220); // 80px behind her, previously ignored
    const ahead = addEnemy(state, 1000, 520, 1);
    expect(startSkill(state, 'spiritLattice')).toBe(true);
    step(state, 0.1);
    const trap = state.effects.find((effect) => effect.kind === 'spiritLattice');
    expect(trap).toBeDefined();
    expect(trap!.x).toBe(220); // snapped onto the closest demon, not the one ahead
    step(state, 0.25);
    // Both demons are in the pack (closest to Lumi wins slots, either side):
    // the behind demon is primary (50% of 12), the ahead demon shares the rest.
    expect(behind.hp).toBe(1000 - 6);
    expect(behind.freeze).toBeGreaterThan(1.4);
    // The bind plants no flowers — only basic arrows do.
    expect(spiritThreadStacks(behind)).toBe(0);
    expect(ahead.hp).toBe(1000 - 6);
    expect(ahead.freeze).toBeGreaterThan(1.4);
    expect(spiritThreadStacks(ahead)).toBe(0);
  });

  it('freezes demons on BOTH sides of Lumi at once (front and back pack)', () => {
    const state = setup();
    const back = addEnemy(state, 1000, 230, 1); // 70px behind her
    const front = addEnemy(state, 1000, 380, 1); // 80px ahead of her
    expect(startSkill(state, 'spiritLattice')).toBe(true);
    step(state, 0.3);
    expect(back.freeze).toBeGreaterThan(1.4);
    expect(front.freeze).toBeGreaterThan(1.4);
    expect(back.hp).toBeLessThan(1000);
    expect(front.hp).toBeLessThan(1000);
  });

  it('freezes the closest pack and splits damage — closest takes 50%', () => {
    const state = setup();
    const primary = addEnemy(state, 1000, 380, 1);
    applySpiritThread(state, primary, 2); // arrows-only flowers: still 2 at the shatter
    const second = addEnemy(state, 1000, 420, 1);
    const third = addEnemy(state, 1000, 460, 1);
    expect(startSkill(state, 'spiritLattice')).toBe(true);

    step(state, 0.3);
    // Bind pool 12 split three ways: 6 / 3 / 3 — all three frozen and threaded.
    expect(primary.hp).toBe(1000 - 6);
    expect(second.hp).toBe(1000 - 3);
    expect(third.hp).toBe(1000 - 3);
    for (const enemy of [primary, second, third]) expect(enemy.freeze).toBeGreaterThan(1.4);
    expect(spiritThreadStacks(primary)).toBe(2);
    expect(spiritThreadStacks(second)).toBe(0);

    step(state, 0.55);
    // Shatter pool = 22 + 2 x 6 = 34 off the primary's flowers: 17 / 8.5 / 8.5.
    expect(primary.hp).toBe(1000 - 6 - 17);
    expect(second.hp).toBe(1000 - 3 - 8.5);
    expect(third.hp).toBe(1000 - 3 - 8.5);
    for (const enemy of [primary, second, third]) expect(hasSpiritThread(enemy)).toBe(false);
  });

  it('freezes at most five demons — the closest five win the slots', () => {
    const state = setup();
    const pack = [360, 380, 400, 420, 440, 460, 480].map((x) => addEnemy(state, 1000, x, 1));
    expect(startSkill(state, 'spiritLattice')).toBe(true);
    step(state, 1.0);
    const frozen = pack.filter((enemy) => enemy.freeze > 0 || enemy.hp < 1000);
    expect(frozen.length).toBe(SPIRIT_LATTICE.maxTargets);
    // The two farthest demons walked away untouched by both phases.
    expect(pack[5].hp).toBe(1000);
    expect(pack[6].hp).toBe(1000);
    expect(pack[5].freeze).toBe(0);
    expect(pack[6].freeze).toBe(0);
  });

  it('indicator selection: primary is the closest demon; pack is capped and closest-first', () => {
    const state = setup();
    const farAhead = addEnemy(state, 1000, 700, 1);
    const behind = addEnemy(state, 1000, 230, 1); // 70px behind Lumi
    const beside = addEnemy(state, 1000, 320, 0); // near, but a lane away (inside the trap radius)
    expect(spiritLatticePrimary(state)).toBe(behind);

    // Pack = closest demons to Lumi on either side: all three are within
    // lockRange, closest first, primary behind her.
    const pack = spiritLatticePack(state);
    expect(pack[0]).toBe(behind);
    expect(pack).toContain(beside);
    expect(pack).toContain(farAhead);
    expect(pack.length).toBe(3);

    const crowded = setup();
    const demons = [360, 380, 400, 420, 440, 460, 480].map((x) => addEnemy(crowded, 1000, x, 1));
    const capped = spiritLatticePack(crowded);
    expect(capped.length).toBe(SPIRIT_LATTICE.maxTargets);
    expect(capped[0]).toBe(demons[0]);
    expect(capped).not.toContain(demons[5]);
  });

  it('Barrage detonation harvests flowers: +5 per stack, consumed on impact', () => {
    const state = setup();
    const enemy = addEnemy(state, 2000, 580);
    applySpiritThread(state, enemy, 4); // as if four arrows already planted flowers
    expect(startSkill(state, 'spiritBloomBarrage')).toBe(true);
    step(state, 0.64);
    // Bloom slowed it but did NOT consume or add flowers.
    expect(spiritThreadStacks(enemy)).toBe(4);
    step(state, 0.3);
    // Frame 8 detonation: 18 base + 4 flowers x 5 = 38, flowers spent.
    expect(enemy.hp).toBe(2000 - (SPIRIT_BLOOM_BARRAGE.tickDamage * 3 + SPIRIT_BLOOM_BARRAGE.detonateDamage + 4 * SPIRIT_THREAD.skillBonusPerStack));
    expect(spiritThreadStacks(enemy)).toBe(0);
  });

  it('Ward burst harvests flowers: +5 per stack on the immediate blast', () => {
    const state = setup();
    const chaser = addEnemy(state, 1000, 430);
    applySpiritThread(state, chaser, 4);
    expect(startSkill(state, 'faerieWard')).toBe(true);
    step(state, 0.25);
    expect(chaser.hp).toBe(1000 - (FAERIE_WARD.burstDamage + 4 * SPIRIT_THREAD.skillBonusPerStack));
    expect(spiritThreadStacks(chaser)).toBe(0);
    expect(chaser.x).toBeGreaterThan(430); // still shoved to bow range
  });

  it('drops the Faerie Ward dome on Lumi: shield, heal, speed — and an IMMEDIATE knockback burst', () => {
    const state = setup();
    const chaser = addEnemy(state, 1000, 430);
    state.player.hp = 40;
    const maxHp = state.player.maxHp;
    expect(startSkill(state, 'faerieWard')).toBe(true);
    expect(skillCooldown(state, 'faerieWard')).toBe(11);
    step(state, 0.1);
    const dome = state.effects.find((effect) => effect.kind === 'faerieWard');
    expect(dome).toBeDefined();

    step(state, 0.15);
    // Frame 2: shield, heal and the speed blessing land together — and the
    // knockback burst detonates RIGHT NOW (not at the end of the hold), so
    // demons are blasted back to bow range while she heals in peace.
    expect(state.player.aegisShield).toBe(FAERIE_WARD.shield);
    expect(state.player.hp).toBe(40 + Math.round(maxHp * FAERIE_WARD.healPct));
    expect(state.player.wardTimer).toBeGreaterThan(3);
    expect(chaser.hp).toBe(1000 - FAERIE_WARD.burstDamage);
    expect(chaser.x).toBeGreaterThan(430); // shoved 140px away from her
    const hpAfterBurst = chaser.hp;

    // The dome rides with Lumi instead of staying where she cast it.
    state.player.x = 500;
    step(state, 0.1);
    expect(dome!.x).toBeCloseTo(500, 0);
    state.player.x = 300;

    // The end of the hold is quiet now: no second burst damage.
    step(state, FAERIE_WARD.duration);
    expect(chaser.hp).toBe(hpAfterBurst);
  });

  it('unleashes the Soul Weaver: four lance ticks then a sunburst that scales with threads', () => {
    const state = setup();
    const near = addEnemy(state, 2000, 400, 1);
    const far = addEnemy(state, 2000, 850, 0);
    applySpiritThread(state, near, 4);
    state.player.energy = 100;
    expect(startUltimate(state)).toBe(true);
    expect(state.player.inv).toBeGreaterThan(0.7);
    expect(state.effects.some((effect) => effect.kind === 'celestialSoulWeaver')).toBe(true);

    // Walk to the last lance tick (frame 7) frame by frame so the assertion is
    // not sensitive to the one-frame lag between the clock and the effect.
    const rainTotal = CELESTIAL_SOUL_WEAVER.rainDamage * CELESTIAL_SOUL_WEAVER.rainFrames.length;
    for (let i = 0; i < 60 && 2000 - near.hp < rainTotal; i += 1) step(state, 1 / 60);
    // Rain frames 4-7: four 12-damage ticks across the whole screen.
    expect(near.hp).toBe(2000 - rainTotal);
    expect(far.hp).toBe(2000 - rainTotal);

    step(state, 0.2);
    // Frame 8: 42 x (1 + 0.25 x 4) = 84 on the four-stack demon, 42 on the plain one.
    const finisher = Math.round(CELESTIAL_SOUL_WEAVER.burstDamage * (1 + SPIRIT_THREAD.weaverBonusPerStack * 4));
    expect(finisher).toBe(CELESTIAL_SOUL_WEAVER.burstDamage * 2);
    expect(near.hp).toBe(2000 - CELESTIAL_SOUL_WEAVER.rainDamage * 4 - finisher);
    expect(far.hp).toBe(2000 - CELESTIAL_SOUL_WEAVER.rainDamage * 4 - CELESTIAL_SOUL_WEAVER.burstDamage);
    expect(hasSpiritThread(near)).toBe(false);
    expect(near.stun).toBeGreaterThan(CELESTIAL_SOUL_WEAVER.stun - 0.5);
    expect(state.player.energy).toBeLessThan(10);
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
    expect(startSkill(yuki, 'spiritLattice')).toBe(false);
    expect(skillCooldown(lumi, 'spiritLattice')).toBe(0);
  });
});
