import { assetUrl, type AssetLibrary } from '../game/assets';
import {
  SURVIVAL_ARENA_BLURBS,
  SURVIVAL_ARENA_NAMES,
  backdropForStage,
  stageRewardScale,
  survivalArenaBlurbFor,
  survivalArenaNameFor,
  survivalStartWaveForArena,
} from '../game/config';
import { DIFFICULTY_CONFIG, type DifficultyId } from '../game/difficulty';

interface SurvivalSelectorPanelProps {
  difficulty: DifficultyId;
  /** Arena the run will enter at (arena n = wave n). */
  selectedWave: number;
  /** Deepest wave this save has reached, for the rail's progress mark. */
  bestWave?: number;
  assets: AssetLibrary;
  onSelectWave: (wave: number) => void;
  onStartWave: (wave: number) => void;
  onBackToHunter: () => void;
}

/** The six arenas, in the order the endless mode cycles them. */
const ARENAS = SURVIVAL_ARENA_NAMES.map((_, index) => index + 1);

function pad2(value: number): string {
  return String(Math.max(1, Math.floor(value))).padStart(2, '0');
}

/**
 * Survival's "chapter select": the arena ladder.
 *
 * Survival has no chapters — it has six arenas that cycle every six waves, so
 * arena *n* simply **is** wave *n*. Nothing here is invented: picking the Eclipse
 * Crucible starts a run at wave 6, in that arena, against wave-6 demons, and the
 * tile says so rather than pretending the choice is cosmetic.
 */
export function SurvivalSelectorPanel({
  difficulty,
  selectedWave,
  bestWave = 0,
  onSelectWave,
  onStartWave,
  onBackToHunter,
}: SurvivalSelectorPanelProps) {
  const diffCfg = DIFFICULTY_CONFIG[difficulty];
  const startWave = survivalStartWaveForArena(selectedWave);
  const rewardMul = stageRewardScale('survival', startWave);
  // Enemy HP uses the same curve as the reward scale, so one number explains both.
  const hpMul = rewardMul;
  const reachedIndex = bestWave > 0 ? Math.min(ARENAS.length, ((bestWave - 1) % 6) + 1) : 0;
  const cycles = bestWave > 6 ? Math.floor((bestWave - 1) / 6) : 0;

  return (
    <div className="stage-selector-panel spotlight-dossier-stage sv-ladder-panel" role="region" aria-label="Survival arena selector">
      <div className="stage-selector-kicker-row">
        <div className="spotlight-kicker stage-kicker">
          Endless Survival · {bestWave > 0 ? `Best Wave ${pad2(bestWave)}` : 'No run yet'}
          {cycles > 0 ? ` · ${cycles} cycle${cycles === 1 ? '' : 's'}` : ''}
        </div>
        <button type="button" className="stage-back-link" data-sfx="toggle" onClick={onBackToHunter}>
          ← Hunter
        </button>
      </div>

      <div className="spotlight-title-group stage-title-group" key={`sv-head-${startWave}`}>
        <h1 className="stage-hero-title">{survivalArenaNameFor(startWave)}</h1>
        <div className="stage-hero-subtitle">
          Starts at Wave {pad2(startWave)} · demons ×{hpMul.toFixed(2)} HP · bosses ×{hpMul.toFixed(2)}
        </div>
      </div>

      <p className="sv-ladder-blurb">{survivalArenaBlurbFor(startWave)}</p>

      {/* The ladder itself: one backdrop sliver per arena, wave numeral over it. */}
      <div className="sv-ladder" role="listbox" aria-label="Arena entry point">
        {ARENAS.map((arena) => {
          const wave = survivalStartWaveForArena(arena);
          const name = survivalArenaNameFor(wave);
          const backdrop = backdropForStage(wave, 'survival');
          const isSelected = startWave === wave;
          const isReached = reachedIndex > 0 && arena <= reachedIndex;
          return (
            <button
              key={arena}
              type="button"
              role="option"
              aria-selected={isSelected}
              data-wave={wave}
              data-sfx="toggle"
              title={`${name} — starts at wave ${wave}`}
              className={`sv-ladder-tile${isSelected ? ' is-selected' : ''}${isReached ? ' is-reached' : ''}`}
              style={{
                backgroundImage: `linear-gradient(180deg, rgba(4,6,12,0.18), rgba(4,6,12,0.88)), url("${assetUrl(backdrop.file)}")`,
                '--tile-accent': diffCfg.color,
              } as React.CSSProperties}
              onClick={() => onSelectWave(wave)}
              onDoubleClick={() => onStartWave(wave)}
            >
              <span className="sv-ladder-wave">{pad2(wave)}</span>
              <span className="sv-ladder-copy">
                <span className="sv-ladder-name">{name}</span>
                <span className="sv-ladder-line">{SURVIVAL_ARENA_BLURBS[(wave - 1) % SURVIVAL_ARENA_BLURBS.length]}</span>
              </span>
            </button>
          );
        })}

        {/* The tail: the ladder does not end at six, it loops. */}
        <div className="sv-ladder-endless" aria-hidden="true">
          <span className="sv-ladder-infinity">∞</span>
          <span className="sv-ladder-endless-copy">Then back to 01, harder</span>
        </div>
      </div>

      {/* No start button here on purpose: the menu's one CTA (which reads
          `Enter at Wave 04 →` while this panel is open) is the single place a run
          begins, exactly as the story chapter selector does it. */}
      <div className="sv-ladder-cta-row">
        <span className="sv-ladder-cta-note">
          Double-click an arena to start · entry runs are logged but never set records · rewards ×{rewardMul.toFixed(2)}
        </span>
      </div>
    </div>
  );
}
