import { useEffect } from 'react';
import { assetUrl } from '../game/assets';
import { LoadFileList, type LoadFileEntry } from './LoadFileList';

interface BootLoadingScreenProps {
  files: LoadFileEntry[];
  progress: number;
  /** Lift the boot hold early — only honoured once every file is read. */
  onSkip?: () => void;
}

/**
 * App-start loading screen: lists each boot file as it's read from network
 * or cache, so launching the game always shows what's loading — even when
 * the service-worker cache makes it near-instant.
 */
export function BootLoadingScreen({ files, progress, onSkip }: BootLoadingScreenProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(progress)));
  const ready = clamped >= 100;

  useEffect(() => {
    if (!ready || !onSkip) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Enter' || event.key === 'Escape') {
        event.preventDefault();
        onSkip();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [ready, onSkip]);

  return (
    <div
      className={`boot-loading${ready ? ' is-ready' : ''}`}
      role="dialog"
      aria-label="Shadow Breath loading"
      onClick={() => {
        if (ready) onSkip?.();
      }}
    >
      <div
        className="boot-bg"
        style={{ backgroundImage: `url("${assetUrl('splash-screen.webp')}")` }}
        aria-hidden="true"
      />
      <div className="boot-veil" aria-hidden="true" />
      <div className="boot-inner">
        <div className="boot-kicker">Shadow Breath</div>
        <h1 className="boot-title">Entering the Frontier</h1>
        <LoadFileList files={files} title="Reading game files" />
        <div className="boot-bar-row">
          <div
            className="boot-track"
            role="progressbar"
            aria-valuenow={clamped}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Game loading progress"
          >
            <span className="boot-track-fill" style={{ width: `${clamped}%` }} />
          </div>
          <div className="boot-percent">{clamped}%</div>
        </div>
        <div className="boot-status" aria-live="polite">
          {ready ? 'Tap or press Enter to continue' : 'Preparing the frontier…'}
        </div>
      </div>
    </div>
  );
}
