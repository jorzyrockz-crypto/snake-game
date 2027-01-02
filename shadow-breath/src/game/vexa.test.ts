import { describe, expect, it, vi } from 'vitest';
import {
  ATLASES,
  BASIC_ATTACK_NAMES,
  CHARACTERS,
  CRESCENT_SWEEP,
  ECLIPSE_HOWL,
  GRIMM_VFX_ATLAS,
  GRIMM_VFX_FRAMES,
  HEX_BOLT,
  VEXA_BOLT_ATLAS,
  VEXA_BOLT_FRAMES,
  HERO_SKILL_IDS,
  PHANTOM_ECLIPSE,
  VEXA_DECOYS,
  VEXA_HEX,
  VEXA_SKILLS,
  VEXA_SKILL_ATLASES,
  isVexaSkill,
} from './config';
import { PET_CONFIGS } from './pets';
import {
  applyHex,
  basicHit,
  createGameState,
  hudForState,
  spawnEnemy,
  startDash,
  startSkill,
  startUltimate,
  updateGame,
} from './simulation';
import type { EnemyStateData, GameState, InputState } from './types';

const idleInput: InputState = { left: false, right: false, up: false, down: false };

function step(state: GameState, seconds: number): void {
  const frames = Math.ceil(seconds / (1 / 60));
  for (let i = 0; i < frames; i += 1) updateGame(state, 1 / 60, idleInput);
}

function setup(withPet = true): GameState {
  // Grimm's crit rolls Math.random — pin it off (0.99 > 8% chance) for deterministic damage.
  vi.spyOn(Math, 'random').mockReturnValue(0.99);
  const state = createGameState('vexa', 'story');
  state.spawnIn = 999;
  state.enemies = [];
  state.decoys = [];
  state.player.x = 300;
  state.player.lane = 1;
  state.player.facing = 1;
  state.player.inv = 0;
  state.player.attack = null;
  state.player.queued = false;
  state.player.jump = 0;
  state.player.jumpVy = 0;
  state.player.energy = 0;
  if (!withPet) state.pet = null;
  return state;
}

function addEnemy(state: GameState, hp = 1000, x = 420, lane = 1): EnemyStateData {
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
    hexTimer: 0,
  });
  return enemy;
}

