import { useEffect, useRef, useState } from 'react';
import type { AssetLibrary, DownloadProgress } from '../game/assets';
import type { UiCue } from '../audio';
import {
  dismissAppUpdate,
  getDismissedUpdateFingerprint,
  onAppUpdateAvailable,
  startAppUpdateChecks,
} from '../swRegister';

const RING_R = 9;
const RING_C = 2 * Math.PI * RING_R;
const READY_FLASH_MS = 2600;

interface DownloadIndicatorProps {
  assets: AssetLibrary;
  /** Hidden during battle — an update noticed mid-run is queued and surfaces back in the menus. */
  inBattle: boolean;
  /** Tactile cue callback — the restart pill opts out of the delegated click. */
  onUiCue?: (cue: UiCue, value?: number) => void;
}

/**
 * Quiet status pill (bottom-center, above the dock / bottomline):
 *  - Background art downloads: progress ring + % while downloading, then a
 *    brief "Art ready" confirmation when a burst finishes.
 *  - App updates: "New version available" + Restart when the live build's
 *    bundle fingerprint differs from the running page. Never auto-reloads —
 *    the player chooses when (pull-to-refresh is disabled by design).
 * Hidden entirely during battle so it never distracts or invites a mid-run restart.
 */
export function DownloadIndicator({ assets, inBattle, onUiCue }: DownloadIndicatorProps) {
  const [progress, setProgress] = useState<DownloadProgress>({ active: false, done: 0, total: 0, firstWaveDone: false });
  const [justFinished, setJustFinished] = useState(false);
  const [updateFingerprint, setUpdateFingerprint] = useState<string | null>(null);
  const wasActiveRef = useRef(false);
  const flashTimerRef = useRef<number | undefined>(undefined);

  useEffect(() => assets.onDownloadProgress(setProgress), [assets]);

  useEffect(() => {
    startAppUpdateChecks();
    return onAppUpdateAvailable((fingerprint) => {
      if (getDismissedUpdateFingerprint() !== fingerprint) setUpdateFingerprint(fingerprint);
    });
  }, []);

  useEffect(() => {
    const wasActive = wasActiveRef.current;
    wasActiveRef.current = progress.active;
    if (progress.active) {
      setJustFinished(false);
    } else if (wasActive && progress.total > 0 && progress.done > 0) {
      setJustFinished(true);
      window.clearTimeout(flashTimerRef.current);
      flashTimerRef.current = window.setTimeout(() => setJustFinished(false), READY_FLASH_MS);
    }
  }, [progress]);

  useEffect(() => () => window.clearTimeout(flashTimerRef.current), []);

  if (inBattle) return null;

  const pct = progress.total > 0
    ? Math.min(100, Math.round((progress.done / progress.total) * 100))
    : 0;

  if (updateFingerprint) {
    return (
      <div className="dl-pill dl-pill-update" role="status">
        <span>New version available</span>
        <button
          type="button"
          className="dl-pill-action"
          data-sfx="custom"
          onClick={() => {
            // The blip needs a frame before the page tears down the audio graph.
            onUiCue?.('retry');
            window.setTimeout(() => window.location.reload(), 120);
          }}
        >
          Restart
        </button>
        <button
          type="button"
          className="dl-pill-dismiss"
          aria-label="Dismiss update reminder"
          onClick={() => {
            dismissAppUpdate(updateFingerprint);
            setUpdateFingerprint(null);
          }}
        >
          ×
        </button>
      </div>
    );
  }

  if (progress.active) {
    return (
      <div className="dl-pill" aria-hidden="true">
        <svg className="dl-ring" width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
          <circle cx="11" cy="11" r={RING_R} fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="2.5" />
          <circle
            cx="11" cy="11" r={RING_R} fill="none" stroke="#7dd3fc" strokeWidth="2.5"
            strokeLinecap="round" strokeDasharray={RING_C}
            strokeDashoffset={RING_C * (1 - pct / 100)}
            transform="rotate(-90 11 11)"
          />
        </svg>
        <span>Downloading art… {pct}%</span>
      </div>
    );
  }

  if (justFinished) {
    return (
      <div className="dl-pill dl-pill-ready" role="status">
        <span className="dl-check" aria-hidden="true">✓</span>
        <span>Art ready</span>
      </div>
    );
  }

  return null;
}
