import { Application, Assets, CanvasSource, Container, Graphics, Rectangle, Sprite, Text, Texture } from 'pixi.js';
import type { AssetLibrary } from './assets';
import {
  ARACHNID_BOSS_ATLASES,
  ARACHNID_BOSS_SKILLS,
  ASURA_BOSS_ATLASES,
  ASURA_BOSS_SKILLS,
  ATLASES,
  BOSS_ATLASES,
  BOSS_INTRO_FIGHT_AT,
  BOSS_RENDER_SIZES,
  CELESTIAL_SOUL_WEAVER,
  CLONE_ULT_CD,
  CHARACTERS,
  DEMON_ATLASES,
  DEMON_GOD_BOSS_ATLASES,
  DEMON_GOD_BOSS_SKILLS,
  DRAGON_ONI_BOSS_ATLASES,
  DRAGON_ONI_BOSS_SKILLS,
  EARTH_AEGIS,
  ENEMIES,
  DOJO_FIGHT_FLASH_TIME,
  FAERIE_WARD,
  GAME_HEIGHT,
  GAME_WIDTH,
  GOLEM_AWAKENING,
  GRIMM_VFX_ATLAS,
  GRIMM_VFX_FRAMES,
  HANA_BOLT_VFX_ATLAS,
  HERO_RENDER_SIZE,
  JORUX_SKILLS_ATLAS,
  KITSUNE_BOSS_ATLASES,
  KITSUNE_BOSS_SKILLS,
  KUROKAGE_BOSS_ATLASES,
  KUROKAGE_BOSS_SKILLS,
  KUROKAGE_PROJECTILE_ATLASES,
  LANE_HOP_DURATION,
  LANE_HOP_HEIGHT,
  LUMI_ARROW_VFX_ATLAS,
  MARK_TONE,
  MINION_ATLASES,
  MINION_CONFIGS,
  MINION_PROJECTILE_ATLASES,
  MINION_VFX_ATLASES,
  PEBBLE_VFX_ATLAS,
  PET_PROJECTILES_ATLAS,
  PET_PROJECTILE_ROW,
  STAGE_PET_PROJECTILES_ATLAS,
  STAGE_PET_PROJECTILE_ROW,
  PLAYER_KNOCKBACK,
  REN_IGNITE_MARK,
  REN_IGNITE_MARK_ATLAS,
  SAMURAI_BOSS_ATLASES,
  SAMURAI_BOSS_SKILLS,
  SIDE_SCROLL_PAD,
  SPIRIT_BLOOM_BARRAGE,
  SPIRIT_FIST_BARRAGE,
  SPIRIT_LATTICE,
  SPIRIT_THREAD,
  SKILL_ATLASES,
  STATE_ATLASES,
  VEXA_BOLT_ATLAS,
  YUKI_FROSTBITE,
  YUKI_FROSTBITE_MARK,
  YUKI_FROSTBITE_MARK_ATLAS,
  backdropForStage,
  enemyRenderSize,
  groundY,
  legionFrameAt,
  sanctuaryFrameAt,
  lumiArrowVfxFor,
  pebbleVfxFor,
  stageFor,
  RANGED_MINION_SPECS,
  bossPhaseCount,
  dojoCountdownPhase,
  vexaBoltVfxFor,
  type VfxWindow,
} from './config';
import { ambientParticleDensity, type GraphicsSettings } from './graphicsSettings';
import { cloverMoteCellIndex } from './astaPassive';
import { spiritFlowerBurstCell, spiritFlowerMarkCell } from './lumiPassive';
import { bossFightRecordFor, bossFightSeconds, bossPhaseReached, spiritLatticePack } from './simulation';
import { PEBBLE_ASSIST_ANIM, PET_CONFIGS, type PetId } from './pets';
import {
  YUKI_ULT_SPRITE_SCALE,
  ZEKO_BOLT_PATH,
  cloneMarkPulse,
  frostbiteMarkFrame,
  frostbiteShatterFrame,
  heroBodyScale,
  heroHeadLift,
  heroPoseOverride,
  igniteFinisherFrame,
  igniteMarkFrame,
  joruxBasicPose,
  joruxUltPose,
  pickHeroState,
  zekoStaticPipView,
} from './renderer';
import { hexBurstCell, hexMarkCell } from './vexaPassive';
import type { BackdropParticle, BossBackdropParticles } from './vfx/BossBackdropParticles';
import type {
  AtlasDefinition,
  EffectAtlasDefinition,
  EnemyStateData,
  GameState,
  SkillEffect,
  StateAtlasDefinition,
} from './types';

const hexToNumber = (color: string): number => {
  const parsed = Number.parseInt(color.replace('#', ''), 16);
  return Number.isFinite(parsed) ? parsed : 0xffffff;
};

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));
const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));

/** Four-point diamond outline points (top/right/bottom/left) for pip markers. */
function diamondPoints(cx: number, cy: number, rx: number, ry: number): number[] {
  return [cx, cy - ry, cx + rx, cy, cx, cy + ry, cx - rx, cy];
}
const EFFECT_COLORS = [0xffb36b, 0x7dd3fc, 0xfda4af, 0xa7f3d0, 0xfde68a, 0xc4b5fd];
const BURST_DEF_LIKE = { columns: 4, rows: 4 } as AtlasDefinition;
const ELITE_COLORS: Record<NonNullable<EnemyStateData['eliteAffix']>, number> = {
  frenzied: 0xfbbf24,
  bulwark: 0x34d399,
  volley: 0xa78bfa,
  venomous: 0xa3e635,
  hexed: 0xe879f9,
  siphoner: 0xfb7185,
};
const ELITE_LABELS: Record<NonNullable<EnemyStateData['eliteAffix']>, string> = {
  frenzied: 'FRENZIED',
  bulwark: 'BULWARK',
  volley: 'VOLLEY',
  venomous: 'VENOM',
  hexed: 'HEXED',
  siphoner: 'SIPHON',
};

/** Synthetic definition for the registered 2048² 4×4 cast/passive sheets. */
function sheetDef(asset: string): AtlasDefinition {
  return {
    asset, file: '', width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
    rowMap: { idle: 0, run: 1, attack: 2, special: 3 },
  };
}
const ASTA_ULT_CAST = sheetDef('astaUltCast');
const ASTA_SKILLS = sheetDef('astaSkills');
const GWYN_ULT_CAST = sheetDef('gwynUltCast');
const GWYN_SKILLS = sheetDef('gwynSkills');
const YUKI_SKILL_POSES = sheetDef('yukiSkillPoses');
const GWYN_PASSIVE = sheetDef('gwynPassive');
const HANA_PASSIVE = sheetDef('hanaPassive');
const ASTA_PASSIVE = sheetDef('astaPassive');
const LUMI_PASSIVE = sheetDef('lumiPassive');
const VEXA_PASSIVE = sheetDef('vexaPassive');
const GWYN_PROJECTILES = sheetDef('gwynProjectiles');
const GWYN_ULT_VFX = sheetDef('gwynUltVfx');
const ASTA_PROJECTILES = sheetDef('astaProjectiles');
const ASTA_SANCTUARY_VFX = sheetDef('astaSanctuaryVfx');
/** Sakura Mon coin sheet (1024² 4×4: spawn / spin / magnet / collect rows). */
const COIN_DROP_DEF: AtlasDefinition = {
  asset: 'coinDrop', file: '', width: 1024, height: 1024, columns: 4, rows: 4, cellSize: 256,
  rowMap: { idle: 0, run: 1, attack: 2, special: 3 },
};
/** Winged LEVEL UP! crest sheet (1024² 4×4, 16 frames). */
const LEVEL_UP_DEF: AtlasDefinition = {
  asset: 'levelUp', file: '', width: 1024, height: 1024, columns: 4, rows: 4, cellSize: 256,
  rowMap: { idle: 0, run: 1, attack: 2, special: 3 },
};
const JORUX_VFX_DEF = sheetDef('joruxVfx');
const JORUX_ULT_DEF = sheetDef('joruxUlt');
/** Per-frame holds (ms) of the LEVEL UP crest sheet; sums to 1,420 ms (mirrors renderer.ts). */
const LEVEL_UP_FRAME_MS = [55, 55, 70, 85, 110, 130, 130, 140, 140, 95, 85, 80, 70, 65, 55, 55];
/** Hero-clone plate bust crops in 512px-cell units (mirrors renderer.ts PORTRAIT_BUST_CROPS). */
const PORTRAIT_BUST_CROPS: Record<string, { x: number; y: number; size: number }> = {
  yuki: { x: 145, y: 28, size: 205 },
  ren: { x: 183, y: 30, size: 205 },
  zeko: { x: 155, y: 25, size: 225 },
  lumi: { x: 150, y: 98, size: 220 },
  theo: { x: 132, y: 18, size: 225 },
  vexa: { x: 162, y: 58, size: 205 },
  hana: { x: 145, y: 12, size: 220 },
  jorux: { x: 150, y: 0, size: 215 },
  asta: { x: 150, y: 20, size: 210 },
  gwyn: { x: 150, y: 20, size: 210 },
};
/** Fixed-cell Jorux VFX placements (mirrors renderer.ts JORUX_VFX_CELL). */
const JORUX_VFX_CELL: Partial<Record<string, { row: number; col: number; w: number; h: number; yOff: number }>> = {
  joruxBasicHit: { row: 0, col: 0, w: 120, h: 68, yOff: -58 },
  joruxSigilProjectile: { row: 0, col: 0, w: 132, h: 74, yOff: -56 },
  joruxSigilVolley: { row: 1, col: 0, w: 150, h: 150, yOff: -60 },
  joruxSigilErupt: { row: 0, col: 3, w: 200, h: 185, yOff: -80 },
  joruxLanceCharge: { row: 1, col: 0, w: 150, h: 86, yOff: -60 },
  joruxLanceBolt: { row: 1, col: 1, w: 210, h: 118, yOff: -60 },
  joruxLanceBeam: { row: 1, col: 2, w: 460, h: 96, yOff: -60 },
  joruxLanceShatter: { row: 1, col: 3, w: 145, h: 145, yOff: -60 },
  joruxSwapPortal: { row: 2, col: 0, w: 145, h: 145, yOff: -62 },
  joruxSwapStreak: { row: 2, col: 1, w: 260, h: 110, yOff: -62 },
  joruxSwapShockwave: { row: 2, col: 2, w: 230, h: 165, yOff: -56 },
  joruxSwapDouble: { row: 2, col: 3, w: 255, h: 190, yOff: -68 },
  joruxStarfallPortal: { row: 3, col: 0, w: 210, h: 118, yOff: -210 },
  joruxStarfallMeteor: { row: 3, col: 1, w: 180, h: 140, yOff: -120 },
  joruxStarfallBigMeteor: { row: 3, col: 2, w: 280, h: 220, yOff: -140 },
  joruxStarfallCrater: { row: 3, col: 3, w: 320, h: 180, yOff: -42 },
  scarletStarfall: { row: 3, col: 0, w: 260, h: 146, yOff: -200 },
  joruxDragonOrb: { row: 2, col: 0, w: 205, h: 205, yOff: -60 },
  joruxDragonHead: { row: 0, col: 0, w: 220, h: 120, yOff: -60 },
  joruxFlamePillar: { row: 1, col: 3, w: 150, h: 200, yOff: -70 },
};
/** Boss-attack counter hints under the attack name (mirrors renderer.ts drawBossAttackLabel). */
const BOSS_LABEL_HINTS: Record<string, string> = {
  corruptedCharge: 'HEAVY: PARRY · JUMP: LEAP',
  demonicCyclone: 'RETREAT OR DASH THROUGH THE SPIN',
  twinFlurry: 'HEAVY: PARRY THE SLASHES · DASH BEHIND THE SMASH',
  chainSnare: 'JUMP THE WAIST-HIGH CHAINS',
  brazierVolley: 'WEAVE BETWEEN THE SPEARS',
  ashTempest: 'JUMP OR DASH OVER THE WHEEL',
  titansShatter: 'KEEP MOVING · GUARDED FROM THE FRONT',
  thousandArmCataclysm: 'JUMP THE WAVES · FLEE THE CENTER CLAP',
  shadowGlaiveCrescent: 'HEAVY: PARRY THE LUNGE · JUMP THE WAVE',
  draconicMaw: 'JUMP THE DRAGON SURGE · CHANGE LANES',
  stormGlaiveDive: 'SPRINT UNDER THE DIVE · PUNISH THE LANDING',
  twinVortex: 'DASH FROM THE PULL · WEAVE THE ORBS',
  obsidianFangs: 'JUMP THE RING · AIRBORNE OVER THE FANGS',
  crescentEclipse: 'DODGE BETWEEN THE BOLTS · JUMP THE FINAL SHOCKWAVE',
  abyssalGlide: 'PARRY THE SWEEP · JUMP THE AFTERIMAGE',
  bloodMoonCrescent: 'DASH THROUGH THE ARC · LEAP THE WAVE',
  judgmentPlunge: 'OUTSIDE THE CRYSTAL BLOOM · PUNISH THE LANDING',
  crimsonBarrage: 'WEAVE BETWEEN THE BOLTS · WATCH THE BLINK',
  abyssRiftSnare: 'DASH OUT OF THE RIFT · MIND THE CLEAVE',
  bloodEclipseCataclysm: 'SPRINT TO THE EDGES · JUMP THE SHOCKWAVE',
  spiritMistDash: 'DASH OPPOSITE HER GLIDE · HEAVY: PARRY THE PASS',
  phantomThrust: 'JUMP THE FAN · DASH BEHIND HER',
  foxFireSpire: 'LEAP THE FLAME PILLARS · PUNISH THE PLUNGE',
  mirageAmbush: 'THE REAL ONE STRIKES LAST · CRIMSON TIPS',
  wispBarrage: 'SPRINT IN A WIDE ARC · WEAVE THE PAIRS',
  kitsuneRequiem: 'WEAVE THE SPIRITS · FLEE THE CENTER BLAST',
  skitteringRush: 'JUMP THE RUSH · HEAVY: PARRY THE UPPERCUT',
  crossCleave: 'JUMP THE WAVES · DASH BEHIND HER FLANK',
  venomCrystalStomp: 'JUMP THE VENOM CRYSTAL ERUPTION',
  shadowSilkSnare: 'ATTACK TO CUT WEBS · OR JUMP CLEAN OVER',
  subterraneanAmbush: 'SPRINT · DASH AS THE PURPLE RING TIGHTENS',
  abyssalBroodCataclysm: 'MOVE TO SAFE CENTER · DASH THE X-CLEAVE',
};

/** Mirrors renderer.ts `JORUX_SKILL_CAST_ROWS` (skill-pose sheet rows by cast kind). */
const JORUX_SKILL_CAST_ROWS: Partial<Record<string, number>> = {
  sigilSpread: 0,
  rubyLance: 1,
  crimsonSwap: 2,
  ultimate: 3,
};
/** Mirrors renderer.ts `YUKI_NEW_SKILL_POSE_ROWS` (dedicated pose sheet rows). */
const YUKI_NEW_SKILL_POSE_ROWS: Partial<Record<string, number>> = {
  frostCrescent: 0,
  glacialSpire: 1,
  blizzardTempest: 2,
  ultimate: 3,
};
/** Mirrors renderer.ts `YUKI_SKILL_POSE_ROWS` (legacy rows on the base v3 sheet). */
const YUKI_SKILL_POSE_ROWS: Partial<Record<string, number>> = {
  glacialSpire: 4,
  blizzardTempest: 5,
};

/** Generic skill-sheet draw sizes, mirrored from the Canvas table in `drawSkillEffects`. */
const SKILL_SIZE: Record<string, number> = {
  frostCrescent: 200, glacialSpire: 210, blizzardTempest: 260, blazingLunge: 240,
  flameWheel: 300, dragonsBreath: 360, solarInferno: 440, voltDash: 250,
  stormbellSpin: 280, cracklingBarrage: 260, tempestFangOverdrive: 390, chainSpark: 130,
  overload: 210, spiritArrow: 190, lumiArrowCast: 150, lumiArrowHit: 180, lumiArrowFade: 140,
  spiritBloomBarrage: 350, spiritLattice: 300, faerieWard: 340, celestialSoulWeaver: 620,
  glacialNova: 300, spiritFistBarrage: 380, seismicCounter: 360, earthAegis: 270,
  golemAwakening: 600, hexBoltCast: 150, hexBoltHit: 170, hexBoltFade: 120, hexBolt: 130,
  crescentSweep: 170, phantomEclipse: 520, hexMist: 240, shadowBlink: 160,
  hallOfMirrors: 420, eclipseHowl: 260, petShot: 90, pebbleStone: 110, pebbleStoneCast: 130,
  pebbleEarthMark: 150, pebbleResonance: 260, pebbleShield: 175, grimmPounce: 165,
  grimmHexBurst: 150, grimmEmpower: 130,
};
/** Dest-top offset as a fraction of size (mirrors `atlasY` in Canvas `drawSkillEffects`). */
const SKILL_ANCHOR: Record<string, number> = {
  golemAwakening: -0.835, seismicCounter: -0.65, earthAegis: -0.44,
  spiritBloomBarrage: -0.705, spiritLattice: -0.705, faerieWard: -0.72,
  celestialSoulWeaver: -0.857, glacialSpire: -0.61, frostCrescent: -0.55,
};
const SKILL_GROUNDED = new Set([
  'glacialSpire', 'flameWheel', 'stormbellSpin', 'spiritBloomBarrage', 'spiritLattice', 'faerieWard',
]);
/** Mirrors renderer.ts `YUKI_PROJECTILE_ROW`: one 4-frame row per skill on the combined sheet. */
const YUKI_PROJECTILE_ROW: Partial<Record<string, number>> = {
  frostCrescent: 0,
  glacialSpire: 1,
  blizzardTempest: 2,
};

/** The supplied boss-attack sheet for a kind, if any (mirrors `bossAtlasForKind`). */
function bossAtlasForKind(kind: string): EffectAtlasDefinition | undefined {
  const lookup = (rec: Record<string, EffectAtlasDefinition>) =>
    (rec as Partial<Record<string, EffectAtlasDefinition>>)[kind];
  return (
    lookup(SAMURAI_BOSS_ATLASES)
    ?? lookup(ASURA_BOSS_ATLASES)
    ?? lookup(DRAGON_ONI_BOSS_ATLASES)
    ?? lookup(DEMON_GOD_BOSS_ATLASES)
    ?? lookup(KITSUNE_BOSS_ATLASES)
    ?? lookup(ARACHNID_BOSS_ATLASES)
    ?? lookup(KUROKAGE_BOSS_ATLASES)
  );
}

function bossAtlasFrame(local: number, duration: number, first = 0, last = 15): number {
  if (duration <= 0) return last;
  const progress = clamp01(local / duration);
  return first + Math.floor(Math.min(progress, 0.999999) * (last - first + 1));
}

/** Chill stacks right now (mirrors simulation.ts `chillStacksOf` without importing the sim). */
function chillStacksOf(enemy: EnemyStateData): number {
  return (enemy.chillTimer ?? 0) > 0 ? Math.min(YUKI_FROSTBITE.maxStacks, enemy.chillStacks ?? 0) : 0;
}
/** Ignite stacks right now (mirrors simulation.ts `igniteStacksOf`). */
function igniteStacksOf(enemy: EnemyStateData): number {
  return enemy.burn > 0 ? Math.min(3, Math.max(0, enemy.igniteStacks ?? 0)) : 0;
}

function atlasDefForEnemy(enemy: EnemyStateData): AtlasDefinition {
  if (enemy.heroId) return ATLASES[enemy.heroId];
  if (enemy.kind === 'boss') {
    const bossAtlas = BOSS_ATLASES[enemy.bossId ?? 'overlord'];
    if (enemy.bossId === 'kurokage' && enemy.kurokagePhase === 3 && bossAtlas.phase3) {
      return { ...bossAtlas, asset: bossAtlas.phase3.asset, file: bossAtlas.phase3.file };
    }
    return bossAtlas;
  }
  const minionCfg = enemy.minionId ? MINION_CONFIGS[enemy.minionId] : undefined;
  if (minionCfg) return MINION_ATLASES[minionCfg.id];
  return DEMON_ATLASES[ENEMIES[enemy.kind].atlas];
}

function frameAt(
  frames: Texture[],
  def: { columns?: number; rows?: number },
  row: number,
  col: number,
): Texture {
  const cols = def.columns || 4;
  const idx = Math.max(0, Math.min(frames.length - 1, row * cols + (col % cols)));
  return frames[idx];
}

function makeSoftCircleTexture(): Texture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.35, 'rgba(255,255,255,0.55)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  return new Texture({ source: new CanvasSource(canvas) });
}

function makeShadeTexture(): Texture {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, 'rgba(4,9,18,0.18)');
    grad.addColorStop(0.55, 'rgba(4,9,18,0.28)');
    grad.addColorStop(1, 'rgba(4,9,18,0.62)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 4, 256);
  }
  return new Texture({ source: new CanvasSource(canvas) });
}

/** White radial alpha falloff for the ult-cinema vignette (tinted per hero). */
function makeVignetteTexture(): Texture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 40, 128, 128, 128);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(0.55, 'rgba(255,255,255,0.45)');
    grad.addColorStop(1, 'rgba(255,255,255,1)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  return new Texture({ source: new CanvasSource(canvas) });
}

/** Approximate per-kind tints for ambient backdrop particles (soft-circle pool). */
const BACKDROP_KIND_COLORS: Record<string, number[]> = {
  ember: [0xef4444, 0xf97316, 0xfb923c, 0xfde047],
  moltenSpark: [0xff2a00, 0xff6d00, 0xfff3b0],
  crimsonSpark: [0xef4444, 0xf87171],
  floorCinder: [0xff6d00, 0xfbbf24],
  ash: [0x9aa3ad],
  soot: [0x6b7684],
  ofuda: [0xf5e9d0],
  rainBack: [0x9fc4e8],
  rainFront: [0xbcd8ff],
  mistBand: [0x8fb7d9],
  voidMist: [0x7d8aa0],
  obsidianShard: [0x707b94],
  bloodMote: [0xfb7185, 0xe11d48],
  staticSpark: [0xa5f3fc],
  soulWisp: [0xbae6fd, 0x7dd3fc, 0xc084fc, 0xa78bfa],
  sakuraPetal: [0xfda4af, 0xfb7185, 0xf43f5e, 0xfbcfe8],
  cavernSpore: [0xe879f9, 0xc084fc, 0xa855f7, 0xf0abfc],
  venomDrop: [0xc084fc, 0xa855f7],
};
const BACKDROP_ADDITIVE_KINDS = new Set([
  'ember', 'moltenSpark', 'bloodMote', 'soulWisp', 'cavernSpore',
  'crimsonSpark', 'floorCinder', 'staticSpark',
]);

export interface PixiBattleRendererOptions {
  /** Called if the WebGL context is lost so the host can fall back to Canvas 2D. */
  onContextLost?: () => void;
  /** Initial backing resolution scale (defaults to 1). */
  resolution?: number;
}

/**
 * Shared GPU-batched PixiJS battle renderer.
 *
 * Fixed pooled layers in strict depth order (zero per-frame Sprite/Text allocations):
 *   backdrop (parallax + shake) -> ground (telegraphs/hazards) -> boss flourishes ->
 *   shadows -> actors (Y-sorted: enemies, ally, passives, hero, pet) ->
 *   vfx (skill sheets, bursts, particles, marks) -> texts
 *
 * Phase 3 parity (see docs/PIXI_BATTLE_MIGRATION_HANDOFF.md): hero state sheets and
 * dedicated cast sheets (Asta/Gwyn 16-frame ults, Yuki poses, Jorux poses/ult arc),
 * hero passives (Shadow Soldiers, Clover Motes, Blossom Ward petals, Spirit Flower
 * and Hex bursts), Frostbite/Ignite enemy marks, generic boss attack-atlas
 * flourishes, pooled real skill-VFX sprites, pooled soft-circle particles, elite
 * micro-tags, camera shake + backdrop parallax, and 1×1 portrait pets.
 * Remaining approximations are documented in the handoff.
 */
export class PixiBattleRenderer {
  public readonly app: Application;
  public readonly canvas: HTMLCanvasElement;
  private readonly assets: AssetLibrary;
  private readonly onContextLost?: () => void;

  private readonly backdropLayer = new Container();
  private readonly world = new Container();
  private readonly groundG = new Graphics();
  private readonly bossLayer = new Container();
  private readonly shadowG = new Graphics();
  private readonly actorLayer = new Container();
  private readonly vfxLayer = new Container();
  private readonly fxG = new Graphics();
  private readonly textLayer = new Container();
  private readonly frontLayer = new Container();
  private shadeSprite: Sprite | null = null;
  private backdropCover = 1;
  private backdropTexHeight = GAME_HEIGHT;
  private readonly backParticlePool: Sprite[] = [];
  private readonly frontParticlePool: Sprite[] = [];

  private backdropSprite: Sprite | null = null;
  private currentBackdropKey = '';
  private heroSprite: Sprite | null = null;
  private allySprite: Sprite | null = null;
  private petSprite: Sprite | null = null;
  private softCircleTex: Texture | null = null;

