import { useCallback, useEffect, useRef, useState } from 'react';
import type { MusicScene } from '../dungeonMusic';
import type { HeroEntranceCandidateId } from '../audio';
import type { AudioSettings } from '../game/audioSettings';
import type { TouchOverlayMode } from '../game/controls';
import type { GraphicsSettings } from '../game/graphicsSettings';
import type { Keybindings } from '../game/keybindings';
import { AudioSettingsPanel } from './AudioSettingsPanel';
import { GraphicsSettingsPanel } from './GraphicsSettingsPanel';
import { KeybindingsPanel } from './KeybindingsPanel';
import { IN_APP_BACK_EVENT } from './TouchSafeguardHost';
import { clearGameCaches, formatCacheBytes, getGameCacheSizeBytes, supportsGameCache } from '../swRegister';

export type SettingsTab = 'audio' | 'graphics' | 'controls';

interface SettingsOverlayProps {
  audio: AudioSettings;
  graphics: GraphicsSettings;
  keybindings: Keybindings;
  touchOverlay: TouchOverlayMode;
  showTouchKeyHints: boolean;
  initialTab?: SettingsTab;
  onClose: () => void;
  onChangeAudio: (next: AudioSettings) => void;
  onChangeGraphics: (next: GraphicsSettings) => void;
  onChangeKeybindings: (next: Keybindings) => void;
  onChangeTouchOverlay: (next: TouchOverlayMode) => void;
  onChangeShowTouchKeyHints: (next: boolean) => void;
  onEditTouchLayout: () => void;
  onPreviewSfx?: (kind: 'click' | 'slash') => void;
  onPreviewVoice?: () => void;
  onPreviewHeroEntrance?: (id: HeroEntranceCandidateId) => void;
  activePreviewScene?: MusicScene | null;
  onPreviewScene?: (scene: MusicScene | null) => void;
}

const TABS: readonly { id: SettingsTab; label: string; accent: string }[] = [
  { id: 'audio', label: 'Audio', accent: '#8de7ff' },
  { id: 'graphics', label: 'Graphics', accent: '#c4b5fd' },
  { id: 'controls', label: 'Controls', accent: '#fde68a' },
];

/**
 * The app-wide settings dialog: one implementation, rendered once by App, opened
 * from the shared gear on every screen (including mid-battle, where the caller
 * pauses the run first).
 */
export function SettingsOverlay({
  audio,
  graphics,
  keybindings,
  touchOverlay,
  showTouchKeyHints,
  initialTab = 'audio',
  onClose,
  onChangeAudio,
  onChangeGraphics,
  onChangeKeybindings,
  onChangeTouchOverlay,
  onChangeShowTouchKeyHints,
  onEditTouchLayout,
  onPreviewSfx,
  onPreviewVoice,
  onPreviewHeroEntrance,
  activePreviewScene = null,
  onPreviewScene,
}: SettingsOverlayProps) {
  const [tab, setTab] = useState<SettingsTab>(initialTab);
  const [cacheBytes, setCacheBytes] = useState<number | null>(null);
  const [clearingCache, setClearingCache] = useState(false);
  const doneRef = useRef<HTMLButtonElement>(null);

  // Deep links (pause menu → Controls) land on the requested tab.
  useEffect(() => { setTab(initialTab); }, [initialTab]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    const onInAppBack = (event: Event) => {
      event.preventDefault();
      event.stopPropagation();
      onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener(IN_APP_BACK_EVENT, onInAppBack, { capture: true });
    const focusTimer = window.setTimeout(() => doneRef.current?.focus(), 0);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener(IN_APP_BACK_EVENT, onInAppBack, { capture: true });
    };
  }, [onClose]);

  useEffect(() => {
    if (!supportsGameCache()) return;
    let active = true;
    void getGameCacheSizeBytes().then((bytes) => {
      if (active) setCacheBytes(bytes);
    });
    return () => { active = false; };
  }, []);

  const handleClearCache = useCallback(async () => {
    setClearingCache(true);
    await clearGameCaches();
    setCacheBytes(0);
    setClearingCache(false);
  }, []);

  return (
    <div
      className="title-modal-backdrop settings-overlay-backdrop"
      role="presentation"
      onClick={() => { onPreviewScene?.(null); onClose(); }}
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
            ref={doneRef}
            className="settings-done-link"
            type="button"
            data-sfx="toggle"
            onClick={() => { onPreviewScene?.(null); onClose(); }}
          >
            Done
          </button>
        </header>

        <nav className="settings-tabs" role="tablist" aria-label="Settings sections">
          {TABS.map((entry) => (
            <button
              key={entry.id}
              type="button"
              role="tab"
              data-sfx="toggle"
              aria-selected={tab === entry.id}
              className={`settings-tab${tab === entry.id ? ' active' : ''}`}
              style={{ '--tab-accent': entry.accent } as React.CSSProperties}
              onClick={() => setTab(entry.id)}
            >
              {entry.label}
            </button>
          ))}
        </nav>

        <div className="settings-body" key={tab}>
          {tab === 'audio' ? (
            <AudioSettingsPanel
              settings={audio}
              onChange={onChangeAudio}
              onPreviewSfx={onPreviewSfx}
              onPreviewVoice={onPreviewVoice}
              onPreviewHeroEntrance={onPreviewHeroEntrance}
              activePreviewScene={activePreviewScene}
              onPreviewScene={onPreviewScene}
              showTrackPreview
            />
          ) : tab === 'graphics' ? (
            <GraphicsSettingsPanel settings={graphics} onChange={onChangeGraphics} />
          ) : (
            <KeybindingsPanel
              keybindings={keybindings}
              onChange={onChangeKeybindings}
              touchOverlay={touchOverlay}
              onChangeTouchOverlay={onChangeTouchOverlay}
              showTouchKeyHints={showTouchKeyHints}
              onChangeShowTouchKeyHints={onChangeShowTouchKeyHints}
              onEditTouchLayout={() => { onClose(); onEditTouchLayout(); }}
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
  );
}
