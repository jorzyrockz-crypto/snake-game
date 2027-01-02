import {useEffect, useState, useRef, type Ref} from 'react';
import { CampaignEmblem, ModeEmblem } from './ModeEmblem';
import { assetUrl, type DownloadProgress } from '../game/assets';
import { GAME_UPDATES } from '../game/updates';
import type { GameMode, SaveData } from '../game/types';
import { STORY_CHAPTERS } from '../game/config';
import { totalStarsFor } from '../game/difficulty';
import { LoadFileList, type LoadFileEntry } from './LoadFileList';
import { TitleBackdropParticles } from './TitleBackdropParticles';
import { SettingsButton } from './SettingsButton';
import { menuAmbientParticlesMode } from '../game/graphicsSettings';
import { IN_APP_BACK_EVENT } from './TouchSafeguardHost';
import type { AudioManager, UiCue } from '../audio';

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
  audio: AudioManager;
  /** Tactile cue callback — the modal backdrop has no delegated click of its own. */
  onUiCue?: (cue: UiCue, value?: number) => void;
  /** Opens the settings dialog. The header gear is this screen's local copy
   *  of the global chrome gear (App hides its own while title is shown). */
  onOpenSettings?: () => void;
  /** Forwarded to the local header gear so App can hand focus back to it
   *  when the settings dialog closes. */
  settingsGearRef?: Ref<HTMLButtonElement>;
}

type HomeModeCard = {
  id: 'survival' | 'bossRush' | 'lanternDefense' | 'arena' | 'training';
  label: string;
  sub: string;
  accent: string;
};

