import { Application, Assets, Container, Graphics, Rectangle, Sprite, Text, Texture } from 'pixi.js';
import type { AssetLibrary } from './assets';
import {
  ATLASES,
  BOSS_ATLASES,
  DEMON_ATLASES,
  ENEMIES,
  GAME_HEIGHT,
  GAME_WIDTH,
  HERO_RENDER_SIZE,
  MINION_ATLASES,
  MINION_CONFIGS,
  MINION_VFX_ATLASES,
  backdropForStage,
  enemyRenderSize,
  groundY,
  stageFor,
} from './config';
import type { GraphicsSettings } from './graphicsSettings';
import { PET_CONFIGS, type PetId } from './pets';
import type { AtlasDefinition, CharacterId, EffectAtlasDefinition, EnemyStateData, GameState } from './types';

const hexToNumber = (color: string): number => {
  const parsed = Number.parseInt(color.replace('#', ''), 16);
  return Number.isFinite(parsed) ? parsed : 0xffffff;
};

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

function frameAt(frames: Texture[], def: AtlasDefinition, row: number, col: number): Texture {
  const cols = def.columns || 4;
  const idx = Math.max(0, Math.min(frames.length - 1, row * cols + (col % cols)));
  return frames[idx];
}

export interface PixiBattleRendererOptions {
  /** Called if the WebGL context is lost so the host can fall back to Canvas 2D. */
  onContextLost?: () => void;
  /** Initial backing resolution scale (defaults to 1). */
  resolution?: number;
}

/**
 * Shared GPU-batched PixiJS battle renderer.
 *
 * Uses fixed pooled layers in strict depth order (zero per-frame Sprite/Text allocations):
 *   backdrop -> ground (telegraphs/hazards) -> shadows -> actors -> vfx/particles -> texts
 *
 * Textures load lazily from `AssetLibrary` paths and are sliced into cached
 * per-cell sub-textures. Calling `destroy()` releases all GPU textures cleanly.
 */
export class PixiBattleRenderer {
  public readonly app: Application;
  public readonly canvas: HTMLCanvasElement;
  private readonly assets: AssetLibrary;
  private readonly onContextLost?: () => void;

  private readonly backdropLayer = new Container();
  private readonly world = new Container();
  private readonly groundG = new Graphics();
  private readonly shadowG = new Graphics();
  private readonly actorLayer = new Container();
  private readonly vfxLayer = new Container();
  private readonly fxG = new Graphics();
  private readonly textLayer = new Container();

  private backdropSprite: Sprite | null = null;
  private currentBackdropKey = '';
  private heroSprite: Sprite | null = null;
  private allySprite: Sprite | null = null;
  private petSprite: Sprite | null = null;

  private readonly enemySprites = new Map<number, { sprite: Sprite; asset: string }>();
  private readonly burstPool: Sprite[] = [];
  private readonly textPool: Text[] = [];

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
    this.world.addChild(this.groundG);
    this.world.addChild(this.shadowG);
    this.world.addChild(this.actorLayer);
    this.world.addChild(this.vfxLayer);
    this.vfxLayer.addChild(this.fxG);
    this.world.addChild(this.textLayer);

