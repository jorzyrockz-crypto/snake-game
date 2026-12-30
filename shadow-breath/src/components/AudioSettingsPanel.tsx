import { useState } from 'react';
import { DEFAULT_AUDIO_SETTINGS, type AudioSettings } from '../game/audioSettings';
import type { MusicScene } from '../dungeonMusic';
import { getStoredHeroEntranceCandidate, type HeroEntranceCandidateId } from '../audio';

interface AudioSettingsPanelProps {
  settings: AudioSettings;
  onChange: (next: AudioSettings) => void;
  onPreviewSfx?: (kind: 'click' | 'slash') => void;
  onPreviewVoice?: () => void;
  onPreviewHeroEntrance?: (id: HeroEntranceCandidateId) => void;
  activePreviewScene?: MusicScene | null;
  onPreviewScene?: (scene: MusicScene | null) => void;
  showTrackPreview?: boolean;
  compact?: boolean;
}

const PREVIEW_SCENES: readonly { id: MusicScene; label: string }[] = [
  { id: 'menu', label: 'Menu' },
  { id: 'story', label: 'Story' },
  { id: 'survival', label: 'Survival' },
  { id: 'boss', label: 'Boss' },
  { id: 'bossPhase2', label: 'Boss P2' },
];

const ENTRANCE_CANDIDATES: readonly { id: HeroEntranceCandidateId; label: string }[] = [
  { id: 'current', label: 'Original' },
  { id: 'taiko', label: 'A · War Drums' },
  { id: 'cinematic', label: 'B · Dark Brass' },
  { id: 'storm', label: 'C · Storm' },
  { id: 'radiant', label: 'D · Radiant' },
];