  private readonly enemySprites = new Map<number, { sprite: Sprite; asset: string }>();
  private readonly burstPool: Sprite[] = [];
  private readonly effectPool: Sprite[] = [];
  private readonly bossPool: Sprite[] = [];
  private readonly markPool: Sprite[] = [];
  private readonly passivePool: Sprite[] = [];
  private readonly particlePool: Sprite[] = [];
  private readonly textPool: Text[] = [];
  private readonly tagPool: Text[] = [];
  private readonly coinPool: Sprite[] = [];
  private readonly ghostPool: Sprite[] = [];
  private readonly portraitPool: Sprite[] = [];
  private readonly bangPool: Text[] = [];
  private readonly labelPool: Text[] = [];
  private readonly screenTextPool: Text[] = [];
  private readonly screenLayer = new Container();
  private readonly screenG = new Graphics();
  private readonly flashG = new Graphics();
  private vignetteSprite: Sprite | null = null;
  private vignetteTex: Texture | null = null;
  private lanternSprite: Sprite | null = null;
  private lanternLoading = false;
  private coinCursor = 0;
  private ghostCursor = 0;
  private portraitCursor = 0;
  private bangCursor = 0;
  private labelCursor = 0;
  private screenTextCursor = 0;
  private readonly portraitTexCache = new Map<string, Texture>();

  private effectCursor = 0;
  private bossCursor = 0;
  private markCursor = 0;
  private passiveCursor = 0;
  private tagCursor = 0;

  private readonly framesCache = new Map<string, Texture[]>();
  private readonly loadingKeys = new Set<string>();
  private readonly loadedUrls = new Set<string>();
  private readonly seenEnemyIds = new Set<number>();
  private currentBackdropUrl = '';
  private currentStageKey = '';
  private lastViewportKey = '';
  private destroyed = false;
  private resolution = 1;

  private constructor(app: Application, assets: AssetLibrary, options: PixiBattleRendererOptions) {
    this.app = app;
    this.canvas = app.canvas as HTMLCanvasElement;
    this.assets = assets;
    this.onContextLost = options.onContextLost;
    this.resolution = options.resolution ?? 1;

    this.actorLayer.sortableChildren = true;
    this.app.stage.addChild(this.backdropLayer);
    this.app.stage.addChild(this.world);
    this.app.stage.addChild(this.frontLayer);
    this.app.stage.addChild(this.screenLayer);
    this.world.addChild(this.groundG);
    this.world.addChild(this.bossLayer);
    this.world.addChild(this.shadowG);
    this.world.addChild(this.actorLayer);
    this.world.addChild(this.vfxLayer);
    this.vfxLayer.addChild(this.fxG);
    this.world.addChild(this.textLayer);

    const makeSprite = (parent: Container, blendMode: Sprite['blendMode'], sortable = false): Sprite => {
      const sprite = new Sprite(Texture.EMPTY);
      sprite.anchor.set(0.5);
      sprite.blendMode = blendMode;
      sprite.visible = false;
      if (sortable) sprite.sortableChildren = false;
      parent.addChild(sprite);
      return sprite;
    };

    // Minion VFX bursts (real atlas sheets, additive).
    for (let i = 0; i < 16; i += 1) this.burstPool.push(makeSprite(this.vfxLayer, 'add'));
    // Coin drops (normal blend, Sakura Mon sheet rows by state).
    for (let i = 0; i < 32; i += 1) this.coinPool.push(makeSprite(this.vfxLayer, 'normal'));
    // Kurokage blink ghosts (feet-anchored like actors; under the live pack).
    for (let i = 0; i < 8; i += 1) {
      const sprite = new Sprite(Texture.EMPTY);
      sprite.anchor.set(0.5, 1);
      sprite.visible = false;
      this.bossLayer.addChild(sprite);
      this.ghostPool.push(sprite);
    }
    // Hero-clone plate portraits (cropped idle-cell busts, text layer).
    for (let i = 0; i < 4; i += 1) {
      const sprite = new Sprite(Texture.EMPTY);
      sprite.anchor.set(0.5);
      sprite.visible = false;
      this.textLayer.addChild(sprite);
      this.portraitPool.push(sprite);
    }
    // Skill VFX sheets + boss flourishes (blend set per use).
    for (let i = 0; i < 28; i += 1) this.effectPool.push(makeSprite(this.vfxLayer, 'normal'));
    for (let i = 0; i < 10; i += 1) this.bossPool.push(makeSprite(this.bossLayer, 'normal'));
    // Enemy status marks (Frostbite/Ignite) — drawn near the end of the Canvas pass.
    for (let i = 0; i < 16; i += 1) this.markPool.push(makeSprite(this.vfxLayer, 'normal'));
    // Hero passives in the actor layer (Y-sorted with the fighters).
    for (let i = 0; i < 48; i += 1) this.passivePool.push(makeSprite(this.actorLayer, 'normal', true));
    // Pooled soft-circle particles (replaces per-frame Graphics circle rebuilds).
    this.softCircleTex = makeSoftCircleTexture();
    for (let i = 0; i < 256; i += 1) {
      const sprite = new Sprite(this.softCircleTex);
      sprite.anchor.set(0.5);
      sprite.visible = false;
      this.vfxLayer.addChild(sprite);
      this.particlePool.push(sprite);
    }

    // Background shade gradient (mirrors the Canvas bg-shade overlay; sits
    // above the backdrop blit, below the back ambient particles).
    this.shadeSprite = new Sprite(makeShadeTexture());
    this.shadeSprite.anchor.set(0, 0);
    this.shadeSprite.scale.set(GAME_WIDTH / 4, GAME_HEIGHT / 256);
    this.backdropLayer.addChild(this.shadeSprite);
    if (this.softCircleTex) {
      for (let i = 0; i < 96; i += 1) {
        const sprite = new Sprite(this.softCircleTex);
        sprite.anchor.set(0.5);
        sprite.visible = false;
        this.backdropLayer.addChild(sprite);
        this.backParticlePool.push(sprite);
      }
      for (let i = 0; i < 32; i += 1) {
        const sprite = new Sprite(this.softCircleTex);
        sprite.anchor.set(0.5);
        sprite.visible = false;
        this.frontLayer.addChild(sprite);
        this.frontParticlePool.push(sprite);
      }
    }

    // Screen-space overlay layer (no camera/shake): ult vignette + flash below
    // the letterbox/pill/dojo/banner graphics, texts on top (added later).
    this.vignetteTex = makeVignetteTexture();
    this.vignetteSprite = new Sprite(this.vignetteTex);
    this.vignetteSprite.anchor.set(0.5);
    this.vignetteSprite.scale.set(5.4);
    this.vignetteSprite.visible = false;
    this.screenLayer.addChild(this.vignetteSprite);
    this.flashG.blendMode = 'add';
    this.screenLayer.addChild(this.flashG);
    this.screenLayer.addChild(this.screenG);

    for (let i = 0; i < 64; i += 1) {
      const text = new Text({
        text: '',
        style: {
          fontFamily: 'Inter, system-ui, sans-serif',
          fontSize: 16,
          fontWeight: '800',
          fill: '#ffffff',
          stroke: { color: 0x000000, width: 3 },
        },
      });
      text.anchor.set(0.5);
      text.visible = false;
      this.textLayer.addChild(text);
      this.textPool.push(text);
    }

    for (let i = 0; i < 12; i += 1) {
      const text = new Text({
        text: '',
        style: {
          fontFamily: 'Inter, system-ui, sans-serif',
          fontSize: 10,
          fontWeight: '800',
          fill: '#ffffff',
          stroke: { color: 0x000000, width: 3 },
        },
      });
      text.anchor.set(0.5, 1);
      text.visible = false;
      this.textLayer.addChild(text);
      this.tagPool.push(text);
    }

    // Motif texts: windup '!', STUN/WEBBED/HEXED/OVERLOADED labels (world space).
    for (let i = 0; i < 12; i += 1) {
      const text = new Text({
        text: '',
        style: {
          fontFamily: 'Inter, system-ui, sans-serif',
          fontSize: 22,
          fontWeight: '800',
          fill: '#fb7185',
          stroke: { color: 0x000000, width: 3 },
        },
      });
      text.anchor.set(0.5);
      text.visible = false;
      this.textLayer.addChild(text);
      this.bangPool.push(text);
    }

    // Nameplate texts: boss attack label, hero-clone plates, lantern HP.
    for (let i = 0; i < 16; i += 1) {
      const text = new Text({
        text: '',
        style: {
          fontFamily: 'Inter, system-ui, sans-serif',
          fontSize: 13,
          fontWeight: '700',
          fill: '#ffffff',
          stroke: { color: 0x000000, width: 3 },
        },
      });
      text.anchor.set(0.5);
      text.visible = false;
      this.textLayer.addChild(text);
      this.labelPool.push(text);
    }

    // Screen-space texts: offscreen pills, dojo count-in, wave banner.
    for (let i = 0; i < 10; i += 1) {
      const text = new Text({
        text: '',
        style: {
          fontFamily: 'Inter, system-ui, sans-serif',
          fontSize: 16,
          fontWeight: '700',
          fill: '#ffffff',
          stroke: { color: 0x000000, width: 3 },
        },
      });
      text.anchor.set(0.5);
      text.visible = false;
      this.screenLayer.addChild(text);
      this.screenTextPool.push(text);
    }

    this.canvas.addEventListener('webglcontextlost', this.handleContextLost, false);
  }

  public static async create(
    assets: AssetLibrary,
    options: PixiBattleRendererOptions = {},
  ): Promise<PixiBattleRenderer> {
    const app = new Application();
    await app.init({
      preference: 'webgl',
      powerPreference: 'high-performance',
      antialias: true,
      autoDensity: false,
      resolution: Math.max(0.5, options.resolution ?? 1),
      width: GAME_WIDTH,
      height: GAME_HEIGHT,
      backgroundColor: 0x05080f,
    });
    const canvasEl = app.canvas as HTMLCanvasElement;
    canvasEl.style.display = 'block';
    canvasEl.style.width = '100%';
    canvasEl.style.height = '100%';
    canvasEl.style.pointerEvents = 'none';
    return new PixiBattleRenderer(app, assets, options);
  }

  private readonly handleContextLost = (event: Event) => {
    event.preventDefault();
    this.onContextLost?.();
  };

  public setResolution(resolution: number): void {
    const next = Math.max(0.5, Math.min(3, resolution));
    if (Math.abs(next - this.resolution) < 0.01) return;
    this.resolution = next;
    this.app.renderer.resolution = next;
    this.app.renderer.resize(GAME_WIDTH, GAME_HEIGHT);
  }

  /** Match Canvas 2D's non-16:9 viewportTransform (fixes 20:9 phone & tablet stretch). */
  public setViewport(vt: { width: number; height: number; scale: number; offsetX: number; offsetY: number }): void {
    const w = Math.max(1, Math.round(vt.width));
    const h = Math.max(1, Math.round(vt.height));
    const key = `${w}x${h}:${vt.scale.toFixed(4)}:${vt.offsetX.toFixed(1)}:${vt.offsetY.toFixed(1)}`;
    if (this.lastViewportKey === key) return;
    this.lastViewportKey = key;
    this.app.renderer.resolution = 1;
    this.app.renderer.resize(w, h);
    this.app.stage.scale.set(vt.scale, vt.scale);
    this.app.stage.position.set(vt.offsetX, vt.offsetY);
  }

  private urlFor(assetKey: string): string {
    return `${import.meta.env.BASE_URL}resources/${this.assets.fileForKey(assetKey)}`;
  }

  private requestFrames(def: EffectAtlasDefinition | AtlasDefinition): Texture[] | undefined {
    const cached = this.framesCache.get(def.asset);
    if (cached) return cached;
    if (this.loadingKeys.has(def.asset) || this.destroyed) return undefined;
    this.loadingKeys.add(def.asset);
    const url = this.urlFor(def.asset);
    this.loadedUrls.add(url);
    void Assets.load<Texture>(url)
      .then((tex) => {
        this.loadingKeys.delete(def.asset);
        if (this.destroyed) return;
        const cols = def.columns || 4;
        const rows = def.rows || 4;
        const cw = tex.width / cols;
        const ch = tex.height / rows;
        // Inset each cell by ~1-2 texels: without it, linear filtering at the
        // frame edge samples the neighbouring cell and draws a 1px seam line
        // around skill frames (Canvas drawImage clamps per-draw; GPU sampling
        // of a sliced sub-texture does not).
        const inset = Math.max(0.5, Math.min(2, tex.width / 1024));
        const frames: Texture[] = [];
        for (let r = 0; r < rows; r += 1) {
          for (let c = 0; c < cols; c += 1) {
            frames.push(new Texture({
              source: tex.source,
              frame: new Rectangle(c * cw + inset, r * ch + inset, cw - inset * 2, ch - inset * 2),
            }));
          }
        }
        this.framesCache.set(def.asset, frames);
      })
      .catch(() => {
        this.loadingKeys.delete(def.asset);
      });
    return undefined;
  }

  private ensureBackdrop(state: GameState, camX: number): void {
    const stage = stageFor(state.mode, state.chapter, state.wave);
    const def = backdropForStage(stage, state.mode);
    if (this.currentBackdropKey !== def.asset) {
      const prevUrl = this.currentBackdropUrl;
      this.currentBackdropKey = def.asset;
      const url = this.urlFor(def.asset);
      this.currentBackdropUrl = url;
      this.loadedUrls.add(url);
      void Assets.load<Texture>(url)
        .then((tex) => {
          if (this.destroyed || this.currentBackdropKey !== def.asset) return;
          if (!this.backdropSprite) {
            this.backdropSprite = new Sprite(tex);
            this.backdropSprite.anchor.set(0.5);
            this.backdropLayer.addChild(this.backdropSprite);
          } else {
            this.backdropSprite.texture = tex;
          }
          // Evict previous stage backdrop so multi-stage runs stay VRAM-bounded.
          if (prevUrl && prevUrl !== url && this.loadedUrls.delete(prevUrl)) {
            void Assets.unload(prevUrl).catch(() => undefined);
          }
          // Keep the blit below the shade gradient + particle pools.
          if (this.backdropLayer.getChildIndex(this.backdropSprite) !== 0) {
            this.backdropLayer.setChildIndex(this.backdropSprite, 0);
          }
          // Canvas cover math: enough bleed for the ±112px parallax shift and
          // ~17px bottom shake bleed so edges never tear (a flat 1.08x cover
          // is too small at camera extremes).
          const texW = Math.max(1, tex.width);
          const texH = Math.max(1, tex.height);
          const baseScale = Math.max(GAME_WIDTH / texW, GAME_HEIGHT / texH);
          const minWidthForParallax = GAME_WIDTH + SIDE_SCROLL_PAD * 0.35 * 2 + 24;
          const cover = Math.max(baseScale, minWidthForParallax / texW, (GAME_HEIGHT + 36) / texH);
          this.backdropCover = cover;
          this.backdropTexHeight = texH;
          this.backdropSprite.scale.set(cover);
        })
        .catch(() => undefined);
    }
    if (this.backdropSprite) {
      const maxShift = SIDE_SCROLL_PAD * 0.35;
      const shiftX = Math.max(-maxShift, Math.min(maxShift, camX * 0.35));
      // Crop anchored toward the floor (0.86), like Canvas drawBackground.
      const dispH = this.backdropTexHeight * this.backdropCover;
      const anchorY = state.mode === 'lanternDefense' ? 0.94 : 0.86;
      this.backdropSprite.position.set(
        GAME_WIDTH / 2 - shiftX,
        (GAME_HEIGHT - dispH) * anchorY + dispH / 2,
      );
    }
  }

  /** Evict enemy/minion textures on stage change to keep mobile VRAM bounded. */
  private checkStageTransition(state: GameState): void {
    const stage = stageFor(state.mode, state.chapter, state.wave);
    const stageKey = `${state.mode}:${stage}`;
    if (this.currentStageKey === stageKey) return;
    this.currentStageKey = stageKey;
    // Portrait crops share hero-atlas sources that this eviction unloads.
    for (const tex of this.portraitTexCache.values()) tex.destroy(false);
    this.portraitTexCache.clear();
    const keep = new Set<string>([ATLASES[state.char].asset]);
    keep.add('coinDrop');
    keep.add('levelUp');
    keep.add(JORUX_VFX_DEF.asset);
    keep.add(JORUX_ULT_DEF.asset);
    if (state.ally) {
      keep.add(ATLASES[state.ally.char].asset);
      const allyState = STATE_ATLASES[state.ally.char];
      if (allyState) keep.add(allyState.asset);
    }
    keep.add(PET_PROJECTILES_ATLAS.asset);
    keep.add(STAGE_PET_PROJECTILES_ATLAS.asset);
    keep.add(YUKI_FROSTBITE_MARK_ATLAS.asset);
    keep.add(REN_IGNITE_MARK_ATLAS.asset);
    keep.add(LUMI_PASSIVE.asset);
    keep.add(VEXA_PASSIVE.asset);
    keep.add(HANA_PASSIVE.asset);
    keep.add(LUMI_ARROW_VFX_ATLAS.asset);
    keep.add(VEXA_BOLT_ATLAS.asset);
    keep.add(PEBBLE_VFX_ATLAS.asset);
    keep.add(GRIMM_VFX_ATLAS.asset);
    const petCfg = state.pet ? PET_CONFIGS[state.pet.id as PetId] : undefined;
    if (petCfg?.atlas) keep.add(petCfg.atlas.asset);
    const stateMeta = STATE_ATLASES[state.char];
    if (stateMeta) keep.add(stateMeta.asset);
    if (state.char === 'gwyn') {
      keep.add(GWYN_ULT_CAST.asset); keep.add(GWYN_SKILLS.asset);
      keep.add(GWYN_PASSIVE.asset); keep.add(GWYN_PROJECTILES.asset); keep.add(GWYN_ULT_VFX.asset);
    } else if (state.char === 'asta') {
      keep.add(ASTA_ULT_CAST.asset); keep.add(ASTA_SKILLS.asset);
      keep.add(ASTA_PASSIVE.asset); keep.add(ASTA_PROJECTILES.asset); keep.add(ASTA_SANCTUARY_VFX.asset);
    } else if (state.char === 'yuki') {
      keep.add(YUKI_SKILL_POSES.asset);
    } else if (state.char === 'jorux') {
      keep.add(JORUX_SKILLS_ATLAS.asset);
    }
    const toUnload: string[] = [];
    for (const [key, frames] of this.framesCache.entries()) {
      if (keep.has(key)) continue;
      for (const f of frames) f.destroy(false);
      this.framesCache.delete(key);
      const url = this.urlFor(key);
      if (this.loadedUrls.delete(url)) toUnload.push(url);
    }
    if (toUnload.length > 0) {
      void Assets.unload(toUnload).catch(() => undefined);
    }
  }

  /**
   * Feet-anchored actor blit (anchor 0.5, 1). Cell size comes from the actual
   * frame texture, so 2048² sheets, 1024² phone siblings, and 1×1 portraits
   * all scale to `size` identically (the Canvas `cellOf(image)` rule).
   */
  private drawActorSprite(
    sprite: Sprite,
    frames: Texture[],
    def: { columns?: number; rows?: number },
    row: number,
    col: number,
    x: number,
    y: number,
    facing: 1 | -1,
    size: number,
    zIndex: number,
    tint: number,
    alpha = 1,
    mulScale = 1,
  ): void {
    const tex = frameAt(frames, def, row, col);
    const cw = tex.frame.width || tex.width;
    const ch = tex.frame.height || tex.height;
    sprite.texture = tex;
    sprite.scale.set(((size * mulScale) / cw) * facing, (size * mulScale) / ch);
    sprite.position.set(x, y);
    sprite.zIndex = zIndex;
    sprite.tint = tint;
    sprite.alpha = alpha;
    sprite.visible = true;
  }

  /** Centre-anchored pooled blit for VFX/passive/mark sheets. */
  private drawCentered(
    sprite: Sprite,
    tex: Texture,
    x: number,
    y: number,
    w: number,
    h: number,
    facing: number,
    alpha: number,
    blendMode?: Sprite['blendMode'],
    zIndex?: number,
  ): void {
    const cw = tex.frame.width || tex.width;
    const ch = tex.frame.height || tex.height;
    sprite.anchor.set(0.5, 0.5);
    sprite.texture = tex;
    sprite.rotation = 0;
    sprite.scale.set((w / cw) * facing, h / ch);
    sprite.position.set(x, y);
    sprite.alpha = alpha;
    if (blendMode) sprite.blendMode = blendMode;
    if (zIndex !== undefined) sprite.zIndex = zIndex;
    sprite.visible = true;
  }

  private take(pool: Sprite[], cursor: number): Sprite | undefined {
    return cursor < pool.length ? pool[cursor] : undefined;
  }

  private shadowFor(x: number, lane: number, size: number): void {
    this.shadowG.ellipse(x, groundY(lane) + 5, size * 0.36, size * 0.11).fill({ color: 0x000000, alpha: 0.32 });
  }

  private hideTail<T extends { visible: boolean }>(pool: T[], used: number): void {
    for (let i = used; i < pool.length; i += 1) pool[i].visible = false;
  }

