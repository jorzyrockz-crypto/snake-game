import type { UiCue } from '../audio';
import { detentFromSlider } from '../game/uiSfx';
import {
  GRAPHICS_PRESET_ORDER,
  applyGraphicsPreset,
  detectRecommendedGraphicsPreset,
  patchGraphicsSettings,
  type AmbientParticlesMode,
  type BattleRendererMode,
  type CombatVfxMode,
  type FrameCap,
  type GraphicsPresetId,
  type HeroSpriteQuality,
  type GraphicsSettings,
} from '../game/graphicsSettings';

interface GraphicsSettingsPanelProps {
  settings: GraphicsSettings;
  onChange: (next: GraphicsSettings) => void;
  compact?: boolean;
  onUiCue?: (cue: UiCue, value?: number) => void;
}

const PRESET_META: Readonly<Record<GraphicsPresetId, { label: string; accent: string }>> = {
  low: { label: 'Low', accent: '#94a3b8' },
  medium: { label: 'Medium', accent: '#7dd3fc' },
  mobile: { label: 'Mobile', accent: '#34d399' },
  high: { label: 'High', accent: '#8de7ff' },
  ultra: { label: 'Ultra', accent: '#fde68a' },
};

const AMBIENT_OPTIONS: readonly { id: AmbientParticlesMode; label: string }[] = [
  { id: 'off', label: 'Off' },
  { id: 'low', label: 'Low' },
  { id: 'full', label: 'Full' },
];

const FRAME_CAP_OPTIONS: readonly { id: FrameCap; label: string }[] = [
  { id: 30, label: '30' },
  { id: 60, label: '60' },
];

const HERO_SPRITE_OPTIONS: readonly { id: HeroSpriteQuality; label: string }[] = [
  { id: 'crisp', label: 'Crisp' },
  { id: 'balanced', label: 'Balanced' },
  { id: 'performance', label: 'Performance' },
];

const RENDERER_OPTIONS: readonly { id: BattleRendererMode; label: string }[] = [
  { id: 'auto', label: 'Auto' },
  { id: 'canvas', label: 'Canvas 2D' },
  { id: 'pixi', label: 'PixiJS' },
];

const VFX_OPTIONS: readonly { id: CombatVfxMode; label: string }[] = [
  { id: 'low', label: 'Low' },
  { id: 'full', label: 'Full' },
];

