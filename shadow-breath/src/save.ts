import { SAVE_KEY } from './game/config';
import { DEFAULT_AUDIO_SETTINGS, sanitizeAudioSettings } from './game/audioSettings';
import {
  applyGraphicsPreset,
  detectRecommendedGraphicsPreset,
  migrateGraphicsForDevice,
  sanitizeGraphicsSettings,
  type GraphicsSettings,
} from './game/graphicsSettings';
import {
  defaultTouchLayoutForDevice,
  sanitizeTouchLayout,
  sanitizeTouchLayoutProfilesState,
  sanitizeTouchOverlay,
} from './game/controls';
import { emptyChapterStars, isDifficultyUnlocked, sanitizeChapterStars, sanitizeDifficulty } from './game/difficulty';
import { sanitizeHeroAllocations } from './game/statUpgrades';
import { sanitizeEpisodeStars } from './game/episodes';
import { sanitizeMissionsState } from './game/missions';
import { emptyPetSave, sanitizePetSave } from './game/pets';
import { emptyEquipSave, sanitizeEquipSave } from './game/equipment';
import { emptyArenaSave, sanitizeArenaSave, type ArenaSaveState } from './game/arena';
import { emptySkillTreeSave, sanitizeSkillTreeSave, type SkillTreeSaveState } from './game/skillTree';
import { emptyShopSave, sanitizeShopSave, type ShopSaveState } from './game/shop';
import { DEFAULT_KEYBINDINGS, sanitizeKeybindings } from './game/keybindings';
import type { CharacterId, GameMode, RunLogEntry, SaveData } from './game/types';

/**
 * First-run default for keyboard keycap hints on the touch overlay:
 * off when the primary pointer is coarse (pure-touch phones/tablets),
 * on otherwise (mouse/keyboard devices and hybrid laptops, whose primary
 * pointer is fine). Players can flip it in Pause -> Controls.
 */
export function defaultShowTouchKeyHints(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return true;
  const coarsePrimary = window.matchMedia('(pointer: coarse)').matches;
  const finePrimary = window.matchMedia('(pointer: fine)').matches;
  return !(coarsePrimary && !finePrimary);
}

/** Fresh-save graphics default: the device-recommended preset, so phones
 *  stop starting at desktop 'high' (glow + full DPR) and lagging. */
function freshDefaultGraphics(): GraphicsSettings {
  return applyGraphicsPreset(detectRecommendedGraphicsPreset());
}

/** Cap on the analysis log; a phone only needs enough runs to compare entries. */
export const RUN_LOG_LIMIT = 40;

/**
 * Current save schema version. Bump this and add a migration function to
 * `MIGRATIONS` whenever the SaveData shape changes in an incompatible way.
 * `loadSave()` applies every migration from the save's recorded version
 * up to `SAVE_VERSION` before sanitizing, so old saves are upgraded
 * transparently and never silently lose data.
 */
export const SAVE_VERSION = 5;

/**
 * One save migration. `from` is the version the save is coming *from*;
 * the function receives the raw parsed save object (possibly missing new
 * fields) and returns the upgraded object. Migrations are pure — they do
 * not touch localStorage (the pipeline persists the result once at the end).
 */
type SaveMigration = (raw: Record<string, unknown>) => Record<string, unknown>;

/**
 * Ordered migration pipeline. Index 0 = migration from v0 → v1, index 1 = v1 → v2,
 * and so on. To upgrade, append a new function; never reorder or edit old entries.
 */
/**
 * Deep-remap the legacy hero id `vexa` → `asta` throughout a raw save:
 * object keys containing the id (per-hero records, mission progress,
 * pet equip-by-hero) and bare id strings (selected char, seen updates).
 * Runs as the v3 → v4 migration so existing players keep the renamed
 * hero's progress instead of the sanitizers dropping it as unknown ids.
 */
function renameLegacyHeroSaveKeys(value: unknown): unknown {
  if (value === 'vexa') return 'asta';
  if (Array.isArray(value)) return value.map(renameLegacyHeroSaveKeys);
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      out[key.split('vexa').join('asta')] = renameLegacyHeroSaveKeys(entry);
    }
    return out;
  }
  return value;
}

