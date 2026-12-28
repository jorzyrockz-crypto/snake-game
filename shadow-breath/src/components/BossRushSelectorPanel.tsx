import { type AssetLibrary } from '../game/assets';
import { BOSS_NAMES, STORY_CHAPTERS, STAGE_DEFINITIONS } from '../game/config';
import { DIFFICULTY_CONFIG, type DifficultyId } from '../game/difficulty';
import { BossPortrait } from './StageSelectorPanel';

interface BossRushSelectorPanelProps {
  difficulty: DifficultyId;
  /** Boss index the gauntlet will begin at (1–6). */
  selectedBoss: number;
  /** Fastest full clear, in seconds (0 = never cleared). */
  bestTime?: number;
  assets: AssetLibrary;
  onSelectBoss: (boss: number) => void;
  onStartBoss: (boss: number) => void;
  onBackToHunter: () => void;
}

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'] as const;
const BOSSES = Array.from({ length: STORY_CHAPTERS }, (_, i) => i + 1);
/** The heal between fights, straight from simulation (`maxHp * 0.45`). */
const BETWEEN_FIGHT_HEAL = 0.45;

/**
 * Boss Rush's "chapter select": the gauntlet rail.
 *
 * Boss Rush is a chain of six **bosses**, so the selection is a chain of bosses —
 * named as bosses, in wide cards you scroll through. The connectors carry the
 * real number (45% of max HP healed between fights), and picking Boss IV visibly
 * crosses I–III out as skipped rather than pretending you fought them.
 */
export function BossRushSelectorPanel({
  difficulty,
  selectedBoss,
  bestTime = 0,
  assets,
  onSelectBoss,
  onStartBoss,
  onBackToHunter,
}: BossRushSelectorPanelProps) {
  const diffCfg = DIFFICULTY_CONFIG[difficulty];
  const bossIndex = Math.max(1, Math.min(BOSSES.length, Math.floor(selectedBoss) || 1));
  const bossName = BOSS_NAMES[STAGE_DEFINITIONS[bossIndex - 1].boss];
  const fightsLeft = STORY_CHAPTERS - bossIndex + 1;

  return (
    <div className="stage-selector-panel spotlight-dossier-stage br-rail-panel" role="region" aria-label="Boss Rush boss selector">
      <div className="stage-selector-kicker-row">
        <div className="spotlight-kicker stage-kicker">
          Boss Rush · {bestTime > 0 ? `Best ${formatTime(bestTime)} full clear` : 'Never cleared'}
        </div>
        <button type="button" className="stage-back-link" data-sfx="toggle" onClick={onBackToHunter}>
          ← Hunter
        </button>
      </div>

      <div className="spotlight-title-group stage-title-group" key={`br-head-${bossIndex}`}>
        <h1 className="stage-hero-title">{bossName}</h1>
        <div className="stage-hero-subtitle">
          Boss {ROMAN[bossIndex - 1]} of {ROMAN[STORY_CHAPTERS - 1]} · {fightsLeft} fight{fightsLeft === 1 ? '' : 's'} to the end
        </div>
      </div>

      <div className="br-rail" role="listbox" aria-label="Gauntlet entry point">
        {BOSSES.map((index) => {
          const content = STAGE_DEFINITIONS[index - 1];
          const name = BOSS_NAMES[content.boss];
          const isSelected = index === bossIndex;
          const isSkipped = index < bossIndex;
          return (
            <div className="br-node-wrap" key={index}>
              <button
                type="button"
                role="option"
                aria-selected={isSelected}
                data-boss={index}
                data-sfx="toggle"
                title={`Boss ${ROMAN[index - 1]} — ${name}, ${content.bossTitle ?? 'Demon'}`}
                className={`br-node${isSelected ? ' is-selected' : ''}${isSkipped ? ' is-skipped' : ''}`}
                style={{ '--node-accent': diffCfg.color } as React.CSSProperties}
                onClick={() => onSelectBoss(index)}
                onDoubleClick={() => onStartBoss(index)}
              >
                <span className="br-node-roman">{ROMAN[index - 1]}</span>
                <span className="br-node-portrait">
                  <BossPortrait bossId={content.boss} assets={assets} />
                </span>
                <span className="br-node-name">{name}</span>
                <span className="br-node-title">{content.bossTitle ?? 'Demon'}</span>
                {isSkipped && <span className="br-node-skip">Skipped</span>}
              </button>
              {index < BOSSES.length && (
                <div className={`br-link${index < bossIndex ? ' is-skipped' : ''}`} aria-hidden="true">
                  <span className="br-link-line" />
                  <span className="br-link-label">+{Math.round(BETWEEN_FIGHT_HEAL * 100)}% HP</span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="br-cta-row">
        <button type="button" className="stage-start-btn" data-sfx="custom" onClick={() => onStartBoss(bossIndex)}>
          Begin at Boss {ROMAN[bossIndex - 1]} →
        </button>
        <span className="br-cta-note">
          {fightsLeft} of {STORY_CHAPTERS} bosses · entry runs never set records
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
