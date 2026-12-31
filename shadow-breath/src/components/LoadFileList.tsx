import { memo, useEffect, useRef } from 'react';

export type LoadFileStatus = 'queued' | 'loading' | 'done' | 'failed';

export interface LoadFileEntry {
  key: string;
  /** Display name — usually the actual asset filename being read. */
  label: string;
  status: LoadFileStatus;
}

interface LoadFileListProps {
  files: LoadFileEntry[];
  title: string;
  /** Offered when anything failed, so a bad download is retryable by hand. */
  onRetry?: () => void;
  retrying?: boolean;
}

const STATUS_TEXT: Record<LoadFileStatus, string> = {
  queued: 'queued',
  loading: 'reading…',
  done: 'loaded',
  failed: 'failed',
};

/**
 * Live readout of the files a loading screen is reading/decoding.
 *
 * Cache hits still pass through the loader, so every file is listed even when the
 * whole batch settles in milliseconds. Files that never arrive say `failed` and
 * stay in the list — a boot screen that silently swallows a failure cannot tell
 * the player (or us) why the game looks wrong afterwards.
 */
const LoadFileRow = memo(function LoadFileRow({ file }: { file: LoadFileEntry }) {
  return (
    <li className={`load-file is-${file.status}`}>
      <span className="load-file-status" aria-hidden="true">
        {file.status === 'done' ? (
          '✓'
        ) : file.status === 'loading' ? (
          <span className="load-file-spinner" />
        ) : file.status === 'failed' ? (
          '✕'
        ) : (
          '○'
        )}
      </span>
      <span className="load-file-name">{file.label}</span>
      <span className="load-file-state">{STATUS_TEXT[file.status]}</span>
    </li>
  );
});

export function LoadFileList({ files, title, onRetry, retrying = false }: LoadFileListProps) {
  const listRef = useRef<HTMLUListElement>(null);
  const followRef = useRef(true);
  const doneCount = files.filter((file) => file.status === 'done').length;
  const failed = files.filter((file) => file.status === 'failed');

  // Follow the newest rows only while the reader is pinned to the bottom.
  // Snapping scrollTop on every one of ~270 rapid boot updates yanked the
  // list back down even while the player had scrolled up to inspect a
  // failure — a strobing panel on the title screen.
  useEffect(() => {
    const list = listRef.current;
    if (list && followRef.current) list.scrollTop = list.scrollHeight;
  }, [files]);

  const handleScroll = () => {
    const list = listRef.current;
    if (!list) return;
    followRef.current = list.scrollHeight - list.scrollTop - list.clientHeight < 48;
  };

  return (
    <div className="load-files">
      <div className="load-files-head">
        <span>{title}</span>
        <span className="load-files-count" aria-label={`${doneCount} of ${files.length} files ready`}>
          {doneCount}/{files.length} ready
          {failed.length > 0 && <span className="load-files-failed"> · {failed.length} failed</span>}
        </span>
      </div>
      <ul className="load-files-list" ref={listRef} aria-label={title} onScroll={handleScroll}>
        {files.map((file) => (
          <LoadFileRow key={file.key} file={file} />
        ))}
      </ul>
      {failed.length > 0 && onRetry && (
        <button type="button" className="load-files-retry" data-sfx="toggle" disabled={retrying} onClick={onRetry}>
          {retrying ? `Retrying ${failed.length} file${failed.length === 1 ? '' : 's'}…` : `Retry ${failed.length} failed`}
        </button>
      )}
    </div>
  );
}
