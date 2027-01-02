import { describe, expect, it } from 'vitest';
import {
  ATLASES,
  BASIC_ATTACK_NAMES,
  CHARACTERS,
  EARTH_AEGIS,
  GOLEM_AWAKENING,
  SEISMIC_COUNTER,
  SPIRIT_FIST_BARRAGE,
  HERO_SKILL_IDS,
  PEBBLE_PET,
  PEBBLE_VFX_ATLAS,
  PEBBLE_VFX_FRAMES,
  SKILL_ATLASES,
  SKILL_DEFINITIONS,
  THEO_SKILL_ATLASES,
  THEO_SKILLS,
  isTheoSkill,
} from './config';
import { PET_CONFIGS, petStatMultiplierForRank } from './pets';
import {
  basicHit,
  createGameState,
  hudForState,
  hurtPlayer,
  spawnEnemy,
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

function setup(withPet = false): GameState {
  const state = createGameState('theo', 'story');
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
  if (!withPet) state.pet = null; // isolate kit tests from Pebble's autonomous assists
  else if (state.pet) {
    state.pet.x = 222;
    state.pet.lane = 1;
  }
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

describe('Theo roster and Pebble companion', () => {
  it('registers Theo as the fifth hunter with Pebble as his pet', () => {
    expect(CHARACTERS.theo.name).toBe('Theo');
    expect(CHARACTERS.theo.petId).toBe('pebble');
    expect(CHARACTERS.theo.hp).toBeGreaterThan(CHARACTERS.ren.hp); // frontline brawler
    expect(CHARACTERS.theo.range).toBeGreaterThan(CHARACTERS.zeko.range); // mid-reach fists
    expect(CHARACTERS.theo.speed).toBeLessThan(CHARACTERS.zeko.speed);
    expect(HERO_SKILL_IDS.theo).toEqual(['spiritFistBarrage', 'seismicCounter', 'earthAegis']);
    expect(BASIC_ATTACK_NAMES.theo).toBe('Spirit-Fist Combo');
    expect(ATLASES.theo).toMatchObject({
      file: 'theo-spirit-fist-spritesheet-v2.webp', width: 2048, height: 2048, cellSize: 512,
    });
    expect(PEBBLE_PET).toMatchObject({ asset: 'pebblePet', file: 'theo-pebble-pet-atlas-v2.webp', width: 2048 });
    expect(isTheoSkill('spiritFistBarrage')).toBe(true);
    expect(isTheoSkill('frostCrescent')).toBe(false);
    expect(SKILL_DEFINITIONS.spiritFistBarrage.name).toBe('Spirit Fist Barrage');
    // The -20% base-stat pass (d41dbe5) moved this from 30.
    expect(THEO_SKILLS.seismicCounter.damage).toBe(24);
  });

  it('registers generated VFX atlases for all four Theo skills', () => {
    expect(Object.keys(THEO_SKILL_ATLASES).sort())
      .toEqual(['earthAegis', 'golemAwakening', 'seismicCounter', 'spiritFistBarrage']);
    Object.values(THEO_SKILL_ATLASES).forEach((atlas) => {
      expect(atlas.width).toBe(2048);
      expect(atlas.height).toBe(2048);
      expect(atlas.columns).toBe(4);
      expect(atlas.rows).toBe(4);
      expect(atlas.cellSize).toBe(512);
    });
    expect(SKILL_ATLASES.spiritFistBarrage.file).toContain('theo-');
    expect(SKILL_ATLASES.seismicCounter.file).toBe('theo-seismic-counter-atlas-v2.webp');
    expect(SKILL_ATLASES.earthAegis.file).toBe('theo-earth-aegis-atlas-v2.webp');
    expect(SKILL_ATLASES.golemAwakening.file).toBe('theo-golem-awakening-atlas-v2.webp');
    expect(SKILL_ATLASES.golemAwakening).toMatchObject({ asset: 'theoAwakening', columns: 4, rows: 4, cellSize: 512 });
  });

  it('spawns Pebble only for Theo and zeroes his kit state', () => {
    const state = createGameState('theo', 'story');
    expect(state.pet?.id).toBe('pebble');
    expect(PET_CONFIGS.pebble.passive.bonusMaxHpPct).toBe(0.08);
    // Mossy Bulwark + Mountain's Vow signature bond, on the -20% base HP.
    expect(state.player.hp).toBe(
      Math.round(
        CHARACTERS.theo.hp
          * (1 + PET_CONFIGS.pebble.passive.bonusMaxHpPct + (PET_CONFIGS.pebble.signatureBond?.bonusMaxHpPct ?? 0)),
      ),
    );
    expect(state.player.spiritFistBarrageCd).toBe(0);
    expect(state.player.guardTimer).toBe(0);
    expect(state.player.aegisShield).toBe(0);

    // Pets are universal now: every hero brings their own companion, so the
    // invariant is that Theo gets Pebble and nobody else does.
    const yuki = createGameState('yuki', 'story');
    expect(yuki.pet?.id).toBe(CHARACTERS.yuki.petId);
    expect(yuki.pet?.id).not.toBe('pebble');

    const hud = hudForState(state);
    expect(hud.skillCooldowns.spiritFistBarrage).toBe(0);
    expect(hud.skillCooldowns.seismicCounter).toBe(0);
    expect(hud.skillCooldowns.earthAegis).toBe(0);
    expect(hud.ultimateName).toContain('Colossal Golem Awakening');
  });

  it('extends to a Spirit Echo on every third landed light attack', () => {
    const state = setup();
    const enemy = addEnemy(state, 1000, 400);
    basicHit(state, 0, 'light');
    basicHit(state, 0, 'light');
    expect(state.texts.some((text) => text.text.includes('Spirit Echo'))).toBe(false);
    basicHit(state, 0, 'light');
    expect(state.texts.some((text) => text.text.includes('Spirit Echo'))).toBe(true);
    expect(enemy.stun).toBeGreaterThan(0); // light stagger
    // Two lights plus the 1.5x Spirit Echo third strike.
    expect(enemy.hp).toBeLessThanOrEqual(
      1000 - CHARACTERS.theo.damage * 2 - CHARACTERS.theo.damage * 1.5,
    );
    expect(state.player.basicAttackCount).toBe(3);
  });

  it('pummels a front cone on the sheet beats: ticks on frames 3/5/7, finisher on frame 10', () => {
    const state = setup(); // Theo at x=300, lane 1, facing right
    const inCone = addEnemy(state, 1000, 430); // 130 ahead: inside the flurry cone
    const farAhead = addEnemy(state, 1000, 650); // 350 ahead: beyond cone and finisher
    const behind = addEnemy(state, 1000, 180); // behind Theo: outside the cone
    const otherLane = addEnemy(state, 1000, 430, 2); // adjacent lane: fists stay in Theo's lane
    expect(SPIRIT_FIST_BARRAGE.fps).toBe(17); // 16 frames over ~0.941s
    expect(SPIRIT_FIST_BARRAGE.duration).toBeCloseTo(16 / 17, 2);
    expect(startSkill(state, 'spiritFistBarrage')).toBe(true);
    step(state, 0.2); // startup frames 0-2: the vortex/portals manifest, hitbox still off
    expect(inCone.hp).toBe(1000);
    step(state, 0.15); // frame 3 lead punch: first tick lands
    expect(inCone.hp).toBe(1000 - THEO_SKILLS.spiritFistBarrage.damage);
    expect(inCone.stun).toBeGreaterThan(0); // light stagger from the tick
    step(state, 0.3); // frames 5 and 7 ticks land; finisher (frame 10) not yet
    expect(inCone.hp).toBe(1000 - THEO_SKILLS.spiritFistBarrage.damage * 3);
    step(state, 0.5); // frame 10: twin-fist finisher + knockback burst, then recovery tail
    expect(inCone.hp).toBe(1000 - THEO_SKILLS.spiritFistBarrage.damage * 3 - SPIRIT_FIST_BARRAGE.finisherDamage);
    expect(inCone.x).toBeGreaterThan(430); // driven back by ticks + finisher
    expect(farAhead.hp).toBe(1000); // never in reach
    expect(behind.hp).toBe(1000);
    expect(otherLane.hp).toBe(1000);
  });

  it('anchors the barrage just ahead of Theo and keeps cast facing while he moves', () => {
    const state = setup();
    expect(startSkill(state, 'spiritFistBarrage')).toBe(true);
    step(state, 0.2); // effect manifested in front of Theo
    const barrage = state.effects.find((effect) => effect.kind === 'spiritFistBarrage');
    expect(barrage).toBeTruthy();
    expect(barrage!.facing).toBe(1);
    expect(barrage!.x).toBe(state.player.x + SPIRIT_FIST_BARRAGE.anchorOffset);
    const left: InputState = { left: true, right: false, up: false, down: false };
    for (let i = 0; i < 12; i += 1) updateGame(state, 1 / 60, left);
    expect(state.player.facing).toBe(-1); // Theo turned around...
    expect(barrage!.facing).toBe(1); // ...but the cast cone keeps its locked facing
    expect(barrage!.x).toBe(state.player.x + SPIRIT_FIST_BARRAGE.anchorOffset); // and rides with him
  });

  it('negates a hit inside the Seismic Counter window and slams forward on impact', () => {
    const state = setup(); // Theo at x=300, lane 1, facing right; slam origin lands at 420
    const front = addEnemy(state, 1000, 430); // in the spike path ahead of Theo
    const behindFar = addEnemy(state, 1000, 80); // far behind the slam origin: out of reach
    const otherLane = addEnemy(state, 1000, 380, 2); // adjacent lane: spikes stay in Theo's lane
    expect(startSkill(state, 'seismicCounter')).toBe(true);
    step(state, 0.35); // cast window spent, brace is up
    expect(state.player.guardTimer).toBeGreaterThan(0);
    hurtPlayer(state, 25);
    expect(state.player.hp).toBe(state.player.maxHp); // fully negated
    expect(state.player.guardTimer).toBe(0); // brace spent on the block
    expect(state.texts.some((text) => text.text.includes('SEISMIC COUNTER'))).toBe(true);
    expect(front.hp).toBe(1000); // wind-up: fists are still diving (atlas frames 4-7)
    step(state, 0.35); // past slamDelay: the fists smash down and spikes erupt (frame 8)
    expect(front.hp).toBe(1000 - THEO_SKILLS.seismicCounter.damage);
    expect(front.stun).toBeGreaterThan(0.5); // knocked down
    expect(front.x).toBeGreaterThan(430); // launched forward by the eruption
    expect(behindFar.hp).toBe(1000); // never inside the slam's reach
    expect(otherLane.hp).toBe(1000); // wrong lane
  });

  it('loops the brace for the full guard window and fizzles when unblocked', () => {
    const state = setup();
    const enemy = addEnemy(state, 1000, 380);
    expect(startSkill(state, 'seismicCounter')).toBe(true);
    step(state, 0.35); // brace effect is up (renderer loops atlas frames 0-3)
    const brace = state.effects.find((effect) => effect.kind === 'seismicCounter');
    expect(brace).toBeTruthy();
    expect(brace!.damage ?? 0).toBe(0); // brace marker, not the slam
    expect(brace!.duration).toBeCloseTo(SEISMIC_COUNTER.guardWindow);
    const right: InputState = { left: false, right: true, up: false, down: false };
    for (let i = 0; i < 12; i += 1) updateGame(state, 1 / 60, right);
    expect(brace!.x).toBeCloseTo(state.player.x, 0); // the crossed fists ride with Theo
    step(state, 1.2); // window expires with no block
    expect(state.player.guardTimer).toBe(0);
    expect(state.effects.some((effect) => effect.kind === 'seismicCounter')).toBe(false); // no slam fired
    expect(enemy.hp).toBe(1000);
  });

  it('forms on frame 3, deflects into the Aegis, then breaks with the expiry frames', () => {
    const state = setup();
    addEnemy(state, 1000, 200); // striking from Theo's left
    expect(startSkill(state, 'earthAegis')).toBe(true);
    step(state, 0.25); // activation frames 0-2: plates still gathering, shield not live yet
    expect(state.player.aegisShield).toBe(0);
    step(state, 0.1); // frame 3: the runic plates lock shut
    expect(state.player.aegisShield).toBe(EARTH_AEGIS.shield);
    const aegis = state.effects.find((effect) => effect.kind === 'earthAegis');
    expect(aegis).toBeTruthy();
    hurtPlayer(state, 20); // absorbed: deflect flash (phase 1), mirrored to the attacker's side
    expect(state.player.hp).toBe(state.player.maxHp);
    expect(state.player.aegisShield).toBe(EARTH_AEGIS.shield - 20);
    expect(aegis!.damage).toBe(1); // deflect phase
    expect(aegis!.facing).toBe(-1); // frame-9 flash mirrored toward the left-side attacker
    hurtPlayer(state, 60); // drains the rest, overflow lands on HP
    expect(state.player.aegisShield).toBe(0);
    expect(state.player.hp).toBe(state.player.maxHp - 35);
    expect(aegis!.damage).toBe(2); // break/expiry phase (frames 12-15)
    expect(aegis!.duration).toBeCloseTo(aegis!.time + EARTH_AEGIS.expiryDuration, 5);
  });

  it('plays the break frames once when the Aegis expires unbroken', () => {
    const state = setup();
    expect(startSkill(state, 'earthAegis')).toBe(true);
    step(state, 0.4); // shield live (frame 3)
    expect(state.player.aegisShield).toBe(EARTH_AEGIS.shield);
    step(state, 6.0); // past the 6s lifetime: expiry frames 12-15 are playing out
    expect(state.player.aegisShield).toBe(0);
    const aegis = state.effects.find((effect) => effect.kind === 'earthAegis');
    expect(aegis).toBeTruthy();
    expect(aegis!.damage).toBe(2); // expiry phase, not the orbit loop
    step(state, 0.4); // break tail finishes and the effect is gone
    expect(state.effects.some((effect) => effect.kind === 'earthAegis')).toBe(false);
  });

  it('pelts the nearest demon with spirit-stones and marks it for Theo', () => {
    const state = setup(true);
    const enemy = addEnemy(state, 1000, 430);
    step(state, 2.2); // Pebble's first assist toss lands (frame-2 spawn + travel)
    // round(hero basic damage × 0.35) stone damage
    expect(enemy.hp).toBe(1000 - Math.round(CHARACTERS.theo.damage * PET_CONFIGS.pebble.assist.damageMultiplier));
    expect(enemy.earthMark).toBeGreaterThan(0);

    const hpBefore = enemy.hp;
    basicHit(state, 0, 'light');
    expect(hpBefore - enemy.hp).toBeCloseTo(CHARACTERS.theo.damage * 1.12, 5);
    expect(enemy.earthMark).toBe(0); // the mark was spent on that hit
    expect(PET_CONFIGS.pebble.assist.cooldownSec).toBe(4.5);
    expect(PET_CONFIGS.pebble.assist.debuffBonusDamagePct).toBe(0.12);
    expect(PET_CONFIGS.pebble.assist.debuffDurationSec).toBe(3);
  });

  it('trails Theo\'s shoulder as he moves', () => {
    const state = setup(true);
    const startX = state.pet!.x;
    const right: InputState = { left: false, right: true, up: false, down: false };
    for (let i = 0; i < 36; i += 1) updateGame(state, 1 / 60, right);
    expect(state.pet!.x).toBeGreaterThan(startX + 40);
    expect(state.pet!.lane).toBeCloseTo(state.player.lane, 0);
  });

  it('resonates on S3 with a micro-shield and energy, then respects the 10s ICD', () => {
    const state = setup(true);
    expect(startSkill(state, 'earthAegis')).toBe(true);
    step(state, 0.35); // frame-3 lock-in: shield grants, then Pebble syncs (frame-8 flash)
    // 45 skill shield + a 10%-of-max-HP resonance micro-shield, strengthened by
    // rank and by Mountain's Vow (+25% Earth-Spirit Resonance shield).
    const bondShieldMult = petStatMultiplierForRank(state.pet!.rank ?? 1)
      * (1 + (PET_CONFIGS.pebble.signatureBond!.syncShieldBonusPct ?? 0));
    expect(state.player.aegisShield).toBe(
      EARTH_AEGIS.shield
        + Math.round(state.player.maxHp * PET_CONFIGS.pebble.sync.shieldPctMaxHp * bondShieldMult),
    );
    expect(state.player.energy).toBe(8);
    expect(state.pet!.syncCd).toBeGreaterThan(9);
    expect(state.pet!.syncTimer).toBeGreaterThan(0);

    step(state, 0.6); // let the cast finish
    state.player.energy = 100;
    const shieldBefore = state.player.aegisShield;
    expect(startUltimate(state)).toBe(true);
    step(state, 1.4);
    expect(state.player.aegisShield).toBe(shieldBefore); // ICD blocks a second resonance
  });

  it('keeps Pebble un-synced when Seismic Counter lands (sync is S3/Ultimate only)', () => {
    const state = setup(true);
    addEnemy(state, 1000, 380);
    expect(startSkill(state, 'seismicCounter')).toBe(true);
    step(state, 0.35);
    hurtPlayer(state, 25);
    expect(state.pet!.syncTimer).toBe(0);
    expect(state.pet!.syncCd).toBe(0);
  });

  it('manifests invulnerable, lands the frame-7 hit, then ticks the quake on frame 11', () => {
    const state = setup(); // Theo at x=300 facing right; the golem anchors 60px ahead (x=360)
    const near = addEnemy(state, 1000, 380);
    const far = addEnemy(state, 1000, 850); // beyond the 430px radius from the anchor
    state.player.energy = 100;
    expect(startUltimate(state)).toBe(true);
    const awakening = state.effects.find((effect) => effect.kind === 'golemAwakening');
    expect(awakening).toBeTruthy(); // manifestation starts on the press (frames 0-3)
    expect(awakening!.x).toBe(state.player.x + GOLEM_AWAKENING.anchorOffset);
    expect(state.player.inv).toBeGreaterThan(0); // invulnerable while the golem forms
    hurtPlayer(state, 10);
    expect(state.player.hp).toBe(state.player.maxHp); // manifest window negates the hit
    step(state, 0.35); // descent (frames 4-6): no contact yet
    expect(near.hp).toBe(1000);
    step(state, 0.25); // frame 7: colossal fists land; frame 8 cataclysm shake follows
    expect(near.hp).toBe(1000 - GOLEM_AWAKENING.damage);
    expect(near.stun).toBeGreaterThan(0.5);
    step(state, 0.35); // frame 11: lingering quake tick vents through the fissured earth
    expect(near.hp).toBe(1000 - GOLEM_AWAKENING.damage - GOLEM_AWAKENING.quakeTickDamage);
    expect(far.hp).toBe(1000);
    expect(state.effects.some((effect) => effect.kind === 'golemAwakening')).toBe(true); // recovery tail still playing
  });
});

describe('Pebble pet-VFX sheet (windowed rows)', () => {
  it('registers the supplied sheet once with its five windowed sequences', () => {
    expect(PEBBLE_VFX_ATLAS).toMatchObject({
      asset: 'pebbleVfx',
      file: 'pebble-skill-vfx-atlas.webp',
      width: 2048,
      height: 2048,
      columns: 4,
      rows: 4,
      cellSize: 512,
    });
    expect(PEBBLE_VFX_FRAMES.pebbleStoneCast).toMatchObject({ first: 0, last: 1 });
    expect(PEBBLE_VFX_FRAMES.pebbleStone).toMatchObject({ first: 2, last: 3, loop: true });
    expect(PEBBLE_VFX_FRAMES.pebbleEarthMark).toMatchObject({ first: 4, last: 7 });
    expect(PEBBLE_VFX_FRAMES.pebbleResonance).toMatchObject({ first: 8, last: 11 });
    expect(PEBBLE_VFX_FRAMES.pebbleShield).toMatchObject({ first: 12, last: 15 });
  });

  it('flashes the cast row at Pebble and anchors the Earth Mark row on the victim', () => {
    const state = setup(true);
    const enemy = addEnemy(state, 1000, 430);
    // Pebble's assist beat opens at 1.6s; the cast row only lives 0.2s at the pet,
    // so walk frame by frame instead of jumping past it.
    let cast;
    for (let i = 0; i < 150 && !cast; i += 1) {
      step(state, 1 / 60);
      cast = state.effects.find((effect) => effect.kind === 'pebbleStoneCast');
    }
    expect(cast).toBeDefined();
    expect(cast!.x).toBeCloseTo(state.pet!.x, 0);

    // Walk forward until the tossed crystal connects (~0.5s), then check the mark row.
    let mark;
    for (let i = 0; i < 150 && !mark; i += 1) {
      step(state, 1 / 60);
      mark = state.effects.find((effect) => effect.kind === 'pebbleEarthMark');
    }
    expect(mark).toBeDefined();
    expect(Math.abs(mark!.x - enemy.x)).toBeLessThan(20);
    expect(enemy.earthMark).toBeGreaterThan(0);
  });

  it('rings Earth-Spirit Resonance on Theo and shows the jade micro-shield dome', () => {
    const state = setup(true);
    expect(startSkill(state, 'earthAegis')).toBe(true);
    step(state, 0.35); // frame-3 lock-in, then Pebble syncs
    const resonance = state.effects.find((effect) => effect.kind === 'pebbleResonance');
    const shield = state.effects.find((effect) => effect.kind === 'pebbleShield');
    expect(resonance).toBeDefined();
    expect(shield).toBeDefined();
    expect(resonance!.x).toBeCloseTo(state.player.x, 0);
    expect(shield!.x).toBeCloseTo(state.player.x, 0);
    expect(resonance!.duration).toBe(PEBBLE_VFX_FRAMES.pebbleResonance.duration);
  });
});
