// Abyss Mode is gated behind ★★★ on all six chapters in Easy and Normal, which is
// hours of play between a developer and a test run of the mode. `?unlock=abyss` is
// the door. These pin that the override is opt-in, persisted, clearable, and that
// it can never widen the *real* rule — with no parameter and no stored key, the
// gate must behave exactly as it did before.
import { afterEach, describe, expect, it } from 'vitest';
import {
  DEV_UNLOCK_KEY,
  applyDevUnlockFromQuery,
  clearDevUnlocks,
  devQuerySources,
  isDevUnlocked,
  readDevUnlocks,
} from './devUnlocks';
import { emptyChapterStars, isAbyssPlayable, isAbyssUnlocked, recordChapterStars } from './difficulty';

class FakeStorage {
  private map = new Map<string, string>();
  getItem(key: string) { return this.map.has(key) ? this.map.get(key)! : null; }
  setItem(key: string, value: string) { this.map.set(key, value); }
  removeItem(key: string) { this.map.delete(key); }
}

interface FakeWindow {
  location: { search: string };
  localStorage: FakeStorage;
}

function fakeWindow(search = ''): FakeWindow {
  return { location: { search }, localStorage: new FakeStorage() };
}

function mount(win: FakeWindow) {
  (globalThis as unknown as { window: FakeWindow }).window = win;
  return win;
}

afterEach(() => {
  delete (globalThis as unknown as { window?: FakeWindow }).window;
});

/** Every star on every chapter, in Easy and Normal — the real unlock. */
function allStars() {
  let stars = emptyChapterStars();
  for (const difficulty of ['easy', 'normal'] as const) {
    for (let chapter = 1; chapter <= 6; chapter += 1) {
      stars = recordChapterStars(stars, difficulty, chapter, 3).next;
    }
  }
  return stars;
}

describe('the development unlock', () => {
  it('is off until something asks for it', () => {
    mount(fakeWindow(''));
    expect(readDevUnlocks()).toEqual([]);
    expect(isDevUnlocked('abyss')).toBe(false);
    expect(applyDevUnlockFromQuery()).toEqual({ unlocked: [], cleared: false });
  });

  it('opens Abyss from the query string and remembers it', () => {
    const win = mount(fakeWindow('?unlock=abyss'));
    expect(applyDevUnlockFromQuery()).toEqual({ unlocked: ['abyss'], cleared: false });
    expect(win.localStorage.getItem(DEV_UNLOCK_KEY)).toBe('abyss');
    // A later load without the parameter stays unlocked in this browser.
    win.location.search = '';
    expect(isDevUnlocked('abyss')).toBe(true);
  });

  it('reads the parameter from the frame that embeds the game', () => {
    // The chooser at the repository root frames the game, so `?unlock=abyss` on
    // the chooser never reaches the iframe's own URL.
    const win = mount(fakeWindow(''));
    (win as unknown as { parent: unknown }).parent = { location: { search: '?unlock=abyss' } };
    (win as unknown as { top: unknown }).top = { location: { search: '?unlock=abyss' } };
    expect(devQuerySources()).toContain('?unlock=abyss');
    expect(applyDevUnlockFromQuery().unlocked).toEqual(['abyss']);
    expect(isDevUnlocked('abyss')).toBe(true);
  });

  it('ignores a cross-origin frame instead of throwing', () => {
    const win = mount(fakeWindow(''));
    const hostile = {
      get location(): never {
        throw new Error('cross-origin');
      },
    };
    (win as unknown as { parent: unknown }).parent = hostile;
    (win as unknown as { top: unknown }).top = hostile;
    expect(() => devQuerySources()).not.toThrow();
    expect(devQuerySources()).toEqual([]);
  });

  it('clears with `?unlock=none`, and survives an unknown feature name', () => {
    const win = mount(fakeWindow('?unlock=abyss'));
    applyDevUnlockFromQuery();
    expect(isDevUnlocked('abyss')).toBe(true);

    win.location.search = '?unlock=none';
    expect(applyDevUnlockFromQuery()).toEqual({ unlocked: [], cleared: true });
    expect(isDevUnlocked('abyss')).toBe(false);

    win.location.search = '?unlock=everything';
    expect(applyDevUnlockFromQuery().unlocked).toEqual([]);
    expect(isDevUnlocked('abyss')).toBe(false);
  });

  it('forgets everything when storage is unavailable', () => {
    (globalThis as unknown as { window: unknown }).window = {
      location: { search: '?unlock=abyss' },
      get localStorage(): never {
        throw new Error('blocked');
      },
    };
    expect(readDevUnlocks()).toEqual([]);
    expect(applyDevUnlockFromQuery()).toEqual({ unlocked: [], cleared: false });
    expect(() => clearDevUnlocks()).not.toThrow();
  });
});

describe('the real gate is unchanged', () => {
  it('still needs ★★★ across all six chapters in Easy and Normal', () => {
    mount(fakeWindow(''));
    expect(isAbyssUnlocked(emptyChapterStars())).toBe(false);
    expect(isAbyssPlayable(emptyChapterStars())).toBe(false);
    expect(isAbyssUnlocked(allStars())).toBe(true);
    expect(isAbyssPlayable(allStars())).toBe(true);
  });

  it('lets the override open the mode without touching the rule', () => {
    mount(fakeWindow('?unlock=abyss'));
    applyDevUnlockFromQuery();
    expect(isAbyssUnlocked(emptyChapterStars())).toBe(false);
    expect(isAbyssPlayable(emptyChapterStars())).toBe(true);
  });

  it('closes again the moment the override is cleared', () => {
    const win = mount(fakeWindow('?unlock=abyss'));
    applyDevUnlockFromQuery();
    clearDevUnlocks();
    win.location.search = '';
    expect(isAbyssPlayable(emptyChapterStars())).toBe(false);
  });
});
