/**
 * Development unlocks.
 *
 * Abyss Mode sits behind ★★★ on all six chapters in both Easy and Normal, which is
 * hours of play between a developer and a test run of the mode. This is the door
 * for working on it: open the game once with `?unlock=abyss` and the override
 * sticks in this browser's localStorage until it is cleared with `?unlock=none`.
 *
 * It is deliberately a *runtime* override rather than a build flag, because the
 * built bundle is what gets tested. Nothing here touches the real rules:
 * `isAbyssUnlocked` still answers the rules question, and the menu asks
 * `isAbyssPlayable`, which is that rule OR this override. Ship-safe: with no
 * query parameter and no stored key, every caller behaves exactly as before.
 *
 * The game is normally framed by the chooser at the repository root, so the
 * parameter is read from this window first and then from the parent/top frame —
 * `index.html?unlock=abyss` works even though the parameter never reaches the
 * iframe's own URL.
 */

/** localStorage key holding the override. Delete it to be locked again. */
export const DEV_UNLOCK_KEY = 'shadowbreath-dev-unlock-v1';

export type DevUnlock = 'abyss';

const KNOWN: readonly DevUnlock[] = ['abyss'];

function storage(): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage ?? null;
  } catch {
    // Private mode / blocked storage: the override simply does not persist.
    return null;
  }
}

/** Every unlock currently held by this browser. */
export function readDevUnlocks(): DevUnlock[] {
  const store = storage();
  if (!store) return [];
  try {
    const raw = store.getItem(DEV_UNLOCK_KEY);
    if (!raw) return [];
    const held = raw.split(',').map((value) => value.trim()).filter(Boolean);
    return KNOWN.filter((feature) => held.includes(feature));
  } catch {
    return [];
  }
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

/** `?unlock=abyss` (comma-separated for more than one), `?unlock=none` to clear. */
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
      if (requested.includes('none') || requested.includes('clear')) {
        store.removeItem(DEV_UNLOCK_KEY);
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

/** Wipe the override (also reachable with `?unlock=none`). */
export function clearDevUnlocks(): void {
  const store = storage();
  try {
    store?.removeItem(DEV_UNLOCK_KEY);
  } catch {
    // Nothing to do: storage was unavailable, so nothing was held.
  }
}
