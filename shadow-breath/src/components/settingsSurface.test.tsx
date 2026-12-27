// SSR guards for the app-wide settings dialog and the unified battle pause menu.
// Both used to be separate implementations (title modal, battle inline toggles);
// these assert the single shared surface is present and the duplicates are gone.
import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { createElement } from 'react';
import { SettingsOverlay } from './SettingsOverlay';
import { SettingsButton } from './SettingsButton';
import { BattleScreen } from './BattleScreen';
import { DEFAULT_AUDIO_SETTINGS } from '../game/audioSettings';
import { DEFAULT_GRAPHICS_SETTINGS } from '../game/graphicsSettings';
import { DEFAULT_KEYBINDINGS } from '../game/keybindings';
import { DEFAULT_TOUCH_LAYOUT } from '../game/controls';

const noop = () => {};
const never = undefined as never;

function overlay(initialTab: 'audio' | 'graphics' | 'controls' = 'audio') {
  return renderToString(createElement(SettingsOverlay, {
    audio: DEFAULT_AUDIO_SETTINGS,
    graphics: DEFAULT_GRAPHICS_SETTINGS,
    keybindings: DEFAULT_KEYBINDINGS,
    touchOverlay: 'off',
    showTouchKeyHints: true,
    initialTab,
    onClose: noop,
    onChangeAudio: noop,
    onChangeGraphics: noop,
    onChangeKeybindings: noop,
    onChangeTouchOverlay: noop,
    onChangeShowTouchKeyHints: noop,
    onEditTouchLayout: noop,
  }));
}

function battle(settingsOpen = false) {
  return renderToString(createElement(BattleScreen, {
    char: 'zeko', mode: 'story', difficulty: 'easy', assets: never, audio: never, muted: false,
    settingsOpen, onOpenSettings: noop,
    graphicsSettings: DEFAULT_GRAPHICS_SETTINGS,
    keybindings: DEFAULT_KEYBINDINGS, touchOverlay: 'off', showTouchKeyHints: false,
    touchLayout: DEFAULT_TOUCH_LAYOUT, onChangeTouchLayout: noop, onEditTouchLayout: noop,
    onToggleMute: noop, onExit: noop, onRunEnd: noop,
  }));
}

describe('shared settings surface', () => {
  it('gear renders as a labelled 44px-class button', () => {
    const html = renderToString(createElement(SettingsButton, { onClick: noop }));
    expect(html).toContain('settings-gear settings-gear-chrome');
    expect(html).toContain('aria-label="Settings"');
    expect(html).toContain('<svg');
  });

  it('overlay exposes all three tabs as a modal dialog', () => {
    const html = overlay();
    expect(html).toContain('aria-modal="true"');
    expect(html).toContain('aria-label="Settings"');
    expect(html).toContain('role="tablist"');
    expect(html).toContain('>Audio<');
    expect(html).toContain('>Graphics<');
    expect(html).toContain('>Controls<');
    expect(html).toContain('Done');
    expect(html).toContain('settings-overlay-backdrop');
  });

  it('deep-links open on the requested tab', () => {
    expect(overlay('graphics')).toContain('aria-selected="true" class="settings-tab active" style="--tab-accent:#c4b5fd"');
    expect(overlay('controls')).toContain('--tab-accent');
  });

  it('pause delegates to the shared dialog instead of rendering panels', () => {
    const html = battle();
    expect(html).toContain('id="pauseSettingsBtn"');
    // The three inline toggles + embedded panels are gone.
    expect(html).not.toContain('id="pauseAudioBtn"');
    expect(html).not.toContain('id="pauseGraphicsBtn"');
    expect(html).not.toContain('id="pauseControlsBtn"');
    expect(html).not.toContain('pause-keybinds-wrap');
  });

  it('battle gear is the same component and stands down outside the fight', () => {
    const gear = renderToString(createElement(SettingsButton, { onClick: noop, variant: 'battle' }));
    expect(gear).toContain('settings-gear settings-gear-battle');
    expect(gear).toContain('id="battleSettingsBtn"');
    expect(gear).toContain('aria-label="Settings"');
    // Hidden while the stage is still loading, paused, or covered by a result.
    expect(battle()).not.toContain('settings-gear settings-gear-battle');
    expect(battle(true)).not.toContain('settings-gear settings-gear-battle');
    expect(renderToString(createElement(SettingsButton, { onClick: noop, variant: 'battle', hidden: true }))).toBe('');
  });
});
