import { describe, expect, it } from 'vitest';
import {
  ATLASES,
  CHARACTERS,
  HERO_SKILL_IDS,
  SKILL_ATLASES,
  SKILL_DEFINITIONS,
  TEMPEST_FANG_OVERDRIVE,
  ZEKO_SKILL_ATLASES,
  ZEKO_SKILLS,
} from './config';
import {
  applyStatic,
  basicHit,
  createGameState,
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

function setup(char: CharacterId = 'zeko'): GameState {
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
  state.pet = null; // skill tests: Spark Tempo's resonance would refund ult energy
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
    stun: 0,
    dead: false,
  });
  return enemy;
}

describe('Zeko roster and Spark Tempo', () => {
  it('adds a third character with isolated skill definitions and supplied atlas metadata', () => {
    expect(Object.keys(CHARACTERS)).toEqual(['yuki', 'ren', 'zeko', 'lumi', 'theo', 'vexa', 'hana', 'jorux', 'asta', 'gwyn']); // roster order — also the Dojo summon cycle
    expect(CHARACTERS.zeko.name).toBe('Zeko');
    expect(CHARACTERS.zeko.hp).toBeLessThan(CHARACTERS.ren.hp);
    expect(CHARACTERS.zeko.speed).toBeGreaterThan(CHARACTERS.ren.speed);
    expect(HERO_SKILL_IDS.zeko).toEqual(['voltDash', 'stormbellSpin', 'cracklingBarrage']);
    expect(ATLASES.zeko).toMatchObject({
      file: 'zeko-thunder-spark-spritesheet-v3.webp',
      width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
    });
    expect(ATLASES.zeko.rowMap).toEqual({ idle: 0, run: 1, attack: 2, special: 3 });
    expect(Object.keys(ZEKO_SKILL_ATLASES)).toEqual([
      'voltDash', 'stormbellSpin', 'cracklingBarrage', 'tempestFangOverdrive',
    ]);
    expect(SKILL_ATLASES.voltDash.file).toBe('zeko-volt-dash-atlas.webp');
    expect(SKILL_ATLASES.stormbellSpin.file).toBe('zeko-stormbell-spin-atlas.webp');
    expect(SKILL_ATLASES.cracklingBarrage.file).toBe('zeko-crackling-barrage-atlas.webp');
    expect(SKILL_ATLASES.tempestFangOverdrive.file).toBe('zeko-tempest-fang-overdrive-atlas.webp');
    Object.values(ZEKO_SKILL_ATLASES).forEach((atlas) => {
      expect(atlas).toMatchObject({ width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512 });
    });
    expect(SKILL_DEFINITIONS.voltDash.name).toBe('Volt Dash');
    expect(SKILL_DEFINITIONS.stormbellSpin.name).toBe('Stormbell Spin');
    expect(SKILL_DEFINITIONS.cracklingBarrage.name).toBe('Crackling Barrage');
  });

  it('caps Static at five and Momentum at six, then expires Momentum after inactivity', () => {
    const state = setup();
    const enemy = addEnemy(state);
    for (let i = 0; i < 8; i += 1) applyStatic(state, enemy, 2);
    expect(enemy.staticStacks).toBe(5);
    for (let i = 0; i < 8; i += 1) {
      enemy.x = 400;
      basicHit(state, 1, 'light');
    }
    expect(state.player.momentum).toBe(6);
    expect(enemy.staticStacks).toBe(5);
    // 5s grace: 3s of swinging at nothing no longer kills the aura, 5.5s does.
    step(state, 3);
    expect(state.player.momentum).toBe(6);
    step(state, 2.6);
    expect(state.player.momentum).toBe(0);
  });

  it('bounces Chain Spark to a different nearby enemy at max Momentum', () => {
    const state = setup();
    const source = addEnemy(state, 1000, 400);
    const other = addEnemy(state, 1000, 500);
    state.player.momentum = 5;
    state.player.basicAttackCount = 2;
    basicHit(state, 1, 'light');
    // Melee charged the source; the spark arced to the other demon and its own
    // splash arced one stack back - so the source ends on 2, not 1.
    expect(source.staticStacks).toBe(2);
    expect(other.staticStacks).toBe(1);
    expect(state.effects.some((effect) => effect.kind === 'chainSpark' && effect.x === other.x)).toBe(true);
  });

  it('keeps a stack alive long enough to finish the combo', () => {
    const state = setup();
    const enemy = addEnemy(state);
    applyStatic(state, enemy, 1);
    step(state, 8.4);
    // A 6s window closed mid-setup; the whole point of 9s is that the heavy
    // that cashes the stack is still reachable.
    expect(enemy.staticStacks).toBe(1);
    step(state, 1.2);
    expect(enemy.staticStacks).toBe(0);
  });

  it('arcs a stack to neighbours from skills, but never from melee', () => {
    const dashState = setup();
    // Target in Zeko's lane, neighbour one lane over and close in x: the dash
    // only strikes the target, so anything the neighbour gains came from the arc.
    const target = addEnemy(dashState, 1000, 420, 1);
    const beside = addEnemy(dashState, 1000, 470, 2);
    dashState.player.lane = 1;
    expect(startSkill(dashState, 'voltDash')).toBe(true);
    step(dashState, 0.8);
    expect(target.staticStacks).toBe(2);
    expect(beside.staticStacks).toBe(1);

    const meleeState = setup();
    // Both inside his swing reach, 50px apart: if melee splashed they would
    // charge each other.
    const hitOne = addEnemy(meleeState, 1000, 380);
    const nextTo = addEnemy(meleeState, 1000, 430);
    basicHit(meleeState, 1, 'light');
    expect(hitOne.staticStacks).toBe(1);
    // Melee already lands on everything in the swing; splashing off it would
    // charge the whole pack by accident.
    expect(nextTo.staticStacks ?? 0).toBe(0);
  });

  it('uses Momentum to increase basic attack speed', () => {
    const state = setup();
    state.player.momentum = 6;
    expect(startAttack(state)).toBe(true);
    expect(state.player.attack?.duration).toBeCloseTo(0.3 / 1.3);
  });
});

