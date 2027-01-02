import { GAME_HEIGHT, GAME_WIDTH, groundY } from '../config';
import type { BossId } from '../types';

/** Per-context gradient cache: these overlays keep constant colours, so a
 *  gradient object only needs to be built once per canvas instead of per frame. */
const gradientCaches = new WeakMap<CanvasRenderingContext2D, Map<string, CanvasGradient>>();

function cachedGradient(
  ctx: CanvasRenderingContext2D,
  key: string,
  make: () => CanvasGradient,
): CanvasGradient {
  let cache = gradientCaches.get(ctx);
  if (!cache) {
    cache = new Map();
    gradientCaches.set(ctx, cache);
  }
  let gradient = cache.get(key);
  if (!gradient) {
    gradient = make();
    cache.set(key, gradient);
  }
  return gradient;
}

export type ParticleKind =
  // Boss 1: Oni Lord (Corrupted Shrine)
  | 'ember'
  | 'ash'
  | 'ofuda'
  | 'crimsonSpark'
  // Boss 2: Asura (Volcanic War Fortress)
  | 'moltenSpark'
  | 'soot'
  | 'floorCinder'
  // Boss 3: Dragon-Oni (Moonlit Dragon-Peak Temple)
  | 'rainBack'
  | 'rainFront'
  | 'mistBand'
  // Boss 4: Demon God (Blood Eclipse Citadel)
  | 'obsidianShard'
  | 'bloodMote'
  | 'staticSpark'
  | 'voidMist'
  // Boss 5: Kitsune (Moonlit Kitsune Shrine)
  | 'soulWisp'
  | 'sakuraPetal'
  // Boss 6: Arachnid (Subterranean Webbed Cavern)
  | 'cavernSpore'
  | 'venomDrop';

type Layer = 'back' | 'front';

type ActiveBossProfile = Exclude<BossId, 'overlord'>;

interface StageParticleProfile {
  backCount: number;
  frontCount: number;
  backSpecs: ReadonlyArray<{ kind: ParticleKind; count: number }>;
  frontSpecs: ReadonlyArray<{ kind: ParticleKind; count: number }>;
}

export interface BackdropParticle {
  active: boolean;
  layer: Layer;
  kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  size2: number;
  alpha: number;
  baseAlpha: number;
  life: number;
  maxLife: number;
  phase: number;
  swayAmp: number;
  swayFreq: number;
  rotation: number;
  vRot: number;
  colorIndex: number;
  /** Floor-splash / pop state for ceiling venom droplets (0 = falling, >0 = popping ring progress). */
  pop: number;
  popY: number;
}

/** Max particle pool size allocated once on construction (zero per-frame GC). */
const MAX_POOL_SIZE = 96;
const MAX_DT = 0.05;
const FLOOR_TOP = groundY(0) + 4;
const FLOOR_BOTTOM = groundY(2) + 18;

const ASURA_COLORS = ['#ff2a00', '#ff6d00', '#fff3b0'] as const;
const ONI_EMBER_COLORS = ['#ef4444', '#f97316', '#fb923c', '#fde047'] as const;
const KITSUNE_WISP_COLORS = ['#bae6fd', '#7dd3fc', '#c084fc', '#a78bfa'] as const;
const SAKURA_COLORS = ['#fda4af', '#fb7185', '#f43f5e', '#fbcfe8'] as const;
const ARACHNID_SPORE_COLORS = ['#e879f9', '#c084fc', '#a855f7', '#f0abfc'] as const;

/** Stage counts strictly stay within ~55–95 total with front layer <= 25%. */
export const BOSS_PARTICLE_PROFILES: Record<ActiveBossProfile, StageParticleProfile> = {
  samurai: {
    backCount: 52,
    frontCount: 16, // 23.5%
    backSpecs: [
      { kind: 'ember', count: 38 },
      { kind: 'ash', count: 14 },
    ],
    frontSpecs: [
      { kind: 'ofuda', count: 6 },
      { kind: 'crimsonSpark', count: 10 },
    ],
  },
  inferno: {
    backCount: 68,
    frontCount: 20, // 22.7%
    backSpecs: [{ kind: 'moltenSpark', count: 68 }],
    frontSpecs: [
      { kind: 'soot', count: 10 },
      { kind: 'floorCinder', count: 10 },
    ],
  },
  dragononi: {
    backCount: 70,
    frontCount: 22, // 23.9%
    backSpecs: [
      { kind: 'rainBack', count: 62 },
      { kind: 'mistBand', count: 8 },
    ],
    frontSpecs: [{ kind: 'rainFront', count: 22 }],
  },
  demongod: {
    backCount: 56,
    frontCount: 16, // 22.2%
    backSpecs: [
      { kind: 'obsidianShard', count: 24 },
      { kind: 'bloodMote', count: 32 },
    ],
    frontSpecs: [
      { kind: 'staticSpark', count: 10 },
      { kind: 'voidMist', count: 6 },
    ],
  },
  kitsune: {
    backCount: 54,
    frontCount: 18, // 25.0%
    backSpecs: [{ kind: 'soulWisp', count: 54 }],
    frontSpecs: [{ kind: 'sakuraPetal', count: 18 }],
  },
  arachnid: {
    backCount: 58,
    frontCount: 18, // 23.7%
    backSpecs: [{ kind: 'cavernSpore', count: 58 }],
    frontSpecs: [{ kind: 'venomDrop', count: 18 }],
  },
  kurokage: {
    // Throne of the Six Seals finale: drifting obsidian shards and gold seal motes over void mist.
    backCount: 60,
    frontCount: 18, // 23.1%
    backSpecs: [
      { kind: 'obsidianShard', count: 30 },
      { kind: 'bloodMote', count: 30 },
    ],
    frontSpecs: [
      { kind: 'voidMist', count: 10 },
      { kind: 'staticSpark', count: 8 },
    ],
  },
};

function createEmptyParticle(): BackdropParticle {
  return {
    active: false,
    layer: 'back',
    kind: 'ember',
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    size: 2,
    size2: 2,
    alpha: 0,
    baseAlpha: 0,
    life: 0,
    maxLife: 1,
    phase: 0,
    swayAmp: 0,
    swayFreq: 0,
    rotation: 0,
    vRot: 0,
    colorIndex: 0,
    pop: 0,
    popY: FLOOR_BOTTOM,
  };
}