describe('Vexa roster wiring', () => {
  it('registers Vexa with Grimm, her kit names/cooldowns, and the Mattock-style guards', () => {
    expect(CHARACTERS.vexa).toMatchObject({
      name: 'Vexa',
      className: 'Mirage Trickster',
      petId: 'grimm',
      hp: 78, // -20% base stats pass (was 98)
      damage: 17, // -20% base stats pass (was 21)
      ultimate: 'Phantom Eclipse (Shadow Burst)',
    });
    expect(ATLASES.vexa).toMatchObject({ asset: 'vexa', columns: 4, rows: 4, cellSize: 512 });
    // Supplied witch sheet: idle/run/attack/special rows at 2048², 512 cells.
    expect(ATLASES.vexa).toMatchObject({
      file: 'vexa-mirage-trickster-spritesheet.webp',
      width: 2048,
      height: 2048,
      rowMap: { idle: 0, run: 1, attack: 2, special: 3 },
    });
    // Spec cooldowns: S1 6.0s, S2 4.5s, S3 11.0s.
    expect(VEXA_SKILLS.shadowBlink).toMatchObject({ name: 'Shadow Blink', key: 'U / 1', cooldown: 6 });
    expect(VEXA_SKILLS.crescentSweep).toMatchObject({ name: 'Crescent Sweep', key: 'I / 2', cooldown: 4.5 });
    expect(VEXA_SKILLS.hallOfMirrors).toMatchObject({ name: 'Hall of Mirrors', key: 'O / 3', cooldown: 11 });
    expect(HERO_SKILL_IDS.vexa).toEqual(['shadowBlink', 'crescentSweep', 'hallOfMirrors']);
    expect(BASIC_ATTACK_NAMES.vexa).toBe('Crescent Hex Bolt');
    expect(isVexaSkill('shadowBlink')).toBe(true);
    expect(isVexaSkill('spiritFistBarrage')).toBe(false);
  });

  it('bonds Grimm with Guile (speed/crit) and a 4.0s hex-seeking Shadow Pounce', () => {
    const grimm = PET_CONFIGS.grimm;
    expect(grimm.passive).toMatchObject({ bonusSpeedPct: 0.06, critChance: 0.08, bonusMaxHpPct: 0 });
    expect(grimm.assist).toMatchObject({ cooldownSec: 4.0, behavior: 'pounce', debuffTag: 'hex' });
    expect(grimm.sync).toMatchObject({ id: 'eclipse_howl', triggersOn: ['s3', 'ultimate'], bonusEnergy: 8 });
    // Supplied Grimm sheet rows: idle / follow / Shadow Pounce / Eclipse Howl.
    expect(grimm.atlas).toMatchObject({
      asset: 'grimmPet',
      path: 'vexa-grimm-pet-atlas.webp',
      grid: { cols: 4, rows: 4 },
      rows: { idle: 0, follow: 1, assist: 2, sync: 3 },
    });
    // Pounce playback starts on the lunge; Eclipse Howl plays gather→flare→ring once.
    expect(grimm.anim).toMatchObject({ assistStartFrame: 1, syncFrames: [0, 1, 2, 3], syncAnimSec: 0.9 });

    const state = setup();
    expect(state.pet?.id).toBe('grimm');
    // 252 base speed with Grimm's +6% Guile bonus baked in.
    expect(state.player.speed).toBe(Math.round(CHARACTERS.vexa.speed * 1.09)); // 6% Guile + 3% Nightstalker's Vow
    expect(state.player.maxHp).toBe(CHARACTERS.vexa.hp);
    expect(state.decoys).toEqual([]);
    expect(hudForState(state).skillCooldowns.shadowBlink).toBe(0);
    expect(hudForState(state).skillCooldowns.hallOfMirrors).toBe(0);
  });

  it('rejects Vexa skills on other heroes', () => {
    const ren = createGameState('ren', 'story');
    ren.spawnIn = 999;
    expect(startSkill(ren, 'shadowBlink')).toBe(false);
  });
});

describe('Crescent Hex Bolt + Hex', () => {
  it('fires travelling bolts that pierce, apply Hex, and build energy on first hit', () => {
    const state = setup();
    const near = addEnemy(state, 1000, 400, 1);
    const far = addEnemy(state, 1000, 520, 1);
    const offLane = addEnemy(state, 1000, 420, 0);

    basicHit(state, 0, 'light');
    step(state, 0.35);

    expect(near.hp).toBeLessThan(1000);
    expect(near.hexTimer).toBeGreaterThan(0);
    expect(far.hp).toBeLessThan(1000); // piercing: the same bolt reaches through
    expect(offLane.hp).toBe(1000); // lane-separated demons are untouched
    expect(state.player.energy).toBeGreaterThan(0);
  });

  it('hexed demons take +15% damage while the brand burns', () => {
    const state = setup();
    const plain = addEnemy(state, 1000, 420, 1);
    const hexed = addEnemy(state, 1000, 480, 1);
    applyHex(state, hexed);
    basicHit(state, 0, 'light');
    step(state, 0.4);
    const plainDamage = 1000 - plain.hp;
    const hexedDamage = 1000 - hexed.hp;
    expect(plainDamage).toBeGreaterThan(0);
    expect(hexedDamage).toBeGreaterThan(plainDamage * 1.1);
    expect(hexedDamage).toBeLessThan(plainDamage * 1.3);
  });

  it('heavy basics loose a twin pair of bolts', () => {
    const state = setup();
    basicHit(state, 0, 'heavy');
    const bolts = state.effects.filter((effect) => effect.kind === 'hexBolt');
    expect(bolts).toHaveLength(2);
  });
});

