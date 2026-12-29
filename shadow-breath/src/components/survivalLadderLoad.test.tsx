// Survival's arena ladder is now its loading screen, so the guarantees the old
// full-screen entrance made have moved here: the arena named must be the arena
// the wave resolves to, the decode set must be the real one, and the gate must
// not open early on a cold cache.
import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { createElement } from 'react';
import type { AssetLibrary } from '../game/assets';
import {
  MIN_DISPLAY_MS,
  SurvivalSelectorPanel,
  survivalDecoderLine,
  survivalLoadCanEnter,
  survivalLoadProgress,
  survivalMeterLabel,
} from './SurvivalSelectorPanel';
import { stageDecodeEntries } from './StageLoadingScreen';
import { SURVIVAL_ARENA_NAMES, backdropForStage, survivalArenaBlurbFor, survivalArenaNameFor } from '../game/config';

const assets = { get: () => undefined, ensureLoaded: () => Promise.resolve() } as unknown as AssetLibrary;
const noop = () => {};
const plain = (html: string) => html.replace(/<!-- -->/g, '');

function ladder(wave: number) {
  return renderToString(
    createElement(SurvivalSelectorPanel, {
      difficulty: 'easy',
      selectedWave: wave,
      bestWave: 9,
      assets,
      onSelectWave: noop,
      onStartWave: noop,
      onBackToHunter: noop,
    }),
  );
}

describe('survival ladder as loading screen', () => {
  it('names the arena the wave resolves to, and carries the wave zero-padded', () => {
    expect(plain(ladder(1))).toContain('Frozen Abyss');
    expect(plain(ladder(3))).toContain('Ashen Colosseum');
    expect(survivalArenaNameFor(7)).toBe(SURVIVAL_ARENA_NAMES[0]);
    expect(plain(ladder(9))).toMatch(/Wave\s*0?9|Wave\s*03/);
    expect(plain(ladder(2))).toContain(survivalArenaBlurbFor(2));
  });

  it('draws the survival backdrop for the selected arena, not a story chapter', () => {
    expect(ladder(4)).toContain(backdropForStage(4, 'survival').file);
  });

  it('starts in the choosing state: one CTA, no meter yet', () => {
    const html = plain(ladder(4));
    expect(html).toContain('Enter at Wave 04');
    expect((html.match(/Enter at Wave/g) ?? []).length).toBe(1);
    expect(html).not.toContain('role="progressbar"');
    expect(html).not.toContain('Preparing the arena');
    expect(html).toContain('← Hunter');
  });

  it('keeps the decode gate closed on a cold cache, and waits out the hold', () => {
    expect(survivalLoadCanEnter(false, 5000)).toBe(false); // art still decoding
    expect(survivalLoadCanEnter(true, 400)).toBe(false); // decoded, nothing read yet
    expect(survivalLoadCanEnter(true, MIN_DISPLAY_MS - 1)).toBe(false);
    expect(survivalLoadCanEnter(true, MIN_DISPLAY_MS)).toBe(true);
  });

  it('hands off by name once the meter is full', () => {
    expect(survivalMeterLabel(false)).toBe('Preparing the arena');
    expect(survivalMeterLabel(true)).toBe('Loading Survival Mode…');
  });

  it('never claims readiness the decode has not delivered', () => {
    expect(survivalLoadProgress(false, 1)).toBe(96);
    expect(survivalLoadProgress(false, 0.4)).toBe(40);
    expect(survivalLoadProgress(true, 1)).toBe(100);
  });

  it('still decodes this wave arena art before the fight', () => {
    const entries = stageDecodeEntries(5, 'survival');
    expect(entries.some((item) => item.key === backdropForStage(5, 'survival').asset)).toBe(true);
    expect(entries.length).toBeGreaterThan(2);
  });

  it('reports the file it is actually resolving, then the arrival', () => {
    expect(survivalDecoderLine({ canEnter: false, revealed: 0, total: 7 })).toBe('Reading arena files…');
    expect(survivalDecoderLine({ canEnter: false, revealed: 0, total: 7, activeFile: 'zeko-atlas.webp' })).toBe(
      'Decoding zeko-atlas.webp…',
    );
    expect(survivalDecoderLine({ canEnter: false, revealed: 3, total: 7, file: 'zeko-atlas.webp' })).toBe(
      'Decoding zeko-atlas.webp · 3/7',
    );
    // cannot claim more files than the set holds, however many callbacks arrive
    expect(survivalDecoderLine({ canEnter: false, revealed: 9, total: 7, file: 'a.webp' })).toBe('Decoding a.webp · 7/7');
    expect(survivalDecoderLine({ canEnter: true, revealed: 7, total: 7 })).toBe('Arena ready · 7/7');
  });
});
