import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { AssetLibrary } from '../game/assets';
import { sampleCurvedPath, type Point2D } from '../game/mapJourney';
import { drawCharacterPreview } from '../game/renderer';
import type { CharacterId } from '../game/types';

export interface WorldMapHeroRunnerProps {
  char: CharacterId;
  assets: AssetLibrary;
  from: Point2D;
  to: Point2D;
  /** Exact SVG `d` string from TERRAIN_PATHS when available so the hero hugs rivers & valleys. */
  pathD?: string | null;
  /** True when actively running a post-dungeon victory journey. */
  traveling: boolean;
  /** True to show the celebrate pose after arrival or on single-chapter clear. */
  celebrating: boolean;
  durationMs?: number;
  onArrival?: () => void;
}

function easeInOutQuad(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

export function WorldMapHeroRunner({
  char,
  assets,
  from,
  to,
  pathD,
  traveling,
  celebrating,
  durationMs = 1600,
  onArrival,
}: WorldMapHeroRunnerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pathElRef = useRef<SVGPathElement | null>(null);
  const arrivedRef = useRef(false);
  const [pos, setPos] = useState<Point2D>(traveling ? from : to);
  const [facingLeft, setFacingLeft] = useState(false);

  // Build an off-DOM SVGPathElement to sample the exact hand-traced TERRAIN_PATHS curve.
  useEffect(() => {
    if (!pathD || typeof document === 'undefined') {
      pathElRef.current = null;
      return;
    }
    const el = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    el.setAttribute('d', pathD);
    pathElRef.current = el;
  }, [pathD]);

  useEffect(() => {
    arrivedRef.current = false;
    if (!traveling) {
      setPos(to);
      setFacingLeft(false);
    } else {
      setPos(from);
    }
  }, [traveling, from.x, from.y, to.x, to.y]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let rafId = 0;
    const startTs = performance.now();
    let lastDrawTs = 0;
    const isTouch = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
    const minFrameMs = isTouch ? 33 : 16;

    const samplePoint = (t: number): Point2D => {
      const pathEl = pathElRef.current;
      if (pathEl) {
        try {
          const totalLen = pathEl.getTotalLength();
          if (totalLen > 0) {
            const pt = pathEl.getPointAtLength(totalLen * t);
            return { x: pt.x, y: pt.y };
          }
        } catch {
          // fall through to quadratic fallback
        }
      }
      return sampleCurvedPath(from, to, t);
    };

    const tick = (now: number) => {
      rafId = window.requestAnimationFrame(tick);
      if (now - lastDrawTs < minFrameMs) return;
      lastDrawTs = now;

      const elapsedMs = now - startTs;
      const elapsedSec = elapsedMs / 1000;
      let pose: 'running' | 'celebrate' | 'spotlight' = celebrating ? 'celebrate' : 'spotlight';

      if (traveling && !arrivedRef.current) {
        const rawT = Math.min(1, elapsedMs / Math.max(100, durationMs));
        const easedT = easeInOutQuad(rawT);
        const cur = samplePoint(easedT);
        const ahead = samplePoint(Math.min(1, easedT + 0.02));
        if (Math.abs(ahead.x - cur.x) > 0.05) {
          setFacingLeft(ahead.x < cur.x);
        }
        setPos(cur);
        pose = 'running';

        if (rawT >= 1) {
          arrivedRef.current = true;
          onArrival?.();
        }
      } else if (traveling && arrivedRef.current) {
        pose = 'celebrate';
      }

      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const cssW = 80;
      const cssH = 80;
      if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
        canvas.width = Math.round(cssW * dpr);
        canvas.height = Math.round(cssH * dpr);
      }

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);

      // Soft contact shadow directly under boots
      ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
      ctx.beginPath();
      ctx.ellipse(cssW / 2, cssH - 9, 17, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Trailing sakura dust puffs while sprinting
      if (pose === 'running') {
        for (let i = 0; i < 3; i += 1) {
          const p = (elapsedSec * 3.5 + i * 0.33) % 1;
          ctx.fillStyle = i % 2 === 0
            ? `rgba(249, 168, 212, ${(0.65 * (1 - p)).toFixed(3)})`
            : `rgba(246, 213, 138, ${(0.55 * (1 - p)).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(cssW / 2 - 12 - p * 18, cssH - 12 - p * 10, 2.2 + p * 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (facingLeft) {
        ctx.translate(cssW, 0);
        ctx.scale(-1, 1);
      }

      drawCharacterPreview(ctx, char, assets, elapsedMs, 'full', undefined, pose, null);
      ctx.restore();
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [assets, celebrating, char, durationMs, facingLeft, from, onArrival, to, traveling]);

  return (
    <div
      className={`wmap-hero-runner${traveling ? ' is-running' : ' is-docked'}${pos.x > 74 ? ' is-dock-left' : ''}${celebrating ? ' is-celebrating' : ''}`}
      style={{
        left: `${pos.x}%`,
        top: `${pos.y}%`,
      } as CSSProperties}
      aria-hidden="true"
    >
      <span className="wmap-hero-pedestal" />
      <canvas ref={canvasRef} className="wmap-hero-runner-canvas" width={80} height={80} />
    </div>
  );
}
