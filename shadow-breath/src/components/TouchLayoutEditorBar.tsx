import type { UiCue } from '../audio';
import { detentFromSlider } from '../game/uiSfx';
import { useState } from 'react';
import {
  defaultTouchLayoutForDevice,
  TOUCH_BUTTON_SLOT_LABELS,
  TOUCH_DEADZONE_DEFAULT,
  TOUCH_DEADZONE_MAX,
  TOUCH_DEADZONE_MIN,
  TOUCH_LAYOUT_PRESETS,
  TOUCH_MAX_OPACITY,
  TOUCH_MAX_SCALE,
  TOUCH_MIN_OPACITY,
  TOUCH_MIN_SCALE,
  TOUCH_PROFILE_MAX,
  cloneTouchLayout,
  flipTouchLayoutHorizontal,
  type TouchButtonSlotId,
  type TouchClusterId,
  type TouchLayoutConfig,
  type TouchLayoutProfile,
} from '../game/controls';

interface TouchLayoutEditorBarProps {
  layout: TouchLayoutConfig;
  selectedCluster: TouchClusterId;
  onSelectCluster: (id: TouchClusterId) => void;
  selectedButton: TouchButtonSlotId | null;
  onSelectButton: (slot: TouchButtonSlotId | null) => void;
  onChangeLayout: (next: TouchLayoutConfig) => void;
  onDone: () => void;
  onUiCue?: (cue: UiCue, value?: number) => void;
  /** Named layout profiles (optional; hidden when not provided). */
  profiles?: TouchLayoutProfile[];
  /** The profile currently being edited (hero-resolved in the app shell). */
  activeProfileId?: string;
  onSwitchProfile?: (id: string) => void;
  onCreateProfile?: () => void;
  onDeleteProfile?: (id: string) => void;
  onRenameProfile?: (name: string) => void;
  /** Current hero name for the per-hero assignment toggle. */
  heroLabel?: string | null;
  heroAssigned?: boolean;
  onToggleHeroAssign?: () => void;
  /** Collapsed (slim pill) state — set manually or auto while dragging. */
  collapsed?: boolean;
  onToggleCollapsed?: () => void;
}

const CLUSTERS: readonly { id: TouchClusterId; label: string }[] = [
  { id: 'move', label: 'Move' },
  { id: 'combat', label: 'Combat' },
  { id: 'utility', label: 'Utility' },
];

