// The Abyss has exactly one gate, and it is a chapter: Story VII. It must never
// appear in the Home screen game-mode selector alongside the other modes.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { DEFAULT_SAVE } from '../save';
import { applyDevUnlockFromQuery } from '../game/devUnlocks';
import { emptyChapterStars, type ChapterStarsMap, type DifficultyId } from '../game/difficulty';
import { TitleScreen } from './TitleScreen';
import type { AudioManager } from '../audio';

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

function home(save: Partial<typeof DEFAULT_SAVE> = {}) {
  return plain(renderToString(
    <TitleScreen
      save={{ ...DEFAULT_SAVE, ...save }}
      loading={false}
      progress={100}
      onEnter={() => {}}
      onContinue={() => {}}
      onSurvival={() => {}}
      onSelectMode={() => {}}
      onOpenArena={() => {}}
      onToggleMute={() => {}}
      onCredits={() => {}}
      audio={{ hover: () => {} } as unknown as AudioManager}
    />,
  ));
}

/** Every mode id offered by the Home screen mode deck. */
function modeIds(html: string): string[] {
  return [...html.matchAll(/data-mode="([^"]+)"/g)].map((match) => match[1]);
}

describe('the Abyss is reached through the Story, not the mode selector', () => {
  it('lists the gameplay modes (including Arena) without an Abyss entry', () => {
    const ids = modeIds(home());
    expect(ids).toEqual(['story', 'survival', 'bossRush', 'lanternDefense', 'arena', 'training']);
    expect(ids).not.toContain('abyss');
  });

  it('stays out of the selector even with the branch dev override on', () => {
    mount('?unlock=abyss');
    expect(applyDevUnlockFromQuery().unlocked).toEqual(['abyss']);
    expect(modeIds(home())).not.toContain('abyss');
  });

  it('stays out of the selector on a save that finished every chapter on every tier', () => {
    mount('?unlock=none');
    applyDevUnlockFromQuery();
    expect(modeIds(home({ chapterStars: clearedOn('easy', 'normal', 'hell'), difficulty: 'hell' })))
      .not.toContain('abyss');
  });

  it('leaves no locked Abyss tile, so Boss Rush has no gauntlet sibling to be confused with', () => {
    const html = home();
    expect(html).not.toContain('Abyss Locked');
    expect(html).not.toContain('data-mode="abyss"');
    expect(modeIds(html).filter((id) => id === 'bossRush')).toHaveLength(1);
  });
});
