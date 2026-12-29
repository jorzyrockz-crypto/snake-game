// Boss Rush enters the game the way Survival does: press the pill on the rail and
// the panel becomes the loading screen. What has to survive that move is the same
// set of guarantees the arena ladder made — the right art decoded, one start
// control, and no second entrance screen once the run begins.
import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import type { AssetLibrary } from '../game/assets';
import { BOSS_ATLASES, backdropForStage, stageContentFor } from '../game/config';
import { menuPanelOwnsEntry } from '../game/bossRushTheme';
import { BossRushSelection } from './BossRushSelectorPanel';
import { stageDecodeEntries } from './StageLoadingScreen';
import { entryArrivesDecoded } from './BattleScreen';

const assets = { get: () => undefined, ensureLoaded: () => Promise.resolve() } as unknown as AssetLibrary;
const noop = () => {};
const plain = (html: string) => html.replace(/<!-- -->/g, '');

const rail = (boss: number) => plain(renderToString(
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

describe('the rail as the loading screen', () => {
  it('carries its own start pill, the mode’s one start control', () => {
    const html = rail(4);
    expect(html).toContain('sv-pill');
    expect(html).toContain('Enter at Boss IV →');
    // The menu CTA is hidden while this panel is open (`menuPanelOwnsEntry`), so
    // there is exactly one way to start on the screen.
    expect(html).not.toContain('Begin at Boss');
  });

  it('enters on the boss the pill names', () => {
    expect(rail(2)).toContain('Enter at Boss II →');
    expect(rail(6)).toContain('Enter at Boss VI →');
  });

  it('decodes the same set the fight will need, for the entry boss', () => {
    for (let boss = 1; boss <= 6; boss += 1) {
      const keys = stageDecodeEntries(boss, 'bossRush').map((entry) => entry.key);
      const content = stageContentFor(boss);
      expect(keys).toContain(BOSS_ATLASES[content.boss].asset);
      // Weighted, like the story card: four surfaces, not one.
      expect(keys.length).toBeGreaterThanOrEqual(4);
      expect(keys).toContain(backdropForStage(boss, 'bossRush').asset);
    }
  });

  it('starts idle: no meter, no progressbar, until the pill is pressed', () => {
    const html = rail(4);
    expect(html).not.toContain('is-meter');
    expect(html).not.toContain('progressbar');
    expect(html).toContain('Double-click a boss to start');
  });
});

describe('who owns the start of the run', () => {
  it('is the panel for the two modes that load themselves', () => {
    expect(menuPanelOwnsEntry({ mode: 'survival', selectingStage: true })).toBe(true);
    expect(menuPanelOwnsEntry({ mode: 'bossRush', selectingStage: true })).toBe(true);
  });

  it('stays with the menu everywhere else', () => {
    expect(menuPanelOwnsEntry({ mode: 'story', selectingStage: true })).toBe(false);
    expect(menuPanelOwnsEntry({ mode: 'bossRush', selectingStage: false })).toBe(false);
    expect(menuPanelOwnsEntry({ mode: 'survival', selectingStage: false })).toBe(false);
  });
});

describe('arriving already loaded', () => {
  it('covers exactly the modes that hold their decode in the menu', () => {
    expect(entryArrivesDecoded('survival')).toBe(true);
    expect(entryArrivesDecoded('bossRush')).toBe(true);
    expect(entryArrivesDecoded('story')).toBe(false);
  });
});
