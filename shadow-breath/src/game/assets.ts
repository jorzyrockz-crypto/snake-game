import {
  ASURA_BOSS_ATLASES,
  GRIMM_VFX_ATLAS,
  LUMI_ARROW_VFX_ATLAS,
  PEBBLE_VFX_ATLAS,
  VEXA_BOLT_ATLAS,
  DEMON_GOD_BOSS_ATLASES,
  DRAGON_ONI_BOSS_ATLASES,
  KITSUNE_BOSS_ATLASES,
  ARACHNID_BOSS_ATLASES,
  ATLASES,
  BACKGROUNDS,
  SURVIVAL_BACKGROUNDS,
  BOSS_ATLASES,
  DEMON_ATLASES,
  MINION_ATLASES,
  MINION_VFX_ATLASES,
  SAMURAI_BOSS_ATLASES,
  SKILL_ATLASES,
} from './config';
import { PET_CONFIGS } from './pets';

/** Cache-busting query tokens for art replaced in place at an existing filename. */
const ASSET_CACHE_BUST: Readonly<Record<string, string>> = {
  'boss-2-asura-atlas.webp': 'remodel1',
  'boss-3-dragon-oni-atlas-v2.webp': 'remodel1',
  'boss-4-demon-god-atlas.webp': 'remodel1',
  'boss-6-arachnid-atlas.webp': 'remodel1',
};

export function assetUrl(file: string): string {
  const version = ASSET_CACHE_BUST[file];
  const suffix = version ? `?v=${version}` : '';
  return `${import.meta.env.BASE_URL}resources/${file}${suffix}`;
}

export interface ImageDimensions {
  width: number;
  height: number;
}

export function validateAtlas(dimensions: ImageDimensions, expected: ImageDimensions): string[] {
  const issues: string[] = [];
  if (dimensions.width !== expected.width) issues.push(`width ${dimensions.width} !== ${expected.width}`);
  if (dimensions.height !== expected.height) issues.push(`height ${dimensions.height} !== ${expected.height}`);
  return issues;
}

export type AssetProgressHandler = (loaded: number, total: number) => void;

/** Loads each image independently so a missing asset never prevents fallback rendering. */
export class AssetLibrary {
  private readonly loaded = new Map<string, HTMLImageElement>();
  private characterLoad: Promise<void> | undefined;
  private progressHandler: AssetProgressHandler | undefined;
  private loadedCount = 0;
  private readonly totalCount: number;
  readonly errors: string[] = [];

  constructor() {
    this.totalCount = Object.values(ATLASES).length
      + Object.values(BACKGROUNDS).length
      + SURVIVAL_BACKGROUNDS.length
      + Object.values(DEMON_ATLASES).length
      + Object.values(MINION_ATLASES).length
      + Object.values(MINION_VFX_ATLASES).length
      + Object.values(BOSS_ATLASES).length
      + Object.values(SAMURAI_BOSS_ATLASES).length
      + Object.values(ASURA_BOSS_ATLASES).length
      + Object.values(DRAGON_ONI_BOSS_ATLASES).length
      + Object.values(DEMON_GOD_BOSS_ATLASES).length
      + Object.values(KITSUNE_BOSS_ATLASES).length
      + Object.values(ARACHNID_BOSS_ATLASES).length
      + Object.values(SKILL_ATLASES).length
      + 4 // shared VFX sheets (Grimm's pet sheet, Pebble's pet sheet, Vexa's bolt, Lumi's arrow)
      + 2; // companion pet sheets (Pebble + Grimm)
  }

  /** Report (loaded, total) as each asset settles; used by the loading screen. */
  setProgressHandler(handler: AssetProgressHandler): void {
    this.progressHandler = handler;
    handler(this.loadedCount, this.totalCount);
  }

  private settleOne(): void {
    this.loadedCount += 1;
    this.progressHandler?.(this.loadedCount, this.totalCount);
  }

  /** Load available hunter sheets first so menu portraits never wait behind effect art. */
  loadCharacters(): Promise<void> {
    if (!this.characterLoad) {
      this.characterLoad = Promise.all(
        Object.values(ATLASES).map((atlas) => this.loadAtlas(atlas.asset, atlas.file, atlas.width, atlas.height)),
      ).then(() => undefined);
    }
    return this.characterLoad;
  }

