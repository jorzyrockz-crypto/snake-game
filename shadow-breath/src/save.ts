import { SAVE_KEY } from './game/config';
import type { SaveData } from './game/types';

export const DEFAULT_SAVE: SaveData = {
  version: 1,
  best: 0,
  char: 'yuki',
  mode: 'story',
  muted: false,
};

export function loadSave(): SaveData {
  if (typeof localStorage === 'undefined') return { ...DEFAULT_SAVE };
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') as Partial<SaveData>;
    return {
      version: 1,
      best: typeof raw.best === 'number' && Number.isFinite(raw.best) ? Math.max(0, raw.best) : 0,
      char: raw.char === 'ren' || raw.char === 'zeko' || raw.char === 'lumi' ? raw.char : 'yuki',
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
