import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { AssetLibrary, isDecodedLoadedImage, isLowMemoryDevice, isPhoneDevice, loadedImageWidth, mobileVariantFile, type DownloadProgress } from './assets';
import { ATLASES, DEMON_ATLASES, MINION_ATLASES, SKILL_ATLASES, STATE_ATLASES } from './config';

/**
 * Regression coverage for the Chapter 4 "pink slab" bug: on a cold mobile
 * cache, a chapter's minion atlases could error/time out during the loading
 * screen and then stay missing (fallback slabs) for the whole fight.
 * `ensureDecoded` must retry, `ensureLoaded` must re-attempt after failure,
 * and `warmStageDisk` must pre-download the next stage into the SW cache
 * without retaining decoded bitmaps.
 */

/** Per-URL failure budget: first N load attempts for a matching src error out. */
const failBudget = new Map<string, number>();
/** Per-URL artificial latency: matching src settles this many ms late. */
const slowBudget = new Map<string, number>();

class FakeImage {
  /** Every `src` assignment, in order — used to assert request priority. */
  static requestLog: string[] = [];
  decoding = '';
  naturalWidth = 2048;
  naturalHeight = 2048;
  onload: (() => void) | null = null;
  onerror: ((event?: unknown) => void) | null = null;
  decode(): Promise<void> {
    return Promise.resolve();
  }
  set src(value: string) {
    this.currentSrc = value;
    FakeImage.requestLog.push(value);
    const budgetKey = [...failBudget.keys()].find((needle) => value.includes(needle));
    const shouldFail = budgetKey !== undefined && (failBudget.get(budgetKey) ?? 0) > 0;
    if (shouldFail && budgetKey) failBudget.set(budgetKey, (failBudget.get(budgetKey) ?? 0) - 1);
    const slowKey = [...slowBudget.keys()].find((needle) => value.includes(needle));
    globalThis.setTimeout(() => {
      if (shouldFail) this.onerror?.(new Error('network error'));
      else this.onload?.();
    }, slowKey ? (slowBudget.get(slowKey) ?? 0) : 0);
  }
  get src(): string {
    return this.currentSrc;
  }
  private currentSrc = '';
}

interface FakeConnection {
  saveData?: boolean;
  effectiveType?: string;
}

let fetchCalls: string[] = [];

function stubResponse(): Response {
  return {
    ok: true,
    body: { cancel: () => Promise.resolve(undefined) },
  } as unknown as Response;
}

function setConnection(connection: FakeConnection | undefined): void {
  Object.defineProperty(globalThis.navigator, 'connection', {
    value: connection,
    configurable: true,
  });
}

beforeEach(() => {
  failBudget.clear();
  slowBudget.clear();
  fetchCalls = [];
  FakeImage.requestLog = [];
  Object.defineProperty(globalThis, 'window', {
    value: {
      setTimeout: globalThis.setTimeout.bind(globalThis),
      clearTimeout: globalThis.clearTimeout.bind(globalThis),
      matchMedia: () => ({ matches: false }),
    },
    configurable: true,
  });
  Object.defineProperty(globalThis, 'navigator', {
    value: {
      maxTouchPoints: 0,
      hardwareConcurrency: 8,
      deviceMemory: 8,
      connection: undefined,
    },
    configurable: true,
  });
  Object.defineProperty(globalThis, 'Image', { value: FakeImage, configurable: true });
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      fetchCalls.push(String(input));
      return stubResponse();
    }),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('AssetLibrary failure recovery', () => {
  it('ensureLoaded re-attempts after a failed load instead of caching the failure', async () => {
    const library = new AssetLibrary();
    const key = MINION_ATLASES.eclipseHerald.asset;
    failBudget.set('minion-4-eclipse-herald-atlas', 1);

    await library.ensureLoaded(key);
    expect(library.get(key)).toBeUndefined();

    await library.ensureLoaded(key);
    expect(library.get(key)).toBeDefined();
  });

  it('ensureDecoded retries a failed atlas so the stage loading screen reaches ready', async () => {
    const library = new AssetLibrary();
    const key = MINION_ATLASES.bloodRiftReaver.asset;
    failBudget.set('minion2-4-blood-rift-reaver-atlas', 1);

    const progress: number[] = [];
    await library.ensureDecoded([{ key, weight: 1 }], (value) => progress.push(value));

    expect(library.get(key)).toBeDefined();
    expect(progress[progress.length - 1]).toBe(100);
  });

  it('ensureDecoded settles (never blocks forever) when an asset keeps failing', async () => {
    const library = new AssetLibrary();
    const key = MINION_ATLASES.abyssalEclipseKnight.asset;
    failBudget.set('minion3-4-abyssal-eclipse-knight-atlas', 99);

    await library.ensureDecoded([{ key, weight: 1 }]);
    expect(library.get(key)).toBeUndefined();
  });
});

