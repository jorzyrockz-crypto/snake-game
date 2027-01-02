import { useEffect, useState } from 'react';
import { assetUrl, type DownloadProgress } from '../game/assets';
import { GAME_UPDATES } from '../game/updates';
import type { GameMode, SaveData } from '../game/types';
import { STORY_CHAPTERS } from '../game/config';
import { totalStarsFor } from '../game/difficulty';
import { LoadFileList, type LoadFileEntry } from './LoadFileList';
import { TitleBackdropParticles } from './TitleBackdropParticles';
import { IN_APP_BACK_EVENT } from './TouchSafeguardHost';
import type { UiCue } from '../audio';

interface TitleScreenProps {
  save: SaveData;
  loading: boolean;
  progress: number;
  loadingLabel?: string | null;
  /** Background battle-art download, tracked as a second line on the panel. */
  artProgress?: DownloadProgress;
  /** Every boot file with its live status — the boot checklist. */
  bootFiles?: LoadFileEntry[];
  bootRetrying?: boolean;
  bootFailures?: number;
  onRetryBoot?: () => void;
  onEnter: () => void;
  onContinue: () => void;
  onSurvival: () => void;
  onSelectMode?: (mode: GameMode) => void;
  onOpenArena?: () => void;
  onToggleMute: () => void;
  onCredits: () => void;
  /** Tactile cue callback — the modal backdrop has no delegated click of its own. */
  onUiCue?: (cue: UiCue, value?: number) => void;
}

type HomeModeCard = {
  id: 'survival' | 'bossRush' | 'lanternDefense' | 'arena' | 'training';
  label: string;
  sub: string;
  accent: string;
  icon: string;
  backdrop: string;
};

const HOME_MODE_CARDS: readonly HomeModeCard[] = [
  {
    id: 'survival',
    label: 'Survival',
    sub: 'Endless',
    accent: '#f87171',
    icon: 'ui/mode-survival.webp',
    backdrop: 'boss-4-blood-citadel-backdrop-mobile.webp',
  },
  {
    id: 'bossRush',
    label: 'Boss Rush',
    sub: 'Gauntlet',
    accent: '#fbbf24',
    icon: 'ui/mode-boss-rush.webp',
    backdrop: 'boss-1-shrine-backdrop-mobile.webp',
  },
  {
    id: 'lanternDefense',
    label: 'Lantern',
    sub: 'Defense',
    accent: '#34d399',
    icon: 'ui/mode-lantern.webp',
    backdrop: 'lantern-shrine-bg-mobile.webp',
  },
  {
    id: 'arena',
    label: 'Arena',
    sub: 'Ranked PvP',
    accent: '#a78bfa',
    icon: 'ui/mode-arena.webp',
    backdrop: 'boss-5-kitsune-shrine-backdrop-mobile.webp',
  },
  {
    id: 'training',
    label: 'Dojo',
    sub: 'Sparring',
    accent: '#38bdf8',
    icon: 'ui/mode-dojo.webp',
    backdrop: 'boss-1-shrine-backdrop-mobile.webp',
  },
];

const LOADING_MESSAGES = [
  'Awakening the hunters…',
  'Preparing the Wisteria Frontier…',
  'Sharpening blades against the darkness…',
  'Gathering the last embers…',
];

