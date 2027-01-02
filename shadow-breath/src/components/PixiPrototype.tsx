import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Application, Assets, Graphics, Rectangle, Sprite, Texture, Ticker } from 'pixi.js';

/**
 * Isolated PixiJS renderer proof-of-concept (`?pixi-prototype=1`).
 *
 * Deliberately tiny scope, per the "just 1 hero + 1 stage" brief: one full-res
 * stage backdrop and Ren's idle animation, rendered by PixiJS (WebGL2 by
 * default, WebGPU with `&renderer=webgpu`). The shipping Canvas 2D renderer is
 * not touched — this page exists only to verify the GPU path, asset loading,
 * scaling sharpness, and frame pacing before any real migration is considered.
 */
const STAGE_URL = `${import.meta.env.BASE_URL}resources/boss-1-shrine-backdrop.webp`;
const HERO_URL = `${import.meta.env.BASE_URL}resources/ren-flame-striker-spritesheet-v3.webp`;

interface PrototypeStats {
  fps: number;
  avgMs: number;
  p95Ms: number;
  renderer: string;
  backing: string;
}

const rootStyle: CSSProperties = {
  position: 'fixed',
  inset: 0,
  overflow: 'hidden',
  background: '#070b16',
  color: '#f8fafc',
  fontFamily: 'system-ui, -apple-system, sans-serif',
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

export default function PixiPrototype() {
  const mountRef = useRef<HTMLDivElement>(null);
  const [stats, setStats] = useState<PrototypeStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let app: Application | undefined;
    let tick: ((ticker: Ticker) => void) | undefined;
    let layout: (() => void) | undefined;
    const samples: number[] = [];
    let lastStatsAt = 0;

    async function init() {
      try {
        const mount = mountRef.current;
        if (!mount) return;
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

        const hero = new Sprite(frameTextures[0]);
        hero.anchor.set(0.5, 1);
        app.stage.addChild(hero);

        let heroBase = { x: 0, y: 0 };
        layout = () => {
          if (!app || !hero) return;
          const w = app.screen.width;
          const h = app.screen.height;
          const cover = Math.max(w / stageTexture.width, h / stageTexture.height);
          stage.scale.set(cover);
          stage.position.set(w / 2, h / 2);

          const heroHeight = Math.min(h * 0.58, 600);
          const scale = heroHeight / cellH;
          hero.scale.set(scale);
          heroBase = { x: w * 0.5, y: h * 0.86 };
          hero.position.set(heroBase.x, heroBase.y);

          const heroWidth = cellW * scale;
          shadow.clear();
          shadow.ellipse(0, 0, heroWidth * 0.34, heroWidth * 0.07).fill({ color: 0x000000, alpha: 0.32 });
          shadow.position.set(heroBase.x, heroBase.y + 10);
        };
        layout();
        window.addEventListener('resize', layout);

        let currentFrame = -1;
        tick = (ticker: Ticker) => {
          const t = ticker.lastTime / 1000;
          const frame = Math.floor(ticker.lastTime / 150) % frameTextures.length;
          if (frame !== currentFrame) {
            currentFrame = frame;
            hero.texture = frameTextures[frame];
          }
          hero.position.x = heroBase.x + Math.sin(t * 0.9) * 10;
          hero.position.y = heroBase.y + Math.sin(t * 2.2) * 5;
          shadow.position.x = hero.position.x;

          samples.push(ticker.deltaMS);
          if (samples.length > 300) samples.shift();
          const now = performance.now();
          if (app && now - lastStatsAt > 500 && samples.length > 10) {
            lastStatsAt = now;
            const sorted = [...samples].sort((a, b) => a - b);
            const avg = samples.reduce((sum, ms) => sum + ms, 0) / samples.length;
            const p95 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))] ?? avg;
            setStats({
              fps: Math.round(1000 / Math.max(avg, 0.01)),
              avgMs: avg,
              p95Ms: p95,
              renderer: String((app.renderer as { type?: unknown }).type ?? preference),
              backing: `${app.renderer.width}×${app.renderer.height}`,
            });
          }
        };
        app.ticker.add(tick);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err));
      }
    }

    void init();
    return () => {
      cancelled = true;
      if (layout) window.removeEventListener('resize', layout);
      if (app && tick) app.ticker.remove(tick);
      if (app) app.destroy({ removeView: true });
      void Assets.unload([STAGE_URL, HERO_URL]).catch(() => undefined);
    };
  }, []);

  return (
    <div style={rootStyle}>
      <div ref={mountRef} style={mountStyle} aria-label="PixiJS prototype: Ren on the shrine stage" />
      <div style={overlayStyle}>
        <div style={eyebrowStyle}>PixiJS prototype</div>
        <h1 style={{ fontFamily: 'Georgia, serif', fontWeight: 500, fontSize: 30, margin: '8px 0' }}>Ren · Shrine stage</h1>
        <p style={{ fontSize: 13, lineHeight: 1.55, color: 'rgba(203,213,225,0.85)', margin: 0 }}>
          One hero, one stage. The live Canvas 2D game is untouched — this page only proves the PixiJS GPU path,
          texture loading, scaling sharpness, and frame pacing.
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
    </div>
  );
}
