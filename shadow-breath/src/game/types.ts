import type { HeroAllocationsMap, HeroStatAllocation } from './statUpgrades';
import type { EpisodePart, EpisodeStarsMap } from './episodes';
import type { MissionsState } from './missions';
import type { PetSaveState } from './pets';
import type { EquipmentSaveState } from './equipment';

export type CharacterId = 'yuki' | 'ren' | 'zeko' | 'lumi' | 'theo' | 'vexa' | 'hana' | 'jorux' | 'asta' | 'gwyn';
export type GameMode = 'story' | 'survival' | 'bossRush' | 'training' | 'lanternDefense' | 'abyss' | 'arena';
export type EnemyKind = 'demon' | 'fast' | 'armored' | 'winged' | 'reaper' | 'inferno' | 'boss';
export type DemonAsset = 'forestDemon' | 'crimsonElite' | 'overlord' | 'purpleWinged' | 'tealReaper' | 'fireArmored';
export type BossId = 'samurai' | 'inferno' | 'dragononi' | 'demongod' | 'kitsune' | 'arachnid' | 'kurokage' | 'overlord';

/** All 18 dedicated boss-clan minion archetypes across Sets 1–3 (6 clans × 3 tiers). */
export type MinionId =
  // Boss 1 — Oni Lord (Samurai)
  | 'shrineAcolyte'
  | 'ashigaruBrute'
  | 'crimsonBannerOni'
  // Boss 2 — Asura
  | 'ashSlave'
  | 'cinderBellCaster'
  | 'furnaceGuard'
  // Boss 3 — Dragon-Oni
  | 'stormWyrmling'
  | 'tempestHatchling'
  | 'galeHornSentinel'
  // Boss 4 — Demon God
  | 'eclipseHerald'
  | 'bloodRiftReaver'
  | 'abyssalEclipseKnight'
  // Boss 5 — Kitsune
  | 'foxFirePhantom'
  | 'lanternKitsune'
  | 'warFanDancer'
  // Boss 6 — Arachnid
  | 'silkBroodling'
  | 'webSpinnerWeaver'
  | 'widowMatron'
;

export type MinionTier = 'scout' | 'striker' | 'elite';

export interface MinionVfxBurst {
  minionId: MinionId;
  x: number;
  lane: number;
  facing: number;
  /** Row in the 4×4 VFX atlas (0–3). Attack bursts use row 0–2; defeats use row 3. */
  row: 0 | 1 | 2 | 3;
  time: number;
  duration: number;
  size: number;
}

/**
 * One-shot Ice Shatter burst (visual only): where Yuki's Frostbite passive
 * detonated a frozen demon and when, so the mark sheet can play its 4-frame
 * shatter row. Nothing in combat reads this — damage, radius and the mark
 * clear itself stay in the simulation.
 */
export interface FrostShatterBurst {
  x: number;
  lane: number;
  /** `state.elapsed` at the moment of the shatter. */
  at: number;
}

/** Visual-only record of an Ignite detonation (Ren's Inferno Pop row). */
export interface IgnitePopBurst {
  x: number;
  lane: number;
  /** `state.elapsed` at the moment of the detonation. */
  at: number;
  /** True when the brand was at 3 stacks: the Finisher Lock row plays first. */
  lock: boolean;

  /** Drawn body size of the demon that detonated, so the rows scale with it. */
  size: number;
}
export type BackdropId = 'forest' | 'shrine' | 'dragonPeak' | 'infernoFortress' | 'bloodCitadel' | 'kitsuneShrine' | 'webbedCavern' | 'throneOfSixSeals';
export type EnemyState = 'chase' | 'windup' | 'recover';
export type SamuraiBossAttackKind =
  | 'kanaboCleave'
  | 'corruptedCharge'
  | 'shrineSlammer'
  | 'hellFlameGroundPound'
  | 'demonicCyclone'
  | 'cataclysmicShatter';
export type AsuraBossAttackKind =
  | 'twinFlurry'
  | 'chainSnare'
  | 'brazierVolley'
  | 'ashTempest'
  | 'titansShatter'
  | 'thousandArmCataclysm';
export type DragonOniBossAttackKind =
  | 'shadowGlaiveCrescent'
  | 'draconicMaw'
  | 'stormGlaiveDive'
  | 'twinVortex'
  | 'obsidianFangs'
  | 'crescentEclipse';
export type DemonGodBossAttackKind =
  | 'abyssalGlide'
  | 'bloodMoonCrescent'
  | 'judgmentPlunge'
  | 'crimsonBarrage'
  | 'abyssRiftSnare'
  | 'bloodEclipseCataclysm';
export type KitsuneBossAttackKind =
  | 'spiritMistDash'
  | 'phantomThrust'
  | 'foxFireSpire'
  | 'mirageAmbush'
  | 'wispBarrage'
  | 'kitsuneRequiem';
export type ArachnidBossAttackKind =
  | 'skitteringRush'
  | 'crossCleave'
  | 'venomCrystalStomp'
  | 'shadowSilkSnare'
  | 'subterraneanAmbush'
  | 'abyssalBroodCataclysm';
/** Kurokage: the Six-Seal Demon Lord's seven-skill kit. */
export type KurokageBossAttackKind =
  | 'severingIaido'
  | 'twinFlameEdict'
  | 'tempestEclipse'
  | 'mirageSilkSnare'
  | 'sovereignsDecree'
  | 'judgmentSixSeals'
  | 'calamityConvergence';

/** Kurokage's minified boss echoes — reuses the existing boss atlases. */
export type MiniBossId =
  | 'oni_lord'
  | 'asura'
  | 'dragon_oni'
  | 'demon_god'
  | 'kitsune'
  | 'arachnid';
export type BossAttackKind =
  | SamuraiBossAttackKind
  | AsuraBossAttackKind
  | DragonOniBossAttackKind
  | DemonGodBossAttackKind
  | KitsuneBossAttackKind
  | ArachnidBossAttackKind
  | KurokageBossAttackKind;
export type BossHazardKind =
  | 'groundShockwave'
  | 'foxFirePillar'
  | 'soulWisp'
  | 'phantomThrust'
  | 'firePillar'
  | 'roofDebris'
  | 'rock'
  | 'cursedShockwave'
  | 'magmaSpear'
  | 'lavaPuddle'
  | 'magmaGeyser'
  | 'bladeWave'
  | 'chainSnare'
  | 'chainSpark'
  | 'shadowWave'
  | 'dragonMaw'
  | 'stormTrail'
  | 'abyssalVortex'
  | 'stormOrb'
  | 'obsidianRing'
  | 'obsidianSpike'
  | 'eclipseBolt'
  | 'bloodWave'
  | 'bloodCrystal'
  | 'bloodBolt'
  | 'abyssRift'
  | 'venomCrystal'
  | 'shadowWeb'
  | 'ambushRing'
  | 'crimsonCrossWave'
  | 'cataclysmX'
  | 'safeZone';
