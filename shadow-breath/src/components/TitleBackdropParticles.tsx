import { useEffect, useRef } from 'react';
import type { AmbientParticlesMode } from '../game/graphicsSettings';
import { frameGate } from '../game/frameGate';
import { isCoarseTouchDevice, stabilizeCanvasSize } from '../game/mobilePerf';

type TitleParticleKind =
  | 'ember'
  | 'spiritWisp'
  | 'frostShard'
  | 'cinderStreak'
  | 'ash'
  | 'sakura'
  | 'sakuraDeep';

interface TitleParticle {
  kind: TitleParticleKind;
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
}

const MAX_DT = 0.05;
const EMBER_COLORS = ['#ff3b1f', '#ff6d00', '#fb923c', '#fde047'] as const;
const WISP_COLORS = ['#e0f2fe', '#7dd3fc', '#bae6fd', '#67e8f9'] as const;
const SAKURA_COLORS = ['#ffd9e8', '#ffb9d2', '#f9a8c9', '#ffe7f1', '#fbcfe8'] as const;

const LEGACY_POOL_SPECS: ReadonlyArray<{ kind: TitleParticleKind; count: number }> = [
  { kind: 'ember', count: 36 },
  { kind: 'spiritWisp', count: 20 },
  { kind: 'frostShard', count: 10 },
  { kind: 'cinderStreak', count: 8 },
  { kind: 'ash', count: 10 },
];

/** Title-screen ambience: drifting sakura petals over faint moonlit motes. */
const SAKURA_POOL_SPECS: ReadonlyArray<{ kind: TitleParticleKind; count: number }> = [
  { kind: 'sakura', count: 30 },
  { kind: 'spiritWisp', count: 14 },
  { kind: 'frostShard', count: 6 },
  { kind: 'sakuraDeep', count: 10 },
];

function createEmptyParticle(): TitleParticle {
  return {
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
  };
}

function clampAlpha(value: number, max: number): number {
  if (value <= 0) return 0;
  return value > max ? max : value;
}

function createWispStamps(): HTMLCanvasElement[] {
  return WISP_COLORS.map((color) => {
    const size = 64;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const gctx = canvas.getContext('2d');
    if (gctx) {
      const half = size * 0.5;
      const grad = gctx.createRadialGradient(half, half, 1, half, half, half);
      grad.addColorStop(0, '#f0f9ff');
      grad.addColorStop(0.3, color);
      grad.addColorStop(1, 'rgba(125, 211, 252, 0)');
      gctx.fillStyle = grad;
      gctx.fillRect(0, 0, size, size);
    }
    return canvas;
  });
}

/**
 * One sakura petal: rounded blade with the signature notched tip, base at the
 * bottom. `size` is the half-width, `size2` the length. The horizontal squash
 * oscillates with the particle phase so the petal reads as fluttering/tumbling
 * instead of sliding like a decal.
 */
