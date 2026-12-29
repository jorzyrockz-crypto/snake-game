/**
 * Development unlocks.
 *
 * Abyss Mode sits behind a cleared Story campaign on the tier you are playing,
 * which is hours of play between a developer and a test run of the mode. On this
 * branch it is simply open (`DEV_UNLOCK_DEFAULTS`), so testing needs no setup at
 * all; `?unlock=none` closes it in one browser to test the locked path, and
 * `?unlock=abyss` re-opens it. The override opens the Story's Chapter VII card —
 * the only door into the mode; it does not put an Abyss tile back in the mode
 * switch.
 *
 * The difficulty tiers ride the same mechanism: Normal needs all six Easy chapters
 * cleared and Hell needs ★★★ on all six in Easy *and* Normal, so there was no way
 * to play the Abyss on a boss budget it was actually tuned for without that setup.
 * They are **not** in the defaults — a branch that silently ships Hell from chapter
 * one is not a branch anyone can playtest honestly — so they are opted into with
 * `?unlock=normal` or `?unlock=hell` (comma-separated, e.g. `?unlock=abyss,hell`).
 *
 * Nothing here touches the real rules: `isAbyssUnlocked` still answers the rules
 * question, and every surface asks `isAbyssPlayable`, which is that rule OR this
 * override. Shipping this to players means emptying `DEV_UNLOCK_DEFAULTS` — the
 * real gate is already correct underneath and the locked path is covered by tests.
 *
 * The game is normally reached through the chooser at the repository root, which
 * forwards the parameter; the query is also read from a framing page, because a
 * framed game never sees the parent's search string.
 */

/** localStorage key holding this browser's explicit choice. */
export const DEV_UNLOCK_KEY = 'shadowbreath-dev-unlock-v1';

export type DevUnlock = 'abyss' | 'normal' | 'hell';

const KNOWN: readonly DevUnlock[] = ['abyss', 'normal', 'hell'];

/**
 * What this branch opens with, before anyone asks.
 *
 * Development-only: empty this array (or the whole file's callers revert with it)
 * before the mode is handed to players. `?unlock=none` still closes it per
 * browser, which is how the locked path gets exercised.
 */
export const DEV_UNLOCK_DEFAULTS: readonly DevUnlock[] = ['abyss'];

/** Stored spelling of "closed on purpose", so the default cannot silently reopen it. */
const CLOSED = 'none';

function storage(): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage ?? null;
  } catch {
    // Private mode / blocked storage: the override simply does not persist.
    return null;
  }
}

/**
 * This browser's explicit choice, or `null` when it has not made one — absent and
 * unreadable storage both mean "no opinion", so the branch defaults apply.
 */
function readOverride(): string[] | null {
  const store = storage();
  if (!store) return null;
  try {
    const raw = store.getItem(DEV_UNLOCK_KEY);
    if (!raw) return null;
    const held = raw.split(',').map((value) => value.trim()).filter(Boolean);
    if (held.includes(CLOSED) || held.includes('clear')) return [];
    return held;
  } catch {
    return null;
  }
}

/** Every unlock currently held by this browser (branch defaults plus choice). */
export function readDevUnlocks(): DevUnlock[] {
  const override = readOverride();
  if (override === null) return [...DEV_UNLOCK_DEFAULTS];
  return KNOWN.filter((feature) => override.includes(feature));
}

export function isDevUnlocked(feature: DevUnlock): boolean {
  return readDevUnlocks().includes(feature);
}

/**
 * The query strings worth reading, nearest frame first. Reading the parent is
 * wrapped because a cross-origin frame would throw rather than tell us.
 */
export function devQuerySources(): string[] {
  if (typeof window === 'undefined') return [];
  const sources: string[] = [];
  const push = (search: string | undefined) => {
    if (search && !sources.includes(search)) sources.push(search);
  };
  push(window.location?.search);
  for (const frame of [window.parent, window.top]) {
    try {
      push(frame?.location?.search);
    } catch {
      // Cross-origin frame: not ours to read.
    }
  }
  return sources;
}

/** `?unlock=abyss` / `?unlock=normal` / `?unlock=hell` (comma-separated for more than one), `none` to close, `reset` to go back to defaults. */
function parseUnlockParam(search: string): string[] | null {
  if (!search) return null;
  const params = new URLSearchParams(search);
  const raw = params.get('unlock');
  if (raw === null) return null;
  return raw.split(',').map((value) => value.trim().toLowerCase()).filter(Boolean);
}

/**
 * Apply `?unlock=` from this window or its framing page. Returns what changed, so
 * boot can say so in the console instead of silently altering the game.
 */
export function applyDevUnlockFromQuery(): { unlocked: DevUnlock[]; cleared: boolean } {
  const store = storage();
  if (!store) return { unlocked: [], cleared: false };
  for (const search of devQuerySources()) {
    const requested = parseUnlockParam(search);
    if (!requested) continue;
    try {
      if (requested.includes('reset')) {
        store.removeItem(DEV_UNLOCK_KEY);
        return { unlocked: [...DEV_UNLOCK_DEFAULTS], cleared: true };
      }
      if (requested.includes('none') || requested.includes('clear')) {
        store.setItem(DEV_UNLOCK_KEY, CLOSED);
        return { unlocked: [], cleared: true };
      }
      const granted = KNOWN.filter((feature) => requested.includes(feature));
      if (granted.length === 0) continue;
      const merged = new Set([...readDevUnlocks(), ...granted]);
      store.setItem(DEV_UNLOCK_KEY, [...merged].join(','));
      return { unlocked: granted, cleared: false };
    } catch {
      return { unlocked: [], cleared: false };
    }
  }
  return { unlocked: [], cleared: false };
}

/**
 * Close every dev unlock in this browser, overriding the branch defaults (also
 * reachable with `?unlock=none`). `?unlock=reset` hands the browser back to the
 * branch defaults.
 */
export function clearDevUnlocks(): void {
  const store = storage();
  try {
    store?.setItem(DEV_UNLOCK_KEY, CLOSED);
  } catch {
    // Nothing to do: storage was unavailable, so nothing was held.
  }
}
