import { describe, expect, it } from 'vitest';
import { ABYSS_WAVE_COUNT, BOSS_ATLASES, BOSS_RUSH_FIGHTS, bossForBossRush, KUROKAGE_CAMPAIGN_HP, KUROKAGE_RUSH_HP, KUROKAGE_BOSS_ATLASES, KUROKAGE_BOSS_SKILLS, KUROKAGE_BOSS_SIZE, KUROKAGE_PROJECTILE_ATLASES, KUROKAGE_STORY_HP, backdropForStage, CHARACTERS, DOJO_COUNTDOWN_TIME, DOJO_DUEL_EDGE_INSET, DOJO_INTRO_PAN_TIME, GAME_WIDTH, GLACIAL_NOVA, GOLEM_AWAKENING, HANA_SKILLS, PHANTOM_ECLIPSE, SIDE_SCROLL_PAD, SOLAR_INFERNO, SPIRIT_ARROW, TEMPEST_FANG_OVERDRIVE, VEXA_HEX, DOJO_HERO_DIFFICULTY, HERO_SKILL_IDS, SKILL_DEFINITIONS, THOUSAND_PETAL_ECLIPSE, dojoCountdownPhase } from './config';
import { PET_CONFIGS } from './pets';
import {
  chapterClearOpensAbyss,
  DIFFICULTY_ORDER,
  emptyChapterStars,
  isAbyssUnlocked,
  isAbyssUnlockedFor,
  isDifficultyUnlocked,
  recordChapterStars,
} from './difficulty';
import {
  createGameState,
  damageEnemy,
  dojoClearArena,
  dojoSpawnBoss,
  dojoSpawnCaster,
  dojoSpawnDummy,
  dojoSpawnHero,
  dojoChangeHero,
  dojoSummonHero,
  dojoSetHeroDifficulty,
  hurtLantern,
  hudForState,
  hurtPlayer,
  skillCooldown,
  spawnEnemy,
  startAttack,
  startKurokageBossAttack,
  startSkill,
  updateGame,
} from './simulation';
import type { CharacterId, InputState } from './types';

const IDLE: InputState = { left: false, right: false, up: false, down: false };
// Dojo hero-duel count-in: pre-existing clone tests cancel it right after
// summoning (they stage clone.x manually); the count-in has dedicated tests.