describe('warmStageDisk (mobile background download)', () => {
  it('fetches the next stage minion atlases once, then skips already-warmed keys', async () => {
    const library = new AssetLibrary();
    await library.warmStageDisk(4);

    expect(fetchCalls.some((url) => url.includes('minion-4-eclipse-herald-atlas.webp'))).toBe(true);
    expect(fetchCalls.some((url) => url.includes('minion2-4-blood-rift-reaver-atlas.webp'))).toBe(true);
    expect(fetchCalls.some((url) => url.includes('minion3-4-abyssal-eclipse-knight-atlas.webp'))).toBe(true);
    const firstPass = fetchCalls.length;
    expect(firstPass).toBeGreaterThan(0);

    await library.warmStageDisk(4);
    expect(fetchCalls.length).toBe(firstPass);
  });

  it('warms to disk only — warmed atlases are not retained as decoded images', async () => {
    const library = new AssetLibrary();
    await library.warmStageDisk(4);
    expect(library.get(MINION_ATLASES.eclipseHerald.asset)).toBeUndefined();
  });

  it('respects save-data connections and 2G effective types', async () => {
    const library = new AssetLibrary();
    setConnection({ saveData: true });
    await library.warmStageDisk(5);
    expect(fetchCalls).toHaveLength(0);

    setConnection({ effectiveType: '2g' });
    await library.warmStageDisk(5);
    expect(fetchCalls).toHaveLength(0);
  });

  it('includes the stage demon pool in the warm set', async () => {
    const library = new AssetLibrary();
    await library.warmStageDisk(1);
    const demonFile = Object.values(DEMON_ATLASES)[0].file;
    expect(fetchCalls.some((url) => url.includes(demonFile))).toBe(true);
  });
});

describe('state sheets load on demand, never with the block', () => {
  it('keeps every state atlas out of the boot keys and the preload waves', async () => {
    const library = new AssetLibrary();
    const stateKeys = Object.values(STATE_ATLASES).map((atlas) => atlas!.asset);
    expect(stateKeys.length).toBeGreaterThan(0);
    for (const key of stateKeys) {
      expect(library.getBootKeys()).not.toContain(key);
    }
    // A full background preload must not pull them either: at ~16.8MB decoded
    // each, seven heroes would cost more than the entire boot block.
    await library.startBackgroundPreload();
    for (const key of stateKeys) {
      expect(library.get(key)).toBeUndefined();
    }
  });

  it('releases a hero state sheet on unmount and can load it again', async () => {
    const library = new AssetLibrary();
    await library.ensureHeroStateAtlas('yuki');
    const img = library.get('yukiStates');
    expect(img && loadedImageWidth(img)).toBe(2048);

    library.releaseHeroStateAtlas('yuki');
    expect(library.get('yukiStates')).toBeUndefined();
    // The bitmap is dropped, not just un-indexed: src cleared so the decoder's
    // ~16.8 MB can be collected.
    expect((img as unknown as { src: string }).src).toBe('');

    // A later battle for the same hero gets it back from disk/SW cache.
    await library.ensureHeroStateAtlas('yuki');
    expect(library.get('yukiStates') && loadedImageWidth(library.get('yukiStates')!)).toBe(2048);
  });

  it('loads the requested hero on demand and no-ops when no sheet is registered', async () => {
    const library = new AssetLibrary();
    expect(library.get('lumiStates')).toBeUndefined();
    await library.ensureHeroStateAtlas('lumi');
    expect(library.get('lumiStates') && loadedImageWidth(library.get('lumiStates')!)).toBe(2048);

    // One hero at a time, not the whole roster: asking for Lumi must not have
    // warmed anybody else.
    expect(library.get('yukiStates')).toBeUndefined();

    // Every playable hero has art now, so the guard is reached through an id
    // outside the roster — it must resolve harmlessly and load nothing.
    await expect(library.ensureHeroStateAtlas('unreleased-hero' as never)).resolves.toBeUndefined();
    expect(library.get('yukiStates')).toBeUndefined();
  });
});

