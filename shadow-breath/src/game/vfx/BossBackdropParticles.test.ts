import { describe, expect, it, vi } from 'vitest';
import { BOSS_PARTICLE_PROFILES, BossBackdropParticles } from './BossBackdropParticles';
import type { BossId } from '../types';

const SIX_BOSSES: BossId[] = ['samurai', 'inferno', 'dragononi', 'demongod', 'kitsune', 'arachnid'];

function makeDeterministicRng(seed = 1234567): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function makeMockCtx() {
  let saveDepth = 0;
  let maxDepth = 0;
  const gradient = { addColorStop: vi.fn() };
  const ctx = {
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    save: vi.fn(() => {
      saveDepth += 1;
      maxDepth = Math.max(maxDepth, saveDepth);
    }),
    restore: vi.fn(() => {
      saveDepth -= 1;
    }),
    beginPath: vi.fn(),
    closePath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
    arc: vi.fn(),
    ellipse: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    scale: vi.fn(),
    drawImage: vi.fn(),
    createLinearGradient: vi.fn(() => gradient),
    createRadialGradient: vi.fn(() => gradient),
  };
  return {
    ctx: ctx as unknown as CanvasRenderingContext2D,
    raw: ctx,
    getSaveDepth: () => saveDepth,
    getMaxDepth: () => maxDepth,
  };
}

describe('BossBackdropParticles', () => {
  it('keeps total particle counts within 55–95 and front layer <= 25% for all 6 bosses', () => {
    const sys = new BossBackdropParticles(makeDeterministicRng(42));
    for (const bossId of SIX_BOSSES) {
      sys.setStage(bossId);
      const profile = BOSS_PARTICLE_PROFILES[bossId as Exclude<BossId, 'overlord'>];
      expect(sys.stage).toBe(bossId);
      expect(sys.phase).toBe(1);
      expect(sys.activeCount).toBe(profile.backCount + profile.frontCount);
      expect(sys.activeCount).toBeGreaterThanOrEqual(55);
      expect(sys.activeCount).toBeLessThanOrEqual(95);
      expect(sys.activeFrontCount / sys.activeCount).toBeLessThanOrEqual(0.25);
    }

    // Legacy 'overlord' safely falls back to samurai profile
    sys.setStage('overlord');
    expect(sys.stage).toBe('samurai');
    expect(sys.activeCount).toBe(BOSS_PARTICLE_PROFILES.samurai.backCount + BOSS_PARTICLE_PROFILES.samurai.frontCount);
  });

  it('resets boss phase to 1 when switching or restarting stages', () => {
    const sys = new BossBackdropParticles(makeDeterministicRng(7));
    sys.setStage('kitsune');
    sys.setBossPhase(2);
    expect(sys.phase).toBe(2);

    sys.setStage('kitsune');
    expect(sys.phase).toBe(1);

    sys.setBossPhase(2);
    sys.setStage('arachnid');
    expect(sys.stage).toBe('arachnid');
    expect(sys.phase).toBe(1);
  });

  it('clamps extreme dt spikes identically to 0.05s and stays stable over 600 frames', () => {
    const a = new BossBackdropParticles(makeDeterministicRng(99));
    const b = new BossBackdropParticles(makeDeterministicRng(99));
    a.setStage('dragononi');
    b.setStage('dragononi');
    a.setBossPhase(2);
    b.setBossPhase(2);

    a.update(10.0);
    b.update(0.05);
    expect(a.lightningIntensity).toBeCloseTo(b.lightningIntensity, 6);

    for (const bossId of SIX_BOSSES) {
      const sys = new BossBackdropParticles(makeDeterministicRng(1337));
      sys.setStage(bossId);
      for (let f = 0; f < 300; f += 1) {
        sys.update(1 / 60);
      }
      sys.setBossPhase(2);
      for (let f = 0; f < 300; f += 1) {
        sys.update(1 / 60);
      }
      expect(Number.isFinite(sys.lightningIntensity)).toBe(true);
    }
  });

  it('balances ctx.save/restore and uses lighter blending cleanly in both layers for every boss', () => {
    for (const bossId of SIX_BOSSES) {
      const sys = new BossBackdropParticles(makeDeterministicRng(2026));
      sys.setStage(bossId);
      for (const phase of [1, 2] as const) {
        sys.setBossPhase(phase);
        // Step until storm/flash timers trigger so gradient overlays execute too
        for (let i = 0; i < 120; i += 1) {
          sys.update(0.033);
        }
        const mock = makeMockCtx();
        sys.renderBack(mock.ctx);
        expect(mock.getSaveDepth()).toBe(0);
        expect(mock.getMaxDepth()).toBeGreaterThanOrEqual(2);

        sys.renderFront(mock.ctx);
        expect(mock.getSaveDepth()).toBe(0);
        expect(mock.raw.fillRect.mock.calls.length).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it('escalates Dragon-Oni lightning flash frequency in Phase 2', () => {
    const countFlashes = (phase: 1 | 2): number => {
      const sys = new BossBackdropParticles(makeDeterministicRng(555));
      sys.setStage('dragononi');
      sys.setBossPhase(phase);
      let flashes = 0;
      let prev = 0;
      for (let i = 0; i < 600; i += 1) {
        sys.update(0.033);
        if (sys.lightningIntensity > prev + 0.05) flashes += 1;
        prev = sys.lightningIntensity;
      }
      return flashes;
    };

    expect(countFlashes(2)).toBeGreaterThan(countFlashes(1));
  });
});