/**
 * Inverse of the v3 → v4 remap: the hero id `asta` was renamed back to
 * `vexa`. Same deep remap in the other direction so saves written while
 * the hero was called Asta keep their progress under the restored id.
 */
function renameHeroKeyBackToVexa(value: unknown): unknown {
  if (value === 'asta') return 'vexa';
  if (Array.isArray(value)) return value.map(renameHeroKeyBackToVexa);
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      out[key.split('asta').join('vexa')] = renameHeroKeyBackToVexa(entry);
    }
    return out;
  }
  return value;
}

const MIGRATIONS: readonly SaveMigration[] = [
  // v0 → v1: Initial schema. Pre-versioned saves (from before SAVE_VERSION
  // existed) had no `version` field. This migration is a no-op passthrough —
  // the save already has the v1 shape; it just needs the version stamp.
  (raw) => ({ ...raw }),

  // v1 → v2: Formalize the ad-hoc graphics default migrations and record
  // reset markers into the versioned pipeline. The actual field changes were
  // already applied by the marker-key logic in loadSave(); this migration
  // ensures the version stamp is current so the marker keys can be cleaned up.
  (raw) => ({ ...raw }),

  // v2 → v3: Add additive Missions, Daily Hunts, Demon Essence & Shrine Medals state.
  (raw) => ({ ...raw, missions: sanitizeMissionsState(raw.missions) }),

  // v3 → v4: hero 'vexa' renamed to 'asta' — remap legacy ids in saves.
  (raw) => renameLegacyHeroSaveKeys(raw) as Record<string, unknown>,

  // v4 → v5: hero 'asta' renamed back to 'vexa' — remap ids in saves.
  (raw) => renameHeroKeyBackToVexa(raw) as Record<string, unknown>,
];

/**
 * Apply the full migration pipeline to a raw parsed save object.
 * Starts from the save's recorded version (defaulting to 0 for pre-versioned
 * saves) and runs every migration up to SAVE_VERSION. Returns the upgraded
 * object with `version` set to SAVE_VERSION.
 */
export function migrateSave(raw: Record<string, unknown>): Record<string, unknown> {
  let data = { ...raw };
  let fromVersion = typeof raw.version === 'number' ? raw.version : 0;
  // Clamp: if the save is somehow ahead of the current code, treat it as
  // already at SAVE_VERSION so we don't downgrade or corrupt it.
  if (fromVersion > SAVE_VERSION) fromVersion = SAVE_VERSION;
  for (let i = fromVersion; i < SAVE_VERSION; i++) {
    const migration = MIGRATIONS[i];
    if (migration) data = migration(data);
  }
  data.version = SAVE_VERSION;
  return data;
}

/**
 * One-shot wipe of records that a fixed bug or a changed economy invalidated.
 *
 * `bossRushBestTime` was set against six identical Samurai (see `stageFor`), so
 * no time recorded before the fix is comparable to one after it — keeping them
 * would make the leaderboard a permanent record of the bug. `survivalBestScore`
 * is wiped for the same reason: survival now pays along the stage curve
 * (`stageRewardScale`), so old scores are on a different scale. `survivalBestWave`
 * is deliberately kept — the wave *difficulty* did not change, and peak wave is
 * the roster's ranking metric.
 */
const RECORD_RESET_KEY = 'shadowbreath-record-reset-v1';

/**
 * Boss Rush best time, wiped when the gauntlet grew a seventh fight.
 *
 * A six-fight clear is shorter than any honest seven-fight clear, so keeping
 * those times would leave a record nobody can beat and a leaderboard that says
 * the finale does not cost anything. Nothing else is touched: the six lords'
 * half of the gauntlet is unchanged.
 */
const BOSS_RUSH_RESET_KEY = 'shadowbreath-bossrush-reset-v1';

const GFX_MIGRATION_KEY_V1 = 'shadowbreath-gfx-default-migrated';
const GFX_MIGRATION_KEY_V2 = 'shadowbreath-gfx-default-migrated-v2';
const GFX_MIGRATION_KEY_V3 = 'shadowbreath-gfx-default-migrated-v3';

