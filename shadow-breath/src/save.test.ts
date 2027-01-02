import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_SAVE,
  RUN_LOG_LIMIT,
  SAVE_VERSION,
  loadSave,
  migrateSave,
  persistSave,
  resetSave,
} from './save';
import { SAVE_KEY } from './game/config';

/** Marker key that disables the one-shot record reset on first load. */
const RECORD_RESET_KEY = 'shadowbreath-record-reset-v1';

/**
 * One-shot wipe of Boss Rush times recorded against a six-fight gauntlet. A
 * six-fight clear is shorter than any honest seven-fight clear, so keeping the
 * old record would leave a time nobody can beat.
 */
const BOSS_RUSH_RESET_KEY = 'shadowbreath-bossrush-reset-v1';

// Vitest defaults to the node environment, which has no localStorage.
// Install a minimal mock so save persistence can be tested.
class LocalStorageMock {
  private store = new Map<string, string>();
  getItem(key: string): string | null {
    return this.store.has(key) ? this.store.get(key)! : null;
  }
  setItem(key: string, value: string): void {
    this.store.set(key, value);
  }
  removeItem(key: string): void {
    this.store.delete(key);
  }
  clear(): void {
    this.store.clear();
  }
}
const localStorageMock = new LocalStorageMock();
vi.stubGlobal('localStorage', localStorageMock);

/** Build a minimal valid save object at a given version for testing. */
function makeSave(version: number, overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    version,
    best: 1500,
    survivalBestScore: 800,
    survivalBestWave: 12,
    bossRushBestTime: 320,
    lanternBestWave: 8,
    char: 'yuki',
    mode: 'story',
    muted: false,
    audio: { ...DEFAULT_SAVE.audio },
    graphics: { ...DEFAULT_SAVE.graphics },
    keybindings: { ...DEFAULT_SAVE.keybindings },
    touchOverlay: 'auto',
    showTouchKeyHints: true,
    touchLayout: { ...DEFAULT_SAVE.touchLayout },
    difficulty: 'easy',
    chapterStars: { ...DEFAULT_SAVE.chapterStars },
    seenHeroUpdates: [],
    ...overrides,
  };
}

describe('save migration pipeline', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('exposes the current SAVE_VERSION as a positive integer', () => {
    expect(SAVE_VERSION).toBeGreaterThan(0);
    expect(Number.isInteger(SAVE_VERSION)).toBe(true);
  });

  it('migrateSave stamps pre-versioned saves with SAVE_VERSION', () => {
    const legacy = makeSave(0);
    delete (legacy as Record<string, unknown>).version;
    const result = migrateSave(legacy);
    expect(result.version).toBe(SAVE_VERSION);
  });

  it('migrateSave upgrades v1 saves to the current version', () => {
    const v1 = makeSave(1);
    const result = migrateSave(v1);
    expect(result.version).toBe(SAVE_VERSION);
  });

  it('migrateSave is a no-op passthrough for already-current saves', () => {
    const current = makeSave(SAVE_VERSION);
    const result = migrateSave(current);
    expect(result.version).toBe(SAVE_VERSION);
    expect(result.best).toBe(current.best);
    expect(result.char).toBe(current.char);
  });

  it('migrateSave clamps future-version saves without corrupting data', () => {
    const future = makeSave(SAVE_VERSION + 5, { best: 9999 });
    const result = migrateSave(future);
    expect(result.version).toBe(SAVE_VERSION);
    expect(result.best).toBe(9999);
  });

  it('migrateSave preserves unknown fields it does not own', () => {
    const save = makeSave(1, { customField: 'preserved' });
    const result = migrateSave(save);
    expect(result.customField).toBe('preserved');
  });
});

