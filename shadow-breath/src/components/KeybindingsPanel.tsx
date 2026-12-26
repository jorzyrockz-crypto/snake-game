import { useEffect, useState } from 'react';
import type { TouchOverlayMode } from '../game/controls';
import {
  DEFAULT_KEYBINDINGS,
  KEYBIND_META,
  formatKeyLabel,
  rebindKey,
  type KeybindAction,
  type Keybindings,
} from '../game/keybindings';

interface KeybindingsPanelProps {
  keybindings: Keybindings;
  onChange: (next: Keybindings) => void;
  onListeningChange?: (listening: boolean) => void;
  touchOverlay?: TouchOverlayMode;
  onChangeTouchOverlay?: (next: TouchOverlayMode) => void;
  showTouchKeyHints?: boolean;
  onChangeShowTouchKeyHints?: (next: boolean) => void;
  onEditTouchLayout?: () => void;
  compact?: boolean;
}

const GROUPS: readonly ('Movement' | 'Combat' | 'System')[] = ['Movement', 'Combat', 'System'];
const TOUCH_OPTIONS: readonly { id: TouchOverlayMode; label: string; desc: string }[] = [
  { id: 'auto', label: 'Auto', desc: 'Follow device touch detection' },
  { id: 'on', label: 'On', desc: 'Always show on-screen controls' },
  { id: 'off', label: 'Off', desc: 'Hide on-screen controls' },
];

export function KeybindingsPanel({
  keybindings,
  onChange,
  onListeningChange,
  touchOverlay = 'auto',
  onChangeTouchOverlay,
  showTouchKeyHints = true,
  onChangeShowTouchKeyHints,
  onEditTouchLayout,
  compact = false,
}: KeybindingsPanelProps) {
  const [listening, setListening] = useState<KeybindAction | null>(null);
  const [note, setNote] = useState('');

  useEffect(() => {
    onListeningChange?.(listening !== null);
    return () => {
      if (listening !== null) onListeningChange?.(false);
    };
  }, [listening, onListeningChange]);

  useEffect(() => {
    if (!listening) return;
    const onKeyDown = (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopPropagation();
      if (event.key === 'Escape') {
        setListening(null);
        setNote('Rebind cancelled.');
        return;
      }
      const next = rebindKey(keybindings, listening, event.key);
      if (next === keybindings) {
        setListening(null);
        return;
      }
      const targetMeta = KEYBIND_META.find((m) => m.action === listening);
      const swapped = KEYBIND_META.find(
        (m) => m.action !== listening && keybindings[m.action] !== next[m.action],
      );
      onChange(next);
      setListening(null);
      if (targetMeta && swapped) {
        setNote(`Bound ${targetMeta.label} → ${formatKeyLabel(next[listening])} (swapped with ${swapped.label})`);
      } else if (targetMeta) {
        setNote(`Bound ${targetMeta.label} → ${formatKeyLabel(next[listening])}`);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [keybindings, listening, onChange]);

  const handleReset = () => {
    setListening(null);
    onChange({ ...DEFAULT_KEYBINDINGS });
    setNote('Restored default keybindings.');
  };

  return (
    <div className={`keybinds-panel${compact ? ' is-compact' : ''}`}>
      {onChangeTouchOverlay && (
        <div className="controls-overlay-bar">
          <div className="controls-overlay-title-wrap">
            <span className="controls-overlay-title">Touch Overlay</span>
            <span className="controls-overlay-desc">
              {TOUCH_OPTIONS.find((opt) => opt.id === touchOverlay)?.desc}
            </span>
          </div>
          <div className="controls-overlay-actions">
            <div className="controls-overlay-tabs" role="group" aria-label="Touch controls overlay mode">
              {TOUCH_OPTIONS.map((opt) => {
                const selected = touchOverlay === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-sfx="toggle"
                    data-touch-overlay-option={opt.id}
                    aria-pressed={selected}
                    className={`controls-overlay-tab${selected ? ' active' : ''}`}
                    onClick={() => onChangeTouchOverlay(opt.id)}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            {onChangeShowTouchKeyHints && touchOverlay !== 'off' && (
              <button
                type="button"
                data-sfx="toggle"
                aria-pressed={showTouchKeyHints}
                className={`controls-overlay-link${showTouchKeyHints ? ' is-on' : ''}`}
                onClick={() => onChangeShowTouchKeyHints(!showTouchKeyHints)}
              >
                Keys: {showTouchKeyHints ? 'Shown' : 'Hidden'}
              </button>
            )}
            {onEditTouchLayout && (
              <button
                type="button"
                data-sfx="toggle"
                className="controls-overlay-link is-accent"
                onClick={onEditTouchLayout}
              >
                ✦ Move / Resize
              </button>
            )}
          </div>
        </div>
      )}
      <div className="keybinds-head">
        <span>{listening ? 'Press any key… (Esc to cancel)' : 'Click a key to rebind'}</span>
        <button type="button" className="keybinds-reset-btn" data-sfx="toggle" onClick={handleReset}>
          Reset defaults
        </button>
      </div>
      <div className="keybinds-groups">
        {GROUPS.map((group) => (
          <div className="keybinds-group" key={group}>
            <div className="keybinds-group-title">{group}</div>
            <div className="keybinds-grid">
              {KEYBIND_META.filter((m) => m.group === group).map((meta) => {
                const isListening = listening === meta.action;
                return (
                  <div className="keybinds-row" key={meta.action}>
                    <span className="keybinds-label">{meta.label}</span>
                    <button
                      type="button"
                      data-sfx="toggle"
                      className={`keybinds-key-btn${isListening ? ' is-listening' : ''}`}
                      aria-label={`Rebind ${meta.label} (currently ${formatKeyLabel(keybindings[meta.action])})`}
                      onClick={() => {
                        setNote('');
                        setListening(isListening ? null : meta.action);
                      }}
                    >
                      {isListening ? '…' : formatKeyLabel(keybindings[meta.action])}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      {note && <div className="keybinds-note" role="status">{note}</div>}
    </div>
  );
}