describe('Mirage decoys (Mirage Step, Blink, Mirrors)', () => {
  it('dash leaves a decoy that detonates into hex mist on expiry', () => {
    const state = setup(false);
    state.player.x = 400;
    const victim = addEnemy(state, 1000, 430, 1);
    expect(startDash(state, { ...idleInput, right: true })).toBe(true);
    expect(state.decoys).toHaveLength(1);
    expect(state.decoys[0].x).toBe(400);

    step(state, VEXA_DECOYS.dash.duration + 0.25);
    expect(state.decoys).toHaveLength(0);
    expect(victim.hp).toBeLessThan(1000);
    expect(victim.hexTimer).toBeGreaterThan(0);
    expect(victim.slow).toBeGreaterThan(0);
  });

  it('a demon striking a decoy bursts it in its face and never touches Vexa', () => {
    const state = setup(false);
    state.player.x = 400;
    startDash(state, { ...idleInput, right: true });
    state.player.x = 850; // Vexa is long gone; the decoy holds her spot
    const attacker = addEnemy(state, 1000, 430, 1);
    attacker.state = 'windup';
    attacker.timer = 0.03;
    const hpBefore = state.player.hp;
    step(state, 0.2);
    expect(state.decoys).toHaveLength(0);
    expect(attacker.hp).toBeLessThan(1000);
    expect(state.player.hp).toBe(hpBefore);
  });

  it('demons in taunt range chase the decoy instead of Vexa', () => {
    const state = setup(false);
    state.player.x = 400;
    startDash(state, { ...idleInput, right: true });
    state.player.x = 850;
    const demon = addEnemy(state, 1000, 520, 1);
    demon.speed = 60;
    demon.attackCd = 0;
    demon.state = 'chase';
    demon.timer = 0;
    step(state, 0.3);
    expect(demon.x).toBeLessThan(520); // marching left toward the mirage, right away from Vexa
  });

  it('Shadow Blink teleports forward through enemies and leaves a trapping decoy', () => {
    const state = setup(false);
    const victim = addEnemy(state, 1000, 400, 1);
    expect(startSkill(state, 'shadowBlink')).toBe(true);
    step(state, 0.12); // specials resolve at hitAt, like every hero's kit
    expect(state.player.x).toBeGreaterThan(500);
    expect(state.decoys).toHaveLength(1);
    expect(state.decoys[0].x).toBe(300);
    expect(victim.hp).toBeLessThan(1000); // pass-through damage
    expect(victim.hexTimer).toBeGreaterThan(0);
    expect(hudForState(state).skillCooldowns.shadowBlink).toBeGreaterThan(0);

    step(state, VEXA_DECOYS.blink.duration + 0.3);
    expect(state.decoys).toHaveLength(0);
    expect(victim.hp).toBeLessThan(985); // detonation on top of the pass-through
  });

  it('Hall of Mirrors fans out three decoys that detonate in sequence', () => {
    const state = setup(false);
    const byLane0 = addEnemy(state, 1000, 170, 0);
    const byLane1 = addEnemy(state, 1000, 340, 1);
    const byLane2 = addEnemy(state, 1000, 480, 2);
    expect(startSkill(state, 'hallOfMirrors')).toBe(true);
    step(state, 0.2); // cast resolves at hitAt; decoys live 2.4s/2.85s/3.3s from then
    expect(state.decoys).toHaveLength(3);

    step(state, VEXA_DECOYS.mirrors.duration);
    expect(state.decoys).toHaveLength(2); // first mirror has burst, the others still mock
    step(state, VEXA_DECOYS.mirrors.step + 0.05);
    expect(state.decoys).toHaveLength(1);
    step(state, VEXA_DECOYS.mirrors.step + 0.4);
    expect(state.decoys).toHaveLength(0);
    expect(byLane0.hp).toBeLessThan(1000);
    expect(byLane1.hp).toBeLessThan(1000);
    expect(byLane2.hp).toBeLessThan(1000);
    expect(byLane1.slow).toBeGreaterThan(0);
  });
});

describe('Crescent Sweep', () => {
  it('cleaves ahead, applies Hex, and disrupts a telegraphed wind-up', () => {
    const state = setup(false);
    const victim = addEnemy(state, 1000, 470, 1);
    victim.state = 'windup';
    victim.timer = 5;
    expect(startSkill(state, 'crescentSweep')).toBe(true);
    step(state, 0.35);
    expect(victim.hp).toBeLessThan(1000);
    expect(victim.hexTimer).toBeGreaterThan(0);
    expect(victim.state).not.toBe('windup');
    expect(victim.stun).toBeGreaterThan(0);
  });
});

