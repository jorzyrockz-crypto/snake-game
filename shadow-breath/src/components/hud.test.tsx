// SSR render guard: the training/Dojo HUD must not show the survival/wave
// objective pill (desktop) or stage readout (mobile) — Dojo has no waves.
import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { createElement } from 'react';
import { DesktopCanvasHUD } from './DesktopCanvasHUD';
import { MobileHUD } from './MobileHUD';
import { SKILL_DEFINITIONS } from '../game/config';
import type { HudSnapshot } from '../game/types';

const base: HudSnapshot = {
  char: 'zeko', mode: 'training', stage: 1, hp: 100, maxHp: 100, level: 1,
  xp: 0, nextXp: 100, energy: 40, stageCleared: false, ultimateName: 'Tempest Fang Overdrive',
  momentum: 0,
  skillCooldowns: Object.fromEntries(Object.keys(SKILL_DEFINITIONS).map((k) => [k, 0])) as HudSnapshot['skillCooldowns'],
  kills: 0, goal: 10, stageGoal: 10, score: 0, runCoins: 0, elapsed: 0, difficulty: 'easy',
  waveIndex: 0, totalWaves: 2, waveKills: 10, waveGoal: 10, bossSpawned: false,
};
const runtimeRef = { current: null } as never;
const assets = {} as never;
const noop = () => {};
function desktop(mode: HudSnapshot['mode']) {
  return renderToString(createElement(DesktopCanvasHUD, {
    snapshot: { ...base, mode }, assets, runtimeRef, paused: false, disabled: false,
    muted: false, onToggleMute: noop, isFullscreen: false, canFullscreen: false,
    onToggleFullscreen: noop, onPause: noop, onRestoreFocus: noop, survivalBestWave: 21,
  }));
}
function mobile(mode: HudSnapshot['mode']) {
  return renderToString(createElement(MobileHUD, {
    snapshot: { ...base, mode }, assets, runtimeRef, paused: false, disabled: false, onPause: noop,
  }));
}
describe('Dojo/training HUD', () => {
  it('hides objective pill + stage hud in training, keeps them elsewhere', () => {
    const dTrain = desktop('training');
    expect(dTrain).not.toContain('desktop-objective-pill');
    expect(dTrain).not.toContain('SURVIVAL');
    expect(dTrain).not.toContain('desktop-wave-map');
    expect(dTrain).toContain('desktop-hero-card'); // rest of HUD intact
    expect(dTrain).toContain('desktop-score-box');
    expect(dTrain).toContain('grid-column:3'); // pinned right even with the pill hidden
    const dSurv = desktop('survival');
    expect(dSurv).toContain('desktop-objective-pill');
    expect(dSurv).toContain('SURVIVAL');
    expect(dSurv).toContain('desktop-survival-best'); // SSR splits BEST W<!-- -->21 text nodes
    const dStory = desktop('story');
    expect(dStory).toContain('desktop-objective-pill');
    expect(dStory).toContain('CHAPTER');
    expect(mobile('training')).not.toContain('mobile-stage-hud');
    expect(mobile('training')).toContain('mobile-hero-hud');
    expect(mobile('survival')).toContain('mobile-stage-hud');
    expect(mobile('story')).toContain('mobile-stage-hud');
  });
});