const HOME_MODE_CARDS: readonly HomeModeCard[] = [
  {
    id: 'survival',
    label: 'Survival',
    sub: 'Endless',
    accent: '#f87171',
  },
  {
    id: 'bossRush',
    label: 'Boss Rush',
    sub: 'Gauntlet',
    accent: '#fbbf24',
  },
  {
    id: 'lanternDefense',
    label: 'Lantern',
    sub: 'Defense',
    accent: '#34d399',
  },
  {
    id: 'arena',
    label: 'Arena',
    sub: 'Ranked PvP',
    accent: '#a78bfa',
  },
  {
    id: 'training',
    label: 'Dojo',
    sub: 'Sparring',
    accent: '#38bdf8',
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
  audio,
  onUiCue,
  onOpenSettings,
  settingsGearRef,
}: TitleScreenProps) {
  const storyStars = totalStarsFor(save.chapterStars, save.difficulty);
  const maxStoryStars = STORY_CHAPTERS * 3;
  const hasStoryProgress = storyStars > 0 || save.best > 0;
  // Mode-card hover tick: a soft pitch ladder across the deck (pan hint
  // 0..1), mirroring the dossier roster hover. audio.hover debounces
  // internally and respects the mute, so mouseenter + focus can share it.
  const playCardHover = (index: number) => {
    audio.hover(Math.min(0.9, 0.14 * (index + 1)));
  };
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
  const mailButtonRef = useRef<HTMLButtonElement>(null);
  const updatesCloseRef = useRef<HTMLButtonElement>(null);
  // Proper dialog behavior for the mail/updates modal: Escape closes,
  // focus moves to Close on open and returns to the mail button on close.
  useEffect(() => {
    if (!updatesOpen) return;
    updatesCloseRef.current?.focus();
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setUpdatesOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); mailButtonRef.current?.focus(); };
  }, [updatesOpen]);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackType, setFeedbackType] = useState<'bug' | 'suggestion' | 'question' | 'other'>('bug');
  const [feedbackTitle, setFeedbackTitle] = useState('');
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [includeDiagnostics, setIncludeDiagnostics] = useState(true);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [feedbackCopied, setFeedbackCopied] = useState(false);
  const feedbackTitleRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!feedbackOpen) return;
    feedbackTitleRef.current?.focus();
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setFeedbackOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); mailButtonRef.current?.focus(); };
  }, [feedbackOpen]);
  const feedbackTypeLabel: Record<string, string> = { bug: 'Bug report', suggestion: 'Suggestion', question: 'Question', other: 'Other' };
  const buildFeedbackText = () => {
    const lines = [`Feedback type: ${feedbackTypeLabel[feedbackType]}`, '', feedbackMessage.trim()];
    if (includeDiagnostics) {
      const diagnostics = [
        `Viewport: ${window.innerWidth}x${window.innerHeight}`,
        `Device pixel ratio: ${window.devicePixelRatio}`,
        `Platform: ${navigator.platform}`,
        `Pointer: ${window.matchMedia('(pointer: coarse)').matches ? 'touch' : 'mouse'}`,
        `Hero: ${save.char}`,
        `Mode: ${save.mode}`,
        `Difficulty: ${save.difficulty}`,
        `Save version: ${save.version}`,
      ].join('\n');
      lines.push('', '---', 'Diagnostics (attached automatically)', diagnostics);
    }
    lines.push('', 'Sent from the Shadow Breath title screen.');
    return lines.join('\n');
  };
  const validateFeedback = () => {
    if (!feedbackTitle.trim()) return 'Add a short title so we know what this is about.';
    if (feedbackMessage.trim().length < 10) return 'Add a few more details (at least 10 characters) so we can help.';
    return null;
  };
  const handleFeedbackSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const error = validateFeedback();
    setFeedbackError(error);
    setFeedbackCopied(false);
    if (error) return;
    const label = feedbackType === 'bug' ? 'bug' : feedbackType === 'suggestion' ? 'enhancement' : feedbackType === 'question' ? 'question' : 'feedback';
    const url = `https://github.com/jorzyrockz-crypto/snake-game/issues/new?title=${encodeURIComponent(feedbackTitle.trim())}&body=${encodeURIComponent(buildFeedbackText())}&labels=${encodeURIComponent(label)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };
  const handleCopyFeedback = async () => {
    const error = validateFeedback();
    setFeedbackError(error);
    if (error) return;
    try {
      await navigator.clipboard.writeText(`${feedbackTitle.trim()}\n\n${buildFeedbackText()}`);
      setFeedbackCopied(true);
    } catch {
      setFeedbackError('Copying failed in this browser. Use Send via GitHub instead.');
    }
  };
  const [updatesHidden, setUpdatesHidden] = useState(false);
  const [messageIndex, setMessageIndex] = useState(0);
  const latestUpdate = GAME_UPDATES[0];
  const clampedProgress = Math.max(0, Math.min(100, Math.round(progress)));
  const artPct = artProgress && artProgress.total > 0
    ? Math.min(100, Math.round((artProgress.done / artProgress.total) * 100))
    : null;
  const style = {
    backgroundImage: `linear-gradient(90deg,rgba(3,7,15,.94) 0%,rgba(3,7,15,.74) 34%,rgba(3,7,15,.28) 64%,rgba(3,7,15,.55) 100%),linear-gradient(0deg,rgba(3,7,15,.92) 0%,rgba(3,7,15,.55) 20%,transparent 52%),url("${assetUrl('splash-heroes.webp')}")`,
  };

  useEffect(() => {
    if (!loading) return;
    const timer = window.setInterval(() => setMessageIndex(current => (current + 1) % LOADING_MESSAGES.length), 2600);
    return () => window.clearInterval(timer);
  }, [loading]);

  // Close Settings / Updates modal cleanly on in-app edge swipe or Android Back
  useEffect(() => {
    const onInAppBack = (event: Event) => {
      if (updatesOpen || feedbackOpen) {
        event.preventDefault();
        setUpdatesOpen(false);
        setFeedbackOpen(false);
      }
    };
    window.addEventListener(IN_APP_BACK_EVENT, onInAppBack);
    return () => window.removeEventListener(IN_APP_BACK_EVENT, onInAppBack);
  }, [updatesOpen, feedbackOpen]);

  const clearedChapters = Object.keys(save.chapterStars?.[save.difficulty] ?? {})
    .map(Number)
    .filter((chapter) => (save.chapterStars[save.difficulty][chapter] ?? 0) > 0);
  const currentChapter = clearedChapters.length ? Math.min(7, Math.max(...clearedChapters) + 1) : 1;

  // One-tap access to the real-game PixiJS-vs-Canvas benchmark (Ren, Stage 1)
  // from the mode screen — same page, just the battle-benchmark query on reload.
  const benchmarkHref = (() => {
    const params = new URLSearchParams(window.location.search);
    params.delete('pixi-prototype');
    params.delete('load');
    params.delete('renderer');
    params.set('pixi-battle', '1');
    return `${window.location.pathname}?${params.toString()}`;
  })();

  return (
    <section className={`title-screen${loading ? ' is-loading' : ' is-ready'}`} style={style} aria-busy={loading}>
      <TitleBackdropParticles mode={menuAmbientParticlesMode(save.graphics)} sakura />
      <div className="title-topline">
        <span>AN ORIGINAL ACTION RPG</span>
        <span className="title-topline-right"><img className="title-topline-mark" src={`${import.meta.env.BASE_URL}icon.svg`} alt="" aria-hidden="true" draggable={false} />WISTERIA FRONTIER</span>
        <button type="button" className="title-topline-mail" ref={mailButtonRef} data-sfx="toggle" aria-label="Feedback" title="Feedback" onClick={() => setFeedbackOpen(true)}>
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m4 7 8 6 8-6" /></svg>
        </button>
        {!loading && (
          <SettingsButton buttonRef={settingsGearRef} onClick={() => onOpenSettings?.()} />
        )}
      </div>
      <div className="title-content">
        <div className="title-copy">
          <h1>SHADOW<br/><em>BREATH</em></h1>
          <div className="title-subtitle">DEMON HUNTER</div>
          <p className="title-description">When darkness rises, the blade remembers.<br/>Choose your path. Defy the night.</p>
{/* Patch Notes / Updates card (flows below the title description on wide screens) */}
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
                '--mode-accent': '#ffad66',
                backgroundImage: `linear-gradient(92deg, rgba(6,12,22,0.94) 0%, rgba(6,12,22,0.76) 44%, rgba(6,12,22,0.32) 74%, rgba(6,12,22,0.20) 100%), url("${assetUrl('world-map-mobile.webp')}")`,
              } as React.CSSProperties}
              onMouseEnter={() => playCardHover(0)}
              onFocus={() => playCardHover(0)}
              onClick={() => (onSelectMode ? onSelectMode('story') : onEnter())}
            >
              <CampaignEmblem className="title-mode-hero-art" />
              <span className="title-mode-hero-copy">
                <span className="title-mode-hero-kicker">CAMPAIGN</span>
                <strong>{hasStoryProgress ? 'Continue Story' : 'Play Story'}</strong>
                <small>
                  {storyStars > 0
                    ? `★ ${storyStars}/${maxStoryStars} · ${save.difficulty.toUpperCase()} · Wisteria Frontier · Chapter ${currentChapter}`
                    : '7 Chapters · Wisteria Frontier'}
                </small>
              </span>
              <span className="title-mode-hero-go" aria-hidden="true">→</span>
            </button>

            <div className="title-mode-grid">
              {HOME_MODE_CARDS.map((card, cardIndex) => {
                const isActive = card.id !== 'arena' && save.mode === card.id;
                const detail = (() => {
                  switch (card.id) {
                    case 'survival':
                      return save.survivalBestWave > 0 ? `Best: Wave ${save.survivalBestWave}` : 'Survive the Horde';
                    case 'bossRush': {
                      const best = save.bossRushBestTime ?? 0;
                      if (!best) return 'No clear yet';
                      const mins = Math.floor(best / 60);
                      const secs = Math.round(best % 60);
                      return `Best Clear: ${mins}:${String(secs).padStart(2, '0')}`;
                    }
                    case 'lanternDefense':
                      return (save.lanternBestWave ?? 0) > 0 ? `Best: Wave ${save.lanternBestWave}` : 'Defend the Shrine';
                    case 'arena': {
                      const arena = save.arena;
                      return arena && arena.trophies > 0 ? `${arena.trophies} Trophies` : 'Ranked Ladder';
                    }
                    default:
                      return 'Practice & Combos';
                  }
                })();
                return (
                  <button
                    key={card.id}
                    type="button"
                    className={`title-mode-card${isActive ? ' is-active' : ''}`}
                    style={{ '--mode-accent': card.accent } as React.CSSProperties}
                    data-mode={card.id}
                    data-sfx="custom"
                    onMouseEnter={() => playCardHover(cardIndex + 1)}
                    onFocus={() => playCardHover(cardIndex + 1)}
                    onClick={() => handleModeCard(card.id)}
                  >
                    <ModeEmblem mode={card.id} className="title-mode-card-art" />
                    <span className="title-mode-card-text">
                      <strong>{card.label}</strong>
                      <small>{card.sub}</small>
                      <span className="title-mode-card-detail">{detail}</span>
                    </span>
                    {isActive && <span className="title-mode-dot" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      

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
            <a className="title-benchmark-link" href={benchmarkHref} data-sfx="toggle" title="PixiJS vs Canvas 2D renderer benchmark">BENCHMARK</a>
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
            aria-labelledby="updates-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="settings-header">
              <div>
                <div className="settings-kicker">Patch Notes</div>
                <h2 id="updates-modal-title">Updates &amp; Changelog</h2>
              </div>
              <button
                ref={updatesCloseRef}
                className="settings-done-link"
                type="button"
                data-sfx="toggle"
                aria-label="Close updates"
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
      {feedbackOpen && !loading && (
        <div
          className="title-modal-backdrop"
          role="presentation"
          onClick={() => { onUiCue?.('dismiss'); setFeedbackOpen(false); }}
        >
          <section
            className="title-modal title-modal-editorial title-modal-feedback"
            role="dialog"
            aria-modal="true"
            aria-labelledby="feedback-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="settings-header">
              <div>
                <h2 id="feedback-modal-title">Send feedback</h2>
              </div>
              <button
                className="settings-done-link"
                type="button"
                data-sfx="toggle"
                aria-label="Close feedback"
                onClick={() => setFeedbackOpen(false)}
              >
                Done
              </button>
            </header>
            <form onSubmit={handleFeedbackSubmit} noValidate>
              <fieldset className="feedback-types">
                <legend>Feedback type</legend>
                {([['bug', 'Bug report'], ['suggestion', 'Suggestion'], ['question', 'Question'], ['other', 'Other']] as const).map(([value, label]) => (
                  <label key={value} className="feedback-type">
                    <input type="radio" name="feedback-type" value={value} checked={feedbackType === value} onChange={() => setFeedbackType(value)} />
                    {label}
                  </label>
                ))}
              </fieldset>
              <label className="feedback-field">
                <span>Title</span>
                <input ref={feedbackTitleRef} type="text" value={feedbackTitle} onChange={(event) => { setFeedbackTitle(event.target.value); setFeedbackError(null); }} placeholder="Short summary, e.g. Crash when loading boss 3" maxLength={120} aria-invalid={feedbackError ? true : undefined} />
              </label>
              <label className="feedback-field">
                <span>Details</span>
                <textarea value={feedbackMessage} onChange={(event) => { setFeedbackMessage(event.target.value); setFeedbackError(null); }} rows={6} placeholder="What happened? What did you expect? Steps to reproduce help a lot." aria-invalid={feedbackError ? true : undefined} />
              </label>
              <label className="feedback-check">
                <input type="checkbox" checked={includeDiagnostics} onChange={(event) => setIncludeDiagnostics(event.target.checked)} />
                <span>Attach diagnostics<small>Viewport, device and current hero/mode info. No personal data.</small></span>
              </label>
              {feedbackError && <p className="feedback-error" role="alert">{feedbackError}</p>}
              {feedbackCopied && <p className="feedback-ok" role="status">Copied. Paste it into an email, Discord, or a GitHub issue to send it.</p>}
              <div className="feedback-actions">
                <button type="button" className="feedback-copy" data-sfx="toggle" onClick={handleCopyFeedback}>Copy feedback text</button>
                <button type="submit" className="feedback-send" data-sfx="toggle">Send via GitHub</button>
              </div>
              <p className="settings-foot-note">Send opens a prefilled GitHub issue in your browser. Nothing is posted until you submit it there.</p>
            </form>
          </section>
        </div>
      )}
    </section>
  );
}
