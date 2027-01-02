import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Application, Assets, Container, Graphics, Rectangle, Sprite, Text, Texture, Ticker } from 'pixi.js';
import { AssetLibrary } from '../game/assets';
import {
  ATLASES,
  BACKGROUNDS,
  BOSS_ATLASES,
  DEMON_ATLASES,
  ENEMIES,
  GAME_HEIGHT,
  GAME_WIDTH,
  HERO_RENDER_SIZE,
  MINION_ATLASES,
  MINION_CONFIGS,
  MINION_VFX_ATLASES,
  enemyRenderSize,
  groundY,
} from '../game/config';
import { PET_CONFIGS } from '../game/pets';
import { applyGraphicsPreset, type GraphicsPresetId } from '../game/graphicsSettings';
import { drawGame } from '../game/renderer';
import {
  createGameState,
  restartStage,
  spawnEnemy,
  startAttack,
  startJump,
  startSkill,
  startUltimate,
  updateGame,
} from '../game/simulation';
import type { AtlasDefinition, EffectAtlasDefinition, EnemyStateData, GameState, InputState, SkillId } from '../game/types';

/**
 * Real-game PixiJS A/B slice (`?pixi-battle=1`).
 *
 * This runs the actual simulation (Ren, Story Stage 1, real AssetLibrary
 * atlases, real render sizes — hero 148px, `enemyRenderSize` per enemy, lane
 * ground lines) and renders it two ways behind a query toggle:
 * - `renderer=canvas`: the shipping `drawGame` Canvas renderer (pixel-for-pixel
 *   the real game frame, all VFX included).
 * - `renderer=pixi|webgpu` (default): a PixiJS view of the same state —
 *   backdrop, hero/enemies/pet sprites at real sizes, HP bars, particles,
 *   damage texts, enemy projectile orbs, boss hazard telegraphs, real
 *   minion-VFX burst sheets, and simplified skill-effect shapes. Remaining
 *   approximations vs `drawGame`: layered/parallax backgrounds (single
 *   cover), boss cinematic/intro sequences, per-boss attack-atlas flourishes,
 *   and grade/vignette passes. Treat numbers as a near-parity comparison and
 *   visuals as the thing to eyeball for shimmer/misalignment at real sizes.
 *
 * Scripted autoplay (default on) drives an identical fight in both modes, so
 * frame-time stats are comparable on a real phone. The shipping game is
 * untouched; Pixi code stays in this lazy chunk.
 */
const REN_SKILLS: SkillId[] = ['blazingLunge', 'flameWheel', 'dragonsBreath'];
const STAGE1_MINIONS = ['shrineAcolyte', 'ashigaruBrute', 'crimsonBannerOni'] as const;

interface BattleStats {
  fps: number;
  avgMs: number;
  p95Ms: number;
  p99Ms: number;
  long25: number;
  long50: number;
  renderer: string;
  backing: string;
  kills: number;
  time: number;
  entities: string;
}

const rootStyle: CSSProperties = {
  position: 'fixed',
  inset: 0,
  overflow: 'hidden',
  background: '#05080f',
  color: '#f8fafc',
  fontFamily: 'system-ui, -apple-system, sans-serif',
  touchAction: 'none',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
};

const stageWrapStyle: CSSProperties = {
  position: 'relative',
  width: 'min(100vw, calc(100dvh * 16 / 9))',
  aspectRatio: '16 / 9',
  maxHeight: '100dvh',
};

const overlayStyle: CSSProperties = {
  position: 'absolute',
  top: 12,
  left: 12,
  zIndex: 5,
  maxWidth: 'min(94vw, 480px)',
  maxHeight: 'calc(100% - 24px)',
  overflowY: 'auto',
  padding: '14px 16px',
  borderRadius: 16,
  border: '1px solid rgba(255,255,255,0.16)',
  background: 'rgba(8,12,24,0.74)',
  backdropFilter: 'blur(10px)',
  WebkitBackdropFilter: 'blur(10px)',
};

const eyebrowStyle: CSSProperties = {
  fontSize: 11,
  letterSpacing: '0.24em',
  textTransform: 'uppercase',
  color: '#fde68a',
  fontWeight: 800,
};

const chipRowStyle: CSSProperties = { display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 };
const chipStyle: CSSProperties = {
  padding: '5px 9px',
  borderRadius: 999,
  background: 'rgba(255,255,255,0.09)',
  border: '1px solid rgba(255,255,255,0.12)',
  fontSize: 12,
  fontVariantNumeric: 'tabular-nums',
};
const buttonRowStyle: CSSProperties = { display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10, alignItems: 'center' };
const smallButtonStyle: CSSProperties = {
  padding: '7px 10px',
  borderRadius: 999,
  border: '1px solid rgba(255,255,255,0.18)',
  background: 'rgba(255,255,255,0.08)',
  color: '#e2e8f0',
  fontSize: 12,
  fontWeight: 700,
  cursor: 'pointer',
  textDecoration: 'none',
};
const activeButtonStyle: CSSProperties = {
  ...smallButtonStyle,
  background: 'rgba(253,230,138,0.92)',
  color: '#451a03',
  borderColor: 'rgba(253,230,138,0.92)',
};

