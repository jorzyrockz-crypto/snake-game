// Survival and Boss Rush enter the game the same way: the panel *is* the loading
// screen. These pin the parts of that contract that are shared, so the two modes
// cannot drift into different gates, different ceilings or different sentences.
import { describe, expect, it } from 'vitest';
import {
  AUTO_ENTER_MS,
  MAX_DISPLAY_MS,
  MIN_DISPLAY_MS,
  entryDecoderLine,
  entryLoadCanEnter,
  entryLoadProgress,
  entryMeterLabel,
  type EntryCopy,
} from './entryLoader';
import { survivalLoadCanEnter as survivalGate, MIN_DISPLAY_MS as SURVIVAL_HOLD } from './SurvivalSelectorPanel';

const GAUNTLET: EntryCopy = {
  preparing: 'Preparing the gauntlet',
  loading: 'Loading Boss Rush…',
  readyWord: 'Boss',
  idleText: 'Reading boss files…',
};

describe('the entry gate, shared by every mode that loads itself', () => {
  it('opens only when the art is decoded AND the panel has been readable', () => {
    expect(entryLoadCanEnter(false, 5000)).toBe(false);
    expect(entryLoadCanEnter(true, 400)).toBe(false);
    expect(entryLoadCanEnter(true, MIN_DISPLAY_MS - 1)).toBe(false);
    expect(entryLoadCanEnter(true, MIN_DISPLAY_MS)).toBe(true);
  });

  it('is the same gate Survival has always used, not a copy of it', () => {
    expect(survivalGate).toBe(entryLoadCanEnter);
    expect(SURVIVAL_HOLD).toBe(MIN_DISPLAY_MS);
  });

  it('never claims 100% before the gate opens', () => {
    expect(entryLoadProgress(false, 1)).toBe(96);
    expect(entryLoadProgress(false, 0.4)).toBe(40);
    expect(entryLoadProgress(true, 1)).toBe(100);
  });

  it('keeps a hand-off beat after 100%, and a ceiling that cannot strand', () => {
    expect(AUTO_ENTER_MS).toBeGreaterThan(0);
    expect(AUTO_ENTER_MS).toBeLessThan(MIN_DISPLAY_MS);
    expect(MAX_DISPLAY_MS).toBeGreaterThanOrEqual(30_000);
  });
});

describe('the decoder line', () => {
  it('names the file being resolved, then counts what has landed', () => {
    expect(entryDecoderLine({ canEnter: false, revealed: 0, total: 9, idleText: GAUNTLET.idleText, readyWord: 'Boss' }))
      .toBe('Reading boss files…');
    expect(entryDecoderLine({
      canEnter: false, revealed: 0, total: 9, activeFile: 'boss-4-demon-god-atlas.webp',
      idleText: GAUNTLET.idleText, readyWord: 'Boss',
    })).toBe('Decoding boss-4-demon-god-atlas.webp…');
    expect(entryDecoderLine({
      canEnter: false, revealed: 3, total: 9, file: 'boss-4-demon-god-atlas.webp',
      idleText: GAUNTLET.idleText, readyWord: 'Boss',
    })).toBe('Decoding boss-4-demon-god-atlas.webp · 3/9');
  });

  it('speaks each mode’s own word at the end, not a shared one', () => {
    expect(entryDecoderLine({ canEnter: true, revealed: 9, total: 9, idleText: GAUNTLET.idleText, readyWord: 'Boss' }))
      .toBe('Boss ready · 9/9');
    expect(entryDecoderLine({ canEnter: true, revealed: 7, total: 7, idleText: 'Reading arena files…', readyWord: 'Arena' }))
      .toBe('Arena ready · 7/7');
  });

  it('never reports more landed files than the entry needs', () => {
    expect(entryDecoderLine({
      canEnter: false, revealed: 12, total: 9, file: 'a.webp',
      idleText: GAUNTLET.idleText, readyWord: 'Boss',
    })).toBe('Decoding a.webp · 9/9');
  });
});

describe('the pill label', () => {
  it('describes the decode until it is done, then the mode it is handing to', () => {
    expect(entryMeterLabel(false, GAUNTLET)).toBe('Preparing the gauntlet');
    expect(entryMeterLabel(true, GAUNTLET)).toBe('Loading Boss Rush…');
  });
});
