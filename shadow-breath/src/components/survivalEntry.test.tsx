// Survival's entrance screen. Three things must hold and none of them are
// cosmetic: the arena it names must be the arena the wave resolves to, the hunter
// on the card must be the hunter in the run, and the decode gate must not open
// early on a cold cache.
import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { createElement } from 'react';
import { MIN_DISPLAY_MS, SurvivalEntryScreen, survivalDolly, survivalEntryCanEnter } from './SurvivalEntryScreen';
import { stageDecodeEntries } from './StageLoadingScreen';
import { CHARACTERS, SURVIVAL_ARENA_NAMES, backdropForStage, survivalArenaBlurbFor, survivalArenaNameFor } from '../game/config';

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
    expect(survivalEntryCanEnter(true, MIN_DISPLAY_MS - 1)).toBe(false);
    expect(survivalEntryCanEnter(true, MIN_DISPLAY_MS)).toBe(true);
  });

  it('still decodes this wave arena art before the fight', () => {
    const entries = stageDecodeEntries(5, 'survival');
    const backdropKey = backdropForStage(5, 'survival').asset;
    expect(entries.some((item) => item.key === backdropKey)).toBe(true);
    // and the boss it will actually meet at that wave
    expect(entries.length).toBeGreaterThan(2);
  });

  it('says where you are going: the arena blurb sits under the title', () => {
    expect(entry(1)).toContain(survivalArenaBlurbFor(1));
    expect(entry(3)).toContain(survivalArenaBlurbFor(3));
  });

  it('shows the decode readout from the first frame, before any file settles', () => {
    const html = entry(2);
    expect(html).toContain('Preparing the arena');
    expect(html).toContain('role="progressbar"');
    expect(html).toContain('aria-label="Preparing the arena"');
  });

  it('pushes the camera in as the gate fills, and never past the hero', () => {
    // mount: wide
    expect(survivalDolly(0, 0)).toBe(0);
    // cold cache: decode progress drives it
    expect(survivalDolly(0.5, 100)).toBeCloseTo(0.5, 5);
    // warm cache: the hold still carries the move instead of snapping
    expect(survivalDolly(1, 0)).toBeGreaterThan(0);
    expect(survivalDolly(1, 2000)).toBe(1);
    // monotonic in both inputs, clamped at both ends
    let previous = -1;
    for (let ms = 0; ms <= 2000; ms += 50) {
      const value = survivalDolly(0.4, ms);
      expect(value).toBeGreaterThanOrEqual(previous);
      expect(value).toBeLessThanOrEqual(1);
      previous = value;
    }
    expect(survivalDolly(2, 99999)).toBe(1);
    expect(survivalDolly(-1, -500)).toBe(0);
  });
});