export type YukiSkill = 'frostCrescent' | 'glacialSpire' | 'blizzardTempest';
export type RenSkill = 'blazingLunge' | 'flameWheel' | 'dragonsBreath';
export type ZekoSkill = 'voltDash' | 'stormbellSpin' | 'cracklingBarrage';
export type LumiSkill = 'spiritBloomBarrage' | 'spiritLattice' | 'faerieWard';
export type TheoSkill = 'spiritFistBarrage' | 'seismicCounter' | 'earthAegis';
export type VexaSkill = 'shadowBlink' | 'crescentSweep' | 'hallOfMirrors';
export type HanaSkill = 'blossomSnare' | 'starfallRibbon' | 'dreamstepBloom';
export type JoruxSkill = 'sigilSpread' | 'rubyLance' | 'crimsonSwap';
export type AstaSkill = 'herbTonicToss' | 'vineWard' | 'cloverBreeze';
export type GwynSkill = 'sovereignsAuthority' | 'shadowExchange' | 'paleDomain';
export type SkillId = YukiSkill | RenSkill | ZekoSkill | LumiSkill | TheoSkill | VexaSkill | HanaSkill | JoruxSkill | AstaSkill | GwynSkill;
export type YukiEffectKind = YukiSkill | 'glacialNova';
export type RenEffectKind = RenSkill | 'solarInferno';
export type ZekoEffectKind = ZekoSkill | 'tempestFangOverdrive' | 'chainSpark' | 'overload';
export type ZekoAtlasEffectKind = ZekoSkill | 'tempestFangOverdrive';
export type LumiEffectKind = LumiSkill | 'celestialSoulWeaver' | LumiArrowVfxKind;
/** Lumi's four skill sheets; each owns one 16-frame atlas. */
export type LumiAtlasEffectKind = LumiSkill | 'celestialSoulWeaver';
/**
 * Lumi's supplied Spirit Arrow sheet carries four windowed sequences (see
 * LUMI_ARROW_VFX_FRAMES): the muzzle cast, the looping shaft in flight, the
 * impact burst and the max-range dissolve.
 */
export type LumiArrowVfxKind = 'lumiArrowCast' | 'spiritArrow' | 'lumiArrowHit' | 'lumiArrowFade';
/** Effects with a supplied atlas; Zeko's chainSpark/overload stays procedural. */
export type TheoAtlasEffectKind = TheoSkill | 'golemAwakening';
/** Vexa's four supplied skill sheets; her bolts, hex mist, howl and pounce stay procedural. */
export type VexaAtlasEffectKind = VexaSkill | 'phantomEclipse';
export type HanaAtlasEffectKind = HanaSkill | 'thousandPetalEclipse';
export type AtlasSkillEffectKind = YukiEffectKind | RenEffectKind | ZekoAtlasEffectKind | LumiAtlasEffectKind | TheoAtlasEffectKind | VexaAtlasEffectKind | HanaAtlasEffectKind;
export type TheoEffectKind = TheoSkill | 'golemAwakening' | 'pebbleStone' | 'petShot' | 'petShotCast' | 'petShotHit' | 'spiritEcho';
/** Grimm's supplied pet-VFX sheet drives these four sequences (see GRIMM_VFX_FRAMES). */
export type GrimmVfxKind = 'grimmPounce' | 'grimmHexBurst' | 'eclipseHowl' | 'grimmEmpower';
/**
 * Pebble's supplied pet-VFX sheet drives these sequences (see PEBBLE_VFX_FRAMES);
 * `pebbleStone` is the tossed crystal already in the Theo effect union.
 */
export type PebbleVfxKind = 'pebbleStoneCast' | 'pebbleEarthMark' | 'pebbleResonance' | 'pebbleShield';
/**
 * Vexa's supplied Crescent Hex Bolt sheet: cast flash, the travelling bolt
 * itself (`hexBolt`), its impact and its max-range fade.
 */
export type VexaBoltVfxKind = 'hexBoltCast' | 'hexBolt' | 'hexBoltHit' | 'hexBoltFade';
/** Procedural Vexa effect: the decoy's hex mist. */
export type VexaEffectKind = VexaAtlasEffectKind | 'hexMist' | GrimmVfxKind | VexaBoltVfxKind;
export type HanaBoltVfxKind = 'petalBoltCast' | 'petalBolt' | 'petalBoltHit' | 'petalBoltFade';
export type HanaEffectKind = HanaAtlasEffectKind | HanaBoltVfxKind;
export type JoruxEffectKind =
  | JoruxSkill
  | 'scarletStarfall'
  | 'joruxBasicHit'
  | 'joruxSigilProjectile'
  | 'joruxSigilVolley'
  | 'joruxSigilErupt'
  | 'joruxLanceCharge'
  | 'joruxLanceBolt'
  | 'joruxLanceBeam'
  | 'joruxLanceShatter'
  | 'joruxSwapPortal'
  | 'joruxSwapStreak'
  | 'joruxSwapShockwave'
  | 'joruxSwapDouble'
  | 'joruxStarfallPortal'
  | 'joruxStarfallMeteor'
  | 'joruxStarfallBigMeteor'
  | 'joruxStarfallCrater'
  | 'joruxDragonOrb'
  | 'joruxDragonHead'
  | 'joruxFlamePillar';
export type AstaEffectKind = AstaSkill | 'sanctuaryBloom' | 'vitalBolt';
export type GwynEffectKind = GwynSkill | 'legionOfAsh' | 'phantomReapWave';
export type SkillEffectKind = AtlasSkillEffectKind | ZekoEffectKind | LumiEffectKind | TheoEffectKind | VexaEffectKind | PebbleVfxKind | HanaEffectKind | JoruxEffectKind | AstaEffectKind | GwynEffectKind;
export type AttackKind = 'light' | 'heavy' | 'ultimate' | SkillId;

export type DojoHeroDifficulty = 'easy' | 'normal' | 'hard';

export interface CharacterConfig {
  id: CharacterId;
  name: string;
  className: string;
  /** Canonical age in years (long-lived species like Lumi/Hana the elves run far past their youthful looks). */
  age: number;
  asset: string;
  cellSize: number;
  atlasSize: number;
  hp: number;
  speed: number;
  damage: number;
  range: number;
  color: string;
  secondary: string;
  ultimate: string;
  description: string;
  skillDescription: string;
  /** Companion pet id (Theo ships with Pebble); other heroes leave this null until the universal pet system. */
  petId?: string | null;
  /**
   * Visual-only scale for the hero's in-battle body sprite, anchored at the
   * feet (default 1 = the shipped atlas size). It never touches the atlas
   * files, the hurtbox, the melee reach, or any VFX/pet scale — those stay on
   * gameplay constants, so PvP fairness is unaffected.
   */
  renderScale?: number;
}

export interface SkillDefinition {
  name: string;
  /** Player-facing one-liner shown in the hero-select dossier (text only). */
  description: string;
  key: string;
  cooldown: number;
  castDuration: number;
  hitAt: number;
  damage: number;
}