  async loadAll(): Promise<void> {
    const characterLoad = this.loadCharacters();
    const jobs: Promise<void>[] = [
      ...Object.values(BACKGROUNDS).map((background) => this.loadOne(background.asset, background.file, background)),
      ...SURVIVAL_BACKGROUNDS.map((background) => this.loadOne(background.asset, background.file, background)),
      ...Object.values(DEMON_ATLASES).map((atlas) => this.loadAtlas(atlas.asset, atlas.file, atlas.width, atlas.height)),
      ...Object.values(MINION_ATLASES).map((atlas) => this.loadAtlas(atlas.asset, atlas.file, atlas.width, atlas.height)),
      ...Object.values(MINION_VFX_ATLASES).map((atlas) => this.loadAtlas(atlas.asset, atlas.file, atlas.width, atlas.height)),
      ...Object.values(BOSS_ATLASES).map((atlas) => this.loadAtlas(atlas.asset, atlas.file, atlas.width, atlas.height)),
      ...Object.values(SAMURAI_BOSS_ATLASES).map((atlas) => this.loadAtlas(atlas.asset, atlas.file, atlas.width, atlas.height)),
      ...Object.values(ASURA_BOSS_ATLASES).map((atlas) => this.loadAtlas(atlas.asset, atlas.file, atlas.width, atlas.height)),
      ...Object.values(DRAGON_ONI_BOSS_ATLASES).map((atlas) => this.loadAtlas(atlas.asset, atlas.file, atlas.width, atlas.height)),
      ...Object.values(DEMON_GOD_BOSS_ATLASES).map((atlas) => this.loadAtlas(atlas.asset, atlas.file, atlas.width, atlas.height)),
      ...Object.values(KITSUNE_BOSS_ATLASES).map((atlas) => this.loadAtlas(atlas.asset, atlas.file, atlas.width, atlas.height)),
      ...Object.values(ARACHNID_BOSS_ATLASES).map((atlas) => this.loadAtlas(atlas.asset, atlas.file, atlas.width, atlas.height)),
      ...Object.values(SKILL_ATLASES).map((atlas) => this.loadAtlas(atlas.asset, atlas.file, atlas.width, atlas.height)),
      ...Object.values(PET_CONFIGS).map((cfg) => this.loadAtlas(cfg.atlas.asset, cfg.atlas.path, 2048, 2048)),
      this.loadAtlas(GRIMM_VFX_ATLAS.asset, GRIMM_VFX_ATLAS.file, GRIMM_VFX_ATLAS.width, GRIMM_VFX_ATLAS.height),
      this.loadAtlas(VEXA_BOLT_ATLAS.asset, VEXA_BOLT_ATLAS.file, VEXA_BOLT_ATLAS.width, VEXA_BOLT_ATLAS.height),
      this.loadAtlas(PEBBLE_VFX_ATLAS.asset, PEBBLE_VFX_ATLAS.file, PEBBLE_VFX_ATLAS.width, PEBBLE_VFX_ATLAS.height),
      this.loadAtlas(LUMI_ARROW_VFX_ATLAS.asset, LUMI_ARROW_VFX_ATLAS.file, LUMI_ARROW_VFX_ATLAS.width, LUMI_ARROW_VFX_ATLAS.height),
    ];
    await Promise.all([characterLoad, ...jobs]);
  }

  get(key: string): HTMLImageElement | undefined {
    return this.loaded.get(key);
  }

  /**
   * Wait until already-loaded images are decoded (ready to paint at full
   * quality), reporting weighted completion 0–100. Missing or broken images
   * settle immediately — readiness must never hard-block play. Decoded at
   * boot by loadAll(); this is for stage-transition smoothness/prefetch.
   */
  async ensureDecoded(
    entries: Array<{ key: string; weight: number }>,
    onProgress?: (progress: number) => void,
  ): Promise<void> {
    const total = entries.reduce((sum, entry) => sum + Math.max(0, entry.weight), 0);
    if (total <= 0) {
      onProgress?.(100);
      return;
    }
    let done = 0;
    await Promise.all(entries.map(async (entry) => {
      const image = this.loaded.get(entry.key);
      if (image) {
        try {
          if (!image.complete) {
            await new Promise<void>((resolve) => {
              image.onload = () => resolve();
              image.onerror = () => resolve();
            });
          } else if (image.decode) {
            await image.decode();
          }
        } catch {
          // Decode failures settle like load errors: never block the player.
        }
      }
      done += Math.max(0, entry.weight);
      onProgress?.(Math.min(100, (done / total) * 100));
    }));
    onProgress?.(100);
  }

  private async loadAtlas(key: string, file: string, width: number, height: number): Promise<void> {
    await this.loadOne(key, file, { width, height });
  }

  private loadOne(key: string, file: string, expected?: ImageDimensions): Promise<void> {
    return new Promise((resolve) => {
      const image = new Image();
      image.onload = () => {
        if (expected) {
          const issues = validateAtlas({ width: image.naturalWidth, height: image.naturalHeight }, expected);
          if (issues.length) this.errors.push(`${key}: ${issues.join(', ')}`);
        }
        this.loaded.set(key, image);
        this.settleOne();
        resolve();
      };
      image.onerror = () => {
        this.errors.push(`${key}: could not load ${file}`);
        this.settleOne();
        resolve();
      };
      image.src = assetUrl(file);
    });
  }
}