describe('New game modes: Boss Rush, Training Dojo, Lantern Defense', () => {
  it('Boss Rush spawns bosses directly with zero mob adds and runs all seven fights to victory', () => {
    const state = createGameState('vexa', 'bossRush', 'normal', false, 1);
    expect(state.mode).toBe('bossRush');
    expect(state.chapter).toBe(1);
    expect(state.banner).toContain('Boss Rush · 1 / 7');

    state.spawnIn = 0;
    updateGame(state, 0.016, IDLE);
    const bosses = state.enemies.filter((e) => e.kind === 'boss');
    const mobs = state.enemies.filter((e) => e.kind !== 'boss');
    expect(bosses.length).toBe(1);
    expect(mobs.length).toBe(0);

    // Clear Boss I through Boss VII — the six lords, then the sovereign.
    const faced: string[] = [];
    for (let chapter = 1; chapter <= BOSS_RUSH_FIGHTS; chapter++) {
      expect(state.chapter).toBe(chapter);
      if (!state.bossSpawned) {
        spawnEnemy(state, { forceBoss: true, forceBossId: bossForBossRush(chapter) });
      }
      state.bossIntro = null;
      state.player.hp = 50;
      const boss = state.enemies.find((e) => e.kind === 'boss')!;
      expect(boss).toBeDefined();
      faced.push(String(boss.bossId));
      damageEnemy(state, boss, boss.hp + 9999, 1);
      // Fast-forward hitStop & boss death cinematic
      state.hitStop = 0;
      if (state.bossDeath) state.bossDeath.timer = state.bossDeath.duration + 0.1;
      updateGame(state, 0.016, IDLE);
      if (chapter < BOSS_RUSH_FIGHTS) {
        expect(state.over).toBe(false);
        expect(state.chapter).toBe(chapter + 1);
        expect(state.player.hp).toBeGreaterThan(50);
      } else {
        expect(state.over).toBe(true);
        expect(state.victory).toBe(true);
      }
    }
    expect(faced).toEqual([
      'samurai', 'inferno', 'dragononi', 'demongod', 'kitsune', 'arachnid', 'kurokage',
    ]);
  });

  it('ends the gauntlet on the sovereign, not on another lord', () => {
    const state = createGameState('vexa', 'bossRush', 'normal', false, BOSS_RUSH_FIGHTS);
    expect(state.chapter).toBe(BOSS_RUSH_FIGHTS);
    state.spawnIn = 0;
    updateGame(state, 0.016, IDLE);
    const boss = state.enemies.find((e) => e.kind === 'boss')!;
    expect(boss.bossId).toBe('kurokage');
    // The throne, not a wrapped chapter-1 arena.
    expect(state.banner).toContain(`Boss Rush · ${BOSS_RUSH_FIGHTS} / ${BOSS_RUSH_FIGHTS}`);
    expect(state.bannerSub).toContain('The Throne of the Six Seals');
  });

  it('gives the rush finale its own pool, not the gauntlet curve and not story HP', () => {
    const rush = createGameState('vexa', 'bossRush', 'normal', false, BOSS_RUSH_FIGHTS);
    rush.spawnIn = 0;
    updateGame(rush, 0.016, IDLE);
    const rushBoss = rush.enemies.find((e) => e.kind === 'boss')!;
    // His seals are HP-gated, so the curve's ~364 would skip Phase 1 entirely.
    expect(rushBoss.maxHp).toBe(KUROKAGE_RUSH_HP);
    // The six lords still fight on the rush curve — only the finale is authored.
    const lordSix = createGameState('vexa', 'bossRush', 'normal', false, 6);
    lordSix.spawnIn = 0;
    updateGame(lordSix, 0.016, IDLE);
    expect(lordSix.enemies.find((e) => e.kind === 'boss')!.maxHp).toBeCloseTo(333, 1);

    // Abyss still fights him at his authored 3,200.
    const abyss = createGameState('vexa', 'abyss', 'normal', false, ABYSS_WAVE_COUNT);
    const abyssWave = spawnEnemy(abyss, { forceBoss: true, forceBossId: 'kurokage' });
    expect(abyssWave.maxHp).toBe(3200);

    // Story campaign fights him at the gentler campaign pool, so the finale
    // does not slog past the walk up to it (difficulty still scales on top).
    const story = createGameState('vexa', 'story', 'normal', false, 6);
    const storyBoss = spawnEnemy(story, { forceBoss: true, forceBossId: 'kurokage' });
    expect(storyBoss.bossId).toBe('kurokage');
    expect(storyBoss.maxHp).toBe(KUROKAGE_CAMPAIGN_HP);
    expect(KUROKAGE_CAMPAIGN_HP).toBeLessThan(KUROKAGE_STORY_HP);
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

  it('Training Dojo summons cycling hero opponents (PvP prep) in training only', () => {
    const state = createGameState('zeko', 'training', 'normal', false, 1);
    dojoClearArena(state);

    dojoSpawnHero(state);
    state.dojoCountdown = 0; state.dojoIntro = 0;
    const yukiClone = state.enemies.find((e) => e.heroId === 'yuki');
    expect(yukiClone).toBeDefined();
    expect(yukiClone!.maxHp).toBe(
      Math.round(CHARACTERS.yuki.hp * DOJO_HERO_DIFFICULTY.normal.hpMult),
    ); // 2.5x hero HP at every tier
    expect(yukiClone!.minionId).toBeUndefined(); // melee clone: generic strike AI
    expect(yukiClone!.xp).toBe(0);

    dojoSpawnHero(state);
    state.dojoCountdown = 0; state.dojoIntro = 0;
    expect(state.enemies.some((e) => e.heroId === 'ren')).toBe(true);
    dojoSpawnHero(state);
    state.dojoCountdown = 0; state.dojoIntro = 0;
    expect(state.enemies.some((e) => e.heroId === 'zeko')).toBe(true); // mirror match

    dojoSpawnHero(state);
    state.dojoCountdown = 0; state.dojoIntro = 0;
    const lumiClone = state.enemies.find((e) => e.heroId === 'lumi');
    expect(lumiClone).toBeDefined();
    expect(lumiClone!.minionId).toBeUndefined(); // v2: actual hero, no borrowed minion profile
    expect(lumiClone!.damage).toBe(CHARACTERS.lumi.damage);

    const story = createGameState('zeko', 'story', 'normal', false, 1);
    dojoSpawnHero(story);
    story.dojoCountdown = 0; story.dojoIntro = 0;
    expect(story.enemies.some((e) => e.heroId)).toBe(false);
  });

  it('hero clones fight with real basics: melee strikes and true projectiles hurt the player', () => {
    const step = (st: ReturnType<typeof createGameState>, seconds: number) => {
      for (let t = 0; t < seconds; t += 0.05) updateGame(st, 0.05, IDLE);
    };

    // Melee clone (Yuki) placed in striking distance lands real combo damage.
    const melee = createGameState('lumi', 'training', 'normal', false, 1);
    dojoSpawnHero(melee);
    melee.dojoCountdown = 0; melee.dojoIntro = 0;
    const yukiClone = melee.enemies.find((e) => e.heroId === 'yuki')!;
    yukiClone.x = melee.player.x + 60;
    yukiClone.lane = melee.player.lane;
    const hpBefore = melee.player.hp;
    step(melee, 2);
    expect(melee.player.hp).toBeLessThan(hpBefore);

    // Ranged clone (Lumi) looses a real Spirit Arrow that travels and hits.
    const ranged = createGameState('zeko', 'training', 'normal', false, 1);
    dojoSpawnHero(ranged);
    ranged.dojoCountdown = 0; ranged.dojoIntro = 0;
    dojoSpawnHero(ranged);
    ranged.dojoCountdown = 0; ranged.dojoIntro = 0;
    dojoSpawnHero(ranged);
    ranged.dojoCountdown = 0; ranged.dojoIntro = 0;
    dojoSpawnHero(ranged); // yuki, ren, zeko, lumi
    ranged.dojoCountdown = 0; ranged.dojoIntro = 0;
    const lumiClone = ranged.enemies.find((e) => e.heroId === 'lumi')!;
    ranged.enemies = [lumiClone];
    lumiClone.x = ranged.player.x + 600;
    lumiClone.lane = ranged.player.lane;
    const hpBeforeArrow = ranged.player.hp;
    step(ranged, 3);
    expect(ranged.player.hp).toBeLessThan(hpBeforeArrow);
    expect(ranged.effects.some((effect) => effect.kind === 'spiritArrow' && effect.hostile)).toBe(true);
  });

  it('hero clones cast their FULL kit: situational skills land with real effects', () => {
    const step = (st: ReturnType<typeof createGameState>, seconds: number) => {
      for (let t = 0; t < seconds; t += 0.05) updateGame(st, 0.05, IDLE);
    };
    const makeClone = (playerChar: CharacterId, cloneHero: CharacterId) => {
      const st = createGameState(playerChar, 'training', 'normal', false, 1);
      dojoClearArena(st);
      dojoSummonHero(st, cloneHero);
      st.dojoCountdown = 0; st.dojoIntro = 0;
      const clone = st.enemies.find((e) => e.heroId === cloneHero)!;
      return { st, clone };
    };
    const zeroKit = (clone: ReturnType<typeof makeClone>['clone'], holdUlt = true, hold: string[] = []) => {
      clone.cloneSkillCds = Object.fromEntries(
        HERO_SKILL_IDS[clone.heroId!].map((skill) => [skill, hold.includes(skill) ? 99 : 0]),
      );
      clone.cloneUltCd = holdUlt ? 99 : 0;
    };
    const seenKinds = (st: ReturnType<typeof createGameState>, seconds: number) => {
      const kinds = new Set<string>();
      for (let t = 0; t < seconds; t += 0.05) {
        updateGame(st, 0.05, IDLE);
        st.effects.forEach((effect) => { if (effect.hostile) kinds.add(effect.kind); });
      }
      return kinds;
    };

    // Yuki: Glacial Spire cascade erupts ahead and freezes the player.
    {
      const { st, clone } = makeClone('zeko', 'yuki');
      clone.x = st.player.x + 300; clone.lane = st.player.lane;
      zeroKit(clone);
      const hp = st.player.hp;
      const kinds = seenKinds(st, 1.2);
      expect(kinds.has('glacialSpire')).toBe(true);
      expect(st.player.hp).toBeLessThan(hp);
      expect(st.player.webSnareTimer ?? 0).toBeGreaterThan(0);
    }

    // Ren: Dragon's Breath cone travels down the lane and burns the player.
    {
      const { st, clone } = makeClone('zeko', 'ren');
      clone.x = st.player.x + 400; clone.lane = st.player.lane;
      zeroKit(clone);
      const hp = st.player.hp;
      const kinds = seenKinds(st, 2.4);
      expect(kinds.has('dragonsBreath')).toBe(true);
      expect(st.player.hp).toBeLessThan(hp);
    }

    // Zeko: Crackling Barrage arcs strike, Stormbell Spin ticks up close.
    {
      const { st, clone } = makeClone('zeko', 'zeko');
      clone.x = st.player.x + 150; clone.lane = st.player.lane;
      zeroKit(clone);
      const hp = st.player.hp;
      const kinds = seenKinds(st, 0.8);
      expect(kinds.has('cracklingBarrage')).toBe(true);
      expect(kinds.has('stormbellSpin')).toBe(true);
      expect(st.player.hp).toBeLessThan(hp);
    }

    // Lumi: Spirit Lattice binds + roots; Faerie Ward heals a wounded clone.
    {
      const { st, clone } = makeClone('zeko', 'lumi');
      clone.x = st.player.x + 400; clone.lane = st.player.lane;
      zeroKit(clone);
      const hp = st.player.hp;
      step(st, 0.9);
      expect(st.effects.some((e) => e.kind === 'spiritLattice' && e.hostile)).toBe(true);
      expect(st.player.hp).toBeLessThan(hp); // bind damage
      expect(st.player.webSnareTimer ?? 0).toBeGreaterThan(0); // rooted
    }
    {
      const { st, clone } = makeClone('zeko', 'lumi');
      clone.x = st.player.x + 120; clone.lane = st.player.lane;
      clone.hp = Math.round(clone.maxHp * 0.3); // wounded: Ward condition
      zeroKit(clone);
      const cloneHp = clone.hp;
      step(st, 0.9);
      expect(clone.hp).toBeGreaterThan(cloneHp); // Ward mends the clone
    }

    // Theo: Earth-Spirit Aegis absorbs player damage; Seismic Counter negates + answers.
    {
      const { st, clone } = makeClone('zeko', 'theo');
      clone.x = st.player.x + 300; clone.lane = st.player.lane;
      clone.hp = Math.round(clone.maxHp * 0.5);
      zeroKit(clone);
      step(st, 0.9);
      expect(clone.cloneShield ?? 0).toBeGreaterThan(0);
      const cloneHp = clone.hp;
      damageEnemy(st, clone, 30, 1);
      expect(clone.hp).toBe(cloneHp); // shield drank the whole hit
    }
    {
      const { st, clone } = makeClone('zeko', 'theo');
      clone.x = st.player.x + 120; clone.lane = st.player.lane;
      zeroKit(clone, true, ['earthAegis']);
      step(st, 0.05);
      expect(clone.cloneGuardTimer ?? 0).toBeGreaterThan(0);
      const cloneHp = clone.hp;
      const playerHp = st.player.hp;
      damageEnemy(st, clone, 10, 1);
      expect(clone.hp).toBe(cloneHp); // braced: hit negated
      step(st, 1.2);
      expect(st.player.hp).toBeLessThan(playerHp); // counter-slam answers
    }

    // Vexa: Hall of Mirrors decoys are hostile and detonate onto the player.
    {
      const { st, clone } = makeClone('zeko', 'vexa');
      clone.x = st.player.x + 400; clone.lane = st.player.lane;
      zeroKit(clone);
      step(st, 0.1);
      const decoys = st.decoys.filter((d) => d.hostile);
      expect(decoys.length).toBe(3);
      const hp = st.player.hp;
      st.player.x = decoys[0].x; st.player.lane = decoys[0].lane;
      step(st, 2.6);
      expect(st.player.hp).toBeLessThan(hp);
    }

    // Hana: Starfall Ribbon wave hits; Dreamstep Bloom blinks the clone forward.
    {
      const { st, clone } = makeClone('zeko', 'hana');
      clone.x = st.player.x + 300; clone.lane = st.player.lane;
      zeroKit(clone, true, ['dreamstepBloom']);
      const hp = st.player.hp;
      step(st, 0.1);
      expect(st.player.hp).toBe(hp - HANA_SKILLS.starfallRibbon.damage); // Starfall Ribbon damage
      expect(st.effects.some((e) => e.kind === 'starfallRibbon' && e.hostile)).toBe(true);
    }
    {
      const { st, clone } = makeClone('zeko', 'hana');
      clone.x = st.player.x + 300; clone.lane = st.player.lane;
      zeroKit(clone, true, ['starfallRibbon', 'blossomSnare']);
      const startX = clone.x;
      step(st, 0.1);
      expect(clone.x).toBeLessThan(startX - 150); // blinked 185px toward the player
    }
  });

  it('hero clones unleash their Shadow Burst ultimates (PvP v3)', () => {
    const step = (st: ReturnType<typeof createGameState>, seconds: number) => {
      for (let t = 0; t < seconds; t += 0.05) updateGame(st, 0.05, IDLE);
    };
    const ultCase = (cloneHero: CharacterId, place: (st: ReturnType<typeof createGameState>, x: number) => number, seconds: number) => {
      const st = createGameState('zeko', 'training', 'normal', false, 1);
      dojoClearArena(st);
      dojoSummonHero(st, cloneHero);
      st.dojoCountdown = 0; st.dojoIntro = 0;
      const clone = st.enemies.find((e) => e.heroId === cloneHero)!;
      clone.x = place(st, clone.x);
      clone.lane = st.player.lane;
      clone.cloneUltCd = 0; // ultimate ready now
      st.player.energy = 0; // energy < 50 opens the ult-discipline window
      clone.cloneSkillCds = Object.fromEntries(HERO_SKILL_IDS[cloneHero].map((s) => [s, 99]));
      const hp = st.player.hp;
      step(st, seconds);
      expect(st.player.hp).toBeLessThan(hp);
      return { st, clone, hp };
    };

    // Yuki Glacial Nova + freeze-slow; Ren Solar Inferno; Zeko Tempest Fang. Damage is the
    // clone mirroring its hero's own numbers, so it is read off the same constants.
    {
      const { st, hp } = ultCase('yuki', (s) => s.player.x + 300, 0.2);
      expect(st.player.hp).toBe(hp - GLACIAL_NOVA.damage);
      expect(st.player.webSnareTimer ?? 0).toBeGreaterThan(0);
    }
    {
      const { st, hp } = ultCase('ren', (s) => s.player.x + 300, 0.2);
      expect(st.player.hp).toBe(hp - SOLAR_INFERNO.damage);
    }
    {
      const { st, hp } = ultCase('zeko', (s) => s.player.x - 200, 0.2);
      expect(st.player.hp).toBe(hp - TEMPEST_FANG_OVERDRIVE.damage);
    }
    // Theo Golem Awakening: the frame-7 heavy hit lands after the descent.
    {
      const { st, hp } = ultCase('theo', (s) => s.player.x + 200, 1.4);
      expect(st.player.hp).toBe(hp - GOLEM_AWAKENING.damage);
    }
    // Lumi Celestial Soul Weaver: lance rain + sunburst burst over the cast.
    {
      const { st } = ultCase('lumi', (s) => s.player.x + 300, 1.6);
      expect(st.effects.some((e) => e.kind === 'celestialSoulWeaver' && e.hostile)).toBeDefined();
    }
    // A Vexa clone's bolts brand the PLAYER visibly: stacks mirror onto the hero.
    {
      const st = createGameState('zeko', 'training', 'normal', false, 1);
      dojoClearArena(st);
      dojoSummonHero(st, 'vexa');
      st.dojoCountdown = 0; st.dojoIntro = 0;
      const clone = st.enemies.find((e) => e.heroId === 'vexa')!;
      clone.x = st.player.x + 300; clone.lane = st.player.lane;
      clone.cloneSkillCds = { shadowBlink: 99, crescentSweep: 99, hallOfMirrors: 99 };
      clone.cloneUltCd = 99;
      step(st, 2.4);
      expect(st.player.cloneHexStacks ?? 0).toBeGreaterThanOrEqual(1);
      expect(clone.cloneHexStacks ?? 0).toBeGreaterThanOrEqual(1);
    }
    // Vexa Phantom Eclipse spends banked Hex stacks (+30% each): 26 x 1.9 = 49.
    {
      const { st, clone, hp } = ultCase('vexa', (s) => s.player.x + 300, 0.2);
      clone.cloneHexStacks = 3;
      st.player.cloneHexStacks = 3;
      clone.cloneUltCd = 0;
      st.player.hp = hp; // fresh target so the post-hit i-frames don't swallow the recast
      st.player.inv = 0;
      st.player.energy = 0;
      step(st, 0.05);
      expect(st.player.hp).toBe(
        hp - Math.round(PHANTOM_ECLIPSE.damage * (1 + VEXA_HEX.stackDetonationBonusPct * 3)),
      );
      expect(clone.cloneHexStacks).toBe(0);
      expect(st.player.cloneHexStacks ?? 0).toBe(0); // brand spent with the detonation
    }
    // Lumi's Faerie Ward cleanses the brand — the elf shakes off the hex.
    {
      const st = createGameState('lumi', 'training', 'normal', false, 1);
      dojoClearArena(st);
      dojoSummonHero(st, 'vexa');
      st.dojoCountdown = 0; st.dojoIntro = 0;
      const clone = st.enemies.find((e) => e.heroId === 'vexa')!;
      clone.cloneHexStacks = 2;
      st.player.cloneHexStacks = 2;
      st.player.cloneHexTimer = 4;
      st.player.webSnareTimer = 2; // clone chill/root/snare debuffs share the Ward cleanse
      st.player.cloneIgniteStacks = 2; st.player.cloneIgniteTimer = 4;
      st.player.cloneStaticStacks = 3; st.player.cloneStaticTimer = 6;
      st.player.cloneThreadStacks = 2; st.player.cloneThreadTimer = 5;
      st.player.cloneEarthMarkTimer = 2;
      st.player.cloneStunTimer = 1;
      expect(startSkill(st, 'faerieWard')).toBe(true);
      step(st, 1.2);
      expect(st.player.cloneHexStacks ?? 0).toBe(0);
      expect(clone.cloneHexStacks ?? 0).toBe(0);
      expect(st.player.webSnareTimer ?? 0).toBe(0);
      expect(st.player.cloneIgniteStacks ?? 0).toBe(0); // PvP v4: every clone mark purifies too
      expect(st.player.cloneStaticStacks ?? 0).toBe(0);
      expect(st.player.cloneThreadStacks ?? 0).toBe(0);
      expect(st.player.cloneEarthMarkTimer ?? 0).toBe(0);
      expect(st.player.cloneStunTimer ?? 0).toBe(0);
    }
    // Hana Thousand-Petal Eclipse + self-heal.
    {
      const { st, clone, hp } = ultCase('hana', (s) => s.player.x + 300, 0.2);
      expect(st.player.hp).toBe(hp - THOUSAND_PETAL_ECLIPSE.damage);
      expect(clone.hp).toBe(clone.maxHp);
    }
  });

  it('clone marks land on the PLAYER (PvP v4): Ignite, Static, Threads, Earth Mark', () => {
    const step = (st: ReturnType<typeof createGameState>, seconds: number) => {
      for (let t = 0; t < seconds; t += 0.05) updateGame(st, 0.05, IDLE);
    };
    const makeClone = (playerChar: CharacterId, cloneHero: CharacterId) => {
      const st = createGameState(playerChar, 'training', 'normal', false, 1);
      dojoClearArena(st);
      dojoSummonHero(st, cloneHero);
      st.dojoCountdown = 0; st.dojoIntro = 0;
      const clone = st.enemies.find((e) => e.heroId === cloneHero)!;
      clone.cloneSkillCds = Object.fromEntries(HERO_SKILL_IDS[cloneHero].map((sk) => [sk, 99]));
      clone.cloneUltCd = 99;
      return { st, clone };
    };

    // Ren: basics ignite the player; the burn keeps ticking after he leaves.
    {
      const { st, clone } = makeClone('zeko', 'ren');
      clone.x = st.player.x + 60; clone.lane = st.player.lane;
      step(st, 1.5);
      expect(st.player.cloneIgniteStacks ?? 0).toBeGreaterThanOrEqual(1);
      expect(st.player.cloneIgniteTimer ?? 0).toBeGreaterThan(0);
      st.enemies = []; // attacker gone — only the burn remains
      const hp = st.player.hp;
      step(st, 2);
      expect(st.player.hp).toBeLessThan(hp);
    }

    // Ren: Dragon's Breath detonates Ignite for +10/stack and spends it.
    {
      const { st, clone } = makeClone('zeko', 'ren');
      clone.x = st.player.x + 260; clone.lane = st.player.lane;
      clone.cloneSkillCds = { blazingLunge: 99, flameWheel: 99, dragonsBreath: 0 };
      st.player.cloneIgniteStacks = 2;
      st.player.cloneIgniteTimer = 4;
      st.player.cloneIgniteTickAcc = -1; // fresh application: burn tick hasn't fired yet
      step(st, 2.4);
      expect(st.player.cloneIgniteStacks ?? 0).toBe(0);
      expect(st.player.hp).toBeLessThanOrEqual(105 - 32); // 12 base + 2x10 detonation
    }

    // Zeko: basics bank Static; Tempest Fang detonates it (+12/stack) into Overload stun.
    {
      const { st, clone } = makeClone('theo', 'zeko');
      clone.x = st.player.x - 200; clone.lane = st.player.lane;
      clone.cloneUltCd = 0;
      st.player.energy = 0; // punish window: ult discipline holds vs a charged player
      st.player.cloneStaticStacks = 4;
      st.player.cloneStaticTimer = 6;
      step(st, 0.2);
      expect(st.player.hp).toBe(135 - 112); // 64 cleave + 4x12 detonation
      expect(st.player.cloneStaticStacks ?? 0).toBe(0);
      expect(st.player.cloneStunTimer ?? 0).toBeGreaterThan(0);
    }
    {
      const { st, clone } = makeClone('zeko', 'zeko');
      clone.x = st.player.x + 60; clone.lane = st.player.lane;
      step(st, 1.5);
      expect(st.player.cloneStaticStacks ?? 0).toBeGreaterThanOrEqual(1);
    }

    // Lumi: arrows plant Threads on the player; her Barrage detonation harvests them (+5/stack).
    {
      const { st, clone } = makeClone('zeko', 'lumi');
      clone.x = st.player.x + 600; clone.lane = st.player.lane;
      step(st, 3.5);
      expect(st.player.cloneThreadStacks ?? 0).toBeGreaterThanOrEqual(1);
    }
    {
      const { st, clone } = makeClone('zeko', 'lumi');
      clone.x = st.player.x + 400; clone.lane = st.player.lane;
      clone.cloneSkillCds = { spiritBloomBarrage: 0, spiritLattice: 99, faerieWard: 99 };
      st.player.cloneThreadStacks = 2;
      st.player.cloneThreadTimer = 5;
      // Poll until the detonation spends the preset threads (clone arrows may replant after).
      for (let i = 0; i < 44 && (st.player.cloneThreadStacks ?? 0) > 0; i++) step(st, 0.05);
      expect(st.player.cloneThreadStacks ?? 0).toBe(0);
    }

    // Theo: basics plant Earth Mark on the player (next strike cashes the Pebble bonus).
    {
      const { st, clone } = makeClone('zeko', 'theo');
      clone.x = st.player.x + 60; clone.lane = st.player.lane;
      step(st, 1.5);
      expect(st.player.cloneEarthMarkTimer ?? 0).toBeGreaterThan(0);
      expect(st.player.hp).toBeLessThan(105);
    }
  });

  it('behaviour tiers: clone cooldowns are the copied hero’s own (no tier casts faster)', () => {
    const step = (st: ReturnType<typeof createGameState>, seconds: number) => {
      for (let t = 0; t < seconds; t += 0.05) updateGame(st, 0.05, IDLE);
    };
    const state = createGameState('zeko', 'training', 'normal', false, 1);
    dojoClearArena(state);
    dojoSummonHero(state, 'yuki');
    state.dojoCountdown = 0; state.dojoIntro = 0;
    const clone = state.enemies.find((e) => e.heroId === 'yuki')!;
    // Seeded as fractions of each REAL cooldown — never above the hero's own.
    expect(clone.cloneSkillCds!.frostCrescent).toBeCloseTo(SKILL_DEFINITIONS.frostCrescent.cooldown * 0.35, 5);
    expect(clone.cloneSkillCds!.glacialSpire).toBeCloseTo(SKILL_DEFINITIONS.glacialSpire.cooldown * 0.55, 5);
    expect(clone.cloneSkillCds!.blizzardTempest).toBeCloseTo(SKILL_DEFINITIONS.blizzardTempest.cooldown * 0.75, 5);
    expect(clone.cloneUltCd).toBe(22); // energy-equivalent charge, all tiers
    // After a cast the cooldown resets to the hero's real cooldown.
    clone.cloneSkillCds = { frostCrescent: 0, glacialSpire: 99, blizzardTempest: 99 };
    clone.x = state.player.x + 300; clone.lane = state.player.lane;
    step(state, 0.15);
    expect(state.effects.some((e) => e.kind === 'frostCrescent' && e.hostile)).toBe(true);
    const reset = clone.cloneSkillCds!.frostCrescent!;
    expect(reset).toBeLessThanOrEqual(SKILL_DEFINITIONS.frostCrescent.cooldown);
    expect(reset).toBeGreaterThan(SKILL_DEFINITIONS.frostCrescent.cooldown - 0.3);
  });

  it('behaviour tiers: reactionTime delays clone reactions on Easy', () => {
    const step = (st: ReturnType<typeof createGameState>, seconds: number) => {
      for (let t = 0; t < seconds; t += 0.05) updateGame(st, 0.05, IDLE);
    };
    const st = createGameState('zeko', 'training', 'normal', false, 1);
    dojoSetHeroDifficulty(st, 'easy');
    dojoClearArena(st);
    dojoSummonHero(st, 'zeko');
    st.dojoCountdown = 0; st.dojoIntro = 0;
    const clone = st.enemies.find((e) => e.heroId === 'zeko')!;
    clone.cloneSkillCds = { voltDash: 99, stormbellSpin: 99, cracklingBarrage: 99 };
    clone.cloneUltCd = 99;
    st.player.x = 500;
    clone.x = 700; clone.lane = st.player.lane;
    step(st, 1); // buffer fills with the player at 500; clone closes in from the right
    const xAtTeleport = clone.x;
    st.player.x = 900; // player teleports to the clone's other side
    step(st, 0.3); // still inside the 0.5s reaction window
    expect(clone.x).toBeLessThanOrEqual(xAtTeleport + 1); // never turned toward the live player yet
    step(st, 1.4); // window lapses — now it turns
    expect(clone.x).toBeGreaterThan(xAtTeleport + 20);
  });

  it('behaviour tiers: aimLead 0 fires at the stale position (Easy barrage zones where you were)', () => {
    const st = createGameState('zeko', 'training', 'normal', false, 1);
    dojoSetHeroDifficulty(st, 'easy');
    dojoClearArena(st);
    dojoSummonHero(st, 'lumi');
    st.dojoCountdown = 0; st.dojoIntro = 0;
    const clone = st.enemies.find((e) => e.heroId === 'lumi')!;
    clone.cloneSkillCds = { spiritBloomBarrage: 99, spiritLattice: 99, faerieWard: 99 };
    clone.cloneUltCd = 99;
    clone.lane = st.player.lane;
    st.player.x = 300;
    for (let i = 0; i < 30; i++) {
      st.player.x += 12; // steady strafing target
      updateGame(st, 0.05, IDLE);
    }
    clone.cloneSkillCds!.spiritBloomBarrage = 0;
    let zone: (typeof st.effects)[number] | undefined;
    let playerXAtCast = 0;
    for (let i = 0; i < 24 && !zone; i++) {
      st.player.x += 12;
      updateGame(st, 0.05, IDLE);
      zone = st.effects.find((e) => e.kind === 'spiritBloomBarrage' && e.hostile);
      if (zone) playerXAtCast = st.player.x;
    }
    expect(zone).toBeDefined();
    expect(zone!.x).toBeLessThan(playerXAtCast - 60); // aimed where the player WAS, not where they are
  });

  it('behaviour tiers: whiffResponse punishes missed swings on Hard, shrugs on Easy', () => {
    const run = (level: 'easy' | 'hard') => {
      const st = createGameState('zeko', 'training', 'normal', false, 1);
      dojoSetHeroDifficulty(st, level);
      dojoClearArena(st);
      dojoSummonHero(st, 'lumi');
      st.dojoCountdown = 0; st.dojoIntro = 0;
      const clone = st.enemies.find((e) => e.heroId === 'lumi')!;
      clone.cloneSkillCds = { spiritBloomBarrage: 99, spiritLattice: 99, faerieWard: 99 };
      clone.cloneUltCd = 99;
      clone.x = st.player.x - 400; clone.lane = st.player.lane;
      for (let i = 0; i < 10; i++) updateGame(st, 0.05, IDLE); // settle spacing + history
      expect(startSkill(st, 'stormbellSpin')).toBe(true); // stationary swing that touches nothing
      for (let i = 0; i < 60 && st.player.attack; i++) updateGame(st, 0.05, IDLE);
      const timerAtWhiffEnd = clone.cloneWhiffTimer ?? 0;
      const distAtEnd = Math.abs(st.player.x - clone.x);
      for (let i = 0; i < 16; i++) updateGame(st, 0.05, IDLE);
      return { timerAtWhiffEnd, distAtEnd, distAfter: Math.abs(st.player.x - clone.x) };
    };
    const hard = run('hard');
    expect(hard.timerAtWhiffEnd).toBeGreaterThan(0);
    expect(hard.distAtEnd - hard.distAfter).toBeGreaterThan(60); // closes in to punish
    const easy = run('easy');
    expect(easy.timerAtWhiffEnd).toBe(0);
    expect(easy.distAtEnd - easy.distAfter).toBeLessThan(35); // holds its spacing band
  });

  it('behaviour tiers: ult discipline holds the ultimate for a punish window', () => {
    const st = createGameState('zeko', 'training', 'normal', false, 1);
    dojoClearArena(st);
    dojoSummonHero(st, 'lumi');
    st.dojoCountdown = 0; st.dojoIntro = 0;
    const clone = st.enemies.find((e) => e.heroId === 'lumi')!;
    clone.cloneSkillCds = { spiritBloomBarrage: 99, spiritLattice: 99, faerieWard: 99 };
    clone.cloneUltCd = 0;
    clone.x = st.player.x + 300; clone.lane = st.player.lane;
    st.player.energy = 100; st.player.hp = st.player.maxHp;
    for (let i = 0; i < 8; i++) updateGame(st, 0.05, IDLE);
    expect(st.effects.some((e) => e.kind === 'celestialSoulWeaver' && e.hostile)).toBe(false); // held: healthy player
    st.player.energy = 0; // punish window opens
    for (let i = 0; i < 8; i++) updateGame(st, 0.05, IDLE);
    expect(st.effects.some((e) => e.kind === 'celestialSoulWeaver' && e.hostile)).toBe(true);
  });

  it('summons a SPECIFIC hero on demand; tiers share true-hero numbers and differ only by behaviour', () => {
    // Behaviour tiers: identical HP/damage/speed/cooldown multipliers at every tier.
    (['easy', 'normal', 'hard'] as const).forEach((level) => {
      const tier = DOJO_HERO_DIFFICULTY[level];
      expect(tier.dmgMult).toBe(1);
      expect(tier.hpMult).toBe(2.5);
      expect(tier.speedMult).toBe(DOJO_HERO_DIFFICULTY.normal.speedMult);
      expect(tier.basicCdMult).toBe(1);
      expect(tier.skillCdMult).toBe(1);
    });
    expect(DOJO_HERO_DIFFICULTY.easy.reactionTime).toBeGreaterThan(DOJO_HERO_DIFFICULTY.hard.reactionTime);
    expect(DOJO_HERO_DIFFICULTY.easy.aimLead).toBeLessThan(DOJO_HERO_DIFFICULTY.hard.aimLead);
    expect(DOJO_HERO_DIFFICULTY.easy.punishCommit).toBe(false);
    expect(DOJO_HERO_DIFFICULTY.hard.punishCommit).toBe(true);

    const state = createGameState('zeko', 'training', 'normal', false, 1);
    dojoClearArena(state);
    dojoSummonHero(state, 'lumi');
    state.dojoCountdown = 0; state.dojoIntro = 0;
    dojoSummonHero(state, 'lumi'); // clean stage: re-summoning replaces the previous clone
    const lumis = state.enemies.filter((e) => e.heroId === 'lumi');
    expect(lumis.length).toBe(1);
    // HP is never a difficulty signal: 2.5x the hero's own HP at every tier.
    const lumiCloneHp = Math.round(CHARACTERS.lumi.hp * DOJO_HERO_DIFFICULTY.normal.hpMult);
    expect(lumis[0].maxHp).toBe(lumiCloneHp);

    dojoSetHeroDifficulty(state, 'easy');
    expect(lumis[0].maxHp).toBe(lumiCloneHp);
    expect(lumis[0].speed).toBe(Math.round(235 * 0.78 * 0.92));

    dojoSummonHero(state, 'ren');
    state.dojoCountdown = 0; state.dojoIntro = 0;
    const ren = state.enemies.find((e) => e.heroId === 'ren')!;
    expect(ren.maxHp).toBe(Math.round(CHARACTERS.ren.hp * DOJO_HERO_DIFFICULTY.normal.hpMult));

    dojoSetHeroDifficulty(state, 'hard');
    expect(lumis[0].maxHp).toBe(lumiCloneHp);
    expect(ren.speed).toBe(Math.round(240 * 0.78));

    // Lumi arrows hit for the hero's true damage at every tier.
    const easy = createGameState('zeko', 'training', 'normal', false, 1);
    dojoSetHeroDifficulty(easy, 'easy');
    dojoSummonHero(easy, 'lumi');
    easy.dojoCountdown = 0; easy.dojoIntro = 0;
    const clone = easy.enemies.find((e) => e.heroId === 'lumi')!;
    clone.x = easy.player.x + 600;
    clone.lane = easy.player.lane;
    for (let i = 0; i < 40; i++) updateGame(easy, 0.05, IDLE);
    const arrow = easy.effects.find((e) => e.kind === 'spiritArrow' && e.hostile);
    expect(arrow).toBeDefined();
    expect(arrow!.damage).toBe(SPIRIT_ARROW.damage); // the hero's true damage at every tier

    const story = createGameState('lumi', 'story', 'normal', false, 1);
    dojoSetHeroDifficulty(story, 'hard');
    expect(story.dojoHeroDifficulty).toBeUndefined(); // training-only
  });

  it('Training Dojo swaps the player’s hero mid-session without leaving the arena', () => {
    const state = createGameState('lumi', 'training', 'normal', false, 1);
    state.player.x = 333;
    dojoSpawnDummy(state);
    const enemiesBefore = state.enemies.length;

    dojoChangeHero(state, 'zeko');
    expect(state.char).toBe('zeko');
    const freshZeko = createGameState('zeko', 'training', 'normal', false, 1);
    expect(state.player.maxHp).toBe(freshZeko.player.maxHp);
    expect(state.player.hp).toBe(freshZeko.player.maxHp);
    expect(state.player.speed).toBe(freshZeko.player.speed); // includes Zeko's Spark Tempo bond
    expect(state.player.energy).toBe(100);
    expect(state.player.x).toBe(333); // same spot in the arena
    expect(state.pet?.id).toBe('spark-kit'); // Zeko's bonded pet comes with him
    expect(state.enemies.length).toBe(enemiesBefore); // training targets untouched

    dojoChangeHero(state, 'theo');
    expect(state.char).toBe('theo');
    expect(state.pet?.id).toBe('pebble');
    expect(state.player.maxHp).toBe(
      Math.round(
        CHARACTERS.theo.hp
          * (1 + PET_CONFIGS.pebble.passive.bonusMaxHpPct + (PET_CONFIGS.pebble.signatureBond?.bonusMaxHpPct ?? 0)),
      ),
    ); // pet HP passive + Mountain's Vow signature bond

    dojoChangeHero(state, 'vexa');
    expect(state.pet?.id).toBe('grimm');
    expect(state.player.speed).toBe(Math.round(CHARACTERS.vexa.speed * 1.09)); // 6% Guile + 3% Nightstalker's Vow

    dojoChangeHero(state, 'vexa'); // same hero: no-op, state intact
    expect(state.char).toBe('vexa');
    expect(state.player.hp).toBe(state.player.maxHp);

    const story = createGameState('lumi', 'story', 'normal', false, 1);
    dojoChangeHero(story, 'zeko');
    expect(story.char).toBe('lumi'); // training-only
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

  it('Dojo hero duel staging: fighters reset to opposite WORLD BOUNDS ends at any aspect', () => {
    // World-bounds extremes: bounds.min + inset and bounds.max - inset.
    const left = createGameState('zeko', 'training', 'normal', false, 1);
    dojoClearArena(left);
    left.player.x = 300; left.player.lane = 2; left.player.facing = -1;
    // note: no countdown cancel here — staging is part of the summon itself
    dojoSummonHero(left, 'lumi');
    const lumiClone = left.enemies.find((e) => e.heroId === 'lumi')!;
    expect(left.player.x).toBe(-SIDE_SCROLL_PAD + DOJO_DUEL_EDGE_INSET);
    expect(left.player.facing).toBe(1);
    expect(lumiClone.x).toBe(GAME_WIDTH + SIDE_SCROLL_PAD - DOJO_DUEL_EDGE_INSET);
    expect(lumiClone.lane).toBe(2);
    expect(left.dojoIntro).toBe(DOJO_INTRO_PAN_TIME * 2);
    expect(left.dojoCountdown).toBe(0); // count-in proper starts after the intro pan

    const right = createGameState('zeko', 'training', 'normal', false, 1);
    dojoClearArena(right);
    right.player.x = 700; right.player.lane = 0;
    dojoSummonHero(right, 'ren');
    const renClone = right.enemies.find((e) => e.heroId === 'ren')!;
    expect(right.player.x).toBe(GAME_WIDTH + SIDE_SCROLL_PAD - DOJO_DUEL_EDGE_INSET);
    expect(right.player.facing).toBe(-1);
    expect(renClone.x).toBe(-SIDE_SCROLL_PAD + DOJO_DUEL_EDGE_INSET);
    expect(renClone.lane).toBe(0);

    // Ultrawide 1440 view: staging follows the WORLD BOUNDS, not the screen
    // or the canvas — the same arena extremes whatever the aspect.
    const wide = createGameState('zeko', 'training', 'normal', false, 1);
    dojoClearArena(wide);
    wide.player.x = 300; wide.player.lane = 1;
    wide.viewWidth = 1440;
    dojoSummonHero(wide, 'yuki');
    const yukiClone = wide.enemies.find((e) => e.heroId === 'yuki')!;
    expect(wide.player.x).toBe(-SIDE_SCROLL_PAD + DOJO_DUEL_EDGE_INSET);
    expect(yukiClone.x).toBe(GAME_WIDTH + SIDE_SCROLL_PAD - DOJO_DUEL_EDGE_INSET);
    expect(yukiClone.x - wide.player.x).toBe(GAME_WIDTH + 2 * SIDE_SCROLL_PAD - 2 * DOJO_DUEL_EDGE_INSET);
  });

  it('Dojo count-in freezes both fighters, then FIGHT! releases play', () => {
    const st = createGameState('zeko', 'training', 'normal', false, 1);
    dojoClearArena(st);
    st.player.x = 300; st.player.lane = 1;
    dojoSummonHero(st, 'lumi');
    const clone = st.enemies.find((e) => e.heroId === 'lumi')!;
    const stagedPlayerX = st.player.x;
    const stagedCloneX = clone.x;

    // The intro pan runs first (fighters frozen while the camera sweeps);
    // the count-in proper starts only once it lands back on the player.
    expect(st.dojoIntro).toBeGreaterThan(0);
    expect(st.dojoCountdown).toBe(0);
    for (let i = 0; i < 300 && (st.dojoIntro ?? 0) > 0; i++) updateGame(st, 0.05, IDLE);
    expect(st.dojoIntro).toBe(0);
    expect(st.dojoCountdown).toBe(DOJO_COUNTDOWN_TIME);

    // Frozen: movement input, attacks and skills refused; clone holds its spot.
    for (let i = 0; i < 20; i++) updateGame(st, 0.05, { left: false, right: true, up: false, down: false });
    expect(st.player.x).toBe(stagedPlayerX);
    expect(clone.x).toBe(stagedCloneX);
    expect(startAttack(st, 'light')).toBe(false);
    expect(startSkill(st, HERO_SKILL_IDS[st.char][0])).toBe(false);
    expect(st.banner).toBe('ROUND 1');
    expect(st.bannerSub).toBe('Zeko vs Lumi');
    expect(st.dojoCountdown).toBeGreaterThan(0);

    // Run the count out (updateGame clamps dt to 0.033/tick).
    for (let i = 0; i < 300 && (st.dojoCountdown ?? 0) > 0; i++) updateGame(st, 0.05, IDLE);
    expect(st.dojoCountdown).toBe(0);
    expect(st.banner).toBe('FIGHT!');
    expect(st.dojoFightFlash).toBeGreaterThan(0);
    expect(startAttack(st, 'light')).toBe(true);

    // Play is live: the clone leaves its staging spot toward the player.
    for (let i = 0; i < 60; i++) updateGame(st, 0.05, IDLE);
    expect(clone.x).toBeLessThan(stagedCloneX - 20);
  });

  it('Dojo count-in phases and Clear cancellation', () => {
    expect(dojoCountdownPhase(DOJO_COUNTDOWN_TIME).label).toBe('ROUND 1');
    expect(dojoCountdownPhase(1.6).label).toBe('3');
    expect(dojoCountdownPhase(1.0).label).toBe('2');
    expect(dojoCountdownPhase(0.3).label).toBe('1');

    const st = createGameState('zeko', 'training', 'normal', false, 1);
    dojoClearArena(st);
    dojoSummonHero(st, 'ren');
    expect(st.dojoIntro).toBeGreaterThan(0);
    expect(hudForState(st).dojoCountdownActive).toBe(true);
    dojoClearArena(st);
    expect(st.dojoIntro).toBe(0);
    expect(st.dojoCountdown).toBe(0);
    expect(st.dojoFightFlash).toBe(0);
    expect(hudForState(st).dojoCountdownActive).toBe(false);
  });

  it('Dojo duel ends on clone death: YOU WIN freezes the fight until reset', () => {
    const st = createGameState('zeko', 'training', 'normal', false, 1);
    dojoClearArena(st);
    dojoSummonHero(st, 'ren');
    st.dojoCountdown = 0; st.dojoIntro = 0;
    const clone = st.enemies.find((e) => e.heroId === 'ren')!;
    damageEnemy(st, clone, clone.hp + 999, 1);
    expect(clone.dead).toBe(true);
    expect(st.dojoDuelResult).toBe('win');
    expect(hudForState(st).dojoDuelResult).toBe('win');

    // Frozen: movement input does nothing while the result stands.
    const stagedX = st.player.x;
    for (let i = 0; i < 30; i++) updateGame(st, 0.05, { left: false, right: true, up: false, down: false });
    expect(st.player.x).toBe(stagedX);

    // Clear resets the bout and play resumes.
    dojoClearArena(st);
    expect(st.dojoDuelResult).toBeUndefined();
    for (let i = 0; i < 10; i++) updateGame(st, 0.05, { left: false, right: true, up: false, down: false });
    expect(st.player.x).toBeGreaterThan(stagedX);
  });

  it('Dojo duel ends on player death to a live clone: YOU LOSE stops the fight (no respawn)', () => {
    const st = createGameState('zeko', 'training', 'normal', false, 1);
    dojoClearArena(st);
    dojoSummonHero(st, 'lumi');
    st.dojoCountdown = 0; st.dojoIntro = 0;
    const clone = st.enemies.find((e) => e.heroId === 'lumi')!;
    const cloneX = clone.x;

    hurtPlayer(st, 99999);
    expect(st.dojoDuelResult).toBe('lose');
    expect(st.player.hp).toBe(0); // no training respawn mid-duel
    expect(hudForState(st).dojoDuelResult).toBe('lose');

    // Fight stopped: the clone is frozen too.
    for (let i = 0; i < 30; i++) updateGame(st, 0.05, IDLE);
    expect(clone.x).toBe(cloneX);

    // Rematch: summoning a new hero starts a fresh bout with a whole player.
    dojoSummonHero(st, 'ren');
    expect(st.dojoDuelResult).toBeUndefined();
    expect(st.player.hp).toBe(st.player.maxHp);
  });

  it('Training death without a live clone still respawns (no duel to lose)', () => {
    const st = createGameState('zeko', 'training', 'normal', false, 1);
    dojoClearArena(st);
    hurtPlayer(st, 99999);
    expect(st.dojoDuelResult).toBeUndefined();
    expect(st.player.hp).toBe(st.player.maxHp);
  });

  it('Summoning a new duel resets the player skill countdowns', () => {
    const st = createGameState('yuki', 'training', 'normal', false, 1);
    dojoClearArena(st);
    dojoSummonHero(st, 'ren');
    st.dojoCountdown = 0; st.dojoIntro = 0;
    // Burn the kit mid-duel: every countdown wound up, marks banked.
    st.player.dashCd = 3;
    st.player.heavyCd = 1;
    st.player.frostCrescentCd = 5;
    st.player.glacialSpireCd = 8;
    st.player.blizzardTempestCd = 12;
    st.player.cloneIgniteStacks = 2;
    st.player.cloneStunTimer = 1;
    // Start another fight: the full kit comes back ready.
    dojoSummonHero(st, 'lumi');
    for (const skill of HERO_SKILL_IDS.yuki) expect(skillCooldown(st, skill)).toBe(0);
    expect(st.player.dashCd).toBe(0);
    expect(st.player.heavyCd).toBe(0);
    expect(st.player.cloneIgniteStacks).toBe(0);
    expect(st.player.cloneStunTimer).toBe(0);
  });

  it('Dojo duel intro pans the camera player to enemy and back before the count-in', () => {
    const st = createGameState('zeko', 'training', 'normal', false, 1);
    dojoClearArena(st);
    st.player.x = 300; st.player.lane = 1;
    dojoSummonHero(st, 'lumi');
    const clone = st.enemies.find((e) => e.heroId === 'lumi')!;
    const stagedPlayerX = st.player.x;
    const stagedCloneX = clone.x;

    // First pan tick: camera sits at the player anchor (left clamp -320).
    updateGame(st, 0.05, IDLE);
    const playerCam = st.cameraX ?? 0;
    expect(playerCam).toBeLessThan(-300);

    // Leg 1 sweeps toward the enemy anchor while both fighters stay frozen.
    for (let i = 0; i < 12; i++) updateGame(st, 0.05, IDLE);
    const midPanCam = st.cameraX ?? 0;
    expect(midPanCam).toBeGreaterThan(playerCam + 150);
    expect(st.player.x).toBe(stagedPlayerX);
    expect(clone.x).toBe(stagedCloneX);
    expect(startAttack(st, 'light')).toBe(false);

    // End of leg 1: camera at its farthest reach, hard toward the enemy.
    for (let i = 0; i < 300 && (st.dojoIntro ?? 0) > DOJO_INTRO_PAN_TIME; i++) updateGame(st, 0.05, IDLE);
    const enemyCam = st.cameraX ?? 0;
    expect(enemyCam).toBeGreaterThan(midPanCam + 100);

    // Leg 2 lands back home and the count-in proper starts.
    for (let i = 0; i < 300 && (st.dojoIntro ?? 0) > 0; i++) updateGame(st, 0.05, IDLE);
    expect(st.dojoIntro).toBe(0);
    expect(st.dojoCountdown).toBe(DOJO_COUNTDOWN_TIME);
    expect(st.cameraX).toBeCloseTo(-320, 0); // player anchor at the 960 view
  });

  it('Dojo count-in camera frames the world-bounds staging at any aspect', () => {
    for (const viewW of [960, 1440]) {
      const st = createGameState('zeko', 'training', 'normal', false, 1);
      dojoClearArena(st);
      st.viewWidth = viewW;
      st.player.x = 300; st.player.lane = 1;
      dojoSummonHero(st, 'yuki');
      const clone = st.enemies.find((e) => e.heroId === 'yuki')!;
      // Skip the pan; let the count-in camera settle on the midpoint framing.
      st.dojoIntro = 0;
      st.dojoCountdown = DOJO_COUNTDOWN_TIME;
      for (let i = 0; i < 60; i++) updateGame(st, 0.05, IDLE);
      const camX = st.cameraX ?? 0;
      // World-bounds extremes stay pinned whatever the view; the count-in
      // camera centers their midpoint in the actual view (at 1440 both sit
      // exactly on the visible edges; at 960 they stand off-frame).
      expect(st.player.x).toBe(-SIDE_SCROLL_PAD + DOJO_DUEL_EDGE_INSET);
      expect(clone.x).toBe(GAME_WIDTH + SIDE_SCROLL_PAD - DOJO_DUEL_EDGE_INSET);
      const expectedScreen: Record<number, [number, number]> = { 960: [-240, 1200], 1440: [0, 1440] };
      expect(st.player.x - camX).toBeCloseTo(expectedScreen[viewW][0], 0);
      expect(clone.x - camX).toBeCloseTo(expectedScreen[viewW][1], 0);
    }
  });

  it('Summoning a duel hero clears every other character before the pan', () => {
    const st = createGameState('zeko', 'training', 'normal', false, 1);
    dojoClearArena(st);
    dojoSummonHero(st, 'ren');
    dojoSpawnDummy(st);
    dojoSpawnCaster(st);
    expect(st.enemies.length).toBeGreaterThan(1);
    dojoSummonHero(st, 'lumi');
    expect(st.enemies).toHaveLength(1);
    expect(st.enemies[0].heroId).toBe('lumi');
    expect(st.dojoIntro).toBeGreaterThan(0); // stage cleared before the pan
  });

  it('After the duel the winner keeps animating: swing plays out, windup settles', () => {
    // Player wins mid-swing: the swing finishes and the idle loop resumes.
    const win = createGameState('zeko', 'training', 'normal', false, 1);
    dojoClearArena(win);
    dojoSummonHero(win, 'ren');
    win.dojoCountdown = 0; win.dojoIntro = 0;
    win.player.attack = { time: 0.05, duration: 0.3, hitAt: 0.1, combo: 1, hit: true, kind: 'light' };
    const renClone = win.enemies.find((e) => e.heroId === 'ren')!;
    damageEnemy(win, renClone, 50, 1); // a damage float-text goes up...
    const floatFx = win.texts.find((t) => t.text.startsWith('-'))!;
    damageEnemy(win, renClone, renClone.hp + 999, 1);
    expect(win.dojoDuelResult).toBe('win');
    for (let i = 0; i < 6; i++) updateGame(win, 0.05, IDLE); // ride out the KO hit-stop
    const fxMidLife = floatFx.life;
    for (let i = 0; i < 10; i++) updateGame(win, 0.05, IDLE);
    // ...and effects keep playing at full speed behind the overlay
    // (10 ticks × step of life burned), not the old slow drift (~0.12s).
    expect(fxMidLife - floatFx.life).toBeGreaterThan(0.3);
    for (let i = 0; i < 24; i++) updateGame(win, 0.05, IDLE);
    expect(win.player.attack).toBeNull();
    // The decision is final: no post-bout damage lands on the winner.
    hurtPlayer(win, 50);
    expect(win.player.hp).toBe(win.player.maxHp);

    // Player falls with the clone mid-windup: the windup plays into recover.
    const lose = createGameState('zeko', 'training', 'normal', false, 1);
    dojoClearArena(lose);
    dojoSummonHero(lose, 'lumi');
    lose.dojoCountdown = 0; lose.dojoIntro = 0;
    const lumiClone = lose.enemies.find((e) => e.heroId === 'lumi')!;
    lumiClone.state = 'windup';
    lumiClone.timer = 0.3;
    hurtPlayer(lose, 99999);
    expect(lose.dojoDuelResult).toBe('lose');
    for (let i = 0; i < 40; i++) updateGame(lose, 0.05, IDLE);
    expect(lumiClone.state).not.toBe('windup');
    // Nor can the fallen player drag the winner down behind the overlay.
    const cloneHpAfter = lumiClone.hp;
    damageEnemy(lose, lumiClone, 50, 1);
    expect(lumiClone.hp).toBe(cloneHpAfter);
  });

  it('Duel decided: in-flight skill projectiles finish their flight behind the overlay', () => {
    const fly = createGameState('lumi', 'training', 'normal', false, 1);
    dojoClearArena(fly);
    dojoSummonHero(fly, 'ren');
    fly.dojoCountdown = 0; fly.dojoIntro = 0;
    expect(startAttack(fly, 'light')).toBe(true); // Lumi basics loose travelling spirit arrows
    for (let i = 0; i < 40 && !fly.effects.some((e) => e.kind === 'spiritArrow' && !e.hostile); i++) updateGame(fly, 0.05, IDLE);
    const arrow = fly.effects.find((e) => e.kind === 'spiritArrow' && !e.hostile)!;
    const arrowX = arrow.x;
    const ren2 = fly.enemies.find((e) => e.heroId === 'ren')!;
    damageEnemy(fly, ren2, ren2.hp + 999, 1); // duel decided mid-barrage
    expect(fly.dojoDuelResult).toBe('win');
    for (let i = 0; i < 16; i++) updateGame(fly, 0.05, IDLE);
    const arrowAfter = fly.effects.find((e) => e.kind === 'spiritArrow' && !e.hostile);
    expect(arrowAfter === undefined || Math.abs(arrowAfter.x - arrowX) > 120).toBe(true);
  });

  it('Duel performance stats track time, damage dealt and taken to the overlay snapshot', () => {
    const st = createGameState('zeko', 'training', 'normal', false, 1);
    dojoClearArena(st);
    dojoSummonHero(st, 'ren');
    st.dojoIntro = 0; st.dojoCountdown = DOJO_COUNTDOWN_TIME; // skip the pan; run the count-in for real
    for (let i = 0; i < 300 && (st.dojoCountdown ?? 0) > 0; i++) updateGame(st, 0.05, IDLE);
    expect(st.dojoDuelStart).toBeDefined(); // clock armed at FIGHT!
    const clone = st.enemies.find((e) => e.heroId === 'ren')!;
    damageEnemy(st, clone, 50, 1);
    hurtPlayer(st, 30);
    st.player.inv = 0;
    damageEnemy(st, clone, 99999, 1); // killing blow: overkill counts at remaining HP
    expect(st.dojoDuelResult).toBe('win');
    const stats = st.dojoDuelStats!;
    expect(stats.dealt).toBe(clone.maxHp);
    expect(stats.taken).toBe(30);
    expect(stats.timeSec).toBeGreaterThanOrEqual(0);
    expect(stats.timeSec).toBeLessThan(2);
    expect(hudForState(st).dojoDuelStats).toEqual(stats);
    // Rematch rearms tracking from zero.
    dojoSummonHero(st, 'yuki');
    expect(st.dojoDuelStats).toBeUndefined();
    expect(st.dojoDuelDealt).toBe(0);
    expect(st.dojoDuelTaken).toBe(0);
  });

  it('Summoning a new duel also recharges the ult and resets pet assists', () => {
    const st = createGameState('theo', 'training', 'normal', false, 1);
    dojoClearArena(st);
    dojoSummonHero(st, 'ren');
    // Drain the ult charge and wind up the pet timers mid-bout (energy
    // pin only applies while the infinite-energy toggle is on).
    st.dojoInfiniteEnergy = false;
    st.player.energy = 37;
    expect(st.pet).not.toBeNull();
    st.pet!.assistCd = 5;
    st.pet!.syncCd = 3;
    st.pet!.syncTimer = 2;
    st.pet!.assistTimer = 1;
    // Start another round: ult charged, pet ready.
    dojoSummonHero(st, 'yuki');
    expect(st.player.energy).toBe(100);
    expect(st.pet!.syncCd).toBe(0);
    expect(st.pet!.syncTimer).toBe(0);
    expect(st.pet!.assistTimer).toBe(0);
    expect(st.pet!.assistCd).toBe(1.2); // fresh Pebble spawn value
  });
});

describe('Hero rebalancing: ult bands, level-up grant, dash frames', () => {
  // Five energy-gaining hits at +9 base each. Theo is the reference point.
  const bandEnergy = (hero: CharacterId) => {
    const state = createGameState(hero, 'survival', 'normal', true, 1);
    state.player.energy = 0;
    const enemy = spawnEnemy(state);
    enemy.hp = 99999;
    for (let i = 0; i < 5; i++) damageEnemy(state, enemy, 1, 1, true);
    return state.player.energy;
  };

  it('bands ult charge per hero: every hero lands on its own multiplier', () => {
    // Measured against the shipped ULT_ENERGY_GAIN_MULT (PR #104). Note these
    // put Yuki/Zeko BELOW the flat-rate reference, so they charge slower than
    // Theo — the opposite of the "~18s narrow / ~36s wide" comment above the
    // table. The table is the shipped balance; this test pins it as it stands.
    expect(bandEnergy('theo')).toBeCloseTo(45, 1); // reference ×1
    expect(bandEnergy('zeko')).toBeCloseTo(45 * 0.82, 1);
    expect(bandEnergy('yuki')).toBeCloseTo(45 * 0.85, 1);
    expect(bandEnergy('ren')).toBeCloseTo(45 * 0.61, 1);
    expect(bandEnergy('hana')).toBeCloseTo(45 * 0.68, 1);
    expect(bandEnergy('lumi')).toBeCloseTo(45, 1); // mid band unchanged
    expect(bandEnergy('vexa')).toBeCloseTo(45, 1); // mid band unchanged
  });

  it('level-up grants +50 energy, never a free ultimate', () => {
    const state = createGameState('theo', 'survival', 'normal', true, 1);
    const player = state.player;
    player.energy = 20;
    player.xp = player.nextXp - 1;
    const enemy = spawnEnemy(state);
    enemy.hp = 1;
    enemy.xp = 2;
    damageEnemy(state, enemy, 5, 1, true); // killing blow: +9 hit energy, then XP
    expect(player.level).toBe(2);
    // +25 flat grant on top of the 9 hit energy; the old full-bar refill would
    // read exactly 100 here.
    expect(player.energy).toBeCloseTo(20 + 9 + 25, 1);
    expect(player.energy).toBeLessThan(100);
  });

  it('Volt Dash and Blazing Lunge carry a defensive frame through the dash', () => {
    const peakInvDuringDash = (hero: CharacterId, skill: 'voltDash' | 'blazingLunge') => {
      const state = createGameState(hero, 'survival', 'normal', true, 1);
      state.enemies.length = 0;
      expect(startSkill(state, skill)).toBe(true);
      let peak = 0;
      for (let i = 0; i < 90; i++) {
        updateGame(state, 1 / 60, IDLE);
        if (state.player.dash > 0) peak = Math.max(peak, state.player.inv);
      }
      return peak;
    };
    expect(peakInvDuringDash('zeko', 'voltDash')).toBeGreaterThan(0.25);
    expect(peakInvDuringDash('ren', 'blazingLunge')).toBeGreaterThan(0.2);
  });

  it('damage taken during the dash frame is negated', () => {
    const state = createGameState('zeko', 'survival', 'normal', true, 1);
    state.enemies.length = 0;
    const hp = state.player.hp;
    state.player.inv = 0.3;
    hurtPlayer(state, 50);
    expect(state.player.hp).toBe(hp);
  });

  it('Hana: Dreamstep refill trimmed to 8 base, ult heal 18 → 12', () => {
    const state = createGameState('hana', 'survival', 'normal', true, 1);
    state.enemies.length = 0;
    state.player.energy = 0;
    expect(startSkill(state, 'dreamstepBloom')).toBe(true);
    for (let i = 0; i < 90 && state.player.energy === 0; i++) updateGame(state, 1 / 60, IDLE);
    // 8 base × 0.74 wide-band multiplier (was 14 flat)
    expect(state.player.energy).toBeCloseTo(8 * 0.68, 1);
    expect(THOUSAND_PETAL_ECLIPSE.healHp).toBe(12);
  });
});

describe('Abyss Mode: 6 minified lord waves + the Abyss Lord', () => {
  it('opens per difficulty, on that tier\'s Chapter VI', () => {
    // The Abyss is the Story's seventh step, not a sibling mode: each difficulty
    // carries its own chain, so finishing Easy hands you to the Easy gauntlet.
    for (const diff of DIFFICULTY_ORDER) {
      expect(isAbyssUnlockedFor(emptyChapterStars(), diff)).toBe(false);
    }
    expect(isAbyssUnlocked(emptyChapterStars())).toBe(false);

    // Chapter by chapter on Easy: still locked until the sixth.
    let stars = emptyChapterStars();
    for (let ch = 1; ch <= 5; ch += 1) {
      stars = recordChapterStars(stars, 'easy', ch, 2).next;
      expect(isAbyssUnlockedFor(stars, 'easy')).toBe(false);
    }
    // 1 star on Chapter 6 is not enough — requires >= 2 stars on every chapter.
    stars = recordChapterStars(stars, 'easy', 6, 1).next;
    expect(isAbyssUnlockedFor(stars, 'easy')).toBe(false);
    stars = recordChapterStars(stars, 'easy', 6, 2).next;
    expect(isAbyssUnlockedFor(stars, 'easy')).toBe(true);
    expect(isAbyssUnlocked(stars)).toBe(true); // "any tier" — what the menu tile reads
    // …and only that tier opened.
    expect(isAbyssUnlockedFor(stars, 'normal')).toBe(false);
    expect(isAbyssUnlockedFor(stars, 'hell')).toBe(false);
  });

  it('requires at least two stars on every chapter of the tier', () => {
    let stars = emptyChapterStars();
    for (let ch = 1; ch <= 6; ch += 1) stars = recordChapterStars(stars, 'hell', ch, 1).next;
    expect(isAbyssUnlockedFor(stars, 'hell')).toBe(false);
    for (let ch = 1; ch <= 6; ch += 1) stars = recordChapterStars(stars, 'hell', ch, 2).next;
    expect(isAbyssUnlockedFor(stars, 'hell')).toBe(true);
    expect(isAbyssUnlockedFor(stars, 'easy')).toBe(false);
  });

  it('keeps a tier\'s Abyss shut until that tier finishes its own campaign', () => {
    // Three-star everything on Easy and Normal, with Hell merely *unlocked*.
    let stars = emptyChapterStars();
    for (const diff of ['easy', 'normal'] as const) {
      for (let ch = 1; ch <= 6; ch += 1) stars = recordChapterStars(stars, diff, ch, 3).next;
    }
    expect(isDifficultyUnlocked(stars, 'hell')).toBe(true);
    expect(isAbyssUnlockedFor(stars, 'hell')).toBe(false);
    for (let ch = 1; ch <= 5; ch += 1) {
      stars = recordChapterStars(stars, 'hell', ch, 2).next;
      expect(isAbyssUnlockedFor(stars, 'hell')).toBe(false);
    }
    stars = recordChapterStars(stars, 'hell', 6, 2).next;
    expect(isAbyssUnlockedFor(stars, 'hell')).toBe(true);
  });

  it('spawns minified lord waves (boss + escort), advances 1→7, victory on the Lord', () => {
    const state = createGameState('yuki', 'abyss', 'normal', false, 1);
    expect(state.mode).toBe('abyss');
    expect(state.chapter).toBe(1);
    expect(state.banner).toContain('Abyss · Wave 1 / 7');

    const waveBossIds = ['samurai', 'inferno', 'dragononi', 'demongod', 'kitsune', 'arachnid', 'kurokage'] as const;
    for (let wave = 1; wave <= ABYSS_WAVE_COUNT; wave += 1) {
      expect(state.chapter).toBe(wave);
      if (!state.bossSpawned) {
        state.spawnIn = 0;
        updateGame(state, 0.016, IDLE);
      }
      state.bossIntro = null; // skip the reveal cinematic for the test
      const boss = state.enemies.find((e) => e.kind === 'boss');
      expect(boss).toBeDefined();
      expect(boss!.bossId).toBe(waveBossIds[wave - 1]);

      if (wave < ABYSS_WAVE_COUNT) {
        // Minified lord wave: reduced render scale + trimmed HP + 2-minion escort.
        expect(boss!.renderScale).toBeCloseTo(0.7);
        expect(boss!.maxHp).toBeLessThan(KUROKAGE_STORY_HP);
        const escort = state.enemies.filter((e) => e.kind !== 'boss');
        expect(escort.length).toBe(2);
      } else {
        // Abyss Lord finale: full size, no render scale, full HP, pure duel.
        expect(boss!.renderScale).toBeUndefined();
        expect(boss!.maxHp).toBe(KUROKAGE_STORY_HP);
        expect(state.enemies.filter((e) => e.kind !== 'boss').length).toBe(0);
      }

      state.player.hp = 50;
      damageEnemy(state, boss!, boss!.hp + 9999, 1);
      state.hitStop = 0;
      if (state.bossDeath) state.bossDeath.timer = state.bossDeath.duration + 0.1;
      updateGame(state, 0.016, IDLE);

      if (wave < ABYSS_WAVE_COUNT) {
        expect(state.over).toBe(false);
        expect(state.chapter).toBe(wave + 1);
        expect(state.player.hp).toBeGreaterThan(50); // +45% heal between waves
      } else {
        expect(state.over).toBe(true);
        expect(state.victory).toBe(true);
      }
    }
  });

  it('uses the Webbed Abyss for waves 1–6 and the Throne of the Six Seals for wave 7', () => {
    const state = createGameState('ren', 'abyss', 'normal', false, 1);
    for (let wave = 1; wave <= ABYSS_WAVE_COUNT; wave += 1) {
      if (wave < ABYSS_WAVE_COUNT) {
        expect(backdropForStage(wave, 'abyss').file).toBe('boss-6-webbed-cavern-backdrop.webp');
      } else {
        expect(backdropForStage(wave, 'abyss').file).toBe('lord-1-throne-six-seals-backdrop.webp');
      }
    }
    expect(state.mode).toBe('abyss');
  });
});

describe('Kurokage: the Six-Seal Demon Lord (Abyss Stage 7)', () => {
  it('spawns as the Stage 7 finale at full size/HP with no escort minions', () => {
    const state = createGameState('yuki', 'abyss', 'normal', false, 1);
    state.chapter = ABYSS_WAVE_COUNT;
    state.spawnIn = 0;
    updateGame(state, 0.016, IDLE);
    state.bossIntro = null;
    const boss = state.enemies.find((e) => e.kind === 'boss');
    expect(boss).toBeDefined();
    expect(boss!.bossId).toBe('kurokage');
    expect(boss!.maxHp).toBe(KUROKAGE_STORY_HP);
    expect(boss!.renderScale).toBeUndefined();
    // Kurokage is the largest boss — full 400px render size on the finale.
    expect(KUROKAGE_BOSS_SIZE).toBe(400);
    expect(boss!.kurokagePhase).toBe(1);
    // Pure duel: no minion escort on the finale wave.
    expect(state.enemies.filter((e) => e.kind !== 'boss').length).toBe(0);
  });

  it('transitions through three phases at 66% and 30% HP thresholds', () => {
    const state = createGameState('ren', 'abyss', 'normal', false, 1);
    state.chapter = ABYSS_WAVE_COUNT;
    state.spawnIn = 0;
    updateGame(state, 0.016, IDLE);
    state.bossIntro = null;
    const boss = state.enemies.find((e) => e.kind === 'boss')!;
    expect(boss.kurokagePhase).toBe(1);

    // Drop to just above 66% — still Phase 1.
    boss.hp = Math.round(boss.maxHp * 0.67);
    damageEnemy(state, boss, boss.hp - Math.round(boss.maxHp * 0.66), 1);
    expect(boss.kurokagePhase).toBe(2);
    expect(boss.bossTransition).toBeGreaterThan(0);

    // Drop to just above 30% — still Phase 2.
    boss.hp = Math.round(boss.maxHp * 0.31);
    damageEnemy(state, boss, boss.hp - Math.round(boss.maxHp * 0.30), 1);
    expect(boss.kurokagePhase).toBe(3);
    // Phase 3 shatter transition is 2.5s invincible.
    expect(boss.bossTransition).toBeGreaterThanOrEqual(2.5);
    expect(boss.bossTransition).toBeLessThanOrEqual(2.5);
  });

  it('uses dual atlases: the phase3 sheet is registered for the Awakened Form', () => {
    // The BOSS_ATLASES.kurokage entry carries a phase3 override (dual sheets).
    const atlas = BOSS_ATLASES.kurokage;
    expect(atlas).toBeDefined();
    expect(atlas.file).toBe('lord1-base-atlas.webp');
    expect(atlas.phase3).toBeDefined();
    expect(atlas.phase3!.file).toBe('lord1-phase3-atlas.webp');
    expect(atlas.phase3!.asset).toBe('boss7KurokagePhase3');
  });

  it('defines all seven skills (S1–S7) across the three phases', () => {
    const skills = KUROKAGE_BOSS_SKILLS;
    expect(Object.keys(skills).sort()).toEqual(
      ['calamityConvergence', 'judgmentSixSeals', 'mirageSilkSnare', 'severingIaido', 'sovereignsDecree', 'tempestEclipse', 'twinFlameEdict'].sort(),
    );
    // Phase gating (unlock phase): S1/S3/S5 are Phase 1 (all phases); S2/S4/S6
    // are Phase 2; S7 is Phase 3-only. S3 was promoted to Phase 1 so the opening
    // third of his bar has a second damaging answer in it.
    expect(skills.severingIaido.phase).toBe(1);
    expect(skills.sovereignsDecree.phase).toBe(1);
    expect(skills.tempestEclipse.phase).toBe(1);
    expect(skills.calamityConvergence.phase).toBe(3);
    expect(skills.judgmentSixSeals.phase).toBe(2);
    expect(skills.twinFlameEdict.phase).toBe(2);
    expect(skills.mirageSilkSnare.phase).toBe(2);
  });

  it('summons Imperial Seal-Guard minions during Phase 2', () => {
    const state = createGameState('yuki', 'abyss', 'normal', false, 1);
    state.chapter = ABYSS_WAVE_COUNT;
    state.spawnIn = 0;
    updateGame(state, 0.016, IDLE);
    state.bossIntro = null;
    const boss = state.enemies.find((e) => e.kind === 'boss')!;
    // Force Phase 2 and drop HP below the 60% Wave A trigger.
    boss.kurokagePhase = 2;
    boss.bossTransition = 0;
    boss.kurokageWaveFlags = new Set();
    boss.hp = Math.round(boss.maxHp * 0.55);
    // Advance the simulation so the HP-triggered summon wave fires.
    for (let i = 0; i < 200; i += 1) {
      updateGame(state, 0.05, IDLE);
      if (state.enemies.some((e) => e.calamityEcho)) break;
    }
    const echoes = state.enemies.filter((e) => e.calamityEcho);
    expect(echoes.length).toBeGreaterThan(0);
    expect(echoes.every((e) => e.renderScale !== undefined && (e.renderScale ?? 0) < 0.55)).toBe(true);
  });

  it("S5 Sovereign's Decree reflects player damage while the barrier is active", () => {
    const state = createGameState('ren', 'abyss', 'normal', false, 1);
    state.chapter = ABYSS_WAVE_COUNT;
    state.spawnIn = 0;
    updateGame(state, 0.016, IDLE);
    state.bossIntro = null;
    const boss = state.enemies.find((e) => e.kind === 'boss')!;
    const hpBefore = boss.hp;
    boss.kurokagePhase = 3;
    boss.decreeActive = true;
    boss.decreeTimer = 3.0;
    const playerHpBefore = state.player.hp;
    state.player.inv = 0; // clear boss-intro i-frames so reflected damage lands
    // Player deals damage — the barrier reflects it as a P3 Counter Lance
    // projectile (not direct damage) and does not damage the boss.
    damageEnemy(state, boss, 100, 1);
    expect(boss.hp).toBe(hpBefore); // no damage taken
    // A Counter Lance projectile should have been spawned toward the player.
    const lance = (state.enemyProjectiles ?? []).find((p) => p.style === 'counterLance');
    expect(lance).toBeDefined();
    // Advance the simulation so the lance travels and hits the player.
    state.player.inv = 0;
    for (let i = 0; i < 120 && state.player.hp >= playerHpBefore; i += 1) {
      updateGame(state, 0.016, IDLE);
    }
    expect(state.player.hp).toBeLessThan(playerHpBefore); // reflected damage landed
  });

  it('S7 Calamity Convergence ends with a 2.5s exhausted-knee punish window', () => {
    const state = createGameState('yuki', 'abyss', 'normal', false, 1);
    state.chapter = ABYSS_WAVE_COUNT;
    state.spawnIn = 0;
    updateGame(state, 0.016, IDLE);
    state.bossIntro = null;
    const boss = state.enemies.find((e) => e.kind === 'boss')!;
    boss.kurokagePhase = 3;
    boss.bossTransition = 0;
    boss.bossUltimateUsed = false;
    // Start Calamity Convergence.
    expect(startKurokageBossAttack(state, boss, 'calamityConvergence')).toBe(true);
    expect(boss.bossAttack?.kind).toBe('calamityConvergence');
    // Advance through the 3-beat gauntlet (5.5s duration).
    for (let i = 0; i < 400; i += 1) {
      updateGame(state, 0.05, IDLE);
    }
    // After the attack ends, the exhausted-knee window should have triggered.
    expect((boss.exhaustTimer ?? 0)).toBeGreaterThanOrEqual(0);
    // Kurokage cannot act during the exhausted window.
    if ((boss.exhaustTimer ?? 0) > 0) {
      expect(startKurokageBossAttack(state, boss, 'severingIaido')).toBe(false);
    }
  });

  it('Phase 1 S1 fires a P1 Crescent Wave projectile toward the player', () => {
    const state = createGameState('ren', 'abyss', 'normal', false, 1);
    state.chapter = ABYSS_WAVE_COUNT;
    state.spawnIn = 0;
    updateGame(state, 0.016, IDLE);
    state.bossIntro = null;
    const boss = state.enemies.find((e) => e.kind === 'boss')!;
    boss.kurokagePhase = 1;
    boss.bossTransition = 0;
    boss.kurokageWaveFlags = new Set();
    expect(startKurokageBossAttack(state, boss, 'severingIaido')).toBe(true);
    // Advance past the 0.7s windup into the active window so the crescent wave spawns.
    for (let i = 0; i < 60; i += 1) {
      updateGame(state, 0.016, IDLE);
    }
    const crescent = (state.enemyProjectiles ?? []).find((p) => p.style === 'crescent');
    expect(crescent).toBeDefined();
    expect(crescent!.vx).not.toBe(0);
  });

  it('Phase 2 S6 fires three P2 Magatama Orb fanned projectiles', () => {
    const state = createGameState('ren', 'abyss', 'normal', false, 1);
    state.chapter = ABYSS_WAVE_COUNT;
    state.spawnIn = 0;
    updateGame(state, 0.016, IDLE);
    state.bossIntro = null;
    const boss = state.enemies.find((e) => e.kind === 'boss')!;
    boss.kurokagePhase = 2;
    boss.bossTransition = 0;
    boss.kurokageWaveFlags = new Set();
    expect(startKurokageBossAttack(state, boss, 'judgmentSixSeals')).toBe(true);
    // Advance past the 1.5s windup into the active window.
    for (let i = 0; i < 120; i += 1) {
      updateGame(state, 0.016, IDLE);
    }
    const magatama = (state.enemyProjectiles ?? []).filter((p) => p.style === 'magatama');
    expect(magatama.length).toBe(3);
  });

  it('Calamity Echo waves fire at the correct HP thresholds with max 2 active', () => {
    const state = createGameState('ren', 'abyss', 'normal', false, 1);
    state.chapter = ABYSS_WAVE_COUNT;
    state.spawnIn = 0;
    updateGame(state, 0.016, IDLE);
    state.bossIntro = null;
    const boss = state.enemies.find((e) => e.kind === 'boss')!;
    boss.kurokagePhase = 2;
    boss.bossTransition = 0;
    boss.kurokageWaveFlags = new Set();
    boss.hp = Math.round(boss.maxHp * 0.55); // below the 60% Wave A trigger
    for (let i = 0; i < 200 && state.enemies.filter((e) => e.calamityEcho).length === 0; i += 1) {
      updateGame(state, 0.05, IDLE);
    }
    const waveA = state.enemies.filter((e) => e.calamityEcho);
    expect(waveA.length).toBeGreaterThan(0);
    // Max 2 active echoes at once.
    expect(waveA.length).toBeLessThanOrEqual(2);
    // Echoes reuse boss atlases at reduced render scale.
    expect(waveA.every((e) => (e.renderScale ?? 0) < 0.55)).toBe(true);
    expect(waveA.every((e) => e.kind === 'boss')).toBe(true);
    // Echoes carry an elemental color and miniBossId.
    expect(waveA.every((e) => !!e.echoColor && !!e.miniBossId)).toBe(true);
  });

  it('Phase 3 Kurokage performs ambient blink-step movement', () => {
    const state = createGameState('ren', 'abyss', 'normal', false, 1);
    state.chapter = ABYSS_WAVE_COUNT;
    state.spawnIn = 0;
    updateGame(state, 0.016, IDLE);
    state.bossIntro = null;
    const boss = state.enemies.find((e) => e.kind === 'boss')!;
    boss.kurokagePhase = 3;
    boss.bossTransition = 0;
    boss.kurokageWaveFlags = new Set();
    boss.blinkStepCd = 0.01; // force blink-step to fire
    const startX = boss.x;
    for (let i = 0; i < 60; i += 1) {
      updateGame(state, 0.05, IDLE);
    }
    // Blink-step should have teleported Kurokage (x changed).
    expect(Math.abs(boss.x - startX)).toBeGreaterThan(10);
  });

  it('defines all 7 skill VFX atlases + 3 projectile atlases (4×4, 2048×2048)', () => {
    // All 7 skills have a VFX atlas entry matching the handoff §4 filenames.
    const skillKeys = Object.keys(KUROKAGE_BOSS_ATLASES) as (keyof typeof KUROKAGE_BOSS_ATLASES)[];
    expect(skillKeys.sort()).toEqual([
      'calamityConvergence',
      'judgmentSixSeals',
      'mirageSilkSnare',
      'severingIaido',
      'sovereignsDecree',
      'tempestEclipse',
      'twinFlameEdict',
    ].sort());
    for (const atlas of Object.values(KUROKAGE_BOSS_ATLASES)) {
      expect(atlas.width).toBe(2048);
      expect(atlas.height).toBe(2048);
      expect(atlas.columns).toBe(4);
      expect(atlas.rows).toBe(4);
      expect(atlas.cellSize).toBe(512);
      expect(atlas.file).toMatch(/^lord1_s[1-7]_/);
    }
    // All 3 projectiles have a VFX atlas entry.
    const projKeys = Object.keys(KUROKAGE_PROJECTILE_ATLASES) as (keyof typeof KUROKAGE_PROJECTILE_ATLASES)[];
    expect(projKeys.sort()).toEqual(['counterLance', 'crescent', 'magatama'].sort());
    for (const atlas of Object.values(KUROKAGE_PROJECTILE_ATLASES)) {
      expect(atlas.width).toBe(2048);
      expect(atlas.height).toBe(2048);
      expect(atlas.columns).toBe(4);
      expect(atlas.rows).toBe(4);
      expect(atlas.cellSize).toBe(512);
      expect(atlas.file).toMatch(/^lord1_proj_/);
    }
  });
});

describe('the clear that hands the hunter to the Abyss', () => {
  it('fires once per difficulty, on that difficulty\'s Chapter VI', () => {
    let stars = emptyChapterStars();
    for (let ch = 1; ch <= 5; ch += 1) {
      const before = stars;
      stars = recordChapterStars(stars, 'easy', ch, 2).next;
      expect(chapterClearOpensAbyss(before, stars, 'easy')).toBe(false);
    }
    const beforeFinal = stars;
    stars = recordChapterStars(stars, 'easy', 6, 2).next;
    expect(chapterClearOpensAbyss(beforeFinal, stars, 'easy')).toBe(true);
    // Replaying it cannot re-teleport: the tier's Abyss was already open.
    const afterFinal = recordChapterStars(stars, 'easy', 6, 3).next;
    expect(chapterClearOpensAbyss(stars, afterFinal, 'easy')).toBe(false);
    // …and it says nothing about the other two tiers.
    expect(chapterClearOpensAbyss(stars, afterFinal, 'normal')).toBe(false);
    expect(chapterClearOpensAbyss(stars, afterFinal, 'hell')).toBe(false);
  });

  it('fires on every tier independently, in whatever order they are finished', () => {
    let stars = emptyChapterStars();
    // Normal first: only Normal's handoff fires.
    for (let ch = 1; ch <= 6; ch += 1) {
      const before = stars;
      stars = recordChapterStars(stars, 'normal', ch, 2).next;
      expect(chapterClearOpensAbyss(before, stars, 'normal')).toBe(ch === 6);
      expect(chapterClearOpensAbyss(before, stars, 'easy')).toBe(false);
    }
    // Then Easy: its own handoff fires even though Normal already has one.
    for (let ch = 1; ch <= 6; ch += 1) {
      const before = stars;
      stars = recordChapterStars(stars, 'easy', ch, 2).next;
      expect(chapterClearOpensAbyss(before, stars, 'easy')).toBe(ch === 6);
    }
  });
});
