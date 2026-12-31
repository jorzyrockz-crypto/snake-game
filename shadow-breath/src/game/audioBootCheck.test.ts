import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import {
  AudioBootChecker,
  FALLBACK_BOOT_AUDIO_FILES,
  audioBootKey,
  audioFilesFromManifest,
} from './audioBootCheck';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

function fakeResponse(init: { ok?: boolean; status?: number; json?: unknown } = {}): Response {
  return {
    ok: init.ok ?? true,
    status: init.status ?? 200,
    json: async () => init.json,
    body: { cancel: async () => undefined },
  } as unknown as Response;
}

describe('audioFilesFromManifest', () => {
  it('extracts shipped audio under resources/, sorted, ignoring art and bundles', () => {
    const files = audioFilesFromManifest({
      assets: {
        './resources/voice/yuki/nova-1.mp3': 'h1',
        './resources/music/menu.m4a': 'h2',
        './resources/sfx/ui/click.mp3': 'h3',
        './resources/splash-screen.webp': 'h4',
        './assets/index-abc123.js': 'h5',
        './resources/music/theme.WAV': 'h6',
      },
    });

    expect(files).toEqual([
      'music/menu.m4a',
      'music/theme.WAV',
      'sfx/ui/click.mp3',
      'voice/yuki/nova-1.mp3',
    ]);
  });

  it('returns an empty list for junk manifests', () => {
    expect(audioFilesFromManifest(null)).toEqual([]);
    expect(audioFilesFromManifest({})).toEqual([]);
    expect(audioFilesFromManifest({ assets: 'nope' })).toEqual([]);
  });
});

describe('fallback boot audio list', () => {
  it('only lists files that actually ship', () => {
    expect(FALLBACK_BOOT_AUDIO_FILES.length).toBeGreaterThan(100);
    for (const file of FALLBACK_BOOT_AUDIO_FILES) {
      expect(existsSync(join(repoRoot, 'public/resources', file)), file).toBe(true);
    }
  });

  it('skips registered-but-unrecorded takes (synth/silence fallbacks at runtime)', () => {
    expect(FALLBACK_BOOT_AUDIO_FILES).not.toContain('sfx/basic/jorux/hit-1.mp3');
    expect(FALLBACK_BOOT_AUDIO_FILES).not.toContain('voice/jorux/idle-1.mp3');
    expect(FALLBACK_BOOT_AUDIO_FILES).not.toContain('sfx/ui/click-danger.mp3');
  });

  it('covers music (both formats), UI/boss one-shots, basics, announcer and hero voice', () => {
    for (const file of [
      'music/menu.m4a',
      'music/menu.mp3',
      'music/bossPhase2.m4a',
      'music/victory.mp3',
      'sfx/ui/click.mp3',
      'sfx/ui/level-up.mp3',
      'sfx/boss/death-male.mp3',
      'sfx/basic/yuki/heavy.mp3',
      'sfx/basic/lumi/impact.mp3',
      'voice/announcer/fight-1.mp3',
      'voice/yuki/nova-1.mp3',
      'voice/jorux/atk-1.mp3',
    ]) {
      expect(FALLBACK_BOOT_AUDIO_FILES, file).toContain(file);
    }
  });
});

describe('AudioBootChecker', () => {
  it('checks every manifest audio file and reports loading→done per file', async () => {
    const fetchFn = vi.fn(async (input: string) => {
      if (input.includes('sw-manifest.json')) {
        return fakeResponse({
          json: {
            assets: {
              './resources/music/menu.m4a': 'h1',
              './resources/sfx/ui/click.mp3': 'h2',
              './resources/splash-screen.webp': 'h3',
            },
          },
        });
      }
      return fakeResponse();
    });
    const checker = new AudioBootChecker({ fetchFn: fetchFn as never, concurrency: 2 });
    const events: Array<[string, string]> = [];

    const failures = await checker.checkAll((key, _file, status) => events.push([key, status]));

    expect(failures).toEqual([]);
    expect(checker.getFiles()).toEqual(['music/menu.m4a', 'sfx/ui/click.mp3']);
    for (const file of checker.getFiles()) {
      expect(events.filter(([key]) => key === audioBootKey(file)).map(([, status]) => status))
        .toEqual(['loading', 'done']);
      expect(fetchFn.mock.calls.some(([input]) => String(input).includes(file))).toBe(true);
    }
  });

  it('reports failures and flips them to done on retry', async () => {
    let clickAttempts = 0;
    const fetchFn = vi.fn(async (input: string) => {
      if (input.includes('sw-manifest.json')) {
        return fakeResponse({
          json: { assets: { './resources/sfx/ui/click.mp3': 'h1', './resources/music/menu.m4a': 'h2' } },
        });
      }
      if (input.includes('click.mp3')) {
        clickAttempts += 1;
        if (clickAttempts === 1) return fakeResponse({ ok: false, status: 503 });
      }
      return fakeResponse();
    });
    const checker = new AudioBootChecker({ fetchFn: fetchFn as never, concurrency: 1 });
    const events: Array<[string, string]> = [];
    const record = (key: string, _file: string, status: string) => events.push([key, status]);

    expect(await checker.checkAll(record)).toEqual(['sfx/ui/click.mp3']);
    expect(checker.getFailures()).toEqual(['sfx/ui/click.mp3']);

    events.length = 0;
    expect(await checker.retryFailures(record)).toEqual([]);
    expect(checker.getFailures()).toEqual([]);
    expect(events).toEqual([
      [audioBootKey('sfx/ui/click.mp3'), 'loading'],
      [audioBootKey('sfx/ui/click.mp3'), 'done'],
    ]);
  });

  it('falls back to the registry list when the manifest cannot be read', async () => {
    const fetchFn = vi.fn(async (input: string) => {
      if (input.includes('sw-manifest.json')) throw new Error('offline');
      return fakeResponse();
    });
    const checker = new AudioBootChecker({ fetchFn: fetchFn as never });
    const files = await checker.listFiles();
    expect(files).toContain('music/menu.m4a');
    expect(files).toContain('voice/yuki/nova-1.mp3');
    expect(files).not.toContain('voice/jorux/idle-1.mp3');
  });
});