export function AudioSettingsPanel({
  settings,
  onChange,
  onPreviewSfx,
  onPreviewVoice,
  onPreviewHeroEntrance,
  activePreviewScene = null,
  onPreviewScene,
  showTrackPreview = false,
  compact = false,
}: AudioSettingsPanelProps) {
  const [entrancePick, setEntrancePick] = useState<HeroEntranceCandidateId>(() => getStoredHeroEntranceCandidate());

  const update = (patch: Partial<AudioSettings>) => {
    onChange({ ...settings, ...patch });
  };

  const pct = (v: number) => `${Math.round(v * 100)}%`;
  const masterOff = settings.muted;
  const musicOff = masterOff || !settings.musicEnabled;
  const sfxOff = masterOff || !settings.sfxEnabled;
  const voiceOff = sfxOff; // voice lines follow the master + SFX switches

  return (
    <div className={`audio-panel${compact ? ' is-compact' : ''}`}>
      <div className="audio-panel-head">
        <span>Audio mixer</span>
        <button
          type="button"
          className="keybinds-reset-btn"
          data-sfx="toggle"
          onClick={() => {
            onChange({ ...DEFAULT_AUDIO_SETTINGS });
            onPreviewSfx?.('click');
          }}
        >
          Reset audio
        </button>
      </div>

      {/* Master Volume */}
      <div className={`audio-row${masterOff ? ' is-dim' : ''}`}>
        <div className="audio-row-top">
          <span className="audio-label">Master Sound</span>
          <span className="audio-row-actions">
            <strong className="audio-pct">{masterOff ? 'Muted' : pct(settings.masterVolume)}</strong>
            <button
              type="button"
              data-sfx="custom"
              className={`audio-toggle${!masterOff ? ' is-on' : ''}`}
              aria-pressed={!masterOff}
              onClick={() => update({ muted: !settings.muted })}
            >
              {masterOff ? 'OFF' : 'ON'}
            </button>
          </span>
        </div>
        <input
          className="audio-slider"
          type="range"
          min={0}
          max={100}
          step={1}
          aria-label="Master volume"
          value={Math.round(settings.masterVolume * 100)}
          disabled={masterOff}
          onChange={(e) => update({ masterVolume: Number(e.target.value) / 100 })}
          onPointerUp={() => onPreviewSfx?.('click')}
        />
      </div>

      {/* Background Music */}
      <div className={`audio-row${musicOff ? ' is-dim' : ''}`}>
        <div className="audio-row-top">
          <span className="audio-label">Background Music</span>
          <span className="audio-row-actions">
            <strong className="audio-pct">{musicOff ? 'Off' : pct(settings.musicVolume)}</strong>
            <button
              type="button"
              data-sfx="toggle"
              className={`audio-toggle${settings.musicEnabled ? ' is-on' : ''}`}
              aria-pressed={settings.musicEnabled}
              disabled={masterOff}
              onClick={() => update({ musicEnabled: !settings.musicEnabled })}
            >
              {settings.musicEnabled ? 'ON' : 'OFF'}
            </button>
          </span>
        </div>
        <input
          className="audio-slider"
          type="range"
          min={0}
          max={100}
          step={1}
          aria-label="Background music volume"
          value={Math.round(settings.musicVolume * 100)}
          disabled={musicOff}
          onChange={(e) => update({ musicVolume: Number(e.target.value) / 100 })}
        />
      </div>

      {/* Combat & Game Sound Effects */}
      <div className={`audio-row${sfxOff ? ' is-dim' : ''}`}>
        <div className="audio-row-top">
          <span className="audio-label">Sound Effects</span>
          <span className="audio-row-actions">
            <strong className="audio-pct">{sfxOff ? 'Off' : pct(settings.sfxVolume)}</strong>
            <button
              type="button"
              data-sfx="toggle"
              className={`audio-toggle${settings.sfxEnabled ? ' is-on' : ''}`}
              aria-pressed={settings.sfxEnabled}
              disabled={masterOff}
              onClick={() => update({ sfxEnabled: !settings.sfxEnabled })}
            >
              {settings.sfxEnabled ? 'ON' : 'OFF'}
            </button>
          </span>
        </div>
        <input
          className="audio-slider"
          type="range"
          min={0}
          max={100}
          step={1}
          aria-label="Sound effects volume"
          value={Math.round(settings.sfxVolume * 100)}
          disabled={sfxOff}
          onChange={(e) => update({ sfxVolume: Number(e.target.value) / 100 })}
          onPointerUp={() => onPreviewSfx?.('slash')}
        />
      </div>

      {/* Voice Lines */}
      <div className={`audio-row${voiceOff ? ' is-dim' : ''}`}>
        <div className="audio-row-top">
          <span className="audio-label">Voice Lines</span>
          <span className="audio-row-actions">
            <strong className="audio-pct">{voiceOff ? 'Off' : pct(settings.voiceVolume)}</strong>
          </span>
        </div>
        <input
          className="audio-slider"
          type="range"
          min={0}
          max={100}
          step={1}
          aria-label="Voice volume"
          value={Math.round(settings.voiceVolume * 100)}
          disabled={voiceOff}
          onChange={(e) => update({ voiceVolume: Number(e.target.value) / 100 })}
          onPointerUp={() => onPreviewVoice?.()}
        />
      </div>

      {/* UI Click & Hover Sounds */}
      <div className={`audio-row audio-row-inline${sfxOff ? ' is-dim' : ''}`}>
        <span className="audio-label">UI Click &amp; Hover Sounds</span>
        <button
          type="button"
          data-sfx="custom"
          className={`audio-toggle${settings.uiClicksEnabled ? ' is-on' : ''}`}
          aria-pressed={settings.uiClicksEnabled}
          disabled={sfxOff}
          onClick={() => {
            const next = !settings.uiClicksEnabled;
            update({ uiClicksEnabled: next });
            if (next) onPreviewSfx?.('click');
          }}
        >
          {settings.uiClicksEnabled ? 'ON' : 'OFF'}
        </button>
      </div>

      {/* Track Audition Bar (Home Settings) */}
      {showTrackPreview && onPreviewScene && (
        <div className="audio-preview-block">
          <span className="audio-preview-label">Preview soundtrack</span>
          <div className="audio-preview-chips">
            {PREVIEW_SCENES.map((scene) => {
              const active = activePreviewScene === scene.id;
              return (
                <button
                  key={scene.id}
                  type="button"
                  data-sfx="toggle"
                  className={`audio-preview-chip${active ? ' is-active' : ''}`}
                  disabled={musicOff}
                  aria-pressed={active}
                  onClick={() => onPreviewScene(active ? null : scene.id)}
                >
                  {active ? '■ ' : '▶ '}{scene.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Entrance Audition Bar (Home Settings): tap to hear; the pick becomes the battle-start sound. */}
      {showTrackPreview && onPreviewHeroEntrance && (
        <div className="audio-preview-block">
          <span className="audio-preview-label">Battle-start entrance — tap to hear, becomes your fight intro</span>
          <div className="audio-preview-chips">
            {ENTRANCE_CANDIDATES.map((c) => {
              const active = entrancePick === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  data-sfx="toggle"
                  className={`audio-preview-chip${active ? ' is-active' : ''}`}
                  disabled={sfxOff}
                  aria-pressed={active}
                  onClick={() => {
                    setEntrancePick(c.id);
                    onPreviewHeroEntrance(c.id);
                  }}
                >
                  {c.label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