export interface AtlasDefinition {
  asset: string;
  file: string;
  width: number;
  height: number;
  columns: number;
  rows: number;
  cellSize: number;
  rowMap: { idle: number; run: number; attack: number; special: number };
  /**
   * Optional alternate body sheet for a second encounter phase (e.g. Kurokage's
   * Awakened Form). When present, the renderer swaps to this sheet whenever the
   * boss is in its late phase. Shares the same frame contract (rows/columns) as
   * the base sheet — only the artwork and asset key differ.
   */
  phase3?: { asset: string; file: string };
}

/** Optional second sheet carrying *states* rather than locomotion: the base
 *  hero atlas is a strict idle/run/attack/special contract, so reaction poses
 *  (hurt, low HP, death) live in their own 4×4 grid with their own row map.
 *  Absent for heroes that have not been drawn yet — every render path falls
 *  back to the base sheet. */
export interface StateAtlasDefinition {
  asset: string;
  file: string;
  width: number;
  height: number;
  columns: number;
  rows: number;
  cellSize: number;
  rowMap: { air: number; knock: number; lowHp: number; death: number };
}

export interface BackgroundDefinition {
  asset: string;
  file: string;
  width: number;
  height: number;
}

export interface StageDefinition {
  stage: number;
  name: string;
  backdrop: BackdropId;
  boss: BossId;
  /** True while a stage still uses the original art as a temporary fallback. */
  artFallback?: boolean;
  /** Stage loading screen copy (docs/STAGE_LOADING_SCREEN_PLAN.md). */
  subtitle?: string;
  bossTitle?: string;
  bossThreat?: string;
  accent?: string;
  tips?: string[];
}

export interface EffectAtlasDefinition {
  asset: string;
  file: string;
  width: number;
  height: number;
  columns: number;
  rows: number;
  cellSize: number;
}

export interface SkillEffect {
  /** Clone-cast effect (Dojo PvP prep): aimed at the player instead of demons. */
  hostile?: boolean;
  /** Enemy id of the hero clone that cast this hostile effect (anchor owner). */
  hostileOwnerId?: number;
  kind: SkillEffectKind;
  x: number;
  lane: number;
  facing: number;
  time: number;
  duration: number;
  delay: number;
  hit: boolean;
  pulse: number;
  hits: number[];
  /** Contact damage for travelling projectiles (Lumi's basic arrows). */
  damage?: number;
  knockback?: number;
  /** Travelling projectiles: detonation radius (Jorux orb). */
  radius?: number;
  /** Travelling projectiles: detonation damage (Jorux orb). */
  detonateDamage?: number;
  /** Enemy ids threaded when this projectile was loosed (snapshot for contact blooms). */
  threadedIds?: number[];
  /** Zeko: this effect already granted its once-per-effect momentum stack. */
  momentumGranted?: boolean;
}

export interface BossAttackState {
  kind: BossAttackKind;
  time: number;
  duration: number;
  windup: number;
  facing: number;
  targetX: number;
  targetLane: number;
  startX: number;
  startLane: number;
  hit: boolean;
  pulse: number;
  step: number;
  airHeight: number;
}

export interface BossHazard {
  kind: BossHazardKind;
  x: number;
  lane: number;
  time: number;
  delay: number;
  duration: number;
  radius: number;
  damage: number;
  hit: boolean;
  /** Optional direction/source for directional ground shocks. */
  facing?: number;
  sourceX?: number;
  /** Homing/travelling projectile velocity (Kitsune's soul wisps, Arachnid's cross waves). */
  vx?: number;
  vlane?: number;
  speed?: number;
  turn?: number;
  /** True once a persistent shadowWeb has already sprung Arachnid's ambush lunge. */
  snareTriggered?: boolean;
}

export interface AttackState {
  time: number;
  duration: number;
  hitAt: number;
  combo: number;
  hit: boolean;
  kind: AttackKind;
}

