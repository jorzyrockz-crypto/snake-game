import { AudioManager, HERO_CAST_VOICE, type EnemyShotFamily } from '../audio';
import { bossForStage, GAME_HEIGHT, GAME_WIDTH, HERO_SKILL_IDS, RANGED_MINION_SPECS, SKILL_DEFINITIONS, stageFor } from './config';
import { clamp } from './random';
import { AssetLibrary } from './assets';
import { DEFAULT_GRAPHICS_SETTINGS, MAX_DEGRADE_LEVEL, effectiveFrameCap, nextDegradeLevel, withCrispHeroResolution, type GraphicsSettings } from './graphicsSettings';
import { clampToPixelBudget, crispHeroPixelBudget, detectMobilePerfProfile, stabilizeCanvasSize, type MobilePerfProfile } from './mobilePerf';
import { DEFAULT_KEYBINDINGS, isKeyBound, normalizeKey, type Keybindings } from './keybindings';
import { drawBackdropCover, drawGame } from './renderer';
import { frameGate } from './frameGate';
import { DEATH_ANIM_MS } from './config';
import { BossBackdropParticles } from './vfx/BossBackdropParticles';
import {
  advanceStage as advanceStageState,
  createGameState,
  castAllyAssist,
  dojoClearArena,
  dojoSpawnBoss,
  dojoSpawnHero,
  dojoChangeHero,
  dojoSummonHero,
  dojoSetHeroDifficulty,
  dojoSpawnCaster,
  dojoSpawnDummy,
  startArenaDuel,
  finishRun,
  hudForState,
  resultForState,
  restartStage as restartStageState,
  skipBossIntro,
  startAttack,
  startDash,
  startJump,
  startSkill,
  startUltimate,
  skillCooldown,
  updateGame,
} from './simulation';
import type { HeroStatAllocation } from './statUpgrades';
import type { EpisodePart } from './episodes';
import type { PetId } from './pets';
import type { EquipStatBonuses } from './equipment';
import type { SkillTreeBonuses } from './skillTree';
import type { ArenaRivalProfile, ArenaRuleset } from './arena';
import type { BossId, CharacterId, DojoHeroDifficulty, EnemyProjectile, GameMode, GameState, HudSnapshot, InputState, RunResult, SkillEffect, SkillId } from './types';
import type { DifficultyId } from './difficulty';

export type GameAction = 'jump' | 'slash' | 'heavy' | 'ultimate' | 'dash' | SkillId;
export type DirectionAction = 'left' | 'right' | 'up' | 'down';

interface RuntimeCallbacks {
  onHud: (snapshot: HudSnapshot) => void;
  onPause: (paused: boolean) => void;
  onResult: (result: RunResult) => void;
  onToast: (message: string) => void;
  /** fps plus the averaged per-frame cost of the simulation and of painting,
   *  so a slow device can be diagnosed without a devtools session. */
  onFps?: (fps: number, detail?: { simMs: number; drawMs: number }) => void;
}

