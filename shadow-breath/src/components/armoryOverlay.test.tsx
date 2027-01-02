// The Armory redesign borrows three proven patterns from genre peers: stat
// deltas against the equipped piece (Diablo IV's Advanced Tooltip Compare),
// a quality-first default sort (Genshin's artifact baseline), and owner /
// drop-source labels (Genshin's avatar corner and item-source lines). These
// render assertions keep the borrowed affordances from quietly regressing.
import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { ArmoryOverlay } from './ArmoryOverlay';
import type { AudioManager } from '../audio';
import type { AssetLibrary } from '../game/assets';
import type { EquipmentSaveState } from '../game/equipment';

const plain = (html: string) => html.replace(/<!-- -->/g, '');

const audio = { click: () => {}, playLevelUp: () => {}, uiCue: () => {} } as unknown as AudioManager;
// The bust canvas paints in an effect, which SSR never runs; a stub suffices.
const assets = {} as unknown as AssetLibrary;

function render(save: EquipmentSaveState, heroId: 'ren' | 'yuki' = 'ren'): string {
  return plain(renderToString(
    <ArmoryOverlay
      heroId={heroId}
      equipSave={save}
      essence={10000}
      audio={audio}
      assets={assets}
      onEquip={() => {}}
      onUpgrade={() => {}}
      onSalvage={() => {}}
      onSalvageCommons={() => {}}
      onClose={() => {}}
    />,
  ));
}

const save: EquipmentSaveState = {
  inventory: [
    { uid: 'eq-c', templateId: 'frost-edge', level: 1 },
    { uid: 'eq-w', templateId: 'iron-blade', level: 1 },
    { uid: 'eq-g', templateId: 'travel-haori', level: 1 },
  ],
  equippedByHero: {
    ren: { weapon: 'eq-w' },
    yuki: { garment: 'eq-g' },
  },
  nextUid: 4,
};

describe('ArmoryOverlay redesign affordances', () => {
  it('compares the selected piece against the equipped one with signed deltas', () => {
    const html = render(save);
    expect(html).toContain('Vs equipped Iron Hunter Blade');
    // Frost Edge Lv.1: +8% ATK / +2% CRIT vs Iron Blade +5% ATK.
    expect(html).toContain('+3% ATK');
    expect(html).toContain('+2% CRIT');
  });

  it('labels the owner of equipped gear and the chapter a piece drops in', () => {
    const html = render(save);
    expect(html).toContain('Garment · Lv. 1 · Yuki');
    expect(html).toContain('Drops in Chapter 1 · Cherry Blossom Shrine');
  });

  it('previews the next level stats and offers a sort control', () => {
    const html = render(save);
    expect(html).toContain('Upgrade to Lv. 2');
    expect(html).toContain('aria-label="Sort gear"');
  });

  it('highlights the selected hero’s primary affinity stat in gold', () => {
    // Frost Edge carries ATK + CRIT. Ren wants ATK first; Yuki wants CRIT first.
    const renHtml = render(save, 'ren');
    expect(renHtml).toContain('class="is-affinity">+8% ATK');
    expect(renHtml).not.toContain('is-affinity-soft');

    const yukiHtml = render(save, 'yuki');
    expect(yukiHtml).toContain('class="is-affinity-soft">+8% ATK');
    expect(yukiHtml).toContain('class="is-affinity"> · +2% CRIT');
  });

  it('marks affinity matches in the list and offers a per-hero sort', () => {
    const yukiHtml = render(save, 'yuki');
    expect(yukiHtml).toContain('arm-item-affinity');
    expect(yukiHtml).toContain('Best for Yuki');
    expect(render(save, 'ren')).toContain('Best for Ren');
  });

  it('heads the panel with the hero bust, name, and loadout totals', () => {
    const html = render(save, 'yuki');
    expect(html).toContain('arm-hero-bust');
    // Yuki wears only the Traveller's Haori (+6% HP) in this fixture.
    expect(html).toContain('arm-hero-name">Yuki');
    expect(html).toContain('+6% HP');
  });

  it('renders the animated counters (essence, totals flash, level pop)', () => {
    const html = render(save, 'ren');
    expect(html).toContain('10,000 Essence');
    expect(html).toContain('arm-sub-stats');
    expect(html).toContain('arm-lv-pop');
  });

  it('notes an empty slot instead of a compare block', () => {
    const html = render({
      inventory: [{ uid: 'eq-1', templateId: 'travel-haori', level: 1 }],
      equippedByHero: {},
      nextUid: 2,
    });
    expect(html).toContain('No Garment equipped yet');
    expect(html).not.toContain('arm-compare');
  });
});