export interface PlayerState {
  x: number;
  lane: number;
  hp: number;
  maxHp: number;
  speed: number;
  facing: number;
  jump: number;
  jumpVy: number;
  moving: boolean;
  attack: AttackState | null;
  queued: boolean;
  /** Skill pressed mid-swing, buffered to fire when the current attack ends. */
  queuedSkill: SkillId | null;
  /** Ult pressed mid-swing at full energy, buffered likewise (top priority). */
  queuedUlt: boolean;
  /** Game-clock deadlines after which the buffered skill/ult go stale and drop. */
  queuedSkillExpiresAt: number;
  queuedUltExpiresAt: number;
  combo: number;
  lastAttack: number;
  energy: number;
  level: number;
  xp: number;
  nextXp: number;
  dash: number;
  dashCd: number;
  /** Post-dash speed boost seconds remaining (decays DASH_BOOST_DURATION -> 0). */
  dashBoost?: number;
  heavyCd: number;
  frostCrescentCd: number;
  glacialSpireCd: number;
  blizzardTempestCd: number;
  blazingLungeCd: number;
  flameWheelCd: number;
  dragonsBreathCd: number;
  voltDashCd: number;
  stormbellSpinCd: number;
  cracklingBarrageCd: number;
  spiritLatticeCd: number;
  spiritBloomBarrageCd: number;
  faerieWardCd: number;
  spiritFistBarrageCd: number;
  seismicCounterCd: number;
  earthAegisCd: number;
  shadowBlinkCd: number;
  crescentSweepCd: number;
  hallOfMirrorsCd: number;
  blossomSnareCd: number;
  starfallRibbonCd: number;
  dreamstepBloomCd: number;
  sigilSpreadCd?: number;
  rubyLanceCd?: number;
  crimsonSwapCd?: number;
  herbTonicTossCd?: number;
  vineWardCd?: number;
  cloverBreezeCd?: number;
  sovereignsAuthorityCd?: number;
  shadowExchangeCd?: number;
  paleDomainCd?: number;
  /** Asta's Four-Leaf Grace cast counter (triggers heal + speed mote every 4th cast). */
  astaCastCount?: number;
  hanaCastCount?: number;
  /** Asta's Vine Ward regenerating barrier timer (seconds remaining). */
  astaWardTimer?: number;
  /** Venom debuff timer from Venomous elite minions (ticks light non-lethal DoT). */
  poisonTimer?: number;
  poisonTick?: number;
  /** Weaken debuff timer from Hexed elite minions (-15% outgoing damage). */
  weakenTimer?: number;
  /** Gwyn's active Shadow Soldiers count (0..4, boosted to 5 during Vanguard). */
  gwynSoldiers?: number;
  /** Gwyn's Monarch's Ash passive stacks (attack speed & crit rate). */
  gwynAshStacks?: number;
  /** Gwyn's Domain of the Pale Monarch timer (seconds remaining). */
  gwynDomainTimer?: number;
  /** Gwyn's Legion of Ash Vanguard timer (seconds remaining). */
  gwynVanguardTimer?: number;
  /** Theo's Seismic Counter brace window (seconds remaining). */
  guardTimer: number;
  /** Theo's Earth-Spirit Aegis shield pool (absorbs damage before HP). */
  aegisShield: number;
  aegisTimer: number;
  /** Lumi's between-shots Spirit Arrow cooldown. */
  arrowCd: number;
  /** Lumi's Faerie Ward speed blessing (+15% movement while the dome holds). */
  wardTimer: number;
  /** Eclipse Howl (Grimm sync on S3): Vexa's crits bite harder while this runs. */
  critBonusTimer: number;
  /** Equipment passives: internal cooldown for crit-heal procs (Siphon Bell / Blood Moon). */
  critHealCd?: number;
  /** Equipment passive (Gale Edge): post-dash damage window, seconds remaining. */
  dashSurgeTimer?: number;
  /** Equipment passive (Mirage Weave): post-dash movement-speed window, seconds remaining. */
  mirageTimer?: number;
  /** Equipment passive (Aegis Gale): dash-shield internal cooldown, seconds remaining. */
  aegisRelicCd?: number;
  /** Equipment passives (Crimson Crescendo / Abyssal Heart): ultimate-damage window after a cast. */
  ultBonusTimer?: number;
  /** Phantom Eclipse: Grimm's +15% movement surge after Vexa's ultimate. */
  hexSpeedTimer: number;
  /** Arachnid's Shadow-Silk Snare: remaining slow duration (seconds). */
  webSnareTimer?: number;
  /** Dojo PvP prep: Hex stacks a Vexa clone has banked on the player (shown above the hero). */
  cloneHexStacks?: number;
  cloneHexTimer?: number;
  /** Dojo PvP prep v4: marks hero clones can leave on the player (Ren Ignite, Zeko Static, Lumi Threads, Theo Earth Mark, Zeko Overload stun). */
  cloneIgniteStacks?: number;
  cloneIgniteTimer?: number;
  cloneIgniteTickAcc?: number;
  cloneStaticStacks?: number;
  cloneStaticTimer?: number;
  cloneThreadStacks?: number;
  cloneThreadTimer?: number;
  cloneEarthMarkTimer?: number;
  cloneStunTimer?: number;
  /** Zeko's Spark Tempo: six consecutive-hit stacks, each with a short timeout. */
  momentum: number;
  momentumTimer: number;
  /** Seconds left on the spark-guard flash: a projectile was just burned out of
   *  the air, drawn as a ring so the block is visible in a busy fight. */
  guardFlash?: number;
  /** Jorux Dragon Ki stacks (0-5) and their refresh timer. */
  joruxKi?: number;
  joruxKiTimer?: number;
  /** Jorux Azure Overdrive: next skill is empowered (set at 5 stacks). */
  joruxEmpowered?: boolean;
  /** Jorux Dragon Barrier pool granted at Azure Overdrive (absorbs before HP). */
  joruxBarrier?: number;
  /** Yuki Hexagonal Ice Barrier pool (Blizzard Tempest; absorbs before HP). */
  frostBarrier?: number;
  /** Seconds until the frost barrier expires (4s from the Tempest cast). */
  frostBarrierTimer?: number;
  /** Blizzard Tempest damage-reduction window (-20% while > 0). */
  frostWardTimer?: number;
  /** Elapsed-time guard so one skill cast grants at most 1 Dragon Ki. */
  joruxKiSkillAt?: number;
  basicAttackCount: number;
  inv: number;
  laneCd: number;
  /** Cosmetic lane-swap hop: visual lane float (glides laneHopFrom -> lane),
   *  its start lane, and seconds left. `lane` itself switches instantly. */
  laneY?: number;
  laneHopFrom?: number;
  laneHop?: number;
  /** Boss-hit shove: seconds left on the impulse and its horizontal velocity. */
  knockTimer?: number;
  knockVx?: number;
  /** Time left on the hurt pose. Set only by real damage — never by i-frames. */
  hurtT?: number;
}

export interface EnemyStateData {
  id: number;
  kind: EnemyKind;
  /** The supplied boss variant; regular demons do not need a boss id. */
  bossId?: BossId;
  /** Dedicated boss-clan minion sheet (Sets 1–3) assigned at spawn. */
  minionId?: MinionId;
  /** Dojo PvP prep: this enemy is a summoned hero clone wearing this hero's sheet. */
  heroId?: CharacterId;
  /** Clone AI: landed basic count (drives real combo damage formulas). */
  heroCombo?: number;
  cloneSkillCd?: number;
  cloneDashTimer?: number;
  cloneDashHitDone?: boolean;
  cloneStrikeTimer?: number;
  cloneStrikeAcc?: number;
  /** PvP v3: per-skill cooldowns for the clone's full kit (skill id -> seconds left). */
  cloneSkillCds?: Partial<Record<SkillId, number>>;
  /** PvP v3: seconds until the clone can cast its ultimate. */
  cloneUltCd?: number;
  /** PvP v3: Theo clone's Earth-Spirit Aegis shield pool (absorbs player damage). */
  cloneShield?: number;
  cloneShieldTimer?: number;
  /** PvP v3: Theo clone's Seismic Counter brace window (next hit is negated + answered). */
  cloneGuardTimer?: number;
  /** PvP v3: Vexa clone's Hex stacks banked on the player (spent by Phantom Eclipse). */
  cloneHexStacks?: number;
  cloneHexTimer?: number;
  /** Behaviour tiers: rolling snapshots of the player this clone perceives (age in seconds). */
  cloneReactHistory?: { x: number; lane: number; facing: number; age: number }[];
  clonePrevAttacking?: boolean;
  cloneSwingStartHp?: number;
  cloneWhiffTimer?: number;
  bossPhase?: 1 | 2;
  /** Kurokage: 1–2 Sealed Form, 3 Awakened Form. */
  kurokagePhase?: 1 | 2 | 3;
  /** Kurokage S5 Sovereign's Decree: counter barrier is active (reflects projectiles in Phase 3). */
  decreeActive?: boolean;
  decreeTimer?: number;
  /** Kurokage S7 Calamity Convergence: exhausted kneel punish window. */
  exhaustTimer?: number;
  bossTransition?: number;
  /** Kurokage Calamity Echo: this enemy is a minified boss summoned by Kurokage. */
  calamityEcho?: boolean;
  /** Which mini-boss this echo represents (maps to a boss atlas + elemental color). */
  miniBossId?: MiniBossId;
  /** Elemental color for the echo's aura/outline. */
  echoColor?: string;
  /** Kurokage: set of Calamity Echo summon waves already fired (persisted). */
  kurokageWaveFlags?: Set<'waveA' | 'waveB' | 'waveC'>;
  /** Kurokage P3: ambient blink-step cooldown timer. */
  blinkStepCd?: number;
  bossAttackIndex?: number;
  bossUltimateUsed?: boolean;
  /** Asura weapon stance (Boss 2); other bosses leave this unset. */
  bossStance?: 'vanguard' | 'siege';
  /** Dragon-Oni's previous attack kind, for anti-repeat selection. */
  bossLastKind?: BossAttackKind;
  bossAttack?: BossAttackState;
  /** Per-enemy render-size multiplier (Abyss Mode minified boss waves shrink their lord). */
  renderScale?: number;
  /** Optional enhanced-mode elite affix (stats + debuff aura, zero new sheets needed). */
  eliteAffix?: 'frenzied' | 'bulwark' | 'volley' | 'venomous' | 'hexed' | 'siphoner';
  x: number;
  lane: number;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  xp: number;
  score: number;
  color: string;
  state: EnemyState;
  timer: number;
  attackCd: number;
  flash: number;
  slow: number;
  /** Multiplier applied while `slow` burns (default 0.42; Lumi's lotus fan uses 0.75). */
  slowFactor?: number;
  freeze: number;
  burn: number;
  burnTick: number;
  igniteStacks: number;
  /** Zeko's Static debuff and Overload stun are optional on older saved/test states. */
  staticStacks?: number;
  staticTimer?: number;
  /** Lumi's Spirit Thread: remaining seconds while the enemy is threaded (0/absent = none). */
  threadTimer?: number;
  /** Spirit Thread stacks (1-4); each one slows 5% and primes S2/S4 detonations. */
  threadStacks?: number;
  /** Yuki's Chilled stacks (0-5); each slows move/attack speed by 8%. At 5 the demon freezes. */
  chillStacks?: number;
  /** Seconds until Chilled stacks expire (refreshed to 6s on every application). */
  chillTimer?: number;
  /** Glacial Spire launch: seconds of airtime left on the pop-up (visual arc). */
  launchT?: number;
  launchDur?: number;
  /** Pebble's Earth Mark: Theo's next hit on this enemy deals bonus damage, then consumes it. */
  earthMark?: number;
  /** Vexa's Hex: remaining seconds while the enemy is hexed (takes bonus damage; Grimm/Eclipse feed on it). */
  hexTimer?: number;
  /** Hex stacks (1-3): every application adds one, Phantom Eclipse spends them for bonus damage. */
  hexStacks?: number;
  /** Hex blind (S1 decoy burst): remaining seconds in which this demon's strikes can miss. */
  blindTimer?: number;
  stun?: number;
  dead: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  color: string;
  size: number;
}

