import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { MainMenu } from './MainMenu';
import { BossRushSelection } from './BossRushSelectorPanel';
import { menuFigureOwner } from '../game/bossRushTheme';
import type { GameMode } from '../game/types';
import type { AssetLibrary } from '../game/assets';
import type { AudioManager } from '../audio';
import { DEFAULT_SAVE } from '../save';
import { computeMenuNotifications } from '../game/notifications';
import { emptyMissionsState } from '../game/missions';
import { emptyPetSave } from '../game/pets';
import { emptyEquipSave } from '../game/equipment';

const assets = { get: () => undefined, ensureLoaded: () => Promise.resolve() } as unknown as AssetLibrary;
const audio = {} as unknown as AudioManager;

/**
 * One figure stands in the stage's second column. It is the hunter's in every
 * mode and every state, and the boss's in exactly one: the open Boss Rush
 * gauntlet. Two figures there is a layout bug; the wrong figure there is a
 * screen telling the wrong story.
 */
const plain = (html: string) => html.replace(/<!-- -->/g, '');

const menu = (mode: GameMode) => {
  const save = {
    ...DEFAULT_SAVE,
    mode,
    // Seeded Armory inventory (weapon + garment, nothing equipped) and the
    // standard pet/mission defaults, so notification state is deterministic:
    // Armory dots (empty slots), Stats pills (3 starter points), rest quiet.
    missions: emptyMissionsState(),
    pets: emptyPetSave(),
    equipment: emptyEquipSave(),
  };
  return plain(renderToString(
  <MainMenu
    save={save}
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
    onOpenStats={() => {}}
    onOpenSkillTree={() => {}}
    notifications={computeMenuNotifications(save)}
    onSelectMode={() => {}}
    onSelectDifficulty={() => {}}
    onSelectChapter={() => {}}
    onStart={() => {}}
      onEnterAbyss={() => {}}
    onResetSave={() => {}}
  />,
  ));
};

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
    expect(count(html, 'aria-label="Armory')).toBe(1);
    expect(count(html, 'aria-label="Pet Sanctuary"')).toBe(1);
  });

  it('floats Skills and Stats Upgrade in the single right-hand column, with notification badges', () => {
    const html = menu('story');

    // One right-hand figure-action column only — the LV-chip side stays clear.
    expect(count(html, 'class="spotlight-figure-actions"')).toBe(1);
    expect(html).not.toContain('spotlight-figure-actions is-left');
    expect(count(html, 'aria-label="Skills')).toBe(1);
    expect(count(html, 'aria-label="Stats upgrade')).toBe(1);

    // Unified notification system (ported from main): seeded-but-unequipped
    // starter gear dots Armory, and the 3 starter Spirit Points pill Stats.
    expect(html).toContain('aria-label="Armory (gear ready to equip)"');
    expect(html).toContain('aria-label="Stats upgrade (3 unspent stat points)"');
    expect(html).toContain('notif-pill');
    expect(html).toContain('notif-dot');
  });

  it('keeps Spirit Point allocation on the hero figure, not in the stats block', () => {
    const html = menu('story');
    // The wide "Upgrade +N" pill is gone from the stat readout…
    expect(html).not.toContain('spotlight-stat-upgrade');
    expect(html).not.toContain('aria-label="Upgrade stats');
    // …and the hero figure's action button is the single way in.
    expect(count(html, 'aria-label="Stats upgrade')).toBe(1);
    expect(html).toContain('class="spotlight-figure-actions"');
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
