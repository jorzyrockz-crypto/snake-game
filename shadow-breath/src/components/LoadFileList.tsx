import { useEffect, useRef } from 'react';

export type LoadFileStatus = 'queued' | 'loading' | 'done';

export interface LoadFileEntry {
  key: string;
  /** Display name — usually the actual asset filename being read. */
  label: string;
  status: LoadFileStatus;
}

interface LoadFileListProps {
  files: LoadFileEntry[];
  title: string;
}

/**
 * Live readout of the files a loading screen is reading/decoding.
 * Cache hits still pass through the loader, so every file is listed even
 * when the whole batch settles in milliseconds.
 */
export function LoadFileList({ files, title }: LoadFileListProps) {
  const listRef = useRef<HTMLUListElement>(null);
  const doneCount = files.filter((file) => file.status === 'done').length;

  // Keep the most-recently touched file in view as the list updates.
  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [files]);

  return (
    <div className="load-files">
      <div className="load-files-head">
        <span>{title}</span>
        <span className="load-files-count" aria-label={`${doneCount} of ${files.length} files ready`}>
          {doneCount}/{files.length} ready
        </span>
      </div>
      <ul className="load-files-list" ref={listRef} aria-label={title}>
        {files.map((file) => (
          <li key={file.key} className={`load-file is-${file.status}`}>
            <span className="load-file-status" aria-hidden="true">
              {file.status === 'done' ? (
                '✓'
              ) : file.status === 'loading' ? (
                <span className="load-file-spinner" />
              ) : (
                '○'
              )}
            </span>
            <span className="load-file-name">{file.label}</span>
            <span className="load-file-state">
              {file.status === 'done' ? 'loaded' : file.status === 'loading' ? 'reading…' : 'queued'}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
