import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { MainMenu } from './MainMenu';
import { BossRushSelection } from './BossRushSelectorPanel';
import { menuFigureOwner } from '../game/bossRushTheme';
import type { GameMode } from '../game/types';
import type { AssetLibrary } from '../game/assets';
import type { AudioManager } from '../audio';
import { DEFAULT_SAVE } from '../save';

const assets = { get: () => undefined, ensureLoaded: () => Promise.resolve() } as unknown as AssetLibrary;
const audio = {} as unknown as AudioManager;

/**
 * One figure stands in the stage's second column. It is the hunter's in every
 * mode and every state, and the boss's in exactly one: the open Boss Rush
 * gauntlet. Two figures there is a layout bug; the wrong figure there is a
 * screen telling the wrong story.
 */
const plain = (html: string) => html.replace(/<!-- -->/g, '');

const menu = (mode: GameMode) => plain(renderToString(
  <MainMenu
    save={{ ...DEFAULT_SAVE, mode }}
    selectedChapter={2}
    assets={assets}
    audio={audio}
    muted={false}
    onToggleMute={() => {}}
    onOpenSettings={() => {}}
    onBackHome={() => {}}
    onSelectChar={() => {}}
    onMarkHeroUpdateSeen={() => {}}
    onOpenArmory={() => {}}
    onOpenPets={() => {}}
    onSelectMode={() => {}}
    onSelectDifficulty={() => {}}
    onSelectChapter={() => {}}
    onStart={() => {}}
      onEnterAbyss={() => {}}
    onResetSave={() => {}}
  />,
));

const count = (haystack: string, needle: string) => haystack.split(needle).length - 1;

describe('whose figure the menu shows', () => {
  it('is the hunter’s everywhere but the open gauntlet', () => {
    (['story', 'survival', 'bossRush'] as const).forEach((mode) => {
      expect(menuFigureOwner({ mode, selectingStage: false })).toBe('hunter');
    });
    expect(menuFigureOwner({ mode: 'story', selectingStage: true })).toBe('hunter');
    expect(menuFigureOwner({ mode: 'survival', selectingStage: true })).toBe('hunter');
    expect(menuFigureOwner({ mode: 'bossRush', selectingStage: true })).toBe('boss');
  });

  it('keeps the hunter on the menu while the gauntlet is closed', () => {
    // Including Boss Rush: the boss only takes the column once the rail opens.
    (['story', 'survival', 'bossRush'] as const).forEach((mode) => {
      const html = menu(mode);
      expect(count(html, 'class="spotlight-figure"')).toBe(1);
      expect(html).not.toContain('br-figure');
    });
  });

  it('moves Armory and Pet Sanctuary into floating figure actions', () => {
    const html = menu('story');
    const header = html.slice(html.indexOf('<header'), html.indexOf('</header>'));

    expect(header).not.toContain('aria-label="Armory"');
    expect(header).not.toContain('aria-label="Pet Sanctuary"');
    expect(html).toContain('class="spotlight-figure-actions"');
    expect(count(html, 'aria-label="Armory"')).toBe(1);
    expect(count(html, 'aria-label="Pet Sanctuary"')).toBe(1);
  });

  it('puts exactly one figure on the open gauntlet, and it is the boss', () => {
    const html = plain(renderToString(
      <BossRushSelection
        difficulty="normal"
        selectedBoss={3}
        bestTime={200}
        assets={assets}
        onSelectBoss={() => {}}
        onStartBoss={() => {}}
        onBackToHunter={() => {}}
      />,
    ));
    expect(count(html, 'class="br-figure"')).toBe(1);
    expect(html).not.toContain('spotlight-figure');
    // And the menu would not be rendering one beside it.
    expect(menuFigureOwner({ mode: 'bossRush', selectingStage: true })).not.toBe('hunter');
  });
});
