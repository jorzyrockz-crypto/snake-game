// Survival's entrance screen. Three things must hold and none of them are
// cosmetic: the arena it names must be the arena the wave resolves to, the hunter
// on the card must be the hunter in the run, and the decode gate must not open
// early on a cold cache.
import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { createElement } from 'react';
import { SurvivalEntryScreen, survivalEntryCanEnter } from './SurvivalEntryScreen';
import { stageDecodeEntries } from './StageLoadingScreen';
import { CHARACTERS, SURVIVAL_ARENA_NAMES, backdropForStage, survivalArenaNameFor } from '../game/config';

const never = undefined as never;
const noop = () => {};

function entry(wave: number, char: 'zeko' | 'ren' = 'zeko') {
  return renderToString(createElement(SurvivalEntryScreen, {
    wave,
    char,
    difficulty: 'easy',
    assets: never,
    audio: never,
    ambientParticles: 'full',
    onEnter: noop,
    onCancel: noop,
  }));
}

describe('survival entrance', () => {
  it('names the arena the wave actually resolves to', () => {
    expect(entry(1)).toContain('Frozen Abyss');
    expect(entry(2)).toContain('Tempest Bridge');
    expect(entry(3)).toContain('Ashen Colosseum');
    // Six arenas, then it cycles - wave 7 is Frozen Abyss again.
    expect(survivalArenaNameFor(7)).toBe(SURVIVAL_ARENA_NAMES[0]);
    expect(entry(7)).toContain('Frozen Abyss');
  });

  it('shows the hunter entering, not a boss', () => {
    expect(entry(1, 'zeko')).toContain(CHARACTERS.zeko.name);
    expect(entry(1, 'zeko')).toContain(CHARACTERS.zeko.className);
    expect(entry(1, 'ren')).toContain(CHARACTERS.ren.name);
    expect(entry(1, 'ren')).not.toContain(CHARACTERS.zeko.name);
  });

  it('draws the survival backdrop for the wave, not a story chapter', () => {
    const html = entry(4);
    expect(html).toContain(backdropForStage(4, 'survival').file);
  });

  it('carries the wave number, zero-padded, where a chapter numeral used to be', () => {
    // SSR splits the text nodes around the interpolation, hence the loose match.
    expect(entry(9)).toMatch(/Wave\s*(<!-- -->)?09/);
    expect(entry(1)).toMatch(/Wave\s*(<!-- -->)?01/);
  });

  it('keeps the decode gate: no entry before the art is ready, or before the hold', () => {
    expect(survivalEntryCanEnter(false, 5000)).toBe(false); // cold cache, art still loading
    expect(survivalEntryCanEnter(true, 400)).toBe(false); // decoded, but nothing read yet
    expect(survivalEntryCanEnter(true, 1500)).toBe(true);
  });

  it('still decodes this wave arena art before the fight', () => {
    const entries = stageDecodeEntries(5, 'survival');
    const backdropKey = backdropForStage(5, 'survival').asset;
    expect(entries.some((item) => item.key === backdropKey)).toBe(true);
    // and the boss it will actually meet at that wave
    expect(entries.length).toBeGreaterThan(2);
  });
});
