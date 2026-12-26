import { useEffect, useState } from 'react';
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
  compact?: boolean;
}

const GROUPS: readonly ('Movement' | 'Combat' | 'System')[] = ['Movement', 'Combat', 'System'];

export function KeybindingsPanel({
  keybindings,
  onChange,
  onListeningChange,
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
