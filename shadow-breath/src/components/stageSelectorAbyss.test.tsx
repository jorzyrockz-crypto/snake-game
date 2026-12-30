// Chapter VII is a card in the Story grid, not a seventh entry in the sim. It has
// to read as the same kind of thing as the six chapters, follow the difficulty tab
// (per-tier gate), and stay shut on a tier whose Chapter VI is unbroken.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import type { AssetLibrary } from '../game/assets';
import { emptyChapterStars, type ChapterStarsMap, type DifficultyId } from '../game/difficulty';
import { DEV_UNLOCK_KEY, applyDevUnlockFromQuery } from '../game/devUnlocks';
import { StageSelectorPanel } from './StageSelectorPanel';

const assets = { get: () => undefined, ensureLoaded: () => Promise.resolve() } as unknown as AssetLibrary;
const plain = (html: string) => html.replace(/<!-- -->/g, '');

/**
 * This branch ships with `?unlock=abyss` on by default, so every card would read
 * as open. Pin the override closed for this file: these assertions are about the
 * real per-tier gate, not the development door.
 */
function mountClosedOverride() {
  const map = new Map<string, string>([[DEV_UNLOCK_KEY, 'none']]);
  (globalThis as unknown as { window: unknown }).window = {
    location: { search: '' },
    localStorage: {
      getItem: (key: string) => (map.has(key) ? map.get(key)! : null),
      setItem: (key: string, value: string) => { map.set(key, value); },
      removeItem: (key: string) => { map.delete(key); },
    },
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    addEventListener() {},
    removeEventListener() {},
  };
}

beforeEach(mountClosedOverride);
afterEach(() => {
  delete (globalThis as unknown as { window?: unknown }).window;
});

function clearedOn(...tiers: DifficultyId[]): ChapterStarsMap {
  const stars = emptyChapterStars();
  for (const tier of tiers) {
    for (let chapter = 1; chapter <= 6; chapter += 1) stars[tier][chapter] = 3;
  }
  return stars;
}

function panel(difficulty: DifficultyId, chapterStars: ChapterStarsMap, abyssBestTime = 0) {
  return plain(renderToString(
    <StageSelectorPanel
      difficulty={difficulty}
      chapterStars={chapterStars}
      selectedChapter={1}
      assets={assets}
      onSelectDifficulty={() => {}}
      onSelectChapter={() => {}}
      onStartChapter={() => {}}
      onEnterAbyss={() => {}}
      abyssBestTime={abyssBestTime}
      onBackToHunter={() => {}}
    />,
  ));
}

/** The Abyss card element, on its own — never the chapter card before it. */
function abyssCard(html: string): string {
  const marker = html.indexOf('data-chapter="abyss"');
  expect(marker).toBeGreaterThan(-1);
  const open = html.lastIndexOf('<button', marker);
  const close = html.indexOf('</button>', marker);
  expect(open).toBeGreaterThan(-1);
  expect(close).toBeGreaterThan(marker);
  return html.slice(open, close + '</button>'.length);
}

describe('the Abyss card in the Story chapter grid', () => {
  it('sits after the six chapters, so the grid reads I–VI then VII', () => {
    const html = panel('easy', clearedOn('easy'));
    const lastChapter = html.lastIndexOf('data-chapter="6"');
    const abyss = html.indexOf('data-chapter="abyss"');
    expect(lastChapter).toBeGreaterThan(-1);
    expect(abyss).toBeGreaterThan(lastChapter);
    expect(abyssCard(html)).toContain('VII');
    expect(abyssCard(html)).toContain('The Abyss');
  });

  it('is locked on a tier whose Chapter VI is unbroken', () => {
    const card = abyssCard(panel('easy', emptyChapterStars()));
    expect(card).toContain('disabled');
    expect(card).toContain('is-locked');
    // The lock says what actually opens it — not just "Ch 6".
    expect(card).toContain('★★ All');
    expect(card).toContain('Locked · ★★ all 6 chapters (Easy)');
    expect(card).toContain('Earn ★★ on all 6 chapters on Easy to open the Abyss');
  });

  it('opens on the tier that finished its Story, with the gauntlet named', () => {
    const card = abyssCard(panel('normal', clearedOn('normal')));
    expect(card).not.toContain('disabled');
    expect(card).not.toContain('is-locked');
    expect(card).toContain('7 minified lords · Kurokage · Normal');
    expect(card).toContain('Finale');
  });

  it('does not borrow another tier’s clear', () => {
    // Easy is finished; the Normal tab still shows the card shut.
    expect(abyssCard(panel('normal', clearedOn('easy')))).toContain('Locked · ★★ all 6 chapters (Normal)');
    expect(abyssCard(panel('hell', clearedOn('easy', 'normal')))).toContain('Locked · ★★ all 6 chapters (Hell)');
  });

  it('marks the card as the Abyss’s own entry point, not a chapter index', () => {
    const card = abyssCard(panel('easy', clearedOn('easy')));
    expect(card).toContain('data-chapter="abyss"');
    // No star row: the Abyss is timed, not starred.
    expect(card).not.toContain('star-filled');
    expect(card).not.toContain('star-empty');
  });

  it('is the only door the branch override opens — the mode switch has no Abyss', () => {
    // `?unlock=abyss` is a development door, not a second gate: it opens this card
    // on a tier with no clears at all, and nothing else.
    const map = new Map<string, string>();
    (globalThis as unknown as { window: unknown }).window = {
      location: { search: '?unlock=abyss' },
      localStorage: {
        getItem: (key: string) => (map.has(key) ? map.get(key)! : null),
        setItem: (key: string, value: string) => { map.set(key, value); },
        removeItem: (key: string) => { map.delete(key); },
      },
      matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
      addEventListener() {},
      removeEventListener() {},
    };
    expect(applyDevUnlockFromQuery().unlocked).toEqual(['abyss']);
    const card = abyssCard(panel('hell', emptyChapterStars()));
    expect(card).not.toContain('disabled');
    expect(card).toContain('7 minified lords · Kurokage · Hell');
  });

  it('carries the fastest clear, because the Abyss is timed and not starred', () => {
    expect(abyssCard(panel('easy', clearedOn('easy'), 245)))
      .toContain('7 minified lords · Kurokage · Easy · best 4:05');
    // Never cleared: no phantom record.
    expect(abyssCard(panel('easy', clearedOn('easy')))).not.toContain('best');
  });
});
