// The Abyss has exactly one gate, and it is a chapter: Story VII. It used to also
// sit in the mode switch as a sibling of Boss Rush, which made two locks for one
// mode and a fourth gauntlet-looking tile in a row of gameplay modes. The mode row
// must not offer it again, on any tier, with or without the branch override.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import type { AssetLibrary } from '../game/assets';
import type { AudioManager } from '../audio';
import { DEFAULT_SAVE } from '../save';
import { applyDevUnlockFromQuery } from '../game/devUnlocks';
import { emptyChapterStars, type ChapterStarsMap, type DifficultyId } from '../game/difficulty';
import { MainMenu } from './MainMenu';

const assets = { get: () => undefined, ensureLoaded: () => Promise.resolve() } as unknown as AssetLibrary;
const audio = {} as unknown as AudioManager;
const plain = (html: string) => html.replace(/<!-- -->/g, '');

class FakeStorage {
  private map = new Map<string, string>();
  getItem(key: string) { return this.map.has(key) ? this.map.get(key)! : null; }
  setItem(key: string, value: string) { this.map.set(key, value); }
  removeItem(key: string) { this.map.delete(key); }
}

function mount(search: string) {
  const win = {
    location: { search },
    localStorage: new FakeStorage(),
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    setTimeout,
    clearTimeout,
    addEventListener() {},
    removeEventListener() {},
  };
  (globalThis as unknown as { window: unknown }).window = win;
  return win;
}

beforeEach(() => mount(''));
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

function menu(save: Partial<typeof DEFAULT_SAVE> = {}) {
  return plain(renderToString(
    <MainMenu
      save={{ ...DEFAULT_SAVE, ...save }}
      selectedChapter={1}
      assets={assets}
      audio={audio}
      muted={false}
      onToggleMute={() => {}}
      onOpenSettings={() => {}}
      onBackHome={() => {}}
      onSelectChar={() => {}}
      onMarkHeroUpdateSeen={() => {}}
      onSelectMode={() => {}}
      onSelectDifficulty={() => {}}
      onSelectChapter={() => {}}
      onStart={() => {}}
      onEnterAbyss={() => {}}
      onResetSave={() => {}}
    />,
  ));
}

/** Every id the mode switch offers, desktop pill and mobile listbox alike. */
function modeIds(html: string): string[] {
  return [...html.matchAll(/data-mode="([^"]+)"/g)].map((match) => match[1]);
}

describe('the Abyss is reached through the Story, not the mode switch', () => {
  it('lists the gameplay modes without an Abyss entry', () => {
    const ids = modeIds(menu());
    expect(ids).toEqual(['story', 'survival', 'bossRush', 'lanternDefense', 'training']);
    expect(ids).not.toContain('abyss');
  });

  it('stays out of the switch even with the branch dev override on', () => {
    mount('?unlock=abyss');
    expect(applyDevUnlockFromQuery().unlocked).toEqual(['abyss']);
    expect(modeIds(menu())).not.toContain('abyss');
  });

  it('stays out of the switch on a save that finished every chapter on every tier', () => {
    mount('?unlock=none');
    applyDevUnlockFromQuery();
    expect(modeIds(menu({ chapterStars: clearedOn('easy', 'normal', 'hell'), difficulty: 'hell' })))
      .not.toContain('abyss');
  });

  it('leaves no locked Abyss tile, so Boss Rush has no gauntlet sibling to be confused with', () => {
    const html = menu();
    expect(html).not.toContain('Abyss Locked');
    expect(html).not.toContain('data-mode="abyss"');
    // Exactly one gauntlet-shaped mode remains in the row.
    expect(modeIds(html).filter((id) => id === 'bossRush')).toHaveLength(1);
  });
});
