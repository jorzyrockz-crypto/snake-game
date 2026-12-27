import { useEffect, useState, type CSSProperties } from 'react';
import type { MusicScene } from '../dungeonMusic';
import { assetUrl, type DownloadProgress } from '../game/assets';
import type { AudioSettings } from '../game/audioSettings';
import type { TouchOverlayMode } from '../game/controls';
import type { GraphicsSettings } from '../game/graphicsSettings';
import type { Keybindings } from '../game/keybindings';
import { GAME_UPDATES } from '../game/updates';
import type { SaveData } from '../game/types';
import { AudioSettingsPanel } from './AudioSettingsPanel';
import { GraphicsSettingsPanel } from './GraphicsSettingsPanel';
import { KeybindingsPanel } from './KeybindingsPanel';
import { TitleBackdropParticles } from './TitleBackdropParticles';
import { IN_APP_BACK_EVENT } from './TouchSafeguardHost';
import { clearGameCaches, formatCacheBytes, getGameCacheSizeBytes, supportsGameCache } from '../swRegister';

interface TitleScreenProps {
  save: SaveData;
  loading: boolean;
  progress: number;
  loadingLabel?: string | null;
  /** Background battle-art download, tracked as a second line on the panel. */
  artProgress?: DownloadProgress;
  onNewGame: () => void;
  onContinue: () => void;
  onSurvival: () => void;
  onToggleMute: () => void;
  onChangeAudio: (next: AudioSettings) => void;
  onChangeGraphics: (next: GraphicsSettings) => void;
  onPreviewSfx: (kind: 'click' | 'slash') => void;
  activePreviewScene: MusicScene | null;
  onPreviewScene: (scene: MusicScene | null) => void;
  onChangeKeybindings: (next: Keybindings) => void;
  onChangeTouchOverlay: (next: TouchOverlayMode) => void;
  onChangeShowTouchKeyHints: (next: boolean) => void;
  onEditTouchLayout: () => void;
  onCredits: () => void;
}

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
  onNewGame,
  onContinue,
  onSurvival,
  onToggleMute,
  onChangeAudio,
  onChangeGraphics,
  onPreviewSfx,
  activePreviewScene,
  onPreviewScene,
  onChangeKeybindings,
  onChangeTouchOverlay,
  onChangeShowTouchKeyHints,
  onEditTouchLayout,
  onCredits,
}: TitleScreenProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<'audio' | 'graphics' | 'controls'>('audio');
  const [updatesOpen, setUpdatesOpen] = useState(false);
  const [updatesHidden, setUpdatesHidden] = useState(false);
  const [messageIndex, setMessageIndex] = useState(0);
  const [cacheBytes, setCacheBytes] = useState<number | null>(null);
  const [clearingCache, setClearingCache] = useState(false);
  const latestUpdate = GAME_UPDATES[0];
  const clampedProgress = Math.max(0, Math.min(100, Math.round(progress)));
  const artPct = artProgress && artProgress.total > 0
    ? Math.min(100, Math.round((artProgress.done / artProgress.total) * 100))
    : null;
  const style = {
    backgroundImage: `linear-gradient(90deg,rgba(3,7,15,.94) 0%,rgba(3,7,15,.72) 42%,rgba(3,7,15,.22) 72%,rgba(3,7,15,.62) 100%),linear-gradient(0deg,rgba(3,7,15,.72),transparent 55%),url("${assetUrl('splash-screen.webp')}")`,
  };

  useEffect(() => {
    if (!loading) return;
    const timer = window.setInterval(() => setMessageIndex(current => (current + 1) % LOADING_MESSAGES.length), 2600);
    return () => window.clearInterval(timer);
  }, [loading]);

  // Close Settings / Updates modal cleanly on in-app edge swipe or Android Back
  useEffect(() => {
    const onInAppBack = (event: Event) => {
      if (settingsOpen) {
        event.preventDefault();
        setSettingsOpen(false);
      } else if (updatesOpen) {
        event.preventDefault();
        setUpdatesOpen(false);
      }
    };
    window.addEventListener(IN_APP_BACK_EVENT, onInAppBack);
    return () => window.removeEventListener(IN_APP_BACK_EVENT, onInAppBack);
  }, [settingsOpen, updatesOpen]);

  useEffect(() => {
    if (!settingsOpen || !supportsGameCache()) return;
    let active = true;
    void getGameCacheSizeBytes().then((bytes) => {
      if (active) setCacheBytes(bytes);
    });
    return () => { active = false; };
  }, [settingsOpen]);

  const handleClearCache = async () => {
    setClearingCache(true);
    await clearGameCaches();
    setCacheBytes(0);
    setClearingCache(false);
  };

  return (
    <section className={`title-screen${loading ? ' is-loading' : ' is-ready'}`} style={style} aria-busy={loading}>
      <TitleBackdropParticles mode={save.graphics.ambientParticles} />
      <div className="title-topline"><span>AN ORIGINAL ACTION RPG</span><span>WISTERIA FRONTIER</span></div>
      <div className="title-content">
        <div className="title-mark">影</div>
        <div className="title-eyebrow">THE NIGHT IS NOT YOURS</div>
        <h1>SHADOW<br/><em>BREATH</em></h1>
        <div className="title-subtitle">DEMON HUNTER</div>
        <p className="title-description">When darkness rises, the blade remembers.<br/>Choose your path. Defy the night.</p>
        {loading ? (
          <div className="title-loading-panel" role="status" aria-live="polite">
            <div className="title-loading-message"><span className="title-loading-orb" />{loadingLabel ? <span className="title-loading-file">{loadingLabel}</span> : LOADING_MESSAGES[messageIndex]}</div>
            <div className="title-loading-track" role="progressbar" aria-valuenow={clampedProgress} aria-valuemin={0} aria-valuemax={100} aria-label="Loading game resources"><i style={{ width: `${clampedProgress}%` }} /></div>
            <div className="title-loading-meta"><span>INITIALIZING FRONTIER</span><strong>{clampedProgress}%</strong></div>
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
          <div className="title-actions">
            <button className="title-primary cta-pulse" onClick={onNewGame}>NEW GAME <b>→</b></button>
            <button className="title-secondary" onClick={onContinue}>CONTINUE <b>↗</b></button>
            <button className="title-secondary" onClick={onSurvival}>ENDLESS SURVIVAL <b>↗</b></button>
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
        <span>SIX HUNTERS. ONE FRONTIER.</span>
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
            <button onClick={() => setSettingsOpen(true)}>SETTINGS</button>
            <button onClick={onCredits}>CREDITS</button>
            <button data-sfx="custom" onClick={onToggleMute}>{save.muted ? 'SOUND OFF' : 'SOUND ON'}</button>
          </div>
        )}
      </div>
      {updatesOpen && !loading && (
        <div className="title-modal-backdrop" role="presentation" onClick={() => setUpdatesOpen(false)}>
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
      {settingsOpen && !loading && (
        <div
          className="title-modal-backdrop"
          role="presentation"
          onClick={() => { onPreviewScene(null); setSettingsOpen(false); }}
        >
          <section
            className="title-modal title-modal-editorial"
            role="dialog"
            aria-modal="true"
            aria-label="Settings"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="settings-header">
              <div>
                <div className="settings-kicker">Game Options</div>
                <h2>Settings</h2>
              </div>
              <button
                className="settings-done-link"
                type="button"
                data-sfx="toggle"
                onClick={() => { onPreviewScene(null); setSettingsOpen(false); }}
              >
                Done
              </button>
            </header>

            <nav className="settings-tabs" role="tablist" aria-label="Settings sections">
              <button
                type="button"
                role="tab"
                data-sfx="toggle"
                aria-selected={settingsTab === 'audio'}
                className={`settings-tab${settingsTab === 'audio' ? ' active' : ''}`}
                style={{ '--tab-accent': '#8de7ff' } as CSSProperties}
                onClick={() => setSettingsTab('audio')}
              >
                Audio
              </button>
              <button
                type="button"
                role="tab"
                data-sfx="toggle"
                aria-selected={settingsTab === 'graphics'}
                className={`settings-tab${settingsTab === 'graphics' ? ' active' : ''}`}
                style={{ '--tab-accent': '#c4b5fd' } as CSSProperties}
                onClick={() => setSettingsTab('graphics')}
              >
                Graphics
              </button>
              <button
                type="button"
                role="tab"
                data-sfx="toggle"
                aria-selected={settingsTab === 'controls'}
                className={`settings-tab${settingsTab === 'controls' ? ' active' : ''}`}
                style={{ '--tab-accent': '#fde68a' } as CSSProperties}
                onClick={() => setSettingsTab('controls')}
              >
                Controls
              </button>
            </nav>

            <div className="settings-body" key={settingsTab}>
              {settingsTab === 'audio' ? (
                <AudioSettingsPanel
                  settings={save.audio}
                  onChange={onChangeAudio}
                  onPreviewSfx={onPreviewSfx}
                  activePreviewScene={activePreviewScene}
                  onPreviewScene={onPreviewScene}
                  showTrackPreview
                />
              ) : settingsTab === 'graphics' ? (
                <GraphicsSettingsPanel
                  settings={save.graphics}
                  onChange={onChangeGraphics}
                />
              ) : (
                <KeybindingsPanel
                  keybindings={save.keybindings}
                  onChange={onChangeKeybindings}
                  touchOverlay={save.touchOverlay}
                  onChangeTouchOverlay={onChangeTouchOverlay}
                  showTouchKeyHints={save.showTouchKeyHints}
                  onChangeShowTouchKeyHints={onChangeShowTouchKeyHints}
                  onEditTouchLayout={() => {
                    setSettingsOpen(false);
                    onEditTouchLayout();
                  }}
                />
              )}
            </div>

            <p className="settings-foot-note">
              Audio, graphics, touch layout, and keybindings save automatically on this device.
              {supportsGameCache() && (
                <>
                  {' · '}
                  <span>
                    {cacheBytes !== null ? `Offline cache: ${formatCacheBytes(cacheBytes)}` : 'Offline cache active'}
                  </span>
                  {' · '}
                  <button
                    type="button"
                    disabled={clearingCache}
                    onClick={() => { void handleClearCache(); }}
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      color: '#fde68a',
                      font: 'inherit',
                      textDecoration: 'underline',
                      cursor: clearingCache ? 'default' : 'pointer',
                      opacity: clearingCache ? 0.6 : 0.9,
                    }}
                  >
                    {clearingCache ? 'Clearing…' : 'Clear cache'}
                  </button>
                </>
              )}
            </p>
          </section>
        </div>
      )}
    </section>
  );
}
