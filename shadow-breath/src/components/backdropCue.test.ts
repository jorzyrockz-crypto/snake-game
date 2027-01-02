// Any click that *closes* something has to make a sound — unless it is a real
// `<button>`, which the delegated pointerdown handler in App.tsx already covers.
//
// That is the actual invariant. Four close-on-click surfaces were silent for the
// same reason: they are `role="presentation"` divs (settings backdrop, stat sheet
// backdrop, world-map canvas, title feedback backdrop), and the delegated
// handler only matches `button / [role="tab"] / [role="button"] / a`. Nothing
// stopped a fifth from appearing, so this scans for close-on-click handlers and
// fails on any that are not buttons and do not play a cue.
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const DIR = dirname(fileURLToPath(import.meta.url));

/** Calls that dismiss or close a surface. */
const CLOSE_CALL = /onClose\(\)|set\w*Open\(false\)|setDrawerOpen\(false\)/;
/** An onClick body that plays a UI cue, however it reaches the audio manager. */
const CUE_CALL = /(?:onUiCue|audio\??\.uiCue|uiCue)\s*(?:\?\.)?\(/;
/** Elements the delegated pointerdown handler already plays a click for. */
const DELEGATED = /<button|role="tab"|role="button"|data-sfx=/;

interface Handler {
  file: string;
  line: number;
  body: string;
  closes: boolean;
  delegated: boolean;
  playsCue: boolean;
}

/**
 * Every `onClick={` in the components, with enough surrounding source to tell
 * what element it hangs off and what the handler does.
 */
function findHandlers(): Handler[] {
  const found: Handler[] = [];
  for (const entry of readdirSync(DIR)) {
    if (!entry.endsWith('.tsx')) continue;
    const lines = readFileSync(join(DIR, entry)).toString().split('\n');
    for (let i = 0; i < lines.length; i += 1) {
      if (!lines[i].includes('onClick={')) continue;
      // The element's opening tag starts a few lines above the handler.
      const tagStart = Math.max(0, i - 8);
      const tag = lines.slice(tagStart, i + 1).join('\n');
      // The handler body runs until the braces balance out (approximated).
      const body = lines.slice(i, i + 10).join('\n');
      found.push({
        file: entry,
        line: i + 1,
        body,
        closes: CLOSE_CALL.test(body),
        delegated: DELEGATED.test(tag),
        playsCue: CUE_CALL.test(body),
      });
    }
  }
  return found;
}

describe('close-on-click surfaces always play a cue', () => {
  const handlers = findHandlers();

  it('scans a meaningful number of click handlers', () => {
    // Guards the guard: a scanner that stops matching would pass vacuously.
    expect(handlers.length).toBeGreaterThan(150);
  });

  it('finds every close-on-click surface it is meant to guard', () => {
    // Named explicitly so a rename that drops one out of the scan is loud.
    const closing = handlers.filter((h) => h.closes && !h.delegated);
    const files = new Set(closing.map((h) => h.file));
    for (const expected of [
      'SettingsOverlay.tsx',
      'StatsAllocationOverlay.tsx',
      'WorldMapPanel.tsx',
      'TitleScreen.tsx',
      'ArmoryOverlay.tsx',
      'PetSanctuaryOverlay.tsx',
    ]) {
      expect({ expected, scanned: files.has(expected) }).toEqual({ expected, scanned: true });
    }
  });

  it('plays a cue from every non-button close-on-click handler', () => {
    handlers
      .filter((h) => h.closes && !h.delegated)
      .forEach((h) => {
        expect({ file: h.file, line: h.line, playsCue: h.playsCue }).toEqual({
          file: h.file,
          line: h.line,
          playsCue: true,
        });
      });
  });

  it('uses the dismiss cue when a surface actually closes', () => {
    // `dismiss` is the closing whoosh; a surface that closes should not reach
    // for `press` (a tactile tick) or a combat sound instead.
    handlers
      .filter((h) => h.closes && !h.delegated && /dismiss/.test(h.body) === false)
      .forEach((h) => {
        expect({ file: h.file, line: h.line, cue: /dismiss/.test(h.body) }).toEqual({
          file: h.file,
          line: h.line,
          cue: true,
        });
      });
  });
});

describe('ResultsScreen tap-to-skip plays a cue', () => {
  const src = readFileSync(join(DIR, 'ResultsScreen.tsx')).toString();
  const handler = src.match(/onClick=\{\(\) => \{[\s\S]*?animSkipped[\s\S]*?\}\}/)?.[0] ?? '';

  it('plays the tactile tick, not a dismiss — the screen is not closing', () => {
    expect(handler).toMatch(/uiCue\('press'\)/);
    expect(handler).not.toMatch(/uiCue\('dismiss'\)/);
  });

  it('stays silent once the reveal has already been skipped', () => {
    // A second tap must not stack a cue on a gesture that does nothing.
    const guard = handler.indexOf('if (animSkipped) return;');
    expect(guard).toBeGreaterThan(-1);
    expect(guard).toBeLessThan(handler.indexOf("uiCue('press')"));
  });
});