function normalizeBossProfile(bossId: BossId): ActiveBossProfile {
  return bossId === 'overlord' ? 'samurai' : bossId;
}

function clampAlpha(value: number, max: number): number {
  if (value <= 0) return 0;
  return value > max ? max : value;
}

/**
 * Lightweight, zero-GC two-layer procedural ambient particle overlay for all
 * 6 boss arenas (960×540 logical Canvas 2D), with automatic Phase 2 escalation.
 */
export class BossBackdropParticles {
  private readonly pool: BackdropParticle[];
  private readonly rng: () => number;
  private currentStage: ActiveBossProfile = 'samurai';
  private bossPhase: 1 | 2 | 3 = 1;
  private backCount = 0;
  private frontCount = 0;
  private elapsed = 0;

  // Periodic environmental flash/pulse state (no allocations)
  private lightningTimer = 3.2;
  private lightningAlpha = 0;
  private lightningFollowup = false;
  private sparkFlashTimer = 1.6;
  private sparkFlashAlpha = 0;

  // Pre-rendered radial glow stamps for Kitsune soul-wisps (zero per-frame gradient allocations)
  private wispStamps: HTMLCanvasElement[] | null = null;

  constructor(rng: () => number = Math.random) {
    this.rng = rng;
    this.pool = Array.from({ length: MAX_POOL_SIZE }, createEmptyParticle);
    this.setStage('samurai');
  }

  get stage(): ActiveBossProfile {
    return this.currentStage;
  }

  get phase(): 1 | 2 | 3 {
    return this.bossPhase;
  }

  get activeBackCount(): number {
    return this.backCount;
  }

  get activeFrontCount(): number {
    return this.frontCount;
  }

  get activeCount(): number {
    return this.backCount + this.frontCount;
  }

  /** Zero-copy read access for the Pixi renderer (pool slots mutate in place;
   *  indices [0, activeBackCount) are the back layer, the rest is front). */
  get poolForRender(): ReadonlyArray<BackdropParticle> {
    return this.pool;
  }

  get lightningIntensity(): number {
    return this.lightningAlpha;
  }

  /** Switch to a boss stage profile, reset to Phase 1, and pre-warm particles across the canvas. */
  setStage(bossId: BossId): void {
    const profileId = normalizeBossProfile(bossId);
    const profile = BOSS_PARTICLE_PROFILES[profileId];
    this.currentStage = profileId;
    this.bossPhase = 1;
    this.elapsed = 0;
    this.lightningTimer = 2.4 + this.rng() * 2.2;
    this.lightningAlpha = 0;
    this.lightningFollowup = false;
    this.sparkFlashTimer = 1.2 + this.rng() * 1.4;
    this.sparkFlashAlpha = 0;

    let idx = 0;
    for (let s = 0; s < profile.backSpecs.length; s += 1) {
      const spec = profile.backSpecs[s];
      for (let i = 0; i < spec.count && idx < MAX_POOL_SIZE; i += 1, idx += 1) {
        this.resetParticle(this.pool[idx], 'back', spec.kind, true);
      }
    }
    this.backCount = idx;

    for (let s = 0; s < profile.frontSpecs.length; s += 1) {
      const spec = profile.frontSpecs[s];
      for (let i = 0; i < spec.count && idx < MAX_POOL_SIZE; i += 1, idx += 1) {
        this.resetParticle(this.pool[idx], 'front', spec.kind, true);
      }
    }
    this.frontCount = idx - this.backCount;

    for (let i = idx; i < MAX_POOL_SIZE; i += 1) {
      this.pool[i].active = false;
    }
  }

  /** Escalate or reset ambient intensity based on boss HP phase. */
  setBossPhase(phase: 1 | 2 | 3): void {
    this.bossPhase = phase;
  }

  /** Frame-rate independent update with clamped dt and zero heap allocations. */
  update(rawDt: number): void {
    const dt = rawDt > 0 ? (rawDt > MAX_DT ? MAX_DT : rawDt) : 0;
    if (dt === 0) return;
    this.elapsed += dt;
    const p2 = this.bossPhase >= 2;

    // Periodic stage-specific flashes
    if (this.currentStage === 'dragononi') {
      if (this.lightningAlpha > 0) {
        this.lightningAlpha = Math.max(0, this.lightningAlpha - dt * (p2 ? 2.6 : 2.1));
      }
      this.lightningTimer -= dt;
      if (this.lightningTimer <= 0) {
        this.lightningAlpha = p2 ? 0.24 + this.rng() * 0.06 : 0.14 + this.rng() * 0.06;
        if (this.lightningFollowup) {
          this.lightningFollowup = false;
          this.lightningTimer = p2 ? 1.1 + this.rng() * 1.4 : 2.6 + this.rng() * 2.4;
        } else if (p2 && this.rng() < 0.65) {
          this.lightningFollowup = true;
          this.lightningTimer = 0.09 + this.rng() * 0.08;
        } else {
          this.lightningTimer = p2 ? 1.3 + this.rng() * 1.5 : 2.8 + this.rng() * 2.6;
        }
      }
    } else if (this.currentStage === 'samurai') {
      if (this.sparkFlashAlpha > 0) {
        this.sparkFlashAlpha = Math.max(0, this.sparkFlashAlpha - dt * 3.4);
      }
      this.sparkFlashTimer -= dt;
      if (this.sparkFlashTimer <= 0) {
        this.sparkFlashAlpha = p2 ? 0.12 + this.rng() * 0.08 : 0.04 + this.rng() * 0.04;
        this.sparkFlashTimer = p2 ? 0.55 + this.rng() * 0.9 : 1.7 + this.rng() * 1.8;
      }
    }

    const total = this.backCount + this.frontCount;
    for (let i = 0; i < total; i += 1) {
      this.stepParticle(this.pool[i], dt, this.bossPhase === 3 ? 2 : (p2 ? 1 : 0));
    }
  }

