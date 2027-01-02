import { Application, Assets, CanvasSource, Container, Graphics, Rectangle, Sprite, Text, Texture } from 'pixi.js';
import type { AssetLibrary } from './assets';
import {
  ARACHNID_BOSS_ATLASES,
  ASURA_BOSS_ATLASES,
  ATLASES,
  BOSS_ATLASES,
  CELESTIAL_SOUL_WEAVER,
  CHARACTERS,
  DEMON_ATLASES,
  DEMON_GOD_BOSS_ATLASES,
  DRAGON_ONI_BOSS_ATLASES,
  EARTH_AEGIS,
  ENEMIES,
  FAERIE_WARD,
  GAME_HEIGHT,
  GAME_WIDTH,
  GOLEM_AWAKENING,
  GRIMM_VFX_ATLAS,
  GRIMM_VFX_FRAMES,
  HERO_RENDER_SIZE,
  JORUX_SKILLS_ATLAS,
  KITSUNE_BOSS_ATLASES,
  KUROKAGE_BOSS_ATLASES,
  LANE_HOP_DURATION,
  LANE_HOP_HEIGHT,
  LUMI_ARROW_VFX_ATLAS,
  MARK_TONE,
  MINION_ATLASES,
  MINION_CONFIGS,
  MINION_VFX_ATLASES,
  PEBBLE_VFX_ATLAS,
  PET_PROJECTILES_ATLAS,
  PET_PROJECTILE_ROW,
  PLAYER_KNOCKBACK,
  REN_IGNITE_MARK_ATLAS,
  SAMURAI_BOSS_ATLASES,
  SIDE_SCROLL_PAD,
  SPIRIT_BLOOM_BARRAGE,
  SPIRIT_FIST_BARRAGE,
  SPIRIT_LATTICE,
  SKILL_ATLASES,
  STATE_ATLASES,
  VEXA_BOLT_ATLAS,
  YUKI_FROSTBITE,
  YUKI_FROSTBITE_MARK_ATLAS,
  backdropForStage,
  enemyRenderSize,
  groundY,
  legionFrameAt,
  sanctuaryFrameAt,
  lumiArrowVfxFor,
  pebbleVfxFor,
  stageFor,
  vexaBoltVfxFor,
  type VfxWindow,
} from './config';
import { ambientParticleDensity, type GraphicsSettings } from './graphicsSettings';
import { cloverMoteCellIndex } from './astaPassive';
import { spiritFlowerBurstCell } from './lumiPassive';
import { PEBBLE_ASSIST_ANIM, PET_CONFIGS, type PetId } from './pets';
import {
  YUKI_ULT_SPRITE_SCALE,
  frostbiteMarkFrame,
  heroBodyScale,
  heroPoseOverride,
  igniteMarkFrame,
  joruxBasicPose,
  joruxUltPose,
  pickHeroState,
} from './renderer';
import { hexBurstCell } from './vexaPassive';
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

  private effectCursor = 0;
  private bossCursor = 0;
  private markCursor = 0;
  private passiveCursor = 0;
  private tagCursor = 0;

  private readonly framesCache = new Map<string, Texture[]>();
  private readonly loadingKeys = new Set<string>();
  private readonly loadedUrls = new Set<string>();
  private currentStageKey = '';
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
      this.currentBackdropKey = def.asset;
      const url = this.urlFor(def.asset);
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
    const keep = new Set<string>([ATLASES[state.char].asset]);
    if (state.ally) keep.add(ATLASES[state.ally.char].asset);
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
    this.effectCursor = 0;
    this.bossCursor = 0;
    this.markCursor = 0;
    this.passiveCursor = 0;
    this.tagCursor = 0;


    // Boss ground hazards & telegraphs.
    for (const hazard of state.bossHazards) {
      const active = hazard.time >= hazard.delay;
      const y = groundY(hazard.lane);
      const pulse = 0.5 + Math.sin(state.elapsed * 10) * 0.5;
      this.groundG.ellipse(hazard.x, y + 4, hazard.radius, hazard.radius * 0.32).fill({
        color: active ? 0xfb923c : 0xfbbf24,
        alpha: active ? 0.5 : 0.16 + pulse * 0.2,
      });
      this.groundG.ellipse(hazard.x, y + 4, hazard.radius * 0.55, hazard.radius * 0.18).fill({
        color: active ? 0xef4444 : 0xf59e0b,
        alpha: active ? 0.65 : 0.25 + pulse * 0.25,
      });
    }
    // Generic boss wind-up telegraph (Canvas telegraphs are per-boss shaped;
    // this marks the strike zone during windup for every boss attack kind).
    for (const enemy of state.enemies) {
      const attack = enemy.bossAttack;
      if (enemy.kind !== 'boss' || !attack || attack.time >= attack.windup) continue;
      const tx = attack.targetX !== 0 ? attack.targetX : enemy.x + attack.facing * 72;
      const ty = groundY(attack.targetLane || enemy.lane);
      const pulse = 0.5 + Math.sin(state.elapsed * 12) * 0.5;
      this.groundG.ellipse(tx, ty + 4, 130, 34).fill({ color: 0xef4444, alpha: 0.08 + pulse * 0.08 });
      this.groundG.ellipse(tx, ty + 4, 130, 34).stroke({ color: 0xf87171, width: 2, alpha: 0.4 + pulse * 0.4 });
    }

    this.drawBossFlourishes(state, graphics);

    // Enemies (Y-sorted via zIndex).
    const seen = new Set<number>();
    for (const enemy of state.enemies) {
      if (enemy.dead) continue;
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

      const row = enemy.state === 'windup' || enemy.flash > 0 ? def.rowMap.attack : def.rowMap.run;
      const col = Math.floor(state.elapsed * (row === def.rowMap.run ? 9 : 6) + enemy.id) % (def.columns || 4);
      const size = enemyRenderSize(enemy) * (enemy.renderScale ?? 1);
      let air = 0;
      const minionCfg = enemy.minionId ? MINION_CONFIGS[enemy.minionId] : undefined;
      if (minionCfg?.aerial && enemy.freeze <= 0) air = 18 + Math.sin(state.elapsed * 2.8 + enemy.id) * 6;
      air += enemy.bossAttack?.airHeight ?? 0;
      const y = groundY(enemy.lane) - air;
      const facing: 1 | -1 = state.player.x >= enemy.x ? 1 : -1;
      const tint = enemy.flash > 0 ? 0xff8a7a : enemy.freeze > 0 ? 0xa5d8ff : 0xffffff;
      this.drawActorSprite(entry.sprite, frames, def, row, col, enemy.x, y, facing, size, Math.round(groundY(enemy.lane)), tint);
      this.shadowFor(enemy.x, enemy.lane, size);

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
          tag.style.fill = `#${ELITE_COLORS[enemy.eliteAffix].toString(16).padStart(6, '0')}`;
          tag.position.set(enemy.x, y - 104);
          tag.alpha = 0.92;
          tag.visible = true;
        }
      }

      if (enemy.hp < enemy.maxHp && enemy.maxHp > 0) {
        const ratio = Math.max(0, Math.min(1, enemy.hp / enemy.maxHp));
        const barW = size * 0.62;
        const barH = enemy.kind === 'boss' ? 7 : 4;
        const barY = y - size - barH - 8;
        const barColor = ratio > 0.5 ? 0x7ee787 : ratio > 0.25 ? 0xfbbf24 : 0xf87171;
        this.fxG.rect(enemy.x - barW / 2, barY, barW, barH).fill({ color: 0x000000, alpha: 0.45 });
        this.fxG.rect(enemy.x - barW / 2, barY, barW * ratio, barH).fill({ color: barColor, alpha: 0.95 });
      }

      this.drawEnemyMarks(state, enemy, y, size, graphics);
    }
    for (const [id, entry] of [...this.enemySprites.entries()]) {
      if (!seen.has(id)) {
        this.actorLayer.removeChild(entry.sprite);
        entry.sprite.destroy({ texture: false });
        this.enemySprites.delete(id);
      }
    }

    this.drawAlly(state);
    this.drawPassives(state, graphics);
    this.drawHero(state, graphics, overT);
    this.drawPet(state);
    this.drawSkillEffects(state, graphics);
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

    // Pooled floating damage texts.
    for (let i = 0; i < this.textPool.length; i += 1) {
      const text = this.textPool[i];
      const ft = graphics.damageNumbers ? state.texts[i] : undefined;
      if (!ft) {
        text.visible = false;
        continue;
      }
      const ratio = ft.maxLife ? Math.max(0, Math.min(1, ft.life / ft.maxLife)) : 1;
      text.visible = true;
      text.text = ft.text;
      text.style.fontSize = ft.tier === 'ultimate' ? 30 : ft.tier === 'crit' ? 24 : ft.tier === 'elemental' ? 19 : 15;
      text.style.fill = ft.color;
      text.position.set(ft.x, ft.y);
      text.alpha = 0.35 + ratio * 0.65;
    }

    this.hideTail(this.effectPool, this.effectCursor);
    this.hideTail(this.bossPool, this.bossCursor);
    this.hideTail(this.markPool, this.markCursor);
    this.hideTail(this.passivePool, this.passiveCursor);
    this.hideTail(this.tagPool, this.tagCursor);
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

  /** Frostbite + Ignite overhead marks (Canvas `drawEnemy` mark sheets). */
  private drawEnemyMarks(state: GameState, enemy: EnemyStateData, feetY: number, size: number, graphics: GraphicsSettings): void {
    if (!graphics.glowEnabled && graphics.combatVfx === 'low') return;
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

    // Vexa's Hex bursts.
    if (graphics.glowEnabled) {
      for (const b of state.hexBursts ?? []) {
        const cell = hexBurstCell(b.time);
        const drawSize = cell >= 12 ? 168 : 118;
        const gy = groundY(b.lane);
        placePassive(VEXA_PASSIVE, Math.floor(cell / 4), cell % 4, b.x, gy - 62, drawSize, drawSize, 1, 1, Math.round(gy));
      }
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
      this.fxG.arc(player.x, cy, 44, -1.2, 1.2).stroke({
        color: 0x6ee7b7, width: 5, alpha: 0.5 + clamp01(player.guardTimer) * 0.5,
      });
      this.fxG.arc(player.x + 9 * (player.facing >= 0 ? 1 : -1), cy, 31, -1.1, 1.1).stroke({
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
      this.fxG.arc(player.x, y - 72, radius, start, start + 2.3).stroke({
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
    if (!frames) return;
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

      // Pet shots (shared pet projectile sheet, per-pet row).
      if (effect.kind === 'petShot' || effect.kind === 'petShotCast' || effect.kind === 'petShotHit') {
        const petRow = state.pet ? PET_PROJECTILE_ROW[state.pet.id] : undefined;
        if (petRow !== undefined) {
          const col = effect.kind === 'petShotCast' ? 0 : effect.kind === 'petShot' ? 1
            : local < effect.duration * 0.5 ? 2 : 3;
          const frame = petRow * (PET_PROJECTILES_ATLAS.columns || 4) + col;
          const w = effect.kind === 'petShotHit' ? 148 : 128;
          // Canvas: drawH = drawW * (cellH / cellW) from the actual sheet.
          const cellAspect = PET_PROJECTILES_ATLAS.width && PET_PROJECTILES_ATLAS.height
            ? (PET_PROJECTILES_ATLAS.height / (PET_PROJECTILES_ATLAS.rows || 4))
              / (PET_PROJECTILES_ATLAS.width / (PET_PROJECTILES_ATLAS.columns || 4))
            : 1;
          const h = w * cellAspect;
          const petFade = clamp01(Math.min(local * 18, (effect.duration - local) * 10));
          placeEffect(PET_PROJECTILES_ATLAS, frame, effect.x, gy - 72, w, h, effect.facing, petFade);
          return;
        }
        if (effect.kind !== 'petShot') return;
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
    for (const proj of state.enemyProjectiles ?? []) {
      const y = groundY(proj.lane) - 52;
      const lifeRatio = proj.maxLife > 0 ? Math.max(0, Math.min(1, proj.life / proj.maxLife)) : 1;
      this.fxG.circle(proj.x, y, proj.radius * 1.7).fill({ color: hexToNumber(proj.color), alpha: 0.35 * lifeRatio + 0.1 });
      this.fxG.circle(proj.x, y, Math.max(2, proj.radius)).fill({ color: hexToNumber(proj.coreColor), alpha: 0.95 });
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
    this.app.destroy({ removeView: true });
    if (urls.length > 0) {
      void Assets.unload(urls).catch(() => undefined);
    }
  }
}
