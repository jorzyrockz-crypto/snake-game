import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BACKGROUNDS, STAGE_DEFINITIONS, backdropForStage } from './config';

/**
 * Stage 3 (Dragon-Oni) used to borrow Stage 1's shrine art through
 * `artFallback`, so two bosses shared one arena and differed by accent only.
 * This pins his own backdrop: the wiring, the shipped files at their declared
 * sizes (plus the phone twin), and that no two stages point at the same art.
 */

/** Pixel dimensions straight out of a WebP header (VP8 / VP8L / VP8X). */
function webpDims(path: string): { width: number; height: number; fourcc: string } {
  const bytes = readFileSync(path);
  const fourcc = String.fromCharCode(...bytes.subarray(12, 16));
  const view = new DataView(bytes.buffer as ArrayBuffer, bytes.byteOffset, bytes.byteLength);
  if (fourcc === 'VP8 ') {
    return {
      width: view.getUint16(26, true) & 0x3fff,
      height: view.getUint16(28, true) & 0x3fff,
      fourcc,
    };
  }
  if (fourcc === 'VP8L') {
    const bits = view.getUint32(21, true);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1, fourcc };
  }
  if (fourcc === 'VP8X') {
    const width = view.getUint8(24) | (view.getUint8(25) << 8) | (view.getUint8(26) << 16);
    const height = view.getUint8(27) | (view.getUint8(28) << 8) | (view.getUint8(29) << 16);
    return { width: width + 1, height: height + 1, fourcc };
  }
  return { width: 0, height: 0, fourcc };
}

describe('Dragon-Oni stage backdrop (Stage 3)', () => {
  const resources = join(dirname(fileURLToPath(import.meta.url)), '../../public/resources');

  it('takes over Stage 3 with his own storm-peak backdrop and no art fallback', () => {
    const stage = STAGE_DEFINITIONS[2];
    expect(stage).toMatchObject({
      stage: 3,
      name: 'Moonlit Dragon-Peak Temple',
      backdrop: 'dragonPeak',
      boss: 'dragononi',
      bossTitle: 'Dragon-Oni, Warlord of the Cursed Storm',
    });
    expect(stage.artFallback).toBeUndefined();
    expect(BACKGROUNDS.dragonPeak).toMatchObject({
      file: 'boss-3-dragon-peak-backdrop.webp',
      width: 1920,
      height: 1080,
    });
    expect(backdropForStage(3).file).toBe('boss-3-dragon-peak-backdrop.webp');
  });

  it('ships the art at the declared size, with a phone twin at two thirds', () => {
    const desktop = join(resources, BACKGROUNDS.dragonPeak.file);
    const mobile = join(resources, 'boss-3-dragon-peak-backdrop-mobile.webp');
    expect(existsSync(desktop)).toBe(true);
    expect(existsSync(mobile)).toBe(true);

    const full = webpDims(desktop);
    expect(full).toMatchObject({ width: 1920, height: 1080 });
    // Lossy VP8, not lossless VP8L — the encode budget lives in assets.test.ts.
    expect(full.fourcc).toBe('VP8 ');

    // Phones and tablets load the -mobile twin at 2/3 (see registerBackdrop).
    const phone = webpDims(mobile);
    expect(phone).toMatchObject({ width: 1280, height: 720 });
    expect(phone.fourcc).toBe('VP8 ');
    expect(readFileSync(mobile).length).toBeLessThan(readFileSync(desktop).length);
  });

  it('is the only stage on that art — no two stages share a backdrop file', () => {
    const files = STAGE_DEFINITIONS.map((stage) => BACKGROUNDS[stage.backdrop].file);
    expect(new Set(files).size).toBe(STAGE_DEFINITIONS.length);
  });
});