export function GraphicsSettingsPanel({
  settings,
  onChange,
  compact = false,
  onUiCue,
}: GraphicsSettingsPanelProps) {
  const recommended = detectRecommendedGraphicsPreset();
  const isCustom = settings.preset === 'custom';

  const patch = (nextPatch: Partial<Omit<GraphicsSettings, 'preset'>>) => {
    onChange(patchGraphicsSettings(settings, nextPatch));
  };

  const selectPreset = (preset: GraphicsPresetId) => {
    // Hero Sprite Quality, Cinematic Grade & Battle Renderer are separate dials: preset switches keep them.
    onChange(applyGraphicsPreset(preset, settings.showFps, settings.heroSpriteQuality, settings.cinematicGrade, settings.battleRenderer));
  };

  return (
    <div className={`graphics-panel${compact ? ' is-compact' : ''}`}>
      <div className="graphics-preset-bar">
        <div className="graphics-preset-tabs" role="tablist" aria-label="Graphics quality preset">
          {GRAPHICS_PRESET_ORDER.map((id) => {
            const meta = PRESET_META[id];
            const active = settings.preset === id;
            const isRec = id === recommended;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                data-sfx="toggle"
                aria-selected={active}
                className={`graphics-preset-tab${active ? ' active' : ''}`}
                style={{ '--tab-accent': meta.accent } as React.CSSProperties}
                onClick={() => selectPreset(id)}
              >
                {meta.label}
                {isRec && <span className="graphics-rec-dot" title="Recommended for this device" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
        <div className="graphics-preset-meta">
          {isCustom ? (
            <span className="graphics-custom-tag">Custom</span>
          ) : (
            <span className="graphics-rec-note">
              Recommended: <strong>{PRESET_META[recommended].label}</strong>
            </span>
          )}
          <button
            type="button"
            className="keybinds-reset-btn"
            data-sfx="toggle"
            onClick={() => onChange(applyGraphicsPreset(recommended, false))}
          >
            Reset
          </button>
        </div>
      </div>

      {/* Render Scale */}
      <div className="audio-row">
        <div className="audio-row-head">
          <div className="audio-row-title">
            <span className="audio-label">Render Scale</span>
            <span className="audio-sub">Internal resolution sharpness (DPR cap {settings.dprCap.toFixed(2).replace(/\.00$/, '')}×)</span>
          </div>
          <span className="graphics-readout">{Math.round(settings.renderScale * 100)}%</span>
        </div>
        <input
          className="audio-slider"
          type="range"
          min={65}
          max={125}
          step={5}
          value={Math.round(settings.renderScale * 100)}
          aria-label="Render scale percentage"
          onChange={(e) => {
            patch({ renderScale: Number(e.target.value) / 100 });
            detentFromSlider(e.currentTarget, onUiCue);
          }}
        />
      </div>

      {/* Frame Rate */}
      <div className="graphics-inline-row">
        <div className="audio-row-title">
          <span className="audio-label">Frame Rate</span>
          {!compact && (
            <span className="audio-sub">
              Canvas repaints per second · 30 runs cooler and lasts longer on battery
            </span>
          )}
        </div>
        <div className="controls-overlay-tabs" role="radiogroup" aria-label="Frame rate cap">
          {FRAME_CAP_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              role="radio"
              data-sfx="toggle"
              aria-checked={settings.frameCap === opt.id}
              className={`controls-overlay-tab${settings.frameCap === opt.id ? ' active' : ''}`}
              onClick={() => patch({ frameCap: opt.id })}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Screen Shake */}
      <div className="audio-row">
        <div className="audio-row-head">
          <div className="audio-row-title">
            <span className="audio-label">Screen Shake</span>
            <span className="audio-sub">Camera impact intensity on hits &amp; ultimates</span>
          </div>
          <span className="graphics-readout">{Math.round(settings.shakeIntensity * 100)}%</span>
        </div>
        <input
          className="audio-slider"
          type="range"
          min={0}
          max={100}
          step={5}
          value={Math.round(settings.shakeIntensity * 100)}
          aria-label="Screen shake intensity"
          onChange={(e) => {
            patch({ shakeIntensity: Number(e.target.value) / 100 });
            detentFromSlider(e.currentTarget, onUiCue);
          }}
        />
      </div>

      {/* Ambient Particles */}
      <div className="graphics-inline-row">
        <div className="audio-row-title">
          <span className="audio-label">Ambient Particles</span>
          {!compact && <span className="audio-sub">Stage embers, petals &amp; menu backdrop dust</span>}
        </div>
        <div className="controls-overlay-tabs" role="radiogroup" aria-label="Ambient particles">
          {AMBIENT_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              role="radio"
              data-sfx="toggle"
              aria-checked={settings.ambientParticles === opt.id}
              className={`controls-overlay-tab${settings.ambientParticles === opt.id ? ' active' : ''}`}
              onClick={() => patch({ ambientParticles: opt.id })}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Combat VFX */}
      <div className="graphics-inline-row">
        <div className="audio-row-title">
          <span className="audio-label">Combat VFX</span>
          {!compact && <span className="audio-sub">Attack sparks &amp; burst particles (telegraphs stay full)</span>}
        </div>
        <div className="controls-overlay-tabs" role="radiogroup" aria-label="Combat VFX density">
          {VFX_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              role="radio"
              data-sfx="toggle"
              aria-checked={settings.combatVfx === opt.id}
              className={`controls-overlay-tab${settings.combatVfx === opt.id ? ' active' : ''}`}
              onClick={() => patch({ combatVfx: opt.id })}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Hero Sprites — separate dial, independent of preset/governor */}
      <div className="graphics-inline-row">
        <div className="audio-row-title">
          <span className="audio-label">Hero Sprites</span>
          {!compact && (
            <span className="audio-sub">
              Your character only · Crisp = full-res art + lifts the DPR cap so it shows (auto-lowers if FPS collapses)
            </span>
          )}
        </div>
        <div className="controls-overlay-tabs" role="radiogroup" aria-label="Hero sprite quality">
          {HERO_SPRITE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              role="radio"
              data-sfx="toggle"
              aria-checked={settings.heroSpriteQuality === opt.id}
              className={`controls-overlay-tab${settings.heroSpriteQuality === opt.id ? ' active' : ''}`}
              onClick={() => patch({ heroSpriteQuality: opt.id })}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Battle Renderer (independent dial) */}
      <div className="graphics-inline-row">
        <div className="audio-row-title">
          <span className="audio-label">Battle Renderer</span>
          {!compact && (
            <span className="audio-sub">
              PixiJS (Beta) = GPU WebGL sprites for crisp heroes &amp; smoother phones (falls back to Canvas 2D automatically)
            </span>
          )}
        </div>
        <div className="controls-overlay-tabs" role="radiogroup" aria-label="Battle renderer">
          {RENDERER_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              role="radio"
              data-sfx="toggle"
              aria-checked={settings.battleRenderer === opt.id}
              className={`controls-overlay-tab${settings.battleRenderer === opt.id ? ' active' : ''}`}
              onClick={() => patch({ battleRenderer: opt.id })}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Minimal Toggles */}
      <div className="graphics-toggles-grid">
        <div className="graphics-toggle-item">
          <span className="audio-label">Glow &amp; Bloom</span>
          <button
            type="button"
            data-sfx="toggle"
            aria-pressed={settings.glowEnabled}
            className={`audio-toggle${settings.glowEnabled ? ' is-on' : ''}`}
            onClick={() => patch({ glowEnabled: !settings.glowEnabled })}
          >
            {settings.glowEnabled ? 'On' : 'Off'}
          </button>
        </div>

        <div className="graphics-toggle-item">
          <span className="audio-label">Damage Numbers</span>
          <button
            type="button"
            data-sfx="toggle"
            aria-pressed={settings.damageNumbers}
            className={`audio-toggle${settings.damageNumbers ? ' is-on' : ''}`}
            onClick={() => patch({ damageNumbers: !settings.damageNumbers })}
          >
            {settings.damageNumbers ? 'On' : 'Off'}
          </button>
        </div>

        <div className="graphics-toggle-item">
          <span className="audio-label">Show FPS</span>
          <button
            type="button"
            data-sfx="toggle"
            aria-pressed={settings.showFps}
            className={`audio-toggle${settings.showFps ? ' is-on' : ''}`}
            onClick={() => patch({ showFps: !settings.showFps })}
          >
            {settings.showFps ? 'On' : 'Off'}
          </button>
        </div>

        <div className="graphics-toggle-item">
          <span className="audio-label">Cinematic Grade</span>
          <button
            type="button"
            data-sfx="toggle"
            aria-pressed={settings.cinematicGrade}
            className={`audio-toggle${settings.cinematicGrade ? ' is-on' : ''}`}
            onClick={() => patch({ cinematicGrade: !settings.cinematicGrade })}
          >
            {settings.cinematicGrade ? 'On' : 'Off'}
          </button>
        </div>
      </div>
    </div>
  );
}