describe('ImageBitmap decoding + battle unload (mobile/low-memory)', () => {
  /** Minimal ImageBitmap stand-in: dimensions + a close() spy. */
  class FakeImageBitmap {
    width = 2048;
    height = 2048;
    close = vi.fn();
  }

  function asTouchDevice(): void {
    Object.defineProperty(globalThis, 'navigator', {
      value: { maxTouchPoints: 5, hardwareConcurrency: 8, deviceMemory: 8, connection: undefined },
      configurable: true,
    });
  }

  function stubBitmapFetch(impl: (blob: Blob, opts?: ImageBitmapOptions) => Promise<unknown>): void {
    vi.stubGlobal('createImageBitmap', vi.fn(impl));
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        blob: async () => new Blob(['fake-webp'], { type: 'image/webp' }),
      })),
    );
  }

  it('fetches mobile WebPs as blobs and decodes them with premultiplied alpha', async () => {
    asTouchDevice();
    const bitmap = new FakeImageBitmap();
    const seenOptions: Array<ImageBitmapOptions | undefined> = [];
    stubBitmapFetch(async (_blob, opts) => {
      seenOptions.push(opts);
      return bitmap;
    });
    const library = new AssetLibrary();
    const key = MINION_ATLASES.eclipseHerald.asset;

    await library.ensureLoaded(key);

    expect(seenOptions).toEqual([{ premultiplyAlpha: 'premultiply' }]);
    expect(library.get(key)).toBe(bitmap);
    expect(isDecodedLoadedImage(library.get(key))).toBe(true);
  });

  it('falls back to the element loader when bitmap decoding rejects', async () => {
    asTouchDevice();
    stubBitmapFetch(async () => {
      throw new Error('decode unsupported');
    });
    const library = new AssetLibrary();
    const key = MINION_ATLASES.eclipseHerald.asset;

    await library.ensureLoaded(key);

    const img = library.get(key);
    expect(img).toBeDefined();
    expect(img && loadedImageWidth(img)).toBe(2048);
  });

  it('unloadBattleAssets closes battle ImageBitmaps but keeps boot art resident', async () => {
    asTouchDevice();
    const bitmaps: FakeImageBitmap[] = [];
    stubBitmapFetch(async () => {
      const bitmap = new FakeImageBitmap();
      bitmaps.push(bitmap);
      return bitmap;
    });
    const library = new AssetLibrary();
    const minionKey = MINION_ATLASES.eclipseHerald.asset;
    const vfxKey = Object.values(SKILL_ATLASES)[0].asset;
    await library.ensureLoaded(minionKey);
    await library.ensureLoaded(vfxKey);
    await library.ensureLoaded(ATLASES.yuki.asset);
    const [minionBitmap, vfxBitmap, heroBitmap] = bitmaps;
    expect(library.get(minionKey)).toBeDefined();

    library.unloadBattleAssets();

    expect(minionBitmap.close).toHaveBeenCalledTimes(1);
    expect(vfxBitmap.close).toHaveBeenCalledTimes(1);
    expect(library.get(minionKey)).toBeUndefined();
    expect(library.get(vfxKey)).toBeUndefined();
    // Boot-tier hero art is menu art too — it stays loaded (and un-closed).
    expect(heroBitmap.close).not.toHaveBeenCalled();
    expect(library.get(ATLASES.yuki.asset)).toBe(heroBitmap);

    // The next battle re-decodes what it needs on demand.
    await library.ensureLoaded(minionKey);
    expect(library.get(minionKey)).toBeDefined();
    expect(library.get(minionKey)).not.toBe(minionBitmap);
  });

  it('is a no-op on desktop libraries (element loads stay resident)', async () => {
    const library = new AssetLibrary();
    const key = MINION_ATLASES.eclipseHerald.asset;
    await library.ensureLoaded(key);
    expect(library.get(key)).toBeDefined();

    library.unloadBattleAssets();

    expect(library.get(key)).toBeDefined();
  });
});

