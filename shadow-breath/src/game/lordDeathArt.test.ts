// The Lord's defeat art: dedicated (not the Samurai's), present on disk, and on
// the same 512² / bottom-edge baseline convention as the other five lords so the
// procedural fall scene lands identically.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { BOSS_DEATH_SPRITES } from './config';

const RESOURCES = join(dirname(fileURLToPath(import.meta.url)), '../../public/resources');

function ascii(bytes: Uint8Array, start: number, end: number): string {
  return String.fromCharCode(...bytes.subarray(start, end));
}

/** Minimal WebP header read: RIFF/WEBP plus the VP8X or VP8 dimension fields. */
function webpSize(file: string): { width: number; height: number } | null {
  const bytes = readFileSync(join(RESOURCES, file));
  if (ascii(bytes, 0, 4) !== 'RIFF' || ascii(bytes, 8, 12) !== 'WEBP') return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const chunk = ascii(bytes, 12, 16);
  if (chunk === 'VP8X') {
    const width = 1 + (view.getUint8(24) | (view.getUint8(25) << 8) | (view.getUint8(26) << 16));
    const height = 1 + (view.getUint8(27) | (view.getUint8(28) << 8) | (view.getUint8(29) << 16));
    return { width, height };
  }
  if (chunk === 'VP8 ') {
    return {
      width: view.getUint16(26, true) & 0x3fff,
      height: view.getUint16(28, true) & 0x3fff,
    };
  }
  return null;
}

describe("the Lord's defeat art", () => {
  it('is his own, not the Samurai sprite he used to borrow', () => {
    expect(BOSS_DEATH_SPRITES.kurokage.file).toBe('lord1-death.webp');
    expect(BOSS_DEATH_SPRITES.kurokage.asset).toBe('lord1Death');
    expect(BOSS_DEATH_SPRITES.kurokage.file).not.toBe(BOSS_DEATH_SPRITES.samurai.file);
    // His styling stays his own either way.
    expect(BOSS_DEATH_SPRITES.kurokage.kanji).toBe('六印砕');
    expect(BOSS_DEATH_SPRITES.kurokage.primaryColor).not.toBe(BOSS_DEATH_SPRITES.samurai.primaryColor);
  });

  it('gives the Overlord his own frame too, so no boss shares defeat art', () => {
    expect(BOSS_DEATH_SPRITES.overlord.file).toBe('overlord-death.webp');
    expect(BOSS_DEATH_SPRITES.overlord.kanji).toBe('覇滅');
    const files = Object.values(BOSS_DEATH_SPRITES).map((spec) => spec.file);
    expect(new Set(files).size).toBe(files.length);
  });

  it('ships a 512² file for every lord that declares one', () => {
    for (const [bossId, spec] of Object.entries(BOSS_DEATH_SPRITES)) {
      const file = join(RESOURCES, spec.file);
      expect({ bossId, exists: existsSync(file) }).toEqual({ bossId, exists: true });
      expect({ bossId, size: webpSize(spec.file) })
        .toEqual({ bossId, size: { width: spec.width, height: spec.height } });
    }
  });
});