const MOVEMENT_KEYS = new Set(['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' ', 'shift']);

/** Map an enemy projectile's style/color to its launch-sound family. */
function enemyProjectileFamily(p: EnemyProjectile): EnemyShotFamily {
  if (p.style === 'venom') return 'venom';
  if (p.style === 'wisp' || p.style === 'magatama') return 'shadow';
  if (p.style === 'crescent') return 'crescent';
  if (p.style === 'counterLance') return 'bolt';
  const r = parseInt(p.color.slice(1, 3), 16) || 0;
  const g = parseInt(p.color.slice(3, 5), 16) || 0;
  const b = parseInt(p.color.slice(5, 7), 16) || 0;
  if (r > 180 && r > g + 40) return 'fire';
  if (b > r + 40 && g > r) return 'frost';
  return 'bolt';
}

/** Deep-perf snapshot for the in-game Show-FPS profiler panel. `otherMs` is
 *  the frame budget NOT spent in sim/draw (avg frame delta minus both EMAs):
 *  a large value fingerprints main-thread work between frames (asset decode,
 *  layout, GC) that the lightweight FPS badge cannot see. */
export interface RuntimePerfStats {
  backingW: number;
  backingH: number;
  degradeLevel: number;
  preset: string;
  renderScale: number;
  dprCap: number;
  frameCap: number;
  glowEnabled: boolean;
  simMs: number;
  drawMs: number;
  avgMs: number;
  p95Ms: number;
  worstMs: number;
  otherMs: number;
  enemies: number;
  particles: number;
  effects: number;
  texts: number;
  assetsLoaded: number;
  assetsInflight: number;
  elapsedSec: number;
}

export class GameRuntime {
  readonly state: GameState;
  readonly backdropParticles = new BossBackdropParticles();
  private readonly canvas: HTMLCanvasElement;
  private readonly context: CanvasRenderingContext2D;
  private readonly assets: AssetLibrary;
  private readonly audio: AudioManager;
  private readonly callbacks: RuntimeCallbacks;
  private readonly keyboard = new Set<string>();
  private keybindings: Keybindings = { ...DEFAULT_KEYBINDINGS };
  private graphics: GraphicsSettings = { ...DEFAULT_GRAPHICS_SETTINGS };
  // Adaptive quality governor: starts at the player's settings and steps the
  // expensive dials down (glow → render scale → ambient particles) only if
  // the device demonstrably cannot hold frame rate. Session-only — never
  // persisted — and reset on stage change / settings change.
  private effectiveGraphics: GraphicsSettings = { ...DEFAULT_GRAPHICS_SETTINGS };
  private degradeLevel = 0;
  private frameEmaMs = 16.7;
  /** Consecutive drawn frames at >=100ms (<=10fps) on mobile. The governor
   *  EMA clamps samples at 50ms, so a true 3fps collapse is indistinguishable
   *  from ~18fps there and took seconds of slideshow to reach the emergency
   *  floor; this streak (reset by any healthy frame, so tab-refocus stalls
   *  cannot trip it) jumps straight to level 4/5. */
  private severeFrameStreak = 0;
  /** Drawn frames left in the post-adjustment grace window: after a degrade
   *  step resizes the backing store, the realloc hitches (30-45ms draws) must
   *  not feed the EMA/severe-streak that caused the step — that feedback loop
   *  cascaded L1->L4->L5 in 0.4s on device (perf log 2027-01-02). */
  private governorGraceFrames = 0;
  /** Deadline for the next repaint. The loop used to run on every rAF tick, so
   *  a 90/120Hz phone painted 90–120 full-canvas frames a second — the single
   *  biggest heat/battery cost on mobile, and invisible next to 60. */
  private frameDueAt = 0;
  /** Key of the frozen final frame painted after the run ends. The results
   *  overlay covers the canvas, so repainting it every frame is heat for
   *  nothing — players linger on that screen. */
  private overDrawnKey = '';
  /** Timestamp the run ended, for the death row's playback clock. */
  private overSince = 0;
  private framesSinceAdjust = 0;
  private listeningForKeybind = false;
  private readonly touch = new Map<number, DirectionAction>();
  private readonly input: InputState = { left: false, right: false, up: false, down: false };
  private animationFrame = 0;
  private lastTime = 0;
  private lastHud = 0;
  private fpsFrames = 0;
  private fpsWindowStart = 0;
  private simMsWindow = 0;
  private drawMsWindow = 0;
  private windowFrames = 0;
  // Deep-perf sampling for the Show-FPS profiler panel. The delta ring stays
  // empty (zero-cost) until setPerfEnabled(true); EMAs update every tick as
  // plain arithmetic on timings the loop already takes.
  private perfEnabled = false;
  private simEmaMs = 0;
  private drawEmaMs = 0;
  private readonly frameDeltaRing: number[] = [];
  /** Layout reads are throttled: getBoundingClientRect() forces style/layout
   *  recalc, and the HUD re-renders 10×/s while the canvas is animating. */
  private cachedRect: DOMRect | null = null;
  private rectTick = 0;
  private previousHp: number;
  private previousKnockT = 0;
  private prevCloverMoteIds = new Set<number>();
  private prevCloverMotePhases = new Map<number, string>();
  private prevShadowSoldierIds = new Set<number>();
  private prevShadowSoldierPhases = new Map<number, string>();
  private prevShadowSoldierPhaseTimes = new Map<number, number>();
  private prevShadowSoldierHits = new Map<number, { h1: boolean; h2: boolean }>();
  private prevGwynSoldierCount = 0;
  private seenPhantomReapWaves = new WeakSet<object>();
  private previousDuelResult: 'win' | 'lose' | undefined = undefined;
  private previousLevel = 1;
  private previousJump = 0;
  private previousLane = 1;
  private previousAttackRef: GameState['player']['attack'] = null;
  private entranceDropActive = false;
  /** Low-HP voice line fires once per drop to ≤30% HP; re-arms at ≥40%. */
  private lowHpArmed = true;
  private previousSamuraiPhase: 1 | 2 = 1;
  private previousKurokagePhase: 1 | 2 | 3 = 1;
  private previousKurokageBlinkSeq = 0;
  private seenProjectileIds = new Set<number>();
  private lastEnemyShotAt = 0;
  private lastEnemySlashAt = 0;
  private enemyWindupStates = new Map<number, string>();
  private previousBossAttackKey = '';
  private previousSpiritArrowCount = 0;
  private seenPetEffects = new WeakSet<SkillEffect>();
  private previousWeaverCount = 0;
  private previousSamuraiAttack: string | undefined;
  private bossIntroAudioPlayed = false;
  private bossDeathAudioPlayed = false;
  private lastWaveBannerSeq = 0;
  private lastCoinPickupSeq = 0;
  private lastFrostFreezeSeq = 0;
  private lastFrostShatterSeq = 0;
  private previousAllyAssists = 0;
  private previousAllyCombo = 0;
  private previousAllyDowned = false;
  private currentBackdropBoss: BossId;
  private resultSent = false;
  private stageClearedHudSent = false;
  private disposed = false;
  private yukiShadowArtReadyPlayed = false;
  /** Mobile/tablet Android profile (phone vs tablet, GPU tier, pixel budget).
   *  Desktop gets the desktop profile so its canvas size and governor cadence
   *  are byte-identical to before. */
  private readonly mobileProfile: MobilePerfProfile;
  private wakeLock: { release: () => Promise<void> } | null = null;
  private pixiRenderer: import('./pixiRenderer').PixiBattleRenderer | null = null;
  private pixiLoading = false;
  private pixiFailed = false;

  constructor(
    canvas: HTMLCanvasElement,
    char: CharacterId,
    mode: GameMode,
    assets: AssetLibrary,
    audio: AudioManager,
    callbacks: RuntimeCallbacks,
    difficulty: DifficultyId = 'easy',
    initialChapter = 1,
    statAllocation?: HeroStatAllocation,
    episodePart?: EpisodePart,
    petOverride?: { id: PetId | null; rank: number },
    equipBonuses?: EquipStatBonuses,
    equipSpecials?: string[],
    arenaRival?: ArenaRivalProfile,
    arenaRuleset?: ArenaRuleset,
    skillTreeBonuses?: SkillTreeBonuses,
    heroProgress?: { level?: number; xp?: number; maxRosterLevel?: number },
    storySupport?: { char: CharacterId; rosterLevel?: number } | null,
  ) {
    // `alpha: false` drops per-pixel blending for the whole frame — the stage
    // backdrop covers every pixel, so nothing is lost. `desynchronized` lets the
    // browser skip compositor sync for a lower-latency touch loop; browsers that
    // ignore it just return a normal context. Both are creation-time hints: the
    // context object is never patched afterwards, so its shape stays stable.
    const context =
      canvas.getContext('2d', { alpha: false, desynchronized: true })
      ?? canvas.getContext('2d', { alpha: false });
    if (!context) throw new Error('Canvas 2D is not available in this browser.');
    this.canvas = canvas;
    this.context = context;
    this.assets = assets;
    this.audio = audio;
    this.callbacks = callbacks;
    this.state = createGameState(char, mode, difficulty, true, initialChapter, statAllocation, episodePart, petOverride, equipBonuses, equipSpecials, skillTreeBonuses, heroProgress, storySupport);
    if (mode === 'arena' && arenaRival) {
      startArenaDuel(this.state, arenaRival, arenaRuleset ?? 'equalized');
    }
    this.triggerEntranceDrop();
    this.lastWaveBannerSeq = this.state.waveBannerSeq ?? 0;
    this.lastCoinPickupSeq = this.state.coinPickupSeq ?? 0;
    this.lastFrostFreezeSeq = this.state.frostFreezeSeq ?? 0;
    this.lastFrostShatterSeq = this.state.frostShatterSeq ?? 0;
    this.previousHp = this.state.player.hp;
    this.prevCloverMoteIds.clear();
    this.prevCloverMotePhases.clear();
    this.prevShadowSoldierIds.clear();
    this.prevShadowSoldierPhases.clear();
    this.prevShadowSoldierPhaseTimes.clear();
    this.prevShadowSoldierHits.clear();
    this.prevGwynSoldierCount = 0;
    this.seenPhantomReapWaves = new WeakSet<object>();
    this.previousKnockT = this.state.player.knockTimer ?? 0;
    this.previousDuelResult = this.state.dojoDuelResult;
    this.previousLevel = this.state.player.level;
    this.previousJump = this.state.player.jump;
    this.previousLane = this.state.player.lane;
    this.lowHpArmed = true;
    this.currentBackdropBoss = bossForStage(stageFor(this.state.mode, this.state.chapter, this.state.wave));
    this.backdropParticles.setStage(this.currentBackdropBoss);
    this.mobileProfile = detectMobilePerfProfile();
  }

  /** True on phone/tablet touch devices (never on desktop). */
  get isMobile(): boolean {
    return this.mobileProfile.isTouch;
  }

  start(): void {
    window.addEventListener('resize', this.onViewportChange);
    window.addEventListener('orientationchange', this.onViewportChange);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    this.callbacks.onHud(hudForState(this.state));
    this.animationFrame = requestAnimationFrame(this.frame);
    // Android Chrome dims the screen mid-battle without a wake lock; the
    // lock is mobile-only so desktop battery behaviour is unchanged.
    if (this.isMobile) void this.requestWakeLock();
  }

  triggerAllyAssist(): void {
    if (castAllyAssist(this.state)) {
      this.callbacks.onHud(hudForState(this.state));
    }
  }

  setAllyAutoAssist(enabled: boolean): void {
    if (!this.state.ally) return;
    this.state.ally.autoAssist = enabled;
    this.callbacks.onHud(hudForState(this.state));
  }

  setAllyStance(stance: 'balanced' | 'protect'): void {
    if (!this.state.ally) return;
    this.state.ally.stance = stance;
    this.callbacks.onHud(hudForState(this.state));
  }

  destroy(): void {
    this.disposed = true;
    this.audio.stopYukiStorm();
    cancelAnimationFrame(this.animationFrame);
    window.removeEventListener('resize', this.onViewportChange);
    window.removeEventListener('orientationchange', this.onViewportChange);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.keyboard.clear();
    this.touch.clear();
    this.teardownPixiRenderer();
    void this.releaseWakeLock();
  }

  /**
   * Pixi backing resolution matching the Canvas backing-size math: Pixi's
   * logical stage is fixed at 960x540, so resolution must scale with the
   * shell's CSS width — a fixed 960-wide backing upscaled to a wide shell
   * (desktop preview, tablet, fullscreen phone) reads as chunky pixels.
   */
  private pixiTargetResolution(): number {
    const rect = this.cachedRect ?? this.canvas.getBoundingClientRect();
    const cssW = Math.max(1, rect.width || GAME_WIDTH);
    const dpr = Math.min(window.devicePixelRatio || 1, this.effectiveGraphics.dprCap);
    let targetW = cssW * dpr * this.effectiveGraphics.renderScale;
    const maxW = this.isMobile ? 1920 : 2560;
    targetW = Math.min(targetW, maxW);
    const minW = this.isMobile && this.degradeLevel >= 5 ? 480 : 640;
    targetW = Math.max(targetW, minW);
    const pixelBudget =
      this.effectiveGraphics.heroSpriteQuality === 'crisp' && this.degradeLevel < 5
        ? crispHeroPixelBudget(this.mobileProfile)
        : this.mobileProfile.maxCanvasPixels;
    const budgeted = clampToPixelBudget(Math.round(targetW), Math.round((targetW * GAME_HEIGHT) / GAME_WIDTH), pixelBudget);
    return budgeted.width / GAME_WIDTH;
  }

  private syncPixiRendererState(): void {
    const wantPixi = this.graphics.battleRenderer === 'pixi' && !this.pixiFailed;
    if (!wantPixi) {
      if (this.pixiRenderer) this.teardownPixiRenderer();
      return;
    }
    if (this.pixiRenderer || this.pixiLoading || this.disposed) return;
    const parent = this.canvas.parentElement;
    if (!parent) return;
    this.pixiLoading = true;
    const resolution = this.pixiTargetResolution();
    void import('./pixiRenderer')
      .then(({ PixiBattleRenderer }) =>
        PixiBattleRenderer.create(this.assets, {
          resolution,
          onContextLost: () => {
            this.pixiFailed = true;
            this.teardownPixiRenderer();
          },
        }),
      )
      .then((renderer) => {
        this.pixiLoading = false;
        if (this.disposed || this.graphics.battleRenderer !== 'pixi' || this.pixiFailed) {
          renderer.destroy();
          return;
        }
        renderer.canvas.style.position = 'absolute';
        renderer.canvas.style.inset = '0';
        renderer.canvas.style.width = '100%';
        renderer.canvas.style.height = '100%';
        renderer.canvas.style.pointerEvents = 'none';
        renderer.canvas.setAttribute('aria-hidden', 'true');
        this.canvas.insertAdjacentElement('afterend', renderer.canvas);
        this.canvas.style.visibility = 'hidden';
        this.pixiRenderer = renderer;
      })
      .catch(() => {
        this.pixiLoading = false;
        this.pixiFailed = true;
        this.teardownPixiRenderer();
      });
  }

  private teardownPixiRenderer(): void {
    if (this.pixiRenderer) {
      this.pixiRenderer.destroy();
      this.pixiRenderer = null;
    }
    this.canvas.style.visibility = '';
  }

  private async requestWakeLock(): Promise<void> {
    try {
      const nav = navigator as Navigator & {
        wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
      };
      if (!nav.wakeLock || document.hidden) return;
      this.wakeLock = await nav.wakeLock.request('screen');
    } catch {
      // Wake Lock is best-effort (unsupported / denied) — the game runs either way.
    }
  }

  private async releaseWakeLock(): Promise<void> {
    try {
      await this.wakeLock?.release();
    } catch {
      // Ignore release failures.
    }
    this.wakeLock = null;
  }

  /** Viewport changed: drop the cached layout box so the next frame re-measures. */
  private readonly onViewportChange = (): void => {
    this.cachedRect = null;
    this.rectTick = 10;
  };

  togglePause(): void {
    if (this.state.over || this.state.stageCleared) return;
    this.state.paused = !this.state.paused;
    this.lastTime = 0;
    this.pausedDrawnKey = '';
    this.clearInput();
    this.callbacks.onPause(this.state.paused);
    if (!this.state.paused) this.canvas.focus();
    this.audio.click();
  }

  /** Pause/resume without UI click feedback (used by the stage loading screen). */
  setPaused(paused: boolean): void {
    if (this.state.over || this.state.paused === paused) return;
    this.state.paused = paused;
    this.lastTime = 0;
    this.pausedDrawnKey = '';
    this.clearInput();
    this.callbacks.onPause(paused);
    if (!paused) this.canvas.focus();
  }

  /** Training Dojo sandbox controls (no-op outside training mode). */
  dojoAction(action: 'dummy' | 'caster' | 'boss' | 'hero' | 'clear' | 'energy' | 'cooldowns'): void {
    if (this.state.mode !== 'training') return;
    if (action === 'dummy') dojoSpawnDummy(this.state);
    else if (action === 'caster') dojoSpawnCaster(this.state);
    else if (action === 'boss') dojoSpawnBoss(this.state);
    else if (action === 'hero') dojoSpawnHero(this.state);
    else if (action === 'clear') dojoClearArena(this.state);
    else if (action === 'energy') this.state.dojoInfiniteEnergy = !this.state.dojoInfiniteEnergy;
    else if (action === 'cooldowns') this.state.dojoFastCooldowns = !this.state.dojoFastCooldowns;
    this.audio.click('toggle', 0.8);
    this.callbacks.onHud(hudForState(this.state));
  }

  /** Training Dojo: swap the player's hero mid-session without leaving the arena. */
  dojoChangeHero(charId: CharacterId): void {
    if (this.state.mode !== 'training') return;
    dojoChangeHero(this.state, charId);
    this.audio.click('toggle', 0.8);
    this.callbacks.onHud(hudForState(this.state));
  }

  /** Training Dojo: summon a specific hero opponent (PvP prep picker). */
  dojoSummonHero(charId: CharacterId): void {
    if (this.state.mode !== 'training') return;
    dojoSummonHero(this.state, charId);
    this.audio.click('toggle', 0.8);
  }

  /** Training Dojo: set sparring-clone difficulty (Easy/Normal/Hard tuning). */
  dojoSetHeroDifficulty(level: DojoHeroDifficulty): void {
    if (this.state.mode !== 'training') return;
    dojoSetHeroDifficulty(this.state, level);
    this.audio.click('toggle', 0.8);
  }

  private refreshEffectiveGraphics(): void {
    // Hard cap on low-tier GPUs (incl. Mali-G57): glow/shadow-blur must never
    // be on, whatever preset was picked — on those drivers the governor
    // would otherwise need seconds of slideshow (the reported ~3–9fps
    // collapses) before level 1 turns it off. Ambient particles are capped
    // at 'low' for the same reason. Desktop never reaches this branch.
    // Low-tier PHONES additionally get the profile's own floor dials (30fps
    // cap, low combat VFX, no ambient, and the bounded-crisp resolution
    // floor below): the Chapter-5 Kitsune fight at a hand-picked
    // Mobile/High preset (60fps, full particle stepping) is exactly the
    // reported 3fps collapse, and the pixel budget alone does not fix the
    // per-frame effect count. Resolution itself is floored, not capped:
    // at 30fps with effects off, a 1.0/1.5 backing is cheap fill, while
    // the old <=0.8/DPR-1.0 backing was upscaled ~2.5x by the browser to
    // the physical screen — permanently blurry on exactly these phones.
    // The governor still scales resolution down under real load.
    const lowTierCap = this.isMobile && this.mobileProfile.gpuTier === 'low';
    const lowPhoneCap = lowTierCap && this.mobileProfile.formFactor === 'phone';
    const g: GraphicsSettings = lowPhoneCap
      ? {
          ...this.graphics,
          glowEnabled: false,
          ambientParticles: 'off',
          combatVfx: 'low',
          // Stable flicker-free floor for weak GPUs: avoid 1.5× DPR fill-rate spikes
          // that trigger adaptive-governor canvas resizes (visible flicker).
          // Still honor an explicit user choice of Hero Sprite Quality: 'crisp'
          // (which invokes the bounded 1.0× / DPR 1.5 lift in withCrispHeroResolution).
          dprCap: Math.min(this.graphics.dprCap, 1.0),
          renderScale: Math.min(this.graphics.renderScale, 0.75),
          heroSpriteQuality: this.graphics.heroSpriteQuality,
          frameCap: 30,
        }
      : lowTierCap
        ? {
            ...this.graphics,
            glowEnabled: false,
            ambientParticles: this.graphics.ambientParticles === 'full' ? 'low' : this.graphics.ambientParticles,
          }
        : this.graphics;
    // Sim-side decorative particle spawn scale under emergency degrade.
    this.state.fxParticleScale =
      this.isMobile && this.degradeLevel >= 5 ? 0.15
        : this.isMobile && this.degradeLevel >= 4 ? 0.35
          : 1;
    // Mobile/tablet Android: degrade level ≥ 3 also drops the loop to 30fps
    // (see effectiveFrameCap) — halving fill-rate heat when thermally bound.
    // Crisp hero dial lifts the resolution caps in `g` (DPR cap + renderScale
    // floor — including the low-tier-phone hard caps above): without this the
    // backing store stays tiny and the browser's upscale to the physical
    // screen blurs the crisp hero art away. Only the mobile level-5 hard
    // floor overrides Crisp again (see withCrispHeroResolution); desktop
    // preserves the lift at every level. Levels 2-4 still scale the lifted
    // renderScale down (x0.8 / x0.65) without dropping the DPR lift.
    // Balanced/Performance are untouched. The pixel-budget ceiling is lifted
    // separately in syncCanvasResolution.
    // Low-tier devices (`lowTierCap` — phones AND tablets on low GPUs) take
    // the BOUNDED lift instead of the full native-DPR lift: flooring DPR at
    // 1.5 / renderScale at 1.0 (no ~9x backing blow-up, so the governor's
    // steps stay small instead of resize-popping between extremes) while
    // still ending the old outcome where Crisp was refused outright and
    // the tier-cap backing (~640px wide) was upscaled 2-3x — permanently
    // blurry. Low phones already sit on this floor via lowPhoneCap above.
    const base = withCrispHeroResolution(g, this.degradeLevel, !this.isMobile, lowTierCap ? 'bounded' : true);
    const frameCap = effectiveFrameCap(base, this.degradeLevel, this.isMobile);
    if (this.degradeLevel === 0) {
      this.effectiveGraphics = frameCap === base.frameCap ? base : { ...base, frameCap };
      return;
    }
    // 2 = resolution ×0.8, 4 = resolution ×0.65, 5 = ×0.5 (mobile emergency
    // hard floor: the canvas fill rate is almost always what is actually
    // costing the frame on a phone). Desktop never fell off this cliff: its
    // effective scale is floored at 90% of the chosen (Crisp-lifted) scale —
    // every preset defaults to Crisp (lifted scale >= 1), so desktop
    // sprites can never soften below 0.9× mid-fight from a transient spike;
    // glow/ambient steps above still apply and recover per the governor.
    const scaleFactor = this.degradeLevel >= 5 ? 0.5 : this.degradeLevel >= 4 ? 0.65 : this.degradeLevel >= 2 ? 0.8 : 1;
    const scaleFloor = this.isMobile && this.degradeLevel >= 5 ? 0.35 : 0.5;
    const scaledRenderScale = base.renderScale * scaleFactor;
    const effectiveRenderScale = scaleFactor === 1
      ? base.renderScale
      : this.isMobile
        ? Math.max(scaleFloor, scaledRenderScale)
        : Math.max(scaledRenderScale, base.renderScale * 0.9);
    this.effectiveGraphics = {
      ...base,
      glowEnabled: this.degradeLevel >= 1 ? false : base.glowEnabled,
      renderScale: effectiveRenderScale,
      ambientParticles: this.degradeLevel >= 3 ? 'off' : base.ambientParticles,
      // Last-resort floor (mobile emergency degrade): halve effect particles
      // and drop floating damage numbers — the last per-frame dials left.
      combatVfx: this.isMobile && this.degradeLevel >= 4 ? 'low' : base.combatVfx,
      damageNumbers: this.isMobile && this.degradeLevel >= 4 ? false : base.damageNumbers,
      frameCap,
    };
  }

  private resetDegrade(): void {
    // A device that just collapsed to the emergency floor re-collapses from a
    // full-quality slam (and pays another resize cascade). Land at L2 instead
    // (same 0.8x backing as L3); normal recovery walks it back to 0.
    this.degradeLevel = this.isMobile && this.degradeLevel >= 4 ? 2 : 0;
    this.framesSinceAdjust = 0;
    this.severeFrameStreak = 0;
    this.governorGraceFrames = 60;
    this.refreshEffectiveGraphics();
  }

  /** Drop the hero in from the top of the screen using the jump state, landing with stomp + shake. */
  private triggerEntranceDrop(): void {
    this.state.player.jump = 420;
    this.state.player.jumpVy = -80;
    this.previousJump = this.state.player.jump;
    this.entranceDropActive = true;
  }

  /** Move to the next stage after the results screen's Next Stage button. */
  advanceStage(pauseAfter = false): void {
    this.overDrawnKey = '';
    this.overSince = 0;
    this.resetDegrade();
    advanceStageState(this.state);
    this.triggerEntranceDrop();
    this.syncBackdropParticles(true);
    this.state.paused = pauseAfter;
    this.clearInput();
    this.callbacks.onPause(pauseAfter);
    this.callbacks.onHud(hudForState(this.state));
    this.audio.click();
  }

  /** Restart the current stage in place (results screen Replay / Retry). */
  restartStage(): void {
    this.resetDegrade();
    restartStageState(this.state);
    this.triggerEntranceDrop();
    this.syncBackdropParticles(true);
    this.resultSent = false;
    this.overDrawnKey = '';
    this.overSince = 0;
    this.previousHp = this.state.player.hp;
    this.prevCloverMoteIds.clear();
    this.prevCloverMotePhases.clear();
    this.prevShadowSoldierIds.clear();
    this.prevShadowSoldierPhases.clear();
    this.prevShadowSoldierPhaseTimes.clear();
    this.prevShadowSoldierHits.clear();
    this.prevGwynSoldierCount = 0;
    this.seenPhantomReapWaves = new WeakSet<object>();
    this.previousKnockT = this.state.player.knockTimer ?? 0;
    this.previousDuelResult = this.state.dojoDuelResult;
    this.previousLevel = this.state.player.level;
    this.previousJump = this.state.player.jump;
    this.previousLane = this.state.player.lane;
    this.lowHpArmed = true;
    this.clearInput();
    this.callbacks.onPause(false);
    this.callbacks.onHud(hudForState(this.state));
    this.canvas.focus();
  }

  dispatch(action: GameAction): void {
    if (this.state.paused || this.state.over) return;
    if (action === 'jump') {
      if (startJump(this.state)) this.audio.jumpStomp();
      return;
    }
    if (action === 'dash') {
      if (startDash(this.state, this.input)) {
        this.audio.dash(this.state.player.facing >= 0 ? 0.35 : -0.35);
        if (this.state.char === 'asta' || this.state.char === 'gwyn') this.audio.playVoice('dash', 0, this.state.char);
      }
      return;
    }
    if (action === 'slash') {
      if (startAttack(this.state, 'light')) {
        this.previousAttackRef = this.state.player.attack;
        this.audio.playBasic(this.state.char, this.state.player.combo);
      }
      return;
    }
    if (action === 'heavy') {
      if (this.state.player.heavyCd > 0 && !this.state.player.attack) {
        this.callbacks.onToast('Heavy strike recharging');
        return;
      }
      if (startAttack(this.state, 'heavy')) {
        this.previousAttackRef = this.state.player.attack;
        this.audio.playBasic(this.state.char, 3, true);
      }
      return;
    }
    if (!['jump', 'slash', 'heavy', 'ultimate', 'dash'].includes(action)) {
      const skill = action as SkillId;
      const remaining = skillCooldown(this.state, skill);
      if (remaining > 0) {
        this.callbacks.onToast(`${SKILL_DEFINITIONS[skill].name} recharging · ${remaining.toFixed(1)}s`);
        return;
      }
      // Mid-swing skill presses are buffered by startSkill and fire when the
      // current attack ends — no toast, no discard. Genuine blocks
      // (cooldown above, wrong hero / paused / run over inside startSkill)
      // simply do not cast.
      if (startSkill(this.state, skill)) {
        this.previousAttackRef = this.state.player.attack;
        this.audio.playSkill(skill);
        const voiceHero = this.state.char === 'yuki' || this.state.char === 'ren' || this.state.char === 'zeko' || this.state.char === 'lumi' || this.state.char === 'theo' || this.state.char === 'vexa' || this.state.char === 'hana' || this.state.char === 'jorux' || this.state.char === 'asta' || this.state.char === 'gwyn' ? this.state.char : null;
        const castVoice = voiceHero ? HERO_CAST_VOICE[voiceHero]?.[skill] : undefined;
        if (castVoice && voiceHero) this.audio.playVoice(castVoice, 0, voiceHero);
      }
      return;
    }
    if (action === 'ultimate') {
      if (this.state.player.energy < 100) {
        this.callbacks.onToast(this.state.char === 'yuki'
          ? 'Glacial Nova charging · land Katana Slash hits to build Shadow Art'
          : this.state.char === 'zeko'
            ? 'Tempest Fang Overdrive charging · land hits to build energy'
            : this.state.char === 'lumi'
              ? 'Celestial Soul Weaver charging · land hits to build energy'
              : this.state.char === 'theo'
                ? 'Colossal Golem Awakening charging · land hits to build energy'
                : this.state.char === 'vexa'
                  ? 'Phantom Eclipse charging · hex demons with bolts to build energy'
                  : this.state.char === 'hana'
                    ? 'Thousand-Petal Eclipse charging · land petal bolts to build energy'
                    : 'Solar Inferno charging · land hits to build energy');
        return;
      }
      // Mid-swing ultimate presses at full energy are buffered by
      // startUltimate (top consume priority) — no toast, no discard. Only
      // the energy gate above still refuses.
      if (startUltimate(this.state)) {
        this.previousAttackRef = this.state.player.attack;
        this.audio.playUltimate(this.state.char);
      }
    }
  }

  private lastDirTap: { dir: 'left' | 'right' | null; at: number } = { dir: null, at: 0 };
  private pausedDrawnKey = '';

  private registerHorizontalTap(dir: 'left' | 'right'): void {
    if (this.state.paused || this.state.over || this.state.stageCleared) return;
    const now = performance.now();
    if (this.lastDirTap.dir === dir && now - this.lastDirTap.at <= 280) {
      this.lastDirTap = { dir: null, at: 0 };
      this.state.player.facing = dir === 'right' ? 1 : -1;
      this.dispatch('dash');
      return;
    }
    this.lastDirTap = { dir, at: now };
  }

  setTouch(action: DirectionAction, pointerId: number, active: boolean): void {
    if (active) {
      const wasActive = this.touch.get(pointerId) === action;
      this.touch.set(pointerId, action);
      if (!wasActive && (action === 'left' || action === 'right')) {
        this.registerHorizontalTap(action);
      }
    } else {
      this.touch.delete(pointerId);
    }
    this.syncInput();
  }

  clearTouch(pointerId: number): void {
    this.touch.delete(pointerId);
    this.syncInput();
  }

  setKeybindings(next: Keybindings): void {
    this.keybindings = { ...next };
    this.syncInput();
  }

  setListeningForKeybind(listening: boolean): void {
    this.listeningForKeybind = listening;
  }

  private syncInput(): void {
    const kb = this.keybindings;
    const hasKeyboard = (...keys: string[]) => keys.some((key) => this.keyboard.has(key));
    const hasTouch = (action: DirectionAction) => [...this.touch.values()].includes(action);
    this.input.left = hasKeyboard(kb.moveLeft, ...(isKeyBound(kb, 'arrowleft') ? [] : ['arrowleft'])) || hasTouch('left');
    this.input.right = hasKeyboard(kb.moveRight, ...(isKeyBound(kb, 'arrowright') ? [] : ['arrowright'])) || hasTouch('right');
    this.input.up = hasKeyboard(kb.moveUp, ...(isKeyBound(kb, 'arrowup') ? [] : ['arrowup'])) || hasTouch('up');
    this.input.down = hasKeyboard(kb.moveDown, ...(isKeyBound(kb, 'arrowdown') ? [] : ['arrowdown'])) || hasTouch('down');
  }

  private clearInput(): void {
    this.keyboard.clear();
    this.touch.clear();
    this.syncInput();
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (this.listeningForKeybind) return;
    const target = event.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
    const key = normalizeKey(event.key);
    const kb = this.keybindings;
    if (key === kb.pause || key === 'escape') {
      event.preventDefault();
      this.togglePause();
      return;
    }
    if (this.state.paused || this.state.over) return;
    if (key === 'q' && this.state.ally) {
      event.preventDefault();
      this.triggerAllyAssist();
      return;
    }
    // Allow Space / Enter after Act 1 arrival (0.85s) to skip straight to FIGHT!
    if (this.state.bossIntro && (key === ' ' || key === 'enter')) {
      event.preventDefault();
      skipBossIntro(this.state);
      return;
    }
    if (
      MOVEMENT_KEYS.has(key)
      || key === kb.moveLeft
      || key === kb.moveRight
      || key === kb.moveUp
      || key === kb.moveDown
      || key === kb.jump
      || key === kb.dash
    ) {
      event.preventDefault();
    }
    if (
      key === kb.moveLeft
      || key === kb.moveRight
      || key === kb.moveUp
      || key === kb.moveDown
      || (!isKeyBound(kb, key) && ['arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(key))
    ) {
      this.keyboard.add(key);
      this.syncInput();
    }
    if (event.repeat) return;
    // Double-tap Left / Right arrow (or bound moveLeft / moveRight) triggers Dash (Evade)
    const isLeftMove = key === kb.moveLeft || (!isKeyBound(kb, 'arrowleft') && key === 'arrowleft');
    const isRightMove = key === kb.moveRight || (!isKeyBound(kb, 'arrowright') && key === 'arrowright');
    if (isLeftMove) this.registerHorizontalTap('left');
    else if (isRightMove) this.registerHorizontalTap('right');
    if (key === kb.slash) {
      event.preventDefault();
      this.dispatch('slash');
    } else if (key === kb.heavy) {
      event.preventDefault();
      this.dispatch('heavy');
    } else if (key === kb.skill1 || (key === '1' && !isKeyBound(kb, '1'))) {
      event.preventDefault();
      this.dispatch(HERO_SKILL_IDS[this.state.char][0]);
    } else if (key === kb.skill2 || (key === '2' && !isKeyBound(kb, '2'))) {
      event.preventDefault();
      this.dispatch(HERO_SKILL_IDS[this.state.char][1]);
    } else if (key === kb.skill3 || (key === '3' && !isKeyBound(kb, '3'))) {
      event.preventDefault();
      this.dispatch(HERO_SKILL_IDS[this.state.char][2]);
    } else if (key === kb.ultimate || (key === 'k' && !isKeyBound(kb, 'k'))) {
      event.preventDefault();
      this.dispatch('ultimate');
    } else if (key === kb.dash) {
      event.preventDefault();
      this.dispatch('dash');
    } else if (key === kb.jump) {
      event.preventDefault();
      this.dispatch('jump');
    }
  };

  private readonly onKeyUp = (event: KeyboardEvent): void => {
    this.keyboard.delete(normalizeKey(event.key));
    this.syncInput();
  };

  private readonly onBlur = (): void => {
    this.clearInput();
    if (!this.state.paused && !this.state.over) this.togglePause();
  };

  private readonly onVisibilityChange = (): void => {
    if (document.hidden) {
      if (!this.state.paused && !this.state.over) this.togglePause();
      void this.releaseWakeLock();
    } else if (this.isMobile && !this.state.paused && !this.state.over) {
      // Android drops the wake lock when the tab hides; re-acquire on return.
      void this.requestWakeLock();
    }
  };

  private syncBossAudio(): void {
    // Ascending chime whenever a new pre-boss wave starts
    const seq = this.state.waveBannerSeq ?? 0;
    if (seq !== this.lastWaveBannerSeq) {
      this.lastWaveBannerSeq = seq;
      this.audio.playWaveAdvance();
    }
    // Companion AI voice & combat SFX (Assist callout, swing chime, fallen line).
    const ally = this.state.ally;
    if (ally) {
      if (ally.assistsCast > this.previousAllyAssists) {
        this.previousAllyAssists = ally.assistsCast;
        this.audio.playBasic(ally.char, 3, true);
        this.audio.playVoice('battleStart', 0, ally.char);
      }
      const isDowned = ally.aiState === 'downed';
      if (isDowned && !this.previousAllyDowned) {
        this.audio.playVoice('death', 0, ally.char);
      }
      this.previousAllyDowned = isDowned;
      if (ally.attack && ally.combo !== this.previousAllyCombo && ally.attack.time < 0.08) {
        this.previousAllyCombo = ally.combo;
        this.audio.playBasic(ally.char, ally.combo, false);
      }
    }
    // Pentatonic Sakura Mon coin pickup chime (rate-limited inside AudioManager)
    const coinSeq = this.state.coinPickupSeq ?? 0;
    if (coinSeq !== this.lastCoinPickupSeq) {
      this.lastCoinPickupSeq = coinSeq;
      this.audio.playCoinPickup(
        this.state.coinPickupCombo ?? 0,
        this.state.coinLastPickupTier ?? 'sm',
        this.state.coinLastPickupPan ?? 0,
      );
    }
    // Yuki Frostbite cues: freeze snap (5 Chilled) and Shatter-burst hits.
    const freezeSeq = this.state.frostFreezeSeq ?? 0;
    if (freezeSeq !== this.lastFrostFreezeSeq) {
      this.lastFrostFreezeSeq = freezeSeq;
      this.audio.playYukiFreeze();
    }
    const shatterSeq = this.state.frostShatterSeq ?? 0;
    if (shatterSeq !== this.lastFrostShatterSeq) {
      this.lastFrostShatterSeq = shatterSeq;
      this.audio.playYukiShatter();
    }
    // Trigger bespoke 3-act boss intro cue exactly once when bossIntro starts
    if (this.state.bossIntro) {
      if (!this.bossIntroAudioPlayed) {
        this.bossIntroAudioPlayed = true;
        if (this.state.bossIntro.bossId === 'kurokage') this.audio.playLordEntrance();
        else this.audio.playBossEntrance();
      }
      return;
    }
    this.bossIntroAudioPlayed = false;
    // Trigger bespoke 3-act boss defeat sound exactly once when bossDeath starts
    if (this.state.bossDeath) {
      if (!this.bossDeathAudioPlayed) {
        this.bossDeathAudioPlayed = true;
        const bossId = this.state.bossDeath.bossId;
        const isFemale = bossId === 'kitsune' || bossId === 'arachnid';
        this.audio.playBossDeathVoice(isFemale ? 'female' : 'male');
        if (bossId === 'kurokage') this.audio.playLordDying();
        else this.audio.playBossDying();
      }
      return;
    }
    this.bossDeathAudioPlayed = false;
    // Kurokage cues: phase-escalation stings on his HP-threshold transitions
    // (his bossTransition timers match the cue lengths) + blink-step micro SFX.
    const kurokage = this.state.enemies.find((enemy) => enemy.kind === 'boss' && enemy.bossId === 'kurokage' && !enemy.dead);
    const kurokagePhaseNow = kurokage?.kurokagePhase ?? 1;
    if (kurokage) {
      if (kurokagePhaseNow === 2 && this.previousKurokagePhase === 1) this.audio.playPhase2Escalation();
      else if (kurokagePhaseNow === 3 && this.previousKurokagePhase === 2) this.audio.playPhase3Transition();
    }
    this.previousKurokagePhase = kurokagePhaseNow;
    const blinkSeq = this.state.kurokageBlinkSeq ?? 0;
    if (blinkSeq !== this.previousKurokageBlinkSeq) {
      this.previousKurokageBlinkSeq = blinkSeq;
      if (blinkSeq > 0) this.audio.blinkStep();
    }
    const boss = this.state.enemies.find((enemy) => enemy.kind === 'boss' && enemy.bossId === 'samurai' && !enemy.dead);
    const phase = boss?.bossPhase ?? 1;
    if (phase === 2 && this.previousSamuraiPhase === 1) this.audio.bossRoar();
    const attack = boss?.bossAttack?.kind;
    if (attack && attack !== this.previousSamuraiAttack) {
      if (attack === 'corruptedCharge') this.audio.bossRoar();
      else if (attack === 'cataclysmicShatter') this.audio.ultimate();
      else this.audio.heavy();
    }
    this.previousSamuraiPhase = phase;
    this.previousSamuraiAttack = attack;
    this.syncEnemyAudio();
  }

  /** Enemy combat audio: projectile launches (new ids), melee windup slashes, boss attack swings. */
  private syncEnemyAudio(): void {
    const now = performance.now();
    const player = this.state.player;
    // Projectile launches — first unseen id this frame (a volley counts once).
    const projectiles = this.state.enemyProjectiles ?? [];
    const currentIds = new Set<number>();
    let launch: EnemyProjectile | undefined;
    for (const p of projectiles) {
      currentIds.add(p.id);
      if (!launch && !this.seenProjectileIds.has(p.id)) launch = p;
    }
    if (launch && now - this.lastEnemyShotAt > 50) {
      this.lastEnemyShotAt = now;
      this.audio.playEnemyProjectile(enemyProjectileFamily(launch), clamp((launch.x - player.x) / 420, -0.7, 0.7));
    }
    this.seenProjectileIds = currentIds;
    // Melee windup entries for generic enemies -> slash whoosh at swing start.
    if (now - this.lastEnemySlashAt > 70) {
      for (const enemy of this.state.enemies) {
        if (enemy.dead || enemy.kind === 'boss') continue;
        const prev = this.enemyWindupStates.get(enemy.id);
        if (enemy.state === 'windup' && prev !== 'windup' && !(enemy.minionId && RANGED_MINION_SPECS[enemy.minionId])) {
          this.lastEnemySlashAt = now;
          const dx = Math.abs(enemy.x - player.x);
          this.audio.enemySlash(clamp((enemy.x - player.x) / 420, -0.7, 0.7), false, clamp(1.15 - dx / 900, 0.3, 1));
          break;
        }
      }
    }
    if (this.enemyWindupStates.size > 512) this.enemyWindupStates.clear();
    for (const enemy of this.state.enemies) {
      if (enemy.dead) this.enemyWindupStates.delete(enemy.id);
      else this.enemyWindupStates.set(enemy.id, enemy.state);
    }
    // Boss attack swings (non-samurai bosses keep their generic cue here; samurai is bespoke above).
    const boss = this.state.enemies.find((e) => e.kind === 'boss' && e.bossId !== 'samurai' && !e.dead);
    const bossKey = boss?.bossAttack ? `${boss.id}:${boss.bossAttack.kind}` : '';
    if (boss && bossKey && bossKey !== this.previousBossAttackKey && now - this.lastEnemySlashAt > 70) {
      this.lastEnemySlashAt = now;
      this.audio.enemySlash(clamp((boss.x - player.x) / 420, -0.7, 0.7), true, 1);
    }
    if (bossKey) this.previousBossAttackKey = bossKey;
    // Lumi arrow launches: spirit-arrow count rising = a shot loosed this frame (heavy = knockback 14).
    const arrows = this.state.effects.filter((e) => e.kind === 'spiritArrow' && !e.hostile);
    if (arrows.length > this.previousSpiritArrowCount) {
      const arrow = arrows[arrows.length - 1];
      this.audio.arrowShot(clamp((arrow.x - player.x) / 420, -0.7, 0.7), (arrow.knockback ?? 0) >= 14);
    }
    this.previousSpiritArrowCount = arrows.length;
    // Lumi ult arrow rain: a fresh Celestial Soul Weaver effect schedules the synced rain sound.
    const weavers = this.state.effects.filter((e) => e.kind === 'celestialSoulWeaver' && !e.hostile).length;
    if (weavers > this.previousWeaverCount) this.audio.lumiUltRain();
    this.previousWeaverCount = weavers;
    // Projectile & companion pet SFX: WeakSet deduplicates per effect instance so
    // same-frame multi-hits and replacements always fire cleanly.
    for (const effect of this.state.effects) {
      if (effect.hostile || this.seenPetEffects.has(effect)) continue;
      const pan = clamp((effect.x - player.x) / 420, -0.7, 0.7);
      switch (effect.kind) {
        case 'hexBolt':
          this.seenPetEffects.add(effect);
          this.audio.hexBoltFly(pan);
          break;
        case 'hexBoltHit':
          this.seenPetEffects.add(effect);
          this.audio.hexBoltHit(pan);
          break;
        case 'petalBolt':
          this.seenPetEffects.add(effect);
          this.audio.petalBoltFly(pan);
          break;
        case 'petalBoltHit':
          this.seenPetEffects.add(effect);
          this.audio.petalBoltHit(pan);
          break;
        case 'grimmPounce':
          this.seenPetEffects.add(effect);
          this.audio.grimmPounce(pan);
          break;
        case 'grimmHexBurst':
          this.seenPetEffects.add(effect);
          this.audio.grimmHexBurst(pan);
          break;
        case 'eclipseHowl':
          this.seenPetEffects.add(effect);
          this.audio.grimmEclipseHowl(pan);
          break;
        case 'grimmEmpower':
          this.seenPetEffects.add(effect);
          this.audio.grimmEmpower(pan);
          break;
        case 'pebbleStoneCast':
          this.seenPetEffects.add(effect);
          this.audio.pebbleStoneCast(pan);
          break;
        case 'pebbleStone':
          this.seenPetEffects.add(effect);
          this.audio.pebbleStoneFly(pan);
          break;
        case 'pebbleEarthMark':
          this.seenPetEffects.add(effect);
          this.audio.pebbleEarthMark(pan);
          break;
        case 'pebbleResonance':
          this.seenPetEffects.add(effect);
          this.audio.pebbleResonance(pan);
          break;
        case 'pebbleShield':
          this.seenPetEffects.add(effect);
          this.audio.pebbleShield(pan);
          break;
        case 'lumiArrowHit':
          this.seenPetEffects.add(effect);
          this.audio.lumiArrowHit(pan);
          break;
        case 'joruxSigilErupt':
          // Starburst detonation (previously silent): pop-crack + sub bloom.
          this.seenPetEffects.add(effect);
          this.audio.playJoruxCoreExplode(pan);
          break;
        default:
          break;
      }
    }
  }

  setGraphicsSettings(next: GraphicsSettings): void {
    const rendererModeChanged = next.battleRenderer !== this.graphics.battleRenderer;
    this.graphics = next;
    if (next.battleRenderer !== 'pixi') this.pixiFailed = false;
    // A renderer switch mid-pause / mid-death must repaint the frozen frame
    // through the newly selected renderer instead of leaving the old one up.
    if (rendererModeChanged) {
      this.pausedDrawnKey = '';
      this.overDrawnKey = '';
    }
    this.frameDueAt = 0;
    this.resetDegrade();
    if (!next.showFps) {
      this.fpsFrames = 0;
      this.fpsWindowStart = 0;
    }
    this.syncCanvasResolution();
    this.syncPixiRendererState();
  }

  private viewportTransform = { width: GAME_WIDTH, height: GAME_HEIGHT, scale: 1, offsetX: 0, offsetY: 0, viewWidth: GAME_WIDTH };

  private syncCanvasResolution(): void {
    if (!this.cachedRect || this.rectTick >= 10) {
      this.cachedRect = this.canvas.getBoundingClientRect();
      this.rectTick = 0;
    }
    this.rectTick += 1;
    const rect = this.cachedRect;
    const dpr = Math.min(window.devicePixelRatio || 1, this.effectiveGraphics.dprCap);
    const cssW = Math.max(1, rect.width || GAME_WIDTH);
    const cssH = Math.max(1, rect.height || GAME_HEIGHT);
    const aspect = cssW / cssH;

    // Match backing bitmap to true viewport aspect ratio (fills 100vw × 100dvh on
    // tablets & wide phones without black bars, clamped cleanly for GPU headroom).
    // Mobile/tablet Android additionally clamps to a per-device pixel budget
    // (phone low-GPU ≈ 0.92M px, tablet ≈ 2.7M px, desktop 4.1M px): a 2560×1600
    // backing store at 60fps is 246M px/s of fill, which is what heats a
    // Mali/Adreno phone, not the sprite count.
    let targetW = Math.round(cssW * dpr * this.effectiveGraphics.renderScale);
    let targetH = Math.round(cssH * dpr * this.effectiveGraphics.renderScale);
    const maxW = this.isMobile ? 1920 : 2560;
    const maxH = this.isMobile ? 1080 : 1600;
    if (targetW > maxW) {
      targetW = maxW;
      targetH = Math.round(maxW / aspect);
    }
    if (targetH > maxH) {
      targetH = maxH;
      targetW = Math.round(maxH * aspect);
    }
    // Minimum backing size — lowered at the mobile emergency floor (level 5)
    // so the ×0.5 scale is not silently undone by the 640px minimum.
    const minW = this.isMobile && this.degradeLevel >= 5 ? 480 : 640;
    const minH = this.isMobile && this.degradeLevel >= 5 ? 270 : 360;
    if (targetW < minW) {
      targetW = minW;
      targetH = Math.round(minW / aspect);
    }
    targetH = Math.max(minH, targetH);
    // Crisp hero lifts this ceiling too (see crispHeroPixelBudget); below
    // the level-5 hard floor. At the hard floor the profile budget applies
    // again unchanged.
    const pixelBudget =
      this.effectiveGraphics.heroSpriteQuality === 'crisp' && this.degradeLevel < 5
        ? crispHeroPixelBudget(this.mobileProfile)
        : this.mobileProfile.maxCanvasPixels;
    const budgeted = clampToPixelBudget(targetW, targetH, pixelBudget);
    targetW = budgeted.width;
    targetH = budgeted.height;
    // Mobile backing stores are sticky (see stabilizeCanvasSize): dynamic
    // toolbar / fractional-DPR jitter of a few pixels must not clear and
    // resize the bitmap every frame. Large changes — rotation, fullscreen,
    // governor steps — still apply in the same sync.
    const stable = stabilizeCanvasSize(this.canvas.width, this.canvas.height, targetW, targetH, this.isMobile);
    targetW = stable.width;
    targetH = stable.height;

    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }

    // Wider-than-16:9 viewports (modern phones, ultrawide) height-fit and widen
    // the logical view around the arena window so the world fills the screen
    // with no side bars. Anything else keeps the exact fit-inside letterbox.
    const heightScale = targetH / GAME_HEIGHT;
    const wideViewWidth = targetW / heightScale;
    if (aspect > GAME_WIDTH / GAME_HEIGHT && wideViewWidth <= 1440) {
      this.viewportTransform = {
        width: targetW, height: targetH, scale: heightScale, offsetX: 0, offsetY: 0, viewWidth: wideViewWidth,
      };
      this.state.viewWidth = wideViewWidth;
      return;
    }
    const scale = Math.min(targetW / GAME_WIDTH, targetH / GAME_HEIGHT);
    const offsetX = (targetW - GAME_WIDTH * scale) / 2;
    const offsetY = (targetH - GAME_HEIGHT * scale) / 2;
    this.viewportTransform = { width: targetW, height: targetH, scale, offsetX, offsetY, viewWidth: GAME_WIDTH };
    this.state.viewWidth = GAME_WIDTH;
  }

  /** Enable/disable deep-perf sampling for the profiler panel. */
  setPerfEnabled(enabled: boolean): void {
    this.perfEnabled = enabled;
    if (enabled) this.frameDeltaRing.length = 0;
  }

  /** Snapshot for the in-game profiler panel (polled ~4×/s while visible). */
  getPerfStats(): RuntimePerfStats {
    const ring = this.frameDeltaRing;
    const sorted = [...ring].sort((a, b) => a - b);
    const avgMs = ring.length ? ring.reduce((sum, ms) => sum + ms, 0) / ring.length : 0;
    const p95Ms = sorted.length ? sorted[Math.floor(sorted.length * 0.95)] ?? avgMs : 0;
    const worstMs = sorted.length ? sorted[sorted.length - 1] : 0;
    const assets = this.assets.debugAssetCounts();
    let enemies = 0;
    for (const enemy of this.state.enemies) if (!enemy.dead) enemies += 1;
    const g = this.effectiveGraphics;
    return {
      backingW: this.canvas.width,
      backingH: this.canvas.height,
      degradeLevel: this.degradeLevel,
      preset: g.preset,
      renderScale: g.renderScale,
      dprCap: g.dprCap,
      frameCap: g.frameCap,
      glowEnabled: g.glowEnabled,
      simMs: this.simEmaMs,
      drawMs: this.drawEmaMs,
      avgMs,
      p95Ms,
      worstMs,
      otherMs: Math.max(0, avgMs - this.simEmaMs - this.drawEmaMs),
      enemies,
      particles: this.state.particles.length,
      effects: this.state.effects.length,
      texts: this.state.texts.length,
      assetsLoaded: assets.loaded,
      assetsInflight: assets.inflight,
      elapsedSec: this.state.elapsed,
    };
  }

  private syncBackdropParticles(forceReset: boolean): void {
    const bossId = bossForStage(stageFor(this.state.mode, this.state.chapter, this.state.wave));
    if (forceReset || bossId !== this.currentBackdropBoss) {
      this.currentBackdropBoss = bossId;
      this.backdropParticles.setStage(bossId);
    }
    const activeBoss = this.state.enemies.find((enemy) => enemy.kind === 'boss' && !enemy.dead);
    if (activeBoss) {
      // Kurokage runs a 3-phase arena: Phase 1 → 2 → 3 as its HP and phase
      // transitions progress. Other bosses use the standard 2-phase escalation.
      const isKurokage = activeBoss.bossId === 'kurokage';
      const phaseNum = isKurokage ? (activeBoss.bossPhase ?? 1) : (activeBoss.bossPhase ?? 1);
      const escalated = activeBoss.hp < activeBoss.maxHp * 0.5 || phaseNum >= 2;
      this.backdropParticles.setBossPhase(isKurokage ? (Math.min(3, phaseNum) as 1 | 2 | 3) : (escalated ? 2 : 1));
    } else if (forceReset) {
      this.backdropParticles.setBossPhase(1);
    }
  }

  private readonly frame = (timestamp: number): void => {
    if (this.disposed) return;
    // Frame cap: skip callbacks until the deadline. Advancing by exactly one
    // frame keeps the average locked to the cap on any display rate (120Hz
    // draws every other tick, 90Hz alternates 2-1), and a long stall resyncs
    // instead of bursting to catch up.
    const capMs = 1000 / (this.effectiveGraphics.frameCap === 30 ? 30 : 60);
    const gate = frameGate(this.frameDueAt, timestamp, capMs);
    this.frameDueAt = gate.dueAt;
    if (!gate.draw) {
      this.animationFrame = requestAnimationFrame(this.frame);
      return;
    }
    try {
      this.tick(timestamp);
    } catch (error) {
      // A single bad frame (e.g. a renderer edge case) must never freeze the
      // game: log it and keep the loop alive for the next frame.
      console.error('Shadow Breath: frame error recovered', error);
    }
    if (!this.disposed) {
      this.animationFrame = requestAnimationFrame(this.frame);
    }
  };

  private tick(timestamp: number): void {
    // Yuki only: crystal chime the moment Shadow Art fills (once per charge).
    if (this.state.char === 'yuki' && !this.state.paused) {
      const shadowFull = this.state.player.energy >= 100;
      if (shadowFull && !this.yukiShadowArtReadyPlayed) {
        this.yukiShadowArtReadyPlayed = true;
        this.audio.playShadowArtReady();
      } else if (!shadowFull) {
        this.yukiShadowArtReadyPlayed = false;
      }
    }
    if (this.state.paused) {
      // Strictly freeze simulation, audio, particles, shake & redraws while paused.
      // Only repaint once on entering pause or when the canvas viewport resizes.
      this.lastTime = 0;
      this.syncCanvasResolution();
      const vt = this.viewportTransform;
      const drawKey = `${vt.width}x${vt.height}:${this.state.elapsed.toFixed(3)}`;
      // Pixi paints the paused frame too (Phase 3): once per key change, like
      // the Canvas path — the Pixi ticker keeps presenting the frozen scene.
      this.syncPixiRendererState();
      if (this.pixiRenderer) {
        if (this.pausedDrawnKey !== drawKey) {
          this.pausedDrawnKey = drawKey;
          const targetRes = this.pixiTargetResolution();
          this.pixiRenderer.setResolution(targetRes);
          const savedShake = this.state.shake;
          this.state.shake = 0;
          this.pixiRenderer.render(this.state, this.effectiveGraphics, 0, this.backdropParticles);
          this.state.shake = savedShake;
        }
      } else if (this.pausedDrawnKey !== drawKey) {
        this.pausedDrawnKey = drawKey;
        this.context.setTransform(1, 0, 0, 1, 0, 0);
        if (vt.offsetX > 0.5 || vt.offsetY > 0.5) {
          drawBackdropCover(
            this.context,
            this.assets,
            stageFor(this.state.mode, this.state.chapter, this.state.wave),
            this.state.mode,
            vt.width,
            vt.height,
          );
        }
        this.context.setTransform(vt.scale, 0, 0, vt.scale, vt.offsetX, vt.offsetY);
        const savedShake = this.state.shake;
        this.state.shake = 0;
        drawGame(this.context, this.state, this.assets, this.backdropParticles, this.effectiveGraphics, vt.viewWidth);
        this.state.shake = savedShake;
      }
      // Stage-clear pauses the sim from inside updateGame(); this paused loop
      // never reaches the throttled HUD send below, so deliver the cleared
      // snapshot here or the results screen would never appear (softlock).
      if (this.state.stageCleared && !this.stageClearedHudSent) {
        this.stageClearedHudSent = true;
        this.lastHud = timestamp;
        this.callbacks.onHud(hudForState(this.state));
      }
      return;
    }

    // Run is over: the results overlay owns the screen. Paint the final frame
    // once (again if the viewport resized), deliver the result snapshot if the
    // tail below never did, then idle — no sim, no particles, no repaints.
    if (this.state.over) {
      this.lastTime = 0;
      if (!this.resultSent) {
        this.resultSent = true;
        this.callbacks.onResult(resultForState(this.state));
      }
      if (this.overSince === 0) this.overSince = timestamp;
      const overT = (timestamp - this.overSince) / 1000;
      this.syncCanvasResolution();
      const overVt = this.viewportTransform;
      // The death row needs a live clock, so keep painting through the hold and
      // idle once it is over (the results overlay owns the screen from then on).
      const deathPlaying = !this.state.victory && overT * 1000 < DEATH_ANIM_MS;
      const overKey = deathPlaying
        ? `death:${overVt.width}x${overVt.height}:${Math.floor(overT * 4)}`
        : `over:${overVt.width}x${overVt.height}`;
      if (this.overDrawnKey !== overKey) {
        this.overDrawnKey = overKey;
        // Pixi paints the death/victory hold too (overT drives the death row).
        this.syncPixiRendererState();
        if (this.pixiRenderer) {
          const targetRes = this.pixiTargetResolution();
          this.pixiRenderer.setResolution(targetRes);
          this.pixiRenderer.render(this.state, this.effectiveGraphics, overT, this.backdropParticles);
        } else {
          this.context.setTransform(1, 0, 0, 1, 0, 0);
          if (overVt.offsetX > 0.5 || overVt.offsetY > 0.5) {
            drawBackdropCover(
              this.context,
              this.assets,
              stageFor(this.state.mode, this.state.chapter, this.state.wave),
              this.state.mode,
              overVt.width,
              overVt.height,
            );
          }
          this.context.setTransform(overVt.scale, 0, 0, overVt.scale, overVt.offsetX, overVt.offsetY);
          drawGame(this.context, this.state, this.assets, this.backdropParticles, this.effectiveGraphics, overVt.viewWidth, overT);
        }
      }
      return;
    }

    this.pausedDrawnKey = '';
    const rawFrameMs = this.lastTime ? timestamp - this.lastTime : 16.7;
    const dt = this.lastTime ? Math.min(0.033, (timestamp - this.lastTime) / 1000) : 0;
    this.lastTime = timestamp;
    // Governor: track smoothed RAW frame time (delta clamped at 50ms so tab
    // refocus / GC hitches can't trigger a false degrade), step down only on
    // sustained slowness. Runs before the sim so syncCanvasResolution and the
    // draw below already see the reduced settings this very frame.
    const governorTargetMs = 1000 / (this.effectiveGraphics.frameCap === 30 ? 30 : 60);
    let nextLevel = this.degradeLevel;
    if (this.governorGraceFrames > 0) {
      // Post-adjustment grace: backing-resize hitches are self-inflicted, not
      // device collapse. Hold the level, decay the EMA toward neutral, and
      // keep the severe streak at zero so the step cannot cascade into the
      // next one (the Jorux-ult grace below uses the same idea).
      this.governorGraceFrames -= 1;
      this.frameEmaMs += (governorTargetMs - this.frameEmaMs) * 0.1;
      this.severeFrameStreak = 0;
    } else {
      this.frameEmaMs += (Math.min(rawFrameMs, 50) - this.frameEmaMs) * 0.1;
      // Severe-collapse streak (mobile): three consecutive >=100ms drawn frames
      // is a genuine <=10fps collapse, not a hitch — jump straight to the
      // emergency floor instead of waiting for the clamped EMA to saturate.
      // A single healthy frame (<=50ms) resets the streak, and the paused /
      // tab-hidden paths reset lastTime, so refocus stalls cannot trip it.
      if (this.isMobile && rawFrameMs >= 100) this.severeFrameStreak += 1;
      else if (rawFrameMs <= 50) this.severeFrameStreak = 0;
      nextLevel = nextDegradeLevel(
        this.degradeLevel,
        this.frameEmaMs,
        this.framesSinceAdjust,
        governorTargetMs,
        this.isMobile,
      );
      if (this.isMobile && this.severeFrameStreak >= 3) nextLevel = Math.max(nextLevel, 4);
      if (this.isMobile && this.severeFrameStreak >= 6) nextLevel = MAX_DEGRADE_LEVEL;
    }
    // Jorux ult grace: the 1.85s Descent (2048px sequence draw + shake) is a
    // transient spike, not sustained slowness — hold the degrade level and
    // reset the step timer so the governor can't pop resolution/glow off
    // mid-ult.
    const joruxUltActive = this.state.char === 'jorux'
      && (!!this.state.joruxUltSeq || !!this.state.joruxStarfall || this.state.player.attack?.kind === 'ultimate');
    if (joruxUltActive) {
      nextLevel = this.degradeLevel;
      this.framesSinceAdjust = 0;
      this.severeFrameStreak = 0;
    }
    if (nextLevel !== this.degradeLevel) {
      this.degradeLevel = nextLevel;
      this.framesSinceAdjust = 0;
      this.severeFrameStreak = 0;
      this.governorGraceFrames = 60;
      this.refreshEffectiveGraphics();
    } else {
      this.framesSinceAdjust += 1;
    }
    const simStart = performance.now();
    if (!this.state.over) {
      updateGame(this.state, dt, this.input);
      // Play audio for buffered/queued attacks, skills, and ultimates fired inside updateGame().
      const atkNow = this.state.player.attack;
      if (atkNow && atkNow !== this.previousAttackRef) {
        if (atkNow.kind === 'light') {
          this.audio.playBasic(this.state.char, atkNow.combo);
        } else if (atkNow.kind === 'heavy') {
          this.audio.playBasic(this.state.char, 3, true);
        } else if (atkNow.kind === 'ultimate') {
          this.audio.playUltimate(this.state.char);
        } else {
          const skill = atkNow.kind as SkillId;
          this.audio.playSkill(skill);
          const voiceHero = this.state.char === 'yuki' || this.state.char === 'ren' || this.state.char === 'zeko' || this.state.char === 'lumi' || this.state.char === 'theo' || this.state.char === 'vexa' || this.state.char === 'hana' || this.state.char === 'jorux' || this.state.char === 'asta' || this.state.char === 'gwyn' ? this.state.char : null;
          const castVoice = voiceHero ? HERO_CAST_VOICE[voiceHero]?.[skill] : undefined;
          if (castVoice && voiceHero) this.audio.playVoice(castVoice, 0, voiceHero);
        }
      }
      this.previousAttackRef = atkNow;
      const jumpNow = this.state.player.jump;
      if (this.previousJump > 0 && jumpNow <= 0) {
        this.audio.landStomp();
        if (this.entranceDropActive) {
          this.entranceDropActive = false;
          this.state.shake = Math.max(this.state.shake, 5);
        }
      }
      this.previousJump = jumpNow;
      const levelNow = this.state.player.level;
      if (levelNow > this.previousLevel) this.audio.playLevelUp();
      this.previousLevel = levelNow;
      const laneNow = this.state.player.lane;
      if (laneNow !== this.previousLane) {
        this.audio.laneHop(laneNow < this.previousLane ? 'up' : 'down');
        this.previousLane = laneNow;
      }
      if (this.effectiveGraphics.ambientParticles !== 'off') {
        this.syncBackdropParticles(false);
        this.backdropParticles.update(dt);
      }
      this.syncBossAudio();
    }
    if (!this.state.stageCleared) {
      this.stageClearedHudSent = false;
    }
    const drawStart = performance.now();
    this.syncCanvasResolution();
    const vt = this.viewportTransform;
    // Paint full-bleed stage backdrop across the outer tablet/phone margins (no black bars)
    this.syncPixiRendererState();
    if (this.pixiRenderer) {
      const targetRes = this.pixiTargetResolution();
      this.pixiRenderer.setResolution(targetRes);
      this.pixiRenderer.render(this.state, this.effectiveGraphics, 0, this.backdropParticles);
    } else {
      this.context.setTransform(1, 0, 0, 1, 0, 0);
      if (vt.offsetX > 0.5 || vt.offsetY > 0.5) {
        drawBackdropCover(
          this.context,
          this.assets,
          stageFor(this.state.mode, this.state.chapter, this.state.wave),
          this.state.mode,
          vt.width,
          vt.height,
        );
      }
      this.context.setTransform(vt.scale, 0, 0, vt.scale, vt.offsetX, vt.offsetY);
      drawGame(this.context, this.state, this.assets, this.backdropParticles, this.effectiveGraphics, vt.viewWidth);
    }
    const simDurMs = drawStart - simStart;
    const drawDurMs = performance.now() - drawStart;
    this.simMsWindow += simDurMs;
    this.drawMsWindow += drawDurMs;
    this.simEmaMs += (simDurMs - this.simEmaMs) * 0.1;
    this.drawEmaMs += (drawDurMs - this.drawEmaMs) * 0.1;
    if (this.perfEnabled) {
      this.frameDeltaRing.push(rawFrameMs);
      if (this.frameDeltaRing.length > 240) this.frameDeltaRing.shift();
    }
    this.windowFrames += 1;

    if (this.graphics.showFps && this.callbacks.onFps) {
      if (this.fpsWindowStart === 0) this.fpsWindowStart = timestamp;
      this.fpsFrames += 1;
      const elapsed = timestamp - this.fpsWindowStart;
      if (elapsed >= 500) {
        const frames = Math.max(1, this.windowFrames);
        this.callbacks.onFps(Math.round((this.fpsFrames * 1000) / elapsed), {
          simMs: this.simMsWindow / frames,
          drawMs: this.drawMsWindow / frames,
        });
        this.fpsFrames = 0;
        this.simMsWindow = 0;
        this.drawMsWindow = 0;
        this.windowFrames = 0;
        this.fpsWindowStart = timestamp;
      }
    }

    const tookDamage = this.state.player.hp < this.previousHp;
    if (tookDamage) this.audio.hurt();
    // Hero hurt bark (heavily cooldown-gated in AudioManager); never on the
    // killing blow — the death line below owns that moment. Crossing into
    // low HP (≤30%) swaps the bark for the one-shot low-HP line; healing to
    // ≥40% re-arms it (hysteresis so it can't flap around the threshold).
    const tickVoiceHero = this.state.char === 'yuki' || this.state.char === 'ren' || this.state.char === 'zeko' || this.state.char === 'lumi' || this.state.char === 'theo' || this.state.char === 'vexa' || this.state.char === 'hana' || this.state.char === 'jorux' || this.state.char === 'asta' || this.state.char === 'gwyn' ? this.state.char : null;
    if (!this.state.over && tickVoiceHero) {
      const maxHp = this.state.player.maxHp;
      const hpFrac = maxHp > 0 ? this.state.player.hp / maxHp : 1;
      if (hpFrac >= 0.4) this.lowHpArmed = true;
      if (tookDamage && hpFrac <= 0.3 && this.lowHpArmed) {
        this.lowHpArmed = false;
        this.audio.playVoice('lowHp', 0, tickVoiceHero);
      } else if (tookDamage && tickVoiceHero === 'jorux' && (this.state.player.knockTimer ?? 0) > 0 && this.previousKnockT <= 0) {
        // Jorux's knockback bark replaces the hurt grunt on hits that shove
        // him ("Not done yet!"); ordinary hits keep the hurt line.
        this.audio.playVoice('kb', 0, tickVoiceHero);
      } else if (tookDamage) {
        this.audio.playVoice('hurt', 0, tickVoiceHero);
      }
    }
    // Asta's Four-Leaf Grace barks: diff clover mote ids across the frame —
    // a new id is a spawn; a vanished id while HP rose is a pickup heal.
    if (this.state.char === 'asta' && !this.state.over) {
      const motes = this.state.cloverMotes ?? [];
      const curIds = new Set(motes.map((m) => m.id));
      let moteSpawned = false;
      let moteRemoved = false;
      for (const id of curIds) if (!this.prevCloverMoteIds.has(id)) moteSpawned = true;
      for (const id of this.prevCloverMoteIds) if (!curIds.has(id)) moteRemoved = true;
      if (moteSpawned) {
        this.audio.playCloverSpawn();
        this.audio.playVoice('cloverSpawn', 0, 'asta');
      } else if (moteRemoved && this.state.player.hp > this.previousHp) {
        this.audio.playCloverPickup();
        this.audio.playVoice('cloverPickup', 0, 'asta');
      }
      for (const m of motes) {
        if (m.phase === 'magnet' && this.prevCloverMotePhases.get(m.id) !== 'magnet') this.audio.playCloverMagnet();
      }
      this.prevCloverMoteIds = curIds;
      this.prevCloverMotePhases = new Map(motes.map((m) => [m.id, m.phase] as const));
    }
    // Gwyn's Soul Extraction barks + soldier SFX: diff shadow soldier ids,
    // phases, phase times, and hit flags across the frame. A new id is a
    // remnant drop (Awaken bark); the spawn-phase crossing into materialize
    // is the extraction flare; hit-flag flips are clone slashes; a phase
    // flip to 'death' shatters (hp spent) or dissolves (natural expiry);
    // reaching 3 soldiers in the arena is the claim taunt. A fresh Phantom
    // Reap crescent wave is the spectral projectile launch.
    if (this.state.char === 'gwyn' && !this.state.over) {
      const soldiers = this.state.shadowSoldiers ?? [];
      const curSoldierIds = new Set(soldiers.map((s) => s.id));
      let soldierSpawned = false;
      for (const id of curSoldierIds) if (!this.prevShadowSoldierIds.has(id)) soldierSpawned = true;
      if (soldierSpawned) {
        this.audio.playGwynRemnantDrop();
        this.audio.playVoice('awaken', 0, 'gwyn');
      }
      for (const s of soldiers) {
        if (s.phase === 'death' && this.prevShadowSoldierPhases.has(s.id) && this.prevShadowSoldierPhases.get(s.id) !== 'death') {
          if (s.hp <= 0) this.audio.playGwynCloneShatter();
          else this.audio.playGwynCloneDissolve();
          this.audio.playVoice('soldierExpire', 0, 'gwyn');
        }
        if (s.phase === 'spawn') {
          const prevT = this.prevShadowSoldierPhaseTimes.get(s.id);
          if (prevT !== undefined && prevT < 0.21 && s.phaseTime >= 0.21) this.audio.playGwynCloneExtract();
        }
        const prevHits = this.prevShadowSoldierHits.get(s.id);
        if (prevHits) {
          if (s.hit1Done && !prevHits.h1) this.audio.playGwynCloneSlash1();
          if (s.hit2Done && !prevHits.h2) this.audio.playGwynCloneSlash2();
        }
      }
      for (const effect of this.state.effects) {
        if (effect.kind === 'phantomReapWave' && !effect.hostile && !this.seenPhantomReapWaves.has(effect)) {
          this.seenPhantomReapWaves.add(effect);
          this.audio.playGwynProjLaunch();
        }
      }
      const soldierCount = this.state.player.gwynSoldiers ?? 0;
      if (this.state.mode === 'arena' && soldierCount >= 3 && this.prevGwynSoldierCount < 3) {
        this.audio.playGwynShadowClaim();
        this.audio.playVoice('shadowClaim', 0, 'gwyn');
      }
      this.prevGwynSoldierCount = soldierCount;
      this.prevShadowSoldierIds = curSoldierIds;
      this.prevShadowSoldierPhases = new Map(soldiers.map((s) => [s.id, s.phase] as const));
      this.prevShadowSoldierPhaseTimes = new Map(soldiers.map((s) => [s.id, s.phaseTime] as const));
      this.prevShadowSoldierHits = new Map(soldiers.map((s) => [s.id, { h1: s.hit1Done, h2: s.hit2Done }] as const));
    }
    this.previousHp = this.state.player.hp;
    this.previousKnockT = this.state.player.knockTimer ?? 0;
    // Arena duels end via dojoDuelResult, never state.over, so the stage
    // result block below never announces them. Fire the duel equivalents of
    // the victory/defeat callouts on the transition frame (arena only;
    // training dojo bouts stay quiet).
    if (
      this.state.mode === 'arena'
      && this.state.dojoDuelResult
      && this.state.dojoDuelResult !== this.previousDuelResult
    ) {
      this.audio.playAnnouncer(this.state.dojoDuelResult === 'win' ? 'victory' : 'defeat', 0.1);
    }
    this.previousDuelResult = this.state.dojoDuelResult;
    if (this.state.over && !this.resultSent) {
      this.resultSent = true;
      // Event stings fire on every outcome (victory/defeat land even when
      // the hero line doesn't); the hero end-of-run line follows: death by
      // damage (not lantern-escort failure / training respawn) gets the
      // final line, delayed so the killing blow lands first; a won run
      // gets the victory line as results arrive.
      if (this.state.victory) {
        this.audio.playVictorySting();
        this.audio.playAnnouncer('victory', 0.1);
      } else {
        this.audio.playDefeatSting();
        this.audio.playAnnouncer('defeat', 0.1);
      }
      this.callbacks.onResult(resultForState(this.state));
    }
    // Deliver the stage-cleared snapshot on the very frame it happens: the
    // sim pauses itself there, so waiting for the throttled send below could
    // strand the run on a frozen frame with no results screen.
    if (this.state.stageCleared && !this.stageClearedHudSent) {
      this.stageClearedHudSent = true;
      this.audio.playVictorySting();
      this.audio.playAnnouncer('victory', 0.1);
      this.lastHud = timestamp;
      this.callbacks.onHud(hudForState(this.state));
    } else if (timestamp - this.lastHud > 100) {
      this.callbacks.onHud(hudForState(this.state));
      this.lastHud = timestamp;
    }
  }
}

export { finishRun };