  public render(
    state: GameState,
    graphics: GraphicsSettings,
    overT = 0,
    backdropParticles?: BossBackdropParticles | null,
  ): void {
    if (this.destroyed) return;
    this.checkStageTransition(state);
    const camX = state.cameraX ?? 0;
    this.ensureBackdrop(state, camX);

    // Camera shake (mirrors drawGame: whole scene incl. backdrop).
    const shakeAmp = (state.shake ?? 0) * graphics.shakeIntensity;
    const shakeX = shakeAmp > 0.05 ? (Math.random() - 0.5) * shakeAmp : 0;
    const shakeY = shakeAmp > 0.05 ? (Math.random() - 0.5) * shakeAmp : 0;
    this.world.position.set(-camX + shakeX, shakeY);
    this.backdropLayer.position.set(shakeX * 0.6, shakeY * 0.6);
    this.drawBackdropParticles(graphics, backdropParticles, shakeX, shakeY);

    this.groundG.clear();
    this.shadowG.clear();
    this.fxG.clear();
    this.screenG.clear();
    this.flashG.clear();
    this.effectCursor = 0;
    this.bossCursor = 0;
    this.markCursor = 0;
    this.passiveCursor = 0;
    this.tagCursor = 0;
    this.coinCursor = 0;
    this.ghostCursor = 0;
    this.portraitCursor = 0;
    this.bangCursor = 0;
    this.labelCursor = 0;
    this.screenTextCursor = 0;


    // Boss ground hazards & telegraphs (draw safeZone last with dashed ring + SAFE label).
    for (const hazard of state.bossHazards) {
      if (hazard.kind === 'safeZone') continue;
      const active = hazard.time >= hazard.delay;
      const y = groundY(hazard.lane);
      const pulse = 0.5 + Math.sin(state.elapsed * 10) * 0.5;
      const outerColor = hazard.kind === 'eclipseBolt' ? 0xc084fc : hazard.kind === 'stormTrail' || hazard.kind === 'stormOrb' ? 0x38bdf8 : active ? 0xfb923c : 0xfbbf24;
      const innerColor = hazard.kind === 'eclipseBolt' ? 0xe879f9 : hazard.kind === 'stormTrail' || hazard.kind === 'stormOrb' ? 0x7dd3fc : active ? 0xef4444 : 0xf59e0b;
      this.groundG.ellipse(hazard.x, y + 4, hazard.radius, hazard.radius * 0.32).fill({
        color: outerColor,
        alpha: active ? 0.5 : 0.16 + pulse * 0.2,
      });
      this.groundG.ellipse(hazard.x, y + 4, hazard.radius * 0.55, hazard.radius * 0.18).fill({
        color: innerColor,
        alpha: active ? 0.65 : 0.25 + pulse * 0.25,
      });
    }
    for (const hazard of state.bossHazards) {
      if (hazard.kind !== 'safeZone') continue;
      const y = groundY(hazard.lane);
      const pulse = 0.55 + Math.sin(state.elapsed * 8) * 0.25;
      const r = hazard.radius;
      this.groundG.ellipse(hazard.x, y + 4, r, r * 0.32).fill({ color: 0x22c55e, alpha: 0.12 + pulse * 0.08 });
      // Segmented dashed border matching Canvas drawSafeZone.
      const segs = 12;
      for (let s = 0; s < segs; s += 1) {
        const a0 = (s / segs) * Math.PI * 2;
        const a1 = ((s + 0.55) / segs) * Math.PI * 2;
        this.groundG.moveTo(hazard.x + Math.cos(a0) * r, y + 4 + Math.sin(a0) * r * 0.32);
        this.groundG.lineTo(hazard.x + Math.cos(a1) * r, y + 4 + Math.sin(a1) * r * 0.32);
      }
      this.groundG.stroke({ color: 0x86efac, width: 2.5, alpha: 0.85 * pulse });
      this.takeLabel('SAFE', '#86efac', 11, hazard.x, y - 6);
    }
    // Boss wind-up telegraphs (incl. Kurokage safeLane highlight).
    for (const enemy of state.enemies) {
      const attack = enemy.bossAttack;
      if (enemy.kind !== 'boss' || !attack || attack.time >= attack.windup) continue;
      const tx = attack.targetX !== 0 ? attack.targetX : enemy.x + attack.facing * 72;
      const ty = groundY(attack.targetLane || enemy.lane);
      const pulse = 0.5 + Math.sin(state.elapsed * 12) * 0.5;
      if (enemy.bossId === 'kurokage' && attack.kind === 'judgmentSixSeals') {
        const safeLane = Math.floor(state.elapsed) % 3;
        const sy = groundY(safeLane);
        this.groundG.rect(0, sy - 18, GAME_WIDTH, 38).fill({ color: 0x22c55e, alpha: 0.14 + pulse * 0.08 });
        this.groundG.rect(0, sy - 18, GAME_WIDTH, 38).stroke({ color: 0x86efac, width: 2, alpha: 0.65 });
        this.takeLabel('SAFE', '#86efac', 11, GAME_WIDTH / 2, sy - 4);
      }
      this.groundG.ellipse(tx, ty + 4, 130, 34).fill({ color: 0xef4444, alpha: 0.08 + pulse * 0.08 });
      this.groundG.ellipse(tx, ty + 4, 130, 34).stroke({ color: 0xf87171, width: 2, alpha: 0.4 + pulse * 0.4 });
    }

    this.drawBossFlourishes(state, graphics);
    this.drawBlinkGhosts(state);
    this.drawCoinDrops(state);

    // Enemies (Y-sorted via zIndex; reuse Set to avoid per-frame allocations).
    const seen = this.seenEnemyIds;
    seen.clear();
    for (const enemy of state.enemies) {
      if (enemy.dead) continue;
      // Arachnid underground ambush: the body is hidden while submerged.
      const atkCheck = enemy.bossAttack;
      if (enemy.kind === 'boss' && enemy.bossId === 'arachnid' && atkCheck?.kind === 'subterraneanAmbush') {
        const activeCheck = atkCheck.time - atkCheck.windup;
        if (activeCheck >= 0.08 && activeCheck < 1.32) continue;
      }
      // Boss intro staging: the lord appears only at the fight cue.
      if (enemy.kind === 'boss' && state.bossIntro && state.bossIntro.timer < BOSS_INTRO_FIGHT_AT) continue;
      seen.add(enemy.id);
      const def = atlasDefForEnemy(enemy);
      const frames = this.requestFrames(def);
      if (!frames) continue;

      let entry = this.enemySprites.get(enemy.id);
      if (!entry || entry.asset !== def.asset) {
        if (entry) {
          this.actorLayer.removeChild(entry.sprite);
          entry.sprite.destroy({ texture: false });
        }
        const sprite = new Sprite(frames[0]);
        sprite.anchor.set(0.5, 1);
        this.actorLayer.addChild(sprite);
        entry = { sprite, asset: def.asset };
        this.enemySprites.set(enemy.id, entry);
      }

      const y = groundY(enemy.lane) - this.enemyAirHeight(state, enemy);
      const facing: 1 | -1 = (enemy.bossAttack?.facing ?? (state.player.x < enemy.x ? -1 : 1)) < 0 ? -1 : 1;
      const { row, col } = this.enemyPose(state, enemy, def);
      const size = enemyRenderSize(enemy) * (enemy.renderScale ?? 1);
      const tint = enemy.flash > 0 ? 0xff8a7a : enemy.freeze > 0 ? 0xa5d8ff : 0xffffff;
      const enemyAlpha = enemy.freeze > 0 ? 0.9 : enemy.slow > 0 ? 0.72 : enemy.flash > 0 ? 0.85 : 1;
      // Kitsune's sheet pads ~6% empty under her feet (Canvas seat -0.955).
      const seatY = enemy.kind === 'boss' && enemy.bossId === 'kitsune' ? y + size * 0.045 : y;
      this.drawActorSprite(entry.sprite, frames, def, row, col, enemy.x, seatY, facing, size, Math.round(groundY(enemy.lane)), tint, enemyAlpha);
      entry.sprite.rotation = (enemy.bossAttack?.kind === 'demonicCyclone' || enemy.bossAttack?.kind === 'ashTempest')
        && enemy.bossAttack.time >= enemy.bossAttack.windup ? state.elapsed * 20 : 0;
      this.shadowFor(enemy.x, enemy.lane, size);
      // Chill tint wash + Calamity Echo aura (Canvas drawEnemy).
      const chillNow = chillStacksOf(enemy);
      if (chillNow > 0 || enemy.freeze > 0) {
        const tintStacks = enemy.freeze > 0 ? YUKI_FROSTBITE.maxStacks : chillNow;
        this.fxG.ellipse(enemy.x, y - size * 0.45, size * 0.34, size * 0.42)
          .fill({ color: 0x67e8f9, alpha: 0.1 + tintStacks * 0.045 });
      }
      if (enemy.calamityEcho && enemy.echoColor) {
        const echoPulse = 0.5 + Math.sin(state.elapsed * 4 + enemy.id) * 0.2;
        const echoColor = hexToNumber(enemy.echoColor);
        this.fxG.ellipse(enemy.x, y - size * 0.6, size * 0.42, size * 0.18)
          .stroke({ color: echoColor, width: 3, alpha: 0.35 * echoPulse });
        this.fxG.ellipse(enemy.x, y - size * 0.6, size * 0.42, size * 0.18)
          .fill({ color: echoColor, alpha: 0.18 * echoPulse });
      }
      // Windup telegraph ring + '!' (Canvas drawEnemy).
      if (enemy.state === 'windup' && enemy.freeze <= 0) {
        this.fxG.circle(enemy.x, y - size * 0.45, size * 0.52)
          .stroke({ color: 0xfb7185, width: 3, alpha: 0.65 + Math.sin(state.elapsed * 18) * 0.25 });
        this.takeBang('!', '#fb7185', 22, enemy.x, y - (enemy.heroId ? size + 62 : size * 0.82));
      }

      if (enemy.eliteAffix && enemy.kind !== 'boss') {
        const pulse = 0.72 + Math.sin(state.elapsed * 5.2 + enemy.id) * 0.22;
        this.groundG
          .ellipse(enemy.x, groundY(enemy.lane) + 4, 34, 11)
          .stroke({ color: ELITE_COLORS[enemy.eliteAffix], width: 2.5, alpha: 0.55 * pulse });
        // Elite micro-tag (Canvas gates it on rich effects = glow on).
        if (graphics.glowEnabled && this.tagCursor < this.tagPool.length) {
          const tag = this.tagPool[this.tagCursor];
          this.tagCursor += 1;
          tag.text = ELITE_LABELS[enemy.eliteAffix];
          tag.style.fontSize = 9;
          tag.style.fill = `#${ELITE_COLORS[enemy.eliteAffix].toString(16).padStart(6, '0')}`;
          tag.position.set(enemy.x, y - 104);
          tag.alpha = 0.92;
          tag.visible = true;
        }
      }

      this.drawEnemyPlate(state, enemy, y, size);

      // Phase-2 boss aura + Kurokage Phase 3 transition burst.
      if (enemy.kind === 'boss' && !enemy.dead) {
        const p2 = (enemy.bossPhase ?? 1) >= 2;
        if (p2) {
          const auraColor = enemy.bossId === 'dragononi' ? 0xc084fc
            : enemy.bossId === 'demongod' ? 0xfb7185
            : enemy.bossId === 'inferno' ? 0xfb923c
            : enemy.bossId === 'arachnid' ? 0xe879f9
            : 0xa855f7;
          const auraPulse = 0.48 + Math.sin(state.elapsed * 7 + enemy.id) * 0.22;
          this.fxG.ellipse(enemy.x, y - size * 0.42, size * 0.48, size * 0.52)
            .stroke({ color: auraColor, width: 3, alpha: 0.42 * auraPulse });
          this.fxG.ellipse(enemy.x, groundY(enemy.lane) + 4, size * 0.5, size * 0.14)
            .fill({ color: auraColor, alpha: 0.18 * auraPulse });
        }
        if (enemy.bossId === 'kurokage' && (enemy.bossTransition ?? 0) > 0 && (enemy.kurokagePhase ?? 1) === 3) {
          const tProg = Math.max(0, Math.min(1, enemy.bossTransition ?? 0));
          const ringR = size * (0.4 + (1 - tProg) * 1.4);
          this.fxG.circle(enemy.x, y - size * 0.5, ringR)
            .stroke({ color: 0xfde68a, width: 4, alpha: 0.8 * tProg });
          this.fxG.circle(enemy.x, y - size * 0.5, ringR * 0.6)
            .fill({ color: 0xfde68a, alpha: 0.2 * tProg });
        }
      }

      // Faceted freeze crystals (Canvas drawFreeze parity).
      if (enemy.freeze > 0) {
        const thaw = Math.max(0, Math.min(1, enemy.freeze * 1.6));
        const r = size * 0.34 * thaw;
        const cy = y - size * 0.42;
        this.fxG.moveTo(enemy.x, cy - r * 1.25)
          .lineTo(enemy.x + r * 0.72, cy - r * 0.2)
          .lineTo(enemy.x + r * 0.52, cy + r * 0.95)
          .lineTo(enemy.x - r * 0.55, cy + r * 0.92)
          .lineTo(enemy.x - r * 0.76, cy - r * 0.25)
          .closePath()
          .fill({ color: 0x7dd3fc, alpha: 0.32 * thaw })
          .stroke({ color: 0xe0f2fe, width: 2, alpha: 0.82 * thaw });
      }

      this.drawEnemyMarks(state, enemy, y, size, graphics);
    }
    for (const [id, entry] of this.enemySprites) {
      if (!seen.has(id)) {
        this.actorLayer.removeChild(entry.sprite);
        entry.sprite.destroy({ texture: false });
        this.enemySprites.delete(id);
      }
    }

    this.drawLevelUpBack(state, graphics);
    this.drawAlly(state);
    this.drawPassives(state, graphics);
    this.drawHero(state, graphics, overT);
    this.drawLevelUpFront(state);
    this.drawPlayerStatusFx(state);
    this.drawPet(state);
    this.drawEnemyOverheadMarks(state);
    this.drawSkillEffects(state, graphics);
    this.drawLatticeIndicators(state);
    this.drawDecoys(state);
    this.drawSpiritLantern(state);
    this.drawEnemyProjectiles(state);

    // Minion VFX bursts (real atlas sheets, additive).
    const bursts = state.minionVfxBursts ?? [];
    const burstStart = Math.max(0, bursts.length - this.burstPool.length);
    for (let i = 0; i < this.burstPool.length; i += 1) {
      const sprite = this.burstPool[i];
      const burst = bursts[burstStart + i];
      if (!burst) {
        sprite.visible = false;
        continue;
      }
      const def = MINION_VFX_ATLASES[burst.minionId];
      const frames = def ? this.requestFrames(def) : undefined;
      if (!frames) {
        sprite.visible = false;
        continue;
      }
      const progress = Math.max(0, Math.min(0.999, burst.duration > 0 ? burst.time / burst.duration : 0));
      const tex = frameAt(frames, BURST_DEF_LIKE, burst.row, Math.floor(progress * 4));
      const cfg = MINION_CONFIGS[burst.minionId];
      const burstSize = burst.size * (graphics.glowEnabled ? 0.92 : 0.72);
      const cw = tex.frame.width || tex.width;
      const ch = tex.frame.height || tex.height;
      sprite.texture = tex;
      sprite.scale.set((burstSize / cw) * burst.facing, burstSize / ch);
      sprite.position.set(burst.x, groundY(burst.lane) - (cfg?.aerial ? 20 : 0) - burst.size * 0.42);
      sprite.alpha = progress < 0.72 ? 0.92 : Math.max(0, ((1 - progress) / 0.28) * 0.92);
      sprite.visible = true;
    }

    this.drawBurstFx(state);

    // Particles from the pre-allocated soft-circle pool (Graphics circles only
    // for overflow beyond the pool).
    const particles = state.particles;
    const pooledCount = Math.min(particles.length, this.particlePool.length);
    for (let i = 0; i < pooledCount; i += 1) {
      const p = particles[i];
      const sprite = this.particlePool[i];
      const lifeRatio = p.max > 0 ? Math.max(0, Math.min(1, p.life / p.max)) : 0;
      const diameter = Math.max(2, p.size * (0.5 + lifeRatio * 0.5) * 2);
      sprite.tint = hexToNumber(p.color);
      sprite.scale.set(diameter / 64);
      sprite.position.set(p.x, p.y);
      sprite.alpha = 0.55 * lifeRatio + 0.1;
      sprite.blendMode = graphics.glowEnabled ? 'add' : 'normal';
      sprite.visible = true;
    }
    for (let i = pooledCount; i < this.particlePool.length; i += 1) this.particlePool[i].visible = false;
    for (let i = pooledCount; i < particles.length; i += 1) {
      const p = particles[i];
      const lifeRatio = p.max > 0 ? Math.max(0, Math.min(1, p.life / p.max)) : 0;
      this.fxG.circle(p.x, p.y, Math.max(1, p.size * (0.5 + lifeRatio * 0.5))).fill({
        color: hexToNumber(p.color),
        alpha: 0.55 * lifeRatio + 0.1,
      });
    }

    // Pooled floating damage texts (guard style mutations to skip Pixi v8 glyph re-rasterization).
    for (let i = 0; i < this.textPool.length; i += 1) {
      const text = this.textPool[i];
      const ft = graphics.damageNumbers ? state.texts[i] : undefined;
      if (!ft) {
        text.visible = false;
        continue;
      }
      const ratio = ft.maxLife ? Math.max(0, Math.min(1, ft.life / ft.maxLife)) : 1;
      const fontSize = ft.tier === 'ultimate' ? 30 : ft.tier === 'crit' ? 24 : ft.tier === 'elemental' ? 19 : 15;
      text.visible = true;
      if (text.text !== ft.text) text.text = ft.text;
      if (text.style.fontSize !== fontSize) text.style.fontSize = fontSize;
      if (text.style.fill !== ft.color) text.style.fill = ft.color;
      text.position.set(ft.x, ft.y);
      text.alpha = 0.35 + ratio * 0.65;
    }

    this.drawBossAttackLabel(state);
    this.drawScreenOverlays(state, graphics);

    this.hideTail(this.effectPool, this.effectCursor);
    this.hideTail(this.bossPool, this.bossCursor);
    this.hideTail(this.markPool, this.markCursor);
    this.hideTail(this.passivePool, this.passiveCursor);
    this.hideTail(this.tagPool, this.tagCursor);
    this.hideTail(this.coinPool, this.coinCursor);
    this.hideTail(this.ghostPool, this.ghostCursor);
    this.hideTail(this.portraitPool, this.portraitCursor);
    this.hideTail(this.bangPool, this.bangCursor);
    this.hideTail(this.labelPool, this.labelCursor);
    this.hideTail(this.screenTextPool, this.screenTextCursor);
  }

  /**
   * Ambient backdrop particles (Canvas `BossBackdropParticles.renderBack/Front`):
   * pooled soft-circle sprites tinted per kind — an approximation of the
   * per-kind Canvas shapes, but the same drift/population/density gating.
   * Stage tint overlays (haze/eclipse/flash) are not reproduced.
   */
  private drawBackdropParticles(
    graphics: GraphicsSettings,
    bp: BossBackdropParticles | null | undefined,
    shakeX: number,
    shakeY: number,
  ): void {
    this.frontLayer.position.set(shakeX, shakeY);
    const hideAll = () => {
      for (const sp of this.backParticlePool) sp.visible = false;
      for (const sp of this.frontParticlePool) sp.visible = false;
    };
    if (!bp) {
      hideAll();
      return;
    }
    const density = ambientParticleDensity(graphics.ambientParticles);
    if (density <= 0) {
      hideAll();
      return;
    }
    const step = density < 0.75 ? 2 : 1;
    const pool = bp.poolForRender;
    const place = (sprite: Sprite, particle: BackdropParticle) => {
      const colors = BACKDROP_KIND_COLORS[particle.kind];
      sprite.tint = colors ? colors[particle.colorIndex % colors.length] : 0xffffff;
      let diameter = particle.size * 2;
      if (particle.kind === 'mistBand' || particle.kind === 'voidMist') diameter *= 3;
      diameter = Math.min(240, Math.max(2, diameter));
      sprite.scale.set(diameter / 64);
      sprite.position.set(particle.x, particle.y);
      sprite.rotation = particle.rotation;
      sprite.alpha = particle.alpha;
      sprite.blendMode = BACKDROP_ADDITIVE_KINDS.has(particle.kind) ? 'add' : 'normal';
      sprite.visible = true;
    };

    let cursor = 0;
    const backCount = bp.activeBackCount;
    for (let i = 0; i < backCount && cursor < this.backParticlePool.length; i += step) {
      const particle = pool[i];
      if (!particle?.active || particle.alpha <= 0.01) continue;
      place(this.backParticlePool[cursor], particle);
      cursor += 1;
    }
    this.hideTail(this.backParticlePool, cursor);

    cursor = 0;
    const end = backCount + bp.activeFrontCount;
    for (let i = backCount; i < end && cursor < this.frontParticlePool.length; i += step) {
      const particle = pool[i];
      if (!particle?.active || particle.alpha <= 0.01) continue;
      place(this.frontParticlePool[cursor], particle);
      cursor += 1;
    }
    this.hideTail(this.frontParticlePool, cursor);
  }

  /** Frostbite + Ignite overhead marks (always visible for gameplay readability). */
  private drawEnemyMarks(state: GameState, enemy: EnemyStateData, feetY: number, size: number, _graphics: GraphicsSettings): void {
    const markSize = size * 0.66;
    const breatheAlpha = (held: boolean) =>
      held ? MARK_TONE.breatheDepth * (0.5 + 0.5 * Math.sin(state.elapsed * Math.PI * 2 * MARK_TONE.breatheHz)) : 0;

    const chillStacks = chillStacksOf(enemy);
    const frozenSolid = enemy.freeze > 0;
    if (chillStacks > 0 || frozenSolid) {
      const held = !frozenSolid && chillStacks <= MARK_TONE.breatheMaxStacks;
      const frame = frostbiteMarkFrame(chillStacks, frozenSolid, state.elapsed * 1000, !held);
      const frames = this.requestFrames(YUKI_FROSTBITE_MARK_ATLAS);
      const sprite = frame !== null && frames ? this.take(this.markPool, this.markCursor) : undefined;
      if (sprite && frames && frame !== null) {
        this.markCursor += 1;
        const tex = frameAt(frames, YUKI_FROSTBITE_MARK_ATLAS, Math.floor(frame / 4), frame % 4);
        sprite.anchor.set(0.5, 1);
        this.drawCentered(sprite, tex, enemy.x, feetY - markSize / 2, markSize, markSize, 1,
          MARK_TONE.stackAlpha - breatheAlpha(held), frozenSolid ? 'add' : 'normal');
        sprite.anchor.set(0.5, 1);
        sprite.position.set(enemy.x, feetY);
      }
    }

    const igniteStacks = igniteStacksOf(enemy);
    if (igniteStacks > 0) {
      const held = igniteStacks <= MARK_TONE.breatheMaxStacks;
      const frame = igniteMarkFrame(igniteStacks, state.elapsed * 1000, !held);
      const frames = this.requestFrames(REN_IGNITE_MARK_ATLAS);
      const sprite = frame !== null && frames ? this.take(this.markPool, this.markCursor) : undefined;
      if (sprite && frames && frame !== null) {
        this.markCursor += 1;
        const tex = frameAt(frames, REN_IGNITE_MARK_ATLAS, Math.floor(frame / 4), frame % 4);
        this.drawCentered(sprite, tex, enemy.x, feetY - markSize / 2, markSize, markSize, 1,
          MARK_TONE.stackAlpha - breatheAlpha(held), 'normal');
        sprite.anchor.set(0.5, 1);
        sprite.position.set(enemy.x, feetY);
      }
    }
  }

  /**
   * Boss attack-atlas flourishes. The Samurai placements mirror Canvas
   * `drawBossAttackAtlasEffects`; other bosses use the same generic strike
   * placement (their Canvas choreography is per-kind bespoke — see handoff).
   */
  private drawBossFlourishes(state: GameState, graphics: GraphicsSettings): void {
    const place = (
      def: EffectAtlasDefinition,
      frame: number,
      x: number,
      y: number,
      size: number,
      opacity: number,
      facing: number,
      anchor: number,
      additive: boolean,
    ) => {
      const sprite = this.take(this.bossPool, this.bossCursor);
      if (!sprite) return;
      const frames = this.requestFrames(def);
      if (!frames) return;
      this.bossCursor += 1;
      const cols = def.columns || 4;
      const clamped = Math.max(0, Math.min(frames.length - 1, Math.floor(frame)));
      const tex = frames[clamped % frames.length];
      void cols;
      const destH = size;
      const destW = size;
      // Black-matte sheets (Arachnid/Kurokage) shrink like Canvas mobileFxScale.
      const shrink = additive && !graphics.glowEnabled ? 0.72 : 1;
      sprite.anchor.set(0.5, 1);
      this.drawCentered(sprite, tex, x, y + destH * (1 - anchor) * shrink, destW * shrink, destH * shrink,
        facing, clamp01(opacity), additive ? 'add' : 'normal');
      sprite.anchor.set(0.5, 1);
      sprite.position.set(x, y + destH * (1 - anchor) * shrink);
    };

    for (const enemy of state.enemies) {
      if (enemy.kind !== 'boss' || enemy.dead) continue;
      const attack = enemy.bossAttack;
      if (!attack) continue;
      const def = bossAtlasForKind(attack.kind);
      if (!def) continue;
      const additive = def.asset.includes('arachnid') || def.asset.includes('kurokage');
      const ground = groundY(enemy.lane);
      const active = attack.time - attack.windup;
      const when = Math.max(0.001, attack.duration - attack.windup);

      if (attack.kind === 'shrineSlammer') {
        const impact = attack.windup + 0.55;
        const ty = groundY(attack.targetLane);
        if (attack.time < attack.windup) {
          place(def, 0, attack.targetX, ty, 300, 0.25 + clamp01(attack.time / attack.windup) * 0.35, 1, 0.78, additive);
        } else if (attack.time < impact) {
          place(def, 1, attack.targetX, ty, 310, 0.65, 1, 0.78, additive);
        } else {
          place(def, bossAtlasFrame(attack.time - impact, attack.duration - impact, 2, 15), attack.targetX, ty, 340, 0.9, 1, 0.78, additive);
        }
      } else if (attack.kind === 'cataclysmicShatter') {
        if (active < 0) {
          place(def, 0, GAME_WIDTH / 2, groundY(1), 340, 0.25 + clamp01(attack.time / attack.windup) * 0.45, 1, 0.78, additive);
        } else {
          place(def, bossAtlasFrame(active, when, 1, 15), GAME_WIDTH / 2, groundY(1), 480, 0.9, 1, 0.78, additive);
        }
      } else if (attack.kind === 'hellFlameGroundPound') {
        if (active < 0) place(def, 0, enemy.x, ground, 230, 0.35, attack.facing, 0.78, additive);
        for (const hazard of state.bossHazards) {
          if (hazard.kind !== 'firePillar') continue;
          const local = hazard.time - hazard.delay;
          if (local < 0 || local >= hazard.duration) continue;
          place(def, bossAtlasFrame(local, hazard.duration),
            hazard.x, groundY(Math.max(0, hazard.lane)), 190,
            0.88 * (1 - clamp01(local / hazard.duration) * 0.25), 1, 0.78, additive);
        }
      } else if (attack.kind === 'kanaboCleave') {
        if (active < 0) continue;
        place(def, bossAtlasFrame(active, when),
          Math.max(60, Math.min(GAME_WIDTH - 60, enemy.x + attack.facing * 72)), ground, 310, 0.9, attack.facing, 0.72, additive);
      } else if (attack.kind === 'corruptedCharge') {
        place(def, active < 0 ? 0 : bossAtlasFrame(active, when),
          enemy.x + attack.facing * 35, ground, 310, active < 0 ? 0.35 : 0.9, attack.facing, 0.82, additive);
      } else {
        // Generic strike placement for the remaining boss families.
        place(def, active < 0 ? 0 : bossAtlasFrame(active, when),
          Math.max(60, Math.min(GAME_WIDTH - 60, enemy.x + attack.facing * 72)), ground, 330,
          active < 0 ? 0.35 : 0.9, attack.facing, 0.78, additive);
      }
    }
  }

