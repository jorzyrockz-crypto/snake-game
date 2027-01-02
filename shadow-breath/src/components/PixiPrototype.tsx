import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Application, Assets, Graphics, Rectangle, Sprite, Texture, Ticker } from 'pixi.js';

/**
 * Isolated renderer benchmark (`?pixi-prototype=1`).
 *
 * One shared mini-simulation (Ren on the shrine stage: move/jump/attack a
 * training post) rendered by either Canvas 2D (`&renderer=canvas`) or PixiJS
 * (`&renderer=pixi` WebGL2 by default, `&renderer=webgpu` for WebGPU), plus an
 * optional battle-like stress load (`&load=stress`: extra enemies, projectiles,
 * and particles on the same stage). Scripted autoplay (`auto=0` to disable)
 * drives identical workloads so frame-time stats are comparable. The shipping
 * game renderer is untouched; this page settles whether Pixi actually beats
 * Canvas on a real phone before any migration is considered.
 */
const STAGE_URL = `${import.meta.env.BASE_URL}resources/boss-1-shrine-backdrop.webp`;
const HERO_URL = `${import.meta.env.BASE_URL}resources/ren-flame-striker-spritesheet-v3.webp`;

interface PrototypeStats {
  fps: number;
  avgMs: number;
  p95Ms: number;
  p99Ms: number;
  long25: number;
  long50: number;
  renderer: string;
  backing: string;
  hits: number;
  entities: string;
}

interface PrototypeInput {
  left: boolean;
  right: boolean;
  jump: boolean;
  attack: boolean;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  lifeMs: number;
  maxLifeMs: number;
  size: number;
}

interface Particle {
  x: number;
  y: number;
  r: number;
  vy: number;
  phase: number;
  alpha: number;
}

interface Projectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  lifeMs: number;
}

interface Enemy {
  u: number;
  dir: number;
  speed: number;
  knock: number;
  flashUntil: number;
}

const rootStyle: CSSProperties = {
  position: 'fixed',
  inset: 0,
  overflow: 'hidden',
  background: '#070b16',
  color: '#f8fafc',
  fontFamily: 'system-ui, -apple-system, sans-serif',
  touchAction: 'none',
};

const mountStyle: CSSProperties = { position: 'absolute', inset: 0 };

const overlayStyle: CSSProperties = {
  position: 'absolute',
  top: 12,
  left: 12,
  maxWidth: 'min(94vw, 470px)',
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
  bottom: 18,
  transform: 'translateX(-50%)',
  display: 'flex',
  gap: 10,
  userSelect: 'none',
  WebkitUserSelect: 'none',
};

const padButtonStyle: CSSProperties = {
  width: 58,
  height: 58,
  borderRadius: 999,
  border: '1px solid rgba(255,255,255,0.22)',
  background: 'rgba(8,12,24,0.66)',
  color: '#f8fafc',
  fontSize: 24,
  lineHeight: 1,
  touchAction: 'none',
  cursor: 'pointer',
};

type RendererMode = 'canvas' | 'pixi' | 'webgpu';
type LoadMode = 'gameplay' | 'stress';