describe('Zeko lightning skill kit', () => {
  it('dashes through enemies, applies two Static, and refunds 30% when already charged', () => {
    const state = setup();
    const enemy = addEnemy(state);
    enemy.staticStacks = 1;
    enemy.staticTimer = 6;
    expect(startSkill(state, 'voltDash')).toBe(true);
    expect(skillCooldown(state, 'voltDash')).toBe(ZEKO_SKILLS.voltDash.cooldown);
    step(state, 0.8);
    expect(enemy.hp).toBeLessThan(1000);
    expect(enemy.staticStacks).toBe(3);
    expect(skillCooldown(state, 'voltDash')).toBeLessThan(ZEKO_SKILLS.voltDash.cooldown * 0.7);
    expect(state.player.x).toBeGreaterThan(300);
    // The refund is a cooldown change, not an announcement: dashing into a
    // charged demon every 1.5s used to fill the float feed with the same line.
    expect(state.texts.some((text) => /refund/i.test(text.text))).toBe(false);
  });

  it('spins for repeated AoE hits, pushes light enemies, and grants evasion', () => {
    const state = setup();
    const enemy = addEnemy(state);
    expect(startSkill(state, 'stormbellSpin')).toBe(true);
    step(state, 0.35);
    const hp = enemy.hp;
    const x = enemy.x;
    expect(hp).toBeLessThan(1000);
    expect(enemy.staticStacks).toBeGreaterThan(0);
    expect(state.player.jump).toBeGreaterThan(0);
    expect(state.player.inv).toBeGreaterThan(0);
    step(state, 0.3);
    expect(enemy.hp).toBeLessThan(hp);
    expect(enemy.x).toBeGreaterThan(x);
  });

  it('launches four barrage orbs that apply Static and slow enemies', () => {
    const state = setup();
    const enemy = addEnemy(state);
    expect(startSkill(state, 'cracklingBarrage')).toBe(true);
    step(state, 0.12);
    const barrageEffects = state.effects.filter((effect) => effect.kind === 'cracklingBarrage');
    expect(barrageEffects).toHaveLength(4);
    // Two arcs each way: lightning strikes all around Zeko, symmetric.
    expect(barrageEffects.filter((effect) => effect.facing === state.player.facing)).toHaveLength(2);
    expect(barrageEffects.filter((effect) => effect.facing === -state.player.facing)).toHaveLength(2);
    step(state, 1.2);
    expect(enemy.hp).toBeLessThan(1000);
    expect(enemy.staticStacks).toBeGreaterThan(0);
    expect(enemy.slow).toBeGreaterThan(0);
  });

  it('keeps the backward barrage arc on the back side instead of returning across Zeko', () => {
    const state = setup();
    const front = addEnemy(state, 1000, 400);
    const behind = addEnemy(state, 1000, 180);
    expect(startSkill(state, 'cracklingBarrage')).toBe(true);
    step(state, 0.8);
    const backward = state.effects.find(
      (effect) => effect.kind === 'cracklingBarrage' && effect.facing === -state.player.facing,
    );
    expect(backward).toBeDefined();
    expect(backward!.hits).toContain(behind.id);
    expect(backward!.hits).not.toContain(front.id);
    expect(backward!.x).toBeLessThan(state.player.x);
  });

  it('feeds momentum when skills hit, but not on a whiff', () => {
    const dashState = setup();
    addEnemy(dashState);
    expect(startSkill(dashState, 'voltDash')).toBe(true);
    step(dashState, 0.8);
    expect(dashState.player.momentum).toBe(1);
    expect(dashState.player.momentumTimer).toBeGreaterThan(0);

    const spinState = setup();
    addEnemy(spinState);
    expect(startSkill(spinState, 'stormbellSpin')).toBe(true);
    step(spinState, 0.35);
    expect(spinState.player.momentum).toBe(1);

    const barrageState = setup();
    addEnemy(barrageState, 1000, 400);
    addEnemy(barrageState, 1000, 180);
    expect(startSkill(barrageState, 'cracklingBarrage')).toBe(true);
    step(barrageState, 0.8);
    // Each arc's first strike grants a stack: both sides connected.
    expect(barrageState.player.momentum).toBeGreaterThanOrEqual(2);

    const whiffState = setup();
    expect(startSkill(whiffState, 'cracklingBarrage')).toBe(true);
    step(whiffState, 1.0);
    expect(whiffState.player.momentum).toBe(0);
  });

  it('detonates Static with a heavy finisher, stuns, and arcs to only two nearby enemies', () => {
    const state = setup();
    const source = addEnemy(state, 1000, 400);
    const near = addEnemy(state, 1000, 500);
    const second = addEnemy(state, 1000, 600);
    const far = addEnemy(state, 1000, 900);
    source.staticStacks = 5;
    source.staticTimer = 6;
    const sourceHp = source.hp;
    const nearHp = near.hp;
    const secondHp = second.hp;
    const farHp = far.hp;
    basicHit(state, 0, 'heavy');
    expect(source.staticStacks).toBe(0);
    expect(source.hp).toBeLessThan(sourceHp);
    expect(source.stun).toBeGreaterThanOrEqual(TEMPEST_FANG_OVERDRIVE.stun);
    expect(near.hp).toBeLessThan(nearHp);
    expect(second.hp).toBeLessThan(secondHp);
    expect(far.hp).toBe(farHp);
    expect(state.effects.some((effect) => effect.kind === 'overload')).toBe(true);
  });

  it('detonates every Static stack in the ultimate forward arc', () => {
    const state = setup();
    const target = addEnemy(state, 1000, 400);
    const outside = addEnemy(state, 1000, 850, 0);
    target.staticStacks = 5;
    target.staticTimer = 6;
    state.player.energy = 100;
    expect(startUltimate(state)).toBe(true);
    step(state, 0.65);
    expect(target.staticStacks).toBe(0);
    expect(target.stun).toBeGreaterThan(0);
    expect(target.hp).toBeLessThan(1000);
    expect(outside.hp).toBe(1000);
    expect(state.player.energy).toBe(0);
    expect(state.effects.some((effect) => effect.kind === 'tempestFangOverdrive')).toBe(true);
  });

  it('applies reduced bossStun on bosses during Overload instead of a full 1.5s lock', () => {
    const state = setup();
    const boss = addEnemy(state, 5000, 400);
    boss.kind = 'boss';
    boss.staticStacks = 5;
    boss.staticTimer = 6;
    basicHit(state, 0, 'heavy');
    expect(boss.staticStacks).toBe(0);
    expect(boss.stun).toBeCloseTo(TEMPEST_FANG_OVERDRIVE.bossStun);
    expect(boss.stun).toBeLessThan(TEMPEST_FANG_OVERDRIVE.stun);
  });

  it('does not let other hunters use Zeko skills or Zeko use theirs', () => {
    const zeko = setup();
    const yuki = setup('yuki');
    expect(startSkill(zeko, 'frostCrescent')).toBe(false);
    expect(startSkill(yuki, 'voltDash')).toBe(false);
    expect(skillCooldown(zeko, 'voltDash')).toBe(0);
  });
});