  /** Story companion ally with state-sheet downed/knock poses, ring, plate. */
  private drawAlly(state: GameState): void {
    if (!state.ally) {
      if (this.allySprite) this.allySprite.visible = false;
      return;
    }
    const ally = state.ally;
    const cfg = CHARACTERS[ally.char];
    const allyDef = ATLASES[ally.char];
    const allyY = groundY(ally.lane);
    const size = Math.round(HERO_RENDER_SIZE * 0.92);
    const isDowned = ally.aiState === 'downed';
    const assistReady = !isDowned && ally.assistCd <= 0;

    // Ground ring (Canvas drawAlly ellipse).
    this.groundG.ellipse(ally.x, allyY + 2, assistReady ? 42 : 38, 10)
      .fill({ color: isDowned ? 0x475569 : 0x060c18, alpha: isDowned ? 0.28 : 0.34 });
    this.groundG.ellipse(ally.x, allyY + 2, assistReady ? 42 : 38, 10)
      .stroke({ color: hexToNumber(cfg.color), width: assistReady ? 2.5 : 2, alpha: isDowned ? 0.45 : 0.7 });

    const stateMeta = STATE_ATLASES[ally.char];
    const pickSheet = (): {
      frames: Texture[];
      def: AtlasDefinition | StateAtlasDefinition;
      row: number;
      col: number;
    } | undefined => {
      if (stateMeta && (isDowned || ally.hurtTimer > 0)) {
        const frames = this.requestFrames(stateMeta);
        if (frames) {
          return isDowned
            ? { frames, def: stateMeta, row: stateMeta.rowMap.death, col: stateMeta.columns - 1 }
            : { frames, def: stateMeta, row: stateMeta.rowMap.knock, col: 0 };
        }
      }
      const frames = this.requestFrames(allyDef);
      if (!frames) return undefined;
      let row = allyDef.rowMap.idle;
      let col = Math.floor(state.elapsed * 4.5) % (allyDef.columns || 4);
      if (ally.attack) {
        row = ally.attack.kind === 'assist' ? allyDef.rowMap.special : allyDef.rowMap.attack;
        col = Math.min((allyDef.columns || 4) - 1,
          Math.floor((ally.attack.time / Math.max(0.05, ally.attack.duration)) * (allyDef.columns || 4)));
      } else if (ally.moving) {
        row = allyDef.rowMap.run;
        col = Math.floor(state.elapsed * 9) % (allyDef.columns || 4);
      }
      return { frames, def: allyDef, row, col };
    };

    const picked = pickSheet();
    if (picked) {
      if (!this.allySprite) {
        this.allySprite = new Sprite(picked.frames[0]);
        this.allySprite.anchor.set(0.5, 1);
        this.actorLayer.addChild(this.allySprite);
      }
      const blink = ally.inv > 0 && Math.floor(state.elapsed * 18) % 2;
      const alpha = isDowned ? 0.72 : blink ? 0.6 : 1;
      this.drawActorSprite(
        this.allySprite, picked.frames, picked.def, picked.row, picked.col,
        ally.x, allyY, ally.facing, size, Math.round(allyY),
        isDowned ? 0xb8c4d4 : 0xffffff, alpha,
      );

      // Nameplate: label + HP bar (Canvas drawAlly).
      const barW = 58;
      const topY = allyY - size - 14 + (isDowned ? 30 : 0);
      const pct = Math.max(0, Math.min(1, ally.hp / Math.max(1, ally.maxHp)));
      this.fxG.rect(ally.x - barW / 2, topY, barW, 5).fill({ color: 0x060c18, alpha: 0.78 });
      this.fxG.rect(ally.x - barW / 2, topY, barW * pct, 5)
        .fill({ color: isDowned ? 0xef4444 : pct < 0.35 ? 0xf59e0b : hexToNumber(cfg.color), alpha: 1 });
      if (this.tagCursor < this.tagPool.length) {
        const tag = this.tagPool[this.tagCursor];
        this.tagCursor += 1;
        tag.text = isDowned ? `${cfg.name.toUpperCase()} · FALLEN` : `${cfg.name.toUpperCase()} · LV${ally.level}`;
        tag.style.fontSize = 10;
        tag.style.fill = isDowned ? '#f87171' : cfg.color;
        tag.position.set(ally.x, topY - 4);
        tag.alpha = 1;
        tag.visible = true;
      }
    }
  }

  /** Hero passives: Shadow Soldiers, Hana petals, Clover Motes, bursts. */
  private drawPassives(state: GameState, graphics: GraphicsSettings): void {
    const stepFrame = (ms: number, durs: readonly number[]): number => {
      let acc = 0;
      for (let k = 0; k < durs.length; k += 1) {
        acc += durs[k];
        if (ms < acc) return k;
      }
      return durs.length - 1;
    };
    const placePassive = (
      def: AtlasDefinition, row: number, col: number,
      x: number, y: number, w: number, h: number, facing: number, alpha: number, zIndex: number,
    ) => {
      const sprite = this.take(this.passivePool, this.passiveCursor);
      if (!sprite) return;
      const frames = this.requestFrames(def);
      if (!frames) return;
      this.passiveCursor += 1;
      const tex = frameAt(frames, def, row, col);
      this.drawCentered(sprite, tex, x, y, w, h, facing, alpha, 'normal', zIndex);
    };

    // Gwyn's Shadow Soldiers (+ pale domain ring).
    const soldiers = state.shadowSoldiers ?? [];
    if (soldiers.length > 0 || (state.char === 'gwyn' && (state.player.gwynDomainTimer ?? 0) > 0)) {
      const domainOn = (state.player.gwynDomainTimer ?? 0) > 0;
      if (domainOn) {
        const py = groundY(state.player.laneY ?? state.player.lane) - state.player.jump;
        this.groundG.ellipse(state.player.x, py - 4, 96, 22)
          .fill({ color: 0x040c18, alpha: 0.45 });
        this.groundG.ellipse(state.player.x, py - 4, 96, 22)
          .stroke({ color: 0x22d3ee, width: 2.5, alpha: 0.72 });
      }
      for (const unit of soldiers) {
        const scale = domainOn ? 1.16 : 1;
        const ms = Math.max(0, unit.phaseTime * 1000);
        let row: number;
        let col: number;
        if (unit.phase === 'spawn') { row = 0; col = stepFrame(ms, [110, 100, 120, 150]); }
        else if (unit.phase === 'chase') { row = 1; col = stepFrame(ms % 410, [100, 100, 100, 110]); }
        else if (unit.phase === 'attack') { row = 2; col = stepFrame(ms, [110, 90, 110, 120]); }
        else { row = 3; col = stepFrame(ms, [100, 100, 120, 140]); }
        const gy = groundY(unit.lane);
        placePassive(GWYN_PASSIVE, row, col, unit.x, gy - 60 * scale, 120 * scale, 120 * scale,
          unit.facing, unit.phase === 'death' && col === 3 ? 0.55 : 1, Math.round(gy));
      }
    }

    // Hana's Blossom Ward petals.
    for (const pt of state.hanaPetals ?? []) {
      const row = pt.phase === 'spawn' ? 0 : pt.phase === 'drift' ? 1 : pt.phase === 'lock' ? 2 : 3;
      const col = Math.min(3, Math.floor(pt.phaseTime * (pt.phase === 'drift' ? 6 : 9)) % 4);
      const gy = groundY(pt.lane);
      const y = gy - 56 + Math.sin(state.elapsed * 3.8 + pt.id) * 6;
      placePassive(HANA_PASSIVE, row, col, pt.x, y, 96, 96, 1, 1, Math.round(gy));
    }

    // Asta's Clover Motes (back/front Canvas layers approximated in one pass).
    for (const mote of state.cloverMotes ?? []) {
      const cell = cloverMoteCellIndex(mote);
      const bobY = mote.phase === 'idle' ? Math.sin(mote.phaseTime * 5.6) * 6 : 0;
      const popY = mote.phase === 'spawn' ? -12 * Math.min(1, mote.phaseTime / 0.35) : 0;
      const drawSize = mote.phase === 'burst' ? 148 : 88;
      const gy = groundY(mote.lane);
      const facing = mote.phase === 'magnet' && mote.facing < 0 ? -1 : 1;
      placePassive(ASTA_PASSIVE, Math.floor(cell / 4), cell % 4, mote.x, gy - 46 + bobY + popY,
        drawSize, drawSize, facing, 1, Math.round(gy) + (mote.phase === 'idle' ? -1 : 1));
    }

    // Lumi's Spirit Flower bursts.
    for (const b of state.spiritFlowerBursts ?? []) {
      const cell = spiritFlowerBurstCell(b.time);
      const drawSize = cell >= 12 ? 156 : 112;
      const gy = groundY(b.lane);
      placePassive(LUMI_PASSIVE, Math.floor(cell / 4), cell % 4, b.x, gy - 58, drawSize, drawSize, 1, 1, Math.round(gy));
    }

    // Vexa's Hex bursts (always visible; scaled slightly down with glow off).
    const hexScale = graphics.glowEnabled ? 1 : 0.82;
    for (const b of state.hexBursts ?? []) {
      const cell = hexBurstCell(b.time);
      const drawSize = (cell >= 12 ? 168 : 118) * hexScale;
      const gy = groundY(b.lane);
      placePassive(VEXA_PASSIVE, Math.floor(cell / 4), cell % 4, b.x, gy - 62, drawSize, drawSize, 1, 1, Math.round(gy));
    }
  }

  /** Player hero: state sheets, cast sheets, auras — mirrors Canvas drawPlayer. */
  private drawHero(state: GameState, graphics: GraphicsSettings, overT: number): void {
    const player = state.player;
    const character = CHARACTERS[state.char];
    const atlas = ATLASES[state.char];
    const bodyScale = heroBodyScale(character);
    const size = HERO_RENDER_SIZE;

    const laneY = player.laneY ?? player.lane;
    const hopProgress = (player.laneHop ?? 0) > 0
      ? Math.min(1, Math.max(0, 1 - (player.laneHop ?? 0) / LANE_HOP_DURATION))
      : 0;
    const hopArc = (player.laneHop ?? 0) > 0 ? Math.sin(hopProgress * Math.PI) * LANE_HOP_HEIGHT : 0;
    const knockDip = state.char === 'lumi'
      ? Math.min(1, Math.max(0, (player.knockTimer ?? 0) / PLAYER_KNOCKBACK.duration))
      : 0;
    const hover = state.char === 'lumi' ? (12 + Math.sin(state.elapsed * 3.2) * 3) * (1 - knockDip) : 0;
    const y = groundY(laneY) - player.jump - hopArc - hover;
    const hoverCenterLift = state.char === 'lumi' ? (size * (bodyScale - 1)) / 2 : 0;

    // Yuki's Hexagonal Ice Barrier ward (behind the sprite, ground layer).
    if ((player.frostBarrier ?? 0) > 0) {
      const wardPulse = 0.75 + Math.sin(state.elapsed * 5) * 0.12;
      const cy = y - size * 0.42;
      const pts: number[] = [];
      for (let side = 0; side < 6; side += 1) {
        const a = (side * Math.PI) / 3 + Math.PI / 6;
        pts.push(player.x + Math.cos(a) * size * 0.58, cy + Math.sin(a) * size * 0.58);
      }
      this.groundG.poly(pts).fill({ color: 0x38bdf8, alpha: 0.1 * wardPulse });
      this.groundG.poly(pts).stroke({ color: 0x7dd3fc, width: 3, alpha: 0.5 * wardPulse });
    }

    // Base row/col (Canvas drawPlayer ordering).
    let row = atlas.rowMap.idle;
    let frame = Math.floor(state.elapsed * 3) % atlas.columns;
    if (player.attack) {
      const special = player.attack.kind === 'ultimate'
        || (state.char === 'zeko' && player.attack.kind !== 'light' && player.attack.kind !== 'heavy');
      const yukiSkillRow = state.char === 'yuki' ? YUKI_SKILL_POSE_ROWS[player.attack.kind] : undefined;
      row = yukiSkillRow ?? (special ? atlas.rowMap.special : atlas.rowMap.attack);
      frame = Math.min(3, Math.floor((player.attack.time / player.attack.duration) * atlas.columns));
    } else if (player.moving) {
      row = atlas.rowMap.run;
      frame = Math.floor(state.elapsed * 10) % atlas.columns;
    }
    if (state.char === 'theo' && player.guardTimer > 0 && !player.attack) {
      row = atlas.rowMap.idle;
      frame = 1;
    }

    const stateMeta = STATE_ATLASES[state.char];
    const useActionJumpRow = (state.char === 'gwyn' || state.char === 'asta')
      && !player.attack
      && (player.hurtT ?? 0) <= 0
      && !state.over
      && (player.jump > 0 || (player.laneHop ?? 0) > 0);
    if (useActionJumpRow) {
      row = 2;
      frame = player.jumpVy > 220 ? 0 : player.jumpVy > 40 ? 1 : player.jumpVy > -120 ? 2 : 3;
    }
    const statePick = stateMeta && !heroPoseOverride(state) && !useActionJumpRow
      ? pickHeroState(
          {
            hp: player.hp,
            maxHp: player.maxHp,
            hurtT: player.hurtT ?? 0,
            jump: player.jump,
            jumpVy: player.jumpVy,
            laneHop: (player.laneHop ?? 0) > 0 ? hopProgress : undefined,
            attacking: Boolean(player.attack),
            moving: player.moving,
            over: state.over,
            victory: state.victory,
            elapsed: state.elapsed,
          },
          overT,
        )
      : null;

    const spinCast = state.char === 'zeko'
      ? state.effects.find((effect) => effect.kind === 'stormbellSpin' && !effect.hostile)
      : undefined;
    const spinProgress = spinCast ? Math.min(1, spinCast.time / spinCast.duration) : 0;

    // Sheet selection in Canvas precedence order.
    let frames: Texture[] | undefined;
    let def: AtlasDefinition | StateAtlasDefinition = atlas;
    let useRow = row;
    let useCol = frame;
    let drawX = player.x;
    let drawY = y + hoverCenterLift;
    let mulScale = bodyScale;
    let usingStateSheet = false;

    const joruxSkillsFrames = state.char === 'jorux' && player.attack
      ? this.requestFrames(JORUX_SKILLS_ATLAS)
      : undefined;
    const joruxUltSeq = state.char === 'jorux' && player.attack?.kind === 'ultimate' ? state.joruxUltSeq : undefined;
    const ultPose = joruxUltSeq && joruxSkillsFrames ? joruxUltPose(joruxUltSeq, player.attack?.time ?? 0) : undefined;
    const joruxBasicCell = state.char === 'jorux' && player.attack ? joruxBasicPose(player.attack) : undefined;
    const joruxCastRow = state.char === 'jorux' && player.attack
      ? JORUX_SKILL_CAST_ROWS[player.attack.kind]
      : undefined;

    if (ultPose && joruxSkillsFrames && joruxUltSeq) {
      frames = joruxSkillsFrames;
      def = JORUX_SKILLS_ATLAS as AtlasDefinition;
      useRow = ultPose.row;
      useCol = ultPose.col;
      drawX = ultPose.x;
      drawY = ultPose.y;
    } else if (joruxBasicCell && joruxSkillsFrames) {
      frames = joruxSkillsFrames;
      def = JORUX_SKILLS_ATLAS as AtlasDefinition;
      useRow = joruxBasicCell.row;
      useCol = joruxBasicCell.col;
      drawY = y;
    } else if (statePick && stateMeta) {
      const stateFrames = this.requestFrames(stateMeta);
      if (stateFrames) {
        frames = stateFrames;
        def = stateMeta;
        useRow = stateMeta.rowMap[statePick.slot];
        useCol = statePick.frame;
        usingStateSheet = true;
      }
    }
    if (!frames && joruxCastRow !== undefined && joruxSkillsFrames) {
      frames = joruxSkillsFrames;
      def = JORUX_SKILLS_ATLAS as AtlasDefinition;
      useRow = joruxCastRow;
      drawY = y;
    }
    if (!frames) {
      // Base-sheet branch with dedicated cast sheets.
      const attack = player.attack;
      const astaUlt = state.char === 'asta' && attack?.kind === 'ultimate';
      const astaSkillRow = state.char === 'asta' && attack
        ? (attack.kind === 'herbTonicToss' ? 0 : attack.kind === 'vineWard' ? 1 : attack.kind === 'cloverBreeze' ? 2 : undefined)
        : undefined;
      const yukiNewRow = state.char === 'yuki' && attack ? YUKI_NEW_SKILL_POSE_ROWS[attack.kind] : undefined;
      const yukiPoseFrames = yukiNewRow !== undefined ? this.requestFrames(YUKI_SKILL_POSES) : undefined;

      if (astaUlt && attack) {
        const f = this.requestFrames(ASTA_ULT_CAST);
        if (f) {
          const f16 = sanctuaryFrameAt(attack.time);
          const liftY = f16 === 4 ? -28 : f16 === 5 ? -46 : f16 === 6 ? -36 : f16 === 7 ? -16 : 0;
          frames = f; def = ASTA_ULT_CAST;
          useRow = Math.floor(f16 / 4); useCol = f16 % 4; drawY = y + liftY;
        }
      } else if (astaSkillRow !== undefined && attack) {
        const f = this.requestFrames(ASTA_SKILLS);
        if (f) {
          frames = f; def = ASTA_SKILLS; useRow = astaSkillRow;
          useCol = Math.min(3, Math.floor((attack.time / Math.max(0.05, attack.duration)) * 4));
        }
      } else if (state.char === 'gwyn' && attack?.kind === 'ultimate') {
        const f = this.requestFrames(GWYN_ULT_CAST);
        if (f) {
          const f16 = legionFrameAt(attack.time);
          const liftY = f16 === 2 ? -64 : f16 === 3 ? -86 : f16 === 4 ? -32 : 0;
          frames = f; def = GWYN_ULT_CAST;
          useRow = Math.floor(f16 / 4); useCol = f16 % 4; drawY = y + liftY;
        }
      } else if (state.char === 'gwyn' && attack && (
        attack.kind === 'sovereignsAuthority' || attack.kind === 'shadowExchange' || attack.kind === 'paleDomain'
      )) {
        const f = this.requestFrames(GWYN_SKILLS);
        if (f) {
          frames = f; def = GWYN_SKILLS;
          useRow = attack.kind === 'sovereignsAuthority' ? 0 : attack.kind === 'shadowExchange' ? 1 : 2;
          useCol = Math.min(3, Math.floor((attack.time / Math.max(0.05, attack.duration)) * 4));
        }
      } else if (yukiPoseFrames && yukiNewRow !== undefined && attack) {
        frames = yukiPoseFrames; def = YUKI_SKILL_POSES; useRow = yukiNewRow;
        useCol = attack.kind === 'blizzardTempest' ? Math.floor(attack.time * 5.2) % 4 : frame;
      }
      if (!frames) {
        frames = this.requestFrames(atlas);
        def = atlas;
        useRow = row;
        useCol = frame;
        // Yuki's ult casts read small on the base sheet until the pose sheet lands.
        if (!yukiPoseFrames && state.char === 'yuki' && attack?.kind === 'ultimate') {
          mulScale = bodyScale * YUKI_ULT_SPRITE_SCALE;
        }
      }
    }

    if (frames) {
      if (!this.heroSprite) {
        this.heroSprite = new Sprite(frames[0]);
        this.heroSprite.anchor.set(0.5, 1);
        this.actorLayer.addChild(this.heroSprite);
      }
      const heroFacing: 1 | -1 = player.facing >= 0 ? 1 : -1;
      const flicker = !state.over && player.inv > 0 && Math.floor(state.elapsed * 20) % 2;
      const tint = !usingStateSheet && (player.hurtT ?? 0) > 0 ? 0xff9a8a : 0xffffff;
      const sprite = this.heroSprite;
      if (spinCast) {
        // Stormbell tumble: rotate about his own middle (Canvas spin transform).
        sprite.anchor.set(0.5, 0.5);
        this.drawActorSprite(sprite, frames, def, useRow, useCol, drawX, drawY - (size * mulScale) / 2,
          heroFacing, size, Math.round(laneY) + 1, tint, flicker ? 0.42 : 1, mulScale);
        sprite.rotation = -spinProgress * Math.PI * 2;
      } else {
        sprite.rotation = 0;
        sprite.anchor.set(0.5, 1);
        this.drawActorSprite(sprite, frames, def, useRow, useCol, drawX, drawY,
          heroFacing, size, Math.round(laneY) + 1, tint, flicker ? 0.42 : 1, mulScale);
      }
      this.shadowFor(player.x, laneY, size);
    } else if (this.heroSprite) {
      this.heroSprite.visible = false;
    }

    // Zeko Momentum aura: halo fill + orbiting stack sparks (simplified Canvas arcs).
    if (state.char === 'zeko' && player.momentum > 0) {
      const stacks = Math.min(6, player.momentum);
      const intensity = stacks / 6;
      const flickerMul = player.momentumTimer <= 0.6 ? 0.55 + 0.45 * Math.sin(state.elapsed * 36) : 1;
      const cy = y - size * 0.42;
      const radius = size * (0.34 + 0.16 * intensity);
      this.fxG.circle(player.x, cy, radius * 1.5).fill({
        color: stacks >= 6 ? 0xfde68a : 0x67e8f9,
        alpha: (0.05 + 0.12 * intensity) * flickerMul,
      });
      const sparkCount = stacks * 2;
      for (let spark = 0; spark < sparkCount; spark += 1) {
        const angle = state.elapsed * (2.2 + intensity * 1.8) + spark * 2.399963;
        this.fxG.circle(
          player.x + Math.cos(angle) * radius * 1.12,
          cy + Math.sin(angle) * radius * 0.82,
          1.6 + 1.4 * intensity,
        ).fill({ color: stacks >= 6 ? 0xfde68a : 0x67e8f9, alpha: (0.35 + 0.5 * intensity) * flickerMul });
      }
    }

    // Theo's Seismic Counter brace glow.
    if (state.char === 'theo' && player.guardTimer > 0) {
      const cy = y - 62;
      this.fxG.moveTo(player.x + Math.cos(-1.2) * 44, cy + Math.sin(-1.2) * 44)
        .arc(player.x, cy, 44, -1.2, 1.2).stroke({
          color: 0x6ee7b7, width: 5, alpha: 0.5 + clamp01(player.guardTimer) * 0.5,
        });
      const braceX2 = player.x + 9 * (player.facing >= 0 ? 1 : -1);
      this.fxG.moveTo(braceX2 + Math.cos(-1.1) * 31, cy + Math.sin(-1.1) * 31)
        .arc(braceX2, cy, 31, -1.1, 1.1).stroke({
          color: 0x6ee7b7, width: 5, alpha: 0.5 + clamp01(player.guardTimer) * 0.5,
        });
    }

    // Melee swoosh arc (Canvas draws it for non-Lumi basics/ult casts).
    if (player.attack && (player.attack.kind === 'light' || player.attack.kind === 'heavy' || player.attack.kind === 'ultimate')
      && (state.char !== 'lumi' || player.attack.kind === 'ultimate')) {
      const attack = player.attack;
      const progress = clamp01(attack.time / Math.max(0.001, attack.duration));
      const radius = attack.kind === 'ultimate' ? 55 + progress * 150
        : attack.kind === 'heavy' ? 8 * 12 : character.range * 0.72;
      const start = player.facing >= 0 ? -1.15 : Math.PI - 1.15;
      // moveTo the arc start first: Pixi keeps a current point seeded from the
      // previous shape, and arc() would lineTo-connect from it (screen-wide
      // stray line from the last-drawn enemy plate to the swoosh).
      this.fxG.moveTo(player.x + Math.cos(start) * radius, y - 72 + Math.sin(start) * radius)
        .arc(player.x, y - 72, radius, start, start + 2.3).stroke({
        color: hexToNumber(character.color),
        width: attack.kind === 'ultimate' ? 10 : attack.kind === 'heavy' ? 8 : 5,
        alpha: Math.max(0, 1 - progress) * 0.85,
      });
    }
    void graphics;
  }

