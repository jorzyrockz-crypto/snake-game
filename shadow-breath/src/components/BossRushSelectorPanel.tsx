import { type AssetLibrary } from '../game/assets';
import { STORY_CHAPTERS } from '../game/config';
import { DIFFICULTY_CONFIG, type DifficultyId } from '../game/difficulty';
import { bossRushEntryTheme, bossRushHeaderLine, bossRushNodeAccent } from '../game/bossRushTheme';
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
  // One source for the whole panel: who you enter on, where, and what is left.
  const entry = bossRushEntryTheme(selectedBoss);
  const bossIndex = entry.bossIndex;

  return (
    <div className="stage-selector-panel spotlight-dossier-stage br-rail-panel" role="region" aria-label="Boss Rush boss selector">
      <div className="stage-selector-kicker-row">
        {/* Difficulty lives here now: the cards carry each boss's own accent
            instead of the difficulty colour, so this line has to say it. */}
        <div className="spotlight-kicker stage-kicker">
          Boss Rush · {diffCfg.label}
        </div>
        <button type="button" className="stage-back-link" data-sfx="toggle" onClick={onBackToHunter}>
          ← Hunter
        </button>
      </div>

      <div className="spotlight-title-group stage-title-group" key={`br-head-${bossIndex}`}>
        <h1 className="stage-hero-title">{entry.bossName}</h1>
        <div className="stage-hero-subtitle">{bossRushHeaderLine(entry)}</div>
      </div>

      <div className="br-rail" role="listbox" aria-label="Gauntlet entry point">
        {BOSSES.map((index) => {
          const node = bossRushEntryTheme(index);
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
                title={`Boss ${node.roman} — ${node.bossName}, ${node.bossTitle}`}
                className={`br-node${isSelected ? ' is-selected' : ''}${isSkipped ? ' is-skipped' : ''}`}
                // Each card wears its own boss's accent, so the rail reads as six
                // bosses and the selected card matches the screen behind it.
                style={{ '--node-accent': bossRushNodeAccent(index) } as React.CSSProperties}
                onClick={() => onSelectBoss(index)}
                onDoubleClick={() => onStartBoss(index)}
              >
                <span className="br-node-roman">{node.roman}</span>
                <span className="br-node-portrait">
                  <BossPortrait bossId={node.bossId} assets={assets} />
                </span>
                <span className="br-node-name">{node.bossName}</span>
                <span className="br-node-title">{node.bossTitle}</span>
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

      {/* Same rule as Survival: the menu CTA (`Begin at Boss IV →`) starts the
          run. One start control per screen. */}
      <div className="br-cta-row">
        <span className="br-cta-note">
          Double-click a boss to start · {bestTime > 0 ? `Best ${formatTime(bestTime)} full clear` : 'Never cleared'} · entry runs never set records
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