function drawSakuraPetal(ctx: CanvasRenderingContext2D, p: TitleParticle, color: string): void {
  const wHalf = p.size;
  const len = p.size2;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rotation);
  const flip = Math.cos(p.phase * 1.9);
  ctx.scale(0.3 + 0.7 * Math.abs(flip), 1);
  ctx.beginPath();
  ctx.moveTo(0, len * 0.5);
  ctx.bezierCurveTo(wHalf * 0.95, len * 0.18, wHalf * 0.9, -len * 0.32, wHalf * 0.34, -len * 0.5);
  ctx.lineTo(0, -len * 0.3);
  ctx.lineTo(-wHalf * 0.34, -len * 0.5);
  ctx.bezierCurveTo(-wHalf * 0.9, -len * 0.32, -wHalf * 0.95, len * 0.18, 0, len * 0.5);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function resetParticle(
  p: TitleParticle,
  kind: TitleParticleKind,
  width: number,
  height: number,
  prewarm: boolean,
): void {
  const r = Math.random;
  const scale = Math.max(0.75, Math.min(1.65, width / 1280));
  p.kind = kind;
  p.phase = r() * Math.PI * 2;

  switch (kind) {
    case 'ember':
      // Bias slightly toward the volcanic right/center where Asura & Ren burn
      p.x = (0.18 + r() * 0.86) * width;
      p.y = prewarm ? r() * height : height + 10 + r() * 48;
      p.vx = (r() - 0.52) * 24 * scale;
      p.vy = -(34 + r() * 64) * scale;
      p.size = (1.5 + r() * 2.8) * scale;
      p.size2 = p.size * (2.6 + r() * 1.4);
      p.baseAlpha = 0.42 + r() * 0.46;
      p.maxLife = 4 + r() * 4.5;
      p.life = prewarm ? r() * p.maxLife : p.maxLife;
      p.swayAmp = (16 + r() * 28) * scale;
      p.swayFreq = 1.3 + r() * 1.7;
      p.rotation = 0;
      p.vRot = 0;
      p.colorIndex = Math.floor(r() * EMBER_COLORS.length);
      break;
    case 'spiritWisp':
      // Cool cyan spirit wisps drifting softly across Yuki / Zeko / Lumi
      p.x = (0.04 + r() * 0.92) * width;
      p.y = prewarm ? r() * (height * 0.94) : height * (0.25 + r() * 0.72);
      p.vx = (r() - 0.42) * 18 * scale;
      p.vy = -(8 + r() * 16) * scale;
      p.size = (4.5 + r() * 6.5) * scale;
      p.size2 = p.size * 2.2;
      p.baseAlpha = 0.28 + r() * 0.34;
      p.maxLife = 5.5 + r() * 5.5;
      p.life = prewarm ? r() * p.maxLife : p.maxLife;
      p.swayAmp = (18 + r() * 26) * scale;
      p.swayFreq = 0.8 + r() * 1.1;
      p.rotation = 0;
      p.vRot = 0;
      p.colorIndex = Math.floor(r() * WISP_COLORS.length);
      break;
    case 'frostShard':
      // Tiny rotating ice-crystal motes catching moonlight
      p.x = (0.1 + r() * 0.84) * width;
      p.y = prewarm ? r() * height : -18 - r() * 40;
      p.vx = -(8 + r() * 18) * scale;
      p.vy = (12 + r() * 18) * scale;
      p.size = (2.8 + r() * 3.6) * scale;
      p.size2 = p.size * 1.75;
      p.baseAlpha = 0.34 + r() * 0.34;
      p.maxLife = 8 + r() * 6;
      p.life = prewarm ? r() * p.maxLife : p.maxLife;
      p.swayAmp = (14 + r() * 20) * scale;
      p.swayFreq = 1.1 + r() * 1.0;
      p.rotation = r() * Math.PI * 2;
      p.vRot = (r() < 0.5 ? -1 : 1) * (0.9 + r() * 1.6);
      p.colorIndex = Math.floor(r() * WISP_COLORS.length);
      break;
    case 'cinderStreak':
      // Fast horizontal wind-blown sparks along the fortress horizon
      p.x = prewarm ? r() * width : width + 24 + r() * 90;
      p.y = height * (0.52 + r() * 0.44);
      p.vx = -(120 + r() * 150) * scale;
      p.vy = -(12 + r() * 24) * scale;
      p.size = (1.3 + r() * 1.6) * scale;
      p.size2 = (12 + r() * 18) * scale;
      p.baseAlpha = 0.38 + r() * 0.32;
      p.maxLife = 2.6 + r() * 2.4;
      p.life = prewarm ? r() * p.maxLife : p.maxLife;
      p.swayAmp = (8 + r() * 12) * scale;
      p.swayFreq = 2.8 + r() * 1.8;
      p.rotation = 0;
      p.vRot = 0;
      p.colorIndex = r() < 0.55 ? 1 : 3;
      break;
    case 'ash':
      // Foreground smoky ash flakes for depth
      p.x = r() * width;
      p.y = prewarm ? r() * height : -14 - r() * 32;
      p.vx = -(12 + r() * 18) * scale;
      p.vy = (12 + r() * 16) * scale;
      p.size = (2.2 + r() * 3.4) * scale;
      p.size2 = p.size * 0.58;
      p.baseAlpha = 0.22 + r() * 0.18;
      p.maxLife = 9 + r() * 6;
      p.life = prewarm ? r() * p.maxLife : p.maxLife;
      p.swayAmp = (18 + r() * 20) * scale;
      p.swayFreq = 0.8 + r() * 0.9;
      p.rotation = r() * Math.PI * 2;
      p.vRot = (r() - 0.5) * 1.8;
      p.colorIndex = 0;
      break;
    case 'sakura':
      // Petals let go from the wisteria branches up top, fluttering down
      p.x = (r() * 1.06 - 0.03) * width;
      p.y = prewarm ? r() * height : -16 - r() * 70;
      p.vx = (-14 + r() * 20) * scale;
      p.vy = (16 + r() * 22) * scale;
      p.size = (3.2 + r() * 3.4) * scale;
      p.size2 = p.size * (2.1 + r() * 0.7);
      p.baseAlpha = 0.5 + r() * 0.4;
      p.maxLife = 10 + r() * 7;
      p.life = prewarm ? r() * p.maxLife : p.maxLife;
      p.swayAmp = (22 + r() * 34) * scale;
      p.swayFreq = 0.9 + r() * 1.1;
      p.rotation = r() * Math.PI * 2;
      p.vRot = (r() - 0.5) * 1.6;
      p.colorIndex = Math.floor(r() * SAKURA_COLORS.length);
      break;
    case 'sakuraDeep':
      // Near-camera petals: bigger, faster, softer — foreground depth layer
      p.x = (r() * 1.08 - 0.04) * width;
      p.y = prewarm ? r() * height : -24 - r() * 80;
      p.vx = (-18 + r() * 24) * scale;
      p.vy = (22 + r() * 26) * scale;
      p.size = (6 + r() * 6) * scale;
      p.size2 = p.size * (2.0 + r() * 0.8);
      p.baseAlpha = 0.26 + r() * 0.28;
      p.maxLife = 8 + r() * 6;
      p.life = prewarm ? r() * p.maxLife : p.maxLife;
      p.swayAmp = (26 + r() * 36) * scale;
      p.swayFreq = 0.7 + r() * 0.9;
      p.rotation = r() * Math.PI * 2;
      p.vRot = (r() - 0.5) * 1.4;
      p.colorIndex = Math.floor(r() * SAKURA_COLORS.length);
      break;
  }

  p.alpha = p.baseAlpha;
}

