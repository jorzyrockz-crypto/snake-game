// The Abyss mode tile is the visible half of the gate: it has to open for a
// developer with `?unlock=abyss` and stay shut for everyone else. Both branches
// are asserted against the rendered menu, not just the helper.
import { afterEach, describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import type { AssetLibrary } from '../game/assets';
import type { AudioManager } from '../audio';
import { DEFAULT_SAVE } from '../save';
import { DEV_UNLOCK_KEY, applyDevUnlockFromQuery } from '../game/devUnlocks';
import { MainMenu } from './MainMenu';

const assets = { get: () => undefined, ensureLoaded: () => Promise.resolve() } as unknown as AssetLibrary;
const audio = {} as unknown as AudioManager;
const plain = (html: string) => html.replace(/<!-- -->/g, '');

class FakeStorage {
  private map = new Map<string, string>();
  getItem(key: string) { return this.map.has(key) ? this.map.get(key)! : null; }
  setItem(key: string, value: string) { this.map.set(key, value); }
  removeItem(key: string) { this.map.delete(key); }
}

function mount(search: string) {
  const win = {
    location: { search },
    localStorage: new FakeStorage(),
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    setTimeout,
    clearTimeout,
    addEventListener() {},
    removeEventListener() {},
  };
  (globalThis as unknown as { window: unknown }).window = win;
  return win;
}

afterEach(() => {
  delete (globalThis as unknown as { window?: unknown }).window;
});

function menu(mode: 'story' | 'abyss' = 'abyss') {
  return plain(renderToString(
    <MainMenu
      save={{ ...DEFAULT_SAVE, mode }}
      selectedChapter={1}
      assets={assets}
      audio={audio}
      muted={false}
      onToggleMute={() => {}}
      onOpenSettings={() => {}}
      onBackHome={() => {}}
      onSelectChar={() => {}}
      onMarkHeroUpdateSeen={() => {}}
      onSelectMode={() => {}}
      onSelectDifficulty={() => {}}
      onSelectChapter={() => {}}
      onStart={() => {}}
      onResetSave={() => {}}
    />,
  ));
}

/** The mode-pill button for Abyss, on its own. */
function abyssTile(html: string): string {
  const start = html.indexOf('data-mode="abyss"');
  expect(start).toBeGreaterThan(-1);
  return html.slice(Math.max(0, start - 220), start + 220);
}

describe('the Abyss mode tile', () => {
  it('is open on this branch with no setup at all', () => {
    mount('');
    const html = menu();
    const tile = abyssTile(html);
    expect(tile).toContain('aria-disabled="false"');
    expect(tile).not.toContain('locked');
    expect(html).toContain('Enter the Abyss →');
    // Still an override, and still says so — the real gate has not been edited.
    expect(html).toContain('dev unlock');
  });

  it('shows the real lock again with `?unlock=none`', () => {
    mount('?unlock=none');
    applyDevUnlockFromQuery();
    const html = menu();
    expect(abyssTile(html)).toContain('aria-disabled="true"');
    expect(abyssTile(html)).toContain('locked');
    expect(html).toContain('Abyss Locked');
  });

  it('opens with the development unlock, and says why', () => {
    const win = mount('?unlock=abyss');
    expect(applyDevUnlockFromQuery().unlocked).toEqual(['abyss']);
    expect(win.localStorage.getItem(DEV_UNLOCK_KEY)).toBe('abyss');

    const html = menu();
    const tile = abyssTile(html);
    expect(tile).toContain('aria-disabled="false"');
    expect(tile).not.toContain('locked');
    expect(html).toContain('Enter the Abyss →');
    // A development unlock must never be mistakable for a broken gate.
    expect(html).toContain('dev unlock');
  });

  it('locks again once the override is cleared', () => {
    const win = mount('?unlock=abyss');
    applyDevUnlockFromQuery();
    expect(menu()).toContain('Enter the Abyss →');

    win.location.search = '?unlock=none';
    applyDevUnlockFromQuery();
    expect(menu()).toContain('Abyss Locked');
  });
});
