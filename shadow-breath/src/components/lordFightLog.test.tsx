// SSR guard: the results page must show one row per lord faced, with the clock,
// the damage share, the phase reached and the hunter's level, and must mark a lord
// who was still standing when the run ended.
import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { createElement } from 'react';
import { ResultsScreen } from './ResultsScreen';
import type { BossFightRecord, RunStats } from '../game/types';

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

const stats = (bossLog: BossFightRecord[]): RunStats => ({
  clearTime: 156,
  damageDealt: 6574,
  damageTaken: 210,
  maxCombo: 88,
  barrageParries: 2,
  demonsSlain: 9,
  bossesSlain: bossLog.filter((entry) => entry.slain).length,
  skillsCast: 21,
  ultimatesCast: 3,
  shadowArtCharge: 640,
  expGained: 400,
  levelAtStart: 5,
  comboChain: 0,
  comboTimer: 0,
  bossLog,
});

function render(victory: boolean, bossLog: BossFightRecord[]) {
  // React SSR splits interpolated text with comment markers; strip them so the
  // assertions read like the copy on screen.
  return renderToString(createElement(ResultsScreen, {
    char: 'zeko',
    mode: 'abyss',
    difficulty: 'easy',
    stage: 7,
    victory,
    finalVictory: false,
    stats: stats(bossLog),
    level: 6,
    maxHp: 120,
    xp: 40,
    nextXp: 120,
    stageGoal: 16,
    assets: {} as never,
    onReturnCamp: () => {},
    onReplay: () => {},
  })).replace(/<!--\s*-->/g, '');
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
