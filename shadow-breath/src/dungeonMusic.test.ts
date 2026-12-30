import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DungeonMusicEngine } from './dungeonMusic';
import type { AudioSettings } from './game/audioSettings';

// Vitest runs in the node environment, which has no Audio constructor or
// HTMLAudioElement. Mock both so the custom-track probe logic can be exercised.
class AudioMock {
  src: string;
  constructor(src?: string) {
    this.src = src ?? '';
  }
  loop = false;
  preload = 'auto';
  volume = 1;
  paused = true;
  onerror: (() => void) | null = null;
  play(): Promise<void> {
    this.paused = false;
    return Promise.resolve();
  }
  pause(): void {
    this.paused = true;
  }
}
// Make AudioMock pass `instanceof HTMLAudioElement` checks in the engine.
vi.stubGlobal('Audio', AudioMock);
vi.stubGlobal('HTMLAudioElement', AudioMock);

const AUDIO_SETTINGS: AudioSettings = {
  muted: false,
  masterVolume: 1,
  musicVolume: 1,
  sfxVolume: 1,
  voiceVolume: 1,
  musicEnabled: true,
  sfxEnabled: true,
  uiClicksEnabled: true,
};

/**
 * The DungeonMusicEngine's custom-track probing is the part that changed for
 * Step 3 (AAC/m4a preferred, MP3 fallback). We test the URL selection logic
 * and the probe fallback chain without actually playing audio.
 */

