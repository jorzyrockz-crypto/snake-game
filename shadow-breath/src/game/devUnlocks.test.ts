// Abyss Mode is gated behind ★★★ on all six chapters in Easy and Normal, which is
// hours of play between a developer and a test run of the mode. On this branch it
// is open by default (`DEV_UNLOCK_DEFAULTS`); `?unlock=none` closes it in one
// browser so the locked path can be exercised. These pin that a browser's explicit
// choice always wins, that the choice is persisted, and that the override never
// widens the *real* rule — `isAbyssUnlocked` still says no on a fresh save.
import { afterEach, describe, expect, it } from 'vitest';
import {
  DEV_UNLOCK_DEFAULTS,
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

/** Every star in Easy and Normal, then all six chapters cleared on Hell. */
function allStars() {
  let stars = emptyChapterStars();
  for (const difficulty of ['easy', 'normal', 'hell'] as const) {
    for (let chapter = 1; chapter <= 6; chapter += 1) {
      stars = recordChapterStars(stars, difficulty, chapter, 3).next;
    }
  }
  return stars;
}

/** Hell unlocked but never played: the Abyss's gate must still be shut. */
function hellUnlockedOnly() {
  let stars = emptyChapterStars();
  for (const difficulty of ['easy', 'normal'] as const) {
    for (let chapter = 1; chapter <= 6; chapter += 1) {
      stars = recordChapterStars(stars, difficulty, chapter, 3).next;
    }
  }
  return stars;
}

describe('the development unlock', () => {
  it('is open on this branch before anyone asks', () => {
    mount(fakeWindow(''));
    expect(DEV_UNLOCK_DEFAULTS).toContain('abyss');
    expect(readDevUnlocks()).toEqual(['abyss']);
    expect(isDevUnlocked('abyss')).toBe(true);
    // Nothing to announce: no parameter was applied.
    expect(applyDevUnlockFromQuery()).toEqual({ unlocked: [], cleared: false });
  });

  it('closes for one browser with `?unlock=none`, and stays closed', () => {
    const win = mount(fakeWindow('?unlock=none'));
    expect(applyDevUnlockFromQuery()).toEqual({ unlocked: [], cleared: true });
    expect(win.localStorage.getItem(DEV_UNLOCK_KEY)).toBe('none');
    expect(isDevUnlocked('abyss')).toBe(false);
    // A later load without the parameter must not silently reopen the default.
    win.location.search = '';
    expect(isDevUnlocked('abyss')).toBe(false);
  });

  it('hands the browser back to the branch defaults with `?unlock=reset`', () => {
    const win = mount(fakeWindow('?unlock=none'));
    applyDevUnlockFromQuery();
    win.location.search = '?unlock=reset';
    expect(applyDevUnlockFromQuery()).toEqual({ unlocked: ['abyss'], cleared: true });
    expect(win.localStorage.getItem(DEV_UNLOCK_KEY)).toBeNull();
    expect(isDevUnlocked('abyss')).toBe(true);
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

  it('re-opens after a close, and ignores an unknown feature name', () => {
    const win = mount(fakeWindow('?unlock=none'));
    applyDevUnlockFromQuery();
    expect(isDevUnlocked('abyss')).toBe(false);

    win.location.search = '?unlock=abyss';
    expect(applyDevUnlockFromQuery()).toEqual({ unlocked: ['abyss'], cleared: false });
    expect(isDevUnlocked('abyss')).toBe(true);

    win.location.search = '?unlock=everything';
    expect(applyDevUnlockFromQuery().unlocked).toEqual([]);
    expect(isDevUnlocked('abyss')).toBe(true);
  });

  it('falls back to the branch defaults when storage is unavailable', () => {
    (globalThis as unknown as { window: unknown }).window = {
      location: { search: '?unlock=none' },
      get localStorage(): never {
        throw new Error('blocked');
      },
    };
    // No choice can be recorded, so the branch default stands — and nothing throws.
    expect(readDevUnlocks()).toEqual(['abyss']);
    expect(applyDevUnlockFromQuery()).toEqual({ unlocked: [], cleared: false });
    expect(() => clearDevUnlocks()).not.toThrow();
  });
});

describe('the real gate is unchanged underneath', () => {
  it('still needs Hell cleared, chapter by chapter', () => {
    mount(fakeWindow(''));
    // The branch override opens play; it does not change the answer to the rules
    // question, which is what a shipped build would read.
    expect(isAbyssUnlocked(emptyChapterStars())).toBe(false);
    // Unlocking Hell is not clearing it.
    expect(isAbyssUnlocked(hellUnlockedOnly())).toBe(false);
    expect(isAbyssUnlocked(allStars())).toBe(true);
  });

  it('is what decides the mode once the override is closed', () => {
    const win = mount(fakeWindow('?unlock=none'));
    applyDevUnlockFromQuery();
    expect(isAbyssPlayable(emptyChapterStars())).toBe(false);
    expect(isAbyssPlayable(hellUnlockedOnly())).toBe(false);
    expect(isAbyssPlayable(allStars())).toBe(true);

    // Re-opening the override is enough to play; the rule still says no.
    win.location.search = '?unlock=abyss';
    applyDevUnlockFromQuery();
    expect(isAbyssUnlocked(emptyChapterStars())).toBe(false);
    expect(isAbyssPlayable(emptyChapterStars())).toBe(true);
  });

  it('closes again the moment the override is cleared', () => {
    const win = mount(fakeWindow(''));
    expect(isAbyssPlayable(emptyChapterStars())).toBe(true);
    clearDevUnlocks();
    win.location.search = '';
    expect(isAbyssPlayable(emptyChapterStars())).toBe(false);
  });
});
