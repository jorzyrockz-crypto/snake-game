export type KeybindAction =
  | 'moveLeft'
  | 'moveRight'
  | 'moveUp'
  | 'moveDown'
  | 'slash'
  | 'heavy'
  | 'skill1'
  | 'skill2'
  | 'skill3'
  | 'ultimate'
  | 'dash'
  | 'jump'
  | 'pause';

export type Keybindings = Record<KeybindAction, string>;

export interface KeybindMeta {
  action: KeybindAction;
  label: string;
  group: 'Movement' | 'Combat' | 'System';
}

export const KEYBIND_META: readonly KeybindMeta[] = [
  { action: 'moveUp', label: 'Move Up', group: 'Movement' },
  { action: 'moveDown', label: 'Move Down', group: 'Movement' },
  { action: 'moveLeft', label: 'Move Left', group: 'Movement' },
  { action: 'moveRight', label: 'Move Right', group: 'Movement' },
  { action: 'jump', label: 'Jump', group: 'Movement' },
  { action: 'dash', label: 'Dash', group: 'Movement' },
  { action: 'slash', label: 'Basic Attack', group: 'Combat' },
  { action: 'heavy', label: 'Heavy Slash', group: 'Combat' },
  { action: 'skill1', label: 'Skill 1', group: 'Combat' },
  { action: 'skill2', label: 'Skill 2', group: 'Combat' },
  { action: 'skill3', label: 'Skill 3', group: 'Combat' },
  { action: 'ultimate', label: 'Ultimate', group: 'Combat' },
  { action: 'pause', label: 'Pause', group: 'System' },
];

export const DEFAULT_KEYBINDINGS: Keybindings = {
  moveLeft: 'a',
  moveRight: 'd',
  moveUp: 'w',
  moveDown: 's',
  slash: 'j',
  heavy: 'l',
  skill1: 'u',
  skill2: 'i',
  skill3: 'o',
  ultimate: 'e',
  dash: 'shift',
  jump: ' ',
  pause: 'p',
};

/** Normalize a KeyboardEvent.key value into our stored keybind representation. */
export function normalizeKey(raw: string): string {
  if (raw === ' ') return ' ';
  const lower = raw.toLowerCase();
  if (lower === 'spacebar' || lower === 'space') return ' ';
  return lower;
}

/** Human-readable short keycap label for UI badges & settings buttons. */
export function formatKeyLabel(key: string): string {
  const k = normalizeKey(key);
  if (k === ' ') return 'Space';
  if (k === 'shift') return 'Shift';
  if (k === 'control') return 'Ctrl';
  if (k === 'alt') return 'Alt';
  if (k === 'meta') return 'Meta';
  if (k === 'enter') return 'Enter';
  if (k === 'tab') return 'Tab';
  if (k === 'arrowleft') return '←';
  if (k === 'arrowright') return '→';
  if (k === 'arrowup') return '↑';
  if (k === 'arrowdown') return '↓';
  if (k === 'escape') return 'Esc';
  if (k.length === 1) return k.toUpperCase();
  return k.charAt(0).toUpperCase() + k.slice(1);
}

/** Validate & merge untrusted persisted keybindings over defaults. */
export function sanitizeKeybindings(raw: unknown): Keybindings {
  const next: Keybindings = { ...DEFAULT_KEYBINDINGS };
  if (!raw || typeof raw !== 'object') return next;
  const record = raw as Record<string, unknown>;
  for (const meta of KEYBIND_META) {
    const val = record[meta.action];
    if (typeof val === 'string' && val.length > 0 && val.length <= 16) {
      const normalized = normalizeKey(val);
      if (normalized !== 'escape') {
        next[meta.action] = normalized;
      }
    }
  }
  return next;
}

/**
 * Rebind an action to `newKey`. If another action currently owns `newKey`,
 * swap their keys cleanly so no action is ever silently left unbound.
 */
export function rebindKey(current: Keybindings, action: KeybindAction, rawKey: string): Keybindings {
  const key = normalizeKey(rawKey);
  if (!key || key === 'escape' || key === 'unidentified') return current;
  const previousKey = current[action];
  if (previousKey === key) return current;
  const next: Keybindings = { ...current, [action]: key };
  for (const meta of KEYBIND_META) {
    if (meta.action !== action && current[meta.action] === key) {
      next[meta.action] = previousKey;
    }
  }
  return next;
}

/** Convenience map for checking whether a key is bound as any primary action. */
export function isKeyBound(bindings: Keybindings, key: string): boolean {
  const k = normalizeKey(key);
  return Object.values(bindings).includes(k);
}
