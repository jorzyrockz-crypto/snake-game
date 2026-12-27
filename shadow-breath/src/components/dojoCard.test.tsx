// SSR guard: BattleScreen's Dojo card renders its collapse toggle + controls
// only in training, expanded by default (aria-expanded=true, Collapse label).
// The collapsed state itself is a click toggle — verified live in the preview.
import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { createElement } from 'react';
import { BattleScreen } from './BattleScreen';
import { DEFAULT_KEYBINDINGS } from '../game/keybindings';
import { DEFAULT_TOUCH_LAYOUT } from '../game/controls';
import { DEFAULT_AUDIO_SETTINGS } from '../game/audioSettings';
import { DEFAULT_GRAPHICS_SETTINGS } from '../game/graphicsSettings';

const noop = () => {};
const never = undefined as never;
function render(mode: 'training' | 'story') {
  return renderToString(createElement(BattleScreen, {
    char: 'zeko', mode, difficulty: 'easy', assets: never, audio: never, muted: false,
    audioSettings: DEFAULT_AUDIO_SETTINGS, onChangeAudio: noop, graphicsSettings: DEFAULT_GRAPHICS_SETTINGS, onChangeGraphics: noop,
    keybindings: DEFAULT_KEYBINDINGS, onChangeKeybindings: noop, touchOverlay: 'off',
    onChangeTouchOverlay: noop, showTouchKeyHints: false, onChangeShowTouchKeyHints: noop,
    touchLayout: DEFAULT_TOUCH_LAYOUT, onChangeTouchLayout: noop, onEditTouchLayout: noop,
    onToggleMute: noop, onExit: noop, onRunEnd: noop,
  }));
}
describe('Dojo card collapse toggle', () => {
  it('training shows DOJO header + collapse toggle + controls; story shows none', () => {
    const t = render('training');
    expect(t).toContain('DOJO');
    expect(t).toContain('Collapse Dojo controls');
    expect(t).toContain('aria-expanded="true"');
    expect(t).toContain('+ Dummy');
    expect(t).toContain('Swap Hero');
    expect(t).toContain('repeat(4, 1fr)'); // 4-column card grid
    expect(t).toContain('348px');
    const s = render('story');
    expect(s).not.toContain('Collapse Dojo controls');
    expect(s).not.toContain('+ Dummy');
  });
});
