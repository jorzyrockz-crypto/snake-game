// The UI crests are cut-outs, not plates. `crest-abyss` shipped as a 2048² opaque
// RGB WebP — its black plate drew as a black box in the Chapter VII card — so the
// rule is now checked instead of remembered: every crest in `ui/` must carry an
// alpha channel (VP8X ALPHA flag, or an explicit ALPH chunk).
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const UI_DIR = join(dirname(fileURLToPath(import.meta.url)), '../../public/resources/ui');

const ascii = (bytes: Uint8Array, start: number, end: number) =>
  String.fromCharCode(...bytes.subarray(start, end));

/** True when the WebP's VP8X flags byte has the alpha bit, or an ALPH chunk exists. */
function hasAlpha(file: string): boolean {
  const bytes = readFileSync(file);
  if (ascii(bytes, 0, 4) !== 'RIFF' || ascii(bytes, 8, 12) !== 'WEBP') {
    throw new Error(`${file} is not a WebP`);
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let pos = 12;
  while (pos + 8 <= bytes.length) {
    const fourcc = ascii(bytes, pos, pos + 4);
    const size = view.getUint32(pos + 4, true);
    if (fourcc === 'ALPH') return true;
    if (fourcc === 'VP8X') {
      // Flag byte follows the fourcc + size: 2 reserved, 3 width-1, 3 height-1, flags.
      return (bytes[pos + 8]! & 0x10) !== 0;
    }
    pos += 8 + size + (size & 1);
  }
  return false;
}

describe('UI crest assets', () => {
  const crests = readdirSync(UI_DIR).filter((name) => name.startsWith('crest-') && name.endsWith('.webp'));

  it('exist for every difficulty plus the Abyss', () => {
    expect(crests).toEqual(expect.arrayContaining([
      'crest-abyss.webp',
      'crest-hell.webp',
      'crest-normal.webp',
    ]));
  });

  it.each(crests)('%s is a transparent cut-out', (name) => {
    expect(hasAlpha(join(UI_DIR, name))).toBe(true);
  });

  it('keeps the Abyss crest light enough to draw on a 56px card', () => {
    const bytes = readFileSync(join(UI_DIR, 'crest-abyss.webp')).byteLength;
    expect(bytes).toBeLessThan(400 * 1024);
  });
});