describe('Grimm + Phantom Eclipse', () => {
  it('Grimm pounces the nearest hexed demon, refreshing Hex and slowing it', () => {
    const state = setup();
    const pet = state.pet!;
    pet.x = 250;
    pet.lane = 1;
    pet.assistCd = 0;
    const closer = addEnemy(state, 1000, 265, 1); // nearer, but unhexed
    const hexed = addEnemy(state, 1000, 330, 1);
    hexed.hexTimer = 0.05; // about to expire — Grimm should refresh it

    step(state, 0.25);
    expect(hexed.hp).toBeLessThan(1000);
    expect(hexed.hexTimer).toBeGreaterThan(3);
    expect(hexed.slow).toBeGreaterThan(0);
    expect(closer.hp).toBe(1000); // Grimm ignored the unhexed demon entirely
    expect(pet.assistCd).toBeGreaterThan(3); // 4.0s pounce cooldown restarted
  });

  it('Eclipse Howl on Hall of Mirrors empowers the decoys and grants energy', () => {
    const state = setup();
    expect(startSkill(state, 'hallOfMirrors')).toBe(true);
    step(state, 0.2);
    expect(state.decoys).toHaveLength(3);
    state.decoys.forEach((decoy) => {
      expect(decoy.empowered).toBe(true);
      expect(decoy.damage).toBe(Math.round(VEXA_DECOYS.mirrors.damage * VEXA_DECOYS.empoweredMultiplier));
    });
    expect(state.player.energy).toBe(8);
  });

  it('Phantom Eclipse detonates every Hex and stuns the survivors', () => {
    const state = setup();
    const hexed = addEnemy(state, 1000, 500, 1);
    hexed.hexTimer = VEXA_HEX.duration;
    const plain = addEnemy(state, 1000, 620, 1);
    const far = addEnemy(state, 1000, 700, 0);
    state.player.energy = 100;

    expect(startUltimate(state)).toBe(true);
    step(state, 0.7);

    // One Hex stack = the eclipse hit +30% of it; unhexed takes the base hit.
    const eclipseBase = PHANTOM_ECLIPSE.damage;
    expect(hexed.hp).toBeLessThanOrEqual(1000 - Math.round(eclipseBase * (1 + VEXA_HEX.stackDetonationBonusPct)));
    expect(hexed.hexTimer).toBe(0);
    expect(hexed.hexStacks).toBe(0);
    expect(plain.hp).toBeLessThanOrEqual(1000 - eclipseBase);
    expect(far.hp).toBeLessThan(1000); // screen-wide ambush reaches every lane
    // The spec's 2.0s eclipse stun, minus the ~0.15s already ticked since the hit.
    expect(PHANTOM_ECLIPSE.stun).toBe(2);
    expect(hexed.stun).toBeGreaterThan(1.5);
    expect(state.shake).toBeGreaterThan(0);
  });

  it('the ultimate detonates live decoys instead of letting them expire politely', () => {
    const state = setup(false);
    startDash(state, { ...idleInput, right: true });
    expect(state.decoys).toHaveLength(1);
    state.player.energy = 100;
    expect(startUltimate(state)).toBe(true);
    step(state, 0.7);
    expect(state.decoys).toHaveLength(0);
  });
});

