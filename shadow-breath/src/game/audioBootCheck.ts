import {
  ANNOUNCER_VOICE_FILES,
  BASIC_SFX_FILES,
  HERO_VOICE_FILES,
} from '../audio';
import { assetUrl } from './assets';
import type { CharacterId } from './types';

/**
 * Boot-time audio patcher check.
 *
 * The title loading panel used to list only image boot files, so every MB of
 * music/SFX/voice slipped past the patcher and was fetched (or missed) later.
 * This checker enumerates the shipped audio files and verifies/downloads each
 * one through the same service-worker cache the game plays from, reporting
 * queued → reading → loaded/failed into the boot checklist.
 *
 * The build-generated `sw-manifest.json` is the authoritative shipped-file
 * list (it hashes every file under `public/resources/`). If it cannot be read
 * (dev server, offline first visit), we fall back to the runtime registries,
 * pruned to the takes that actually ship.
 */

export type AudioBootFileStatus = 'loading' | 'done' | 'failed';
export type AudioBootFileHandler = (key: string, file: string, status: AudioBootFileStatus) => void;

const AUDIO_EXT = /\.(mp3|m4a|wav|ogg|aac)$/i;
const MUSIC_SCENES = ['menu', 'story', 'survival', 'boss', 'bossPhase2'] as const;

/** One-shots with no registry entry (played from hardcoded paths in audio.ts). */
const SHIPPED_UI_SFX = [
  'sfx/ui/click.mp3',
  'sfx/ui/level-up.mp3',
  'sfx/ui/transition.mp3',
  'sfx/ui/wave-clear.mp3',
] as const;

const SHIPPED_BOSS_SFX = [
  'sfx/boss/death-female.mp3',
  'sfx/boss/death-male.mp3',
] as const;

function buildFallbackFiles(): string[] {
  const files = new Set<string>();

  // Both shipped formats per scene: the engine prefers .m4a and falls back to
  // .mp3, and the patcher verifies the package as shipped.
  for (const scene of MUSIC_SCENES) {
    files.add(`music/${scene}.m4a`);
    files.add(`music/${scene}.mp3`);
  }
  files.add('music/victory.mp3');
  for (const file of SHIPPED_UI_SFX) files.add(file);
  for (const file of SHIPPED_BOSS_SFX) files.add(file);

  for (const [hero, tiers] of Object.entries(BASIC_SFX_FILES) as Array<[CharacterId, Record<string, string>]>) {
    // Jorux's basic tiers are synth-only (no files dropped in yet) — listing
    // them would make the patcher report four permanent failures.
    if (hero === 'jorux' || hero === 'asta' || hero === 'gwyn') continue;
    for (const file of Object.values(tiers)) files.add(`sfx/basic/${hero}/${file}`);
  }
  files.add('sfx/basic/lumi/impact.mp3');

  for (const file of Object.values(ANNOUNCER_VOICE_FILES).flat()) {
    files.add(`voice/announcer/${file}`);
  }
  for (const [hero, lines] of Object.entries(HERO_VOICE_FILES)) {
    for (const [line, takes] of Object.entries(lines)) {
      // Registered but not yet recorded — synth/silence fallback at runtime.
      if ((hero === 'jorux' || hero === 'asta' || hero === 'gwyn') && line === 'idle') continue;
      for (const file of takes) files.add(`voice/${hero}/${file}`);
    }
  }
  return [...files];
}

/** Fallback shipped-audio list used only when sw-manifest.json is unreadable. */
export const FALLBACK_BOOT_AUDIO_FILES: readonly string[] = buildFallbackFiles();