export default function PixiPrototype() {
  const mountRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<PrototypeInput>({ left: false, right: false, jump: false, attack: false });
  const statsApiRef = useRef<{ reset: () => void } | null>(null);
  const [stats, setStats] = useState<PrototypeStats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  // On phone-sized screens the full panel would cover the scene, so start
  // collapsed to a small pill (tap to expand); it also scrolls internally.
  const [panelOpen, setPanelOpen] = useState(
    () => typeof window === 'undefined' || (window.innerHeight >= 520 && window.innerWidth >= 640),
  );
  const shortScreen = typeof window !== 'undefined' && (window.innerHeight < 520 || window.innerWidth < 640);

  const searchParams = new URLSearchParams(window.location.search);
  const rendererParam = searchParams.get('renderer');
  const rendererMode: RendererMode = rendererParam === 'canvas' ? 'canvas' : rendererParam === 'webgpu' ? 'webgpu' : 'pixi';
  const loadMode: LoadMode = searchParams.get('load') === 'stress' ? 'stress' : 'gameplay';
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
    const input = inputRef.current;
    const mount = mountRef.current;
    if (!mount) return;

    const isStress = loadMode === 'stress';
    const samples: number[] = [];
    let lastFrameAt = performance.now();
    let lastStatsAt = 0;
    let measuringSince = lastFrameAt + 800;

    statsApiRef.current = {
      reset: () => {
        samples.length = 0;
        lastFrameAt = performance.now();
        lastStatsAt = 0;
        measuringSince = lastFrameAt + 600;
      },
    };

    // ---- shared simulation state (both renderers drive this exact state) ----
    let W = mount.clientWidth || window.innerWidth;
    let H = mount.clientHeight || window.innerHeight;
    const DPR = Math.min(window.devicePixelRatio || 1, 2);
    let groundY = H * 0.86;
    let postX = W * 0.74;
    let cellW = 512;
    let cellH = 512;
    let stageW = 2688;
    let stageH = 1512;
    let heroScale = 1;
    let hits = 0;

    const hero = {
      x: 0,
      y: 0,
      vy: 0,
      facing: 1,
      grounded: true,
      frame: 0,
      bobY: 0,
      lean: 0,
      lastAttackAt: -1000,
      slashLifeMs: 0,
      slashX: 0,
      slashY: 0,
      slashR: 100,
    };
    const post = { flashUntil: 0 };
    const sparks: Spark[] = [];
    const particles: Particle[] = [];
    const projectiles: Projectile[] = [];
    const enemies: Enemy[] = [];
    let projectileTimer = 0;

    const auto = { time: 0, prevPhase: 0, attackTimer: 0 };

    const heroHeight = () => Math.min(H * 0.46, 480);
    const enemyHeight = () => heroHeight() * 0.72;

    const layoutShared = () => {
      W = mount.clientWidth || window.innerWidth;
      H = mount.clientHeight || window.innerHeight;
      groundY = H * 0.86;
      postX = W * 0.74;
      heroScale = heroHeight() / cellH;
      if (hero.x === 0) hero.x = W * 0.34;
      hero.x = Math.max(W * 0.07, Math.min(W * 0.93, hero.x));
      if (hero.grounded) hero.y = groundY;
      for (const p of particles) {
        p.x = ((p.x % W) + W) % W;
        if (p.y > H + 6) p.y = -6;
      }
    };

    const initEntities = () => {
      layoutShared();
      const particleCount = isStress ? 120 : 24;
      for (let i = 0; i < particleCount; i += 1) {
        particles.push({
          x: Math.random() * W,
          y: Math.random() * H,
          r: 1 + Math.random() * 2.4,
          vy: -(10 + Math.random() * 28),
          phase: Math.random() * Math.PI * 2,
          alpha: 0.25 + Math.random() * 0.45,
        });
      }
      if (isStress) {
        const count = 18;
        for (let i = 0; i < count; i += 1) {
          enemies.push({
            u: 0.08 + (0.84 * i) / count + (Math.random() - 0.5) * 0.02,
            dir: i % 2 === 0 ? 1 : -1,
            speed: 0.02 + Math.random() * 0.035,
            knock: 0,
            flashUntil: 0,
          });
        }
      }
    };

    const spawnSparks = (x: number, y: number, dir: number) => {
      for (let i = 0; i < 6; i += 1) {
        sparks.push({
          x: x + dir * Math.random() * 30,
          y: y + (Math.random() - 0.5) * 70,
          vx: dir * (260 + Math.random() * 420),
          vy: (Math.random() - 0.5) * 260,
          lifeMs: 340,
          maxLifeMs: 340,
          size: 2.5 + Math.random() * 3.5,
        });
      }
    };

    const update = (dt: number, now: number) => {
      // Scripted autoplay: an identical 12s workload loop for both renderers.
      let autoLeft = false;
      let autoRight = false;
      let autoJump = false;
      let autoAttack = false;
      if (autoplayRef.current) {
        auto.time += dt;
        const phase = auto.time % 12;
        autoLeft = phase >= 4 && phase < 6;
        autoRight = (phase >= 0 && phase < 2) || (phase >= 8 && phase < 10);
        const crossed = (mark: number) =>
          (auto.prevPhase < mark && phase >= mark) || (phase < auto.prevPhase && (mark >= auto.prevPhase || mark < phase));
        if (crossed(3.2) || crossed(7.2)) autoJump = true;
        const inAttackWindow = (phase >= 2 && phase < 3) || (phase >= 6.4 && phase < 7.2) || (phase >= 10 && phase < 12);
        auto.attackTimer += dt;
        if (inAttackWindow && auto.attackTimer > 0.8) {
          autoAttack = true;
          auto.attackTimer = 0;
        }
        if (!inAttackWindow) auto.attackTimer = 0.7;
        auto.prevPhase = phase;
      }

      const left = input.left || autoLeft;
      const right = input.right || autoRight;
      if (left) hero.facing = -1;
      if (right) hero.facing = 1;
      if (left !== right) {
        hero.x += (right ? 1 : -1) * W * 0.55 * dt;
        hero.x = Math.max(W * 0.07, Math.min(W * 0.93, hero.x));
      }

      const wantJump = input.jump || autoJump;
      input.jump = false;
      if (wantJump && hero.grounded) {
        hero.vy = -H * 1.75;
        hero.grounded = false;
      }
      if (!hero.grounded) {
        hero.vy += H * 5.2 * dt;
        hero.y += hero.vy * dt;
        if (hero.y >= groundY) {
          hero.y = groundY;
          hero.vy = 0;
          hero.grounded = true;
        }
      }

      const moving = left !== right;
      const framePeriod = moving && hero.grounded ? 90 : 150;
      hero.frame = Math.floor(now / framePeriod) % 4;
      const t = now / 1000;
      hero.bobY = hero.grounded ? Math.sin(t * (moving ? 9 : 2.2)) * (moving ? 3 : 5) : 0;
      hero.lean = now - hero.lastAttackAt < 140 ? 0.06 : 0;

      const wantAttack = input.attack || autoAttack;
      input.attack = false;
      if (wantAttack && now - hero.lastAttackAt > 320) {
        hero.lastAttackAt = now;
        hero.slashLifeMs = 180;
        const hh = cellH * heroScale;
        const hw = cellW * heroScale;
        hero.slashX = hero.x + hero.facing * hw * 0.3;
        hero.slashY = hero.y - hh * 0.55;
        hero.slashR = hh * 0.36;

        const reach = hw * 1.2;
        let hitX: number | null = null;
        let hitY = hero.slashY;
        let bestDist = Infinity;
        if (postX > hero.x - reach && postX < hero.x + reach && Math.sign(postX - hero.x || hero.facing) === hero.facing) {
          const d = Math.abs(postX - hero.x);
          if (d < bestDist) {
            bestDist = d;
            hitX = postX;
            hitY = groundY - hh * 0.55;
            post.flashUntil = now + 140;
          }
        }
        for (const enemy of enemies) {
          const ex = enemy.u * W;
          if (Math.abs(ex - hero.x) < reach && Math.sign(ex - hero.x || hero.facing) === hero.facing) {
            const d = Math.abs(ex - hero.x);
            if (d < bestDist) {
              bestDist = d;
              hitX = ex;
              hitY = groundY - enemyHeight() * 0.6;
              enemy.flashUntil = now + 180;
              enemy.knock = hero.facing * 0.4;
            }
          }
        }
        if (hitX !== null && hero.grounded) {
          hits += 1;
          spawnSparks(hitX, hitY, hero.facing);
        } else {
          spawnSparks(hero.slashX, hero.slashY, hero.facing);
        }
      }
      if (hero.slashLifeMs > 0) hero.slashLifeMs = Math.max(0, hero.slashLifeMs - dt * 1000);

      // Stress entities.
      for (const enemy of enemies) {
        enemy.u += (enemy.dir * enemy.speed + enemy.knock) * dt;
        enemy.knock -= enemy.knock * Math.min(1, dt * 5);
        if (enemy.u > 0.95) {
          enemy.u = 0.95;
          enemy.dir = -1;
        } else if (enemy.u < 0.05) {
          enemy.u = 0.05;
          enemy.dir = 1;
        }
      }
      if (isStress) {
        projectileTimer -= dt;
        if (projectileTimer <= 0 && enemies.length > 0) {
          projectileTimer = 0.25;
          const src = enemies[Math.floor(Math.random() * enemies.length)];
          projectiles.push({
            x: src.u * W,
            y: groundY - enemyHeight() * 0.6,
            vx: -(180 + Math.random() * 240),
            vy: -(40 + Math.random() * 90),
            lifeMs: 1500,
          });
          if (projectiles.length > 80) projectiles.shift();
        }
      }
      for (let i = projectiles.length - 1; i >= 0; i -= 1) {
        const p = projectiles[i];
        p.lifeMs -= dt * 1000;
        p.vy += H * 0.55 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.lifeMs <= 0 || p.x < -40 || p.x > W + 40 || p.y > groundY + 24) projectiles.splice(i, 1);
      }
      for (const p of particles) {
        p.y += p.vy * dt;
        p.x += Math.sin(now * 0.001 + p.phase) * 10 * dt;
        if (p.y < -6) {
          p.y = H + 6;
          p.x = Math.random() * W;
        }
      }
      for (let i = sparks.length - 1; i >= 0; i -= 1) {
        const s = sparks[i];
        s.lifeMs -= dt * 1000;
        s.vy += H * 1.2 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        if (s.lifeMs <= 0) sparks.splice(i, 1);
      }
    };

    const recordFrame = (now: number, rendererLabel: string, backing: string) => {
      const delta = now - lastFrameAt;
      lastFrameAt = now;
      if (now < measuringSince || delta <= 0 || delta > 250) return;
      samples.push(delta);
      if (samples.length > 600) samples.shift();
      if (now - lastStatsAt > 500 && samples.length > 10) {
        lastStatsAt = now;
        const sorted = [...samples].sort((a, b) => a - b);
        const avg = samples.reduce((sum, ms) => sum + ms, 0) / samples.length;
        const pct = (q: number) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * q))] ?? avg;
        setStats({
          fps: Math.round(1000 / Math.max(avg, 0.01)),
          avgMs: avg,
          p95Ms: pct(0.95),
          p99Ms: pct(0.99),
          long25: samples.filter((ms) => ms > 25).length,
          long50: samples.filter((ms) => ms > 50).length,
          renderer: rendererLabel,
          backing,
          hits,
          entities: `${1 + enemies.length} chars · ${projectiles.length} proj · ${particles.length + sparks.length} fx`,
        });
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      switch (e.code) {
        case 'ArrowLeft':
        case 'KeyA':
          input.left = true;
          e.preventDefault();
          break;
        case 'ArrowRight':
        case 'KeyD':
          input.right = true;
          e.preventDefault();
          break;
        case 'ArrowUp':
        case 'KeyW':
        case 'Space':
          if (!e.repeat) input.jump = true;
          e.preventDefault();
          break;
        case 'KeyJ':
        case 'KeyK':
          if (!e.repeat) input.attack = true;
          break;
        default:
          break;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const loadImage = (src: string) =>
      new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error(`Failed to load ${src}`));
        img.src = src;
      });

    async function initPixi() {
      if (!mount) return;
      const preference = rendererMode === 'webgpu' ? 'webgpu' : 'webgl';
      const app = new Application();
      await app.init({
        preference,
        powerPreference: 'high-performance',
        antialias: true,
        autoDensity: true,
        resolution: DPR,
        resizeTo: mount,
        backgroundColor: 0x070b16,
      });
      if (cancelled) {
        app.destroy({ removeView: true });
        return;
      }
      (app.canvas as HTMLCanvasElement).style.display = 'block';
      mount.appendChild(app.canvas);

      const [stageTexture, heroTexture] = await Promise.all([
        Assets.load<Texture>(STAGE_URL),
        Assets.load<Texture>(HERO_URL),
      ]);
      if (cancelled) return;
      const pixi = app;
      stageW = stageTexture.width;
      stageH = stageTexture.height;
      cellW = heroTexture.width / 4;
      cellH = heroTexture.height / 4;

      const frameTextures: Texture[] = [];
      for (let i = 0; i < 4; i += 1) {
        frameTextures.push(
          new Texture({ source: heroTexture.source, frame: new Rectangle(i * cellW, 0, cellW, cellH) }),
        );
      }

      const stage = new Sprite(stageTexture);
      stage.anchor.set(0.5);
      pixi.stage.addChild(stage);

      const shadow = new Graphics();
      pixi.stage.addChild(shadow);
      const postG = new Graphics();
      pixi.stage.addChild(postG);

      const enemySprites: Sprite[] = enemies.map(() => {
        const sprite = new Sprite(frameTextures[0]);
        sprite.anchor.set(0.5, 1);
        pixi.stage.addChild(sprite);
        return sprite;
      });

      const heroSprite = new Sprite(frameTextures[0]);
      heroSprite.anchor.set(0.5, 1);
      pixi.stage.addChild(heroSprite);

      const slash = new Graphics();
      slash.alpha = 0;
      pixi.stage.addChild(slash);
      const fx = new Graphics();
      pixi.stage.addChild(fx);

      const drawPost = (flash: boolean) => {
        const s = Math.max(0.6, Math.min(1.4, H / 760));
        postG.clear();
        postG.rect(-11 * s, -150 * s, 22 * s, 150 * s).fill({ color: flash ? 0xa9743f : 0x7c4a2d });
        postG.circle(0, -168 * s, 27 * s).fill({ color: flash ? 0xf3cf9a : 0xb08968 });
        postG.circle(0, -168 * s, 27 * s).stroke({ width: 5 * s, color: flash ? 0xffe3b3 : 0x5b3a24 });
        postG.circle(0, -168 * s, 13 * s).fill({ color: flash ? 0xffe9c4 : 0xd9b382 });
        postG.position.set(postX, groundY);
      };

      const layoutPixi = () => {
        layoutShared();
        const cover = Math.max(pixi.screen.width / stageW, pixi.screen.height / stageH);
        stage.scale.set(cover);
        stage.position.set(pixi.screen.width / 2, pixi.screen.height / 2);
        drawPost(performance.now() < post.flashUntil);
      };
      layoutPixi();
      const onResize = () => layoutPixi();
      window.addEventListener('resize', onResize);

      let wasPostFlash = false;
      const tick = (ticker: Ticker) => {
        const now = ticker.lastTime;
        update(Math.min(ticker.deltaMS / 1000, 0.05), now);

        const heroW = cellW * heroScale;
        heroSprite.texture = frameTextures[hero.frame];
        heroSprite.scale.set(heroScale * hero.facing, heroScale);
        heroSprite.position.set(hero.x, hero.y + hero.bobY);
        heroSprite.rotation = hero.facing * hero.lean;

        const heightAbove = Math.max(0, groundY - hero.y);
        const shrink = Math.max(0.55, 1 - heightAbove / Math.max(1, H * 0.5));
        shadow.clear();
        shadow
          .ellipse(0, 0, heroW * 0.34 * shrink, heroW * 0.07 * shrink)
          .fill({ color: 0x000000, alpha: 0.32 });
        shadow.position.set(hero.x, groundY + 10);

        const flash = now < post.flashUntil;
        if (flash !== wasPostFlash) {
          wasPostFlash = flash;
          drawPost(flash);
        }

        const eH = enemyHeight();
        const eScale = eH / cellH;
        enemies.forEach((enemy, i) => {
          const sprite = enemySprites[i];
          if (!sprite) return;
          sprite.texture = frameTextures[(hero.frame + i) % 4];
          sprite.scale.set(eScale * enemy.dir, eScale);
          sprite.position.set(enemy.u * W, groundY + Math.sin(now * 0.006 + i) * 3);
          sprite.rotation = 0;
          if (now < enemy.flashUntil) sprite.rotation = enemy.dir * 0.08;
        });

        if (hero.slashLifeMs > 0) {
          slash.clear();
          slash.scale.set(hero.facing, 1);
          slash.position.set(hero.slashX, hero.slashY);
          slash
            .arc(0, 0, hero.slashR, -1.1, 1.1)
            .stroke({ width: Math.max(3, hero.slashR * 0.14), color: 0xffd9a0, alpha: 0.95 });
          slash
            .arc(0, 0, hero.slashR * 0.72, -0.9, 0.9)
            .stroke({ width: Math.max(2, hero.slashR * 0.09), color: 0xfff3d6, alpha: 0.9 });
          slash.alpha = hero.slashLifeMs / 180;
        } else if (slash.alpha !== 0) {
          slash.alpha = 0;
          slash.clear();
        }

        fx.clear();
        const projR = Math.max(2, H * 0.006);
        for (const p of projectiles) fx.circle(p.x, p.y, projR).fill({ color: 0xffd166, alpha: 0.95 });
        for (const p of particles) {
          fx.circle(p.x, p.y, p.r).fill({ color: 0xffc98a, alpha: p.alpha });
        }
        for (const s of sparks) {
          fx.circle(s.x, s.y, s.size).fill({ color: 0xffb36b, alpha: Math.max(0, s.lifeMs / s.maxLifeMs) * 0.95 });
        }

        recordFrame(
          performance.now(),
          String((pixi.renderer as { type?: unknown }).type ?? preference),
          `${pixi.renderer.width}×${pixi.renderer.height}`,
        );
      };
      pixi.ticker.add(tick);

      cleanup = () => {
        window.removeEventListener('resize', onResize);
        pixi.ticker.remove(tick);
        pixi.destroy({ removeView: true });
        void Assets.unload([STAGE_URL, HERO_URL]).catch(() => undefined);
      };
    }

    async function initCanvas() {
      if (!mount) return;
      const canvas = document.createElement('canvas');
      canvas.style.display = 'block';
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      mount.appendChild(canvas);
      const ctx = canvas.getContext('2d', { alpha: false, desynchronized: true });
      if (!ctx) throw new Error('Canvas 2D context unavailable.');

      const [stageImg, heroImg] = await Promise.all([loadImage(STAGE_URL), loadImage(HERO_URL)]);
      if (cancelled) return;
      stageW = stageImg.naturalWidth;
      stageH = stageImg.naturalHeight;
      cellW = heroImg.naturalWidth / 4;
      cellH = heroImg.naturalHeight / 4;

      let raf = 0;
      let lastTs = performance.now();
      const layoutCanvas = () => {
        layoutShared();
        canvas.width = Math.max(1, Math.round(W * DPR));
        canvas.height = Math.max(1, Math.round(H * DPR));
      };
      layoutCanvas();
      const onResize = () => layoutCanvas();
      window.addEventListener('resize', onResize);

      const drawCrop = (frame: number, x: number, yBottom: number, w: number, h: number, facing: number, rot: number) => {
        ctx.save();
        ctx.translate(x, yBottom);
        ctx.rotate(rot);
        ctx.scale(facing, 1);
        ctx.drawImage(heroImg, frame * cellW, 0, cellW, cellH, -w / 2, -h, w, h);
        ctx.restore();
      };

      const frame = (ts: number) => {
        if (cancelled) return;
        const dt = Math.min((ts - lastTs) / 1000, 0.05);
        lastTs = ts;
        update(dt, ts);

        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
        ctx.fillStyle = '#070b16';
        ctx.fillRect(0, 0, W, H);

        const cover = Math.max(W / stageW, H / stageH);
        const dw = stageW * cover;
        const dh = stageH * cover;
        ctx.drawImage(stageImg, (W - dw) / 2, (H - dh) / 2, dw, dh);

        const heroW = cellW * heroScale;
        const heroHpx = cellH * heroScale;
        const heightAbove = Math.max(0, groundY - hero.y);
        const shrink = Math.max(0.55, 1 - heightAbove / Math.max(1, H * 0.5));
        ctx.fillStyle = 'rgba(0,0,0,0.32)';
        ctx.beginPath();
        ctx.ellipse(hero.x, groundY + 10, heroW * 0.34 * shrink, heroW * 0.07 * shrink, 0, 0, Math.PI * 2);
        ctx.fill();

        // Training post.
        const flash = ts < post.flashUntil;
        const ps = Math.max(0.6, Math.min(1.4, H / 760));
        ctx.fillStyle = flash ? '#a9743f' : '#7c4a2d';
        ctx.fillRect(postX - 11 * ps, groundY - 150 * ps, 22 * ps, 150 * ps);
        ctx.beginPath();
        ctx.arc(postX, groundY - 168 * ps, 27 * ps, 0, Math.PI * 2);
        ctx.fillStyle = flash ? '#f3cf9a' : '#b08968';
        ctx.fill();
        ctx.lineWidth = 5 * ps;
        ctx.strokeStyle = flash ? '#ffe3b3' : '#5b3a24';
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(postX, groundY - 168 * ps, 13 * ps, 0, Math.PI * 2);
        ctx.fillStyle = flash ? '#ffe9c4' : '#d9b382';
        ctx.fill();

        const eH = enemyHeight();
        const eW = cellW * (eH / cellH);
        enemies.forEach((enemy, i) => {
          const rot = ts < enemy.flashUntil ? enemy.dir * 0.08 : 0;
          drawCrop((hero.frame + i) % 4, enemy.u * W, groundY + Math.sin(ts * 0.006 + i) * 3, eW, eH, enemy.dir, rot);
        });

        drawCrop(hero.frame, hero.x, hero.y + hero.bobY, heroW, heroHpx, hero.facing, hero.facing * hero.lean);

        if (hero.slashLifeMs > 0) {
          ctx.save();
          ctx.globalAlpha = hero.slashLifeMs / 180;
          ctx.translate(hero.slashX, hero.slashY);
          ctx.scale(hero.facing, 1);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(0, 0, hero.slashR, -1.1, 1.1);
          ctx.strokeStyle = '#ffd9a0';
          ctx.lineWidth = Math.max(3, hero.slashR * 0.14);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, 0, hero.slashR * 0.72, -0.9, 0.9);
          ctx.strokeStyle = '#fff3d6';
          ctx.lineWidth = Math.max(2, hero.slashR * 0.09);
          ctx.stroke();
          ctx.restore();
        }

        const projR = Math.max(2, H * 0.006);
        ctx.fillStyle = '#ffd166';
        for (const p of projectiles) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, projR, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#ffc98a';
        for (const p of particles) {
          ctx.globalAlpha = p.alpha;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#ffb36b';
        for (const s of sparks) {
          ctx.globalAlpha = Math.max(0, s.lifeMs / s.maxLifeMs) * 0.95;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        recordFrame(ts, 'canvas2d', `${canvas.width}×${canvas.height}`);
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);

      cleanup = () => {
        cancelAnimationFrame(raf);
        window.removeEventListener('resize', onResize);
        canvas.remove();
      };
    }

    initEntities();
    void (async () => {
      try {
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
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hold = (key: 'left' | 'right', down: boolean) => {
    inputRef.current[key] = down;
  };
  const press = (key: 'jump' | 'attack') => {
    inputRef.current[key] = true;
  };
  const releaseAll = () => {
    inputRef.current.left = false;
    inputRef.current.right = false;
  };
  const resetStats = () => {
    statsApiRef.current?.reset();
    setStats(null);
  };
  const copyResults = async () => {
    if (!stats) return;
    const text = [
      'Shadow Breath renderer benchmark',
      `renderer=${stats.renderer} load=${loadMode} auto=${autoplay ? 'on' : 'off'}`,
      `fps=${stats.fps} avgMs=${stats.avgMs.toFixed(2)} p95Ms=${stats.p95Ms.toFixed(2)} p99Ms=${stats.p99Ms.toFixed(2)} long25=${stats.long25} long50=${stats.long50}`,
      `backing=${stats.backing} hits=${stats.hits} entities=${stats.entities}`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  const rendererLabel = rendererMode === 'canvas' ? 'Canvas 2D' : rendererMode === 'webgpu' ? 'PixiJS · WebGPU' : 'PixiJS · WebGL';

  return (
    <div style={rootStyle}>
      <div ref={mountRef} style={mountStyle} aria-label="Renderer benchmark: Ren on the shrine stage" />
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
          <div style={eyebrowStyle}>Renderer benchmark</div>
          <button
            type="button"
            onClick={() => setPanelOpen(false)}
            aria-label="Hide benchmark panel"
            style={{ padding: '4px 10px', borderRadius: 999, border: '1px solid rgba(255,255,255,0.18)', background: 'rgba(255,255,255,0.08)', color: '#e2e8f0', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
          >
            Hide ▾
          </button>
        </div>
        <h1 style={{ fontFamily: 'Georgia, serif', fontWeight: 500, fontSize: shortScreen ? 20 : 26, margin: '6px 0' }}>
          Ren · Shrine stage · {rendererLabel}
        </h1>
        {!shortScreen && (
          <>
            <p style={{ fontSize: 12, lineHeight: 1.5, color: 'rgba(203,213,225,0.85)', margin: 0 }}>
              Same simulation, same assets — switch renderer to compare. Autoplay drives an identical scripted workload.
              The live Canvas game is untouched.
            </p>
            <p style={{ fontSize: 11, lineHeight: 1.5, color: 'rgba(148,163,184,0.95)', margin: '6px 0 0' }}>
              Manual: A/D or ←/→ move · W/↑/Space jump · J attack
            </p>
          </>
        )}

        <div style={buttonRowStyle}>
          <a href={withParams({ renderer: 'canvas' })} style={rendererMode === 'canvas' ? activeButtonStyle : smallButtonStyle}>
            Canvas
          </a>
          <a href={withParams({ renderer: 'webgl' })} style={rendererMode === 'pixi' ? activeButtonStyle : smallButtonStyle}>
            Pixi WebGL
          </a>
          <a href={withParams({ renderer: 'webgpu' })} style={rendererMode === 'webgpu' ? activeButtonStyle : smallButtonStyle}>
            Pixi WebGPU
          </a>
          <a href={withParams({ load: 'gameplay' })} style={loadMode === 'gameplay' ? activeButtonStyle : smallButtonStyle}>
            1 hero
          </a>
          <a href={withParams({ load: 'stress' })} style={loadMode === 'stress' ? activeButtonStyle : smallButtonStyle}>
            Stress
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
                <span style={chipStyle}>{stats.hits} hits</span>
                <span style={chipStyle}>{stats.entities}</span>
              </>
            ) : (
              <span style={chipStyle}>Warming up…</span>
            )}
          </div>
        )}
        <a
          href={`${import.meta.env.BASE_URL}`}
          style={{ display: 'inline-block', marginTop: 12, color: '#fde68a', fontSize: 13, fontWeight: 700 }}
        >
          Back to the Canvas 2D game
        </a>
      </div>
      )}

      <div
        style={controlsStyle}
        onPointerLeave={releaseAll}
        onPointerCancel={releaseAll}
        onContextMenu={(e) => e.preventDefault()}
      >
        <button
          type="button"
          aria-label="Move left"
          style={padButtonStyle}
          onPointerDown={(e) => {
            e.preventDefault();
            hold('left', true);
          }}
          onPointerUp={() => hold('left', false)}
        >
          ◀
        </button>
        <button
          type="button"
          aria-label="Move right"
          style={padButtonStyle}
          onPointerDown={(e) => {
            e.preventDefault();
            hold('right', true);
          }}
          onPointerUp={() => hold('right', false)}
        >
          ▶
        </button>
        <button
          type="button"
          aria-label="Jump"
          style={padButtonStyle}
          onPointerDown={(e) => {
            e.preventDefault();
            press('jump');
          }}
        >
          ⤒
        </button>
        <button
          type="button"
          aria-label="Attack"
          style={{ ...padButtonStyle, background: 'rgba(124,45,18,0.72)' }}
          onPointerDown={(e) => {
            e.preventDefault();
            press('attack');
          }}
        >
          ⚔
        </button>
      </div>
    </div>
  );
}