  /** Pet companion incl. 1×1 single-portrait stage pets (mirrors Canvas drawPet). */
  private drawPet(state: GameState): void {
    if (!state.pet) {
      if (this.petSprite) this.petSprite.visible = false;
      return;
    }
    const pet = state.pet;
    const cfg = PET_CONFIGS[pet.id as PetId];
    if (!cfg?.atlas) return;
    const size = HERO_RENDER_SIZE * cfg.scale;
    const bob = Math.sin(state.elapsed * 2.6) * 5;
    const ground = groundY(pet.lane);
    const bottomY = ground + cfg.followOffset.y + bob - state.player.jump * 0.45;

    const isSingle = cfg.atlas.grid.cols === 1 && cfg.atlas.grid.rows === 1;
    const petDef: AtlasDefinition = {
      asset: cfg.atlas.asset,
      file: cfg.atlas.path,
      width: isSingle ? 1024 : 2048,
      height: isSingle ? 1024 : 2048,
      columns: cfg.atlas.grid.cols,
      rows: cfg.atlas.grid.rows,
      cellSize: 512,
      rowMap: { idle: 0, run: 1, attack: 2, special: 3 },
    };
    const frames = this.requestFrames(petDef);
    if (!frames) {
      if (this.petSprite) this.petSprite.visible = false;
      this.fxG.circle(pet.x, bottomY - size * 0.42, size * 0.24)
        .fill({ color: pet.id === 'grimm' ? 0xc084fc : 0x6ee7b7, alpha: 0.72 });
      this.shadowG.ellipse(pet.x, ground + 4, size * 0.3, size * 0.09).fill({ color: 0x000000, alpha: 0.35 });
      return;
    }
    if (!this.petSprite) {
      this.petSprite = new Sprite(frames[0]);
      this.petSprite.anchor.set(0.5, 1);
      this.actorLayer.addChild(this.petSprite);
    }

    let row = 0;
    let col = 0;
    if (!isSingle) {
      row = pet.state === 'idle' ? 0 : pet.state === 'follow' ? 1 : pet.state === 'assist' ? 2 : 3;
      const anim = cfg.anim ?? {};
      if (pet.state === 'idle') {
        col = Math.floor(state.elapsed * (anim.idleFps ?? 2)) % 4;
      } else if (pet.state === 'follow') {
        col = Math.floor(state.elapsed * (anim.followFps ?? 10)) % 4;
      } else if (pet.state === 'assist') {
        const progress = clamp01((PEBBLE_ASSIST_ANIM.animSec - pet.assistTimer) / PEBBLE_ASSIST_ANIM.animSec);
        const start = anim.assistStartFrame ?? 0;
        col = Math.min(3, start + Math.floor(progress * (4 - start)));
      } else if (anim.syncFrames?.length) {
        const syncWindow = anim.syncAnimSec ?? 0.9;
        const elapsedSync = Math.max(0, syncWindow - Math.min(pet.syncTimer, syncWindow));
        const index = Math.min(anim.syncFrames.length - 1, Math.floor(elapsedSync * (anim.syncFps ?? 12)));
        col = anim.syncFrames[index];
      } else {
        col = [2, 3][Math.floor(state.elapsed * 5) % 2];
      }
    }

    if (pet.state === 'sync') {
      this.fxG.circle(pet.x, bottomY - size * 0.5, size * 0.85).fill({
        color: pet.id === 'grimm' ? 0xc084fc : 0x6ee7b7, alpha: 0.16,
      });
    }
    const petFacing: 1 | -1 = state.player.facing >= 0 ? 1 : -1;
    this.drawActorSprite(
      this.petSprite, frames, petDef, row, col,
      pet.x, bottomY, petFacing, size, Math.round(ground),
      0xffffff,
    );
    this.shadowG.ellipse(pet.x, ground + 4, size * 0.3, size * 0.09).fill({ color: 0x000000, alpha: 0.35 });
  }

  /** Real skill-VFX sheets (pooled sprites) with procedural fallback. */
  private drawSkillEffects(state: GameState, graphics: GraphicsSettings): void {
    const placeEffect = (
      def: EffectAtlasDefinition | AtlasDefinition,
      frame: number,
      x: number,
      y: number,
      w: number,
      h: number,
      facing: number,
      alpha: number,
      blendMode: Sprite['blendMode'] = 'normal',
    ): boolean => {
      const sprite = this.take(this.effectPool, this.effectCursor);
      if (!sprite) return false;
      const frames = this.requestFrames(def);
      if (!frames) return false;
      this.effectCursor += 1;
      const cols = def.columns || 4;
      const idx = Math.max(0, Math.min(frames.length - 1, Math.floor(frame)));
      const tex = frames[idx];
      void cols;
      this.drawCentered(sprite, tex, x, y, w, h, facing, alpha, blendMode);
      return true;
    };

    // Stormbell splash (pack-centred, squashed) — simplified from Canvas drawStormSplash.
    if (state.char === 'zeko') {
      const spin = state.effects.find((e) => e.kind === 'stormbellSpin' && !e.hostile);
      if (spin) {
        const local = spin.time - spin.delay;
        if (local >= 0 && local < spin.duration) {
          const def = (SKILL_ATLASES as Partial<Record<string, EffectAtlasDefinition>>)['stormbellSpin'];
          const reach = 165;
          const struck = state.enemies.filter((en) => !en.dead
            && Math.abs(en.lane - spin.lane) <= 0.5 && Math.abs(en.x - spin.x) <= reach);
          const centreX = struck.length ? struck.reduce((s, en) => s + en.x, 0) / struck.length : spin.x;
          const lane = struck.length ? struck.reduce((s, en) => s + en.lane, 0) / struck.length : spin.lane;
          const frameCount = 16;
          const frame = Math.min(frameCount - 1, Math.floor((local / spin.duration) * frameCount));
          const fade = clamp01(Math.min(local * 10, (spin.duration - local) * 6));
          if (def) {
            // Squash via shorter dest height about the lane centre.
            placeEffect(def, frame, centreX, groundY(lane) - 28, 280, 280 * 0.82, 1, fade * 0.9, 'normal');
          }
        }
      }
    }

    state.effects.forEach((effect, i) => {
      if (effect.kind === 'stormbellSpin' && !effect.hostile) return; // handled above
      const local = effect.time - effect.delay;
      if (local < 0 || local >= effect.duration) return;
      const p = clamp01(local / Math.max(0.05, effect.duration));
      const gy = groundY(effect.lane);
      const fade = clamp01(Math.min(local * 8, (effect.duration - local) * 4));

      // Gwyn's projectile-sheet kinds (mirrors the Canvas branch).
      if (effect.kind === 'phantomReapWave' || effect.kind === 'sovereignsAuthority'
        || effect.kind === 'shadowExchange' || effect.kind === 'paleDomain' || effect.kind === 'legionOfAsh') {
        if (effect.kind === 'sovereignsAuthority') {
          placeEffect(GWYN_PROJECTILES, Math.min(3, Math.floor(p * 4)), effect.x, gy - 84, 270, 270, effect.facing, fade * 0.9);
        } else if (effect.kind === 'shadowExchange') {
          placeEffect(GWYN_PROJECTILES, 4 + Math.min(3, Math.floor(p * 4)), effect.x, gy - 68, 230, 230, effect.facing, fade * 0.9);
        } else if (effect.kind === 'paleDomain') {
          const fr = p < 0.08 ? 8 : p < 0.22 ? 9 : p < 0.85 ? 10 : 11;
          placeEffect(GWYN_PROJECTILES, fr, effect.x, gy - 96, 390, 310, 1, p > 0.88 ? (1 - p) / 0.12 : 0.92);
        } else if (effect.kind === 'phantomReapWave') {
          placeEffect(GWYN_PROJECTILES, 6, effect.x + effect.facing * p * 310, gy - 72, 170, 170, effect.facing, (1 - p * 0.55) * fade);
        } else {
          const clock = state.char === 'gwyn' && state.player.attack?.kind === 'ultimate'
            ? state.player.attack.time : local;
          const f16 = legionFrameAt(clock);
          const liftY = f16 === 2 ? -64 : f16 === 3 ? -86 : f16 === 4 ? -32 : 0;
          const isGroundSea = f16 >= 6 && f16 <= 11;
          const drawW = isGroundSea ? 440 : 390;
          const drawH = isGroundSea ? 330 : 360;
          const anchorX = state.char === 'gwyn' ? state.player.x : effect.x;
          const alpha = f16 >= 14 ? Math.max(0, 1 - (f16 - 13.5) / 3) : fade;
          placeEffect(GWYN_ULT_VFX, f16, anchorX, gy - drawH * 0.44 + liftY, drawW, drawH, effect.facing, alpha);
        }
        return;
      }

      // Asta's projectile/sanctuary kinds (mirrors the Canvas branch).
      if (effect.kind === 'vitalBolt' || effect.kind === 'herbTonicToss' || effect.kind === 'vineWard'
        || effect.kind === 'cloverBreeze' || effect.kind === 'sanctuaryBloom') {
        const isUlt = effect.kind === 'sanctuaryBloom';
        let frameIdx: number;
        let drawSize: number;
        let drawX: number;
        let drawY: number;
        if (isUlt) {
          const clock = state.char === 'asta' && state.player.attack?.kind === 'ultimate'
            ? state.player.attack.time : local;
          frameIdx = sanctuaryFrameAt(clock);
          drawSize = 400;
          drawX = state.char === 'asta' ? state.player.x : effect.x;
          drawY = gy - drawSize * 0.44;
        } else if (effect.kind === 'herbTonicToss') {
          frameIdx = local < 0.1 ? 0 : local < 0.28 ? 1 : local < 0.48 ? 2 : 3;
          const flyP = Math.min(1, local / 0.28);
          drawX = effect.x + effect.facing * (flyP * 164);
          drawSize = frameIdx === 3 ? 210 : 175;
          drawY = gy - 58 - (flyP < 1 ? Math.sin(flyP * Math.PI) * 52 : 0);
        } else if (effect.kind === 'vineWard') {
          frameIdx = 4 + Math.min(3, Math.floor(p * 4));
          drawSize = 235;
          drawX = state.char === 'asta' ? state.player.x : effect.x;
          drawY = gy - drawSize * 0.46;
        } else if (effect.kind === 'cloverBreeze') {
          frameIdx = 8 + Math.min(3, Math.floor(p * 4));
          drawSize = 250;
          drawX = effect.x + effect.facing * p * 185;
          drawY = gy - 78;
        } else {
          frameIdx = 12;
          drawSize = 104 + Math.sin(p * Math.PI) * 14;
          drawX = effect.x + effect.facing * p * 270;
          drawY = gy - 68;
        }
        placeEffect(isUlt ? ASTA_SANCTUARY_VFX : ASTA_PROJECTILES, frameIdx, drawX, drawY,
          drawSize, drawSize, effect.facing, fade);
        return;
      }

      // Pet shots (PR #174: check 4x7 stage-pet projectile sheet first, then 4x6 hero-pet sheet).
      if (effect.kind === 'petShot' || effect.kind === 'petShotCast' || effect.kind === 'petShotHit') {
        const stagePetRow = state.pet ? STAGE_PET_PROJECTILE_ROW[state.pet.id] : undefined;
        const petRow = stagePetRow ?? (state.pet ? PET_PROJECTILE_ROW[state.pet.id] : undefined);
        const projAtlas = stagePetRow !== undefined ? STAGE_PET_PROJECTILES_ATLAS : PET_PROJECTILES_ATLAS;
        if (petRow !== undefined) {
          const cols = projAtlas.columns || 4;
          const rows = projAtlas.rows || 4;
          const col = effect.kind === 'petShotCast' ? 0 : effect.kind === 'petShot' ? 1
            : local < effect.duration * 0.5 ? 2 : 3;
          const frame = petRow * cols + col;
          const w = effect.kind === 'petShotHit' ? 148 : 128;
          // Canvas: drawH = drawW * (cellH / cellW) from the actual sheet.
          const cellAspect = projAtlas.width && projAtlas.height
            ? (projAtlas.height / rows) / (projAtlas.width / cols)
            : 1;
          const h = w * cellAspect;
          const petFade = clamp01(Math.min(local * 18, (effect.duration - local) * 10));
          placeEffect(projAtlas, frame, effect.x, gy - 72, w, h, effect.facing, petFade);
          return;
        }
        if (effect.kind !== 'petShot') return;
      }

      // Hana's bespoke skill effects (Canvas drawHanaSkillEffect): travel paths
      // and row windows differ from the generic sheet path.
      if (effect.kind === 'petalBolt' || effect.kind === 'blossomSnare' || effect.kind === 'starfallRibbon'
        || effect.kind === 'dreamstepBloom' || effect.kind === 'thousandPetalEclipse') {
        const hanaDef = this.hanaDefFor(effect.kind);
        const hanaFrames = hanaDef ? this.requestFrames(hanaDef) : undefined;
        if (hanaFrames) {
          const hanaAlpha = p < 0.7 ? 1 : (1 - p) / 0.3;
          if (effect.kind === 'petalBolt') {
            const reach = CHARACTERS.hana.range + 80;
            const frame = p < 0.18 ? Math.floor((p / 0.18) * 4)
              : p < 0.78 ? 4 + (Math.floor(((p - 0.18) / 0.6) * 8) % 4)
              : 8 + Math.min(3, Math.floor(((p - 0.78) / 0.22) * 4));
            placeEffect(HANA_BOLT_VFX_ATLAS, frame, effect.x + effect.facing * reach * p, gy - 62, 128, 128, -effect.facing, hanaAlpha, 'add');
          } else if (effect.kind === 'blossomSnare') {
            placeEffect(hanaDef as EffectAtlasDefinition, Math.min(15, Math.floor(p * 16)), effect.x, gy - 48, 290, 290, 1, hanaAlpha, 'add');
          } else if (effect.kind === 'starfallRibbon') {
            placeEffect(hanaDef as EffectAtlasDefinition, Math.min(15, Math.floor(p * 16)),
              effect.x + effect.facing * (480 * p + 75), gy - 66, 300, 300, effect.facing, hanaAlpha, 'add');
          } else if (effect.kind === 'dreamstepBloom') {
            placeEffect(hanaDef as EffectAtlasDefinition, Math.min(15, Math.floor(p * 16)), effect.x, gy - 60, 250, 250, 1, hanaAlpha, 'add');
          } else {
            this.fxG.rect(effect.x - 1000, -100, 2000, 900).fill({ color: 0x581460, alpha: 0.4 * hanaAlpha });
            placeEffect(hanaDef as EffectAtlasDefinition, Math.min(15, Math.floor(p * 16)), effect.x, gy - 135, 470, 470, 1, hanaAlpha, 'add');
          }
          return;
        }
      }

      // Jorux's bespoke VFX cells (Canvas drawJoruxSkillEffect + JORUX_VFX_CELL):
      // fixed sheet cells, meteor fall arcs, the 16-frame Sky Dragon ult sheet.
      const joruxCell = JORUX_VFX_CELL[effect.kind];
      if (joruxCell) {
        if (effect.kind === 'scarletStarfall') {
          const seq = state.joruxUltSeq;
          const ultFrames = seq ? this.requestFrames(JORUX_ULT_DEF) : undefined;
          if (seq && ultFrames) {
            const dir = seq.dir ?? effect.facing ?? 1;
            const tSec = local;
            let frame: number;
            let anchorX: number;
            let anchorY: number;
            let phaseScale: number;
            let ultAlpha = 1;
            if (tSec < 0.4) {
              frame = Math.min(3, Math.floor(tSec / 0.1));
              anchorX = seq.startX - dir * 20;
              anchorY = gy;
              phaseScale = 1 + 0.35 * (tSec / 0.4);
            } else if (tSec < 0.76) {
              const pt = joruxUltPose(seq, tSec);
              frame = 4 + Math.min(3, Math.floor(((tSec - 0.4) / 0.36) * 4));
              anchorX = pt?.x ?? effect.x;
              anchorY = pt?.y ?? gy;
              phaseScale = 1.35 - 0.15 * ((tSec - 0.4) / 0.36);
            } else if (tSec < 1.15) {
              frame = 8 + Math.min(3, Math.floor(((tSec - 0.76) / 0.39) * 4));
              anchorX = seq.targetX;
              anchorY = gy;
              phaseScale = 1.2 + 0.3 * ((tSec - 0.76) / 0.39);
            } else {
              const pp = clamp01((tSec - 1.15) / 0.7);
              frame = 12 + Math.min(3, Math.floor(pp * 4));
              anchorX = seq.targetX;
              anchorY = gy;
              phaseScale = 1.5 - 0.65 * pp;
              ultAlpha = 1 - pp * 0.3;
              if (frame >= 15) {
                const fp = ((tSec - 1.15) / 0.7) * 4 - 3;
                ultAlpha *= 1 - clamp01(fp) * 0.7;
              }
            }
            const ultSize = 300 * phaseScale * (effect.pulse || 1);
            if (placeEffect(JORUX_ULT_DEF, frame, anchorX, anchorY - ultSize / 2, ultSize, ultSize, dir, clamp01(ultAlpha))) return;
          }
        }
        const joruxFrames = this.requestFrames(JORUX_VFX_DEF);
        if (joruxFrames) {
          const t = p;
          const scalePulse = effect.pulse || 1;
          let fallLift = 0;
          let motionX = 0;
          let rot = 0;
          let extraScale = 1;
          let stretchY = 1;
          let stretchX = 1;
          if (effect.kind === 'joruxStarfallMeteor') {
            const fall = Math.min(1, t / 0.42);
            fallLift = (1 - fall * fall) * 520;
            motionX = (effect.facing || 1) * (1 - fall) * 190;
            rot = -0.5 * (1 - fall);
            stretchY = 1 + 0.55 * (1 - fall);
            stretchX = 1 - 0.18 * (1 - fall);
          } else if (effect.kind === 'joruxStarfallBigMeteor') {
            const fall = Math.min(1, t / 0.42);
            fallLift = (1 - fall * fall) * 430;
            motionX = (effect.facing || 1) * (1 - fall) * 130;
            rot = -0.38 * (1 - fall);
            extraScale = 0.85 + 0.15 * fall;
            stretchY = 1 + 0.3 * (1 - fall);
          } else if (effect.kind === 'scarletStarfall') {
            const dir = effect.facing || 1;
            if (t < 0.22) {
              const pp = t / 0.22;
              const ease = 1 - (1 - pp) * (1 - pp);
              motionX = dir * (520 - ease * 400);
              fallLift = 300 - ease * 160;
              extraScale = 0.55 + 0.5 * ease;
            } else if (t < 0.62) {
              const pp = (t - 0.22) / 0.4;
              motionX = dir * (120 - pp * 90);
              fallLift = 140 - pp * 30 + Math.sin(pp * Math.PI * 2) * 10;
              extraScale = 1.05;
            } else if (t < 0.76) {
              const pp = (t - 0.62) / 0.14;
              motionX = dir * 30 * (1 - pp);
              fallLift = 110 * (1 - pp * pp);
              extraScale = 1.05 - pp * 0.1;
              stretchY = 1 + 0.18 * pp;
              rot = -0.32 * pp;
            }
          } else if (effect.kind === 'joruxStarfallPortal') {
            extraScale = 0.55 + 0.5 * Math.min(1, t / 0.28);
          } else if (effect.kind === 'joruxStarfallCrater') {
            extraScale = 0.65 + 0.55 * Math.min(1, t / 0.16);
          }
          const dw = joruxCell.w * scalePulse * extraScale * stretchX * (0.94 + t * 0.14);
          const dh = joruxCell.h * scalePulse * extraScale * stretchY * (0.94 + t * 0.14);
          const cx = effect.x + motionX;
          const cy = gy + joruxCell.yOff - fallLift;
          if ((effect.kind === 'joruxStarfallMeteor' || effect.kind === 'joruxStarfallBigMeteor') && fallLift > 12) {
            this.fxG.rect(cx - dw * 0.16, cy - dh * 1.7, dw * 0.32, dh * 1.6)
              .fill({ color: 0x7dd3fc, alpha: 0.16 });
          }
          const sprite = this.take(this.effectPool, this.effectCursor);
          if (sprite) {
            this.effectCursor += 1;
            const tex = joruxFrames[joruxCell.row * 4 + joruxCell.col];
            if (tex) {
              this.drawCentered(sprite, tex, cx, cy, dw, dh, effect.facing || 1, Math.max(0, 1 - Math.pow(t, 1.8)), 'normal');
              sprite.rotation = rot;
            }
          }
          return;
        }
      }

      // Generic sheet path: windowed families + SKILL_ATLASES, with the
      // Canvas frame-window/phase mapping (see genericEffectFrame).
      const def = this.effectDefFor(effect);
      if (def) {
        const frameCount = (def.columns || 4) * (def.rows || 4);
        const frame = this.genericEffectFrame(effect, local, frameCount);
        const size = SKILL_SIZE[effect.kind] ?? 320;
        const grounded = SKILL_GROUNDED.has(effect.kind);
        const anchorFrac = SKILL_ANCHOR[effect.kind] ?? (grounded ? -0.12 : -0.5);
        const novaP = p;
        const novaLift = effect.kind === 'glacialNova'
          ? (novaP < 0.5 ? 172 : novaP < 0.68 ? 172 - ((novaP - 0.5) / 0.18) * 76 : 96)
          : 0;
        const lumiArrowKind = effect.kind === 'spiritArrow' || effect.kind === 'lumiArrowCast'
          || effect.kind === 'lumiArrowHit' || effect.kind === 'lumiArrowFade';
        const lumiHover = state.char === 'lumi' ? 12 + Math.sin(state.elapsed * 3.2) * 3 : 0;
        const baseY = gy
          - (effect.kind === 'glacialNova' ? novaLift : effect.kind === 'solarInferno' ? 100 : 75)
          - (lumiArrowKind ? 30 + state.player.jump + lumiHover : 0);
        const centreY = baseY + anchorFrac * size + size / 2;
        const opacity = effect.kind === 'blizzardTempest' ? 0.85 : 0.9;
        if (placeEffect(def, frame, effect.x, centreY, size, size, effect.facing, fade * opacity)) {
          return;
        }
      }

      // Fallback: simplified glow disc (unresolved bespoke kinds, e.g. Jorux).
      const y = gy - 46;
      const color = effect.hostile ? 0xf87171 : EFFECT_COLORS[Math.abs(effect.kind.length + i) % EFFECT_COLORS.length];
      const travel = /arrow|projectile|bolt|orb|lance|wave/i.test(effect.kind) ? effect.facing * effect.time * 520 : 0;
      const x = effect.x + travel;
      const effectRadius = effect.radius ?? 0;
      const r = Math.max(10, effectRadius > 0 ? effectRadius * 0.55 : 16 + effect.pulse * 44);
      this.fxG.circle(x, y, r).fill({ color, alpha: 0.28 * fade + 0.05 });
      this.fxG.circle(x, y, r * 0.55).fill({ color, alpha: 0.5 * fade + 0.05 });
    });
    void graphics;
  }


  /** Air height above the lane line (Canvas drawEnemy): boss attack arc, regal
   *  hovers, aerial-minion bob, Yuki spire launch pop. */
  private enemyAirHeight(state: GameState, enemy: EnemyStateData): number {
    let air = enemy.bossAttack?.airHeight ?? 0;
    const boss = enemy.kind === 'boss';
    if (boss && (enemy.bossId === 'demongod' || enemy.bossId === 'kurokage') && !enemy.bossAttack && enemy.freeze <= 0) {
      air = 16 + Math.sin(state.elapsed * 2.2) * 7;
    }
    if (boss && enemy.bossId === 'kitsune' && !enemy.bossAttack && enemy.freeze <= 0) {
      air = 20 + Math.sin(state.elapsed * 2.6) * 6;
    }
    const minionCfg = enemy.minionId ? MINION_CONFIGS[enemy.minionId] : undefined;
    if (minionCfg?.aerial && enemy.freeze <= 0) air = 18 + Math.sin(state.elapsed * 2.8 + enemy.id) * 6;
    const launchT = enemy.launchT ?? 0;
    const launchDur = enemy.launchDur ?? 0;
    if (launchT > 0 && launchDur > 0) {
      air += Math.sin(clamp01(1 - launchT / launchDur) * Math.PI) * YUKI_FROSTBITE.spireLaunchHeight;
    }
    return air;
  }

