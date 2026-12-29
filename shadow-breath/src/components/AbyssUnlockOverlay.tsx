import { useEffect, useRef, type CSSProperties } from 'react';
import type { AudioManager } from '../audio';
import { assetUrl } from '../game/assets';
import { ABYSS_WAVE_COUNT, STORY_CHAPTERS, BACKGROUNDS } from '../game/config';
import { DIFFICULTY_CONFIG, DIFFICULTY_ORDER, type DifficultyId } from '../game/difficulty';
import type { AmbientParticlesMode } from '../game/graphicsSettings';
import { TitleBackdropParticles } from './TitleBackdropParticles';

interface AbyssUnlockOverlayProps {
  /** Story chapter just cleared (reserved for future use). */
  stage?: number;
  /** Tier whose Chapter VI clear opened the Abyss — the overlay speaks for it. */
  difficulty: DifficultyId;
  audio?: AudioManager;
  ambientParticles?: AmbientParticlesMode;
  onDismiss: () => void;
  onEnterAbyss: () => void;
}

const CREST_SRC = assetUrl('ui/crest-abyss.webp');

/**
 * Abyss now follows Chapter VI on every tier, so the overlay names the tier that
 * actually broke its six seals instead of always announcing Hell.
 */
function copyFor(difficulty: DifficultyId) {
  return {
    kicker: `${DIFFICULTY_CONFIG[difficulty].label} Cleared · ${STORY_CHAPTERS} / ${STORY_CHAPTERS} Lords Broken`,
    subtitle: 'The six seals break. Face the sovereign.',
  };
}

/** Abyss-mode specific metrics shown on the unlock overlay. */
const ABYSS_METRICS = [
  {
    label: 'Waves',
    value: String(ABYSS_WAVE_COUNT),
    delta: '6 minified lords · 1 finale',
    fill: 1,
    delay: '0.46s',
  },
  {
    label: 'Finale',
    value: 'Kurokage',
    delta: '3-phase · Six-Seal Demon Lord',
    fill: 1,
    delay: '0.56s',
  },
  {
    label: 'Reward',
    value: 'Best Time',
    delta: 'Recorded in SaveData',
    fill: 0.85,
    delay: '0.66s',
  },
] as const;

export function AbyssUnlockOverlay({
  stage: _stage,
  difficulty,
  audio,
  ambientParticles = 'full',
  onDismiss,
  onEnterAbyss,
}: AbyssUnlockOverlayProps) {
  const ctaRef = useRef<HTMLButtonElement>(null);
  const playedAudioRef = useRef(false);

  const copy = copyFor(difficulty);
  // The Throne of the Six Seals arena — the Abyss finale backdrop — gives
  // the unlock its own cinematic atmosphere rather than a story-stage backdrop.
  const backdropFile = BACKGROUNDS.throneOfSixSeals.file;
  const titleId = 'aunlock-title-abyss';

  useEffect(() => {
    if (!playedAudioRef.current) {
      playedAudioRef.current = true;
      audio?.playAbyssUnlock();
    }
  }, [audio]);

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
        onEnterAbyss();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onDismiss, onEnterAbyss]);

  return (
    <div
      className="dunlock-overlay is-abyss"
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
                src={CREST_SRC}
                alt=""
                className="dunlock-crest-img"
                draggable={false}
              />
            </div>

            <div className="dunlock-heading">
              <div className="dunlock-kicker">{copy.kicker}</div>
              <h2 id={titleId} className="dunlock-title">
                Abyss Mode Unlocked
              </h2>
              <p className="dunlock-subtitle">{copy.subtitle}</p>
            </div>
          </div>

          <section className="dunlock-metrics" aria-label="Abyss mode overview">
            {ABYSS_METRICS.map((metric) => (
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
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
              {DIFFICULTY_ORDER.map((tier) => (
                <span key={tier} style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                  <span
                    className={`dunlock-tier-step ${tier === difficulty ? 'is-cleared' : 'is-locked'}`}
                  >
                    {DIFFICULTY_CONFIG[tier].badge}
                  </span>
                  <span className="dunlock-tier-arrow" />
                </span>
              ))}
              <span className="dunlock-tier-step is-unlocked">ABYSS</span>
            </span>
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
              onClick={() => onEnterAbyss()}
            >
              <span>Enter the Abyss</span>
              <span aria-hidden="true">→</span>
            </button>
          </footer>
        </div>
      </div>
    </div>
  );
}