describe('Grimm pet-VFX sheet (windowed rows)', () => {
  it('registers the supplied sheet once and windows its four sequences', () => {
    expect(GRIMM_VFX_ATLAS).toMatchObject({
      asset: 'grimmVfx',
      file: 'grimm-skill-vfx-atlas.webp',
      width: 2048,
      height: 2048,
      columns: 4,
      rows: 4,
      cellSize: 512,
    });
    expect(GRIMM_VFX_FRAMES.grimmPounce).toMatchObject({ first: 0, last: 3 });
    expect(GRIMM_VFX_FRAMES.grimmHexBurst).toMatchObject({ first: 4, last: 7 });
    expect(GRIMM_VFX_FRAMES.eclipseHowl).toMatchObject({ first: 8, last: 11 });
    expect(GRIMM_VFX_FRAMES.grimmEmpower).toMatchObject({ first: 12, last: 15 });
  });

  it('plays the pounce row on the victim and anchors the Hex mark row over it', () => {
    const state = setup();
    const victim = addEnemy(state, 1000, 330, 1);
    state.pet!.x = 250;
    state.pet!.lane = 1;
    state.pet!.assistCd = 0;
    step(state, 0.25);

    const pounce = state.effects.find((effect) => effect.kind === 'grimmPounce');
    const hexBurst = state.effects.find((effect) => effect.kind === 'grimmHexBurst');
    expect(pounce).toBeDefined();
    // Anchored on the victim (the 5px knockback lands after the effect spawns).
    expect(Math.abs(pounce!.x - victim.x)).toBeLessThan(12);
    expect(hexBurst).toBeDefined();
    // The mark row is offset a beat later so the burst lands after the claw.
    expect(hexBurst!.delay).toBeGreaterThan(0);
    expect(hexBurst!.duration).toBe(GRIMM_VFX_FRAMES.grimmHexBurst.duration);
  });

  it('rings the Eclipse Howl on Vexa and overlays the empowerment flame on buffed decoys', () => {
    const state = setup();
    expect(startSkill(state, 'hallOfMirrors')).toBe(true);
    step(state, 0.2);
    const howl = state.effects.find((effect) => effect.kind === 'eclipseHowl');
    expect(howl).toBeDefined();
    expect(howl!.x).toBeCloseTo(state.player.x, 0);
    expect(howl!.duration).toBe(GRIMM_VFX_FRAMES.eclipseHowl.duration);
    const empowers = state.effects.filter((effect) => effect.kind === 'grimmEmpower');
    expect(empowers).toHaveLength(state.decoys.length);
    empowers.forEach((effect, index) => {
      expect(effect.x).toBeCloseTo(state.decoys[index].x, 0);
    });
  });
});

describe('Crescent Hex Bolt sheet + projectile tuning', () => {
  it('registers the supplied bolt sheet with its four windowed rows', () => {
    expect(VEXA_BOLT_ATLAS).toMatchObject({
      asset: 'vexaBolt',
      file: 'vexa-crescent-hex-bolt-atlas.webp',
      width: 2048,
      height: 2048,
      columns: 4,
      rows: 4,
      cellSize: 512,
    });
    expect(VEXA_BOLT_FRAMES.hexBoltCast).toMatchObject({ first: 0, last: 3 });
    expect(VEXA_BOLT_FRAMES.hexBolt).toMatchObject({ first: 4, last: 7, progress: true });
    expect(VEXA_BOLT_FRAMES.hexBoltHit).toMatchObject({ first: 8, last: 11 });
    expect(VEXA_BOLT_FRAMES.hexBoltFade).toMatchObject({ first: 12, last: 15 });
  });

  it('matches the supplied projectile tuning (560 px/s, 350px reach, pierce 2, +4 energy)', () => {
    expect(HEX_BOLT.speed).toBe(560);
    expect(HEX_BOLT.range).toBe(350);
    expect(HEX_BOLT.duration).toBeCloseTo(350 / 560, 5);
    expect(HEX_BOLT.pierce).toBe(2);
    expect(HEX_BOLT.energyPerHit).toBe(4);
  });

  it('flashes the cast row at the staff tip and anchors the impact row on the demon', () => {
    const state = setup(false);
    const victim = addEnemy(state, 1000, 480, 1);
    basicHit(state, 0, 'light');
    const cast = state.effects.find((effect) => effect.kind === 'hexBoltCast');
    expect(cast).toBeDefined();
    expect(cast!.x).toBeCloseTo(state.player.x + HEX_BOLT.spawnOffset, 0);

    step(state, 0.3);
    const impact = state.effects.find((effect) => effect.kind === 'hexBoltHit');
    expect(impact).toBeDefined();
    expect(Math.abs(impact!.x - victim.x)).toBeLessThan(8);
    expect(state.effects.some((effect) => effect.kind === 'hexBoltFade')).toBe(false);
  });

  it('pierces at most two demons and pays +4 Energy for each hit', () => {
    const state = setup(false);
    addEnemy(state, 1000, 430, 1);
    addEnemy(state, 1000, 470, 1);
    const third = addEnemy(state, 1000, 505, 1);
    basicHit(state, 0, 'light');
    step(state, 0.4);
    expect(state.player.energy).toBe(HEX_BOLT.energyPerHit * HEX_BOLT.pierce);
    expect(third.hp).toBe(1000); // beyond the pierce cap
  });

  it('breaks apart with the fade row when the bolt reaches max range untouched', () => {
    const state = setup(false);
    basicHit(state, 0, 'light');
    step(state, HEX_BOLT.duration + 0.1);
    const fade = state.effects.find((effect) => effect.kind === 'hexBoltFade');
    expect(fade).toBeDefined();
    expect(fade!.x).toBeGreaterThan(state.player.x + HEX_BOLT.range - 40);
    expect(state.effects.some((effect) => effect.kind === 'hexBoltHit')).toBe(false);
  });
});

