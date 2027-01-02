import {
  ASURA_BOSS_ATLASES,
  GRIMM_VFX_ATLAS,
  LUMI_ARROW_VFX_ATLAS,
  HANA_BOLT_VFX_ATLAS,
  JORUX_VFX_ATLAS,
  JORUX_ULT_ATLAS,
  JORUX_SKILLS_ATLAS,
  PEBBLE_VFX_ATLAS,
  REN_IGNITE_MARK_ATLAS,
  YUKI_FROSTBITE_MARK_ATLAS,
  PET_PROJECTILES_ATLAS,
  STAGE_PET_PROJECTILES_ATLAS,
  VEXA_BOLT_ATLAS,
  DEMON_GOD_BOSS_ATLASES,
  DRAGON_ONI_BOSS_ATLASES,
  KITSUNE_BOSS_ATLASES,
  ARACHNID_BOSS_ATLASES,
  KUROKAGE_BOSS_ATLASES,
  KUROKAGE_PROJECTILE_ATLASES,
  ATLASES,
  HUNTER_BACKDROPS,
  BACKGROUNDS,
  LANTERN_SHRINE_BACKGROUND,
  SURVIVAL_BACKGROUNDS,
  BOSS_ATLASES,
  BOSS_DEATH_SPRITES,
  BOSS_MINION_ROSTER,
  DEMON_ATLASES,
  ENEMIES,
  MINION_ATLASES,
  MINION_PROJECTILE_ATLASES,
  MINION_VFX_ATLASES,
  SAMURAI_BOSS_ATLASES,
  SKILL_ATLASES,
  STATE_ATLASES,
  STORY_CHAPTERS,
  backdropForStage,
  demonPoolForStage,
  stageContentFor,
} from './config';
import { PET_CONFIGS } from './pets';
import type { BossId, CharacterId } from './types';