  /** Enemy body pose (Canvas drawEnemy pose selection): base cycle, windup /
   *  stagger / recover rows, then the per-lord bespoke attack-row choreography. */
  private enemyPose(state: GameState, enemy: EnemyStateData, def: AtlasDefinition): { row: number; col: number } {
    const boss = enemy.kind === 'boss';
    const cols = def.columns || 4;
    const minionCfg = enemy.minionId ? MINION_CONFIGS[enemy.minionId] : undefined;
    let row = enemy.freeze > 0 ? def.rowMap.idle : def.rowMap.run;
    let frame = enemy.freeze > 0 ? 0 : Math.floor(state.elapsed * (enemy.kind === 'fast' ? 12 : 7)) % cols;
    if (enemy.state === 'windup' && enemy.freeze <= 0) {
      row = def.rowMap.attack;
      const windupDuration = enemy.bossAttack?.windup ?? (boss ? 0.75 : 0.55);
      frame = Math.floor(clamp(1 - enemy.timer / windupDuration, 0, 0.99) * cols);
    } else if (minionCfg && enemy.freeze <= 0 && (enemy.flash > 0 || (enemy.stun ?? 0) > 0)) {
      row = def.rowMap.special;
      frame = Math.floor(state.elapsed * 8) % 2;
    } else if (enemy.state === 'recover' && enemy.freeze <= 0) {
      row = minionCfg ? def.rowMap.idle : def.rowMap.special;
      frame = Math.floor(state.elapsed * 6) % cols;
    }
    if (boss && enemy.bossId === 'inferno' && enemy.freeze <= 0) {
      const atk = enemy.bossAttack;
      if (atk) {
        const atkActive = atk.time - atk.windup;
        if (atk.kind === 'twinFlurry') { row = 1; frame = atkActive < 0 ? 0 : atkActive < 0.15 ? 1 : atkActive < 0.45 ? 2 : 3; }
        else if (atk.kind === 'chainSnare') { row = 2; frame = atkActive < 0 ? 0 : 2; }
        else if (atk.kind === 'brazierVolley') { row = 2; frame = atkActive < 0.35 ? 1 : 3; }
        else if (atk.kind === 'ashTempest') { row = 3; frame = 1; }
        else { row = 3; frame = atkActive < 0 ? 0 : 2; }
      } else if (enemy.state === 'recover') { row = 3; frame = 3; }
      else if (enemy.state === 'windup') { row = 1; frame = 0; }
      else { row = 0; frame = [0, 1, 2, 3][Math.floor(state.elapsed * 2.5) % 4]; }
    }
    if (boss && enemy.bossId === 'dragononi' && enemy.freeze <= 0) {
      const atk = enemy.bossAttack;
      if (atk) {
        const atkActive = atk.time - atk.windup;
        if (atk.kind === 'shadowGlaiveCrescent') { row = 1; frame = atkActive < 0 ? 0 : atkActive < 0.2 ? 1 : atkActive < 0.5 ? 2 : 3; }
        else if (atk.kind === 'draconicMaw') { row = 2; frame = atkActive < 0 ? 1 : 2; }
        else if (atk.kind === 'stormGlaiveDive') { if (atkActive < 0) { row = 3; frame = 1; } else { row = 2; frame = 3; } }
        else if (atk.kind === 'twinVortex') { row = 3; frame = 0; }
        else if (atk.kind === 'obsidianFangs') { if (atkActive < 0) { row = 0; frame = 1; } else { row = 3; frame = 2; } }
        else if (atk.kind === 'crescentEclipse') { row = 3; frame = atkActive < 4.1 ? 2 : 0; }
      } else if (enemy.state === 'recover') { row = 3; frame = 3; }
      else if (enemy.state === 'windup') { row = 0; frame = 1; }
      else { row = 0; frame = [0, 2, 1, 3][Math.floor(state.elapsed * 2.2) % 4]; }
    }
    if (boss && enemy.bossId === 'demongod' && enemy.freeze <= 0) {
      const atk = enemy.bossAttack;
      if (atk) {
        const atkActive = atk.time - atk.windup;
        if (atk.kind === 'abyssalGlide') { row = 1; frame = atkActive < 0 ? 0 : atkActive < 0.28 ? 1 : atkActive < 0.5 ? 2 : 3; }
        else if (atk.kind === 'bloodMoonCrescent') { row = 2; frame = atkActive < 0 ? 0 : atkActive < 0.35 ? 1 : 2; }
        else if (atk.kind === 'judgmentPlunge') { if (atkActive < 0) { row = 3; frame = 0; } else { row = 3; frame = 1; } }
        else if (atk.kind === 'crimsonBarrage') { row = 3; frame = 2; }
        else if (atk.kind === 'abyssRiftSnare') { if (atkActive < 1.3) { row = 3; frame = 2; } else { row = 1; frame = 3; } }
        else if (atk.kind === 'bloodEclipseCataclysm') { row = 3; frame = 2; }
      } else if (enemy.state === 'recover') { row = 3; frame = 3; }
      else if (enemy.state === 'windup') { row = 0; frame = 1; }
      else { row = 0; frame = [0, 1, 2, 3][Math.floor(state.elapsed * 2) % 4]; }
    }
    if (boss && enemy.bossId === 'kitsune' && enemy.freeze <= 0) {
      const atk = enemy.bossAttack;
      if (atk) {
        const atkActive = atk.time - atk.windup;
        if (atk.kind === 'spiritMistDash') { row = 1; frame = atkActive < 0 ? 0 : atkActive < 0.2 ? 1 : atkActive < 0.5 ? 2 : 3; }
        else if (atk.kind === 'mirageAmbush') { row = 1; frame = atkActive < 0 ? 0 : 2; }
        else if (atk.kind === 'phantomThrust') { row = 2; frame = atkActive < 0 ? 0 : atkActive < 0.35 ? 1 : atkActive < 1 ? 2 : 3; }
        else if (atk.kind === 'foxFireSpire') { row = 3; frame = atkActive < 0 ? Math.floor(clamp(atk.time / atk.windup, 0, 1) * 3) : 2; }
        else if (atk.kind === 'wispBarrage') { row = 3; frame = atkActive < 0 ? 1 : 3; }
        else if (atk.kind === 'kitsuneRequiem') { row = 3; frame = atkActive < 0 ? 0 : Math.floor(state.elapsed * 5) % 4; }
      } else if (enemy.state === 'recover') { row = 3; frame = 2; }
      else if (enemy.state === 'windup') { row = 0; frame = 1; }
      else { row = 0; frame = [0, 1, 2, 3][Math.floor(state.elapsed * 2.2) % 4]; }
    }
    if (boss && enemy.bossId === 'arachnid' && enemy.freeze <= 0) {
      const atk = enemy.bossAttack;
      if (atk) {
        const atkActive = atk.time - atk.windup;
        if (atk.kind === 'skitteringRush') { row = 1; frame = atkActive < 0 ? 0 : Math.min(3, Math.floor((atkActive / 0.75) * 4)); }
        else if (atk.kind === 'crossCleave') { row = 2; frame = atkActive < 0 ? 0 : Math.min(3, 1 + Math.floor((atkActive / 0.65) * 3)); }
        else if (atk.kind === 'venomCrystalStomp') { row = 3; frame = atkActive < 0 ? 0 : Math.min(3, Math.floor((atkActive / 0.85) * 4)); }
        else if (atk.kind === 'shadowSilkSnare') { row = atkActive < 0 ? 3 : 2; frame = atkActive < 0 ? 0 : Math.min(3, Math.floor(state.elapsed * 6) % 4); }
        else if (atk.kind === 'subterraneanAmbush') { row = atkActive < 0 ? 3 : 2; frame = atkActive < 0 ? 1 : 2; }
        else if (atk.kind === 'abyssalBroodCataclysm') {
          if (atkActive < 0.55) { row = 3; frame = Math.floor(state.elapsed * 4) % 3; }
          else { row = 2; frame = 3; }
        }
      } else if (enemy.state === 'recover') { row = 3; frame = 3; }
      else if (enemy.state === 'windup') { row = 0; frame = 2; }
      else { row = 0; frame = Math.floor(state.elapsed * 4.5) % 4; }
    }
    if (boss && enemy.bossId === 'kurokage' && enemy.freeze <= 0) {
      const atk = enemy.bossAttack;
      const awakened = (enemy.kurokagePhase ?? 1) === 3;
      if ((enemy.bossTransition ?? 0) > 0) {
        row = 3;
        frame = Math.floor(state.elapsed * 9) % 2;
      } else if (atk) {
        const atkActive = atk.time - atk.windup;
        const windupFrame = Math.floor(clamp(atk.time / Math.max(0.01, atk.windup), 0, 0.99) * 2);
        if (atk.kind === 'severingIaido') { row = 2; frame = atkActive < 0 ? windupFrame : atkActive < 0.16 ? 1 : atkActive < 0.42 ? 2 : 3; }
        else if (atk.kind === 'twinFlameEdict') { row = 2; frame = atkActive < 0 ? windupFrame : atkActive < 0.3 ? 1 : 3; }
        else if (atk.kind === 'tempestEclipse') { row = 2; frame = atkActive < 0 ? 0 : atkActive < 0.5 ? 2 : 3; }
        else if (atk.kind === 'mirageSilkSnare') { row = 3; frame = atkActive < 0 ? 0 : atkActive < 0.35 ? 1 : 2; }
        else if (atk.kind === 'sovereignsDecree') { row = 3; frame = Math.floor(state.elapsed * 5) % 2; }
        else if (atk.kind === 'judgmentSixSeals') { row = 3; frame = atkActive < 0 ? windupFrame : atkActive < 0.5 ? 2 : 3; }
        else if (atk.kind === 'calamityConvergence') { row = 3; frame = atkActive < 0 ? 1 : atkActive < 3 ? 2 : 3; }
      } else if ((enemy.exhaustTimer ?? 0) > 0) {
        row = 3;
        frame = 2;
      } else if (enemy.state === 'recover') {
        row = 2; frame = 3;
      } else if (Math.abs(state.player.x - enemy.x) > 170) {
        row = 1;
        frame = Math.floor(state.elapsed * 7) % 4;
      } else {
        row = 0;
        frame = [0, 1, 2, 3][Math.floor(state.elapsed * (awakened ? 2.8 : 2.2)) % 4];
      }
    }
    return { row, col: frame };
  }

  /** HP bar / hero-clone plate geometry (Canvas drawEnemy bar math), shared by
   *  the plate draw and the overhead status marks so they seat identically. */
  private enemyBarGeometry(state: GameState, enemy: EnemyStateData, y: number, size: number):
    | { hero: true; plateW: number; plateH: number; plateX: number; plateTop: number; centerX: number; topY: number }
    | { hero: false; barW: number; barH: number; barX: number; barY: number; centerX: number; topY: number } {
    const camX = state.cameraX ?? 0;
    if (enemy.heroId) {
      const plateW = 168;
      const plateH = 44;
      const plateX = clamp(enemy.x - plateW / 2, camX + 8, camX + GAME_WIDTH - plateW - 8);
      const plateTop = clamp(y - size - 54, 8, GAME_HEIGHT - plateH - 8);
      return { hero: true, plateW, plateH, plateX, plateTop, centerX: plateX + plateW / 2, topY: plateTop };
    }
    const boss = enemy.kind === 'boss';
    const barW = boss ? 144 : enemy.kind === 'armored' ? 100 : 72;
    const barH = boss ? 8 : 7;
    const barX = clamp(enemy.x - barW / 2, camX + 8, camX + GAME_WIDTH - barW - 8);
    const barY = clamp(y - size * 0.82 - 14, 16, GAME_HEIGHT - barH - 8);
    return { hero: false, barW, barH, barX, barY, centerX: barX + barW / 2, topY: barY };
  }

  /** Crimson HP bar with boss name/clock/phase tag, or the full hero-clone
   *  plate (portrait bust, name, HP numbers, ULT charge) — Canvas drawEnemy. */
  private drawEnemyPlate(state: GameState, enemy: EnemyStateData, y: number, size: number): void {
    const geo = this.enemyBarGeometry(state, enemy, y, size);
    const hpRatio = clamp01(enemy.maxHp > 0 ? enemy.hp / enemy.maxHp : 0);
    const heroId = enemy.heroId;
    if (geo.hero && heroId) {
      const heroCfg = CHARACTERS[heroId];
      const { plateX, plateTop, plateW, plateH } = geo;
      this.fxG.rect(plateX, plateTop, plateW, plateH).fill({ color: 0x070a12, alpha: 0.88 });
      this.fxG.rect(plateX, plateTop, plateW, plateH)
        .stroke({ color: hexToNumber(heroCfg.color), width: 1.5, alpha: 1 });
      this.fxG.rect(plateX + 8, plateTop + 1.5, plateW - 16, 2).fill({ color: 0xdc2626, alpha: 1 });
      const portX = plateX + 16;
      const portY = plateTop + 14;
      const portR = 10;
      const portraitTex = this.portraitTextureFor(enemy);
      const pSprite = this.portraitCursor < this.portraitPool.length ? this.portraitPool[this.portraitCursor] : undefined;
      if (portraitTex && pSprite) {
        this.portraitCursor += 1;
        pSprite.texture = portraitTex;
        pSprite.scale.set((portR * 2) / Math.max(1, portraitTex.frame.width || portraitTex.width));
        pSprite.position.set(portX, portY);
        pSprite.alpha = 1;
        pSprite.visible = true;
      } else {
        this.fxG.circle(portX, portY, portR).fill({ color: hexToNumber(heroCfg.color), alpha: 1 });
      }
      this.fxG.circle(portX, portY, portR).stroke({ color: hexToNumber(heroCfg.color), width: 1.5, alpha: 1 });
      this.takeLabel(heroCfg.name, '#f8fafc', 10, plateX + 29 + 34, portY);
      this.takeLabel(`${Math.max(0, Math.ceil(enemy.hp))} / ${enemy.maxHp}`, '#fecdd3', 9, plateX + plateW - 34, portY);
      const hpBarX = plateX + 8;
      const hpBarY = plateTop + 21;
      const hpBarW = plateW - 16;
      this.fxG.rect(hpBarX, hpBarY, hpBarW, 6).fill({ color: 0xffffff, alpha: 0.12 });
      if (hpRatio > 0) {
        this.fxG.rect(hpBarX, hpBarY, Math.max(3, hpBarW * hpRatio), 6).fill({ color: hexToNumber(heroCfg.color), alpha: 1 });
        this.fxG.rect(hpBarX + 1, hpBarY + 1, Math.max(0, hpBarW * hpRatio - 2), 1.5).fill({ color: 0xffffff, alpha: 0.24 });
      }
      const ultLeft = enemy.cloneUltCd ?? CLONE_ULT_CD;
      const ultCharge = clamp01(1 - ultLeft / CLONE_ULT_CD);
      const ultReady = ultLeft <= 0;
      this.takeLabel('ULT', ultReady ? '#fde68a' : 'rgba(253,230,138,0.55)', 7, plateX + 15, plateTop + 36);
      const ultBarX = plateX + 26;
      const ultBarW = plateW - 26 - 8 - 24;
      this.fxG.rect(ultBarX, plateTop + 34, ultBarW, 4).fill({ color: 0xffffff, alpha: 0.12 });
      if (ultCharge > 0) {
        const ultAlpha = ultReady ? 0.75 + Math.sin(state.elapsed * 10) * 0.25 : 1;
        this.fxG.rect(ultBarX, plateTop + 34, Math.max(3, ultBarW * ultCharge), 4)
          .fill({ color: 0xfbbf24, alpha: ultAlpha });
      }
      this.takeLabel(ultReady ? 'READY' : `${Math.floor(ultCharge * 100)}%`, ultReady ? '#fde68a' : 'rgba(254,205,211,0.75)', 8, plateX + plateW - 20, plateTop + 36);
      return;
    }
    if (geo.hero) return;
    const { barX, barY, barW, barH } = geo;
    const fillW = barW * hpRatio;
    const enragedSamurai = enemy.kind === 'boss' && enemy.bossId === 'samurai' && (enemy.bossPhase ?? 1) === 2;
    this.fxG.rect(barX - 1, barY - 1, barW + 2, barH + 2).fill({ color: 0x000000, alpha: 0.72 });
    this.fxG.rect(barX, barY, barW, barH).fill({ color: 0x070a12, alpha: 0.94 });
    if (fillW > 0) {
      this.fxG.rect(barX + 1, barY + 1, Math.max(0, fillW - 2), barH - 2)
        .fill({ color: enragedSamurai ? 0xd946ef : 0xdc2626, alpha: 1 });
      this.fxG.rect(barX + 1, barY + 1, Math.max(0, fillW - 2), 1.5).fill({ color: 0xffffff, alpha: 0.24 });
    }
    const isBoss = enemy.kind === 'boss';
    this.fxG.rect(barX + 0.5, barY + 0.5, barW - 1, barH - 1)
      .stroke({ color: isBoss ? 0xf6d58a : 0xe2e8f0, width: 1, alpha: isBoss ? 0.58 : 0.32 });
    if (enragedSamurai) {
      this.takeTag('PHASE 2', '#e9d5ff', geo.centerX, Math.max(12, barY - 6));
    } else if (isBoss || enemy.kind === 'armored') {
      const name = enemy.bossId ? enemy.bossId.toUpperCase() : 'BOSS';
      const fight = bossFightRecordFor(state, enemy);
      const phases = enemy.bossId ? bossPhaseCount(enemy.bossId) : 2;
      const secs = Math.max(0, Math.floor(bossFightSeconds(state, enemy)));
      const clock = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
      const tag = isBoss
        ? (fight ? `${name} · ${clock} · P${bossPhaseReached(enemy)}/${phases}` : `${name} · Lv. ${state.player.level}`)
        : `ARMORED · Lv. ${state.player.level}`;
      this.takeTag(tag, isBoss ? '#f6d58a' : '#dbeafe', geo.centerX, Math.max(11, barY - 5));
    }
  }

  /** Hero-clone plate bust portrait: a cropped sub-texture of the idle cell. */
  private portraitTextureFor(enemy: EnemyStateData): Texture | undefined {
    if (!enemy.heroId) return undefined;
    const crop = PORTRAIT_BUST_CROPS[enemy.heroId];
    if (!crop) return undefined;
    const def = ATLASES[enemy.heroId];
    const cacheKey = `${def.asset}:${enemy.heroId}`;
    const cached = this.portraitTexCache.get(cacheKey);
    if (cached) return cached;
    const frames = this.requestFrames(def);
    if (!frames) return undefined;
    const idleFrame = frames[def.rowMap.idle * (def.columns || 4)];
    if (!idleFrame) return undefined;
    const f = idleFrame.frame;
    const scale = (f.width || idleFrame.width) / 512;
    const tex = new Texture({
      source: idleFrame.source,
      frame: new Rectangle(f.x + crop.x * scale, f.y + crop.y * scale, crop.size * scale, crop.size * scale),
    });
    this.portraitTexCache.set(cacheKey, tex);
    return tex;
  }

  /** Overhead status marks after the pet pass (Canvas drawEarthMarks /
   *  drawHexMarks / drawSpiritThreadStatus / drawZekoStaticPips / drawZekoStatus). */
  private drawEnemyOverheadMarks(state: GameState): void {
    for (const enemy of state.enemies) {
      if (enemy.dead) continue;
      const boss = enemy.kind === 'boss';
      // Earth Mark: small rotating green diamond parked above the bar.
      if ((enemy.earthMark ?? 0) > 0) {
        const markY = groundY(enemy.lane) - (boss ? 272 : 176)
          + Math.sin(state.elapsed * Math.PI * 2 * MARK_TONE.breatheHz + enemy.id) * MARK_TONE.brandBob;
        const rot = state.elapsed * MARK_TONE.brandSpin;
        const cos = Math.cos(rot);
        const sin = Math.sin(rot);
        const pts: number[] = [];
        for (const [lx, ly] of [[0, -7], [5, 0], [0, 7], [-5, 0]] as const) {
          pts.push(enemy.x + lx * cos - ly * sin, markY + lx * sin + ly * cos);
        }
        this.fxG.poly(pts).fill({ color: 0x34d399, alpha: MARK_TONE.stackAlpha });
      }
      // Hex brand on the Vexa passive sheet.
      if ((enemy.hexTimer ?? 0) > 0) {
        const stacks = enemy.hexStacks ?? 1;
        const frames = this.requestFrames(VEXA_PASSIVE);
        const sprite = frames ? this.take(this.markPool, this.markCursor) : undefined;
        if (frames && sprite) {
          this.markCursor += 1;
          const cell = hexMarkCell(stacks, state.elapsed);
          const tex = frameAt(frames, VEXA_PASSIVE, Math.floor(cell / 4), cell % 4);
          const markSize = stacks >= 5 ? 84 : 68;
          this.drawCentered(sprite, tex, enemy.x, groundY(enemy.lane) - (boss ? 145 : 78), markSize, markSize, 1, 1);
        }
      }
      // Spirit-thread flower + Zeko static pips seat on the bar/plate top.
      const needsThread = (enemy.threadTimer ?? 0) > 0 && (enemy.threadStacks ?? 0) > 0;
      const staticView = zekoStaticPipView(enemy);
      if (needsThread || staticView) {
        const size = enemyRenderSize(enemy) * (enemy.renderScale ?? 1);
        const y = groundY(enemy.lane) - this.enemyAirHeight(state, enemy);
        const geo = this.enemyBarGeometry(state, enemy, y, size);
        if (needsThread) {
          const stacks = enemy.threadStacks ?? 0;
          const maxed = stacks >= SPIRIT_THREAD.maxStacks;
          const frames = this.requestFrames(LUMI_PASSIVE);
          const sprite = frames ? this.take(this.markPool, this.markCursor) : undefined;
          if (frames && sprite) {
            this.markCursor += 1;
            const cell = spiritFlowerMarkCell(stacks, state.elapsed);
            const tex = frameAt(frames, LUMI_PASSIVE, Math.floor(cell / 4), cell % 4);
            const drawSize = maxed ? 48 : 38;
            this.drawCentered(sprite, tex, geo.centerX, Math.max(20, geo.topY - 26), drawSize, drawSize, 1, 1);
          }
        }
        if (staticView) {
          const boltY = Math.max(14, geo.topY - 25);
          const spacing = 12;
          const half = (staticView.slots - 1) / 2;
          const pulse = staticView.maxed ? 1 + Math.sin(state.elapsed * 9) * 0.06 : 1;
          for (let i = 0; i < staticView.slots; i += 1) {
            const px = geo.centerX + (i - half) * spacing;
            const lit = i < staticView.lit;
            if (lit) {
              const rimPts: number[] = [];
              for (const [bx, by] of ZEKO_BOLT_PATH) rimPts.push(px + bx * 1.45 * pulse, boltY + by * 1.45 * pulse);
              this.fxG.poly(rimPts).fill({ color: 0x02060e, alpha: 0.95 * staticView.alpha });
            }
            const bodyPts: number[] = [];
            for (const [bx, by] of ZEKO_BOLT_PATH) bodyPts.push(px + bx * pulse, boltY + by * pulse);
            this.fxG.poly(bodyPts).fill({
              color: lit ? (staticView.maxed ? 0xffd400 : 0xecfeff) : 0x78b4c8,
              alpha: lit ? staticView.alpha : 0.25 * staticView.alpha,
            });
          }
        }
      }
      // Zeko overload stun ring + label.
      if ((enemy.stun ?? 0) > 0) {
        const size = enemyRenderSize(enemy) * (enemy.renderScale ?? 1);
        const cy = groundY(enemy.lane) - (enemy.bossAttack?.airHeight ?? 0) - size * 0.45;
        this.fxG.circle(enemy.x, cy, size * 0.46)
          .stroke({ color: 0x67e8f9, width: 3, alpha: 0.55 + Math.sin(state.elapsed * 18) * 0.2 });
        this.takeBang('STUN', '#a5f3fc', 10, enemy.x, cy);
      }
    }
  }

  /** Sakura Mon coin drops (Canvas drawCoinDrops): sheet rows by state + shadow. */
  private drawCoinDrops(state: GameState): void {
    const drops = state.coinDrops;
    if (!drops || drops.length === 0) return;
    const frames = this.requestFrames(COIN_DROP_DEF);
    for (const d of drops) {
      if (d.spawnDelay > 0) continue;
      const gy = groundY(d.lane);
      const py = gy - d.z;
      if (d.state !== 'collect') {
        const heightRatio = clamp01(d.z / 90);
        this.fxG.ellipse(d.x, gy + 3, d.sizePx * (0.34 - heightRatio * 0.14), Math.max(2.5, d.sizePx * 0.11 * (1 - heightRatio * 0.45)))
          .fill({ color: 0x000000, alpha: 0.32 * (1 - heightRatio * 0.55) });
      }
      let frame: number;
      let drawSize = d.sizePx;
      let alpha = 1;
      if (d.state === 'spawn') {
        frame = Math.min(3, Math.floor((d.age * 10 + d.bounces) % 4));
      } else if (d.state === 'idle') {
        frame = 4 + (Math.floor(d.age * 9 + d.spinOffset) % 4);
      } else if (d.state === 'magnet') {
        frame = 8 + (Math.floor(d.age * 12) % 4);
        drawSize = d.sizePx * 1.06;
      } else {
        frame = 12 + Math.min(3, Math.floor(d.collectT * 4));
        drawSize = d.sizePx * (1.15 + d.collectT * 0.55);
        alpha = Math.max(0, 1 - d.collectT * 0.85);
      }
      const sprite = frames && this.coinCursor < this.coinPool.length ? this.coinPool[this.coinCursor] : undefined;
      if (frames && sprite) {
        this.coinCursor += 1;
        const tex = frameAt(frames, COIN_DROP_DEF, Math.floor(frame / 4), frame % 4);
        this.drawCentered(sprite, tex, d.x, py - d.sizePx * 0.42, drawSize, drawSize, 1, alpha);
      } else {
        this.fxG.circle(d.x, py - d.sizePx * 0.42, Math.max(2, drawSize * 0.34)).fill({ color: 0xf5c542, alpha });
      }
    }
  }

  /** Kurokage blink afterimages (Canvas drawBlinkGhosts): gold-cast stride frame
   *  over a crimson penumbra that outlives the fade. */
  private drawBlinkGhosts(state: GameState): void {
    const ghosts = state.blinkGhosts;
    if (!ghosts || ghosts.length === 0) return;
    const kuro = BOSS_ATLASES.kurokage;
    const def: AtlasDefinition = kuro.phase3 ? { ...kuro, asset: kuro.phase3.asset, file: kuro.phase3.file } : kuro;
    const frames = this.requestFrames(def);
    if (!frames) return;
    const size = BOSS_RENDER_SIZES.kurokage;
    for (const ghost of ghosts) {
      const t = clamp01(ghost.life / Math.max(0.01, ghost.maxLife));
      const gy = groundY(ghost.lane);
      this.shadowG.ellipse(ghost.x, gy - size * 0.44, size * 0.24, size * 0.42)
        .fill({ color: 0xf43f5e, alpha: 0.3 * t });
      const sprite = this.ghostCursor < this.ghostPool.length ? this.ghostPool[this.ghostCursor] : undefined;
      if (!sprite) continue;
      this.ghostCursor += 1;
      // Pixi tint stands in for Canvas' sepia+saturate gold-cast filter.
      this.drawActorSprite(sprite, frames, def, 1, 2, ghost.x, gy, ghost.facing < 0 ? -1 : 1, size, 0, 0xffc46b, 0.5 * t);
    }
  }