describe('loadSave with migrations', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('loads a pre-versioned save and stamps it with SAVE_VERSION', () => {
    const legacy = makeSave(0);
    delete (legacy as Record<string, unknown>).version;
    localStorage.setItem(RECORD_RESET_KEY, '1');
    localStorage.setItem(SAVE_KEY, JSON.stringify(legacy));
    const result = loadSave();
    expect(result.version).toBe(SAVE_VERSION);
    expect(result.best).toBe(1500);
    expect(result.char).toBe('yuki');
  });

  it('loads a v1 save and upgrades it to SAVE_VERSION', () => {
    const v1 = makeSave(1);
    localStorage.setItem(RECORD_RESET_KEY, '1');
    localStorage.setItem(BOSS_RUSH_RESET_KEY, '1');
    localStorage.setItem(SAVE_KEY, JSON.stringify(v1));
    const result = loadSave();
    expect(result.version).toBe(SAVE_VERSION);
    expect(result.survivalBestWave).toBe(12);
    expect(result.bossRushBestTime).toBe(320);
  });

  it('wipes a six-fight Boss Rush record once, then keeps new ones', () => {
    localStorage.setItem(SAVE_KEY, JSON.stringify(makeSave(1)));
    const first = loadSave();
    expect(first.bossRushBestTime).toBe(0);
    // The wipe is one-shot: a time set after it survives the next load.
    localStorage.setItem(SAVE_KEY, JSON.stringify({ ...makeSave(1), bossRushBestTime: 511 }));
    expect(loadSave().bossRushBestTime).toBe(511);
    // Everything else in that same save is untouched by the wipe.
    expect(first.best).toBe(1500);
    expect(first.lanternBestWave).toBe(8);
  });

  it('loads a current-version save without modification', () => {
    const current = makeSave(SAVE_VERSION);
    localStorage.setItem(SAVE_KEY, JSON.stringify(current));
    const result = loadSave();
    expect(result.version).toBe(SAVE_VERSION);
    expect(result.best).toBe(1500);
    expect(result.mode).toBe('story');
  });

  it('falls back to DEFAULT_SAVE when localStorage is empty', () => {
    const result = loadSave();
    expect(result.version).toBe(SAVE_VERSION);
    expect(result.best).toBe(0);
    expect(result.char).toBe('yuki');
  });

  it('falls back to DEFAULT_SAVE when localStorage has corrupt JSON', () => {
    localStorage.setItem(SAVE_KEY, '{not valid json');
    const result = loadSave();
    expect(result.version).toBe(SAVE_VERSION);
    expect(result.best).toBe(0);
  });

  it('sanitizes a save with invalid fields after migration', () => {
    const bad = makeSave(1, {
      best: -5,
      char: 'not-a-character',
      mode: 'not-a-mode',
    });
    localStorage.setItem(SAVE_KEY, JSON.stringify(bad));
    const result = loadSave();
    expect(result.version).toBe(SAVE_VERSION);
    expect(result.best).toBe(0);
    expect(result.char).toBe('yuki');
    expect(result.mode).toBe('story');
  });

  it('caps runLog at RUN_LOG_LIMIT after migration', () => {
    const manyRuns = Array.from({ length: RUN_LOG_LIMIT + 10 }, (_, i) => ({
      mode: 'story' as const,
      entry: i + 1,
      stage: 1,
      score: i,
      seconds: 60,
      at: i,
    }));
    const save = makeSave(SAVE_VERSION, { runLog: manyRuns });
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    const result = loadSave();
    expect(result.runLog).toHaveLength(RUN_LOG_LIMIT);
    // The last RUN_LOG_LIMIT entries are kept (newest last).
    expect(result.runLog![0].entry).toBe(11);
    expect(result.runLog![RUN_LOG_LIMIT - 1].entry).toBe(RUN_LOG_LIMIT + 10);
  });
});

describe('persistSave and resetSave', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('persistSave writes the current version to localStorage', () => {
    const save = loadSave();
    save.best = 9999;
    persistSave(save);
    const stored = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
    expect(stored.version).toBe(SAVE_VERSION);
    expect(stored.best).toBe(9999);
  });

  it('persistSave is a safe no-op when localStorage is unavailable', () => {
    const spy = vi.spyOn(localStorageMock, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceeded');
    });
    const save = loadSave();
    expect(() => persistSave(save)).not.toThrow();
    spy.mockRestore();
  });

  it('resetSave clears the save and returns a fresh DEFAULT_SAVE', () => {
    localStorage.setItem(SAVE_KEY, JSON.stringify(makeSave(1)));
    const result = resetSave();
    expect(result.version).toBe(SAVE_VERSION);
    expect(result.best).toBe(0);
    expect(result.runLog).toEqual([]);
    expect(localStorage.getItem(SAVE_KEY)).toBeNull();
  });
});


describe('touch layout profiles in the save', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('migrates a legacy touchLayout into a Default profile on load', () => {
    const legacyLayout = { ...DEFAULT_SAVE.touchLayout, opacity: 0.5 };
    localStorage.setItem(SAVE_KEY, JSON.stringify(makeSave(SAVE_VERSION, { touchLayout: legacyLayout })));
    const loaded = loadSave();
    expect(loaded.touchLayoutProfiles).toHaveLength(1);
    expect(loaded.touchLayoutProfiles[0].name).toBe('Default');
    expect(loaded.touchLayoutProfiles[0].layout.opacity).toBe(0.5);
    expect(loaded.touchLayout.opacity).toBe(0.5);
    expect(loaded.activeTouchLayoutId).toBe('default');
    expect(loaded.touchLayoutByHero).toEqual({});
  });

  it('round-trips profiles and drops per-hero assignments to unknown profiles', () => {
    const save = {
      ...loadSave(),
      touchLayoutProfiles: [
        { id: 'default', name: 'Default', layout: { ...DEFAULT_SAVE.touchLayout } },
        { id: 'big', name: 'Big Hands', layout: { ...DEFAULT_SAVE.touchLayout, opacity: 0.7 } },
      ],
      activeTouchLayoutId: 'big',
      touchLayoutByHero: { gwyn: 'big', yuki: 'deleted-profile' },
    };
    persistSave(save);
    const loaded = loadSave();
    expect(loaded.activeTouchLayoutId).toBe('big');
    expect(loaded.touchLayoutProfiles.map((p) => p.name)).toEqual(['Default', 'Big Hands']);
    expect(loaded.touchLayout.opacity).toBe(0.7);
    expect(loaded.touchLayoutByHero).toEqual({ gwyn: 'big' });
  });
});
