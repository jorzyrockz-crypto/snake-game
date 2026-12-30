import { describe, expect, it, vi } from 'vitest';
import { AudioManager } from './audio';
import { DEFAULT_AUDIO_SETTINGS } from './game/audioSettings';

describe('AudioManager.duckBgm', () => {
  it('forwards to the wired BGM hook', () => {
    const audio = new AudioManager(DEFAULT_AUDIO_SETTINGS);
    const hook = vi.fn();
    audio.onBgmDuck = hook;
    audio.duckBgm(0.25, 2.6, 1.4);
    expect(hook).toHaveBeenCalledWith(0.25, 2.6, 1.4);
  });

  it('is a safe no-op when unwired or the hook throws', () => {
    const audio = new AudioManager(DEFAULT_AUDIO_SETTINGS);
    expect(() => audio.duckBgm(0.3, 1, 1)).not.toThrow();
    audio.onBgmDuck = () => {
      throw new Error('boom');
    };
    expect(() => audio.duckBgm(0.3, 1, 1)).not.toThrow();
  });

  it('boss/lord/phase cues are safe no-ops while audio is locked or muted', () => {
    const audio = new AudioManager({ ...DEFAULT_AUDIO_SETTINGS, muted: true });
    expect(() => {
      audio.playBossEntrance();
      audio.playLordEntrance();
      audio.playBossDying();
      audio.playLordDying();
      audio.playPhase2Escalation();
      audio.playPhase3Transition();
      audio.blinkStep();
      audio.bossRoar();
      audio.playEnemyProjectile('fire', 0.3);
      audio.playEnemyProjectile('venom', -0.3);
      audio.enemySlash(0.2);
      audio.enemySlash(-0.2, true);
      audio.arrowShot(0.3);
      audio.arrowShot(-0.3, true);
      audio.lumiUltRain();
      audio.previewHeroEntrance('taiko');
      audio.playHeroEntranceCandidate('cinematic');
      audio.playHeroEntranceCandidate('storm');
      audio.playHeroEntranceCandidate('radiant');
      audio.previewHeroEntrance('current');
    }).not.toThrow();
  });
});
