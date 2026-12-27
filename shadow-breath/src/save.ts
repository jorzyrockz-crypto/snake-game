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
  DEFAULT_TOUCH_LAYOUT,
  cloneTouchLayout,
  sanitizeTouchLayout,
  sanitizeTouchOverlay,
} from './game/controls';
import { emptyChapterStars, isDifficultyUnlocked, sanitizeChapterStars, sanitizeDifficulty } from './game/difficulty';
import { DEFAULT_KEYBINDINGS, sanitizeKeybindings } from './game/keybindings';
import type { CharacterId, SaveData } from './game/types';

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

const GFX_MIGRATION_KEY_V1 = 'shadowbreath-gfx-default-migrated';
const GFX_MIGRATION_KEY_V2 = 'shadowbreath-gfx-default-migrated-v2';

export const DEFAULT_SAVE: SaveData = {
  version: 1,
  best: 0,
  survivalBestScore: 0,
  survivalBestWave: 0,
  bossRushBestTime: 0,
  lanternBestWave: 0,
  char: 'yuki',
  mode: 'story',
  muted: false,
  audio: { ...DEFAULT_AUDIO_SETTINGS },
  graphics: freshDefaultGraphics(),
  keybindings: { ...DEFAULT_KEYBINDINGS },
  touchOverlay: 'auto',
  showTouchKeyHints: defaultShowTouchKeyHints(),
  touchLayout: cloneTouchLayout(DEFAULT_TOUCH_LAYOUT),
  difficulty: 'easy',
  chapterStars: emptyChapterStars(),
  seenHeroUpdates: [],
};

function nonNegativeNumber(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, value) : 0;
}

export function loadSave(): SaveData {
  if (typeof localStorage === 'undefined') {
    return {
      ...DEFAULT_SAVE,
      audio: { ...DEFAULT_AUDIO_SETTINGS },
      graphics: freshDefaultGraphics(),
      keybindings: { ...DEFAULT_KEYBINDINGS },
      chapterStars: emptyChapterStars(),
    };
  }
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') as Partial<SaveData>;
    const char =
      raw.char === 'ren' ||
      raw.char === 'zeko' ||
      raw.char === 'lumi' ||
      raw.char === 'theo' ||
      raw.char === 'vexa' ||
      raw.char === 'hana'
        ? raw.char
        : 'yuki';
    const audio = sanitizeAudioSettings(raw.audio, raw.muted);
    let graphics = sanitizeGraphicsSettings(raw.graphics, true);
    // One-shot default rescues: wave 1 moves untouched desktop-'high' saves
    // to the device recommendation; wave 2 moves pre-Mobile auto-'medium'
    // saves to the dedicated Mobile preset. Markers make each wave stick —
    // deliberate picks are never overridden afterwards.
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
    const chapterStars = sanitizeChapterStars(raw.chapterStars);
    const seenHeroUpdates = (Array.isArray(raw.seenHeroUpdates) ? raw.seenHeroUpdates : []).filter(
      (id): id is CharacterId =>
        id === 'yuki' || id === 'ren' || id === 'zeko' || id === 'lumi' || id === 'theo' || id === 'vexa' || id === 'hana',
    );
    const requestedDifficulty = sanitizeDifficulty(raw.difficulty);
    const difficulty = isDifficultyUnlocked(chapterStars, requestedDifficulty) ? requestedDifficulty : 'easy';
    const mode =
      raw.mode === 'survival' || raw.mode === 'bossRush' || raw.mode === 'training' || raw.mode === 'lanternDefense'
        ? raw.mode
        : 'story';
    return {
      version: 1,
      best: nonNegativeNumber(raw.best),
      survivalBestScore: nonNegativeNumber(raw.survivalBestScore),
      survivalBestWave: Math.floor(nonNegativeNumber(raw.survivalBestWave)),
      bossRushBestTime: nonNegativeNumber(raw.bossRushBestTime),
      lanternBestWave: Math.floor(nonNegativeNumber(raw.lanternBestWave)),
      char,
      mode,
      muted: audio.muted,
      audio,
      graphics,
      keybindings: sanitizeKeybindings(raw.keybindings),
      touchOverlay: sanitizeTouchOverlay(raw.touchOverlay),
      showTouchKeyHints: typeof raw.showTouchKeyHints === 'boolean' ? raw.showTouchKeyHints : defaultShowTouchKeyHints(),
      touchLayout: sanitizeTouchLayout(
        raw.touchLayout,
        typeof window !== 'undefined' && window.innerWidth > window.innerHeight
          ? { width: window.innerWidth, height: window.innerHeight }
          : undefined,
      ),
      difficulty,
      chapterStars,
      seenHeroUpdates,
    };
  } catch {
    return {
      ...DEFAULT_SAVE,
      audio: { ...DEFAULT_AUDIO_SETTINGS },
      graphics: freshDefaultGraphics(),
      keybindings: { ...DEFAULT_KEYBINDINGS },
      chapterStars: emptyChapterStars(),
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
