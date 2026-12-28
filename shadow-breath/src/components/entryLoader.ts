import { useCallback, useEffect, useRef, useState } from 'react';
import type { AssetLibrary } from '../game/assets';

/**
 * The two modes that enter the game through their own panel — Survival's arena
 * ladder and Boss Rush's gauntlet rail — hold the same contract with the player:
 * press the pill and the panel *becomes* the loading screen, decoding the art the
 * run needs before it starts. These are that contract, in one place, so the two
 * modes cannot drift into different timings or different promises.
 */

/** Long enough to read the line under the pill, even on a warm cache. */
export const MIN_DISPLAY_MS = 1800;
/** Never strand the player on the menu: the ceiling the entrance screen had. */
export const MAX_DISPLAY_MS = 30_000;
/** At 100% the meter hands off; this is the beat before the arena appears. */
export const AUTO_ENTER_MS = 650;
/** Filenames are revealed one at a time, at this pace. */
const FILE_REVEAL_MS = 140;

/** The gate, kept pure so it can be asserted without a DOM: the panel may only
 *  hand off once this entry's art has decoded AND the panel has been on screen
 *  long enough to read. */
export function entryLoadCanEnter(ready: boolean, elapsedMs: number): boolean {
  return ready && elapsedMs >= MIN_DISPLAY_MS;
}

/** The pill's fill. Capped below 100 until the gate opens, so it cannot claim
 *  readiness the decode has not delivered. */
export function entryLoadProgress(canEnter: boolean, decoded: number): number {
  return canEnter ? 100 : Math.min(96, Math.round(decoded * 100));
}

/** The pill's label. At 100% it stops describing the decode and starts describing
 *  the hand-off. */
export function entryMeterLabel(canEnter: boolean, copy: EntryCopy): string {
  return canEnter ? copy.loading : copy.preparing;
}

/**
 * The decoder line under the pill: which file is being resolved, and how far in we
 * are. Pure, because this is the one string that must never lie about what the
 * game is doing.
 */
export function entryDecoderLine(args: {
  canEnter: boolean;
  revealed: number;
  total: number;
  file?: string;
  activeFile?: string | null;
  /** What is ready at the end: `Arena ready · 7/7`. */
  readyWord: string;
  /** What we are reading before the first filename lands. */
  idleText: string;
}): string {
  if (args.canEnter) return `${args.readyWord} ready · ${args.total}/${args.total}`;
  if (args.file) return `Decoding ${args.file} · ${Math.min(args.revealed, args.total)}/${args.total}`;
  if (args.activeFile) return `Decoding ${args.activeFile}…`;
  return args.idleText;
}

/** The two strings each mode writes for itself; the mechanics are shared. */
export interface EntryCopy {
  preparing: string;
  loading: string;
  readyWord: string;
  idleText: string;
}

export interface EntryLoader {
  loading: boolean;
  /** Begin loading. Idempotent while a load is in flight. */
  start: () => void;
  /** Hand off now (the ready pill). Fires once, whatever asked first. */
  enter: () => void;
  /** Back out without starting (Escape, or the back link). */
  cancel: () => void;
  canEnter: boolean;
  /** 0–100, the pill's fill. */
  progress: number;
  /** Files settled so far, and how many this entry needs. */
  revealed: number;
  total: number;
  /** The settled filename to name in the readout, if one has landed. */
  file?: string;
  /** The file being resolved right now, for the first beat of a cold load. */
  activeFile: string | null;
}

/**
 * Drives one panel's entry: decode → hold → hand off, with the same 30 s ceiling
 * and the same Escape escape hatch in both modes.
 *
 * `entries` is read through a ref on purpose: it is derived from the selection,
 * which cannot change while a load is in flight, and putting a freshly-built
 * array in the deps would restart the decode on every render.
 */
export function useEntryLoader(args: {
  assets: AssetLibrary;
  entries: Array<{ key: string; weight: number }>;
  /** Start the run. Fired by the gate, the pill, or the ceiling — once. */
  onEnter: () => void;
}): EntryLoader {
  const { assets, entries, onEnter } = args;
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);
  const [decoded, setDecoded] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [shownFiles, setShownFiles] = useState<string[]>([]);
  const [revealed, setRevealed] = useState(0);
  const [activeFile, setActiveFile] = useState<string | null>(null);

  const startRef = useRef(0);
  const enteredRef = useRef(false);
  const seenRef = useRef<Set<string>>(new Set());
  const entriesRef = useRef(entries);
  entriesRef.current = entries;
  const enterRef = useRef(onEnter);
  enterRef.current = onEnter;

  const total = new Set(entries.map((entry) => entry.key)).size;

  const enter = useCallback(() => {
    if (enteredRef.current) return;
    enteredRef.current = true;
    enterRef.current();
  }, []);

  const start = useCallback(() => {
    enteredRef.current = false;
    setLoading(true);
  }, []);

  const cancel = useCallback(() => {
    setLoading(false);
    setReady(false);
    setDecoded(0);
    setElapsed(0);
    setShownFiles([]);
    setRevealed(0);
    setActiveFile(null);
    enteredRef.current = false;
  }, []);

  useEffect(() => {
    if (!loading) return;
    let cancelled = false;
    startRef.current = Date.now();
    enteredRef.current = false;
    seenRef.current = new Set();
    setReady(false);
    setDecoded(0);
    setElapsed(0);
    setShownFiles([]);
    setRevealed(0);
    setActiveFile(null);

    void assets
      .ensureDecoded(
        entriesRef.current,
        (value) => {
          if (!cancelled) setDecoded(value);
        },
        (key, file, status) => {
          if (cancelled) return;
          if (status === 'loading') {
            setActiveFile(file);
            return;
          }
          if (seenRef.current.has(key)) return;
          seenRef.current.add(key);
          setShownFiles((prev) => [...prev, file]);
        },
      )
      .then(() => {
        if (!cancelled) setReady(true);
      });

    const tick = window.setInterval(() => setElapsed(Date.now() - startRef.current), 90);
    // Never strand the player on the menu: the same 30s ceiling the entrance had.
    const ceiling = window.setTimeout(() => {
      if (!cancelled) enter();
    }, MAX_DISPLAY_MS);
    return () => {
      cancelled = true;
      window.clearInterval(tick);
      window.clearTimeout(ceiling);
    };
  }, [loading, assets, enter]);

  // Reveal settled files one at a time: on a warm cache they all land in the same
  // frame, and a decoder that does not tick is not a decoder.
  useEffect(() => {
    if (revealed >= shownFiles.length) return;
    const timer = window.setTimeout(() => setRevealed((count) => count + 1), FILE_REVEAL_MS);
    return () => window.clearTimeout(timer);
  }, [shownFiles.length, revealed]);

  const canEnter = entryLoadCanEnter(ready, elapsed);

  useEffect(() => {
    if (!loading || !canEnter) return;
    const timer = window.setTimeout(enter, AUTO_ENTER_MS);
    return () => window.clearTimeout(timer);
  }, [loading, canEnter, enter]);

  // Escape backs out of loading without starting; the menu's own handler (which
  // closes the panel) must not also fire.
  useEffect(() => {
    if (!loading) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      cancel();
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [loading, cancel]);

  return {
    loading,
    start,
    enter,
    cancel,
    canEnter,
    progress: entryLoadProgress(canEnter, decoded),
    revealed,
    total,
    file: revealed > 0 ? shownFiles[revealed - 1] : undefined,
    activeFile,
  };
}