describe('DungeonMusicEngine custom track format preference', () => {
  let engine: DungeonMusicEngine;

  beforeEach(() => {
    // Reset any global fetch mock before each test.
    vi.restoreAllMocks();
    engine = new DungeonMusicEngine(AUDIO_SETTINGS);
  });

  it('prefers AAC/m4a as the primary custom-track format', async () => {
    // customTrackUrl is private, but we can verify through the HEAD probe
    // which URL it fetches first. The first fetch should target .m4a.
    const fetchCalls: string[] = [];
    const mockFetch = vi.fn((url: string) => {
      fetchCalls.push(url);
      return Promise.resolve({
        ok: true,
        headers: { get: () => 'audio/mp4' },
      } as unknown as Response);
    });
    vi.stubGlobal('fetch', mockFetch);

    // Force the probe by calling setScene, which lazily probes.
    // We need the engine to think it's running for the probe to activate.
    // The probe itself is triggered regardless of running state.
    (engine as unknown as { probeCustomTrack: (s: string) => void }).probeCustomTrack.call(engine, 'menu');

    // The probe now reads the manifest first (one fetch), then HEAD-probes
    // only as a fallback — wait for the first music HEAD to land.
    await vi.waitFor(() => {
      expect(fetchCalls.some((u) => u.includes('resources/music/'))).toBe(true);
    });
    const musicCalls = fetchCalls.filter((u) => u.includes('resources/music/'));
    expect(musicCalls.length).toBeGreaterThan(0);
    expect(musicCalls[0]).toContain('.m4a');
    expect(musicCalls[0]).not.toContain('.mp3');
  });

  it('falls back to mp3 when m4a is not available (404)', async () => {
    const fetchCalls: string[] = [];
    const mockFetch = vi.fn((url: string) => {
      fetchCalls.push(url);
      if (url.includes('.m4a')) {
        return Promise.resolve({
          ok: false,
          headers: { get: () => '' },
        } as unknown as Response);
      }
      return Promise.resolve({
        ok: true,
        headers: { get: () => 'audio/mpeg' },
      } as unknown as Response);
    });
    vi.stubGlobal('fetch', mockFetch);

    const probe = (engine as unknown as { probeCustomTrack: (s: string) => void }).probeCustomTrack.bind(engine);
    probe('menu');
    // Let the async probe chain resolve.
    await vi.waitFor(() => {
      expect(fetchCalls.filter((u) => u.includes('resources/music/')).length).toBeGreaterThanOrEqual(2);
    });

    const musicCalls = fetchCalls.filter((u) => u.includes('resources/music/'));
    expect(musicCalls[0]).toContain('.m4a');
    expect(musicCalls[1]).toContain('.mp3');
  });

  it('accepts SPA HTML fallback responses as missing (does not try alternate)', async () => {
    const fetchCalls: string[] = [];
    const mockFetch = vi.fn((url: string) => {
      fetchCalls.push(url);
      return Promise.resolve({
        ok: true,
        headers: { get: () => 'text/html' },
      } as unknown as Response);
    });
    vi.stubGlobal('fetch', mockFetch);

    const probe = (engine as unknown as { probeCustomTrack: (s: string) => void }).probeCustomTrack.bind(engine);
    probe('menu');

    await vi.waitFor(() => {
      // The first probe resolves, and the fallback probe is attempted.
      // Since HTML is rejected for both, both are probed.
      expect(fetchCalls.filter((u) => u.includes('resources/music/')).length).toBeGreaterThanOrEqual(2);
    });

    const musicCalls = fetchCalls.filter((u) => u.includes('resources/music/'));
    expect(musicCalls[0]).toContain('.m4a');
    expect(musicCalls[1]).toContain('.mp3');
  });

  it('marks tracks as missing when fetch throws', async () => {
    const mockFetch = vi.fn(() => Promise.reject(new Error('network error')));
    vi.stubGlobal('fetch', mockFetch);

    const probe = (engine as unknown as { probeCustomTrack: (s: string) => void }).probeCustomTrack.bind(engine);
    probe('menu');

    await vi.waitFor(() => {
      const tracks = (engine as unknown as { customTracks: Record<string, unknown> }).customTracks;
      expect(tracks['menu']).toBe('missing');
    });
  });

  it('does not re-probe a scene that is already marked missing', () => {
    const fetchCalls: string[] = [];
    const mockFetch = vi.fn((url: string) => {
      fetchCalls.push(url);
      return Promise.resolve({ ok: false, headers: { get: () => '' } } as unknown as Response);
    });
    vi.stubGlobal('fetch', mockFetch);

    const internals = engine as unknown as {
      probeCustomTrack: (s: string) => void;
      customTracks: Record<string, unknown>;
    };

    internals.probeCustomTrack('menu');
    // Force the async chain to settle by waiting for the 'missing' mark.
    return vi.waitFor(() => {
      expect(internals.customTracks['menu']).toBe('missing');
    }).then(() => {
      // Second probe call should be a no-op.
      internals.probeCustomTrack('menu');
      // m4a + mp3 HEADs from the first probe, nothing more (the one manifest
      // fetch is cached on the engine and also not repeated).
      expect(fetchCalls.filter((u) => u.includes('resources/music/')).length).toBe(2);
    });
  });

  /** Fetch stub that serves the SW manifest for one URL and HEAD-probes for music. */
  function stubManifestThenHeads(assets: Record<string, string>, fetchCalls: string[]): void {
    const mockFetch = vi.fn((url: string) => {
      fetchCalls.push(url);
      if (url.includes('sw-manifest.json')) {
        return Promise.resolve({
          ok: true,
          headers: { get: () => 'application/json' },
          json: () => Promise.resolve({ assets }),
        } as unknown as Response);
      }
      return Promise.resolve({
        ok: true,
        headers: { get: () => 'audio/mp4' },
      } as unknown as Response);
    });
    vi.stubGlobal('fetch', mockFetch);
  }

  function probeMenu(): void {
    (engine as unknown as { probeCustomTrack: (s: string) => void }).probeCustomTrack.call(engine, 'menu');
  }

  function customTrack(): unknown {
    return (engine as unknown as { customTracks: Record<string, unknown> }).customTracks['menu'];
  }

  it('uses the shipped manifest to pick m4a with zero HEAD probes', async () => {
    const fetchCalls: string[] = [];
    stubManifestThenHeads(
      { './resources/music/menu.m4a': 'h1', './resources/music/menu.mp3': 'h2' },
      fetchCalls,
    );
    probeMenu();
    await vi.waitFor(() => {
      expect(customTrack()).toBeInstanceOf(AudioMock);
    });
    expect((customTrack() as AudioMock).src).toContain('menu.m4a');
    expect(fetchCalls.filter((u) => u.includes('resources/music/'))).toHaveLength(0);
    expect(fetchCalls.some((u) => u.includes('sw-manifest.json'))).toBe(true);
  });

  it('picks mp3 from the manifest when m4a is not shipped', async () => {
    const fetchCalls: string[] = [];
    stubManifestThenHeads({ './resources/music/menu.mp3': 'h2' }, fetchCalls);
    probeMenu();
    await vi.waitFor(() => {
      expect(customTrack()).toBeInstanceOf(AudioMock);
    });
    expect((customTrack() as AudioMock).src).toContain('menu.mp3');
    expect(fetchCalls.filter((u) => u.includes('resources/music/'))).toHaveLength(0);
  });

  it('marks the track missing from the manifest without probing when nothing is shipped', async () => {
    const fetchCalls: string[] = [];
    stubManifestThenHeads({}, fetchCalls);
    probeMenu();
    await vi.waitFor(() => {
      expect(customTrack()).toBe('missing');
    });
    expect(fetchCalls.filter((u) => u.includes('resources/music/'))).toHaveLength(0);
  });

  it('falls back to HEAD probing when the manifest cannot be read', async () => {
    const fetchCalls: string[] = [];
    const mockFetch = vi.fn((url: string) => {
      fetchCalls.push(url);
      if (url.includes('sw-manifest.json')) {
        return Promise.resolve({ ok: false, headers: { get: () => '' } } as unknown as Response);
      }
      return Promise.resolve({
        ok: true,
        headers: { get: () => 'audio/mp4' },
      } as unknown as Response);
    });
    vi.stubGlobal('fetch', mockFetch);
    probeMenu();
    await vi.waitFor(() => {
      expect(customTrack()).toBeInstanceOf(AudioMock);
    });
    expect((customTrack() as AudioMock).src).toContain('menu.m4a');
    expect(fetchCalls.filter((u) => u.includes('resources/music/')).length).toBe(1);
  });
});

describe('DungeonMusicEngine BGM ducking', () => {
  it('ducks the target gain for the hold, then recovers', async () => {
    const engine = new DungeonMusicEngine(AUDIO_SETTINGS);
    const probe = engine as unknown as { duckFactor: number; targetGain(): number };
    // Menu scene volume (0.72) at full settings multiplier.
    expect(probe.targetGain()).toBeCloseTo(0.72, 5);
    engine.duck(0.3, 0.03, 0.05);
    expect(probe.duckFactor).toBe(0.3);
    expect(probe.targetGain()).toBeCloseTo(0.216, 5);
    await new Promise((resolve) => setTimeout(resolve, 90));
    expect(probe.duckFactor).toBe(1);
    expect(probe.targetGain()).toBeCloseTo(0.72, 5);
  });

  it('clamps the duck target into 0..1 and never throws while locked (no context)', () => {
    const engine = new DungeonMusicEngine(AUDIO_SETTINGS);
    const probe = engine as unknown as { duckFactor: number };
    expect(() => engine.duck(4, 0, 1)).not.toThrow();
    expect(probe.duckFactor).toBe(1);
    expect(() => engine.duck(-1, 0, 1)).not.toThrow();
    expect(probe.duckFactor).toBe(0);
  });
});