export type FloatTextTier = 'normal' | 'elemental' | 'crit' | 'ultimate';

export interface FloatText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife?: number;
  tier?: FloatTextTier;
  vx?: number;
  vy?: number;
  jitter?: number;
}


/**
 * One lord's fight, recorded from the moment he walked in to the moment he fell
 * (or the moment the hunter did).
 *
 * The summary rows answer "how much did this run do"; these answer "how did each
 * lord go", which is the question a boss rush actually raises — a level 6 hunter
 * taking 25 seconds off a 3200 HP sovereign reads as a completely different run
 * than one who needed four minutes, and neither number exists anywhere else.
 */
export interface BossFightRecord {
  /** Spawn id of the lord, so live damage can be attributed while he stands. */
  enemyId: number;
  bossId: BossId;
  /** Display name from `BOSS_NAMES` at the time of the fight. */
  name: string;
  /** Chapter / wave he was fought in (Story chapter, Survival wave, Abyss wave). */
  stage: number;
  /** His full health after wave + difficulty scaling (refreshed from the enemy). */
  maxHp: number;
  /** Damage actually removed from him — overkill on the killing blow is not counted. */
  damageDealt: number;
  /** Run clock (seconds of `stats.clearTime`) when he entered. */
  startedAt: number;
  /** Seconds from his entry to his defeat, or to the hunter's fall. */
  seconds: number;
  /** Highest phase he reached before he went down. */
  phaseReached: number;
  /** How many phases his kit defines (2 for the six lords, 3 for Kurokage). */
  totalPhases: number;
  /** The hunter's level when the fight ended — the "Lv. 6 versus Kurokage" number. */
  playerLevel: number;
  /** True when he was put down; false when he was still standing at the end. */
  slain: boolean;
}

/** Per-run combat statistics accumulated for the Victory / Game Over report. */
export interface RunStats {
  /** Wall-clock seconds spent in this stage (current chapter/wave only). */
  clearTime: number;
  /** Total damage the player dealt to demons (full hit values, incl. overkill). */
  damageDealt: number;
  /** Total damage the player actually took (blocked hits never reach here). */
  damageTaken: number;
  /** Highest number of hits landed within one 2.2s combo window. */
  maxCombo: number;
  /** Ranged shots Zeko's Crackling Barrage arcs burned out of the air. */
  barrageParries: number;
  /** Regular demon kills this stage (bosses excluded). */
  demonsSlain: number;
  /** Boss kills this stage. */
  bossesSlain: number;
  /** Hero skills successfully cast this stage. */
  skillsCast: number;
  /** Ultimate casts this stage. */
  ultimatesCast: number;
  /** Cumulative Shadow Art energy earned this stage (casting never reduces it). */
  shadowArtCharge: number;
  /** Experience gained from kills this stage (level-ups do not reduce it). */
  expGained: number;
  /** Player level when this stage began (for the level-up report). */
  levelAtStart: number;
  /** Live combo-chain counters (internal tracking for maxCombo; not displayed). */
  comboChain: number;
  comboTimer: number;
  /** Every lord fought this run, in entry order (hero clones and echoes excluded). */
  bossLog: BossFightRecord[];
}

export interface BossIntroState {
  bossId: BossId;
  title: string;
  threat: string;
  label: string;
  x: number;
  lane: number;
  size: number;
  timer: number;
  duration: number;
  phase: 'omen' | 'arrive' | 'fight';
  arriveTriggered: boolean;
  fightTriggered: boolean;
}

export interface BossDeathState {
  bossId: BossId;
  name: string;
  x: number;
  lane: number;
  facing: 1 | -1;
  size: number;
  timer: number;
  duration: number;
  phase: 'impact' | 'fall' | 'dissolve';
  fallTriggered: boolean;
  shatterTriggered: boolean;
}

export type EnemyProjectileStyle = 'talisman' | 'orb' | 'bolt' | 'wisp' | 'venom' | 'crescent' | 'magatama' | 'counterLance';

export interface EnemyProjectile {
  id: number;
  x: number;
  lane: number;
  vx: number;
  damage: number;
  radius: number;
  color: string;
  coreColor: string;
  style: EnemyProjectileStyle;
  life: number;
  maxLife: number;
  minionId: MinionId;
}

/** Finished duel performance snapshot for the YOU WIN / YOU LOSE overlay:
 *  fight length (FIGHT! to the deciding blow) and HP actually exchanged. */
export interface DojoDuelStats {
  timeSec: number;
  dealt: number;
  taken: number;
}

/** A Kurokage Phase-3 blink-step afterimage, drawn behind him while it fades. */
export interface BlinkGhost {
  x: number;
  lane: number;
  facing: number;
  life: number;
  maxLife: number;
}

export type CloverMotePhase = 'spawn' | 'idle' | 'magnet' | 'burst' | 'expire';

export interface HexBurstState {
  id: number;
  x: number;
  lane: number;
  stacks: number;
  time: number;
}

export interface SpiritFlowerBurstState {
  id: number;
  x: number;
  lane: number;
  stacks: number;
  time: number;
}

export interface CloverMoteState {
  id: number;
  x: number;
  lane: number;
  facing: 1 | -1;
  phase: CloverMotePhase;
  phaseTime: number;
  life: number;
  targetIsAlly: boolean;
}