describe('releaseInactiveHeroAtlases (low-memory eviction)', () => {
  /** Re-stub navigator as a touch device so the library builds lowMemory=true. */
  function asTouchDevice(): void {
    Object.defineProperty(globalThis, 'navigator', {
      value: { maxTouchPoints: 5, hardwareConcurrency: 8, deviceMemory: 8, connection: undefined },
      configurable: true,
    });
  }

  it('evicts other heroes\' main, state and VFX atlases but keeps the active hero', async () => {
    asTouchDevice();
    const library = new AssetLibrary();
    await library.ensureLoaded(ATLASES.yuki.asset);
    await library.ensureLoaded(ATLASES.zeko.asset);
    await library.ensureHeroStateAtlas('yuki');
    await library.ensureHeroStateAtlas('zeko');
    await library.ensureLoaded('zekoVoltDash');
    expect(library.get(ATLASES.zeko.asset)).toBeDefined();
    expect(library.get('zekoStates')).toBeDefined();

    library.releaseInactiveHeroAtlases('yuki');

    // Active hero fully retained.
    expect(library.get(ATLASES.yuki.asset)).toBeDefined();
    expect(library.get('yukiStates')).toBeDefined();
    // Everyone else's decoded bitmaps are gone...
    expect(library.get(ATLASES.zeko.asset)).toBeUndefined();
    expect(library.get('zekoStates')).toBeUndefined();
    expect(library.get('zekoVoltDash')).toBeUndefined();
    // ...and can be re-fetched on demand (menu portraits / Dojo clones).
    await library.ensureLoaded(ATLASES.zeko.asset);
    expect(library.get(ATLASES.zeko.asset)).toBeDefined();
  });

  it('is a no-op on desktop (non-low-memory) libraries', async () => {
    // The default harness navigator is a fine-pointer desktop.
    const library = new AssetLibrary();
    await library.ensureLoaded(ATLASES.zeko.asset);
    library.releaseInactiveHeroAtlases('yuki');
    expect(library.get(ATLASES.zeko.asset)).toBeDefined();
  });
});

describe('foreground art outranks the background waves', () => {
  it('parks the background waves while a stage card is decoding', async () => {
    const library = new AssetLibrary();
    // A slow card file: the foreground job is in flight for ~40ms, which is
    // longer than everything else in this fake, so the ordering is visible.
    slowBudget.set('minion-4-eclipse-herald', 40);
    const decode = library.ensureDecoded([{ key: MINION_ATLASES.eclipseHerald.asset, weight: 1 }]);
    await new Promise((resolve) => setTimeout(resolve, 5));
    const preload = library.startBackgroundPreload();
    await Promise.all([decode, preload]);

    const order = FakeImage.requestLog;
    const cardIndex = order.findIndex((url) => url.includes('minion-4-eclipse-herald'));
    // Wave 1's first file is stage-1 boss art — it must queue behind the card.
    const waveOneIndex = order.findIndex((url) => url.includes('boss-1-kanabo-cleave-atlas'));
    expect(cardIndex).toBeGreaterThanOrEqual(0);
    expect(waveOneIndex).toBeGreaterThan(cardIndex);
  });

  it('the whole queue still finishes — yielding is a pause, not a deadlock', async () => {
    const library = new AssetLibrary();
    const preload = library.startBackgroundPreload();
    await library.ensureDecoded([{ key: MINION_ATLASES.eclipseHerald.asset, weight: 1 }]);
    await preload;
    const seen: DownloadProgress[] = [];
    const last = library.getDownloadProgress();
    seen.push(last);
    expect(last.active).toBe(false);
    expect(last.done).toBe(last.total);
    expect(last.total).toBeGreaterThan(0);
  });
});

