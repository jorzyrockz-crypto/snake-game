import { statBonusPct, type HeroStatAllocation } from './statUpgrades';
import { flushAllCoins, spawnEnemyCoins, updateCoinDrops } from './coinDrops';
import { HERO_LEVEL_CAP, applyAltCatchUpXp, heroLevelBonuses, heroXpForNextLevel } from './heroLevel';
import { createAllyState, damageAlly, resetAllyForStage, triggerAllyAssist, updateAlly } from './allyAi';
import { PASSIVE_CONFIG } from './gwynPassive';
import { spawnCloverMote, updateCloverMotes } from './astaPassive';
import { spawnSpiritFlowerBurst, updateSpiritFlowerBursts } from './lumiPassive';
import { spawnHexBurst, updateHexBursts } from './vexaPassive';
import { scaledEpisodeWavePlan, type EpisodePart } from './episodes';
import {
  BOSS_DEATH_DURATION,
  BOSS_DEATH_SPRITES,
  BOSS_INTRO_ARRIVE_AT,
  BOSS_INTRO_DURATION,
  BOSS_INTRO_FIGHT_AT,
  BOSS_INTRO_SPECS,
  BOSS_NAMES,
  CELESTIAL_SOUL_WEAVER,
  bossPhaseCount,
  CHARACTERS,
  bossForStage,
  demonPoolForStage,
  MINION_CONFIGS,
  RANGED_MINION_SPECS,
  pickMinionForStage,
  ENEMIES,
  GAME_WIDTH,
  HURT_POSE_SECONDS,
  PLAYER_KNOCKBACK,
  SIDE_SCROLL_PAD,
  ASURA_BOSS_SIZE,
  DRAGON_ONI_BOSS_SIZE,
  DEMON_GOD_BOSS_SIZE,
  KITSUNE_BOSS_SIZE,
  ARACHNID_BOSS_SIZE,
  SAMURAI_BOSS_SIZE,
  GLACIAL_NOVA,
  HANA_SKILLS,
  GWYN_DAMAGE,
  JORUX_TUNING,
  LEGION_OF_ASH,
  SANCTUARY_OF_FIRST_BLOOM,
  SCARLET_STARFALL,
  isJoruxSkill,
  LUMI_ARROW_VFX_FRAMES,
  SOLAR_INFERNO,
  THOUSAND_PETAL_ECLIPSE,
  SPIRIT_ARROW,
  SPIRIT_BLOOM_BARRAGE,
  SPIRIT_LATTICE,
  SPIRIT_THREAD,
  DOJO_HERO_DIFFICULTY,
  DOJO_COUNTDOWN_TIME,
  DOJO_DUEL_EDGE_INSET,
  DOJO_FIGHT_FLASH_TIME,
  DOJO_INTRO_PAN_TIME,
  ULT_ENERGY_GAIN_MULT,
  dojoCountdownPhase,
  CLONE_ULT_CD,
  FAERIE_WARD,
  STORY_CHAPTERS,
  STAGE_1_TUNING,
  ASURA_BOSS_SKILLS,
  ASURA_STORY_HP,
  DEMON_GOD_BOSS_SKILLS,
  DEMON_GOD_STORY_HP,
  KITSUNE_BOSS_SKILLS,
  KITSUNE_STORY_HP,
  KITSUNE_CLONE_OFFSET,
  KITSUNE_WISP_SPEED,
  ARACHNID_BOSS_SKILLS,
  ARACHNID_STORY_HP,
  BOSS_RUSH_FIGHTS,
  bossForBossRush,
  ARACHNID_WEB_DAMAGE,
  ARACHNID_WEB_SLOW,
  ARACHNID_WEB_SLOW_DURATION,
  ARACHNID_WAVE_SPEED,
  BOSS_WALL_PAD,
  bossHurtboxHalfWidth,
  enemyRenderSize,
  KUROKAGE_BLINK_COOLDOWN,
  KUROKAGE_BLINK_GHOST_LIFE,
  KUROKAGE_BLINK_LANDING,
  KUROKAGE_BLINK_RANGE,
  KUROKAGE_BOSS_SKILLS,
  KUROKAGE_BOSS_SIZE,
  KUROKAGE_KNOCKBACK_RESIST,
  KUROKAGE_MINI_BOSSES,
  KUROKAGE_PHASE_THREE_DAMAGE_TAKEN,
  KUROKAGE_PHASE_THREE_SPEED_MUL,
  KUROKAGE_STALK_SPEED,
  KUROKAGE_CAMPAIGN_HP,
  KUROKAGE_RUSH_HP,
  KUROKAGE_STORY_HP,
  KUROKAGE_SUMMON_WAVES,
  ABYSS_WAVES,
  ABYSS_WAVE_COUNT,
  KUROKAGE_TITLE,
  KUROKAGE_THREAT,
  DRAGON_ONI_BOSS_SKILLS,
  DRAGON_ONI_STORY_HP,
  SAMURAI_BOSS_SKILLS,
  SKILL_DEFINITIONS,
  TEMPEST_FANG_OVERDRIVE,
  YUKI_FROSTBITE,
  YUKI_SKILLS,
  REN_SKILLS,
  ZEKO_SKILLS,
  THEO_SKILLS,
  EARTH_AEGIS,
  SEISMIC_COUNTER,
  GOLEM_AWAKENING,
  SPIRIT_FIST_BARRAGE,
  HERO_SKILL_IDS,
  VEXA_SKILLS,
  VEXA_HEX,
  HEX_BOLT,
  VEXA_DECOYS,
  CRESCENT_SWEEP,
  PHANTOM_ECLIPSE,
  ECLIPSE_HOWL,
  GRIMM_VFX_FRAMES,
  PEBBLE_VFX_FRAMES,
  VEXA_BOLT_FRAMES,
  isTheoSkill,
  isVexaSkill,
  isHanaSkill,
  isLumiSkill,
  isRenSkill,
  isYukiSkill,
  isZekoSkill,
  goalFor,
  groundY,
  LANE_HOP_DURATION,
  DASH_BOOST_DURATION,
  DASH_BOOST_PEAK,
  stageContentFor,
  stageFor,
  stageRewardScale,
  survivalArenaNameFor,
} from './config';
import { PET_CONFIGS, PEBBLE_ASSIST_ANIM, petStatMultiplierForRank, signatureBondFor, type PetConfig, type PetId } from './pets';
import {
  EQUIP_RARITY_META,
  MAX_KILL_GEAR_DROPS_PER_RUN,
  rollKillGearDrop,
  type EquipStatBonuses,
  type KillGearClass,
} from './equipment';
import { ARENA_RULES, arenaComboMultiplier, type ArenaRivalProfile, type ArenaRuleset } from './arena';
import type { SkillTreeBonuses } from './skillTree';
import { DIFFICULTY_CONFIG, totalPreBossKills, wavePlanFor, type DifficultyId } from './difficulty';
import { clamp, randomBetween } from './random';
import type {
  BossAttackState,
  BossHazard,
  BossHazardKind,
  BossId,
  CharacterId,
  DojoHeroDifficulty,
  DecoyState,
  EnemyKind,
  EnemyStateData,
  GameMode,
  FloatTextTier,
  GameState,
  PetState,
  HudSnapshot,
  InputState,
  RunResult,
  AsuraBossAttackKind,
  DemonGodBossAttackKind,
  KitsuneBossAttackKind,
  ArachnidBossAttackKind,
  DragonOniBossAttackKind,
  SamuraiBossAttackKind,
  KurokageBossAttackKind,
  MiniBossId,
  SkillEffectKind,
  SkillEffect,
  RunStats,
  SkillId,
  BossFightRecord,
} from './types';

/** Seconds a hit chain stays alive before the combo counter resets. */
const COMBO_WINDOW_SECONDS = 2.2;

function freshRunStats(): RunStats {
  return {
    clearTime: 0,
    damageDealt: 0,
    damageTaken: 0,
    maxCombo: 0,
    barrageParries: 0,
    demonsSlain: 0,
    bossesSlain: 0,
    skillsCast: 0,
    ultimatesCast: 0,
    shadowArtCharge: 0,
    expGained: 0,
    levelAtStart: 1,
    comboChain: 0,
    comboTimer: 0,
    bossLog: [],
  };
}

export function createGameState(
  char: CharacterId,
  mode: GameMode,
  difficulty: DifficultyId = 'normal',
  hardWaveMode = false,
  initialChapter = 1,
  statAllocation?: HeroStatAllocation,
  episodePart?: EpisodePart,
  petOverride?: { id: PetId | null; rank: number },
  equipBonuses?: EquipStatBonuses,
  equipSpecials?: string[],
  skillTreeBonuses?: SkillTreeBonuses,
  heroProgress?: { level?: number; xp?: number; maxRosterLevel?: number },
  storySupport?: { char: CharacterId; rosterLevel?: number; stance?: 'balanced' | 'protect'; autoAssist?: boolean } | null,
): GameState {
  const character = CHARACTERS[char];
  // `initialChapter` is the run's entry point, and each mode reads it as its own
  // unit: a chapter in story, a boss index in Boss Rush, a starting wave (the
  // arena ladder, arena n = wave n) in Survival. Everything except story used to
  // be clamped to 1, so the menu could pick a stage and the run ignored it.
  const entry = Math.max(1, Math.floor(initialChapter || 1));
  const startChapter =
    mode === 'story' ? Math.min(STORY_CHAPTERS, entry)
      : mode === 'bossRush' ? Math.min(BOSS_RUSH_FIGHTS, entry)
        : 1;
  // The arena ladder offers waves 1-6, but the run itself accepts a deeper entry
  // (capped so a typo cannot start a run at wave 10^9). That matters beyond the
  // menu: starting at wave 12 versus surviving to wave 12 is the only direct test
  // of whether depth cost is the demons or the attrition.
  const startWave = mode === 'survival' ? Math.min(99, entry) : 1;
  // Bonded-pet passives scaled by Bond Rank (universal equip override supported).
  const defaultPetId = CHARACTERS[char].petId as PetId | undefined;
  const activePetId: PetId | null = petOverride !== undefined
    ? petOverride.id
    : (defaultPetId && PET_CONFIGS[defaultPetId] ? defaultPetId : null);
  const activePetRank = Math.max(1, Math.floor(petOverride?.rank ?? 1));
  const petMult = petStatMultiplierForRank(activePetRank);
  const petCfg = activePetId ? PET_CONFIGS[activePetId] : undefined;
  const passiveCfg = petCfg?.passive;
  const sigBond = activePetId ? signatureBondFor(activePetId, char) : null;
  const hpAllocMult = 1 + statBonusPct('hp', statAllocation?.hp ?? 0) + (equipBonuses?.hpPct ?? 0) + (skillTreeBonuses?.hpPct ?? 0);
  const spdAllocMult = 1 + statBonusPct('speed', statAllocation?.speed ?? 0) + (equipBonuses?.speedPct ?? 0) + (skillTreeBonuses?.speedPct ?? 0);
  const petHpBonus = (passiveCfg ? passiveCfg.bonusMaxHpPct * petMult : 0) + (sigBond?.bonusMaxHpPct ?? 0);
  const petSpdBonus = (passiveCfg ? (passiveCfg.bonusSpeedPct ?? 0) * petMult : 0) + (sigBond?.bonusSpeedPct ?? 0);
  const startHeroLevel = Math.max(1, Math.min(HERO_LEVEL_CAP, Math.floor(heroProgress?.level ?? 1)));
  const startHeroXp = startHeroLevel >= HERO_LEVEL_CAP ? 0 : Math.max(0, Math.floor(heroProgress?.xp ?? 0));
  const levelBonuses = mode === 'arena' ? { hpBonus: 0, atkMult: 1 } : heroLevelBonuses(startHeroLevel);
  const bondedHp = Math.round((character.hp + levelBonuses.hpBonus) * (1 + petHpBonus) * hpAllocMult);
  const bondedSpeed = Math.round(character.speed * (1 + petSpdBonus) * spdAllocMult);
  const initialStats = freshRunStats();
  initialStats.levelAtStart = startHeroLevel;
  return {
    char,
    mode,
    statAllocation,
    episodePart,
    equipSpecials,
    equipBonuses,
    skillTreeBonuses,
    maxRosterLevel: Math.max(startHeroLevel, Math.floor(heroProgress?.maxRosterLevel ?? startHeroLevel)),
    elapsed: 0,
    kills: 0,
    score: 0,
    stats: initialStats,
    chapter: startChapter,
    // Boss Rush keeps wave in step with the lord index (see config.stageFor);
    // it is a label here, never the progression counter.
    wave: mode === 'bossRush' ? startChapter : startWave,
    entryStage: mode === 'story' ? 1 : mode === 'survival' ? startWave : startChapter,
    enemies: [],
    effects: [],
    decoys: [],
    nextDecoyId: 1,
    bossHazards: [],
    particles: [],
    texts: [],
    spawnIn: 0.55,
    nextEnemyId: 1,
    bossSpawned: false,
    bossDefeated: false,
    difficulty,
    stageWaveIndex: 0,
    stageWaveSpawned: 0,
    stageWaveKilled: 0,
    waveClearHold: 0,
    waveBannerSeq: 0,
    hardWaveMode,
    shake: 0,
    hitStop: 0,
    cameraX: 0,
    enemyProjectiles: [],
    lanternHp: mode === 'lanternDefense' ? 220 : undefined,
    lanternMaxHp: mode === 'lanternDefense' ? 220 : undefined,
    lanternFlash: 0,
    dojoInfiniteEnergy: mode === 'training',
    dojoFastCooldowns: false,
    dojoBossIndex: 0,
    banner:
      mode === 'bossRush'
        ? `Boss Rush · ${startChapter} / ${BOSS_RUSH_FIGHTS}`
        : mode === 'abyss'
          ? `Abyss · Wave 1 / ${ABYSS_WAVE_COUNT}`
          : mode === 'lanternDefense'
            ? 'Lantern Defense · Wave 1'
            : mode === 'training'
              ? 'Training Dojo'
              : mode === 'story'
                ? `Chapter ${startChapter}`
                : `Wave ${startWave}`,
    bannerSub:
      mode === 'bossRush'
        ? (() => {
          const ahead = BOSS_RUSH_FIGHTS - startChapter + 1;
          return `${stageContentFor(startChapter).name} · ${ahead} boss${ahead === 1 ? '' : 'es'} ahead.`;
        })()
        : mode === 'abyss'
          ? 'Six minified lords as waves · then Sovereign Kurokage awaits.'
          : mode === 'lanternDefense'
            ? 'Protect the Spirit Lantern from both flanks!'
            : mode === 'training'
              ? 'Infinite HP · Test skills, combos & touch layout.'
              : mode === 'story'
                ? `${stageContentFor(startChapter).name} · Survive the hunt.`
                : `${survivalArenaNameFor(startWave)} · How long can you hold the line?`,
    bannerTime: 2.2,
    over: false,
    paused: false,
    victory: false,
    stageCleared: false,
    coinDrops: [],
    runCoins: 0,
    coinPickupSeq: 0,
    coinPickupCombo: 0,
    coinLastPickupPan: 0,
    coinLastPickupTier: 'sm',
    coinPickupTimer: 9,
    nextCoinDropId: 1,
    player: {
      x: 220,
      lane: 1,
      hp: bondedHp,
      maxHp: bondedHp,
      speed: bondedSpeed,
      facing: 1,
      jump: 0,
      jumpVy: 0,
      knockTimer: 0,
      knockVx: 0,
      moving: false,
      attack: null,
      queued: false,
      queuedSkill: null,
      queuedUlt: false,
      queuedSkillExpiresAt: 0,
      queuedUltExpiresAt: 0,
      combo: 0,
      lastAttack: -99,
      energy: equipSpecials?.includes('star-tuned') ? 25 : 0,
      level: startHeroLevel,
      xp: startHeroXp,
      nextXp: heroXpForNextLevel(startHeroLevel),
      dash: 0,
      dashCd: 0,
      dashBoost: 0,
      heavyCd: 0,
      frostCrescentCd: 0,
      glacialSpireCd: 0,
      blizzardTempestCd: 0,
      blazingLungeCd: 0,
      flameWheelCd: 0,
      dragonsBreathCd: 0,
      voltDashCd: 0,
      stormbellSpinCd: 0,
      cracklingBarrageCd: 0,
      spiritBloomBarrageCd: 0,
      spiritLatticeCd: 0,
      faerieWardCd: 0,
      spiritFistBarrageCd: 0,
      seismicCounterCd: 0,
      earthAegisCd: 0,
      shadowBlinkCd: 0,
      crescentSweepCd: 0,
      hallOfMirrorsCd: 0,
      blossomSnareCd: 0,
      starfallRibbonCd: 0,
      dreamstepBloomCd: 0,
      sigilSpreadCd: 0,
      rubyLanceCd: 0,
      crimsonSwapCd: 0,
      herbTonicTossCd: 0,
      vineWardCd: 0,
      cloverBreezeCd: 0,
      sovereignsAuthorityCd: 0,
      shadowExchangeCd: 0,
      paleDomainCd: 0,
      astaCastCount: 0,
      astaWardTimer: 0,
      gwynSoldiers: 0,
      gwynAshStacks: 0,
      gwynDomainTimer: 0,
      gwynVanguardTimer: 0,
      guardTimer: 0,
      aegisShield: 0,
      aegisTimer: 0,
      arrowCd: 0,
      wardTimer: 0,
      critBonusTimer: 0,
      critHealCd: 0,
      dashSurgeTimer: 0,
      mirageTimer: 0,
      aegisRelicCd: 0,
      ultBonusTimer: 0,
      hexSpeedTimer: 0,
      webSnareTimer: 0,
      momentum: 0,
      momentumTimer: 0,
      basicAttackCount: 0,
      inv: 0,
      laneCd: 0,
      laneY: 1,
      laneHopFrom: 1,
      laneHop: 0,
    },
    pet: activePetId ? {
      id: activePetId,
      rank: activePetRank,
      x: activePetId === 'grimm' ? 166 : 148,
      lane: 1,
      state: 'idle' as const,
      assistCd: activePetId === 'grimm' ? 1.6 : 1.2,
      assistTimer: 0,
      syncTimer: 0,
      syncCd: 0,
      quirkTimer: 1.2,
    } : null,
    ally:
      mode === 'story' && storySupport && storySupport.char !== char
        ? createAllyState(
          storySupport.char,
          210,
          1,
          1,
          startHeroLevel,
          storySupport.rosterLevel ?? 1,
          { stance: storySupport.stance, autoAssist: storySupport.autoAssist },
        )
        : null,
  };
}

export function stageForState(state: GameState): number {
  return stageFor(state.mode, state.chapter, state.wave);
}

export function goalForState(state: GameState): number {
  return goalFor(state.mode, stageForState(state));
}

/** Each stage has a regular-demons phase followed by its own boss encounter. */
function isStage1Tuned(state: GameState): boolean {
  return state.mode === 'story' && stageForState(state) === 1;
}

export function bossTriggerForState(state: GameState): number {
  // Story Stage 1 summons its boss at 24 kills (80% of the 30 quota), not 60%.
  if (isStage1Tuned(state)) return STAGE_1_TUNING.bossAtKills;
  const stage = stageForState(state);
  const previousGoal = stage <= 1 ? 0 : goalFor(state.mode, stage - 1);
  const goal = goalForState(state);
  return previousGoal + Math.ceil((goal - previousGoal) * 0.6);
}

export function hudForState(state: GameState): HudSnapshot {
  const character = CHARACTERS[state.char];
  const stage = stageForState(state);
  const difficulty = state.difficulty ?? 'normal';
  const plan = wavePlanFor(state.mode, stage, difficulty);
  const waveIndex = Math.min(plan.length - 1, state.stageWaveIndex ?? 0);
  const waveGoal = plan[waveIndex] ?? 1;
  const waveKills = state.bossSpawned
    ? waveGoal
    : state.hardWaveMode
      ? Math.min(waveGoal, state.stageWaveKilled ?? 0)
      : Math.min(waveGoal, Math.max(0, state.kills - (stage <= 1 ? 0 : goalFor(state.mode, stage - 1))));
  return {
    char: state.char,
    mode: state.mode,
    stage: stageForState(state),
    episodePart: state.episodePart,
    hp: state.player.hp,
    maxHp: state.player.maxHp,
    level: state.player.level,
    xp: state.player.xp,
    nextXp: state.player.nextXp,
    energy: state.player.energy,
    stageCleared: state.stageCleared,
    ultimateName: character.ultimate,
    momentum: state.player.momentum,
    skillCooldowns: {
      frostCrescent: state.player.frostCrescentCd,
      glacialSpire: state.player.glacialSpireCd,
      blizzardTempest: state.player.blizzardTempestCd,
      blazingLunge: state.player.blazingLungeCd,
      flameWheel: state.player.flameWheelCd,
      dragonsBreath: state.player.dragonsBreathCd,
      voltDash: state.player.voltDashCd,
      stormbellSpin: state.player.stormbellSpinCd,
      cracklingBarrage: state.player.cracklingBarrageCd,
      spiritBloomBarrage: state.player.spiritBloomBarrageCd,
      spiritLattice: state.player.spiritLatticeCd,
      faerieWard: state.player.faerieWardCd,
      spiritFistBarrage: state.player.spiritFistBarrageCd,
      seismicCounter: state.player.seismicCounterCd,
      earthAegis: state.player.earthAegisCd,
      shadowBlink: state.player.shadowBlinkCd,
      crescentSweep: state.player.crescentSweepCd,
      hallOfMirrors: state.player.hallOfMirrorsCd,
      blossomSnare: state.player.blossomSnareCd,
      starfallRibbon: state.player.starfallRibbonCd,
      dreamstepBloom: state.player.dreamstepBloomCd,
      sigilSpread: state.player.sigilSpreadCd ?? 0,
      rubyLance: state.player.rubyLanceCd ?? 0,
      crimsonSwap: state.player.crimsonSwapCd ?? 0,
      herbTonicToss: state.player.herbTonicTossCd ?? 0,
      vineWard: state.player.vineWardCd ?? 0,
      cloverBreeze: state.player.cloverBreezeCd ?? 0,
      sovereignsAuthority: state.player.sovereignsAuthorityCd ?? 0,
      shadowExchange: state.player.shadowExchangeCd ?? 0,
      paleDomain: state.player.paleDomainCd ?? 0,
    },
    kills: state.kills,
    goal: state.hardWaveMode ? totalPreBossKills(plan) : goalForState(state),
    // Per-stage kill quota incl. boss (results-bar scaling). In hard-wave
    // mode `goal` above is already per-stage; the legacy cumulative
    // goalForState must be differenced against the previous stage. Never
    // mix the two — that produced negative quotas on later chapters.
    stageGoal: state.hardWaveMode
      ? (state.mode === 'bossRush' || state.mode === 'training' || state.mode === 'arena' ? 1 : totalPreBossKills(plan) + 1)
      : Math.max(1, goalForState(state) - (stage > 1 ? goalFor(state.mode, stage - 1) : 0)),
    score: state.score,
    runCoins: state.runCoins,
    elapsed: state.elapsed,
    difficulty,
    waveIndex,
    totalWaves: plan.length,
    waveKills,
    waveGoal,
    bossSpawned: state.bossSpawned,
    dojoDuelResult: state.dojoDuelResult,
    dojoCountdownActive: dojoCountInActive(state),
    dojoDuelStats: state.dojoDuelStats,
    ally: state.ally
      ? {
        char: state.ally.char,
        hp: state.ally.hp,
        maxHp: state.ally.maxHp,
        assistCd: state.ally.assistCd,
        assistMaxCd: state.ally.assistMaxCd,
        reviveTimer: state.ally.reviveTimer,
        downed: state.ally.aiState === 'downed',
        stance: state.ally.stance,
        autoAssist: state.ally.autoAssist,
      }
      : null,
  };
}

/**
 * Whether a finished run may write a record.
 *
 * Records are only comparable if every qualifying run was played from the top:
 * "best wave 7" must mean seven waves survived, not five skipped and two fought.
 * Peak wave is the metric the roster is ranked by (`docs/BALANCE.md`), so an
 * entry run is kept out of it — but it is still logged with its entry stage, so
 * entry runs can be analysed later instead of being thrown away.
 */
// Defined in recordEligibility.ts (re-exported here for existing importers) so
// App's entry chunk no longer statically pulls in this whole module.
export { isRecordEligible } from './recordEligibility';

export function resultForState(state: GameState): RunResult {
  return {
    score: state.score,
    kills: state.kills,
    level: state.player.level,
    xp: state.player.xp,
    stage: stageForState(state),
    entryStage: state.entryStage ?? 1,
    victory: state.victory,
    mode: state.mode,
    stats: { ...state.stats },
    gearDrops: state.gearDrops ? [...state.gearDrops] : undefined,
    runCoins: state.runCoins,
  };
}

export function inputDirection(input: InputState): { x: number; y: number } {
  return {
    x: (input.right ? 1 : 0) - (input.left ? 1 : 0),
    y: (input.down ? 1 : 0) - (input.up ? 1 : 0),
  };
}

/** True while a Dojo hero-duel intro pan or count-in freezes both fighters. */
function dojoCountInActive(state: GameState): boolean {
  return (state.dojoIntro ?? 0) > 0 || (state.dojoCountdown ?? 0) > 0;
}

/** Snapshot the finished duel's performance stats (fight length from FIGHT!
 *  to the deciding blow, HP actually exchanged) for the result overlay. */
function finalizeDojoDuelStats(state: GameState): void {
  state.dojoDuelStats = {
    timeSec: Math.max(0, state.elapsed - (state.dojoDuelStart ?? state.elapsed)),
    dealt: Math.round(state.dojoDuelDealt ?? 0),
    taken: Math.round(state.dojoDuelTaken ?? 0),
  };
}

export function startJump(state: GameState): boolean {
  if (state.over || state.paused || dojoCountInActive(state)) return false;
  const player = state.player;
  if (player.jump > 0 || player.jumpVy !== 0) return false;
  player.jumpVy = 330;
  return true;
}

export function startDash(state: GameState, input: InputState): boolean {
  if (state.over || state.paused || dojoCountInActive(state)) return false;
  const player = state.player;
  if (player.dashCd > 0 || player.dash > 0) return false;
  const direction = inputDirection(input);
  if (direction.x) player.facing = direction.x;
  // Mirage Step (Vexa passive): the dash leaves a mocking decoy at the start spot.
  if (state.char === 'vexa') {
    spawnDecoy(state, player.x, player.lane, player.facing,
      VEXA_DECOYS.dash.duration, VEXA_DECOYS.dash.damage, VEXA_DECOYS.dash.radius, VEXA_DECOYS.dash.slowDuration);
  }
  player.dash = 0.18;
  // Equipment passives keyed off the dash itself (all read state.equipSpecials,
  // which createGameState seeds from the equipped items — see equipment.ts).
  const dashSpecials = state.equipSpecials ?? [];
  const dashBase = dashSpecials.includes('windstep') ? 1.1 * 0.85 : 1.1;
  player.dashCd = Math.max(0.55, dashBase * (1 - (state.skillTreeBonuses?.dashCdPct ?? 0)));
  player.inv = 0.28;
  player.dashBoost = DASH_BOOST_DURATION;
  if (dashSpecials.includes('gale-edge')) player.dashSurgeTimer = 2;
  if (dashSpecials.includes('mirage-weave')) player.mirageTimer = 2;
  if (dashSpecials.includes('aegis-gale') && (player.aegisRelicCd ?? 0) <= 0) {
    player.aegisShield = Math.max(player.aegisShield, Math.round(player.maxHp * 0.06));
    player.aegisTimer = Math.max(player.aegisTimer, 5);
    player.aegisRelicCd = 8;
    burst(state, player.x, groundY(player.lane) - 70, '#7dd3fc', 10, 130);
  }
  return true;
}

/** Jorux basics turn toward the nearest demon they can actually reach, so
 *  the uppercut/kick/palm (and their VFX) strike the opponent in front of
 *  him even when that opponent is on his left. Out-of-range demons never
 *  steal his facing. */
function faceJoruxBasicTarget(state: GameState, reach: number, laneWindow: number): void {
  const player = state.player;
  let bestDx = 0;
  let bestAbs = Infinity;
  state.enemies.forEach((enemy) => {
    if (enemy.dead) return;
    if (Math.abs(enemy.lane - player.lane) > laneWindow) return;
    const dx = enemy.x - player.x;
    const abs = Math.abs(dx);
    if (abs > reach + enemyHurtboxHalfWidth(enemy) + 80) return;
    if (abs < bestAbs) {
      bestAbs = abs;
      bestDx = dx;
    }
  });
  if (bestDx !== 0) player.facing = Math.sign(bestDx);
}

export function startAttack(state: GameState, kind: 'light' | 'heavy' = 'light'): boolean {
  if (state.over || state.paused || dojoCountInActive(state)) return false;
  const player = state.player;
  if (player.attack) {
    if (kind === 'light') player.queued = true;
    return false;
  }
  if (kind === 'heavy' && player.heavyCd > 0) return false;
  // Lumi cannot loose another arrow until its cooldown expires; the shot is
  // buffered (queued) so a press during the cooldown fires as soon as it ends.
  if (state.char === 'lumi' && (kind === 'light' || kind === 'heavy') && player.arrowCd > 0) {
    player.queued = true;
    return false;
  }

  const tempo = state.char === 'zeko'
    ? 1 + player.momentum * 0.05
    : state.char === 'jorux'
      ? 1 + (player.joruxKi ?? 0) * JORUX_TUNING.kiAttackSpeedPerStack
      : 1;
  if (kind === 'light') {
    const comboWindow = state.char === 'lumi' ? 1.0 : 0.7;
    // Jorux's martial sequence loops 1 -> 2 -> 3 -> 1 when chained (the
    // Dragon-Fang finisher hands back to the rising uppercut); other heroes
    // keep the shared tier cap.
    const chainedLight = state.elapsed - player.lastAttack < comboWindow;
    player.combo = !chainedLight ? 1
      : state.char === 'jorux'
        ? (player.combo >= 3 ? 1 : player.combo + 1)
        : Math.min(3, player.combo + 1);
    player.lastAttack = state.elapsed;
    player.queued = false;
    if (state.char === 'jorux') {
      faceJoruxBasicTarget(
        state,
        CHARACTERS.jorux.range + (player.combo >= 3 ? 28 : 14),
        player.combo === 2 ? 1.1 : 0.85,
      );
    }
    // SB_B08b_Corrections: Yuki light attack 0.34s -> 0.30s (Theo stays 0.34s).
    const baseDuration = state.char === 'ren' ? 0.28 : state.char === 'zeko' ? 0.3 : state.char === 'vexa' ? 0.3 : state.char === 'yuki' ? 0.3 : state.char === 'lumi' ? 0.5 : state.char === 'hana' ? 0.36 : state.char === 'jorux' ? 0.32 : 0.34;
    const baseHitAt = state.char === 'ren' ? 0.08 : state.char === 'zeko' ? 0.09 : state.char === 'vexa' ? 0.09 : state.char === 'lumi' ? 0.22 : state.char === 'hana' ? 0.13 : state.char === 'jorux' ? 0.1 : 0.11;
    player.attack = {
      time: 0,
      duration: baseDuration / tempo,
      hitAt: baseHitAt / tempo,
      combo: player.combo,
      hit: false,
      kind: 'light',
    };
  } else {
    if (state.char === 'jorux') faceJoruxBasicTarget(state, CHARACTERS.jorux.range + 42, 1.25);
    player.heavyCd = 1.1;
    player.attack = { time: 0, duration: 0.62 / tempo, hitAt: 0.25 / tempo, combo: 0, hit: false, kind: 'heavy' };
  }
  return true;
}

export function skillCooldown(state: GameState, skill: SkillId): number {
  const player = state.player;
  if (skill === 'frostCrescent') return player.frostCrescentCd;
  if (skill === 'glacialSpire') return player.glacialSpireCd;
  if (skill === 'blizzardTempest') return player.blizzardTempestCd;
  if (skill === 'blazingLunge') return player.blazingLungeCd;
  if (skill === 'flameWheel') return player.flameWheelCd;
  if (skill === 'dragonsBreath') return player.dragonsBreathCd;
  if (skill === 'voltDash') return player.voltDashCd;
  if (skill === 'stormbellSpin') return player.stormbellSpinCd;
  if (skill === 'spiritBloomBarrage') return player.spiritBloomBarrageCd;
  if (skill === 'spiritLattice') return player.spiritLatticeCd;
  if (skill === 'faerieWard') return player.faerieWardCd;
  if (skill === 'spiritFistBarrage') return player.spiritFistBarrageCd;
  if (skill === 'seismicCounter') return player.seismicCounterCd;
  if (skill === 'earthAegis') return player.earthAegisCd;
  if (skill === 'shadowBlink') return player.shadowBlinkCd;
  if (skill === 'crescentSweep') return player.crescentSweepCd;
  if (skill === 'hallOfMirrors') return player.hallOfMirrorsCd;
  if (skill === 'blossomSnare') return player.blossomSnareCd;
  if (skill === 'starfallRibbon') return player.starfallRibbonCd;
  if (skill === 'dreamstepBloom') return player.dreamstepBloomCd;
  if (skill === 'sigilSpread') return player.sigilSpreadCd ?? 0;
  if (skill === 'rubyLance') return player.rubyLanceCd ?? 0;
  if (skill === 'crimsonSwap') return player.crimsonSwapCd ?? 0;
  if (skill === 'herbTonicToss') return player.herbTonicTossCd ?? 0;
  if (skill === 'vineWard') return player.vineWardCd ?? 0;
  if (skill === 'cloverBreeze') return player.cloverBreezeCd ?? 0;
  if (skill === 'sovereignsAuthority') return player.sovereignsAuthorityCd ?? 0;
  if (skill === 'shadowExchange') return player.shadowExchangeCd ?? 0;
  if (skill === 'paleDomain') return player.paleDomainCd ?? 0;
  return player.cracklingBarrageCd;
}

function setSkillCooldown(state: GameState, skill: SkillId, value: number): void {
  const player = state.player;
  if (skill === 'frostCrescent') player.frostCrescentCd = value;
  else if (skill === 'glacialSpire') player.glacialSpireCd = value;
  else if (skill === 'blizzardTempest') player.blizzardTempestCd = value;
  else if (skill === 'blazingLunge') player.blazingLungeCd = value;
  else if (skill === 'flameWheel') player.flameWheelCd = value;
  else if (skill === 'dragonsBreath') player.dragonsBreathCd = value;
  else if (skill === 'voltDash') player.voltDashCd = value;
  else if (skill === 'stormbellSpin') player.stormbellSpinCd = value;
  else if (skill === 'spiritBloomBarrage') player.spiritBloomBarrageCd = value;
  else if (skill === 'spiritLattice') player.spiritLatticeCd = value;
  else if (skill === 'faerieWard') player.faerieWardCd = value;
  else if (skill === 'spiritFistBarrage') player.spiritFistBarrageCd = value;
  else if (skill === 'seismicCounter') player.seismicCounterCd = value;
  else if (skill === 'earthAegis') player.earthAegisCd = value;
  else if (skill === 'shadowBlink') player.shadowBlinkCd = value;
  else if (skill === 'crescentSweep') player.crescentSweepCd = value;
  else if (skill === 'hallOfMirrors') player.hallOfMirrorsCd = value;
  else if (skill === 'blossomSnare') player.blossomSnareCd = value;
  else if (skill === 'starfallRibbon') player.starfallRibbonCd = value;
  else if (skill === 'dreamstepBloom') player.dreamstepBloomCd = value;
  else if (skill === 'sigilSpread') player.sigilSpreadCd = value;
  else if (skill === 'rubyLance') player.rubyLanceCd = value;
  else if (skill === 'crimsonSwap') player.crimsonSwapCd = value;
  else if (skill === 'herbTonicToss') player.herbTonicTossCd = value;
  else if (skill === 'vineWard') player.vineWardCd = value;
  else if (skill === 'cloverBreeze') player.cloverBreezeCd = value;
  else if (skill === 'sovereignsAuthority') player.sovereignsAuthorityCd = value;
  else if (skill === 'shadowExchange') player.shadowExchangeCd = value;
  else if (skill === 'paleDomain') player.paleDomainCd = value;
  else player.cracklingBarrageCd = value;
}

export function startSkill(state: GameState, skill: SkillId): boolean {
  const player = state.player;
  const belongsToCharacter = isYukiSkill(skill)
    ? state.char === 'yuki'
    : isRenSkill(skill)
      ? state.char === 'ren'
      : isZekoSkill(skill)
        ? state.char === 'zeko'
        : (isLumiSkill(skill) && state.char === 'lumi')
          || (isTheoSkill(skill) && state.char === 'theo')
          || (isVexaSkill(skill) && state.char === 'vexa')
          || (isHanaSkill(skill) && state.char === 'hana')
    || (isJoruxSkill(skill) && state.char === 'jorux')
    || ((skill === 'herbTonicToss' || skill === 'vineWard' || skill === 'cloverBreeze') && state.char === 'asta')
    || ((skill === 'sovereignsAuthority' || skill === 'shadowExchange' || skill === 'paleDomain') && state.char === 'gwyn');
  if (!belongsToCharacter || state.over || state.paused || dojoCountInActive(state)) return false;
  if (skillCooldown(state, skill) > 0) return false;
  // Input buffering (mirrors light attacks): a skill pressed mid-swing is
  // queued and fires the moment the current attack ends, instead of being
  // discarded. Ownership/cooldown/pause blocks above stay genuine refusals
  // and never queue.
  if (player.attack) {
    player.queuedSkill = skill;
    player.queuedSkillExpiresAt = bufferedActionDeadline(state, player.attack);
    return false;
  }
  const definition = SKILL_DEFINITIONS[skill];
  setSkillCooldown(state, skill, definition.cooldown * (1 - Math.min(0.4, state.skillTreeBonuses?.skillCdPct ?? 0)));
  state.stats.skillsCast += 1;
  player.attack = {
    time: 0,
    duration: definition.castDuration,
    hitAt: definition.hitAt,
    combo: 0,
    hit: false,
    kind: skill,
  };
  return true;
}

export function startUltimate(state: GameState): boolean {
  const player = state.player;
  if (state.over || state.paused || player.energy < 100 || dojoCountInActive(state)) return false;
  // Buffered like skills/light attacks: a mid-swing ultimate press at full
  // energy is queued and fires when the current attack ends (consumed with
  // top priority). Below 100 energy it can never become legal by waiting
  // for the swing to end, so it is refused here and never queued.
  if (player.attack) {
    player.queuedUlt = true;
    player.queuedUltExpiresAt = bufferedActionDeadline(state, player.attack);
    return false;
  }
  player.energy = 0;
  // Equipment ult passives: Foxfire Core refunds a tithe of the gauge on
  // cast; Crimson Crescendo / Abyssal Heart open a short damage window that
  // damageEnemy reads while the ultimate's hits land.
  if (state.equipSpecials?.includes('foxfire-core')) {
    player.energy = clamp(player.energy + 25, 0, 100);
  }
  if (
    state.equipSpecials?.includes('crimson-crescendo')
    || state.equipSpecials?.includes('abyssal-heart')
  ) {
    player.ultBonusTimer = 3;
  }
  state.stats.ultimatesCast += 1;
  player.attack = state.char === 'yuki'
    // The pose runs the full 16-frame Nova sequence (1.76s): the slam frame
    // lands on the 0.88s touchdown instead of popping back to idle mid-cast.
    ? { time: 0, duration: YUKI_FROSTBITE.novaDuration, hitAt: 0.3, combo: 3, hit: false, kind: 'ultimate' }
    : state.char === 'zeko'
      ? { time: 0, duration: 1.05, hitAt: 0.3, combo: 3, hit: false, kind: 'ultimate' }
      : state.char === 'lumi'
        // The vortex + phoenix summon on frames 0-3, the lance rain runs 4-7 and
        // the sunburst lands on frame 8 (see CELESTIAL_SOUL_WEAVER).
        ? {
          time: 0,
          duration: CELESTIAL_SOUL_WEAVER.duration,
          hitAt: CELESTIAL_SOUL_WEAVER.burstFrame / CELESTIAL_SOUL_WEAVER.fps,
          combo: 3,
          hit: false,
          kind: 'ultimate',
        }
        : state.char === 'theo'
          // Manifest frames 0-3, descent 4-6, first heavy hit on frame 7 (see GOLEM_AWAKENING).
          ? { time: 0, duration: GOLEM_AWAKENING.duration, hitAt: GOLEM_AWAKENING.firstHitFrame / GOLEM_AWAKENING.fps, combo: 3, hit: false, kind: 'ultimate' }
        : state.char === 'vexa'
          ? { time: 0, duration: 1.1, hitAt: 0.55, combo: 3, hit: false, kind: 'ultimate' }
        : state.char === 'hana'
          ? { time: 0, duration: THOUSAND_PETAL_ECLIPSE.duration, hitAt: 0.38, combo: 3, hit: false, kind: 'ultimate' }
          : state.char === 'jorux'
            ? { time: 0, duration: SCARLET_STARFALL.duration, hitAt: 0.35, combo: 3, hit: false, kind: 'ultimate' }
          : state.char === 'asta'
            ? {
              time: 0,
              duration: SANCTUARY_OF_FIRST_BLOOM.duration,
              hitAt: SANCTUARY_OF_FIRST_BLOOM.impactTime,
              combo: 3,
              hit: false,
              kind: 'ultimate',
            }
          : state.char === 'gwyn'
            ? {
              time: 0,
              duration: LEGION_OF_ASH.duration,
              hitAt: LEGION_OF_ASH.impactTime,
              combo: 3,
              hit: false,
              kind: 'ultimate',
            }
        : { time: 0, duration: 0.78, hitAt: 0.28, combo: 3, hit: false, kind: 'ultimate' };
  if (state.char === 'gwyn') {
    player.inv = Math.max(player.inv, LEGION_OF_ASH.duration);
    addSkillEffect(state, 'legionOfAsh', player.x, player.lane, player.facing, LEGION_OF_ASH.duration, 0, true);
  }
  if (state.char === 'asta') {
    // Spawn the 16-frame Sanctuary VFX at press (t = 0) with the exact same
    // duration as player.attack so hero cast & VFX stay strictly 1:1 locked.
    player.inv = Math.max(player.inv, SANCTUARY_OF_FIRST_BLOOM.duration);
    addSkillEffect(state, 'sanctuaryBloom', player.x, player.lane, player.facing, SANCTUARY_OF_FIRST_BLOOM.duration, 0, true);
  }
  if (state.char === 'jorux') {
    // Sky Dragon Descent sequence (cast-relative): Phase 1 summon 0-0.4s,
    // Phase 2 dive 0.4-0.76s, Phase 3 slam 0.76-1.15s, Phase 4 aftermath to
    // 1.85s. Snapshot the caster/target now; i-frames cover Phases 1-3 and
    // the 16-frame VFX sequence plays from the press.
    const bounds = worldBoundsX(state);
    const dir = player.facing || 1;
    const targetX = clamp(
      player.x + dir * JORUX_TUNING.starfallAnchorAheadPx,
      bounds.min + 80,
      bounds.max - 80,
    );
    const lane = clamp(Math.round(player.lane), 0, 2);
    state.joruxUltSeq = { startX: player.x, targetX, dir, lane, pulled: false };
    player.inv = Math.max(player.inv, 1.15);
    addSkillEffect(state, 'scarletStarfall', player.x - dir * 20, lane, dir, SCARLET_STARFALL.duration, 0, false, [], 0);
  }
  if (state.char === 'lumi') {
    // The Spirit Phoenix rises over the whole board: the sheet plays from the
    // press and Lumi keeps i-frames through frame 9 (the sunburst).
    player.inv = Math.max(player.inv, CELESTIAL_SOUL_WEAVER.invulnFrames / CELESTIAL_SOUL_WEAVER.fps);
    addSkillEffect(
      state, 'celestialSoulWeaver', player.x, player.lane, player.facing,
      CELESTIAL_SOUL_WEAVER.duration, 0, false, [], 0,
    );
  }
  if (state.char === 'theo') {
    // The golem manifests ahead of Theo from the press (frames 0-3): invulnerable
    // while it forms; the frame-7 hit and frame-8/11 quake beats run in updateSkills.
    player.inv = Math.max(player.inv, GOLEM_AWAKENING.invulnDuration);
    addSkillEffect(
      state, 'golemAwakening',
      clamp(player.x + player.facing * GOLEM_AWAKENING.anchorOffset, 60, GAME_WIDTH - 60),
      player.lane, player.facing, GOLEM_AWAKENING.duration, 0, false, [], 0,
    );
  }
  if (state.char === 'yuki') {
    // Glacial Nova plays its 16-frame sequence from the press with i-frames
    // through the whole cast; the frame-8 touchdown (~0.88s) detonates in the
    // effect tick (screen-wide burst + deep freeze + camera shake).
    player.inv = Math.max(player.inv, YUKI_FROSTBITE.novaDuration);
    addSkillEffect(
      state, 'glacialNova', player.x, player.lane, player.facing,
      YUKI_FROSTBITE.novaDuration, 0, false, [], 0,
    );
  }
  state.ultCinemaTimer = 0.95;
  state.ultCinemaDuration = 0.95;
  state.ultCinemaColor = CHARACTERS[state.char].color;
  state.shake = Math.max(state.shake, 9);
  return true;
}

/**
 * In-place retain — the allocation-free form of
 * `arr = arr.filter(keep)` for the per-tick sweeps (expired effects, dead
 * enemies, expired hazards). The old form allocated a fresh array every tick
 * at 30–60Hz; on a phone that steady churn is GC pressure in the middle of a
 * boss fight. Order is preserved exactly. The predicate must not mutate the
 * array being compacted (burst()/floatText() push to OTHER state arrays —
 * particles/popups — which is the only side effect any current call site has).
 */
function retainInPlace<T>(items: T[], keep: (item: T) => boolean): T[] {
  let write = 0;
  for (let read = 0; read < items.length; read += 1) {
    const item = items[read];
    if (keep(item)) {
      items[write] = item;
      write += 1;
    }
  }
  items.length = write;
  return items;
}

/**
 * The `count` nearest accepted items by `distance`, ascending — the
 * allocation-free form of `items.filter(accept).sort(byDistance).slice(0, n)`.
 * The old chain built a full filtered copy AND ran a comparator that
 * recomputed hypot() O(n log n) times per call; several call sites run per
 * enemy per tick (decoy taunt, spirit-lattice targeting). This is a single
 * pass keeping only the tiny result list (count ≤ 5 everywhere), with the
 * same stable tie-breaking as Array.sort (earlier item wins equal distances).
 */
function nearestBy<T>(
  items: readonly T[],
  distance: (item: T) => number,
  accept: (item: T) => boolean,
  count: number,
): T[] {
  const best: T[] = [];
  const bestDist: number[] = [];
  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    if (!accept(item)) continue;
    const d = distance(item);
    let pos = 0;
    while (pos < best.length && bestDist[pos] <= d) pos += 1;
    if (pos >= count) continue;
    best.splice(pos, 0, item);
    bestDist.splice(pos, 0, d);
    if (best.length > count) {
      best.pop();
      bestDist.pop();
    }
  }
  return best;
}

/** Count of due barrage tick frames without allocating a filtered copy. */
function countFramesDue(frames: readonly number[], local: number, dt: number, fps: number): number {
  let due = 0;
  for (let i = 0; i < frames.length; i += 1) {
    if (local + dt >= frames[i] / fps) due += 1;
  }
  return due;
}

export function burst(state: GameState, x: number, y: number, color: string, count = 8, power = 90): void {
  // Emergency-degrade spawn scaling (runtime-set, mobile level ≥4): fewer
  // decorative particles to simulate, allocate and rasterize. Visual only.
  const fxScale = state.fxParticleScale ?? 1;
  const scaledCount = fxScale >= 1 ? count : Math.max(1, Math.round(count * fxScale));
  for (let i = 0; i < scaledCount; i += 1) {
    if (state.particles.length >= MAX_PARTICLES) break;
    const angle = Math.random() * Math.PI * 2;
    const speed = randomBetween(power * 0.3, power);
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 25,
      life: randomBetween(0.25, 0.55),
      max: 0.55,
      color,
      size: randomBetween(2, 5),
    });
  }
}

const MAX_POPUPS = 40;

/** Hard particle ceiling: ult/AoE spam can spawn hundreds of particles in a
 *  single frame; uncapped, draw cost spirals exactly when combat peaks. */
const MAX_PARTICLES = 280;

function classifyFloatTextTier(text: string): FloatTextTier {
  if (/crit/i.test(text)) return 'crit';
  if (/glacial nova|solar inferno|tempest fang overdrive|celestial soul weaver|phantom eclipse|colossal golem awakening|demon awakening|seismic counter!/i.test(text)) {
    return 'ultimate';
  }
  if (/ignite|chill|static|overload|chain spark|hex|thread|spirit echo|shatter|ward|eclipse howl|resonance|rooted/i.test(text)) {
    return 'elemental';
  }
  return 'normal';
}

function floatText(state: GameState, x: number, y: number, text: string, color: string): void {
  const tier = classifyFloatTextTier(text);
  const maxLife = tier === 'ultimate' ? 1.15 : tier === 'crit' ? 0.9 : tier === 'elemental' ? 0.85 : 0.72;
  const vy = tier === 'ultimate' ? 18 : tier === 'crit' ? 38 : tier === 'elemental' ? 24 : 30;

  // Stagger overlapping spawns created near the same spot on the same frame
  let sx = x;
  let sy = y;
  let overlapCount = 0;
  for (let i = 0; i < state.texts.length; i += 1) {
    const existing = state.texts[i];
    const existingMax = existing.maxLife ?? 0.7;
    if (existing.life > existingMax - 0.16 && Math.abs(existing.x - sx) < 42 && Math.abs(existing.y - sy) < 22) {
      overlapCount += 1;
    }
  }
  if (overlapCount > 0) {
    const dir = overlapCount % 2 === 1 ? 1 : -1;
    const step = Math.ceil(overlapCount / 2);
    sx += dir * Math.min(48, 16 * step);
    sy -= Math.min(42, 12 * overlapCount);
  }

  const vx = tier === 'crit' ? (overlapCount % 2 === 0 ? 10 : -10) : 0;
  const jitter = tier === 'crit' ? (overlapCount % 2 === 0 ? 3.5 : -3.5) : 0;

  // Reuse oldest slot when pool cap is reached instead of unbounded growth
  if (state.texts.length >= MAX_POPUPS) {
    let oldestIdx = 0;
    let oldestLife = state.texts[0].life;
    for (let i = 1; i < state.texts.length; i += 1) {
      if (state.texts[i].life < oldestLife) {
        oldestLife = state.texts[i].life;
        oldestIdx = i;
      }
    }
    const slot = state.texts[oldestIdx];
    slot.x = sx;
    slot.y = sy;
    slot.text = text;
    slot.color = color;
    slot.life = maxLife;
    slot.maxLife = maxLife;
    slot.tier = tier;
    slot.vx = vx;
    slot.vy = vy;
    slot.jitter = jitter;
    return;
  }

  state.texts.push({ x: sx, y: sy, text, color, life: maxLife, maxLife, tier, vx, vy, jitter });
}

/** Central Shadow Art gain: applies the hero's ult-economy band multiplier
 *  (ULT_ENERGY_GAIN_MULT) so charge times band by ult worth instead of one
 *  flat rate. Returns the scaled amount actually granted. */
function addEnergy(state: GameState, amount: number): number {
  if (amount <= 0) return 0;
  const spiritMult =
    1 +
    statBonusPct('energy', state.statAllocation?.energy ?? 0) +
    (state.equipBonuses?.energyPct ?? 0) +
    (state.skillTreeBonuses?.energyGainPct ?? 0);
  const stillWaterMult = state.equipSpecials?.includes('still-water') ? 1.15 : 1;
  const scaled = amount * (ULT_ENERGY_GAIN_MULT[state.char] ?? 1) * spiritMult * stillWaterMult;
  state.player.energy = clamp(state.player.energy + scaled, 0, 100);
  state.stats.shadowArtCharge += scaled;
  return scaled;
}

function gainXp(state: GameState, amount: number): number {
  const player = state.player;
  if (player.level >= HERO_LEVEL_CAP) {
    player.xp = 0;
    return 0;
  }
  const scaledAmount = applyAltCatchUpXp(amount, player.level, state.maxRosterLevel ?? 1);
  player.xp += scaledAmount;
  while (player.level < HERO_LEVEL_CAP && player.xp >= player.nextXp) {
    player.xp -= player.nextXp;
    player.level += 1;
    player.nextXp = heroXpForNextLevel(player.level);
    player.maxHp += 4;
    player.hp = Math.min(player.maxHp, player.hp + 22);
    // Modest +25 head start: levelling should never enable ult spam.
    player.energy = clamp(player.energy + 25, 0, 100);
    state.stats.shadowArtCharge += 25;
    state.banner = player.level >= HERO_LEVEL_CAP ? `Level ${player.level} · MAX` : `Level ${player.level}`;
    state.bannerSub = state.char === 'yuki' ? 'Vitality restored · Shadow Art +25' : 'Vitality restored · ultimate +25 energy';
    state.bannerTime = 1.5;
    burst(state, player.x, groundY(player.lane) - 55, '#f6d58a', 20, 165);
    state.levelUpFx = {
      level: player.level,
      timer: 0,
      duration: 1.66,
      isMax: player.level >= HERO_LEVEL_CAP,
    };
  }
  if (player.level >= HERO_LEVEL_CAP) {
    player.xp = 0;
  }
  return scaledAmount;
}

const MAX_MINION_VFX_BURSTS = 24;

function pushMinionVfx(
  state: GameState,
  enemy: EnemyStateData,
  row: 0 | 1 | 2 | 3,
  duration: number,
): void {
  if (!enemy.minionId) return;
  const cfg = MINION_CONFIGS[enemy.minionId];
  if (!state.minionVfxBursts) state.minionVfxBursts = [];
  if (state.minionVfxBursts.length >= MAX_MINION_VFX_BURSTS) {
    state.minionVfxBursts.shift();
  }
  state.minionVfxBursts.push({
    minionId: enemy.minionId,
    x: enemy.x,
    lane: enemy.lane,
    facing: state.player.x < enemy.x ? -1 : 1,
    row,
    time: 0,
    duration,
    size: cfg.size * 0.92,
  });
}

/** Which mid-run gear-drop class a slain monster rolls on (null = no roll).
 *  Stage bosses are excluded: the guaranteed stage-clear roll covers them. */
function killGearClass(enemy: EnemyStateData): KillGearClass | null {
  if (enemy.heroId) return null;
  if (enemy.calamityEcho) return 'echo';
  if (enemy.kind === 'boss') return null;
  if (enemy.kind === 'armored') return 'armored';
  if (enemy.kind === 'reaper' || enemy.kind === 'inferno') return 'tough';
  if (enemy.minionId) return 'minion';
  return 'regular';
}

/** Roll a banked gear drop for a slain monster (see equipment.ts rates).
 *  Collected loot is kept even if the run is lost; Training Dojo and the
 *  Arena duel are progression-free sandboxes and never roll. */
function rollMonsterGearDrop(state: GameState, enemy: EnemyStateData): void {
  if (state.mode === 'training' || state.mode === 'arena') return;
  const cls = killGearClass(enemy);
  if (!cls) return;
  state.gearDrops ??= [];
  if (state.gearDrops.length >= MAX_KILL_GEAR_DROPS_PER_RUN) return;
  const drop = rollKillGearDrop(stageForState(state), state.difficulty ?? 'normal', cls);
  if (!drop) return;
  state.gearDrops.push(drop);
  const color = EQUIP_RARITY_META[drop.rarity].color;
  burst(state, enemy.x, groundY(enemy.lane) - 70, color, cls === 'echo' ? 22 : 14, 170);
  floatText(state, enemy.x, groundY(enemy.lane) - 115, `GEAR: ${drop.name}`, color);
}

export function killEnemy(state: GameState, enemy: EnemyStateData): void {
  if (enemy.dead) return;
  enemy.dead = true;
  // Kurokage's Calamity Echoes dissolve in an elemental burst — no boss death
  // scene, no bossDefeated flag (they are minions, not the stage boss).
  if (enemy.calamityEcho) {
    const color = enemy.echoColor ?? '#fbbf24';
    burst(state, enemy.x, groundY(enemy.lane) - 50, color, 28, 220);
    state.shake = Math.max(state.shake, 8);
    floatText(state, enemy.x, groundY(enemy.lane) - 90, 'ECHO SEALRED', color);
    rollMonsterGearDrop(state, enemy);
    return;
  }
  // Dojo / Arena duel decided: dropping the summoned hero wins the bout (KO beat).
  if (enemy.heroId && (state.mode === 'training' || state.mode === 'arena') && !state.dojoDuelResult) {
    state.dojoDuelResult = 'win';
    finalizeDojoDuelStats(state);
    state.hitStop = Math.max(state.hitStop, 0.18);
    state.shake = Math.max(state.shake, 12);
  }
  if (enemy.kind === 'boss') {
    state.bossHazards = [];
    state.bossDefeated = true;
    const bossId = enemy.bossId ?? 'overlord';
    const size = bossId === 'samurai' ? SAMURAI_BOSS_SIZE
      : bossId === 'inferno' ? ASURA_BOSS_SIZE
      : bossId === 'dragononi' ? DRAGON_ONI_BOSS_SIZE
      : bossId === 'demongod' ? DEMON_GOD_BOSS_SIZE
      : bossId === 'kitsune' ? KITSUNE_BOSS_SIZE
      : bossId === 'arachnid' ? ARACHNID_BOSS_SIZE
      : bossId === 'kurokage' ? KUROKAGE_BOSS_SIZE
      : ENEMIES.boss.size;
    const rawFacing = enemy.bossAttack?.facing ?? (state.player.x < enemy.x ? -1 : 1);
    const facing: 1 | -1 = rawFacing < 0 ? -1 : 1;
    const deathSpec = BOSS_DEATH_SPRITES[bossId];
    // One source of truth for how a boss is named in its death scene (`config`).
    const bossNames = BOSS_NAMES;
    // Close his fight record before the death scene starts: the clock stops on the
    // blow that landed, not on the banner that follows it.
    const fightRecord = syncBossFightRecord(state, enemy);
    if (fightRecord) {
      fightRecord.seconds = Math.max(0, state.stats.clearTime - fightRecord.startedAt);
      fightRecord.playerLevel = state.player.level;
      fightRecord.slain = true;
      fightRecord.damageDealt = Math.min(fightRecord.damageDealt, fightRecord.maxHp);
    }
    // Freeze the player safely and sweep away stray minions so the boss death
    // scene plays cleanly without unfair hits or clutter.
    state.player.inv = Math.max(state.player.inv, BOSS_DEATH_DURATION + 0.6);
    state.player.webSnareTimer = 0;
    for (const other of state.enemies) {
      if (other !== enemy && !other.dead) {
        other.dead = true;
        if (other.minionId) pushMinionVfx(state, other, MINION_CONFIGS[other.minionId].defeatVfxRow, 0.48);
        burst(state, other.x, groundY(other.lane) - 36, deathSpec.primaryColor, 6, 85);
      }
    }
    state.bossDeath = {
      bossId,
      name: bossNames[bossId],
      x: enemy.x,
      lane: enemy.lane,
      facing,
      size,
      timer: 0,
      duration: BOSS_DEATH_DURATION,
      phase: 'impact',
      fallTriggered: false,
      shatterTriggered: false,
    };
    state.shake = Math.max(state.shake, 26);
    state.hitStop = Math.max(state.hitStop, 0.26);
    burst(state, enemy.x, groundY(enemy.lane) - size * 0.45, deathSpec.primaryColor, 26, 210);
    burst(state, enemy.x, groundY(enemy.lane) - size * 0.45, deathSpec.secondaryColor, 18, 170);
  } else if (enemy.minionId) {
    pushMinionVfx(state, enemy, MINION_CONFIGS[enemy.minionId].defeatVfxRow, 0.48);
  }
  if (state.hardWaveMode && !state.bossSpawned && enemy.kind !== 'boss') {
    state.stageWaveKilled = (state.stageWaveKilled ?? 0) + 1;
  }
  if (state.mode === 'lanternDefense' && state.lanternHp !== undefined && state.lanternMaxHp) {
    state.lanternHp = Math.min(state.lanternMaxHp, state.lanternHp + 5);
  }
  state.kills += 1;
  if (enemy.kind === 'boss') state.stats.bossesSlain += 1;
  else state.stats.demonsSlain += 1;
  // Survival pays along the same curve it makes you fight on (see
  // stageRewardScale). Without this, entering at a later arena — or simply
  // surviving to wave 12 — was the same payout for much heavier demons.
  const rewardScale = stageRewardScale(state.mode, stageForState(state), state.difficulty);
  const scoreGain = Math.round(enemy.score * rewardScale);
  // Abyss grants 0 XP (future rewards reserved for talent points, items, or hero unlocks).
  const xpGain = state.mode === 'abyss' ? 0 : Math.round(enemy.xp * rewardScale);
  state.score += scoreGain;
  burst(state, enemy.x, groundY(enemy.lane) - 45, enemy.kind === 'boss' ? '#f6d58a' : '#c4b5fd', enemy.kind === 'boss' ? 28 : 13, enemy.kind === 'boss' ? 180 : 110);
  floatText(state, enemy.x, groundY(enemy.lane) - 75, `+${scoreGain}`, '#f6d58a');
  if (xpGain > 0) {
    const actualXp = gainXp(state, xpGain);
    if (actualXp > 0) {
      state.stats.expGained += actualXp;
      floatText(state, enemy.x + 10, groundY(enemy.lane) - 96, `+${actualXp} EXP`, '#7dd3fc');
    }
  }
  spawnEnemyCoins(state, enemy);
  rollMonsterGearDrop(state, enemy);
}

/**
 * The fight log: one record per lord, opened when he walks in and closed when he
 * falls (or when the hunter does).
 *
 * Hero clones (Dojo PvP) and calamity echoes are bosses by `kind` but not lords by
 * role — a clone duel is a mirror match and an echo is a repeat of a fight already
 * in the log — so neither opens a record. Everything that reaches this function is
 * a lord the hunter actually faced.
 */
function openBossFightRecord(state: GameState, enemy: EnemyStateData): void {
  if (enemy.kind !== 'boss' || enemy.heroId || enemy.calamityEcho) return;
  if (state.stats.bossLog.some((record) => record.enemyId === enemy.id)) return;
  const bossId = enemy.bossId ?? bossForStage(stageForState(state));
  state.stats.bossLog.push({
    enemyId: enemy.id,
    bossId,
    name: BOSS_NAMES[bossId],
    stage: stageForState(state),
    maxHp: enemy.maxHp,
    damageDealt: 0,
    startedAt: state.stats.clearTime,
    seconds: 0,
    phaseReached: 1,
    totalPhases: bossPhaseCount(bossId),
    playerLevel: state.player.level,
    slain: false,
  });
}

/** The open or closed fight record for this lord, if he is a lord we log. */
export function bossFightRecordFor(state: GameState, enemy: EnemyStateData): BossFightRecord | undefined {
  for (let index = state.stats.bossLog.length - 1; index >= 0; index -= 1) {
    if (state.stats.bossLog[index].enemyId === enemy.id) return state.stats.bossLog[index];
  }
  return undefined;
}

/** Highest phase he has shown so far (the sovereign's Awakened Form counts). */
export function bossPhaseReached(enemy: EnemyStateData): number {
  if (isKurokageBoss(enemy)) return kurokagePhase(enemy);
  return enemy.bossPhase ?? 1;
}

/**
 * Refresh the open record from the live enemy: wave scaling trims `maxHp` after the
 * spawn (see `spawnAbyssWave`), so the pool is read from the lord rather than
 * captured once at the door.
 */
function syncBossFightRecord(state: GameState, enemy: EnemyStateData): BossFightRecord | undefined {
  const record = bossFightRecordFor(state, enemy);
  if (!record) return undefined;
  record.maxHp = enemy.maxHp;
  record.phaseReached = Math.max(record.phaseReached, bossPhaseReached(enemy));
  return record;
}

/** Seconds the hunter has been fighting this lord (live, for the fight HUD). */
export function bossFightSeconds(state: GameState, enemy: EnemyStateData): number {
  const record = bossFightRecordFor(state, enemy);
  if (!record) return 0;
  return Math.max(0, state.stats.clearTime - record.startedAt);
}

/**
 * Half-width (px) of an enemy's hittable body.
 *
 * Every lord is drawn from one square sheet cell scaled to 310–400px, so his body
 * on screen is hundreds of pixels wide while his `x` is a single point. Melee hit
 * tests measured from that point alone left a dead zone *inside* a big lord: the
 * hunter stood in Kurokage's cloak and hit nothing. Widening melee reach by this
 * half-width makes the blade connect wherever the sprites overlap.
 *
 * Hero clones (dojo PvP) are hunter-sized and are drawn from the hero sheets, so
 * they keep the point-style body; minions and demons have no boss sheet at all.
 */
export function enemyHurtboxHalfWidth(enemy: EnemyStateData): number {
  if (enemy.kind !== 'boss' || enemy.heroId) return 0;
  return bossHurtboxHalfWidth(enemy.bossId, enemy.renderScale ?? 1);
}

/**
 * Distance from a point (a skill origin, a projectile, the hunter) to the nearest
 * edge of a target's drawn body, in the px units the skill radii already use.
 *
 * Skill hit tests measure to `enemy.x`, which is his centre — so every radius that
 * was fine against a demon is short by half a lord's body against a 400px one, and
 * a skill could pass visibly through the outer third of his cloak. Subtracting the
 * body half-width here is what makes skills agree with basics about where he is.
 * The lane axis uses the arena's 85px-per-lane scale.
 */
export function bodyGapFrom(enemy: EnemyStateData, x: number, lane?: number, laneScale = 85): number {
  const edge = Math.max(0, Math.abs(enemy.x - x) - enemyHurtboxHalfWidth(enemy));
  if (lane === undefined) return edge;
  return Math.hypot(edge, (enemy.lane - lane) * laneScale);
}

export function damageEnemy(
  state: GameState,
  enemy: EnemyStateData,
  amount: number,
  direction = 1,
  gainEnergy = true,
  knockback = 9,
  isShatterBurst = false,
): void {
  if (enemy.dead || isArachnidSubmerged(enemy)) return;
  if (state.dojoDuelResult) return; // duel decided: skills play out visually only
  // Kurokage S5 Sovereign's Decree (Phase 3 only): the counter barrier reflects
  // the player's landed damage back at them as a Sovereign's Counter Lance
  // instead of taking it. Negates the hit and answers with a reflected burst.
  // In Phases 1–2 the barrier is a plain defense — it blocks but does not reflect.
  if (isKurokageBoss(enemy) && enemy.decreeActive && kurokagePhase(enemy) === 3 && amount > 0) {
    // P3 Sovereign's Counter Lance: a high-velocity piercing spear fired back
    // at the hunter along the hit's inbound direction.
    burst(state, enemy.x, groundY(enemy.lane) - 70, '#fbbf24', 18, 220);
    const lanceFacing = state.player.x < enemy.x ? -1 : 1;
    state.enemyProjectiles = state.enemyProjectiles ?? [];
    state.enemyProjectiles.push({
      id: state.nextEnemyId,
      x: enemy.x + lanceFacing * 30,
      lane: enemy.lane,
      vx: lanceFacing * 560,
      damage: Math.round(amount * 0.6),
      radius: 14,
      color: '#fbbf24',
      coreColor: '#fef3c7',
      style: 'counterLance',
      life: 2.0,
      maxLife: 2.0,
      minionId: 'ashigaruBrute',
    });
    floatText(state, enemy.x, groundY(enemy.lane) - 150, 'COUNTER LANCE!', '#fbbf24');
    state.shake = Math.max(state.shake, 10);
    return;
  }
  // PvP v3 clone defenses: Theo's Seismic Counter brace negates the next hit
  // and answers with a slam; his Earth-Spirit Aegis drinks damage like the
  // player's own shield pool.
  if (enemy.heroId && amount > 0) {
    if ((enemy.cloneGuardTimer ?? 0) > 0) {
      enemy.cloneGuardTimer = 0;
      retainInPlace(state.effects, (effect) => !(effect.kind === 'seismicCounter' && effect.hostile && effect.hostileOwnerId === enemy.id && (effect.damage ?? 0) === 0));
      const counterFacing = Math.sign(state.player.x - enemy.x) || 1;
      addSkillEffect(
        state, 'seismicCounter',
        enemy.x + counterFacing * SEISMIC_COUNTER.slamOriginOffset, enemy.lane, counterFacing,
        SEISMIC_COUNTER.slamDuration, 0, false, [], THEO_SKILLS.seismicCounter.damage, undefined, undefined, true, enemy.id,
      );
      burst(state, enemy.x + counterFacing * 120, groundY(enemy.lane) - 40, '#34d399', 26, 220);
      floatText(state, enemy.x, groundY(enemy.lane) - 165, 'SEISMIC COUNTER!', '#6ee7b7');
      state.shake = Math.max(state.shake, 10);
      return;
    }
    if ((enemy.cloneShield ?? 0) > 0) {
      const absorbed = Math.min(enemy.cloneShield!, amount);
      enemy.cloneShield = enemy.cloneShield! - absorbed;
      burst(state, enemy.x, groundY(enemy.lane) - 60, '#34d399', 8, 130);
      if (enemy.cloneShield <= 0) {
        enemy.cloneShield = 0;
        enemy.cloneShieldTimer = 0;
        floatText(state, enemy.x, groundY(enemy.lane) - 140, 'Aegis cracked!', '#6ee7b7');
      }
      if (absorbed >= amount) return;
      amount -= absorbed;
    }
  }
  state.stats.damageDealt += amount;
  state.stats.comboChain = (state.stats.comboChain ?? 0) + 1;
  state.stats.comboTimer = COMBO_WINDOW_SECONDS;
  if (state.stats.comboChain > state.stats.maxCombo) state.stats.maxCombo = state.stats.comboChain;
  // Spirit Thread no longer amplifies damage: it drags movement and primes the
  // Spirit Lattice shatter / Celestial Soul Weaver sunburst instead.
  const tree = state.skillTreeBonuses;
  const equip = state.equipBonuses;
  const lvlAtkMult = state.mode === 'arena' ? 1 : heroLevelBonuses(state.player.level).atkMult;
  let finalAmount =
    amount *
    lvlAtkMult *
    (1 +
      statBonusPct('attack', state.statAllocation?.attack ?? 0) +
      (equip?.atkPct ?? 0) +
      (tree?.atkPct ?? 0));
  if (tree && amount > 0) {
    const isCond = (enemy.slow ?? 0) > 0 || (enemy.stun ?? 0) > 0 || (enemy.maxHp > 0 && enemy.hp / enemy.maxHp < 0.35);
    if (tree.conditionalDmgPct > 0 && isCond) finalAmount *= 1 + tree.conditionalDmgPct;
    if (tree.bossDmgPct > 0 && enemy.kind === 'boss') finalAmount *= 1 + tree.bossDmgPct;
    if (tree.ultDmgPct > 0 && state.player.attack?.kind === 'ultimate') finalAmount *= 1 + tree.ultDmgPct;
  }
  // Vexa's Hex brand: hexed demons take amplified damage while it burns.
  if ((enemy.hexTimer ?? 0) > 0 && amount > 0) {
    finalAmount *= VEXA_HEX.damageTakenMultiplier;
  }
  // Crit chance: Vexa inherits Grimm's Nightstalker's Guile + Eclipse Howl,
  // Yuki carries her own high crit rate, and Precision stat allocation
  // grants crit chance (1.5×) to every hero.
  let crit = false;
  const allocCrit = statBonusPct('crit', state.statAllocation?.crit ?? 0) + (equip?.critChance ?? 0) + (tree?.critChance ?? 0);
  const petCrit = (() => {
    const pet = state.pet;
    if (!pet) return 0;
    const petCfg = PET_CONFIGS[pet.id as PetId];
    if (!petCfg) return 0;
    const mult = petStatMultiplierForRank(pet.rank ?? 1);
    const sig = signatureBondFor(pet.id as PetId, state.char);
    return (petCfg.passive.critChance ?? 0) * mult + (sig?.bonusCritChance ?? 0);
  })();
  const baseCrit = state.char === 'vexa' ? VEXA_HEX.critChance
    : state.char === 'yuki' ? YUKI_FROSTBITE.critChance : 0;
  const totalCrit = baseCrit + allocCrit + petCrit;
  if (totalCrit > 0 && amount > 0 && Math.random() < totalCrit) {
    const critMultiplier = state.char === 'vexa'
      ? VEXA_HEX.critMultiplier + (state.player.critBonusTimer > 0 ? ECLIPSE_HOWL.critDamageBonusPct : 0)
      : state.char === 'yuki'
        ? YUKI_FROSTBITE.critMultiplier + (enemy.freeze > 0 ? YUKI_FROSTBITE.shatterCritBonus : 0)
        : 1.5;
    finalAmount *= critMultiplier;
    crit = true;
  }
  // Special equipment combat passives
  const specials = state.equipSpecials;
  if (specials && specials.length > 0 && amount > 0) {
    if (specials.includes('frostbite') && ((enemy.slow ?? 0) > 0 || (enemy.stun ?? 0) > 0)) {
      finalAmount *= 1.12;
    }
    if (specials.includes('executioner') && enemy.maxHp > 0 && enemy.hp / enemy.maxHp < 0.35) {
      finalAmount *= 1.2;
    }
    if (specials.includes('sovereign-tithe') && enemy.kind === 'boss') {
      finalAmount *= 1.1;
    }
    if (specials.includes('cinder-brand') && enemy.kind === 'boss') {
      finalAmount *= 1.12;
    }
    if (
      specials.includes('tempest-heart')
      && state.player.maxHp > 0
      && state.player.hp / state.player.maxHp > 0.5
    ) {
      finalAmount *= 1.15;
    }
    if (specials.includes('phantom-fang') && enemy.maxHp > 0 && enemy.hp / enemy.maxHp > 0.5) {
      finalAmount *= 1.15;
    }
    if (specials.includes('gale-edge') && (state.player.dashSurgeTimer ?? 0) > 0) {
      finalAmount *= 1.12;
    }
    if ((state.player.ultBonusTimer ?? 0) > 0) {
      if (specials.includes('crimson-crescendo')) finalAmount *= 1.16;
      if (specials.includes('abyssal-heart')) finalAmount *= 1.2;
    }
    // Crit-heal passives (Siphon Bell / Blood Moon): one shared internal
    // cooldown on the player, so the two charms can never chain-heal.
    if (crit && (state.player.critHealCd ?? 0) <= 0) {
      const healPct = specials.includes('siphon-bell') ? 0.02
        : specials.includes('blood-moon') ? 0.01
          : 0;
      if (healPct > 0) {
        const healed = Math.round(state.player.maxHp * healPct);
        state.player.hp = Math.min(state.player.maxHp, state.player.hp + healed);
        state.player.critHealCd = 2;
        floatText(state, state.player.x, groundY(state.player.lane) - 150, `+${healed}`, '#6ee7b7');
      }
    }
  }
  // Pebble's Earth Mark: the bonded hero's next landed hit bites deeper, then it is spent.
  const markCfg = state.pet ? PET_CONFIGS[state.pet.id as PetId] : undefined;
  if (markCfg && (enemy.earthMark ?? 0) > 0 && amount > 0) {
    finalAmount *= 1 + markCfg.assist.debuffBonusDamagePct;
    enemy.earthMark = 0;
  }
  // Asura's Titan's Shatter: the top two arms guard his front during the geyser casts.
  if (isAsuraBoss(enemy) && enemy.bossAttack?.kind === 'titansShatter') {
    const inFront = Math.sign(state.player.x - enemy.x) === enemy.bossAttack.facing;
    if (inFront) {
      finalAmount *= 0.35;
      floatText(state, enemy.x, groundY(enemy.lane) - 155, 'Guarded!', '#fb923c');
    }
  }
  // Kurokage's Awakened Form: the ō-yoroi hardens as the seventh seal breaks, so a
  // tenth of every hit is shrugged off. The exhausted kneel after Calamity
  // Convergence is exempt — that 1.2s is the only window the phase hands out, and
  // taxing it would undercut the one thing the fight asks the hunter to learn.
  if (isKurokageBoss(enemy) && kurokagePhase(enemy) === 3 && (enemy.exhaustTimer ?? 0) <= 0) {
    finalAmount *= KUROKAGE_PHASE_THREE_DAMAGE_TAKEN;
  }
  if (state.mode === 'arena' && enemy.heroId && amount > 0) {
    finalAmount *= arenaComboMultiplier(state.arenaComboHits ?? 0);
    state.arenaComboHits = (state.arenaComboHits ?? 0) + 1;
    state.arenaComboTimer = 1.6;
  }
  // Weaken debuff from Hexed elite minions (-15% outgoing damage).
  if ((state.player.weakenTimer ?? 0) > 0 && amount > 0) {
    finalAmount *= 0.85;
  }
  const duelHpBefore = enemy.hp;
  const wasFrozen = enemy.freeze > 0;
  enemy.hp -= finalAmount;
  if (enemy.heroId && state.dojoDuelDealt !== undefined && !state.dojoDuelResult) {
    state.dojoDuelDealt += Math.min(finalAmount, Math.max(0, duelHpBefore));
  }
  // Fight-log attribution: only health actually removed counts, so the killing
  // blow's overkill never inflates the lord's recorded damage.
  const fightLog = bossFightRecordFor(state, enemy);
  if (fightLog) {
    fightLog.damageDealt += Math.min(Math.max(0, finalAmount), Math.max(0, duelHpBefore));
  }
  enemy.flash = 0.13;
  // Knockback. Bosses are drawn huge and their `x` is their centre, so an
  // unclamped shove walked a 400px lord into the wall and left him a few pixels
  // outside the hunter's reach — unhittable while standing on top of him. Bosses
  // are clamped to the same wall band the hunter is (`BOSS_WALL_PAD`), and the
  // sovereign shrugs off 80% of it, with full super-armour while casting in his
  // Awakened Form: a katana does not reposition the Supreme Demon Commander.
  let push = knockback;
  if (enemy.kind === 'boss') {
    if (isKurokageBoss(enemy)) {
      const superArmor = kurokagePhase(enemy) === 3 && Boolean(enemy.bossAttack);
      push = superArmor ? 0 : knockback * (1 - KUROKAGE_KNOCKBACK_RESIST);
    }
    enemy.x = clamp(enemy.x + direction * push, BOSS_WALL_PAD, GAME_WIDTH - BOSS_WALL_PAD);
  } else {
    const elitePush = enemy.eliteAffix === 'bulwark' ? 0.4 : 1;
    enemy.x += direction * push * elitePush;
  }
  if (gainEnergy) addEnergy(state, 9);
  burst(state, enemy.x, groundY(enemy.lane) - 42, CHARACTERS[state.char].color, 7, 95);
  floatText(state, enemy.x, groundY(enemy.lane) - 65, crit ? `-${Math.round(finalAmount)} CRIT` : `-${Math.round(finalAmount)}`, crit ? '#e9d5ff' : '#ffffff');
  state.hitStop = Math.max(state.hitStop, 0.025);
  // Yuki's Shatter passive: any strike landing on a frozen demon detonates
  // an Ice Burst around it (never chains off its own burst splash).
  if (state.char === 'yuki' && !isShatterBurst && wasFrozen && amount > 0) {
    state.frostShatterSeq = (state.frostShatterSeq ?? 0) + 1;
    // Visual-only: remember where the burst happened so the Frostbite mark
    // sheet can play its 4-frame shatter row there (YUKI_FROSTBITE_MARK_ATLAS).
    const shatterBursts = state.frostShatterBursts ?? (state.frostShatterBursts = []);
    shatterBursts.push({ x: enemy.x, lane: enemy.lane, at: state.elapsed });
    if (shatterBursts.length > 8) shatterBursts.splice(0, shatterBursts.length - 8);
    burst(state, enemy.x, groundY(enemy.lane) - 55, '#cffafe', 16, 200);
    floatText(state, enemy.x, groundY(enemy.lane) - 140, 'SHATTER!', '#a5f3fc');
    state.enemies.forEach((other) => {
      if (other === enemy || other.dead) return;
      if (Math.abs(other.x - enemy.x) < YUKI_FROSTBITE.shatterBurstRadius
        && Math.abs(other.lane - enemy.lane) < 0.62) {
        damageEnemy(state, other, YUKI_FROSTBITE.shatterBurstDamage, Math.sign(other.x - enemy.x) || 1, false, 4, true);
      }
    });
  }
  if (enemy.hp <= 0) killEnemy(state, enemy);
  else {
    checkSamuraiPhase(state, enemy); checkAsuraPhase(state, enemy); checkDragonOniPhase(state, enemy); checkDemonGodPhase(state, enemy); checkKitsunePhase(state, enemy); checkArachnidPhase(state, enemy); checkKurokagePhase(state, enemy);
    syncBossFightRecord(state, enemy);
  }
}

function applyIgnite(enemy: EnemyStateData, duration: number, stacks = 1, addStack = false): void {
  const wasBurning = enemy.burn > 0;
  const currentStacks = enemy.igniteStacks ?? 0;
  enemy.burn = Math.max(enemy.burn, duration);
  enemy.burnTick = Math.min(enemy.burnTick, 0.5);
  if (addStack && wasBurning) enemy.igniteStacks = Math.min(3, Math.max(1, currentStacks) + 1);
  else enemy.igniteStacks = Math.max(currentStacks, stacks);
}

/** Current Ignite stacks on a demon (0 once the burn has expired). */
export function igniteStacksOf(enemy: EnemyStateData): number {
  return enemy.burn > 0 ? Math.min(3, Math.max(0, enemy.igniteStacks ?? 0)) : 0;
}

/**
 * Visual-only: note where an Ignite brand detonated so Ren's mark sheet can
 * play its Inferno Pop row there (REN_IGNITE_MARK_ATLAS). `lock` marks a
 * max-stack brand, which chains the Finisher Lock row in front of the pop.
 */
function noteIgnitePop(state: GameState, enemy: EnemyStateData, lock: boolean): void {
  const bursts = state.ignitePopBursts ?? (state.ignitePopBursts = []);
  bursts.push({ x: enemy.x, lane: enemy.lane, at: state.elapsed, lock, size: enemyRenderSize(enemy) * (enemy.renderScale ?? 1) });
  if (bursts.length > 8) bursts.splice(0, bursts.length - 8);
}

export function hasSpiritThread(enemy: EnemyStateData): boolean {
  return (enemy.threadTimer ?? 0) > 0 && (enemy.threadStacks ?? 0) > 0;
}

/** Current Spirit Thread stacks on a demon (0 when the thread has unravelled). */
export function spiritThreadStacks(enemy: EnemyStateData): number {
  return (enemy.threadTimer ?? 0) > 0 ? Math.min(SPIRIT_THREAD.maxStacks, enemy.threadStacks ?? 0) : 0;
}

/** Plant or refresh Lumi's Spirit Thread on a demon. */
export function hasHex(enemy: EnemyStateData): boolean {
  return (enemy.hexTimer ?? 0) > 0;
}

/**
 * Brand or refresh Hex. Every application adds a stack (capped at maxStacks)
 * and restarts the 4s brand; Phantom Eclipse spends those stacks as bonus
 * damage. Returns the stack count after the application.
 */
export function applyHex(state: GameState, enemy: EnemyStateData, duration: number = VEXA_HEX.duration): number {
  void state;
  if (enemy.dead) return enemy.hexStacks ?? 0;
  // A fresh brand (or one whose stacks were just spent) starts at 1; refresh
  // adds a stack up to the cap.
  const current = (enemy.hexTimer ?? 0) > 0 ? (enemy.hexStacks ?? 0) : 0;
  enemy.hexTimer = duration;
  enemy.hexStacks = Math.min(VEXA_HEX.maxStacks, current + 1);
  return enemy.hexStacks;
}

/** Spend Hex stacks (Phantom Eclipse / Eclipse Howl detonations). Returns the stacks consumed. */
export function consumeHexStacks(state: GameState, enemy: EnemyStateData): number {
  const stacks = enemy.hexStacks ?? (hasHex(enemy) ? 1 : 0);
  enemy.hexStacks = 0;
  if (stacks > 0) spawnHexBurst(state, enemy.x, enemy.lane, stacks);
  return stacks;
}

/** Current Chilled stacks on a demon (0 once the chill has expired). */
export function chillStacksOf(enemy: EnemyStateData): number {
  return (enemy.chillTimer ?? 0) > 0 ? Math.min(YUKI_FROSTBITE.maxStacks, enemy.chillStacks ?? 0) : 0;
}

/** Movement/attack-speed multiplier from Chilled stacks (1 = unaffected). */
export function chillSpeedMultiplier(enemy: EnemyStateData): number {
  return 1 - YUKI_FROSTBITE.slowPerStack * chillStacksOf(enemy);
}

/**
 * Apply Yuki's Chilled stacks (capped at 5, refreshing the 6s expiry).
 * Reaching the cap freezes the demon solid for 1.5s and spends the stacks.
 */
export function applyChill(state: GameState, enemy: EnemyStateData, stacks = 1): void {
  if (enemy.dead) return;
  const current = chillStacksOf(enemy);
  enemy.chillStacks = Math.min(YUKI_FROSTBITE.maxStacks, current + stacks);
  enemy.chillTimer = YUKI_FROSTBITE.chillDuration;
  if (enemy.chillStacks >= YUKI_FROSTBITE.maxStacks) {
    enemy.chillStacks = 0;
    enemy.chillTimer = 0;
    enemy.freeze = Math.max(enemy.freeze, YUKI_FROSTBITE.freezeDuration);
    state.frostFreezeSeq = (state.frostFreezeSeq ?? 0) + 1;
    burst(state, enemy.x, groundY(enemy.lane) - 60, '#a5f3fc', 14, 150);
    floatText(state, enemy.x, groundY(enemy.lane) - 125, 'FROZEN!', '#a5f3fc');
  }
}

/**
 * Weave or refresh Spirit Thread: each application adds `stacks` (default 1) up
 * to the four-stack cap and restarts the 5s timer. Every stack drags movement
 * 5% and primes the lattice shatter / weaver sunburst detonations.
 */
export function applySpiritThread(state: GameState, enemy: EnemyStateData, stacks = 1): void {
  if (state.char !== 'lumi' || enemy.dead) return;
  const current = (enemy.threadTimer ?? 0) > 0 ? (enemy.threadStacks ?? 0) : 0;
  enemy.threadTimer = SPIRIT_THREAD.duration;
  enemy.threadStacks = Math.min(SPIRIT_THREAD.maxStacks, current + stacks);
}

/** Spend a demon's Spirit Threads (lattice shatter / sunburst). Returns the stacks consumed. */
export function consumeSpiritThreads(enemy: EnemyStateData, state?: GameState): number {
  const stacks = spiritThreadStacks(enemy);
  enemy.threadStacks = 0;
  enemy.threadTimer = 0;
  if (stacks > 0 && state) {
    spawnSpiritFlowerBurst(state, enemy.x, enemy.lane, stacks);
  }
  return stacks;
}

export const STATIC_CAP = 5;
/** A stack has to survive a whole combo: build five, then land a heavy. At 6s
 *  the window closed mid-setup on anything but a single target, so stacks were
 *  being spent on the way to a detonation that never came. */
export const STATIC_DURATION = 9;
/** Skills and Chain Sparks jump to nearby demons: the charge spreads instead of
 *  evaporating when the demon he opened on dies before the payoff. */
export const STATIC_SPLASH_RADIUS = 110;
export const STATIC_SPLASH_TARGETS = 2;
const MOMENTUM_CAP = 6;
// 2.5 -> 5.0: a five-second grace, chosen by playtest. The bot holds the aura
// 235/240s either way (it never stops swinging), so this is a feel lever and not
// a power one - what it buys is the human gap: dash out, change lane, come back
// and land the next hit without the orbit dying and the guard going with it.
const MOMENTUM_TIMEOUT = 5.0;

/** What one interception costs, by projectile size. Momentum tops out at 6, so
 *  the pool buys: 6 light shots, 3 medium, 2 heavy, or 1 siege bolt. The cost is
 *  paid in full - a shot he cannot afford is not half-blocked, it lands. */
const SPARK_GUARD_TIERS: ReadonlyArray<{ maxRadius: number; cost: number }> = [
  { maxRadius: 13, cost: 1 },
  { maxRadius: 26, cost: 2 },
  { maxRadius: 40, cost: 3 },
];
/** Anything past the last tier is a siege-grade projectile: 4 of 6. */
const SPARK_GUARD_MAX_COST = 4;

export function sparkGuardCost(radius: number): number {
  for (const tier of SPARK_GUARD_TIERS) {
    if (radius <= tier.maxRadius) return tier.cost;
  }
  return SPARK_GUARD_MAX_COST;
}

/**
 * The boss attacks the sparks can swat. Every one of these is an object in the
 * air with a radius on it - a bolt, an orb, a wisp. Terrain is deliberately NOT
 * on this list: a fire pillar, a shockwave, a magma geyser or an obsidian ring
 * has nothing to intercept, and letting the orbit eat those would make him
 * immune to half a boss kit rather than rewarded for earning Momentum.
 */
const SPARK_GUARD_BOSS_PROJECTILES: ReadonlySet<BossHazardKind> = new Set([
  'soulWisp',
  'stormOrb',
  'eclipseBolt',
  'bloodBolt',
]);

/** Same pool, same prices as minion fire - a 48px boss bolt is 4 of 6. */
function trySparkGuardHazard(state: GameState, hazard: BossHazard): boolean {
  if (state.char !== 'zeko') return false;
  if (!SPARK_GUARD_BOSS_PROJECTILES.has(hazard.kind)) return false;
  if (hazard.damage <= 0) return false;
  const cost = sparkGuardCost(hazard.radius);
  if (state.player.momentum < cost) return false;
  state.player.momentum -= cost;
  burst(state, hazard.x, groundY(Math.max(0, hazard.lane)) - 52, '#67e8f9', 16, 180);
  state.shake = Math.max(state.shake, 8);
  return true;
}

function staticStackCount(enemy: EnemyStateData): number {
  return enemy.staticStacks ?? 0;
}

/** Add Static without allowing a skill to exceed the five-stack cap. */
export function applyStatic(
  state: GameState,
  enemy: EnemyStateData,
  stacks = 1,
  /** Arcs from skills and Chain Sparks jump one stack to nearby demons. Melee
   *  does not: it already lands on everything in the swing, and splashing off
   *  every light hit would charge the whole pack by accident. */
  splash = false,
): void {
  if (state.char !== 'zeko' || enemy.dead) return;
  const current = staticStackCount(enemy);
  enemy.staticStacks = Math.min(STATIC_CAP, current + Math.max(1, stacks));
  enemy.staticTimer = STATIC_DURATION;
  if (!splash) return;
  let spread = 0;
  for (const other of state.enemies) {
    if (spread >= STATIC_SPLASH_TARGETS) break;
    if (other.dead || other.id === enemy.id) continue;
    if (Math.abs(other.lane - enemy.lane) > 1) continue;
    if (Math.hypot(other.x - enemy.x, (other.lane - enemy.lane) * 85) > STATIC_SPLASH_RADIUS) continue;
    other.staticStacks = Math.min(STATIC_CAP, (other.staticStacks ?? 0) + 1);
    other.staticTimer = STATIC_DURATION;
    spread += 1;
  }
}

/** Detonate Static, stun the survivor, and arc to at most two nearby demons. */
export function detonateStatic(state: GameState, enemy: EnemyStateData, direction = state.player.facing): boolean {
  const stacks = staticStackCount(enemy);
  if (state.char !== 'zeko' || enemy.dead || stacks <= 0) return false;
  const x = enemy.x;
  const lane = enemy.lane;
  const bonus = stacks * TEMPEST_FANG_OVERDRIVE.staticBonus;
  enemy.staticStacks = 0;
  enemy.staticTimer = 0;
  damageEnemy(state, enemy, bonus, direction, false, 4);
  if (!enemy.dead) {
    enemy.stun = Math.max(
      enemy.stun ?? 0,
      enemy.kind === 'boss' ? TEMPEST_FANG_OVERDRIVE.bossStun : TEMPEST_FANG_OVERDRIVE.stun,
    );
  }

  addSkillEffect(state, 'overload', x, lane, direction, 0.55, 0, true);
  burst(state, x, groundY(lane) - 55, '#67e8f9', 18, 170);
  floatText(state, x, groundY(lane) - 105, `Overload · ${stacks} Static!`, '#a5f3fc');
  state.shake = Math.max(state.shake, 9);

  const chainDist = (candidate: EnemyStateData) => Math.hypot(candidate.x - x, (candidate.lane - lane) * 85);
  const candidates = nearestBy(
    state.enemies,
    chainDist,
    (candidate) => !candidate.dead && candidate.id !== enemy.id && chainDist(candidate) < 270,
    2,
  );
  candidates.forEach((candidate) => {
    const chainDirection = Math.sign(candidate.x - x) || direction;
    damageEnemy(state, candidate, Math.max(4, bonus * 0.45), chainDirection, false, 5);
    if (!candidate.dead) applyStatic(state, candidate, 1);
  });
  return true;
}

function releaseChainSpark(state: GameState, excludedIds: number[] = []): void {
  const player = state.player;
  const chainDist = (enemy: EnemyStateData) => Math.hypot(enemy.x - player.x, (enemy.lane - player.lane) * 85);
  const target = nearestBy(
    state.enemies,
    chainDist,
    (enemy) => !enemy.dead && !excludedIds.includes(enemy.id) && chainDist(enemy) < 340,
    1,
  )[0];
  if (!target) return;
  const direction = Math.sign(target.x - player.x) || player.facing;
  damageEnemy(state, target, CHARACTERS.zeko.damage * 0.55, direction, false, 4);
  if (!target.dead) applyStatic(state, target, 1, true);
  addSkillEffect(state, 'chainSpark', target.x, target.lane, direction, 0.35, 0, true);
  floatText(state, target.x, groundY(target.lane) - 100, 'Chain Spark!', '#a5f3fc');
}

/** Skill hits feed momentum too (once per skill effect): successful casts
 * keep Zeko's speed/tempo rolling between basic swings. Basics remain the
 * only source of the chain-spark counter in gainZekoMomentum below. */
function gainSkillMomentum(state: GameState): void {
  const player = state.player;
  player.momentum = Math.min(MOMENTUM_CAP, player.momentum + 1);
  player.momentumTimer = MOMENTUM_TIMEOUT;
}

function gainZekoMomentum(state: GameState, kind: 'light' | 'heavy', excludedIds: number[] = []): void {
  const player = state.player;
  gainSkillMomentum(state);
  if (kind !== 'light') return;
  player.basicAttackCount += 1;
  if (player.momentum === MOMENTUM_CAP && player.basicAttackCount % 3 === 0) releaseChainSpark(state, excludedIds);
}

function zekoBasicHit(state: GameState, combo: number, kind: 'light' | 'heavy'): void {
  const player = state.player;
  const character = CHARACTERS.zeko;
  const range = kind === 'heavy' ? character.range + 42 : character.range + combo * 9;
  const damage = kind === 'heavy'
    ? Math.round(character.damage * 1.5)
    : Math.round(character.damage * (combo === 3 ? 1.25 : combo === 2 ? 1.1 : 1.0));
  let hitAny = false;
  const hitIds: number[] = [];
  state.enemies.forEach((enemy) => {
    if (enemy.dead) return;
    const dx = (enemy.x - player.x) * player.facing;
    const laneWindow = kind === 'heavy' ? 0.82 : 0.68;
    const body = enemyHurtboxHalfWidth(enemy);
    if (dx <= -24 - body || dx >= range + body || Math.abs(enemy.lane - player.lane) >= laneWindow) return;
    const wasMaxStatic = staticStackCount(enemy) >= STATIC_CAP;
    damageEnemy(state, enemy, damage, player.facing, true, kind === 'heavy' ? 14 : 9);
    hitAny = true;
    hitIds.push(enemy.id);
    if (!enemy.dead) {
      if (kind === 'heavy' && wasMaxStatic) detonateStatic(state, enemy, player.facing);
      else applyStatic(state, enemy, kind === 'heavy' ? 2 : 1);
    }
  });
  if (hitAny) gainZekoMomentum(state, kind, hitIds);
}

function lumiBasicHit(state: GameState, combo: number, kind: 'light' | 'heavy'): void {
  const player = state.player;
  void combo;
  // One flat, long-range arrow: it trades burst for reach, and every demon it
  // touches takes a Spirit Thread stack.
  const damage = kind === 'heavy' ? Math.round(SPIRIT_ARROW.damage * 1.5) : SPIRIT_ARROW.damage;
  const reach = SPIRIT_ARROW.spawnOffset + SPIRIT_ARROW.speed * SPIRIT_ARROW.duration + SPIRIT_ARROW.contactAhead;
  const laneWindow = kind === 'heavy' ? 0.82 : 0.68;
  const willLand = state.enemies.some((enemy) => {
    if (enemy.dead) return false;
    const dx = (enemy.x - player.x) * player.facing;
    return dx > -24 && dx < reach && Math.abs(enemy.lane - player.lane) < laneWindow;
  });
  // Every loosed arrow starts the between-shots cooldown, hit or miss.
  player.arrowCd = SPIRIT_ARROW.cooldown;
  if (willLand) player.basicAttackCount += 1;

  const originX = player.x + player.facing * SPIRIT_ARROW.spawnOffset;
  // Rows of the supplied Spirit Arrow sheet: the muzzle flash frames 0-3 play
  // where the shaft forms, then the arrow itself loops 4-7 down the lane.
  addSkillEffect(state, 'lumiArrowCast', originX, player.lane, player.facing,
    LUMI_ARROW_VFX_FRAMES.lumiArrowCast.duration, 0, true);
  addSkillEffect(state, 'spiritArrow', originX, player.lane, player.facing,
    LUMI_ARROW_VFX_FRAMES.spiritArrow.duration, 0, true, [], damage, kind === 'heavy' ? 14 : 9);
}

function theoBasicHit(state: GameState, combo: number, kind: 'light' | 'heavy'): void {
  const player = state.player;
  const character = CHARACTERS.theo;
  // Spirit Echo: every third landed light attack extends the floating fists
  // to true mid-melee reach for a heavier cleave with light stagger.
  const echo = kind === 'light' && (player.basicAttackCount + 1) % 3 === 0;
  const range = echo ? 222 : kind === 'heavy' ? character.range + 42 : character.range + combo * 10;
  const baseDamage = kind === 'heavy' ? character.damage * 1.8 : character.damage + combo * 3;
  const damage = echo ? baseDamage * 1.5 : baseDamage;
  const laneWindow = kind === 'heavy' || echo ? 0.82 : 0.68;
  let hitAny = false;
  state.enemies.forEach((enemy) => {
    if (enemy.dead) return;
    const dx = (enemy.x - player.x) * player.facing;
    const body = enemyHurtboxHalfWidth(enemy);
    if (dx <= -24 - body || dx >= range + body || Math.abs(enemy.lane - player.lane) >= laneWindow) return;
    damageEnemy(state, enemy, damage, player.facing, true, echo ? 20 : kind === 'heavy' ? 14 : 9);
    hitAny = true;
    if (!enemy.dead && echo) {
      enemy.stun = Math.max(enemy.stun ?? 0, enemy.kind === 'boss' ? 0.15 : 0.3);
    }
  });
  if (hitAny && kind === 'light') player.basicAttackCount += 1;
  if (hitAny && echo) {
    addSkillEffect(state, 'spiritEcho', player.x + player.facing * 60, player.lane, player.facing, 0.4, 0, true);
    floatText(state, player.x + player.facing * 90, groundY(player.lane) - 140, 'Spirit Echo!', '#6ee7b7');
    burst(state, player.x + player.facing * 150, groundY(player.lane) - 65, '#34d399', 12, 150);
  }
}

function vexaBasicHit(state: GameState, combo: number, kind: 'light' | 'heavy'): void {
  const player = state.player;
  // Crescent Hex Bolt: true travelling violet bolts (pierce on contact in
  // updateSkills). Lights flick fast; the heavy looses a twin pair. The cast
  // flash (row 0) fires at the staff tip on release, then the bolt spawns.
  // SB_B10: bolt damage scaled x1.4 with her damage stat (15 -> 21);
  // light 10+combo*2 -> 14+combo*3, heavy twin 23 -> 32.
  addSkillEffect(state, 'hexBoltCast', player.x + player.facing * HEX_BOLT.spawnOffset, player.lane,
    player.facing, VEXA_BOLT_FRAMES.hexBoltCast.duration, 0, true);
  if (kind === 'heavy') {
    [-0.4, 0.4].forEach((laneOffset) => {
      addSkillEffect(
        state, 'hexBolt', player.x + player.facing * HEX_BOLT.spawnOffset,
        clamp(player.lane + laneOffset, 0, 2), player.facing, HEX_BOLT.duration, 0, true, [], 32, 12,
      );
    });
    return;
  }
  addSkillEffect(
    state, 'hexBolt', player.x + player.facing * HEX_BOLT.spawnOffset, player.lane,
    player.facing, HEX_BOLT.duration, 0, true, [], 14 + combo * 3, 9,
  );
}

/** Destroys any active Shadow-Silk web snares caught in a hero's attack reach. */
function breakShadowWebsInRange(state: GameState, range: number, laneWindow: number): void {
  if (!state.bossHazards.some((hazard) => hazard.kind === 'shadowWeb')) return;
  const player = state.player;
  const kept: BossHazard[] = [];
  let broke = 0;
  for (const hazard of state.bossHazards) {
    if (hazard.kind === 'shadowWeb' && hazard.time >= hazard.delay) {
      const dx = (hazard.x - player.x) * player.facing;
      if (dx > -40 && dx < range + hazard.radius && Math.abs(hazard.lane - player.lane) <= laneWindow + 0.35) {
        burst(state, hazard.x, groundY(hazard.lane) - 8, '#e879f9', 10, 140);
        broke += 1;
        continue;
      }
    }
    kept.push(hazard);
  }
  if (broke > 0) {
    state.bossHazards = kept;
    player.webSnareTimer = 0;
    player.poisonTimer = 0;
    player.weakenTimer = 0;
    floatText(state, player.x + player.facing * 50, groundY(player.lane) - 105, 'Web Cut!', '#f5d0fe');
  }
}

function hanaBasicHit(state: GameState, combo: number, kind: 'light' | 'heavy'): void {
  const player = state.player;
  const character = CHARACTERS.hana;
  const isHeavy = kind === 'heavy';
  // SB_B10: reach derives from CHARACTERS.hana.range (was hard-coded
  // 420/470, which ignored the range stat the balance pass tuned).
  const reach = character.range + (isHeavy ? 130 : 80);
  // Heavy Aegis Seal clears nearby enemy projectiles in a burst of pink petals!
  if (isHeavy && state.enemyProjectiles?.length) {
    let cleared = 0;
    retainInPlace(state.enemyProjectiles, (p) => {
      const hit = Math.abs(p.x - player.x) < 165 && Math.abs(p.lane - player.lane) < 1.15;
      if (hit) {
        cleared += 1;
        burst(state, p.x, groundY(p.lane) - 50, '#fbcfe8', 6, 120);
      }
      return !hit;
    });
    if (cleared > 0) floatText(state, player.x, groundY(player.lane) - 135, `Seal ×${cleared}!`, '#fde68a');
  }
  const dmg = Math.round((character.damage + (player.level - 1) * 2.5) * (isHeavy ? 1.55 : combo === 3 ? 1.3 : 1));
  addSkillEffect(state, 'petalBolt', player.x + player.facing * 42, player.lane, player.facing, isHeavy ? 0.55 : 0.42, 0, true);
  let hits = 0;
  state.enemies.forEach((enemy) => {
    if (enemy.dead) return;
    const dx = (enemy.x - player.x) * player.facing;
    const body = enemyHurtboxHalfWidth(enemy);
    if (dx >= -35 - body && dx <= reach + body && Math.abs(enemy.lane - player.lane) <= (isHeavy || combo === 3 ? 1.05 : 0.72)) {
      damageEnemy(state, enemy, dmg, player.facing, isHeavy);
      addSkillEffect(state, 'petalBoltHit', enemy.x, enemy.lane, player.facing, 0.25, 0, true);
      hits += 1;
    }
  });
  if (hits > 0) {
    addEnergy(state, isHeavy ? 10 : 6);
  }
  burst(state, player.x + player.facing * 48, groundY(player.lane) - 62, '#f472b6', isHeavy ? 12 : 6, 130);
}

function hanaUltimateHit(state: GameState): void {
  const player = state.player;
  const dmg = Math.round(THOUSAND_PETAL_ECLIPSE.damage + (player.level - 1) * 8);
  addSkillEffect(state, 'thousandPetalEclipse', player.x, player.lane, player.facing, 1.35, 0, true);
  state.enemies.forEach((enemy) => {
    if (enemy.dead) return;
    const dir = Math.sign(enemy.x - player.x) || player.facing;
    damageEnemy(state, enemy, dmg, dir, true);
    enemy.slow = Math.max(enemy.slow, 2.6);
    burst(state, enemy.x, groundY(enemy.lane) - 65, '#f9a8d4', 10, 170);
  });
  player.hp = Math.min(player.maxHp, player.hp + THOUSAND_PETAL_ECLIPSE.healHp);
  if (state.mode === 'lanternDefense' && state.lanternHp !== undefined && state.lanternMaxHp) {
    state.lanternHp = Math.min(state.lanternMaxHp, state.lanternHp + THOUSAND_PETAL_ECLIPSE.lanternHeal);
  }
  state.shake = Math.max(state.shake, 11);
  burst(state, player.x, groundY(player.lane) - 70, '#fde68a', 26, 230);
  floatText(state, player.x, groundY(player.lane) - 175, 'THOUSAND-PETAL ECLIPSE!', '#fbcfe8');
}

function joruxBasicHit(state: GameState, combo: number, kind: 'light' | 'heavy'): void {
  const player = state.player;
  const char = CHARACTERS.jorux;
  const isHeavy = kind === 'heavy';
  const isSnap = !isHeavy && combo >= 3;
  // Roster-aligned basic curve (cf. generic heroes' damage + combo*4):
  // 21 / 23 / 27 at level 1 before Dragon Ki, heavy 32 — basics carry their
  // share instead of leaving the fight to skills.
  const mult = isHeavy ? 1.75 : isSnap ? 1.5 : combo === 2 ? 1.25 : 1.15;
  const dmg = Math.round((char.damage * mult + (player.level - 1) * (isHeavy ? 2.6 : 1.8)) * joruxDmgMult(state));
  const reach = char.range + (isHeavy ? 42 : isSnap ? 28 : 14);
  const knock = isHeavy ? 140 : isSnap ? 52 : 18;
  addEnergy(state, isHeavy ? 11 : 6);

  if (isHeavy) {
    for (const laneOff of [-1, 0, 1]) {
      addSkillEffect(
        state,
        'joruxSigilProjectile',
        player.x + player.facing * 52,
        clamp(player.lane + laneOff, 0, 2),
        player.facing,
        0.72,
        0,
        true,
      );
    }
  } else if (isSnap) {
    // Dragon-Fang finisher: a roaring azure dragon head rides the palm thrust.
    addSkillEffect(state, 'joruxSigilErupt', player.x + player.facing * 120, player.lane, player.facing, 0.72, 0, true);
    addSkillEffect(state, 'joruxDragonHead', player.x + player.facing * 70, player.lane, player.facing, 0.55, 0, false, [], 0, 0);
  } else if (combo === 2) {
    // Roundhouse / crescent kick: wide sweeping arc across neighbouring lanes.
    addSkillEffect(state, 'joruxSwapStreak', player.x + player.facing * 80, player.lane, player.facing, 0.5, 0, true);
  } else {
    // Rising dragon uppercut.
    addSkillEffect(state, 'joruxBasicHit', player.x + player.facing * 88, player.lane, player.facing, 0.75, 0, true);
  }

  let hitAny = false;
  state.enemies.forEach((enemy) => {
    if (enemy.dead) return;
    const dx = (enemy.x - player.x) * player.facing;
    const body = enemyHurtboxHalfWidth(enemy);
    const laneWindow = isHeavy ? 1.25 : combo === 2 ? 1.1 : 0.85;
    if (dx >= -20 - body && dx <= reach + body && Math.abs(enemy.lane - player.lane) <= laneWindow) {
      damageEnemy(state, enemy, dmg, player.facing, false, knock);
      burst(state, enemy.x, groundY(enemy.lane) - 58, '#38bdf8', isHeavy ? 9 : 6, 135);
      hitAny = true;
    }
  });
  // Combo finishers stoke Dragon Ki.
  if ((isSnap || isHeavy) && hitAny) gainJoruxKi(state, 1);
  if (isSnap || (isHeavy && hitAny)) {
    state.shake = Math.max(state.shake, isHeavy ? 5 : 3);
  }
}

function joruxKiStacks(state: GameState): number {
  return state.player.joruxKi ?? 0;
}

/** Dragonfire damage multiplier from Dragon Ki stacks (+5% each), optionally empowered. */
function joruxDmgMult(state: GameState, empowered = false): number {
  return (1 + JORUX_TUNING.kiDamagePerStack * joruxKiStacks(state)) * (empowered ? JORUX_TUNING.empoweredDamageMult : 1);
}

/**
 * Dragon Spirit Resonance: grant Dragon Ki (max 5, 6s refresh). Reaching
 * 5 stacks flares Azure Overdrive — Dragon Barrier pool + empowered next skill.
 */
function gainJoruxKi(state: GameState, amount = 1): void {
  if (state.char !== 'jorux') return;
  const player = state.player;
  player.joruxKi = Math.min(JORUX_TUNING.kiMaxStacks, (player.joruxKi ?? 0) + amount);
  player.joruxKiTimer = JORUX_TUNING.kiDurationSec;
  if (player.joruxKi >= JORUX_TUNING.kiMaxStacks && !player.joruxEmpowered) {
    player.joruxEmpowered = true;
    player.joruxBarrier = Math.max(player.joruxBarrier ?? 0, JORUX_TUNING.barrierHp);
    burst(state, player.x, groundY(player.lane) - 70, '#38bdf8', 24, 220);
    addSkillEffect(state, 'joruxSigilErupt', player.x, player.lane, player.facing, 0.9, 0, true);
    floatText(state, player.x, groundY(player.lane) - 165, 'AZURE OVERDRIVE!', '#7dd3fc');
    state.shake = Math.max(state.shake, 4);
  }
}

/** A skill cast grants at most 1 Dragon Ki (its first connecting hit). */
function gainJoruxKiFromSkill(state: GameState): void {
  if (state.char !== 'jorux') return;
  if (state.player.joruxKiSkillAt === state.elapsed) return;
  state.player.joruxKiSkillAt = state.elapsed;
  gainJoruxKi(state, 1);
}

/** Consume Azure Overdrive empowerment on the next skill cast. */
function consumeJoruxEmpower(state: GameState): boolean {
  const player = state.player;
  if ((player.joruxKi ?? 0) >= JORUX_TUNING.kiMaxStacks && player.joruxEmpowered) {
    player.joruxEmpowered = false;
    return true;
  }
  return false;
}

/** Schedule a delayed blue flame pillar strike (wake flames / empowered pillars). */
function scheduleJoruxPillar(
  state: GameState,
  x: number,
  lane: number,
  damage: number,
  radius = 85,
  knockback = 10,
  delay: number = JORUX_TUNING.pillarDelaySec,
): void {
  (state.joruxPendingTicks ??= []).push({ delay, x, lane, damage, radius, knockback });
}

/** Azure starburst detonation: AoE damage + (empowered) pillars under struck demons. */
function joruxExplodeAt(
  state: GameState,
  x: number,
  lane: number,
  damage: number,
  radius: number,
  empowered = false,
  knockback = 34,
): number {
  addSkillEffect(state, 'joruxSigilErupt', x, lane, state.player.facing, 0.9, 0, true);
  let hitCount = 0;
  const struck: EnemyStateData[] = [];
  state.enemies.forEach((enemy) => {
    if (enemy.dead) return;
    if (bodyGapFrom(enemy, x, lane) <= radius) {
      hitCount += 1;
      struck.push(enemy);
      const dir = Math.sign(enemy.x - x) || state.player.facing;
      damageEnemy(state, enemy, damage, dir, true, enemy.kind === 'boss' ? 0 : knockback);
      if (!enemy.dead) enemy.slow = Math.max(enemy.slow, 0.6);
    }
  });
  burst(state, x, groundY(lane) - 52, '#38bdf8', 20, 210);
  if (empowered) {
    struck.forEach((enemy) => {
      if (!enemy.dead) {
        scheduleJoruxPillar(state, enemy.x, enemy.lane, Math.round(JORUX_TUNING.pillarDamage * joruxDmgMult(state)), 85, 10);
      }
    });
  }
  state.shake = Math.max(state.shake, 6);
  return hitCount;
}

function updateJoruxSystems(state: GameState, dt: number): void {
  if (state.char !== 'jorux' && !state.joruxPendingTicks?.length && !state.joruxStarfall) {
    return;
  }

  // 1. Dragon Ki decay: stacks hold 6s without a finisher/skill hit.
  if (state.char === 'jorux') {
    const player = state.player;
    if ((player.joruxKi ?? 0) > 0) {
      player.joruxKiTimer = (player.joruxKiTimer ?? 0) - dt;
      if (player.joruxKiTimer <= 0) {
        player.joruxKi = 0;
        player.joruxKiTimer = 0;
        player.joruxEmpowered = false;
        player.joruxBarrier = 0;
      }
    }
    state.joruxSynergyArmed = false;
  }

  // 3. Process pending staggered synergy ticks (e.g. Crimson Swap Tick 2 at +0.03s)
  if (state.joruxPendingTicks && state.joruxPendingTicks.length > 0) {
    const remaining: typeof state.joruxPendingTicks = [];
    for (const tick of state.joruxPendingTicks) {
      tick.delay -= dt;
      if (tick.delay <= 0) {
        addSkillEffect(state, 'joruxFlamePillar', tick.x, tick.lane, state.player.facing, 0.85, 0, true);
        state.enemies.forEach((enemy) => {
          if (enemy.dead) return;
          if (bodyGapFrom(enemy, tick.x, tick.lane) <= tick.radius) {
            const dir = Math.sign(enemy.x - tick.x) || state.player.facing;
            damageEnemy(state, enemy, tick.damage, dir, true, enemy.kind === 'boss' ? 0 : tick.knockback);
          }
        });
        burst(state, tick.x, groundY(tick.lane) - 52, '#38bdf8', 16, 200);
        if (tick.label) floatText(state, tick.x, groundY(tick.lane) - 158, tick.label, '#7dd3fc');
        state.shake = Math.max(state.shake, 7);
      } else {
        remaining.push(tick);
      }
    }
    state.joruxPendingTicks = remaining;
  }

  // 4. Scarlet Starfall ultimate timeline: dive touchdown -> slam finisher
  //    (cast 0.35s -> 1.85s across the 4-phase sequence)
  const sf = state.joruxStarfall;
  if (sf) {
    sf.elapsed += dt;
    // Phase 2 touchdown (cast ~0.76s): the dragon's dive strike around the
    // caster-side target. No meteor barrage — the 16-frame sequence carries it.
    if (!sf.diveDropped && sf.elapsed >= JORUX_TUNING.starfallDiveAtSec) {
      sf.diveDropped = true;
      const diveDmg = Math.round((JORUX_TUNING.starfallDiveDamage + (state.player.level - 1) * 4) * (sf.damageMult ?? 1));
      const diveLane = clamp(Math.round(sf.centerLane ?? 1), 0, 2);
      state.enemies.forEach((enemy) => {
        if (enemy.dead) return;
        if (Math.abs(enemy.x - sf.centerX) <= JORUX_TUNING.starfallDiveWindowPx) {
          damageEnemy(state, enemy, diveDmg, Math.sign(enemy.x - sf.centerX) || sf.facing, true, enemy.kind === 'boss' ? 0 : 90);
        }
      });
      burst(state, sf.centerX, groundY(diveLane) - 60, '#38bdf8', 16, 190);
      state.shake = Math.max(state.shake, 5);
    }

    if (!sf.finisherDropped && sf.elapsed >= JORUX_TUNING.starfallFinisherAtSec) {
      sf.finisherDropped = true;
      const finisherDmg = Math.round((JORUX_TUNING.starfallFinisherDamage + (state.player.level - 1) * 5) * (sf.damageMult ?? 1));
      const centerLane = clamp(Math.round(sf.centerLane ?? 1), 0, 2);
      addSkillEffect(state, 'joruxStarfallCrater', sf.centerX, centerLane, sf.facing, 1.45, 0, true);
      // Ground-shattering slam: full-lane dragon surge across the impact line.
      addSkillEffect(state, 'joruxSwapShockwave', sf.centerX, centerLane, sf.facing, 1.1, 0, true);
      const surgeStruck: EnemyStateData[] = [];
      state.enemies.forEach((enemy) => {
        if (enemy.dead) return;
        surgeStruck.push(enemy);
        const dir = Math.sign(enemy.x - sf.centerX) || sf.facing;
        damageEnemy(state, enemy, finisherDmg, dir, true, 160);
      });
      if (sf.empowered) {
        surgeStruck.forEach((enemy) => {
          if (!enemy.dead) scheduleJoruxPillar(state, enemy.x, enemy.lane, Math.round(JORUX_TUNING.pillarDamage * (sf.damageMult ?? 1)), 85, 10);
        });
      }
      burst(state, sf.centerX, groundY(centerLane) - 45, '#38bdf8', 28, 250);
      floatText(state, sf.centerX, groundY(centerLane) - 185, 'SKY DRAGON DESCENT!', '#7dd3fc');
      state.shake = Math.max(state.shake, 13);
    }

    if (sf.elapsed >= sf.duration) {
      state.joruxStarfall = null;
      state.joruxUltSeq = null;
    }
  }
}

function joruxUltimateHit(state: GameState): void {
  const player = state.player;
  const bounds = worldBoundsX(state);
  const living = state.enemies.filter((e) => !e.dead);
  // Anchor the whole ult close to the caster: the sequence snapshot taken at
  // the press (dive target just in front of Jorux, in his lane) drives the
  // shower spread and finisher slam around the same point.
  const seq = state.joruxUltSeq;
  const centerX = seq?.targetX ?? clamp(
    player.x + player.facing * JORUX_TUNING.starfallAnchorAheadPx,
    bounds.min + 120,
    bounds.max - 120,
  );
  const centerLane = seq?.lane ?? clamp(Math.round(player.lane), 0, 2);
  const empowered = consumeJoruxEmpower(state);
  state.joruxStarfall = {
    elapsed: 0,
    duration: 1.5,
    diveDropped: false,
    finisherDropped: false,
    facing: player.facing,
    centerX,
    centerLane,
    empowered,
    damageMult: joruxDmgMult(state, empowered),
  };
  if (living.length > 0) gainJoruxKi(state, 1);
  state.shake = Math.max(state.shake, 8);
  burst(state, player.x, groundY(player.lane) - 90, '#38bdf8', 22, 220);
}

export function basicHit(state: GameState, combo: number, kind: 'light' | 'heavy' = 'light'): void {
  breakShadowWebsInRange(state, CHARACTERS[state.char].range + (kind === 'heavy' ? 48 : combo * 10), kind === 'heavy' ? 0.85 : 0.72);
  if (state.char === 'gwyn') {
    const p = state.player;
    const gcfg = GWYN_DAMAGE[state.mode === 'arena' ? 'pvp' : 'pve'];
    const domainMult = (p.gwynDomainTimer ?? 0) > 0 ? 1 + gcfg.s3DomainSoldierAtkBonus : 1;
    const soldierBonus = (p.gwynSoldiers ?? 0) * 3;
    const ashMult = 1 + Math.min(8, p.gwynAshStacks ?? 0) * 0.04;
    const comboFlat = gcfg.basicCombo[Math.max(0, Math.min(2, combo - 1))] ?? gcfg.baseDmg;
    const dmg = Math.round(((kind === 'heavy' ? comboFlat * 1.25 : comboFlat) + soldierBonus) * domainMult * ashMult);
    const hitRange = CHARACTERS.gwyn.range + (combo === 3 || kind === 'heavy' ? 120 : 28);
    if (combo === 3 || kind === 'heavy') {
      addSkillEffect(state, 'phantomReapWave', p.x + p.facing * 42, p.lane, p.facing, 0.42, 0, false);
    }
    const targets = state.enemies.filter((e) => !e.dead && Math.abs(e.lane - p.lane) <= 0.9 && (e.x - p.x) * p.facing >= -24 && Math.abs(e.x - p.x) <= hitRange);
    let killed = 0;
    targets.slice(0, kind === 'heavy' || combo === 3 ? 4 : 3).forEach((e) => {
      const wasDead = e.dead;
      damageEnemy(state, e, dmg, p.facing, true, combo === 3 ? 22 : 12);
      burst(state, e.x, groundY(e.lane) - 52, '#22d3ee', 6, 120);
      if (!wasDead && e.dead) killed += 1;
    });
      if (killed > 0) {
        const cap = (p.gwynVanguardTimer ?? 0) > 0 ? 4 : (p.gwynDomainTimer ?? 0) > 0 ? 4 : 3;
        if (!state.shadowSoldiers) state.shadowSoldiers = [];
        for (let k = 0; k < killed; k += 1) {
          if (state.shadowSoldiers.filter((s) => s.phase !== 'death').length >= cap) break;
          const spawnX = (targets[0]?.x ?? p.x + p.facing * 90);
          state.shadowSoldiers.push({
            id: state.nextEnemyId++,
            x: spawnX,
            lane: p.lane,
            facing: p.facing >= 0 ? 1 : -1,
            hp: Math.round(p.maxHp * 0.6),
            maxHp: Math.round(p.maxHp * 0.6),
            phase: 'spawn',
            phaseTime: 0,
            life: 12,
            hit1Done: false,
            hit2Done: false,
            deathBurstDone: false,
          });
        }
        p.gwynSoldiers = state.shadowSoldiers.filter((s) => s.phase !== 'death').length;
        p.gwynAshStacks = Math.min(8, (p.gwynAshStacks ?? 0) + killed);
        floatText(state, p.x, groundY(p.lane) - 134, `Arise · Soldier ×${p.gwynSoldiers}`, '#22d3ee');
      }
    return;
  }
  if (state.char === 'asta') {
    const p = state.player;
    const dmg = Math.round(CHARACTERS.asta.damage * (kind === 'heavy' ? 1.35 : 1 + (combo - 1) * 0.12));
    // Vital Bolt: mid-range emerald-gold orb hitting enemies ahead on her lane.
    addSkillEffect(state, 'vitalBolt', p.x + p.facing * 42, p.lane, p.facing, 0.38, 0, false);
    const targets = state.enemies.filter((e) => !e.dead && Math.abs(e.lane - p.lane) <= 0.85 && (e.x - p.x) * p.facing >= -18 && Math.abs(e.x - p.x) <= CHARACTERS.asta.range + 40);
    targets.slice(0, kind === 'heavy' ? 3 : 2).forEach((e) => {
      damageEnemy(state, e, dmg, p.facing, true, 10);
      burst(state, e.x, groundY(e.lane) - 52, '#86efac', 7, 110);
    });
    // Passive — Four-Leaf Grace: every 4th cast spawns a floating Clover Mote (asta-passive-atlas.webp).
    const nextCount = (p.astaCastCount ?? 0) + 1;
    p.astaCastCount = nextCount;
    if (nextCount % 4 === 0) {
      spawnCloverMote(state, p.x + p.facing * 64, p.lane);
    }
    return;
  }
  if (state.char === 'jorux') {
    joruxBasicHit(state, combo, kind);
    return;
  }
  if (state.char === 'hana') {
    const nextCount = (state.player.hanaCastCount ?? 0) + 1;
    state.player.hanaCastCount = nextCount;
    if (nextCount % 4 === 0) spawnHanaPetal(state);
    hanaBasicHit(state, combo, kind);
    return;
  }
  if (state.char === 'vexa') {
    vexaBasicHit(state, combo, kind);
    return;
  }
  if (state.char === 'theo') {
    theoBasicHit(state, combo, kind);
    return;
  }
  if (state.char === 'zeko') {
    zekoBasicHit(state, combo, kind);
    return;
  }
  if (state.char === 'lumi') {
    lumiBasicHit(state, combo, kind);
    return;
  }
  const player = state.player;
  const character = CHARACTERS[state.char];
  const range = kind === 'heavy' ? character.range + 42 : character.range + combo * 9;
  const damage = kind === 'heavy'
    ? Math.round(character.damage * 1.5)
    : Math.round(character.damage * (combo === 3 ? 1.25 : combo === 2 ? 1.1 : 1.0));
  state.enemies.forEach((enemy) => {
    if (enemy.dead) return;
    const dx = (enemy.x - player.x) * player.facing;
    const body = enemyHurtboxHalfWidth(enemy);
    const laneWindow = kind === 'heavy' ? 0.82 : 0.68;
    if (dx > -24 - body && dx < range + body && Math.abs(enemy.lane - player.lane) < laneWindow) {
      const wasBurning = enemy.burn > 0;
      damageEnemy(state, enemy, damage, player.facing, true, kind === 'heavy' ? 14 : 9);
      if (state.char === 'yuki' && !enemy.dead) applyChill(state, enemy, 1);
      if (state.char === 'ren') {
        state.hitStop = Math.max(state.hitStop, kind === 'light' ? 0.045 : 0.035);
        if (!enemy.dead) applyIgnite(enemy, kind === 'heavy' ? 4.5 : 3.2);
        if (wasBurning) {
          const igniteGain = addEnergy(state, 3);
          floatText(state, enemy.x, groundY(enemy.lane) - 88, `Ignite +${Math.round(igniteGain)} energy`, '#ffd18a');
        }
      }
    }
  });
  // Yuki's combo finisher (Hit 3) looses a light chip mini-crescent (25% of S1 skill damage).
  if (state.char === 'yuki' && kind === 'light' && combo === 3) {
    addSkillEffect(
      state,
      'frostCrescent',
      player.x + player.facing * 30,
      player.lane,
      player.facing,
      0.72,
      0,
      false,
      [],
      Math.max(1, Math.round(YUKI_SKILLS.frostCrescent.damage * 0.25)),
    );
  }
}

function zekoUltimateHit(state: GameState): void {
  const player = state.player;
  const targets = state.enemies.filter((enemy) => {
    if (enemy.dead) return false;
    const dx = (enemy.x - player.x) * player.facing;
    return dx > -60 && dx < TEMPEST_FANG_OVERDRIVE.range && Math.abs(enemy.lane - player.lane) <= 1.1;
  });
  targets.forEach((enemy) => {
    if (enemy.dead) return;
    const direction = Math.sign(enemy.x - player.x) || player.facing;
    // The ultimate detonates every stack before its heavy cleave damage.
    if (staticStackCount(enemy) > 0) detonateStatic(state, enemy, direction);
    if (!enemy.dead) {
      damageEnemy(state, enemy, TEMPEST_FANG_OVERDRIVE.damage, direction, false, 18);
    }
  });
  addSkillEffect(
    state,
    'tempestFangOverdrive',
    player.x + player.facing * 110,
    player.lane,
    player.facing,
    1.1,
    0,
    true,
  );
  for (let i = 0; i < 52; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed = randomBetween(90, 290);
    state.particles.push({
      x: player.x,
      y: groundY(player.lane) - 65,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: randomBetween(0.35, 0.85),
      max: 0.85,
      color: i % 3 === 0 ? '#f6d58a' : '#67e8f9',
      size: randomBetween(3, 8),
    });
  }
  state.shake = 22;
  floatText(state, player.x, groundY(player.lane) - 190, 'Tempest Fang Overdrive!', '#a5f3fc');
}

function lumiUltimateHit(state: GameState): void {
  // Frames 8-9: the sunburst detonates every Spirit Thread it can see, at +25%
  // finisher damage per stack consumed (capped at four stacks = 2.0x).
  const player = state.player;
  const effect = state.effects.find((candidate) => candidate.kind === 'celestialSoulWeaver' && !candidate.hostile);
  const originX = effect?.x ?? player.x;
  const originLane = effect?.lane ?? player.lane;
  state.enemies.forEach((enemy) => {
    if (enemy.dead) return;
    if (bodyGapFrom(enemy, originX, originLane) > CELESTIAL_SOUL_WEAVER.radius) return;
    const direction = Math.sign(enemy.x - originX) || player.facing;
    const stacks = spiritThreadStacks(enemy);
    const finisher = Math.round(CELESTIAL_SOUL_WEAVER.burstDamage * (1 + SPIRIT_THREAD.weaverBonusPerStack * stacks));
    consumeSpiritThreads(enemy, state);
    damageEnemy(state, enemy, finisher, direction, false, 18);
    if (!enemy.dead) {
      enemy.stun = Math.max(enemy.stun ?? 0,
        enemy.kind === 'boss' ? CELESTIAL_SOUL_WEAVER.bossStun : CELESTIAL_SOUL_WEAVER.stun);
    }
    if (stacks > 0) {
      burst(state, enemy.x, groundY(enemy.lane) - 55, '#fde68a', 12, 170);
      floatText(state, enemy.x, groundY(enemy.lane) - 110, `Thread x${stacks}!`, '#fde68a');
    }
  });
  if (effect) effect.pulse = Math.max(effect.pulse, CELESTIAL_SOUL_WEAVER.burstFrame);
  state.shake = Math.max(state.shake, 20);
  floatText(state, player.x, groundY(player.lane) - 190, 'Celestial Soul Weaver!', '#8be9e2');
}

function vexaUltimateHit(state: GameState): void {
  const player = state.player;
  const pet = state.pet;
  if (pet) pet.syncTimer = Math.max(pet.syncTimer, 1.5);
  // Eclipse Howl first: live decoys empower, then the eclipse detonates them.
  triggerResonance(state, 'ultimate');
  for (const decoy of [...state.decoys]) {
    if (!decoy.hostile) detonateDecoy(state, decoy);
  }
  state.enemies.forEach((enemy) => {
    if (enemy.dead) return;
    // Screen-wide ambush: every Hex mark detonates for +30% per stack consumed,
    // then the eclipse cleaves whatever survives.
    const stacks = hasHex(enemy) ? consumeHexStacks(state, enemy) : 0;
    enemy.hexTimer = 0;
    const direction = Math.sign(enemy.x - player.x) || player.facing;
    const amount = PHANTOM_ECLIPSE.damage * (1 + VEXA_HEX.stackDetonationBonusPct * stacks);
    damageEnemy(state, enemy, Math.round(amount), direction, false, 18);
    if (stacks > 0) {
      floatText(state, enemy.x, groundY(enemy.lane) - 105, `HEX ×${stacks}!`, '#e9d5ff');
    }
    if (!enemy.dead) {
      enemy.stun = Math.max(enemy.stun ?? 0, enemy.kind === 'boss' ? PHANTOM_ECLIPSE.bossStun : PHANTOM_ECLIPSE.stun);
      enemy.slow = Math.max(enemy.slow, PHANTOM_ECLIPSE.slowDuration);
    }
  });
  addSkillEffect(state, 'phantomEclipse', player.x, player.lane, player.facing, 1.2, 0, true);
  state.shake = 22;
  floatText(state, player.x, groundY(player.lane) - 190, 'PHANTOM ECLIPSE!', '#e9d5ff');
}

function theoUltimateHit(state: GameState): void {
  // Frame 7: the colossal fists land — initial heavy hit centered on the
  // manifestation point. The frame-8 cataclysm shake/resonance and the
  // frame-11 quake tick run from the effect in updateSkills.
  const player = state.player;
  const effect = state.effects.find((candidate) => candidate.kind === 'golemAwakening' && !candidate.hostile);
  const originX = effect?.x ?? player.x;
  const originLane = effect?.lane ?? player.lane;
  state.enemies.forEach((enemy) => {
    if (enemy.dead) return;
    const distance = bodyGapFrom(enemy, originX, originLane);
    if (distance > GOLEM_AWAKENING.radius) return;
    const direction = Math.sign(enemy.x - originX) || player.facing;
    damageEnemy(state, enemy, GOLEM_AWAKENING.damage, direction, false, 34);
    if (!enemy.dead) {
      enemy.stun = Math.max(enemy.stun ?? 0, enemy.kind === 'boss' ? GOLEM_AWAKENING.bossStun : GOLEM_AWAKENING.stun);
    }
  });
  if (effect) effect.pulse = Math.max(effect.pulse, GOLEM_AWAKENING.firstHitFrame);
  burst(state, originX, groundY(originLane) - 40, '#34d399', 24, 230);
  state.shake = Math.max(state.shake, 8);
  floatText(state, originX, groundY(originLane) - 190, 'COLOSSAL GOLEM AWAKENING!', '#6ee7b7');
}

export function ultimateHit(state: GameState): void {
  // Fire equipped companion pet Sync on Ultimate for every hero (Vexa & Theo call it with custom timing below).
  if (state.char !== 'vexa' && state.char !== 'theo' && state.pet) {
    triggerResonance(state, 'ultimate');
  }
  if (state.char === 'gwyn') {
    const p = state.player;
    const gcfg = GWYN_DAMAGE[state.mode === 'arena' ? 'pvp' : 'pve'];
    const domainMult = (p.gwynDomainTimer ?? 0) > 0 ? 1 + gcfg.s3DomainSoldierAtkBonus : 1;
    // F06 (Ground Impact): Hit 1 (flat from s4Hits[0]), 50ms hitstop, 7px shake, pull inward.
    state.enemies.forEach((enemy) => {
      if (enemy.dead) return;
      if (Math.abs(enemy.x - p.x) <= LEGION_OF_ASH.radius) {
        enemy.x = enemy.x + (p.x - enemy.x) * 0.25;
        enemy.slow = Math.max(enemy.slow, 2.2);
        damageEnemy(state, enemy, Math.max(1, Math.round(gcfg.s4Hits[0] * domainMult)), Math.sign(enemy.x - p.x) || p.facing, false, 14);
      }
    });
    burst(state, p.x, groundY(p.lane) - 36, '#22d3ee', 20, 210);
    burst(state, p.x, groundY(p.lane) - 42, '#0f172a', 18, 190);
    floatText(state, p.x, groundY(p.lane) - 168, 'COMMAND: ARISE!', '#67e8f9');
    state.shake = Math.max(state.shake, 7);
    state.hitStop = Math.max(state.hitStop, 0.05);
    return;
  }
  if (state.char === 'asta') {
    const p = state.player;
    const radius = SANCTUARY_OF_FIRST_BLOOM.radius;
    const heal = Math.max(10, Math.round(p.maxHp * 0.25));
    p.hp = Math.min(p.maxHp, p.hp + heal);
    p.astaWardTimer = Math.max(p.astaWardTimer ?? 0, 4.0);
    state.enemies.forEach((enemy) => {
      if (enemy.dead) return;
      if (Math.abs(enemy.x - p.x) <= radius) {
        enemy.slow = Math.max(enemy.slow, 2.5);
        damageEnemy(state, enemy, SANCTUARY_OF_FIRST_BLOOM.damage, Math.sign(enemy.x - p.x) || p.facing, false, 30);
      }
    });
    burst(state, p.x, groundY(p.lane) - 40, '#86efac', 28, 220);
    burst(state, p.x, groundY(p.lane) - 50, '#f6d58a', 20, 190);
    floatText(state, p.x, groundY(p.lane) - 148, `Sanctuary · +${heal} HP`, '#86efac');
    state.shake = Math.max(state.shake, 10);
    state.hitStop = Math.max(state.hitStop, 0.06);
    return;
  }
  if (state.char === 'jorux') {
    joruxUltimateHit(state);
    return;
  }
  if (state.char === 'hana') {
    hanaUltimateHit(state);
    return;
  }
  if (state.char === 'vexa') {
    vexaUltimateHit(state);
    return;
  }
  if (state.char === 'theo') {
    theoUltimateHit(state);
    return;
  }
  if (state.char === 'zeko') {
    zekoUltimateHit(state);
    return;
  }
  if (state.char === 'lumi') {
    lumiUltimateHit(state);
    return;
  }
  if (state.char === 'yuki') {
    // Glacial Nova's damage lands on the effect tick at frame 8 (touchdown);
    // the effect itself spawned from the press in startUltimate.
    return;
  }
  const player = state.player;
  const radius = SOLAR_INFERNO.radius;
  state.enemies.forEach((enemy) => {
    if (enemy.dead) return;
    const distance = bodyGapFrom(enemy, player.x, player.lane);
    if (distance < radius) {
      const direction = Math.sign(enemy.x - player.x) || player.facing;
      damageEnemy(
        state,
        enemy,
        SOLAR_INFERNO.damage,
        direction,
        false,
        SOLAR_INFERNO.knockback,
      );
      if (!enemy.dead) {
        // A dragon-fire finisher landing on a max-stack brand locks it and
        // detonates it (Finisher Lock → Inferno Pop): the brand clears instead
        // of refreshing. Below the cap the brand is simply primed to 3.
        if (igniteStacksOf(enemy) >= 3) {
          noteIgnitePop(state, enemy, true);
          enemy.igniteStacks = 0;
          enemy.burn = 0;
        } else {
          applyIgnite(enemy, SOLAR_INFERNO.burn, 3);
          enemy.igniteStacks = 3;
        }
      }
    }
  });
  state.effects.push({
    kind: 'solarInferno',
    x: player.x,
    lane: player.lane,
    facing: player.facing,
    time: 0,
    duration: 1.1,
    delay: 0,
    hit: true,
    pulse: 0,
    hits: [],
  });
  for (let i = 0; i < 48; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed = randomBetween(80, 260);
    state.particles.push({
      x: player.x,
      y: groundY(player.lane) - 65,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: randomBetween(0.35, 0.8),
      max: 0.8,
      color: '#ff7a32',
      size: randomBetween(3, 8),
    });
  }
  state.shake = 20;
  floatText(
    state,
    player.x,
    groundY(player.lane) - 180,
    'Solar Inferno!',
    '#ffad66',
  );
}

function addSkillEffect(
  state: GameState,
  kind: SkillEffectKind,
  x: number,
  lane: number,
  facing: number,
  duration: number,
  delay = 0,
  hit = false,
  hits: number[] = [],
  damage?: number,
  knockback?: number,
  threadedIds?: number[],
  hostile = false,
  hostileOwnerId?: number,
): void {
  state.effects.push({ kind, x, lane, facing, time: 0, duration, delay, hit, pulse: 0, hits, damage, knockback, threadedIds, hostile: hostile || undefined, hostileOwnerId });
}

/** Spirit Lattice targeting: the closest living demon to Lumi, any direction. */
export function spiritLatticePrimary(state: GameState): EnemyStateData | undefined {
  const player = state.player;
  const dist = (e: EnemyStateData) => bodyGapFrom(e, player.x, player.lane);
  return nearestBy(state.enemies, dist, (e) => !e.dead && dist(e) <= SPIRIT_LATTICE.lockRange, 1)[0];
}

/**
 * The pack the next lattice will freeze: the maxTargets closest living demons
 * to LUMI within lockRange, closest first (pack[0] is the primary). Selection
 * is by closeness to Lumi — NOT by distance to the primary — so demons on both
 * sides of her (front and back) are caught together. The renderer draws its
 * target indicator from this exact selection.
 */
export function spiritLatticePack(state: GameState): EnemyStateData[] {
  const player = state.player;
  const dist = (e: EnemyStateData) => bodyGapFrom(e, player.x, player.lane);
  return nearestBy(state.enemies, dist, (e) => !e.dead && dist(e) <= SPIRIT_LATTICE.lockRange, SPIRIT_LATTICE.maxTargets);
}

function triggerSkill(state: GameState, skill: SkillId): void {
  const player = state.player;
  if (skill === 'voltDash') {
    addSkillEffect(state, skill, player.x + player.facing * 38, player.lane, player.facing, 0.65);
    player.dash = 0.3;
    player.inv = Math.max(player.inv, 0.35); // defensive frame covers the whole dash
    player.dashCd = Math.max(player.dashCd, 0.35);
    burst(state, player.x, groundY(player.lane) - 65, '#67e8f9', 16, 180);
    floatText(state, player.x, groundY(player.lane) - 150, 'Volt Dash!', '#a5f3fc');
    return;
  }
  if (skill === 'stormbellSpin') {
    // He leaves the floor for the whole cast: the storm drops out of his hands
    // from above the lane, so it lands on the pack instead of boiling around his
    // boots. Apex ~103px, air time ~0.96s against a 0.9s spin - he touches down
    // as the storm closes. Gravity is 900, so this is the height, not a flag.
    addSkillEffect(state, skill, player.x, player.lane, player.facing, 1);
    if (player.jump <= 0 && player.jumpVy === 0) player.jumpVy = 430;
    player.inv = 0.25;
    burst(state, player.x, groundY(player.lane) - 60, '#f6d58a', 20, 180);
    floatText(state, player.x, groundY(player.lane) - 155, 'Stormbell Spin · evasion', '#a5f3fc');
    return;
  }
  if (skill === 'cracklingBarrage') {
    // Lightning strikes all around Zeko: two arcs lance forward in his
    // facing direction and two crack backward, staggered 0.12s apart so
    // the barrage ripples around him — equal fire on both sides.
    const barrageArcs = [
      { dir: player.facing, offset: 38 },
      { dir: -player.facing, offset: 38 },
      { dir: player.facing, offset: 62 },
      { dir: -player.facing, offset: 62 },
    ];
    barrageArcs.forEach((arc, i) => {
      addSkillEffect(
        state,
        skill,
        player.x + arc.dir * arc.offset,
        player.lane,
        arc.dir,
        1.35,
        i * 0.12,
      );
    });
    burst(state, player.x + player.facing * 45, groundY(player.lane) - 70, '#67e8f9', 18, 170);
    burst(state, player.x - player.facing * 45, groundY(player.lane) - 70, '#67e8f9', 18, 170);
    floatText(state, player.x, groundY(player.lane) - 155, 'Crackling Barrage!', '#a5f3fc');
    return;
  }
  if (skill === 'frostCrescent') {
    addSkillEffect(state, skill, player.x + player.facing * 42, player.lane, player.facing, 0.72);
    burst(state, player.x + player.facing * 45, groundY(player.lane) - 72, '#b9f4ff', 10, 120);
    return;
  }
  if (skill === 'glacialSpire') {
    // Five staggered ice spires erupting in a rolling line ahead of Yuki:
    // rune circle -> bursting ice column, knock-up AoE, 2 Chilled, brief stun.
    for (let i = 0; i < 5; i += 1) {
      addSkillEffect(
        state,
        skill,
        player.x + player.facing * (60 + i * 68),
        player.lane,
        player.facing,
        0.68,
        i * 0.08,
        false,
      );
    }
    return;
  }
  if (skill === 'blizzardTempest') {
    addSkillEffect(state, skill, player.x, player.lane, player.facing, 3, 0, true);
    // Hexagonal Ice Barrier: absorbs 15% of max HP and reduces incoming damage 20% for 4s.
    player.frostBarrier = Math.round(player.maxHp * YUKI_FROSTBITE.barrierHpPct);
    player.frostBarrierTimer = YUKI_FROSTBITE.barrierDuration;
    player.frostWardTimer = YUKI_FROSTBITE.barrierDuration;
    floatText(state, player.x, groundY(player.lane) - 155, 'Blizzard Tempest · Ice Barrier!', '#b9f4ff');
    return;
  }
  if (skill === 'blazingLunge') {
    addSkillEffect(state, skill, player.x + player.facing * 38, player.lane, player.facing, 0.58);
    player.dash = 0.26;
    player.inv = Math.max(player.inv, 0.3); // defensive frame covers the whole lunge
    player.dashCd = Math.max(player.dashCd, 0.35);
    burst(state, player.x, groundY(player.lane) - 65, '#ffad66', 14, 170);
    floatText(state, player.x, groundY(player.lane) - 150, 'Blazing Lunge!', '#ffad66');
    return;
  }
  if (skill === 'flameWheel') {
    addSkillEffect(state, skill, player.x, player.lane, player.facing, 1.2);
    if (player.jump <= 0 && player.jumpVy === 0) player.jumpVy = 330;
    player.inv = 0.2;
    burst(state, player.x, groundY(player.lane) - 60, '#ff7a32', 18, 180);
    return;
  }
  if (skill === 'spiritBloomBarrage') {
    // True long-range archer volley: auto-locks the farthest enemy ahead up to 560px
    // (or lands 400px ahead on open ground), clamped to active side-scrolling bounds.
    const bounds = worldBoundsX(state);
    let farTarget: EnemyStateData | undefined;
    let farthest = -1;
    for (const e of state.enemies) {
      if (e.dead || (e.x - player.x) * player.facing < 120) continue;
      const ahead = Math.abs(e.x - player.x);
      if (ahead <= SPIRIT_BLOOM_BARRAGE.lockRange && ahead > farthest) { farthest = ahead; farTarget = e; }
    }
    const desiredX = farTarget ? farTarget.x : player.x + player.facing * SPIRIT_BLOOM_BARRAGE.castDistance;
    const zoneX = clamp(desiredX, bounds.min + 60, bounds.max - 60);
    addSkillEffect(state, skill, zoneX, player.lane, player.facing, SPIRIT_BLOOM_BARRAGE.duration, 0, false, [], 0);
    addEnergy(state, SPIRIT_BLOOM_BARRAGE.energy);
    burst(state, zoneX, groundY(player.lane) - 60, '#8be9e2', 16, 170);
    floatText(state, player.x, groundY(player.lane) - 155, 'Spirit Bloom Barrage!', '#8be9e2');
    return;
  }
  if (skill === 'spiritLattice') {
    // Close-combat insurance for an archer: the lattice hunts the CLOSEST demon
    // to Lumi in any direction (behind her counts — that is the point), within
    // lockRange; on open ground it still lands 380px ahead. Clamped to bounds.
    const bounds = worldBoundsX(state);
    const target = spiritLatticePrimary(state);
    const desiredX = target ? target.x : player.x + player.facing * SPIRIT_LATTICE.castDistance;
    const trapX = clamp(desiredX, bounds.min + 60, bounds.max - 60);
    addSkillEffect(state, skill, trapX, target ? target.lane : player.lane, player.facing, SPIRIT_LATTICE.duration, 0, false, [], 0);
    addEnergy(state, SPIRIT_LATTICE.energy);
    burst(state, trapX, groundY(player.lane) - 30, '#8be9e2', 14, 150);
    floatText(state, player.x, groundY(player.lane) - 155, 'Spirit Lattice!', '#8be9e2');
    return;
  }
  if (skill === 'faerieWard') {
    // The sanctuary dome is anchored on Lumi and travels with her while it holds.
    addSkillEffect(state, skill, player.x, player.lane, player.facing, FAERIE_WARD.duration, 0, false, [], 0);
    addEnergy(state, FAERIE_WARD.energy);
    burst(state, player.x, groundY(player.lane) - 60, '#8be9e2', 12, 140);
    floatText(state, player.x, groundY(player.lane) - 150, 'Faerie Ward!', '#8be9e2');
    return;
  }
  if (skill === 'spiritFistBarrage') {
    addSkillEffect(state, skill, player.x + player.facing * SPIRIT_FIST_BARRAGE.anchorOffset, player.lane, player.facing, SPIRIT_FIST_BARRAGE.duration);
    burst(state, player.x + player.facing * 80, groundY(player.lane) - 70, '#34d399', 16, 170);
    floatText(state, player.x, groundY(player.lane) - 155, 'Spirit Fist Barrage!', '#6ee7b7');
    return;
  }
  if (skill === 'shadowBlink') {
    // Vanish and blink forward through enemies; the start spot keeps a mocking
    // decoy that taunts briefly, then detonates into hex mist.
    const startX = player.x;
    const startLane = player.lane;
    const startFacing = player.facing;
    spawnDecoy(state, startX, startLane, startFacing,
      VEXA_DECOYS.blink.duration, VEXA_DECOYS.blink.damage, VEXA_DECOYS.blink.radius,
      VEXA_DECOYS.blink.slowDuration, true);
    player.x = clamp(player.x + player.facing * 230, 46, GAME_WIDTH - 46);
    player.inv = Math.max(player.inv, 0.35);
    const nearX = Math.min(startX, player.x);
    const farX = Math.max(startX, player.x);
    state.enemies.forEach((enemy) => {
      if (enemy.dead) return;
      const body = enemyHurtboxHalfWidth(enemy);
      if (enemy.x < nearX - 12 - body || enemy.x > farX + 12 + body
        || Math.abs(enemy.lane - startLane) >= 0.62) return;
      damageEnemy(state, enemy, VEXA_SKILLS.shadowBlink.damage, startFacing, false, 6);
      if (!enemy.dead) applyHex(state, enemy);
    });
    // The supplied sheet runs swirl -> streak -> dash blur -> mirage -> fade.
    addSkillEffect(state, 'shadowBlink', startX, startLane, startFacing, 0.8, 0, true);
    addSkillEffect(state, 'shadowBlink', player.x, player.lane, startFacing, 0.8, 0, true);
    burst(state, player.x, groundY(player.lane) - 65, '#c084fc', 18, 180);
    floatText(state, player.x, groundY(player.lane) - 155, 'Shadow Blink!', '#e9d5ff');
    return;
  }
  if (skill === 'crescentSweep') {
    // Twin phantom crescents launch lane-offset and curve home across the lane.
    [-CRESCENT_SWEEP.laneOffset, CRESCENT_SWEEP.laneOffset].forEach((laneOffset) => {
      addSkillEffect(
        state, 'crescentSweep', player.x + player.facing * 40,
        clamp(player.lane + laneOffset, 0, 2), player.facing,
        CRESCENT_SWEEP.duration, 0, false, [], VEXA_SKILLS.crescentSweep.damage, 12,
      );
    });
    burst(state, player.x + player.facing * 80, groundY(player.lane) - 70, '#c084fc', 16, 180);
    floatText(state, player.x, groundY(player.lane) - 155, 'Crescent Sweep!', '#e9d5ff');
    return;
  }
  if (skill === 'sigilSpread') {
    // Azure Dragon Sphere: a compressed piercing orb down the lane that
    // detonates in a starburst at heavy (boss) contact or max range.
    const empowered = consumeJoruxEmpower(state);
    const mult = joruxDmgMult(state, empowered);
    addSkillEffect(state, 'joruxSigilVolley', player.x + player.facing * 80, player.lane, player.facing, 0.3, 0, true);
    const orbIndex = state.effects.length;
    addSkillEffect(
      state, 'joruxDragonOrb', player.x + player.facing * 70, player.lane, player.facing,
      JORUX_TUNING.orbDurationSec, 0, false, [],
      Math.round(JORUX_TUNING.orbDamage * mult + (player.level - 1) * 2), 12,
    );
    const orb = state.effects[orbIndex];
    orb.detonateDamage = Math.round(JORUX_TUNING.orbExplodeDamage * mult + (player.level - 1) * 3.5);
    orb.radius = Math.round(JORUX_TUNING.orbExplodeRadius * (empowered ? JORUX_TUNING.empoweredRadiusMult : 1));
    orb.momentumGranted = empowered; // detonation remembers the empowerment (pillars)
    burst(state, player.x + player.facing * 60, groundY(player.lane) - 58, '#38bdf8', 16, 175);
    floatText(state, player.x, groundY(player.lane) - 145, 'Azure Dragon Sphere!', '#38bdf8');
    return;
  }
  if (skill === 'rubyLance') {
    // Coiling Dragon Rush: serpent-dragon sprint through enemies (damage
    // reduction during the dash), flying-kick knockback, wake flame pillars.
    const bounds = worldBoundsX(state);
    const empowered = consumeJoruxEmpower(state);
    const mult = joruxDmgMult(state, empowered);
    player.dash = 0.3;
    player.dashCd = Math.max(player.dashCd, 0.35);
    player.inv = Math.max(player.inv, 0.42); // brief damage reduction while rushing
    addSkillEffect(state, 'joruxLanceCharge', player.x + player.facing * 42, player.lane, player.facing, 0.5, 0, true);
    addSkillEffect(
      state, 'joruxLanceBolt', player.x + player.facing * 60, player.lane, player.facing,
      0.3, 0, false, [],
      Math.round(JORUX_TUNING.lanceDamage * mult + (player.level - 1) * 4), 34,
    );
    for (let i = 0; i < 5; i += 1) {
      const px = clamp(player.x + player.facing * (110 + i * 95), bounds.min + 40, bounds.max - 40);
      scheduleJoruxPillar(state, px, player.lane, Math.round(JORUX_TUNING.rushPillarDamage * mult), JORUX_TUNING.rushPillarRadius, 8, 0.1 + i * 0.07);
    }
    burst(state, player.x, groundY(player.lane) - 60, '#38bdf8', 14, 180);
    floatText(state, player.x, groundY(player.lane) - 152, 'Coiling Dragon Rush!', '#38bdf8');
    state.shake = Math.max(state.shake, 4);
    return;
  }
  if (skill === 'crimsonSwap') {
    // Tri-Dragon Barrage: three roaring azure dragon heads fan across the
    // upper, center, and lower lanes with heavy knockback.
    const empowered = consumeJoruxEmpower(state);
    const mult = joruxDmgMult(state, empowered);
    addSkillEffect(state, 'joruxSwapStreak', player.x + player.facing * 90, player.lane, player.facing, 0.7, 0, true);
    const lanes = Array.from(new Set([-1, 0, 1].map((off) => clamp(player.lane + off, 0, 2))));
    const headDmg = Math.round(JORUX_TUNING.dragonHeadDamage * mult + (player.level - 1) * 3);
    const headKb = Math.round(JORUX_TUNING.dragonHeadKnockback * (empowered ? JORUX_TUNING.empoweredRadiusMult : 1));
    lanes.forEach((lane) => {
      addSkillEffect(
        state, 'joruxDragonHead', player.x + player.facing * 80, lane, player.facing,
        JORUX_TUNING.dragonHeadDurationSec, 0, false, [], headDmg, headKb,
      );
    });
    burst(state, player.x + player.facing * 70, groundY(player.lane) - 62, '#38bdf8', 18, 190);
    floatText(state, player.x, groundY(player.lane) - 145, 'Tri-Dragon Barrage!', '#38bdf8');
    state.shake = Math.max(state.shake, 5);
    return;
  }
  if (skill === 'sovereignsAuthority') {
    const gcfg = GWYN_DAMAGE[state.mode === 'arena' ? 'pvp' : 'pve'];
    const centerX = player.x + player.facing * 200;
    const domainMult = (player.gwynDomainTimer ?? 0) > 0 ? 1 + gcfg.s3DomainSoldierAtkBonus : 1;
    addSkillEffect(state, 'sovereignsAuthority', centerX, player.lane, player.facing, 0.72, 0, true);
    state.enemies.forEach((e) => {
      if (e.dead) return;
      if (Math.abs(e.x - centerX) <= 260 && Math.abs(e.lane - player.lane) <= 1.2) {
        e.x = e.x + (centerX - e.x) * 0.65;
        e.stun = Math.max(e.stun ?? 0, e.kind === 'boss' ? 0.55 : 1.15);
        damageEnemy(state, e, Math.round(gcfg.s1Authority * domainMult), player.facing, true, 18);
      }
    });
    burst(state, centerX, groundY(player.lane) - 36, '#22d3ee', 20, 210);
    floatText(state, centerX, groundY(player.lane) - 130, 'Kneel.', '#67e8f9');
    state.shake = Math.max(state.shake, 9);
    return;
  }
  if (skill === 'shadowExchange') {
    const gcfg = GWYN_DAMAGE[state.mode === 'arena' ? 'pvp' : 'pve'];
    const bounds = worldBoundsX(state);
    const domainMult = (player.gwynDomainTimer ?? 0) > 0 ? 1 + gcfg.s3DomainSoldierAtkBonus : 1;
    const target = state.enemies
      .filter((e) => !e.dead && Math.abs(e.x - player.x) <= 460)
      .sort((a, b) => Math.abs(a.x - player.x) - Math.abs(b.x - player.x))[0];
    const originX = player.x;
    addSkillEffect(state, 'shadowExchange', originX, player.lane, player.facing, 0.52, 0, true);
    if (target) {
      player.x = clamp(target.x + (target.x >= originX ? 58 : -58), bounds.min + 60, bounds.max - 60);
      player.lane = target.lane;
      player.facing = target.x < player.x ? -1 : 1;
    } else {
      player.x = clamp(player.x + player.facing * 200, bounds.min + 60, bounds.max - 60);
    }
    player.inv = Math.max(player.inv, 0.32);
    state.enemies.forEach((e) => {
      if (e.dead) return;
      if (Math.abs(e.x - player.x) <= 170 && Math.abs(e.lane - player.lane) <= 1.0) {
        const gcfg = GWYN_DAMAGE[state.mode === 'arena' ? 'pvp' : 'pve'];
        const execBonus = (e.stun ?? 0) > 0 || e.hp < e.maxHp * 0.3 ? 1 + gcfg.s2ExecuteBonus : 1;
        damageEnemy(state, e, Math.round(gcfg.s2Exchange * domainMult * execBonus), player.facing, false, 24);
      }
    });
    burst(state, player.x, groundY(player.lane) - 48, '#22d3ee', 18, 190);
    floatText(state, player.x, groundY(player.lane) - 132, 'Shadow Exchange!', '#38bdf8');
    return;
  }
  if (skill === 'paleDomain') {
    addSkillEffect(state, 'paleDomain', player.x, player.lane, player.facing, 6.0, 0, true);
    player.gwynDomainTimer = 6.0;
    const cap = (player.gwynVanguardTimer ?? 0) > 0 ? 5 : 4;
    player.gwynSoldiers = Math.max(player.gwynSoldiers ?? 0, Math.min(cap, 2));
    const gcfg = GWYN_DAMAGE[state.mode === 'arena' ? 'pvp' : 'pve'];
    state.enemies.forEach((e) => {
      if (e.dead) return;
      if (Math.abs(e.x - player.x) <= 320 && Math.abs(e.lane - player.lane) <= 1.5) {
        e.slow = Math.max(e.slow, 4.0);
        if (gcfg.s3DomainFlat > 0) {
          damageEnemy(state, e, gcfg.s3DomainFlat, Math.sign(e.x - player.x) || player.facing, true, 16);
        }
      }
    });
    burst(state, player.x, groundY(player.lane) - 34, '#0f172a', 26, 220);
    burst(state, player.x, groundY(player.lane) - 44, '#22d3ee', 22, 200);
    floatText(state, player.x, groundY(player.lane) - 142, 'Pale Domain · +35% ATK', '#67e8f9');
    return;
  }
  if (skill === 'herbTonicToss') {
    const targetX = player.x + player.facing * 200;
    addSkillEffect(state, 'herbTonicToss', player.x + player.facing * 36, player.lane, player.facing, 1.35, 0, false);
    const heal = Math.max(4, Math.round(player.maxHp * 0.08));
    player.hp = Math.min(player.maxHp, player.hp + heal);
    state.enemies.forEach((e) => {
      if (e.dead) return;
      if (Math.abs(e.x - targetX) <= 135 && Math.abs(e.lane - player.lane) <= 0.9) {
        e.slow = Math.max(e.slow, 2.4);
        damageEnemy(state, e, 16, player.facing, true, 10);
      }
    });
    burst(state, targetX, groundY(player.lane) - 35, '#4ade80', 16, 150);
    floatText(state, targetX, groundY(player.lane) - 110, `Herb Tonic · +${heal}`, '#86efac');
    return;
  }
  if (skill === 'vineWard') {
    addSkillEffect(state, 'vineWard', player.x, player.lane, player.facing, 0.95, 0, true);
    player.astaWardTimer = Math.max(player.astaWardTimer ?? 0, 3.5);
    player.webSnareTimer = 0;
    player.poisonTimer = 0;
    player.weakenTimer = 0;
    player.inv = Math.max(player.inv, 0.35);
    state.enemies.forEach((e) => {
      if (e.dead) return;
      if (Math.abs(e.x - player.x) <= 165 && Math.abs(e.lane - player.lane) <= 1.0) {
        damageEnemy(state, e, 14, Math.sign(e.x - player.x) || player.facing, true, 32);
      }
    });
    burst(state, player.x, groundY(player.lane) - 48, '#22c55e', 18, 165);
    floatText(state, player.x, groundY(player.lane) - 130, 'Vine Ward!', '#86efac');
    return;
  }
  if (skill === 'cloverBreeze') {
    addSkillEffect(state, 'cloverBreeze', player.x + player.facing * 50, player.lane, player.facing, 0.85, 0, false);
    const heal = Math.max(8, Math.round(player.maxHp * 0.2));
    player.hp = Math.min(player.maxHp, player.hp + heal);
    addEnergy(state, 15);
    state.enemies.forEach((e) => {
      if (e.dead) return;
      if (Math.abs(e.x - (player.x + player.facing * 140)) <= 220 && Math.abs(e.lane - player.lane) <= 1.2) {
        damageEnemy(state, e, 18, player.facing, true, 36);
      }
    });
    burst(state, player.x + player.facing * 80, groundY(player.lane) - 55, '#a7f3d0', 22, 185);
    floatText(state, player.x, groundY(player.lane) - 135, `Clover Breeze · +${heal} HP`, '#6ee7b7');
    return;
  }
  if (skill === 'blossomSnare') {
    // Smart-lock nearest enemy within 520px inside worldBoundsX and pull nearby demons inward!
    const bounds = worldBoundsX(state);
    const lockDist = (e: EnemyStateData) => Math.hypot(e.x - player.x, (e.lane - player.lane) * 90);
    const lock = nearestBy(state.enemies, lockDist, (e) => !e.dead && Math.abs(e.x - player.x) <= 520, 1)[0];
    const centerX = lock
      ? clamp(lock.x, bounds.min + 60, bounds.max - 60)
      : clamp(player.x + player.facing * 240, bounds.min + 60, bounds.max - 60);
    const centerLane = lock ? lock.lane : player.lane;
    const dmg = Math.round(HANA_SKILLS.blossomSnare.damage + (player.level - 1) * 3.5);
    addSkillEffect(state, 'blossomSnare', centerX, centerLane, player.facing, 1.15, 0, true);
    state.enemies.forEach((enemy) => {
      if (enemy.dead) return;
      if (bodyGapFrom(enemy, centerX, centerLane) <= 180) {
        if (enemy.kind !== 'boss') {
          enemy.x += (centerX - enemy.x) * 0.45;
          enemy.lane = Math.round((enemy.lane + centerLane) / 2);
        }
        enemy.slow = Math.max(enemy.slow, 2.0);
        damageEnemy(state, enemy, dmg, Math.sign(enemy.x - centerX) || player.facing, true);
      }
    });
    burst(state, centerX, groundY(centerLane) - 40, '#f472b6', 22, 175);
    floatText(state, centerX, groundY(centerLane) - 140, 'Blossom Snare!', '#fbcfe8');
    return;
  }
  if (skill === 'starfallRibbon') {
    // Wide 3-lane sakura-gold ribbon wave shredding rushing waves!
    const dmg = Math.round(HANA_SKILLS.starfallRibbon.damage + (player.level - 1) * 4);
    addSkillEffect(state, 'starfallRibbon', player.x + player.facing * 45, 1, player.facing, 0.72, 0, true);
    state.enemies.forEach((enemy) => {
      if (enemy.dead) return;
      const dx = (enemy.x - player.x) * player.facing;
      const body = enemyHurtboxHalfWidth(enemy);
      if (dx >= -40 - body && dx <= 490 + body) {
        damageEnemy(state, enemy, dmg, player.facing, true);
        burst(state, enemy.x, groundY(enemy.lane) - 60, '#fde68a', 8, 130);
      }
    });
    burst(state, player.x + player.facing * 90, groundY(player.lane) - 68, '#f9a8d4', 18, 200);
    floatText(state, player.x, groundY(player.lane) - 150, 'Starfall Ribbon!', '#fde68a');
    return;
  }
  if (skill === 'dreamstepBloom') {
    // Invulnerable blink leaving behind a blooming rune burst + energy refill!
    const originX = player.x;
    const originLane = player.lane;
    const bounds = worldBoundsX(state);
    player.x = clamp(player.x + player.facing * 185, bounds.min + 40, bounds.max - 40);
    player.inv = Math.max(player.inv, 0.42);
    addEnergy(state, 8); // rebalance: 14 → 8 base energy refill
    const dmg = Math.round(HANA_SKILLS.dreamstepBloom.damage + (player.level - 1) * 3);
    addSkillEffect(state, 'dreamstepBloom', originX, originLane, player.facing, 0.9, 0, true);
    state.enemies.forEach((enemy) => {
      if (enemy.dead) return;
      if (bodyGapFrom(enemy, originX, originLane) <= 155) {
        damageEnemy(state, enemy, dmg, Math.sign(enemy.x - originX) || player.facing, true);
      }
    });
    burst(state, originX, groundY(originLane) - 55, '#f472b6', 18, 165);
    burst(state, player.x, groundY(player.lane) - 55, '#fde68a', 12, 135);
    floatText(state, player.x, groundY(player.lane) - 145, 'Dreamstep Bloom!', '#fbcfe8');
    return;
  }
  if (skill === 'hallOfMirrors') {
    // Three mirage clones fan out around Vexa and detonate in sequence.
    const offsets = [
      { dx: -150, laneOffset: -1 },
      { dx: 30, laneOffset: 0 },
      { dx: 170, laneOffset: 1 },
    ];
    offsets.forEach((offset, index) => {
      spawnDecoy(
        state,
        player.x + offset.dx * player.facing,
        clamp(player.lane + offset.laneOffset, 0, 2),
        player.facing,
        VEXA_DECOYS.mirrors.duration + index * VEXA_DECOYS.mirrors.step,
        VEXA_DECOYS.mirrors.damage,
        VEXA_DECOYS.mirrors.radius,
        VEXA_DECOYS.mirrors.slowDuration,
      );
    });
    addSkillEffect(state, 'hallOfMirrors', player.x, player.lane, player.facing, 1.0, 0, true);
    if (state.pet) state.pet.syncTimer = Math.max(state.pet.syncTimer, 0.9);
    // Grimm's Eclipse Howl empowers the freshly conjured decoys when off ICD.
    triggerResonance(state);
    burst(state, player.x, groundY(player.lane) - 70, '#c084fc', 24, 200);
    floatText(state, player.x, groundY(player.lane) - 155, 'Hall of Mirrors!', '#e9d5ff');
    return;
  }
  if (skill === 'seismicCounter') {
    // Brace: crossed Spirit-Fists loop (atlas frames 0-3) for the whole guard
    // window; blocking a hit inside it negates it and jumps to the counter-slam (hurtPlayer).
    player.guardTimer = SEISMIC_COUNTER.guardWindow;
    addSkillEffect(state, skill, player.x, player.lane, player.facing, SEISMIC_COUNTER.guardWindow, 0, false, [], 0);
    floatText(state, player.x, groundY(player.lane) - 155, 'Seismic Counter · brace!', '#6ee7b7');
    return;
  }
  if (skill === 'earthAegis') {
    // Activation frames 0-3 play first; the shield itself goes live on frame 3
    // (updateSkills), and Pebble's resonance follows on the frame-8 sync flash.
    addSkillEffect(
      state, skill, player.x, player.lane, player.facing,
      EARTH_AEGIS.activationDelay + EARTH_AEGIS.duration + EARTH_AEGIS.expiryDuration, 0, false, [], 0,
    );
    if (state.pet) state.pet.syncTimer = Math.max(state.pet.syncTimer, 0.9);
    burst(state, player.x, groundY(player.lane) - 70, '#34d399', 20, 170);
    floatText(state, player.x, groundY(player.lane) - 155, 'Earth-Spirit Aegis!', '#6ee7b7');
    return;
  }
  addSkillEffect(state, skill, player.x + player.facing * 45, player.lane, player.facing, 1.1);
  floatText(state, player.x, groundY(player.lane) - 155, 'Dragon’s Breath!', '#ffad66');
}

function cloneEffectOwner(state: GameState, effect: SkillEffect): EnemyStateData | undefined {
  return state.enemies.find((enemy) => enemy.id === effect.hostileOwnerId && !enemy.dead && enemy.heroId);
}

function cloneScaledDamage(state: GameState, amount: number): number {
  return Math.max(1, Math.round(amount * dojoHeroDifficultyOf(state).dmgMult));
}

/** PvP v3: a Vexa clone banks a Hex stack on the player per landed hit (max 3). */
function addCloneHexStacks(state: GameState, ownerId?: number): void {
  if (ownerId === undefined) return;
  const owner = state.enemies.find((enemy) => enemy.id === ownerId && !enemy.dead && enemy.heroId === 'vexa');
  if (!owner) return;
  owner.cloneHexStacks = Math.min(VEXA_HEX.maxStacks, (owner.cloneHexStacks ?? 0) + 1);
  owner.cloneHexTimer = VEXA_HEX.duration;
  // Mirror onto the player so the brand they are fighting is visible on their hero.
  state.player.cloneHexStacks = owner.cloneHexStacks;
  state.player.cloneHexTimer = owner.cloneHexTimer;
}

// --- PvP v4: hero-clone marks on the PLAYER (mirrors the demon-side systems) ---

function applyPlayerIgnite(state: GameState, duration: number, stacks = 1, addStack = false): void {
  const player = state.player;
  const wasBurning = (player.cloneIgniteTimer ?? 0) > 0;
  const current = player.cloneIgniteStacks ?? 0;
  player.cloneIgniteTimer = Math.max(player.cloneIgniteTimer ?? 0, duration);
  player.cloneIgniteStacks = addStack && wasBurning
    ? Math.min(3, current + 1)
    : Math.max(current, stacks);
}

function applyPlayerStatic(state: GameState, stacks = 1): void {
  const player = state.player;
  player.cloneStaticStacks = Math.min(STATIC_CAP, (player.cloneStaticStacks ?? 0) + Math.max(1, stacks));
  player.cloneStaticTimer = STATIC_DURATION;
}

function applyPlayerThread(state: GameState, stacks = 1): void {
  const player = state.player;
  player.cloneThreadStacks = Math.min(SPIRIT_THREAD.maxStacks, (player.cloneThreadStacks ?? 0) + stacks);
  player.cloneThreadTimer = SPIRIT_THREAD.duration;
}

function playerThreadStacks(state: GameState): number {
  const player = state.player;
  return (player.cloneThreadTimer ?? 0) > 0
    ? Math.min(SPIRIT_THREAD.maxStacks, player.cloneThreadStacks ?? 0)
    : 0;
}

function consumePlayerThreads(state: GameState): number {
  const stacks = playerThreadStacks(state);
  state.player.cloneThreadStacks = 0;
  state.player.cloneThreadTimer = 0;
  return stacks;
}

/** Ward purification (PvP v4): clear every clone mark off the player; true if any were present. */
function clearPlayerCloneMarks(state: GameState): boolean {
  const player = state.player;
  const had = (player.cloneIgniteStacks ?? 0) > 0 || (player.cloneStaticStacks ?? 0) > 0
    || playerThreadStacks(state) > 0 || (player.cloneEarthMarkTimer ?? 0) > 0
    || (player.cloneStunTimer ?? 0) > 0;
  player.cloneIgniteStacks = 0;
  player.cloneIgniteTimer = 0;
  player.cloneIgniteTickAcc = 0;
  player.cloneStaticStacks = 0;
  player.cloneStaticTimer = 0;
  player.cloneThreadStacks = 0;
  player.cloneThreadTimer = 0;
  player.cloneEarthMarkTimer = 0;
  player.cloneStunTimer = 0;
  return had;
}

function updateSkills(state: GameState, dt: number): void {
  const player = state.player;
  state.effects.forEach((effect) => {
    effect.time += dt;
    if (effect.kind === 'legionOfAsh' && !effect.hostile) {
      const p = state.player;
      const gcfg = GWYN_DAMAGE[state.mode === 'arena' ? 'pvp' : 'pve'];
      const domainMult = (p.gwynDomainTimer ?? 0) > 0 ? 1 + gcfg.s3DomainSoldierAtkBonus : 1;
      // Hit 2 (F08, 0.79s): Shadow Knights surge
      if (effect.pulse < 1 && effect.time >= 0.79) {
        effect.pulse = 1;
        state.enemies.forEach((e) => {
          if (!e.dead && Math.abs(e.x - p.x) <= LEGION_OF_ASH.radius) {
            damageEnemy(state, e, Math.max(1, Math.round(gcfg.s4Hits[1] * domainMult)), Math.sign(e.x - p.x) || p.facing, false, 16);
          }
        });
        burst(state, p.x, groundY(p.lane) - 42, '#22d3ee', 18, 220);
      }
      // Hit 3 (F10, 1.07s): Shadow Marshal Cleave + 80ms heavy hitstop + 13px shake
      if (effect.pulse < 2 && effect.time >= 1.07) {
        effect.pulse = 2;
        state.enemies.forEach((e) => {
          if (!e.dead && Math.abs(e.x - p.x) <= LEGION_OF_ASH.radius + 80) {
            e.stun = Math.max(e.stun ?? 0, e.kind === 'boss' ? 0.8 : 1.4);
            damageEnemy(state, e, Math.max(1, Math.round(gcfg.s4Hits[2] * domainMult)), Math.sign(e.x - p.x) || p.facing, false, 34);
          }
        });
        burst(state, p.x, groundY(p.lane) - 65, '#67e8f9', 26, 280);
        state.shake = Math.max(state.shake, 13);
        state.hitStop = Math.max(state.hitStop, 0.08);
      }
      // Hit 4 (F11, 1.16s): Crater Detonation + Vanguard summon + full Soldier refresh
      if (effect.pulse < 3 && effect.time >= 1.16) {
        effect.pulse = 3;
        if (!state.shadowSoldiers) state.shadowSoldiers = [];
        state.shadowSoldiers.forEach((s) => {
          if (s.phase !== 'death') {
            s.hp = s.maxHp;
            s.life = 12;
          }
        });
        while (state.shadowSoldiers.filter((s) => s.phase !== 'death').length < 4) {
          const offset = (state.shadowSoldiers.length - 1.5) * 90;
          state.shadowSoldiers.push({
            id: state.nextEnemyId++,
            x: p.x + offset,
            lane: p.lane,
            facing: p.facing >= 0 ? 1 : -1,
            hp: Math.round(p.maxHp * 0.6),
            maxHp: Math.round(p.maxHp * 0.6),
            phase: 'spawn',
            phaseTime: 0,
            life: 12,
            hit1Done: false,
            hit2Done: false,
            deathBurstDone: false,
          });
        }
        p.gwynSoldiers = state.shadowSoldiers.filter((s) => s.phase !== 'death').length;
        p.gwynVanguardTimer = LEGION_OF_ASH.vanguardDuration;
        p.gwynAshStacks = Math.min(8, (p.gwynAshStacks ?? 0) + 3);
        state.enemies.forEach((e) => {
          if (!e.dead && Math.abs(e.x - p.x) <= LEGION_OF_ASH.radius) {
            damageEnemy(state, e, Math.max(1, Math.round(gcfg.s4Hits[3] * domainMult)), Math.sign(e.x - p.x) || p.facing, false, 40);
          }
        });
        burst(state, p.x, groundY(p.lane) - 55, '#fbbf24', 18, 220);
        floatText(state, p.x, groundY(p.lane) - 148, 'Vanguard Arises!', '#fbbf24');
      }
      return;
    }
    if (effect.kind === 'voltDash') {
      if (effect.time < effect.delay) return;
      effect.x += effect.facing * 1250 * dt;
      state.enemies.forEach((enemy) => {
        if (enemy.dead || effect.hits.includes(enemy.id)) return;
        const dx = (enemy.x - effect.x) * effect.facing;
        const body = enemyHurtboxHalfWidth(enemy);
        if (dx > -60 - body && dx < 82 + body && Math.abs(enemy.lane - effect.lane) < 0.62) {
          const hadStatic = staticStackCount(enemy) > 0;
          effect.hits.push(enemy.id);
          damageEnemy(state, enemy, ZEKO_SKILLS.voltDash.damage, effect.facing, false, 12);
          if (!effect.momentumGranted) {
            effect.momentumGranted = true;
            gainSkillMomentum(state);
          }
          if (!enemy.dead) applyStatic(state, enemy, 2, true);
          if (hadStatic && !effect.hit) {
            effect.hit = true;
            // Silent on purpose. Dashing into an already-charged demon every
            // 1.5s fired this line every 1.5s, so the feed was nothing but
            // "cooldown refund" - noise louder than the 0.6s it refunds. The
            // HUD cooldown sweep already shows the dash coming back early.
            player.voltDashCd *= 0.7;
          }
          burst(state, enemy.x, groundY(enemy.lane) - 55, '#67e8f9', 10, 140);
        }
      });
    } else if (effect.kind === 'stormbellSpin' && effect.hostile) {
      const owner = cloneEffectOwner(state, effect);
      if (!owner) { effect.time = effect.duration; return; }
      effect.x = owner.x;
      effect.lane = owner.lane;
      effect.facing = Math.sign(player.x - owner.x) || effect.facing;
      if (effect.time >= 0.1) {
        effect.pulse -= dt;
        if (effect.pulse <= 0) {
          effect.pulse = 0.22;
          const distance = Math.hypot(player.x - effect.x, (player.lane - effect.lane) * 85);
          if (distance < 165) {
            hurtPlayer(state, cloneScaledDamage(state, ZEKO_SKILLS.stormbellSpin.damage));
            applyPlayerStatic(state, 1);
            burst(state, player.x, groundY(player.lane) - 50, '#f6d58a', 8, 120);
          }
        }
      }
    } else if (effect.kind === 'stormbellSpin') {
      effect.x = player.x;
      effect.lane = player.lane;
      effect.facing = player.facing;
      if (effect.time >= 0.1) {
        effect.pulse -= dt;
        if (effect.pulse <= 0) {
          effect.pulse = 0.22;
          state.enemies.forEach((enemy) => {
            if (enemy.dead) return;
            // Lane-bound on purpose: the storm lands in his lane, the same band
            // the renderer draws. The old 165px circle quietly reached ±1.9 lanes.
            if (Math.abs(enemy.lane - effect.lane) <= 0.5
              && Math.abs(enemy.x - effect.x) <= 165 + enemyHurtboxHalfWidth(enemy)) {
              const direction = Math.sign(enemy.x - effect.x) || effect.facing;
              damageEnemy(state, enemy, ZEKO_SKILLS.stormbellSpin.damage, direction, false, 18);
              if (!effect.momentumGranted) {
                effect.momentumGranted = true;
                gainSkillMomentum(state);
              }
              if (!enemy.dead) {
                applyStatic(state, enemy, 1, true);
                if (enemy.kind !== 'boss' && enemy.kind !== 'armored') {
                  enemy.x = clamp(enemy.x + direction * 24, 50, GAME_WIDTH - 50);
                }
              }
              burst(state, enemy.x, groundY(enemy.lane) - 50, '#f6d58a', 8, 120);
            }
          });
        }
      }
      if (effect.time < 0.35) player.inv = Math.max(player.inv, 0.12);
    } else if (effect.kind === 'hexBolt' && effect.hostile) {
      // Clone-cast bolt (Dojo PvP prep): contact with the player ends it.
      effect.x += effect.facing * HEX_BOLT.speed * dt;
      const pdx = (player.x - effect.x) * effect.facing;
      if (!effect.hits.includes(-1) && pdx > -HEX_BOLT.contactBehind && pdx < HEX_BOLT.contactAhead
        && Math.abs(player.lane - effect.lane) < 0.62) {
        effect.hits.push(-1);
        effect.hit = true;
        hurtPlayer(state, effect.damage ?? 10);
        addCloneHexStacks(state, effect.hostileOwnerId);
        addSkillEffect(state, 'hexBoltHit', player.x, player.lane, effect.facing,
          VEXA_BOLT_FRAMES.hexBoltHit.duration, 0, true);
        burst(state, player.x, groundY(player.lane) - 60, '#c084fc', 6, 120);
        effect.time = effect.delay + effect.duration;
      }
    } else if (effect.kind === 'hexBolt') {
      effect.x += effect.facing * HEX_BOLT.speed * dt;
      const spent = effect.hits.length >= HEX_BOLT.pierce;
      state.enemies.forEach((enemy) => {
        if (enemy.dead || spent || effect.hits.includes(enemy.id)) return;
        const dx = (enemy.x - effect.x) * effect.facing;
        const body = enemyHurtboxHalfWidth(enemy);
        if (dx <= -HEX_BOLT.contactBehind - body || dx >= HEX_BOLT.contactAhead + body
          || Math.abs(enemy.lane - effect.lane) >= 0.62) return;
        effect.hits.push(enemy.id);
        damageEnemy(state, enemy, effect.damage ?? 10, effect.facing, false, effect.knockback ?? 9);
        // Every landed bolt feeds +4 Energy and refreshes the Hex brand.
        addEnergy(state, HEX_BOLT.energyPerHit);
        if (!enemy.dead) applyHex(state, enemy);
        // Row 2 of the bolt sheet anchors the impact + Hex tag over the demon (also on lethal hits so audio always fires).
        addSkillEffect(state, 'hexBoltHit', enemy.x, enemy.lane, effect.facing,
          VEXA_BOLT_FRAMES.hexBoltHit.duration, 0, true);
        burst(state, enemy.x, groundY(enemy.lane) - 55, '#c084fc', 6, 110);
      });
      // Nothing in its path: the bolt breaks apart at max range (row 3).
      if (effect.hits.length === 0 && effect.time + dt >= effect.delay + effect.duration) {
        addSkillEffect(state, 'hexBoltFade', effect.x, effect.lane, effect.facing,
          VEXA_BOLT_FRAMES.hexBoltFade.duration, 0, true);
      }
    } else if (effect.kind === 'crescentSweep' && effect.hostile) {
      effect.x += effect.facing * CRESCENT_SWEEP.speed * dt;
      effect.lane += clamp(player.lane - effect.lane, -CRESCENT_SWEEP.curveSpeed * dt, CRESCENT_SWEEP.curveSpeed * dt);
      const pdx = (player.x - effect.x) * effect.facing;
      if (!effect.hits.includes(-1) && pdx > -56 && pdx < 76 && Math.abs(player.lane - effect.lane) < 0.62) {
        effect.hits.push(-1);
        hurtPlayer(state, cloneScaledDamage(state, effect.damage ?? VEXA_SKILLS.crescentSweep.damage));
        addCloneHexStacks(state, effect.hostileOwnerId);
        burst(state, player.x, groundY(player.lane) - 55, '#c084fc', 8, 140);
      }
    } else if (effect.kind === 'crescentSweep') {
      effect.x += effect.facing * CRESCENT_SWEEP.speed * dt;
      effect.lane += clamp(player.lane - effect.lane, -CRESCENT_SWEEP.curveSpeed * dt, CRESCENT_SWEEP.curveSpeed * dt);
      state.enemies.forEach((enemy) => {
        if (enemy.dead || effect.hits.includes(enemy.id)) return;
        const dx = (enemy.x - effect.x) * effect.facing;
        const body = enemyHurtboxHalfWidth(enemy);
        if (dx <= -56 - body || dx >= 76 + body || Math.abs(enemy.lane - effect.lane) >= 0.62) return;
        effect.hits.push(enemy.id);
        damageEnemy(state, enemy, effect.damage ?? VEXA_SKILLS.crescentSweep.damage, effect.facing, false, effect.knockback ?? 12);
        // Each blade that bites feeds Grimm's Auto-Sync gauge.
        addEnergy(state, CRESCENT_SWEEP.energyPerBlade);
        if (!enemy.dead) {
          applyHex(state, enemy);
          // The sweep disrupts telegraphed attacks and staggers the cleave.
          if (enemy.state === 'windup') {
            enemy.state = 'recover';
            enemy.timer = Math.max(enemy.timer, 0.45);
          }
          enemy.stun = Math.max(enemy.stun ?? 0, enemy.kind === 'boss' ? 0.12 : 0.28);
        }
        burst(state, enemy.x, groundY(enemy.lane) - 55, '#c084fc', 8, 140);
      });
    } else if (effect.kind === 'spiritFistBarrage' && effect.hostile) {
      const owner = cloneEffectOwner(state, effect);
      if (!owner) { effect.time = effect.duration; return; }
      effect.facing = Math.sign(player.x - owner.x) || effect.facing;
      effect.x = owner.x + effect.facing * SPIRIT_FIST_BARRAGE.anchorOffset;
      effect.lane = owner.lane;
    } else if (effect.kind === 'spiritFistBarrage') {
      // Phase-timed front cone (see SPIRIT_FIST_BARRAGE): the spectral fists
      // anchor just ahead of Theo — facing locked at cast, riding with him as
      // he moves — and only bite on their sheet beats. Frames 0-2 are pure
      // startup, 3/5/7 are stagger ticks, frame 10 is the heavy finisher,
      // and frames 12-15 are recovery with the hitbox off.
      effect.x = player.x + effect.facing * SPIRIT_FIST_BARRAGE.anchorOffset;
      effect.lane = player.lane;
      const frame = Math.min(15, Math.floor(effect.time * SPIRIT_FIST_BARRAGE.fps));
      const inCone = (enemy: EnemyStateData, range: number): boolean => {
        const dx = (enemy.x - player.x) * effect.facing;
        const body = enemyHurtboxHalfWidth(enemy);
        return dx >= -SPIRIT_FIST_BARRAGE.backReach - body && dx <= range + body
          && Math.abs(enemy.lane - effect.lane) < SPIRIT_FIST_BARRAGE.laneTolerance;
      };
      for (let beat = effect.pulse + 1; beat <= frame; beat += 1) {
        if (SPIRIT_FIST_BARRAGE.tickFrames.some((tickFrame) => tickFrame === beat)) {
          state.enemies.forEach((enemy) => {
            if (enemy.dead || !inCone(enemy, SPIRIT_FIST_BARRAGE.range)) return;
            damageEnemy(state, enemy, THEO_SKILLS.spiritFistBarrage.damage, effect.facing, false, SPIRIT_FIST_BARRAGE.tickKnockback);
            if (!enemy.dead) {
              enemy.stun = Math.max(enemy.stun ?? 0, enemy.kind === 'boss' ? SPIRIT_FIST_BARRAGE.bossStagger : SPIRIT_FIST_BARRAGE.stagger);
            }
          });
        }
        if (beat === SPIRIT_FIST_BARRAGE.finisherFrame && !effect.hit) {
          effect.hit = true;
          state.enemies.forEach((enemy) => {
            if (enemy.dead || !inCone(enemy, SPIRIT_FIST_BARRAGE.finisherRange)) return;
            damageEnemy(state, enemy, SPIRIT_FIST_BARRAGE.finisherDamage, effect.facing, false, SPIRIT_FIST_BARRAGE.finisherKnockback);
            if (!enemy.dead) {
              enemy.stun = Math.max(enemy.stun ?? 0, enemy.kind === 'boss' ? SPIRIT_FIST_BARRAGE.bossFinisherStagger : SPIRIT_FIST_BARRAGE.finisherStagger);
            }
          });
          burst(state, player.x + effect.facing * 150, groundY(effect.lane) - 60, '#34d399', 20, 230);
          state.shake = Math.max(state.shake, 5);
        }
      }
      effect.pulse = frame;
    } else if (effect.kind === 'golemAwakening' && effect.hostile) {
      const frame = Math.min(15, Math.floor(effect.time * GOLEM_AWAKENING.fps));
      const playerInRadius = Math.hypot(player.x - effect.x, (player.lane - effect.lane) * 85) <= GOLEM_AWAKENING.radius;
      for (let beat = effect.pulse + 1; beat <= frame; beat += 1) {
        if (beat === GOLEM_AWAKENING.firstHitFrame && playerInRadius) {
          hurtPlayer(state, cloneScaledDamage(state, GOLEM_AWAKENING.damage));
          burst(state, effect.x, groundY(effect.lane) - 40, '#34d399', 24, 230);
        }
        if (beat === GOLEM_AWAKENING.quakeFrame) {
          burst(state, effect.x, groundY(effect.lane) - 40, '#34d399', 36, 260);
          state.shake = 22;
        }
        if (beat === GOLEM_AWAKENING.quakeTickFrame && playerInRadius) {
          hurtPlayer(state, cloneScaledDamage(state, GOLEM_AWAKENING.quakeTickDamage));
          burst(state, effect.x, groundY(effect.lane) - 35, '#34d399', 16, 200);
        }
      }
      effect.pulse = frame;
    } else if (effect.kind === 'golemAwakening') {
      const frame = Math.min(15, Math.floor(effect.time * GOLEM_AWAKENING.fps));
      for (let beat = effect.pulse + 1; beat <= frame; beat += 1) {
        if (beat === GOLEM_AWAKENING.quakeFrame) {
          // Frame 8: emerald beam + gold burst — Pebble syncs, resonance fires, heavy shake.
          if (state.pet) state.pet.syncTimer = Math.max(state.pet.syncTimer, 1.5);
          triggerResonance(state);
          burst(state, effect.x, groundY(effect.lane) - 40, '#34d399', 36, 260);
          burst(state, effect.x, groundY(effect.lane) - 40, '#a7f3d0', 22, 190);
          state.shake = 22;
        }
        if (beat === GOLEM_AWAKENING.quakeTickFrame) {
          // Frame 11: the fissured earth vents one last jade-lightning tick.
          state.enemies.forEach((enemy) => {
            if (enemy.dead) return;
            const distance = bodyGapFrom(enemy, effect.x, effect.lane);
            if (distance > GOLEM_AWAKENING.radius) return;
            const direction = Math.sign(enemy.x - effect.x) || effect.facing;
            damageEnemy(state, enemy, GOLEM_AWAKENING.quakeTickDamage, direction, false, 4);
          });
          burst(state, effect.x, groundY(effect.lane) - 35, '#34d399', 16, 200);
          state.shake = Math.max(state.shake, 8);
        }
      }
      effect.pulse = frame;
    } else if (effect.kind === 'earthAegis' && effect.hostile) {
      const owner = cloneEffectOwner(state, effect);
      if (!owner) { effect.time = effect.duration; return; }
      effect.x = owner.x;
      effect.lane = owner.lane;
      effect.facing = Math.sign(player.x - owner.x) || effect.facing;
      if (!effect.hit && effect.time >= EARTH_AEGIS.activationDelay) {
        effect.hit = true;
        owner.cloneShield = EARTH_AEGIS.shield;
        owner.cloneShieldTimer = EARTH_AEGIS.duration;
        burst(state, owner.x, groundY(owner.lane) - 60, '#34d399', 14, 150);
      }
    } else if (effect.kind === 'earthAegis') {
      // The orb rides centered on Theo. Facing follows him so the frame-9
      // deflect flash mirrors to his guard side — frozen during the flash at
      // the absorbing attack's side, and once the break frames take over.
      effect.x = player.x;
      effect.lane = player.lane;
      const phase = effect.damage ?? 0;
      const deflecting = phase === 1 && effect.time - effect.pulse < EARTH_AEGIS.deflectDuration;
      if (phase !== 2 && !deflecting) effect.facing = player.facing;
      if (!effect.hit && effect.time >= EARTH_AEGIS.activationDelay) {
        // Frame 3: the runic plates lock shut — shield (and Pebble resonance) goes live.
        effect.hit = true;
        player.aegisShield = EARTH_AEGIS.shield;
        player.aegisTimer = EARTH_AEGIS.duration;
        triggerResonance(state);
      }
    } else if (effect.kind === 'seismicCounter' && effect.hostile) {
      const owner = cloneEffectOwner(state, effect);
      if ((effect.damage ?? 0) === 0) {
        if (!owner) { effect.time = effect.duration; return; }
        effect.x = owner.x;
        effect.lane = owner.lane;
        effect.facing = Math.sign(player.x - owner.x) || effect.facing;
      } else if (!effect.hit && effect.time >= SEISMIC_COUNTER.slamDelay) {
        effect.hit = true;
        const pdx = (player.x - effect.x) * effect.facing;
        if (pdx >= -SEISMIC_COUNTER.backReach && pdx <= SEISMIC_COUNTER.forwardReach
          && Math.abs(player.lane - effect.lane) < SEISMIC_COUNTER.laneTolerance) {
          hurtPlayer(state, cloneScaledDamage(state, THEO_SKILLS.seismicCounter.damage));
        }
        burst(state, effect.x, groundY(effect.lane) - 40, '#34d399', 26, 220);
        state.shake = Math.max(state.shake, 14);
      }
    } else if (effect.kind === 'seismicCounter') {
      if ((effect.damage ?? 0) === 0) {
        // Guard brace: the crossed fists ride with Theo for the whole window
        // (renderer loops atlas frames 0-3); expiring unblocked just fizzles.
        effect.x = player.x;
        effect.lane = player.lane;
        effect.facing = player.facing;
      } else if (!effect.hit && effect.time >= SEISMIC_COUNTER.slamDelay) {
        // Counter-slam impact (atlas frame 8): stone spikes erupt forward of
        // Theo in his lane and launch everything they catch.
        effect.hit = true;
        state.enemies.forEach((enemy) => {
          if (enemy.dead) return;
          const dx = (enemy.x - effect.x) * effect.facing;
          const body = enemyHurtboxHalfWidth(enemy);
          if (dx < -SEISMIC_COUNTER.backReach - body || dx > SEISMIC_COUNTER.forwardReach + body) return;
          if (Math.abs(enemy.lane - effect.lane) >= SEISMIC_COUNTER.laneTolerance) return;
          damageEnemy(state, enemy, THEO_SKILLS.seismicCounter.damage, effect.facing, false, 30);
          if (!enemy.dead) {
            enemy.stun = Math.max(enemy.stun ?? 0, enemy.kind === 'boss' ? SEISMIC_COUNTER.bossStun : SEISMIC_COUNTER.stun);
          }
        });
        burst(state, effect.x, groundY(effect.lane) - 40, '#34d399', 26, 220);
        state.shake = Math.max(state.shake, 14);
      }
    } else if (effect.kind === 'pebbleStone') {
      // Pebble's tossed spirit-stone: spawns on assist frame 2, travels, then
      // marks the first demon it strikes with Earth Mark.
      if (effect.time >= effect.delay) {
        effect.x += effect.facing * PEBBLE_ASSIST_ANIM.speed * dt;
        state.enemies.forEach((enemy) => {
          if (enemy.dead || effect.hit) return;
          const dx = (enemy.x - effect.x) * effect.facing;
          const body = enemyHurtboxHalfWidth(enemy);
          if (dx > -46 - body && dx < 56 + body && Math.abs(enemy.lane - effect.lane) < 0.62) {
            effect.hit = true;
            damageEnemy(state, enemy, effect.damage ?? 0, effect.facing, false, 6);
            if (!enemy.dead) {
              const markCfg = state.pet ? PET_CONFIGS[state.pet.id as PetId] : undefined;
              enemy.earthMark = markCfg ? markCfg.assist.debuffDurationSec : 3;
              if (enemy.kind !== 'boss') enemy.stun = Math.max(enemy.stun ?? 0, 0.18);
              // Row 1: jade burst -> rocky Earth Mark -> ripple -> rune fade.
              addSkillEffect(state, 'pebbleEarthMark', enemy.x, enemy.lane, effect.facing,
                PEBBLE_VFX_FRAMES.pebbleEarthMark.duration, 0, true);
            }
            burst(state, enemy.x, groundY(enemy.lane) - 55, '#6ee7b7', 8, 120);
          }
        });
        if (effect.hit) effect.duration = Math.min(effect.duration, effect.time - effect.delay + 0.05);
      }
    } else if (effect.kind === 'petShot') {
      // Generic companion projectile: flies like Pebble's stone, then applies
      // the equipped pet's assist debuff (chill / vulnerability mark / gust).
      if (effect.time >= effect.delay) {
        effect.x += effect.facing * PEBBLE_ASSIST_ANIM.speed * dt;
        const cfg = state.pet ? PET_CONFIGS[state.pet.id as PetId] : undefined;
        state.enemies.forEach((enemy) => {
          if (enemy.dead || effect.hit) return;
          const dx = (enemy.x - effect.x) * effect.facing;
          const body = enemyHurtboxHalfWidth(enemy);
          if (dx > -46 - body && dx < 56 + body && Math.abs(enemy.lane - effect.lane) < 0.62) {
            effect.hit = true;
            damageEnemy(state, enemy, effect.damage ?? 0, effect.facing, false, 6);
            if (!enemy.dead && cfg) {
              applyPetAssistDebuff(state, enemy, cfg);
              floatText(state, enemy.x, groundY(enemy.lane) - 130, cfg.assist.label ?? cfg.assist.name, cfg.assist.accentColor ?? '#f6d58a');
            }
            burst(state, enemy.x, groundY(enemy.lane) - 55, cfg?.assist.accentColor ?? '#f6d58a', 8, 120);
            addSkillEffect(state, 'petShotHit', enemy.x, enemy.lane, effect.facing, 0.28, 0, true);
          }
        });
        if (effect.hit) effect.duration = Math.min(effect.duration, effect.time - effect.delay + 0.05);
      }
    } else if (effect.kind === 'petShotCast' || effect.kind === 'petShotHit') {
      // Visual-only muzzle flash (Col 0) and impact->fade (Col 2->3) from pet-projectiles-atlas.webp.
    } else if (effect.kind === 'cracklingBarrage' && effect.hostile) {
      if (effect.time < effect.delay) return;
      effect.x += effect.facing * 360 * dt;
      effect.pulse -= dt;
      if (effect.pulse <= 0 && !effect.hits.includes(-1)) {
        const owner = cloneEffectOwner(state, effect);
        const sameSide = !owner || (player.x - owner.x) * effect.facing >= 0;
        const distance = Math.hypot(player.x - effect.x, (player.lane - effect.lane) * 85);
        if (sameSide && distance < 190) {
          effect.hits.push(-1);
          hurtPlayer(state, cloneScaledDamage(state, ZEKO_SKILLS.cracklingBarrage.damage));
          applyPlayerStatic(state, 1);
          burst(state, player.x, groundY(player.lane) - 55, '#67e8f9', 10, 140);
          effect.duration = Math.min(effect.duration, effect.time + 0.12);
        } else {
          effect.pulse = 0.08;
        }
      }
    } else if (effect.kind === 'cracklingBarrage') {
      if (effect.time < effect.delay) return;
      effect.x += effect.facing * 360 * dt;
      // The arcs are live lightning: a ranged shot flying through one is burned
      // out of the air. This is the proactive answer to shooters - 190px of
      // reach and a 0.62s window, paid for with the 7s cooldown rather than with
      // Momentum, so it and the spark guard answer different questions.
      const shots = state.enemyProjectiles;
      if (shots && shots.length > 0) {
        retainInPlace(shots, (shot) => {
          if (Math.abs(shot.lane - effect.lane) > 0.6) return true;
          if (Math.abs(shot.x - effect.x) > 70) return true;
          state.stats.barrageParries += 1;
          burst(state, shot.x, groundY(shot.lane) - 52, '#a5f3fc', 8, 120);
          return false;
        });
      }
      effect.pulse -= dt;
      if (effect.pulse <= 0 && effect.hits.length < 4) {
        // Each arc stays on its own side of Zeko: it only chains to demons
        // on its hemisphere, and its facing never flips on a hit. Without
        // this, the backward arc would latch onto a demon in front, snap
        // back across Zeko, and keep traveling the wrong way.
        const arcDist = (enemy: EnemyStateData) => Math.hypot(enemy.x - effect.x, (enemy.lane - effect.lane) * 85);
        const target = nearestBy(
          state.enemies,
          arcDist,
          (enemy) => !enemy.dead && !effect.hits.includes(enemy.id)
            && (enemy.x - state.player.x) * effect.facing >= 0 && arcDist(enemy) < 190,
          1,
        )[0];
        if (target) {
          const direction = Math.sign(target.x - effect.x) || effect.facing;
          effect.hits.push(target.id);
          // The barrage shoves what it touches: a small push per arc, so a chain
          // walks the pack back a step (4 arcs = ~48px) without being a launcher.
          // Bosses and armored demons plant their feet - 3px is a shrug, not a
          // shove, and they never get walked across the arena by a 7s skill.
          const shove = target.kind === 'boss' || target.kind === 'armored' ? 3 : 12;
          damageEnemy(state, target, ZEKO_SKILLS.cracklingBarrage.damage, direction, false, shove);
          if (!effect.momentumGranted) {
            effect.momentumGranted = true;
            gainSkillMomentum(state);
          }
          if (!target.dead) {
            applyStatic(state, target, 1, true);
            target.slow = Math.max(target.slow, 2.5);
          }
          effect.x = target.x;
          effect.lane = target.lane;
          effect.pulse = 0.14;
          burst(state, target.x, groundY(target.lane) - 55, '#67e8f9', 10, 140);
          if (effect.hits.length >= 4) effect.duration = Math.min(effect.duration, effect.time + 0.12);
        } else {
          effect.pulse = 0.08;
        }
      }
    } else if (effect.kind === 'glacialNova' && !effect.hostile) {
      // Frame-8 touchdown (~0.88s): screen-wide detonation + deep freeze.
      if (!effect.hit && effect.time >= YUKI_FROSTBITE.novaTouchdownAt) {
        effect.hit = true;
        state.enemies.forEach((enemy) => {
          if (enemy.dead) return;
          if (bodyGapFrom(enemy, effect.x, effect.lane) < GLACIAL_NOVA.radius) {
            damageEnemy(state, enemy, GLACIAL_NOVA.damage, effect.facing, false, 9);
            if (!enemy.dead) {
              enemy.slow = Math.max(enemy.slow, 6);
              enemy.freeze = Math.max(enemy.freeze, GLACIAL_NOVA.freeze);
            }
          }
        });
        state.shake = Math.max(state.shake, 18);
        burst(state, effect.x, groundY(effect.lane) - 65, '#b9f4ff', 42, 260);
        floatText(state, effect.x, groundY(effect.lane) - 210, 'GLACIAL NOVA!', '#a5f3fc');
      }
    } else if (effect.kind === 'frostCrescent' && effect.hostile) {
      // Clone-cast crescent (Dojo PvP prep): contact hurts the player.
      effect.x += effect.facing * 620 * dt;
      const pdx = (player.x - effect.x) * effect.facing;
      if (!effect.hit && pdx > -52 && pdx < 72 && Math.abs(player.lane - effect.lane) < 0.62) {
        effect.hit = true;
        hurtPlayer(state, Math.max(1, Math.round(YUKI_SKILLS.frostCrescent.damage * dojoHeroDifficultyOf(state).dmgMult)));
        burst(state, player.x, groundY(player.lane) - 60, '#b9f4ff', 10, 140);
        effect.time = effect.duration;
      }
    } else if (effect.kind === 'frostCrescent') {
      effect.x += effect.facing * 620 * dt;
      state.enemies.forEach((enemy) => {
        if (enemy.dead || effect.hits.includes(enemy.id)) return;
        const dx = (enemy.x - effect.x) * effect.facing;
        const body = enemyHurtboxHalfWidth(enemy);
        if (dx > -52 - body && dx < 72 + body && Math.abs(enemy.lane - effect.lane) < 0.62) {
          effect.hits.push(enemy.id);
          // Piercing wave: lesser demons are shoved back, bosses barely budge.
          damageEnemy(state, enemy, effect.damage ?? YUKI_SKILLS.frostCrescent.damage, effect.facing, true, enemy.kind === 'boss' ? 9 : 22);
          if (!enemy.dead) applyChill(state, enemy, 1);
          burst(state, enemy.x, groundY(enemy.lane) - 55, '#b9f4ff', 8, 110);
        }
      });
    } else if (effect.kind === 'glacialSpire' && effect.hostile) {
      if (!effect.hit && effect.time >= effect.delay) {
        effect.hit = true;
        if (Math.abs(player.x - effect.x) < 62 && Math.abs(player.lane - effect.lane) < 0.58) {
          hurtPlayer(state, cloneScaledDamage(state, YUKI_SKILLS.glacialSpire.damage));
          player.webSnareTimer = Math.max(player.webSnareTimer ?? 0, 2.4);
          floatText(state, player.x, groundY(player.lane) - 140, 'Frozen!', '#b9f4ff');
        }
        burst(state, effect.x, groundY(effect.lane) - 35, '#d7fbff', 14, 145);
        state.shake = Math.max(state.shake, 5);
      }
    } else if (effect.kind === 'glacialSpire') {
      if (!effect.hit && effect.time >= effect.delay) {
        effect.hit = true;
        state.enemies.forEach((enemy) => {
          if (enemy.dead || effect.hits.includes(enemy.id)) return;
          if (Math.abs(enemy.x - effect.x) < 62 + enemyHurtboxHalfWidth(enemy) && Math.abs(enemy.lane - effect.lane) < 0.58) {
            effect.hits.push(enemy.id);
            damageEnemy(state, enemy, YUKI_SKILLS.glacialSpire.damage, effect.facing, true, 16);
            if (!enemy.dead) {
              // Knock-up launch (bosses just stagger) under 2 stacks of Chilled.
              applyChill(state, enemy, 2);
              const boss = enemy.kind === 'boss';
              enemy.stun = Math.max(enemy.stun ?? 0, boss ? YUKI_FROSTBITE.spireBossStun : YUKI_FROSTBITE.spireStun);
              if (!boss) {
                enemy.launchT = YUKI_FROSTBITE.spireLaunchDuration;
                enemy.launchDur = YUKI_FROSTBITE.spireLaunchDuration;
              }
            }
            burst(state, effect.x, groundY(effect.lane) - 35, '#d7fbff', 14, 145);
          }
        });
        state.shake = Math.max(state.shake, 5);
      }
    } else if (effect.kind === 'blizzardTempest' && effect.hostile) {
      const owner = cloneEffectOwner(state, effect);
      if (!owner) { effect.time = effect.duration; return; }
      effect.x = owner.x;
      effect.lane = owner.lane;
      effect.facing = Math.sign(player.x - owner.x) || effect.facing;
      effect.pulse -= dt;
      if (effect.pulse <= 0) {
        effect.pulse = 0.55;
        const distance = Math.hypot(player.x - owner.x, (player.lane - owner.lane) * 85);
        if (distance < 155) {
          hurtPlayer(state, cloneScaledDamage(state, YUKI_SKILLS.blizzardTempest.damage));
          player.webSnareTimer = Math.max(player.webSnareTimer ?? 0, 1.8);
        }
        burst(state, owner.x, groundY(owner.lane) - 65, '#b9f4ff', 9, 150);
      }
    } else if (effect.kind === 'blizzardTempest') {
      effect.x = player.x;
      effect.lane = player.lane;
      effect.facing = player.facing;
      effect.pulse -= dt;
      if (effect.pulse <= 0) {
        effect.pulse = 0.55;
        state.enemies.forEach((enemy) => {
          if (enemy.dead) return;
          const distance = bodyGapFrom(enemy, player.x, player.lane);
          if (distance < 155) {
            damageEnemy(state, enemy, YUKI_SKILLS.blizzardTempest.damage, Math.sign(enemy.x - player.x) || 1, false);
            if (!enemy.dead) applyChill(state, enemy, 1);
          }
        });
        burst(state, player.x, groundY(player.lane) - 65, '#b9f4ff', 9, 150);
      }
    } else if (effect.kind === 'blazingLunge') {
      effect.x += effect.facing * 700 * dt;
      state.enemies.forEach((enemy) => {
        if (enemy.dead || effect.hits.includes(enemy.id)) return;
        const dx = (enemy.x - effect.x) * effect.facing;
        const body = enemyHurtboxHalfWidth(enemy);
        if (dx > -60 - body && dx < 82 + body && Math.abs(enemy.lane - effect.lane) < 0.62) {
          effect.hits.push(enemy.id);
          damageEnemy(state, enemy, SKILL_DEFINITIONS.blazingLunge.damage, effect.facing, false, 14);
          if (!enemy.dead) applyIgnite(enemy, 4.5, 1, true);
          burst(state, enemy.x, groundY(enemy.lane) - 55, '#ffad66', 10, 140);
        }
      });
    } else if (effect.kind === 'flameWheel' && effect.hostile) {
      if (!effect.hit) {
        effect.hit = true;
        const distance = Math.hypot(player.x - effect.x, (player.lane - effect.lane) * 85);
        if (distance < 185) {
          hurtPlayer(state, cloneScaledDamage(state, SKILL_DEFINITIONS.flameWheel.damage));
          applyPlayerIgnite(state, 4, 1, true);
          burst(state, player.x, groundY(player.lane) - 50, '#ff7a32', 12, 160);
        }
        state.shake = Math.max(state.shake, 8);
      }
      if (effect.time > 0.28) {
        effect.pulse -= dt;
        if (effect.pulse <= 0) {
          effect.pulse = 0.3;
          if (Math.abs(player.x - effect.x) < 115 && Math.abs(player.lane - effect.lane) < 0.75) {
            hurtPlayer(state, cloneScaledDamage(state, 6));
            applyPlayerIgnite(state, 2.5);
          }
          burst(state, effect.x, groundY(effect.lane) - 8, '#ff7a32', 7, 90);
        }
      }
    } else if (effect.kind === 'flameWheel') {
      if (!effect.hit) {
        effect.hit = true;
        state.enemies.forEach((enemy) => {
          if (enemy.dead) return;
          const distance = bodyGapFrom(enemy, effect.x, effect.lane);
          if (distance < 185) {
            const direction = Math.sign(enemy.x - effect.x) || effect.facing;
            damageEnemy(state, enemy, SKILL_DEFINITIONS.flameWheel.damage, direction, false, 28);
            if (!enemy.dead) applyIgnite(enemy, 4, 1, true);
            burst(state, enemy.x, groundY(enemy.lane) - 50, '#ff7a32', 12, 160);
          }
        });
        state.shake = Math.max(state.shake, 8);
      }
      if (effect.time > 0.28) {
        effect.pulse -= dt;
        if (effect.pulse <= 0) {
          effect.pulse = 0.3;
          state.enemies.forEach((enemy) => {
            if (enemy.dead) return;
            if (Math.abs(enemy.x - effect.x) < 115 + enemyHurtboxHalfWidth(enemy) && Math.abs(enemy.lane - effect.lane) < 0.75) {
              damageEnemy(state, enemy, 6, Math.sign(enemy.x - effect.x) || 1, false, 5);
              if (!enemy.dead) applyIgnite(enemy, 2.5);
              burst(state, effect.x, groundY(effect.lane) - 8, '#ff7a32', 7, 90);
            }
          });
        }
      }
    } else if (effect.kind === 'spiritArrow' && effect.hostile) {
      // Clone-loosed arrow (Dojo PvP prep): travels the lane, contact hurts the player.
      effect.x += effect.facing * SPIRIT_ARROW.speed * dt;
      const pdx = (player.x - effect.x) * effect.facing;
      if (!effect.hits.includes(-1) && pdx > -SPIRIT_ARROW.contactBehind && pdx < SPIRIT_ARROW.contactAhead
        && Math.abs(player.lane - effect.lane) < 0.68) {
        effect.hits.push(-1);
        effect.hit = true;
        hurtPlayer(state, effect.damage ?? SPIRIT_ARROW.damage);
        applyPlayerThread(state, 1); // clone arrows plant Threads on the player (Model B)
        addSkillEffect(state, 'lumiArrowHit', player.x, player.lane, effect.facing,
          LUMI_ARROW_VFX_FRAMES.lumiArrowHit.duration, 0, true, [], 0);
        burst(state, player.x, groundY(player.lane) - 70, '#8be9e2', 8, 130);
        effect.time = effect.duration;
      }
      if (effect.hits.length === 0 && !effect.hit && effect.time + dt >= effect.delay + effect.duration) {
        addSkillEffect(state, 'lumiArrowFade', effect.x, effect.lane, effect.facing,
          LUMI_ARROW_VFX_FRAMES.lumiArrowFade.duration, 0, true, [], 0);
      }
    } else if (effect.kind === 'spiritArrow') {
      // Lumi's basic arrows are travelling projectiles: pierce down the lane,
      // one extra demon per SPIRIT_ARROW.pierce, threading every victim.
      effect.x += effect.facing * SPIRIT_ARROW.speed * dt;
      const heavy = (effect.knockback ?? 0) >= 14;
      const laneWindow = heavy ? 0.82 : 0.68;
      const maxHits = 1 + SPIRIT_ARROW.pierce;
      state.enemies.forEach((enemy) => {
        if (enemy.dead || effect.hits.length >= maxHits || effect.hits.includes(enemy.id)) return;
        const dx = (enemy.x - effect.x) * effect.facing;
        const body = enemyHurtboxHalfWidth(enemy);
        if (dx <= -SPIRIT_ARROW.contactBehind - body || dx >= SPIRIT_ARROW.contactAhead + body
          || Math.abs(enemy.lane - effect.lane) >= laneWindow) return;
        effect.hits.push(enemy.id);
        damageEnemy(state, enemy, effect.damage ?? SPIRIT_ARROW.damage, effect.facing, false, effect.knockback ?? 9);
        addEnergy(state, SPIRIT_ARROW.energyPerHit);
        if (effect.hits.length === 1) {
          // Frames 8-11 of the arrow sheet: the impact starburst and runic mark.
          addSkillEffect(state, 'lumiArrowHit', enemy.x, enemy.lane, effect.facing,
            LUMI_ARROW_VFX_FRAMES.lumiArrowHit.duration, 0, true, [], 0);
        }
        if (!enemy.dead) applySpiritThread(state, enemy, 1);
        burst(state, enemy.x, groundY(enemy.lane) - 55, '#8be9e2', 6, 110);
      });
      if (effect.hits.length === 0 && effect.time + dt >= effect.duration) {
        // Frames 12-15: the shaft dissolves where it ran out of reach.
        addSkillEffect(state, 'lumiArrowFade', effect.x, effect.lane, effect.facing,
          LUMI_ARROW_VFX_FRAMES.lumiArrowFade.duration, 0, true, [], 0);
      }
    } else if (effect.kind === 'joruxDragonOrb') {
      // Azure Dragon Sphere: pierces down the lane, dragging light demons in
      // its swirling tail; starburst detonation on boss contact or max range.
      if (!effect.hit) {
        effect.x += effect.facing * JORUX_TUNING.orbSpeed * dt;
        let bossContact = false;
        const orbDmg = effect.damage ?? JORUX_TUNING.orbDamage;
        state.enemies.forEach((enemy) => {
          if (enemy.dead || effect.hits.includes(enemy.id)) return;
          const dx = (enemy.x - effect.x) * effect.facing;
          const body = enemyHurtboxHalfWidth(enemy);
          if (dx <= -40 - body || dx >= 40 + body || Math.abs(enemy.lane - effect.lane) >= 0.68) return;
          effect.hits.push(enemy.id);
          damageEnemy(state, enemy, orbDmg, effect.facing, false, effect.knockback ?? 12);
          if (enemy.kind === 'boss') {
            bossContact = true;
          } else if (!enemy.dead) {
            enemy.slow = Math.max(enemy.slow, JORUX_TUNING.orbDragSlowSec);
            enemy.x += effect.facing * 26; // dragged along the orb tail
          }
          burst(state, enemy.x, groundY(enemy.lane) - 56, '#38bdf8', 8, 150);
          gainJoruxKiFromSkill(state);
        });
        const expired = effect.time + dt >= effect.duration;
        if (bossContact || expired) {
          effect.hit = true; // detonated
          const boomHits = joruxExplodeAt(
            state, effect.x, effect.lane,
            effect.detonateDamage ?? JORUX_TUNING.orbExplodeDamage,
            effect.radius ?? JORUX_TUNING.orbExplodeRadius,
            Boolean(effect.momentumGranted), 34,
          );
          if (boomHits > 0) gainJoruxKiFromSkill(state);
          effect.duration = Math.min(effect.duration, effect.time + dt);
        }
      }
    } else if (effect.kind === 'joruxDragonHead') {
      // Tri-Dragon head (or the basic finisher palm-dragon at damage 0, visual only).
      effect.x += effect.facing * JORUX_TUNING.dragonHeadSpeed * dt;
      const headDmg = effect.damage ?? 0;
      if (headDmg > 0) {
        state.enemies.forEach((enemy) => {
          if (enemy.dead || effect.hits.includes(enemy.id)) return;
          const dx = (enemy.x - effect.x) * effect.facing;
          const body = enemyHurtboxHalfWidth(enemy);
          if (dx <= -55 - body || dx >= 55 + body || Math.abs(enemy.lane - effect.lane) >= 0.68) return;
          effect.hits.push(enemy.id);
          damageEnemy(state, enemy, headDmg, effect.facing, false, effect.knockback ?? JORUX_TUNING.dragonHeadKnockback);
          burst(state, enemy.x, groundY(enemy.lane) - 56, '#38bdf8', 9, 160);
          gainJoruxKiFromSkill(state);
        });
      }
    } else if (effect.kind === 'joruxLanceBolt') {
      // Coiling Dragon Rush strike body: rides 60px ahead of the dashing
      // Jorux at dash speed, so hits land exactly as he passes through.
      effect.x += effect.facing * 1550 * dt;
      const boltDmg = effect.damage ?? JORUX_TUNING.lanceDamage;
      state.enemies.forEach((enemy) => {
        if (enemy.dead || effect.hits.includes(enemy.id)) return;
        const dx = (enemy.x - effect.x) * effect.facing;
        const body = enemyHurtboxHalfWidth(enemy);
        if (dx > -60 - body && dx < 82 + body && Math.abs(enemy.lane - effect.lane) < 0.62) {
          effect.hits.push(enemy.id);
          damageEnemy(state, enemy, boltDmg, effect.facing, false, effect.knockback ?? 34);
          addSkillEffect(state, 'joruxLanceShatter', enemy.x, enemy.lane, effect.facing, 0.8, 0, true);
          burst(state, enemy.x, groundY(enemy.lane) - 56, '#38bdf8', 10, 165);
          gainJoruxKiFromSkill(state);
        }
      });
    } else if (effect.kind === 'spiritBloomBarrage') {
      // Phased to the sheet at 14fps: ticks on frames 2/4/5, lotus bloom (slow)
      // on frame 6, detonation on frame 8, then a hitbox-off tail.
      // SB_B05 lane-pressure fix retained after the PR #14 merge: softened lane
      // falloff (62) + wider 175 radius across every phase, so the bloom answers
      // lane-wide boss pressure instead of hugging Lumi's lane.
      const local = effect.time - effect.delay;
      const fps = SPIRIT_BLOOM_BARRAGE.fps;
      const inBloomZone = (enemy: EnemyStateData) => !enemy.dead
        && bodyGapFrom(enemy, effect.x, effect.lane, 62) < 175;
      if (effect.hostile) {
        // Clone-cast barrage (Dojo PvP prep): same frame beats, aimed at the player.
        const playerInZone = Math.hypot(player.x - effect.x, (player.lane - effect.lane) * 62) < 175;
        const due = countFramesDue(SPIRIT_BLOOM_BARRAGE.tickFrames, local, dt, fps);
        while (Math.floor(effect.pulse) < due) {
          effect.pulse += 1;
          if (playerInZone) hurtPlayer(state, Math.max(1, Math.round(SPIRIT_BLOOM_BARRAGE.tickDamage * dojoHeroDifficultyOf(state).dmgMult)));
        }
        if (!effect.hit && local + dt >= SPIRIT_BLOOM_BARRAGE.bloomFrame / fps) {
          effect.hit = true;
          if (playerInZone) burst(state, player.x, groundY(player.lane) - 45, '#a7f3d0', 8, 120);
        }
        if ((effect.damage ?? 0) === 0 && local + dt >= SPIRIT_BLOOM_BARRAGE.detonateFrame / fps) {
          effect.damage = 1;
          if (playerInZone) {
            const detonatePool = SPIRIT_BLOOM_BARRAGE.detonateDamage
              + consumePlayerThreads(state) * SPIRIT_THREAD.skillBonusPerStack;
            hurtPlayer(state, cloneScaledDamage(state, detonatePool));
            state.shake = Math.max(state.shake, 6);
          }
        }
        return;
      }
      const ticksDue = countFramesDue(SPIRIT_BLOOM_BARRAGE.tickFrames, local, dt, fps);
      if (ticksDue > Math.floor(effect.pulse)) {
        effect.pulse = ticksDue;
        state.enemies.forEach((enemy) => {
          if (enemy.dead) return;
          if (!inBloomZone(enemy)) return;
          const direction = Math.sign(enemy.x - effect.x) || effect.facing;
          damageEnemy(state, enemy, SPIRIT_BLOOM_BARRAGE.tickDamage, direction, false, SPIRIT_BLOOM_BARRAGE.tickKnockback);
          burst(state, enemy.x, groundY(enemy.lane) - 45, '#8be9e2', 5, 100);
        });
      }
      if (!effect.hit && local + dt >= SPIRIT_BLOOM_BARRAGE.bloomFrame / fps) {
        effect.hit = true;
        state.enemies.forEach((enemy) => {
          if (enemy.dead) return;
          if (!inBloomZone(enemy)) return;
          enemy.slow = Math.max(enemy.slow, SPIRIT_BLOOM_BARRAGE.slowDuration);
          enemy.slowFactor = SPIRIT_BLOOM_BARRAGE.slowFactor;
          // Flowers come only from basic arrows now — the bloom just slows.
          burst(state, enemy.x, groundY(enemy.lane) - 40, '#a7f3d0', 8, 120);
        });
      }
      if ((effect.damage ?? 0) === 0 && local + dt >= SPIRIT_BLOOM_BARRAGE.detonateFrame / fps) {
        effect.damage = 1;
        state.enemies.forEach((enemy) => {
          if (enemy.dead) return;
          if (!inBloomZone(enemy)) return;
          const direction = Math.sign(enemy.x - effect.x) || effect.facing;
          // Payoff hit: harvest the demon's flowers for +5 damage each.
          const harvested = consumeSpiritThreads(enemy, state);
          damageEnemy(state, enemy, SPIRIT_BLOOM_BARRAGE.detonateDamage + SPIRIT_THREAD.skillBonusPerStack * harvested, direction, false, 10);
          burst(state, enemy.x, groundY(enemy.lane) - 55, '#fef3c7', 10, 150);
        });
        state.shake = Math.max(state.shake, 6);
      }
    } else if (effect.kind === 'spiritLattice' && effect.hostile) {
      const local = effect.time - effect.delay;
      const fps = SPIRIT_LATTICE.fps;
      const latticeBounds = worldBoundsX(state);
      if ((effect.damage ?? 0) === 0 && local + dt >= SPIRIT_LATTICE.bindFrame / fps) {
        effect.damage = 1;
        hurtPlayer(state, cloneScaledDamage(state, SPIRIT_LATTICE.bindDamage));
        player.webSnareTimer = Math.max(player.webSnareTimer ?? 0, SPIRIT_LATTICE.rootDuration);
        floatText(state, player.x, groundY(player.lane) - 130, 'Rooted!', '#8be9e2');
        burst(state, player.x, groundY(player.lane) - 50, '#8be9e2', 8, 130);
        state.shake = Math.max(state.shake, 4);
      }
      if ((effect.damage ?? 0) === 1 && local + dt >= SPIRIT_LATTICE.shatterFrame / fps) {
        effect.damage = 2;
        const shatterPool = SPIRIT_LATTICE.shatterDamage
          + playerThreadStacks(state) * SPIRIT_THREAD.latticeShatterPerStack;
        consumePlayerThreads(state);
        hurtPlayer(state, cloneScaledDamage(state, shatterPool));
        const shoveDir = Math.sign(player.x - effect.x) || effect.facing;
        player.x = clamp(player.x + shoveDir * SPIRIT_LATTICE.shatterKnockback, latticeBounds.min + 60, latticeBounds.max - 60);
        burst(state, player.x, groundY(player.lane) - 55, '#a7f3d0', 12, 170);
        state.shake = Math.max(state.shake, 8);
      }
    } else if (effect.kind === 'spiritLattice') {
      // Frame 3 snaps the chains (freeze each — flowers come only from arrows);
      // frame 9 shatters.
      // Both phases share one damage pool across the frozen pack, closest
      // first: the closest demon takes primaryShare (50%) of the pool and the
      // rest split the remainder evenly — a lone target takes it all. The
      // shatter pool is priced off the primary's threads (22 + 6/stack).
      const local = effect.time - effect.delay;
      const fps = SPIRIT_LATTICE.fps;
      const frozenPack = () => spiritLatticePack(state);
      const splitShare = (pool: number, index: number, count: number) => (count <= 1
        ? pool
        : index === 0
          ? pool * SPIRIT_LATTICE.primaryShare
          : (pool * (1 - SPIRIT_LATTICE.primaryShare)) / (count - 1));
      if ((effect.damage ?? 0) === 0 && local + dt >= SPIRIT_LATTICE.bindFrame / fps) {
        effect.damage = 1;
        const pack = frozenPack();
        pack.forEach((enemy, index) => {
          const direction = Math.sign(enemy.x - effect.x) || effect.facing;
          damageEnemy(state, enemy, splitShare(SPIRIT_LATTICE.bindDamage, index, pack.length), direction, false, 4);
          if (enemy.dead) return;
          enemy.freeze = Math.max(enemy.freeze, SPIRIT_LATTICE.rootDuration);
          burst(state, enemy.x, groundY(enemy.lane) - 50, '#8be9e2', 8, 130);
        });
        if (pack.length > 0) {
          floatText(state, effect.x, groundY(effect.lane) - 120, 'Rooted!', '#8be9e2');
          state.shake = Math.max(state.shake, 4);
        }
      }
      if ((effect.damage ?? 0) === 1 && local + dt >= SPIRIT_LATTICE.shatterFrame / fps) {
        effect.damage = 2;
        const pack = frozenPack();
        if (pack.length > 0) {
          const pool = SPIRIT_LATTICE.shatterDamage
            + SPIRIT_THREAD.latticeShatterPerStack * spiritThreadStacks(pack[0]);
          pack.forEach((enemy, index) => {
            const direction = Math.sign(enemy.x - effect.x) || effect.facing;
            const stacks = spiritThreadStacks(enemy);
            consumeSpiritThreads(enemy, state);
            damageEnemy(state, enemy, splitShare(pool, index, pack.length), direction, false, SPIRIT_LATTICE.shatterKnockback);
            if (stacks > 0 && !enemy.dead) {
              floatText(state, enemy.x, groundY(enemy.lane) - 110, `Shatter x${stacks}!`, '#a7f3d0');
            }
            burst(state, enemy.x, groundY(enemy.lane) - 55, '#a7f3d0', 12, 170);
          });
          state.shake = Math.max(state.shake, 8);
        }
      }
    } else if (effect.kind === 'faerieWard' && effect.hostile) {
      const owner = cloneEffectOwner(state, effect);
      if (!owner) { effect.time = effect.duration; return; }
      effect.x = owner.x;
      effect.lane = owner.lane;
      effect.facing = Math.sign(player.x - owner.x) || effect.facing;
      const local = effect.time - effect.delay;
      if (!effect.hit && local + dt >= FAERIE_WARD.shieldFrame / FAERIE_WARD.fps) {
        effect.hit = true;
        effect.damage = 1;
        const heal = Math.round(CHARACTERS[owner.heroId!].hp * FAERIE_WARD.healPct);
        owner.hp = Math.min(owner.maxHp, owner.hp + heal);
        floatText(state, owner.x, groundY(owner.lane) - 150, `Ward +${heal} HP`, '#a7f3d0');
        const distance = Math.hypot(player.x - effect.x, (player.lane - effect.lane) * 85);
        if (distance < FAERIE_WARD.burstRadius) {
          hurtPlayer(state, cloneScaledDamage(state, FAERIE_WARD.burstDamage));
          const wardBounds = worldBoundsX(state);
          const blastDir = Math.sign(player.x - effect.x) || effect.facing;
          player.x = clamp(player.x + blastDir * FAERIE_WARD.knockback, wardBounds.min + 60, wardBounds.max - 60);
        }
        burst(state, effect.x, groundY(effect.lane) - 55, '#8be9e2', 12, 170);
        state.shake = Math.max(state.shake, 8);
      }
    } else if (effect.kind === 'faerieWard') {
      // The dome rides with Lumi. The knockback burst detonates the INSTANT the
      // shield forms (frame 2) — demons are blasted back to bow range right
      // away so she can heal and kite in peace, instead of sitting on her for
      // the whole 3.5s hold and only shoving off when the ward expires.
      effect.x = state.player.x;
      effect.lane = state.player.lane;
      const local = effect.time - effect.delay;
      if (!effect.hit && local + dt >= FAERIE_WARD.shieldFrame / FAERIE_WARD.fps) {
        effect.hit = true;
        effect.damage = 1; // burst spent (it fires now, not at the end of the hold)
        state.player.aegisShield = Math.max(state.player.aegisShield, FAERIE_WARD.shield);
        state.player.aegisTimer = FAERIE_WARD.shieldDuration;
        state.player.wardTimer = FAERIE_WARD.shieldDuration;
        const heal = Math.round(state.player.maxHp * FAERIE_WARD.healPct);
        state.player.hp = Math.min(state.player.maxHp, state.player.hp + heal);
        floatText(state, effect.x, groundY(effect.lane) - 150, `Ward +${heal} HP`, '#a7f3d0');
        // The fairy-elf's sanctuary purifies: casting Faerie Ward shakes off a
        // Vexa clone's Hex brand (draining the stacks she banked for Eclipse)
        // and shrugs off clone snares/roots/chills/webbing alike.
        if ((state.player.cloneHexStacks ?? 0) > 0) {
          state.player.cloneHexStacks = 0;
          state.player.cloneHexTimer = 0;
          state.enemies.forEach((enemy) => {
            if (enemy.heroId === 'vexa') {
              enemy.cloneHexStacks = 0;
              enemy.cloneHexTimer = 0;
            }
          });
          floatText(state, effect.x, groundY(effect.lane) - 185, 'Hex cleansed!', '#a7f3d0');
          burst(state, effect.x, groundY(effect.lane) - 80, '#c084fc', 14, 170);
        }
        if ((state.player.webSnareTimer ?? 0) > 0) {
          state.player.webSnareTimer = 0;
          floatText(state, effect.x, groundY(effect.lane) - 185, 'Snare cleansed!', '#a7f3d0');
          burst(state, effect.x, groundY(effect.lane) - 80, '#f5d0fe', 12, 160);
        }
        // PvP v4: the rest of the mark zoo — Ignite, Static, Threads, Earth Mark, Overload stun.
        if (clearPlayerCloneMarks(state)) {
          floatText(state, effect.x, groundY(effect.lane) - 215, 'Purified!', '#a7f3d0');
          burst(state, effect.x, groundY(effect.lane) - 90, '#a7f3d0', 14, 170);
        }
        state.enemies.forEach((enemy) => {
          if (enemy.dead) return;
          if (bodyGapFrom(enemy, effect.x, effect.lane) >= FAERIE_WARD.burstRadius) return;
          const direction = Math.sign(enemy.x - effect.x) || effect.facing;
          // Payoff hit: the burst harvests the demon's flowers for +5 each.
          const harvested = consumeSpiritThreads(enemy, state);
          damageEnemy(state, enemy, FAERIE_WARD.burstDamage + SPIRIT_THREAD.skillBonusPerStack * harvested, direction, false, FAERIE_WARD.burstKnockback / 5);
          if (enemy.kind !== 'boss') {
            enemy.x = clamp(enemy.x + direction * FAERIE_WARD.knockback, 50, GAME_WIDTH - 50);
          }
          burst(state, enemy.x, groundY(enemy.lane) - 55, '#8be9e2', 10, 150);
        });
        state.shake = Math.max(state.shake, 8);
      }
    } else if (effect.kind === 'celestialSoulWeaver' && effect.hostile) {
      const local = effect.time - effect.delay;
      const fps = CELESTIAL_SOUL_WEAVER.fps;
      const inRadius = Math.hypot(player.x - effect.x, (player.lane - effect.lane) * 85) <= CELESTIAL_SOUL_WEAVER.radius;
      const tickIndex = Math.floor(effect.pulse);
      if (inRadius && tickIndex < CELESTIAL_SOUL_WEAVER.rainFrames.length
        && local + dt >= CELESTIAL_SOUL_WEAVER.rainFrames[tickIndex] / fps) {
        effect.pulse = tickIndex + 1;
        hurtPlayer(state, cloneScaledDamage(state, CELESTIAL_SOUL_WEAVER.rainDamage));
        burst(state, player.x, groundY(player.lane) - 150, '#a5f3fc', 4, 90);
        state.shake = Math.max(state.shake, 6);
      }
      if ((effect.damage ?? 0) === 0 && local + dt >= CELESTIAL_SOUL_WEAVER.burstFrame / fps) {
        effect.damage = 1;
        if (inRadius) {
          const finisher = Math.round(
            CELESTIAL_SOUL_WEAVER.burstDamage * (1 + SPIRIT_THREAD.weaverBonusPerStack * consumePlayerThreads(state)),
          );
          hurtPlayer(state, cloneScaledDamage(state, finisher));
          state.shake = Math.max(state.shake, 14);
        }
      }
    } else if (effect.kind === 'celestialSoulWeaver') {
      // Arrow rain on frames 4-7: four screen-wide ticks that pin the wave.
      const local = effect.time - effect.delay;
      const fps = CELESTIAL_SOUL_WEAVER.fps;
      const tickIndex = Math.floor(effect.pulse);
      if (tickIndex < CELESTIAL_SOUL_WEAVER.rainFrames.length
        && local + dt >= CELESTIAL_SOUL_WEAVER.rainFrames[tickIndex] / fps) {
        effect.pulse = tickIndex + 1;
        state.enemies.forEach((enemy) => {
          if (enemy.dead) return;
          const direction = Math.sign(enemy.x - effect.x) || effect.facing;
          damageEnemy(state, enemy, CELESTIAL_SOUL_WEAVER.rainDamage, direction, false, 6);
          if (!enemy.dead) enemy.stun = Math.max(enemy.stun ?? 0, 0.12);
          burst(state, enemy.x, groundY(enemy.lane) - 150, '#a5f3fc', 4, 90);
        });
        state.shake = Math.max(state.shake, 6);
      }
    } else if (effect.kind === 'dragonsBreath' && effect.hostile) {
      effect.x += effect.facing * 300 * dt;
      effect.pulse -= dt;
      if (effect.pulse <= 0) {
        effect.pulse = 0.22;
        const pdx = (player.x - effect.x) * effect.facing;
        if (pdx > -75 && pdx < 105 && Math.abs(player.lane - effect.lane) < 0.7) {
          let amount = SKILL_DEFINITIONS.dragonsBreath.damage;
          // First connect detonates the player's Ignite stacks for +10 each, like the real cone.
          if (!effect.hits.includes(-1) && (player.cloneIgniteStacks ?? 0) > 0 && (player.cloneIgniteTimer ?? 0) > 0) {
            const stacks = player.cloneIgniteStacks!;
            effect.hits.push(-1);
            amount += stacks * 10;
            player.cloneIgniteStacks = 0;
            player.cloneIgniteTimer = 0;
            player.cloneIgniteTickAcc = 0;
            floatText(state, player.x, groundY(player.lane) - 110, `Ignite detonated · ${stacks} stacks!`, '#ffd18a');
          }
          hurtPlayer(state, cloneScaledDamage(state, amount));
          burst(state, player.x, groundY(player.lane) - 55, '#ff7a32', 10, 140);
        }
        state.shake = Math.max(state.shake, 4);
      }
    } else if (effect.kind === 'dragonsBreath') {
      effect.x += effect.facing * 300 * dt;
      effect.pulse -= dt;
      if (effect.pulse <= 0) {
        effect.pulse = 0.22;
        state.enemies.forEach((enemy) => {
          if (enemy.dead) return;
          const dx = (enemy.x - effect.x) * effect.facing;
          if (dx > -75 && dx < 105 && Math.abs(enemy.lane - effect.lane) < 0.7) {
            const stacks = enemy.igniteStacks ?? 0;
            const shouldDetonate = stacks > 0 && !effect.hits.includes(enemy.id);
            const detonation = shouldDetonate ? stacks * 10 : 0;
            damageEnemy(
              state,
              enemy,
              SKILL_DEFINITIONS.dragonsBreath.damage + detonation,
              effect.facing,
              false,
              12,
            );
            if (shouldDetonate) {
              effect.hits.push(enemy.id);
              // Visual-only: Inferno Pop where the brand went up (the Finisher
              // Lock row leads when it was a max-stack brand).
              noteIgnitePop(state, enemy, stacks >= 3);
              enemy.igniteStacks = 0;
              enemy.burn = 0;
              floatText(state, enemy.x, groundY(enemy.lane) - 92, `Ignite detonated · ${stacks} stacks!`, '#ffd18a');
            }
            burst(state, enemy.x, groundY(enemy.lane) - 55, '#ff7a32', 12, 160);
          }
        });
        state.shake = Math.max(state.shake, 4);
      }
    }
  });
  retainInPlace(state.effects, (effect) => effect.time < effect.delay + effect.duration);
}



/** Leave a taunting mirage decoy that detonates into hex mist when struck or expired. */
function spawnDecoy(
  state: GameState, x: number, lane: number, facing: number,
  duration: number, damage: number, radius: number, slowDuration: number,
  blinds = false,
  hostile = false,
  hostileOwnerId?: number,
): void {
  state.decoys.push({
    id: state.nextDecoyId++, x: clamp(x, 46, GAME_WIDTH - 46), lane: clamp(lane, 0, 2), facing,
    timer: duration, maxTimer: duration, damage, radius, slowDuration, empowered: false, blinds,
    hostile: hostile || undefined, hostileOwnerId,
  });
}

function detonateDecoy(state: GameState, decoy: DecoyState): void {
  retainInPlace(state.decoys, (candidate) => candidate.id !== decoy.id);
  addSkillEffect(state, 'hexMist', decoy.x, decoy.lane, decoy.facing, 0.45, 0, true);
  if (decoy.hostile) {
    // Clone-cast mirage (PvP v3): shatters onto the player instead of demons.
    const player = state.player;
    const distance = Math.hypot(player.x - decoy.x, (player.lane - decoy.lane) * 85);
    if (distance <= decoy.radius) {
      hurtPlayer(state, Math.max(1, Math.round(decoy.damage * dojoHeroDifficultyOf(state).dmgMult)));
      addCloneHexStacks(state, decoy.hostileOwnerId);
    }
    burst(state, decoy.x, groundY(decoy.lane) - 55, '#c084fc', 18, 190);
    return;
  }
  state.enemies.forEach((enemy) => {
    if (enemy.dead) return;
    const distance = bodyGapFrom(enemy, decoy.x, decoy.lane);
    if (distance > decoy.radius) return;
    const direction = Math.sign(enemy.x - decoy.x) || decoy.facing;
    damageEnemy(state, enemy, decoy.damage, direction, false, 14);
    if (!enemy.dead) {
      applyHex(state, enemy);
      enemy.slow = Math.max(enemy.slow, decoy.slowDuration);
      // Shadow Blink's mirage shatters into blinding hex mist (regular demons).
      if (decoy.blinds && enemy.kind !== 'boss') {
        enemy.blindTimer = Math.max(enemy.blindTimer ?? 0, VEXA_HEX.blindDuration);
      }
    }
  });
  burst(state, decoy.x, groundY(decoy.lane) - 55, '#c084fc', 18, 190);
  if (decoy.empowered) floatText(state, decoy.x, groundY(decoy.lane) - 150, 'Empowered mirage!', '#e9d5ff');
}

function updateDecoys(state: GameState, dt: number): void {
  [...state.decoys].forEach((decoy) => {
    decoy.timer -= dt;
    if (decoy.timer <= 0) detonateDecoy(state, decoy);
  });
}

/**
 * Companion sync (10s ICD): Pebble's Earth-Spirit Resonance (micro-shield +
 * energy, Theo) or Grimm's Eclipse Howl (empowers live decoys + energy, Vexa).
 * `trigger` decides which half of the Howl fires: the S3 cast detonates nearby
 * Hex and surges Vexa's crits, the ultimate adds the post-eclipse speed surge.
 */
function triggerResonance(state: GameState, trigger: 's3' | 'ultimate' = 's3'): boolean {
  const pet = state.pet;
  if (!pet || pet.syncCd > 0) return false;
  const petCfgAll = PET_CONFIGS[pet.id as PetId];
  const cfg = petCfgAll.sync;
  pet.syncCd = cfg.internalCooldownSec;
  // Trigger the Row 3 sync pose for EVERY companion (not only Grimm).
  pet.syncTimer = Math.max(pet.syncTimer, petCfgAll.anim?.syncAnimSec ?? 0.9);
  const player = state.player;
  const sigBond = signatureBondFor(pet.id as PetId, state.char);
  const shieldMult = petStatMultiplierForRank(pet.rank ?? 1) * (1 + (sigBond?.syncShieldBonusPct ?? 0));
  player.aegisShield += Math.round(player.maxHp * cfg.shieldPctMaxHp * shieldMult);
  player.aegisTimer = Math.max(player.aegisTimer, 3);
  addEnergy(state, cfg.bonusEnergy);
  if (pet.id === 'grimm') {
    // Eclipse Howl: lunar ring around Vexa; every live decoy empowers (+30% burst).
    state.decoys.filter((decoy) => !decoy.hostile).forEach((decoy) => {
      if (!decoy.empowered) {
        decoy.empowered = true;
        decoy.damage = Math.round(decoy.damage * VEXA_DECOYS.empoweredMultiplier);
        // Row 3's rising spirit flame is the empowerment overlay on each buffed decoy.
        addSkillEffect(state, 'grimmEmpower', decoy.x, decoy.lane, decoy.facing, GRIMM_VFX_FRAMES.grimmEmpower.duration, 0, true);
      }
    });
    pet.syncTimer = Math.max(pet.syncTimer, 0.9);
    // Row 2: vortex -> star-ray eclipse -> runic halo -> expanding shockwave ring.
    addSkillEffect(state, 'eclipseHowl', player.x, player.lane, player.facing, GRIMM_VFX_FRAMES.eclipseHowl.duration, 0, true);
    if (state.decoys.length === 0) {
      // No mirrors up: the buff lands on Vexa herself.
      addSkillEffect(state, 'grimmEmpower', player.x, player.lane, player.facing, GRIMM_VFX_FRAMES.grimmEmpower.duration, 0, true);
    }
    burst(state, player.x, groundY(player.lane) - 60, '#c084fc', 18, 170);
    floatText(state, player.x, groundY(player.lane) - 165, 'Eclipse Howl!', '#e9d5ff');
    if (trigger === 's3') {
      // Howl detonates the marks it catches (a slice per stack) and Vexa's
      // crits hit +20% harder for the surge.
      player.critBonusTimer = Math.max(player.critBonusTimer, ECLIPSE_HOWL.critBuffDuration);
      state.enemies.forEach((enemy) => {
        if (enemy.dead || !hasHex(enemy)) return;
        if (bodyGapFrom(enemy, player.x, player.lane) > ECLIPSE_HOWL.radius) return;
        const stacks = consumeHexStacks(state, enemy);
        damageEnemy(state, enemy, Math.round(CHARACTERS[state.char].damage * ECLIPSE_HOWL.hexDetonationPct * stacks),
          Math.sign(enemy.x - player.x) || player.facing, false, 6);
        if (!enemy.dead) {
          applyHex(state, enemy); // the brand survives the howl
          enemy.slow = Math.max(enemy.slow, 1.5);
        }
      });
    } else {
      // The eclipse's aftermath leaves Vexa surging with Grimm's energy.
      player.hexSpeedTimer = Math.max(player.hexSpeedTimer, PHANTOM_ECLIPSE.speedBuffDuration);
    }
    return true;
  }
  if (pet.id === 'pebble') {
    burst(state, player.x, groundY(player.lane) - 60, '#6ee7b7', 18, 170);
    floatText(state, player.x, groundY(player.lane) - 165, 'Earth-Spirit Resonance!', '#a7f3d0');
    // Rows 2-3 of Pebble's sheet: the emerald resonance ring on Theo, then the
    // jade micro-shield dome that the resonance granted.
    addSkillEffect(state, 'pebbleResonance', player.x, player.lane, player.facing,
      PEBBLE_VFX_FRAMES.pebbleResonance.duration, 0, true);
    addSkillEffect(state, 'pebbleShield', player.x, player.lane, player.facing,
      PEBBLE_VFX_FRAMES.pebbleShield.duration, 0, true);
    // Pebble's sync plays the sheet's gold resonance flash (frames 8-11) on an
    // active Aegis — scheduled right after the activation frames if still forming.
    const effect = state.effects.find((candidate) => candidate.kind === 'earthAegis' && !candidate.hostile && (candidate.damage ?? 0) !== 2);
    if (effect) {
      effect.damage = 3;
      effect.pulse = Math.max(effect.time, EARTH_AEGIS.activationDuration);
    }
    return true;
  }
  // Every other companion: shield + energy already applied above; dress the
  // moment in the pet's own accent (the sheet's sync row plays the pose).
  const petCfg = PET_CONFIGS[pet.id as PetId];
  const accent = petCfg.assist.accentColor ?? '#f6d58a';
  burst(state, player.x, groundY(player.lane) - 60, accent, 18, 170);
  floatText(state, player.x, groundY(player.lane) - 165, `${petCfg.sync.name}!`, accent);
  return true;
}

/** Jump an active Aegis effect into its break/expiry frames (12-15) once. */
function beginAegisBreak(state: GameState): void {
  const effect = state.effects.find((candidate) => candidate.kind === 'earthAegis' && !candidate.hostile && (candidate.damage ?? 0) !== 2);
  if (!effect) return;
  effect.damage = 2;
  effect.pulse = effect.time;
  effect.duration = effect.time + EARTH_AEGIS.expiryDuration;
}

function triggerSeismicCounter(state: GameState): void {
  const player = state.player;
  player.guardTimer = 0;
  // Block landed: drop the looping brace and jump to the parry flash — the slam
  // effect plays atlas frames 4-15, with damage at the frame-8 impact (updateSkills).
  retainInPlace(state.effects, (effect) => !(effect.kind === 'seismicCounter' && !effect.hostile && (effect.damage ?? 0) === 0));
  addSkillEffect(
    state, 'seismicCounter',
    player.x + player.facing * SEISMIC_COUNTER.slamOriginOffset, player.lane, player.facing,
    SEISMIC_COUNTER.slamDuration, 0, false, [], THEO_SKILLS.seismicCounter.damage,
  );
  floatText(state, player.x, groundY(player.lane) - 170, 'SEISMIC COUNTER!', '#6ee7b7');
}

export function hurtPlayer(state: GameState, amount: number, ignoreJump = false, fromBoss = false): void {
  if (state.dojoDuelResult) return; // duel decided: no post-bout damage
  const player = state.player;
  // The 65px jump-immunity rule is for people hopping a ground attack. Stormbell
  // Spin throws Zeko higher than that on purpose (he is the storm's source), so
  // the cast is exempt or the flourish would hand out ~0.6s of free immunity
  // every 5.5s. Measured: without this line his health left at 240s went 58% -> 93%.
  const spinning = state.char === 'zeko'
    && state.effects.some((effect) => effect.kind === 'stormbellSpin' && !effect.hostile);
  if (player.inv > 0 || (!ignoreJump && !spinning && player.jump > 65) || state.over || state.paused || state.stageCleared) return;
  // Theo's Seismic Counter brace: a blocked hit is negated and answered with a slam.
  if (state.char === 'theo' && player.guardTimer > 0) {
    triggerSeismicCounter(state);
    player.inv = Math.max(player.inv, 0.5);
    return;
  }
  // Equipment mitigation passives (see equipment.ts): Iron Resolve softens
  // boss-sourced hits; Eclipse Shroud softens everything while gravely hurt.
  {
    const specials = state.equipSpecials ?? [];
    let mitigation = 1;
    if (fromBoss && specials.includes('iron-resolve')) mitigation *= 0.9;
    if (
      specials.includes('eclipse-shroud')
      && player.maxHp > 0
      && player.hp / player.maxHp < 0.35
    ) mitigation *= 0.85;
    if (mitigation < 1) amount = Math.max(1, Math.round(amount * mitigation));
  }
  // Jorux Dragon Barrier (Azure Overdrive at 5 Dragon Ki): the coiled spirit
  // barrier drinks the hit before HP does.
  if (state.char === 'jorux' && (player.joruxBarrier ?? 0) > 0) {
    const absorbed = Math.min(player.joruxBarrier ?? 0, amount);
    player.joruxBarrier = (player.joruxBarrier ?? 0) - absorbed;
    amount -= absorbed;
    burst(state, player.x, groundY(player.lane) - 70, '#38bdf8', 10, 150);
    if (amount <= 0) {
      floatText(state, player.x, groundY(player.lane) - 130, 'Dragon Barrier absorbs!', '#7dd3fc');
      player.inv = Math.max(player.inv, 0.35);
      return;
    }
    floatText(state, player.x, groundY(player.lane) - 130, 'Dragon Barrier cracked!', '#7dd3fc');
  }
  // Resonant shield pool (Theo's Aegis; Pebble's micro-shield on any bonded hero):
  // the stone-spirit armor drinks the hit before HP does.
  if (player.aegisShield > 0) {
    const absorbed = Math.min(player.aegisShield, amount);
    player.aegisShield -= absorbed;
    amount -= absorbed;
    burst(state, player.x, groundY(player.lane) - 70, '#34d399', 10, 140);
    const aegisEffect = state.effects.find((effect) => effect.kind === 'earthAegis' && !effect.hostile && (effect.damage ?? 0) !== 2);
    if (player.aegisShield <= 0) {
      // Shield breaks: plates unlock and vent (frames 12-15), even on an exact absorb.
      player.aegisShield = 0;
      player.aegisTimer = 0;
      if (aegisEffect) {
        aegisEffect.damage = 2;
        aegisEffect.pulse = aegisEffect.time;
        aegisEffect.duration = aegisEffect.time + EARTH_AEGIS.expiryDuration;
      }
      if (state.char === 'lumi') {
        // A broken Faerie Ward shatters early instead of holding the dome.
        const ward = state.effects.find((effect) => effect.kind === 'faerieWard');
        if (ward && (ward.damage ?? 0) === 0) {
          ward.duration = Math.min(ward.duration, ward.time + FAERIE_WARD.burstDuration + FAERIE_WARD.fadeDuration);
        }
      }
    } else if (aegisEffect) {
      // Deflect flash (frames 9-11), mirrored toward the striking demon's side.
      const attackerDist = (enemy: EnemyStateData) => Math.hypot(enemy.x - player.x, (enemy.lane - player.lane) * 85);
      const attacker = nearestBy(state.enemies, attackerDist, (enemy) => !enemy.dead, 1)[0];
      if (attacker) aegisEffect.facing = Math.sign(attacker.x - player.x) || player.facing;
      aegisEffect.damage = 1;
      aegisEffect.pulse = aegisEffect.time;
    }
    const shieldName = state.char === 'lumi' ? 'Ward' : 'Aegis';
    if (amount <= 0) {
      floatText(state, player.x, groundY(player.lane) - 130, `${shieldName} absorbs!`, state.char === 'lumi' ? '#f9a8d4' : '#6ee7b7');
      return;
    }
    floatText(state, player.x, groundY(player.lane) - 130, `${shieldName} cracked!`, state.char === 'lumi' ? '#f9a8d4' : '#6ee7b7');
  }
  // Yuki's Hexagonal Ice Ward (Blizzard Tempest): damage is reduced 20%
  // while the ward stands, and the barrier pool drinks what remains.
  if ((player.frostWardTimer ?? 0) > 0) {
    amount = Math.max(1, Math.round(amount * (1 - YUKI_FROSTBITE.barrierDamageReductionPct)));
  }
  if ((player.frostBarrier ?? 0) > 0) {
    const absorbed = Math.min(player.frostBarrier ?? 0, amount);
    player.frostBarrier = (player.frostBarrier ?? 0) - absorbed;
    amount -= absorbed;
    burst(state, player.x, groundY(player.lane) - 70, '#7dd3fc', 10, 150);
    if (player.frostBarrier <= 0) {
      player.frostBarrierTimer = 0;
      player.frostWardTimer = 0;
      floatText(state, player.x, groundY(player.lane) - 130, 'Ice Barrier shattered!', '#bae6fd');
    } else {
      floatText(state, player.x, groundY(player.lane) - 130, 'Ice Barrier absorbs!', '#bae6fd');
    }
    if (amount <= 0) return;
  }
  // Damage accounting: record the HP actually removed — the killing blow
  // counts at the HP that remained, never more. Every player HP reduction
  // in the game funnels through here (boss hazards included, via
  // damagePlayerFromBoss), so the total stays exact. Damage absorbed by a
  // shield never reaches HP and is not counted (see RunStats.damageTaken).
  if (state.mode === 'arena' && amount > 0) {
    amount = Math.max(1, Math.round(amount * arenaComboMultiplier(state.arenaEnemyComboHits ?? 0)));
    state.arenaEnemyComboHits = (state.arenaEnemyComboHits ?? 0) + 1;
    state.arenaEnemyComboTimer = 1.6;
  }
  const hpBefore = player.hp;
  player.hp -= amount;
  state.stats.damageTaken += Math.min(amount, Math.max(0, hpBefore));
  if (state.dojoDuelTaken !== undefined && !state.dojoDuelResult) {
    state.dojoDuelTaken += Math.min(amount, Math.max(0, hpBefore));
  }
  player.inv = 0.72;
  player.hurtT = HURT_POSE_SECONDS;
  state.shake = 10;
  burst(state, player.x, groundY(player.lane) - 60, '#fb7185', 12, 120);
  floatText(state, player.x, groundY(player.lane) - 120, `-${amount}`, '#fb7185');
  if (player.hp <= 0) {
    if (state.equipSpecials?.includes('second-dawn') && !state.secondDawnUsed && state.mode !== 'training' && state.mode !== 'arena') {
      state.secondDawnUsed = true;
      player.hp = Math.max(1, Math.round(player.maxHp * 0.2));
      player.inv = Math.max(player.inv, 1.2);
      floatText(state, player.x, groundY(player.lane) - 150, 'Second Dawn!', '#f6d58a');
      return;
    }
    if (state.mode === 'arena') {
      if (!state.dojoDuelResult) {
        state.dojoDuelResult = 'lose';
        finalizeDojoDuelStats(state);
        player.hp = 0;
        player.attack = null;
        player.queued = false;
        player.queuedSkill = null;
        player.queuedUlt = false;
        player.dash = 0;
        state.shake = Math.max(state.shake, 14);
      }
      return;
    }
    if (state.mode === 'training') {
      // Duel lost: falling to a live hero clone ends the bout (fight stops,
      // YOU LOSE overlay) instead of the usual training respawn.
      const duelLive = !state.dojoDuelResult && state.enemies.some((e) => e.heroId && !e.dead);
      if (duelLive) {
        state.dojoDuelResult = 'lose';
        finalizeDojoDuelStats(state);
        player.hp = 0;
        player.attack = null;
        player.queued = false;
        player.queuedSkill = null;
        player.queuedUlt = false;
        player.dash = 0;
        state.shake = Math.max(state.shake, 14);
        return;
      }
      player.hp = player.maxHp;
      floatText(state, player.x, groundY(player.lane) - 145, 'Dojo Respawn!', '#8de7ff');
      return;
    }
    finishRun(state, false);
  }
}

export function finishRun(state: GameState, victory: boolean): void {
  if (state.over) return;
  // A lord still standing when the hunter falls is part of the story of the run:
  // log him as "standing" with the seconds the fight lasted, so a Game Over still
  // shows who stopped the run and how close it was.
  for (const record of state.stats.bossLog) {
    if (record.slain || record.seconds > 0) continue;
    record.seconds = Math.max(0, state.stats.clearTime - record.startedAt);
    record.playerLevel = state.player.level;
  }
  flushAllCoins(state);
  state.over = true;
  state.player.queuedSkill = null;
  state.player.queuedUlt = false;
  state.paused = false;
  state.victory = victory;
  state.bannerTime = 0;
}

const SAMURAI_PHASE_ONE_ATTACKS: SamuraiBossAttackKind[] = ['kanaboCleave', 'corruptedCharge', 'shrineSlammer'];
const SAMURAI_PHASE_TWO_ATTACKS: SamuraiBossAttackKind[] = ['hellFlameGroundPound', 'demonicCyclone'];

type BossHazardInput = Omit<BossHazard, 'time' | 'hit'> & { hit?: boolean };

function isSamuraiBoss(enemy: EnemyStateData): boolean {
  return enemy.kind === 'boss' && enemy.bossId === 'samurai';
}

function samuraiPhase(enemy: EnemyStateData): 1 | 2 {
  return enemy.bossPhase ?? 1;
}

function addBossHazard(state: GameState, hazard: BossHazardInput): void {
  state.bossHazards.push({ ...hazard, time: 0, hit: hazard.hit ?? false });
}

function checkSamuraiPhase(state: GameState, enemy: EnemyStateData): void {
  const p2 = DIFFICULTY_CONFIG[state.difficulty ?? 'normal'].bossPhaseTwoFrac;
  if (!isSamuraiBoss(enemy) || enemy.dead || samuraiPhase(enemy) !== 1 || enemy.hp > enemy.maxHp * p2) return;
  enemy.bossPhase = 2;
  enemy.bossTransition = 1.25;
  enemy.bossAttack = undefined;
  enemy.state = 'recover';
  enemy.timer = 1.25;
  state.bossHazards = [];
  state.banner = 'Demon Awakening';
  state.bannerSub = 'Corrupted Shrine Guardian · Phase 2';
  state.bannerTime = 2.2;
  state.shake = 18;
  burst(state, enemy.x, groundY(enemy.lane) - 90, '#a855f7', 32, 210);
  floatText(state, enemy.x, groundY(enemy.lane) - 190, 'DEMON AWAKENING', '#c084fc');
}

function playerIsPulled(state: GameState): boolean {
  const player = state.player;
  if (player.jump > ASURA_JUMP_CLEAR) return false;
  for (const enemy of state.enemies) {
    const attack = enemy.bossAttack;
    if (!attack || enemy.dead || attack.kind !== 'demonicCyclone') continue;
    if (attack.time < attack.windup) continue;
    if (Math.abs(enemy.x - player.x) < 220 && Math.abs(player.lane - enemy.lane) < 1.2) return true;
  }
  for (const hazard of state.bossHazards) {
    if (hazard.kind !== 'abyssalVortex' && hazard.kind !== 'abyssRift') continue;
    const active = hazard.time >= hazard.delay && hazard.time < hazard.delay + hazard.duration;
    if (!active) continue;
    if (
      Math.abs(player.lane - hazard.lane) <= 0.72 &&
      Math.abs(hazard.x - player.x) < hazard.radius
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Horizontal shove away from whatever just hit the hero. Bosses already moved
 * the player three other ways (the launch pop, Asura's Chain Snare yank, the
 * vortex/rift pull); this is the plain impulse every boss hit gets, so the hit
 * lands as a hit instead of a pose played on the spot.
 *
 * The source is the nearest live enemy in her lane, else the nearest damaging
 * boss hazard — damage in this sim always comes from one of those, and it keeps
 * all 31 hurt sites working without threading a source through each of them.
 */
function applyBossKnockback(state: GameState, resist: number): void {
  const player = state.player;
  // Dashing is moving under her own power: never fight it.
  if (player.dash > 0 || state.over || state.paused) return;
  // Fields that drag her in (Asura's cyclone, the Dragon-Oni vortexes, the
  // Demon God's rift) own her position while they are on her: a shove would
  // just arm-wrestle the pull and make both read as jitter.
  if (playerIsPulled(state)) return;
  let sourceX: number | undefined;
  let bestDist = Infinity;
  for (const enemy of state.enemies) {
    if (enemy.dead) continue;
    if (Math.abs(enemy.lane - player.lane) > 1.2) continue;
    const dist = Math.abs(enemy.x - player.x);
    if (dist < bestDist) {
      bestDist = dist;
      sourceX = enemy.x;
    }
  }
  if (sourceX === undefined) {
    for (const hazard of state.bossHazards) {
      if (hazard.damage <= 0) continue;
      const dist = Math.abs(hazard.x - player.x);
      if (dist < bestDist) {
        bestDist = dist;
        sourceX = hazard.x;
      }
    }
  }
  // Nothing nearby to be pushed by: shove back the way she is not facing.
  const direction = sourceX === undefined ? -player.facing : Math.sign(player.x - sourceX) || -player.facing;
  player.knockTimer = PLAYER_KNOCKBACK.duration;
  player.knockVx = direction * PLAYER_KNOCKBACK.speed * Math.max(0, 1 - resist);
}

export function damagePlayerFromBoss(state: GameState, amount: number, launch = false, ignoreJump = false): void {
  const previousHp = state.player.hp;
  hurtPlayer(state, amount, ignoreJump, true);
  if (!state.over && state.player.hp < previousHp) {
    const resist = state.pet
      ? Math.min(0.6, PET_CONFIGS[state.pet.id as PetId].passive.staggerResistPct * petStatMultiplierForRank(state.pet.rank ?? 1))
      : 0;
    applyBossKnockback(state, resist);
    if (launch) {
      state.player.jump = Math.max(state.player.jump, 1);
      state.player.jumpVy = Math.max(state.player.jumpVy, 360 * (1 - resist));
      floatText(state, state.player.x, groundY(state.player.lane) - 145, 'Launched!', '#f6d58a');
    }
  }
}

function tryParryBossCharge(state: GameState, enemy: EnemyStateData): boolean {
  const player = state.player;
  const attack = player.attack;
  if (attack?.kind !== 'heavy' || attack.time < 0.12 || attack.time > 0.5) return false;
  const dx = enemy.x - player.x;
  if (dx * player.facing < -20 || Math.abs(dx) > 180 || Math.abs(enemy.lane - player.lane) > 0.9) return false;
  enemy.bossAttack = undefined;
  enemy.state = 'recover';
  enemy.timer = 1.1;
  enemy.attackCd = 1.4;
  state.bossHazards = [];
  addEnergy(state, 15);
  state.shake = 10;
  burst(state, enemy.x, groundY(enemy.lane) - 80, '#f6d58a', 22, 170);
  floatText(state, enemy.x, groundY(enemy.lane) - 180, 'Parried · assault broken!', '#f6d58a');
  return true;
}

export function startSamuraiBossAttack(
  state: GameState,
  enemy: EnemyStateData,
  requested?: SamuraiBossAttackKind,
): boolean {
  if (state.over || state.paused || !isSamuraiBoss(enemy) || enemy.dead || enemy.bossAttack || (enemy.bossTransition ?? 0) > 0) return false;
  const phase = samuraiPhase(enemy);
  let kind = requested;
  if (!kind) {
    const index = enemy.bossAttackIndex ?? 0;
    const pool = phase === 1 ? SAMURAI_PHASE_ONE_ATTACKS : SAMURAI_PHASE_TWO_ATTACKS;
    kind = pool[index % pool.length];
    enemy.bossAttackIndex = index + 1;
  }
  if (!kind) return false;
  const definition = SAMURAI_BOSS_SKILLS[kind];
  if (definition.phase !== phase) return false;
  if (kind === 'cataclysmicShatter') {
    if (enemy.bossUltimateUsed) return false;
    enemy.bossUltimateUsed = true;
  }

  enemy.bossAttack = {
    kind,
    time: 0,
    duration: definition.duration,
    windup: definition.windup,
    facing: state.player.x < enemy.x ? -1 : 1,
    targetX: state.player.x,
    targetLane: state.player.lane,
    startX: enemy.x,
    startLane: enemy.lane,
    hit: false,
    pulse: 0,
    step: 0,
    airHeight: 0,
  };
  enemy.state = 'windup';
  enemy.timer = definition.windup;

  if (kind === 'corruptedCharge') {
    burst(state, enemy.x, groundY(enemy.lane) - 12, '#a8a29e', 18, 120);
    floatText(state, enemy.x, groundY(enemy.lane) - 175, 'Roar · Corrupted Charge!', '#fb7185');
  }
  if (kind === 'cataclysmicShatter') {
    state.bossHazards = [];
    [140, 820].forEach((x) => addBossHazard(state, {
      kind: 'safeZone', x, lane: -1, delay: 0, duration: 3.4, radius: 72, damage: 0, hit: true,
    }));
    state.banner = definition.name;
    state.bannerSub = 'Move to the highlighted sacred seals';
    state.bannerTime = 2.2;
  }
  return true;
}

function finishSamuraiAttack(enemy: EnemyStateData): void {
  enemy.bossAttack = undefined;
  enemy.state = 'recover';
  enemy.timer = 0.4;
  enemy.attackCd = samuraiPhase(enemy) === 2 ? randomBetween(0.65, 1.05) : randomBetween(0.9, 1.35);
}

function updateSamuraiAttack(state: GameState, enemy: EnemyStateData, attack: BossAttackState, dt: number): void {
  const definition = SAMURAI_BOSS_SKILLS[attack.kind as SamuraiBossAttackKind];
  attack.time += dt;
  if (attack.time < attack.windup) {
    enemy.state = 'windup';
    enemy.timer = attack.windup - attack.time;
    return;
  }
  enemy.state = 'chase';

  if (attack.kind === 'kanaboCleave') {
    if (!attack.hit) {
      attack.hit = true;
      const impactX = clamp(enemy.x + attack.facing * 72, 60, GAME_WIDTH - 60);
      addBossHazard(state, {
        kind: 'groundShockwave', x: impactX, lane: enemy.lane, delay: 0, duration: 0.42,
        radius: 112, damage: definition.damage, facing: attack.facing, sourceX: enemy.x,
      });
      burst(state, impactX, groundY(enemy.lane) - 12, '#a8a29e', 24, 190);
      state.shake = 12;
    }
  } else if (attack.kind === 'corruptedCharge') {
    const chargeDuration = 0.72;
    const active = attack.time - attack.windup;
    if (active >= 0 && active <= chargeDuration) {
      enemy.x = clamp(enemy.x + attack.facing * (GAME_WIDTH * 0.6 / chargeDuration) * dt, 60, GAME_WIDTH - 60);
      enemy.lane += clamp(attack.targetLane - enemy.lane, -dt * 2, dt * 2);
      attack.pulse -= dt;
      if (attack.pulse <= 0) {
        attack.pulse = 0.1;
        burst(state, enemy.x, groundY(enemy.lane) - 8, '#a8a29e', 5, 80);
      }
      if (!attack.hit && Math.abs(state.player.x - enemy.x) < 82 && Math.abs(state.player.lane - enemy.lane) < 0.7) {
        attack.hit = true;
        if (tryParryBossCharge(state, enemy)) return;
        damagePlayerFromBoss(state, definition.damage, true);
      }
    }
    if (active > chargeDuration && attack.step < 2) {
      attack.step = 2;
      if (!attack.hit && Math.abs(state.player.x - enemy.x) < 120 && Math.abs(state.player.lane - enemy.lane) < 0.8) {
        attack.hit = true;
        if (tryParryBossCharge(state, enemy)) return;
        damagePlayerFromBoss(state, definition.damage, true);
      }
      burst(state, enemy.x + attack.facing * 45, groundY(enemy.lane) - 45, '#fb7185', 16, 150);
    }
  } else if (attack.kind === 'shrineSlammer') {
    const leapDuration = 0.55;
    const leapEnd = attack.windup + leapDuration;
    if (attack.time < leapEnd) {
      const progress = clamp((attack.time - attack.windup) / leapDuration, 0, 1);
      attack.airHeight = Math.sin(progress * Math.PI) * 190;
      enemy.x = attack.startX + (attack.targetX - attack.startX) * progress;
      enemy.lane = attack.startLane + (attack.targetLane - attack.startLane) * progress;
    } else {
      attack.airHeight = 0;
      if (!attack.hit) {
        attack.hit = true;
        enemy.x = attack.targetX;
        enemy.lane = attack.targetLane;
        addBossHazard(state, {
          kind: 'groundShockwave', x: attack.targetX, lane: attack.targetLane, delay: 0, duration: 0.5,
          radius: 150, damage: definition.damage,
        });
        for (let i = 0; i < 5; i += 1) {
          addBossHazard(state, {
            kind: 'roofDebris', x: clamp(attack.targetX + (i - 2) * 46, 50, GAME_WIDTH - 50),
            lane: attack.targetLane, delay: 0.12 + i * 0.1, duration: 0.5, radius: 34, damage: 8,
          });
        }
        burst(state, attack.targetX, groundY(attack.targetLane) - 15, '#a855f7', 28, 200);
        state.shake = 16;
      }
    }
  } else if (attack.kind === 'hellFlameGroundPound') {
    const poundInterval = 0.48;
    while (attack.step < 3 && attack.time >= attack.windup + attack.step * poundInterval) {
      const x = [180, 480, 780][attack.step];
      for (let lane = 0; lane < 3; lane += 1) {
        addBossHazard(state, {
          kind: 'firePillar', x, lane, delay: lane * 0.12, duration: 0.55, radius: 42, damage: definition.damage,
        });
      }
      attack.step += 1;
      burst(state, x, groundY(1) - 15, '#c084fc', 18, 180);
      state.shake = 10;
    }
  } else if (attack.kind === 'demonicCyclone') {
    const active = attack.time - attack.windup;
    if (active >= 0) {
      enemy.x = clamp(enemy.x + attack.facing * 150 * dt, 60, GAME_WIDTH - 60);
      const distance = Math.abs(state.player.x - enemy.x);
      const laneDifference = Math.abs(state.player.lane - enemy.lane);
      if (distance < 220 && laneDifference < 1.2 && state.player.inv <= 0) {
        state.player.x += Math.sign(enemy.x - state.player.x) * 95 * dt;
      }
      attack.pulse -= dt;
      if (attack.pulse <= 0) {
        attack.pulse = 0.28;
        if (distance < 190 && laneDifference < 1.2) damagePlayerFromBoss(state, definition.damage);
        burst(state, enemy.x, groundY(enemy.lane) - 65, '#c084fc', 12, 170);
      }
    }
  } else if (attack.kind === 'cataclysmicShatter') {
    if (attack.time < attack.windup) {
      const progress = clamp(attack.time / attack.windup, 0, 1);
      enemy.x = attack.startX + (GAME_WIDTH / 2 - attack.startX) * progress;
      enemy.lane = attack.startLane + (1 - attack.startLane) * progress;
    } else if (!attack.hit) {
      attack.hit = true;
      attack.airHeight = 0;
      enemy.x = GAME_WIDTH / 2;
      enemy.lane = 1;
      [220, 340, 620, 740].forEach((x) => addBossHazard(state, {
        kind: 'rock', x, lane: 1, delay: 0, duration: 0.8, radius: 58, damage: 0,
      }));
      addBossHazard(state, {
        kind: 'cursedShockwave', x: GAME_WIDTH / 2, lane: -1, delay: 0.25, duration: 1.1,
        radius: 600, damage: definition.damage,
      });
      burst(state, GAME_WIDTH / 2, groundY(1) - 20, '#a855f7', 42, 260);
      state.shake = 24;
    }
  }

  if (!enemy.bossAttack) return;
  if (attack.time >= attack.duration) finishSamuraiAttack(enemy);
}

function updateSamuraiBoss(state: GameState, enemy: EnemyStateData, dt: number): void {
  if ((enemy.bossTransition ?? 0) > 0) {
    enemy.bossTransition = Math.max(0, (enemy.bossTransition ?? 0) - dt);
    enemy.state = 'recover';
    enemy.timer = enemy.bossTransition;
    return;
  }
  if (enemy.bossAttack) {
    updateSamuraiAttack(state, enemy, enemy.bossAttack, dt);
    return;
  }
  if (samuraiPhase(enemy) === 2 && !enemy.bossUltimateUsed && enemy.hp <= enemy.maxHp * 0.25) {
    if (startSamuraiBossAttack(state, enemy, 'cataclysmicShatter')) return;
  }
  if (enemy.state === 'recover') {
    enemy.timer -= dt;
    if (enemy.timer <= 0) enemy.state = 'chase';
    return;
  }

  enemy.attackCd -= dt;
  const dx = state.player.x - enemy.x;
  const distance = Math.abs(dx);
  const laneDifference = state.player.lane - enemy.lane;
  if (distance > 170) {
    enemy.state = 'chase';
    enemy.x = clamp(enemy.x + Math.sign(dx) * enemy.speed * dt, 60, GAME_WIDTH - 60);
    enemy.lane += clamp(laneDifference, -dt * 1.4, dt * 1.4);
  } else if (enemy.attackCd <= 0) {
    startSamuraiBossAttack(state, enemy);
  }
}

// ----- Boss 2: Asura, Six-Armed Warlord (Stage 2 / bossId 'inferno') -----
const ASURA_PHASE_ONE_ROTATION: AsuraBossAttackKind[] = ['twinFlurry', 'chainSnare', 'brazierVolley'];
const ASURA_PHASE_TWO_ROTATION: AsuraBossAttackKind[] = ['titansShatter', 'ashTempest', 'twinFlurry', 'chainSnare', 'brazierVolley'];
const ASURA_FLURRY_SMASH_DAMAGE = 20;
const ASURA_CLAP_DAMAGE = 26;
/** Waist-high hazards are cleared once the hunter is this far off the ground. */
const ASURA_JUMP_CLEAR = 34;

function isAsuraBoss(enemy: EnemyStateData): boolean {
  return enemy.kind === 'boss' && enemy.bossId === 'inferno';
}

function asuraPhase(enemy: EnemyStateData): 1 | 2 {
  return enemy.bossPhase ?? 1;
}

function isAsuraTuned(state: GameState): boolean {
  return state.mode === 'story' && stageForState(state) === 2;
}

function checkAsuraPhase(state: GameState, enemy: EnemyStateData): void {
  const p2 = DIFFICULTY_CONFIG[state.difficulty ?? 'normal'].bossPhaseTwoFrac;
  if (!isAsuraBoss(enemy) || enemy.dead || asuraPhase(enemy) !== 1 || enemy.hp > enemy.maxHp * p2) return;
  enemy.bossPhase = 2;
  enemy.bossTransition = 1.4;
  enemy.bossAttack = undefined;
  enemy.state = 'recover';
  enemy.timer = 1.4;
  state.bossHazards = [];
  state.banner = 'Shackles Shattered';
  state.bannerSub = 'Asura · Wrath of the Unchained';
  state.bannerTime = 2.2;
  state.shake = 20;
  burst(state, enemy.x, groundY(enemy.lane) - 90, '#fb923c', 36, 230);
  floatText(state, enemy.x, groundY(enemy.lane) - 195, 'SHACKLES SHATTERED', '#ffb35c');
}

function nextAsuraKind(enemy: EnemyStateData): AsuraBossAttackKind {
  const pool = asuraPhase(enemy) === 1 ? ASURA_PHASE_ONE_ROTATION : ASURA_PHASE_TWO_ROTATION;
  return pool[(enemy.bossAttackIndex ?? 0) % pool.length];
}

export function startAsuraBossAttack(
  state: GameState,
  enemy: EnemyStateData,
  requested?: AsuraBossAttackKind,
): boolean {
  if (state.over || state.paused || !isAsuraBoss(enemy) || enemy.dead || enemy.bossAttack || (enemy.bossTransition ?? 0) > 0) return false;
  const phase = asuraPhase(enemy);
  let kind = requested;
  if (!kind) {
    kind = nextAsuraKind(enemy);
    enemy.bossAttackIndex = (enemy.bossAttackIndex ?? 0) + 1;
  }
  if (!kind) return false;
  const definition = ASURA_BOSS_SKILLS[kind];
  if (definition.phase !== phase) return false;
  if (kind === 'thousandArmCataclysm') {
    if (enemy.bossUltimateUsed) return false;
    enemy.bossUltimateUsed = true;
  }
  // Vanguard = twin-blade flurry; Siege = chains/spears. Phase 2 swaps instantly between sets.
  enemy.bossStance = kind === 'twinFlurry' ? 'vanguard' : 'siege';
  enemy.bossAttack = {
    kind,
    time: 0,
    duration: definition.duration,
    windup: definition.windup,
    facing: state.player.x < enemy.x ? -1 : 1,
    targetX: state.player.x,
    targetLane: state.player.lane,
    startX: enemy.x,
    startLane: enemy.lane,
    hit: false,
    pulse: 0,
    step: 0,
    airHeight: 0,
  };
  enemy.state = 'windup';
  enemy.timer = definition.windup;
  if (kind === 'chainSnare') {
    burst(state, enemy.x, groundY(enemy.lane) - 60, '#fb923c', 14, 130);
    floatText(state, enemy.x, groundY(enemy.lane) - 185, 'Molten Chain Snare!', '#ffb35c');
  }
  if (kind === 'thousandArmCataclysm') {
    state.bossHazards = [];
    state.banner = definition.name;
    state.bannerSub = 'Jump the blade waves — then flee the center clap';
    state.bannerTime = 2.4;
  }
  return true;
}

function finishAsuraAttack(enemy: EnemyStateData): void {
  const kind = enemy.bossAttack?.kind;
  enemy.bossAttack = undefined;
  enemy.state = 'recover';
  enemy.timer = 0.4;
  // Finisher / miss recoveries are the punish windows: the flurry smash, chain reel-in, and volley landing linger.
  if (kind === 'twinFlurry') enemy.attackCd = randomBetween(1.5, 1.9);
  else if (kind === 'chainSnare') enemy.attackCd = randomBetween(1.3, 1.7);
  else if (kind === 'brazierVolley') enemy.attackCd = randomBetween(1.4, 1.8);
  else if (kind === 'thousandArmCataclysm') enemy.attackCd = randomBetween(1.2, 1.6);
  else enemy.attackCd = asuraPhase(enemy) === 2 ? randomBetween(0.45, 0.75) : randomBetween(0.9, 1.3);
}

function updateAsuraAttack(state: GameState, enemy: EnemyStateData, attack: BossAttackState, dt: number): void {
  const definition = ASURA_BOSS_SKILLS[attack.kind as AsuraBossAttackKind];
  attack.time += dt;
  // The ultimate ascends to center stage during its windup.
  if (attack.kind === 'thousandArmCataclysm' && attack.time < attack.windup) {
    const progress = clamp(attack.time / attack.windup, 0, 1);
    enemy.x = attack.startX + (GAME_WIDTH / 2 - attack.startX) * progress;
    enemy.lane = attack.startLane + (1 - attack.startLane) * progress;
    attack.airHeight = progress * 130;
  }
  if (attack.time < attack.windup) {
    enemy.state = 'windup';
    enemy.timer = attack.windup - attack.time;
    return;
  }
  enemy.state = 'chase';
  const active = attack.time - attack.windup;

  if (attack.kind === 'twinFlurry') {
    if (active <= 1.1) {
      // Closing step-in: the first slash lunges, so ranged hunters are pulled into the combo once.
      const stepSpeed = active < 0.5 ? 430 : 260;
      const dx = state.player.x - enemy.x;
      enemy.x = clamp(enemy.x + clamp(dx, -stepSpeed * dt, stepSpeed * dt), 60, GAME_WIDTH - 60);
    }
    const slashTimes = [0.15, 0.45, 0.75];
    if (attack.step < 3 && active >= slashTimes[attack.step]) {
      attack.step += 1;
      if (Math.abs(state.player.x - enemy.x) < 155 && Math.abs(state.player.lane - enemy.lane) < 0.75) {
        if (tryParryBossCharge(state, enemy)) return;
        damagePlayerFromBoss(state, definition.damage);
      }
      burst(state, enemy.x + attack.facing * 70, groundY(enemy.lane) - 70, '#fb923c', 10, 150);
      state.shake = Math.max(state.shake, 4);
    } else if (attack.step === 3 && active >= 1.3) {
      attack.step = 4;
      const impactX = clamp(enemy.x + attack.facing * 80, 60, GAME_WIDTH - 60);
      addBossHazard(state, {
        kind: 'groundShockwave', x: impactX, lane: enemy.lane, delay: 0, duration: 0.45,
        radius: 105, damage: ASURA_FLURRY_SMASH_DAMAGE, facing: attack.facing, sourceX: enemy.x,
      });
      burst(state, impactX, groundY(enemy.lane) - 12, '#fb923c', 24, 200);
      state.shake = 14;
    }
  } else if (attack.kind === 'chainSnare') {
    const chainSpan = () => {
      const startX = clamp(enemy.x + attack.facing * 36, 40, GAME_WIDTH - 40);
      const endX = clamp(enemy.x + attack.facing * 748, 40, GAME_WIDTH - 40);
      return { centerX: (startX + endX) / 2, radius: Math.abs(endX - startX) / 2 };
    };
    if (attack.step === 0 && active >= 0) {
      attack.step = 1;
      const { centerX, radius } = chainSpan();
      addBossHazard(state, {
        kind: 'chainSnare', x: centerX, lane: enemy.lane, delay: 0, duration: 0.85,
        radius, damage: 0, facing: attack.facing, hit: true,
      });
      const player = state.player;
      const inChain = Math.abs(player.lane - enemy.lane) <= 0.72 && Math.abs(player.x - centerX) <= radius;
      if (inChain && player.jump <= ASURA_JUMP_CLEAR) {
        attack.hit = true;
        player.x = clamp(enemy.x + attack.facing * 88, 50, GAME_WIDTH - 50);
        player.lane = enemy.lane;
        damagePlayerFromBoss(state, definition.damage, true);
        // The snare IS the displacement — a shove out of the grab would undo it.
        player.knockTimer = 0;
        player.knockVx = 0;
        burst(state, player.x, groundY(player.lane) - 60, '#fb923c', 16, 170);
        floatText(state, player.x, groundY(player.lane) - 155, 'Snared!', '#ffb35c');
        state.shake = 12;
      } else {
        burst(state, centerX, groundY(enemy.lane) - 52, '#fb923c', 14, 150);
        state.shake = Math.max(state.shake, 6);
      }
    }
    if (!attack.hit && attack.step === 1 && active >= 0.95) {
      attack.step = 2;
      const { centerX, radius } = chainSpan();
      addBossHazard(state, {
        kind: 'chainSpark', x: centerX, lane: enemy.lane, delay: 0, duration: 1.1,
        radius, damage: 7, facing: attack.facing,
      });
      burst(state, centerX, groundY(enemy.lane) - 8, '#fbbf24', 18, 160);
    }
  } else if (attack.kind === 'brazierVolley') {
    const leapDuration = 0.7;
    if (active < leapDuration) {
      const progress = clamp(active / leapDuration, 0, 1);
      attack.airHeight = Math.sin(progress * Math.PI) * 175;
      enemy.x = clamp(attack.startX - attack.facing * 235 * progress, 60, GAME_WIDTH - 60);
    } else {
      attack.airHeight = 0;
    }
    if (attack.step === 0 && active >= 0.35) {
      attack.step = 1;
      for (let i = -1; i <= 1; i += 1) {
        addBossHazard(state, {
          kind: 'magmaSpear', x: clamp(state.player.x + i * 185, 50, GAME_WIDTH - 50),
          lane: state.player.lane, delay: 1.5, duration: 0.35, radius: 50, damage: definition.damage,
        });
      }
      burst(state, enemy.x, groundY(enemy.lane) - 130, '#fb923c', 14, 160);
    }
    if (attack.step === 1 && active >= leapDuration) {
      attack.step = 2;
      burst(state, enemy.x, groundY(enemy.lane) - 10, '#fb923c', 18, 170);
      state.shake = Math.max(state.shake, 8);
    }
  } else if (attack.kind === 'ashTempest') {
    enemy.x = clamp(enemy.x + attack.facing * 335 * dt, 70, GAME_WIDTH - 70);
    enemy.lane += clamp(state.player.lane - enemy.lane, -1.1 * dt, 1.1 * dt);
    attack.pulse -= dt;
    if (attack.pulse <= 0) {
      attack.pulse = 0.28;
      if (Math.abs(state.player.x - enemy.x) < 125 && Math.abs(state.player.lane - enemy.lane) < 0.8) {
        damagePlayerFromBoss(state, definition.damage);
      }
      burst(state, enemy.x, groundY(enemy.lane) - 70, '#fb923c', 10, 150);
    }
    attack.step -= dt;
    if (attack.step <= 0) {
      attack.step = 0.3;
      addBossHazard(state, {
        kind: 'lavaPuddle', x: enemy.x, lane: enemy.lane, delay: 0, duration: 4,
        radius: 52, damage: 9,
      });
    }
  } else if (attack.kind === 'titansShatter') {
    while (attack.step < 3 && active >= attack.step * 0.55) {
      addBossHazard(state, {
        kind: 'magmaGeyser', x: clamp(state.player.x, 50, GAME_WIDTH - 50),
        lane: state.player.lane, delay: 0.7, duration: 0.35, radius: 62, damage: definition.damage,
      });
      attack.step += 1;
      burst(state, enemy.x, groundY(enemy.lane) - 30, '#fb923c', 8, 120);
    }
    if (attack.step < 4 && active >= 1.75) {
      attack.step = 4;
      state.shake = Math.max(state.shake, 10);
    }
  } else if (attack.kind === 'thousandArmCataclysm') {
    if (attack.step === 0 && active >= 0.3) {
      attack.step = 1;
      for (let i = 0; i < 7; i += 1) {
        addBossHazard(state, {
          kind: 'bladeWave', x: 90 + i * 130, lane: attack.targetLane, delay: i * 0.14,
          duration: 0.4, radius: 46, damage: definition.damage, facing: 1,
        });
      }
    }
    if (attack.step === 1 && active >= 1.8) {
      attack.step = 2;
      for (let i = 0; i < 7; i += 1) {
        addBossHazard(state, {
          kind: 'bladeWave', x: GAME_WIDTH - 90 - i * 130, lane: attack.targetLane, delay: i * 0.14,
          duration: 0.4, radius: 46, damage: definition.damage, facing: -1,
        });
      }
    }
    if (attack.step === 2 && active >= 3.2) {
      attack.step = 3;
      addBossHazard(state, {
        kind: 'magmaGeyser', x: GAME_WIDTH / 2, lane: 1, delay: 0.9, duration: 0.45,
        radius: 175, damage: 0,
      });
      addBossHazard(state, {
        kind: 'groundShockwave', x: GAME_WIDTH / 2, lane: 1, delay: 0.9, duration: 0.5,
        radius: 175, damage: ASURA_CLAP_DAMAGE,
      });
      state.shake = 16;
    }
    if (active >= 4.3) attack.airHeight = 0;
  }

  if (!enemy.bossAttack) return;
  if (attack.time >= attack.duration) finishAsuraAttack(enemy);
}

function updateAsuraBoss(state: GameState, enemy: EnemyStateData, dt: number): void {
  if ((enemy.bossTransition ?? 0) > 0) {
    enemy.bossTransition = Math.max(0, (enemy.bossTransition ?? 0) - dt);
    enemy.state = 'recover';
    enemy.timer = enemy.bossTransition;
    return;
  }
  if (enemy.bossAttack) {
    updateAsuraAttack(state, enemy, enemy.bossAttack, dt);
    return;
  }
  if (asuraPhase(enemy) === 2 && !enemy.bossUltimateUsed && enemy.hp <= enemy.maxHp * 0.25) {
    if (startAsuraBossAttack(state, enemy, 'thousandArmCataclysm')) return;
  }
  if (enemy.state === 'recover') {
    enemy.timer -= dt;
    if (enemy.timer <= 0) enemy.state = 'chase';
    return;
  }

  enemy.attackCd -= dt;
  const dx = state.player.x - enemy.x;
  const distance = Math.abs(dx);
  const laneDifference = state.player.lane - enemy.lane;
  if (distance > 175) {
    enemy.state = 'chase';
    enemy.x = clamp(enemy.x + Math.sign(dx) * enemy.speed * dt, 60, GAME_WIDTH - 60);
    enemy.lane += clamp(laneDifference, -dt * 1.4, dt * 1.4);
    if (enemy.attackCd <= 0 && nextAsuraKind(enemy) === 'twinFlurry') {
      startAsuraBossAttack(state, enemy);
    }
  } else if (enemy.attackCd <= 0) {
    startAsuraBossAttack(state, enemy);
  }
}


// ----- Boss 3: Dragon-Oni, Warlord of the Cursed Storm (Stage 3 / bossId 'dragononi') -----
const DRAGON_ONI_PHASE_ONE_BANDS: DragonOniBossAttackKind[] = ['shadowGlaiveCrescent', 'stormGlaiveDive', 'draconicMaw'];
const DRAGON_ONI_PHASE_TWO_ROTATION: DragonOniBossAttackKind[] = ['twinVortex', 'obsidianFangs', 'shadowGlaiveCrescent', 'draconicMaw', 'stormGlaiveDive'];
const DRAGON_ONI_WAVE_DAMAGE = 10;
const DRAGON_ONI_TRAIL_DAMAGE = 10;
const DRAGON_ONI_RING_DAMAGE = 12;
const DRAGON_ONI_ECLIPSE_MAW_DAMAGE = 14;
const DRAGON_ONI_ECLIPSE_BOLT_DAMAGE = 18;

function isDragonOniBoss(enemy: EnemyStateData): boolean {
  return enemy.kind === 'boss' && enemy.bossId === 'dragononi';
}

function dragonOniPhase(enemy: EnemyStateData): 1 | 2 {
  return enemy.bossPhase ?? 1;
}

function isDragonOniTuned(state: GameState): boolean {
  return state.mode === 'story' && stageForState(state) === 3;
}

function checkDragonOniPhase(state: GameState, enemy: EnemyStateData): void {
  const p2 = DIFFICULTY_CONFIG[state.difficulty ?? 'normal'].bossPhaseTwoFrac;
  if (!isDragonOniBoss(enemy) || enemy.dead || dragonOniPhase(enemy) !== 1 || enemy.hp > enemy.maxHp * p2) return;
  enemy.bossPhase = 2;
  enemy.bossTransition = 1.4;
  enemy.bossAttack = undefined;
  enemy.state = 'recover';
  enemy.timer = 1.4;
  state.bossHazards = [];
  state.banner = 'Cursed Storm Awakening';
  state.bannerSub = 'Dragon-Oni \u00b7 the storm takes wing';
  state.bannerTime = 2.2;
  state.shake = 20;
  burst(state, enemy.x, groundY(enemy.lane) - 90, '#c084fc', 36, 230);
  floatText(state, enemy.x, groundY(enemy.lane) - 195, 'CURSED STORM AWAKENING', '#d8b4fe');
}

function nextDragonOniKind(enemy: EnemyStateData, distance: number): DragonOniBossAttackKind {
  if (dragonOniPhase(enemy) === 1) {
    // Range bands: close = lunge, mid = dive gap-closer, far = maw projection.
    const band = distance < 240 ? 0 : distance <= 440 ? 1 : 2;
    let kind = DRAGON_ONI_PHASE_ONE_BANDS[band];
    if (kind === enemy.bossLastKind) kind = DRAGON_ONI_PHASE_ONE_BANDS[(band + 1) % 3];
    return kind;
  }
  const pool = DRAGON_ONI_PHASE_TWO_ROTATION;
  return pool[(enemy.bossAttackIndex ?? 0) % pool.length];
}

export function startDragonOniBossAttack(
  state: GameState,
  enemy: EnemyStateData,
  requested?: DragonOniBossAttackKind,
): boolean {
  if (state.over || state.paused || !isDragonOniBoss(enemy) || enemy.dead || enemy.bossAttack || (enemy.bossTransition ?? 0) > 0) return false;
  const phase = dragonOniPhase(enemy);
  let kind = requested;
  if (!kind) {
    kind = nextDragonOniKind(enemy, Math.abs(state.player.x - enemy.x));
    enemy.bossAttackIndex = (enemy.bossAttackIndex ?? 0) + 1;
  }
  if (!kind) return false;
  const definition = DRAGON_ONI_BOSS_SKILLS[kind];
  if (definition.phase !== phase) return false;
  if (kind === 'crescentEclipse') {
    if (enemy.bossUltimateUsed) return false;
    enemy.bossUltimateUsed = true;
  }
  enemy.bossLastKind = kind;
  enemy.bossAttack = {
    kind,
    time: 0,
    duration: definition.duration,
    windup: definition.windup,
    facing: state.player.x < enemy.x ? -1 : 1,
    targetX: state.player.x,
    targetLane: state.player.lane,
    startX: enemy.x,
    startLane: enemy.lane,
    hit: false,
    pulse: 0,
    step: 0,
    airHeight: 0,
  };
  enemy.state = 'windup';
  enemy.timer = definition.windup;
  if (kind === 'draconicMaw') {
    floatText(state, enemy.x, groundY(enemy.lane) - 200, 'Draconic Maw Projection!', '#d8b4fe');
  }
  if (kind === 'twinVortex') {
    floatText(state, enemy.x, groundY(enemy.lane) - 200, 'Twin Abyssal Vortex!', '#c4b5fd');
  }
  if (kind === 'crescentEclipse') {
    state.bossHazards = [];
    state.banner = definition.name;
    state.bannerSub = 'Dodge between the lightning lanes \u00b7 jump the final shockwave';
    state.bannerTime = 2.4;
  }
  return true;
}

function finishDragonOniAttack(enemy: EnemyStateData): void {
  const kind = enemy.bossAttack?.kind;
  enemy.bossAttack = undefined;
  enemy.state = 'recover';
  enemy.timer = 0.4;
  // Landing misses and finished casts are the punish windows.
  if (kind === 'shadowGlaiveCrescent') enemy.attackCd = randomBetween(1.3, 1.7);
  else if (kind === 'draconicMaw') enemy.attackCd = randomBetween(1.5, 1.9);
  else if (kind === 'stormGlaiveDive') enemy.attackCd = randomBetween(1.6, 2.0);
  else if (kind === 'crescentEclipse') enemy.attackCd = randomBetween(1.2, 1.6);
  else enemy.attackCd = dragonOniPhase(enemy) === 2 ? randomBetween(0.5, 0.8) : randomBetween(0.9, 1.3);
}

function dragonMawVolley(state: GameState, startX: number, lane: number, facing: number, damage: number): void {
  for (let i = 0; i < 5; i += 1) {
    addBossHazard(state, {
      kind: 'dragonMaw', x: clamp(startX + facing * (70 + i * 150), 40, GAME_WIDTH - 40),
      lane, delay: i * 0.13, duration: 0.42, radius: 80, damage, facing,
    });
  }
}

function updateDragonOniAttack(state: GameState, enemy: EnemyStateData, attack: BossAttackState, dt: number): void {
  const definition = DRAGON_ONI_BOSS_SKILLS[attack.kind as DragonOniBossAttackKind];
  const player = state.player;
  attack.time += dt;

  // Windup staging: the Eclipse ascends to center stage; the dive and maw hover.
  if (attack.kind === 'crescentEclipse' && attack.time < attack.windup) {
    const progress = clamp(attack.time / attack.windup, 0, 1);
    enemy.x = attack.startX + (GAME_WIDTH / 2 - attack.startX) * progress;
    enemy.lane = attack.startLane + (1 - attack.startLane) * progress;
    attack.airHeight = progress * 150;
  } else if (attack.kind === 'stormGlaiveDive' && attack.time < attack.windup) {
    attack.airHeight = clamp(attack.time / attack.windup, 0, 1) * 120;
  } else if (attack.kind === 'draconicMaw' && attack.time < attack.windup) {
    attack.airHeight = clamp(attack.time / attack.windup, 0, 1) * 70;
  }
  if (attack.time < attack.windup) {
    enemy.state = 'windup';
    enemy.timer = attack.windup - attack.time;
    return;
  }
  enemy.state = 'chase';
  const active = attack.time - attack.windup;

  if (attack.kind === 'shadowGlaiveCrescent') {
    if (active <= 0.55) {
      const dx = player.x - enemy.x;
      enemy.x = clamp(enemy.x + clamp(dx, -400 * dt, 400 * dt), 60, GAME_WIDTH - 60);
      enemy.lane += clamp(player.lane - enemy.lane, -1.2 * dt, 1.2 * dt);
    }
    if (attack.step === 0 && active >= 0.18) {
      attack.step = 1;
      if (Math.abs(player.x - enemy.x) < 175 && Math.abs(player.lane - enemy.lane) < 0.8) {
        if (tryParryBossCharge(state, enemy)) return;
        damagePlayerFromBoss(state, definition.damage);
      }
      burst(state, enemy.x + attack.facing * 80, groundY(enemy.lane) - 70, '#e879f9', 10, 150);
      state.shake = Math.max(state.shake, 4);
    }
    if (attack.step === 1 && active >= 0.3) {
      attack.step = 2;
      for (let i = 0; i < 3; i += 1) {
        addBossHazard(state, {
          kind: 'shadowWave', x: clamp(enemy.x + attack.facing * (95 + i * 95), 40, GAME_WIDTH - 40),
          lane: enemy.lane, delay: i * 0.09, duration: 0.32, radius: 54, damage: DRAGON_ONI_WAVE_DAMAGE, facing: attack.facing,
        });
      }
    }
  } else if (attack.kind === 'draconicMaw') {
    attack.airHeight = Math.max(0, 70 - active * 300);
    if (attack.step === 0 && active >= 0) {
      attack.step = 1;
      dragonMawVolley(state, enemy.x, enemy.lane, attack.facing, definition.damage);
      burst(state, enemy.x + attack.facing * 60, groundY(enemy.lane) - 70, '#c084fc', 16, 180);
      state.shake = Math.max(state.shake, 8);
    }
  } else if (attack.kind === 'stormGlaiveDive') {
    const diveDuration = 0.45;
    if (active < diveDuration) {
      const progress = clamp(active / diveDuration, 0, 1);
      enemy.x = clamp(attack.startX + (attack.targetX - attack.startX) * progress, 60, GAME_WIDTH - 60);
      enemy.lane = attack.startLane + (attack.targetLane - attack.startLane) * progress;
      attack.airHeight = 120 * (1 - progress) * (1 - progress) + 40 * Math.sin(progress * Math.PI);
    } else {
      attack.airHeight = 0;
    }
    if (attack.step === 0 && active >= diveDuration) {
      attack.step = 1;
      if (Math.abs(player.x - enemy.x) < 95 && Math.abs(player.lane - enemy.lane) < 0.65) {
        damagePlayerFromBoss(state, definition.damage);
      }
      addBossHazard(state, {
        kind: 'stormTrail', x: enemy.x, lane: enemy.lane, delay: 0.05, duration: 1.25,
        radius: 72, damage: DRAGON_ONI_TRAIL_DAMAGE,
      });
      burst(state, enemy.x, groundY(enemy.lane) - 12, '#c084fc', 22, 200);
      state.shake = 12;
    }
  } else if (attack.kind === 'twinVortex') {
    if (attack.step === 0 && active >= 0) {
      attack.step = 1;
      for (const fraction of [0.33, 0.66]) {
        addBossHazard(state, {
          kind: 'abyssalVortex', x: GAME_WIDTH * fraction, lane: attack.targetLane,
          delay: 0, duration: 1.6, radius: 165, damage: 0, facing: 1, hit: true,
        });
      }
      burst(state, GAME_WIDTH / 3, groundY(attack.targetLane) - 60, '#a78bfa', 18, 170);
      burst(state, (GAME_WIDTH * 2) / 3, groundY(attack.targetLane) - 60, '#a78bfa', 18, 170);
    }
    const volleyTimes = [0.9, 1.5, 2.1];
    if (attack.step >= 1 && attack.step <= 3 && active >= volleyTimes[attack.step - 1]) {
      const fromLeft = attack.step % 2 === 1;
      for (let i = 0; i < 3; i += 1) {
        addBossHazard(state, {
          kind: 'stormOrb', x: fromLeft ? 90 + i * 210 : GAME_WIDTH - 90 - i * 210,
          lane: attack.targetLane, delay: i * 0.16, duration: 0.35, radius: 38,
          damage: definition.damage, facing: fromLeft ? 1 : -1,
        });
      }
      if (attack.step === 1) {
        addBossHazard(state, {
          kind: 'stormOrb', x: clamp(player.x, 50, GAME_WIDTH - 50), lane: player.lane,
          delay: 0.45, duration: 0.35, radius: 40, damage: definition.damage,
        });
      }
      attack.step += 1;
    }
  } else if (attack.kind === 'obsidianFangs') {
    if (attack.step === 0 && active >= 0) {
      attack.step = 1;
      addBossHazard(state, {
        kind: 'obsidianRing', x: enemy.x, lane: enemy.lane, delay: 0, duration: 0.45,
        radius: 195, damage: DRAGON_ONI_RING_DAMAGE,
      });
      const placed: number[] = [];
      for (const offset of [-420, -280, -140, 140, 280, 420]) {
        const spikeX = clamp(enemy.x + offset, 50, GAME_WIDTH - 50);
        if (placed.some((placedX) => Math.abs(placedX - spikeX) < 60)) continue;
        placed.push(spikeX);
        addBossHazard(state, {
          kind: 'obsidianSpike', x: spikeX, lane: enemy.lane, delay: 0.85, duration: 0.5,
          radius: 56, damage: definition.damage,
        });
      }
      burst(state, enemy.x, groundY(enemy.lane) - 12, '#f43f5e', 24, 200);
      state.shake = 14;
    }
  } else if (attack.kind === 'crescentEclipse') {
    if (attack.step === 0 && active >= 0.2) {
      attack.step = 1;
      const laneB = attack.targetLane === 1 ? 0 : 1;
      const dir = attack.targetX >= GAME_WIDTH / 2 ? 1 : -1;
      dragonMawVolley(state, GAME_WIDTH / 2, attack.targetLane, dir, DRAGON_ONI_ECLIPSE_MAW_DAMAGE);
      dragonMawVolley(state, GAME_WIDTH / 2, laneB, dir, DRAGON_ONI_ECLIPSE_MAW_DAMAGE);
      state.shake = Math.max(state.shake, 10);
    }
    if (attack.step === 1 && active >= 1.5) {
      attack.step = 2;
      [-170, 0, 170].forEach((offset, index) => {
        addBossHazard(state, {
          kind: 'eclipseBolt', x: clamp(attack.targetX + offset, 50, GAME_WIDTH - 50),
          lane: attack.targetLane, delay: index * 0.35, duration: 0.42, radius: 48,
          damage: DRAGON_ONI_ECLIPSE_BOLT_DAMAGE,
        });
      });
    }
    if (attack.step === 2 && active >= 3.0) {
      attack.step = 3;
      [-140, 140].forEach((offset, index) => {
        addBossHazard(state, {
          kind: 'eclipseBolt', x: clamp(player.x + offset, 50, GAME_WIDTH - 50),
          lane: player.lane, delay: index * 0.3, duration: 0.42, radius: 48,
          damage: DRAGON_ONI_ECLIPSE_BOLT_DAMAGE,
        });
      });
    }
    if (attack.step === 3 && active >= 4.1) {
      attack.step = 4;
      addBossHazard(state, {
        kind: 'obsidianRing', x: GAME_WIDTH / 2, lane: 1, delay: 0, duration: 0.5,
        radius: 235, damage: DRAGON_ONI_ECLIPSE_BOLT_DAMAGE,
      });
      for (const offset of [-150, 150]) {
        addBossHazard(state, {
          kind: 'obsidianSpike', x: GAME_WIDTH / 2 + offset, lane: 1, delay: 0.7,
          duration: 0.5, radius: 56, damage: 16,
        });
      }
      state.shake = 18;
    }
    if (active >= 4.1) attack.airHeight = Math.max(0, 150 - (active - 4.1) * 500);
  }

  if (!enemy.bossAttack) return;
  if (attack.time >= attack.duration) finishDragonOniAttack(enemy);
}

function updateDragonOniBoss(state: GameState, enemy: EnemyStateData, dt: number): void {
  if ((enemy.bossTransition ?? 0) > 0) {
    enemy.bossTransition = Math.max(0, (enemy.bossTransition ?? 0) - dt);
    enemy.state = 'recover';
    enemy.timer = enemy.bossTransition;
    return;
  }
  if (enemy.bossAttack) {
    updateDragonOniAttack(state, enemy, enemy.bossAttack, dt);
    return;
  }
  if (dragonOniPhase(enemy) === 2 && !enemy.bossUltimateUsed && enemy.hp <= enemy.maxHp * 0.25) {
    if (startDragonOniBossAttack(state, enemy, 'crescentEclipse')) return;
  }
  if (enemy.state === 'recover') {
    enemy.timer -= dt;
    if (enemy.timer <= 0) enemy.state = 'chase';
    return;
  }

  enemy.attackCd -= dt;
  const dx = state.player.x - enemy.x;
  const distance = Math.abs(dx);
  const laneDifference = state.player.lane - enemy.lane;
  const upcoming = nextDragonOniKind(enemy, distance);
  // Lunges and fang eruptions need their range first; ranged skills open from afar.
  const needsClose = upcoming === 'shadowGlaiveCrescent' || upcoming === 'obsidianFangs';
  if (distance > 175 || (needsClose && (distance > 300 || Math.abs(laneDifference) > 0.9))) {
    enemy.state = 'chase';
    enemy.x = clamp(enemy.x + Math.sign(dx) * enemy.speed * dt, 60, GAME_WIDTH - 60);
    enemy.lane += clamp(laneDifference, -dt * 1.4, dt * 1.4);
    if (enemy.attackCd <= 0 && !needsClose) {
      startDragonOniBossAttack(state, enemy);
    }
  } else if (enemy.attackCd <= 0) {
    startDragonOniBossAttack(state, enemy);
  }
}


// ----- Boss 4: Demon God, Sovereign of the Eclipse (Stage 4 / bossId 'demongod') -----
const DEMON_GOD_PHASE_ONE_BANDS: DemonGodBossAttackKind[] = ['abyssalGlide', 'bloodMoonCrescent', 'judgmentPlunge'];
const DEMON_GOD_PHASE_TWO_ROTATION: DemonGodBossAttackKind[] = ['crimsonBarrage', 'abyssRiftSnare', 'abyssalGlide', 'bloodMoonCrescent', 'judgmentPlunge'];
const DEMON_GOD_AFTERIMAGE_DAMAGE = 10;
const DEMON_GOD_WAVE_DAMAGE = 13;
const DEMON_GOD_CRYSTAL_DAMAGE = 14;
const DEMON_GOD_RIFT_CRYSTAL_DAMAGE = 12;

function isDemonGodBoss(enemy: EnemyStateData): boolean {
  return enemy.kind === 'boss' && enemy.bossId === 'demongod';
}

function demonGodPhase(enemy: EnemyStateData): 1 | 2 {
  return enemy.bossPhase ?? 1;
}

function isDemonGodTuned(state: GameState): boolean {
  return state.mode === 'story' && stageForState(state) === 4;
}

function checkDemonGodPhase(state: GameState, enemy: EnemyStateData): void {
  const p2 = DIFFICULTY_CONFIG[state.difficulty ?? 'normal'].bossPhaseTwoFrac;
  if (!isDemonGodBoss(enemy) || enemy.dead || demonGodPhase(enemy) !== 1 || enemy.hp > enemy.maxHp * p2) return;
  enemy.bossPhase = 2;
  enemy.bossTransition = 1.4;
  enemy.bossAttack = undefined;
  enemy.state = 'recover';
  enemy.timer = 1.4;
  state.bossHazards = [];
  state.banner = 'Blood Eclipse Ascension';
  state.bannerSub = 'Demon God \u00b7 the eclipse widens';
  state.bannerTime = 2.2;
  state.shake = 20;
  burst(state, enemy.x, groundY(enemy.lane) - 90, '#f43f5e', 36, 230);
  floatText(state, enemy.x, groundY(enemy.lane) - 195, 'BLOOD ECLIPSE ASCENSION', '#fda4af');
}

function nextDemonGodKind(enemy: EnemyStateData, distance: number): DemonGodBossAttackKind {
  if (demonGodPhase(enemy) === 1) {
    // Range bands: close = glide sweep, mid = crescent arcs, far = judgment plunge.
    const band = distance < 260 ? 0 : distance <= 460 ? 1 : 2;
    let kind = DEMON_GOD_PHASE_ONE_BANDS[band];
    if (kind === enemy.bossLastKind) kind = DEMON_GOD_PHASE_ONE_BANDS[(band + 1) % 3];
    return kind;
  }
  const pool = DEMON_GOD_PHASE_TWO_ROTATION;
  return pool[(enemy.bossAttackIndex ?? 0) % pool.length];
}

export function startDemonGodBossAttack(
  state: GameState,
  enemy: EnemyStateData,
  requested?: DemonGodBossAttackKind,
): boolean {
  if (state.over || state.paused || !isDemonGodBoss(enemy) || enemy.dead || enemy.bossAttack || (enemy.bossTransition ?? 0) > 0) return false;
  const phase = demonGodPhase(enemy);
  let kind = requested;
  if (!kind) {
    kind = nextDemonGodKind(enemy, Math.abs(state.player.x - enemy.x));
    enemy.bossAttackIndex = (enemy.bossAttackIndex ?? 0) + 1;
  }
  if (!kind) return false;
  const definition = DEMON_GOD_BOSS_SKILLS[kind];
  if (definition.phase !== phase) return false;
  if (kind === 'bloodEclipseCataclysm') {
    if (enemy.bossUltimateUsed) return false;
    enemy.bossUltimateUsed = true;
  }
  enemy.bossLastKind = kind;
  enemy.bossAttack = {
    kind,
    time: 0,
    duration: definition.duration,
    windup: definition.windup,
    facing: state.player.x < enemy.x ? -1 : 1,
    targetX: state.player.x,
    targetLane: state.player.lane,
    startX: enemy.x,
    startLane: enemy.lane,
    hit: false,
    pulse: 0,
    step: 0,
    airHeight: 0,
  };
  enemy.state = 'windup';
  enemy.timer = definition.windup;
  if (kind === 'bloodMoonCrescent') {
    floatText(state, enemy.x, groundY(enemy.lane) - 205, 'Blood-Moon Crescent!', '#fda4af');
  }
  if (kind === 'abyssRiftSnare') {
    floatText(state, enemy.x, groundY(enemy.lane) - 205, 'Abyssal Rift & Crystal Snare!', '#fda4af');
  }
  if (kind === 'bloodEclipseCataclysm') {
    state.bossHazards = [];
    state.banner = definition.name;
    state.bannerSub = 'Sprint to the outer edges \u00b7 jump the crystal shockwave';
    state.bannerTime = 2.4;
  }
  return true;
}

function finishDemonGodAttack(enemy: EnemyStateData): void {
  const kind = enemy.bossAttack?.kind;
  enemy.bossAttack = undefined;
  enemy.state = 'recover';
  enemy.timer = 0.4;
  if (kind === 'abyssalGlide') enemy.attackCd = randomBetween(1.3, 1.7);
  else if (kind === 'bloodMoonCrescent') enemy.attackCd = randomBetween(1.4, 1.8);
  else if (kind === 'judgmentPlunge') enemy.attackCd = randomBetween(1.7, 2.1);
  else if (kind === 'bloodEclipseCataclysm') enemy.attackCd = randomBetween(1.2, 1.6);
  else enemy.attackCd = demonGodPhase(enemy) === 2 ? randomBetween(0.5, 0.9) : randomBetween(0.9, 1.3);
}

function bloodWaveVolley(state: GameState, startX: number, lane: number, facing: number, damage: number): void {
  for (let i = 0; i < 5; i += 1) {
    addBossHazard(state, {
      kind: 'bloodWave', x: clamp(startX + facing * (70 + i * 150), 40, GAME_WIDTH - 40),
      lane, delay: i * 0.12, duration: 0.42, radius: 76, damage, facing,
    });
  }
}

function updateDemonGodAttack(state: GameState, enemy: EnemyStateData, attack: BossAttackState, dt: number): void {
  const definition = DEMON_GOD_BOSS_SKILLS[attack.kind as DemonGodBossAttackKind];
  const player = state.player;
  attack.time += dt;

  // Windup staging: the plunge climbs above the marked spot; glide and barrage hover low.
  if (attack.kind === 'judgmentPlunge' && attack.time < attack.windup) {
    const progress = clamp(attack.time / attack.windup, 0, 1);
    enemy.x = attack.startX + (attack.targetX - attack.startX) * progress;
    enemy.lane = attack.startLane + (attack.targetLane - attack.startLane) * progress;
    attack.airHeight = progress * 190;
  } else if (attack.kind === 'abyssalGlide' && attack.time < attack.windup) {
    attack.airHeight = clamp(attack.time / attack.windup, 0, 1) * 34;
  } else if (attack.kind === 'bloodEclipseCataclysm' && attack.time < attack.windup) {
    const progress = clamp(attack.time / attack.windup, 0, 1);
    enemy.x = attack.startX + (GAME_WIDTH / 2 - attack.startX) * progress;
    enemy.lane = attack.startLane + (1 - attack.startLane) * progress;
    attack.airHeight = progress * 40;
  }
  if (attack.time < attack.windup) {
    enemy.state = 'windup';
    enemy.timer = attack.windup - attack.time;
    return;
  }
  enemy.state = 'chase';
  const active = attack.time - attack.windup;

  if (attack.kind === 'abyssalGlide') {
    if (active <= 0.6) {
      const dx = player.x - enemy.x;
      enemy.x = clamp(enemy.x + clamp(dx, -430 * dt, 430 * dt), 60, GAME_WIDTH - 60);
      enemy.lane += clamp(player.lane - enemy.lane, -1.3 * dt, 1.3 * dt);
      attack.airHeight = Math.max(0, 34 - active * 60);
    }
    if (attack.step === 0 && active >= 0.28) {
      attack.step = 1;
      if (Math.abs(player.x - enemy.x) < 180 && Math.abs(player.lane - enemy.lane) < 0.8) {
        if (tryParryBossCharge(state, enemy)) return;
        damagePlayerFromBoss(state, definition.damage);
      }
      burst(state, enemy.x + attack.facing * 80, groundY(enemy.lane) - 60, '#f43f5e', 10, 150);
      state.shake = Math.max(state.shake, 4);
    }
    if (attack.step === 1 && active >= 0.5) {
      attack.step = 2;
      // Delayed afterimage slashes trail his glide path and catch early re-engages.
      for (let i = 0; i < 3; i += 1) {
        addBossHazard(state, {
          kind: 'shadowWave', x: clamp(attack.startX + attack.facing * (90 + i * 110), 40, GAME_WIDTH - 40),
          lane: attack.startLane, delay: 0.4 + i * 0.12, duration: 0.32, radius: 54, damage: DEMON_GOD_AFTERIMAGE_DAMAGE, facing: attack.facing,
        });
      }
    }
  } else if (attack.kind === 'bloodMoonCrescent') {
    attack.airHeight = Math.max(0, 24 - active * 80);
    if (attack.step === 0 && active >= 0) {
      attack.step = 1;
      const dx = player.x - enemy.x;
      if (dx * attack.facing > -10 && Math.abs(dx) < 215 && Math.abs(player.lane - enemy.lane) < 0.85) {
        if (tryParryBossCharge(state, enemy)) return;
        damagePlayerFromBoss(state, definition.damage);
      }
      burst(state, enemy.x + attack.facing * 110, groundY(enemy.lane) - 80, '#f43f5e', 16, 180);
      state.shake = Math.max(state.shake, 8);
    }
    if (attack.step === 1 && active >= 0.35) {
      attack.step = 2;
      bloodWaveVolley(state, enemy.x, enemy.lane, attack.facing, DEMON_GOD_WAVE_DAMAGE);
    }
  } else if (attack.kind === 'judgmentPlunge') {
    const descent = 0.35;
    if (active < descent) {
      const progress = clamp(active / descent, 0, 1);
      attack.airHeight = 190 * (1 - progress);
    } else {
      attack.airHeight = 0;
    }
    if (attack.step === 0 && active >= descent) {
      attack.step = 1;
      if (Math.abs(player.x - enemy.x) < 100 && Math.abs(player.lane - enemy.lane) < 0.65) {
        damagePlayerFromBoss(state, definition.damage);
      }
      addBossHazard(state, {
        kind: 'bloodCrystal', x: enemy.x, lane: enemy.lane, delay: 0.35, duration: 0.5,
        radius: 58, damage: DEMON_GOD_CRYSTAL_DAMAGE,
      });
      for (const offset of [-260, -130, 130, 260]) {
        addBossHazard(state, {
          kind: 'bloodCrystal', x: clamp(enemy.x + offset, 50, GAME_WIDTH - 50), lane: enemy.lane,
          delay: 0.55, duration: 0.5, radius: 54, damage: DEMON_GOD_CRYSTAL_DAMAGE,
        });
      }
      burst(state, enemy.x, groundY(enemy.lane) - 14, '#fb7185', 26, 210);
      state.shake = 14;
    }
  } else if (attack.kind === 'crimsonBarrage') {
    const waveTimes = [0, 0.85, 1.7];
    if (attack.step < 3 && active >= waveTimes[attack.step]) {
      const wave = attack.step;
      attack.step += 1;
      const lane = (attack.targetLane + wave) % 3;
      for (const offset of [-190, 0, 190]) {
        addBossHazard(state, {
          kind: 'bloodBolt', x: clamp(attack.targetX + offset, 50, GAME_WIDTH - 50),
          lane, delay: 0.7, duration: 0.42, radius: 46, damage: definition.damage,
        });
      }
      burst(state, enemy.x, groundY(enemy.lane) - 120, '#f43f5e', 14, 170);
      // Blink to flank the hunter's new side between waves.
      const side = wave % 2 === 0 ? 330 : -330;
      enemy.x = clamp(player.x + side, 60, GAME_WIDTH - 60);
      enemy.lane = lane;
      attack.airHeight = 70;
      burst(state, enemy.x, groundY(enemy.lane) - 100, '#fb7185', 18, 190);
      state.shake = Math.max(state.shake, 6);
    }
    attack.airHeight = Math.max(0, attack.airHeight - dt * 120);
  } else if (attack.kind === 'abyssRiftSnare') {
    if (attack.step === 0 && active >= 0) {
      attack.step = 1;
      addBossHazard(state, {
        kind: 'abyssRift', x: attack.targetX, lane: attack.targetLane, delay: 0, duration: 1.05,
        radius: 150, damage: 0, facing: 1, hit: true,
      });
      burst(state, attack.targetX, groundY(attack.targetLane) - 30, '#e11d48', 18, 170);
    }
    if (attack.step === 1 && active >= 1.05) {
      attack.step = 2;
      for (const offset of [-180, -110, -40, 40, 110, 180]) {
        addBossHazard(state, {
          kind: 'bloodCrystal', x: clamp(attack.targetX + offset, 50, GAME_WIDTH - 50),
          lane: attack.targetLane, delay: 0, duration: 0.45, radius: 50, damage: DEMON_GOD_RIFT_CRYSTAL_DAMAGE,
        });
      }
      burst(state, attack.targetX, groundY(attack.targetLane) - 20, '#f43f5e', 24, 200);
      state.shake = 12;
    }
    if (active >= 1.05 && active < 1.35) {
      const anchorX = clamp(attack.targetX - attack.facing * 150, 60, GAME_WIDTH - 60);
      enemy.x += clamp(anchorX - enemy.x, -520 * dt, 520 * dt);
      enemy.lane += clamp(attack.targetLane - enemy.lane, -1.6 * dt, 1.6 * dt);
    }
    if (attack.step === 2 && active >= 1.3) {
      attack.step = 3;
      const dx = player.x - enemy.x;
      if (dx * attack.facing > -10 && Math.abs(dx) < 195 && Math.abs(player.lane - enemy.lane) < 0.85) {
        if (tryParryBossCharge(state, enemy)) return;
        damagePlayerFromBoss(state, definition.damage);
      }
      burst(state, enemy.x + attack.facing * 100, groundY(enemy.lane) - 70, '#fb7185', 14, 180);
      state.shake = Math.max(state.shake, 8);
    }
  } else if (attack.kind === 'bloodEclipseCataclysm') {
    if (attack.step === 0 && active >= 0.3) {
      attack.step = 1;
      addBossHazard(state, {
        kind: 'bloodBolt', x: GAME_WIDTH / 2, lane: 1, delay: 0.35, duration: 0.8,
        radius: 150, damage: definition.damage,
      });
      state.shake = Math.max(state.shake, 10);
    }
    if (attack.step === 1 && active >= 1.6) {
      attack.step = 2;
      for (const boltX of [170, 790]) {
        addBossHazard(state, {
          kind: 'bloodBolt', x: boltX, lane: 1, delay: 0.5, duration: 0.42,
          radius: 48, damage: 16,
        });
      }
    }
    if (attack.step === 2 && active >= 2.8) {
      attack.step = 3;
      const offsets = [450, 330, 210, 90];
      offsets.forEach((offset, index) => {
        for (const sign of [-1, 1]) {
          addBossHazard(state, {
            kind: 'bloodCrystal', x: GAME_WIDTH / 2 + sign * offset, lane: 1,
            delay: index * 0.12, duration: 0.5, radius: 52, damage: DEMON_GOD_CRYSTAL_DAMAGE,
          });
        }
      });
      state.shake = Math.max(state.shake, 12);
    }
    if (attack.step === 3 && active >= 3.9) {
      attack.step = 4;
      addBossHazard(state, {
        kind: 'obsidianRing', x: GAME_WIDTH / 2, lane: 1, delay: 0, duration: 0.5,
        radius: 235, damage: 16,
      });
      state.shake = 18;
    }
  }

  if (!enemy.bossAttack) return;
  if (attack.time >= attack.duration) finishDemonGodAttack(enemy);
}

function updateDemonGodBoss(state: GameState, enemy: EnemyStateData, dt: number): void {
  if ((enemy.bossTransition ?? 0) > 0) {
    enemy.bossTransition = Math.max(0, (enemy.bossTransition ?? 0) - dt);
    enemy.state = 'recover';
    enemy.timer = enemy.bossTransition;
    return;
  }
  if (enemy.bossAttack) {
    updateDemonGodAttack(state, enemy, enemy.bossAttack, dt);
    return;
  }
  if (demonGodPhase(enemy) === 2 && !enemy.bossUltimateUsed && enemy.hp <= enemy.maxHp * 0.25) {
    if (startDemonGodBossAttack(state, enemy, 'bloodEclipseCataclysm')) return;
  }
  if (enemy.state === 'recover') {
    enemy.timer -= dt;
    if (enemy.timer <= 0) enemy.state = 'chase';
    return;
  }

  enemy.attackCd -= dt;
  const dx = state.player.x - enemy.x;
  const distance = Math.abs(dx);
  const laneDifference = state.player.lane - enemy.lane;
  const upcoming = nextDemonGodKind(enemy, distance);
  // The glide needs its range first; everything else opens from the hover.
  const needsClose = upcoming === 'abyssalGlide' && distance > 330;
  if (distance > 175 || needsClose) {
    enemy.state = 'chase';
    enemy.x = clamp(enemy.x + Math.sign(dx) * enemy.speed * dt, 60, GAME_WIDTH - 60);
    enemy.lane += clamp(laneDifference, -dt * 1.4, dt * 1.4);
    if (enemy.attackCd <= 0 && !needsClose) {
      startDemonGodBossAttack(state, enemy);
    }
  } else if (enemy.attackCd <= 0) {
    startDemonGodBossAttack(state, enemy);
  }
}

// ----- Boss 7: Sovereign Kurokage, The Six-Seal Demon Lord (Abyss Mode / bossId 'kurokage') -----
// Kurokage fights in three phases keyed to his HP. Phases 1–2 use the Sealed
// Form (obsidian ō-yoroi, six magatama seal orbs, the Kuro-Maru nodachi);
// Phase 3 awakens the demon-horn, wing-halo, dual-blade form after a 2.5s
// invincible shatter transition. Seven skills (S1–S7) span the phases; P2
// summons Imperial Seal-Guard minions, P3 is a pure duel.
// Phase 1 kit: disciplined iaido (S1) + the eclipse storm (S3) + counter barrier
// (S5). The storm was phase 2 only; with one damaging attack in the opening third
// the sovereign could not answer a player at all until two thirds of his bar were
// gone.
const KUROKAGE_PHASE_ONE_POOL: KurokageBossAttackKind[] = ['severingIaido', 'tempestEclipse', 'sovereignsDecree'];
// Phase 2 kit: adds the dual-boss echoes (S2–S4) and S6 judgment.
const KUROKAGE_PHASE_TWO_POOL: KurokageBossAttackKind[] = ['severingIaido', 'twinFlameEdict', 'tempestEclipse', 'mirageSilkSnare', 'sovereignsDecree', 'judgmentSixSeals'];
// Phase 3 kit: full arsenal + exclusive S7 calamity convergence.
const KUROKAGE_PHASE_THREE_POOL: KurokageBossAttackKind[] = ['severingIaido', 'twinFlameEdict', 'tempestEclipse', 'mirageSilkSnare', 'sovereignsDecree', 'judgmentSixSeals', 'calamityConvergence'];

/** The kit a phase can draw from — exported so the balance can be asserted. */
export function kurokageSkillPoolFor(phase: 1 | 2 | 3): readonly KurokageBossAttackKind[] {
  return phase === 1 ? KUROKAGE_PHASE_ONE_POOL
    : phase === 2 ? KUROKAGE_PHASE_TWO_POOL
      : KUROKAGE_PHASE_THREE_POOL;
}

/** HP threshold (as a fraction of maxHp) at which Kurokage enters Phase 2. */
const KUROKAGE_PHASE_TWO_THRESHOLD = 0.66;
/** HP threshold (as a fraction of maxHp) at which Kurokage shatters into Phase 3. */
const KUROKAGE_PHASE_THREE_THRESHOLD = 0.30;
/** Duration of the Phase 3 shatter transition (Kurokage is invincible). */
const KUROKAGE_SHATTER_DURATION = 2.5;
/** Duration of the exhausted-knee punish window after Calamity Convergence. */
export const KUROKAGE_EXHAUST_DURATION = 1.2;
/** Maximum active Calamity Echoes before a new summon wave is suppressed. */
const KUROKAGE_ECHO_CAP = 2;
/** Track which summon waves have already fired (persisted on the enemy). */
const KUROKAGE_WAVE_FLAGS = ['waveA', 'waveB', 'waveC'] as const;
type KurokageWaveFlag = (typeof KUROKAGE_WAVE_FLAGS)[number];

function isKurokageBoss(enemy: EnemyStateData): boolean {
  return enemy.kind === 'boss' && enemy.bossId === 'kurokage';
}

function kurokagePhase(enemy: EnemyStateData): 1 | 2 | 3 {
  return enemy.kurokagePhase ?? 1;
}

function checkKurokagePhase(state: GameState, enemy: EnemyStateData): void {
  if (!isKurokageBoss(enemy) || enemy.dead) return;
  const phase = kurokagePhase(enemy);
  const hpFrac = enemy.hp / enemy.maxHp;
  const p2 = state.difficulty === 'hell' ? 0.70 : KUROKAGE_PHASE_TWO_THRESHOLD;
  const p3 = state.difficulty === 'hell' ? 0.35 : KUROKAGE_PHASE_THREE_THRESHOLD;
  if (phase === 1 && hpFrac <= p2) {
    enemy.kurokagePhase = 2;
    enemy.bossTransition = 1.4;
    enemy.bossAttack = undefined;
    enemy.decreeActive = false;
    enemy.decreeTimer = 0;
    enemy.state = 'recover';
    enemy.timer = 1.4;
    state.bossHazards = [];
    state.banner = 'Seal-Bound Ascension';
    state.bannerSub = 'Kurokage · the six seals harden';
    state.bannerTime = 2.2;
    state.shake = 20;
    burst(state, enemy.x, groundY(enemy.lane) - 90, '#fbbf24', 36, 230);
    floatText(state, enemy.x, groundY(enemy.lane) - 195, 'SEAL-BOUND ASCENSION', '#fde68a');
  } else if (phase === 2 && hpFrac <= p3) {
    enemy.kurokagePhase = 3;
    enemy.bossTransition = KUROKAGE_SHATTER_DURATION;
    enemy.bossAttack = undefined;
    enemy.decreeActive = false;
    enemy.decreeTimer = 0;
    enemy.exhaustTimer = 0;
    enemy.state = 'recover';
    enemy.timer = KUROKAGE_SHATTER_DURATION;
    enemy.freeze = 0; // shatter is not a freeze — Kurokage is invulnerable, not stunned
    state.bossHazards = [];
    state.banner = 'Six-Seal Shatter';
    state.bannerSub = 'Kurokage · the seventh seal breaks';
    state.bannerTime = 2.6;
    state.shake = 28;
    burst(state, enemy.x, groundY(enemy.lane) - 90, '#f43f5e', 48, 280);
    floatText(state, enemy.x, groundY(enemy.lane) - 195, 'SIX-SEAL SHATTER', '#fda4af');
  }
}

function nextKurokageKind(enemy: EnemyStateData, distance: number): KurokageBossAttackKind {
  const phase = kurokagePhase(enemy);
  // Phase 1: range bands — close is the iaido, distance is the storm or the
  // counter barrier. The barrier is what makes a *distant* sovereign dangerous,
  // so adding the storm to this pool must not quietly retire it.
  if (phase === 1) {
    const order: KurokageBossAttackKind[] = distance < 320
      ? ['severingIaido', 'tempestEclipse']
      : ['tempestEclipse', 'sovereignsDecree', 'severingIaido'];
    return order.find((kind) => kind !== enemy.bossLastKind) ?? order[0];
  }
  // Phases 2–3: rotation with anti-repeat.
  const pool = kurokageSkillPoolFor(phase);
  let kind = pool[(enemy.bossAttackIndex ?? 0) % pool.length];
  if (kind === enemy.bossLastKind) kind = pool[((enemy.bossAttackIndex ?? 0) + 1) % pool.length];
  return kind;
}

export function startKurokageBossAttack(
  state: GameState,
  enemy: EnemyStateData,
  requested?: KurokageBossAttackKind,
): boolean {
  if (state.over || state.paused || !isKurokageBoss(enemy) || enemy.dead || enemy.bossAttack || (enemy.bossTransition ?? 0) > 0) return false;
  // Exhausted kneel: Kurokage cannot act during the post-Calamity punish window.
  if ((enemy.exhaustTimer ?? 0) > 0) return false;
  const phase = kurokagePhase(enemy);
  let kind = requested;
  if (!kind) {
    kind = nextKurokageKind(enemy, Math.abs(state.player.x - enemy.x));
    enemy.bossAttackIndex = (enemy.bossAttackIndex ?? 0) + 1;
  }
  if (!kind) return false;
  const definition = KUROKAGE_BOSS_SKILLS[kind];
  if (definition.phase > phase) return false;
  if (kind === 'calamityConvergence') {
    if (enemy.bossUltimateUsed) return false;
    enemy.bossUltimateUsed = true;
  }
  enemy.bossLastKind = kind;
  enemy.bossAttack = {
    kind,
    time: 0,
    duration: definition.duration,
    windup: definition.windup,
    facing: state.player.x < enemy.x ? -1 : 1,
    targetX: state.player.x,
    targetLane: state.player.lane,
    startX: enemy.x,
    startLane: enemy.lane,
    hit: false,
    pulse: 0,
    step: 0,
    airHeight: 0,
  };
  enemy.state = 'windup';
  enemy.timer = definition.windup;
  if (kind === 'sovereignsDecree') {
    enemy.decreeActive = true;
    enemy.decreeTimer = definition.duration;
  }
  if (kind === 'calamityConvergence') {
    state.bossHazards = [];
    state.banner = definition.name;
    state.bannerSub = 'Survive the three beats · punish the kneel';
    state.bannerTime = 2.6;
    state.shake = 16;
  }
  if (kind === 'judgmentSixSeals') {
    state.banner = definition.name;
    state.bannerSub = 'Jump the celestial blade · find the safe lane';
    state.bannerTime = 2.2;
  }
  return true;
}

/**
 * Spawn a minified Calamity Echo of a source boss. The echo reuses the
 * source boss's 4×4 atlas at a reduced render scale, carries a low HP pool,
 * and gets a 0.5s elemental summon-ring telegraph on spawn.
 */
function spawnKurokageEcho(state: GameState, enemy: EnemyStateData, miniBossId: MiniBossId): void {
  const spec = KUROKAGE_MINI_BOSSES[miniBossId];
  const fromLeft = state.player.x > GAME_WIDTH / 2;
  const spawnX = fromLeft ? randomBetween(-110, -25) : randomBetween(GAME_WIDTH + 25, GAME_WIDTH + 110);
  // Spawn a boss-class enemy reusing the source boss's atlas.
  const echo = spawnEnemy(state, { forceKind: 'armored', forceBoss: true, forceBossId: spec.bossId });
  // Reposition the echo to the spawn point and mark it as a calamity echo.
  echo.x = spawnX;
  echo.lane = enemy.lane;
  echo.kind = 'boss';
  echo.bossId = spec.bossId;
  echo.minionId = undefined;
  echo.calamityEcho = true;
  echo.miniBossId = miniBossId;
  echo.echoColor = spec.color;
  // Reduced HP pool (2–4 hunter hits) and render scale.
  echo.hp = spec.hp;
  echo.maxHp = spec.hp;
  echo.renderScale = spec.scale;
  // Simplified echo AI: slow, aggressive, no phase transitions.
  echo.speed = 52;
  echo.attackCd = randomBetween(0.8, 1.6);
  echo.bossPhase = undefined;
  echo.bossTransition = 0;
  echo.bossAttack = undefined;
  echo.bossUltimateUsed = true;
  echo.state = 'chase';
  // Elemental summon-ring telegraph burst.
  burst(state, spawnX, groundY(echo.lane) - 50, spec.color, 22, 200);
  state.bossHazards.push({
    kind: 'groundShockwave',
    x: spawnX,
    lane: echo.lane,
    time: 0,
    delay: 0,
    duration: 0.5,
    radius: 70,
    damage: 0,
    hit: true,
  });
}

function updateKurokageAttack(state: GameState, enemy: EnemyStateData, attack: BossAttackState, dt: number): void {
  attack.time += dt;
  const active = attack.time - attack.windup;
  const def = KUROKAGE_BOSS_SKILLS[attack.kind as KurokageBossAttackKind];

  // ---- Stalk: he does not plant his feet to wind up ----
  // Measured before this pass, the sovereign was in motion in 13% of frames —
  // every windup, active window and recovery left him standing in place, and he
  // read as a statue that happened to be damaging. The six lords below him sit at
  // 37–56%. Close-range edicts now carry a half-speed stalk through the windup,
  // so the gap closes while the telegraph is up and the slash lands where he is.
  // Arena-wide casts (Judgment, Calamity, the Decree barrier) keep him planted:
  // there the telegraph is the arena, not his body.
  if (
    active < 0
    && attack.kind !== 'judgmentSixSeals'
    && attack.kind !== 'calamityConvergence'
    && attack.kind !== 'sovereignsDecree'
  ) {
    const stalkDx = state.player.x - enemy.x;
    if (Math.abs(stalkDx) > 150) {
      enemy.x = clamp(enemy.x + Math.sign(stalkDx) * enemy.speed * 0.55 * dt, 60, GAME_WIDTH - 60);
    }
    enemy.lane += clamp(state.player.lane - enemy.lane, -dt * 1.6, dt * 1.6);
  }

  // ---- S2: Twin-Flame Edict (Oni + Asura) ----
  // Two flame orbs lance toward the player's lane and an adjacent lane.
  if (attack.kind === 'twinFlameEdict') {
    if (!attack.hit && active >= 0) {
      attack.hit = true;
      attack.step = 1;
      const lanes = [attack.targetLane, (attack.targetLane + 1) % 3];
      for (let i = 0; i < 2; i += 1) {
        const lane = lanes[i];
        state.enemyProjectiles = state.enemyProjectiles ?? [];
        state.enemyProjectiles.push({
          id: state.nextEnemyId + i,
          x: enemy.x + attack.facing * 40,
          lane,
          vx: attack.facing * 320,
          damage: def.damage,
          radius: 16,
          color: '#f97316',
          coreColor: '#fef3c7',
          style: 'orb',
          life: 3.0,
          maxLife: 3.0,
          minionId: 'ashigaruBrute', // echo projectile uses a clan minion id for rendering
        });
      }
      burst(state, enemy.x + attack.facing * 40, groundY(enemy.lane) - 50, '#f97316', 14, 160);
    }
  }

  // ---- S3: Tempest Eclipse (Dragon-Oni + Demon God) ----
  // Sweeping ground shockwaves ripple across lanes during the active window.
  if (attack.kind === 'tempestEclipse') {
    if (!attack.hit && active >= 0.2) {
      attack.hit = true;
      attack.step = 1;
      for (let lane = 0; lane < 3; lane += 1) {
        state.bossHazards.push({
          kind: 'groundShockwave',
          x: enemy.x,
          lane,
          time: 0,
          delay: lane * 0.18,
          duration: 0.7,
          radius: 90,
          damage: def.damage,
          hit: false,
          facing: attack.facing,
          sourceX: enemy.x,
        });
      }
      state.shake = Math.max(state.shake, 12);
    }
  }

  // ---- S4: Mirage Silk Snare (Kitsune + Arachnid) ----
  // Silk webs drop on the player's lane and flanks — grounded hunters are snare-locked.
  if (attack.kind === 'mirageSilkSnare') {
    if (!attack.hit && active >= 0.15) {
      attack.hit = true;
      attack.step = 1;
      const lanes = [attack.targetLane, (attack.targetLane + 1) % 3, (attack.targetLane + 2) % 3];
      for (let i = 0; i < lanes.length; i += 1) {
        state.bossHazards.push({
          kind: 'shadowWeb',
          x: attack.targetX + (i - 1) * 160,
          lane: lanes[i],
          time: 0,
          delay: i * 0.12,
          duration: 2.0,
          radius: 60,
          damage: 6,
          hit: false,
        });
      }
    }
  }

  // ---- S1: Severing Iaido (P1+; P3 = 3-hit blink chain) ----
  // P1/P2: a single disciplined iaido slash. P3: blink to the player and
  // unleash three rapid slashes (the Awakened Form's blink-step warp).
  if (attack.kind === 'severingIaido') {
    const isP3 = kurokagePhase(enemy) === 3;
    if (!attack.hit && active >= 0) {
      attack.hit = true;
      attack.step = 1;
      if (isP3) {
        // Blink adjacent to the player.
        enemy.x = clamp(attack.targetX - attack.facing * 70, 60, GAME_WIDTH - 60);
        enemy.lane = attack.targetLane;
        state.kurokageBlinkSeq = (state.kurokageBlinkSeq ?? 0) + 1;
        burst(state, enemy.x, groundY(enemy.lane) - 60, '#f43f5e', 24, 220);
        state.shake = Math.max(state.shake, 10);
      } else {
        // P1/P2: a single forward slash — no blink.
        burst(state, enemy.x + attack.facing * 50, groundY(enemy.lane) - 70, '#fbbf24', 12, 180);
        state.shake = Math.max(state.shake, 6);
      }
      // P1 Crescent Wave: a crimson-gold crescent projectile lances toward
      // the player's lane. P3 fires a stacked high/low double wave.
      state.enemyProjectiles = state.enemyProjectiles ?? [];
      if (isP3) {
        // P3: stacked high/low double crescent wave — two waves, staggered lanes.
        for (let wi = 0; wi < 2; wi += 1) {
          const wlane = (attack.targetLane + wi) % 3;
          state.enemyProjectiles.push({
            id: state.nextEnemyId + wi,
            x: enemy.x + attack.facing * 50,
            lane: wlane,
            vx: attack.facing * 360,
            damage: Math.round(def.damage * 0.6),
            radius: 18,
            color: '#fbbf24',
            coreColor: '#fde68a',
            style: 'crescent',
            life: 2.8,
            maxLife: 2.8,
            minionId: 'ashigaruBrute',
          });
        }
      } else {
        // P1/P2: single crescent wave toward the player's lane.
        state.enemyProjectiles.push({
          id: state.nextEnemyId,
          x: enemy.x + attack.facing * 50,
          lane: attack.targetLane,
          vx: attack.facing * 340,
          damage: Math.round(def.damage * 0.5),
          radius: 16,
          color: '#fbbf24',
          coreColor: '#fde68a',
          style: 'crescent',
          life: 2.6,
          maxLife: 2.6,
          minionId: 'ashigaruBrute',
        });
      }
    }
    if (isP3) {
      // Three slash beats at 0.25s / 0.5s / 0.75s into the active window.
      const beatTimes = [0.25, 0.5, 0.75];
      const beatIdx = Math.floor(active / 0.25);
      if (attack.step <= beatTimes.length && active >= beatTimes[attack.step - 1] && active < beatTimes[attack.step - 1] + 0.15) {
        attack.step = Math.max(attack.step, beatIdx + 1);
        const inRange = Math.abs(state.player.x - enemy.x) < 110 && Math.abs(state.player.lane - enemy.lane) < 0.8;
        if (inRange && state.player.inv <= 0) {
          damagePlayerFromBoss(state, def.damage);
        }
        burst(state, enemy.x + attack.facing * 50, groundY(enemy.lane) - 70, '#fbbf24', 10, 180);
        state.bossHazards.push({
          kind: 'groundShockwave',
          x: enemy.x + attack.facing * 50,
          lane: enemy.lane,
          time: 0,
          delay: 0,
          duration: 0.3,
          radius: 70,
          damage: 0,
          hit: true,
          facing: attack.facing,
          sourceX: enemy.x,
        });
      }
    } else {
      // P1/P2: single slash hit at 0.3s into the active window.
      if (attack.step === 1 && active >= 0.3 && active < 0.45) {
        attack.step = 2;
        const inRange = Math.abs(state.player.x - enemy.x) < 120 && Math.abs(state.player.lane - enemy.lane) < 0.8;
        if (inRange && state.player.inv <= 0) {
          damagePlayerFromBoss(state, def.damage);
        }
        state.bossHazards.push({
          kind: 'groundShockwave',
          x: enemy.x + attack.facing * 50,
          lane: enemy.lane,
          time: 0,
          delay: 0,
          duration: 0.3,
          radius: 70,
          damage: 0,
          hit: true,
          facing: attack.facing,
          sourceX: enemy.x,
        });
      }
    }
  }

  // ---- S5: Sovereign's Decree (P1+; P3 reflects) — counter barrier ----
  // The barrier is up for the duration. P3 reflection (Sovereign's Counter
  // Lance) is handled in damageEnemy — only fires in Phase 3.
  // No projectiles spawn here — Kurokage stands tall behind the barrier.
  if (attack.kind === 'sovereignsDecree') {
    // Barrier pulses visibly; damage handled via decreeActive in damageEnemy.
    if (active > 0 && Math.floor(active * 4) % 2 === 0 && Math.random() < 0.3) {
      burst(state, enemy.x, groundY(enemy.lane) - 70, '#fbbf24', 4, 120);
    }
  }

  // ---- S6: Judgment of the Six Seals (P2+) — arena-wide celestial blade beam ----
  // A full-width celestial blade sweeps the arena; the player must be in a safe lane.
  if (attack.kind === 'judgmentSixSeals') {
    if (!attack.hit && active >= 0.4) {
      attack.hit = true;
      attack.step = 1;
      // Six seal beams across all lanes — one safe lane rotates each cast.
      const safeLane = Math.floor(state.elapsed) % 3;
      for (let lane = 0; lane < 3; lane += 1) {
        state.bossHazards.push({
          kind: 'groundShockwave',
          x: GAME_WIDTH / 2,
          lane,
          time: 0,
          delay: lane === safeLane ? 0.6 : 0,
          duration: 1.2,
          radius: lane === safeLane ? 0 : 130,
          damage: lane === safeLane ? 0 : def.damage,
          hit: false,
          facing: 1,
          sourceX: GAME_WIDTH / 2,
        });
      }
      state.shake = Math.max(state.shake, 18);
      floatText(state, GAME_WIDTH / 2, groundY(1) - 180, `SAFE LANE ${safeLane + 1}`, '#fde68a');
      // P2 Magatama Orbs: fanned six-seal orbs launched from the seal halo
      // toward the player's lane and both flanks. Slow but homing.
      state.enemyProjectiles = state.enemyProjectiles ?? [];
      const fanLanes = [attack.targetLane, (attack.targetLane + 1) % 3, (attack.targetLane + 2) % 3];
      for (let fi = 0; fi < 3; fi += 1) {
        state.enemyProjectiles.push({
          id: state.nextEnemyId + fi,
          x: enemy.x + attack.facing * 40,
          lane: fanLanes[fi],
          vx: attack.facing * 200,
          damage: Math.round(def.damage * 0.5),
          radius: 14,
          color: '#c084fc',
          coreColor: '#ede9fe',
          style: 'magatama',
          life: 4.0,
          maxLife: 4.0,
          minionId: 'ashigaruBrute',
        });
      }
    }
  }

  // ---- S7: Calamity Convergence (P3-only) — 3-beat gauntlet + exhausted kneel ----
  // Three sequential elemental bursts across lanes, then Kurokage kneels for 2.5s.
  if (attack.kind === 'calamityConvergence') {
    if (!attack.hit && active >= 0.3) {
      attack.hit = true;
      attack.step = 1;
    }
    // Three beats at 0.5s, 1.5s, 2.5s — each hits a different lane.
    const beatLane = [0, 1, 2];
    const beatTime = [0.5, 1.5, 2.5];
    for (let i = 0; i < beatTime.length; i += 1) {
      if (attack.step === i + 1 && active >= beatTime[i] && active < beatTime[i] + 0.2) {
        attack.step = i + 2;
        const lane = beatLane[i];
        state.bossHazards.push({
          kind: 'groundShockwave',
          x: attack.targetX,
          lane,
          time: 0,
          delay: 0,
          duration: 0.6,
          radius: 110,
          damage: def.damage,
          hit: false,
          facing: attack.facing,
          sourceX: attack.targetX,
        });
        state.shake = Math.max(state.shake, 14);
        burst(state, attack.targetX, groundY(lane) - 50, ['#f97316', '#a78bfa', '#f43f5e'][i], 20, 220);
      }
    }
    // After the third beat, Kurokage collapses into an exhausted kneel.
    if (attack.step >= 4 && active >= 3.0 && (enemy.exhaustTimer ?? 0) <= 0) {
      enemy.exhaustTimer = KUROKAGE_EXHAUST_DURATION;
      enemy.state = 'recover';
      enemy.timer = KUROKAGE_EXHAUST_DURATION;
      state.banner = 'Exhausted';
      state.bannerSub = 'Kurokage kneels · punish now';
      state.bannerTime = 2.0;
      burst(state, enemy.x, groundY(enemy.lane) - 50, '#94a3b8', 16, 120);
    }
  }

  // ---- Sovereign's Decree timer decay (barrier expires) ----
  if (attack.kind === 'sovereignsDecree' && (enemy.decreeTimer ?? 0) > 0) {
    enemy.decreeTimer = Math.max(0, (enemy.decreeTimer ?? 0) - dt);
    if (enemy.decreeTimer <= 0) enemy.decreeActive = false;
  }

  // Attack finishes: return to recover, set cooldown. The gap is deliberately
  // not zero: it is the window where he *walks*, and a sovereign who is always
  // mid-cast reads as a statue even when every cast is fast. 0.28 + 0.45 leaves
  // ~0.7s of visible movement (≈90px at his stride) between blows while still
  // beating the old 0.4 + 0.5, which measured at one attack every 3.75s.
  if (attack.time >= attack.duration) {
    enemy.bossAttack = undefined;
    enemy.state = 'recover';
    enemy.timer = 0.28;
    enemy.attackCd = 0.45;
    // Clear S5 barrier if the attack ended.
    if (attack.kind === 'sovereignsDecree') {
      enemy.decreeActive = false;
      enemy.decreeTimer = 0;
    }
  }
}

/**
 * Phase-3 blink-step: a shadow warp that closes the gap and leaves an afterimage.
 *
 * He lands `KUROKAGE_BLINK_LANDING` px from the hunter, on the side he came from, so
 * the warp is always into threat range (a 400px lord's body plus the hunter's reach
 * is ~245px) and never through the hunter to the other side of the arena. The lane
 * snaps to the hunter's, because a blink that lands in the wrong lane is a dodge
 * rather than a threat.
 */
function blinkKurokageStep(state: GameState, enemy: EnemyStateData): void {
  const player = state.player;
  const approach = player.x >= enemy.x ? 1 : -1;
  const walled = (x: number) => clamp(x, BOSS_WALL_PAD, GAME_WIDTH - BOSS_WALL_PAD);
  let landing = walled(player.x + approach * KUROKAGE_BLINK_LANDING);
  // A hunter pinned against the wall would otherwise pull the landing spot out of
  // the arena, and clamping it would drop him on top of (or behind) them. Come in
  // from the other side instead: the warp always lands at threat range.
  if (Math.abs(landing - player.x) < KUROKAGE_BLINK_LANDING * 0.5) {
    landing = walled(player.x - approach * KUROKAGE_BLINK_LANDING);
  }
  const ghosts = state.blinkGhosts ?? (state.blinkGhosts = []);
  ghosts.push({
    x: enemy.x,
    lane: enemy.lane,
    facing: approach,
    life: KUROKAGE_BLINK_GHOST_LIFE,
    maxLife: KUROKAGE_BLINK_GHOST_LIFE,
  });
  burst(state, enemy.x, groundY(enemy.lane) - 60, '#fbbf24', 12, 150);
  enemy.x = landing;
  enemy.lane = player.lane;
  enemy.blinkStepCd = KUROKAGE_BLINK_COOLDOWN;
  state.kurokageBlinkSeq = (state.kurokageBlinkSeq ?? 0) + 1;
  state.shake = Math.max(state.shake, 7);
  burst(state, landing, groundY(enemy.lane) - 60, '#f43f5e', 16, 170);
}

/** Age out Kurokage's blink afterimages. Runs every frame, even through hit-stop. */
export function updateBlinkGhosts(state: GameState, dt: number): void {
  const ghosts = state.blinkGhosts;
  if (!ghosts || ghosts.length === 0) return;
  let write = 0;
  for (let i = 0; i < ghosts.length; i += 1) {
    const ghost = ghosts[i];
    ghost.life -= dt;
    if (ghost.life > 0) {
      ghosts[write] = ghost;
      write += 1;
    }
  }
  ghosts.length = write;
}

function updateKurokageBoss(state: GameState, enemy: EnemyStateData, dt: number): void {
  // Phase 3 shatter transition: invincible, no action.
  if ((enemy.bossTransition ?? 0) > 0) {
    enemy.bossTransition = Math.max(0, (enemy.bossTransition ?? 0) - dt);
    enemy.state = 'recover';
    enemy.timer = enemy.bossTransition;
    // During the shatter, Kurokage is invulnerable — skip damage-phase checks.
    return;
  }

  // Exhausted kneel: Kurokage cannot act; the player has a punish window.
  if ((enemy.exhaustTimer ?? 0) > 0) {
    enemy.exhaustTimer = Math.max(0, (enemy.exhaustTimer ?? 0) - dt);
    enemy.state = 'recover';
    enemy.timer = enemy.exhaustTimer;
    if (enemy.exhaustTimer <= 0) {
      state.banner = 'Sovereign Rises';
      state.bannerSub = 'Kurokage recovers';
      state.bannerTime = 1.4;
    }
    return;
  }

  if (enemy.bossAttack) {
    updateKurokageAttack(state, enemy, enemy.bossAttack, dt);
    return;
  }

  // ---- Phase 3 gap closer ----
  // Phases 1–2 keep the regal 124px/s stalk: he closes at his own pace and a good
  // kite is a real answer. At <30% HP the Awakened Form stops conceding the arena —
  // the moment the hunter opens more than KUROKAGE_BLINK_RANGE px between attacks he
  // warps in. This is the difference between "harder" and "unbeatable by running".
  if (kurokagePhase(enemy) === 3) {
    // The Awakened Form does not stalk: faster stride on top of the warp, so the
    // gap the hunter opens between blinks closes on foot too. Synced from the
    // phase rather than set once at the transition so a phase forced by a test (or
    // a save restored mid-fight) reads the same as an earned one.
    enemy.speed = Math.round(KUROKAGE_STALK_SPEED * KUROKAGE_PHASE_THREE_SPEED_MUL);
    enemy.blinkStepCd = Math.max(0, (enemy.blinkStepCd ?? 0) - dt);
    if (enemy.blinkStepCd <= 0 && Math.abs(state.player.x - enemy.x) > KUROKAGE_BLINK_RANGE) {
      blinkKurokageStep(state, enemy);
      return; // the warp is this beat's move; he acts on the next frame
    }
  }

  // Calamity Echo summon waves: HP-triggered, fire once per wave, suppressed
  // while the echo cap is reached. Wave A (60% HP, Phase 2) → Wave B (42%, P2)
  // → Wave C (20%, P3). Each wave spawns two minified bosses from opposite flanks.
  let livingEchoes = 0;
  for (const e of state.enemies) if (!e.dead && e.calamityEcho) livingEchoes += 1;
  const echoCap = state.difficulty === 'hell' ? KUROKAGE_ECHO_CAP + 1 : KUROKAGE_ECHO_CAP;
  if (livingEchoes < echoCap) {
    const flags = enemy.kurokageWaveFlags ?? new Set<KurokageWaveFlag>();
    for (let i = 0; i < KUROKAGE_SUMMON_WAVES.length; i += 1) {
      const wave = KUROKAGE_SUMMON_WAVES[i];
      const flag = KUROKAGE_WAVE_FLAGS[i];
      if (flags.has(flag)) continue;
      const phase = kurokagePhase(enemy);
      if (wave.phase > phase) continue;
      const hpFrac = enemy.hp / enemy.maxHp;
      if (hpFrac > wave.hpTrigger) continue;
      // Fire this wave: spawn both echoes from opposite sides.
      flags.add(flag);
      enemy.kurokageWaveFlags = flags;
      spawnKurokageEcho(state, enemy, wave.miniBosses[0]);
      spawnKurokageEcho(state, enemy, wave.miniBosses[1]);
      state.banner = `Calamity Echo · Wave ${String.fromCharCode(65 + i)}`;
      state.bannerSub = `Kurokage summons the ${wave.phase === 3 ? 'seventh-seal ' : ''}echoes`;
      state.bannerTime = 2.0;
      state.shake = Math.max(state.shake, 12);
      break;
    }
  }

  if (enemy.state === 'recover') {
    enemy.timer -= dt;
    if (enemy.timer <= 0) enemy.state = 'chase';
    return;
  }

  enemy.attackCd -= dt;
  const dx = state.player.x - enemy.x;
  const distance = Math.abs(dx);
  const laneDifference = state.player.lane - enemy.lane;
  const upcoming = nextKurokageKind(enemy, distance);
  const needsClose = (upcoming === 'severingIaido' || upcoming === 'mirageSilkSnare') && distance > 360;
  if (distance > 175 || needsClose) {
    enemy.state = 'chase';
    enemy.x = clamp(enemy.x + Math.sign(dx) * enemy.speed * dt, 60, GAME_WIDTH - 60);
    enemy.lane += clamp(laneDifference, -dt * 2.8, dt * 2.8);
    if (enemy.attackCd <= 0 && !needsClose) {
      startKurokageBossAttack(state, enemy);
    }
  } else if (enemy.attackCd <= 0) {
    startKurokageBossAttack(state, enemy);
  }
}


/** Calamity Echoes are minified bosses summoned by Kurokage — they use a
 *  simplified AI: chase the hunter, land a single signature attack, and
 *  dissolve in an elemental burst on defeat. No phase transitions, no skills. */
function isKurokageEcho(enemy: EnemyStateData): boolean {
  return enemy.kind === 'boss' && enemy.calamityEcho === true;
}

function updateKurokageMiniBoss(state: GameState, enemy: EnemyStateData, dt: number): void {
  if (enemy.freeze > 0 || (enemy.stun ?? 0) > 0) return;

  // Signature attack: a single forward lunge + slash when in range.
  if (enemy.bossAttack) {
    const attack = enemy.bossAttack;
    attack.time += dt;
    const active = attack.time - attack.windup;
    if (!attack.hit && active >= 0) {
      attack.hit = true;
      const inRange = Math.abs(state.player.x - enemy.x) < 95 && Math.abs(state.player.lane - enemy.lane) < 0.8;
      if (inRange && state.player.inv <= 0) {
        damagePlayerFromBoss(state, 8);
      }
      const color = enemy.echoColor ?? '#fbbf24';
      burst(state, enemy.x + attack.facing * 40, groundY(enemy.lane) - 50, color, 12, 180);
    }
    if (attack.time >= attack.duration) {
      enemy.bossAttack = undefined;
      enemy.state = 'recover';
      enemy.timer = 0.5;
    }
    return;
  }

  if (enemy.state === 'recover') {
    enemy.timer -= dt;
    if (enemy.timer <= 0) enemy.state = 'chase';
    return;
  }

  enemy.attackCd -= dt;
  const dx = state.player.x - enemy.x;
  const distance = Math.abs(dx);
  const laneDifference = state.player.lane - enemy.lane;

  if (distance > 80) {
    enemy.state = 'chase';
    enemy.x = clamp(enemy.x + Math.sign(dx) * enemy.speed * dt, 60, GAME_WIDTH - 60);
    enemy.lane += clamp(laneDifference, -dt * 1.2, dt * 1.2);
  } else if (enemy.attackCd <= 0) {
    // Launch the single signature attack.
    enemy.bossAttack = {
      kind: 'severingIaido', // reuses the slash telegraph frame; echoes don't use skill kinds
      time: 0,
      duration: 0.8,
      windup: 0.3,
      facing: state.player.x < enemy.x ? -1 : 1,
      targetX: state.player.x,
      targetLane: state.player.lane,
      startX: enemy.x,
      startLane: enemy.lane,
      hit: false,
      pulse: 0,
      step: 0,
      airHeight: 0,
    };
    enemy.state = 'windup';
    enemy.timer = 0.3;
    enemy.attackCd = 1.8;
  }
}

// ----- Boss 5: Kitsune, the Nine-Tailed Mirage (Stage 5 / bossId 'kitsune') -----
const KITSUNE_PHASE_ONE_BANDS: KitsuneBossAttackKind[] = ['spiritMistDash', 'phantomThrust', 'foxFireSpire'];
// Phase 2 is the Nine-Tailed Mirage: only its own two skills rotate. The phase-1
// attacks are locked once she ascends (see startKitsuneBossAttack), so listing
// them here used to burn three of every five rotation slots.
const KITSUNE_PHASE_TWO_ROTATION: KitsuneBossAttackKind[] = ['mirageAmbush', 'wispBarrage'];
const KITSUNE_FAN_DAMAGE = 8;
const KITSUNE_CLONE_DAMAGE = 10;
const KITSUNE_SPIRIT_DAMAGE = 12;

function isKitsuneBoss(enemy: EnemyStateData): boolean {
  return enemy.kind === 'boss' && enemy.bossId === 'kitsune';
}

function kitsunePhase(enemy: EnemyStateData): 1 | 2 {
  return enemy.bossPhase ?? 1;
}

function isKitsuneTuned(state: GameState): boolean {
  return state.mode === 'story' && stageForState(state) === 5;
}

function checkKitsunePhase(state: GameState, enemy: EnemyStateData): void {
  const p2 = DIFFICULTY_CONFIG[state.difficulty ?? 'normal'].bossPhaseTwoFrac;
  if (!isKitsuneBoss(enemy) || enemy.dead || kitsunePhase(enemy) !== 1 || enemy.hp > enemy.maxHp * p2) return;
  enemy.bossPhase = 2;
  enemy.bossTransition = 1.4;
  enemy.bossAttack = undefined;
  enemy.state = 'recover';
  enemy.timer = 1.4;
  state.bossHazards = [];
  state.banner = 'Nine-Tailed Mirage';
  state.bannerSub = 'Kitsune · all nine tails blaze';
  state.bannerTime = 2.2;
  state.shake = 20;
  burst(state, enemy.x, groundY(enemy.lane) - 90, '#7dd3fc', 36, 230);
  floatText(state, enemy.x, groundY(enemy.lane) - 195, 'NINE-TAILED MIRAGE', '#bae6fd');
}

function nextKitsuneKind(enemy: EnemyStateData, distance: number): KitsuneBossAttackKind {
  if (kitsunePhase(enemy) === 1) {
    // Range bands: close = mist dash through you, mid = phantom thrusts, far = fox-fire spire.
    const band = distance < 280 ? 0 : distance <= 480 ? 1 : 2;
    let kind = KITSUNE_PHASE_ONE_BANDS[band];
    if (kind === enemy.bossLastKind) kind = KITSUNE_PHASE_ONE_BANDS[(band + 1) % 3];
    return kind;
  }
  const pool = KITSUNE_PHASE_TWO_ROTATION;
  return pool[(enemy.bossAttackIndex ?? 0) % pool.length];
}

export function startKitsuneBossAttack(
  state: GameState,
  enemy: EnemyStateData,
  requested?: KitsuneBossAttackKind,
): boolean {
  if (state.over || state.paused || !isKitsuneBoss(enemy) || enemy.dead || enemy.bossAttack || (enemy.bossTransition ?? 0) > 0) return false;
  const phase = kitsunePhase(enemy);
  let kind = requested;
  if (!kind) {
    kind = nextKitsuneKind(enemy, Math.abs(state.player.x - enemy.x));
    enemy.bossAttackIndex = (enemy.bossAttackIndex ?? 0) + 1;
  }
  if (!kind) return false;
  const definition = KITSUNE_BOSS_SKILLS[kind];
  if (definition.phase !== phase) return false;
  if (kind === 'kitsuneRequiem') {
    if (enemy.bossUltimateUsed) return false;
    enemy.bossUltimateUsed = true;
  }
  enemy.bossLastKind = kind;
  enemy.bossAttack = {
    kind,
    time: 0,
    duration: definition.duration,
    windup: definition.windup,
    facing: state.player.x < enemy.x ? -1 : 1,
    targetX: state.player.x,
    targetLane: state.player.lane,
    startX: enemy.x,
    startLane: enemy.lane,
    hit: false,
    pulse: 0,
    step: 0,
    airHeight: 0,
  };
  enemy.state = 'windup';
  enemy.timer = definition.windup;
  const flavor: Partial<Record<KitsuneBossAttackKind, string>> = {
    spiritMistDash: 'Spirit-Mist Dash!',
    foxFireSpire: 'Fox-Fire Spire!',
    mirageAmbush: 'Mirage Clone Ambush!',
    wispBarrage: 'Soul-Wisp Barrage!',
  };
  if (flavor[kind]) floatText(state, enemy.x, groundY(enemy.lane) - 205, flavor[kind] as string, '#bae6fd');
  if (kind === 'kitsuneRequiem') {
    state.bossHazards = [];
    state.banner = definition.name;
    state.bannerSub = 'Weave the fox spirits · flee the center detonation';
    state.bannerTime = 2.4;
  }
  return true;
}

function finishKitsuneAttack(enemy: EnemyStateData): void {
  const kind = enemy.bossAttack?.kind;
  enemy.bossAttack = undefined;
  enemy.state = 'recover';
  enemy.timer = 0.35;
  if (kind === 'spiritMistDash') enemy.attackCd = randomBetween(0.9, 1.3);
  else if (kind === 'phantomThrust') enemy.attackCd = randomBetween(1.1, 1.5);
  else if (kind === 'foxFireSpire') enemy.attackCd = randomBetween(1.4, 1.8);
  else if (kind === 'mirageAmbush') enemy.attackCd = randomBetween(0.8, 1.1);
  else if (kind === 'wispBarrage') enemy.attackCd = randomBetween(0.9, 1.2);
  else if (kind === 'kitsuneRequiem') enemy.attackCd = randomBetween(1.2, 1.6);
  else enemy.attackCd = kitsunePhase(enemy) === 2 ? randomBetween(0.6, 0.9) : randomBetween(1.0, 1.4);
}

/** Five-fold fan (or three-fold encore) of spectral naginata thrusts ahead of her. */
function phantomThrustFan(state: GameState, enemy: EnemyStateData, attack: BossAttackState, laneOffsets: number[]): void {
  laneOffsets.forEach((offset, index) => {
    addBossHazard(state, {
      kind: 'phantomThrust',
      x: clamp(enemy.x + attack.facing * (120 + index * 44), 40, GAME_WIDTH - 40),
      lane: clamp(enemy.lane + offset, 0, 2),
      delay: index * 0.09, duration: 0.4, radius: 56, damage: KITSUNE_FAN_DAMAGE, facing: attack.facing,
    });
  });
}

/** Spectral fox spirits surging across a lane from both edges toward center stage. */
function spiritSurge(state: GameState, lane: number, baseDelay: number, count: number, damage: number): void {
  for (const side of [-1, 1]) {
    for (let i = 0; i < count; i += 1) {
      addBossHazard(state, {
        kind: 'soulWisp',
        x: clamp(GAME_WIDTH / 2 + side * (430 - i * 88), 40, GAME_WIDTH - 40),
        lane, delay: baseDelay + i * 0.07, duration: 0.32, radius: 44, damage,
      });
    }
  }
}

function updateKitsuneAttack(state: GameState, enemy: EnemyStateData, attack: BossAttackState, dt: number): void {
  const definition = KITSUNE_BOSS_SKILLS[attack.kind as KitsuneBossAttackKind];
  const player = state.player;
  attack.time += dt;

  // Windup staging: the spire climbs to its plunge anchor, the requiem rises to center stage.
  if (attack.time < attack.windup) {
    const progress = clamp(attack.time / attack.windup, 0, 1);
    if (attack.kind === 'foxFireSpire') {
      const anchorX = clamp(attack.targetX - attack.facing * 170, 60, GAME_WIDTH - 60);
      enemy.x = attack.startX + (anchorX - attack.startX) * progress;
      enemy.lane = attack.startLane + (attack.targetLane - attack.startLane) * progress;
      attack.airHeight = progress * 70;
    } else if (attack.kind === 'kitsuneRequiem') {
      enemy.x = attack.startX + (GAME_WIDTH / 2 - attack.startX) * progress;
      enemy.lane = attack.startLane + (1 - attack.startLane) * progress;
      attack.airHeight = progress * 130;
    } else if (attack.kind === 'spiritMistDash') {
      attack.airHeight = progress * 26;
    } else if (attack.kind === 'mirageAmbush') {
      attack.airHeight = progress * 36;
    } else if (attack.kind === 'wispBarrage') {
      attack.airHeight = progress * 50;
    }
    enemy.state = 'windup';
    enemy.timer = attack.windup - attack.time;
    return;
  }
  enemy.state = 'chase';
  const active = attack.time - attack.windup;

  if (attack.kind === 'spiritMistDash') {
    enemy.x = clamp(enemy.x + attack.facing * 640 * dt, 60, GAME_WIDTH - 60);
    enemy.lane += clamp(attack.targetLane - enemy.lane, -2.4 * dt, 2.4 * dt);
    attack.airHeight = Math.max(0, 26 - active * 40);
    if (attack.step === 0 && active >= 0.16) {
      attack.step = 1;
      if (Math.abs(player.x - enemy.x) < 190 && Math.abs(player.lane - enemy.lane) < 0.78) {
        if (tryParryBossCharge(state, enemy)) return;
        damagePlayerFromBoss(state, definition.damage);
      }
      burst(state, enemy.x - attack.facing * 60, groundY(enemy.lane) - 40, '#bae6fd', 12, 160);
    }
    if (attack.step === 1 && active >= 0.5) {
      attack.step = 2;
      // Vanish from the glide line and reappear on the opposite flank.
      burst(state, enemy.x, groundY(enemy.lane) - 60, '#7dd3fc', 20, 200);
      enemy.x = clamp(player.x - attack.facing * 320, 60, GAME_WIDTH - 60);
      enemy.lane = clamp(attack.targetLane, 0, 2);
      burst(state, enemy.x, groundY(enemy.lane) - 60, '#7dd3fc', 20, 200);
      floatText(state, enemy.x, groundY(enemy.lane) - 170, 'Vanished!', '#bae6fd');
      state.shake = Math.max(state.shake, 4);
    }
  } else if (attack.kind === 'phantomThrust') {
    attack.airHeight = Math.max(0, 18 - active * 60);
    if (attack.step === 0 && active >= 0) {
      attack.step = 1;
      const dx = player.x - enemy.x;
      if (dx * attack.facing > -10 && Math.abs(dx) < 215 && Math.abs(player.lane - enemy.lane) < 0.85) {
        if (tryParryBossCharge(state, enemy)) return;
        damagePlayerFromBoss(state, definition.damage);
      }
      burst(state, enemy.x + attack.facing * 130, groundY(enemy.lane) - 80, '#7dd3fc', 16, 190);
      state.shake = Math.max(state.shake, 8);
    }
    if (attack.step === 1 && active >= 0.35) {
      attack.step = 2;
      phantomThrustFan(state, enemy, attack, [-1, -0.5, 0, 0.5, 1]);
    }
    if (attack.step === 2 && active >= 1.0) {
      attack.step = 3;
      phantomThrustFan(state, enemy, attack, [-0.5, 0, 0.5]);
      burst(state, enemy.x + attack.facing * 110, groundY(enemy.lane) - 70, '#bae6fd', 12, 170);
    }
  } else if (attack.kind === 'foxFireSpire') {
    attack.airHeight = Math.max(0, 70 - active * 55);
    if (attack.step === 0 && active >= 0) {
      attack.step = 1;
      addBossHazard(state, {
        kind: 'foxFirePillar', x: attack.targetX, lane: attack.targetLane,
        delay: 0.35, duration: 0.55, radius: 60, damage: definition.damage,
      });
      addBossHazard(state, {
        kind: 'foxFirePillar', x: clamp(attack.targetX + attack.facing * 195, 50, GAME_WIDTH - 50),
        lane: attack.targetLane, delay: 1.0, duration: 0.55, radius: 60, damage: definition.damage,
      });
      burst(state, attack.targetX, groundY(attack.targetLane) - 16, '#7dd3fc', 16, 170);
      state.shake = Math.max(state.shake, 8);
    }
    if (attack.step === 1 && active >= 0.65) {
      attack.step = 2;
      burst(state, clamp(attack.targetX + attack.facing * 195, 50, GAME_WIDTH - 50), groundY(attack.targetLane) - 16, '#7dd3fc', 16, 170);
    }
  } else if (attack.kind === 'mirageAmbush') {
    attack.airHeight = Math.max(0, 36 - active * 45);
    if (attack.step === 0 && active >= 0.3) {
      attack.step = 1;
      const cloneX = attack.targetX - KITSUNE_CLONE_OFFSET;
      if (Math.abs(player.x - cloneX) < 105 && Math.abs(player.lane - attack.targetLane) < 0.65) {
        damagePlayerFromBoss(state, KITSUNE_CLONE_DAMAGE);
      }
      burst(state, cloneX, groundY(attack.targetLane) - 70, '#7dd3fc', 18, 200);
      state.shake = Math.max(state.shake, 6);
    }
    if (attack.step === 1 && active >= 0.5) {
      attack.step = 2;
      const cloneX = attack.targetX + KITSUNE_CLONE_OFFSET;
      if (Math.abs(player.x - cloneX) < 105 && Math.abs(player.lane - attack.targetLane) < 0.65) {
        damagePlayerFromBoss(state, KITSUNE_CLONE_DAMAGE);
      }
      burst(state, cloneX, groundY(attack.targetLane) - 70, '#7dd3fc', 18, 200);
      state.shake = Math.max(state.shake, 6);
    }
    if (attack.step === 2 && active >= 0.85) {
      attack.step = 3;
      // The real Kitsune strikes last — crimson tips and all.
      enemy.x = clamp(attack.targetX - attack.facing * 150, 60, GAME_WIDTH - 60);
      enemy.lane = clamp(attack.targetLane, 0, 2);
      const dx = player.x - enemy.x;
      if (dx * attack.facing > -10 && Math.abs(dx) < 205 && Math.abs(player.lane - enemy.lane) < 0.85) {
        if (tryParryBossCharge(state, enemy)) return;
        damagePlayerFromBoss(state, definition.damage);
      }
      burst(state, enemy.x + attack.facing * 120, groundY(enemy.lane) - 80, '#fb7185', 20, 210);
      state.shake = 10;
    }
  } else if (attack.kind === 'wispBarrage') {
    attack.airHeight = Math.max(0, 50 - active * 40);
    if (attack.step < 3 && active >= attack.step * 0.45) {
      attack.step += 1;
      // SB_B05: the wisps actually HOME — hover a breath, then curve after the hunter.
      for (const side of [-1, 1]) {
        const fromX = clamp(enemy.x + side * 44, 40, GAME_WIDTH - 40);
        const fromLane = clamp(enemy.lane + side * 0.35, 0, 2);
        const dx = player.x - fromX;
        const dlPx = (player.lane - fromLane) * 85;
        const dist = Math.max(1, Math.hypot(dx, dlPx));
        addBossHazard(state, {
          kind: 'soulWisp', x: fromX, lane: fromLane,
          delay: 0.5, duration: 2.8, radius: 40, damage: definition.damage,
          vx: (dx / dist) * KITSUNE_WISP_SPEED * 0.35,
          vlane: ((dlPx / dist) * KITSUNE_WISP_SPEED * 0.35) / 85,
          speed: KITSUNE_WISP_SPEED, turn: 620,
        });
      }
      burst(state, enemy.x, groundY(enemy.lane) - 110, '#7dd3fc', 14, 180);
    }
  } else if (attack.kind === 'kitsuneRequiem') {
    attack.airHeight = Math.max(0, 130 - active * 70);
    if (attack.step === 0 && active >= 0.2) {
      attack.step = 1;
      const lanes = [attack.targetLane, (attack.targetLane + 1) % 3, (attack.targetLane + 2) % 3];
      lanes.forEach((lane, index) => spiritSurge(state, lane, index * 0.25, 5, KITSUNE_SPIRIT_DAMAGE));
      burst(state, 60, groundY(attack.targetLane) - 60, '#7dd3fc', 14, 170);
      burst(state, GAME_WIDTH - 60, groundY(attack.targetLane) - 60, '#7dd3fc', 14, 170);
      state.shake = Math.max(state.shake, 10);
    }
    if (attack.step === 1 && active >= 1.15) {
      attack.step = 2;
      addBossHazard(state, {
        kind: 'foxFirePillar', x: GAME_WIDTH / 2, lane: 1,
        delay: 0.8, duration: 0.9, radius: 150, damage: definition.damage,
      });
      burst(state, GAME_WIDTH / 2, groundY(1) - 20, '#bae6fd', 26, 220);
      state.shake = 14;
    }
    if (attack.step === 2 && active >= 2.1) {
      attack.step = 3;
      addBossHazard(state, {
        kind: 'obsidianRing', x: GAME_WIDTH / 2, lane: 1,
        delay: 0, duration: 0.5, radius: 240, damage: 15,
      });
      state.shake = 12;
    }
    if (attack.step === 3 && active >= 2.8) {
      attack.step = 4;
      for (const lane of [0, 1, 2]) spiritSurge(state, lane, lane * 0.15, 3, KITSUNE_SPIRIT_DAMAGE);
      state.shake = Math.max(state.shake, 8);
    }
  }

  if (!enemy.bossAttack) return;
  if (attack.time >= attack.duration) finishKitsuneAttack(enemy);
}

function updateKitsuneBoss(state: GameState, enemy: EnemyStateData, dt: number): void {
  if ((enemy.bossTransition ?? 0) > 0) {
    enemy.bossTransition = Math.max(0, (enemy.bossTransition ?? 0) - dt);
    enemy.state = 'recover';
    enemy.timer = enemy.bossTransition;
    return;
  }
  if (enemy.bossAttack) {
    updateKitsuneAttack(state, enemy, enemy.bossAttack, dt);
    return;
  }
  if (kitsunePhase(enemy) === 2 && !enemy.bossUltimateUsed && enemy.hp <= enemy.maxHp * 0.25) {
    if (startKitsuneBossAttack(state, enemy, 'kitsuneRequiem')) return;
  }
  if (enemy.state === 'recover') {
    enemy.timer -= dt;
    if (enemy.timer <= 0) enemy.state = 'chase';
    return;
  }

  enemy.attackCd -= dt;
  const dx = state.player.x - enemy.x;
  const distance = Math.abs(dx);
  const laneDifference = state.player.lane - enemy.lane;
  const upcoming = nextKitsuneKind(enemy, distance);
  // The glide needs its range first; everything else opens from the hover.
  const needsClose = upcoming === 'spiritMistDash' && distance > 430;
  // Evasive spacing: crowd her and she blinks to the far flank in a puff of mist.
  if (distance < 150 && enemy.attackCd > 0.45) {
    const away = enemy.x <= state.player.x ? -330 : 330;
    burst(state, enemy.x, groundY(enemy.lane) - 70, '#7dd3fc', 16, 190);
    enemy.x = clamp(state.player.x + away, 60, GAME_WIDTH - 60);
    enemy.lane = clamp(state.player.lane + (Math.random() < 0.5 ? -1 : 1), 0, 2);
    enemy.attackCd = 0.9;
    burst(state, enemy.x, groundY(enemy.lane) - 70, '#7dd3fc', 16, 190);
    return;
  }
  // Punish window (SB_B05): a hunter caught mid-strike eats an immediate mist dash.
  if (state.player.attack && enemy.attackCd <= 0 && distance < 520 && enemy.bossLastKind !== 'spiritMistDash') {
    if (startKitsuneBossAttack(state, enemy, 'spiritMistDash')) return;
  }
  if (distance > 170 || needsClose) {
    enemy.state = 'chase';
    enemy.x = clamp(enemy.x + Math.sign(dx) * enemy.speed * dt, 60, GAME_WIDTH - 60);
    enemy.lane += clamp(laneDifference, -1.7 * dt, 1.7 * dt);
    if (enemy.attackCd <= 0 && !needsClose) {
      startKitsuneBossAttack(state, enemy);
    }
  } else if (enemy.attackCd <= 0) {
    startKitsuneBossAttack(state, enemy);
  }
}

// ----- Boss 6: Arachnid, Queen of the Webbed Abyss (Stage 6 / bossId 'arachnid') -----
const ARACHNID_PHASE_ONE_BANDS: ArachnidBossAttackKind[] = ['crossCleave', 'skitteringRush', 'venomCrystalStomp'];
const ARACHNID_PHASE_TWO_ROTATION: ArachnidBossAttackKind[] = [
  'shadowSilkSnare',
  'subterraneanAmbush',
  'skitteringRush',
  'crossCleave',
  'venomCrystalStomp',
];
const ARACHNID_CRYSTAL_DAMAGE = 16;
const ARACHNID_WAVE_DAMAGE = 14;

function isArachnidBoss(enemy: EnemyStateData): boolean {
  return enemy.kind === 'boss' && enemy.bossId === 'arachnid';
}

function arachnidPhase(enemy: EnemyStateData): 1 | 2 {
  return enemy.bossPhase ?? 1;
}

function isArachnidTuned(state: GameState): boolean {
  return state.mode === 'story' && stageForState(state) === 6;
}

/** True while Arachnid is hidden beneath the cavern ruins during Subterranean Ambush. */
export function isArachnidSubmerged(enemy: EnemyStateData): boolean {
  const atk = enemy.bossAttack;
  if (!isArachnidBoss(enemy) || atk?.kind !== 'subterraneanAmbush') return false;
  const active = atk.time - atk.windup;
  return active >= 0.08 && active < 1.32;
}

function checkArachnidPhase(state: GameState, enemy: EnemyStateData): void {
  const p2 = DIFFICULTY_CONFIG[state.difficulty ?? 'normal'].bossPhaseTwoFrac;
  if (!isArachnidBoss(enemy) || enemy.dead || arachnidPhase(enemy) !== 1 || enemy.hp > enemy.maxHp * p2) return;
  enemy.bossPhase = 2;
  enemy.bossTransition = 1.45;
  enemy.bossAttack = undefined;
  enemy.state = 'recover';
  enemy.timer = 1.45;
  state.bossHazards = [];
  state.banner = 'Venomous Brood Awakening';
  state.bannerSub = 'Arachnid · the silk cocoons pulse with venom';
  state.bannerTime = 2.3;
  state.shake = 22;
  burst(state, enemy.x, groundY(enemy.lane) - 90, '#d946ef', 38, 240);
  burst(state, enemy.x, groundY(enemy.lane) - 40, '#f43f5e', 18, 180);
  floatText(state, enemy.x, groundY(enemy.lane) - 195, 'VENOMOUS BROOD AWAKENING', '#f5d0fe');
}

function nextArachnidKind(enemy: EnemyStateData, distance: number): ArachnidBossAttackKind {
  if (arachnidPhase(enemy) === 1) {
    // Close: sweeping cross cleave; mid: skittering scythe rush; far: venom-crystal stomp.
    const band = distance < 250 ? 0 : distance <= 520 ? 1 : 2;
    let kind = ARACHNID_PHASE_ONE_BANDS[band];
    if (kind === enemy.bossLastKind) kind = ARACHNID_PHASE_ONE_BANDS[(band + 1) % 3];
    return kind;
  }
  const pool = ARACHNID_PHASE_TWO_ROTATION;
  return pool[(enemy.bossAttackIndex ?? 0) % pool.length];
}

export function startArachnidBossAttack(
  state: GameState,
  enemy: EnemyStateData,
  requested?: ArachnidBossAttackKind,
): boolean {
  if (state.over || state.paused || !isArachnidBoss(enemy) || enemy.dead || enemy.bossAttack || (enemy.bossTransition ?? 0) > 0) return false;
  const phase = arachnidPhase(enemy);
  let kind = requested;
  if (!kind) {
    kind = nextArachnidKind(enemy, Math.abs(state.player.x - enemy.x));
    enemy.bossAttackIndex = (enemy.bossAttackIndex ?? 0) + 1;
  }
  if (!kind) return false;
  const definition = ARACHNID_BOSS_SKILLS[kind];
  if (definition.phase !== phase) return false;
  if (kind === 'abyssalBroodCataclysm') {
    if (enemy.bossUltimateUsed) return false;
    enemy.bossUltimateUsed = true;
  }
  enemy.bossLastKind = kind;
  enemy.bossAttack = {
    kind,
    time: 0,
    duration: definition.duration,
    windup: definition.windup,
    facing: state.player.x < enemy.x ? -1 : 1,
    targetX: state.player.x,
    targetLane: state.player.lane,
    startX: enemy.x,
    startLane: enemy.lane,
    hit: false,
    pulse: 0,
    step: 0,
    airHeight: 0,
  };
  enemy.state = 'windup';
  enemy.timer = definition.windup;
  const flavor: Partial<Record<ArachnidBossAttackKind, string>> = {
    skitteringRush: 'Skittering Rush!',
    crossCleave: 'Cross Cleave!',
    venomCrystalStomp: 'Venom-Crystal Stomp!',
    shadowSilkSnare: 'Shadow-Silk Snare!',
    subterraneanAmbush: 'Subterranean Ambush!',
  };
  if (flavor[kind]) floatText(state, enemy.x, groundY(enemy.lane) - 205, flavor[kind] as string, '#f5d0fe');
  if (kind === 'abyssalBroodCataclysm') {
    state.bossHazards = [];
    // Invert the roster's "flee to the rim" rule: explicitly glow the center safe zone!
    addBossHazard(state, {
      kind: 'safeZone',
      x: GAME_WIDTH / 2,
      lane: 1,
      delay: 0,
      duration: 2.9,
      radius: 135,
      damage: 0,
    });
    state.banner = definition.name;
    state.bannerSub = 'Move to the glowing SAFE center · dash the X-cleave';
    state.bannerTime = 2.5;
  }
  return true;
}

function finishArachnidAttack(enemy: EnemyStateData): void {
  const kind = enemy.bossAttack?.kind;
  enemy.bossAttack = undefined;
  enemy.state = 'recover';
  enemy.timer = 0.36;
  if (kind === 'skitteringRush') enemy.attackCd = randomBetween(0.9, 1.3);
  else if (kind === 'crossCleave') enemy.attackCd = randomBetween(1.0, 1.4);
  else if (kind === 'venomCrystalStomp') enemy.attackCd = randomBetween(1.2, 1.6);
  else if (kind === 'shadowSilkSnare') enemy.attackCd = randomBetween(0.85, 1.2);
  else if (kind === 'subterraneanAmbush') enemy.attackCd = randomBetween(0.9, 1.3);
  else if (kind === 'abyssalBroodCataclysm') enemy.attackCd = randomBetween(1.3, 1.7);
  else enemy.attackCd = arachnidPhase(enemy) === 2 ? randomBetween(0.65, 0.95) : randomBetween(1.0, 1.35);
}

/** Spawns a radial fan of jagged purple-magenta venom crystals from a ground stomp. */
function spawnVenomCrystalBurst(
  state: GameState,
  originX: number,
  originLane: number,
  baseDelay: number,
  damage: number,
): void {
  const rings: Array<{ dx: number; dLane: number; delay: number; radius: number }> = [
    { dx: -115, dLane: 0, delay: 0.05, radius: 52 },
    { dx: 115, dLane: 0, delay: 0.05, radius: 52 },
    { dx: -230, dLane: 0, delay: 0.16, radius: 54 },
    { dx: 230, dLane: 0, delay: 0.16, radius: 54 },
    { dx: -95, dLane: -1, delay: 0.12, radius: 48 },
    { dx: 95, dLane: -1, delay: 0.12, radius: 48 },
    { dx: -95, dLane: 1, delay: 0.12, radius: 48 },
    { dx: 95, dLane: 1, delay: 0.12, radius: 48 },
  ];
  rings.forEach((ring) => {
    const lane = originLane + ring.dLane;
    if (lane < 0 || lane > 2) return;
    addBossHazard(state, {
      kind: 'venomCrystal',
      x: clamp(originX + ring.dx, 44, GAME_WIDTH - 44),
      lane,
      delay: baseDelay + ring.delay,
      duration: 0.58,
      radius: ring.radius,
      damage,
    });
  });
}

function updateArachnidAttack(state: GameState, enemy: EnemyStateData, attack: BossAttackState, dt: number): void {
  const definition = ARACHNID_BOSS_SKILLS[attack.kind as ArachnidBossAttackKind];
  const player = state.player;
  attack.time += dt;

  // Windup staging: Cataclysm anchors her at center stage; stomp rears up slightly.
  if (attack.time < attack.windup) {
    const progress = clamp(attack.time / attack.windup, 0, 1);
    if (attack.kind === 'abyssalBroodCataclysm') {
      enemy.x = attack.startX + (GAME_WIDTH / 2 - attack.startX) * progress;
      enemy.lane = attack.startLane + (1 - attack.startLane) * progress;
      attack.airHeight = Math.sin(progress * Math.PI) * 32;
    } else if (attack.kind === 'venomCrystalStomp') {
      attack.airHeight = progress * 46;
    } else if (attack.kind === 'subterraneanAmbush') {
      attack.airHeight = Math.max(0, 18 * (1 - progress));
    } else {
      attack.airHeight = 0;
    }
    enemy.state = 'windup';
    enemy.timer = attack.windup - attack.time;
    return;
  }

  enemy.state = 'chase';
  const active = attack.time - attack.windup;

  if (attack.kind === 'skitteringRush') {
    if (active < 0.72) {
      enemy.x = clamp(enemy.x + attack.facing * 590 * dt, 60, GAME_WIDTH - 60);
      enemy.lane += clamp(attack.targetLane - enemy.lane, -2.2 * dt, 2.2 * dt);
      if (Math.random() < 0.55) {
        burst(state, enemy.x - attack.facing * 45, groundY(enemy.lane) - 6, '#9ca3af', 1, 55);
      }
    }
    // Mid-rush collision check + final violet-edged scythe uppercut (both parryable!).
    if (attack.step === 0 && active >= 0.16) {
      if (Math.abs(player.x - enemy.x) < 165 && Math.abs(player.lane - enemy.lane) < 0.78) {
        attack.step = 1;
        if (tryParryBossCharge(state, enemy)) return;
        damagePlayerFromBoss(state, Math.round(definition.damage * 0.75));
      }
    }
    if (attack.step < 2 && active >= 0.68) {
      attack.step = 2;
      const dx = player.x - enemy.x;
      if (dx * attack.facing > -35 && Math.abs(dx) < 225 && Math.abs(player.lane - enemy.lane) < 0.85) {
        if (tryParryBossCharge(state, enemy)) return;
        damagePlayerFromBoss(state, definition.damage, true);
      }
      burst(state, enemy.x + attack.facing * 120, groundY(enemy.lane) - 58, '#d946ef', 16, 195);
      burst(state, enemy.x + attack.facing * 100, groundY(enemy.lane) - 42, '#f43f5e', 10, 160);
      state.shake = Math.max(state.shake, 9);
    }
  } else if (attack.kind === 'crossCleave') {
    if (attack.step === 0 && active >= 0.08) {
      attack.step = 1;
      const dx = player.x - enemy.x;
      if (dx * attack.facing > -20 && Math.abs(dx) < 195 && Math.abs(player.lane - enemy.lane) < 0.85) {
        if (tryParryBossCharge(state, enemy)) return;
        damagePlayerFromBoss(state, definition.damage);
      }
      // Intersecting crimson & violet crescent scythe energy waves rushing mid-screen.
      for (const offset of [0, 0.45, -0.45]) {
        const lane = clamp(enemy.lane + offset, 0, 2);
        addBossHazard(state, {
          kind: 'crimsonCrossWave',
          x: clamp(enemy.x + attack.facing * 95, 40, GAME_WIDTH - 40),
          lane,
          delay: offset === 0 ? 0.02 : 0.14,
          duration: 1.05,
          radius: 56,
          damage: ARACHNID_WAVE_DAMAGE,
          facing: attack.facing,
          sourceX: enemy.x,
          vx: attack.facing * ARACHNID_WAVE_SPEED,
        });
      }
      burst(state, enemy.x + attack.facing * 110, groundY(enemy.lane) - 70, '#e879f9', 16, 195);
      burst(state, enemy.x + attack.facing * 110, groundY(enemy.lane) - 70, '#f43f5e', 14, 185);
      state.shake = Math.max(state.shake, 10);
    }
    if (attack.step === 1 && active >= 0.56) {
      attack.step = 2;
      addBossHazard(state, {
        kind: 'crimsonCrossWave',
        x: clamp(enemy.x + attack.facing * 100, 40, GAME_WIDTH - 40),
        lane: enemy.lane,
        delay: 0.02,
        duration: 0.95,
        radius: 64,
        damage: ARACHNID_WAVE_DAMAGE,
        facing: attack.facing,
        sourceX: enemy.x,
        vx: attack.facing * (ARACHNID_WAVE_SPEED * 1.12),
      });
      state.shake = Math.max(state.shake, 7);
    }
  } else if (attack.kind === 'venomCrystalStomp') {
    attack.airHeight = Math.max(0, 46 - active * 220);
    if (attack.step === 0 && active >= 0.14) {
      attack.step = 1;
      // Direct ground slam hit under Arachnid.
      if (Math.abs(player.x - enemy.x) < 155 && Math.abs(player.lane - enemy.lane) < 0.78 && player.jump <= ASURA_JUMP_CLEAR) {
        damagePlayerFromBoss(state, definition.damage);
      }
      spawnVenomCrystalBurst(state, enemy.x, Math.round(enemy.lane), 0.12, ARACHNID_CRYSTAL_DAMAGE);
      burst(state, enemy.x, groundY(enemy.lane) - 16, '#c084fc', 24, 210);
      burst(state, enemy.x, groundY(enemy.lane) - 8, '#e879f9', 18, 175);
      state.shake = Math.max(state.shake, 14);
    }
  } else if (attack.kind === 'shadowSilkSnare') {
    if (attack.step === 0 && active >= 0.05) {
      attack.step = 1;
      // SB_B06_Arachnid: 3 sticky Shadow-Silk web traps (8 bite dmg each) followed by a lunging strike (16).
      const targets: Array<{ x: number; lane: number }> = [
        { x: clamp(player.x, 90, GAME_WIDTH - 90), lane: clamp(Math.round(player.lane), 0, 2) },
        { x: clamp(player.x - 165, 90, GAME_WIDTH - 90), lane: clamp(Math.round(player.lane), 0, 2) },
        { x: clamp(player.x + 150, 90, GAME_WIDTH - 90), lane: clamp((Math.round(player.lane) + 1) % 3, 0, 2) },
      ];
      targets.forEach((spot, index) => {
        addBossHazard(state, {
          kind: 'shadowWeb',
          x: spot.x,
          lane: spot.lane,
          delay: 0.25 + index * 0.07,
          duration: 6.2,
          radius: 62,
          damage: ARACHNID_WEB_DAMAGE,
          snareTriggered: false,
        });
      });
      burst(state, enemy.x + attack.facing * 80, groundY(enemy.lane) - 70, '#e9d5ff', 18, 190);
      state.shake = Math.max(state.shake, 6);
    }
  } else if (attack.kind === 'subterraneanAmbush') {
    // Drop into shadows, lock two staggered purple ambush rings (0.7s telegraph, 16 dmg each), then burst out!
    if (attack.step === 0 && active >= 0.08) {
      attack.step = 1;
      burst(state, enemy.x, groundY(enemy.lane) - 55, '#9333ea', 24, 210);
      addBossHazard(state, {
        kind: 'ambushRing',
        x: clamp(player.x, 80, GAME_WIDTH - 80),
        lane: clamp(Math.round(player.lane), 0, 2),
        delay: 0.7,
        duration: 0.52,
        radius: 82,
        damage: definition.damage,
      });
    }
    if (attack.step === 1 && active >= 0.65) {
      attack.step = 2;
      attack.targetX = clamp(player.x, 80, GAME_WIDTH - 80);
      attack.targetLane = clamp(Math.round(player.lane), 0, 2);
      addBossHazard(state, {
        kind: 'ambushRing',
        x: attack.targetX,
        lane: attack.targetLane,
        delay: 0.7,
        duration: 0.6,
        radius: 108,
        damage: definition.damage,
      });
    }
    if (attack.step === 2 && active >= 1.35) {
      attack.step = 3;
      enemy.x = attack.targetX;
      enemy.lane = attack.targetLane;
      attack.facing = player.x < enemy.x ? -1 : 1;
      // Upward venom splash + spinning scythe burst on emergence!
      if (Math.abs(player.x - enemy.x) < 130 && Math.abs(player.lane - enemy.lane) < 0.78) {
        damagePlayerFromBoss(state, definition.damage, true);
      }
      addBossHazard(state, {
        kind: 'venomCrystal',
        x: clamp(enemy.x - 135, 50, GAME_WIDTH - 50),
        lane: enemy.lane,
        delay: 0.08,
        duration: 0.52,
        radius: 52,
        damage: ARACHNID_CRYSTAL_DAMAGE,
      });
      addBossHazard(state, {
        kind: 'venomCrystal',
        x: clamp(enemy.x + 135, 50, GAME_WIDTH - 50),
        lane: enemy.lane,
        delay: 0.08,
        duration: 0.52,
        radius: 52,
        damage: ARACHNID_CRYSTAL_DAMAGE,
      });
      burst(state, enemy.x, groundY(enemy.lane) - 45, '#d946ef', 28, 240);
      burst(state, enemy.x, groundY(enemy.lane) - 80, '#f43f5e', 16, 195);
      state.shake = 15;
    }
  } else if (attack.kind === 'abyssalBroodCataclysm') {
    attack.airHeight = Math.max(0, Math.sin(clamp(active / 1.4, 0, 1) * Math.PI) * 28);
    // SB_B06_Arachnid: crystals converge from both outer edges inward toward the glowing SAFE center (16+16+18=50).
    if (attack.step === 0 && active >= 0.05) {
      attack.step = 1;
      const offsets = [415, 315, 215]; // leave the center safeZone (radius 135) crystal-free
      offsets.forEach((offset, i) => {
        for (const side of [-1, 1]) {
          for (const lane of [0, 1, 2]) {
            addBossHazard(state, {
              kind: 'venomCrystal',
              x: clamp(GAME_WIDTH / 2 + side * offset, 44, GAME_WIDTH - 44),
              lane,
              delay: 0.05 + i * 0.18,
              duration: 0.48,
              radius: 54,
              damage: ARACHNID_CRYSTAL_DAMAGE,
            });
          }
        }
      });
      state.shake = Math.max(state.shake, 11);
    }
    if (attack.step === 1 && active >= 0.55) {
      attack.step = 2;
      // Massive screen-wide crimson-violet X-cleave finale (i-frame / dash cleanly through — no crouch verb).
      addBossHazard(state, {
        kind: 'cataclysmX',
        x: GAME_WIDTH / 2,
        lane: 1,
        delay: 0.42,
        duration: 0.5,
        radius: GAME_WIDTH / 2,
        damage: definition.damage,
      });
      burst(state, GAME_WIDTH / 2, groundY(1) - 110, '#f43f5e', 30, 260);
      burst(state, GAME_WIDTH / 2, groundY(1) - 110, '#d946ef', 30, 240);
      state.shake = 18;
    }
  }

  if (!enemy.bossAttack) return;
  if (attack.time >= attack.duration) finishArachnidAttack(enemy);
}

function updateArachnidBoss(state: GameState, enemy: EnemyStateData, dt: number): void {
  if ((enemy.bossTransition ?? 0) > 0) {
    enemy.bossTransition = Math.max(0, (enemy.bossTransition ?? 0) - dt);
    enemy.state = 'recover';
    enemy.timer = enemy.bossTransition;
    return;
  }
  if (enemy.bossAttack) {
    updateArachnidAttack(state, enemy, enemy.bossAttack, dt);
    return;
  }
  if (arachnidPhase(enemy) === 2 && !enemy.bossUltimateUsed && enemy.hp <= enemy.maxHp * 0.25) {
    if (startArachnidBossAttack(state, enemy, 'abyssalBroodCataclysm')) return;
  }
  if (enemy.state === 'recover') {
    enemy.timer -= dt;
    if (enemy.timer <= 0) enemy.state = 'chase';
    return;
  }

  enemy.attackCd -= dt;
  const dx = state.player.x - enemy.x;
  const distance = Math.abs(dx);
  const laneDifference = state.player.lane - enemy.lane;

  // Immediate lunging scythe strike if the hunter is snared in a Shadow-Silk web!
  if ((state.player.webSnareTimer ?? 0) > 0 && enemy.attackCd <= 0.4) {
    if (startArachnidBossAttack(state, enemy, 'skitteringRush')) return;
  }

  const upcoming = nextArachnidKind(enemy, distance);
  const needsClose = upcoming === 'crossCleave' && distance > 300;
  if (distance > 165 || needsClose) {
    enemy.state = 'chase';
    const pace = arachnidPhase(enemy) === 2 ? enemy.speed * 1.18 : enemy.speed;
    enemy.x = clamp(enemy.x + Math.sign(dx) * pace * dt, 60, GAME_WIDTH - 60);
    enemy.lane += clamp(laneDifference, -1.85 * dt, 1.85 * dt);
    if (enemy.attackCd <= 0 && !needsClose) {
      startArachnidBossAttack(state, enemy);
    }
  } else if (enemy.attackCd <= 0) {
    startArachnidBossAttack(state, enemy);
  }
}

function bossHazardHitsPlayer(state: GameState, hazard: BossHazard): boolean {
  const player = state.player;
  // Ethereal Flight: Lumi hovers over small ground hazards and falling debris.
  // Tall fire pillars, the boss's body attacks, and the cursed shockwave still connect.
  if (state.char === 'lumi' && (hazard.kind === 'groundShockwave' || hazard.kind === 'roofDebris' || hazard.kind === 'lavaPuddle' || hazard.kind === 'stormTrail')) return false;
  // Low hazards (Asura's chains/blade waves/lava, Dragon-Oni's waves, maw surges, orbs, rings, and fangs)
  // sit low enough to jump (a full jump apex is ~60px). Tall bolts still connect.
  if ((hazard.kind === 'chainSnare' || hazard.kind === 'chainSpark' || hazard.kind === 'bladeWave' || hazard.kind === 'lavaPuddle'
    || hazard.kind === 'shadowWave' || hazard.kind === 'dragonMaw' || hazard.kind === 'stormTrail' || hazard.kind === 'stormOrb'
    || hazard.kind === 'obsidianRing' || hazard.kind === 'obsidianSpike'
    || hazard.kind === 'bloodWave' || hazard.kind === 'bloodCrystal'
    || hazard.kind === 'venomCrystal' || hazard.kind === 'shadowWeb'
    || hazard.kind === 'foxFirePillar' || hazard.kind === 'phantomThrust') && player.jump > ASURA_JUMP_CLEAR) return false;
  if (hazard.kind === 'cursedShockwave') {
    const inSafeZone = state.bossHazards.some((zone) => zone.kind === 'safeZone' && Math.abs(player.x - zone.x) <= zone.radius);
    return !inSafeZone;
  }
  if (hazard.kind === 'cataclysmX') {
    // Massive screen-wide X-cleave — only dash/i-frames (checked inside hurtPlayer) bypass it.
    return true;
  }
  if (Math.abs(player.lane - hazard.lane) > 0.72) return false;
  if (hazard.kind === 'groundShockwave' && hazard.facing !== undefined && hazard.sourceX !== undefined) {
    if ((player.x - hazard.sourceX) * hazard.facing < -12) return false;
  }
  return Math.abs(player.x - hazard.x) <= hazard.radius;
}

function updateEnemyProjectiles(state: GameState, dt: number): void {
  const list = state.enemyProjectiles;
  if (!list || list.length === 0) return;
  const bounds = worldBoundsX(state);
  const player = state.player;
  let write = 0;

  for (let i = 0; i < list.length; i += 1) {
    const p = list[i];
    p.x += p.vx * dt;
    p.life -= dt;
    if (p.life <= 0 || p.x < bounds.min - 180 || p.x > bounds.max + 180) {
      continue;
    }

    // Decoy intercept: ranged minion shots detonate Vexa's mirage clones
    const hitDecoy = state.decoys.find(
      (d) => Math.abs(d.lane - p.lane) < 0.5 && Math.abs(d.x - p.x) < p.radius + 20,
    );
    if (hitDecoy) {
      burst(state, p.x, groundY(p.lane) - 44, p.color, 10, 120);
      detonateDecoy(state, hitDecoy);
      continue;
    }

    // Lantern Defense: enemy projectiles passing through the center Spirit Lantern chip it
    if (
      state.mode === 'lanternDefense'
      && Math.abs(p.lane - 1) < 0.72
      && Math.abs(p.x - GAME_WIDTH / 2) < p.radius + 26
    ) {
      hurtLantern(state, Math.max(4, Math.round(p.damage * 0.7)));
      continue;
    }

    // Player collision: cleanly dodgeable by Jumping (>45px) or Dash i-frames (player.inv > 0)
    const sameLane = Math.abs(player.lane - p.lane) < 0.45;
    const hitX = Math.abs(player.x - p.x) < p.radius + 18;
    // Check companion hero hit (real damage with 45% AI DR; stays fallen until next stage).
    const ally = state.ally;
    if (ally && ally.aiState !== 'downed' && Math.abs(p.lane - ally.lane) < 0.62 && Math.abs(p.x - ally.x) <= p.radius + 26) {
      damageAlly(state, p.damage, { burst, floatText });
      burst(state, p.x, groundY(p.lane) - 46, p.color, 8, 110);
      continue;
    }

    if (sameLane && hitX && player.jump <= 45) {
      if (player.inv <= 0) {
        // Zeko's orbiting sparks swat ranged shots out of the air. It is paid
        // for with Momentum - the bigger the bolt, the more of the orbit it
        // eats - so the guard comes out of the same charge that makes him fast:
        // hit things to earn the shield, spend the shield to keep hitting. The
        // decay timer is deliberately NOT refreshed, so blocking can't sustain
        // the aura.
        if (state.char === 'zeko' && player.momentum > 0) {
          const guardCost = sparkGuardCost(p.radius);
          if (player.momentum >= guardCost) {
            player.momentum -= guardCost;
            // The block has to be legible mid-fight: a bright ring on Zeko, a
            // hard spark spray where the shot died, and a real shake. No float
            // text - repeated per-hit messages were rejected before.
            player.guardFlash = Math.max(player.guardFlash ?? 0, 0.26);
            burst(state, p.x, groundY(p.lane) - 60, '#e0fbff', 26, 220);
            burst(state, player.x, groundY(player.lane) - 62, '#67e8f9', 12, 150);
            state.shake = Math.max(state.shake, guardCost >= 2 ? 9 : 6);
            // No hitStop: six blocks in a row would freeze the game six times.
            continue;
          }
          // Too big to shrug off with what is left in the orbit: it lands.
        }
        hurtPlayer(state, p.damage);
        burst(state, p.x, groundY(p.lane) - 46, p.color, 12, 130);
        continue;
      }
      // Dashed cleanly through — leave the bolt travelling behind you for cool feedback!
    }

    list[write] = p;
    write += 1;
  }
  list.length = write;
}

function updateBossHazards(state: GameState, dt: number): void {
  state.bossHazards.forEach((hazard) => {
    hazard.time += dt;
    // Kitsune's homing soul wisps: hover while charging, then curve after the hunter.
    if (hazard.kind === 'soulWisp' && hazard.speed) {
      if (hazard.time >= hazard.delay) {
        const player = state.player;
        const dx = player.x - hazard.x;
        const dlPx = (player.lane - hazard.lane) * 85;
        const dist = Math.max(1, Math.hypot(dx, dlPx));
        const turn = (hazard.turn ?? 620) * dt;
        hazard.vx = (hazard.vx ?? 0) + clamp((dx / dist) * hazard.speed - (hazard.vx ?? 0), -turn, turn);
        hazard.vlane = (hazard.vlane ?? 0) + clamp(((dlPx / dist) * hazard.speed) / 85 - (hazard.vlane ?? 0), -turn / 85, turn / 85);
        hazard.x = clamp(hazard.x + (hazard.vx ?? 0) * dt, 24, GAME_WIDTH - 24);
        hazard.lane = clamp(hazard.lane + (hazard.vlane ?? 0) * dt, 0, 2);
        if (!hazard.hit && Math.abs(player.x - hazard.x) <= hazard.radius && Math.abs(player.lane - hazard.lane) <= 0.62) {
          hazard.hit = true;
          const guarded = trySparkGuardHazard(state, hazard); // spark burst replaces the wisp burst
          if (!guarded) {
            damagePlayerFromBoss(state, hazard.damage);
            burst(state, hazard.x, groundY(hazard.lane) - 52, '#7dd3fc', 12, 150);
          }
          hazard.time = hazard.delay + hazard.duration; // spent on impact
        }
      }
      return;
    }
    // Arachnid's Crimson-Violet Cross Cleave crescent wave rushes forward across the cavern floor.
    if (hazard.kind === 'crimsonCrossWave' && hazard.time >= hazard.delay) {
      const nextX = hazard.x + (hazard.vx ?? 0) * dt;
      if (nextX <= 24 || nextX >= GAME_WIDTH - 24) {
        hazard.x = clamp(nextX, 24, GAME_WIDTH - 24);
        hazard.time = hazard.delay + hazard.duration; // retire at the arena wall
        return;
      }
      hazard.x = nextX;
      const player = state.player;
      if (!hazard.hit && player.jump <= ASURA_JUMP_CLEAR && Math.abs(player.x - hazard.x) <= hazard.radius && Math.abs(player.lane - hazard.lane) <= 0.68) {
        hazard.hit = true;
        damagePlayerFromBoss(state, hazard.damage);
        burst(state, hazard.x, groundY(hazard.lane) - 48, '#e879f9', 12, 160);
      }
      return;
    }
    // Arachnid's sticky Shadow-Silk web slows a grounded hunter and triggers her lunging scythe rush.
    if (hazard.kind === 'shadowWeb' && hazard.time >= hazard.delay && hazard.time < hazard.delay + hazard.duration) {
      const player = state.player;
      if (player.jump <= ASURA_JUMP_CLEAR && Math.abs(player.x - hazard.x) <= hazard.radius && Math.abs(player.lane - hazard.lane) <= 0.72) {
        player.webSnareTimer = Math.max(player.webSnareTimer ?? 0, ARACHNID_WEB_SLOW_DURATION);
        if (!hazard.snareTriggered) {
          hazard.snareTriggered = true;
          if (hazard.damage > 0) damagePlayerFromBoss(state, hazard.damage);
          burst(state, player.x, groundY(player.lane) - 18, '#e9d5ff', 14, 150);
          floatText(state, player.x, groundY(player.lane) - 110, 'SNARED!', '#f5d0fe');
          const queen = state.enemies.find((enemy) => isArachnidBoss(enemy) && !enemy.dead && !enemy.bossAttack && (enemy.bossTransition ?? 0) <= 0);
          if (queen) startArachnidBossAttack(state, queen, 'skitteringRush');
        }
      }
      return;
    }
    // Dragon-Oni's twin vortexes and the Demon God's rift drag a grounded hunter inward.
    if ((hazard.kind === 'abyssalVortex' || hazard.kind === 'abyssRift') && hazard.time >= hazard.delay && hazard.time < hazard.delay + hazard.duration) {
      const player = state.player;
      const dx = hazard.x - player.x;
      if (Math.abs(player.lane - hazard.lane) <= 0.72 && player.jump <= ASURA_JUMP_CLEAR && Math.abs(dx) < hazard.radius) {
        player.x = clamp(player.x + Math.sign(dx) * 150 * dt, 50, GAME_WIDTH - 50);
      }
    }
    if (!hazard.hit && hazard.damage > 0 && hazard.time >= hazard.delay) {
      hazard.hit = true;
      if (bossHazardHitsPlayer(state, hazard)) {
        if (!trySparkGuardHazard(state, hazard)) {
          damagePlayerFromBoss(state, hazard.damage, false, hazard.kind === 'cursedShockwave');
        }
      }
      // Companion hero also takes boss hazard damage when inside the blast radius!
      const ally = state.ally;
      if (ally && ally.aiState !== 'downed' && Math.abs(ally.x - hazard.x) <= (hazard.radius ?? 90) + 18 && Math.abs(ally.lane - hazard.lane) <= 0.85) {
        damageAlly(state, hazard.damage, { burst, floatText });
      }
      const color = hazard.kind === 'firePillar' || hazard.kind === 'roofDebris' || hazard.kind === 'cursedShockwave'
        || hazard.kind === 'dragonMaw' || hazard.kind === 'stormOrb' || hazard.kind === 'eclipseBolt' || hazard.kind === 'obsidianSpike'
        || hazard.kind === 'foxFirePillar' || hazard.kind === 'soulWisp' || hazard.kind === 'phantomThrust'
        || hazard.kind === 'venomCrystal' || hazard.kind === 'ambushRing' || hazard.kind === 'cataclysmX'
        ? '#c084fc' : '#fb7185';
      burst(state, hazard.x, groundY(Math.max(0, hazard.lane)) - 12, color, 10, 130);
    }
  });
  retainInPlace(state.bossHazards, (hazard) => hazard.time < hazard.delay + hazard.duration);
}

export function skipBossIntro(state: GameState): boolean {
  const intro = state.bossIntro;
  if (!intro || intro.timer < BOSS_INTRO_ARRIVE_AT) return false;
  state.bossIntro = null;
  state.player.inv = Math.max(state.player.inv, 0.55);
  return true;
}

/**
 * Active horizontal world bounds.
 *  - During mob waves & Endless Survival: expands to [-SIDE_SCROLL_PAD, GAME_WIDTH + SIDE_SCROLL_PAD] (1600 px).
 *  - During Boss Intro / Boss Fights / Boss Death: smoothly tightens back to [0, GAME_WIDTH] (960 px)
 *    so all 6 bosses keep 100% of their calibrated patterns, safe zones, and teleports intact.
 */
export function worldBoundsX(state: GameState): { min: number; max: number } {
  const bossPhaseActive = Boolean(
    state.bossIntro ||
    state.bossDeath ||
    state.enemies.some((enemy) => enemy.kind === 'boss' && !enemy.dead),
  );
  if (bossPhaseActive) {
    return { min: 0, max: GAME_WIDTH };
  }
  return { min: -SIDE_SCROLL_PAD, max: GAME_WIDTH + SIDE_SCROLL_PAD };
}

function updateCamera(state: GameState, dt: number): void {
  const bounds = worldBoundsX(state);
  const minCam = bounds.min;
  const maxCam = Math.max(bounds.min, bounds.max - GAME_WIDTH);
  const current = state.cameraX ?? 0;
  // Look slightly ahead in facing direction during waves; center cleanly at 0 for bosses
  const lookAhead = maxCam > minCam ? state.player.facing * 52 : 0;
  const target = maxCam > minCam
    ? clamp(state.player.x + lookAhead - GAME_WIDTH / 2, minCam, maxCam)
    : 0;
  const alpha = Math.min(1, dt * (maxCam > minCam ? 6.5 : 5.2));
  const next = current + (target - current) * alpha;
  state.cameraX = Math.abs(next - target) < 0.2 ? target : next;
}

function reducePlayerCooldowns(player: GameState['player'], delta: number): void {
  player.dashCd = Math.max(0, player.dashCd - delta);
  player.heavyCd = Math.max(0, player.heavyCd - delta);
  player.frostCrescentCd = Math.max(0, player.frostCrescentCd - delta);
  player.glacialSpireCd = Math.max(0, player.glacialSpireCd - delta);
  player.blizzardTempestCd = Math.max(0, player.blizzardTempestCd - delta);
  player.blazingLungeCd = Math.max(0, player.blazingLungeCd - delta);
  player.flameWheelCd = Math.max(0, player.flameWheelCd - delta);
  player.dragonsBreathCd = Math.max(0, player.dragonsBreathCd - delta);
  player.voltDashCd = Math.max(0, player.voltDashCd - delta);
  player.stormbellSpinCd = Math.max(0, player.stormbellSpinCd - delta);
  player.cracklingBarrageCd = Math.max(0, player.cracklingBarrageCd - delta);
  player.spiritBloomBarrageCd = Math.max(0, player.spiritBloomBarrageCd - delta);
  player.spiritLatticeCd = Math.max(0, player.spiritLatticeCd - delta);
  player.faerieWardCd = Math.max(0, player.faerieWardCd - delta);
  player.spiritFistBarrageCd = Math.max(0, player.spiritFistBarrageCd - delta);
  player.seismicCounterCd = Math.max(0, player.seismicCounterCd - delta);
  player.earthAegisCd = Math.max(0, player.earthAegisCd - delta);
  player.shadowBlinkCd = Math.max(0, player.shadowBlinkCd - delta);
  player.crescentSweepCd = Math.max(0, player.crescentSweepCd - delta);
  player.hallOfMirrorsCd = Math.max(0, player.hallOfMirrorsCd - delta);
  player.blossomSnareCd = Math.max(0, player.blossomSnareCd - delta);
  player.starfallRibbonCd = Math.max(0, player.starfallRibbonCd - delta);
  player.dreamstepBloomCd = Math.max(0, player.dreamstepBloomCd - delta);
  if (player.sigilSpreadCd) player.sigilSpreadCd = Math.max(0, player.sigilSpreadCd - delta);
  if (player.rubyLanceCd) player.rubyLanceCd = Math.max(0, player.rubyLanceCd - delta);
  if (player.crimsonSwapCd) player.crimsonSwapCd = Math.max(0, player.crimsonSwapCd - delta);
  if (player.herbTonicTossCd) player.herbTonicTossCd = Math.max(0, player.herbTonicTossCd - delta);
  if (player.vineWardCd) player.vineWardCd = Math.max(0, player.vineWardCd - delta);
  if (player.cloverBreezeCd) player.cloverBreezeCd = Math.max(0, player.cloverBreezeCd - delta);
  if (player.astaWardTimer) player.astaWardTimer = Math.max(0, player.astaWardTimer - delta);
}

export function hurtLantern(state: GameState, amount: number): void {
  if (state.mode !== 'lanternDefense' || state.over || state.paused || state.lanternHp === undefined) return;
  state.lanternHp = Math.max(0, state.lanternHp - amount);
  state.lanternFlash = 0.28;
  state.shake = Math.max(state.shake, 7);
  burst(state, GAME_WIDTH / 2, groundY(1) - 62, '#fbbf24', 12, 130);
  floatText(state, GAME_WIDTH / 2, groundY(1) - 122, `Lantern -${amount}`, '#fde68a');
  if (state.lanternHp <= 0) finishRun(state, false);
}

export function dojoSpawnDummy(state: GameState): void {
  if (state.mode !== 'training') return;
  const dummy = spawnEnemy(state, { forceKind: 'armored' });
  dummy.x = clamp(state.player.x + state.player.facing * 240, -SIDE_SCROLL_PAD + 80, GAME_WIDTH + SIDE_SCROLL_PAD - 80);
  dummy.lane = state.player.lane;
  dummy.hp = 600;
  dummy.maxHp = 600;
  dummy.speed = 65;
  floatText(state, dummy.x, groundY(dummy.lane) - 110, 'Dummy Ready', '#8de7ff');
}

export function dojoSpawnCaster(state: GameState): void {
  if (state.mode !== 'training') return;
  const caster = spawnEnemy(state, { forceKind: 'demon' });
  caster.minionId = 'shrineAcolyte';
  caster.x = clamp(state.player.x + state.player.facing * 320, -SIDE_SCROLL_PAD + 80, GAME_WIDTH + SIDE_SCROLL_PAD - 80);
  caster.lane = state.player.lane;
  caster.hp = 240;
  caster.maxHp = 240;
  caster.attackCd = 0.35;
  floatText(state, caster.x, groundY(caster.lane) - 110, 'Caster Ready', '#38bdf8');
}

export function dojoSpawnBoss(state: GameState): void {
  if (state.mode !== 'training') return;
  retainInPlace(state.enemies, (e) => e.kind !== 'boss');
  state.bossHazards = [];
  state.bossSpawned = false;
  state.bossDefeated = false;
  const idx = ((state.dojoBossIndex ?? 0) % STORY_CHAPTERS) + 1;
  state.dojoBossIndex = idx;
  state.chapter = idx;
  const boss = spawnEnemy(state, { forceBoss: true });
  floatText(state, boss.x, groundY(boss.lane) - 140, `Boss ${idx} / 6`, '#fde68a');
}

function dojoHeroDifficultyOf(state: GameState) {
  return DOJO_HERO_DIFFICULTY[state.dojoHeroDifficulty ?? 'normal'];
}

function dojoCloneSpeed(heroId: CharacterId, level: DojoHeroDifficulty): number {
  const isRanged = heroId === 'lumi' || heroId === 'vexa' || heroId === 'hana' || heroId === 'asta';
  return Math.round(CHARACTERS[heroId].speed * DOJO_HERO_DIFFICULTY[level].speedMult * (isRanged ? 0.92 : 1));
}

/** Set the sparring-clone difficulty; existing clones rescale live (HP pool + speed). */
export function dojoSetHeroDifficulty(state: GameState, level: DojoHeroDifficulty): void {
  if (state.mode !== 'training') return;
  const previous = state.dojoHeroDifficulty ?? 'normal';
  if (previous === level) return;
  state.dojoHeroDifficulty = level;
  const after = DOJO_HERO_DIFFICULTY[level];
  state.enemies.forEach((enemy) => {
    if (!enemy.heroId || enemy.dead) return;
    const hero = CHARACTERS[enemy.heroId];
    const ratio = enemy.maxHp > 0 ? enemy.hp / enemy.maxHp : 1;
    enemy.maxHp = Math.round(hero.hp * after.hpMult);
    enemy.hp = clamp(Math.round(enemy.maxHp * ratio), 1, enemy.maxHp);
    enemy.speed = dojoCloneSpeed(enemy.heroId, level);
  });
}

  /** Start a Shadow Arena 1v1 duel against an async rival or Duel Code snapshot. */
export function startArenaDuel(
  state: GameState,
  rival: ArenaRivalProfile,
  ruleset: ArenaRuleset = 'equalized',
): void {
  const hero = CHARACTERS[rival.heroId];
  if (!hero) return;
  state.mode = 'arena';
  state.arenaRival = rival;
  state.arenaRuleset = ruleset;
  state.dojoHeroDifficulty = rival.difficulty;
  state.dojoInfiniteEnergy = false;
  state.arenaComboHits = 0;
  state.arenaComboTimer = 0;
  state.arenaEnemyComboHits = 0;
  state.arenaEnemyComboTimer = 0;
  state.arenaTimeLeft = ARENA_RULES.maxMatchSeconds;
  state.banner = `Shadow Arena · ${rival.label}`;
  state.bannerSub = ruleset === 'equalized' ? 'Equalized Duel · 90s' : 'Soft-Capped Duel · 90s';

  const basePlayerHero = CHARACTERS[state.char];
  if (ruleset === 'equalized') {
    state.player.maxHp = Math.round(basePlayerHero.hp * ARENA_RULES.pvpHpMult);
    state.player.speed = basePlayerHero.speed;
    state.statAllocation = undefined;
    state.equipSpecials = [];
    state.equipBonuses = undefined;
    state.skillTreeBonuses = undefined;
  } else {
    state.player.maxHp = Math.round(
      (basePlayerHero.hp + (state.player.maxHp - basePlayerHero.hp) * ARENA_RULES.softCapFactor)
      * ARENA_RULES.pvpHpMult,
    );
    state.equipSpecials = (state.equipSpecials ?? []).filter(
      (id) => !(ARENA_RULES.disabledSpecials as readonly string[]).includes(id),
    );
    if (state.equipBonuses) {
      const f = ARENA_RULES.softCapFactor;
      const e = state.equipBonuses;
      state.equipBonuses = {
        atkPct: e.atkPct * f,
        hpPct: e.hpPct * f,
        speedPct: e.speedPct * f,
        critChance: e.critChance * f,
        energyPct: e.energyPct * f,
      };
    }
    if (state.skillTreeBonuses) {
      const f = ARENA_RULES.softCapFactor;
      const b = state.skillTreeBonuses;
      state.skillTreeBonuses = {
        atkPct: b.atkPct * f,
        hpPct: b.hpPct * f,
        speedPct: b.speedPct * f,
        critChance: b.critChance * f,
        dashCdPct: b.dashCdPct * f,
        skillCdPct: b.skillCdPct * f,
        energyGainPct: b.energyGainPct * f,
        conditionalDmgPct: b.conditionalDmgPct * f,
        bossDmgPct: b.bossDmgPct * f,
        ultDmgPct: b.ultDmgPct * f,
      };
    }
  }
  state.player.hp = state.player.maxHp;

  const prevMode = state.mode;
  state.mode = 'training';
  dojoSummonHero(state, rival.heroId);
  state.mode = prevMode;

  const diff = DOJO_HERO_DIFFICULTY[rival.difficulty];
  const clone = state.enemies.find((e) => e.heroId === rival.heroId && !e.dead);
  if (clone) {
    clone.maxHp = Math.round(hero.hp * ARENA_RULES.pvpHpMult * (ruleset === 'equalized' ? 1 : diff.hpMult));
    clone.hp = clone.maxHp;
  }
}

/** Summon a specific hero clone (PvP prep v2/v3 tuning: picker-driven). */
export function dojoSummonHero(state: GameState, heroId: CharacterId): void {
  if (state.mode !== 'training') return;
  const hero = CHARACTERS[heroId];
  if (!hero) return;
  const diff = dojoHeroDifficultyOf(state);
  const isRanged = heroId === 'lumi' || heroId === 'vexa' || heroId === 'hana' || heroId === 'asta';
  // Clean stage for the one-on-one: every other character (dummies,
  // casters, bosses, stray minions, a previous clone) leaves the arena
  // before the intro pan starts, along with any leftover hazards.
  state.enemies = [];
  state.enemyProjectiles = [];
  state.bossHazards = [];
  const clone = spawnEnemy(state, { forceKind: isRanged ? 'demon' : 'fast' });
  clone.heroId = heroId;
  clone.minionId = undefined; // actual hero — no borrowed minion sheet/profile
  clone.heroCombo = 0;
  // Behaviour tiers: cooldowns are the copied hero's OWN — a clone never casts
  // more often than the hero it mirrors. Openers stagger as fractions of each
  // real cooldown (S1 → S2 → S3), and the ultimate charges in CLONE_ULT_CD.
  const kit = HERO_SKILL_IDS[heroId];
  const seedFactors = [0.35, 0.55, 0.75];
  clone.cloneSkillCds = Object.fromEntries(
    kit.map((skill, i) => [skill, SKILL_DEFINITIONS[skill].cooldown * seedFactors[i] * diff.skillCdMult]),
  );
  clone.cloneSkillCd = Math.min(...Object.values(clone.cloneSkillCds));
  clone.cloneUltCd = CLONE_ULT_CD * diff.skillCdMult;
  clone.cloneReactHistory = [];
  clone.cloneShield = 0;
  clone.cloneGuardTimer = 0;
  clone.cloneHexStacks = 0;
  // Duel staging (Street Fighter style): both fighters reset to opposite
  // WORLD BOUNDS ends — the full roamable arena extremes (bounds.min/max
  // inset so sprites/plates stay inside the world; the count-in camera
  // frames their midpoint) —
  // facing each other in the player lane, frozen while the camera pans
  // across them and through the ROUND 1 → 3 → 2 → 1 count-in (see updateGame).
  const bounds = worldBoundsX(state);
  const centerX = (bounds.min + bounds.max) / 2;
  // Full roamable world-bounds extremes — pinned identically at every
  // aspect ratio, as far apart as the arena allows.
  const leftSpotX = clamp(bounds.min + DOJO_DUEL_EDGE_INSET, bounds.min + 60, bounds.max - 60);
  const rightSpotX = clamp(bounds.max - DOJO_DUEL_EDGE_INSET, bounds.min + 60, bounds.max - 60);
  const playerOnLeft = state.player.x < centerX;
  const petOffsetX = state.pet ? state.pet.x - state.player.x : 0;
  state.player.x = playerOnLeft ? leftSpotX : rightSpotX;
  state.player.facing = playerOnLeft ? 1 : -1;
  state.player.hp = state.player.maxHp; // fresh duel: both fighters come in whole
  state.player.attack = null;
  state.player.queued = false;
  state.player.queuedSkill = null;
  state.player.queuedUlt = false;
  state.player.dash = 0;
  // Fresh duel, fresh buttons: every skill countdown resets so the new
  // fight starts with the full kit ready (dash / heavy / arrow / lane /
  // pet assists included, ult charged), and transient combat state — self
  // buffs, slows, and any clone marks from the previous bout — clears.
  for (const skill of Object.keys(SKILL_DEFINITIONS) as SkillId[]) setSkillCooldown(state, skill, 0);
  state.player.dashCd = 0;
  state.player.heavyCd = 0;
  state.player.arrowCd = 0;
  state.player.laneCd = 0;
  state.player.energy = 100; // ult comes back charged for the new round
  state.player.guardTimer = 0;
  state.player.aegisShield = 0;
  state.player.aegisTimer = 0;
  state.player.wardTimer = 0;
  state.player.critBonusTimer = 0;
  state.player.hexSpeedTimer = 0;
  state.player.webSnareTimer = 0;
  state.player.momentum = 0;
  state.player.momentumTimer = 0;
  state.player.cloneHexStacks = 0;
  state.player.cloneHexTimer = 0;
  state.player.cloneIgniteStacks = 0;
  state.player.cloneIgniteTimer = 0;
  state.player.cloneIgniteTickAcc = 0;
  state.player.cloneStaticStacks = 0;
  state.player.cloneStaticTimer = 0;
  state.player.cloneThreadStacks = 0;
  state.player.cloneThreadTimer = 0;
  state.player.cloneEarthMarkTimer = 0;
  state.player.cloneStunTimer = 0;
  state.player.jump = 0;
  state.player.jumpVy = 0;
  if (state.pet) {
    state.pet.x = state.player.x + petOffsetX;
    state.pet.lane = state.player.lane;
    // Pet assists reset to fresh-spawn state (Pebble slam / Grimm sync).
    state.pet.assistCd = state.pet.id === 'pebble' ? 1.2 : 1.6; // as in createGameState
    state.pet.quirkTimer = 1.2;
    state.pet.syncCd = 0;
    state.pet.syncTimer = 0;
    state.pet.assistTimer = 0;
  }
  clone.x = playerOnLeft ? rightSpotX : leftSpotX;
  clone.lane = state.player.lane;
  // (enemy facing is derived from relative position — spots alone stage them)
  state.dojoIntro = DOJO_INTRO_PAN_TIME * 2; // camera pans user → enemy → user first
  state.dojoCountdown = 0; // the count-in proper starts when the pan lands back home
  state.dojoFightFlash = 0;
  state.dojoDuelResult = undefined; // new bout
  state.dojoDuelStart = undefined;
  state.dojoDuelDealt = 0;
  state.dojoDuelTaken = 0;
  state.dojoDuelStats = undefined;
  clone.hp = Math.round(hero.hp * diff.hpMult);
  clone.maxHp = clone.hp;
  clone.speed = dojoCloneSpeed(heroId, state.dojoHeroDifficulty ?? 'normal');
  clone.damage = hero.damage;
  clone.xp = 0;
  clone.score = 150;
  clone.color = hero.color;
  clone.attackCd = 0.6;
  floatText(state, clone.x, groundY(clone.lane) - 110, `${hero.name} enters the Dojo`, hero.color);
}

/** Cycle-summon the next hero in roster order (legacy + Hero button fallback). */
export function dojoSpawnHero(state: GameState): void {
  if (state.mode !== 'training') return;
  const order = Object.keys(CHARACTERS) as CharacterId[];
  const heroId = order[(state.dojoHeroIndex ?? 0) % order.length];
  state.dojoHeroIndex = (state.dojoHeroIndex ?? 0) + 1;
  dojoSummonHero(state, heroId);
}

export function dojoChangeHero(state: GameState, charId: CharacterId): void {
  if (state.mode !== 'training') return;
  const hero = CHARACTERS[charId];
  if (!hero || charId === state.char) return;
  const { x, lane, facing } = state.player;
  const fresh = createGameState(charId, 'training', state.difficulty, false, 1);
  state.char = charId;
  state.player = fresh.player;
  state.player.x = x;
  state.player.lane = lane;
  state.player.facing = facing;
  state.player.energy = 100; // training lab: come ready to test the ult
  state.pet = fresh.pet;
  if (state.pet && fresh.pet) {
    state.pet.x = x + (fresh.pet.x - 220);
    state.pet.lane = lane;
  }
  state.decoys = [];
  state.dojoDuelResult = undefined; // fresh fighter, fresh bout
  state.effects = []; // old hero's lingering skill fields go with them
  burst(state, x, groundY(lane) - 60, hero.color, 18, 180);
  floatText(state, x, groundY(lane) - 165, `${hero.name} takes the stage!`, hero.color);
}

export function dojoClearArena(state: GameState): void {
  if (state.mode !== 'training') return;
  state.dojoIntro = 0;
  state.dojoCountdown = 0; // clearing cancels any duel intro/count-in
  state.dojoFightFlash = 0;
  state.dojoDuelResult = undefined;
  state.dojoDuelStart = undefined;
  state.dojoDuelDealt = undefined;
  state.dojoDuelTaken = undefined;
  state.dojoDuelStats = undefined;
  state.enemies = [];
  state.bossHazards = [];
  state.enemyProjectiles = [];
  state.bossSpawned = false;
  state.bossDefeated = false;
  state.bossIntro = null;
  state.bossDeath = null;
  state.player.hp = state.player.maxHp;
}

export function spawnEnemy(
  state: GameState,
  options?: { cinematicIntro?: boolean; forceBoss?: boolean; forceKind?: EnemyKind; forceBossId?: BossId },
): EnemyStateData {
  const stage = stageForState(state);
  let kind: EnemyKind;
  const bossDue = options?.forceKind
    ? false
    : options?.forceBoss
      ? !state.bossSpawned
      : state.mode === 'training'
        ? false
        : state.mode === 'lanternDefense' && state.wave % 3 !== 0
          ? false
          : state.hardWaveMode
            ? false
            : !state.bossSpawned && state.kills >= bossTriggerForState(state);
  if (options?.forceKind) {
    kind = options.forceKind;
  } else if (bossDue) {
    kind = 'boss';
    state.bossSpawned = true;
  } else {
    const pool = demonPoolForStage(stage, state.mode);
    const roll = Math.random();
    if (roll < 0.25 && pool.includes('fast')) kind = 'fast';
    else if (roll < 0.43 && pool.includes('armored')) kind = 'armored';
    else {
      const regular = pool.filter((entry) => entry !== 'fast' && entry !== 'armored');
      kind = regular[Math.floor(Math.random() * regular.length)] ?? 'demon';
    }
  }
  const definition = ENEMIES[kind];
  const bossId = kind === 'boss' ? (options?.forceBossId ?? bossForStage(stage)) : undefined;
  const minionId = kind === 'boss' ? undefined : pickMinionForStage(stage, kind);
  const scale = 1 + (stage - 1) * 0.17;
  // Enemies enter from both left and right in Story and Endless Survival.
  // Bosses always enter from the opposite side of the player for fair readability.
  const bounds = worldBoundsX(state);
  const spawnFromLeft = kind === 'boss' ? state.player.x > GAME_WIDTH / 2 : Math.random() < 0.5;
  const spawnX = kind === 'boss'
    ? (spawnFromLeft ? randomBetween(-120, -25) : randomBetween(GAME_WIDTH + 25, GAME_WIDTH + 120))
    : (spawnFromLeft
      ? randomBetween(bounds.min - 110, bounds.min - 25)
      : randomBetween(bounds.max + 25, bounds.max + 110));
  const enemy: EnemyStateData = {
    id: state.nextEnemyId,
    kind,
    bossId,
    minionId,
    x: spawnX,
    lane: Math.floor(randomBetween(0, 3)),
    hp: definition.hp * scale,
    maxHp: definition.hp * scale,
    speed: definition.speed,
    damage: definition.damage + Math.floor(stage / 2),
    xp: definition.xp,
    score: definition.score,
    color: minionId ? MINION_CONFIGS[minionId].color : definition.color,
    state: 'chase',
    timer: 0,
    attackCd: randomBetween(0.5, 1.3),
    flash: 0,
    slow: 0,
    freeze: 0,
    burn: 0,
    burnTick: 0.5,
    igniteStacks: 0,
    staticStacks: 0,
    staticTimer: 0,
    threadTimer: 0,
    hexTimer: 0,
    stun: 0,
    dead: false,
  };
  const survivalBossScale = state.mode === 'survival' ? 1 + Math.floor((stage - 1) / 6) * 0.25 : 1;
  const diffCfg = DIFFICULTY_CONFIG[state.difficulty ?? 'normal'];
  if (kind === 'boss' && (isStage1Tuned(state) || (state.mode === 'survival' && bossId === 'samurai') || (state.mode === 'abyss' && bossId === 'samurai'))) {
    const hp = Math.round(STAGE_1_TUNING.bossHp * survivalBossScale);
    enemy.hp = hp;
    enemy.maxHp = hp;
  }
  if (bossId === 'samurai') {
    enemy.bossPhase = 1;
    enemy.bossTransition = 0;
    enemy.bossAttackIndex = 0;
    enemy.bossUltimateUsed = false;
  }
  if (bossId === 'inferno') {
    enemy.bossPhase = 1;
    enemy.bossTransition = 0;
    enemy.bossAttackIndex = 0;
    enemy.bossUltimateUsed = false;
    enemy.bossStance = 'vanguard';
    enemy.speed = 54;
    if (isAsuraTuned(state) || state.mode === 'survival' || state.mode === 'abyss') {
      const hp = Math.round(ASURA_STORY_HP * survivalBossScale);
      enemy.hp = hp;
      enemy.maxHp = hp;
    }
  }
  if (bossId === 'dragononi') {
    enemy.bossPhase = 1;
    enemy.bossTransition = 0;
    enemy.bossAttackIndex = 0;
    enemy.bossUltimateUsed = false;
    enemy.speed = 58;
    if (isDragonOniTuned(state) || state.mode === 'survival' || state.mode === 'abyss') {
      const hp = Math.round(DRAGON_ONI_STORY_HP * survivalBossScale);
      enemy.hp = hp;
      enemy.maxHp = hp;
    }
  }
  if (bossId === 'demongod') {
    enemy.bossPhase = 1;
    enemy.bossTransition = 0;
    enemy.bossAttackIndex = 0;
    enemy.bossUltimateUsed = false;
    enemy.bossStance = 'vanguard';
    enemy.speed = 52;
    if (isDemonGodTuned(state) || state.mode === 'survival' || state.mode === 'abyss') {
      const hp = Math.round(DEMON_GOD_STORY_HP * survivalBossScale);
      enemy.hp = hp;
      enemy.maxHp = hp;
    }
  }
  if (bossId === 'kitsune') {
    enemy.bossPhase = 1;
    enemy.bossTransition = 0;
    enemy.bossAttackIndex = 0;
    enemy.bossUltimateUsed = false;
    enemy.speed = 88; // fastest boss in the roster (SB_B05 modelled 95) — she lives on the glide
    if (isKitsuneTuned(state) || state.mode === 'survival' || state.mode === 'abyss') {
      const hp = Math.round(KITSUNE_STORY_HP * survivalBossScale);
      enemy.hp = hp;
      enemy.maxHp = hp;
    }
  }
  if (bossId === 'arachnid') {
    enemy.bossPhase = 1;
    enemy.bossTransition = 0;
    enemy.bossAttackIndex = 0;
    enemy.bossUltimateUsed = false;
    enemy.speed = 74; // relentless skittering rushdown pressure
    if (isArachnidTuned(state) || state.mode === 'survival' || state.mode === 'abyss') {
      const hp = Math.round(ARACHNID_STORY_HP * survivalBossScale);
      enemy.hp = hp;
      enemy.maxHp = hp;
    }
  }
  if (bossId === 'kurokage') {
    enemy.kurokagePhase = 1;
    enemy.bossTransition = 0;
    enemy.bossAttackIndex = 0;
    enemy.bossUltimateUsed = false;
    enemy.decreeActive = false;
    enemy.decreeTimer = 0;
    enemy.exhaustTimer = 0;
    enemy.kurokageWaveFlags = new Set();
    enemy.speed = KUROKAGE_STALK_SPEED; // regal stalk: half the hunter's pace
    // Boss Rush is a speedrun chain: its lords fight at `ENEMIES.boss.hp` scaled
    // by the fight index, not at story HP (which would drop a 3,200 HP wall at the
    // end of a ~1.5k HP gauntlet). His seals are HP-gated, though, so the curve's
    // ~364 would end Phase 1 before it lands — the rush gives him his own pool.
    const hp = Math.round((
      state.mode === 'bossRush'
        ? KUROKAGE_RUSH_HP
        : state.mode === 'story'
          ? KUROKAGE_CAMPAIGN_HP
          : KUROKAGE_STORY_HP
    ) * survivalBossScale);
    enemy.hp = hp;
    enemy.maxHp = hp;
  }
  // Apply difficulty scaling uniformly across all enemies & bosses
  if (kind === 'boss') {
    if (diffCfg.bossHpMul !== 1) {
      const scaled = Math.max(1, Math.round(enemy.maxHp * diffCfg.bossHpMul));
      enemy.hp = scaled;
      enemy.maxHp = scaled;
    }
  } else {
    if (diffCfg.enemyHpMul !== 1) {
      const scaled = Math.max(1, Math.round(enemy.maxHp * diffCfg.enemyHpMul));
      enemy.hp = scaled;
      enemy.maxHp = scaled;
    }
    if (!enemy.heroId && diffCfg.enemyFlatHpBonus > 0) {
      enemy.hp += diffCfg.enemyFlatHpBonus;
      enemy.maxHp += diffCfg.enemyFlatHpBonus;
    }
  }
  if (diffCfg.enemyDmgMul !== 1) {
    enemy.damage = Math.max(1, Math.round(enemy.damage * diffCfg.enemyDmgMul));
  }
  if (diffCfg.enemySpeedMul !== 1) {
    enemy.speed = Math.max(18, Math.round(enemy.speed * diffCfg.enemySpeedMul));
  }
  // Enhanced-mode Elite Minion affixes (stats + debuffs, zero new sprite sheets).
  if (kind !== 'boss' && !enemy.heroId && diffCfg.eliteChance > 0 && Math.random() < diffCfg.eliteChance) {
    const isRangedMinion = Boolean(enemy.minionId && RANGED_MINION_SPECS[enemy.minionId]);
    const pool: NonNullable<EnemyStateData['eliteAffix']>[] = isRangedMinion
      ? ['volley', 'venomous', 'hexed', 'frenzied']
      : ['frenzied', 'bulwark', 'venomous', 'hexed', 'siphoner'];
    const affix = pool[Math.floor(Math.random() * pool.length)];
    enemy.eliteAffix = affix;
    if (affix === 'frenzied') {
      enemy.speed = Math.round(enemy.speed * 1.22);
      enemy.hp = Math.max(1, Math.round(enemy.hp * 0.9));
      enemy.maxHp = enemy.hp;
    } else if (affix === 'bulwark') {
      enemy.hp = Math.max(1, Math.round(enemy.hp * 1.35));
      enemy.maxHp = enemy.hp;
      enemy.damage = Math.max(1, Math.round(enemy.damage * 1.15));
    } else if (affix === 'volley') {
      enemy.damage = Math.max(1, Math.round(enemy.damage * 1.15));
    } else if (affix === 'venomous') {
      enemy.hp = Math.max(1, Math.round(enemy.hp * 1.12));
      enemy.maxHp = enemy.hp;
    } else if (affix === 'hexed') {
      enemy.hp = Math.max(1, Math.round(enemy.hp * 1.15));
      enemy.maxHp = enemy.hp;
    } else if (affix === 'siphoner') {
      enemy.damage = Math.max(1, Math.round(enemy.damage * 1.1));
    }
  }
  if (state.hardWaveMode && kind !== 'boss' && !state.bossSpawned) {
    state.stageWaveSpawned = (state.stageWaveSpawned ?? 0) + 1;
  }
  state.nextEnemyId += 1;
  state.enemies.push(enemy);
  if (kind === 'boss' && bossId && options?.cinematicIntro) {
    const content = stageContentFor(stage);
    const bossSize = bossId === 'samurai' ? SAMURAI_BOSS_SIZE
      : bossId === 'inferno' ? ASURA_BOSS_SIZE
      : bossId === 'dragononi' ? DRAGON_ONI_BOSS_SIZE
      : bossId === 'demongod' ? DEMON_GOD_BOSS_SIZE
      : bossId === 'kitsune' ? KITSUNE_BOSS_SIZE
      : bossId === 'arachnid' ? ARACHNID_BOSS_SIZE
      : bossId === 'kurokage' ? KUROKAGE_BOSS_SIZE
      : ENEMIES.boss.size;
    // Kurokage closes both ladders that reach him — Abyss wave 7 and Boss Rush
    // fight VII — so his omen copy follows the boss, not the mode.
    const isKurokage = bossId === 'kurokage';
    const introTitle = isKurokage ? KUROKAGE_TITLE.toUpperCase() : (content.bossTitle ?? 'DEMON BOSS').toUpperCase();
    const introThreat = isKurokage ? KUROKAGE_THREAT : (content.bossThreat ?? 'Stand ready.');
    // Stage the boss cleanly on the center-right arena sigil facing the hunter
    enemy.x = 730;
    enemy.lane = 1;
    enemy.attackCd = 0.75;
    // Sweep away stray minions & hazards so the reveal is clean and fair
    state.bossHazards = [];
    for (const other of state.enemies) {
      if (other !== enemy && !other.dead) {
        other.dead = true;
        if (other.minionId) pushMinionVfx(state, other, MINION_CONFIGS[other.minionId].defeatVfxRow, 0.42);
      }
    }
    retainInPlace(state.enemies, (e) => !e.dead);
    state.player.inv = Math.max(state.player.inv, BOSS_INTRO_DURATION + 0.5);
    state.player.webSnareTimer = 0;
    state.player.attack = null;
    state.player.queued = false;
    state.player.queuedSkill = null;
    state.player.queuedUlt = false;
    if (state.player.x > 460) {
      state.player.x = 340;
      state.player.facing = 1;
    }
    state.bannerTime = 0;
    state.shake = Math.max(state.shake, 10);
    state.bossIntro = {
      bossId,
      title: introTitle,
      threat: introThreat,
      label: state.mode === 'story'
        ? `CHAPTER ${stage} · BOSS`
        : state.mode === 'bossRush'
          ? `GAUNTLET ${stage} / ${BOSS_RUSH_FIGHTS} · BOSS`
          : `WAVE ${stage} · BOSS`,
      x: enemy.x,
      lane: enemy.lane,
      size: bossSize,
      timer: 0,
      duration: BOSS_INTRO_DURATION,
      phase: 'omen',
      arriveTriggered: false,
      fightTriggered: false,
    };
  }
  openBossFightRecord(state, enemy);
  return enemy;
}

/**
 * Spawn one Abyss Mode wave: the wave's commander boss — minified (reduced
 * HP + render size) for the 6 lord waves, full-power for Kurokage
 * finale — plus its clan-minion escort. The boss intro cinematic plays via
 * `cinematicIntro` (which also sweeps any lingering minions for a clean
 * reveal), so the escort is spawned after the boss.
 */
export function spawnAbyssWave(state: GameState, wave: number): void {
  const index = Math.max(1, Math.min(ABYSS_WAVE_COUNT, Math.floor(wave)));
  const spec = ABYSS_WAVES[index - 1];
  const boss = spawnEnemy(state, {
    cinematicIntro: true,
    forceBoss: true,
    forceBossId: spec.boss,
  });
  // Minified lord waves: shrink the boss frame and trim its HP pool.
  if (spec.sizeScale !== 1) {
    boss.renderScale = spec.sizeScale;
    const hp = Math.max(1, Math.round(boss.maxHp * spec.hpScale));
    boss.hp = hp;
    boss.maxHp = hp;
    syncBossFightRecord(state, boss);
  }
  // Clan-minion escort for the 6 lord waves (the Lord finale is a pure duel).
  for (let i = 0; i < spec.minions; i += 1) {
    spawnEnemy(state);
  }
}

/**
 * Staleness deadline for a buffered skill/ultimate: the end of the attack
 * running when the action was pressed, plus a 0.4s grace (about one swing
 * length). A press made during any swing/cast therefore survives until
 * shortly after that swing's natural consume point, but a buffer stranded
 * past it — the swing was interrupted and the player spent seconds
 * repositioning — goes stale and is dropped in consumeBufferedAttack
 * instead of firing haunted. Light attacks keep the legacy unbounded
 * buffer (no cooldown to waste, and mash-chaining relies on it).
 */
const BUFFERED_ACTION_WINDOW_SECONDS = 0.4;

function bufferedActionDeadline(state: GameState, attack: { time: number; duration: number }): number {
  const attackEndAt = state.elapsed - attack.time + attack.duration;
  return attackEndAt + BUFFERED_ACTION_WINDOW_SECONDS;
}

/**
 * Fire whatever the player buffered during the swing that just ended.
 * Priority: ultimate > skill > light attack; anything not taken stays
 * queued for the next gap (subject to its staleness deadline). No-op while
 * an attack is still running.
 */
function consumeBufferedAttack(state: GameState): void {
  const player = state.player;
  if (player.attack) return;
  if (player.queuedUlt) {
    player.queuedUlt = false;
    if (state.elapsed <= player.queuedUltExpiresAt && startUltimate(state)) {
      // A skill buffered behind the ult was pressed deliberately into this
      // combo (ult+skill mashing is the reflex) — re-anchor its deadline to
      // the ult's end so it survives the cast. Buffers that were never
      // deferred by a consume still expire on their original schedule.
      if (player.queuedSkill && player.attack) {
        player.queuedSkillExpiresAt = bufferedActionDeadline(state, player.attack);
      }
      return;
    }
  }
  if (player.queuedSkill) {
    const queuedSkill = player.queuedSkill;
    player.queuedSkill = null;
    if (state.elapsed <= player.queuedSkillExpiresAt && startSkill(state, queuedSkill)) return;
  }
  if (player.queued) {
    player.queued = false;
    startAttack(state, 'light');
  }
}

function updatePlayer(state: GameState, dt: number, input: InputState): void {
  const player = state.player;
  // Clarity (equipment passive): hero skill cooldowns tick 8% faster.
  const skillDt = state.equipSpecials?.includes('clarity') ? dt * 1.08 : dt;
  player.inv = Math.max(0, player.inv - dt);
  player.hurtT = Math.max(0, (player.hurtT ?? 0) - dt);
  player.dashCd = Math.max(0, player.dashCd - dt);
  player.dashBoost = Math.max(0, (player.dashBoost ?? 0) - dt);
  player.heavyCd = Math.max(0, player.heavyCd - dt);
  player.frostCrescentCd = Math.max(0, player.frostCrescentCd - skillDt);
  player.glacialSpireCd = Math.max(0, player.glacialSpireCd - skillDt);
  player.blizzardTempestCd = Math.max(0, player.blizzardTempestCd - skillDt);
  if ((player.frostBarrierTimer ?? 0) > 0) {
    player.frostBarrierTimer = Math.max(0, (player.frostBarrierTimer ?? 0) - dt);
    if (player.frostBarrierTimer <= 0) {
      player.frostBarrier = 0;
      player.frostWardTimer = 0;
    }
  }
  if ((player.frostWardTimer ?? 0) > 0) {
    player.frostWardTimer = Math.max(0, (player.frostWardTimer ?? 0) - dt);
  }
  player.blazingLungeCd = Math.max(0, player.blazingLungeCd - skillDt);
  player.flameWheelCd = Math.max(0, player.flameWheelCd - skillDt);
  player.dragonsBreathCd = Math.max(0, player.dragonsBreathCd - skillDt);
  player.voltDashCd = Math.max(0, player.voltDashCd - skillDt);
  player.shadowBlinkCd = Math.max(0, player.shadowBlinkCd - skillDt);
  player.crescentSweepCd = Math.max(0, player.crescentSweepCd - skillDt);
  player.hallOfMirrorsCd = Math.max(0, player.hallOfMirrorsCd - skillDt);
  player.blossomSnareCd = Math.max(0, player.blossomSnareCd - skillDt);
  player.starfallRibbonCd = Math.max(0, player.starfallRibbonCd - skillDt);
  player.dreamstepBloomCd = Math.max(0, player.dreamstepBloomCd - skillDt);
  if (player.sigilSpreadCd) player.sigilSpreadCd = Math.max(0, player.sigilSpreadCd - skillDt);
  if (player.rubyLanceCd) player.rubyLanceCd = Math.max(0, player.rubyLanceCd - skillDt);
  if (player.crimsonSwapCd) player.crimsonSwapCd = Math.max(0, player.crimsonSwapCd - skillDt);
  if (player.herbTonicTossCd) player.herbTonicTossCd = Math.max(0, player.herbTonicTossCd - skillDt);
  if (player.vineWardCd) player.vineWardCd = Math.max(0, player.vineWardCd - skillDt);
  if (player.cloverBreezeCd) player.cloverBreezeCd = Math.max(0, player.cloverBreezeCd - skillDt);
  if (player.sovereignsAuthorityCd) player.sovereignsAuthorityCd = Math.max(0, player.sovereignsAuthorityCd - skillDt);
  if (player.shadowExchangeCd) player.shadowExchangeCd = Math.max(0, player.shadowExchangeCd - skillDt);
  if (player.paleDomainCd) player.paleDomainCd = Math.max(0, player.paleDomainCd - skillDt);
  if (player.gwynDomainTimer) player.gwynDomainTimer = Math.max(0, player.gwynDomainTimer - skillDt);
  if (player.gwynVanguardTimer) player.gwynVanguardTimer = Math.max(0, player.gwynVanguardTimer - skillDt);
  if (player.astaWardTimer) player.astaWardTimer = Math.max(0, player.astaWardTimer - skillDt);
  if (player.weakenTimer) player.weakenTimer = Math.max(0, player.weakenTimer - dt);
  if (player.poisonTimer && player.poisonTimer > 0) {
    player.poisonTimer = Math.max(0, player.poisonTimer - dt);
    player.poisonTick = (player.poisonTick ?? 0) + dt;
    if (player.poisonTick >= 1.0 && !state.over && player.hp > 1) {
      player.poisonTick -= 1.0;
      const dot = Math.min(player.hp - 1, 3);
      if (dot > 0) {
        player.hp -= dot;
        floatText(state, player.x, groundY(player.lane) - 96, `-${dot}`, '#a3e635');
      }
    }
  }
  updateJoruxSystems(state, dt);
  player.stormbellSpinCd = Math.max(0, player.stormbellSpinCd - skillDt);
  player.cracklingBarrageCd = Math.max(0, player.cracklingBarrageCd - skillDt);
  player.spiritBloomBarrageCd = Math.max(0, player.spiritBloomBarrageCd - skillDt);
  player.spiritLatticeCd = Math.max(0, player.spiritLatticeCd - skillDt);
  player.faerieWardCd = Math.max(0, player.faerieWardCd - skillDt);
  player.spiritFistBarrageCd = Math.max(0, player.spiritFistBarrageCd - skillDt);
  player.seismicCounterCd = Math.max(0, player.seismicCounterCd - skillDt);
  player.earthAegisCd = Math.max(0, player.earthAegisCd - skillDt);
  player.guardTimer = Math.max(0, player.guardTimer - dt);
  if (player.aegisTimer > 0) {
    player.aegisTimer = Math.max(0, player.aegisTimer - dt);
    if (player.aegisTimer <= 0 && player.aegisShield > 0) {
      player.aegisShield = 0;
      beginAegisBreak(state); // expiry frames 12-15 play once as the orb fades
    }
  }
  player.arrowCd = Math.max(0, player.arrowCd - dt);
  player.wardTimer = Math.max(0, player.wardTimer - dt);
  // Grimm's Eclipse Howl crit surge and Phantom Eclipse's movement surge.
  player.critBonusTimer = Math.max(0, player.critBonusTimer - dt);
  // Equipment passive timers (see equipment.ts / startDash / damageEnemy).
  player.critHealCd = Math.max(0, (player.critHealCd ?? 0) - dt);
  player.dashSurgeTimer = Math.max(0, (player.dashSurgeTimer ?? 0) - dt);
  player.mirageTimer = Math.max(0, (player.mirageTimer ?? 0) - dt);
  player.aegisRelicCd = Math.max(0, (player.aegisRelicCd ?? 0) - dt);
  player.ultBonusTimer = Math.max(0, (player.ultBonusTimer ?? 0) - dt);
  player.hexSpeedTimer = Math.max(0, player.hexSpeedTimer - dt);
  player.webSnareTimer = Math.max(0, (player.webSnareTimer ?? 0) - dt);
  if (state.mode === 'arena' && !state.dojoDuelResult && !dojoCountInActive(state)) {
    if ((state.arenaComboTimer ?? 0) > 0) {
      state.arenaComboTimer = Math.max(0, (state.arenaComboTimer ?? 0) - dt);
      if (state.arenaComboTimer <= 0) state.arenaComboHits = 0;
    }
    if ((state.arenaEnemyComboTimer ?? 0) > 0) {
      state.arenaEnemyComboTimer = Math.max(0, (state.arenaEnemyComboTimer ?? 0) - dt);
      if (state.arenaEnemyComboTimer <= 0) state.arenaEnemyComboHits = 0;
    }
    if (state.arenaTimeLeft !== undefined) {
      state.arenaTimeLeft = Math.max(0, state.arenaTimeLeft - dt);
      if (state.arenaTimeLeft <= 0) {
        const clone = state.enemies.find((e) => e.heroId && !e.dead);
        const pRatio = state.player.maxHp > 0 ? state.player.hp / state.player.maxHp : 0;
        const cRatio = clone && clone.maxHp > 0 ? clone.hp / clone.maxHp : 0;
        state.dojoDuelResult = pRatio >= cRatio ? 'win' : 'lose';
        finalizeDojoDuelStats(state);
      }
    }
  }
  if ((player.cloneHexTimer ?? 0) > 0) {
    player.cloneHexTimer = Math.max(0, player.cloneHexTimer! - dt);
    if (player.cloneHexTimer <= 0) player.cloneHexStacks = 0;
  }
  // PvP v4 mark timers: Ignite burns on the demon cadence, Static/Threads/Earth Mark lapse, Overload stun expires.
  player.cloneStunTimer = Math.max(0, (player.cloneStunTimer ?? 0) - dt);
  if ((player.cloneStaticTimer ?? 0) > 0) {
    player.cloneStaticTimer = Math.max(0, player.cloneStaticTimer! - dt);
    if (player.cloneStaticTimer <= 0) player.cloneStaticStacks = 0;
  }
  if ((player.cloneThreadTimer ?? 0) > 0) {
    player.cloneThreadTimer = Math.max(0, player.cloneThreadTimer! - dt);
    if (player.cloneThreadTimer <= 0) player.cloneThreadStacks = 0;
  }
  if ((player.cloneEarthMarkTimer ?? 0) > 0) {
    player.cloneEarthMarkTimer = Math.max(0, player.cloneEarthMarkTimer! - dt);
  }
  if ((player.cloneIgniteTimer ?? 0) > 0) {
    player.cloneIgniteTimer = Math.max(0, player.cloneIgniteTimer! - dt);
    player.cloneIgniteTickAcc = (player.cloneIgniteTickAcc ?? 0) + dt;
    if (player.cloneIgniteTickAcc >= 0.5) {
      player.cloneIgniteTickAcc = 0;
      hurtPlayer(state, cloneScaledDamage(state, 4));
    }
    if (player.cloneIgniteTimer <= 0) {
      player.cloneIgniteStacks = 0;
      player.cloneIgniteTickAcc = 0;
    }
  }
  player.laneCd = Math.max(0, player.laneCd - dt);
  player.laneHop = Math.max(0, (player.laneHop ?? 0) - dt);
  if (player.laneHop > 0) {
    const hopProgress = Math.min(1, Math.max(0, 1 - player.laneHop / LANE_HOP_DURATION));
    const hopEase = hopProgress * hopProgress * (3 - 2 * hopProgress);
    const hopFrom = player.laneHopFrom ?? player.lane;
    player.laneY = hopFrom + (player.lane - hopFrom) * hopEase;
  } else {
    player.laneY = player.lane;
  }
  player.guardFlash = Math.max(0, (player.guardFlash ?? 0) - dt);
  if (state.char === 'zeko') {
    player.momentumTimer = Math.max(0, player.momentumTimer - dt);
    if (player.momentumTimer <= 0 && player.momentum > 0) {
      player.momentum = 0;
      player.basicAttackCount = 0;
    }
  }

  if (player.jump > 0 || player.jumpVy !== 0) {
    player.jump += player.jumpVy * dt;
    player.jumpVy -= 900 * dt;
    if (player.jump <= 0) {
      player.jump = 0;
      player.jumpVy = 0;
    }
  }

  const direction = inputDirection(input);
  const stormActive = state.effects.some((effect) => effect.kind === 'blizzardTempest' && !effect.hostile);
  const momentumMultiplier = state.char === 'zeko' ? 1 + player.momentum * 0.04 : 1;
  const wardMultiplier = player.wardTimer > 0 ? 1 + FAERIE_WARD.speedPct : 1;
  const hexSurgeMultiplier = player.hexSpeedTimer > 0 ? 1 + PHANTOM_ECLIPSE.speedBuffPct : 1;
  const webSnareMultiplier = (player.webSnareTimer ?? 0) > 0 ? ARACHNID_WEB_SLOW : 1;
  const threadSlowMultiplier = 1 - SPIRIT_THREAD.slowPerStack * playerThreadStacks(state);
  const dashBoostMultiplier = 1 + DASH_BOOST_PEAK * ((player.dashBoost ?? 0) / DASH_BOOST_DURATION);
  const mirageMultiplier = (player.mirageTimer ?? 0) > 0 ? 1.12 : 1;
  const movementMultiplier = (stormActive ? 1.45 : 1) * momentumMultiplier * wardMultiplier * hexSurgeMultiplier * webSnareMultiplier * threadSlowMultiplier * dashBoostMultiplier * mirageMultiplier;
  if (player.dash > 0) {
    player.dash -= dt;
    const dashSpeed = state.char === 'ren' && player.attack?.kind === 'blazingLunge'
      ? 1550
      : state.char === 'zeko' && player.attack?.kind === 'voltDash'
        ? 1550
        : state.char === 'jorux' && player.attack?.kind === 'rubyLance'
          ? 1550
          : player.speed * 2.5;
    player.x += player.facing * dashSpeed * movementMultiplier * dt;
    player.moving = true;
  } else if ((player.cloneStunTimer ?? 0) > 0) {
    player.moving = false; // Overloaded by a Zeko clone's Tempest Fang detonation
  } else {
    player.moving = direction.x !== 0;
    if (direction.x) {
      player.facing = direction.x;
      player.x += direction.x * player.speed * movementMultiplier * dt;
    }
    if (direction.y && player.laneCd <= 0) {
      const nextLane = clamp(player.lane + Math.sign(direction.y), 0, 2);
      if (nextLane !== player.lane) {
        // Cosmetic hop: gameplay lane switches now; the sprite glides/hops
        // there over LANE_HOP_DURATION (laneY) playing the jump row.
        player.laneHopFrom = player.laneY ?? player.lane;
        player.laneHop = LANE_HOP_DURATION;
        player.lane = nextLane;
      }
      player.laneCd = 0.14;
    }
  }
  // Boss-hit shove: a linear-decay impulse on top of whatever the player is
  // doing, then the arena clamp below catches it like any other movement.
  if ((player.knockTimer ?? 0) > 0) {
    const remaining = Math.max(0, (player.knockTimer ?? 0) - dt);
    const falloff = remaining / PLAYER_KNOCKBACK.duration;
    player.x += (player.knockVx ?? 0) * falloff * dt;
    player.knockTimer = remaining;
    if (remaining === 0) player.knockVx = 0;
  }
  const bounds = worldBoundsX(state);
  const minX = bounds.min + 60;
  const maxX = bounds.max - 60;
  if (player.x < minX) {
    player.x = Math.min(minX, player.x + Math.max(420 * dt, (minX - player.x) * Math.min(1, dt * 8)));
  } else if (player.x > maxX) {
    player.x = Math.max(maxX, player.x - Math.max(420 * dt, (player.x - maxX) * Math.min(1, dt * 8)));
  } else {
    player.x = clamp(player.x, minX, maxX);
  }

  if (player.attack) {
    const attack = player.attack;
    attack.time += dt;
    // Sky Dragon Descent Phase 1 (250ms): light pull/stagger pulse near the
    // caster so the pack stays grouped for the dive impact.
    if (state.char === 'jorux' && attack.kind === 'ultimate' && state.joruxUltSeq && !state.joruxUltSeq.pulled && attack.time >= 0.25) {
      const seq = state.joruxUltSeq;
      seq.pulled = true;
      state.enemies.forEach((enemy) => {
        if (enemy.dead) return;
        if (bodyGapFrom(enemy, seq.startX, seq.lane) <= 280) {
          if (enemy.kind !== 'boss') {
            enemy.x += (seq.startX - enemy.x) * 0.35;
            enemy.lane += (seq.lane - enemy.lane) * 0.25;
          }
          enemy.slow = Math.max(enemy.slow, enemy.kind === 'boss' ? 0.4 : 0.6);
        }
      });
      burst(state, seq.startX, groundY(seq.lane) - 50, '#38bdf8', 10, 140);
    }
    if (!attack.hit && attack.time >= attack.hitAt) {
      attack.hit = true;
      if (attack.kind === 'ultimate') ultimateHit(state);
      else if (attack.kind === 'light' || attack.kind === 'heavy') basicHit(state, attack.combo, attack.kind);
      else triggerSkill(state, attack.kind);
    }
    if (attack.time >= attack.duration) {
      player.attack = null;
      consumeBufferedAttack(state);
    }
  } else {
    consumeBufferedAttack(state);
  }
}

const CLONE_BASIC_CD: Partial<Record<CharacterId, number>> = {
  yuki: 0.45, ren: 0.5, zeko: 0.34, theo: 0.55,
  lumi: SPIRIT_ARROW.cooldown, vexa: 0.55, hana: 0.5,
};
/** A clone's basic attack, resolved at windup end with the real hero formulas. */
function resolveHeroCloneBasic(state: GameState, enemy: EnemyStateData, facing: number): void {
  const player = state.player;
  const heroId = enemy.heroId!;
  const hero = CHARACTERS[heroId];
  const combo = (enemy.heroCombo ?? 0) % 4;
  const distX = Math.abs(player.x - enemy.x);
  const laneDiff = Math.abs(player.lane - enemy.lane);
  const dmgMult = dojoHeroDifficultyOf(state).dmgMult;
  const strike = (damage: number, color: string) => {
    let total = damage;
    // Theo clone: his basics plant Earth Mark on the player; the next strike
    // cashes it for the Pebble bonus (clone approximates Pebble's assist mark).
    if (heroId === 'theo' && (player.cloneEarthMarkTimer ?? 0) > 0) {
      total = Math.round(total * (1 + PET_CONFIGS.pebble.assist.debuffBonusDamagePct));
      player.cloneEarthMarkTimer = 0;
      floatText(state, player.x, groundY(player.lane) - 120, 'Earth Mark!', '#6ee7b7');
    }
    hurtPlayer(state, Math.max(1, Math.round(total * dmgMult)));
    if (heroId === 'ren') applyPlayerIgnite(state, 3.2);
    else if (heroId === 'zeko') applyPlayerStatic(state, 1);
    else if (heroId === 'theo' && (player.cloneEarthMarkTimer ?? 0) <= 0) {
      player.cloneEarthMarkTimer = PET_CONFIGS.pebble.assist.debuffDurationSec;
    }
    burst(state, player.x, groundY(player.lane) - 60, color, 6, 120);
  };
  if (heroId === 'lumi') {
    const originX = enemy.x + facing * SPIRIT_ARROW.spawnOffset;
    addSkillEffect(state, 'lumiArrowCast', originX, enemy.lane, facing,
      LUMI_ARROW_VFX_FRAMES.lumiArrowCast.duration, 0, true);
    addSkillEffect(state, 'spiritArrow', originX, enemy.lane, facing,
      SPIRIT_ARROW.duration, 0, true, [], Math.max(1, Math.round(SPIRIT_ARROW.damage * dmgMult)), 9, undefined, true);
  } else if (heroId === 'vexa') {
    addSkillEffect(state, 'hexBoltCast', enemy.x + facing * HEX_BOLT.spawnOffset, enemy.lane,
      facing, VEXA_BOLT_FRAMES.hexBoltCast.duration, 0, true);
    addSkillEffect(state, 'hexBolt', enemy.x + facing * HEX_BOLT.spawnOffset, enemy.lane, facing,
      HEX_BOLT.duration, 0, true, [], Math.max(1, Math.round((14 + combo * 3) * dmgMult)), 9, undefined, true, enemy.id);
  } else if (heroId === 'hana') {
    addSkillEffect(state, 'petalBolt', enemy.x + facing * 42, enemy.lane, facing, 0.42, 0, true);
    const pdx = (player.x - enemy.x) * facing;
    if (pdx >= -35 && pdx <= hero.range + 80 && laneDiff <= 0.72) {
      strike(Math.round(hero.damage * (combo === 3 ? 1.3 : 1)), hero.color);
    }
  } else {
    const reach = hero.range + (heroId === 'theo' ? combo * 10 : combo * 9);
    if (distX <= reach + 14 && laneDiff < 0.7) {
      let damage = heroId === 'theo' ? hero.damage + combo * 6 : hero.damage + combo * 4;
      if (heroId === 'theo' && ((enemy.heroCombo ?? 0) + 1) % 3 === 0) {
        damage = Math.round(damage * 1.5); // Spirit Echo third strike, as the real Theo
      }
      strike(damage, hero.color);
    }
  }
  enemy.heroCombo = (enemy.heroCombo ?? 0) + 1;
}


type CloneCast = SkillId | 'ultimate';

function cloneSkillReady(enemy: EnemyStateData, skill: SkillId): boolean {
  return (enemy.cloneSkillCds?.[skill] ?? 0) <= 0;
}

interface CloneTargetView {
  x: number;
  lane: number;
  facing: number;
  velX: number;
}

/**
 * Ult discipline: 0 fires the moment the ultimate charges; higher values hold
 * it for a punish window — the player mid-swing, out of energy, or weakened.
 */
function cloneUltWindow(state: GameState, discipline: number): boolean {
  if (discipline <= 0) return true;
  const player = state.player;
  if (player.attack) return true;
  if (player.energy < 50) return true;
  return player.hp / player.maxHp < 1 - 0.6 * discipline;
}

/**
 * Behaviour tiers: the clone perceives a delayed world. Each tick pushes a
 * live player snapshot and returns the one `reactionTime` seconds old (with
 * endpoint velocity for aim leading) — unless punishCommit spots the player
 * mid-swing, in which case it reacts to the live player instantly.
 */
function cloneTargetView(state: GameState, enemy: EnemyStateData, dt: number): CloneTargetView {
  const history = enemy.cloneReactHistory ?? (enemy.cloneReactHistory = []);
  history.forEach((snap) => { snap.age += dt; });
  while (history.length > 0 && history[0].age > 0.65) history.shift();
  const live = state.player;
  history.push({ x: live.x, lane: live.lane, facing: live.facing, age: 0 });
  const diff = dojoHeroDifficultyOf(state);
  let chosen = history[0];
  if (diff.punishCommit && live.attack) {
    chosen = history[history.length - 1];
  } else {
    for (let i = history.length - 1; i >= 0; i -= 1) {
      if (history[i].age >= diff.reactionTime) { chosen = history[i]; break; }
    }
  }
  const oldest = history[0];
  const velX = oldest.age > 0.05 ? (live.x - oldest.x) / oldest.age : 0;
  return { x: chosen.x, lane: chosen.lane, facing: chosen.facing, velX };
}

/**
 * A summoned hero clone casts its FULL kit — all three skills on their real
 * cooldowns plus its Shadow Burst ultimate — as hostile effects aimed at the
 * player (see the hostile branches in updateSkills). Picks the ultimate first
 * (gated by ult discipline), then situational skills by perceived range; one
 * cast per beat. Conditions and aim points read the reaction-delayed target.
 */
function tryCastHeroClone(state: GameState, enemy: EnemyStateData, facing: number, target: CloneTargetView): CloneCast | undefined {
  const player = state.player;
  const heroId = enemy.heroId!;
  const diff = dojoHeroDifficultyOf(state);
  // Conditions and aim points read the PERCEIVED player; damage still lands on the live one.
  const distX = Math.abs(target.x - enemy.x);
  const laneDiff = Math.abs(target.lane - enemy.lane);
  const playerDist = Math.hypot(target.x - enemy.x, (target.lane - enemy.lane) * 85);
  const bounds = worldBoundsX(state);
  const ultReady = (enemy.cloneUltCd ?? 0) <= 0 && cloneUltWindow(state, diff.ultDiscipline);
  const leadX = (flightTime: number) => target.x + target.velX * diff.aimLead * flightTime;
  const hurt = (amount: number) => hurtPlayer(state, cloneScaledDamage(state, amount));
  const shout = (text: string, color: string) =>
    floatText(state, enemy.x, groundY(enemy.lane) - 155, text, color);

  switch (heroId) {
    case 'yuki': {
      if (ultReady && playerDist < 330) {
        addSkillEffect(state, 'glacialNova', enemy.x, enemy.lane, facing, 0.9, 0, true, [], GLACIAL_NOVA.damage, undefined, undefined, true, enemy.id);
        hurt(GLACIAL_NOVA.damage);
        player.webSnareTimer = Math.max(player.webSnareTimer ?? 0, GLACIAL_NOVA.freeze);
        burst(state, enemy.x, groundY(enemy.lane) - 65, '#b9f4ff', 30, 230);
        shout('Glacial Nova!', '#b9f4ff');
        state.shake = Math.max(state.shake, 16);
        return 'ultimate';
      }
      if (cloneSkillReady(enemy, 'blizzardTempest') && distX < 230 && laneDiff < 1.2) {
        addSkillEffect(state, 'blizzardTempest', enemy.x, enemy.lane, facing, 3, 0, true, [], undefined, undefined, undefined, true, enemy.id);
        shout('Blizzard Tempest!', '#b9f4ff');
        return 'blizzardTempest';
      }
      if (cloneSkillReady(enemy, 'glacialSpire') && distX > 100 && distX < 540 && laneDiff < 0.7) {
        const hits: number[] = [];
        for (let i = 0; i < 5; i += 1) {
          addSkillEffect(state, 'glacialSpire', enemy.x + facing * (62 + i * 58), enemy.lane, facing,
            0.68, i * 0.11, false, hits, undefined, undefined, undefined, true, enemy.id);
        }
        return 'glacialSpire';
      }
      if (cloneSkillReady(enemy, 'frostCrescent') && distX < 620 && laneDiff < 0.7) {
        addSkillEffect(state, 'frostCrescent', enemy.x + facing * 42, enemy.lane, facing, 0.72, 0, false, [], undefined, undefined, undefined, true);
        burst(state, enemy.x + facing * 45, groundY(enemy.lane) - 72, '#b9f4ff', 10, 120);
        return 'frostCrescent';
      }
      return undefined;
    }
    case 'ren': {
      if (ultReady && playerDist < 1000) {
        addSkillEffect(state, 'solarInferno', enemy.x, enemy.lane, facing, 1.1, 0, true, [], SOLAR_INFERNO.damage, undefined, undefined, true, enemy.id);
        hurt(SOLAR_INFERNO.damage);
        applyPlayerIgnite(state, SOLAR_INFERNO.burn, 3);
        burst(state, enemy.x, groundY(enemy.lane) - 65, '#ff7a32', 34, 250);
        shout('Solar Inferno!', '#ffad66');
        state.shake = Math.max(state.shake, 18);
        return 'ultimate';
      }
      if (cloneSkillReady(enemy, 'dragonsBreath') && distX > 140 && distX < 680 && laneDiff < 0.8) {
        addSkillEffect(state, 'dragonsBreath', enemy.x + facing * 45, enemy.lane, facing, 1.1, 0, false, [], undefined, undefined, undefined, true, enemy.id);
        shout('Dragon’s Breath!', '#ffad66');
        return 'dragonsBreath';
      }
      if (cloneSkillReady(enemy, 'flameWheel') && playerDist < 210) {
        addSkillEffect(state, 'flameWheel', enemy.x, enemy.lane, facing, 1.2, 0, false, [], undefined, undefined, undefined, true, enemy.id);
        burst(state, enemy.x, groundY(enemy.lane) - 60, '#ff7a32', 18, 180);
        return 'flameWheel';
      }
      if (cloneSkillReady(enemy, 'blazingLunge') && distX > 110 && distX < 560 && laneDiff < 0.8) {
        enemy.cloneDashTimer = 0.42;
        enemy.cloneDashHitDone = false;
        return 'blazingLunge';
      }
      return undefined;
    }
    case 'zeko': {
      const frontDx = (target.x - enemy.x) * facing;
      if (ultReady && frontDx > -60 && frontDx < TEMPEST_FANG_OVERDRIVE.range && laneDiff <= 1.1) {
        addSkillEffect(state, 'tempestFangOverdrive', enemy.x + facing * 110, enemy.lane, facing, 1.1, 0, true, [], TEMPEST_FANG_OVERDRIVE.damage, undefined, undefined, true, enemy.id);
        const staticStacks = player.cloneStaticStacks ?? 0;
        hurt(TEMPEST_FANG_OVERDRIVE.damage + staticStacks * TEMPEST_FANG_OVERDRIVE.staticBonus);
        if (staticStacks > 0) {
          player.cloneStaticStacks = 0;
          player.cloneStaticTimer = 0;
          player.cloneStunTimer = Math.max(player.cloneStunTimer ?? 0, TEMPEST_FANG_OVERDRIVE.stun);
          floatText(state, player.x, groundY(player.lane) - 150, `Overload · ${staticStacks} Static!`, '#a5f3fc');
        }
        burst(state, enemy.x, groundY(enemy.lane) - 65, '#a5f3fc', 34, 250);
        shout('Tempest Fang Overdrive!', '#a5f3fc');
        state.shake = Math.max(state.shake, 18);
        return 'ultimate';
      }
      if (cloneSkillReady(enemy, 'cracklingBarrage') && distX < 340 && laneDiff < 1.6) {
        const arcs = [
          { dir: facing, offset: 38 }, { dir: -facing, offset: 38 },
          { dir: facing, offset: 62 }, { dir: -facing, offset: 62 },
        ];
        arcs.forEach((arc, i) => {
          addSkillEffect(state, 'cracklingBarrage', enemy.x + arc.dir * arc.offset, enemy.lane, arc.dir,
            1.35, i * 0.12, false, [], undefined, undefined, undefined, true, enemy.id);
        });
        shout('Crackling Barrage!', '#a5f3fc');
        return 'cracklingBarrage';
      }
      if (cloneSkillReady(enemy, 'stormbellSpin') && playerDist < 200) {
        addSkillEffect(state, 'stormbellSpin', enemy.x, enemy.lane, facing, 1, 0, false, [], undefined, undefined, undefined, true, enemy.id);
        shout('Stormbell Spin!', '#a5f3fc');
        return 'stormbellSpin';
      }
      if (cloneSkillReady(enemy, 'voltDash') && distX > 110 && distX < 560 && laneDiff < 0.8) {
        enemy.cloneDashTimer = 0.4;
        enemy.cloneDashHitDone = false;
        return 'voltDash';
      }
      return undefined;
    }
    case 'lumi': {
      if (ultReady && playerDist < 1100) {
        addSkillEffect(state, 'celestialSoulWeaver', enemy.x, enemy.lane, facing, CELESTIAL_SOUL_WEAVER.duration, 0, false, [], 0, undefined, undefined, true, enemy.id);
        shout('Celestial Soul Weaver!', '#8be9e2');
        return 'ultimate';
      }
      if (cloneSkillReady(enemy, 'faerieWard') && (enemy.hp < enemy.maxHp * 0.6 || distX < 190)) {
        addSkillEffect(state, 'faerieWard', enemy.x, enemy.lane, facing, FAERIE_WARD.duration, 0, false, [], 0, undefined, undefined, true, enemy.id);
        shout('Faerie Ward!', '#8be9e2');
        return 'faerieWard';
      }
      if (cloneSkillReady(enemy, 'spiritLattice') && playerDist <= SPIRIT_LATTICE.lockRange) {
        addSkillEffect(state, 'spiritLattice', clamp(leadX(0.25), bounds.min + 60, bounds.max - 60), target.lane, facing,
          SPIRIT_LATTICE.duration, 0, false, [], 0, undefined, undefined, true, enemy.id);
        shout('Spirit Lattice!', '#8be9e2');
        return 'spiritLattice';
      }
      if (cloneSkillReady(enemy, 'spiritBloomBarrage') && distX < 780 && laneDiff < 1.3) {
        addSkillEffect(state, 'spiritBloomBarrage', clamp(leadX(0.57), bounds.min + 60, bounds.max - 60),
          target.lane, facing, SPIRIT_BLOOM_BARRAGE.duration, 0, false, [], 0, undefined, undefined, true);
        shout('Spirit Bloom Barrage!', '#8be9e2');
        return 'spiritBloomBarrage';
      }
      return undefined;
    }
    case 'theo': {
      if (ultReady && playerDist < 460) {
        addSkillEffect(state, 'golemAwakening',
          clamp(enemy.x + facing * GOLEM_AWAKENING.anchorOffset, 60, GAME_WIDTH - 60),
          enemy.lane, facing, GOLEM_AWAKENING.duration, 0, false, [], 0, undefined, undefined, true, enemy.id);
        shout('COLOSSAL GOLEM AWAKENING!', '#6ee7b7');
        return 'ultimate';
      }
      if (cloneSkillReady(enemy, 'earthAegis') && (enemy.hp < enemy.maxHp * 0.7 || distX < 420)) {
        addSkillEffect(state, 'earthAegis', enemy.x, enemy.lane, facing,
          EARTH_AEGIS.activationDelay + EARTH_AEGIS.duration + EARTH_AEGIS.expiryDuration, 0, false, [], 0, undefined, undefined, true, enemy.id);
        shout('Earth-Spirit Aegis!', '#6ee7b7');
        return 'earthAegis';
      }
      if (cloneSkillReady(enemy, 'seismicCounter') && distX < 340 && laneDiff < 1.0) {
        enemy.cloneGuardTimer = SEISMIC_COUNTER.guardWindow;
        addSkillEffect(state, 'seismicCounter', enemy.x, enemy.lane, facing, SEISMIC_COUNTER.guardWindow, 0, false, [], 0, undefined, undefined, true, enemy.id);
        shout('Seismic Counter · brace!', '#6ee7b7');
        return 'seismicCounter';
      }
      if (cloneSkillReady(enemy, 'spiritFistBarrage') && distX < 240 && laneDiff < 0.7) {
        enemy.cloneStrikeTimer = 0.8;
        enemy.cloneStrikeAcc = 0;
        addSkillEffect(state, 'spiritFistBarrage', enemy.x + facing * SPIRIT_FIST_BARRAGE.anchorOffset, enemy.lane, facing,
          SPIRIT_FIST_BARRAGE.duration, 0, false, [], undefined, undefined, undefined, true, enemy.id);
        shout('Spirit Fist Barrage!', '#6ee7b7');
        return 'spiritFistBarrage';
      }
      return undefined;
    }
    case 'vexa': {
      if (ultReady && ((enemy.cloneHexStacks ?? 0) > 0 || playerDist < 520)) {
        const stacks = enemy.cloneHexStacks ?? 0;
        enemy.cloneHexStacks = 0;
        enemy.cloneHexTimer = 0;
        player.cloneHexStacks = Math.max(0, (player.cloneHexStacks ?? 0) - stacks);
        if (player.cloneHexStacks <= 0) player.cloneHexTimer = 0;
        addSkillEffect(state, 'phantomEclipse', enemy.x, enemy.lane, facing, 1.2, 0, true, [], PHANTOM_ECLIPSE.damage, undefined, undefined, true, enemy.id);
        hurt(Math.round(PHANTOM_ECLIPSE.damage * (1 + VEXA_HEX.stackDetonationBonusPct * stacks)));
        burst(state, enemy.x, groundY(enemy.lane) - 65, '#c084fc', 30, 240);
        shout('PHANTOM ECLIPSE!', '#e9d5ff');
        state.shake = Math.max(state.shake, 18);
        return 'ultimate';
      }
      if (cloneSkillReady(enemy, 'hallOfMirrors') && distX < 640) {
        const offsets = [
          { dx: -150, laneOffset: -1 }, { dx: 30, laneOffset: 0 }, { dx: 170, laneOffset: 1 },
        ];
        offsets.forEach((offset, index) => {
          spawnDecoy(state, enemy.x + offset.dx * facing, clamp(enemy.lane + offset.laneOffset, 0, 2), facing,
            VEXA_DECOYS.mirrors.duration + index * VEXA_DECOYS.mirrors.step,
            VEXA_DECOYS.mirrors.damage, VEXA_DECOYS.mirrors.radius, VEXA_DECOYS.mirrors.slowDuration,
            false, true, enemy.id);
        });
        addSkillEffect(state, 'hallOfMirrors', enemy.x, enemy.lane, facing, 1.0, 0, true, [], undefined, undefined, undefined, true, enemy.id);
        shout('Hall of Mirrors!', '#e9d5ff');
        return 'hallOfMirrors';
      }
      if (cloneSkillReady(enemy, 'crescentSweep') && distX < 540 && laneDiff < 1.2) {
        [-CRESCENT_SWEEP.laneOffset, CRESCENT_SWEEP.laneOffset].forEach((laneOffset) => {
          addSkillEffect(state, 'crescentSweep', enemy.x + facing * 40, clamp(enemy.lane + laneOffset, 0, 2), facing,
            CRESCENT_SWEEP.duration, 0, false, [], VEXA_SKILLS.crescentSweep.damage, 12, undefined, true, enemy.id);
        });
        shout('Crescent Sweep!', '#e9d5ff');
        return 'crescentSweep';
      }
      if (cloneSkillReady(enemy, 'shadowBlink') && distX > 200) {
        const startX = enemy.x;
        const startLane = enemy.lane;
        spawnDecoy(state, startX, startLane, facing,
          VEXA_DECOYS.blink.duration, VEXA_DECOYS.blink.damage, VEXA_DECOYS.blink.radius,
          VEXA_DECOYS.blink.slowDuration, true, true, enemy.id);
        burst(state, enemy.x, groundY(enemy.lane) - 60, '#c084fc', 12, 150);
        enemy.x = clamp(target.x + (enemy.x >= target.x ? 100 : -100), bounds.min + 40, bounds.max - 40);
        enemy.lane = target.lane;
        burst(state, enemy.x, groundY(enemy.lane) - 60, '#c084fc', 12, 150);
        hurt(VEXA_SKILLS.shadowBlink.damage);
        addSkillEffect(state, 'shadowBlink', startX, startLane, facing, 0.8, 0, true, [], undefined, undefined, undefined, true, enemy.id);
        enemy.attackCd = Math.min(enemy.attackCd, 0.18);
        shout('Shadow Blink!', '#e9d5ff');
        return 'shadowBlink';
      }
      return undefined;
    }
    case 'hana': {
      if (ultReady && distX < 760) {
        addSkillEffect(state, 'thousandPetalEclipse', enemy.x, enemy.lane, facing, 1.35, 0, true, [], THOUSAND_PETAL_ECLIPSE.damage, undefined, undefined, true, enemy.id);
        hurt(THOUSAND_PETAL_ECLIPSE.damage);
        enemy.hp = Math.min(enemy.maxHp, enemy.hp + THOUSAND_PETAL_ECLIPSE.healHp);
        burst(state, enemy.x, groundY(enemy.lane) - 70, '#fde68a', 26, 230);
        shout('THOUSAND-PETAL ECLIPSE!', '#fbcfe8');
        state.shake = Math.max(state.shake, 16);
        return 'ultimate';
      }
      if (cloneSkillReady(enemy, 'dreamstepBloom') && distX > 210 && distX < 620) {
        const originX = enemy.x;
        const originLane = enemy.lane;
        enemy.x = clamp(enemy.x + facing * 185, bounds.min + 40, bounds.max - 40);
        addSkillEffect(state, 'dreamstepBloom', originX, originLane, facing, 0.9, 0, true, [], undefined, undefined, undefined, true, enemy.id);
        if (Math.hypot(player.x - originX, (player.lane - originLane) * 85) <= 155) {
          hurt(HANA_SKILLS.dreamstepBloom.damage);
        }
        burst(state, originX, groundY(originLane) - 55, '#f472b6', 18, 165);
        shout('Dreamstep Bloom!', '#fbcfe8');
        return 'dreamstepBloom';
      }
      if (cloneSkillReady(enemy, 'starfallRibbon') && distX < 470 && laneDiff < 1.2) {
        addSkillEffect(state, 'starfallRibbon', enemy.x + facing * 45, 1, facing, 0.72, 0, true, [], undefined, undefined, undefined, true, enemy.id);
        const frontDx = (target.x - enemy.x) * facing;
        if (frontDx >= -40 && frontDx <= 490) {
          hurt(HANA_SKILLS.starfallRibbon.damage);
          burst(state, player.x, groundY(player.lane) - 60, '#fde68a', 8, 130);
        }
        shout('Starfall Ribbon!', '#fde68a');
        return 'starfallRibbon';
      }
      if (cloneSkillReady(enemy, 'blossomSnare') && playerDist <= 520) {
        const centerX = clamp(leadX(0.2), bounds.min + 60, bounds.max - 60);
        addSkillEffect(state, 'blossomSnare', centerX, player.lane, facing, 1.15, 0, true, [], undefined, undefined, undefined, true, enemy.id);
        hurt(HANA_SKILLS.blossomSnare.damage);
        player.webSnareTimer = Math.max(player.webSnareTimer ?? 0, 2.0);
        floatText(state, centerX, groundY(player.lane) - 140, 'Blossom Snare!', '#fbcfe8');
        burst(state, centerX, groundY(player.lane) - 40, '#f472b6', 22, 175);
        return 'blossomSnare';
      }
      return undefined;
    }
  }
}

/**
 * Dojo PvP prep v3: a summoned hero clone fights as the ACTUAL hero — real
 * basic-attack formulas, spacing, its full 3-skill kit on real cooldowns, and
 * its Shadow Burst ultimate, all as hostile effects aimed at the player.
 * Movement speed stays scaled for sparring.
 */
function updateHeroClone(state: GameState, enemy: EnemyStateData, dt: number): void {
  const player = state.player;
  const heroId = enemy.heroId!;
  const hero = CHARACTERS[heroId];
  const diff = dojoHeroDifficultyOf(state);
  // Behaviour tiers: decisions read delayed player data; contact still lands on the live player.
  const target = cloneTargetView(state, enemy, dt);
  const facing = target.x >= enemy.x ? 1 : -1;
  const dx = target.x - enemy.x;
  const distX = Math.abs(dx);
  const laneDiff = target.lane - enemy.lane;
  const liveDistX = Math.abs(player.x - enemy.x);
  const liveLaneDiff = Math.abs(player.lane - enemy.lane);
  const threadMult = 1 - SPIRIT_THREAD.slowPerStack * spiritThreadStacks(enemy);
  const speed = enemy.speed * (enemy.slow > 0 ? (enemy.slowFactor ?? 0.42) : 1) * threadMult * chillSpeedMultiplier(enemy);
  const bounds = worldBoundsX(state);
  // PvP v3 kit timers tick even through dash/strike beats, like a player's cooldowns.
  if (enemy.cloneSkillCds) {
    (Object.keys(enemy.cloneSkillCds) as SkillId[]).forEach((skill) => {
      enemy.cloneSkillCds![skill] = Math.max(0, (enemy.cloneSkillCds![skill] ?? 0) - dt);
    });
  }
  enemy.cloneUltCd = Math.max(0, (enemy.cloneUltCd ?? 0) - dt);
  enemy.cloneGuardTimer = Math.max(0, (enemy.cloneGuardTimer ?? 0) - dt);
  if ((enemy.cloneShieldTimer ?? 0) > 0) {
    enemy.cloneShieldTimer = (enemy.cloneShieldTimer ?? 0) - dt;
    if (enemy.cloneShieldTimer <= 0) enemy.cloneShield = 0;
  }
  if ((enemy.cloneHexTimer ?? 0) > 0) {
    enemy.cloneHexTimer = (enemy.cloneHexTimer ?? 0) - dt;
    if (enemy.cloneHexTimer <= 0) enemy.cloneHexStacks = 0;
  }
  // Legacy single-skill field now mirrors the soonest ready skill (debug/tests).
  enemy.cloneSkillCd = enemy.cloneSkillCds
    ? Math.min(...Object.values(enemy.cloneSkillCds).map((value) => value ?? Number.POSITIVE_INFINITY))
    : 0;
  enemy.attackCd -= dt;

  // Whiff response: a player swing that ends untouched invites pressure.
  const playerAttacking = !!player.attack;
  if (playerAttacking && !enemy.clonePrevAttacking) {
    enemy.cloneSwingStartHp = enemy.hp;
  }
  if (!playerAttacking && enemy.clonePrevAttacking) {
    if (enemy.cloneSwingStartHp !== undefined && enemy.hp >= enemy.cloneSwingStartHp) {
      enemy.cloneWhiffTimer = Math.max(enemy.cloneWhiffTimer ?? 0, diff.whiffResponse * 0.9);
    }
    enemy.cloneSwingStartHp = undefined;
  }
  enemy.clonePrevAttacking = playerAttacking;
  enemy.cloneWhiffTimer = Math.max(0, (enemy.cloneWhiffTimer ?? 0) - dt);

  // Signature dash (Ren lunge / Zeko volt dash): burst at the player, one pass-through hit.
  if ((enemy.cloneDashTimer ?? 0) > 0) {
    enemy.cloneDashTimer = (enemy.cloneDashTimer ?? 0) - dt;
    enemy.x = clamp(enemy.x + facing * 1250 * dt, bounds.min + 40, bounds.max - 40);
    enemy.lane += clamp(laneDiff, -dt * 3, dt * 3);
    if (!enemy.cloneDashHitDone && liveDistX < 72 && liveLaneDiff < 0.62) {
      enemy.cloneDashHitDone = true;
      hurtPlayer(state, Math.max(1, Math.round(
        (heroId === 'ren' ? REN_SKILLS.blazingLunge.damage : ZEKO_SKILLS.voltDash.damage)
        * dojoHeroDifficultyOf(state).dmgMult,
      )));
      if (heroId === 'ren') applyPlayerIgnite(state, 4.5, 1, true);
      else applyPlayerStatic(state, 2);
    }
    burst(state, enemy.x, groundY(enemy.lane) - 45, hero.color, 2, 90);
    return;
  }

  // Timed strikes (Theo flurry / Hana starfall): repeated actual-damage ticks.
  if ((enemy.cloneStrikeTimer ?? 0) > 0) {
    enemy.cloneStrikeTimer = (enemy.cloneStrikeTimer ?? 0) - dt;
    enemy.cloneStrikeAcc = (enemy.cloneStrikeAcc ?? 0) + dt;
    if (enemy.cloneStrikeAcc >= 0.16) {
      enemy.cloneStrikeAcc = 0;
      if (heroId === 'hana') {
        addSkillEffect(state, 'petalBolt', enemy.x + facing * 42, enemy.lane, facing, 0.42, 0, true);
      }
      const range = heroId === 'hana' ? 360 : 250;
      if (liveDistX <= range && liveLaneDiff < (heroId === 'hana' ? 1.1 : 0.7)) {
        hurtPlayer(state, Math.max(1, Math.round(
          (heroId === 'hana' ? 9 : THEO_SKILLS.spiritFistBarrage.damage) * dojoHeroDifficultyOf(state).dmgMult,
        )));
        burst(state, player.x, groundY(player.lane) - 55, hero.color, 5, 120);
      }
    }
    return;
  }

  if (enemy.state === 'windup') {
    enemy.timer -= dt;
    if (enemy.timer <= 0) {
      enemy.state = 'recover';
      enemy.timer = 0.35;
      resolveHeroCloneBasic(state, enemy, facing);
    }
    return;
  }
  if (enemy.state === 'recover') {
    enemy.timer -= dt;
    if (enemy.timer <= 0) enemy.state = 'chase';
    return;
  }
  enemy.state = 'chase';

  const cast = tryCastHeroClone(state, enemy, facing, target);
  if (cast) {
    const skillCdMult = dojoHeroDifficultyOf(state).skillCdMult;
    if (cast === 'ultimate') {
      enemy.cloneUltCd = CLONE_ULT_CD * skillCdMult;
    } else {
      enemy.cloneSkillCds = {
        ...enemy.cloneSkillCds,
        [cast]: SKILL_DEFINITIONS[cast].cooldown * skillCdMult,
      };
    }
    return;
  }

  const isRangedClone = heroId === 'lumi' || heroId === 'vexa' || heroId === 'hana';
  if (!isRangedClone) {
    const strikeRange = hero.range + 10;
    if (distX > strikeRange) {
      enemy.x = clamp(enemy.x + Math.sign(dx) * speed * dt, bounds.min + 40, bounds.max - 40);
    }
    enemy.lane += clamp(laneDiff, -dt * 1.6, dt * 1.6);
    if (distX <= strikeRange + 18 && Math.abs(laneDiff) < 0.6 && enemy.attackCd <= 0) {
      enemy.state = 'windup';
      enemy.timer = heroId === 'zeko' ? 0.22 : 0.32;
      enemy.attackCd = (CLONE_BASIC_CD[heroId] ?? 0.5) * dojoHeroDifficultyOf(state).basicCdMult;
    }
    return;
  }

  const preferred = heroId === 'lumi' ? 430 : heroId === 'vexa' ? 290 : 235;
  const fireRange = heroId === 'lumi' ? 720 : heroId === 'vexa' ? 420 : 285;
  enemy.lane += clamp(laneDiff, -dt * 1.6, dt * 1.6);
  // Kite discipline: hold the preferred band — retreat inside 0.8x, advance
  // beyond 1.2x, and the drift-in stop line rises toward the full range as
  // discipline grows (0 drifts into melee; 1 refuses to be cornered). A whiff
  // window overrides spacing entirely: close in and punish.
  const discipline = diff.kiteDiscipline;
  if ((enemy.cloneWhiffTimer ?? 0) > 0) {
    if (distX > 60) {
      enemy.x = clamp(enemy.x + Math.sign(dx) * speed * dt, bounds.min + 40, bounds.max - 40);
    }
  } else if (distX > preferred * 1.2) {
    enemy.x = clamp(enemy.x + Math.sign(dx) * speed * dt, bounds.min + 40, bounds.max - 40);
  } else if (distX < preferred * 0.8) {
    enemy.x = clamp(enemy.x - Math.sign(dx || 1) * speed * (0.5 + 0.5 * discipline) * dt, bounds.min + 40, bounds.max - 40);
  } else if (distX > preferred * (0.8 + 0.2 * discipline)) {
    enemy.x = clamp(enemy.x + Math.sign(dx) * speed * dt, bounds.min + 40, bounds.max - 40);
  }
  // While whiff-punishing, close the distance first — basics resume once in the player's face.
  if (distX <= fireRange && Math.abs(laneDiff) < 0.6 && enemy.attackCd <= 0
    && ((enemy.cloneWhiffTimer ?? 0) <= 0 || distX <= 70)) {
    enemy.state = 'windup';
    enemy.timer = 0.3;
    enemy.attackCd = (CLONE_BASIC_CD[heroId] ?? 0.5) * dojoHeroDifficultyOf(state).basicCdMult;
  }
}

function updateEnemies(state: GameState, dt: number): void {
  const player = state.player;
  state.enemies.forEach((enemy) => {
    if (enemy.dead) return;
    enemy.flash = Math.max(0, enemy.flash - dt);
    enemy.slow = Math.max(0, enemy.slow - dt);
    if (enemy.slow <= 0) enemy.slowFactor = 0.42;
    enemy.freeze = Math.max(0, enemy.freeze - dt);
    enemy.stun = Math.max(0, (enemy.stun ?? 0) - dt);
    if ((enemy.staticStacks ?? 0) > 0) {
      // A restored state may have stacks without a timer; treat that as a fresh debuff.
      const currentTimer = enemy.staticTimer ?? 0;
      const nextTimer = currentTimer <= 0 ? STATIC_DURATION : Math.max(0, currentTimer - dt);
      enemy.staticTimer = nextTimer;
      if (nextTimer <= 0) enemy.staticStacks = 0;
    } else {
      enemy.staticTimer = 0;
    }
    if ((enemy.threadTimer ?? 0) > 0) {
      enemy.threadTimer = Math.max(0, (enemy.threadTimer ?? 0) - dt);
      if (enemy.threadTimer <= 0) enemy.threadStacks = 0;
    }
    if ((enemy.chillTimer ?? 0) > 0) {
      enemy.chillTimer = Math.max(0, (enemy.chillTimer ?? 0) - dt);
      if (enemy.chillTimer <= 0) enemy.chillStacks = 0;
      // Chilled demons also attack slower: hand back the swallowed fraction
      // of this frame's cooldown progress (the decrements live in the
      // per-kind updates below), so the net rate is dt * chillMult.
      const chillMult = chillSpeedMultiplier(enemy);
      if (chillMult < 1 && enemy.attackCd > 0) {
        enemy.attackCd += dt * (1 - chillMult);
      }
    }
    if ((enemy.launchT ?? 0) > 0) {
      enemy.launchT = Math.max(0, (enemy.launchT ?? 0) - dt);
      if (enemy.launchT <= 0) enemy.launchDur = 0;
    }
    if ((enemy.earthMark ?? 0) > 0) {
      enemy.earthMark = Math.max(0, (enemy.earthMark ?? 0) - dt);
    }
    if ((enemy.hexTimer ?? 0) > 0) {
      enemy.hexTimer = Math.max(0, (enemy.hexTimer ?? 0) - dt);
      if (enemy.hexTimer <= 0) enemy.hexStacks = 0;
    }
    if ((enemy.blindTimer ?? 0) > 0) {
      enemy.blindTimer = Math.max(0, (enemy.blindTimer ?? 0) - dt);
    }

    if (enemy.burn > 0) {
      enemy.burn -= dt;
      enemy.burnTick -= dt;
      if (enemy.burn <= 0) enemy.igniteStacks = 0;
      if (enemy.burnTick <= 0) {
        enemy.burnTick = 0.5;
        damageEnemy(state, enemy, 4, 0, false);
        if (enemy.dead) return;
      }
    }

    // Frozen or Overload-stunned demons keep their current telegraph but cannot act.
    if (enemy.freeze > 0 || (enemy.stun ?? 0) > 0) return;

    // Kurokage's Calamity Echoes use simplified minified-boss AI — intercept
    // them before the full boss AI dispatch so they don't run phase logic.
    if (isKurokageEcho(enemy)) {
      updateKurokageMiniBoss(state, enemy, dt);
      return;
    }

    if (isSamuraiBoss(enemy)) {
      updateSamuraiBoss(state, enemy, dt);
      return;
    }
    if (isAsuraBoss(enemy)) {
      updateAsuraBoss(state, enemy, dt);
      return;
    }
    if (isDragonOniBoss(enemy)) {
      updateDragonOniBoss(state, enemy, dt);
      return;
    }
    if (isDemonGodBoss(enemy)) {
      updateDemonGodBoss(state, enemy, dt);
      return;
    }
    if (isKitsuneBoss(enemy)) {
      updateKitsuneBoss(state, enemy, dt);
      return;
    }
    if (isArachnidBoss(enemy)) {
      updateArachnidBoss(state, enemy, dt);
      return;
    }
    if (isKurokageBoss(enemy)) {
      updateKurokageBoss(state, enemy, dt);
      return;
    }
    if (enemy.heroId) {
      updateHeroClone(state, enemy, dt);
      return;
    }

    // Mirage taunt: regular demons chase the nearest decoy in range instead of Vexa.
    const decoyDist = (candidate: DecoyState) => Math.hypot(candidate.x - enemy.x, (candidate.lane - enemy.lane) * 85);
    const decoy = enemy.kind === 'boss' ? undefined
      : nearestBy(state.decoys, decoyDist, (candidate) => decoyDist(candidate) < VEXA_DECOYS.tauntRange, 1)[0];
    // Lantern Defense: non-boss mobs press toward the center Spirit Lantern if it's closer than the hero
    const distLantern = state.mode === 'lanternDefense' && enemy.kind !== 'boss' && !decoy
      ? Math.hypot(GAME_WIDTH / 2 - enemy.x, (1 - enemy.lane) * 85)
      : Infinity;
    const distPlayer = Math.hypot(player.x - enemy.x, (player.lane - enemy.lane) * 85);
    const targetingLantern = state.mode === 'lanternDefense' && enemy.kind !== 'boss' && !decoy && distLantern < distPlayer + 60;
    const targetX = decoy ? decoy.x : targetingLantern ? GAME_WIDTH / 2 : player.x;
    const targetLane = decoy ? decoy.lane : targetingLantern ? 1 : player.lane;
    const dx = targetX - enemy.x;
    const distanceX = Math.abs(dx);
    const laneDifference = targetLane - enemy.lane;
    const rangedSpec = enemy.minionId ? RANGED_MINION_SPECS[enemy.minionId] : undefined;
    if (enemy.state === 'windup') {
      enemy.timer -= dt;
      if (enemy.timer <= 0) {
        if (enemy.minionId) {
          pushMinionVfx(state, enemy, MINION_CONFIGS[enemy.minionId].attackVfxRow, 0.36);
        }
        if (rangedSpec && enemy.minionId) {
          if ((enemy.blindTimer ?? 0) > 0 && Math.random() < VEXA_HEX.blindMissChance) {
            floatText(state, enemy.x, groundY(enemy.lane) - 95, 'Blinded!', '#c4b5fd');
          } else {
            const dir = dx >= 0 ? 1 : -1;
            const list = state.enemyProjectiles ?? (state.enemyProjectiles = []);
            const diffCfg = DIFFICULTY_CONFIG[state.difficulty ?? 'normal'];
            const laneOffsets = enemy.eliteAffix === 'volley' ? [-0.25, 0.25] : [0];
            for (const off of laneOffsets) {
              list.push({
                id: state.nextEnemyId++,
                x: enemy.x + dir * 24,
                lane: clamp(enemy.lane + off, 0, 2),
                vx: dir * rangedSpec.speed * diffCfg.projectileSpeedMul,
                damage: Math.max(1, Math.round(enemy.damage * rangedSpec.damageMul)),
                radius: rangedSpec.radius,
                color: rangedSpec.color,
                coreColor: rangedSpec.coreColor,
                style: rangedSpec.style,
                life: 2.2,
                maxLife: 2.2,
                minionId: enemy.minionId,
              });
            }
          }
          const diffCfg = DIFFICULTY_CONFIG[state.difficulty ?? 'normal'];
          enemy.state = 'recover';
          enemy.timer = 0.38 * diffCfg.recoverMul;
          enemy.attackCd = rangedSpec.cooldown * diffCfg.attackCdMul * (enemy.eliteAffix === 'frenzied' ? 0.78 : 1);
          return;
        }
        const reach = enemy.kind === 'boss' ? 96 : 64;
        if (distanceX < reach && Math.abs(laneDifference) < 0.58) {
          if (decoy) detonateDecoy(state, decoy); // struck: the mirage bursts in the attacker's face
          else if (targetingLantern) hurtLantern(state, enemy.damage);
          else if ((enemy.blindTimer ?? 0) > 0 && Math.random() < VEXA_HEX.blindMissChance) {
            floatText(state, enemy.x, groundY(enemy.lane) - 95, 'Blinded!', '#c4b5fd');
          } else {
            hurtPlayer(state, enemy.damage, false, enemy.kind === 'boss');
            // Elite minion debuff & sustain effects on landed hit
            if (enemy.eliteAffix === 'venomous') {
              player.poisonTimer = Math.max(player.poisonTimer ?? 0, 3.0);
              floatText(state, player.x, groundY(player.lane) - 118, 'VENOM!', '#a3e635');
            } else if (enemy.eliteAffix === 'hexed') {
              player.weakenTimer = Math.max(player.weakenTimer ?? 0, 3.5);
              floatText(state, player.x, groundY(player.lane) - 118, 'WEAKENED!', '#e879f9');
            } else if (enemy.eliteAffix === 'siphoner') {
              const heal = Math.max(1, Math.round(enemy.maxHp * 0.12));
              enemy.hp = Math.min(enemy.maxHp, enemy.hp + heal);
              floatText(state, enemy.x, groundY(enemy.lane) - 102, `+${heal}`, '#fb7185');
            }
          }
        }
        // Enemies can also cleave the Story companion when standing nearby!
        const ally = state.ally;
        if (ally && ally.aiState !== 'downed' && Math.abs(ally.x - enemy.x) < reach + 18 && Math.abs(ally.lane - enemy.lane) < 0.72) {
          damageAlly(state, enemy.damage, { burst, floatText });
        }
        enemy.state = 'recover';
        enemy.timer = 0.42 * DIFFICULTY_CONFIG[state.difficulty ?? 'normal'].recoverMul;
      }
      return;
    }
    if (enemy.state === 'recover') {
      enemy.timer -= dt;
      if (enemy.timer <= 0) enemy.state = 'chase';
      return;
    }

    enemy.attackCd -= dt;
    const threadMultiplier = 1 - SPIRIT_THREAD.slowPerStack * spiritThreadStacks(enemy);
    const speed = enemy.speed * (enemy.slow > 0 ? (enemy.slowFactor ?? 0.42) : 1) * threadMultiplier * chillSpeedMultiplier(enemy);

    // Ranged caster minions hold respectful spacing, align to the lane, and fire projectiles
    if (rangedSpec) {
      enemy.lane += clamp(laneDifference, -dt * 1.6, dt * 1.6);
      if (distanceX > rangedSpec.range) {
        enemy.x += Math.sign(dx) * speed * dt;
      } else if (distanceX < rangedSpec.preferredMin) {
        const bounds = worldBoundsX(state);
        enemy.x = clamp(enemy.x - Math.sign(dx || 1) * speed * 0.72 * dt, bounds.min + 40, bounds.max - 40);
      }
      if (distanceX <= rangedSpec.range && Math.abs(laneDifference) < 0.55 && enemy.attackCd <= 0) {
        const diffCfg = DIFFICULTY_CONFIG[state.difficulty ?? 'normal'];
        enemy.state = 'windup';
        enemy.timer = rangedSpec.windup * diffCfg.windupMul;
        enemy.attackCd = rangedSpec.cooldown * diffCfg.attackCdMul * (enemy.eliteAffix === 'frenzied' ? 0.78 : 1);
      }
      return;
    }

    const reach = enemy.kind === 'boss' ? 76 : 54;
    if (distanceX > reach) {
      enemy.x += Math.sign(dx) * speed * dt;
      enemy.lane += clamp(laneDifference, -dt * 1.4, dt * 1.4);
    } else if (enemy.attackCd <= 0) {
      const diffCfg = DIFFICULTY_CONFIG[state.difficulty ?? 'normal'];
      enemy.state = 'windup';
      enemy.timer = (enemy.kind === 'boss' ? 0.75 : 0.55) * diffCfg.windupMul;
      enemy.attackCd = randomBetween(1.2, 1.8) * diffCfg.attackCdMul * (enemy.eliteAffix === 'frenzied' ? 0.78 : 1);
    }
  });
  retainInPlace(state.enemies, (enemy) => !enemy.dead);
}

function checkProgress(state: GameState): void {
  if (state.over || state.mode === 'training' || state.mode === 'arena') return;
  // Hold Stage Clear / Victory / next Survival wave until the cinematic boss death finishes.
  if (state.bossDeath && state.bossDeath.timer < state.bossDeath.duration) return;
  if (state.bossDefeated) {
    // Once a stage's boss falls (and its 3.95s death scene completes), clear the
    // stage immediately in every chapter/wave — never softlock waiting on quota kills
    // after killEnemy() already swept the remaining minions.
  } else if (state.mode === 'bossRush') {
    // Boss Rush advances strictly on boss defeat
    return;
  } else if (state.mode === 'lanternDefense') {
    if (state.kills < goalForState(state)) return;
    const livingBoss = state.enemies.some((enemy) => enemy.kind === 'boss' && !enemy.dead);
    if (livingBoss) return;
    if (state.wave % 3 === 0 && !state.bossSpawned) {
      state.spawnIn = 0;
      return;
    }
  } else if (isStage1Tuned(state)) {
    if (!state.bossSpawned && state.kills >= bossTriggerForState(state)) {
      state.spawnIn = 0;
    }
    return;
  } else if (state.hardWaveMode) {
    // In live hard-clear wave mode, stages strictly clear after defeating the boss
    // (never early from kill counts alone).
    return;
  } else {
    if (state.kills < goalForState(state)) return;
    const livingBoss = state.enemies.some((enemy) => enemy.kind === 'boss' && !enemy.dead);
    if (livingBoss) return;
    // If a threshold was reached before the boss spawn, force the encounter instead
    // of allowing the stage to advance without its boss.
    if (!state.bossSpawned) {
      state.spawnIn = 0;
      return;
    }
  }
  state.bossDeath = null;
  if (state.mode === 'bossRush') {
    // Seven fights: the six lords, then Sovereign Kurokage on the throne.
    if (state.chapter >= BOSS_RUSH_FIGHTS) {
      state.bossHazards = [];
      finishRun(state, true);
      return;
    }
    state.chapter += 1;
    // Boss Rush stages are its chapters (config.stageFor); keep `wave` in step so
    // nothing that reads the raw field sees a stale 1.
    state.wave = state.chapter;
    state.score += 500 * (state.chapter - 1);
    state.enemies = [];
    state.bossHazards = [];
    state.enemyProjectiles = [];
    state.minionVfxBursts = [];
    state.bossIntro = null;
    state.bossSpawned = false;
    state.bossDefeated = false;
    state.spawnIn = 0.85;
    const healAmt = Math.round(state.player.maxHp * 0.45);
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + healAmt);
    reducePlayerCooldowns(state.player, 999);
    state.banner = `Boss Rush · ${state.chapter} / ${BOSS_RUSH_FIGHTS}`;
    state.bannerSub = `${stageContentFor(state.chapter).name} · +${healAmt} HP restored`;
    state.bannerTime = 2.4;
    return;
  }
  if (state.mode === 'abyss') {
    // Abyss Mode advances strictly on boss defeat. Wave 7 is the Abyss
    // Lord: falling there ends the run in victory.
    if (state.chapter >= ABYSS_WAVE_COUNT) {
      state.bossHazards = [];
      finishRun(state, true);
      return;
    }
    state.chapter += 1;
    state.score += 500 * (state.chapter - 1);
    state.enemies = [];
    state.bossHazards = [];
    state.enemyProjectiles = [];
    state.minionVfxBursts = [];
    state.bossIntro = null;
    state.bossSpawned = false;
    state.bossDefeated = false;
    state.spawnIn = 0.85;
    const healAmt = Math.round(state.player.maxHp * 0.45);
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + healAmt);
    reducePlayerCooldowns(state.player, 999);
    const nextSpec = ABYSS_WAVES[state.chapter - 1];
    const nextName = nextSpec.boss === 'kurokage' ? 'Sovereign Kurokage' : stageContentFor(state.chapter).bossTitle ?? 'Demon Lord';
    state.banner = `Abyss · Wave ${state.chapter} / ${ABYSS_WAVE_COUNT}`;
    state.bannerSub = `${nextName} · +${healAmt} HP restored`;
    state.bannerTime = 2.4;
    return;
  }
  if (state.mode === 'lanternDefense') {
    const waveBonus = 300 * state.wave;
    state.score += waveBonus;
    state.wave += 1;
    state.kills = 0;
    state.enemies = [];
    state.bossHazards = [];
    state.enemyProjectiles = [];
    state.minionVfxBursts = [];
    state.bossIntro = null;
    state.bossSpawned = false;
    state.bossDefeated = false;
    state.spawnIn = 1.4;
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + 25);
    if (state.lanternMaxHp && state.lanternHp !== undefined) {
      state.lanternHp = Math.min(state.lanternMaxHp, state.lanternHp + Math.round(state.lanternMaxHp * 0.25));
    }
    state.banner = `Lantern Defense · Wave ${state.wave}`;
    state.bannerSub = `Lantern restored · +${waveBonus.toLocaleString()} bonus`;
    state.bannerTime = 2.4;
    return;
  }
  if (state.mode === 'story' && state.chapter >= STORY_CHAPTERS) {
    state.bossHazards = [];
    finishRun(state, true);
    return;
  }
  // Endless Survival transitions seamlessly into the next wave without pausing
  // into a ResultsScreen or resetting cumulative run stats.
  if (state.mode === 'survival') {
    const waveBonus = 250 * state.wave;
    state.score += waveBonus;
    state.wave += 1;
    state.bossHazards = [];
    state.minionVfxBursts = [];
    state.bossIntro = null;
    state.bossSpawned = false;
    state.bossDefeated = false;
    state.stageWaveIndex = 0;
    state.stageWaveSpawned = 0;
    state.stageWaveKilled = 0;
    state.waveClearHold = 0;
    state.spawnIn = 1.6;
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + 30);
    state.player.webSnareTimer = 0;
    state.banner = `Wave ${state.wave}`;
    state.bannerSub = `${survivalArenaNameFor(state.wave)} · +30 HP · +${waveBonus.toLocaleString()} bonus`;
    state.bannerTime = 2.6;
    return;
  }
  // Story stage cleared: clear active monsters/hazards and freeze the sim so
  // nothing spawns or attacks behind the results screen before advanceStage().
  flushAllCoins(state);
  state.enemies = [];
  state.effects = [];
  state.bossHazards = [];
  state.decoys = [];
  state.minionVfxBursts = [];
  state.stageCleared = true;
  state.paused = true;
}

/** Advance from a cleared stage to the next chapter/wave (results-screen Next). */
export function advanceStage(state: GameState): void {
  if (!state.stageCleared || state.over) return;
  let stayedInChapter = false;
  if (state.mode === 'story') {
    if (state.episodePart === 1) {
      state.episodePart = 2;
      stayedInChapter = true;
    } else if (state.episodePart === 2) {
      state.episodePart = 3;
      stayedInChapter = true;
    } else {
      state.chapter += 1;
      if (state.episodePart === 3) state.episodePart = 1;
    }
  } else {
    state.wave += 1;
  }
  const stage = stageForState(state);
  // Start the new stage on a completely fresh battlefield with no leftover
  // monsters, hazards, effects, decoys, or overflow kills from the prior stage.
  state.kills = stayedInChapter || stage <= 1 ? 0 : goalFor(state.mode, stage - 1);
  state.stats = freshRunStats();
  state.stats.levelAtStart = state.player.level;
  state.enemies = [];
  state.effects = [];
  state.bossHazards = [];
  state.particles = [];
  state.texts = [];
  state.decoys = [];
  state.minionVfxBursts = [];
  state.coinDrops = [];
  state.levelUpFx = null;
  state.stageCleared = false;
  state.paused = false;
  state.bossSpawned = false;
  state.bossDefeated = false;
  state.bossIntro = null;
  state.bossDeath = null;
  state.stageWaveIndex = 0;
  state.stageWaveSpawned = 0;
  state.stageWaveKilled = 0;
  state.waveClearHold = 0;
  state.spawnIn = 0.8;
  state.player.hp = Math.min(state.player.maxHp, state.player.hp + 25);
  state.player.x = 220;
  state.player.lane = 1;
  state.player.facing = 1;
  state.player.attack = null;
  state.player.queued = false;
  state.player.queuedSkill = null;
  state.player.queuedUlt = false;
  state.player.inv = 0;
  state.player.hurtT = 0;
  state.player.jump = 0;
  state.player.jumpVy = 0;
  state.player.webSnareTimer = 0;
  resetAllyForStage(state);
  state.banner = state.mode === 'story' ? `Chapter ${state.chapter}` : `Wave ${state.wave}`;
  state.bannerSub = `${stageContentFor(state.mode === 'story' ? state.chapter : state.wave).name} · vitality restored`;
  state.bannerTime = 2;
}

/** Restart the current stage in place (results-screen Replay / Retry). */
export function restartStage(state: GameState): void {
  const stage = stageForState(state);
  state.kills = stage <= 1 ? 0 : goalFor(state.mode, stage - 1);
  state.stats = freshRunStats();
  state.stats.levelAtStart = state.player.level;
  state.enemies = [];
  state.effects = [];
  state.bossHazards = [];
  state.particles = [];
  state.texts = [];
  state.minionVfxBursts = [];
  state.coinDrops = [];
  state.levelUpFx = null;
  state.runCoins = 0;
  state.enemyProjectiles = [];
  state.bossSpawned = false;
  state.bossDefeated = false;
  state.bossIntro = null;
  state.bossDeath = null;
  state.stageWaveIndex = 0;
  state.stageWaveSpawned = 0;
  state.stageWaveKilled = 0;
  state.waveClearHold = 0;
  state.stageCleared = false;
  state.over = false;
  state.victory = false;
  state.paused = false;
  state.spawnIn = 0.55;
  const player = state.player;
  player.hp = player.maxHp;
  player.x = 220;
  player.lane = 1;
  player.attack = null;
  player.queued = false;
  player.queuedSkill = null;
  player.queuedUlt = false;
  player.energy = 0;
  player.inv = 0;
  player.hurtT = 0;
  player.jump = 0;
  player.jumpVy = 0;
  player.dashCd = 0;
  player.heavyCd = 0;
  player.frostCrescentCd = 0;
  player.glacialSpireCd = 0;
  player.blizzardTempestCd = 0;
  player.blazingLungeCd = 0;
  player.flameWheelCd = 0;
  player.dragonsBreathCd = 0;
  player.voltDashCd = 0;
  player.stormbellSpinCd = 0;
  player.cracklingBarrageCd = 0;
  player.spiritBloomBarrageCd = 0;
  player.spiritLatticeCd = 0;
  player.faerieWardCd = 0;
  player.spiritFistBarrageCd = 0;
  player.seismicCounterCd = 0;
  player.earthAegisCd = 0;
  player.guardTimer = 0;
  player.aegisShield = 0;
  player.aegisTimer = 0;
  if (state.pet) {
    const petCfg = PET_CONFIGS[state.pet.id as PetId];
    const petBounds = worldBoundsX(state);
    state.pet.x = clamp(player.x + player.facing * petCfg.followOffset.x, petBounds.min + 40, petBounds.max - 40);
    state.pet.lane = player.lane;
    state.pet.syncTimer = 0;
    state.pet.syncCd = 0;
    state.pet.assistTimer = 0;
  }
  player.arrowCd = 0;
  player.wardTimer = 0;
  player.webSnareTimer = 0;
  player.momentum = 0;
  player.momentumTimer = 0;
  player.laneCd = 0;
  resetAllyForStage(state);
  state.banner = state.mode === 'story' ? `Chapter ${state.chapter}` : `Wave ${state.wave}`;
  state.bannerSub = `${stageContentFor(stage).name} · Survive the hunt.`;
  state.bannerTime = 2.2;
}


// ----- Theo's companion: Pebble the Earth-Sprite Guardian -----
function applyPetAssistDebuff(state: GameState, enemy: EnemyStateData, cfg: PetConfig): void {
  const { debuffTag, debuffDurationSec } = cfg.assist;
  switch (debuffTag) {
    case 'hex':
      applyHex(state, enemy, debuffDurationSec);
      enemy.slow = Math.max(enemy.slow, 1.2);
      break;
    case 'ignite':
      applyIgnite(enemy, debuffDurationSec, 1, true);
      break;
    case 'shock':
      enemy.stun = Math.max(enemy.stun ?? 0, 0.35);
      enemy.slow = Math.max(enemy.slow, 0.8);
      break;
    case 'chill':
      applyChill(state, enemy, 2);
      enemy.slow = Math.max(enemy.slow, debuffDurationSec);
      break;
    case 'earth_mark':
    case 'vuln':
      // Stored in the shared mark slot; damageEnemy consumes it at the
      // equipped pet's debuffBonusDamagePct.
      enemy.earthMark = debuffDurationSec;
      if (enemy.kind !== 'boss') enemy.stun = Math.max(enemy.stun ?? 0, 0.18);
      break;
    case 'gust':
      enemy.slow = Math.max(enemy.slow, debuffDurationSec);
      if (enemy.kind !== 'boss') enemy.stun = Math.max(enemy.stun ?? 0, 0.18);
      break;
    default:
      break;
  }
}

function spawnQuirkParticles(state: GameState, pet: PetState, cfg: PetConfig): void {
  const q = cfg.quirk;
  if (!q) return;
  // Deterministic variation (phase from elapsed time): ambient garnish must
  // never consume the Math.random stream other systems roll from.
  const baseY = groundY(pet.lane) - 78;
  const phase = state.elapsed * 1.7 + pet.x * 0.013;
  // Tone-down: the ambient garnish is a subtle ±4 px bob around the pet until
  // an assist/magnet actually fires — a wide mote cloud pulled the eye off the fight.
  for (let i = 0; i < q.count; i += 1) {
    const life = 1.1 + 0.25 * Math.sin(phase + i * 2.4);
    state.particles.push({
      x: pet.x + Math.sin(phase * 1.3 + i * 2.1) * 4,
      y: baseY + Math.cos(phase + i * 1.7) * 3.5,
      vx: Math.sin(phase + i * 2.9) * 3,
      vy: q.rise ? -(5 + 3 * Math.abs(Math.sin(phase * 0.9 + i))) : 4 + 2 * Math.abs(Math.cos(phase + i * 1.3)),
      life,
      max: life,
      color: q.color,
      size: 2.4 + 1.2 * Math.abs(Math.sin(phase * 1.1 + i * 2.2)),
    });
  }
}

function updatePet(state: GameState, dt: number): void {
  const pet = state.pet;
  if (!pet || state.over || state.stageCleared) return;
  const cfg = PET_CONFIGS[pet.id as PetId];
  const player = state.player;
  pet.syncTimer = Math.max(0, pet.syncTimer - dt);
  pet.syncCd = Math.max(0, pet.syncCd - dt);
  pet.assistTimer = Math.max(0, pet.assistTimer - dt);
  pet.assistCd -= dt;

  // Pebble trails the hero's near shoulder (followOffset), gliding back
  // whenever he drifts more than ~24px from the anchor.
  const bounds = worldBoundsX(state);
  const anchorX = clamp(player.x + player.facing * cfg.followOffset.x, bounds.min + 40, bounds.max - 40);
  const dx = anchorX - pet.x;
  const speed = Math.abs(dx) > 160 ? 620 : 340;
  pet.x = clamp(pet.x + clamp(dx, -speed * dt, speed * dt), bounds.min + 30, bounds.max - 30);
  pet.lane += clamp(player.lane - pet.lane, -3.2 * dt, 3.2 * dt);

  if (pet.assistCd <= 0 && pet.syncTimer <= 0) {
    // Grimm prefers the nearest *hexed* demon; otherwise nearest overall.
    const assistDist = (enemy: EnemyStateData) => Math.hypot(enemy.x - pet.x, (enemy.lane - pet.lane) * 85);
    const preferHexed = cfg.assist.behavior === 'pounce';
    let nearest: EnemyStateData | undefined;
    let nearestDist = Infinity;
    let nearestHexed: EnemyStateData | undefined;
    let nearestHexedDist = Infinity;
    for (const enemy of state.enemies) {
      if (enemy.dead) continue;
      const d = assistDist(enemy);
      if (d >= cfg.assist.rangePx) continue;
      if (d < nearestDist) { nearestDist = d; nearest = enemy; }
      if (preferHexed && d < nearestHexedDist && hasHex(enemy)) { nearestHexedDist = d; nearestHexed = enemy; }
    }
    const target = (preferHexed ? nearestHexed : undefined) ?? nearest;
    if (target) {
      if (cfg.assist.behavior === 'pounce') {
        // Shadow Pounce: Grimm blinks onto the victim and rakes it — Shadow
        // damage, a brief slow, and the Hex brand refreshed.
        // Row 0 of Grimm's sheet: blink puff -> windup arc -> claw rip -> fade,
        // with the claw contact landing on frame 2. Row 1 then anchors the
        // starburst + runic Hex mark over the struck demon.
        if (pet.id === 'grimm') {
          addSkillEffect(state, 'grimmPounce', target.x, target.lane, 1, GRIMM_VFX_FRAMES.grimmPounce.duration, 0, true);
          addSkillEffect(state, 'grimmHexBurst', target.x, target.lane, 1,
            GRIMM_VFX_FRAMES.grimmHexBurst.duration, 0.12, true);
        }
        const rankMult = petStatMultiplierForRank(pet.rank ?? 1);
        damageEnemy(state, target, Math.round(CHARACTERS[state.char].damage * cfg.assist.damageMultiplier * rankMult), -1, false, 5);
        if (!target.dead) applyPetAssistDebuff(state, target, cfg);
        pet.x = clamp(target.x - 46, bounds.min + 30, bounds.max - 30);
        pet.lane = target.lane;
        pet.assistTimer = PEBBLE_ASSIST_ANIM.animSec;
        pet.assistCd = cfg.assist.cooldownSec;
        burst(state, target.x, groundY(target.lane) - 55, cfg.assist.accentColor ?? '#c084fc', 8, 140);
        floatText(state, target.x, groundY(target.lane) - 130, cfg.assist.label ?? 'Shadow Pounce!', cfg.assist.accentColor ?? '#e9d5ff');
      } else {
      const facing = Math.sign(target.x - pet.x) || player.facing;
      const travel = Math.abs(target.x - pet.x) / PEBBLE_ASSIST_ANIM.speed;
      const rankMult = petStatMultiplierForRank(pet.rank ?? 1);
      const stoneDamage = Math.round(CHARACTERS[state.char].damage * cfg.assist.damageMultiplier * rankMult);
      if (pet.id === 'pebble') {
        // Row 0: the gathering swirl + launch ring at Pebble's shoulder.
        addSkillEffect(state, 'pebbleStoneCast', pet.x, pet.lane, facing,
          PEBBLE_VFX_FRAMES.pebbleStoneCast.duration, 0, true);
        addSkillEffect(state, 'pebbleStone', pet.x, pet.lane, facing,
          PEBBLE_ASSIST_ANIM.spawnDelaySec + clamp(travel + 0.2, 0.3, 1.1), PEBBLE_ASSIST_ANIM.spawnDelaySec,
          false, [], stoneDamage, 6);
      } else {
        // Generic companion shot (Frost Wisp, Ember Pup, Spark Kit, Lotus Moth,
        // Petal Crane, Ruby Owl): Col 0 muzzle flash at launch (Col 2 / Frame 9),
        // Col 1 traveling sprite, Col 2->3 impact/fade on hit.
        addSkillEffect(state, 'petShotCast', pet.x + facing * 24, pet.lane, facing,
          0.18, PEBBLE_ASSIST_ANIM.spawnDelaySec, true);
        addSkillEffect(state, 'petShot', pet.x + facing * 24, pet.lane, facing,
          PEBBLE_ASSIST_ANIM.spawnDelaySec + clamp(travel + 0.2, 0.3, 1.1), PEBBLE_ASSIST_ANIM.spawnDelaySec,
          false, [], stoneDamage, 6);
      }
      pet.assistTimer = PEBBLE_ASSIST_ANIM.animSec;
      pet.assistCd = cfg.assist.cooldownSec;
      burst(state, pet.x, groundY(pet.lane) - 90, cfg.assist.accentColor ?? '#6ee7b7', 6, 90);
      }
    } else {
      pet.assistCd = 0.35; // re-check shortly when prey wanders into range
    }
  }

  // State priority: sync > assist > follow > idle.
  pet.state = pet.syncTimer > 0 ? 'sync'
    : pet.assistTimer > 0 ? 'assist'
      : Math.abs(dx) > 24 || player.moving ? 'follow' : 'idle';

  // Ambient quirk motes shed while trailing the hero (snow, embers, pollen).
  pet.quirkTimer -= dt;
  if (pet.quirkTimer <= 0) {
    pet.quirkTimer = cfg.quirk?.interval ?? 2.2;
    spawnQuirkParticles(state, pet, cfg);
  }
}

function updateEffects(state: GameState, dt: number): void {
  if (state.levelUpFx) {
    state.levelUpFx.timer += dt;
    if (state.levelUpFx.timer >= state.levelUpFx.duration) {
      state.levelUpFx = null;
    }
  }
  // In-place compaction (mirrors texts below) — no per-frame array allocation.
  let particleWrite = 0;
  for (let i = 0; i < state.particles.length; i += 1) {
    const particle = state.particles[i];
    particle.life -= dt;
    if (particle.life > 0) {
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += 100 * dt;
      state.particles[particleWrite] = particle;
      particleWrite += 1;
    }
  }
  state.particles.length = particleWrite;
  // Hard cap for direct pushes that bypass burst(): drop the oldest first.
  if (state.particles.length > MAX_PARTICLES) {
    state.particles.splice(0, state.particles.length - MAX_PARTICLES);
  }
  let writeIdx = 0;
  for (let i = 0; i < state.texts.length; i += 1) {
    const text = state.texts[i];
    text.life -= dt;
    if (text.life > 0) {
      text.x += (text.vx ?? 0) * dt;
      text.y -= (text.vy ?? 28) * dt;
      if (text.vx) text.vx *= Math.max(0, 1 - dt * 5);
      state.texts[writeIdx] = text;
      writeIdx += 1;
    }
  }
  state.texts.length = writeIdx;

  const bursts = state.minionVfxBursts;
  if (bursts && bursts.length > 0) {
    let bw = 0;
    for (let i = 0; i < bursts.length; i += 1) {
      const b = bursts[i];
      b.time += dt;
      if (b.time < b.duration) {
        bursts[bw] = b;
        bw += 1;
      }
    }
    bursts.length = bw;
  }
}

function updateShadowSoldiers(state: GameState, dt: number): void {
  const list = state.shadowSoldiers;
  if (!list || list.length === 0) return;
  const p = state.player;
  const isPvp = state.mode === 'arena';
  const cfg = PASSIVE_CONFIG[isPvp ? 'pvp' : 'pve'];
  const domainOn = (p.gwynDomainTimer ?? 0) > 0;
  const speed = cfg.moveSpeed * (domainOn ? 1 + cfg.domainSpeedBonus : 1);
  const atkMult = (domainOn ? 1 + cfg.domainAtkBonus : 1) * cfg.soldierAtkRatio;
  const baseDmg = Math.max(1, Math.round(CHARACTERS.gwyn.damage * atkMult));

  for (let i = list.length - 1; i >= 0; i -= 1) {
    const s = list[i];
    s.phaseTime += dt;
    if (s.phase !== 'death') {
      s.life -= dt;
      if (s.life <= 0 || s.hp <= 0) {
        s.phase = 'death';
        s.phaseTime = 0;
        s.deathBurstDone = false;
      }
    }

    if (s.phase === 'spawn') {
      // R1 (F01-F04): 110 + 100 + 120 + 150 = 480ms
      if (s.phaseTime >= 0.48) {
        s.phase = 'chase';
        s.phaseTime = 0;
      }
      continue;
    }

    if (s.phase === 'death') {
      // R4 (F13-F16): 100 + 100 + 120 + 140 = 460ms; parting AoE burst at F15 (0.20s)
      if (!s.deathBurstDone && s.phaseTime >= 0.2) {
        s.deathBurstDone = true;
        state.enemies.forEach((e) => {
          if (!e.dead && Math.abs(e.x - s.x) <= 130 && Math.abs(e.lane - s.lane) <= 1) {
            damageEnemy(state, e, Math.max(1, Math.round(baseDmg * 0.8)), Math.sign(e.x - s.x) || s.facing, false, 14);
          }
        });
        burst(state, s.x, groundY(s.lane) - 36, '#22d3ee', 12, 160);
      }
      if (s.phaseTime >= 0.46) {
        list.splice(i, 1);
      }
      continue;
    }

    const target = state.enemies
      .filter((e) => !e.dead && Math.abs(e.x - p.x) <= 620)
      .sort((a, b) => Math.abs(a.x - s.x) - Math.abs(b.x - s.x))[0] ?? null;

    if (s.phase === 'attack') {
      // R3 (F09-F12): 110 + 90 + 110 + 120 = 430ms
      // Hit 1 (F10, 0.11s): 40% DMG + mini-stagger
      if (!s.hit1Done && s.phaseTime >= 0.11) {
        s.hit1Done = true;
        if (target && Math.abs(target.x - s.x) <= 155) {
          const hitDmg = Math.max(1, Math.round(baseDmg * 0.4));
          damageEnemy(state, target, hitDmg, s.facing, false, 10);
          if (domainOn && cfg.domainLifestealToGwyn > 0) p.hp = Math.min(p.maxHp, p.hp + Math.max(1, Math.round(hitDmg * cfg.domainLifestealToGwyn)));
          burst(state, target.x, groundY(target.lane) - 46, '#22d3ee', 5, 100);
        }
      }
      // Hit 2 (F11, 0.20s): 60% DMG cleave
      if (!s.hit2Done && s.phaseTime >= 0.2) {
        s.hit2Done = true;
        let total = 0;
        state.enemies.forEach((e) => {
          if (!e.dead && Math.abs(e.x - s.x) <= 165 && Math.abs(e.lane - s.lane) <= 1.1) {
            const hitDmg = Math.max(1, Math.round(baseDmg * 0.6));
            damageEnemy(state, e, hitDmg, s.facing, false, 16);
            total += hitDmg;
          }
        });
        if (domainOn && total > 0 && cfg.domainLifestealToGwyn > 0) p.hp = Math.min(p.maxHp, p.hp + Math.max(1, Math.round(total * cfg.domainLifestealToGwyn)));
      }
      if (s.phaseTime >= 0.43) {
        s.phase = 'chase';
        s.phaseTime = 0;
        s.hit1Done = false;
        s.hit2Done = false;
      }
      continue;
    }

    // Chase phase (R2 loop: 410ms)
    const destX = target ? target.x - Math.sign(target.x - s.x || 1) * 90 : p.x - p.facing * (70 + (i % 3) * 32);
    const destLane = target ? target.lane : p.lane;
    const dx = destX - s.x;
    if (Math.abs(dx) > 14) {
      s.x += Math.sign(dx) * Math.min(Math.abs(dx), speed * dt);
      s.facing = dx >= 0 ? 1 : -1;
    } else if (target) {
      s.facing = target.x >= s.x ? 1 : -1;
    } else {
      s.facing = p.facing >= 0 ? 1 : -1;
    }
    const dl = destLane - s.lane;
    if (Math.abs(dl) > 0.04) s.lane += clamp(dl, -dt * 2.4, dt * 2.4);

    if (target && Math.abs(target.x - s.x) <= 120 && Math.abs(target.lane - s.lane) <= 0.9) {
      s.phase = 'attack';
      s.phaseTime = 0;
      s.hit1Done = false;
      s.hit2Done = false;
    }
  }
  p.gwynSoldiers = list.filter((s) => s.phase !== 'death').length;
}

function spawnHanaPetal(state: GameState): void {
  const p = state.player;
  if (state.char !== 'hana') return;
  if (!state.hanaPetals) state.hanaPetals = [];
  const cap = p.attack?.kind === 'ultimate' ? 3 : 2;
  if (state.hanaPetals.filter((pt) => pt.phase !== 'pop').length >= cap) return;
  state.hanaPetals.push({
    id: state.nextEnemyId++,
    x: p.x + p.facing * 54,
    lane: p.lane,
    phase: 'spawn',
    phaseTime: 0,
    life: 6.0,
  });
}

function updateHanaPetals(state: GameState, dt: number): void {
  const list = state.hanaPetals;
  if (!list || list.length === 0) return;
  const p = state.player;
  const isPvp = state.mode === 'arena';
  for (let i = list.length - 1; i >= 0; i -= 1) {
    const pt = list[i];
    pt.phaseTime += dt;
    if (pt.phase !== 'pop') {
      pt.life -= dt;
      if (pt.life <= 0) {
        pt.phase = 'pop';
        pt.phaseTime = 0;
        pt.popKind = 'sting';
      }
    }
    if (pt.phase === 'spawn') {
      if (pt.phaseTime >= 0.36) {
        pt.phase = 'drift';
        pt.phaseTime = 0;
      }
      continue;
    }
    if (pt.phase === 'pop') {
      if (pt.phaseTime >= 0.42) list.splice(i, 1);
      continue;
    }
    // Gentle drift toward Hana when close or low HP.
    const dx = p.x - pt.x;
    if (Math.abs(dx) <= 220 && p.hp < p.maxHp * 0.85) {
      pt.x += Math.sign(dx) * Math.min(Math.abs(dx), 95 * dt);
    }
    // Self touch: Jade-Rose Shield + active skill CD refund.
    if (Math.abs(p.x - pt.x) <= 56 && Math.abs(p.lane - pt.lane) <= 0.85) {
      pt.phase = 'pop';
      pt.phaseTime = 0;
      pt.popKind = 'shield';
      const shield = Math.round(p.maxHp * (isPvp ? 0.08 : 0.13));
      p.aegisShield = Math.max(p.aegisShield ?? 0, shield);
      p.aegisTimer = Math.max(p.aegisTimer ?? 0, 3.0);
      const refund = isPvp ? 0.95 : 0.9;
      if (state.char === 'hana') {
        p.blossomSnareCd *= refund;
        p.starfallRibbonCd *= refund;
        p.dreamstepBloomCd *= refund;
      } else {
        // Non-Hana players picking up a companion petal receive a small energy pulse.
        addEnergy(state, isPvp ? 2 : 4);
      }
      burst(state, pt.x, groundY(pt.lane) - 52, '#f9a8d4', 12, 140);
      floatText(state, pt.x, groundY(pt.lane) - 108, `Petal Ward · +${shield}`, '#fbcfe8');
      continue;
    }
    // Enemy contact: Blossom Sting burst + light slow.
    const foe = state.enemies.find((e) => !e.dead && Math.abs(e.x - pt.x) <= 58 && Math.abs(e.lane - pt.lane) <= 0.9);
    if (foe) {
      pt.phase = 'pop';
      pt.phaseTime = 0;
      pt.popKind = 'sting';
      const dmg = Math.max(1, Math.round(CHARACTERS.hana.damage * (isPvp ? 0.35 : 0.5)));
      foe.slow = Math.max(foe.slow, 1.2);
      damageEnemy(state, foe, dmg, Math.sign(foe.x - pt.x) || 1, false, 10);
      burst(state, foe.x, groundY(foe.lane) - 46, '#f472b6', 10, 130);
    }
  }
}

export function castAllyAssist(state: GameState): boolean {
  return triggerAllyAssist(state, { damageEnemy, burst, floatText, addEnergy });
}

export function updateGame(state: GameState, dt: number, input: InputState): void {
  if (state.over || state.paused || state.stageCleared) return;
  const step = clamp(dt, 0, 0.033);
  state.elapsed += step;
  state.stats.clearTime += step;
  updateBlinkGhosts(state, step);
  if (state.stats.comboChain > 0) {
    state.stats.comboTimer -= step;
    if (state.stats.comboTimer <= 0) state.stats.comboChain = 0;
  }
  state.shake = Math.max(0, state.shake - step * 28);
  state.bannerTime = Math.max(0, state.bannerTime - step);
  const fightFlashLeft = state.dojoFightFlash ?? 0;
  if (fightFlashLeft > 0) state.dojoFightFlash = Math.max(0, fightFlashLeft - step);

  if (state.hitStop > 0) {
    state.hitStop = Math.max(0, state.hitStop - step);
    updateEffects(state, step);
    return;
  }

  // Dedicated cinematic boss death sequence (3.95s):
  // Act 1 (0.00–0.55s) Impact -> Act 2 (0.55–2.35s) Kneeling Hold -> Act 3 (2.35–3.95s) Dissolve
  if (state.bossDeath) {
    const bd = state.bossDeath;
    const spec = BOSS_DEATH_SPRITES[bd.bossId];
    bd.timer += step;
    if (bd.timer < 0.55) bd.phase = 'impact';
    else if (bd.timer < 2.35) bd.phase = 'fall';
    else bd.phase = 'dissolve';

    if (!bd.fallTriggered && bd.timer >= 0.55) {
      bd.fallTriggered = true;
      state.shake = Math.max(state.shake, 18);
      burst(state, bd.x, groundY(bd.lane) - 18, spec.primaryColor, 20, 155);
      burst(state, bd.x, groundY(bd.lane) - 12, '#d6d3d1', 16, 115);
    }
    if (!bd.shatterTriggered && bd.timer >= 2.35) {
      bd.shatterTriggered = true;
      state.shake = Math.max(state.shake, 24);
      burst(state, bd.x, groundY(bd.lane) - bd.size * 0.42, spec.primaryColor, 34, 235);
      burst(state, bd.x, groundY(bd.lane) - bd.size * 0.42, spec.secondaryColor, 26, 205);
    }
    // Gentle rising element embers drifting off the kneeling/dissolving sprite
    if (Math.random() < (bd.phase === 'dissolve' ? 0.92 : 0.48)) {
      const spreadX = (Math.random() - 0.5) * bd.size * 0.7;
      const startY = groundY(bd.lane) - Math.random() * bd.size * 0.78;
      const pLife = 0.55 + Math.random() * 0.5;
      state.particles.push({
        x: bd.x + spreadX,
        y: startY,
        vx: (Math.random() - 0.5) * 42,
        vy: -(48 + Math.random() * 88),
        life: pLife,
        max: pLife,
        size: 2.5 + Math.random() * 3.8,
        color: Math.random() < 0.45 ? spec.secondaryColor : spec.primaryColor,
      });
    }
    // Keep player smoothly grounded & effects drifting in dramatic slow motion
    updateCoinDrops(state, step, bd.timer > 1.35);
    updateEffects(state, step * 0.45);
    checkProgress(state);
    return;
  }

  // Dedicated cinematic boss intro staging sequence (3.10s):
  // Act 1 (0.00–0.85s) Omen & summoning sigil -> Act 2 (0.85–2.20s) Arrival & Title Card -> Act 3 (2.20–3.10s) FIGHT!
  if (state.bossIntro) {
    const bi = state.bossIntro;
    const spec = BOSS_INTRO_SPECS[bi.bossId];
    bi.timer += step;
    if (bi.timer < BOSS_INTRO_ARRIVE_AT) bi.phase = 'omen';
    else if (bi.timer < BOSS_INTRO_FIGHT_AT) bi.phase = 'arrive';
    else bi.phase = 'fight';

    if (!bi.arriveTriggered && bi.timer >= BOSS_INTRO_ARRIVE_AT) {
      bi.arriveTriggered = true;
      state.shake = Math.max(state.shake, 22);
      burst(state, bi.x, groundY(bi.lane) - 24, spec.primaryColor, 26, 195);
      burst(state, bi.x, groundY(bi.lane) - 18, spec.secondaryColor, 18, 165);
    }
    if (!bi.fightTriggered && bi.timer >= BOSS_INTRO_FIGHT_AT) {
      bi.fightTriggered = true;
      state.shake = Math.max(state.shake, 8);
    }
    // Gentle inward-swirling summoning motes during Act 1 omen
    if (bi.phase === 'omen' && Math.random() < 0.72) {
      const ang = Math.random() * Math.PI * 2;
      const dist = 55 + Math.random() * 85;
      const px = bi.x + Math.cos(ang) * dist;
      const py = groundY(bi.lane) - 14 + Math.sin(ang) * (dist * 0.28);
      const pLife = 0.42 + Math.random() * 0.28;
      state.particles.push({
        x: px,
        y: py,
        vx: (bi.x - px) * 1.9,
        vy: -30 - Math.random() * 48,
        life: pLife,
        max: pLife,
        size: 2.2 + Math.random() * 3.0,
        color: Math.random() < 0.45 ? spec.secondaryColor : spec.primaryColor,
      });
    }
    updateEffects(state, step * 0.7);
    updateCamera(state, step);
    if (bi.timer >= bi.duration) {
      state.bossIntro = null;
      state.player.inv = Math.max(state.player.inv, 0.55);
    }
    return;
  }

  // Dojo hero-duel intro pan: the camera sweeps from the player to the
  // summoned hero and back home (two smoothstep-eased legs) while both
  // fighters stay frozen in their staged spots; the count-in below takes
  // over the moment the pan lands back on the player.
  if ((state.dojoIntro ?? 0) > 0) {
    const total = DOJO_INTRO_PAN_TIME * 2;
    state.dojoIntro = Math.max(0, (state.dojoIntro ?? 0) - step);
    const elapsed = total - state.dojoIntro;
    const clone = state.enemies.find((enemy) => enemy.heroId && !enemy.dead);
    state.banner = '';
    state.bannerSub = '';
    state.bannerTime = 0; // no banner fights the pan for attention
    updateEffects(state, step * 0.7);
    if (clone) {
      const bounds = worldBoundsX(state);
      const viewW = clamp(state.viewWidth ?? GAME_WIDTH, GAME_WIDTH, 1440);
      const maxCam = Math.max(bounds.min, bounds.max - viewW);
      const anchor = (x: number) => clamp(x - viewW / 2, bounds.min, maxCam);
      const playerCam = anchor(state.player.x);
      const enemyCam = anchor(clone.x);
      const smooth = (t: number) => { const c = Math.max(0, Math.min(1, t)); return c * c * (3 - 2 * c); };
      state.cameraX = elapsed < DOJO_INTRO_PAN_TIME
        ? playerCam + (enemyCam - playerCam) * smooth(elapsed / DOJO_INTRO_PAN_TIME)
        : enemyCam + (playerCam - enemyCam) * smooth((elapsed - DOJO_INTRO_PAN_TIME) / DOJO_INTRO_PAN_TIME);
    } else {
      updateCamera(state, step);
    }
    if (state.dojoIntro <= 0) state.dojoCountdown = DOJO_COUNTDOWN_TIME;
    return;
  }

  // Dojo hero-duel count-in (ROUND 1 → 3 → 2 → 1 → FIGHT!): both fighters
  // stay frozen in their staged spots while effects drift and the camera
  // frames the midpoint — mirrors the boss-intro freeze above. Player
  // starters also refuse during the count (dojoCountInActive).
  if (dojoCountInActive(state)) {
    state.dojoCountdown = Math.max(0, (state.dojoCountdown ?? 0) - step);
    const clone = state.enemies.find((enemy) => enemy.heroId && !enemy.dead);
    const duelTitle = `${CHARACTERS[state.char].name} vs ${clone?.heroId ? CHARACTERS[clone.heroId].name : 'Opponent'}`;
    if (state.dojoCountdown > 0) {
      state.banner = dojoCountdownPhase(state.dojoCountdown).label;
    } else {
      state.banner = 'FIGHT!';
      state.dojoFightFlash = DOJO_FIGHT_FLASH_TIME;
      state.dojoDuelStart = state.elapsed; // duel clock starts at FIGHT!
      state.shake = Math.max(state.shake, 6);
    }
    state.bannerSub = duelTitle;
    state.bannerTime = 0; // the big countdown text owns the screen (renderer)
    updateEffects(state, step * 0.7);
    if (clone) {
      const bounds = worldBoundsX(state);
      const mid = (state.player.x + clone.x) / 2;
      // Frame the midpoint in the ACTUAL view (960 letterbox up to 1440
      // ultrawide) so both fighters sit at the screen edges at any aspect.
      const viewW = clamp(state.viewWidth ?? GAME_WIDTH, GAME_WIDTH, 1440);
      const target = clamp(mid - viewW / 2, bounds.min, Math.max(bounds.min, bounds.max - viewW));
      const current = state.cameraX ?? 0;
      state.cameraX = current + (target - current) * Math.min(1, step * 6);
    } else {
      updateCamera(state, step);
    }
    return;
  }

  // Duel decided (YOU WIN / YOU LOSE): the fight stops, but its animation
  // finishes — in-flight skills keep flying and spawning at full speed
  // (the damage funnels above refuse post-decision hits), the winner's
  // final swing settles into idle, and the camera settles until the
  // player rematches (summon a hero), clears the arena, or swaps hero.
  if (state.dojoDuelResult) {
    updateSkills(state, step);
    updateEffects(state, step);
    updateCamera(state, step);
    // The winner keeps moving: their last swing/windup plays out (visual
    // only — no hits land) and settles into the clock-driven idle loop
    // instead of freezing mid-pose.
    if (state.dojoDuelResult === 'win') {
      const attack = state.player.attack;
      if (attack) {
        attack.time += step;
        if (attack.time >= attack.duration) {
          state.player.attack = null;
          state.player.moving = false;
        }
      }
      if (state.player.dash > 0) state.player.dash = Math.max(0, state.player.dash - step);
    } else {
      const clone = state.enemies.find((enemy) => enemy.heroId && !enemy.dead);
      if (clone) {
        if (clone.state === 'windup') {
          clone.timer -= step;
          if (clone.timer <= 0) clone.state = 'recover';
        }
        const strikeTimer = clone.cloneStrikeTimer ?? 0;
        if (strikeTimer > 0) clone.cloneStrikeTimer = Math.max(0, strikeTimer - step);
        const dashTimer = clone.cloneDashTimer ?? 0;
        if (dashTimer > 0) clone.cloneDashTimer = Math.max(0, dashTimer - step);
      }
    }
    return;
  }

  updatePlayer(state, step, input);
  updateSkills(state, step);
  updateDecoys(state, step);
  updatePet(state, step);
  updateShadowSoldiers(state, step);
  updateHanaPetals(state, step);
  updateCloverMotes(state, step, { burst, floatText });
  updateSpiritFlowerBursts(state, step);
  updateHexBursts(state, step);
  updateAlly(state, step, { damageEnemy, burst, floatText, addEnergy });
  updateEnemies(state, step);
  updateEnemyProjectiles(state, step);
  updateBossHazards(state, step);
  updateCoinDrops(state, step, false);
  updateCamera(state, step);
  checkProgress(state);
  if (state.over || state.stageCleared) return;

  state.spawnIn -= step;
  const stage = stageForState(state);
  // SB_Stage1: while the Stage 1 boss lives, adds are throttled (cap 2,
  // 2.0s interval) so the fight stays in the calibrated difficulty band.
  const bossAlive = state.enemies.some((enemy) => enemy.kind === 'boss' && !enemy.dead);
  const throttledAdds = isStage1Tuned(state) && bossAlive;
  const isSurvival = state.mode === 'survival' || state.mode === 'lanternDefense';
  const isBossSiege = state.mode !== 'lanternDefense' || state.wave % 3 === 0;
  const storyBaseCap = state.difficulty === 'hell' ? 5 : state.difficulty === 'normal' ? 4 : 3;
  const cap = throttledAdds
    ? (state.difficulty === 'hell' ? STAGE_1_TUNING.bossAliveSpawnCap + 1 : STAGE_1_TUNING.bossAliveSpawnCap)
    : isSurvival
      ? Math.min(8, 3 + Math.floor(stage * 0.7))
      : Math.min(8, storyBaseCap + Math.floor(stage / 2));
  const hellPace = state.difficulty === 'hell' ? 0.88 : 1;
  const spawnInterval = (throttledAdds
    ? STAGE_1_TUNING.bossAliveSpawnInterval
    : isSurvival
      ? Math.max(0.45, 1.28 - stage * 0.08)
      : Math.max(0.48, STAGE_1_TUNING.spawnInterval - stage * 0.05)) * hellPace;
  const bossDue = isBossSiege && !state.bossSpawned && state.kills >= bossTriggerForState(state);
  if (state.lanternFlash && state.lanternFlash > 0) {
    state.lanternFlash = Math.max(0, state.lanternFlash - step);
  }
  if ((state.ultCinemaTimer ?? 0) > 0) {
    state.ultCinemaTimer = Math.max(0, (state.ultCinemaTimer ?? 0) - step);
  }
  if (state.mode === 'arena') {
    updateEffects(state, step);
    return;
  }
  if (state.mode === 'training') {
    if (state.dojoInfiniteEnergy) state.player.energy = 100;
    if (state.dojoFastCooldowns) {
      reducePlayerCooldowns(state.player, step * 2.5);
    }
    // Spawn 1 melee dummy + 1 ranged caster on initial entry so sandbox feels alive immediately
    if (state.kills === 0 && state.enemies.length === 0 && state.elapsed < 0.2) {
      dojoSpawnDummy(state);
      dojoSpawnCaster(state);
    }
    updateEffects(state, step);
    return;
  }
  if (state.mode === 'bossRush') {
    // Pure Demon Lord gauntlet — no mob waves, only the lord of the fight (and
    // whatever his own kit summons: the sovereign's Phase 2 echoes).
    // `bossForBossRush` is explicit because the seventh fight is the throne —
    // `bossForStage` wraps at six for Survival and would re-summon the Samurai.
    if (!state.bossSpawned && state.spawnIn <= 0) {
      spawnEnemy(state, {
        cinematicIntro: true,
        forceBoss: true,
        forceBossId: bossForBossRush(state.chapter),
      });
    }
    updateEffects(state, step);
    return;
  }
  if (state.mode === 'abyss') {
    // Abyss gauntlet: 6 minified lord waves (boss + clan-minion escort),
    // then the Kurokage finale. Waves advance strictly on boss defeat
    // (see checkProgress); this block only spawns the next wave.
    if (!state.bossSpawned && state.spawnIn <= 0) {
      spawnAbyssWave(state, state.chapter);
    }
    updateEffects(state, step);
    return;
  }
  if (state.hardWaveMode && !state.bossSpawned) {
    const plan = scaledEpisodeWavePlan(
      wavePlanFor(state.mode, stage, state.difficulty ?? 'normal'),
      state.mode === 'story' ? state.episodePart : undefined,
    );
    const waveIdx = Math.min(plan.length - 1, state.stageWaveIndex ?? 0);
    const waveGoal = plan[waveIdx] ?? 1;
    const spawned = state.stageWaveSpawned ?? 0;
    let livingMobs = 0;
    for (const enemy of state.enemies) if (!enemy.dead && enemy.kind !== 'boss') livingMobs += 1;

    // Brief breather after hard-clearing a wave before starting the next
    if ((state.waveClearHold ?? 0) > 0) {
      state.waveClearHold = Math.max(0, (state.waveClearHold ?? 0) - step);
      if (state.waveClearHold === 0) {
        if (waveIdx + 1 < plan.length) {
          state.stageWaveIndex = waveIdx + 1;
          state.stageWaveSpawned = 0;
          state.stageWaveKilled = 0;
          state.spawnIn = 0.35;
          state.banner = `Wave ${waveIdx + 2} / ${plan.length}`;
          state.bannerSub = `${stageContentFor(stage).name} · ${plan[waveIdx + 1]} enemies incoming`;
          state.bannerTime = 1.9;
          state.waveBannerSeq = (state.waveBannerSeq ?? 0) + 1;
        } else if (state.mode === 'story' && (state.episodePart === 1 || state.episodePart === 2)) {
          // Episode parts 1 (Approach) and 2 (Stronghold) clear after the final wave — no boss.
          flushAllCoins(state);
          state.enemies = [];
          state.effects = [];
          state.bossHazards = [];
          state.decoys = [];
          state.minionVfxBursts = [];
          state.stageCleared = true;
          state.paused = true;
          return;
        } else {
          // Final pre-boss wave hard-cleared -> launch cinematic Boss Intro with this chapter's exact boss!
          spawnEnemy(state, { cinematicIntro: true, forceBoss: true, forceBossId: bossForStage(stage) });
          state.spawnIn = spawnInterval;
        }
      }
      updateCoinDrops(state, step, true);
      updateEffects(state, step);
      return;
    }

    // Hard-clear gate: stop spawning once wave quota is out, wait until livingMobs === 0
    if (spawned >= waveGoal) {
      if (livingMobs === 0) {
        state.waveClearHold = waveIdx + 1 < plan.length ? 0.95 : 0.7;
        if (waveIdx + 1 < plan.length) {
          state.banner = `Wave ${waveIdx + 1} Clear!`;
          state.bannerSub = 'Prepare for the next assault…';
          state.bannerTime = 1.1;
        } else {
          state.banner = 'All Waves Cleared!';
          state.bannerSub = 'A deadly presence approaches…';
          state.bannerTime = 1.0;
        }
      }
      updateEffects(state, step);
      return;
    }

    if (state.spawnIn <= 0 && livingMobs < cap) {
      spawnEnemy(state);
      state.spawnIn = spawnInterval;
    }
    updateEffects(state, step);
    return;
  }
  if (state.spawnIn <= 0 && (state.enemies.length < cap || bossDue)) {
    spawnEnemy(state, { cinematicIntro: true });
    state.spawnIn = spawnInterval;
  }
  updateEffects(state, step);
}