/**
 * Lightweight, zero-GC atmospheric particle overlay for the Home / Title screen.
 * Default set matches the volcanic unlock overlays (embers, cinder streaks, ash);
 * `sakura` swaps in drifting petals + faint moonlit motes for the title screen.
 */
export function TitleBackdropParticles({
  mode = 'full',
  sakura = false,
}: { mode?: AmbientParticlesMode; sakura?: boolean } = {}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (mode === 'off') return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const prefersReduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const wispStamps = createWispStamps();
    const scale = mode === 'low' ? 0.45 : 1;
    const scaledSpecs = (sakura ? SAKURA_POOL_SPECS : LEGACY_POOL_SPECS).map((spec) => ({
      kind: spec.kind,
      count: Math.max(1, Math.round(spec.count * scale)),
    }));
    const pool: TitleParticle[] = [];
    for (const spec of scaledSpecs) {
      for (let i = 0; i < spec.count; i += 1) {
        pool.push(createEmptyParticle());
      }
    }

    let width = Math.max(1, window.innerWidth);
    let height = Math.max(1, window.innerHeight);
    let elapsed = 0;
    let initialized = false;

    // Mobile/tablet Android: cap at 30fps and DPR 1.5 (desktop unchanged at
    // display rate / DPR 2). The title screen idles for minutes before a run;
    // at 120Hz this canvas alone was a measurable battery/heat drain.
    const isMobileTouch = isCoarseTouchDevice();
    // Desktop: 240ms cap = effectively display rate (unchanged). Mobile: 30fps.
    const frameIntervalMs = isMobileTouch ? 1000 / 30 : 1000 / 240;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const nextW = Math.max(1, Math.round(rect.width || window.innerWidth));
      const nextH = Math.max(1, Math.round(rect.height || window.innerHeight));
      const dpr = Math.min(isMobileTouch ? 1.5 : 2, window.devicePixelRatio || 1);
      width = nextW;
      height = nextH;
      // Never assign the same backing size back: canvas.width assignment
      // clears the bitmap even when the value is unchanged, so a repeat
      // ResizeObserver tick (dynamic toolbar jitter) flashed the particles
      // blank for a frame. Mobile sizes also snap/stick within 20px.
      const stable = stabilizeCanvasSize(
        canvas.width,
        canvas.height,
        Math.round(nextW * dpr),
        Math.round(nextH * dpr),
        isMobileTouch,
      );
      if (canvas.width !== stable.width || canvas.height !== stable.height) {
        canvas.width = stable.width;
        canvas.height = stable.height;
      }
      ctx.setTransform(stable.width / nextW, 0, 0, stable.height / nextH, 0, 0);

      if (!initialized) {
        let idx = 0;
        for (const spec of scaledSpecs) {
          for (let i = 0; i < spec.count; i += 1, idx += 1) {
            resetParticle(pool[idx], spec.kind, width, height, true);
          }
        }
        initialized = true;
      }
    };

    const step = (dt: number) => {
      elapsed += dt;
      for (let i = 0; i < pool.length; i += 1) {
        const p = pool[i];
        p.phase += p.swayFreq * dt;
        p.life -= dt;

        switch (p.kind) {
          case 'ember': {
            p.x += (p.vx + Math.sin(p.phase) * p.swayAmp) * dt;
            p.y += p.vy * dt;
            const fade = Math.min(1, p.life / 0.75, (p.maxLife - p.life) / 0.35);
            p.alpha = clampAlpha(p.baseAlpha * fade, 0.92);
            if (p.life <= 0 || p.y < -20 || p.x < -24 || p.x > width + 24) {
              resetParticle(p, p.kind, width, height, false);
            }
            break;
          }
          case 'spiritWisp': {
            p.x += (p.vx + Math.sin(p.phase) * p.swayAmp) * dt;
            p.y += (p.vy + Math.cos(p.phase * 0.85) * 9) * dt;
            const pulse = 0.72 + Math.sin(p.phase * 2.1) * 0.28;
            const fade = Math.min(1, p.life / 1.0, (p.maxLife - p.life) / 0.55);
            p.alpha = clampAlpha(p.baseAlpha * pulse * fade, 0.78);
            if (p.life <= 0 || p.y < -30 || p.x < -30 || p.x > width + 30) {
              resetParticle(p, p.kind, width, height, false);
            }
            break;
          }
          case 'frostShard': {
            p.x += (p.vx + Math.sin(p.phase) * p.swayAmp) * dt;
            p.y += p.vy * dt;
            p.rotation += p.vRot * dt;
            const fade = Math.min(1, p.life / 1.0, (p.maxLife - p.life) / 0.4);
            p.alpha = clampAlpha(p.baseAlpha * fade, 0.72);
            if (p.life <= 0 || p.y > height + 24 || p.x < -28) {
              resetParticle(p, p.kind, width, height, false);
            }
            break;
          }
          case 'cinderStreak': {
            p.x += p.vx * dt;
            p.y += (p.vy + Math.sin(p.phase) * p.swayAmp) * dt;
            const fade = Math.min(1, p.life / 0.45);
            p.alpha = clampAlpha(p.baseAlpha * fade, 0.72);
            if (p.life <= 0 || p.x < -40) {
              resetParticle(p, p.kind, width, height, false);
            }
            break;
          }
          case 'ash': {
            p.x += (p.vx + Math.sin(p.phase) * p.swayAmp) * dt;
            p.y += p.vy * dt;
            p.rotation += p.vRot * dt;
            const fade = Math.min(1, p.life / 1.0, (p.maxLife - p.life) / 0.4);
            p.alpha = clampAlpha(p.baseAlpha * fade, 0.44);
            if (p.life <= 0 || p.y > height + 24 || p.x < -36) {
              resetParticle(p, p.kind, width, height, false);
            }
            break;
          }
          case 'sakura': {
            p.x += (p.vx + Math.sin(p.phase) * p.swayAmp) * dt;
            p.y += (p.vy + Math.sin(p.phase * 1.3) * 5) * dt;
            p.rotation += p.vRot * dt;
            const fade = Math.min(1, p.life / 1.2, (p.maxLife - p.life) / 0.8);
            p.alpha = clampAlpha(p.baseAlpha * fade, 0.88);
            if (p.life <= 0 || p.y > height + 28 || p.x < -48 || p.x > width + 48) {
              resetParticle(p, p.kind, width, height, false);
            }
            break;
          }
          case 'sakuraDeep': {
            p.x += (p.vx + Math.sin(p.phase) * p.swayAmp) * dt;
            p.y += (p.vy + Math.sin(p.phase * 1.3) * 6) * dt;
            p.rotation += p.vRot * dt;
            const fade = Math.min(1, p.life / 1.0, (p.maxLife - p.life) / 0.7);
            p.alpha = clampAlpha(p.baseAlpha * fade, 0.5);
            if (p.life <= 0 || p.y > height + 32 || p.x < -56 || p.x > width + 56) {
              resetParticle(p, p.kind, width, height, false);
            }
            break;
          }
        }
      }
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      // Subtle breathing volcanic glow along the bottom horizon
      const pulse = 0.055 + Math.sin(elapsed * 1.9) * 0.018;
      const hazeH = Math.min(260, height * 0.34);
      const haze = ctx.createLinearGradient(0, height - hazeH, 0, height);
      haze.addColorStop(0, 'rgba(255, 76, 0, 0)');
      haze.addColorStop(0.65, `rgba(255, 92, 0, ${(pulse * 0.5).toFixed(3)})`);
      haze.addColorStop(1, `rgba(255, 132, 34, ${pulse.toFixed(3)})`);
      ctx.fillStyle = haze;
      ctx.fillRect(0, height - hazeH, width, hazeH);

      // Normal pass: sakura petals (background layer) / legacy ash flakes
      ctx.save();
      for (let i = 0; i < pool.length; i += 1) {
        const p = pool[i];
        if (p.alpha <= 0.01) continue;
        if (p.kind === 'sakura') {
          ctx.globalAlpha = p.alpha;
          drawSakuraPetal(ctx, p, SAKURA_COLORS[p.colorIndex] ?? SAKURA_COLORS[0]);
        } else if (p.kind === 'ash') {
          ctx.globalAlpha = p.alpha;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.fillStyle = '#18181b';
          ctx.fillRect(-p.size, -p.size2, p.size * 2, p.size2 * 2);
          ctx.restore();
        }
      }
      ctx.restore();

      // Additive pass: embers, spirit wisps, frost shards, cinder streaks
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < pool.length; i += 1) {
        const p = pool[i];
        if (p.alpha <= 0.01 || p.kind === 'ash') continue;
        ctx.globalAlpha = p.alpha;

        if (p.kind === 'ember') {
          const color = EMBER_COLORS[p.colorIndex];
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = color;
          ctx.lineWidth = p.size * 0.65;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - Math.sin(p.phase) * 3.5, p.y + p.size2);
          ctx.stroke();
        } else if (p.kind === 'spiritWisp') {
          const stamp = wispStamps[p.colorIndex] ?? wispStamps[0];
          const drawSize = p.size * 4.4;
          ctx.drawImage(stamp, p.x - drawSize * 0.5, p.y - drawSize * 0.5, drawSize, drawSize);
        } else if (p.kind === 'frostShard') {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.beginPath();
          ctx.moveTo(0, -p.size2 * 0.6);
          ctx.lineTo(p.size * 0.52, 0);
          ctx.lineTo(0, p.size2 * 0.6);
          ctx.lineTo(-p.size * 0.52, 0);
          ctx.closePath();
          ctx.fillStyle = WISP_COLORS[p.colorIndex];
          ctx.fill();
          ctx.restore();
        } else if (p.kind === 'cinderStreak') {
          ctx.strokeStyle = EMBER_COLORS[p.colorIndex];
          ctx.lineWidth = p.size;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + p.size2, p.y + 1.8);
          ctx.stroke();
        }
      }
      ctx.restore();

      // Foreground sakura petals drifting nearest the camera
      ctx.save();
      for (let i = 0; i < pool.length; i += 1) {
        const p = pool[i];
        if (p.kind !== 'sakuraDeep' || p.alpha <= 0.01) continue;
        ctx.globalAlpha = p.alpha;
        drawSakuraPetal(ctx, p, SAKURA_COLORS[p.colorIndex] ?? SAKURA_COLORS[0]);
      }
      ctx.restore();
    };

    resize();
    draw();

    const resizeObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(() => {
      resize();
      if (prefersReduced) draw();
    }) : null;
    resizeObserver?.observe(canvas);

    if (prefersReduced) {
      return () => {
        resizeObserver?.disconnect();
      };
    }

    let rafId = 0;
    let lastTime = performance.now();
    let frameDueAt = 0;

    const tick = (now: number) => {
      if (!document.hidden) {
        // Mobile/tablet Android repaints at most 30×/s (frameGate keeps the
        // average locked on 90/120Hz displays); desktop keeps display rate.
        const gate = frameGate(frameDueAt, now, frameIntervalMs);
        frameDueAt = gate.dueAt;
        if (gate.draw) {
          const rawDt = (now - lastTime) * 0.001;
          const dt = rawDt > 0 ? (rawDt > MAX_DT ? MAX_DT : rawDt) : 0;
          if (dt > 0) {
            step(dt);
            draw();
          }
          lastTime = now;
        }
      } else {
        lastTime = now;
        frameDueAt = 0;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
    };
  }, [mode, sakura]);

  if (mode === 'off') return null;
  return <canvas ref={canvasRef} className="title-particles" aria-hidden="true" />;
}