/** Cache-busting query tokens for art replaced in place at an existing filename. */
const ASSET_CACHE_BUST: Readonly<Record<string, string>> = {
  // Re-encoded in place (lossless VP8L → lossy VP8, 0.7 MB → 0.3 MB) by
  // `npm run optimize:assets`; without a token the URL is unchanged and
  // browsers keep serving the old bytes.
  'coin-drop-atlas.webp': 'vp8lossy1',
  'boss-2-asura-atlas.webp': 'remodel1',
  'jorux_spritesheet.webp': 'sheet12v7',
  'jorux_spritesheet-mobile.webp': 'sheet12v7',
  'jorux-states.webp': 'sheet12v7',
  'jorux-states-mobile.webp': 'sheet12v7',
  'jorux_skills.webp': 'skillpose3',
  'jorux_skills-mobile.webp': 'skillpose3',
  'jorux_vfx.webp': 'dragvfx2',
  'jorux_vfx-mobile.webp': 'dragvfx2',
  'jorux_ult.webp': 'ultseq2',
  'jorux_ult-mobile.webp': 'ultseq2',
  'sfx/ui/level-up.mp3': 'lvl2',
  'world-map.webp': 'continent2',
  'boss-3-dragon-oni-atlas-v2.webp': 'remodel1',
  'boss-3-dragon-oni-death.webp': 'kneel1',
  'boss-4-demon-god-atlas.webp': 'remodel1',
  'boss-6-arachnid-atlas.webp': 'remodel1',
  'hana-basic-petal-bolt.webp': 'alpha1',
  'hana-skill1-blossom-snare.webp': 'alpha1',
  'hana-skill2-starfall-ribbon.webp': 'alpha1',
  'hana-skill3-dreamstep-bloom.webp': 'alpha1',
  'hana-skill4-thousand-petal-eclipse.webp': 'alpha1',
  'skills/hana-basic.webp': 'icon1',
  'skills/hana-skill1.webp': 'icon1',
  'skills/hana-skill2.webp': 'icon1',
  'skills/hana-skill3.webp': 'icon1',
  'skills/hana-ult.webp': 'icon1',
  // Gwyn's S1 / S3 / Ult icons were redrawn in place to match the painterly
  // basic + S2 set (they shipped as flat vector glyphs): without a token the
  // URL never changes and browsers keep serving the old glyphs.
  'skills/gwyn-skill1.webp': 'gwynicon1',
  'skills/gwyn-skill3.webp': 'gwynicon1',
  'skills/gwyn-ult.webp': 'gwynicon1',
  // Pet atlases replaced in place (authored sheets + Lanczos q80 mobile re-encode):
  // without tokens, phones keep serving stale white-bg Frost Wisp & old thumbnails.
  'yuki-frost-wisp-pet-atlas.webp': 'wisp2',
  'yuki-frost-wisp-pet-atlas-mobile.webp': 'wisp2',
  'ren-ember-pup-pet-atlas.webp': 'petv2',
  'ren-ember-pup-pet-atlas-mobile.webp': 'petv2',
  'zeko-spark-kit-pet-atlas.webp': 'petv2',
  'zeko-spark-kit-pet-atlas-mobile.webp': 'petv2',
  'lumi-lotus-moth-pet-atlas.webp': 'petv2',
  'lumi-lotus-moth-pet-atlas-mobile.webp': 'petv2',
  'hana-petal-crane-pet-atlas.webp': 'petv2',
  'hana-petal-crane-pet-atlas-mobile.webp': 'petv2',
  'jorux-ruby-owl-pet-atlas.webp': 'petv2',
  'jorux-ruby-owl-pet-atlas-mobile.webp': 'petv2',
  'theo-pebble-pet-atlas-v2.webp': 'petv2',
  'theo-pebble-pet-atlas-v2-mobile.webp': 'petv2',
  'vexa-grimm-pet-atlas.webp': 'petv2',
  'vexa-grimm-pet-atlas-mobile.webp': 'petv2',
  'skills/jorux-basic.webp': 'joruxicon3',
  'skills/jorux-skill1.webp': 'joruxicon3',
  'skills/jorux-skill2.webp': 'joruxicon3',
  'skills/jorux-skill3.webp': 'joruxicon3',
  'skills/jorux-ult.webp': 'joruxicon3',
  // Yuki's icon set was redrawn in place (same filenames): without a token
  // the URL never changes and browsers keep serving the old icons.
  'skills/yuki-basic.webp': 'yukiicon2',
  'skills/yuki-skill1.webp': 'yukiicon2',
  'skills/yuki-skill2.webp': 'yukiicon2',
  'skills/yuki-skill3.webp': 'yukiicon2',
  'skills/yuki-ult.webp': 'yukiicon2',
  // Replaced in place: the old plate was opaque, so a cached copy would keep
  // drawing a black badge over the Chapter VII card.
  'ui/crest-abyss.webp': 'alpha1',
  // Yuki voice takes re-recorded in place (same filenames): without a token
  // the URL never changes, so browser/element caches keep serving the old
  // voice (this is why the Nova line sounded unchanged after the Asian
  // voice pass). Bump the token whenever a take is replaced.
  'voice/yuki/battle-start-1.mp3': 'asian1',
  'voice/yuki/crescent-1.mp3': 'asian1',
  'voice/yuki/crescent-2.mp3': 'asian1',
  'voice/yuki/death-1.mp3': 'asian1',
  'voice/yuki/death-2.mp3': 'asian1',
  'voice/yuki/hurt-1.mp3': 'cut2',
  'voice/yuki/hurt-2.mp3': 'cut2',
  'voice/yuki/hurt-3.mp3': 'cut1',
  'voice/yuki/lowhp-1.mp3': 'asian1',
  'voice/yuki/lowhp-2.mp3': 'asian1',
  'voice/yuki/nova-1.mp3': 'asian1',
  'voice/yuki/select-1.mp3': 'asian1',
  'voice/yuki/select-2.mp3': 'asian1',
  'voice/yuki/spire-1.mp3': 'asian1',
  'voice/yuki/spire-2.mp3': 'asian1',
  'voice/yuki/tempest-1.mp3': 'asian1',
  'voice/yuki/tempest-2.mp3': 'asian1',
  'voice/yuki/victory-1.mp3': 'asian1',
  'voice/yuki/victory-2.mp3': 'asian1',
  'voice/announcer/defeat-1.mp3': 'ann2',
  'voice/announcer/defeat-2.mp3': 'ann2',
  'voice/announcer/fight-1.mp3': 'ann2',
  'voice/announcer/fight-2.mp3': 'ann2',
  'voice/announcer/victory-1.mp3': 'ann2',
  'voice/announcer/victory-2.mp3': 'ann2',
  'voice/ren/battle-start-1.mp3': 'ren2',
  'voice/ren/blazing-lunge-1.mp3': 'ren2',
  'voice/ren/blazing-lunge-2.mp3': 'ren2',
  'voice/ren/death-1.mp3': 'ren2',
  'voice/ren/death-2.mp3': 'ren2',
  'voice/ren/dragons-breath-1.mp3': 'ren2',
  'voice/ren/dragons-breath-2.mp3': 'ren2',
  'voice/ren/flame-wheel-1.mp3': 'ren2',
  'voice/ren/flame-wheel-2.mp3': 'ren2',
  'voice/ren/idle-1.mp3': 'ren2',
  'voice/ren/idle-2.mp3': 'ren2',
  'voice/ren/hurt-1.mp3': 'ren2',
  'voice/ren/hurt-2.mp3': 'ren2',
  'voice/ren/hurt-3.mp3': 'ren2',
  'voice/ren/lowhp-1.mp3': 'ren2',
  'voice/ren/lowhp-2.mp3': 'ren2',
  'voice/ren/select-1.mp3': 'ren2',
  'voice/ren/select-2.mp3': 'ren2',
  'voice/ren/solar-inferno-1.mp3': 'ren2',
  'voice/ren/victory-1.mp3': 'ren2',
  'voice/ren/victory-2.mp3': 'ren2',
  'voice/zeko/battle-start-1.mp3': 'zeko2',
  'voice/zeko/crackling-barrage-1.mp3': 'zeko2',
  'voice/zeko/crackling-barrage-2.mp3': 'zeko2',
  'voice/zeko/death-1.mp3': 'zeko2',
  'voice/zeko/death-2.mp3': 'zeko2',
  'voice/zeko/hurt-1.mp3': 'zeko2',
  'voice/zeko/hurt-2.mp3': 'zeko2',
  'voice/zeko/hurt-3.mp3': 'zeko2',
  'voice/zeko/idle-1.mp3': 'zeko2',
  'voice/zeko/idle-2.mp3': 'zeko2',
  'voice/zeko/lowhp-1.mp3': 'zeko2',
  'voice/zeko/lowhp-2.mp3': 'zeko2',
  'voice/zeko/select-1.mp3': 'zeko3',
  'voice/zeko/select-2.mp3': 'zeko2',
  'voice/zeko/stormbell-spin-1.mp3': 'zeko2',
  'voice/zeko/stormbell-spin-2.mp3': 'zeko2',
  'voice/zeko/tempest-fang-overdrive-1.mp3': 'zeko2',
  'voice/zeko/victory-1.mp3': 'zeko2',
  'voice/zeko/victory-2.mp3': 'zeko2',
  'voice/zeko/volt-dash-1.mp3': 'zeko2',
  'voice/zeko/volt-dash-2.mp3': 'zeko2',
  'voice/lumi/battle-start-1.mp3': 'lumi1',
  'voice/lumi/celestial-soul-weaver-1.mp3': 'lumi1',
  'voice/lumi/death-1.mp3': 'lumi1',
  'voice/lumi/death-2.mp3': 'lumi1',
  'voice/lumi/faerie-ward-1.mp3': 'lumi1',
  'voice/lumi/faerie-ward-2.mp3': 'lumi1',
  'voice/lumi/hurt-1.mp3': 'lumi1',
  'voice/lumi/hurt-2.mp3': 'lumi1',
  'voice/lumi/hurt-3.mp3': 'lumi1',
  'voice/lumi/idle-1.mp3': 'lumi1',
  'voice/lumi/idle-2.mp3': 'lumi1',
  'voice/lumi/lowhp-1.mp3': 'lumi1',
  'voice/lumi/lowhp-2.mp3': 'lumi1',
  'voice/lumi/select-1.mp3': 'lumi1',
  'voice/lumi/select-2.mp3': 'lumi1',
  'voice/lumi/spirit-bloom-barrage-1.mp3': 'lumi1',
  'voice/lumi/spirit-bloom-barrage-2.mp3': 'lumi1',
  'voice/lumi/spirit-lattice-1.mp3': 'lumi1',
  'voice/lumi/spirit-lattice-2.mp3': 'lumi1',
  'voice/lumi/victory-1.mp3': 'lumi1',
  'voice/lumi/victory-2.mp3': 'lumi1',
  'voice/theo/battle-start-1.mp3': 'theo1',
  'voice/theo/colossal-golem-awakening-1.mp3': 'theo1',
  'voice/theo/death-1.mp3': 'theo1',
  'voice/theo/death-2.mp3': 'theo1',
  'voice/theo/earth-spirit-aegis-1.mp3': 'theo1',
  'voice/theo/earth-spirit-aegis-2.mp3': 'theo1',
  'voice/theo/hurt-1.mp3': 'theo1',
  'voice/theo/hurt-2.mp3': 'theo1',
  'voice/theo/hurt-3.mp3': 'theo1',
  'voice/theo/idle-1.mp3': 'theo1',
  'voice/theo/idle-2.mp3': 'theo1',
  'voice/theo/lowhp-1.mp3': 'theo1',
  'voice/theo/lowhp-2.mp3': 'theo1',
  'voice/theo/select-1.mp3': 'theo1',
  'voice/theo/select-2.mp3': 'theo1',
  'voice/theo/seismic-counter-1.mp3': 'theo1',
  'voice/theo/seismic-counter-2.mp3': 'theo1',
  'voice/theo/spirit-fist-barrage-1.mp3': 'theo1',
  'voice/theo/spirit-fist-barrage-2.mp3': 'theo1',
  'voice/theo/victory-1.mp3': 'theo1',
  'voice/theo/victory-2.mp3': 'theo1',
  'voice/vexa/battle-start-1.mp3': 'vexa1',
  'voice/vexa/crescent-sweep-1.mp3': 'vexa1',
  'voice/vexa/crescent-sweep-2.mp3': 'vexa1',
  'voice/vexa/death-1.mp3': 'vexa1',
  'voice/vexa/death-2.mp3': 'vexa1',
  'voice/vexa/hall-of-mirrors-1.mp3': 'vexa1',
  'voice/vexa/hall-of-mirrors-2.mp3': 'vexa1',
  'voice/vexa/hurt-1.mp3': 'vexa1',
  'voice/vexa/hurt-2.mp3': 'vexa1',
  'voice/vexa/hurt-3.mp3': 'vexa1',
  'voice/vexa/idle-1.mp3': 'vexa1',
  'voice/vexa/idle-2.mp3': 'vexa1',
  'voice/vexa/lowhp-1.mp3': 'vexa1',
  'voice/vexa/lowhp-2.mp3': 'vexa1',
  'voice/vexa/phantom-eclipse-1.mp3': 'vexa1',
  'voice/vexa/select-1.mp3': 'vexa1',
  'voice/vexa/select-2.mp3': 'vexa1',
  'voice/vexa/shadow-blink-1.mp3': 'vexa1',
  'voice/vexa/shadow-blink-2.mp3': 'vexa1',
  'voice/vexa/victory-1.mp3': 'vexa1',
  'voice/vexa/victory-2.mp3': 'vexa1',
  'voice/hana/battle-start-1.mp3': 'hana2',
  'voice/hana/blossom-snare-1.mp3': 'hana2',
  'voice/hana/blossom-snare-2.mp3': 'hana2',
  'voice/hana/death-1.mp3': 'hana2',
  'voice/hana/death-2.mp3': 'hana2',
  'voice/hana/dreamstep-bloom-1.mp3': 'hana2',
  'voice/hana/dreamstep-bloom-2.mp3': 'hana3',
  'voice/hana/hurt-1.mp3': 'hana2',
  'voice/hana/hurt-2.mp3': 'hana2',
  'voice/hana/hurt-3.mp3': 'hana2',
  'voice/hana/idle-1.mp3': 'hana2',
  'voice/hana/idle-2.mp3': 'hana2',
  'voice/hana/lowhp-1.mp3': 'hana2',
  'voice/hana/lowhp-2.mp3': 'hana2',
  'voice/hana/select-1.mp3': 'hana2',
  'voice/hana/select-2.mp3': 'hana2',
  'voice/hana/starfall-ribbon-1.mp3': 'hana2',
  'voice/hana/starfall-ribbon-2.mp3': 'hana2',
  'voice/hana/thousand-petal-eclipse-1.mp3': 'hana2',
  'voice/hana/victory-1.mp3': 'hana2',
  'voice/hana/victory-2.mp3': 'hana2',
  // Stage-pet atlases repainted in the portraits' painterly style (softer
  // outlines, detailed fur) replacing the first-pass sticker-style sheets.
  'stage-1-mochi-pet-atlas.webp': 'painterly2',
  'stage-1-mochi-pet-atlas-mobile.webp': 'painterly2',
  'stage-2-kurobo-pet-atlas.webp': 'painterly2',
  'stage-2-kurobo-pet-atlas-mobile.webp': 'painterly2',
  'stage-6-silkie-pet-atlas.webp': 'painterly2',
  'stage-6-silkie-pet-atlas-mobile.webp': 'painterly2',
  'stage-7-chibi-kage-pet-atlas.webp': 'painterly2',
  'stage-7-chibi-kage-pet-atlas-mobile.webp': 'painterly2',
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

/**
 * A decoded image the renderer can blit. Desktop loads stay
 * `HTMLImageElement`; mobile/low-memory loads decode off the main thread
 * into an `ImageBitmap` (see `loadViaImageBitmap`), which is a valid
 * `CanvasImageSource` for every `drawImage` call but has no
 * `naturalWidth`/`complete` — go through the helpers below instead of
 * touching those properties directly.
 */
export type LoadedImage = HTMLImageElement | ImageBitmap;

export function loadedImageWidth(image: LoadedImage): number {
  return 'naturalWidth' in image ? image.naturalWidth : image.width;
}

export function loadedImageHeight(image: LoadedImage): number {
  return 'naturalHeight' in image ? image.naturalHeight : image.height;
}

/** True once the image has real pixels to draw (bitmap: always; element: complete). */
export function isDecodedLoadedImage(image: LoadedImage | undefined): image is LoadedImage {
  if (!image) return false;
  if ('complete' in image && !image.complete) return false;
  return loadedImageWidth(image) > 0 && loadedImageHeight(image) > 0;
}

/** Whether this runtime can decode WebPs off the main thread via fetch + createImageBitmap. */
export function supportsImageBitmapDecode(): boolean {
  return typeof createImageBitmap === 'function' && typeof fetch === 'function';
}

export type AssetProgressHandler = (loaded: number, total: number) => void;

/** Per-file activity while assets load/decode — fires for cache hits too, so
 *  loading screens can list every file being read even when it's instant. */
export type AssetFileStatus = 'loading' | 'done';
export type AssetFileHandler = (key: string, file: string, status: AssetFileStatus) => void;

/**
 * Boot files have one more outcome than in-run files: `failed`. A stage's art
 * that misses its retries still has to let the fight start, so `ensureDecoded`
 * treats it as settled. A boot file is different — Home is about to claim the
 * game is ready, so a file that never arrived has to be visible as a failure
 * (and retryable) instead of quietly counting as done.
 */
export type AssetBootFileStatus = 'loading' | 'done' | 'failed';
export type AssetBootFileHandler = (key: string, file: string, status: AssetBootFileStatus) => void;

/** Background-download progress for the UI pill (preload waves + disk warms). */
export interface DownloadProgress {
  /** True while a background preload / disk-warm job is running. */
  active: boolean;
  /** Background files settled (loaded or warmed) this session. */
  done: number;
  /** Background files queued this session. */
  total: number;
  /**
   * True once the FIRST preload wave has settled. Home used to wait for every
   * wave (~110 MB on desktop) before it would lift, which reads as a stuck
   * loading bar. The gate only needs the boot tier plus the first wave; the rest
   * keeps streaming behind the menu, tracked by the download pill.
   */
  firstWaveDone: boolean;
}

interface AssetManifestEntry {
  key: string;
  file: string;
  expected: ImageDimensions;
}

const HERO_VFX_KEYS: Readonly<Record<CharacterId, readonly string[]>> = {
  yuki: ['yukiProjectiles', 'yukiGlacialNova', 'yukiFrostbiteMark', 'frostWispPet'],
  ren: ['renBlazingLunge', 'renFlameWheel', 'renDragonsBreath', 'renSolarInferno', 'renIgniteMark', 'emberPupPet'],
  zeko: ['zekoVoltDash', 'zekoStormbellSpin', 'zekoCracklingBarrage', 'zekoTempestFangOverdrive', 'sparkKitPet'],
  lumi: ['lumiSpiritArrow', 'lumiSpiritBloomBarrage', 'lumiSpiritLattice', 'lumiFaerieWard', 'lumiCelestialSoulWeaver', 'lumiPassive', 'lotusMothPet'],
  theo: ['pebblePet', 'pebbleVfx', 'theoBarrage', 'theoCounter', 'theoAegis', 'theoGolem'],
  vexa: ['grimmPet', 'grimmVfx', 'vexaBolt', 'vexaBlink', 'vexaSweep', 'vexaMirrors', 'vexaEclipse', 'vexaPassive'],
  hana: ['hanaPetalBolt', 'hanaBlossomSnare', 'hanaStarfallRibbon', 'hanaDreamstepBloom', 'hanaThousandPetalEclipse', 'petalCranePet', 'hanaPassive'],
  jorux: ['joruxVfx', 'joruxUlt', 'joruxSkills', 'rubyOwlPet'],
  asta: ['astaSkills', 'astaProjectiles', 'astaUltCast', 'astaSanctuaryVfx', 'astaPassive'],
  gwyn: ['gwynSkills', 'gwynProjectiles', 'gwynPassive', 'gwynUltCast', 'gwynUltVfx'],
};

const BOSS_ORDER: readonly Exclude<BossId, 'overlord'>[] = ['samurai', 'inferno', 'dragononi', 'demongod', 'kitsune', 'arachnid', 'kurokage'];

function bossSkillAtlases(bossId: Exclude<BossId, 'overlord'>) {
  switch (bossId) {
    case 'samurai': return Object.values(SAMURAI_BOSS_ATLASES);
    case 'inferno': return Object.values(ASURA_BOSS_ATLASES);
    case 'dragononi': return Object.values(DRAGON_ONI_BOSS_ATLASES);
    case 'demongod': return Object.values(DEMON_GOD_BOSS_ATLASES);
    case 'kitsune': return Object.values(KITSUNE_BOSS_ATLASES);
    case 'arachnid': return Object.values(ARACHNID_BOSS_ATLASES);
    case 'kurokage': return [...Object.values(KUROKAGE_BOSS_ATLASES), ...Object.values(KUROKAGE_PROJECTILE_ATLASES)];
  }
}

/**
 * Two-tier asset loader:
 *  - Tier 1 (Boot / Blocking): 6 hunter spritesheets (~13 MB) so the Title screen
 *    and Hero Select portraits become interactive ~14× faster than loading all ~192 MB.
 *  - Tier 2 (Background Priority Waves): skill VFX → pets → Stage 1 arena/boss/minions
 *    → Stages 2–6 sequentially in the background while the player browses or fights.
 *  - On-demand safety: `ensureDecoded()` triggers `ensureLoaded()` automatically if
 *    a player reaches any asset before its background wave completes.
 */
/**
 * Detects touch-first / constrained-RAM devices (such as Android tablets)
 * where preloading all ~197 MB of compressed WebPs (1+ GB decoded RGBA) would
 * exceed browser tab memory limits and cause crashes or reloads.
 *
 * Desktop-class machines are exempt: a fine primary pointer (including
 * touchscreen Windows laptops — maxTouchPoints > 0 but pointer:fine) is
 * never "low memory" merely for reporting touch, <=4 hardwareConcurrency,
 * or a <=4GB deviceMemory bucket (Chrome caps that API at 8 and buckets
 * plenty of capable desktops at 4). Misclassifying those dropped cached
 * atlases between stages and caused mid-game reload hitches. Coarse-first
 * devices keep the historical touch/lowMem/lowCpu rule.
 */
export function isLowMemoryDevice(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & { deviceMemory?: number };
  const coarsePointer =
    typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  const finePointer =
    typeof window.matchMedia === 'function' && window.matchMedia('(pointer: fine)').matches;
  if (finePointer && !coarsePointer) return false;
  const isTouch = navigator.maxTouchPoints > 0 || coarsePointer;
  const lowMem = typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 4;
  const lowCpu = typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 4;
  return isTouch || lowMem || lowCpu;
}

/** Phone-class device: coarse pointer + touch + small short side (CSS px).
 *  Tablets/convertibles keep the full-resolution art. */
/**
 * A connection the player is paying for by the megabyte, or one where 110 MB of
 * art would take minutes. Light preload keeps the boot tier and stage 1 and
 * refuses to pull the rest of the game down in the background.
 */
export function prefersLightPreload(): boolean {
  if (typeof navigator === 'undefined') return false;
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (!connection) return false;
  if (connection.saveData) return true;
  return connection.effectiveType === 'slow-2g'
    || connection.effectiveType === '2g'
    || connection.effectiveType === '3g';
}

export function isPhoneDevice(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined' || typeof screen === 'undefined') return false;
  const coarse = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  const touch = navigator.maxTouchPoints > 0;
  const minSide = Math.min(screen.width, screen.height);
  return coarse && touch && minSide > 0 && minSide < 500;
}

/**
 * Tablet-class touch device (coarse + touch + short side ≥ 500). Tablets keep
 * full-resolution sprite atlases (they are drawn large) but — unlike before —
 * now also use the 2/3-size mobile backdrops: a 2688×1512 backdrop decoded at
 * full size is ~16 MB of RGBA per stage, and tablets were the devices most
 * likely to be killed by the tab memory ceiling while holding several stages.
 * The backdrop renders under a dark shade, so the downscale is invisible.
 */
export function isTabletDevice(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined' || typeof screen === 'undefined') return false;
  const coarse = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  const touch = navigator.maxTouchPoints > 0;
  const minSide = Math.min(screen.width, screen.height);
  return coarse && touch && minSide >= 500;
}

/** `boss-1-shrine-backdrop.webp` → `boss-1-shrine-backdrop-mobile.webp` */
export function mobileVariantFile(file: string): string {
  return file.endsWith('.webp') ? `${file.slice(0, -'.webp'.length)}-mobile.webp` : file;
}

/** Asset groups `releaseCategory` can drop independently; 'battle' is every battle-only group. */
export type BattleAssetCategory = 'enemies' | 'bosses' | 'vfx' | 'backdrops' | 'battle';

const IMAGE_LOAD_TIMEOUT_MS = 12_000;
const IMAGE_DECODE_TIMEOUT_MS = 5_000;

export class AssetLibrary {
  private readonly loaded = new Map<string, LoadedImage>();
  /** Per-key load generation, bumped on every drop so a load that was in
   *  flight when its bitmap was evicted cannot resurrect it afterwards. */
  private readonly generations = new Map<string, number>();
  private readonly inflight = new Map<string, Promise<void>>();
  private readonly manifest = new Map<string, AssetManifestEntry>();
  private readonly bootKeys: string[] = [];
  private readonly bootDownloadKeys: string[] = [];
  private readonly stageAssetKeys = new Map<number, string[]>();
  private readonly backgroundWaves: string[][] = [];
  private readonly lowMemory: boolean;
  private readonly warmed = new Set<string>();
  private readonly downloadListeners = new Set<(progress: DownloadProgress) => void>();
  private bgJobs = 0;
  private firstWaveDone = false;
  /**
   * Foreground requests (the boot tier and a stage card's decode) outrank the
   * background waves. Without this, opening a chapter on a cold cache means its
   * eight-odd files race 135 background ones for the same pipe, hit the 12s
   * timeout, and the fight starts with fallback slabs — which is exactly what a
   * first load looks like when Home lifts early.
   */
  private foregroundJobs = 0;
  private bgTotal = 0;
  private bgDone = 0;

  private bootPromise: Promise<void> | undefined;
  private backgroundPromise: Promise<void> | undefined;
  private progressHandler: AssetProgressHandler | undefined;
  private bootFileHandler: AssetBootFileHandler | undefined;
  /** Boot keys that exhausted their retries; `retryBootFailures` works on this. */
  private readonly bootFailures: string[] = [];
  private bootLoadedCount = 0;
  readonly errors: string[] = [];

  constructor() {
    this.lowMemory = isLowMemoryDevice();
    const register = (key: string, file: string, width: number, height: number): string => {
      if (!this.manifest.has(key)) {
        this.manifest.set(key, { key, file, expected: { width, height } });
      }
      return key;
    };
    // Phone backdrop variants: 2/3-size lossy WebPs (same art, ~1/16 the file
    // size, ~half the decoded RAM). Backdrops render full-screen under a dark
    // shade, so the downscale is invisible on phones; sprite atlases keep
    // full resolution (their cells already sit near display size at 2x).
    // Tablets now share the backdrop variant (see isTabletDevice): the shade
    // hides it there too, and it halves per-stage decoded RAM.
    const phoneDevice = isPhoneDevice();
    const useMobileBackdrops = phoneDevice || isTabletDevice();
    const registerBackdrop = (key: string, file: string, width: number, height: number): string =>
      useMobileBackdrops
        ? register(key, mobileVariantFile(file), Math.round((width * 2) / 3), Math.round((height * 2) / 3))
        : register(key, file, width, height);

    // Sprite atlases: on phones, use a 1/2-scale 1024x1024 -mobile.webp variant
    // (same art, ~1/4 the file size, ~1/4 the decoded RGBA). The renderer's
    // cellOf() derives cell size from naturalWidth, so 1024 variants render
    // identically to 2048 originals. Desktop keeps the full 2048 file.
    const registerAtlas = (key: string, file: string, width: number, height: number): string =>
      phoneDevice
        ? register(key, mobileVariantFile(file), Math.round(width / 2), Math.round(height / 2))
        : register(key, file, width, height);

    // Tier 1 (Immediate / blocking): 6 hunter spritesheets.
    // On desktop, also include Stage 1's boss arena/atlas/death so Chapter 1 opens instantly.
    // On Android/mobile/low-RAM devices, keep boot lean (~13 MB) so Home unlocks fast.
    for (const atlas of Object.values(ATLASES)) {
      this.bootKeys.push(registerAtlas(atlas.asset, atlas.file, atlas.width, atlas.height));
      // Full-resolution twin for the Hero Sprite Quality 'crisp' dial: on
      // phones the boot key above is the half-res mobile variant, so also
      // register the 2048 original under `<asset>-full` (NOT a boot key —
      // only the active hero's twin is ever requested, by the renderer).
      if (phoneDevice) register(`${atlas.asset}-full`, atlas.file, atlas.width, atlas.height);
    }
    // Register Sakura Mon 4x4 coin-drop atlas (automatically picks 512x512 mobile variant on phones).
    this.bootKeys.push(registerAtlas('coinDrop', 'coin-drop-atlas.webp', 1024, 1024));
    // Register 4x4 animated winged LEVEL UP! crest atlas (512x512 mobile variant on phones).
    this.bootKeys.push(registerAtlas('levelUp', 'level-up-atlas.webp', 1024, 1024));
    // Register Yuki's new 4x4 character skill-pose sheet (R1 Crescent, R2 Spire, R3 Blizzard, R4 Ult orb).
    this.bootKeys.push(registerAtlas('yukiSkillPoses', 'yuki-skill-poses-atlas.webp', 2048, 2048));
    // Register Asta's 4x4 action sheet (R1 Idle, R2 Run, R3 Jump & Air, R4 Vital Bolt basic attack).
    registerAtlas('astaAction', 'asta-action-atlas.webp', 2048, 2048);
    // Register Asta's 4x4 states sheet (R1 Celebrate, R2 Knock Back, R3 Low HP, R4 Death).
    registerAtlas('astaStates', 'asta-states-atlas.webp', 2048, 2048);
    // Register Asta's 4x4 skills cast sheet (R1 Herb Tonic Toss, R2 Vine Ward, R3 Clover Breeze, R4 Sanctuary Ult).
    registerAtlas('astaSkills', 'asta-skills-atlas.webp', 2048, 2048);
    // Register Asta's 4x4 projectile & VFX sheet.
    registerAtlas('astaProjectiles', 'asta-projectile-atlas.webp', 2048, 2048);
    // Register Asta's dedicated 16-frame hero Ultimate cast sheet (Sanctuary of the First Bloom).
    registerAtlas('astaUltCast', 'asta-ult-cast-atlas.webp', 2048, 2048);
    // Register Asta's dedicated 16-frame Ultimate VFX-only sheet synced 1:1 with astaUltCast.
    registerAtlas('astaSanctuaryVfx', 'asta-sanctuary-vfx-atlas.webp', 2048, 2048);
    registerAtlas('astaPassive', 'asta-passive-atlas.webp', 2048, 2048);
    registerAtlas('lumiPassive', 'lumi-passive-atlas.webp', 2048, 2048);
    registerAtlas('vexaPassive', 'vexa-passive-atlas.webp', 2048, 2048);
    registerAtlas('gwynAction', 'gwyn-action-atlas.webp', 2048, 2048);
    registerAtlas('gwynStates', 'gwyn-states-atlas.webp', 2048, 2048);
    registerAtlas('gwynSkills', 'gwyn-skills-atlas.webp', 2048, 2048);
    registerAtlas('gwynProjectiles', 'gwyn-projectile-atlas.webp', 2048, 2048);
    registerAtlas('gwynPassive', 'gwyn-passive-atlas.webp', 2048, 2048);
    registerAtlas('gwynUltCast', 'gwyn-ult-cast-atlas.webp', 2048, 2048);
    registerAtlas('gwynUltVfx', 'gwyn-ult-vfx-atlas.webp', 2048, 2048);
    registerAtlas('hanaPassive', 'hana-passive-atlas.webp', 2048, 2048);
    if (!this.lowMemory) {
      const stage1BgDef = BACKGROUNDS[stageContentFor(1).backdrop];
      if (stage1BgDef) {
        this.bootKeys.push(registerBackdrop(stage1BgDef.asset, stage1BgDef.file, stage1BgDef.width, stage1BgDef.height));
      }
      const stage1Boss = BOSS_ATLASES.samurai;
      if (stage1Boss) {
        this.bootKeys.push(registerAtlas(stage1Boss.asset, stage1Boss.file, stage1Boss.width, stage1Boss.height));
      }
      const stage1Death = BOSS_DEATH_SPRITES.samurai;
      if (stage1Death) {
        this.bootKeys.push(registerAtlas(stage1Death.asset, stage1Death.file, stage1Death.width, stage1Death.height));
      }
    }

    // Tier 2 — Wave A: Hero skill VFX + projectiles + companion pets & pet VFX
    const waveHeroVfx: string[] = [];
    for (const atlas of Object.values(SKILL_ATLASES)) {
      waveHeroVfx.push(registerAtlas(atlas.asset, atlas.file, atlas.width, atlas.height));
    }
    waveHeroVfx.push(
      registerAtlas(VEXA_BOLT_ATLAS.asset, VEXA_BOLT_ATLAS.file, VEXA_BOLT_ATLAS.width, VEXA_BOLT_ATLAS.height),
      registerAtlas(LUMI_ARROW_VFX_ATLAS.asset, LUMI_ARROW_VFX_ATLAS.file, LUMI_ARROW_VFX_ATLAS.width, LUMI_ARROW_VFX_ATLAS.height),
      registerAtlas(HANA_BOLT_VFX_ATLAS.asset, HANA_BOLT_VFX_ATLAS.file, HANA_BOLT_VFX_ATLAS.width, HANA_BOLT_VFX_ATLAS.height),
      registerAtlas(JORUX_VFX_ATLAS.asset, JORUX_VFX_ATLAS.file, JORUX_VFX_ATLAS.width, JORUX_VFX_ATLAS.height),
      registerAtlas(JORUX_ULT_ATLAS.asset, JORUX_ULT_ATLAS.file, JORUX_ULT_ATLAS.width, JORUX_ULT_ATLAS.height),
      registerAtlas(JORUX_SKILLS_ATLAS.asset, JORUX_SKILLS_ATLAS.file, JORUX_SKILLS_ATLAS.width, JORUX_SKILLS_ATLAS.height),
      registerAtlas(GRIMM_VFX_ATLAS.asset, GRIMM_VFX_ATLAS.file, GRIMM_VFX_ATLAS.width, GRIMM_VFX_ATLAS.height),
      registerAtlas(PEBBLE_VFX_ATLAS.asset, PEBBLE_VFX_ATLAS.file, PEBBLE_VFX_ATLAS.width, PEBBLE_VFX_ATLAS.height),
      // Yuki's Frostbite passive mark sheet (Chill 1-4 / Freeze lock / Shatter burst).
      registerAtlas(
        YUKI_FROSTBITE_MARK_ATLAS.asset,
        YUKI_FROSTBITE_MARK_ATLAS.file,
        YUKI_FROSTBITE_MARK_ATLAS.width,
        YUKI_FROSTBITE_MARK_ATLAS.height,
      ),
      // Ren's Ignite passive mark sheet (Ignite 1-3 / Finisher Lock / Inferno Pop).
      registerAtlas(
        REN_IGNITE_MARK_ATLAS.asset,
        REN_IGNITE_MARK_ATLAS.file,
        REN_IGNITE_MARK_ATLAS.width,
        REN_IGNITE_MARK_ATLAS.height,
      ),
      registerAtlas(PET_PROJECTILES_ATLAS.asset, PET_PROJECTILES_ATLAS.file, PET_PROJECTILES_ATLAS.width, PET_PROJECTILES_ATLAS.height),
      registerAtlas(STAGE_PET_PROJECTILES_ATLAS.asset, STAGE_PET_PROJECTILES_ATLAS.file, STAGE_PET_PROJECTILES_ATLAS.width, STAGE_PET_PROJECTILES_ATLAS.height),
    );
    // State sheets are per-hero and heavy: a 2048² atlas decodes to ~16.8MB of
    // RGBA, so seven of them up front would cost ~118MB on the phones the
    // low-memory paths exist for. They are registered (so `get`/`ensureLoaded`
    // work) but kept out of every preload wave — the battle asks for the one
    // hero it actually needs.
    for (const atlas of Object.values(STATE_ATLASES)) {
      if (!atlas) continue;
      registerAtlas(atlas.asset, atlas.file, atlas.width, atlas.height);
      if (phoneDevice) register(`${atlas.asset}-full`, atlas.file, atlas.width, atlas.height);
    }
    const seenPetAssets = new Set<string>();
    for (const cfg of Object.values(PET_CONFIGS)) {
      if (seenPetAssets.has(cfg.atlas.asset)) continue;
      seenPetAssets.add(cfg.atlas.asset);
      const dim = cfg.atlas.grid.cols === 1 ? 1024 : 2048;
      waveHeroVfx.push(registerAtlas(cfg.atlas.asset, cfg.atlas.path, dim, dim));
    }

    // Register all story & survival backdrops up front
    const survivalBgKeys = SURVIVAL_BACKGROUNDS.map((bg) => registerBackdrop(bg.asset, bg.file, bg.width, bg.height));
    const demonKeys = Object.values(DEMON_ATLASES).map((a) => registerAtlas(a.asset, a.file, a.width, a.height));
    // Ensure every declared backdrop (including legacy forest & Lantern Defense) is registered
    for (const bg of Object.values(BACKGROUNDS)) {
      registerBackdrop(bg.asset, bg.file, bg.width, bg.height);
    }
    registerBackdrop(
      LANTERN_SHRINE_BACKGROUND.asset,
      LANTERN_SHRINE_BACKGROUND.file,
      LANTERN_SHRINE_BACKGROUND.width,
      LANTERN_SHRINE_BACKGROUND.height,
    );

    // Register all bosses, boss skills, and clan minions matched to their actual stage backdrop
    const bossWaves: string[][] = BOSS_ORDER.map((bossId, idx) => {
      const wave: string[] = [];
      // Kurokage is the Abyss Mode Stage 7 finale (not a story stage): its
      // arena is the Throne of the Six Seals, with no survival backdrop.
      const storyBgDef = bossId === 'kurokage'
        ? BACKGROUNDS.throneOfSixSeals
        : BACKGROUNDS[stageContentFor(idx + 1).backdrop];
      if (storyBgDef) {
        const bgKey = registerBackdrop(storyBgDef.asset, storyBgDef.file, storyBgDef.width, storyBgDef.height);
        if (!this.bootKeys.includes(bgKey)) wave.push(bgKey);
      }
      const survivalBg = bossId === 'kurokage' ? undefined : survivalBgKeys[idx];
      if (survivalBg) wave.push(survivalBg);

      const bossAtlas = BOSS_ATLASES[bossId];
      if (bossAtlas) {
        const bossKey = registerAtlas(bossAtlas.asset, bossAtlas.file, bossAtlas.width, bossAtlas.height);
        if (!this.bootKeys.includes(bossKey)) wave.push(bossKey);
        // Kurokage's dual sheets: the Awakened Form (phase3) atlas is a
        // separate file — register it alongside the base sheet.
        if (bossAtlas.phase3) {
          wave.push(registerAtlas(bossAtlas.phase3.asset, bossAtlas.phase3.file, bossAtlas.width, bossAtlas.height));
        }
      }
      const deathSprite = BOSS_DEATH_SPRITES[bossId];
      if (deathSprite) {
        const deathKey = registerAtlas(deathSprite.asset, deathSprite.file, deathSprite.width, deathSprite.height);
        if (!this.bootKeys.includes(deathKey)) wave.push(deathKey);
      }
      for (const skillAtlas of bossSkillAtlases(bossId)) {
        wave.push(registerAtlas(skillAtlas.asset, skillAtlas.file, skillAtlas.width, skillAtlas.height));
      }
      const clan = BOSS_MINION_ROSTER[bossId];
      for (const minionId of Object.values(clan)) {
        const mAtlas = MINION_ATLASES[minionId];
        wave.push(registerAtlas(mAtlas.asset, mAtlas.file, mAtlas.width, mAtlas.height));
        const vAtlas = MINION_VFX_ATLASES[minionId];
        wave.push(registerAtlas(vAtlas.asset, vAtlas.file, vAtlas.width, vAtlas.height));
        // Ranged casters carry a second sheet for their travelling projectile.
        // Optional: only the clans that actually fire have one.
        const pAtlas = MINION_PROJECTILE_ATLASES[minionId];
        if (pAtlas) {
          wave.push(registerAtlas(pAtlas.asset, pAtlas.file, pAtlas.width, pAtlas.height));
        }
      }
      this.stageAssetKeys.set(idx + 1, [...wave]);
      return wave;
    });

    // Stage 1 combat wave (skills, minions, core demons) comes FIRST so Chapter 1 feels instant,
    // followed by hero skill VFX, then Stages 2–6 sequentially.
    // On low-memory / Android devices, keep background preload strictly capped to Stage 1
    // so the browser tab never balloons past RAM limits — later stages load on demand.
    const stage1Wave = bossWaves[0] ?? [];
    stage1Wave.push(...demonKeys);
    // Low-RAM devices and metered/slow connections get stage 1 and nothing else:
    // the rest of the 110 MB arrives on demand (or when a fight needs it).
    if (this.lowMemory || prefersLightPreload()) {
      this.backgroundWaves.push(stage1Wave);
    } else {
      this.backgroundWaves.push(stage1Wave, waveHeroVfx, ...bossWaves.slice(1));
    }

    // Ensure forest + Lantern Defense + any remaining survival backdrops are queued at the end (desktop only)
    const extraBackdrops = [
      BACKGROUNDS.forest.asset,
      LANTERN_SHRINE_BACKGROUND.asset,
      ...survivalBgKeys.slice(BOSS_ORDER.length),
    ].filter((key) => !this.bootKeys.includes(key));
    if (!this.lowMemory && !prefersLightPreload() && extraBackdrops.length) {
      this.backgroundWaves.push([...new Set(extraBackdrops)]);
    }

    // Home-screen checklist (download tier): EVERYTHING the title/menu paints
    // before the first battle is declared here and actually loaded (shown
    // file-by-file on the title loading panel) before Home unlocks — skill
    // icons, hunter menu backdrops, title splash, and chapter-select
    // backdrops + boss previews. Battle art stays gated by the stage card.
    const homeKeys = new Set<string>(this.bootKeys);
    const addHomeKey = (key: string | undefined) => {
      if (key && this.manifest.has(key) && !homeKeys.has(key)) {
        homeKeys.add(key);
        this.bootDownloadKeys.push(key);
      }
    };
    const keyForFile = (file: string) =>
      [...this.manifest.values()].find((entry) => entry.file === file)?.key;
    // Skill-loadout icons are plain DOM <img> files (skills/{hero}-{slot}.webp);
    // registering + preloading them puts them in cache before the menu paints.
    for (const charId of Object.keys(ATLASES) as CharacterId[]) {
      for (const slot of ['basic', 'skill1', 'skill2', 'skill3', 'ult'] as const) {
        addHomeKey(register(`skillIcon_${charId}_${slot}`, `skills/${charId}-${slot}.webp`, 128, 128));
      }
    }
    for (const file of Object.values(HUNTER_BACKDROPS)) {
      addHomeKey(keyForFile(file));
    }
    for (let chapter = 1; chapter <= STORY_CHAPTERS; chapter += 1) {
      addHomeKey(backdropForStage(chapter, 'story').asset);
      addHomeKey(BOSS_ATLASES[stageContentFor(chapter).boss].asset);
    }
    addHomeKey(register('titleSplash', 'splash-heroes.webp', 1920, 1080));
    // Dojo duel YOU WIN / YOU LOSE overlay emblems (generated art, 768px).
    addHomeKey(register('duelWinArt', 'duel-win-alpha.webp', 768, 768));
    addHomeKey(register('duelLoseArt', 'duel-lose-alpha.webp', 768, 768));
  }

  /** Report boot progress (loaded, total) as critical assets settle on the loading screen. */
  setProgressHandler(handler: AssetProgressHandler): void {
    this.progressHandler = handler;
    handler(this.bootLoadedCount, this.bootKeys.length + this.bootDownloadKeys.length);
  }

  /** Report per-file boot activity (reading/loaded) for the title loading panel. */
  setBootFileHandler(handler: AssetBootFileHandler | undefined): void {
    this.bootFileHandler = handler;
  }

  /** Boot keys that never arrived, in the order they were given up on. */
  getBootFailures(): readonly string[] {
    return this.bootFailures;
  }

  /** Full boot checklist keys (decode tier + home download tier), in load order. */
  getBootKeys(): readonly string[] {
    return [...this.bootKeys, ...this.bootDownloadKeys];
  }

  /** Manifest filename for a key (falls back to the key itself). */
  fileForKey(key: string): string {
    return this.manifest.get(key)?.file ?? key;
  }

  /**
   * Load critical Tier 1 boot assets (the hunter spritesheets — ~13 MB).
   * These are needed already at the title/hero-select screens, so the boot
   * load is primary (shown file-by-file on the title loading panel) and
   * guaranteed: retry once when a download errors/times out, then decode
   * before reporting done — a transient failure must never strand a hero
   * as a fallback slab on the menu.
   */
  loadBootAssets(): Promise<void> {
    if (!this.bootPromise) {
      const decodeKeys = new Set(this.bootKeys);
      const allKeys = [...this.bootKeys, ...this.bootDownloadKeys];
      this.bootPromise = Promise.all(
        allKeys.map(async (key) => {
          this.bootFileHandler?.(key, this.fileForKey(key), 'loading');
          for (let attempt = 0; attempt < 2 && !this.loaded.has(key); attempt += 1) {
            await this.ensureLoaded(key);
          }
          // Decode tier (hero atlases) decodes before the title lifts so menu
          // previews paint real sprites; download-tier files (icons, menu and
          // chapter backdrops, boss previews, splash) are loaded into cache
          // now and decode on first paint — the file is here before Home.
          if (decodeKeys.has(key)) {
            const image = this.loaded.get(key);
            // ImageBitmaps arrive already decoded; only elements need decode().
            if (image && 'decode' in image) {
              try {
                await Promise.race([
                  image.decode(),
                  new Promise<void>((resolve) => window.setTimeout(resolve, IMAGE_DECODE_TIMEOUT_MS)),
                ]);
              } catch {
                // Decode failures settle like load errors: never block the title.
              }
            }
          }
          const arrived = this.loaded.has(key);
          if (!arrived && !this.bootFailures.includes(key)) this.bootFailures.push(key);
          this.bootFileHandler?.(key, this.fileForKey(key), arrived ? 'done' : 'failed');
          this.bootLoadedCount += 1;
          this.progressHandler?.(this.bootLoadedCount, allKeys.length);
        }),
      ).then(() => undefined);
    }
    return this.bootPromise;
  }

  /**
   * Re-attempt every boot file that never arrived, reporting each one through the
   * boot file handler so the checklist flips from `failed` to `done` in front of
   * the player. Returns whatever is still missing after the pass.
   */
  async retryBootFailures(): Promise<string[]> {
    const pending = [...this.bootFailures];
    for (const key of pending) {
      const file = this.fileForKey(key);
      this.bootFileHandler?.(key, file, 'loading');
      await this.ensureLoaded(key);
      if (this.loaded.has(key)) {
        const index = this.bootFailures.indexOf(key);
        if (index >= 0) this.bootFailures.splice(index, 1);
        this.bootFileHandler?.(key, file, 'done');
      } else {
        this.bootFileHandler?.(key, file, 'failed');
      }
    }
    return [...this.bootFailures];
  }

  /** Backward-compatible alias for boot hunter loading. */
  loadCharacters(): Promise<void> {
    return this.loadBootAssets();
  }

  /** Background work parks here while anything in the foreground is loading. */
  private async waitForForeground(): Promise<void> {
    while (this.foregroundJobs > 0) {
      await new Promise<void>((resolve) => window.setTimeout(resolve, 120));
    }
  }

  /**
   * Hold/release the foreground gate for a whole session (a live battle).
   * While held, background preload waves park instead of decoding later
   * stages' atlases into the fight's frame budget — on low-tier phones that
   * decode work lands between frames and can collapse the game to single-
   * digit FPS. Foreground requests (stage loads, next-stage decode at
   * results) bump the same counter and still run immediately; menu and
   * results time resumes the preload.
   */
  acquireForeground(): void {
    this.foregroundJobs += 1;
  }

  releaseForeground(): void {
    this.foregroundJobs = Math.max(0, this.foregroundJobs - 1);
  }

  /**
   * Kick off silent, non-blocking background loading in priority wave order:
   * hero skill VFX/pets first, then Stage 1 combat, then Stages 2–6 sequentially.
   */
  startBackgroundPreload(): Promise<void> {
    if (!this.backgroundPromise) {
      this.backgroundPromise = (async () => {
        this.bgJobs += 1;
        this.emitDownloadProgress();
        try {
          for (const [index, wave] of this.backgroundWaves.entries()) {
            this.queueDownloads(wave.length);
            await Promise.all(
              wave.map(async (key) => {
                await this.waitForForeground();
                await this.ensureLoaded(key, 'low');
                this.settleDownload();
              }),
            );
            // Home only needs the boot tier and this first wave. Report it
            // separately so the gate can lift while later waves keep streaming.
            if (index === 0 && !this.firstWaveDone) {
              this.firstWaveDone = true;
              this.emitDownloadProgress();
            }
          }
        } finally {
          this.bgJobs -= 1;
          this.emitDownloadProgress();
        }
      })();
    }
    return this.backgroundPromise;
  }

  /**
   * Request one hero's optional state sheet (hurt / knockback / jump / death).
   * No-op for heroes without one. Called when a battle starts, so the sheet
   * never competes with the boot block and never loads for heroes you did not
   * pick.
   */
  ensureHeroStateAtlas(characterId: CharacterId): Promise<void> {
    const atlas = STATE_ATLASES[characterId];
    return atlas ? this.ensureLoaded(atlas.asset) : Promise.resolve();
  }

  /**
   * Drop one hero's state sheet when its battle screen goes away. A 2048x2048
   * atlas is ~16.8 MB of decoded RGBA, and nothing else in the run reads it —
   * holding all seven between battles would be ~118 MB of resident art on a
   * phone for no gain. The next battle for that hero re-fetches the ~600 KB
   * file from the service-worker cache and decodes it again.
   */
  releaseHeroStateAtlas(characterId: CharacterId): void {
    const atlas = STATE_ATLASES[characterId];
    if (!atlas) return;
    this.dropLoaded(atlas.asset);
    this.dropLoaded(`${atlas.asset}-full`);
  }

  private generationFor(key: string): number {
    return this.generations.get(key) ?? 0;
  }

  /**
   * Drop a loaded bitmap and un-index it so the decoder's RGBA can be
   * collected: `ImageBitmap.close()` releases the decoded pixels outright,
   * while an element load frees them by clearing `src`. The generation bump
   * also invalidates any load still in flight for this key, so an evicted
   * sheet cannot pop back in when its fetch/decode settles a moment later.
   */
  private dropLoaded(key: string): void {
    this.generations.set(key, this.generationFor(key) + 1);
    const img = this.loaded.get(key);
    if (img) {
      if ('close' in img && typeof img.close === 'function') {
        try {
          img.close();
        } catch {
          // Already closed — dropping the reference is enough.
        }
      } else if ('src' in img) {
        img.src = '';
      }
    }
    this.loaded.delete(key);
    this.warmed.delete(key);
  }

  /**
   * Evict every OTHER hero's main/state/VFX atlases on low-memory devices.
   * A battle only ever draws the picked hero (plus, in the Training Dojo, a
   * summoned clone — the renderer's draw-site self-heal re-requests that
   * hero's sheet from the service-worker cache on first use). Seven hero
   * atlases at 2048² are ~118 MB of decoded RGBA; a tablet fight needs one.
   * Desktop (`lowMemory` false) keeps the whole roster resident, as before.
   * The menu re-requests evicted portraits via the same self-heal, so
   * returning from a battle repaints real sprites within a frame or two.
   */
  releaseInactiveHeroAtlases(activeIds: CharacterId | readonly CharacterId[]): void {
    if (!this.lowMemory) return;
    const keep = new Set<CharacterId>(Array.isArray(activeIds) ? activeIds : [activeIds]);
    for (const id of Object.keys(ATLASES) as CharacterId[]) {
      if (keep.has(id)) continue;
      this.dropLoaded(ATLASES[id].asset);
      this.dropLoaded(`${ATLASES[id].asset}-full`);
      const stateAtlas = STATE_ATLASES[id];
      if (stateAtlas) {
        this.dropLoaded(stateAtlas.asset);
        this.dropLoaded(`${stateAtlas.asset}-full`);
      }
      for (const key of HERO_VFX_KEYS[id] ?? []) this.dropLoaded(key);
    }
  }

  /**
   * Every key that only a battle reads: stage waves (bosses, their skills,
   * clan minions + VFX, story/survival backdrops), the demon pool, hero
   * skill/passive VFX sheets, and hero state sheets. Boot/home keys are
   * subtracted again at drop time, so menu art that happens to share a
   * battle file (a chapter backdrop, a boss preview) stays resident.
   */
  private battleAssetKeys(category: BattleAssetCategory): Set<string> {
    const enemies = new Set<string>([
      ...Object.values(DEMON_ATLASES).map((atlas) => atlas.asset),
      ...Object.values(MINION_ATLASES).map((atlas) => atlas.asset),
      ...Object.values(MINION_VFX_ATLASES).map((atlas) => atlas.asset),
      ...Object.values(MINION_PROJECTILE_ATLASES).flatMap((atlas) => (atlas ? [atlas.asset] : [])),
    ]);
    const bosses = new Set<string>();
    for (const bossId of BOSS_ORDER) {
      const bossAtlas = BOSS_ATLASES[bossId];
      if (bossAtlas) {
        bosses.add(bossAtlas.asset);
        if (bossAtlas.phase3) bosses.add(bossAtlas.phase3.asset);
      }
      bosses.add(BOSS_DEATH_SPRITES[bossId].asset);
      for (const skillAtlas of bossSkillAtlases(bossId)) bosses.add(skillAtlas.asset);
    }
    const vfx = new Set<string>([
      ...Object.values(SKILL_ATLASES).map((atlas) => atlas.asset),
      VEXA_BOLT_ATLAS.asset,
      LUMI_ARROW_VFX_ATLAS.asset,
      HANA_BOLT_VFX_ATLAS.asset,
      JORUX_VFX_ATLAS.asset,
      JORUX_ULT_ATLAS.asset,
      JORUX_SKILLS_ATLAS.asset,
      GRIMM_VFX_ATLAS.asset,
      PEBBLE_VFX_ATLAS.asset,
      YUKI_FROSTBITE_MARK_ATLAS.asset,
      REN_IGNITE_MARK_ATLAS.asset,
      PET_PROJECTILES_ATLAS.asset,
      STAGE_PET_PROJECTILES_ATLAS.asset,
      ...Object.values(HERO_VFX_KEYS).flat(),
    ]);
    const backdrops = new Set<string>([
      ...Object.values(BACKGROUNDS).map((bg) => bg.asset),
      ...SURVIVAL_BACKGROUNDS.map((bg) => bg.asset),
      LANTERN_SHRINE_BACKGROUND.asset,
    ]);
    if (category === 'enemies') return enemies;
    if (category === 'bosses') return bosses;
    if (category === 'vfx') return vfx;
    if (category === 'backdrops') return backdrops;
    const battle = new Set<string>([...enemies, ...bosses, ...vfx, ...backdrops]);
    for (const keys of this.stageAssetKeys.values()) {
      for (const key of keys) battle.add(key);
    }
    for (const atlas of Object.values(STATE_ATLASES)) {
      if (!atlas) continue;
      battle.add(atlas.asset);
      battle.add(`${atlas.asset}-full`);
    }
    return battle;
  }

  /**
   * Drop every loaded bitmap in a category, closing `ImageBitmap`s so their
   * decoded RGBA is freed immediately instead of lingering until GC.
   * Boot/home keys are always kept — menu screens read those files too.
   */
  releaseCategory(category: BattleAssetCategory): void {
    const keep = new Set<string>([...this.bootKeys, ...this.bootDownloadKeys]);
    for (const key of this.battleAssetKeys(category)) {
      if (keep.has(key)) continue;
      this.dropLoaded(key);
    }
  }

  /**
   * Hand all battle-only art back when a fight ends and its battle screen
   * unmounts. A full stage's sheets decode to hundreds of MB of RGBA on a
   * phone; the menu that follows needs almost none of it, and Android
   * Chrome kills tabs that hold it. No-op on desktop-class devices, which
   * keep the resident cache that makes the next fight instant. Everything
   * dropped here re-fetches from the service-worker cache on demand.
   */
  unloadBattleAssets(): void {
    if (!this.lowMemory && !isPhoneDevice()) return;
    this.releaseCategory('battle');
  }

  /** Prioritize a specific hunter's skill VFX sheets right away (e.g. on Hero Select). */
  prioritizeHeroVfx(characterId: CharacterId): void {
    const keys = HERO_VFX_KEYS[characterId] ?? [];
    for (const key of keys) {
      void this.ensureLoaded(key);
    }
  }

  /** Load everything sequentially by priority tier (kept for callers expecting full preload). */
  async loadAll(): Promise<void> {
    await this.loadBootAssets();
    await this.startBackgroundPreload();
  }

  /** Ensure a specific manifest asset is requested and cached (deduplicated).
   *  `priority` maps to `fetchpriority` on Android Chrome: boot/foreground
   *  art is 'high', background waves are 'low' so they never starve the
   *  fight that is actually loading. Desktop ignores the hint harmlessly. */
  ensureLoaded(key: string, priority: 'high' | 'low' = 'high'): Promise<void> {
    if (this.loaded.has(key)) return Promise.resolve();
    const existing = this.inflight.get(key);
    if (existing) return existing;
    const entry = this.manifest.get(key);
    if (!entry) return Promise.resolve();

    const promise = this.loadOne(entry.key, entry.file, entry.expected, priority).finally(() => {
      this.inflight.delete(key);
    });
    this.inflight.set(key, promise);
    return promise;
  }

  get(key: string): LoadedImage | undefined {
    return this.loaded.get(key);
  }

  /** Debug/perf introspection for the in-game profiler panel. */
  debugAssetCounts(): { loaded: number; inflight: number } {
    return { loaded: this.loaded.size, inflight: this.inflight.size };
  }

  /**
   * Release cached boss/backdrop bitmaps for inactive Story stages on constrained
   * devices so advancing Chapters 1 -> 6 does not exhaust Android tab memory.
   */
  releaseOtherStages(keepStage: number): void {
    if (!this.lowMemory) return;
    const keep = new Set<string>([...this.bootKeys, ...this.bootDownloadKeys, ...(this.stageAssetKeys.get(keepStage) ?? [])]);
    for (const [stage, keys] of this.stageAssetKeys.entries()) {
      if (stage === keepStage) continue;
      for (const key of keys) {
        if (keep.has(key)) continue;
        this.dropLoaded(key);
      }
    }
  }

  /** Subscribe to background-download progress (preload waves + disk warms). */
  onDownloadProgress(listener: (progress: DownloadProgress) => void): () => void {
    this.downloadListeners.add(listener);
    listener(this.getDownloadProgress());
    return () => {
      this.downloadListeners.delete(listener);
    };
  }

  getDownloadProgress(): DownloadProgress {
    return {
      active: this.bgJobs > 0,
      done: this.bgDone,
      total: this.bgTotal,
      firstWaveDone: this.firstWaveDone,
    };
  }

  private queueDownloads(count: number): void {
    this.bgTotal += count;
    this.emitDownloadProgress();
  }

  private settleDownload(): void {
    this.bgDone += 1;
    this.emitDownloadProgress();
  }

  private emitDownloadProgress(): void {
    const progress = this.getDownloadProgress();
    this.downloadListeners.forEach((listener) => {
      try {
        listener(progress);
      } catch {
        // Listener errors must never break asset loading.
      }
    });
  }

  /**
   * Download a stage's art into the persistent service-worker cache WITHOUT
   * retaining decoded bitmaps in RAM (fetch-and-discard; the SW stores the
   * bytes on disk). Used on mobile/low-RAM devices to warm the *next* stage
   * during the current boss fight, so its loading screen is instant and its
   * minions never render as fallback slabs. Skipped on save-data / 2G links.
   */
  async warmStageDisk(stage: number): Promise<void> {
    if (typeof fetch !== 'function' || typeof navigator === 'undefined') return;
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    if (connection?.saveData) return;
    if (connection?.effectiveType === 'slow-2g' || connection?.effectiveType === '2g') return;
    const keys = new Set<string>(this.stageAssetKeys.get(stage) ?? []);
    for (const kind of demonPoolForStage(stage)) {
      keys.add(DEMON_ATLASES[ENEMIES[kind].atlas].asset);
    }
    const todo = [...keys].filter((key) => this.manifest.has(key) && !this.warmed.has(key) && !this.loaded.has(key));
    if (todo.length === 0) return;
    this.bgJobs += 1;
    this.queueDownloads(todo.length);
    this.emitDownloadProgress();
    let cursor = 0;
    const worker = async (): Promise<void> => {
      while (cursor < todo.length) {
        const key = todo[cursor];
        cursor += 1;
        await this.waitForForeground();
        await this.warmKey(key);
        this.settleDownload();
      }
    };
    try {
      await Promise.all([worker(), worker()]);
    } finally {
      this.bgJobs -= 1;
      this.emitDownloadProgress();
    }
  }

  private async warmKey(key: string): Promise<void> {
    if (this.warmed.has(key)) return;
    const entry = this.manifest.get(key);
    if (!entry) return;
    this.warmed.add(key);
    try {
      const response = await fetch(assetUrl(entry.file));
      if (!response.ok) {
        this.warmed.delete(key);
        return;
      }
      // The service worker has already stored its clone on disk by the time
      // this resolves; discard the page-side copy instead of buffering it.
      void response.body?.cancel().catch(() => undefined);
    } catch {
      this.warmed.delete(key);
    }
  }

  /**
   * Ensure the given asset keys are downloaded AND decoded before painting at
   * full quality, reporting weighted completion 0–100. Missing, broken, or stalled
   * images settle within a bounded timeout — readiness must never hard-block play.
   */
  async ensureDecoded(
    entries: Array<{ key: string; weight: number }>,
    onProgress?: (progress: number) => void,
    onEntry?: AssetFileHandler,
  ): Promise<void> {
    const total = entries.reduce((sum, entry) => sum + Math.max(0, entry.weight), 0);
    if (total <= 0) {
      onProgress?.(100);
      return;
    }
    this.foregroundJobs += 1;
    try {
      await this.decodeEntries(entries, total, onProgress, onEntry);
    } finally {
      this.foregroundJobs -= 1;
    }
    onProgress?.(100);
  }

  /** The decode pass itself; split out so `ensureDecoded` can bracket it. */
  private async decodeEntries(
    entries: Array<{ key: string; weight: number }>,
    total: number,
    onProgress?: (progress: number) => void,
    onEntry?: AssetFileHandler,
  ): Promise<void> {
    let done = 0;
    await Promise.all(entries.map(async (entry) => {
      onEntry?.(entry.key, this.fileForKey(entry.key), 'loading');
      // Retry once: a load that errors or times out (typical on a cold
      // mobile cache) must not strand the player with fallback slabs
      // for the whole chapter — a second attempt usually succeeds.
      for (let attempt = 0; attempt < 2 && !this.loaded.has(entry.key); attempt += 1) {
        await this.ensureLoaded(entry.key);
      }
      const image = this.loaded.get(entry.key);
      // ImageBitmaps arrive already decoded; only elements need decode().
      if (image && 'decode' in image) {
        try {
          await Promise.race([
            image.decode(),
            new Promise<void>((resolve) => window.setTimeout(resolve, IMAGE_DECODE_TIMEOUT_MS)),
          ]);
        } catch {
          // Decode failures settle like load errors: never block the player.
        }
      }
      onEntry?.(entry.key, this.fileForKey(entry.key), 'done');
      done += Math.max(0, entry.weight);
      onProgress?.(Math.min(100, (done / total) * 100));
    }));
  }

  private loadOne(key: string, file: string, expected?: ImageDimensions, priority: 'high' | 'low' = 'high'): Promise<void> {
    const generation = this.generationFor(key);
    if (this.shouldDecodeViaImageBitmap(file)) {
      return this.loadViaImageBitmap(key, file, expected, generation).then((settled) =>
        settled ? undefined : this.loadViaImageElement(key, file, expected, priority, generation),
      );
    }
    return this.loadViaImageElement(key, file, expected, priority, generation);
  }

  /**
   * Mobile/low-memory WebP loads decode off the main thread: fetch the
   * bytes as a Blob and hand them to `createImageBitmap`, so a stage's
   * worth of atlas decoding never blocks the battle's first frames.
   * Desktop-class devices keep the element path byte-identical (and keep
   * its `fetchpriority` behaviour), as do non-WebP files and runtimes
   * without `createImageBitmap`.
   */
  private shouldDecodeViaImageBitmap(file: string): boolean {
    return file.endsWith('.webp')
      && (this.lowMemory || isPhoneDevice())
      && supportsImageBitmapDecode();
  }

  /**
   * Fetch + off-thread decode one WebP into an `ImageBitmap`. Resolves
   * true when the attempt settled (bitmap stored, or evicted mid-flight
   * and deliberately discarded); false on any fetch/decode failure so the
   * caller can fall back to the element path, which records the outcome.
   */
  private async loadViaImageBitmap(
    key: string,
    file: string,
    expected: ImageDimensions | undefined,
    generation: number,
  ): Promise<boolean> {
    const controller = typeof AbortController === 'function' ? new AbortController() : undefined;
    const timer = window.setTimeout(() => controller?.abort(), IMAGE_LOAD_TIMEOUT_MS);
    try {
      const response = await fetch(assetUrl(file), controller ? { signal: controller.signal } : undefined);
      if (!response.ok) return false;
      const blob = await response.blob();
      let bitmap: ImageBitmap;
      try {
        // Premultiplied decode matches how the canvas composites atlases,
        // avoiding a separate premultiply pass (and edge fringe) at draw time.
        bitmap = await createImageBitmap(blob, { premultiplyAlpha: 'premultiply' });
      } catch {
        // Engines that reject the options bag still decode fine without it.
        bitmap = await createImageBitmap(blob);
      }
      if (this.generationFor(key) !== generation) {
        // Evicted while decoding (battle exit): free the pixels and stay out.
        bitmap.close();
        return true;
      }
      if (expected) {
        const issues = validateAtlas({ width: bitmap.width, height: bitmap.height }, expected);
        if (issues.length) this.errors.push(`${key}: ${issues.join(', ')}`);
      }
      this.loaded.set(key, bitmap);
      return true;
    } catch {
      return false;
    } finally {
      window.clearTimeout(timer);
    }
  }

  private loadViaImageElement(
    key: string,
    file: string,
    expected: ImageDimensions | undefined,
    priority: 'high' | 'low',
    generation: number,
  ): Promise<void> {
    return new Promise((resolve) => {
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        resolve();
      };
      const timer = window.setTimeout(() => {
        this.errors.push(`${key}: timed out loading ${file}`);
        finish();
      }, IMAGE_LOAD_TIMEOUT_MS);

      const image = new Image();
      image.decoding = 'async';
      // fetchpriority is supported on Android Chrome (the primary target);
      // older engines ignore the property. Boot art jumps the queue,
      // background waves yield to it.
      try {
        (image as HTMLImageElement & { fetchPriority?: string }).fetchPriority = priority;
      } catch {
        // Ignore — priority is a hint only.
      }
      image.onload = () => {
        if (expected) {
          const issues = validateAtlas({ width: image.naturalWidth, height: image.naturalHeight }, expected);
          if (issues.length) this.errors.push(`${key}: ${issues.join(', ')}`);
        }
        if (this.generationFor(key) === generation) {
          this.loaded.set(key, image);
        }
        finish();
      };
      image.onerror = () => {
        this.errors.push(`${key}: could not load ${file}`);
        finish();
      };
      image.src = assetUrl(file);
    });
  }
}
