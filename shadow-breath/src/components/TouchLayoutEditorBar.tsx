import {
  DEFAULT_TOUCH_LAYOUT,
  TOUCH_BUTTON_SLOT_LABELS,
  TOUCH_LAYOUT_PRESETS,
  TOUCH_MAX_OPACITY,
  TOUCH_MAX_SCALE,
  TOUCH_MIN_OPACITY,
  TOUCH_MIN_SCALE,
  cloneTouchLayout,
  flipTouchLayoutHorizontal,
  type TouchButtonSlotId,
  type TouchClusterId,
  type TouchLayoutConfig,
} from '../game/controls';

interface TouchLayoutEditorBarProps {
  layout: TouchLayoutConfig;
  selectedCluster: TouchClusterId;
  onSelectCluster: (id: TouchClusterId) => void;
  selectedButton: TouchButtonSlotId | null;
  onSelectButton: (slot: TouchButtonSlotId | null) => void;
  onChangeLayout: (next: TouchLayoutConfig) => void;
  onDone: () => void;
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
  collapsed = false,
  onToggleCollapsed,
}: TouchLayoutEditorBarProps) {
  const cluster = layout[selectedCluster];
  const btnOffset = selectedButton ? layout.buttonOffsets?.[selectedButton] : undefined;
  const activeScale = selectedButton ? (btnOffset?.scale ?? 1) : cluster.scale;
  const scalePct = Math.round(activeScale * 100);
  const opacityPct = Math.round(layout.opacity * 100);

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

  const setOpacity = (opacity: number) => {
    onChangeLayout({ ...layout, opacity });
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
            onChange={(e) => setScale(Number(e.target.value))}
          />
        </label>

        <label className="touch-editor-slider">
          <span>Opacity <b>{opacityPct}%</b></span>
          <input
            type="range"
            min={TOUCH_MIN_OPACITY}
            max={TOUCH_MAX_OPACITY}
            step={0.02}
            value={layout.opacity}
            onChange={(e) => setOpacity(Number(e.target.value))}
          />
        </label>
      </div>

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
            onChangeLayout(cloneTouchLayout(DEFAULT_TOUCH_LAYOUT));
          }}
        >
          Reset All
        </button>
      </div>
    </div>
  );
}
