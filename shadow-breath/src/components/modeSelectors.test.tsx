import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import type { AssetLibrary } from '../game/assets';
import { BOSS_NAMES, STAGE_DEFINITIONS, SURVIVAL_ARENA_NAMES, stageRewardScale } from '../game/config';
import { SurvivalSelectorPanel } from './SurvivalSelectorPanel';
import { BossRushSelectorPanel } from './BossRushSelectorPanel';

const assets = { get: () => undefined, ensureLoaded: () => Promise.resolve() } as unknown as AssetLibrary;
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
    expect(has(html, 'entry runs are logged but never set records')).toBe(true);
    // exactly one start control: this panel owns it (the menu hides its own CTA
    // while the ladder is open), and it starts loading when pressed
    expect((plain(html).match(/Enter at Wave/g) ?? []).length).toBe(1);
    expect(has(html, 'Enter at Wave 04')).toBe(true);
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
        selectedBoss={lord}
        bestTime={bestTime}
        assets={assets}
        onSelectBoss={noop}
        onStartBoss={noop}
        onBackToHunter={noop}
      />,
    );

  it('lists all seven fighters by name, not by the place they are fought in', () => {
    const html = render(1);
    const names = STAGE_DEFINITIONS.slice(0, 7).map((stage) => BOSS_NAMES[stage.boss]);
    names.forEach((name) => expect(has(html, name)).toBe(true));
    expect(new Set(names).size).toBe(7);
    expect((html.match(/data-boss=/g) ?? []).length).toBe(7);
    // Every card is labelled with its boss. The arena name is allowed on screen
    // exactly once — as context for the header — never as a card label.
    const cardNames = [...plain(html).matchAll(/class="br-node-name">([^<]*)</g)].map((match) => match[1]);
    expect(cardNames).toEqual(names);
    expect((plain(html).match(/Cherry Blossom Shrine/g) ?? []).length).toBe(1);
  });

  it('themes every card with its own boss accent, not the difficulty colour', () => {
    const html = plain(render(1, 0));
    const accents = [...html.matchAll(/--node-accent:\s*([^;"]+)/g)].map((match) => match[1].trim());
    expect(accents).toEqual(STAGE_DEFINITIONS.slice(0, 7).map((stage) => stage.accent));
  });

  it('names the arena and the difficulty, because the cards no longer do', () => {
    const html = plain(render(4));
    expect(has(html, 'Boss Rush · Normal')).toBe(true);
    expect(has(html, STAGE_DEFINITIONS[3].name)).toBe(true);
    expect(has(html, 'Boss IV of VII · Blood Eclipse Citadel · 4 fights to the end')).toBe(true);
  });

  it('ranks them as bosses, not lords', () => {
    const html = render(3);
    expect(has(html, 'Boss III of VII')).toBe(true);
    // The rank vocabulary is bosses. "Oni Lord" and "Warlord" stay: those are
    // the characters' own names, not the mode counting its fights.
    expect(has(html, 'Begin at Lord')).toBe(false);
    expect(/Boss (I|II|III|IV|V|VI|VII) of VII/.test(plain(html))).toBe(true);
  });

  it('crosses out the lords an entry skips and counts what is left', () => {
    const html = render(4);
    expect((html.match(/is-skipped/g) ?? []).length).toBeGreaterThan(0);
    expect(has(html, 'Skipped')).toBe(true);
    expect(has(html, '4 fights')).toBe(true);
    // the rail must not carry its own start button either
    expect((html.match(/stage-start-btn/g) ?? []).length).toBe(0);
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