describe('Vexa spec pass (S1-S4 tuning, Hex stacks, blind, Grimm synergies)', () => {
  it('registers the four supplied skill atlases on the Vexa sheet paths', () => {
    expect(VEXA_SKILL_ATLASES.shadowBlink.file).toBe('vexa-shadow-blink-atlas.webp');
    expect(VEXA_SKILL_ATLASES.crescentSweep.file).toBe('vexa-crescent-sweep-atlas.webp');
    expect(VEXA_SKILL_ATLASES.hallOfMirrors.file).toBe('vexa-hall-of-mirrors-atlas.webp');
    expect(VEXA_SKILL_ATLASES.phantomEclipse.file).toBe('vexa-phantom-eclipse-atlas.webp');
    Object.values(VEXA_SKILL_ATLASES).forEach((atlas) => {
      expect(atlas).toMatchObject({ width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512 });
    });
  });

  it('stacks Hex up to three and refreshes the 4s brand on every application', () => {
    const state = setup(false);
    const demon = addEnemy(state, 1000, 700, 1);
    expect(applyHex(state, demon)).toBe(1);
    expect(demon.hexTimer).toBe(VEXA_HEX.duration);
    expect(applyHex(state, demon)).toBe(2);
    expect(applyHex(state, demon)).toBe(VEXA_HEX.maxStacks);
    expect(applyHex(state, demon)).toBe(VEXA_HEX.maxStacks); // capped, never overflows
    step(state, VEXA_HEX.duration + 0.05);
    expect(demon.hexTimer).toBe(0);
    expect(demon.hexStacks).toBe(0); // stacks ride the brand and die with it
  });

  it('Shadows Blink decoy blinds regular demons (never bosses) when it bursts', () => {
    const state = setup(false);
    const demon = addEnemy(state, 1000, 300, 1);
    const boss = addEnemy(state, 1000, 300, 1);
    boss.kind = 'boss';
    expect(startSkill(state, 'shadowBlink')).toBe(true);
    step(state, 0.12);
    expect(state.decoys[0].blinds).toBe(true);
    expect(demon.blindTimer ?? 0).toBe(0); // the blast lands when the decoy detonates
    step(state, VEXA_DECOYS.blink.duration + 0.2);
    expect(demon.blindTimer ?? 0).toBeGreaterThan(2);
    expect(boss.blindTimer ?? 0).toBe(0);
  });

  it('feeds +2 Energy per connecting Crescent Sweep blade', () => {
    const state = setup(false);
    // Blades launch lane-offset (±0.5) and curve home, so put the demons in
    // their opening lanes right in front of Vexa.
    addEnemy(state, 1000, 360, 0);
    addEnemy(state, 1000, 360, 2);
    expect(startSkill(state, 'crescentSweep')).toBe(true);
    step(state, 0.6);
    expect(state.player.energy).toBe(CRESCENT_SWEEP.energyPerBlade * 2);
    expect(state.stats.shadowArtCharge).toBe(CRESCENT_SWEEP.energyPerBlade * 2);
  });

  it("Eclipse Howl on Hall of Mirrors detonates nearby Hex and surges Vexa's crits", () => {
    const state = setup();
    const hexed = addEnemy(state, 1000, 400, 1); // inside the 150px howl ring
    applyHex(state, hexed);
    applyHex(state, hexed); // two stacks to spend
    const distant = addEnemy(state, 1000, 980, 1); // outside the ring, keeps its mark
    applyHex(state, distant);
    expect(startSkill(state, 'hallOfMirrors')).toBe(true);
    step(state, 0.2);

    expect(state.player.critBonusTimer).toBeGreaterThan(ECLIPSE_HOWL.critBuffDuration - 0.5);
    // Detonation damage is rounded in the sim before the Hex multiplier applies.
    const expected = Math.round(CHARACTERS.vexa.damage * ECLIPSE_HOWL.hexDetonationPct * 2) * VEXA_HEX.damageTakenMultiplier;
    expect(hexed.hp).toBeCloseTo(1000 - expected, 5);
    expect(hexed.hexStacks).toBe(1); // spent, then re-branded by the howl
    expect(distant.hp).toBe(1000);
  });

  it('Phantom Eclipse scales its burst with the Hex stacks it consumes and grants the surge', () => {
    const state = setup();
    const triple = addEnemy(state, 1000, 980, 1);
    triple.hexTimer = VEXA_HEX.duration;
    triple.hexStacks = 3;
    const single = addEnemy(state, 1000, 940, 1);
    single.hexTimer = VEXA_HEX.duration;
    single.hexStacks = 1;
    state.player.energy = 100;

    expect(startUltimate(state)).toBe(true);
    step(state, 0.7);

    const base = PHANTOM_ECLIPSE.damage;
    expect(triple.hp).toBeCloseTo(1000 - Math.round(base * (1 + VEXA_HEX.stackDetonationBonusPct * 3)), 5);
    expect(single.hp).toBeCloseTo(1000 - Math.round(base * (1 + VEXA_HEX.stackDetonationBonusPct)), 5);
    expect(triple.hexStacks).toBe(0);
    expect(state.player.hexSpeedTimer).toBeGreaterThan(PHANTOM_ECLIPSE.speedBuffDuration - 0.5);
  });

  it('caps the S4 stack multiplier at 1.9x and never lets a burst be double-dipped', () => {
    // 3 stacks x +30% = 1.9x ceiling: an unbounded formula would snowball bosses.
    expect(VEXA_HEX.maxStacks).toBe(3);
    expect(1 + VEXA_HEX.stackDetonationBonusPct * VEXA_HEX.maxStacks).toBeCloseTo(1.9, 5);

    // Pet off: Grimm's auto-pounce would muddy the damage delta.
    const state = setup(false);
    const victim = addEnemy(state, 5000, 900, 1);
    victim.hexTimer = VEXA_HEX.duration;
    victim.hexStacks = VEXA_HEX.maxStacks;
    state.player.energy = 100;
    expect(startUltimate(state)).toBe(true);
    step(state, 1.3); // past the 0.55s hit and the 1.1s cast
    const firstBurst = 5000 - victim.hp;
    expect(firstBurst).toBeCloseTo(Math.round(PHANTOM_ECLIPSE.damage * 1.9), 5);
    expect(victim.hexStacks).toBe(0); // spent, so nothing lingers to re-detonate

    // A second eclipse immediately after finds no stacks: plain base damage only.
    state.player.energy = 100;
    victim.hp = 5000;
    expect(startUltimate(state)).toBe(true);
    step(state, 1.3);
    expect(5000 - victim.hp).toBeCloseTo(PHANTOM_ECLIPSE.damage, 5);
  });

  it("applies Grimm's +15% movement surge while the eclipse buff runs", () => {
    const input = { ...idleInput, right: true };
    const walk = (surge: boolean): number => {
      const state = setup(false);
      state.player.hexSpeedTimer = surge ? PHANTOM_ECLIPSE.speedBuffDuration : 0;
      const startX = state.player.x;
      const frames = Math.ceil(0.5 * 60);
      for (let i = 0; i < frames; i += 1) updateGame(state, 1 / 60, input);
      return state.player.x - startX;
    };
    const plain = walk(false);
    const surged = walk(true);
    expect(surged).toBeGreaterThan(plain);
    expect(surged / plain).toBeCloseTo(1 + PHANTOM_ECLIPSE.speedBuffPct, 1);
  });
});