export const DEFAULT_SAVE: SaveData = {
  version: SAVE_VERSION,
  best: 0,
  survivalBestScore: 0,
  survivalBestWave: 0,
  bossRushBestTime: 0,
  lanternBestWave: 0,
  runLog: [],
  char: 'yuki',
  mode: 'story',
  muted: false,
  audio: { ...DEFAULT_AUDIO_SETTINGS },
  graphics: freshDefaultGraphics(),
  keybindings: { ...DEFAULT_KEYBINDINGS },
  touchOverlay: 'auto',
  showTouchKeyHints: defaultShowTouchKeyHints(),
  touchLayout: defaultTouchLayoutForDevice(),
  touchLayoutProfiles: [{ id: 'default', name: 'Default', layout: defaultTouchLayoutForDevice() }],
  activeTouchLayoutId: 'default',
  touchLayoutByHero: {},
  difficulty: 'easy',
  chapterStars: emptyChapterStars(),
  seenHeroUpdates: [],
  heroLevels: {},
  heroXp: {},
  heroAllocations: {},
  autoFullscreen: true,
};

function nonNegativeNumber(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, value) : 0;
}

function sanitizeRunLog(value: unknown): RunLogEntry[] {
  if (!Array.isArray(value)) return [];
  const modes: GameMode[] = ['story', 'survival', 'bossRush', 'lanternDefense', 'training', 'abyss', 'arena'];
  return value
    .filter((entry): entry is RunLogEntry => Boolean(entry) && typeof entry === 'object')
    .map((entry) => ({
      mode: modes.includes(entry.mode) ? entry.mode : 'story',
      entry: Math.max(1, Math.floor(nonNegativeNumber(entry.entry))),
      stage: Math.max(1, Math.floor(nonNegativeNumber(entry.stage))),
      score: nonNegativeNumber(entry.score),
      seconds: nonNegativeNumber(entry.seconds),
      at: nonNegativeNumber(entry.at),
    }))
    .slice(-RUN_LOG_LIMIT);
}

const HERO_IDS: CharacterId[] = ['yuki', 'ren', 'zeko', 'lumi', 'theo', 'vexa', 'hana', 'jorux', 'asta', 'gwyn'];

/** Highest in-run level reached per hero; unknown ids and junk values drop. */
function sanitizeHeroLevels(value: unknown): Partial<Record<CharacterId, number>> {
  if (!value || typeof value !== 'object') return {};
  const raw = value as Record<string, unknown>;
  const levels: Partial<Record<CharacterId, number>> = {};
  for (const id of HERO_IDS) {
    const level = raw[id];
    if (typeof level === 'number' && Number.isFinite(level) && level >= 1) {
      levels[id] = Math.min(99, Math.floor(level));
    }
  }
  return levels;
}

function sanitizeHeroXp(value: unknown): Partial<Record<CharacterId, number>> {
  if (!value || typeof value !== 'object') return {};
  const raw = value as Record<string, unknown>;
  const out: Partial<Record<CharacterId, number>> = {};
  for (const id of HERO_IDS) {
    const xp = raw[id];
    if (typeof xp === 'number' && Number.isFinite(xp) && xp > 0) {
      out[id] = Math.floor(xp);
    }
  }
  return out;
}

