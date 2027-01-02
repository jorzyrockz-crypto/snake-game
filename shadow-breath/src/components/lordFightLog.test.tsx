// SSR guard: the results page must show one row per lord faced, with the clock,
// the damage share, the phase reached and the hunter's level, and must mark a lord
// who was still standing when the run ended.
import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { createElement } from 'react';
import { LordFightLog } from './ResultsScreen';
import type { BossFightRecord } from '../game/types';

function record(over: Partial<BossFightRecord> = {}): BossFightRecord {
  return {
    enemyId: 1,
    bossId: 'kurokage',
    name: 'Sovereign Kurokage',
    stage: 7,
    maxHp: 3200,
    damageDealt: 3200,
    startedAt: 12,
    seconds: 96.4,
    phaseReached: 3,
    totalPhases: 3,
    playerLevel: 6,
    slain: true,
    ...over,
  };
}


/**
 * The log lives in the results page's Details tab, which is closed on first
 * render — so render the panel the page renders, not the whole screen.
 * (React SSR splits interpolated text with comment markers; strip them so the
 * assertions read like the copy on screen.)
 */
function render(_victory: boolean, bossLog: BossFightRecord[]) {
  return renderToString(createElement(LordFightLog, { records: bossLog }))
    .replace(/<!--\s*-->/g, '');
}

describe('lord fight log on the results page', () => {
  it('lists every lord with his clock, damage, dps, phase and level', () => {
    const html = render(true, [
      record({ enemyId: 1, bossId: 'samurai', name: 'Oni Lord', maxHp: 510, damageDealt: 510, seconds: 12.5, phaseReached: 2, totalPhases: 2, playerLevel: 4 }),
      record(),
    ]);
    expect(html).toContain('Lords Fought');
    expect(html).toContain('Oni Lord');
    expect(html).toContain('Sovereign Kurokage');
    expect(html).toContain('2/2 felled');
    expect(html).toContain('01:36'); // 96.4s fight clock
    expect(html).toContain('3,200 dmg');
    expect(html).toContain('P3/3');
    expect(html).toContain('Lv. 6');
  });

  it('marks a lord who was still standing when the hunter fell', () => {
    const html = render(false, [record({ slain: false, damageDealt: 2400, seconds: 44 })]);
    expect(html).toContain('Lords Fought');
    expect(html).toContain('still standing');
    expect(html).toContain('0/1 felled');
  });

  it('renders nothing extra when no lord was fought', () => {
    const html = render(true, []);
    expect(html).not.toContain('Lords Fought');
  });
});
