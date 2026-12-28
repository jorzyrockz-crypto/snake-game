import { type AssetLibrary } from '../game/assets';
import { STORY_CHAPTERS, STAGE_DEFINITIONS } from '../game/config';
import { DIFFICULTY_CONFIG, type DifficultyId } from '../game/difficulty';
import { BossPortrait } from './StageSelectorPanel';

interface BossRushSelectorPanelProps {
  difficulty: DifficultyId;
  /** Lord index the gauntlet will begin at (1–6). */
  selectedLord: number;
  /** Fastest full clear, in seconds (0 = never cleared). */
  bestTime?: number;
  assets: AssetLibrary;
  onSelectLord: (lord: number) => void;
  onStartLord: (lord: number) => void;
  onBackToHunter: () => void;
}

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'] as const;
const LORDS = Array.from({ length: STORY_CHAPTERS }, (_, i) => i + 1);
/** The heal between fights, straight from simulation (`maxHp * 0.45`). */
const BETWEEN_FIGHT_HEAL = 0.45;

/**
 * Boss Rush's "chapter select": the gauntlet rail.
 *
 * The mode is a chain of six Demon Lords, so the selection is a chain too — the
 * connectors between tiles carry the real number (45% of max HP healed between
 * fights), and picking Lord IV visibly crosses out I–III as skipped rather than
 * pretending you fought them.
 */
export function BossRushSelectorPanel({
  difficulty,
  selectedLord,
  bestTime = 0,
  assets,
  onSelectLord,
  onStartLord,
  onBackToHunter,
}: BossRushSelectorPanelProps) {
  const diffCfg = DIFFICULTY_CONFIG[difficulty];
  const lord = Math.max(1, Math.min(LORDS.length, Math.floor(selectedLord) || 1));
  const contentType = STAGE_DEFINITIONS[lord - 1];
  const fightsLeft = STORY_CHAPTERS - lord + 1;

  return (
    <div className="stage-selector-panel spotlight-dossier-stage br-rail-panel" role="region" aria-label="Boss Rush gauntlet selector">
      <div className="stage-selector-kicker-row">
        <div className="spotlight-kicker stage-kicker">
          Boss Rush · {bestTime > 0 ? `Best ${formatTime(bestTime)} full clear` : 'Never cleared'}
        </div>
        <button type="button" className="stage-back-link" data-sfx="toggle" onClick={onBackToHunter}>
          ← Hunter
        </button>
      </div>

      <div className="spotlight-title-group stage-title-group" key={`br-head-${lord}`}>
        <h1 className="stage-hero-title">{contentType.name}</h1>
        <div className="stage-hero-subtitle">
          Begins at Lord {ROMAN[lord - 1]} · {fightsLeft} fight{fightsLeft === 1 ? '' : 's'} · {contentType.bossTitle ?? 'Demon Lord'}
        </div>
      </div>

      <div className="br-rail" role="listbox" aria-label="Gauntlet entry point">
        {LORDS.map((index) => {
          const content = STAGE_DEFINITIONS[index - 1];
          const isSelected = index === lord;
          const isSkipped = index < lord;
          return (
            <div className="br-node-wrap" key={index}>
              <button
                type="button"
                role="option"
                aria-selected={isSelected}
                data-lord={index}
                data-sfx="toggle"
                title={`Lord ${ROMAN[index - 1]} — ${content.name}`}
                className={`br-node${isSelected ? ' is-selected' : ''}${isSkipped ? ' is-skipped' : ''}`}
                style={{ '--node-accent': diffCfg.color } as React.CSSProperties}
                onClick={() => onSelectLord(index)}
                onDoubleClick={() => onStartLord(index)}
              >
                <span className="br-node-roman">{ROMAN[index - 1]}</span>
                <BossPortrait bossId={content.boss} assets={assets} />
                <span className="br-node-name">{content.name}</span>
                {isSkipped && <span className="br-node-skip">Skipped</span>}
              </button>
              {index < LORDS.length && (
                <div className={`br-link${index < lord ? ' is-skipped' : ''}`} aria-hidden="true">
                  <span className="br-link-line" />
                  <span className="br-link-label">+{Math.round(BETWEEN_FIGHT_HEAL * 100)}% HP</span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="br-cta-row">
        <button type="button" className="stage-start-btn" data-sfx="custom" onClick={() => onStartLord(lord)}>
          Begin at Lord {ROMAN[lord - 1]} →
        </button>
        <span className="br-cta-note">
          {fightsLeft} of {STORY_CHAPTERS} Demon Lords · entry runs never set records
        </span>
      </div>
    </div>
  );
}

function formatTime(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}