describe('light preload on metered connections', () => {
  it('caps the background waves to stage 1 on save-data and 3G', async () => {
    setConnection({ effectiveType: '3g' });
    const library = new AssetLibrary();
    await library.startBackgroundPreload();
    const light = library.getDownloadProgress();

    setConnection(undefined);
    const full = new AssetLibrary();
    await full.startBackgroundPreload();

    expect(light.total).toBeLessThan(30);
    expect(full.getDownloadProgress().total).toBeGreaterThan(100);
  });
});

describe('boot checklist and its failures', () => {
  it('reports every boot key, in order, on the way to done', async () => {
    const library = new AssetLibrary();
    const events: Array<[string, string]> = [];
    library.setBootFileHandler((key, _file, status) => events.push([key, status]));

    await library.loadBootAssets();

    const keys = library.getBootKeys();
    expect(keys.length).toBeGreaterThan(0);
    for (const key of keys) {
      expect(events.some(([eventKey, status]) => eventKey === key && status === 'done')).toBe(true);
      expect(library.fileForKey(key)).toContain('.webp');
    }
    expect(library.getBootFailures()).toHaveLength(0);
  });

  it('reports a file that never arrived as failed instead of done', async () => {
    const library = new AssetLibrary();
    const key = library.getBootKeys()[0];
    const file = library.fileForKey(key);
    // Two attempts inside loadBootAssets — burn both.
    failBudget.set(file.replace('.webp', ''), 2);
    const statuses: string[] = [];
    library.setBootFileHandler((eventKey, _file, status) => {
      if (eventKey === key) statuses.push(status);
    });

    await library.loadBootAssets();

    expect(statuses).toContain('failed');
    expect(statuses).not.toContain('done');
    expect(library.getBootFailures()).toContain(key);
    // The failure is recorded, not hidden: the notice and the checklist both read it.
    expect(library.errors.some((error) => error.includes(file))).toBe(true);
  });

  it('retries failed boot files and flips them to done, so the checklist can finish', async () => {
    const library = new AssetLibrary();
    const key = library.getBootKeys()[0];
    const file = library.fileForKey(key);
    failBudget.set(file.replace('.webp', ''), 2);
    const statuses: string[] = [];
    library.setBootFileHandler((eventKey, _file, status) => {
      if (eventKey === key) statuses.push(status);
    });

    await library.loadBootAssets();
    expect(library.getBootFailures()).toEqual([key]);

    // Budget is spent: the retry pass goes through.
    statuses.length = 0;
    const pending = await library.retryBootFailures();

    expect(pending).toHaveLength(0);
    expect(library.getBootFailures()).toHaveLength(0);
    expect(library.get(key)).toBeDefined();
    expect(statuses).toEqual(['loading', 'done']);
  });

  it('keeps reporting a file that fails again on the retry', async () => {
    const library = new AssetLibrary();
    const key = library.getBootKeys()[0];
    const file = library.fileForKey(key);
    failBudget.set(file.replace('.webp', ''), 99);

    await library.loadBootAssets();
    const pending = await library.retryBootFailures();

    expect(pending).toEqual([key]);
    expect(library.getBootFailures()).toContain(key);
  });
});

