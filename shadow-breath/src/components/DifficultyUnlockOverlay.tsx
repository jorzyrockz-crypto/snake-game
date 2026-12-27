import { useEffect, useRef, type CSSProperties } from 'react';
import type { AudioManager } from '../audio';
import { assetUrl } from '../game/assets';
import { STORY_CHAPTERS, backdropForStage } from '../game/config';
import { DIFFICULTY_CONFIG, DIFFICULTY_ORDER, type DifficultyId } from '../game/difficulty';
import type { AmbientParticlesMode } from '../game/graphicsSettings';
import { TitleBackdropParticles } from './TitleBackdropParticles';

export type UnlockableDifficulty = Exclude<DifficultyId, 'easy'>;

interface DifficultyUnlockOverlayProps {
  unlockedDifficulty: UnlockableDifficulty;
  /** Story chapter just cleared (drives blurred atmospheric backdrop art). */
  stage: number;
  audio?: AudioManager;
  ambientParticles?: AmbientParticlesMode;
  onDismiss: () => void;
  onEnterDifficulty: (difficulty: UnlockableDifficulty) => void;
}

const CREST_SRC: Readonly<Record<UnlockableDifficulty, string>> = {
  normal: assetUrl('ui/crest-normal.webp'),
  hell: assetUrl('ui/crest-hell.webp'),
};

const TIER_COPY: Readonly<Record<UnlockableDifficulty, { kicker: string; subtitle: string }>> = {
  normal: {
    kicker: `Easy Cleared · ${STORY_CHAPTERS} / ${STORY_CHAPTERS} Chapters`,
    subtitle: 'The night sharpens. True trials await.',
  },
  hell: {
    kicker: `Easy & Normal Mastered · ${STORY_CHAPTERS * 6} / ${STORY_CHAPTERS * 6} Stars`,
    subtitle: 'No mercy remains. Enter the crimson descent.',
  },
};

function waveRangeFor(difficulty: DifficultyId): string {
  const counts = Object.values(DIFFICULTY_CONFIG[difficulty].storyWaves).map((waves) => waves.length);
  const min = Math.min(...counts);
  const max = Math.max(...counts);
  return min === max ? `${min} waves` : `${min}–${max} waves`;
}

function pctDelta(next: number, prev: number): string {
  const pct = Math.round(((next - prev) / prev) * 100);
  return pct >= 0 ? `+${pct}%` : `${pct}%`;
}