const controlsStyle: CSSProperties = {
  position: 'absolute',
  left: '50%',
  bottom: 14,
  transform: 'translateX(-50%)',
  zIndex: 5,
  display: 'flex',
  flexWrap: 'wrap',
  justifyContent: 'center',
  gap: 8,
  maxWidth: '96vw',
  userSelect: 'none',
  WebkitUserSelect: 'none',
};

const padButtonStyle: CSSProperties = {
  width: 54,
  height: 54,
  borderRadius: 999,
  border: '1px solid rgba(255,255,255,0.22)',
  background: 'rgba(8,12,24,0.66)',
  color: '#f8fafc',
  fontSize: 22,
  lineHeight: 1,
  touchAction: 'none',
  cursor: 'pointer',
};

interface ManualInput {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jump: boolean;
  attack: boolean;
  skill: boolean;
  ult: boolean;
}

type RendererMode = 'canvas' | 'pixi' | 'webgpu';

const hexToNumber = (color: string): number => {
  const parsed = Number.parseInt(color.replace('#', ''), 16);
  return Number.isFinite(parsed) ? parsed : 0xffffff;
};

export default function PixiBattlePrototype() {
  const mountRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<ManualInput>({
    left: false,
    right: false,
    up: false,
    down: false,
    jump: false,
    attack: false,
    skill: false,
    ult: false,
  });
  const statsApiRef = useRef<{ reset: () => void } | null>(null);
  const [stats, setStats] = useState<BattleStats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  // On phone-sized screens the full panel would cover the fight, so start
  // collapsed to a small pill (tap to expand); it also scrolls internally.
  const [panelOpen, setPanelOpen] = useState(
    () => typeof window === 'undefined' || (window.innerHeight >= 520 && window.innerWidth >= 640),
  );
  const shortScreen = typeof window !== 'undefined' && (window.innerHeight < 520 || window.innerWidth < 640);

  const searchParams = new URLSearchParams(window.location.search);
  const rendererParam = searchParams.get('renderer');
  const rendererMode: RendererMode =
    rendererParam === 'canvas' ? 'canvas' : rendererParam === 'webgpu' ? 'webgpu' : 'pixi';
  const presetParam = searchParams.get('preset');
  const preset: GraphicsPresetId =
    presetParam === 'mobile' || presetParam === 'high' || presetParam === 'ultra' || presetParam === 'medium'
      ? presetParam
      : 'low';
  // Concurrent-enemy target: default 6 (real Story caps are <=8 alive);
  // &foes=16 stresses draw/sim at busy-fight counts a cap raise would need.
  const foesTarget = Math.max(1, Math.min(24, Math.floor(Number(searchParams.get('foes')) || 6)));
  const [autoplay, setAutoplay] = useState(searchParams.get('auto') !== '0');
  const autoplayRef = useRef(autoplay);
  useEffect(() => {
    autoplayRef.current = autoplay;
  }, [autoplay]);

  const withParams = (updates: Record<string, string | null>) => {
    const p = new URLSearchParams(window.location.search);
    for (const [key, value] of Object.entries(updates)) {
      if (value === null) p.delete(key);
      else p.set(key, value);
    }
    const q = p.toString();
    return `${window.location.pathname}${q ? `?${q}` : ''}`;
  };

  useEffect(() => {
    let cancelled = false;
    let cleanup: (() => void) | undefined;
    const mount = mountRef.current;
    if (!mount) return;
    const manual = inputRef.current;
    const graphics = applyGraphicsPreset(preset);
    const backingScale = graphics.renderScale * Math.min(window.devicePixelRatio || 1, graphics.dprCap);

    const samples: number[] = [];
    let lastFrameAt = performance.now();
    let lastStatsAt = 0;
    let measuringSince = lastFrameAt + 800;
    let resets = 0;

    const assets = new AssetLibrary();
    const state: GameState = createGameState('ren', 'story', 'normal', true, 1);
    const simInput: InputState = { left: false, right: false, up: false, down: false };

    const recordFrame = (now: number, rendererLabel: string, backing: string) => {
      const delta = now - lastFrameAt;
      lastFrameAt = now;
      if (now < measuringSince || delta <= 0 || delta > 250) return;
      samples.push(delta);
      if (samples.length > 900) samples.shift();
      if (now - lastStatsAt > 500 && samples.length > 10) {
        lastStatsAt = now;
        const sorted = [...samples].sort((a, b) => a - b);
        const avg = samples.reduce((sum, ms) => sum + ms, 0) / samples.length;
        const pct = (q: number) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * q))] ?? avg;
        const alive = state.enemies.filter((e) => !e.dead).length;
        setStats({
          fps: Math.round(1000 / Math.max(avg, 0.01)),
          avgMs: avg,
          p95Ms: pct(0.95),
          p99Ms: pct(0.99),
          long25: samples.filter((ms) => ms > 25).length,
          long50: samples.filter((ms) => ms > 50).length,
          renderer: rendererLabel,
          backing,
          kills: state.kills,
          time: state.elapsed,
          entities: `${alive} enemies · ${state.particles.length} particles · ${state.texts.length} texts · ${state.effects.length} fx${resets ? ` · resets ${resets}` : ''}`,
        });
      }
    };
    statsApiRef.current = {
      reset: () => {
        samples.length = 0;
        lastFrameAt = performance.now();
        lastStatsAt = 0;
        measuringSince = lastFrameAt + 600;
      },
    };

    // ---- shared fight driver (identical for both renderers) ----
    let spawnTimer = 0;
    let skillTimer = 1.2;
    let skillIndex = 0;
    let jumpTimer = 2.5;

    const maintainEnemies = (dt: number) => {
      spawnTimer -= dt;
      const alive = state.enemies.filter((e) => !e.dead).length;
      if (alive < foesTarget && spawnTimer <= 0) {
        spawnTimer = foesTarget > 8 ? 0.35 : 0.8;
        spawnEnemy(state);
        if (state.enemies.filter((e) => !e.dead).length < foesTarget) spawnEnemy(state);
      }
    };

    const driveFight = (dt: number) => {
      const wantJump = manual.jump || false;
      const wantAttack = manual.attack;
      const wantSkill = manual.skill;
      const wantUlt = manual.ult;
      manual.jump = false;
      manual.attack = false;
      manual.skill = false;
      manual.ult = false;

      simInput.left = manual.left;
      simInput.right = manual.right;
      simInput.up = manual.up;
      simInput.down = manual.down;

      let jump = wantJump;
      let attack = wantAttack;
      let skill = wantSkill;
      let ult = wantUlt;

      if (autoplayRef.current) {
        const target = state.enemies
          .filter((e) => !e.dead)
          .sort((a, b) => Math.abs(a.x - state.player.x) - Math.abs(b.x - state.player.x))[0];
        if (target) {
          const dx = target.x - state.player.x;
          if (dx > 78) simInput.right = true;
          else if (dx < -78) simInput.left = true;
          if (target.lane < state.player.lane) simInput.up = true;
          else if (target.lane > state.player.lane) simInput.down = true;
          if (Math.abs(dx) < 165 && Math.abs(target.lane - state.player.lane) === 0) attack = true;
          skillTimer -= dt;
          if (skillTimer <= 0 && Math.abs(dx) < 360) {
            skill = true;
            skillTimer = 3.2;
          }
        }
        jumpTimer -= dt;
        if (jumpTimer <= 0) {
          jump = true;
          jumpTimer = 3 + Math.random() * 2.5;
        }
        if (state.player.energy >= 100) ult = true;
      }

      if (jump) startJump(state);
      if (attack) startAttack(state, 'light');
      if (skill) {
        const skillId = REN_SKILLS[skillIndex % REN_SKILLS.length];
        skillIndex += 1;
        startSkill(state, skillId);
      }
      if (ult) startUltimate(state);

      maintainEnemies(dt);
      updateGame(state, dt, simInput);
      if (state.stageCleared || state.over) {
        restartStage(state);
        resets += 1;
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      switch (e.code) {
        case 'ArrowLeft':
        case 'KeyA':
          manual.left = true;
          e.preventDefault();
          break;
        case 'ArrowRight':
        case 'KeyD':
          manual.right = true;
          e.preventDefault();
          break;
        case 'ArrowUp':
        case 'KeyW':
          manual.up = true;
          e.preventDefault();
          break;
        case 'ArrowDown':
        case 'KeyS':
          manual.down = true;
          e.preventDefault();
          break;
        case 'Space':
          if (!e.repeat) manual.jump = true;
          e.preventDefault();
          break;
        case 'KeyJ':
          if (!e.repeat) manual.attack = true;
          break;
        case 'KeyK':
          if (!e.repeat) manual.skill = true;
          break;
        case 'KeyL':
          if (!e.repeat) manual.ult = true;
          break;
        default:
          break;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') manual.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') manual.right = false;
      if (e.code === 'ArrowUp' || e.code === 'KeyW') manual.up = false;
      if (e.code === 'ArrowDown' || e.code === 'KeyS') manual.down = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const atlasDefForEnemy = (enemy: EnemyStateData): AtlasDefinition => {
      if (enemy.minionId) return MINION_ATLASES[enemy.minionId];
      if (enemy.kind === 'boss') return BOSS_ATLASES[enemy.bossId ?? 'samurai'];
      return DEMON_ATLASES[ENEMIES[enemy.kind].atlas];
    };

    async function preloadRealAssets() {
      await assets.loadBootAssets();
      assets.prioritizeHeroVfx('ren');
      const keys = new Set<string>([
        BACKGROUNDS.shrine.asset,
        ATLASES.ren.asset,
        BOSS_ATLASES.samurai.asset,
        ...Object.values(DEMON_ATLASES).map((a) => a.asset),
        ...STAGE1_MINIONS.map((id) => MINION_ATLASES[id].asset),
        ...STAGE1_MINIONS.map((id) => MINION_VFX_ATLASES[id].asset),
      ]);
      await Promise.all([...keys].map((key) => assets.ensureLoaded(key)));
    }

    async function initPixi() {
      if (!mount) return;
      const preference = rendererMode === 'webgpu' ? 'webgpu' : 'webgl';
      const app = new Application();
      await app.init({
        preference,
        powerPreference: 'high-performance',
        antialias: true,
        autoDensity: false,
        resolution: backingScale,
        width: GAME_WIDTH,
        height: GAME_HEIGHT,
        backgroundColor: 0x05080f,
      });
      if (cancelled) {
        app.destroy({ removeView: true });
        return;
      }
      const canvasEl = app.canvas as HTMLCanvasElement;
      canvasEl.style.display = 'block';
      canvasEl.style.width = '100%';
      canvasEl.style.height = '100%';
      mount.appendChild(canvasEl);
      const pixi = app;

      const framesCache = new Map<string, Texture[]>();
      const framesFor = async (def: EffectAtlasDefinition): Promise<Texture[]> => {
        const cached = framesCache.get(def.asset);
        if (cached) return cached;
        const url = `${import.meta.env.BASE_URL}resources/${assets.fileForKey(def.asset)}`;
        const tex = await Assets.load<Texture>(url);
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
        framesCache.set(def.asset, frames);
        return frames;
      };
      const frameAt = (frames: Texture[], def: AtlasDefinition, row: number, col: number) => {
        const cols = def.columns || 4;
        const idx = Math.max(0, Math.min(frames.length - 1, row * cols + (col % cols)));
        return frames[idx];
      };

      const backdropDef = BACKGROUNDS.shrine;
      const backdropTex = await Assets.load<Texture>(
        `${import.meta.env.BASE_URL}resources/${assets.fileForKey(backdropDef.asset)}`,
      );
      if (cancelled) return;
      const backdrop = new Sprite(backdropTex);
      backdrop.anchor.set(0.5);
      const cover = Math.max(GAME_WIDTH / backdropTex.width, GAME_HEIGHT / backdropTex.height);
      backdrop.scale.set(cover);
      backdrop.position.set(GAME_WIDTH / 2, GAME_HEIGHT / 2);
      pixi.stage.addChild(backdrop);

      const world = new Container();
      pixi.stage.addChild(world);
      const shadowG = new Graphics();
      world.addChild(shadowG);
      const fxG = new Graphics();
      world.addChild(fxG);

      const heroFrames = await framesFor(ATLASES.ren);
      await Promise.all([
        ...Object.values(DEMON_ATLASES).map((d) => framesFor(d)),
        ...STAGE1_MINIONS.map((id) => framesFor(MINION_ATLASES[id])),
        ...STAGE1_MINIONS.map((id) => framesFor(MINION_VFX_ATLASES[id])),
        framesFor(BOSS_ATLASES.samurai),
      ]);
      if (cancelled) return;

      const petDef = PET_CONFIGS['ember-pup'].atlas;
      const petFrames = await framesFor({
        asset: petDef.asset,
        file: petDef.path,
        width: 2048,
        height: 2048,
        columns: petDef.grid.cols,
        rows: petDef.grid.rows,
        cellSize: 512,
      });
      if (cancelled) return;

      const heroSprite = new Sprite(heroFrames[0]);
      heroSprite.anchor.set(0.5, 1);
      world.addChild(heroSprite);
      const petSprite = new Sprite(petFrames[0]);
      petSprite.anchor.set(0.5, 1);
      world.addChild(petSprite);

      const enemySprites = new Map<number, { sprite: Sprite; asset: string }>();
      const textPool: Text[] = [];
      for (let i = 0; i < 64; i += 1) {
        const text = new Text({
          text: '',
          style: { fontFamily: 'Inter, system-ui, sans-serif', fontSize: 16, fontWeight: '800', fill: '#ffffff', stroke: { color: 0x000000, width: 3 } },
        });
        text.anchor.set(0.5);
        text.visible = false;
        world.addChild(text);
        textPool.push(text);
      }

      // Minion VFX burst pool (real atlas sheets, additive — parity with
      // drawMinionVfxBursts: last 12 bursts, 0.72 scale on glow-off presets).
      const BURST_DEF_LIKE = { columns: 4, rows: 4 } as AtlasDefinition;
      const burstPool: Sprite[] = [];
      for (let i = 0; i < 12; i += 1) {
        const sprite = new Sprite(heroFrames[0]);
        sprite.anchor.set(0.5);
        sprite.blendMode = 'add';
        sprite.visible = false;
        world.addChild(sprite);
        burstPool.push(sprite);
      }

      const effectColors = [0xffb36b, 0x7dd3fc, 0xfda4af, 0xa7f3d0, 0xfde68a, 0xc4b5fd];

      const tick = (ticker: Ticker) => {
        const now = ticker.lastTime;
        driveFight(Math.min(ticker.deltaMS / 1000, 0.033));
        const camX = state.cameraX ?? 0;
        world.position.x = -camX;

        // Backdrop stays screen-fixed (parallax approximated as static cover).
        // Shadows + particles + effects in one immediate-mode pass.
        fxG.clear();
        shadowG.clear();
        const shadowFor = (x: number, lane: number, size: number) => {
          shadowG.ellipse(x, groundY(lane) + 5, size * 0.36, size * 0.11).fill({ color: 0x000000, alpha: 0.3 });
        };

        // Enemies (real sizes/frames, sorted by lane like the Canvas path).
        const seen = new Set<number>();
        const sortedEnemies = [...state.enemies].sort((a, b) => a.lane - b.lane);
        for (const enemy of sortedEnemies) {
          if (enemy.dead) continue;
          seen.add(enemy.id);
          const def = atlasDefForEnemy(enemy);
          const frames = framesCache.get(def.asset);
          if (!frames) continue;
          let entry = enemySprites.get(enemy.id);
          if (!entry || entry.asset !== def.asset) {
            if (entry) {
              world.removeChild(entry.sprite);
              entry.sprite.destroy({ texture: false });
            }
            const sprite = new Sprite(frames[0]);
            sprite.anchor.set(0.5, 1);
            world.addChild(sprite);
            entry = { sprite, asset: def.asset };
            enemySprites.set(enemy.id, entry);
          }
          const row = enemy.state === 'windup' || enemy.flash > 0 ? def.rowMap.attack : def.rowMap.run;
          const col = Math.floor(state.elapsed * (row === def.rowMap.run ? 9 : 6) + enemy.id) % (def.columns || 4);
          entry.sprite.texture = frameAt(frames, def, row, col);
          const size = enemyRenderSize(enemy) * (enemy.renderScale ?? 1);
          const cols = def.columns || 4;
          const rows = def.rows || 4;
          const cw = def.width / cols;
          const ch = def.height / rows;
          entry.sprite.scale.set((size / cw) * (state.player.x >= enemy.x ? 1 : -1), size / ch);
          let air = 0;
          const minionCfg = enemy.minionId ? MINION_CONFIGS[enemy.minionId] : undefined;
          if (minionCfg?.aerial && enemy.freeze <= 0) air = 18 + Math.sin(state.elapsed * 2.8 + enemy.id) * 6;
          entry.sprite.position.set(enemy.x, groundY(enemy.lane) - air);
          entry.sprite.tint = enemy.flash > 0 ? 0xff8a7a : enemy.freeze > 0 ? 0xa5d8ff : 0xffffff;
          shadowFor(enemy.x, enemy.lane, size);
          // HP bar (parity with drawEnemy's over-head bar).
          if (enemy.hp < enemy.maxHp && enemy.maxHp > 0) {
            const ratio = Math.max(0, Math.min(1, enemy.hp / enemy.maxHp));
            const barW = size * 0.62;
            const barH = enemy.kind === 'boss' ? 7 : 4;
            const barY = entry.sprite.position.y - size - barH - 8;
            const barColor = ratio > 0.5 ? 0x7ee787 : ratio > 0.25 ? 0xfbbf24 : 0xf87171;
            fxG.rect(enemy.x - barW / 2, barY, barW, barH).fill({ color: 0x000000, alpha: 0.45 });
            fxG.rect(enemy.x - barW / 2, barY, barW * ratio, barH).fill({ color: barColor, alpha: 0.95 });
          }
        }
        for (const [id, entry] of [...enemySprites.entries()]) {
          if (!seen.has(id)) {
            world.removeChild(entry.sprite);
            entry.sprite.destroy({ texture: false });
            enemySprites.delete(id);
          }
        }

        // Pet.
        if (state.pet) {
          const pet = state.pet;
          const prow = pet.syncTimer > 0 ? 3 : pet.assistTimer > 0 ? 2 : 1;
          petSprite.texture = frameAt(petFrames, { columns: 4, rows: 4 } as AtlasDefinition, prow, Math.floor(state.elapsed * 8) % 4);
          const petSize = 512 * PET_CONFIGS['ember-pup'].scale;
          petSprite.scale.set(petSize / 512, petSize / 512);
          petSprite.position.set(pet.x, groundY(pet.lane));
          petSprite.visible = true;
          shadowFor(pet.x, pet.lane, petSize * 0.7);
        } else {
          petSprite.visible = false;
        }

        // Hero (real 148px size, real frame-row logic).
        const player = state.player;
        const heroDef = ATLASES.ren;
        let hRow = heroDef.rowMap.idle;
        let hCol = Math.floor(state.elapsed * 3) % 4;
        if (player.attack) {
          const special = player.attack.kind === 'ultimate' || (player.attack.kind !== 'light' && player.attack.kind !== 'heavy');
          hRow = special ? heroDef.rowMap.special : heroDef.rowMap.attack;
          const dur = Math.max(0.001, player.attack.duration);
          hCol = Math.min(3, Math.floor((player.attack.time / dur) * 4));
        } else if (player.moving) {
          hRow = heroDef.rowMap.run;
          hCol = Math.floor(state.elapsed * 10) % 4;
        }
        heroSprite.texture = frameAt(heroFrames, heroDef, hRow, hCol);
        const heroW = HERO_RENDER_SIZE;
        heroSprite.scale.set((heroW / (heroDef.width / 4)) * player.facing, heroW / (heroDef.height / 4));
        heroSprite.position.set(player.x, groundY(player.laneY ?? player.lane) - player.jump);
        heroSprite.tint = (player.hurtT ?? 0) > 0 ? 0xff9a8a : 0xffffff;
        shadowFor(player.x, player.laneY ?? player.lane, heroW);

        // Skill effects (simplified shapes; hostile = enemy-cast), enemy
        // projectile orbs, boss hazard telegraphs, minion VFX bursts (real
        // sheets). Approximations vs drawGame are documented in the header.
        state.effects.forEach((effect, i) => {
          if (effect.time < effect.delay) return;
          const y = groundY(effect.lane) - 46;
          const color = effect.hostile ? 0xf87171 : effectColors[Math.abs(effect.kind.length + i) % effectColors.length];
          const travel = /arrow|projectile|bolt|orb|lance|wave/i.test(effect.kind) ? effect.facing * effect.time * 520 : 0;
          const x = effect.x + travel;
          const effectRadius = effect.radius ?? 0;
          const r = Math.max(10, effectRadius > 0 ? effectRadius * 0.55 : 16 + effect.pulse * 44);
          fxG.circle(x, y, r).fill({ color, alpha: 0.28 });
          fxG.circle(x, y, r * 0.55).fill({ color, alpha: 0.5 });
        });
        for (const proj of state.enemyProjectiles ?? []) {
          const y = groundY(proj.lane) - 52;
          const lifeRatio = proj.maxLife > 0 ? Math.max(0, Math.min(1, proj.life / proj.maxLife)) : 1;
          fxG.circle(proj.x, y, proj.radius * 1.7).fill({ color: hexToNumber(proj.color), alpha: 0.35 * lifeRatio + 0.1 });
          fxG.circle(proj.x, y, Math.max(2, proj.radius)).fill({ color: hexToNumber(proj.coreColor), alpha: 0.95 });
        }
        for (const hazard of state.bossHazards) {
          const active = hazard.time >= hazard.delay;
          const y = groundY(hazard.lane);
          const pulse = 0.5 + Math.sin(state.elapsed * 10) * 0.5;
          fxG.ellipse(hazard.x, y + 4, hazard.radius, hazard.radius * 0.32).fill({
            color: active ? 0xfb923c : 0xfbbf24,
            alpha: active ? 0.5 : 0.16 + pulse * 0.2,
          });
          fxG.ellipse(hazard.x, y + 4, hazard.radius * 0.55, hazard.radius * 0.18).fill({
            color: active ? 0xef4444 : 0xf59e0b,
            alpha: active ? 0.65 : 0.25 + pulse * 0.25,
          });
        }
        const bursts = state.minionVfxBursts ?? [];
        const burstStart = Math.max(0, bursts.length - burstPool.length);
        burstPool.forEach((sprite, i) => {
          const burst = bursts[burstStart + i];
          if (!burst) {
            sprite.visible = false;
            return;
          }
          const def = MINION_VFX_ATLASES[burst.minionId];
          const frames = def ? framesCache.get(def.asset) : undefined;
          if (!frames) {
            sprite.visible = false;
            return;
          }
          const progress = Math.max(0, Math.min(0.999, burst.duration > 0 ? burst.time / burst.duration : 0));
          sprite.texture = frameAt(frames, BURST_DEF_LIKE, burst.row, Math.floor(progress * 4));
          const cfg = MINION_CONFIGS[burst.minionId];
          const burstSize = burst.size * 0.72;
          sprite.scale.set((burstSize / 512) * burst.facing, burstSize / 512);
          sprite.position.set(burst.x, groundY(burst.lane) - (cfg?.aerial ? 20 : 0) - burst.size * 0.42);
          sprite.alpha = progress < 0.72 ? 0.92 : Math.max(0, ((1 - progress) / 0.28) * 0.92);
          sprite.visible = true;
        });
        for (const p of state.particles) {
          const lifeRatio = p.max > 0 ? Math.max(0, Math.min(1, p.life / p.max)) : 0;
          fxG.circle(p.x, p.y, Math.max(1, p.size * (0.5 + lifeRatio * 0.5))).fill({
            color: hexToNumber(p.color),
            alpha: 0.55 * lifeRatio + 0.1,
          });
        }

        textPool.forEach((text, i) => {
          const ft = state.texts[i];
          if (!ft) {
            text.visible = false;
            return;
          }
          const ratio = ft.maxLife ? Math.max(0, Math.min(1, ft.life / ft.maxLife)) : 1;
          text.visible = true;
          text.text = ft.text;
          text.style.fontSize = ft.tier === 'ultimate' ? 30 : ft.tier === 'crit' ? 24 : ft.tier === 'elemental' ? 19 : 15;
          text.style.fill = ft.color;
          text.position.set(ft.x, ft.y);
          text.alpha = 0.35 + ratio * 0.65;
        });

        // renderer.width is the LOGICAL size in Pixi (texture frame), not
        // device pixels — log the canvas backing store so Pixi and Canvas
        // logs are comparable. RendererType: 1 = WebGL, 2 = WebGPU.
        recordFrame(
          performance.now(),
          Number((pixi.renderer as { type?: unknown }).type) === 2 ? 'pixi-webgpu' : 'pixi-webgl',
          `${canvasEl.width}×${canvasEl.height}`,
        );
        void now;
      };
      pixi.ticker.add(tick);

      cleanup = () => {
        pixi.ticker.remove(tick);
        pixi.destroy({ removeView: true });
        void Assets.unload([...framesCache.keys()].map((a) => `${import.meta.env.BASE_URL}resources/${assets.fileForKey(a)}`)).catch(
          () => undefined,
        );
      };
    }

    async function initCanvas() {
      if (!mount) return;
      const canvas = document.createElement('canvas');
      canvas.style.display = 'block';
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.width = Math.round(GAME_WIDTH * backingScale);
      canvas.height = Math.round(GAME_HEIGHT * backingScale);
      mount.appendChild(canvas);
      const ctx = canvas.getContext('2d', { alpha: false, desynchronized: true });
      if (!ctx) throw new Error('Canvas 2D context unavailable.');

      let raf = 0;
      let lastTs = performance.now();
      const frame = (ts: number) => {
        if (cancelled) return;
        const dt = Math.min((ts - lastTs) / 1000, 0.05);
        lastTs = ts;
        driveFight(dt);
        ctx.setTransform(backingScale, 0, 0, backingScale, 0, 0);
        drawGame(ctx, state, assets, undefined, graphics, GAME_WIDTH);
        recordFrame(ts, 'canvas2d (real drawGame)', `${canvas.width}×${canvas.height}`);
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);

      cleanup = () => {
        cancelAnimationFrame(raf);
        canvas.remove();
      };
    }

    void (async () => {
      try {
        await preloadRealAssets();
        if (cancelled) return;
        // Opening wave so frame 1 is already a real fight.
        for (let i = 0; i < foesTarget; i += 1) spawnEnemy(state);
        if (rendererMode === 'canvas') await initCanvas();
        else await initPixi();
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err));
      }
    })();

    return () => {
      cancelled = true;
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      cleanup?.();
      assets.unloadBattleAssets();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hold = (key: 'left' | 'right' | 'up' | 'down', down: boolean) => {
    inputRef.current[key] = down;
  };
  const press = (key: 'jump' | 'attack' | 'skill' | 'ult') => {
    inputRef.current[key] = true;
  };
  const releaseAll = () => {
    inputRef.current.left = false;
    inputRef.current.right = false;
    inputRef.current.up = false;
    inputRef.current.down = false;
  };
  const resetStats = () => {
    statsApiRef.current?.reset();
    setStats(null);
  };
  const copyResults = async () => {
    if (!stats) return;
    const text = [
      'Shadow Breath real-game renderer benchmark (Ren, Stage 1)',
      `device: ${navigator.userAgent}`,
      `screen: ${window.screen.width}x${window.screen.height} dpr=${window.devicePixelRatio} touch=${navigator.maxTouchPoints}`,
      `renderer=${stats.renderer} preset=${preset} foes=${foesTarget} auto=${autoplay ? 'on' : 'off'}`,
      `fps=${stats.fps} avgMs=${stats.avgMs.toFixed(2)} p95Ms=${stats.p95Ms.toFixed(2)} p99Ms=${stats.p99Ms.toFixed(2)} long25=${stats.long25} long50=${stats.long50}`,
      `backing=${stats.backing} kills=${stats.kills} time=${stats.time.toFixed(1)}s entities=${stats.entities}`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  const rendererLabel = rendererMode === 'canvas' ? 'Canvas 2D · real drawGame' : rendererMode === 'webgpu' ? 'PixiJS · WebGPU' : 'PixiJS · WebGL';

  return (
    <div style={rootStyle}>
      <div style={stageWrapStyle}>
        <div ref={mountRef} style={{ position: 'absolute', inset: 0 }} aria-label="Real-game renderer benchmark: Ren on Stage 1" />
        {!panelOpen ? (
          <button
            type="button"
            onClick={() => setPanelOpen(true)}
            style={{
              position: 'absolute', top: 12, left: 12, zIndex: 5,
              padding: '8px 14px', borderRadius: 999,
              border: '1px solid rgba(255,255,255,0.2)',
              background: 'rgba(8,12,24,0.78)', color: '#fde68a',
              fontSize: 13, fontWeight: 700, cursor: 'pointer',
            }}
          >
            Benchmark {stats ? `· ${stats.fps} FPS` : '…'} ▸
          </button>
        ) : (
        <div style={overlayStyle}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <div style={eyebrowStyle}>Real-game benchmark</div>
            <button
              type="button"
              onClick={() => setPanelOpen(false)}
              aria-label="Hide benchmark panel"
              style={{ padding: '4px 10px', borderRadius: 999, border: '1px solid rgba(255,255,255,0.18)', background: 'rgba(255,255,255,0.08)', color: '#e2e8f0', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
            >
              Hide ▾
            </button>
          </div>
          <h1 style={{ fontFamily: 'Georgia, serif', fontWeight: 500, fontSize: shortScreen ? 19 : 24, margin: '6px 0' }}>
            Ren · Stage 1 · {rendererLabel}
          </h1>
          {!shortScreen && (
            <>
              <p style={{ fontSize: 12, lineHeight: 1.5, color: 'rgba(203,213,225,0.88)', margin: 0 }}>
                Actual simulation, assets, and sprite sizes (hero 148px). Canvas mode is the shipping renderer; Pixi mode
                draws the core fight (boss VFX approximated). Autoplay drives the same scripted fight in both.
              </p>
              <p style={{ fontSize: 11, lineHeight: 1.5, color: 'rgba(148,163,184,0.95)', margin: '6px 0 0' }}>
                Manual: A/D move · W/S lane · Space jump · J attack · K skill · L ultimate
              </p>
            </>
          )}
          <div style={buttonRowStyle}>
            <a href={withParams({ renderer: 'canvas' })} style={rendererMode === 'canvas' ? activeButtonStyle : smallButtonStyle}>
              Canvas (real game)
            </a>
            <a href={withParams({ renderer: 'webgl' })} style={rendererMode === 'pixi' ? activeButtonStyle : smallButtonStyle}>
              Pixi WebGL
            </a>
            <a href={withParams({ renderer: 'webgpu' })} style={rendererMode === 'webgpu' ? activeButtonStyle : smallButtonStyle}>
              Pixi WebGPU
            </a>
            <a href={withParams({ preset: 'low' })} style={preset === 'low' ? activeButtonStyle : smallButtonStyle}>
              Low backing
            </a>
            <a href={withParams({ preset: 'mobile' })} style={preset === 'mobile' ? activeButtonStyle : smallButtonStyle}>
              Mobile backing
            </a>
            <a href={withParams({ preset: 'ultra' })} style={preset === 'ultra' ? activeButtonStyle : smallButtonStyle}>
              Ultra backing
            </a>
            <a href={withParams({ foes: '6' })} style={foesTarget <= 8 ? activeButtonStyle : smallButtonStyle}>
              6 foes
            </a>
            <a href={withParams({ foes: '16' })} style={foesTarget > 8 ? activeButtonStyle : smallButtonStyle}>
              16 foes
            </a>
          </div>
          <div style={buttonRowStyle}>
            <button
              type="button"
              style={autoplay ? activeButtonStyle : smallButtonStyle}
              onClick={() => {
                setAutoplay((v) => !v);
                resetStats();
              }}
            >
              Autoplay {autoplay ? 'on' : 'off'}
            </button>
            <button type="button" style={smallButtonStyle} onClick={resetStats}>
              Reset stats
            </button>
            <button type="button" style={smallButtonStyle} onClick={() => void copyResults()} disabled={!stats}>
              {copied ? 'Copied ✓' : 'Copy results'}
            </button>
          </div>
          {error ? (
            <p role="alert" style={{ fontSize: 13, lineHeight: 1.5, color: '#fecaca', margin: '12px 0 0' }}>
              Failed to start: {error}
            </p>
          ) : (
            <div style={chipRowStyle}>
              {stats ? (
                <>
                  <span style={chipStyle}>{stats.fps} FPS</span>
                  <span style={chipStyle}>{stats.avgMs.toFixed(2)} ms avg</span>
                  <span style={chipStyle}>{stats.p95Ms.toFixed(2)} ms p95</span>
                  <span style={chipStyle}>{stats.p99Ms.toFixed(2)} ms p99</span>
                  <span style={chipStyle}>long&gt;25ms: {stats.long25}</span>
                  <span style={chipStyle}>long&gt;50ms: {stats.long50}</span>
                  <span style={chipStyle}>{stats.backing} backing</span>
                  <span style={chipStyle}>{stats.kills} kills · {stats.time.toFixed(0)}s</span>
                  <span style={chipStyle}>{stats.entities}</span>
                </>
              ) : (
                <span style={chipStyle}>Loading real battle assets…</span>
              )}
            </div>
          )}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, marginTop: 12 }}>
            <a href={`${import.meta.env.BASE_URL}`} style={{ color: '#fde68a', fontSize: 13, fontWeight: 700 }}>
              Back to game
            </a>
            <a
              href={withParams({ 'pixi-battle': null, 'pixi-prototype': '1', load: 'stress', renderer: rendererMode === 'canvas' ? 'canvas' : 'webgl', preset: null })}
              style={{ color: '#a5b4fc', fontSize: 13, fontWeight: 700 }}
            >
              Toy-scene benchmark
            </a>
          </div>
        </div>
        )}

        <div
          style={controlsStyle}
          onPointerLeave={releaseAll}
          onPointerCancel={releaseAll}
          onContextMenu={(e) => e.preventDefault()}
        >
          <button type="button" aria-label="Move left" style={padButtonStyle} onPointerDown={(e) => { e.preventDefault(); hold('left', true); }} onPointerUp={() => hold('left', false)}>◀</button>
          <button type="button" aria-label="Move right" style={padButtonStyle} onPointerDown={(e) => { e.preventDefault(); hold('right', true); }} onPointerUp={() => hold('right', false)}>▶</button>
          <button type="button" aria-label="Lane up" style={padButtonStyle} onPointerDown={(e) => { e.preventDefault(); hold('up', true); }} onPointerUp={() => hold('up', false)}>▲</button>
          <button type="button" aria-label="Lane down" style={padButtonStyle} onPointerDown={(e) => { e.preventDefault(); hold('down', true); }} onPointerUp={() => hold('down', false)}>▼</button>
          <button type="button" aria-label="Jump" style={padButtonStyle} onPointerDown={(e) => { e.preventDefault(); press('jump'); }}>⤒</button>
          <button type="button" aria-label="Attack" style={{ ...padButtonStyle, background: 'rgba(124,45,18,0.72)' }} onPointerDown={(e) => { e.preventDefault(); press('attack'); }}>⚔</button>
          <button type="button" aria-label="Skill" style={padButtonStyle} onPointerDown={(e) => { e.preventDefault(); press('skill'); }}>✦</button>
          <button type="button" aria-label="Ultimate" style={{ ...padButtonStyle, background: 'rgba(76,29,149,0.72)' }} onPointerDown={(e) => { e.preventDefault(); press('ult'); }}>☄</button>
        </div>
      </div>
    </div>
  );
}