  /** One-shot Frostbite shatter + Ignite finisher bursts (Canvas
   *  drawFrostShatterBursts / drawIgniteFinisherBursts), newest-first capped. */
  private drawBurstFx(state: GameState): void {
    const placeBurst = (frames: Texture[] | undefined, def: EffectAtlasDefinition, frame: number, x: number, ground: number, size: number, alpha: number) => {
      if (!frames) return;
      const sprite = this.take(this.effectPool, this.effectCursor);
      if (!sprite) return;
      this.effectCursor += 1;
      const tex = frameAt(frames, def, Math.floor(frame / 4), frame % 4);
      this.drawCentered(sprite, tex, x, ground - size / 2, size, size, 1, alpha, 'add');
    };
    const shatters = state.frostShatterBursts ?? [];
    if (shatters.length > 0) {
      const frames = this.requestFrames(YUKI_FROSTBITE_MARK_ATLAS);
      const size = YUKI_FROSTBITE.shatterBurstRadius * 2 * YUKI_FROSTBITE_MARK.burstDiameterScale;
      const lastFrame = YUKI_FROSTBITE_MARK.shatterBurst[YUKI_FROSTBITE_MARK.shatterBurst.length - 1];
      for (let i = Math.max(0, shatters.length - MARK_TONE.maxBursts); i < shatters.length; i += 1) {
        const burst = shatters[i];
        const frame = frostbiteShatterFrame((state.elapsed - burst.at) * 1000);
        if (frame === null) continue;
        placeBurst(frames, YUKI_FROSTBITE_MARK_ATLAS, frame, burst.x, groundY(burst.lane), size,
          frame === lastFrame ? MARK_TONE.burstTailAlpha : 1);
      }
    }
    const pops = state.ignitePopBursts ?? [];
    if (pops.length > 0) {
      const frames = this.requestFrames(REN_IGNITE_MARK_ATLAS);
      const lockTail = REN_IGNITE_MARK.finisherLock.frames[REN_IGNITE_MARK.finisherLock.frames.length - 1];
      const popTail = REN_IGNITE_MARK.infernoPop.frames[REN_IGNITE_MARK.infernoPop.frames.length - 1];
      for (let i = Math.max(0, pops.length - MARK_TONE.maxBursts); i < pops.length; i += 1) {
        const burst = pops[i];
        const hit = igniteFinisherFrame((state.elapsed - burst.at) * 1000, burst.lock);
        if (!hit) continue;
        const size = burst.size * (hit.phase === 'lock' ? REN_IGNITE_MARK.markScale : REN_IGNITE_MARK.popScale);
        placeBurst(frames, REN_IGNITE_MARK_ATLAS, hit.frame, burst.x, groundY(burst.lane), size,
          hit.frame === lockTail || hit.frame === popTail ? MARK_TONE.burstTailAlpha : 1);
      }
    }
  }

  /** Vexa mirage decoys (Canvas drawDecoys): aura pool, taunt ring, idle ghost. */
  private drawDecoys(state: GameState): void {
    const frames = this.requestFrames(VEXA_PASSIVE);
    const size = HERO_RENDER_SIZE;
    for (const decoy of state.decoys) {
      const gy = groundY(decoy.lane);
      const urgency = decoy.timer < 0.45 ? 0.35 + (decoy.timer / 0.45) * 0.35 : 0.72;
      const alpha = decoy.empowered ? Math.min(1, urgency + 0.25) : urgency;
      const bob = Math.sin(state.elapsed * 2.6 + decoy.id) * 2.5;
      this.shadowG.ellipse(decoy.x, gy + 4, 44, 10)
        .fill({ color: decoy.empowered ? 0xc084fc : 0x581c87, alpha: decoy.empowered ? 0.4 : 0.35 });
      this.groundG.ellipse(decoy.x, gy + 4, decoy.radius * 0.6, decoy.radius * 0.16)
        .stroke({ color: 0xc084fc, width: 2, alpha });
      this.fxG.ellipse(decoy.x, gy - size * 0.42 + bob, size * 0.4, size * 0.52)
        .fill({ color: decoy.empowered ? 0xe9d5ff : 0xa855f7, alpha: decoy.empowered ? 0.42 : 0.32 });
      const sprite = frames ? this.take(this.effectPool, this.effectCursor) : undefined;
      if (frames && sprite) {
        this.effectCursor += 1;
        const frame = Math.floor(state.elapsed * 3 + decoy.id * 0.7) % 4;
        const tex = frameAt(frames, VEXA_PASSIVE, VEXA_PASSIVE.rowMap.idle, frame);
        this.drawCentered(sprite, tex, decoy.x, gy + bob - size / 2, size, size, decoy.facing < 0 ? -1 : 1, Math.min(0.92, alpha + 0.08), 'normal');
      }
    }
  }

  /** Spirit Lattice ready/cast target preview (Canvas drawLatticeTargetIndicators):
   *  trap ring on Lumi's lane, ground rings + strands + diamonds on the pack. */
  private drawLatticeIndicators(state: GameState): void {
    if (state.char !== 'lumi' || state.over) return;
    const active = state.effects.find((effect) => effect.kind === 'spiritLattice');
    const casting = Boolean(active && (active.damage ?? 0) === 0);
    const frozen = Boolean(active && (active.damage ?? 0) >= 1);
    if (!active && state.player.spiritLatticeCd > 0) return;
    const pack = spiritLatticePack(state);
    if (pack.length === 0) return;
    const strength = casting ? 1 : frozen ? 0.35 : 0.55;
    const trapPulse = (casting ? 0.4 : 0.14) * (0.8 + 0.2 * Math.sin(state.elapsed * 5));
    this.fxG.ellipse(state.player.x, groundY(state.player.lane) + 3, SPIRIT_LATTICE.lockRange, SPIRIT_LATTICE.lockRange * 0.24)
      .stroke({ color: 0x8be9e2, width: casting ? 2 : 1.5, alpha: trapPulse });
    pack.forEach((enemy, index) => {
      const isPrimary = index === 0;
      const color = isPrimary ? 0xfde68a : 0x8be9e2;
      const pulse = 0.8 + 0.2 * Math.sin(state.elapsed * (casting ? 10 : 5) + index * 1.3);
      const a = strength * pulse;
      const gy = groundY(enemy.lane);
      this.fxG.ellipse(enemy.x, gy + 3, isPrimary ? 36 : 29, isPrimary ? 10 : 8)
        .stroke({ color, width: isPrimary ? 2.5 : 1.8, alpha: a });
      const topY = gy - 122 - Math.sin(state.elapsed * 3 + index) * 2;
      this.fxG.moveTo(enemy.x - 6, topY + 6).lineTo(enemy.x - 15, gy - 66)
        .moveTo(enemy.x + 6, topY + 6).lineTo(enemy.x + 15, gy - 66)
        .stroke({ color, width: 1.4, alpha: a });
      const r = isPrimary ? 10 : 8;
      const ang = Math.PI / 4 + Math.sin(state.elapsed * 2.4 + index) * 0.35;
      const pts: number[] = [];
      for (let k = 0; k < 4; k += 1) {
        const th = ang + (k * Math.PI) / 2;
        pts.push(enemy.x + Math.cos(th) * r, topY + Math.sin(th) * r);
      }
      this.fxG.poly(pts).stroke({ color, width: 2, alpha: a });
      this.fxG.circle(enemy.x, topY, 2.2).fill({ color, alpha: a });
    });
  }

  /** Level-up back layer (Canvas drawLevelUpBack): light pillar + double rings. */
  private drawLevelUpBack(state: GameState, graphics: GraphicsSettings): void {
    const fx = state.levelUpFx;
    if (!fx) return;
    const p = clamp01(fx.timer / Math.max(0.1, fx.duration));
    const fade = p < 0.16 ? p / 0.16 : Math.max(0, 1 - (p - 0.16) / 0.84);
    const px = state.player.x;
    const gy = groundY(state.player.lane) + 4;
    const pillarW = 54 * (1 - p * 0.25);
    const pillarH = 175 * Math.min(1, p * 4.5);
    const pillarAlpha = fade * (graphics.glowEnabled ? 0.34 : 0.22);
    this.groundG.poly([
      px - pillarW * 0.55, gy, px + pillarW * 0.55, gy,
      px + pillarW * 0.9, gy - pillarH, px - pillarW * 0.9, gy - pillarH,
    ]).fill({ color: 0xf6d58a, alpha: pillarAlpha * 0.8 });
    const outerT = Math.min(1, p * 1.15);
    this.groundG.ellipse(px, gy, 26 + outerT * 66, 8 + outerT * 18)
      .stroke({ color: 0xf9a8d4, width: 3 * (1 - outerT * 0.45), alpha: fade * 0.85 });
    const innerT = Math.min(1, p * 1.4);
    this.groundG.ellipse(px, gy, 18 + innerT * 44, 6 + innerT * 12)
      .stroke({ color: 0xf6d58a, width: 2.5, alpha: fade * 0.95 });
  }

  /** Level-up front layer (Canvas drawLevelUpFront): spiraling petals, sparkle
   *  stars, and the 16-frame winged LEVEL UP crest with its LV sub-pill. */
  private drawLevelUpFront(state: GameState): void {
    const fx = state.levelUpFx;
    if (!fx) return;
    const p = clamp01(fx.timer / Math.max(0.1, fx.duration));
    const px = state.player.x;
    const gy = groundY(state.player.lane) - state.player.jump;
    for (let i = 0; i < 10; i += 1) {
      const start = i * 0.035;
      const localP = (p - start) / Math.max(0.1, 0.92 - start);
      if (localP <= 0 || localP >= 1) continue;
      const angle = localP * Math.PI * 2.6 + (i / 10) * Math.PI * 2;
      const radius = 26 + Math.sin(localP * Math.PI) * 26;
      const sx = px + Math.cos(angle) * radius;
      const sy = gy - 8 - localP * 135 + Math.sin(angle * 2) * 5;
      const alpha = localP < 0.15 ? localP / 0.15 : Math.max(0, 1 - (localP - 0.15) / 0.85);
      this.fxG.circle(sx, sy, 4).fill({ color: i % 2 === 0 ? 0xffd6e7 : 0xf9a8d4, alpha: alpha * 0.95 });
    }
    const starDefs = [
      { ox: -38, oy: -46, r: 9.5, d: 0.0 }, { ox: 42, oy: -64, r: 10.5, d: 0.08 },
      { ox: -24, oy: -98, r: 8.0, d: 0.14 }, { ox: 28, oy: -112, r: 8.5, d: 0.2 },
      { ox: -48, oy: -82, r: 7.5, d: 0.26 }, { ox: 46, oy: -38, r: 7.0, d: 0.32 },
    ];
    const easeOutBack = (t: number) => {
      const c1 = 1.70158;
      const c3 = c1 + 1;
      return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    };
    starDefs.forEach((s, i) => {
      const localP = (p - s.d) / 0.62;
      if (localP <= 0 || localP >= 1) return;
      const scale = localP < 0.35 ? easeOutBack(localP / 0.35) : Math.max(0, 1 - (localP - 0.35) / 0.65);
      const alpha = localP < 0.2 ? localP / 0.2 : Math.max(0, 1 - (localP - 0.2) / 0.8);
      const cx = px + s.ox;
      const cy = gy + s.oy - localP * 18;
      const rot = fx.timer * 1.8 + i;
      const pts: number[] = [];
      for (let k = 0; k < 8; k += 1) {
        const th = rot + (k * Math.PI) / 4;
        const rad = (k % 2 === 0 ? s.r : s.r * 0.28) * scale;
        pts.push(cx + Math.cos(th) * rad, cy + Math.sin(th) * rad);
      }
      this.fxG.poly(pts).fill({ color: i % 2 === 0 ? 0xfff7d6 : 0xf6d58a, alpha });
    });
    const frames = this.requestFrames(LEVEL_UP_DEF);
    if (!frames) return;
    const badgeElapsed = fx.timer * 1000 - 240;
    if (badgeElapsed < 0 || badgeElapsed > 1420) return;
    let frameIdx = 15;
    let acc = 0;
    for (let i = 0; i < LEVEL_UP_FRAME_MS.length; i += 1) {
      acc += LEVEL_UP_FRAME_MS[i];
      if (badgeElapsed < acc) { frameIdx = i; break; }
    }
    let scale = 1;
    if (badgeElapsed < 265) {
      const t = badgeElapsed / 265;
      scale = t < 0.6 ? 0.92 + (t / 0.6) * 0.12 : 1.04 - ((t - 0.6) / 0.4) * 0.04;
    }
    let driftY = 0;
    if (badgeElapsed >= 265 && badgeElapsed < 775) driftY = -10 * ((badgeElapsed - 265) / 510);
    else if (badgeElapsed >= 775 && badgeElapsed < 1175) driftY = -10;
    else if (badgeElapsed >= 1175) driftY = -10 - 6 * Math.min(1, (badgeElapsed - 1175) / 245);
    const badgeAlpha = badgeElapsed > 915 ? Math.max(0, 1 - (badgeElapsed - 915) / 505) : 1;
    if (badgeAlpha <= 0.01) return;
    const crestSize = Math.round(172 * 0.9);
    const halfCrest = crestSize * 0.5 + 8;
    const camX = state.cameraX ?? 0;
    const clampedX = clamp(px, camX + halfCrest, camX + GAME_WIDTH - halfCrest);
    const crestBaseY = Math.max(crestSize * 0.5 + 8, gy - 228);
    const crestY = crestBaseY + driftY;
    const sprite = this.take(this.effectPool, this.effectCursor);
    if (sprite) {
      this.effectCursor += 1;
      const tex = frameAt(frames, LEVEL_UP_DEF, Math.floor(frameIdx / 4), frameIdx % 4);
      this.drawCentered(sprite, tex, clampedX, crestY, crestSize * scale, crestSize * scale, 1, badgeAlpha);
    }
    if (frameIdx >= 4 && frameIdx <= 9) {
      const subAlpha = (frameIdx === 4 ? 0.85 : frameIdx === 9 ? 0.55 : 1) * badgeAlpha;
      const subLabel = fx.isMax ? `LV ${fx.level} MAX` : `LV ${fx.level}`;
      const sw = subLabel.length * 6 + 16;
      this.fxG.rect(clampedX - sw / 2, crestY + 43 - 9, sw, 18).fill({ color: 0x14101c, alpha: 0.88 * subAlpha });
      this.takeBang(subLabel, '#ffffff', 10, clampedX, crestY + 43, subAlpha);
    }
  }

  /** Web snare strands, Jorux ki pips/barrier, clone-mark pips above the hero
   *  (Canvas drawPlayerWebSnare / drawJoruxKiAura / drawPlayerCloneMarks). */
  private drawPlayerStatusFx(state: GameState): void {
    const player = state.player;
    const headLift = heroHeadLift(CHARACTERS[state.char]);
    if ((player.webSnareTimer ?? 0) > 0) {
      const x = player.x;
      const y = groundY(player.lane) - player.jump;
      for (let i = -2; i <= 2; i += 1) {
        this.fxG.moveTo(x - 24, y - 4 + i * 5)
          .quadraticCurveTo(x, y - 12 - i * 4, x + 24, y - 4 - i * 4)
          .stroke({ color: 0xf3e8ff, width: 2, alpha: 0.88 });
      }
      this.takeBang('WEBBED', '#f5d0fe', 11, x, y - 118);
    }
    if (state.char === 'jorux') {
      const ki = player.joruxKi ?? 0;
      const barrier = player.joruxBarrier ?? 0;
      if (ki > 0 || barrier > 0) {
        const x = player.x;
        const y = groundY(player.lane) - player.jump - 62;
        for (let i = 0; i < 5; i += 1) {
          const lit = i < ki;
          this.fxG.circle(x + (i - 2) * 16, y - 82, 4.5)
            .fill({ color: lit ? (ki >= 5 ? 0x7dd3fc : 0x38bdf8) : 0x7dd3fc, alpha: lit ? 1 : 0.25 });
        }
        if (barrier > 0) {
          this.fxG.circle(x, y, 68).stroke({ color: 0x7dd3fc, width: 2, alpha: 0.75 });
        }
      }
    }
    const feetY = groundY(player.lane) - player.jump;
    const cloneRow = (dy: number, stacks: number, max: number, color: number, pulseFast: boolean) => {
      if (stacks <= 0) return;
      const y = feetY + dy + headLift;
      const pulse = cloneMarkPulse(stacks, state.elapsed, pulseFast);
      for (let i = 0; i < max; i += 1) {
        const px = player.x + (i - (max - 1) / 2) * 13;
        const lit = i < stacks;
        const pts = diamondPoints(px, y, 4.5 * pulse, 5 * pulse);
        this.fxG.poly(pts).fill({ color, alpha: lit ? 1 : 0.16 });
        this.fxG.poly(pts).stroke({ color, width: 1.5, alpha: 1 });
      }
    };
    if ((player.cloneEarthMarkTimer ?? 0) > 0) cloneRow(-204, 1, 1, 0x6ee7b7, false);
    const ignite = (player.cloneIgniteTimer ?? 0) > 0 ? (player.cloneIgniteStacks ?? 0) : 0;
    if (ignite > 0) cloneRow(-186, ignite, 3, 0xfb923c, ignite >= 3);
    const threads = (player.cloneThreadTimer ?? 0) > 0 ? (player.cloneThreadStacks ?? 0) : 0;
    if (threads > 0) cloneRow(-168, threads, 4, 0xf9a8c9, threads >= 4);
    const statics = (player.cloneStaticTimer ?? 0) > 0 ? (player.cloneStaticStacks ?? 0) : 0;
    if (statics > 0) cloneRow(-150, statics, 5, 0x67e8f9, statics >= 5);
    const hexStacks = player.cloneHexStacks ?? 0;
    if (hexStacks > 0) {
      const maxed = hexStacks >= 3;
      const calm = hexStacks <= MARK_TONE.pvpCalmStacks;
      const y = feetY - 132 + headLift;
      const pulse = 1 + Math.sin(state.elapsed * (calm ? 3 : maxed ? 10 : 6)) * (calm ? 0.08 : maxed ? 0.22 : 0.12);
      for (let i = 0; i < 3; i += 1) {
        const px = player.x + (i - 1) * 15;
        const lit = i < hexStacks;
        const pts = diamondPoints(px, y, 5 * pulse, 6 * pulse);
        this.fxG.poly(pts).fill({ color: 0xc084fc, alpha: lit ? 1 : 0.16 });
        this.fxG.poly(pts).stroke({ color: 0xc084fc, width: 1.6, alpha: 1 });
      }
      if (maxed) {
        this.fxG.circle(player.x, y, 17)
          .stroke({ color: 0xc084fc, width: 1.6, alpha: 0.4 + 0.25 * Math.sin(state.elapsed * 10) });
      }
      this.takeBang('HEXED', '#e9d5ff', 10, player.x, y + 20);
    }
    if ((player.cloneStunTimer ?? 0) > 0) {
      this.takeBang('OVERLOADED!', '#cffafe', 11, player.x, feetY - 96 + headLift);
    }
  }

  /** Lantern Defense sacred lantern (Canvas drawSpiritLantern): aura pool,
   *  sprite, chamber glow, floating HP bar. Procedural fallback until loaded. */
  private drawSpiritLantern(state: GameState): void {
    if (state.mode !== 'lanternDefense' || state.lanternHp === undefined || !state.lanternMaxHp) {
      if (this.lanternSprite) this.lanternSprite.visible = false;
      return;
    }
    const x = GAME_WIDTH / 2;
    const y = groundY(1);
    const ratio = clamp01(state.lanternHp / state.lanternMaxHp);
    const pulse = 0.92 + Math.sin(state.elapsed * 4.2) * 0.08;
    const hitFlash = (state.lanternFlash ?? 0) > 0;
    const flameY = y - 101;
    this.fxG.circle(x, flameY, 132 * pulse).fill({ color: hitFlash ? 0xf87171 : 0xfbbf24, alpha: 0.16 });
    this.fxG.circle(x, flameY, 70 * pulse).fill({ color: hitFlash ? 0xf87171 : 0xf59e0b, alpha: 0.2 });
    this.shadowG.ellipse(x, y + 3, 36, 9).fill({ color: 0x000000, alpha: 0.48 });
    if (!this.lanternSprite && !this.lanternLoading) {
      this.lanternLoading = true;
      const url = `${import.meta.env.BASE_URL}resources/ui/spirit-lantern.webp`;
      this.loadedUrls.add(url);
      void Assets.load<Texture>(url).then((tex) => {
        if (this.destroyed) return;
        if (!this.lanternSprite) {
          this.lanternSprite = new Sprite(tex);
          this.lanternSprite.anchor.set(0.5);
          this.actorLayer.addChild(this.lanternSprite);
        } else {
          this.lanternSprite.texture = tex;
        }
      }).catch(() => undefined);
    }
    if (this.lanternSprite) {
      const tex = this.lanternSprite.texture;
      this.lanternSprite.scale.set(72 / Math.max(1, tex.width), 148 / Math.max(1, tex.height));
      this.lanternSprite.position.set(x, y - 148 + 10 + 74);
      this.lanternSprite.zIndex = Math.round(y);
      this.lanternSprite.visible = true;
      this.fxG.circle(x, flameY, 30 * pulse)
        .fill({ color: hitFlash ? 0xfecaca : ratio < 0.35 ? 0xfca5a5 : 0xfde047, alpha: 0.35 });
      if (hitFlash) {
        this.fxG.circle(x, flameY, 54).fill({ color: 0xf87171, alpha: 0.3 });
      }
    } else {
      this.fxG.rect(x - 16, y - 12, 32, 12).fill({ color: 0x3b3346, alpha: 1 });
      this.fxG.rect(x - 5, y - 58, 10, 46).fill({ color: 0x5c3c2e, alpha: 1 });
      this.fxG.rect(x - 18, y - 92, 36, 38).fill({ color: hitFlash ? 0xfecaca : ratio < 0.35 ? 0xfca5a5 : 0xfef3c7, alpha: 1 });
      this.fxG.rect(x - 18, y - 92, 36, 38).stroke({ color: 0x78350f, width: 2.5, alpha: 1 });
      this.fxG.circle(x, y - 73, 8 * pulse).fill({ color: hitFlash ? 0xef4444 : 0xf59e0b, alpha: 1 });
    }
    const barW = 84;
    const barH = 8;
    const barX = x - barW / 2;
    const barY = y - 148 - 4;
    this.fxG.rect(barX - 1, barY - 1, barW + 2, barH + 2).fill({ color: 0x0f0c18, alpha: 0.88 });
    this.fxG.rect(barX - 1, barY - 1, barW + 2, barH + 2).stroke({ color: 0xfbbf24, width: 1.2, alpha: 0.75 });
    this.fxG.rect(barX, barY, Math.max(0, barW * ratio), barH)
      .fill({ color: ratio > 0.5 ? 0xfbbf24 : ratio > 0.25 ? 0xf97316 : 0xef4444, alpha: 1 });
    this.takeLabel(`LANTERN ${Math.ceil(state.lanternHp)}/${state.lanternMaxHp}`, '#fef3c7', 10, x, barY - 9);
  }

  /** Center-screen boss attack name + counter hint (Canvas drawBossAttackLabel). */
  private drawBossAttackLabel(state: GameState): void {
    const boss = state.enemies.find((enemy) => enemy.kind === 'boss' && enemy.bossAttack
      && (enemy.bossId === 'samurai' || enemy.bossId === 'inferno' || enemy.bossId === 'dragononi'
        || enemy.bossId === 'demongod' || enemy.bossId === 'kitsune' || enemy.bossId === 'arachnid' || enemy.bossId === 'kurokage'));
    if (!boss?.bossAttack) return;
    const kind = boss.bossAttack.kind;
    const isAsura = boss.bossId === 'inferno';
    const isDragonOni = boss.bossId === 'dragononi';
    const isDemonGod = boss.bossId === 'demongod';
    const isKitsune = boss.bossId === 'kitsune';
    const isArachnid = boss.bossId === 'arachnid';
    const isKurokage = boss.bossId === 'kurokage';
    const table = (isKurokage ? KUROKAGE_BOSS_SKILLS : isArachnid ? ARACHNID_BOSS_SKILLS
      : isKitsune ? KITSUNE_BOSS_SKILLS : isDemonGod ? DEMON_GOD_BOSS_SKILLS
      : isDragonOni ? DRAGON_ONI_BOSS_SKILLS : isAsura ? ASURA_BOSS_SKILLS : SAMURAI_BOSS_SKILLS) as Record<string, { name: string }>;
    const name = table[kind]?.name;
    if (!name) return;
    let color = boss.bossPhase === 2 ? (isAsura ? '#ffd9a8' : '#d8b4fe') : '#fecdd3';
    if (isDragonOni) color = boss.bossPhase === 2 ? '#e9d5ff' : '#f5d0fe';
    if (isDemonGod) color = boss.bossPhase === 2 ? '#fecdd3' : '#ffe4e6';
    if (isKitsune) color = boss.bossPhase === 2 ? '#bae6fd' : '#e0f2fe';
    if (isArachnid) color = boss.bossPhase === 2 ? '#f5d0fe' : '#e879f9';
    if (isKurokage) color = (boss.kurokagePhase ?? 1) === 3 ? '#fde68a' : boss.bossPhase === 2 ? '#fcd34d' : '#fbbf24';
    this.takeLabel(name.toUpperCase(), color, 13, GAME_WIDTH / 2, 126);
    const hint = BOSS_LABEL_HINTS[kind];
    if (hint) {
      const hintColor = isArachnid ? '#fae8ff' : isKitsune ? '#e0f2fe' : isDemonGod ? '#ffe4e6'
        : isDragonOni ? '#f3e8ff' : isAsura ? '#ffedd5' : '#e9d5ff';
      this.takeLabel(hint, hintColor, 11, GAME_WIDTH / 2, 145);
    }
  }

