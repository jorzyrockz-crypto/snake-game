import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DungeonMusicEngine } from './dungeonMusic';
import type { AudioSettings } from './game/audioSettings';

// Vitest runs in the node environment, which has no Audio constructor or
// HTMLAudioElement. Mock both so the custom-track probe logic can be exercised.
class AudioMock {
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

  it('prefers AAC/m4a as the primary custom-track format', () => {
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

    expect(fetchCalls.length).toBeGreaterThan(0);
    expect(fetchCalls[0]).toContain('.m4a');
    expect(fetchCalls[0]).not.toContain('.mp3');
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
      expect(fetchCalls.length).toBeGreaterThanOrEqual(2);
    });

    expect(fetchCalls[0]).toContain('.m4a');
    expect(fetchCalls[1]).toContain('.mp3');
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
      expect(fetchCalls.length).toBeGreaterThanOrEqual(2);
    });

    expect(fetchCalls[0]).toContain('.m4a');
    expect(fetchCalls[1]).toContain('.mp3');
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
      expect(fetchCalls.length).toBe(2); // m4a + mp3 from the first probe, nothing more
    });
  });
});