    for (let i = 0; i < 16; i += 1) {
      const sprite = new Sprite(Texture.EMPTY);
      sprite.anchor.set(0.5);
      sprite.blendMode = 'add';
      sprite.visible = false;
      this.vfxLayer.addChild(sprite);
      this.burstPool.push(sprite);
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
        const frames: Texture[] = [];
        for (let r = 0; r < rows; r += 1) {
          for (let c = 0; c < cols; c += 1) {
            frames.push(new Texture({ source: tex.source, frame: new Rectangle(c * cw, r * ch, cw, ch) }));
          }
        }
        this.framesCache.set(def.asset, frames);
      })
      .catch(() => {
        this.loadingKeys.delete(def.asset);
      });
    return undefined;
  }

  private ensureBackdrop(stage: number, mode: GameState['mode']): void {
    const def = backdropForStage(stage, mode);
    if (this.currentBackdropKey === def.asset) return;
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
        const cover = Math.max(GAME_WIDTH / Math.max(1, tex.width), GAME_HEIGHT / Math.max(1, tex.height));
        this.backdropSprite.scale.set(cover);
        this.backdropSprite.position.set(GAME_WIDTH / 2, GAME_HEIGHT / 2);
      })
      .catch(() => undefined);
  }

  /** Evict enemy/minion textures on stage change to keep mobile VRAM bounded. */
  private checkStageTransition(state: GameState): void {
    const stage = stageFor(state.mode, state.chapter, state.wave);
    const stageKey = `${state.mode}:${stage}`;
    if (this.currentStageKey === stageKey) return;
    this.currentStageKey = stageKey;
    const keepHero = ATLASES[state.char].asset;
    const keepAlly = state.ally ? ATLASES[state.ally.char].asset : '';
    const toUnload: string[] = [];
    for (const [key, frames] of this.framesCache.entries()) {
      if (key === keepHero || key === keepAlly) continue;
      for (const f of frames) f.destroy(false);
      this.framesCache.delete(key);
      const url = this.urlFor(key);
      if (this.loadedUrls.delete(url)) toUnload.push(url);
    }
    if (toUnload.length > 0) {
      void Assets.unload(toUnload).catch(() => undefined);
    }
  }

  private drawActorSprite(
    sprite: Sprite,
    frames: Texture[],
    def: AtlasDefinition,
    row: number,
    col: number,
    x: number,
    y: number,
    facing: 1 | -1,
    size: number,
    zIndex: number,
    tint: number,
    alpha = 1,
  ): void {
    const cols = def.columns || 4;
    const rows = def.rows || 4;
    const cw = def.width / cols;
    const ch = def.height / rows;
    sprite.texture = frameAt(frames, def, row, col);
    sprite.scale.set((size / cw) * facing, size / ch);
    sprite.position.set(x, y);
    sprite.zIndex = zIndex;
    sprite.tint = tint;
    sprite.alpha = alpha;
    sprite.visible = true;
  }

  public render(state: GameState, graphics: GraphicsSettings): void {
    if (this.destroyed) return;
    const stage = stageFor(state.mode, state.chapter, state.wave);
    this.checkStageTransition(state);
    this.ensureBackdrop(stage, state.mode);

    const camX = state.cameraX ?? 0;
    this.world.position.x = -camX;
    this.groundG.clear();
    this.shadowG.clear();
    this.fxG.clear();

    const shadowFor = (x: number, lane: number, size: number) => {
      this.shadowG.ellipse(x, groundY(lane) + 5, size * 0.36, size * 0.11).fill({ color: 0x000000, alpha: 0.32 });
    };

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
      const y = groundY(enemy.lane) - air;
      const facing: 1 | -1 = state.player.x >= enemy.x ? 1 : -1;
      const tint = enemy.flash > 0 ? 0xff8a7a : enemy.freeze > 0 ? 0xa5d8ff : 0xffffff;
      this.drawActorSprite(entry.sprite, frames, def, row, col, enemy.x, y, facing, size, Math.round(groundY(enemy.lane)), tint);
      shadowFor(enemy.x, enemy.lane, size);

      if (enemy.eliteAffix && enemy.kind !== 'boss') {
        const pulse = 0.72 + Math.sin(state.elapsed * 5.2 + enemy.id) * 0.22;
        this.groundG
          .ellipse(enemy.x, groundY(enemy.lane) + 4, 34, 11)
          .stroke({ color: ELITE_COLORS[enemy.eliteAffix], width: 2.5, alpha: 0.55 * pulse });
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
    }
    for (const [id, entry] of [...this.enemySprites.entries()]) {
      if (!seen.has(id)) {
        this.actorLayer.removeChild(entry.sprite);
        entry.sprite.destroy({ texture: false });
        this.enemySprites.delete(id);
      }
    }

    // Story companion ally.
    if (state.ally) {
      const allyDef = ATLASES[state.ally.char as CharacterId];
      const allyFrames = allyDef ? this.requestFrames(allyDef) : undefined;
      if (allyDef && allyFrames) {
        if (!this.allySprite) {
          this.allySprite = new Sprite(allyFrames[0]);
          this.allySprite.anchor.set(0.5, 1);
          this.actorLayer.addChild(this.allySprite);
        }
        const aRow = state.ally.attack ? allyDef.rowMap.attack : state.ally.moving ? allyDef.rowMap.run : allyDef.rowMap.idle;
        const aCol = Math.floor(state.elapsed * (state.ally.moving ? 9 : 4)) % (allyDef.columns || 4);
        const allyY = groundY(state.ally.lane);
        const allyDowned = state.ally.aiState === 'downed';
        this.drawActorSprite(
          this.allySprite,
          allyFrames,
          allyDef,
          aRow,
          aCol,
          state.ally.x,
          allyY,
          state.ally.facing,
          HERO_RENDER_SIZE * 0.94,
          Math.round(allyY),
          allyDowned ? 0x94a3b8 : 0xffffff,
          allyDowned ? 0.5 : 1,
        );
        shadowFor(state.ally.x, state.ally.lane, HERO_RENDER_SIZE * 0.9);
      }
    } else if (this.allySprite) {
      this.allySprite.visible = false;
    }

    // Pet companion.
    if (state.pet) {
      const petCfg = PET_CONFIGS[state.pet.id as PetId];
      const petAtlas = petCfg?.atlas
        ? ({
            asset: petCfg.atlas.asset,
            file: petCfg.atlas.path,
            width: 2048,
            height: 2048,
            columns: petCfg.atlas.grid.cols,
            rows: petCfg.atlas.grid.rows,
            cellSize: 512,
          } as AtlasDefinition)
        : undefined;
      const petFrames = petAtlas ? this.requestFrames(petAtlas) : undefined;
      if (petCfg && petAtlas && petFrames) {
        if (!this.petSprite) {
          this.petSprite = new Sprite(petFrames[0]);
          this.petSprite.anchor.set(0.5, 1);
          this.actorLayer.addChild(this.petSprite);
        }
        const pRow = state.pet.syncTimer > 0 ? 3 : state.pet.assistTimer > 0 ? 2 : 1;
        const petSize = 512 * (petCfg.scale ?? 0.16);
        const pY = groundY(state.pet.lane);
        const petFacing: 1 | -1 = state.player.facing >= 0 ? 1 : -1;
        this.drawActorSprite(
          this.petSprite,
          petFrames,
          petAtlas,
          pRow,
          Math.floor(state.elapsed * 8) % 4,
          state.pet.x,
          pY,
          petFacing,
          petSize,
          Math.round(pY),
          0xffffff,
        );
        shadowFor(state.pet.x, state.pet.lane, petSize * 0.7);
      }
    } else if (this.petSprite) {
      this.petSprite.visible = false;
    }

    // Player hero.
    const player = state.player;
    const heroDef = ATLASES[state.char];
    const heroFrames = this.requestFrames(heroDef);
    if (heroFrames) {
      if (!this.heroSprite) {
        this.heroSprite = new Sprite(heroFrames[0]);
        this.heroSprite.anchor.set(0.5, 1);
        this.actorLayer.addChild(this.heroSprite);
      }
      let hRow = heroDef.rowMap.idle;
      let hCol = Math.floor(state.elapsed * 3) % (heroDef.columns || 4);
      if (player.attack) {
        const special = player.attack.kind === 'ultimate' || (player.attack.kind !== 'light' && player.attack.kind !== 'heavy');
        hRow = special ? heroDef.rowMap.special : heroDef.rowMap.attack;
        const dur = Math.max(0.001, player.attack.duration);
        hCol = Math.min((heroDef.columns || 4) - 1, Math.floor((player.attack.time / dur) * (heroDef.columns || 4)));
      } else if (player.moving) {
        hRow = heroDef.rowMap.run;
        hCol = Math.floor(state.elapsed * 10) % (heroDef.columns || 4);
      }
      const laneY = groundY(player.laneY ?? player.lane);
      const heroFacing: 1 | -1 = player.facing >= 0 ? 1 : -1;
      this.drawActorSprite(
        this.heroSprite,
        heroFrames,
        heroDef,
        hRow,
        hCol,
        player.x,
        laneY - player.jump,
        heroFacing,
        HERO_RENDER_SIZE,
        Math.round(laneY) + 1,
        (player.hurtT ?? 0) > 0 ? 0xff9a8a : 0xffffff,
      );
      shadowFor(player.x, player.laneY ?? player.lane, HERO_RENDER_SIZE);
    }

    // Skill effects & enemy projectiles.
    state.effects.forEach((effect, i) => {
      if (effect.time < effect.delay) return;
      const y = groundY(effect.lane) - 46;
      const color = effect.hostile ? 0xf87171 : EFFECT_COLORS[Math.abs(effect.kind.length + i) % EFFECT_COLORS.length];
      const travel = /arrow|projectile|bolt|orb|lance|wave/i.test(effect.kind) ? effect.facing * effect.time * 520 : 0;
      const x = effect.x + travel;
      const effectRadius = effect.radius ?? 0;
      const r = Math.max(10, effectRadius > 0 ? effectRadius * 0.55 : 16 + effect.pulse * 44);
      this.fxG.circle(x, y, r).fill({ color, alpha: 0.28 });
      this.fxG.circle(x, y, r * 0.55).fill({ color, alpha: 0.5 });
    });

    for (const proj of state.enemyProjectiles ?? []) {
      const y = groundY(proj.lane) - 52;
      const lifeRatio = proj.maxLife > 0 ? Math.max(0, Math.min(1, proj.life / proj.maxLife)) : 1;
      this.fxG.circle(proj.x, y, proj.radius * 1.7).fill({ color: hexToNumber(proj.color), alpha: 0.35 * lifeRatio + 0.1 });
      this.fxG.circle(proj.x, y, Math.max(2, proj.radius)).fill({ color: hexToNumber(proj.coreColor), alpha: 0.95 });
    }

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
      sprite.texture = frameAt(frames, BURST_DEF_LIKE, burst.row, Math.floor(progress * 4));
      const cfg = MINION_CONFIGS[burst.minionId];
      const burstSize = burst.size * (graphics.glowEnabled ? 0.92 : 0.72);
      sprite.scale.set((burstSize / 512) * burst.facing, burstSize / 512);
      sprite.position.set(burst.x, groundY(burst.lane) - (cfg?.aerial ? 20 : 0) - burst.size * 0.42);
      sprite.alpha = progress < 0.72 ? 0.92 : Math.max(0, ((1 - progress) / 0.28) * 0.92);
      sprite.visible = true;
    }

    // Particles.
    for (const p of state.particles) {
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
  }

  public destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.canvas.removeEventListener('webglcontextlost', this.handleContextLost, false);
    const urls = [...this.loadedUrls];
    this.loadedUrls.clear();
    this.framesCache.clear();
    this.app.destroy({ removeView: true });
    if (urls.length > 0) {
      void Assets.unload(urls).catch(() => undefined);
    }
  }
}