export interface HanaPetalState {
  id: number;
  x: number;
  lane: number;
  phase: 'spawn' | 'drift' | 'lock' | 'pop';
  phaseTime: number;
  life: number;
  popKind?: 'shield' | 'sting';
}

export interface ShadowSoldierState {
  id: number;
  x: number;
  lane: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  phase: 'spawn' | 'chase' | 'attack' | 'death';
  phaseTime: number;
  life: number;
  hit1Done: boolean;
  hit2Done: boolean;
  deathBurstDone: boolean;
}

export interface GameState {
  char: CharacterId;
  mode: GameMode;
  elapsed: number;
  kills: number;
  score: number;
  /** Stats for the current stage only; reset on every chapter/wave advance. */
  stats: RunStats;
  chapter: number;
  wave: number;
  /** Where this run started: a wave in Survival, a lord index in Boss Rush. */
  entryStage: number;
  enemies: EnemyStateData[];
  effects: SkillEffect[];
  /** Vexa's mirage decoys (dash/blink/mirror clones that taunt and detonate). */
  decoys: DecoyState[];
  nextDecoyId: number;
  /** Jorux's primed ground sigil traps (max 4 active). */
  joruxSigils?: Array<{
    id: number;
    x: number;
    lane: number;
    life: number;
    maxLife: number;
    radius: number;
    armed: boolean;
    facing: number;
  }>;
  nextJoruxSigilId?: number;
  /** Pending staggered synergy bursts (e.g. Crimson Swap Tick 2 after Sigil detonation). */
  joruxPendingTicks?: Array<{
    delay: number;
    x: number;
    lane: number;
    damage: number;
    radius: number;
    knockback: number;
    label?: string;
    enemyId?: number;
  }>;
  /** Sky Dragon Descent sequence snapshot (cast-relative phases 1-4). */
  joruxUltSeq?: {
    startX: number;
    targetX: number;
    dir: number;
    lane: number;
    pulled: boolean;
  } | null;
  /** Pending Scarlet Starfall meteor barrage ticks. */
  joruxStarfall?: {
    elapsed: number;
    duration: number;
    diveDropped: boolean;
    finisherDropped: boolean;
    facing: number;
    centerX: number;
    centerLane?: number;
    empowered?: boolean;
    damageMult?: number;
  } | null;
  /** True when at least one living enemy stands inside a primed Jorux sigil and S3 is ready. */
  joruxSynergyArmed?: boolean;
  bossHazards: BossHazard[];
  /** Kurokage Phase-3 blink-step afterimages (optional on older/test states). */
  blinkGhosts?: BlinkGhost[];
  /** Monotonic counter bumped on every Kurokage blink-step (runtime plays the micro SFX). */
  kurokageBlinkSeq?: number;
  particles: Particle[];
  /** Visual-only particle spawn scale set by the runtime under emergency
   *  degrade (level ≥4 mobile). Undefined = 1 (full). burst() honours it;
   *  gameplay is unaffected — particles are pure decoration. */
  fxParticleScale?: number;
  texts: FloatText[];
  spawnIn: number;
  nextEnemyId: number;
  bossSpawned: boolean;
  bossDefeated: boolean;
  /** Active boss intro staging sequence; null outside the 3.1s boss reveal. */
  bossIntro?: BossIntroState | null;
  /** Active boss death cinematic state; null outside the defeat sequence. */
  bossDeath?: BossDeathState | null;
  /** Active difficulty scaling & pre-boss wave count. */
  difficulty?: DifficultyId;
  /** 0-based index of the current pre-boss wave inside the stage. */
  stageWaveIndex?: number;
  /** Number of regular demons spawned so far in the current pre-boss wave. */
  stageWaveSpawned?: number;
  /** Number of regular demons killed so far in the current pre-boss wave. */
  stageWaveKilled?: number;
  /** Brief breather timer after hard-clearing a wave before starting the next. */
  waveClearHold?: number;
  /** Increments each time a new wave begins (triggers audio chime in runtime). */
  waveBannerSeq?: number;
  /** Increments whenever a demon freezes solid from Chilled stacks (freeze SFX pulse for the runtime). */
  frostFreezeSeq?: number;
  /** Increments whenever Yuki shatters a frozen demon (shatter SFX pulse for the runtime). */
  frostShatterSeq?: number;
  /** Visual-only: recent Ice Shatter bursts, newest last (capped), for the Frostbite mark sheet. */
  frostShatterBursts?: FrostShatterBurst[];
  /** Visual-only Ignite detonations for Ren's mark sheet (REN_IGNITE_MARK_ATLAS). */
  ignitePopBursts?: IgnitePopBurst[];
  /** Enables hard-clear wave gating (active in live runs). */
  hardWaveMode?: boolean;
  shake: number;
  hitStop: number;
  /** Horizontal side-scrolling camera offset in world units (`0` centers the [0, GAME_WIDTH] boss arena). */
  cameraX?: number;
  /** Visible world width in units (960 at 16:9, wider on ultrawide/tall
   *  screens); written by the runtime every frame. Absent = GAME_WIDTH. */
  viewWidth?: number;
  banner: string;
  bannerSub: string;
  bannerTime: number;
  over: boolean;
  paused: boolean;
  victory: boolean;
  /** True once the current stage's boss has fallen; the sim freezes until advanceStage(). */
  stageCleared: boolean;
  player: PlayerState;
  /** Theo's companion pet entity (Pebble); null for every other hero. */
  pet: PetState | null;
  /** Optional offline AI companion hero fighting alongside the player in Story mode. */
  ally?: AllyHeroState | null;
  /** Gwyn's active autonomous Shadow Soldier minions (gwyn-passive-atlas.webp). */
  shadowSoldiers?: ShadowSoldierState[];
  /** Hana's drifting Blossom Ward petals (hana-passive-atlas.webp). */
  hanaPetals?: HanaPetalState[];
  /** Asta's Four-Leaf Grace floating Clover Motes (asta-passive-atlas.webp). */
  cloverMotes?: CloverMoteState[];
  /** Lumi's Spirit Flower harvest burst VFX (lumi-passive-atlas.webp F09–F16). */
  spiritFlowerBursts?: SpiritFlowerBurstState[];
  /** Vexa's Eclipse Hex detonation burst VFX (vexa-passive-atlas.webp F09–F16). */
  hexBursts?: HexBurstState[];
  /** Additive attack & defeat VFX bursts for boss-clan minions. */
  minionVfxBursts?: MinionVfxBurst[];
  /** Travelling dodgeable projectiles fired by ranged caster minions. */
  enemyProjectiles?: EnemyProjectile[];
  /** Spirit Lantern objective state used in Lantern Defense mode. */
  lanternHp?: number;
  lanternMaxHp?: number;
  lanternFlash?: number;
  /** Optional manual stat-point allocation active for this run (from SaveData). */
  statAllocation?: HeroStatAllocation;
  /** Optional 3-stage Episode part (1 = Approach, 2 = Stronghold, 3 = Boss Finale). Undefined/3 keeps full boss flow. */
  episodePart?: EpisodePart;
  /** Active special equipment passive IDs equipped for this run. */
  equipSpecials?: string[];
  /** Internal flags/cooldowns for special gear passives. */
  secondDawnUsed?: boolean;
  siphonBellCd?: number;
  aegisGaleCd?: number;
  /** Remaining seconds of the cinematic ultimate flash/vignette/letterbox overlay. */
  ultCinemaTimer?: number;
  /** Total duration used to ease the ultimate overlay fade curve cleanly. */
  ultCinemaDuration?: number;
  /** Hero accent hex color driving the ultimate flash tint. */
  ultCinemaColor?: string;
  /** Training Dojo sandbox toggles. */
  dojoInfiniteEnergy?: boolean;
  dojoFastCooldowns?: boolean;
  dojoBossIndex?: number;
  dojoHeroIndex?: number;
  /** Dojo PvP prep: sparring-clone difficulty (Easy/Normal/Hard tuning). */
  dojoHeroDifficulty?: DojoHeroDifficulty;
  /** Dojo hero-duel intro pan: seconds left across both camera legs
   *  (player → enemy → player) before the count-in proper starts. */
  dojoIntro?: number;
  /** Dojo hero-duel count-in: seconds left while both fighters stay frozen
   *  (ROUND 1 → 3 → 2 → 1) after a hero opponent is summoned. */
  dojoCountdown?: number;
  /** Brief FIGHT! flash (seconds left) after the count-in releases play. */
  dojoFightFlash?: number;
  /** Dojo hero duel decided: 'win' when the clone falls, 'lose' when the
   *  player falls to a live clone. While set, the fight is frozen. */
  dojoDuelResult?: 'win' | 'lose';
  /** Duel performance tracking, armed at summon: elapsed clock at FIGHT!,
   *  HP dealt to / taken from the clone, and the finalized snapshot shown
   *  on the result overlay. */
  dojoDuelStart?: number;
  dojoDuelDealt?: number;
  dojoDuelTaken?: number;
  dojoDuelStats?: DojoDuelStats;
  /** Shadow Arena (Phase 1 PvP) state. */
  arenaRival?: import('./arena').ArenaRivalProfile;
  arenaRuleset?: import('./arena').ArenaRuleset;
  arenaComboHits?: number;
  arenaComboTimer?: number;
  arenaEnemyComboHits?: number;
  arenaEnemyComboTimer?: number;
  arenaTimeLeft?: number;
  /** Additive bonuses computed from the hero's unlocked Skill Tree + active Keystone. */
  skillTreeBonuses?: import('./skillTree').SkillTreeBonuses;
  /** Additive stat bonuses computed from the hero's equipped Armory gear. */
  equipBonuses?: import('./equipment').EquipStatBonuses;
  /** Gear banked from mid-run monster drops this run (kept even on defeat;
   *  merged into the Armory inventory when the run ends). */
  gearDrops?: import('./equipment').EquipTemplate[];
  /** Active physical Sakura Mon coin drops bouncing/magnetizing in world space. */
  coinDrops: CoinDrop[];
  /** Total coins collected & banked live during this run (excl. completion bonus). */
  runCoins: number;
  /** Monotonic counter incremented on every coin pickup to drive audio chimes. */
  coinPickupSeq: number;
  /** Current rapid-pickup combo step (0..8) for pentatonic pitch escalation. */
  coinPickupCombo: number;
  /** Stereo pan (-0.7..0.7) of the most recent coin pickup. */
  coinLastPickupPan: number;
  /** Tier of the most recent coin pickup for pitch/timbre nuance. */
  coinLastPickupTier: CoinDropTier;
  /** Seconds since the last coin pickup (resets combo after 0.65s). */
  coinPickupTimer: number;
  /** Next unique ID for spawned CoinDrop entities. */
  nextCoinDropId: number;
  /** Highest persistent Hero Level across the player's 8-hero roster (drives +100% alt XP catch-up). */
  maxRosterLevel?: number;
  /** Transient cute celebratory level-up VFX anchored to the player. */
  levelUpFx?: LevelUpFxState | null;
}