describe('skill input buffering (mid-swing presses)', () => {
  it('buffers a skill pressed during a light attack and fires it when the swing ends', () => {
    const state = setup();
    expect(startAttack(state, 'light')).toBe(true);
    expect(state.player.attack?.kind).toBe('light');
    // Pressed mid-swing: not discarded, not cast yet.
    expect(startSkill(state, 'voltDash')).toBe(false);
    expect(state.player.queuedSkill).toBe('voltDash');
    expect(state.stats.skillsCast).toBe(0);
    step(state, 0.31); // past the 0.30s light swing
    expect(state.player.queuedSkill).toBeNull();
    expect(state.player.attack?.kind).toBe('voltDash');
    expect(state.stats.skillsCast).toBe(1);
  });

  it('prioritizes a buffered skill over a buffered light attack, which fires after the cast', () => {
    const state = setup();
    startAttack(state, 'light');
    startAttack(state, 'light'); // buffered light
    expect(state.player.queued).toBe(true);
    expect(startSkill(state, 'stormbellSpin')).toBe(false);
    step(state, 0.31);
    expect(state.player.attack?.kind).toBe('stormbellSpin');
    expect(state.player.queued).toBe(true); // light still buffered behind the cast
    step(state, 0.95); // past the 0.9s cast
    expect(state.player.attack?.kind).toBe('light');
  });

  it('does not buffer a skill that is on cooldown or pressed while paused', () => {
    const state = setup();
    startAttack(state, 'light');
    state.player.voltDashCd = 1.2;
    expect(startSkill(state, 'voltDash')).toBe(false);
    expect(state.player.queuedSkill).toBeNull();

    state.player.voltDashCd = 0;
    state.paused = true;
    expect(startSkill(state, 'stormbellSpin')).toBe(false);
    expect(state.player.queuedSkill).toBeNull();
    state.paused = false;
  });

  it('casts skills while the player mashes basic attack continuously', () => {
    const state = setup();
    // Mash slash every frame (the buffered light chains swings back-to-back,
    // so the player is attack-locked ~100% of the time) and tap Volt Dash
    // whenever it is off cooldown. Before buffering this cast 0 skills.
    for (let frame = 0; frame < 360; frame += 1) {
      startAttack(state, 'light');
      if (skillCooldown(state, 'voltDash') <= 0) startSkill(state, 'voltDash');
      updateGame(state, 1 / 60, idleInput);
    }
    expect(state.stats.skillsCast).toBeGreaterThanOrEqual(2);
  });

  it('buffers a full-energy ultimate pressed mid-swing and fires it when the swing ends', () => {
    const state = setup();
    state.player.energy = 100;
    expect(startAttack(state, 'light')).toBe(true);
    expect(startUltimate(state)).toBe(false); // mid-swing: queued, not discarded
    expect(state.player.queuedUlt).toBe(true);
    expect(state.stats.ultimatesCast).toBe(0);
    step(state, 0.31); // past the 0.30s light swing
    expect(state.player.queuedUlt).toBe(false);
    expect(state.player.attack?.kind).toBe('ultimate');
    expect(state.stats.ultimatesCast).toBe(1);
    expect(state.player.energy).toBe(0);
  });

  it('executes a buffered ultimate while slash is mashed every frame', () => {
    const state = setup();
    state.player.energy = 100;
    for (let frame = 0; frame < 120; frame += 1) {
      startAttack(state, 'light');
      if (frame === 5) startUltimate(state); // pressed mid-chain, mid-swing
      updateGame(state, 1 / 60, idleInput);
    }
    expect(state.stats.ultimatesCast).toBe(1);
  });

  it('does not queue an ultimate pressed below 100 energy', () => {
    const state = setup();
    state.player.energy = 99;
    startAttack(state, 'light');
    expect(startUltimate(state)).toBe(false);
    expect(state.player.queuedUlt).toBe(false);
    step(state, 0.35);
    expect(state.stats.ultimatesCast).toBe(0);
  });

  it('consumes buffered actions in ultimate > skill > light priority', () => {
    const state = setup();
    state.player.energy = 100;
    startAttack(state, 'light');
    startAttack(state, 'light'); // buffered light
    startSkill(state, 'voltDash'); // buffered skill
    startUltimate(state); // buffered ultimate
    step(state, 0.31);
    expect(state.player.attack?.kind).toBe('ultimate');
    expect(state.player.queuedSkill).toBe('voltDash'); // still waiting behind the ult
    expect(state.player.queued).toBe(true);
    // Deliberate combo press: the skill was deferred by the ult consume, so
    // its deadline re-anchors to the ult's end and it fires right after the
    // cast (a never-deferred buffer would have gone stale mid-ult).
    step(state, 1.1); // past Zeko's 1.05s ultimate
    expect(state.player.queuedSkill).toBeNull();
    expect(state.stats.skillsCast).toBe(1);
    expect(state.player.attack?.kind).toBe('voltDash');
    step(state, 0.55); // past Volt Dash's 0.48s cast
    expect(state.player.attack?.kind).toBe('light');
  });

  it('keeps a skill pressed during a long cast, firing when the cast ends', () => {
    const state = setup();
    expect(startSkill(state, 'stormbellSpin')).toBe(true); // 0.9s cast
    expect(startSkill(state, 'voltDash')).toBe(false); // queued during the cast
    step(state, 0.95);
    expect(state.player.attack?.kind).toBe('voltDash');
    expect(state.stats.skillsCast).toBe(2);
  });

  it('drops a buffered skill whose swing was interrupted and consumed seconds later', () => {
    const state = setup();
    startAttack(state, 'light');
    startSkill(state, 'voltDash'); // queued, deadline = swing end + 0.4s
    state.player.attack = null; // swing cancelled (dash away / boss phase) before its consume point
    state.elapsed += 5; // five seconds spent repositioning
    step(state, 0.05);
    expect(state.player.queuedSkill).toBeNull();
    expect(state.stats.skillsCast).toBe(0);
    expect(state.player.attack).toBeNull();
  });

  it('drops a stale buffered ultimate instead of firing it haunted', () => {
    const state = setup();
    state.player.energy = 100;
    startAttack(state, 'light');
    startUltimate(state); // queued
    state.player.attack = null;
    state.elapsed += 5;
    step(state, 0.05);
    expect(state.player.queuedUlt).toBe(false);
    expect(state.stats.ultimatesCast).toBe(0);
  });

  it('Stormbell Spin lifts him clear off the floor for the whole cast', () => {
    const state = setup();
    expect(startSkill(state, 'stormbellSpin')).toBe(true);
    let peak = 0;
    let airtime = 0;
    for (let i = 0; i < 90; i += 1) {
      updateGame(state, 1 / 60, idleInput);
      peak = Math.max(peak, state.player.jump);
      if (state.player.jump > 0) airtime += 1 / 60;
    }
    // He is the storm's source now: the drop has to fall on the pack from
    // above the lane, not boil around his boots.
    expect(peak).toBeGreaterThan(90);
    // Airborne for the 0.9s spin, landing as it closes.
    expect(airtime).toBeGreaterThan(0.85);
  });

  it('Stormbell Spin only strikes the lane he is standing in', () => {
    const state = setup();
    const sameLane = addEnemy(state, 1000, 420, 1); // 120px away, his lane
    const nextLane = addEnemy(state, 1000, 420, 2); // same distance, one lane over
    startSkill(state, 'stormbellSpin');
    for (let i = 0; i < 20; i += 1) updateGame(state, 1 / 60, idleInput);
    expect(sameLane.hp).toBeLessThan(1000);
    expect(nextLane.hp).toBe(1000); // art and rule agree: the storm is in his lane
  });

  it('Crackling Barrage shoves what it arcs into, and plants bosses', () => {
    const state = setup();
    const demon = addEnemy(state, 1000, 460, 1);
    startSkill(state, 'cracklingBarrage');
    for (let i = 0; i < 30; i += 1) updateGame(state, 1 / 60, idleInput);
    const shoved = demon.x - 460;
    // 12px per arc that reaches it, so one or both forward arcs - never a launch.
    expect(shoved).toBeGreaterThanOrEqual(12);
    expect(shoved % 12).toBe(0);

    const bossState = setup();
    const armored = addEnemy(bossState, 1000, 460, 1);
    armored.kind = 'armored';
    startSkill(bossState, 'cracklingBarrage');
    for (let i = 0; i < 30; i += 1) updateGame(bossState, 1 / 60, idleInput);
    const nudged = armored.x - 460;
    // 3px a hit: a shrug. A boss never gets walked across the arena by a 7s skill.
    expect(nudged % 3).toBe(0);
    expect(nudged).toBeLessThan(shoved);
  });

  it('Crackling Barrage burns ranged shots out of the air', () => {
    const state = setup();
    // Parked in the air, 120px out: only the arcs can reach it, so an empty list
    // proves the barrage ate it rather than the spark guard at contact range.
    const list = state.enemyProjectiles ?? (state.enemyProjectiles = []);
    list.push({
      id: 1, x: 420, lane: 1, vx: 0, damage: 12, radius: 11,
      color: '#38bdf8', coreColor: '#fef3c7', style: 'talisman',
      life: 2.2, maxLife: 2.2, minionId: 'shrineAcolyte',
    });
    updateGame(state, 1 / 60, idleInput);
    expect(state.enemyProjectiles ?? []).toHaveLength(1); // untouched without the skill

    expect(state.stats.barrageParries).toBe(0);
    startSkill(state, 'cracklingBarrage');
    for (let i = 0; i < 40; i += 1) updateGame(state, 1 / 60, idleInput);
    expect(state.enemyProjectiles ?? []).toHaveLength(0);
    expect(state.stats.barrageParries).toBe(1);
  });
});
