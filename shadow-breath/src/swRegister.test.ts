import { describe, expect, it } from 'vitest';
import { bundleFingerprintFromHtml, currentBundleFingerprint } from './swRegister';

/**
 * Update detection compares the live index.html bundle fingerprint against
 * the running page. These tests pin the pure extraction logic (including
 * CSS-only deploys, which change only the stylesheet hash).
 */

function htmlWith(jsHash: string, cssHash: string): string {
  return [
    '<!doctype html><html><head>',
    `<link rel="stylesheet" crossorigin href="./assets/index-${cssHash}.css">`,
    `</head><body><script type="module" crossorigin src="./assets/index-${jsHash}.js"></script></body></html>`,
  ].join('');
}

describe('bundleFingerprintFromHtml', () => {
  it('extracts JS and CSS bundle hashes', () => {
    expect(bundleFingerprintFromHtml(htmlWith('AbC123', 'XyZ789'))).toBe('AbC123.XyZ789');
  });

  it('identical HTML produces an identical fingerprint (no update)', () => {
    expect(bundleFingerprintFromHtml(htmlWith('same1', 'same2')))
      .toBe(bundleFingerprintFromHtml(htmlWith('same1', 'same2')));
  });

  it('a JS change alone changes the fingerprint', () => {
    expect(bundleFingerprintFromHtml(htmlWith('newJS', 'same2')))
      .not.toBe(bundleFingerprintFromHtml(htmlWith('oldJS', 'same2')));
  });

  it('a CSS-only change alone changes the fingerprint', () => {
    expect(bundleFingerprintFromHtml(htmlWith('same1', 'newCSS')))
      .not.toBe(bundleFingerprintFromHtml(htmlWith('same1', 'oldCSS')));
  });

  it('returns null for unhashed HTML (dev server entry)', () => {
    expect(bundleFingerprintFromHtml('<script type="module" src="/src/main.tsx"></script>')).toBeNull();
  });
});

describe('currentBundleFingerprint', () => {
  it('returns null when there is no DOM document', () => {
    expect(currentBundleFingerprint()).toBeNull();
  });
});