  /** Layer 2: atmospheric depth particles rendered behind ground shadows and fighters. */
  renderBack(ctx: CanvasRenderingContext2D, density = 1): void {
    if (density <= 0) return;
    const step = density < 0.75 ? 2 : 1;
    ctx.save();

    // Subtle bottom heat haze for Asura (Volcanic Fortress). The gradient colours
    // are constant and only the pulse modulates it, so it is cached once and the
    // whole overlay is scaled by globalAlpha instead of rebuilt per frame.
    if (this.currentStage === 'inferno') {
      const p2 = this.bossPhase >= 2;
      const pulse = 0.08 + Math.sin(this.elapsed * (p2 ? 3.8 : 2.1)) * 0.025 + (p2 ? 0.04 : 0);
      const haze = cachedGradient(ctx, 'inferno-haze', () => {
        const gradient = ctx.createLinearGradient(0, GAME_HEIGHT - 170, 0, GAME_HEIGHT);
        gradient.addColorStop(0, 'rgba(255, 70, 0, 0)');
        gradient.addColorStop(0.65, 'rgba(255, 90, 0, 0.55)');
        gradient.addColorStop(1, 'rgba(255, 130, 30, 1)');
        return gradient;
      });
      ctx.save();
      ctx.globalAlpha = Math.max(0, pulse);
      ctx.fillStyle = haze;
      ctx.fillRect(0, GAME_HEIGHT - 170, GAME_WIDTH, 170);
      ctx.restore();
    }

    // Subtle pulsing crimson eclipse atmosphere tint in Demon God Phase 2
    if (this.currentStage === 'demongod' && this.bossPhase >= 2) {
      const pulse = 0.08 + (Math.sin(this.elapsed * 2.4) * 0.5 + 0.5) * 0.07;
      const grad = ctx.createRadialGradient(
        GAME_WIDTH * 0.5,
        GAME_HEIGHT * 0.36,
        60,
        GAME_WIDTH * 0.5,
        GAME_HEIGHT * 0.44,
        600,
      );
      grad.addColorStop(0, `rgba(225, 29, 72, ${(pulse * 0.55).toFixed(3)})`);
      grad.addColorStop(0.65, `rgba(159, 18, 57, ${(pulse * 0.8).toFixed(3)})`);
      grad.addColorStop(1, `rgba(40, 4, 18, ${(pulse * 1.15).toFixed(3)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    }

    // Kurokage Phase 3: the Throne of the Six Seals fills with a deep abyssal
    // crimson-gold glow as the sovereign's final seal fully activates.
    if (this.currentStage === 'kurokage' && this.bossPhase === 3) {
      const pulse = 0.10 + (Math.sin(this.elapsed * 3.2) * 0.5 + 0.5) * 0.09;
      const grad = ctx.createRadialGradient(
        GAME_WIDTH * 0.5,
        GAME_HEIGHT * 0.42,
        80,
        GAME_WIDTH * 0.5,
        GAME_HEIGHT * 0.5,
        700,
      );
      grad.addColorStop(0, `rgba(251, 191, 36, ${(pulse * 0.35).toFixed(3)})`);
      grad.addColorStop(0.45, `rgba(220, 38, 38, ${(pulse * 0.5).toFixed(3)})`);
      grad.addColorStop(1, `rgba(40, 4, 18, ${(pulse * 0.8).toFixed(3)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    }

    // Subtle crimson spark flash behind Oni Lord in Phase 2
    if (this.currentStage === 'samurai' && this.sparkFlashAlpha > 0.005) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(239, 68, 68, ${this.sparkFlashAlpha.toFixed(3)})`;
      ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
      ctx.restore();
    }

    // Pass 1: normal-blended back particles (ash, rain, mist, obsidian cores)
    for (let i = 0; i < this.backCount; i += step) {
      const p = this.pool[i];
      if (!p.active || p.alpha <= 0.01) continue;
      if (p.kind === 'ash' || p.kind === 'rainBack' || p.kind === 'mistBand' || p.kind === 'obsidianShard') {
        this.drawParticle(ctx, p);
      }
    }

    // Pass 2: additive-blended glowing back particles (embers, sparks, motes, wisps, spores)
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < this.backCount; i += step) {
      const p = this.pool[i];
      if (!p.active || p.alpha <= 0.01) continue;
      if (
        p.kind === 'ember' ||
        p.kind === 'moltenSpark' ||
        p.kind === 'bloodMote' ||
        p.kind === 'soulWisp' ||
        p.kind === 'cavernSpore'
      ) {
        this.drawParticle(ctx, p);
      }
    }
    ctx.restore();

    ctx.restore();
  }

  /** Layer 4: sparse low-opacity foreground parallax keeping telegraphs 100% readable. */
  renderFront(ctx: CanvasRenderingContext2D, density = 1): void {
    if (density <= 0) return;
    const step = density < 0.75 ? 2 : 1;
    ctx.save();

    // Brief top-sky violet lightning flash for Dragon-Oni
    if (this.currentStage === 'dragononi' && this.lightningAlpha > 0.005) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const a = clampAlpha(this.lightningAlpha, 0.3);
      const flash = ctx.createLinearGradient(0, 0, 0, GAME_HEIGHT * 0.58);
      flash.addColorStop(0, `rgba(192, 132, 252, ${a.toFixed(3)})`);
      flash.addColorStop(0.55, `rgba(167, 139, 250, ${(a * 0.35).toFixed(3)})`);
      flash.addColorStop(1, 'rgba(192, 132, 252, 0)');
      ctx.fillStyle = flash;
      ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT * 0.58);
      ctx.restore();
    }

    const start = this.backCount;
    const end = this.backCount + this.frontCount;

    // Pass 1: normal-blended foreground parallax (ofuda, soot, rain, void mist, petals, venom drops)
    for (let i = start; i < end; i += step) {
      const p = this.pool[i];
      if (!p.active || p.alpha <= 0.01) continue;
      if (
        p.kind === 'ofuda' ||
        p.kind === 'soot' ||
        p.kind === 'rainFront' ||
        p.kind === 'voidMist' ||
        p.kind === 'sakuraPetal' ||
        p.kind === 'venomDrop'
      ) {
        this.drawParticle(ctx, p);
      }
    }

    // Pass 2: additive foreground sparks/cinders
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = start; i < end; i += step) {
      const p = this.pool[i];
      if (!p.active || p.alpha <= 0.01) continue;
      if (p.kind === 'crimsonSpark' || p.kind === 'floorCinder' || p.kind === 'staticSpark') {
        this.drawParticle(ctx, p);
      }
    }
    ctx.restore();

    ctx.restore();
  }

  private resetParticle(p: BackdropParticle, layer: Layer, kind: ParticleKind, prewarm: boolean): void {
    const r = this.rng;
    p.active = true;
    p.layer = layer;
    p.kind = kind;
    p.phase = r() * Math.PI * 2;
    p.pop = 0;
    p.popY = FLOOR_TOP + r() * (FLOOR_BOTTOM - FLOOR_TOP);

    switch (kind) {
      case 'ember':
        p.x = r() * GAME_WIDTH;
        p.y = prewarm ? r() * GAME_HEIGHT : GAME_HEIGHT + 8 + r() * 40;
        p.vx = (r() - 0.5) * 18;
        p.vy = -(28 + r() * 44);
        p.size = 1.6 + r() * 2.8;
        p.size2 = p.size;
        p.baseAlpha = 0.42 + r() * 0.42;
        p.maxLife = 4.5 + r() * 4;
        p.life = prewarm ? r() * p.maxLife : p.maxLife;
        p.swayAmp = 14 + r() * 22;
        p.swayFreq = 1.4 + r() * 1.8;
        p.rotation = 0;
        p.vRot = 0;
        p.colorIndex = Math.floor(r() * ONI_EMBER_COLORS.length);
        break;
      case 'ash':
        p.x = r() * GAME_WIDTH;
        p.y = prewarm ? r() * GAME_HEIGHT : -12 - r() * 30;
        p.vx = -10 - r() * 14;
        p.vy = 10 + r() * 14;
        p.size = 2 + r() * 3;
        p.size2 = p.size * 0.55;
        p.baseAlpha = 0.25 + r() * 0.2;
        p.maxLife = 9 + r() * 6;
        p.life = prewarm ? r() * p.maxLife : p.maxLife;
        p.swayAmp = 18 + r() * 16;
        p.swayFreq = 0.8 + r() * 0.9;
        p.rotation = r() * Math.PI * 2;
        p.vRot = (r() - 0.5) * 1.6;
        p.colorIndex = 0;
        break;
      case 'ofuda':
        p.x = prewarm ? r() * GAME_WIDTH : GAME_WIDTH + 24 + r() * 80;
        p.y = prewarm ? r() * (GAME_HEIGHT * 0.85) : r() * (GAME_HEIGHT * 0.55) - 20;
        p.vx = -24 - r() * 26;
        p.vy = 12 + r() * 16;
        p.size = 8 + r() * 4;
        p.size2 = p.size * 2.1;
        p.baseAlpha = 0.42 + r() * 0.26;
        p.maxLife = 12 + r() * 6;
        p.life = prewarm ? r() * p.maxLife : p.maxLife;
        p.swayAmp = 18 + r() * 20;
        p.swayFreq = 1.2 + r() * 1.1;
        p.rotation = r() * Math.PI * 2;
        p.vRot = (r() < 0.5 ? -1 : 1) * (0.9 + r() * 1.4);
        p.colorIndex = 0;
        break;
      case 'crimsonSpark':
        p.x = r() * GAME_WIDTH;
        p.y = prewarm ? r() * GAME_HEIGHT : GAME_HEIGHT + 6 + r() * 24;
        p.vx = (r() - 0.5) * 28;
        p.vy = -(56 + r() * 72);
        p.size = 1.4 + r() * 1.8;
        p.size2 = 6 + r() * 8;
        p.baseAlpha = 0.45 + r() * 0.28;
        p.maxLife = 1.8 + r() * 2.2;
        p.life = prewarm ? r() * p.maxLife : p.maxLife;
        p.swayAmp = 10 + r() * 14;
        p.swayFreq = 2.8 + r() * 2;
        p.rotation = 0;
        p.vRot = 0;
        p.colorIndex = Math.floor(r() * 2);
        break;
      case 'moltenSpark':
        p.x = r() * GAME_WIDTH;
        p.y = prewarm ? r() * GAME_HEIGHT : GAME_HEIGHT + 4 + r() * 32;
        p.vx = (r() - 0.5) * 26;
        p.vy = -(48 + r() * 78);
        p.size = 1.2 + r() * 2.4;
        p.size2 = p.size * 2.8;
        p.baseAlpha = 0.45 + r() * 0.42;
        p.maxLife = 2.8 + r() * 3.2;
        p.life = prewarm ? r() * p.maxLife : p.maxLife;
        p.swayAmp = 16 + r() * 24;
        p.swayFreq = 1.8 + r() * 1.8;
        p.rotation = 0;
        p.vRot = 0;
        p.colorIndex = r() < 0.42 ? 0 : r() < 0.8 ? 1 : 2;
        break;
      case 'soot':
        p.x = r() * GAME_WIDTH;
        p.y = prewarm ? r() * GAME_HEIGHT : -12;
        p.vx = -12 - r() * 20;
        p.vy = 14 + r() * 18;
        p.size = 2.5 + r() * 3.6;
        p.size2 = p.size * 0.6;
        p.baseAlpha = 0.28 + r() * 0.22;
        p.maxLife = 8 + r() * 5;
        p.life = prewarm ? r() * p.maxLife : p.maxLife;
        p.swayAmp = 18 + r() * 18;
        p.swayFreq = 1.0 + r() * 1.0;
        p.rotation = r() * Math.PI * 2;
        p.vRot = (r() - 0.5) * 2.1;
        p.colorIndex = 0;
        break;
      case 'floorCinder':
        p.x = prewarm ? r() * GAME_WIDTH : GAME_WIDTH + 12 + r() * 60;
        p.y = FLOOR_TOP - 28 + r() * (FLOOR_BOTTOM - FLOOR_TOP + 44);
        p.vx = -(95 + r() * 115);
        p.vy = -(8 + r() * 18);
        p.size = 1.6 + r() * 1.8;
        p.size2 = 8 + r() * 10;
        p.baseAlpha = 0.46 + r() * 0.26;
        p.maxLife = 2.5 + r() * 2.2;
        p.life = prewarm ? r() * p.maxLife : p.maxLife;
        p.swayAmp = 8 + r() * 10;
        p.swayFreq = 3.2 + r() * 1.8;
        p.rotation = 0;
        p.vRot = 0;
        p.colorIndex = r() < 0.5 ? 1 : 2;
        break;
      case 'rainBack':
        p.x = r() * (GAME_WIDTH + 180) - 40;
        p.y = prewarm ? r() * GAME_HEIGHT : -35 - r() * 60;
        p.vx = -(95 + r() * 35);
        p.vy = 370 + r() * 110;
        p.size = 1;
        p.size2 = 16 + r() * 12;
        p.baseAlpha = 0.16 + r() * 0.16;
        p.maxLife = 3;
        p.life = prewarm ? r() * p.maxLife : p.maxLife;
        p.swayAmp = 0;
        p.swayFreq = 0;
        p.rotation = 0;
        p.vRot = 0;
        p.colorIndex = 0;
        break;
      case 'rainFront':
        p.x = r() * (GAME_WIDTH + 220) - 40;
        p.y = prewarm ? r() * GAME_HEIGHT : -45 - r() * 60;
        p.vx = -(145 + r() * 45);
        p.vy = 540 + r() * 140;
        p.size = 1.3;
        p.size2 = 24 + r() * 16;
        p.baseAlpha = 0.22 + r() * 0.18; // <= 0.40
        p.maxLife = 2;
        p.life = prewarm ? r() * p.maxLife : p.maxLife;
        p.swayAmp = 0;
        p.swayFreq = 0;
        p.rotation = 0;
        p.vRot = 0;
        p.colorIndex = 0;
        break;
      case 'mistBand':
        p.x = prewarm ? r() * GAME_WIDTH : GAME_WIDTH + 160;
        p.y = 190 + r() * 290;
        p.vx = -(14 + r() * 18);
        p.vy = 0;
        p.size = 110 + r() * 90;
        p.size2 = 24 + r() * 18;
        p.baseAlpha = 0.05 + r() * 0.05;
        p.maxLife = 20;
        p.life = 20;
        p.swayAmp = 6;
        p.swayFreq = 0.5 + r() * 0.4;
        p.rotation = 0;
        p.vRot = 0;
        p.colorIndex = 0;
        break;
      case 'obsidianShard':
        p.x = r() * GAME_WIDTH;
        p.y = prewarm ? r() * GAME_HEIGHT : GAME_HEIGHT + 16 + r() * 40;
        p.vx = (r() - 0.5) * 10;
        p.vy = -(16 + r() * 24);
        p.size = 4.5 + r() * 6;
        p.size2 = p.size * 1.8;
        p.baseAlpha = 0.42 + r() * 0.3;
        p.maxLife = 10 + r() * 6;
        p.life = prewarm ? r() * p.maxLife : p.maxLife;
        p.swayAmp = 10 + r() * 14;
        p.swayFreq = 0.7 + r() * 0.8;
        p.rotation = r() * Math.PI * 2;
        p.vRot = (r() - 0.5) * 1.1;
        p.colorIndex = 0;
        break;
      case 'bloodMote':
        p.x = r() * GAME_WIDTH;
        p.y = prewarm ? r() * GAME_HEIGHT : GAME_HEIGHT + 8 + r() * 30;
        p.vx = (r() - 0.5) * 14;
        p.vy = -(18 + r() * 26);
        p.size = 1.6 + r() * 2.8;
        p.size2 = p.size;
        p.baseAlpha = 0.4 + r() * 0.38;
        p.maxLife = 5 + r() * 4;
        p.life = prewarm ? r() * p.maxLife : p.maxLife;
        p.swayAmp = 12 + r() * 18;
        p.swayFreq = 1.2 + r() * 1.4;
        p.rotation = 0;
        p.vRot = 0;
        p.colorIndex = 0;
        break;
      case 'staticSpark':
        p.x = r() * GAME_WIDTH;
        p.y = prewarm ? r() * GAME_HEIGHT : GAME_HEIGHT * 0.15 + r() * (GAME_HEIGHT * 0.8);
        p.vx = (r() - 0.5) * 28;
        p.vy = -(22 + r() * 34);
        p.size = 2 + r() * 3;
        p.size2 = 7 + r() * 6;
        p.baseAlpha = 0.42 + r() * 0.28;
        p.maxLife = 0.35 + r() * 0.55;
        p.life = prewarm ? r() * p.maxLife : p.maxLife;
        p.swayAmp = 0;
        p.swayFreq = 0;
        p.rotation = r() * Math.PI;
        p.vRot = 0;
        p.colorIndex = 0;
        break;
      case 'voidMist':
        p.x = prewarm ? r() * GAME_WIDTH : GAME_WIDTH + 140;
        p.y = FLOOR_TOP - 16 + r() * 76;
        p.vx = -(18 + r() * 20);
        p.vy = 0;
        p.size = 105 + r() * 80;
        p.size2 = 24 + r() * 18;
        p.baseAlpha = 0.12 + r() * 0.1; // <= 0.22
        p.maxLife = 18;
        p.life = 18;
        p.swayAmp = 5;
        p.swayFreq = 0.6 + r() * 0.4;
        p.rotation = 0;
        p.vRot = 0;
        p.colorIndex = 0;
        break;
      case 'soulWisp':
        p.x = r() * GAME_WIDTH;
        p.y = prewarm ? r() * (GAME_HEIGHT * 0.92) : 60 + r() * (GAME_HEIGHT - 80);
        p.vx = (r() - 0.5) * 18;
        p.vy = -(6 + r() * 14);
        p.size = 4.5 + r() * 5.5;
        p.size2 = p.size * 2.2;
        p.baseAlpha = 0.34 + r() * 0.34;
        p.maxLife = 5.5 + r() * 5;
        p.life = prewarm ? r() * p.maxLife : p.maxLife;
        p.swayAmp = 18 + r() * 24;
        p.swayFreq = 0.9 + r() * 1.1;
        p.rotation = 0;
        p.vRot = 0;
        p.colorIndex = Math.floor(r() * KITSUNE_WISP_COLORS.length);
        break;
      case 'sakuraPetal':
        p.x = prewarm ? r() * GAME_WIDTH : GAME_WIDTH + 18 + r() * 80;
        p.y = prewarm ? r() * GAME_HEIGHT : r() * (GAME_HEIGHT * 0.7) - 20;
        p.vx = -(32 + r() * 34);
        p.vy = 18 + r() * 20;
        p.size = 4.2 + r() * 3.4;
        p.size2 = p.size * 0.56;
        p.baseAlpha = 0.48 + r() * 0.24; // <= 0.72
        p.maxLife = 10 + r() * 5;
        p.life = prewarm ? r() * p.maxLife : p.maxLife;
        p.swayAmp = 22 + r() * 24;
        p.swayFreq = 1.6 + r() * 1.4;
        p.rotation = r() * Math.PI * 2;
        p.vRot = (r() < 0.5 ? -1 : 1) * (1.2 + r() * 2.2);
        p.colorIndex = Math.floor(r() * SAKURA_COLORS.length);
        break;
      case 'cavernSpore':
        p.x = r() * GAME_WIDTH;
        p.y = prewarm ? r() * GAME_HEIGHT : GAME_HEIGHT * 0.3 + r() * (GAME_HEIGHT * 0.72);
        p.vx = (r() - 0.5) * 16;
        p.vy = -(4 + r() * 12);
        p.size = 2.2 + r() * 3.6;
        p.size2 = p.size * 2.1;
        p.baseAlpha = 0.32 + r() * 0.34;
        p.maxLife = 6 + r() * 5;
        p.life = prewarm ? r() * p.maxLife : p.maxLife;
        p.swayAmp = 14 + r() * 20;
        p.swayFreq = 0.8 + r() * 1.1;
        p.rotation = 0;
        p.vRot = 0;
        p.colorIndex = Math.floor(r() * ARACHNID_SPORE_COLORS.length);
        break;
      case 'venomDrop':
        p.x = 30 + r() * (GAME_WIDTH - 60);
        p.y = prewarm ? r() * p.popY : -10 - r() * 120;
        p.vx = (r() - 0.5) * 6;
        p.vy = 150 + r() * 115;
        p.size = 2 + r() * 1.6;
        p.size2 = 7 + r() * 6;
        p.baseAlpha = 0.48 + r() * 0.24; // <= 0.72
        p.maxLife = 4;
        p.life = prewarm ? r() * p.maxLife : p.maxLife;
        p.swayAmp = 0;
        p.swayFreq = 0;
        p.rotation = 0;
        p.vRot = 0;
        p.colorIndex = 0;
        break;
    }

    p.alpha = p.baseAlpha;
  }

  private stepParticle(p: BackdropParticle, dt: number, level: number): void {
    const p2 = level >= 1;
    p.phase += p.swayFreq * dt;

    switch (p.kind) {
      case 'ember': {
        const speedMul = p2 ? 1.7 : 1;
        p.life -= dt;
        p.x += (p.vx + Math.sin(p.phase) * p.swayAmp) * dt;
        p.y += p.vy * speedMul * dt;
        const fade = Math.min(1, p.life / 0.8, (p.maxLife - p.life) / 0.35);
        p.alpha = clampAlpha(p.baseAlpha * (p2 ? 1.2 : 1) * fade, 0.92);
        if (p.life <= 0 || p.y < -14) this.resetParticle(p, p.layer, p.kind, false);
        break;
      }
      case 'ash':
      case 'soot':
      case 'ofuda': {
        p.life -= dt;
        p.x += (p.vx + Math.sin(p.phase) * p.swayAmp) * dt;
        p.y += p.vy * (p2 ? 1.25 : 1) * dt;
        p.rotation += p.vRot * dt;
        const fade = Math.min(1, p.life / 1.0, (p.maxLife - p.life) / 0.4);
        p.alpha = clampAlpha(p.baseAlpha * fade, p.kind === 'ofuda' ? 0.72 : 0.5);
        if (p.life <= 0 || p.y > GAME_HEIGHT + 24 || p.x < -36) {
          this.resetParticle(p, p.layer, p.kind, false);
        }
        break;
      }
      case 'crimsonSpark': {
        const speedMul = p2 ? 1.55 : 1;
        p.life -= dt;
        p.x += (p.vx + Math.sin(p.phase) * p.swayAmp) * dt;
        p.y += p.vy * speedMul * dt;
        const fade = Math.min(1, p.life / 0.45);
        p.alpha = clampAlpha(p.baseAlpha * (p2 ? 1.35 : 0.85) * fade, 0.75);
        if (p.life <= 0 || p.y < -20) this.resetParticle(p, p.layer, p.kind, false);
        break;
      }
      case 'moltenSpark': {
        p.life -= dt;
        // Phase 2 adds a lively swirling updraft sine-wave curl
        const curlMul = p2 ? 2.2 : 1;
        const speedMul = p2 ? 1.32 : 1;
        const freqMul = p2 ? 1.65 : 1;
        p.x += (p.vx + Math.sin(p.phase * freqMul) * p.swayAmp * curlMul) * dt;
        p.y += p.vy * speedMul * dt;
        const fade = Math.min(1, p.life / 0.65, (p.maxLife - p.life) / 0.25);
        p.alpha = clampAlpha(p.baseAlpha * (p2 ? 1.18 : 1) * fade, 0.95);
        if (p.life <= 0 || p.y < -18) {
          this.resetParticle(p, p.layer, p.kind, false);
        } else if (p.x < -12) {
          p.x += GAME_WIDTH + 24;
        } else if (p.x > GAME_WIDTH + 12) {
          p.x -= GAME_WIDTH + 24;
        }
        break;
      }
      case 'floorCinder': {
        const speedMul = p2 ? 1.45 : 1;
        p.life -= dt;
        p.x += p.vx * speedMul * dt;
        p.y += (p.vy + Math.sin(p.phase) * p.swayAmp) * dt;
        p.alpha = clampAlpha(p.baseAlpha * (p2 ? 1.2 : 1) * Math.min(1, p.life / 0.4), 0.74);
        if (p.life <= 0 || p.x < -28) this.resetParticle(p, p.layer, p.kind, false);
        break;
      }
      case 'rainBack':
      case 'rainFront': {
        const speedMul = p2 ? 1.45 : 1;
        const slantMul = p2 ? 1.3 : 1;
        p.x += p.vx * slantMul * dt;
        p.y += p.vy * speedMul * dt;
        p.alpha = clampAlpha(p.baseAlpha * (p2 ? 1.18 : 1), p.kind === 'rainFront' ? 0.44 : 0.36);
        if (p.y > GAME_HEIGHT + 40 || p.x < -60) {
          this.resetParticle(p, p.layer, p.kind, false);
        }
        break;
      }
      case 'mistBand':
      case 'voidMist': {
        p.x += p.vx * (p2 ? 1.35 : 1) * dt;
        p.y += Math.sin(p.phase) * p.swayAmp * dt;
        p.alpha = clampAlpha(p.baseAlpha * (p2 ? 1.2 : 1), p.kind === 'voidMist' ? 0.26 : 0.14);
        if (p.x < -p.size * 1.4) {
          p.x = GAME_WIDTH + p.size * 1.3;
        }
        break;
      }
      case 'obsidianShard':
      case 'bloodMote': {
        const pull = p2 ? 1.75 : 1;
        p.life -= dt;
        p.x += (p.vx + Math.sin(p.phase) * p.swayAmp) * dt;
        p.y += p.vy * pull * dt;
        p.rotation += p.vRot * (p2 ? 1.35 : 1) * dt;
        const fade = Math.min(1, p.life / 1.1, (p.maxLife - p.life) / 0.4);
        p.alpha = clampAlpha(p.baseAlpha * (p2 ? 1.15 : 1) * fade, 0.88);
        if (p.life <= 0 || p.y < -28) this.resetParticle(p, p.layer, p.kind, false);
        break;
      }
      case 'staticSpark': {
        p.life -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * (p2 ? 1.6 : 1) * dt;
        const fade = Math.max(0, p.life / p.maxLife);
        p.alpha = clampAlpha(p.baseAlpha * (p2 ? 1.28 : 1) * fade, 0.74);
        if (p.life <= 0) this.resetParticle(p, p.layer, p.kind, false);
        break;
      }
      case 'soulWisp': {
        p.life -= dt;
        const driftX = p2 ? -22 : 0;
        p.x += (p.vx + driftX + Math.sin(p.phase) * p.swayAmp) * dt;
        p.y += (p.vy + Math.cos(p.phase * 0.8) * 8) * dt;
        const pulse = 0.75 + Math.sin(p.phase * 2.2) * 0.25;
        const fade = Math.min(1, p.life / 1.0, (p.maxLife - p.life) / 0.6);
        p.alpha = clampAlpha(p.baseAlpha * (p2 ? 1.35 : 1) * pulse * fade, 0.92);
        if (p.life <= 0 || p.y < -24 || p.x < -28 || p.x > GAME_WIDTH + 28) {
          this.resetParticle(p, p.layer, p.kind, false);
        }
        break;
      }
      case 'sakuraPetal': {
        p.life -= dt;
        const gust = p2 ? 2.2 : 1;
        p.x += (p.vx * gust + Math.sin(p.phase) * p.swayAmp * (p2 ? 1.45 : 1)) * dt;
        p.y += (p.vy + Math.cos(p.phase * 1.1) * 10) * dt;
        p.rotation += p.vRot * (p2 ? 1.6 : 1) * dt;
        const fade = Math.min(1, p.life / 0.9, (p.maxLife - p.life) / 0.35);
        p.alpha = clampAlpha(p.baseAlpha * fade, 0.74);
        if (p.life <= 0 || p.y > GAME_HEIGHT + 24 || p.x < -28) {
          this.resetParticle(p, p.layer, p.kind, false);
        }
        break;
      }
      case 'cavernSpore': {
        p.life -= dt;
        p.x += (p.vx + Math.sin(p.phase) * p.swayAmp) * dt;
        // Phase 2 pulls spores lower & thicker along the cavern floor
        const yTarget = p2 ? FLOOR_TOP + 12 : GAME_HEIGHT * 0.5;
        const bias = p2 ? (yTarget - p.y) * 0.14 : 0;
        p.y += (p.vy + bias) * dt;
        const pulse = 0.72 + Math.sin(p.phase * 1.9) * 0.28;
        const fade = Math.min(1, p.life / 1.0, (p.maxLife - p.life) / 0.5);
        p.alpha = clampAlpha(p.baseAlpha * (p2 ? 1.32 : 1) * pulse * fade, 0.88);
        if (p.life <= 0 || p.y < -18 || p.x < -18 || p.x > GAME_WIDTH + 18) {
          this.resetParticle(p, p.layer, p.kind, false);
        }
        break;
      }
      case 'venomDrop': {
        if (p.pop > 0) {
          p.pop += dt * 3.8;
          p.alpha = clampAlpha(p.baseAlpha * (1 - p.pop), 0.65);
          if (p.pop >= 1) this.resetParticle(p, p.layer, p.kind, false);
        } else {
          const speedMul = p2 ? 1.65 : 1;
          p.x += p.vx * dt;
          p.y += p.vy * speedMul * dt;
          p.alpha = clampAlpha(p.baseAlpha, 0.72);
          if (p.y >= p.popY) {
            p.y = p.popY;
            p.pop = 0.01;
          }
        }
        break;
      }
    }
  }

  private drawParticle(ctx: CanvasRenderingContext2D, p: BackdropParticle): void {
    ctx.globalAlpha = p.alpha;
    const p2 = this.bossPhase >= 2;

    switch (p.kind) {
      case 'ember':
        ctx.fillStyle = p2 && p.colorIndex === 0 ? '#fde047' : ONI_EMBER_COLORS[p.colorIndex];
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'ash':
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = '#27272a';
        ctx.fillRect(-p.size, -p.size2, p.size * 2, p.size2 * 2);
        ctx.restore();
        break;
      case 'ofuda':
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        // Tumbling burnt paper talisman (ofuda)
        ctx.fillStyle = '#f5e1bd';
        ctx.fillRect(-p.size * 0.5, -p.size2 * 0.5, p.size, p.size2);
        ctx.strokeStyle = '#7c2d12';
        ctx.lineWidth = 0.9;
        ctx.strokeRect(-p.size * 0.5, -p.size2 * 0.5, p.size, p.size2);
        ctx.fillStyle = '#b91c1c';
        ctx.fillRect(-1.1, -p.size2 * 0.28, 2.2, p.size2 * 0.56);
        ctx.restore();
        break;
      case 'crimsonSpark':
        ctx.strokeStyle = p.colorIndex === 0 ? '#ff4d6d' : '#fca5a5';
        ctx.lineWidth = p.size;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.04, p.y + p.size2);
        ctx.stroke();
        break;
      case 'moltenSpark': {
        const color = p2 && p.colorIndex === 1 ? ASURA_COLORS[2] : ASURA_COLORS[p.colorIndex];
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = color;
        ctx.lineWidth = p.size * 0.7;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - Math.sin(p.phase) * 3, p.y + p.size2);
        ctx.stroke();
        break;
      }
      case 'soot':
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = '#18181b';
        ctx.fillRect(-p.size, -p.size2, p.size * 2, p.size2 * 2);
        ctx.restore();
        break;
      case 'floorCinder':
        ctx.strokeStyle = ASURA_COLORS[p.colorIndex];
        ctx.lineWidth = p.size;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + p.size2, p.y + 1.5);
        ctx.stroke();
        break;
      case 'rainBack':
      case 'rainFront': {
        const slant = (p2 ? 1.3 : 1) * (p.kind === 'rainFront' ? 0.27 : 0.25);
        ctx.strokeStyle = p.kind === 'rainFront' ? '#ddd6fe' : '#cbd5e1';
        ctx.lineWidth = p.size;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + p.size2 * slant, p.y - p.size2);
        ctx.stroke();
        break;
      }
      case 'mistBand':
        ctx.fillStyle = '#e0e7ff';
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.size, p.size2, 0, 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'obsidianShard':
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.beginPath();
        ctx.moveTo(0, -p.size2 * 0.55);
        ctx.lineTo(p.size * 0.65, 0);
        ctx.lineTo(0, p.size2 * 0.55);
        ctx.lineTo(-p.size * 0.65, 0);
        ctx.closePath();
        ctx.fillStyle = this.bossPhase === 3 ? '#18181b' : '#09090b';
        ctx.fill();
        ctx.strokeStyle = p2 ? (this.bossPhase === 3 ? '#f9a8d4' : '#fb7185') : '#e11d48';
        ctx.lineWidth = this.bossPhase === 3 ? 1.4 : 1.15;
        ctx.stroke();
        ctx.restore();
        break;
      case 'bloodMote':
        ctx.fillStyle = this.bossPhase === 3 ? '#fda4af' : (p2 ? '#fb7185' : '#e11d48');
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'staticSpark':
        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(p.x - p.size2 * 0.5, p.y + p.size * 0.3);
        ctx.lineTo(p.x, p.y - p.size * 0.4);
        ctx.lineTo(p.x + p.size2 * 0.5, p.y + p.size * 0.1);
        ctx.stroke();
        break;
      case 'voidMist':
        ctx.fillStyle = '#4c0519';
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.size, p.size2, 0, 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'soulWisp': {
        const radius = p.size * (p2 ? 1.25 : 1);
        const drawSize = radius * 4.4;
        const stamp = this.getWispStamp(p.colorIndex);
        if (stamp) {
          ctx.drawImage(stamp, p.x - drawSize * 0.5, p.y - drawSize * 0.5, drawSize, drawSize);
        } else {
          // Headless / test fallback with zero gradient allocation
          const outerColor = KITSUNE_WISP_COLORS[p.colorIndex];
          ctx.globalAlpha = p.alpha * 0.3;
          ctx.fillStyle = outerColor;
          ctx.beginPath();
          ctx.arc(p.x, p.y, radius * 2.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = '#f0f9ff';
          ctx.beginPath();
          ctx.arc(p.x, p.y, radius * 0.65, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'sakuraPetal':
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        // Subtle foreshortening for natural tumbling petal silhouette
        ctx.scale(1, 0.55 + Math.abs(Math.sin(p.phase * 1.4)) * 0.45);
        ctx.fillStyle = SAKURA_COLORS[p.colorIndex];
        ctx.beginPath();
        ctx.moveTo(-p.size, 0);
        ctx.quadraticCurveTo(0, -p.size2 * 1.6, p.size, 0);
        ctx.quadraticCurveTo(0, p.size2 * 1.6, -p.size, 0);
        ctx.fill();
        ctx.restore();
        break;
      case 'cavernSpore': {
        const color = ARACHNID_SPORE_COLORS[p.colorIndex];
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 1.85, 0, Math.PI * 2);
        ctx.globalAlpha = p.alpha * 0.28;
        ctx.fill();
        ctx.globalAlpha = p.alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.72, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'venomDrop':
        if (p.pop > 0) {
          // Tiny expanding droplet splash ring on the cavern floor
          const rx = 3 + p.pop * 11;
          const ry = 1.4 + p.pop * 3.4;
          ctx.strokeStyle = '#e879f9';
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.ellipse(p.x, p.popY, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.fillStyle = '#e879f9';
          ctx.beginPath();
          ctx.moveTo(p.x, p.y - p.size2);
          ctx.quadraticCurveTo(p.x + p.size * 1.2, p.y, p.x, p.y + p.size);
          ctx.quadraticCurveTo(p.x - p.size * 1.2, p.y, p.x, p.y - p.size2);
          ctx.fill();
        }
        break;
    }
  }

  private getWispStamp(colorIndex: number): HTMLCanvasElement | null {
    if (typeof document === 'undefined') return null;
    if (!this.wispStamps) {
      this.wispStamps = KITSUNE_WISP_COLORS.map((color) => {
        const size = 64;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const gctx = canvas.getContext('2d');
        if (gctx) {
          const half = size * 0.5;
          const grad = gctx.createRadialGradient(half, half, 1, half, half, half);
          grad.addColorStop(0, '#f0f9ff');
          grad.addColorStop(0.32, color);
          grad.addColorStop(1, 'rgba(125, 211, 252, 0)');
          gctx.fillStyle = grad;
          gctx.fillRect(0, 0, size, size);
        }
        return canvas;
      });
    }
    return this.wispStamps[colorIndex] ?? this.wispStamps[0] ?? null;
  }
}