export function TitleScreen({
  save,
  loading,
  progress,
  loadingLabel,
  artProgress,
  bootFiles,
  bootRetrying = false,
  bootFailures = 0,
  onRetryBoot,
  onEnter,
  onContinue,
  onSurvival,
  onSelectMode,
  onOpenArena,
  onToggleMute,
  onCredits,
  onUiCue,
}: TitleScreenProps) {
  const storyStars = totalStarsFor(save.chapterStars, save.difficulty);
  const maxStoryStars = STORY_CHAPTERS * 3;
  const hasStoryProgress = storyStars > 0 || save.best > 0;
  const handleModeCard = (id: HomeModeCard['id']) => {
    if (id === 'arena') {
      // The arena card opens an overlay instead of routing through openMenu's
      // click, so it carries the mode-card cue itself.
      if (onOpenArena) {
        onUiCue?.('card');
        onOpenArena();
      } else {
        onContinue();
      }
      return;
    }
    if (id === 'survival' && !onSelectMode) {
      onSurvival();
      return;
    }
    if (onSelectMode) onSelectMode(id);
    else onContinue();
  };
  const [updatesOpen, setUpdatesOpen] = useState(false);
  const [updatesHidden, setUpdatesHidden] = useState(false);
  const [messageIndex, setMessageIndex] = useState(0);
  const latestUpdate = GAME_UPDATES[0];
  const clampedProgress = Math.max(0, Math.min(100, Math.round(progress)));
  const artPct = artProgress && artProgress.total > 0
    ? Math.min(100, Math.round((artProgress.done / artProgress.total) * 100))
    : null;
  const style = {
    backgroundImage: `linear-gradient(90deg,rgba(3,7,15,.94) 0%,rgba(3,7,15,.74) 34%,rgba(3,7,15,.28) 64%,rgba(3,7,15,.55) 100%),linear-gradient(0deg,rgba(3,7,15,.92) 0%,rgba(3,7,15,.55) 20%,transparent 52%),url("${assetUrl('splash-screen.webp')}")`,
  };

  useEffect(() => {
    if (!loading) return;
    const timer = window.setInterval(() => setMessageIndex(current => (current + 1) % LOADING_MESSAGES.length), 2600);
    return () => window.clearInterval(timer);
  }, [loading]);

  // Close Settings / Updates modal cleanly on in-app edge swipe or Android Back
  useEffect(() => {
    const onInAppBack = (event: Event) => {
      if (updatesOpen) {
        event.preventDefault();
        setUpdatesOpen(false);
      }
    };
    window.addEventListener(IN_APP_BACK_EVENT, onInAppBack);
    return () => window.removeEventListener(IN_APP_BACK_EVENT, onInAppBack);
  }, [updatesOpen]);

  return (
    <section className={`title-screen${loading ? ' is-loading' : ' is-ready'}`} style={style} aria-busy={loading}>
      <TitleBackdropParticles mode={save.graphics.ambientParticles} />
      <div className="title-topline"><span>AN ORIGINAL ACTION RPG</span><span>WISTERIA FRONTIER</span></div>
      <div className="title-content">
        <div className="title-copy">
          <h1>SHADOW<br/><em>BREATH</em></h1>
          <div className="title-subtitle">DEMON HUNTER</div>
          <p className="title-description">When darkness rises, the blade remembers.<br/>Choose your path. Defy the night.</p>
        </div>
        {loading ? (
          <div className="title-loading-panel" role="status" aria-live="polite">
            <div className="title-loading-message"><span className="title-loading-orb" />{loadingLabel ? <span className="title-loading-file">{loadingLabel}</span> : LOADING_MESSAGES[messageIndex]}</div>
            <div className="title-loading-track" role="progressbar" aria-valuenow={clampedProgress} aria-valuemin={0} aria-valuemax={100} aria-label="Loading game resources"><i style={{ width: `${clampedProgress}%` }} /></div>
            <div className="title-loading-meta"><span>INITIALIZING FRONTIER</span><strong>{clampedProgress}%</strong></div>
            {bootFiles && bootFiles.length > 0 && (
              <LoadFileList
                files={bootFiles}
                title="Reading game files"
                onRetry={onRetryBoot}
                retrying={bootRetrying}
              />
            )}
            {bootFailures > 0 && !bootRetrying && (
              <div className="title-loading-failed" role="status">
                {bootFailures} file{bootFailures === 1 ? '' : 's'} failed — the art will be fetched again when it is needed.
              </div>
            )}
            {artPct !== null && artProgress && (
              <div className="title-loading-art">
                <div className="title-loading-art-row">
                  <span>{artProgress.active ? 'DOWNLOADING BATTLE ART' : 'BATTLE ART READY'}</span>
                  <strong>{artProgress.done}/{artProgress.total} · {artPct}%</strong>
                </div>
                <div className="title-loading-art-track" role="progressbar" aria-valuenow={artPct} aria-valuemin={0} aria-valuemax={100} aria-label="Battle art download progress"><i style={{ width: `${artPct}%` }} /></div>
              </div>
            )}
          </div>
        ) : (
          <div className="title-mode-deck" aria-label="Game modes">
            <button
              type="button"
              className="title-mode-hero cta-pulse"
              data-mode="story"
              data-sfx="custom"
              style={{
                backgroundImage: `linear-gradient(96deg, rgba(6,13,24,0.92) 0%, rgba(9,20,35,0.78) 54%, rgba(16,44,64,0.52) 100%), url("${assetUrl('world-map-mobile.webp')}")`,
              }}
              onClick={() => (onSelectMode ? onSelectMode('story') : onEnter())}
            >
              <img
                className="title-mode-hero-art"
                src={assetUrl('ui/mode-story.webp')}
                alt=""
                aria-hidden="true"
              />
              <span className="title-mode-hero-copy">
                <span className="title-mode-hero-kicker">CAMPAIGN</span>
                <strong>{hasStoryProgress ? 'Continue Story' : 'Play Story'}</strong>
                <small>
                  {storyStars > 0
                    ? `★ ${storyStars}/${maxStoryStars} · ${save.difficulty.toUpperCase()} · Wisteria Frontier`
                    : '7 Chapters · Wisteria Frontier'}
                </small>
              </span>
              <span className="title-mode-hero-go" aria-hidden="true">→</span>
            </button>

            <div className="title-mode-grid">
              {HOME_MODE_CARDS.map((card) => {
                const isActive = card.id !== 'arena' && save.mode === card.id;
                return (
                  <button
                    key={card.id}
                    type="button"
                    className={`title-mode-card${isActive ? ' is-active' : ''}`}
                    style={{
                      '--mode-accent': card.accent,
                      backgroundImage: `linear-gradient(180deg, rgba(8,14,24,0.48) 0%, rgba(6,11,20,0.88) 72%, rgba(5,9,17,0.96) 100%), url("${assetUrl(card.backdrop)}")`,
                    } as React.CSSProperties}
                    data-mode={card.id}
                    data-sfx="custom"
                    onClick={() => handleModeCard(card.id)}
                  >
                    <img
                      className="title-mode-card-art"
                      src={assetUrl(card.icon)}
                      alt=""
                      aria-hidden="true"
                    />
                    <span className="title-mode-card-text">
                      <strong>{card.label}</strong>
                      <small>{card.sub}</small>
                    </span>
                    {isActive && <span className="title-mode-dot" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Frosted bottom-right Patch Notes / Updates card */}
      {!loading && !updatesHidden && latestUpdate && (
        <aside className="title-updates-card" aria-label="Latest game updates">
          <div className="title-updates-top">
            <span className="title-updates-badge">{latestUpdate.tag}</span>
            <span className="title-updates-version">{latestUpdate.version}</span>
            <span className="title-updates-date">{latestUpdate.date}</span>
            <button
              type="button"
              className="title-updates-dismiss"
              data-sfx="toggle"
              aria-label="Hide updates card"
              title="Hide updates"
              onClick={() => setUpdatesHidden(true)}
            >
              ×
            </button>
          </div>
          <h3 className="title-updates-title">{latestUpdate.title}</h3>
          <ul className="title-updates-list">
            {latestUpdate.highlights.slice(0, 3).map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <button
            type="button"
            className="title-updates-more"
            data-sfx="toggle"
            onClick={() => setUpdatesOpen(true)}
          >
            View full changelog →
          </button>
        </aside>
      )}

      <div className="title-bottomline">
        <span>TEN HUNTERS. ONE FRONTIER.</span>
        {loading ? <span className="title-loading-footer">PLEASE WAIT · THE HUNT IS ALMOST READY</span> : (
          <div>
            <button
              data-sfx="toggle"
              onClick={() => {
                setUpdatesHidden(false);
                setUpdatesOpen(true);
              }}
            >
              UPDATES
            </button>
            <button onClick={onCredits}>CREDITS</button>
            <button data-sfx="custom" onClick={onToggleMute}>{save.muted ? 'SOUND OFF' : 'SOUND ON'}</button>
          </div>
        )}
      </div>
      {updatesOpen && !loading && (
        <div
          className="title-modal-backdrop"
          role="presentation"
          onClick={() => {
            onUiCue?.('dismiss');
            setUpdatesOpen(false);
          }}
        >
          <section
            className="title-modal title-modal-editorial title-modal-editorial-updates"
            role="dialog"
            aria-modal="true"
            aria-label="Game updates and changelog"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="settings-header">
              <div>
                <div className="settings-kicker">Patch Notes</div>
                <h2>Updates &amp; Changelog</h2>
              </div>
              <button
                className="settings-done-link"
                type="button"
                data-sfx="toggle"
                onClick={() => setUpdatesOpen(false)}
              >
                Done
              </button>
            </header>

            <div className="changelog-editorial-list">
              {GAME_UPDATES.map((entry) => (
                <article className="changelog-editorial-entry" key={entry.version}>
                  <div className="changelog-editorial-meta">
                    <span className={`changelog-editorial-tag tag-${entry.tag.toLowerCase()}`}>{entry.tag}</span>
                    <span className="changelog-editorial-version">{entry.version}</span>
                    <span className="changelog-editorial-date">{entry.date}</span>
                  </div>
                  <h3>{entry.title}</h3>
                  <ul>
                    {entry.highlights.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>

            <p className="settings-foot-note">
              Compiled automatically from recent Shadow Breath milestones.
            </p>
          </section>
        </div>
      )}
    </section>
  );
}
