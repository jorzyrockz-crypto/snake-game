import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import type { AssetLibrary } from '../game/assets';
import { BOSS_ATLASES, BOSS_NAMES, stageContentFor } from '../game/config';
import { bossRushEntryTheme } from '../game/bossRushTheme';
import { BossRushFigure, BossRushSelection } from './BossRushSelectorPanel';

const assets = { get: () => undefined, ensureLoaded: () => Promise.resolve() } as unknown as AssetLibrary;
const plain = (html: string) => html.replace(/<!-- -->/g, '');

describe('the boss standing where the hunter stood', () => {
  it('renders the entry boss, keyed so it can be re-identified', () => {
    const html = plain(renderToString(<BossRushFigure bossIndex={4} assets={assets} />));
    expect(html).toContain('br-figure');
    expect(html).toContain('data-boss="4"');
    expect(html).toContain('br-figure-canvas');
    expect(html).toContain('br-figure-aura');
    expect(html).toContain('br-figure-pedestal');
  });

  it('wears the boss accent, not the hunter accent', () => {
    const html = plain(renderToString(<BossRushFigure bossIndex={6} assets={assets} />));
    expect(html).toContain(stageContentFor(6).accent ?? '');
  });

  it('is decoration: the boss is named in the panel, not in the aria tree here', () => {
    const html = plain(renderToString(<BossRushFigure bossIndex={1} assets={assets} />));
    expect(html).toContain('aria-hidden="true"');
    expect(html).not.toContain(BOSS_NAMES[stageContentFor(1).boss]);
  });

  it('clamps out-of-range entries to a real boss', () => {
    expect(plain(renderToString(<BossRushFigure bossIndex={0} assets={assets} />))).toContain('data-boss="1"');
    expect(plain(renderToString(<BossRushFigure bossIndex={99} assets={assets} />))).toContain('data-boss="7"');
  });

  it('agrees with the theme the rest of the screen uses', () => {
    // One source of truth: the figure, the accent and the backdrop all read
    // `bossRushEntryTheme`, so a mismatch is impossible by construction.
    for (let boss = 1; boss <= 7; boss += 1) {
      const entry = bossRushEntryTheme(boss);
      // The sovereign's sheets are `lord1-*` (base / phase3), not `boss-N-*`.
      expect(BOSS_ATLASES[entry.bossId].file).toMatch(/^(boss-\d-|lord1-)/);
      expect(plain(renderToString(<BossRushFigure bossIndex={boss} assets={assets} />)))
        .toContain(`data-boss="${boss}"`);
    }
  });
});

describe('the selection surface as a whole', () => {
  const noop = () => {};
  const render = (boss: number) =>
    plain(renderToString(
      <BossRushSelection
        difficulty="normal"
        selectedBoss={boss}
        bestTime={245}
        assets={assets}
        onSelectBoss={noop}
        onStartBoss={noop}
        onBackToHunter={noop}
      />,
    ));

  it('puts the rail and the boss in the same surface', () => {
    const html = render(4);
    expect(html).toContain('br-rail');
    expect(html).toContain('br-figure');
    expect(html).toContain('data-boss="4"');
  });

  it('shows the boss you would start on, not just any boss', () => {
    expect(render(2)).toContain('data-boss="2"');
    expect(render(5)).toContain('data-boss="5"');
  });

  it('adds no start control: the menu CTA is still the only one', () => {
    const html = render(4);
    expect(html).not.toContain('Begin at Boss');
    expect(html).not.toContain('stage-start-btn');
  });
});
