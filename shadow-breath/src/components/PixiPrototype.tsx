import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Application, Assets, Graphics, Rectangle, Sprite, Texture, Ticker } from 'pixi.js';

/**
 * Isolated PixiJS gameplay proof-of-concept (`?pixi-prototype=1`).
 *
 * Scope is deliberately one hero + one stage, but as a playable slice — not a
 * static picture: Ren idles/moves/jumps/attacks on the shrine stage, with a
 * training post to hit. PixiJS runs WebGL2 by default (WebGPU with
 * `&renderer=webgpu`). The shipping Canvas 2D renderer is not touched; this
 * page exists only to verify the GPU path, asset loading, scaling sharpness,
 * and frame pacing before any real migration is considered.
 */
const STAGE_URL = `${import.meta.env.BASE_URL}resources/boss-1-shrine-backdrop.webp`;
const HERO_URL = `${import.meta.env.BASE_URL}resources/ren-flame-striker-spritesheet-v3.webp`;

interface PrototypeStats {
  fps: number;
  avgMs: number;
  p95Ms: number;
  renderer: string;
  backing: string;
  hits: number;
}

interface PrototypeInput {
  left: boolean;
  right: boolean;
  jump: boolean;
  attack: boolean;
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
  top: 16,
  left: 16,
  maxWidth: 'min(92vw, 440px)',
  padding: '16px 18px',
  borderRadius: 16,
  border: '1px solid rgba(255,255,255,0.16)',
  background: 'rgba(8,12,24,0.72)',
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

const chipRowStyle: CSSProperties = { display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 };

const chipStyle: CSSProperties = {
  padding: '6px 10px',
  borderRadius: 999,
  background: 'rgba(255,255,255,0.09)',
  border: '1px solid rgba(255,255,255,0.12)',
  fontSize: 12,
  fontVariantNumeric: 'tabular-nums',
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

const buttonStyle: CSSProperties = {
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

export default function PixiPrototype() {
  const mountRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<PrototypeInput>({ left: false, right: false, jump: false, attack: false });
  const [stats, setStats] = useState<PrototypeStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let app: Application | undefined;
    let tick: ((ticker: Ticker) => void) | undefined;
    let layout: (() => void) | undefined;
    let onKeyDown: ((e: KeyboardEvent) => void) | undefined;
    let onKeyUp: ((e: KeyboardEvent) => void) | undefined;
    const samples: number[] = [];
    let lastStatsAt = 0;

    async function init() {
      try {
        const mount = mountRef.current;
        if (!mount) return;
        const input = inputRef.current;
        const preference = new URLSearchParams(window.location.search).get('renderer') === 'webgpu' ? 'webgpu' : 'webgl';

        app = new Application();
        await app.init({
          preference,
          powerPreference: 'high-performance',
          antialias: true,
          autoDensity: true,
          resolution: Math.min(window.devicePixelRatio || 1, 2),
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
        if (cancelled || !app) return;
        const pixi = app;

        // Ren's main atlas is a 4x4 sheet of 512px cells; row 0 is the idle.
        const cellW = heroTexture.width / 4;
        const cellH = heroTexture.height / 4;
        const frameTextures: Texture[] = [];
        for (let i = 0; i < 4; i += 1) {
          frameTextures.push(
            new Texture({ source: heroTexture.source, frame: new Rectangle(i * cellW, 0, cellW, cellH) }),
          );
        }

        const stage = new Sprite(stageTexture);
        stage.anchor.set(0.5);
        app.stage.addChild(stage);

        const shadow = new Graphics();
        app.stage.addChild(shadow);

        const post = new Graphics();
        app.stage.addChild(post);

        const hero = new Sprite(frameTextures[0]);
        hero.anchor.set(0.5, 1);
        app.stage.addChild(hero);

        const slash = new Graphics();
        slash.alpha = 0;
        app.stage.addChild(slash);

        const pos = { x: 0, y: 0 };
        let groundY = 0;
        let postX = 0;
        let heroScale = 1;
        let facing = 1;
        let vy = 0;
        let grounded = true;
        let currentFrame = -1;
        let lastAttackAt = -1000;
        let slashLifeMs = 0;
        let hitFlashUntil = 0;
        let postFlashed = false;
        let hits = 0;

        interface Spark {
          sprite: Sprite;
          vx: number;
          vy: number;
          lifeMs: number;
          maxLifeMs: number;
        }
        const sparks: Spark[] = [];

        const drawPost = (flash: boolean) => {
          const s = Math.max(0.6, Math.min(1.4, pixi.screen.height / 760));
          post.clear();
          post.rect(-11 * s, -150 * s, 22 * s, 150 * s).fill({ color: flash ? 0xa9743f : 0x7c4a2d });
          post.circle(0, -168 * s, 27 * s).fill({ color: flash ? 0xf3cf9a : 0xb08968 });
          post.circle(0, -168 * s, 27 * s).stroke({ width: 5 * s, color: flash ? 0xffe3b3 : 0x5b3a24 });
          post.circle(0, -168 * s, 13 * s).fill({ color: flash ? 0xffe9c4 : 0xd9b382 });
          post.position.set(postX, groundY);
        };

        const drawShadow = () => {
          const heroWidth = cellW * heroScale;
          const heightAbove = Math.max(0, groundY - pos.y);
          const shrink = Math.max(0.55, 1 - heightAbove / Math.max(1, pixi.screen.height * 0.5));
          shadow.clear();
          shadow.ellipse(0, 0, heroWidth * 0.34 * shrink, heroWidth * 0.07 * shrink).fill({ color: 0x000000, alpha: 0.32 });
          shadow.position.set(pos.x, groundY + 10);
        };

        layout = () => {
          const w = pixi.screen.width;
          const h = pixi.screen.height;
          const cover = Math.max(w / stageTexture.width, h / stageTexture.height);
          stage.scale.set(cover);
          stage.position.set(w / 2, h / 2);

          groundY = h * 0.86;
          postX = w * 0.74;
          const heroHeight = Math.min(h * 0.46, 480);
          heroScale = heroHeight / cellH;
          hero.scale.set(heroScale * facing, heroScale);
          if (pos.x === 0) pos.x = w * 0.34;
          pos.x = Math.max(w * 0.07, Math.min(w * 0.93, pos.x));
          if (grounded) pos.y = groundY;
          hero.position.set(pos.x, pos.y);
          drawPost(postFlashed);
          drawShadow();
        };
        layout();
        window.addEventListener('resize', layout);

        onKeyDown = (e: KeyboardEvent) => {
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
        onKeyUp = (e: KeyboardEvent) => {
          switch (e.code) {
            case 'ArrowLeft':
            case 'KeyA':
              input.left = false;
              break;
            case 'ArrowRight':
            case 'KeyD':
              input.right = false;
              break;
            default:
              break;
          }
        };
        window.addEventListener('keydown', onKeyDown);
        window.addEventListener('keyup', onKeyUp);

        const spawnSparks = (x: number, y: number, dir: number) => {
          for (let i = 0; i < 6; i += 1) {
            const sprite = new Sprite(frameTextures[2]);
            sprite.anchor.set(0.5);
            sprite.tint = 0xffb36b;
            const s = heroScale * (0.1 + Math.random() * 0.08);
            sprite.scale.set(s);
            sprite.position.set(x + dir * Math.random() * 30, y + (Math.random() - 0.5) * 70);
            sprite.alpha = 0.95;
            pixi.stage.addChild(sprite);
            sparks.push({
              sprite,
              vx: dir * (260 + Math.random() * 420),
              vy: (Math.random() - 0.5) * 260,
              lifeMs: 340,
              maxLifeMs: 340,
            });
          }
        };

        tick = (ticker: Ticker) => {
          const dt = Math.min(ticker.deltaMS / 1000, 0.05);
          const now = ticker.lastTime;
          const w = pixi.screen.width;
          const h = pixi.screen.height;

          // Movement + facing.
          const speed = w * 0.55;
          if (input.left) facing = -1;
          if (input.right) facing = 1;
          if (input.left !== input.right) {
            pos.x += (input.right ? speed : -speed) * dt;
            pos.x = Math.max(w * 0.07, Math.min(w * 0.93, pos.x));
          }
          hero.scale.set(heroScale * facing, heroScale);

          // Jump + gravity.
          if (input.jump) {
            input.jump = false;
            if (grounded) {
              vy = -h * 1.75;
              grounded = false;
            }
          }
          if (!grounded) {
            vy += h * 5.2 * dt;
            pos.y += vy * dt;
            if (pos.y >= groundY) {
              pos.y = groundY;
              vy = 0;
              grounded = true;
            }
          }

          // Idle/walk bob + frame cycle.
          const moving = input.left !== input.right;
          const framePeriod = moving && grounded ? 90 : 150;
          const frame = Math.floor(now / framePeriod) % frameTextures.length;
          if (frame !== currentFrame) {
            currentFrame = frame;
            hero.texture = frameTextures[frame];
          }
          const t = now / 1000;
          hero.position.set(pos.x, pos.y + (grounded ? Math.sin(t * (moving ? 9 : 2.2)) * (moving ? 3 : 5) : 0));
          hero.rotation = facing * (now - lastAttackAt < 140 ? 0.06 : 0);
          drawShadow();

          // Attack: slash arc + sparks, with a hit test against the post.
          if (input.attack) {
            input.attack = false;
            if (now - lastAttackAt > 320) {
              lastAttackAt = now;
              slashLifeMs = 180;
              const heroH = cellH * heroScale;
              const heroW = cellW * heroScale;
              const cx = pos.x + facing * heroW * 0.3;
              const cy = pos.y - heroH * 0.55;
              slash.clear();
              slash.scale.set(facing, 1);
              slash.position.set(cx, cy);
              slash.arc(0, 0, heroH * 0.36, -1.1, 1.1).stroke({ width: Math.max(3, heroH * 0.045), color: 0xffd9a0, alpha: 0.95 });
              slash.arc(0, 0, heroH * 0.26, -0.9, 0.9).stroke({ width: Math.max(2, heroH * 0.03), color: 0xfff3d6, alpha: 0.9 });
              slash.alpha = 1;

              const reach = heroW * 1.2;
              const inFront = facing > 0 ? postX > pos.x && postX < pos.x + reach : postX < pos.x && postX > pos.x - reach;
              if (inFront && grounded) {
                hits += 1;
                hitFlashUntil = now + 140;
                spawnSparks(postX, groundY - heroH * 0.55, facing);
              } else {
                spawnSparks(cx, cy, facing);
              }
            }
          }
          if (slashLifeMs > 0) {
            slashLifeMs -= ticker.deltaMS;
            slash.alpha = Math.max(0, slashLifeMs / 180);
            if (slashLifeMs <= 0) slash.clear();
          }

          if (now < hitFlashUntil && !postFlashed) {
            postFlashed = true;
            drawPost(true);
          } else if (now >= hitFlashUntil && postFlashed) {
            postFlashed = false;
            drawPost(false);
          }

          for (let i = sparks.length - 1; i >= 0; i -= 1) {
            const spark = sparks[i];
            spark.lifeMs -= ticker.deltaMS;
            spark.sprite.position.x += spark.vx * dt;
            spark.sprite.position.y += spark.vy * dt;
            spark.vy += h * 1.2 * dt;
            spark.sprite.alpha = Math.max(0, spark.lifeMs / spark.maxLifeMs) * 0.95;
            spark.sprite.rotation += dt * 6;
            if (spark.lifeMs <= 0) {
              pixi.stage.removeChild(spark.sprite);
              spark.sprite.destroy({ texture: false });
              sparks.splice(i, 1);
            }
          }

          samples.push(ticker.deltaMS);
          if (samples.length > 300) samples.shift();
          const statsNow = performance.now();
          if (statsNow - lastStatsAt > 500 && samples.length > 10) {
            lastStatsAt = statsNow;
            const sorted = [...samples].sort((a, b) => a - b);
            const avg = samples.reduce((sum, ms) => sum + ms, 0) / samples.length;
            const p95 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))] ?? avg;
            setStats({
              fps: Math.round(1000 / Math.max(avg, 0.01)),
              avgMs: avg,
              p95Ms: p95,
              renderer: String((pixi.renderer as { type?: unknown }).type ?? preference),
              backing: `${pixi.renderer.width}×${pixi.renderer.height}`,
              hits,
            });
          }
        };
        pixi.ticker.add(tick);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err));
      }
    }

    void init();
    return () => {
      cancelled = true;
      if (layout) window.removeEventListener('resize', layout);
      if (onKeyDown) window.removeEventListener('keydown', onKeyDown);
      if (onKeyUp) window.removeEventListener('keyup', onKeyUp);
      if (app && tick) app.ticker.remove(tick);
      if (app) app.destroy({ removeView: true });
      void Assets.unload([STAGE_URL, HERO_URL]).catch(() => undefined);
    };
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

  return (
    <div style={rootStyle}>
      <div ref={mountRef} style={mountStyle} aria-label="PixiJS gameplay prototype: Ren on the shrine stage" />
      <div style={overlayStyle}>
        <div style={eyebrowStyle}>PixiJS prototype</div>
        <h1 style={{ fontFamily: 'Georgia, serif', fontWeight: 500, fontSize: 30, margin: '8px 0' }}>Ren · Shrine stage</h1>
        <p style={{ fontSize: 13, lineHeight: 1.55, color: 'rgba(203,213,225,0.85)', margin: 0 }}>
          Playable slice: move, jump, and attack the training post. The live Canvas 2D game is untouched — this page
          only proves the PixiJS GPU gameplay path.
        </p>
        <p style={{ fontSize: 12, lineHeight: 1.5, color: 'rgba(148,163,184,0.95)', margin: '8px 0 0' }}>
          Keyboard: A/D or ←/→ move · W/↑/Space jump · J attack
        </p>
        {error ? (
          <p role="alert" style={{ fontSize: 13, lineHeight: 1.5, color: '#fecaca', margin: '12px 0 0' }}>
            PixiJS failed to start: {error}
          </p>
        ) : (
          <div style={chipRowStyle}>
            {stats ? (
              <>
                <span style={chipStyle}>{stats.fps} FPS</span>
                <span style={chipStyle}>{stats.avgMs.toFixed(2)} ms avg</span>
                <span style={chipStyle}>{stats.p95Ms.toFixed(2)} ms p95</span>
                <span style={chipStyle}>{stats.renderer}</span>
                <span style={chipStyle}>{stats.backing} backing</span>
                <span style={chipStyle}>{stats.hits} hits</span>
              </>
            ) : (
              <span style={chipStyle}>Loading textures…</span>
            )}
          </div>
        )}
        <a
          href={`${import.meta.env.BASE_URL}`}
          style={{ display: 'inline-block', marginTop: 14, color: '#fde68a', fontSize: 13, fontWeight: 700 }}
        >
          Back to the Canvas 2D game
        </a>
      </div>

      <div
        style={controlsStyle}
        onPointerLeave={releaseAll}
        onPointerCancel={releaseAll}
        onContextMenu={(e) => e.preventDefault()}
      >
        <button
          type="button"
          aria-label="Move left"
          style={buttonStyle}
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
          style={buttonStyle}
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
          style={buttonStyle}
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
          style={{ ...buttonStyle, background: 'rgba(124,45,18,0.72)' }}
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