export function TouchLayoutEditorBar({
  layout,
  selectedCluster,
  onSelectCluster,
  selectedButton,
  onSelectButton,
  onChangeLayout,
  onDone,
  onUiCue,
  collapsed = false,
  onToggleCollapsed,
  profiles,
  activeProfileId,
  onSwitchProfile,
  onCreateProfile,
  onDeleteProfile,
  onRenameProfile,
  heroLabel = null,
  heroAssigned = false,
  onToggleHeroAssign,
}: TouchLayoutEditorBarProps) {
  const cluster = layout[selectedCluster];
  const btnOffset = selectedButton ? layout.buttonOffsets?.[selectedButton] : undefined;
  const activeScale = selectedButton ? (btnOffset?.scale ?? 1) : cluster.scale;
  const scalePct = Math.round(activeScale * 100);

  const setScale = (scale: number) => {
    if (selectedButton) {
      const prevOffsets = layout.buttonOffsets ?? {};
      const current = prevOffsets[selectedButton] ?? { x: 0, y: 0, scale: 1 };
      onChangeLayout({
        ...layout,
        buttonOffsets: {
          ...prevOffsets,
          [selectedButton]: { ...current, scale },
        },
      });
      return;
    }
    onChangeLayout({
      ...layout,
      [selectedCluster]: { ...cluster, scale },
    });
  };

  const resetSelectedButton = () => {
    if (!selectedButton || !layout.buttonOffsets) return;
    const nextOffsets = { ...layout.buttonOffsets };
    delete nextOffsets[selectedButton];
    onChangeLayout({ ...layout, buttonOffsets: nextOffsets });
  };

  const [confirmDeleteProfile, setConfirmDeleteProfile] = useState(false);
  const activeProfile = profiles?.find((entry) => entry.id === activeProfileId) ?? profiles?.[0];
  const buttonOpacity = selectedButton ? (btnOffset?.opacity ?? 1) : layout.opacity;

  const setOpacity = (opacity: number) => {
    if (selectedButton) {
      const prevOffsets = layout.buttonOffsets ?? {};
      const current = prevOffsets[selectedButton] ?? { x: 0, y: 0, scale: 1 };
      onChangeLayout({
        ...layout,
        buttonOffsets: {
          ...prevOffsets,
          [selectedButton]: { ...current, opacity },
        },
      });
      return;
    }
    onChangeLayout({ ...layout, opacity });
  };

  const handleDeleteProfile = () => {
    if (!activeProfile || !onDeleteProfile) return;
    if (!confirmDeleteProfile) {
      setConfirmDeleteProfile(true);
      return;
    }
    setConfirmDeleteProfile(false);
    onDeleteProfile(activeProfile.id);
  };

  return (
    <div
      className={`touch-editor-bar${collapsed ? ' is-collapsed' : ''}`}
      role="region"
      aria-label="Touch controls layout editor"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="touch-editor-head">
        <span className="touch-editor-title">✦ Edit Layout</span>
        <span className="touch-editor-hint">
          {selectedButton
            ? `Editing ${TOUCH_BUTTON_SLOT_LABELS[selectedButton]} · Drag to reposition`
            : 'Drag any button individually · Drag ⠿ tag to move group'}
        </span>
        {onToggleCollapsed && (
          <button
            type="button"
            className="touch-editor-collapse"
            data-sfx="toggle"
            aria-expanded={!collapsed}
            aria-label={collapsed ? 'Expand layout editor panel' : 'Collapse layout editor panel'}
            onClick={onToggleCollapsed}
          >
            {collapsed ? '▾' : '▴'}
          </button>
        )}
        <button type="button" className="touch-editor-done" data-sfx="toggle" onClick={onDone}>
          Done
        </button>
      </div>

      <div className="touch-editor-row">
        <div className="touch-editor-pills" role="group" aria-label="Select control group">
          {CLUSTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              data-sfx="toggle"
              aria-pressed={!selectedButton && selectedCluster === item.id}
              className={`touch-editor-pill${!selectedButton && selectedCluster === item.id ? ' active' : ''}`}
              onClick={() => {
                onSelectButton(null);
                onSelectCluster(item.id);
              }}
            >
              {item.label}
            </button>
          ))}
        </div>

        <label className="touch-editor-slider">
          <span>
            {selectedButton ? TOUCH_BUTTON_SLOT_LABELS[selectedButton] : 'Group'} Size <b>{scalePct}%</b>
          </span>
          <input
            type="range"
            min={TOUCH_MIN_SCALE}
            max={TOUCH_MAX_SCALE}
            step={0.02}
            value={activeScale}
            onChange={(e) => {
              setScale(Number(e.target.value));
              detentFromSlider(e.currentTarget, onUiCue);
            }}
          />
        </label>

        <label className="touch-editor-slider">
          <span>
            {selectedButton ? `${TOUCH_BUTTON_SLOT_LABELS[selectedButton]} Opacity` : 'Opacity'}{' '}
            <b>{Math.round(buttonOpacity * 100)}%</b>
          </span>
          <input
            type="range"
            min={TOUCH_MIN_OPACITY}
            max={TOUCH_MAX_OPACITY}
            step={0.02}
            value={buttonOpacity}
            onChange={(e) => {
              setOpacity(Number(e.target.value));
              detentFromSlider(e.currentTarget, onUiCue);
            }}
          />
        </label>

        {selectedCluster === 'move' && !selectedButton && (
          <>
            <label className="touch-editor-slider">
              <span>
                Stick Deadzone <b>{Math.round(layout.joystickDeadzone ?? TOUCH_DEADZONE_DEFAULT)}px</b>
              </span>
              <input
                type="range"
                min={TOUCH_DEADZONE_MIN}
                max={TOUCH_DEADZONE_MAX}
                step={2}
                value={layout.joystickDeadzone ?? TOUCH_DEADZONE_DEFAULT}
                onChange={(e) => {
                  onChangeLayout({ ...layout, joystickDeadzone: Number(e.target.value) });
                  detentFromSlider(e.currentTarget, onUiCue);
                }}
              />
            </label>
            <button
              type="button"
              className="touch-editor-mini"
              data-sfx="toggle"
              aria-pressed={(layout.joystickMode ?? 'fixed') === 'floating'}
              onClick={() =>
                onChangeLayout({
                  ...layout,
                  joystickMode: (layout.joystickMode ?? 'fixed') === 'floating' ? 'fixed' : 'floating',
                })
              }
            >
              Stick: {(layout.joystickMode ?? 'fixed') === 'floating' ? 'Floating' : 'Fixed'}
            </button>
            <button
              type="button"
              className="touch-editor-mini"
              data-sfx="toggle"
              aria-pressed={(layout.joystickStyle ?? 'plate') === 'ring'}
              onClick={() =>
                onChangeLayout({
                  ...layout,
                  joystickStyle: (layout.joystickStyle ?? 'plate') === 'ring' ? 'plate' : 'ring',
                })
              }
            >
              Pad: {(layout.joystickStyle ?? 'plate') === 'ring' ? 'Ring' : 'Plate'}
            </button>
          </>
        )}
      </div>

      {profiles && profiles.length > 0 && (
        <div className="touch-editor-profiles" role="group" aria-label="Layout profiles">
          <select
            className="touch-editor-profile-select"
            aria-label="Active layout profile"
            value={activeProfile?.id ?? profiles[0].id}
            onChange={(e) => {
              setConfirmDeleteProfile(false);
              onSwitchProfile?.(e.target.value);
            }}
          >
            {profiles.map((profile) => (
              <option key={profile.id} value={profile.id}>
                {profile.name}
              </option>
            ))}
          </select>
          <input
            className="touch-editor-profile-name"
            aria-label="Profile name"
            value={activeProfile?.name ?? ''}
            maxLength={24}
            onChange={(e) => onRenameProfile?.(e.target.value)}
          />
          <button
            type="button"
            className="touch-editor-mini"
            data-sfx="toggle"
            disabled={profiles.length >= TOUCH_PROFILE_MAX}
            onClick={() => onCreateProfile?.()}
          >
            + New
          </button>
          <button
            type="button"
            className={`touch-editor-mini${confirmDeleteProfile ? ' is-reset' : ''}`}
            data-sfx="toggle"
            disabled={profiles.length <= 1}
            onClick={handleDeleteProfile}
          >
            {confirmDeleteProfile ? 'Delete?' : 'Delete'}
          </button>
          {heroLabel && onToggleHeroAssign && (
            <button
              type="button"
              className="touch-editor-mini"
              data-sfx="toggle"
              aria-pressed={heroAssigned}
              onClick={() => onToggleHeroAssign?.()}
            >
              Use for {heroLabel}
            </button>
          )}
        </div>
      )}

      <div className="touch-editor-actions">
        {selectedButton && (
          <button
            type="button"
            className="touch-editor-mini"
            data-sfx="toggle"
            onClick={resetSelectedButton}
          >
            Center {TOUCH_BUTTON_SLOT_LABELS[selectedButton]}
          </button>
        )}
        <button
          type="button"
          className="touch-editor-mini"
          data-sfx="toggle"
          onClick={() => {
            onSelectButton(null);
            onChangeLayout(cloneTouchLayout(TOUCH_LAYOUT_PRESETS.compact));
          }}
        >
          Compact
        </button>
        <button
          type="button"
          className="touch-editor-mini"
          data-sfx="toggle"
          onClick={() => {
            onSelectButton(null);
            onChangeLayout(cloneTouchLayout(TOUCH_LAYOUT_PRESETS.large));
          }}
        >
          Large
        </button>
        <button
          type="button"
          className="touch-editor-mini"
          data-sfx="toggle"
          onClick={() => onChangeLayout(flipTouchLayoutHorizontal(layout))}
        >
          ⇄ Flip
        </button>
        <button
          type="button"
          className="touch-editor-mini is-reset"
          data-sfx="toggle"
          onClick={() => {
            onSelectButton(null);
            onChangeLayout(defaultTouchLayoutForDevice());
          }}
        >
          Reset All
        </button>
      </div>
    </div>
  );
}