export function loadSave(): SaveData {
  if (typeof localStorage === 'undefined') {
    return {
      ...DEFAULT_SAVE,
      audio: { ...DEFAULT_AUDIO_SETTINGS },
      graphics: freshDefaultGraphics(),
      keybindings: { ...DEFAULT_KEYBINDINGS },
      chapterStars: emptyChapterStars(),
      pets: emptyPetSave(),
      equipment: emptyEquipSave(),
      arena: emptyArenaSave(),
      skillTrees: emptySkillTreeSave(),
      coins: 0,
      shop: emptyShopSave(),
    };
  }
  try {
    const parsed = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') as Record<string, unknown>;
    // Run the versioned migration pipeline before sanitizing, so old saves
    // are upgraded transparently and new fields get their defaults.
    const raw = migrateSave(parsed) as Partial<SaveData>;
    const char =
      raw.char === 'ren' ||
      raw.char === 'zeko' ||
      raw.char === 'lumi' ||
      raw.char === 'theo' ||
      raw.char === 'vexa' ||
      raw.char === 'hana'
      || raw.char === 'jorux'
      || raw.char === 'asta'
      || raw.char === 'gwyn'
        ? raw.char
        : 'yuki';
    const audio = sanitizeAudioSettings(raw.audio, raw.muted);
    let graphics = sanitizeGraphicsSettings(raw.graphics, true);
    // One-shot default rescues: wave 1 moves untouched desktop-'high' saves
    // to the device recommendation; wave 2 moves pre-Mobile auto-'medium'
    // saves to the dedicated Mobile preset; wave 3 moves auto-mobile/medium
    // saves on reclassified-low devices (e.g. Mali-G57) down to Low.
    // Markers make each wave stick — deliberate picks are never overridden
    // again after their wave has run.
    if (!localStorage.getItem(GFX_MIGRATION_KEY_V2)) {
      const migrated = migrateGraphicsForDevice(
        graphics,
        detectRecommendedGraphicsPreset(),
        Boolean(localStorage.getItem(GFX_MIGRATION_KEY_V1)),
      );
      if (migrated !== graphics) {
        graphics = migrated;
        localStorage.setItem(GFX_MIGRATION_KEY_V2, '1');
      }
    }
    if (!localStorage.getItem(GFX_MIGRATION_KEY_V3)) {
      const migrated = migrateGraphicsForDevice(
        graphics,
        detectRecommendedGraphicsPreset(),
        Boolean(localStorage.getItem(GFX_MIGRATION_KEY_V1)),
      );
      if (migrated !== graphics) {
        graphics = migrated;
        localStorage.setItem(GFX_MIGRATION_KEY_V3, '1');
      }
    }
    const chapterStars = sanitizeChapterStars(raw.chapterStars);
    const seenHeroUpdates = (Array.isArray(raw.seenHeroUpdates) ? raw.seenHeroUpdates : []).filter(
      (id): id is CharacterId =>
        id === 'yuki' || id === 'ren' || id === 'zeko' || id === 'lumi' || id === 'theo' || id === 'vexa' || id === 'hana' || id === 'jorux' || id === 'asta' || id === 'gwyn',
    );
    const requestedDifficulty = sanitizeDifficulty(raw.difficulty);
    const difficulty = isDifficultyUnlocked(chapterStars, requestedDifficulty) ? requestedDifficulty : 'easy';
    const mode =
      raw.mode === 'survival' || raw.mode === 'bossRush' || raw.mode === 'training' || raw.mode === 'lanternDefense' || raw.mode === 'arena'
        ? raw.mode
        : 'story';
    const invalidated = !localStorage.getItem(RECORD_RESET_KEY);
    if (invalidated) localStorage.setItem(RECORD_RESET_KEY, '1');
    const rushInvalidated = !localStorage.getItem(BOSS_RUSH_RESET_KEY);
    if (rushInvalidated) localStorage.setItem(BOSS_RUSH_RESET_KEY, '1');
    const legacyTouchLayout = sanitizeTouchLayout(
      raw.touchLayout ?? defaultTouchLayoutForDevice(),
      typeof window !== 'undefined' && window.innerWidth > window.innerHeight
        ? { width: window.innerWidth, height: window.innerHeight }
        : undefined,
    );
    const touchProfiles = sanitizeTouchLayoutProfilesState(
      raw.touchLayoutProfiles,
      raw.activeTouchLayoutId,
      raw.touchLayoutByHero,
      legacyTouchLayout,
    );
    const activeTouchLayout = touchProfiles.profiles.find((entry) => entry.id === touchProfiles.activeId)
      ?? touchProfiles.profiles[0];
    return {
      version: SAVE_VERSION,
      best: nonNegativeNumber(raw.best),
      survivalBestScore: invalidated ? 0 : nonNegativeNumber(raw.survivalBestScore),
      survivalBestWave: Math.floor(nonNegativeNumber(raw.survivalBestWave)),
      bossRushBestTime: invalidated || rushInvalidated ? 0 : nonNegativeNumber(raw.bossRushBestTime),
      abyssBestTime: nonNegativeNumber(raw.abyssBestTime),
      lanternBestWave: Math.floor(nonNegativeNumber(raw.lanternBestWave)),
      runLog: sanitizeRunLog(raw.runLog),
      heroLevels: sanitizeHeroLevels(raw.heroLevels),
      heroXp: sanitizeHeroXp(raw.heroXp),
      storySupportChar:
        raw.storySupportChar && HERO_IDS.includes(raw.storySupportChar) && raw.storySupportChar !== char
          ? raw.storySupportChar
          : null,
      storySupportAutoAssist: typeof raw.storySupportAutoAssist === 'boolean' ? raw.storySupportAutoAssist : true,
      storySupportStance: raw.storySupportStance === 'protect' ? 'protect' : 'balanced',
      char,
      mode,
      muted: audio.muted,
      audio,
      graphics,
      keybindings: sanitizeKeybindings(raw.keybindings),
      touchOverlay: sanitizeTouchOverlay(raw.touchOverlay),
      showTouchKeyHints: typeof raw.showTouchKeyHints === 'boolean' ? raw.showTouchKeyHints : defaultShowTouchKeyHints(),
      touchLayout: activeTouchLayout.layout,
      touchLayoutProfiles: touchProfiles.profiles,
      activeTouchLayoutId: touchProfiles.activeId,
      touchLayoutByHero: touchProfiles.byHero,
      difficulty,
      chapterStars,
      episodeStars: sanitizeEpisodeStars(raw.episodeStars),
      missions: sanitizeMissionsState(raw.missions),
      pets: sanitizePetSave(raw.pets),
      equipment: sanitizeEquipSave(raw.equipment),
      arena: sanitizeArenaSave((raw as { arena?: ArenaSaveState }).arena),
      skillTrees: sanitizeSkillTreeSave((raw as { skillTrees?: SkillTreeSaveState }).skillTrees),
      coins: Math.floor(nonNegativeNumber((raw as { coins?: number }).coins)),
      shop: sanitizeShopSave((raw as { shop?: ShopSaveState }).shop),
      equippedTitle: typeof (raw as { equippedTitle?: unknown }).equippedTitle === 'string'
        ? (raw as { equippedTitle: string }).equippedTitle
        : null,
      equippedMedal: typeof (raw as { equippedMedal?: unknown }).equippedMedal === 'string'
        ? (raw as { equippedMedal: string }).equippedMedal
        : null,
      seenHeroUpdates,
      heroAllocations: sanitizeHeroAllocations(raw.heroAllocations),
      autoFullscreen: typeof raw.autoFullscreen === 'boolean' ? raw.autoFullscreen : true,
    };
  } catch {
    return {
      ...DEFAULT_SAVE,
      audio: { ...DEFAULT_AUDIO_SETTINGS },
      graphics: freshDefaultGraphics(),
      keybindings: { ...DEFAULT_KEYBINDINGS },
      chapterStars: emptyChapterStars(),
      pets: emptyPetSave(),
      equipment: emptyEquipSave(),
      arena: emptyArenaSave(),
      skillTrees: emptySkillTreeSave(),
      coins: 0,
      shop: emptyShopSave(),
    };
  }
}

export function persistSave(data: SaveData): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // The game remains playable when storage is unavailable or full.
  }
}

export function resetSave(): SaveData {
  if (typeof localStorage !== 'undefined') {
    try { localStorage.removeItem(SAVE_KEY); } catch { /* safe fallback */ }
  }
  return {
    ...DEFAULT_SAVE,
    audio: { ...DEFAULT_AUDIO_SETTINGS },
    keybindings: { ...DEFAULT_KEYBINDINGS },
    chapterStars: emptyChapterStars(),
  };
}