export interface LevelUpFxState {
  level: number;
  timer: number;
  duration: number;
  isMax: boolean;
}

export type CoinDropTier = 'sm' | 'md' | 'lg' | 'boss';

export interface CoinDrop {
  id: number;
  x: number;
  lane: number;
  /** Height above ground plane (px). */
  z: number;
  vx: number;
  vLane: number;
  vz: number;
  /** Exact integer coins granted when collected. */
  value: number;
  tier: CoinDropTier;
  /** Base rendered square size (px). */
  sizePx: number;
  state: 'spawn' | 'idle' | 'magnet' | 'collect';
  age: number;
  /** Seconds before auto-magnet pull can engage. */
  linger: number;
  bounces: number;
  /** Phase offset so adjacent idle coins do not spin in lockstep. */
  spinOffset: number;
  /** Stagger delay before the coin pops out (used for boss fountains). */
  spawnDelay: number;
  /** Progress (0..1) through Row 4 Collect VFX animation. */
  collectT: number;
}

export interface DecoyState {
  id: number;
  x: number;
  lane: number;
  facing: number;
  /** Seconds until the decoy detonates on its own. */
  timer: number;
  maxTimer: number;
  /** Detonation damage (already empowered-scaled when Grimm's sync empowered it). */
  damage: number;
  radius: number;
  slowDuration: number;
  empowered: boolean;
  /** Shadow Blink's decoy bursts into blinding hex mist; the others only Hex. */
  blinds: boolean;
  /** Clone-cast decoy (Dojo PvP prep): detonates onto the player, not demons. */
  hostile?: boolean;
  hostileOwnerId?: number;
}

export type PetStateKind = 'idle' | 'follow' | 'assist' | 'sync';

/** Lightweight companion entity managed inside GameState (Theo's Pebble). */
export interface PetState {
  id: string;
  /** Bond Rank (1..5) scaling passive, assist, and sync potency. */
  rank?: number;
  x: number;
  lane: number;
  state: PetStateKind;
  /** Seconds until Pebble's next assist pebble-toss. */
  assistCd: number;
  /** Seconds left in the assist toss pose. */
  assistTimer: number;
  /** Seconds left in the sync glow (S3 / ultimate resonance). */
  syncTimer: number;
  /** Earth-Spirit Resonance internal cooldown (seconds remaining). */
  syncCd: number;
  /** Seconds until the pet sheds its next ambient quirk-mote puff. */
  quirkTimer: number;
}

export type AllyAiState = 'follow' | 'engage' | 'peel' | 'evade' | 'downed';

/** Offline AI-controlled hero companion fighting alongside the player in Story mode. */
export interface AllyHeroState {
  char: CharacterId;
  x: number;
  lane: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  inv: number;
  level: number;
  atkMult: number;
  moving: boolean;
  aiState: AllyAiState;
  stance: 'balanced' | 'protect';
  autoAssist: boolean;
  attackCd: number;
  assistCd: number;
  assistMaxCd: number;
  reviveTimer: number;
  combo: number;
  attack: { time: number; duration: number; kind: 'light' | 'assist' } | null;
  stuckTimer: number;
  hurtTimer: number;
  barkCooldown: number;
  assistsCast: number;
  hits?: number;
}