describe('background download progress reporting', () => {
  it('reports queued vs settled counts as background preload waves complete', async () => {
    const library = new AssetLibrary();
    const seen: DownloadProgress[] = [];
    const unsubscribe = library.onDownloadProgress((progress) => seen.push(progress));
    await library.startBackgroundPreload();
    unsubscribe();

    const last = seen[seen.length - 1];
    expect(seen.some((progress) => progress.active)).toBe(true);
    expect(last.active).toBe(false);
    expect(last.total).toBeGreaterThan(0);
    expect(last.done).toBe(last.total);
    // Home is gated on the first wave, not on all of them.
    expect(last.firstWaveDone).toBe(true);
    expect(seen.some((progress) => progress.firstWaveDone && progress.active)).toBe(true);
  });

  it('counts disk-warm fetches toward the same progress feed', async () => {
    const library = new AssetLibrary();
    const seen: DownloadProgress[] = [];
    library.onDownloadProgress((progress) => seen.push(progress));
    await library.warmStageDisk(4);

    const last = seen[seen.length - 1];
    expect(last.total).toBeGreaterThanOrEqual(3);
    expect(last.done).toBe(last.total);
    expect(last.active).toBe(false);
  });
});

describe('per-file loading readout', () => {
  it('ensureDecoded reports loading→done for every entry, cache hits included', async () => {
    const library = new AssetLibrary();
    const keyA = MINION_ATLASES.eclipseHerald.asset;
    const keyB = MINION_ATLASES.bloodRiftReaver.asset;
    const events: Array<[string, string, string]> = [];
    const onEntry = (key: string, file: string, status: string) => {
      events.push([key, file, status]);
    };
    const entries = [
      { key: keyA, weight: 1 },
      { key: keyB, weight: 1 },
    ];

    await library.ensureDecoded(entries, undefined, onEntry);
    // Second pass: everything is already decoded in RAM — the readout must
    // still list each file as loading→done so players see what's being read.
    events.length = 0;
    await library.ensureDecoded(entries, undefined, onEntry);

    for (const key of [keyA, keyB]) {
      expect(events.filter(([k]) => k === key).map(([, , s]) => s)).toEqual(['loading', 'done']);
    }
    expect(events.find(([k]) => k === keyA)?.[1]).toContain('.webp');
  });


});

describe('boot per-file reporting', () => {
  it('boot file handler reports loading→done for every boot key; fileForKey resolves filenames', async () => {
    const library = new AssetLibrary();
    const events: Array<[string, string]> = [];
    library.setBootFileHandler((key, _file, status) => {
      events.push([key, status]);
    });

    await library.loadBootAssets();

    expect(library.getBootKeys().length).toBeGreaterThan(0);
    for (const key of library.getBootKeys()) {
      expect(events.filter(([k]) => k === key).map(([, s]) => s)).toEqual(['loading', 'done']);
      expect(library.fileForKey(key)).toContain('.webp');
    }
  });
});

describe('boot load guarantee (menu sprites must never strand as slabs)', () => {
  it('retries a failed hero atlas and reports done only after it lands', async () => {
    const library = new AssetLibrary();
    const events: Array<[string, string]> = [];
    library.setBootFileHandler((key, _file, status) => {
      events.push([key, status]);
    });
    failBudget.set('yuki-frostblade', 1);

    await library.loadBootAssets();

    expect(library.get('yuki')).toBeDefined();
    expect(events.filter(([k]) => k === 'yuki').map(([, s]) => s)).toEqual(['loading', 'done']);
  });
});

describe('home checklist in boot load', () => {
  it('declares skill icons, hunter backdrops, splash and chapter previews, and loads them before Home', async () => {
    const library = new AssetLibrary();
    const keys = library.getBootKeys();

    // Skill-loadout icons (DOM <img> files) are declared + registered.
    expect(keys).toContain('skillIcon_yuki_ult');
    expect(keys).toContain('skillIcon_hana_basic');
    expect(keys).toContain('skillIcon_vexa_skill2');
    // Title splash and a hunter menu backdrop (existing manifest key).
    expect(keys).toContain('titleSplash');
    expect(keys).toContain('infernoBackground');

    await library.loadBootAssets();

    expect(library.get('skillIcon_yuki_ult')).toBeDefined();
    expect(library.get('titleSplash')).toBeDefined();
    expect(library.get('infernoBackground')).toBeDefined();
    // Every declared checklist file is actually present after boot.
    for (const key of keys) {
      expect(library.get(key), key).toBeDefined();
    }
  });
});

