import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import type { AssetLibrary } from '../game/assets';
import { STAGE_DEFINITIONS, SURVIVAL_ARENA_NAMES, stageRewardScale } from '../game/config';
import { SurvivalSelectorPanel } from './SurvivalSelectorPanel';
import { BossRushSelectorPanel } from './BossRushSelectorPanel';

const assets = { get: () => undefined } as unknown as AssetLibrary;
const noop = () => {};

/** SSR interleaves `<!-- -->` between interpolations; strip before matching. */
const plain = (html: string) => html.replace(/<!-- -->/g, '');
const has = (html: string, text: string) => plain(html).toLowerCase().includes(text.toLowerCase());

describe('survival arena ladder', () => {
  const render = (wave: number, bestWave = 0) =>
    renderToString(
      <SurvivalSelectorPanel
        difficulty="normal"
        selectedWave={wave}
        bestWave={bestWave}
        assets={assets}
        onSelectWave={noop}
        onStartWave={noop}
        onBackToHunter={noop}
      />,
    );

  it('offers all six arenas from config, numbered by their wave', () => {
    const html = render(1);
    SURVIVAL_ARENA_NAMES.forEach((name) => expect(has(html, name)).toBe(true));
    expect((html.match(/data-wave=/g) ?? []).length).toBe(6);
    expect(has(html, 'data-wave="6"')).toBe(true);
  });

  it('states the entry wave and what it costs, instead of implying a cosmetic pick', () => {
    const html = render(4);
    expect(has(html, 'Starts at Wave 04')).toBe(true);
    const mul = stageRewardScale('survival', 4).toFixed(2);
    expect(has(html, `demons ×${mul} HP`)).toBe(true);
    expect(has(html, 'Enter at Wave 04')).toBe(true);
    expect(has(html, 'entry runs are logged but never set records')).toBe(true);
  });

  it('marks the selected arena and reports the best wave', () => {
    const html = render(3, 17);
    expect(has(html, 'Best Wave 17')).toBe(true);
    expect((html.match(/is-selected/g) ?? []).length).toBeGreaterThan(0);
    expect((html.match(/is-reached/g) ?? []).length).toBe(5); // arenas 1-5 behind wave 17
  });

  it('walks the endless tail', () => {
    expect(has(render(1), 'Then back to 01, harder')).toBe(true);
  });
});

describe('boss rush gauntlet rail', () => {
  const render = (lord: number, bestTime = 0) =>
    renderToString(
      <BossRushSelectorPanel
        difficulty="normal"
        selectedLord={lord}
        bestTime={bestTime}
        assets={assets}
        onSelectLord={noop}
        onStartLord={noop}
        onBackToHunter={noop}
      />,
    );

  it('lists all six Demon Lords in order', () => {
    const html = render(1);
    STAGE_DEFINITIONS.slice(0, 6).forEach((stage) => expect(has(html, stage.name)).toBe(true));
    expect((html.match(/data-lord=/g) ?? []).length).toBe(6);
  });

  it('crosses out the lords an entry skips and counts what is left', () => {
    const html = render(4);
    expect((html.match(/is-skipped/g) ?? []).length).toBeGreaterThan(0);
    expect(has(html, 'Skipped')).toBe(true);
    expect(has(html, '3 fights')).toBe(true);
    expect(has(html, 'Begin at Lord IV')).toBe(true);
    // the connector number is the real heal, not a claim about boss HP
    expect(has(html, '+45% HP')).toBe(true);
  });

  it('reports the fastest full clear', () => {
    expect(has(render(1, 245), 'Best 4:05 full clear')).toBe(true);
    expect(has(render(1, 0), 'Never cleared')).toBe(true);
  });

  it('keeps its own names, not the story chapter labels', () => {
    // stage 1 is 'Cherry Blossom Shrine' in story; the rail shows the same
    // content but must never leak a chapter number
    expect(has(render(2), 'Chapter')).toBe(false);
  });
});