export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
}

export interface HudSnapshot {
  char: CharacterId;
  mode: GameMode;
  stage: number;
  ally?: {
    char: CharacterId;
    hp: number;
    maxHp: number;
    assistCd: number;
    assistMaxCd: number;
    reviveTimer: number;
    downed: boolean;
    stance?: 'balanced' | 'protect';
    autoAssist?: boolean;
  } | null;
  episodePart?: EpisodePart;
  /** Active special equipment passive IDs equipped for this run. */
  equipSpecials?: string[];
  /** Internal flags/cooldowns for special gear passives. */
  secondDawnUsed?: boolean;
  siphonBellCd?: number;
  aegisGaleCd?: number;
  hp: number;
  maxHp: number;
  level: number;
  xp: number;
  nextXp: number;
  energy: number;
  stageCleared: boolean;
  ultimateName: string;
  momentum: number;
  skillCooldowns: Record<SkillId, number>;
  kills: number;
  goal: number;
  /** Kills required by this stage incl. its boss (>= 1). Scales results bars/rank. */
  stageGoal: number;
  score: number;
  /** Coins collected live from Sakura Mon drops this run. */
  runCoins: number;
  elapsed: number;
  difficulty?: DifficultyId;
  waveIndex?: number;
  totalWaves?: number;
  waveKills?: number;
  waveGoal?: number;
  bossSpawned?: boolean;
  /** Dojo duel outcome for the YOU WIN / YOU LOSE overlay (BattleScreen). */
  dojoDuelResult?: 'win' | 'lose';
  /** True while a duel intro pan / count-in freezes the fight (BattleScreen
   *  collapses the Dojo card on its rising edge so the pan stays clear). */
  dojoCountdownActive?: boolean;
  /** Finished duel performance stats for the result overlay. */
  dojoDuelStats?: DojoDuelStats;
}

export interface RunResult {
  score: number;
  kills: number;
  level: number;
  xp?: number;
  stage: number;
  /** The wave / lord this run began at. 1 means it qualifies for records. */
  entryStage: number;
  victory: boolean;
  mode: GameMode;
  /** Per-stage combat statistics for the results report. */
  stats: RunStats;
  /** Gear collected from monster drops during the run (banked on run end). */
  gearDrops?: import('./equipment').EquipTemplate[];
  /** Coins collected live from Sakura Mon drops during the run. */
  runCoins?: number;
  ally?: {
    char: CharacterId;
    hp: number;
    maxHp: number;
    assistCd: number;
    assistMaxCd: number;
    reviveTimer: number;
    downed: boolean;
    stance?: 'balanced' | 'protect';
    autoAssist?: boolean;
  } | null;
}

import type { AudioSettings } from './audioSettings';
import type { GraphicsSettings } from './graphicsSettings';
import type { TouchLayoutConfig, TouchLayoutProfile, TouchOverlayMode } from './controls';
import type { ChapterStarsMap, DifficultyId } from './difficulty';
import type { Keybindings } from './keybindings';

/**
 * One finished run, kept for analysis rather than display.
 *
 * `entry` is what makes it useful: an entry run ("started at wave 5") is not a
 * record, but it is the only direct evidence for whether wave difficulty comes
 * from the demons or from attrition, so it is logged with the wave it began at.
 */
export interface RunLogEntry {
  mode: GameMode;
  entry: number;
  stage: number;
  score: number;
  seconds: number;
  at: number;
}

export interface SaveData {
  version: number;
  best: number;
  survivalBestScore: number;
  survivalBestWave: number;
  /** Fastest total Boss Rush clear time in seconds (0 = not cleared yet). */
  bossRushBestTime?: number;
  /** Highest wave reached in Lantern Defense mode. */
  lanternBestWave?: number;
  /** Every finished run, newest last, capped at RUN_LOG_LIMIT. */
  runLog?: RunLogEntry[];
  /** Fastest full Abyss Mode clear time in seconds (0 = not cleared yet). */
  abyssBestTime?: number;
  char: CharacterId;
  mode: GameMode;
  muted: boolean;
  audio: AudioSettings;
  graphics: GraphicsSettings;
  keybindings: Keybindings;
  touchOverlay: TouchOverlayMode;
  showTouchKeyHints: boolean;
  touchLayout: TouchLayoutConfig;
  /** Named touch-layout profiles (the active one mirrors into `touchLayout`). */
  touchLayoutProfiles: TouchLayoutProfile[];
  activeTouchLayoutId: string;
  /** Per-hero profile assignment: hero id -> profile id. */
  touchLayoutByHero: Record<string, string>;
  difficulty: DifficultyId;
  chapterStars: ChapterStarsMap;
  /** Per-episode stage stars (`"1-1": 3`, `"1-2": 2`, etc.). */
  episodeStars?: EpisodeStarsMap;
  /** Missions, Daily Hunts, Demon Essence, Medals, and Titles. */
  missions?: MissionsState;
  /** Heroes whose update showcase has been viewed (badges clear on view). */
  seenHeroUpdates: CharacterId[];
  /** Persistent Hero Level (1..25) per hero. */
  heroLevels?: Partial<Record<CharacterId, number>>;
  /** Persistent XP progress toward next Hero Level per hero. */
  heroXp?: Partial<Record<CharacterId, number>>;
  /** Per-hero manual stat-point allocations (Vitality, Might, Agility, Precision, Spirit). */
  heroAllocations?: HeroAllocationsMap;
  /** Automatically enter fullscreen on the first user gesture when opening the game (default true). */
  autoFullscreen?: boolean;
  /** Owned, ranked, and hero-equipped companion pets. */
  pets?: PetSaveState;
  /** Shared 4-slot Armory inventory & per-hero equipped gear. */
  equipment?: EquipmentSaveState;
  /** Shadow Arena PvP ladder, trophies, Arena Marks, and ruleset. */
  arena?: import('./arena').ArenaSaveState;
  /** Per-hero 3x3 Mastery Skill Tree unlocks & active Keystone. */
  skillTrees?: import('./skillTree').SkillTreeSaveState;
  /** In-game Coins (liquid currency for the rotating Shop). */
  coins?: number;
  /** Daily rotating Market, weekly Arena Exchange caps, Keystone Seals & Shop titles. */
  shop?: import('./shop').ShopSaveState;
  /** Account-wide equipped cosmetic title id or label. */
  equippedTitle?: string | null;
  /** Account-wide equipped showcase Shrine Medal asset path. */
  equippedMedal?: string | null;
  /** Chosen offline AI companion hero for Story mode (null = solo). */
  storySupportChar?: CharacterId | null;
  /** Companion auto-assist preference (default true — allies help each other). */
  storySupportAutoAssist?: boolean;
  /** Companion stance preference (default balanced). */
  storySupportStance?: 'balanced' | 'protect';
}