/** Extract shipped audio files (paths relative to `resources/`) from a parsed sw-manifest. */
export function audioFilesFromManifest(data: unknown): string[] {
  if (!data || typeof data !== 'object') return [];
  const assets = (data as { assets?: unknown }).assets;
  if (!assets || typeof assets !== 'object') return [];
  return Object.keys(assets)
    .filter((key) => AUDIO_EXT.test(key))
    .map((key) => key.replace(/^\.\//, ''))
    .filter((key) => key.startsWith('resources/'))
    .map((key) => key.slice('resources/'.length))
    .sort();
}

export function audioBootKey(file: string): string {
  return `audio:${file}`;
}

export interface AudioBootCheckerOptions {
  fetchFn?: (input: string, init?: RequestInit) => Promise<Response>;
  concurrency?: number;
  /** Per-file check timeout (ms). */
  timeoutMs?: number;
  /** Manifest fetch timeout before falling back to the registry list (ms). */
  manifestTimeoutMs?: number;
  fallbackFiles?: readonly string[];
}

const DEFAULT_TIMEOUT_MS = 12_000;
const DEFAULT_MANIFEST_TIMEOUT_MS = 3_000;

export class AudioBootChecker {
  private readonly fetchFn: (input: string, init?: RequestInit) => Promise<Response>;
  private readonly concurrency: number;
  private readonly timeoutMs: number;
  private readonly manifestTimeoutMs: number;
  private readonly fallbackFiles: readonly string[];

  private files: string[] | null = null;
  private readonly failures = new Set<string>();
  private listPromise: Promise<string[]> | null = null;
  private checkPromise: Promise<string[]> | null = null;

  constructor(options: AudioBootCheckerOptions = {}) {
    this.fetchFn = options.fetchFn ?? ((input, init) => fetch(input, init));
    this.concurrency = Math.max(1, Math.min(8, Math.floor(options.concurrency ?? 4) || 1));
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.manifestTimeoutMs = options.manifestTimeoutMs ?? DEFAULT_MANIFEST_TIMEOUT_MS;
    this.fallbackFiles = options.fallbackFiles ?? FALLBACK_BOOT_AUDIO_FILES;
  }

  /** Shipped audio files to check (manifest-authoritative, registry fallback). */
  listFiles(): Promise<string[]> {
    if (this.files) return Promise.resolve([...this.files]);
    if (!this.listPromise) {
      this.listPromise = (async () => {
        try {
          const response = await this.fetchWithTimeout(
            `${import.meta.env.BASE_URL}sw-manifest.json`,
            this.manifestTimeoutMs,
          );
          if (!response.ok || typeof response.json !== 'function') throw new Error('manifest unavailable');
          const parsed = audioFilesFromManifest(await response.json());
          this.files = parsed.length > 0 ? parsed : [...this.fallbackFiles];
        } catch {
          this.files = [...this.fallbackFiles];
        }
        return [...this.files];
      })();
    }
    return this.listPromise;
  }

  /** Verify/download every shipped audio file. Concurrent calls share one pass. */
  checkAll(onFile?: AudioBootFileHandler): Promise<string[]> {
    if (!this.checkPromise) {
      this.checkPromise = this.listFiles()
        .then((files) => this.run(files, onFile))
        .finally(() => {
          this.checkPromise = null;
        });
    }
    return this.checkPromise;
  }

  /** Re-check only the files that failed last pass. Returns still-failing paths. */
  async retryFailures(onFile?: AudioBootFileHandler): Promise<string[]> {
    const pending = [...this.failures];
    if (pending.length === 0) return [];
    return this.run(pending, onFile);
  }

  getFiles(): string[] {
    return this.files ? [...this.files] : [];
  }

  getFailures(): string[] {
    return [...this.failures];
  }

  private async run(files: readonly string[], onFile?: AudioBootFileHandler): Promise<string[]> {
    let cursor = 0;
    const worker = async (): Promise<void> => {
      for (;;) {
        const index = cursor;
        cursor += 1;
        if (index >= files.length) return;
        const file = files[index];
        const key = audioBootKey(file);
        onFile?.(key, file, 'loading');
        try {
          await this.checkOne(file);
          this.failures.delete(file);
          onFile?.(key, file, 'done');
        } catch {
          this.failures.add(file);
          onFile?.(key, file, 'failed');
        }
      }
    };
    const workers = Math.min(this.concurrency, files.length);
    await Promise.all(Array.from({ length: workers }, () => worker()));
    return [...this.failures];
  }

  private async checkOne(file: string): Promise<void> {
    const response = await this.fetchWithTimeout(assetUrl(file), this.timeoutMs);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    // The service worker has stored its clone by the time this resolves, so
    // the page-side body can be discarded instead of buffered (same trick as
    // AssetLibrary.warmKey). Without a SW this still proves the file serves.
    await response.body?.cancel().catch(() => undefined);
  }

  private async fetchWithTimeout(input: string, timeoutMs: number): Promise<Response> {
    if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) return this.fetchFn(input);
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_resolve, reject) => {
      timer = setTimeout(() => {
        controller?.abort();
        reject(new Error(`timed out after ${timeoutMs}ms`));
      }, timeoutMs);
    });
    try {
      const request = this.fetchFn(input, controller ? { signal: controller.signal } : undefined);
      return await Promise.race([request, timeout]);
    } finally {
      if (timer !== undefined) clearTimeout(timer);
    }
  }
}
