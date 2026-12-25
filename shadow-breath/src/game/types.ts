export type CharacterId = 'yuki' | 'ren' | 'zeko' | 'lumi';
export type GameMode = 'story' | 'survival';
export type EnemyKind = 'demon' | 'fast' | 'armored' | 'winged' | 'reaper' | 'inferno' | 'boss';
export type DemonAsset = 'forestDemon' | 'crimsonElite' | 'overlord' | 'purpleWinged' | 'tealReaper' | 'fireArmored';
export type BossId = 'samurai' | 'inferno' | 'overlord';
export type BackdropId = 'forest' | 'shrine' | 'infernoFortress';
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
export type BossAttackKind = SamuraiBossAttackKind | AsuraBossAttackKind;
export type BossHazardKind =
  | 'groundShockwave'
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
  | 'safeZone';
export type YukiSkill = 'frostCrescent' | 'glacialSpire' | 'blizzardTempest';
export type RenSkill = 'blazingLunge' | 'flameWheel' | 'dragonsBreath';
export type ZekoSkill = 'voltDash' | 'stormbellSpin' | 'cracklingBarrage';
export type LumiSkill = 'astralPierce' | 'spiritBloomBarrage' | 'faerieWard';
export type SkillId = YukiSkill | RenSkill | ZekoSkill | LumiSkill;
export type YukiEffectKind = YukiSkill | 'glacialNova';
export type RenEffectKind = RenSkill | 'solarInferno';
export type ZekoEffectKind = ZekoSkill | 'tempestFangOverdrive' | 'chainSpark' | 'overload';
export type ZekoAtlasEffectKind = ZekoSkill | 'tempestFangOverdrive';
export type LumiEffectKind = LumiSkill | 'celestialSoulWeaver' | 'spiritArrow' | 'tridentShot' | 'spiritBloom';
export type LumiAtlasEffectKind = LumiSkill | 'celestialSoulWeaver' | 'spiritArrow' | 'tridentShot';
/** Effects with a supplied atlas; Zeko's chainSpark/overload and Lumi's spiritBloom remains procedural. */
export type AtlasSkillEffectKind = YukiEffectKind | RenEffectKind | ZekoAtlasEffectKind | LumiAtlasEffectKind;
export type SkillEffectKind = AtlasSkillEffectKind | ZekoEffectKind | LumiEffectKind;
export type AttackKind = 'light' | 'heavy' | 'ultimate' | SkillId;

export interface CharacterConfig {
  id: CharacterId;
  name: string;
  className: string;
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
}

export interface SkillDefinition {
  name: string;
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
  /** Enemy ids threaded when this projectile was loosed (snapshot for contact blooms). */
  threadedIds?: number[];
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
  combo: number;
  lastAttack: number;
  energy: number;
  level: number;
  xp: number;
  nextXp: number;
  dash: number;
  dashCd: number;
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
  astralPierceCd: number;
  spiritBloomBarrageCd: number;
  faerieWardCd: number;
  /** Lumi's between-shots Spirit Arrow cooldown. */
  arrowCd: number;
  /** Lumi's Astral Pierce starlight trail: bonus movement while this timer runs. */
  starlightTimer: number;
  /** Zeko's Spark Tempo: six consecutive-hit stacks, each with a short timeout. */
  momentum: number;
  momentumTimer: number;
  basicAttackCount: number;
  inv: number;
  laneCd: number;
}

export interface EnemyStateData {
  id: number;
  kind: EnemyKind;
  /** The supplied boss variant; regular demons do not need a boss id. */
  bossId?: BossId;
  bossPhase?: 1 | 2;
  bossTransition?: number;
  bossAttackIndex?: number;
  bossUltimateUsed?: boolean;
  /** Asura weapon stance (Boss 2); other bosses leave this unset. */
  bossStance?: 'vanguard' | 'siege';
  bossAttack?: BossAttackState;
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
  freeze: number;
  burn: number;
  burnTick: number;
  igniteStacks: number;
  /** Zeko's Static debuff and Overload stun are optional on older saved/test states. */
  staticStacks?: number;
  staticTimer?: number;
  /** Lumi's Spirit Thread: remaining seconds while the enemy is threaded (0/absent = none). */
  threadTimer?: number;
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

export interface FloatText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

export interface GameState {
  char: CharacterId;
  mode: GameMode;
  elapsed: number;
  kills: number;
  score: number;
  chapter: number;
  wave: number;
  enemies: EnemyStateData[];
  effects: SkillEffect[];
  bossHazards: BossHazard[];
  particles: Particle[];
  texts: FloatText[];
  spawnIn: number;
  nextEnemyId: number;
  bossSpawned: boolean;
  bossDefeated: boolean;
  shake: number;
  hitStop: number;
  banner: string;
  bannerSub: string;
  bannerTime: number;
  over: boolean;
  paused: boolean;
  victory: boolean;
  player: PlayerState;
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
  hp: number;
  maxHp: number;
  level: number;
  xp: number;
  nextXp: number;
  energy: number;
  ultimateName: string;
  momentum: number;
  skillCooldowns: Record<SkillId, number>;
  kills: number;
  goal: number;
  score: number;
}

export interface RunResult {
  score: number;
  kills: number;
  level: number;
  victory: boolean;
  mode: GameMode;
}

export interface SaveData {
  version: 1;
  best: number;
  char: CharacterId;
  mode: GameMode;
  muted: boolean;
}
