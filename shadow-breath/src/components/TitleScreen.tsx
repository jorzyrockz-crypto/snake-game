import { useEffect, useState } from 'react';
import type { MusicScene } from '../dungeonMusic';
import { assetUrl } from '../game/assets';
import type { AudioSettings } from '../game/audioSettings';
import type { Keybindings } from '../game/keybindings';
import { GAME_UPDATES } from '../game/updates';
import type { SaveData } from '../game/types';
import { AudioSettingsPanel } from './AudioSettingsPanel';
import { KeybindingsPanel } from './KeybindingsPanel';

interface TitleScreenProps {
  save: SaveData;
  loading: boolean;
  progress: number;
  onNewGame: () => void;
  onContinue: () => void;
  onSurvival: () => void;
  onToggleMute: () => void;
  onChangeAudio: (next: AudioSettings) => void;
  onPreviewSfx: (kind: 'click' | 'slash') => void;
  activePreviewScene: MusicScene | null;
  onPreviewScene: (scene: MusicScene | null) => void;
  onChangeKeybindings: (next: Keybindings) => void;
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
  onNewGame,
  onContinue,
  onSurvival,
  onToggleMute,
  onChangeAudio,
  onPreviewSfx,
  activePreviewScene,
  onPreviewScene,
  onChangeKeybindings,
  onCredits,
}: TitleScreenProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [updatesOpen, setUpdatesOpen] = useState(false);
  const [updatesHidden, setUpdatesHidden] = useState(false);
  const [messageIndex, setMessageIndex] = useState(0);
  const latestUpdate = GAME_UPDATES[0];
  const clampedProgress = Math.max(0, Math.min(100, Math.round(progress)));
  const style = {
    backgroundImage: `linear-gradient(90deg,rgba(3,7,15,.94) 0%,rgba(3,7,15,.72) 42%,rgba(3,7,15,.22) 72%,rgba(3,7,15,.62) 100%),linear-gradient(0deg,rgba(3,7,15,.72),transparent 55%),url("${assetUrl('splash-screen.webp')}")`,
  };

  useEffect(() => {
    if (!loading) return;
    const timer = window.setInterval(() => setMessageIndex(current => (current + 1) % LOADING_MESSAGES.length), 2600);
    return () => window.clearInterval(timer);
  }, [loading]);

  return (
    <section className={`title-screen${loading ? ' is-loading' : ' is-ready'}`} style={style} aria-busy={loading}>
      <div className="title-topline"><span>AN ORIGINAL ACTION RPG</span><span>WISTERIA FRONTIER</span></div>
      <div className="title-content">
        <div className="title-mark">影</div>
        <div className="title-eyebrow">THE NIGHT IS NOT YOURS</div>
        <h1>SHADOW<br/><em>BREATH</em></h1>
        <div className="title-subtitle">DEMON HUNTER</div>
        <p className="title-description">When darkness rises, the blade remembers.<br/>Choose your path. Defy the night.</p>
        {loading ? (
          <div className="title-loading-panel" role="status" aria-live="polite">
            <div className="title-loading-message"><span className="title-loading-orb" />{LOADING_MESSAGES[messageIndex]}</div>
            <div className="title-loading-track" role="progressbar" aria-valuenow={clampedProgress} aria-valuemin={0} aria-valuemax={100} aria-label="Loading game resources"><i style={{ width: `${clampedProgress}%` }} /></div>
            <div className="title-loading-meta"><span>INITIALIZING FRONTIER</span><strong>{clampedProgress}%</strong></div>
          </div>
        ) : (
          <div className="title-actions">
            <button className="title-primary" onClick={onNewGame}>NEW GAME <b>→</b></button>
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
          <section className="title-modal title-modal-wide" role="dialog" aria-modal="true" aria-label="Game updates and changelog" onClick={event => event.stopPropagation()}>
            <div className="title-eyebrow">PATCH NOTES</div>
            <h2>Updates &amp; Changelog</h2>
            <div className="changelog-list">
              {GAME_UPDATES.map((entry) => (
                <article className="changelog-entry" key={entry.version}>
                  <div className="changelog-entry-head">
                    <span className="title-updates-badge">{entry.tag}</span>
                    <strong className="changelog-version">{entry.version}</strong>
                    <span className="changelog-date">{entry.date}</span>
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
            <button className="title-primary modal-close" type="button" onClick={() => setUpdatesOpen(false)}>CLOSE</button>
          </section>
        </div>
      )}
      {settingsOpen && !loading && <div className="title-modal-backdrop" role="presentation" onClick={() => { onPreviewScene(null); setSettingsOpen(false); }}>
        <section className="title-modal title-modal-wide" role="dialog" aria-modal="true" aria-label="Settings" onClick={event => event.stopPropagation()}>
          <div className="title-eyebrow">GAME OPTIONS</div><h2>Settings</h2>
          <div className="settings-section-label">MUSIC &amp; SOUND EFFECTS</div>
          <AudioSettingsPanel
            settings={save.audio}
            onChange={onChangeAudio}
            onPreviewSfx={onPreviewSfx}
            activePreviewScene={activePreviewScene}
            onPreviewScene={onPreviewScene}
            showTrackPreview
          />
          <div className="settings-section-label">KEYBOARD CONTROLS</div>
          <KeybindingsPanel keybindings={save.keybindings} onChange={onChangeKeybindings} />
          <p>Audio and keybindings are saved on this device.</p>
          <button className="title-primary modal-close" type="button" onClick={() => { onPreviewScene(null); setSettingsOpen(false); }}>DONE</button>
        </section>
      </div>}
    </section>
  );
}