export function DifficultyUnlockOverlay({
  unlockedDifficulty,
  stage,
  audio,
  ambientParticles = 'full',
  onDismiss,
  onEnterDifficulty,
}: DifficultyUnlockOverlayProps) {
  const ctaRef = useRef<HTMLButtonElement>(null);
  const playedAudioRef = useRef(false);

  const isHell = unlockedDifficulty === 'hell';
  const cfg = DIFFICULTY_CONFIG[unlockedDifficulty];
  const prevId: DifficultyId = isHell ? 'normal' : 'easy';
  const prevCfg = DIFFICULTY_CONFIG[prevId];
  const copy = TIER_COPY[unlockedDifficulty];
  const backdropFile = backdropForStage(stage, 'story').file;
  const maxTierFill = isHell ? 1 : 0.72;
  const titleId = `dunlock-title-${unlockedDifficulty}`;

  useEffect(() => {
    if (!playedAudioRef.current) {
      playedAudioRef.current = true;
      audio?.playDifficultyUnlock(unlockedDifficulty);
    }
  }, [audio, unlockedDifficulty]);

  useEffect(() => {
    ctaRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onDismiss();
      } else if (event.key === 'Enter') {
        event.preventDefault();
        event.stopPropagation();
        onEnterDifficulty(unlockedDifficulty);
      }
    };
    // Capture phase ensures ResultsScreen's Enter shortcut cannot fire underneath.
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onDismiss, onEnterDifficulty, unlockedDifficulty]);

  const metrics = [
    {
      label: 'Enemy HP',
      value: `×${cfg.enemyHpMul.toFixed(1)}`,
      delta: `${pctDelta(cfg.enemyHpMul, prevCfg.enemyHpMul)} vs ${prevCfg.label}`,
      fill: Math.min(1, cfg.enemyHpMul / DIFFICULTY_CONFIG.hell.enemyHpMul),
      delay: '0.46s',
    },
    {
      label: 'Enemy Damage',
      value: `×${cfg.enemyDmgMul.toFixed(1)}`,
      delta: `${pctDelta(cfg.enemyDmgMul, prevCfg.enemyDmgMul)} vs ${prevCfg.label}`,
      fill: Math.min(1, cfg.enemyDmgMul / DIFFICULTY_CONFIG.hell.enemyDmgMul),
      delay: '0.56s',
    },
    {
      label: 'Boss & Waves',
      value: `×${cfg.bossHpMul.toFixed(1)}`,
      delta: waveRangeFor(unlockedDifficulty),
      fill: maxTierFill,
      delay: '0.66s',
    },
  ];

  const unlockedIdx = DIFFICULTY_ORDER.indexOf(unlockedDifficulty);

  return (
    <div
      className={`dunlock-overlay${isHell ? ' is-hell' : ' is-normal'}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div
        className="dunlock-backdrop-art"
        style={{ backgroundImage: `url("${assetUrl(backdropFile)}")` }}
        aria-hidden="true"
      />
      <div className="dunlock-veil" aria-hidden="true" />
      <div className="dunlock-particles" aria-hidden="true">
        <TitleBackdropParticles mode={ambientParticles} />
      </div>
      <div className="dunlock-pulse-ring" aria-hidden="true" />

      <div className="dunlock-scroll">
        <div className="dunlock-stage">
          <div className="dunlock-hero">
            <div className="dunlock-crest-stage" aria-hidden="true">
              <span className="dunlock-orbit-ring" />
              <span className="dunlock-crest-halo" />
              <img
                src={CREST_SRC[unlockedDifficulty]}
                alt=""
                className="dunlock-crest-img"
                draggable={false}
              />
            </div>

            <div className="dunlock-heading">
              <div className="dunlock-kicker">{copy.kicker}</div>
              <h2 id={titleId} className="dunlock-title">
                {cfg.label} Mode Unlocked
              </h2>
              <p className="dunlock-subtitle">{copy.subtitle}</p>
            </div>
          </div>

          <section className="dunlock-metrics" aria-label={`${cfg.label} mode scaling`}>
            {metrics.map((metric) => (
              <div className="dunlock-metric" key={metric.label}>
                <span className="dunlock-metric-label">{metric.label}</span>
                <div className="dunlock-metric-row">
                  <span className="dunlock-metric-value">{metric.value}</span>
                  <span className="dunlock-metric-delta">{metric.delta}</span>
                </div>
                <div
                  className="dunlock-track"
                  aria-hidden="true"
                  style={
                    {
                      '--dunlock-fill': metric.fill.toFixed(3),
                      '--dunlock-delay': metric.delay,
                    } as CSSProperties
                  }
                >
                  <span className="dunlock-track-fill">
                    <i className="dunlock-track-spark" />
                  </span>
                </div>
              </div>
            ))}
          </section>

          <div className="dunlock-tier-trail" aria-hidden="true">
            {DIFFICULTY_ORDER.map((tierId, idx) => (
              <span key={tierId} style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                {idx > 0 && <span className="dunlock-tier-arrow" />}
                <span
                  className={`dunlock-tier-step${
                    idx < unlockedIdx
                      ? ' is-cleared'
                      : idx === unlockedIdx
                        ? ' is-unlocked'
                        : ' is-locked'
                  }`}
                >
                  {DIFFICULTY_CONFIG[tierId].badge}
                </span>
              </span>
            ))}
          </div>

          <footer className="dunlock-actions">
            <button
              type="button"
              className="dunlock-link"
              data-sfx="toggle"
              onClick={onDismiss}
            >
              View Results
            </button>
            <button
              ref={ctaRef}
              type="button"
              className="dunlock-cta"
              data-sfx="cta"
              onClick={() => onEnterDifficulty(unlockedDifficulty)}
            >
              <span>Enter {cfg.label} Mode</span>
              <span aria-hidden="true">→</span>
            </button>
          </footer>
        </div>
      </div>
    </div>
  );
}