  /** Screen-space overlays (Canvas drawOffscreenEnemyIndicators /
   *  drawUltCinemaOverlay / drawDojoCountdown / wave banner): no camera offset. */
  private drawScreenOverlays(state: GameState, graphics: GraphicsSettings): void {
    const camX = state.cameraX ?? 0;

    // Boss Intro overlay (3-act letterbox + title card + FIGHT! cue).
    if (state.bossIntro) {
      const bi = state.bossIntro;
      const t = bi.timer;
      const cx = GAME_WIDTH / 2;
      const barH = Math.round(GAME_HEIGHT * 0.08 * Math.min(1, t / 0.25));
      if (barH > 0) {
        this.screenG.rect(0, 0, GAME_WIDTH, barH).fill({ color: 0x04040a, alpha: 0.9 });
        this.screenG.rect(0, GAME_HEIGHT - barH, GAME_WIDTH, barH).fill({ color: 0x04040a, alpha: 0.9 });
      }
      if (t < BOSS_INTRO_FIGHT_AT) {
        const cardAlpha = clamp01(Math.min((t - 0.15) / 0.3, (BOSS_INTRO_FIGHT_AT - t) / 0.28));
        this.screenG.rect(0, 185, GAME_WIDTH, 118).fill({ color: 0x060812, alpha: 0.72 * cardAlpha });
        this.screenG.rect(cx - 210, 185, 420, 1.5).fill({ color: 0xf6d58a, alpha: 0.75 * cardAlpha });
        this.screenG.rect(cx - 210, 303, 420, 1.5).fill({ color: 0xf6d58a, alpha: 0.75 * cardAlpha });
        this.takeScreenText(bi.label || 'DEMON LORD APPROACHES', '#f87171', 11, cx, 206, cardAlpha);
        this.takeScreenText(bi.title || bi.bossId.toUpperCase(), '#fde68a', 28, cx, 240, cardAlpha, 'Georgia, serif');
        if (bi.threat) this.takeScreenText(bi.threat, '#cbd5e1', 12, cx, 274, cardAlpha);
      } else {
        const fAlpha = clamp01(1 - (t - BOSS_INTRO_FIGHT_AT) / 0.55);
        if (fAlpha > 0.02) {
          this.takeScreenText('FIGHT!', '#fde68a', 46, cx, GAME_HEIGHT / 2 - 20, fAlpha, 'Georgia, serif', 1 + (1 - fAlpha) * 0.25);
        }
      }
    }

    // Boss Death overlay (shockwave + letterbox + BOSS SLAIN banner).
    if (state.bossDeath) {
      const bd = state.bossDeath;
      const t = bd.timer;
      const cx = GAME_WIDTH / 2;
      const fadeIn = clamp01(t / 0.25);
      const barH = Math.round(GAME_HEIGHT * 0.075 * fadeIn);
      if (barH > 0) {
        this.screenG.rect(0, 0, GAME_WIDTH, barH).fill({ color: 0x04040a, alpha: 0.88 });
        this.screenG.rect(0, GAME_HEIGHT - barH, GAME_WIDTH, barH).fill({ color: 0x04040a, alpha: 0.88 });
      }
      if (t < 0.7) {
        const flashA = Math.max(0, 1 - t / 0.35);
        if (flashA > 0.01) this.flashG.rect(0, 0, GAME_WIDTH, GAME_HEIGHT).fill({ color: 0xfde68a, alpha: 0.24 * flashA });
      }
      const bAlpha = clamp01(Math.min((t - 0.1) / 0.3, 1));
      this.screenG.rect(0, 210, GAME_WIDTH, 86).fill({ color: 0x05070f, alpha: 0.76 * bAlpha });
      this.screenG.rect(cx - 220, 210, 440, 2).fill({ color: 0xf6d58a, alpha: 0.82 * bAlpha });
      this.screenG.rect(cx - 220, 296, 440, 2).fill({ color: 0xf6d58a, alpha: 0.82 * bAlpha });
      this.takeScreenText('BOSS SLAIN', '#fde68a', 34, cx, 246, bAlpha, 'Georgia, serif');
      if (bd.name) this.takeScreenText(bd.name, '#e2e8f0', 13, cx, 276, bAlpha);
    }

    // Offscreen enemy count pills.
    let offLeft = 0;
    let offRight = 0;
    for (const enemy of state.enemies) {
      if (enemy.dead) continue;
      if (enemy.x < camX - 24) offLeft += 1;
      else if (enemy.x > camX + GAME_WIDTH + 24) offRight += 1;
    }
    if (offLeft > 0 || offRight > 0) {
      const pulse = 0.72 + Math.sin(state.elapsed * 6.5) * 0.28;
      const pill = (x: number, label: string) => {
        this.screenG.rect(x - 18, 316 - 16, 36, 32).fill({ color: 0x0a0e18, alpha: 0.68 * pulse });
        this.screenG.rect(x - 18, 316 - 16, 36, 32).stroke({ color: 0xfde68a, width: 1.5, alpha: 0.66 * pulse });
        this.takeScreenText(label, '#fde68a', 13, x, 316, 0.88 * pulse);
      };
      if (offLeft > 0) pill(30, `‹${offLeft}`);
      if (offRight > 0) pill(GAME_WIDTH - 30, `${offRight}›`);
    }

    // Ult cinema: vignette + hero-tinted flash + letterbox bars.
    const remaining = state.ultCinemaTimer ?? 0;
    if (remaining > 0) {
      const total = state.ultCinemaDuration ?? 0.95;
      const elapsed = Math.max(0, total - remaining);
      const alpha = Math.min(1, elapsed / 0.08) * Math.min(1, remaining / 0.38);
      const flashAlpha = Math.max(0, 1 - elapsed / 0.28);
      const joruxUlt = state.char === 'jorux';
      if (this.vignetteSprite) {
        if (graphics.combatVfx !== 'low' && !(joruxUlt && !graphics.glowEnabled)) {
          const vigAlpha = joruxUlt
            ? Math.min(1, elapsed / 0.4) * Math.min(1, remaining / 0.38)
            : alpha;
          const px = clamp(state.player.x - camX, GAME_WIDTH * 0.1, GAME_WIDTH * 0.9);
          const py = clamp(groundY(state.player.lane) - 64 - state.player.jump, GAME_HEIGHT * 0.15, GAME_HEIGHT * 0.85);
          this.vignetteSprite.tint = joruxUlt ? 0x081840 : 0x06040e;
          this.vignetteSprite.position.set(px, py);
          this.vignetteSprite.alpha = vigAlpha * (joruxUlt ? 0.35 : 0.56);
          this.vignetteSprite.visible = true;
        } else {
          this.vignetteSprite.visible = false;
        }
      }
      if (flashAlpha > 0.01) {
        const accent = hexToNumber(state.ultCinemaColor ?? '#f6d58a');
        this.flashG.rect(0, 0, GAME_WIDTH, GAME_HEIGHT).fill({ color: accent, alpha: 0.22 * flashAlpha });
      }
      const barH = Math.round(GAME_HEIGHT * 0.07 * alpha);
      if (barH > 0) {
        this.screenG.rect(0, 0, GAME_WIDTH, barH).fill({ color: 0x04040a, alpha: 0.88 });
        this.screenG.rect(0, GAME_HEIGHT - barH, GAME_WIDTH, barH).fill({ color: 0x04040a, alpha: 0.88 });
      }
    } else if (this.vignetteSprite) {
      this.vignetteSprite.visible = false;
    }

    // Dojo count-in staging.
    const dojoRemaining = state.dojoCountdown ?? 0;
    const dojoFlash = state.dojoFightFlash ?? 0;
    if (dojoRemaining > 0 || dojoFlash > 0) {
      const isFight = dojoRemaining <= 0;
      const phase = dojoRemaining > 0 ? dojoCountdownPhase(dojoRemaining) : null;
      const label = phase ? phase.label : 'FIGHT!';
      const progress = phase ? phase.progress : 1 - dojoFlash / DOJO_FIGHT_FLASH_TIME;
      const punch = 1 + (isFight ? 0.4 : 0.28) * Math.pow(1 - clamp01(progress), 2);
      const cx = GAME_WIDTH / 2;
      const cy = GAME_HEIGHT / 2 - 30;
      const dojoAlpha = isFight ? Math.min(1, dojoFlash * 3) : 1;
      this.screenG.rect(cx - 340, cy - 60, 680, 120).fill({ color: 0x060c18, alpha: 0.45 * dojoAlpha });
      this.screenG.rect(cx - 270, cy - 54, 540, 1.5).fill({ color: 0xf6d58a, alpha: 0.78 * dojoAlpha });
      this.screenG.rect(cx - 210, cy + 52, 420, 1).fill({ color: 0xf6d58a, alpha: 0.6 * dojoAlpha });
      const fontPx = isFight ? 92 : label === 'ROUND 1' ? 56 : 88;
      this.takeScreenText(label, isFight ? '#ffb03a' : '#f6d58a', fontPx, cx, cy, dojoAlpha, 'Georgia, serif', punch);
      if (state.bannerSub) {
        this.takeScreenText(state.bannerSub, '#9ceeff', 15, cx, cy + 68, dojoAlpha);
      }
    }

    // Wave banner (title + subtitle).
    if (state.banner && state.bannerTime > 0) {
      const alpha = Math.min(1, state.bannerTime * 2.2);
      const centerY = 98 + (1 - alpha) * 8;
      const cx = GAME_WIDTH / 2;
      this.screenG.rect(cx - 220, centerY - 26, 440, 52).fill({ color: 0x060c18, alpha: 0.4 * alpha });
      this.screenG.rect(cx - 170, centerY - 24, 340, 1.5).fill({ color: 0xf6d58a, alpha: 0.78 * alpha });
      this.screenG.rect(cx - 140, centerY + 23, 280, 1).fill({ color: 0xf6d58a, alpha: 0.6 * alpha });
      this.takeScreenText(state.banner, '#f6d58a', 23, cx, centerY - 1, alpha, 'Georgia, serif');
      if (state.bannerSub) {
        this.takeScreenText(state.bannerSub, '#9ceeff', 11, cx, centerY + 16, alpha);
      }
    }
  }

  private hanaDefFor(kind: string): EffectAtlasDefinition | undefined {
    if (kind === 'petalBolt') return HANA_BOLT_VFX_ATLAS;
    return (SKILL_ATLASES as Partial<Record<string, EffectAtlasDefinition>>)[kind];
  }

  private takeBang(text: string, fill: string, fontSize: number, x: number, y: number, alpha = 1): void {
    if (this.bangCursor >= this.bangPool.length) return;
    const t = this.bangPool[this.bangCursor];
    this.bangCursor += 1;
    if (t.text !== text) t.text = text;
    if (t.style.fontSize !== fontSize) t.style.fontSize = fontSize;
    if (t.style.fill !== fill) t.style.fill = fill;
    t.position.set(x, y);
    t.alpha = alpha;
    t.visible = true;
  }

  private takeLabel(text: string, fill: string, fontSize: number, x: number, y: number): void {
    if (this.labelCursor >= this.labelPool.length) return;
    const t = this.labelPool[this.labelCursor];
    this.labelCursor += 1;
    if (t.text !== text) t.text = text;
    if (t.style.fontSize !== fontSize) t.style.fontSize = fontSize;
    if (t.style.fill !== fill) t.style.fill = fill;
    t.position.set(x, y);
    t.alpha = 1;
    t.visible = true;
  }

  private takeTag(text: string, fill: string, x: number, y: number): void {
    if (this.tagCursor >= this.tagPool.length) return;
    const t = this.tagPool[this.tagCursor];
    this.tagCursor += 1;
    if (t.text !== text) t.text = text;
    if (t.style.fontSize !== 9) t.style.fontSize = 9;
    if (t.style.fill !== fill) t.style.fill = fill;
    t.position.set(x, y);
    t.alpha = 1;
    t.visible = true;
  }

  private takeScreenText(
    text: string,
    fill: string,
    fontSize: number,
    x: number,
    y: number,
    alpha: number,
    fontFamily = 'Inter, system-ui, sans-serif',
    scale = 1,
  ): void {
    if (this.screenTextCursor >= this.screenTextPool.length) return;
    const t = this.screenTextPool[this.screenTextCursor];
    this.screenTextCursor += 1;
    if (t.text !== text) t.text = text;
    if (t.style.fontFamily !== fontFamily) t.style.fontFamily = fontFamily;
    if (t.style.fontSize !== fontSize) t.style.fontSize = fontSize;
    if (t.style.fill !== fill) t.style.fill = fill;
    t.scale.set(scale);
    t.position.set(x, y);
    t.alpha = alpha;
    t.visible = true;
  }

  private effectDefFor(effect: SkillEffect): EffectAtlasDefinition | undefined {
    // Same resolution order as Canvas drawSkillEffects.
    if ((GRIMM_VFX_FRAMES as Partial<Record<string, VfxWindow>>)[effect.kind]) return GRIMM_VFX_ATLAS;
    if (vexaBoltVfxFor(effect.kind)) return VEXA_BOLT_ATLAS;
    if (pebbleVfxFor(effect.kind)) return PEBBLE_VFX_ATLAS;
    if (lumiArrowVfxFor(effect.kind)) return LUMI_ARROW_VFX_ATLAS;
    return (SKILL_ATLASES as Partial<Record<string, EffectAtlasDefinition>>)[effect.kind];
  }

  /** Frame selection mirroring the Canvas generic-path chain in drawSkillEffects. */
  private genericEffectFrame(effect: SkillEffect, local: number, frameCount: number): number {
    const p = clamp01(local / Math.max(0.05, effect.duration));
    const grimm = (GRIMM_VFX_FRAMES as Partial<Record<string, VfxWindow>>)[effect.kind];
    if (grimm) {
      return Math.min(grimm.last, grimm.first + Math.floor(local * grimm.fps));
    }
    const pebble = pebbleVfxFor(effect.kind);
    if (pebble) {
      const span = pebble.last - pebble.first + 1;
      return pebble.loop
        ? pebble.first + (Math.floor(local * pebble.fps) % span)
        : Math.min(pebble.last, pebble.first + Math.floor(local * pebble.fps));
    }
    const lumi = lumiArrowVfxFor(effect.kind);
    if (lumi) {
      const span = lumi.last - lumi.first + 1;
      return lumi.loop
        ? lumi.first + (Math.floor(local * lumi.fps) % span)
        : Math.min(lumi.last, lumi.first + Math.floor(local * lumi.fps));
    }
    const bolt = vexaBoltVfxFor(effect.kind);
    if (bolt) {
      const win = bolt.last - bolt.first + 1;
      return bolt.progress
        ? bolt.first + Math.min(win - 1, Math.floor(p * win))
        : Math.min(bolt.last, bolt.first + Math.floor(local * bolt.fps));
    }
    if (effect.kind === 'golemAwakening') {
      return Math.min(15, Math.floor(local * GOLEM_AWAKENING.fps));
    }
    if (effect.kind === 'spiritFistBarrage') {
      return Math.min(15, Math.floor(local * SPIRIT_FIST_BARRAGE.fps));
    }
    if (effect.kind === 'earthAegis') {
      const phase = effect.damage ?? 0;
      if (phase === 2) {
        return 12 + Math.min(3, Math.floor(Math.max(0, local - effect.pulse) * EARTH_AEGIS.activationFps));
      }
      if (phase === 1 && local >= effect.pulse && local < effect.pulse + EARTH_AEGIS.deflectDuration) {
        return 9 + Math.min(2, Math.floor((local - effect.pulse) * EARTH_AEGIS.activationFps));
      }
      if (local < EARTH_AEGIS.activationDuration) {
        return Math.min(3, Math.floor(local * EARTH_AEGIS.activationFps));
      }
      if (phase === 3 && local >= effect.pulse && local < effect.pulse + EARTH_AEGIS.resonanceDuration) {
        return 8 + Math.min(3, Math.floor((local - effect.pulse) * EARTH_AEGIS.activationFps));
      }
      return 4 + (Math.floor(local * EARTH_AEGIS.loopFps) % 4);
    }
    if (effect.kind === 'seismicCounter') {
      return (effect.damage ?? 0) === 0
        ? Math.floor(local * 8) % 4
        : 4 + Math.min(11, Math.floor(p * 12));
    }
    if (effect.kind === 'faerieWard') {
      const formEnd = FAERIE_WARD.startupDuration + FAERIE_WARD.formDuration;
      const burstEnd = formEnd + FAERIE_WARD.burstDuration;
      const fadeStart = effect.duration - FAERIE_WARD.fadeDuration;
      if (local < FAERIE_WARD.startupDuration) {
        return Math.min(1, Math.floor(local * FAERIE_WARD.fps));
      }
      if (local < formEnd) {
        return 2 + Math.min(1, Math.floor((local - FAERIE_WARD.startupDuration) * FAERIE_WARD.fps));
      }
      if (local < burstEnd) {
        return 8 + Math.min(2, Math.floor((local - formEnd) * FAERIE_WARD.fps));
      }
      if (local < fadeStart) {
        return 4 + (Math.floor((local - burstEnd) * FAERIE_WARD.loopFps) % 4);
      }
      const fadeLocal = local - fadeStart;
      return 11 + Math.min(4, Math.floor(fadeLocal * (5 / FAERIE_WARD.fadeDuration)));
    }
    if (effect.kind === 'spiritBloomBarrage' || effect.kind === 'spiritLattice' || effect.kind === 'celestialSoulWeaver') {
      const fps = effect.kind === 'spiritBloomBarrage' ? SPIRIT_BLOOM_BARRAGE.fps
        : effect.kind === 'spiritLattice' ? SPIRIT_LATTICE.fps : CELESTIAL_SOUL_WEAVER.fps;
      return Math.min(15, Math.floor(local * fps));
    }
    const yukiRow = YUKI_PROJECTILE_ROW[effect.kind];
    if (yukiRow !== undefined) {
      return yukiRow * 4 + Math.min(3, Math.floor(p * 4));
    }
    return Math.min(frameCount - 1, Math.floor(p * frameCount));
  }

  private drawEnemyProjectiles(state: GameState): void {
    // Ranged-minion cast telegraph rings (Canvas drawEnemyProjectiles head).
    for (const enemy of state.enemies) {
      if (enemy.dead || enemy.state !== 'windup' || !enemy.minionId) continue;
      const spec = RANGED_MINION_SPECS[enemy.minionId];
      if (!spec) continue;
      const dir = state.player.x >= enemy.x ? 1 : -1;
      const x = enemy.x + dir * 24;
      const y = groundY(enemy.lane) - 44;
      const charge = 1 - clamp01(enemy.timer / spec.windup);
      const r = 7 + charge * 9;
      this.fxG.circle(x, y, r * 1.9).fill({ color: hexToNumber(spec.color), alpha: (0.45 + charge * 0.45) * 0.55 });
      this.fxG.circle(x, y, r * 0.9).stroke({ color: hexToNumber(spec.coreColor), width: 1.6, alpha: 0.9 });
    }

    for (const proj of state.enemyProjectiles ?? []) {
      const dir = proj.vx >= 0 ? 1 : -1;
      const y = groundY(proj.lane) - 44 + Math.sin(state.elapsed * 14 + proj.id) * 3.5;
      const color = hexToNumber(proj.color);
      const core = hexToNumber(proj.coreColor);
      // Ground contact shadow.
      this.shadowG.ellipse(proj.x, groundY(proj.lane) + 6, proj.radius * 1.1, 4.5)
        .fill({ color: 0x000000, alpha: 0.42 });
      // Trail tail + halo (Canvas gradients approximated with layered discs).
      const tailLen = proj.style === 'bolt' ? 42 : 30;
      this.fxG.ellipse(proj.x - dir * tailLen * 0.42, y, tailLen * 0.6, proj.radius * 0.72)
        .fill({ color, alpha: 0.5 });
      this.fxG.circle(proj.x, y, proj.radius * 1.85).fill({ color, alpha: 0.38 });
      this.fxG.circle(proj.x, y, proj.radius * 1.2).fill({ color, alpha: 0.55 });

      // Atlas cores: minion caster sheets + Kurokage P1-P3 sheets (additive —
      // opaque black-matte art, so 'add' is correctness, not glow).
      let drawn = false;
      const placeProj = (frames: Texture[] | undefined, frameIdx: number, w: number, h: number, facing: number, alpha: number) => {
        if (!frames) return false;
        const sprite = this.take(this.effectPool, this.effectCursor);
        if (!sprite) return false;
        this.effectCursor += 1;
        const tex = frames[Math.max(0, Math.min(15, frameIdx)) % frames.length];
        this.drawCentered(sprite, tex, proj.x, y, w, h, facing, alpha, 'add');
        return true;
      };
      const minionDef = MINION_PROJECTILE_ATLASES[proj.minionId];
      if (minionDef) {
        const t = clamp01(1 - proj.life / Math.max(0.001, proj.maxLife));
        const frameIdx = t < 0.12 ? Math.floor((t / 0.12) * 4)
          : t < 0.75 ? 4 + Math.floor((state.elapsed * 10 + proj.id) % 4)
          : t < 0.92 ? 8 + Math.floor(((t - 0.75) / 0.17) * 4)
          : 12 + Math.floor(((t - 0.92) / 0.08) * 4);
        drawn = placeProj(this.requestFrames(minionDef), frameIdx, proj.radius * 9, proj.radius * 9, dir, 0.95);
      }
      if (!drawn && proj.style === 'crescent') {
        const frameIdx = proj.life / proj.maxLife < 0.25
          ? 8 + Math.floor((1 - proj.life / proj.maxLife) * 8)
          : Math.floor((state.elapsed * 10 + proj.id) % 8);
        drawn = placeProj(
          this.requestFrames(KUROKAGE_PROJECTILE_ATLASES.crescent as unknown as EffectAtlasDefinition),
          frameIdx, 144, 144, dir, 0.9);
      }
      if (!drawn && proj.style === 'magatama') {
        const frameIdx = Math.floor((state.elapsed * 8 + proj.id) % 8);
        drawn = placeProj(
          this.requestFrames(KUROKAGE_PROJECTILE_ATLASES.magatama as unknown as EffectAtlasDefinition),
          frameIdx, 112, 112, 1, 0.9);
      }
      if (!drawn && proj.style === 'counterLance') {
        const frameIdx = Math.floor((state.elapsed * 12 + proj.id) % 8);
        drawn = placeProj(
          this.requestFrames(KUROKAGE_PROJECTILE_ATLASES.counterLance as unknown as EffectAtlasDefinition),
          frameIdx, 180, 60, dir, 0.9);
      }
      if (drawn) continue;

      // Procedural cores (Canvas cold-cache fallbacks, shapes simplified).
      if (proj.style === 'talisman') {
        const a = dir * 0.2;
        const cos = Math.cos(a);
        const sin = Math.sin(a);
        const hw = proj.radius * 0.9;
        const hh = proj.radius * 0.42;
        const pts: number[] = [];
        for (const [lx, ly] of [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]] as const) {
          pts.push(proj.x + lx * cos - ly * sin, y + lx * sin + ly * cos);
        }
        this.fxG.poly(pts).fill({ color: core, alpha: 0.95 });
        this.fxG.poly(pts).stroke({ color, width: 2, alpha: 0.95 });
      } else if (proj.style === 'bolt') {
        const r = proj.radius;
        this.fxG.poly([
          proj.x + dir * r * 1.35, y,
          proj.x - dir * r * 0.85, y - r * 0.58,
          proj.x - dir * r * 0.4, y,
          proj.x - dir * r * 0.85, y + r * 0.58,
        ]).fill({ color: core, alpha: 0.95 });
      } else {
        this.fxG.circle(proj.x, y, Math.max(2, proj.radius * 0.62)).fill({ color: core, alpha: 0.95 });
        this.fxG.circle(proj.x, y, proj.radius * 0.9).stroke({ color, width: 2, alpha: 0.95 });
      }
    }
  }

  public destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.canvas.removeEventListener('webglcontextlost', this.handleContextLost, false);
    const urls = [...this.loadedUrls];
    this.loadedUrls.clear();
    this.framesCache.clear();
    this.softCircleTex?.destroy();
    this.softCircleTex = null;
    this.vignetteTex?.destroy();
    this.vignetteTex = null;
    for (const tex of this.portraitTexCache.values()) tex.destroy(false);
    this.portraitTexCache.clear();
    this.app.destroy({ removeView: true });
    if (urls.length > 0) {
      void Assets.unload(urls).catch(() => undefined);
    }
  }
}