describe('phone backdrop variants', () => {
  it('maps backdrop files to their -mobile.webp variant', () => {
    expect(mobileVariantFile('boss-1-shrine-backdrop.webp')).toBe('boss-1-shrine-backdrop-mobile.webp');
    expect(mobileVariantFile('resources/survival-5-frozen-abyss.webp')).toBe('resources/survival-5-frozen-abyss-mobile.webp');
    expect(mobileVariantFile('music/theme.mp3')).toBe('music/theme.mp3');
  });

  it('does not treat the test environment as a phone (desktop registration path)', () => {
    expect(isPhoneDevice()).toBe(false);
  });
});

describe('isLowMemoryDevice (desktop-class exemption)', () => {
  function stubDevice(nav: Record<string, unknown>, coarse: boolean, fine: boolean): void {
    Object.defineProperty(globalThis, 'navigator', { value: nav, configurable: true });
    Object.defineProperty(globalThis, 'window', {
      value: {
        setTimeout: globalThis.setTimeout.bind(globalThis),
        clearTimeout: globalThis.clearTimeout.bind(globalThis),
        matchMedia: (query: string) => ({ matches: query.includes('coarse') ? coarse : fine }),
      },
      configurable: true,
    });
  }

  it('never classifies a fine-pointer desktop as low-memory, even a touchscreen laptop reporting 4 cores / 4GB', () => {
    stubDevice({ maxTouchPoints: 5, hardwareConcurrency: 4, deviceMemory: 4, connection: undefined }, false, true);
    expect(isLowMemoryDevice()).toBe(false);
    stubDevice({ maxTouchPoints: 0, hardwareConcurrency: 2, deviceMemory: 2, connection: undefined }, false, true);
    expect(isLowMemoryDevice()).toBe(false);
  });

  it('keeps coarse-pointer touch devices (phones/tablets) on the low-memory path', () => {
    stubDevice({ maxTouchPoints: 5, hardwareConcurrency: 8, deviceMemory: 8, connection: undefined }, true, false);
    expect(isLowMemoryDevice()).toBe(true);
  });

  it('keeps the historical rule when no pointer media queries answer (SSR/tests)', () => {
    stubDevice({ maxTouchPoints: 0, hardwareConcurrency: 8, deviceMemory: 8, connection: undefined }, false, false);
    expect(isLowMemoryDevice()).toBe(false);
    stubDevice({ maxTouchPoints: 5, hardwareConcurrency: 8, deviceMemory: 8, connection: undefined }, false, false);
    expect(isLowMemoryDevice()).toBe(true);
  });
});

describe('webP encoding budget', () => {
  it('ships no lossless (VP8L) WebPs — run `npm run optimize:assets` after adding art', () => {
    const dir = join(dirname(fileURLToPath(import.meta.url)), '../../public/resources');
    const lossless = readdirSync(dir, { recursive: true })
      .filter((entry) => entry.endsWith('.webp'))
      .filter((entry) => String.fromCharCode(...readFileSync(join(dir, entry)).subarray(12, 16)) === 'VP8L');
    expect(lossless).toEqual([]);
  });

  // >3MB catches monster encodes (the pre-optimization boss atlases were
  // 3.7-4.4MB); dense FX atlases like Kitsune Requiem legitimately sit at
  // ~2.7MB even when efficiently encoded.
  it('ships no monster WebPs (>3MB) — run `npm run optimize:assets` after adding art', () => {
    const dir = join(dirname(fileURLToPath(import.meta.url)), '../../public/resources');
    const oversized = readdirSync(dir, { recursive: true })
      .filter((entry) => entry.endsWith('.webp') && !entry.endsWith('-mobile.webp'))
      .filter((entry) => readFileSync(join(dir, entry)).length > 3_000_000);
    expect(oversized).toEqual([]);
  });
});
