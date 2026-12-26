import { SAVE_KEY } from './game/config';
import type { SaveData } from './game/types';

export const DEFAULT_SAVE: SaveData = {
  version: 1,
  best: 0,
  survivalBestScore: 0,
  survivalBestWave: 0,
  char: 'yuki',
  mode: 'story',
  muted: false,
};

function nonNegativeNumber(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, value) : 0;
}

export function loadSave(): SaveData {
  if (typeof localStorage === 'undefined') return { ...DEFAULT_SAVE };
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') as Partial<SaveData>;
    const char =
      raw.char === 'ren' ||
      raw.char === 'zeko' ||
      raw.char === 'lumi' ||
      raw.char === 'theo' ||
      raw.char === 'vexa'
        ? raw.char
        : 'yuki';
    return {
      version: 1,
      best: nonNegativeNumber(raw.best),
      survivalBestScore: nonNegativeNumber(raw.survivalBestScore),
      survivalBestWave: Math.floor(nonNegativeNumber(raw.survivalBestWave)),
      char,
      mode: raw.mode === 'survival' ? 'survival' : 'story',
      muted: raw.muted === true,
    };
  } catch {
    return { ...DEFAULT_SAVE };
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
  return { ...DEFAULT_SAVE };
}
