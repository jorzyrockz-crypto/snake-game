import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { LoadFileList, type LoadFileEntry } from './LoadFileList';

const plain = (html: string) => html.replace(/<!-- -->/g, '');
const has = (html: string, text: string) => plain(html).toLowerCase().includes(text.toLowerCase());
const noop = () => {};

const files: LoadFileEntry[] = [
  { key: 'a', label: 'boss-1-samurai-atlas.webp', status: 'done' },
  { key: 'b', label: 'boss-1-shrine-backdrop.webp', status: 'loading' },
  { key: 'c', label: 'demon-6-fire-armored-atlas.webp', status: 'failed' },
  { key: 'd', label: 'hana-ult.webp', status: 'queued' },
];

describe('boot checklist', () => {
  it('lists every file with its own state, not just the last one', () => {
    const html = renderToString(<LoadFileList files={files} title="Reading game files" />);
    files.forEach((file) => expect(has(html, file.label)).toBe(true));
    expect(has(html, 'loaded')).toBe(true);
    expect(has(html, 'reading…')).toBe(true);
    expect(has(html, 'failed')).toBe(true);
    expect(has(html, 'queued')).toBe(true);
  });

  it('counts what is ready and what failed', () => {
    const html = renderToString(<LoadFileList files={files} title="Reading game files" />);
    expect(has(html, '1/4 ready')).toBe(true);
    expect(has(html, '1 failed')).toBe(true);
  });

  it('offers a retry only when something failed', () => {
    const withFailure = renderToString(
      <LoadFileList files={files} title="Reading game files" onRetry={noop} />,
    );
    expect(has(withFailure, 'Retry 1 failed')).toBe(true);

    const clean = renderToString(
      <LoadFileList files={files.filter((file) => file.status !== 'failed')} title="Reading game files" onRetry={noop} />,
    );
    expect(has(clean, 'retry')).toBe(false);
    expect(has(clean, 'failed')).toBe(false);
  });

  it('says it is retrying instead of offering the button again', () => {
    const html = renderToString(
      <LoadFileList files={files} title="Reading game files" onRetry={noop} retrying />,
    );
    expect(has(html, 'Retrying 1 file…')).toBe(true);
  });

  it('marks each row with its state for the stylesheet', () => {
    const html = plain(renderToString(<LoadFileList files={files} title="Reading game files" />));
    expect(html).toContain('load-file is-done');
    expect(html).toContain('load-file is-loading');
    expect(html).toContain('load-file is-failed');
    expect(html).toContain('load-file is-queued');
  });
});
