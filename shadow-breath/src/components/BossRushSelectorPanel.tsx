import { type AssetLibrary } from '../game/assets';
import { BOSS_RUSH_FIGHTS } from '../game/config';
import { DIFFICULTY_CONFIG, type DifficultyId } from '../game/difficulty';
import { bossRushEntryTheme, bossRushHeaderLine, bossRushNodeAccent } from '../game/bossRushTheme';
import { BossPortrait } from './StageSelectorPanel';
import { BossPreviewCanvas, stageDecodeEntries } from './StageLoadingScreen';
import {
  entryDecoderLine,
  entryMeterLabel,
  useEntryLoader,
  type EntryCopy,
} from './entryLoader';

interface BossRushSelectorPanelProps {
  difficulty: DifficultyId;
  /** Boss index the gauntlet will begin at (1–7, VII being the sovereign). */
  selectedBoss: number;
  /** Fastest full clear, in seconds (0 = never cleared). */
  bestTime?: number;
  assets: AssetLibrary;
  onSelectBoss: (boss: number) => void;
  onStartBoss: (boss: number) => void;
  onBackToHunter: () => void;
}

const BOSSES = Array.from({ length: BOSS_RUSH_FIGHTS }, (_, i) => i + 1);

/**
 * Boss Rush enters the same way Survival does — the panel is the loading screen
 * and the pill is both the start control and the meter — so the mechanism is
 * shared (`entryLoader`) and only the words are the mode's own.
 */
const BOSS_RUSH_COPY: EntryCopy = {
  preparing: 'Preparing the gauntlet',
  loading: 'Loading Boss Rush…',
  readyWord: 'Boss',
  idleText: 'Reading boss files…',
};
/** The heal between fights, straight from simulation (`maxHp * 0.45`). */
const BETWEEN_FIGHT_HEAL = 0.45;

/**
 * Boss Rush's "chapter select": the gauntlet rail.
 *
 * Boss Rush is a chain of seven **bosses** (the six lords, then Sovereign
 * Kurokage), so the selection is a chain of bosses — named as bosses, in wide
 * cards you scroll through. The connectors carry the real number (45% of max HP
 * healed between fights), and picking Boss IV visibly crosses I–III out as
 * skipped rather than pretending you fought them.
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
  // This boss's real entry cost, decoded the way the fight will need it.
  const entries = stageDecodeEntries(bossIndex, 'bossRush');
  const loader = useEntryLoader({
    assets,
    entries,
    onEnter: () => onStartBoss(bossIndex),
  });
  const { loading, canEnter, progress } = loader;
  const readout = entryDecoderLine({
    canEnter,
    revealed: loader.revealed,
    total: loader.total,
    file: loader.file,
    activeFile: loader.activeFile,
    readyWord: BOSS_RUSH_COPY.readyWord,
    idleText: BOSS_RUSH_COPY.idleText,
  });

  return (
    <div
      className={`stage-selector-panel spotlight-dossier-stage br-rail-panel${loading ? ' is-loading' : ''}`}
      role="region"
      aria-label="Boss Rush boss selector"
      style={{ '--entry-fill': `${progress}%` } as React.CSSProperties}
    >
      <div className="stage-selector-kicker-row">
        {/* Difficulty lives here now: the cards carry each boss's own accent
            instead of the difficulty colour, so this line has to say it. */}
        <div className="spotlight-kicker stage-kicker">
          Boss Rush · {diffCfg.label}
        </div>
        <button
          type="button"
          className="stage-back-link"
          data-sfx="toggle"
          onClick={() => (loading ? loader.cancel() : onBackToHunter())}
        >
          {loading ? '← Cancel' : '← Hunter'}
        </button>
      </div>

      <div className="spotlight-title-group stage-title-group" key={`br-head-${bossIndex}`}>
        <h1 className="stage-hero-title">{entry.bossName}</h1>
        <div className="stage-hero-subtitle">{bossRushHeaderLine(entry)}</div>
      </div>

      {/* Visible but inert while loading, so the choice stays legible. */}
      <div className="br-rail" role="listbox" aria-label="Gauntlet entry point" aria-busy={loading}>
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
                disabled={loading}
                data-boss={index}
                data-sfx="toggle"
                title={`Boss ${node.roman} — ${node.bossName}, ${node.bossTitle}`}
                className={`br-node${isSelected ? ' is-selected' : ''}${isSkipped ? ' is-skipped' : ''}`}
                // Each card wears its own boss's accent, so the rail reads as six
                // bosses and the selected card matches the screen behind it.
                style={{ '--node-accent': bossRushNodeAccent(index) } as React.CSSProperties}
                onClick={() => onSelectBoss(index)}
                onDoubleClick={() => {
                  if (!loading) loader.start();
                }}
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

      {/* Same rule as Survival, and now the same mechanics: the pill is the one
          start control on the screen, and pressing it turns the pill into the
          meter. The menu's CTA steps aside while this panel is open. */}
      <div className="br-cta-row">
        {loading ? (
          <button
            type="button"
            className={`sv-pill is-meter${canEnter ? ' is-ready' : ''}`}
            role={canEnter ? undefined : 'progressbar'}
            aria-valuenow={canEnter ? undefined : progress}
            aria-valuemin={canEnter ? undefined : 0}
            aria-valuemax={canEnter ? undefined : 100}
            aria-label={canEnter ? `Enter at Boss ${entry.roman}` : 'Preparing the gauntlet'}
            disabled={!canEnter}
            onClick={loader.enter}
          >
            <span className="sv-pill-fill" aria-hidden="true" />
            <span className="sv-pill-label">{entryMeterLabel(canEnter, BOSS_RUSH_COPY)}</span>
          </button>
        ) : (
          <button type="button" className="sv-pill" data-sfx="custom" onClick={loader.start}>
            Enter at Boss {entry.roman} →
          </button>
        )}
        <span className={`br-cta-note${loading ? ' br-cta-readout' : ''}`} aria-live="polite">
          {loading
            ? readout
            : `Double-click a boss to start · ${bestTime > 0 ? `Best ${formatTime(bestTime)} full clear` : 'Never cleared'} · entry runs never set records`}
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

/**
 * The boss standing where the hunter stood.
 *
 * The dossier side of the menu is the hero's; when the gauntlet rail opens, this
 * is what fills the empty half — the boss you would enter on, animated from its
 * own atlas (the same preview the stage loading card uses). The rail's cards
 * already carry every boss's portrait, so this panel adds no new information: it
 * is the scale the cards cannot give you.
 */
export function BossRushFigure({ bossIndex, assets }: { bossIndex: number; assets: AssetLibrary }) {
  const entry = bossRushEntryTheme(bossIndex);
  return (
    <div
      className="br-figure"
      data-boss={entry.bossIndex}
      style={{ '--br-boss-accent': entry.accent } as React.CSSProperties}
      aria-hidden="true"
    >
      <div className="br-figure-aura" />
      <div className="br-figure-pedestal" />
      <BossPreviewCanvas bossId={entry.bossId} assets={assets} className="br-figure-canvas" />
    </div>
  );
}

/**
 * The whole Boss Rush selection surface: the rail on the left, the boss on the
 * right. Two siblings (not a wrapper) so the menu's two-column stage grid places
 * them in its two columns — the same columns the hunter's dossier and figure use.
 */
export function BossRushSelection(props: BossRushSelectorPanelProps) {
  return (
    <>
      <BossRushSelectorPanel {...props} />
      <BossRushFigure bossIndex={props.selectedBoss} assets={props.assets} />
    </>
  );
}
