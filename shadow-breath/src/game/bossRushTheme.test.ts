import { describe, expect, it } from 'vitest';
import { BOSS_NAMES, STAGE_DEFINITIONS, backdropForStage, stageContentFor } from './config';
import {
  BOSS_ROMAN,
  bossRushEntryTheme,
  bossRushHeaderLine,
  bossRushNodeAccent,
  clampBossIndex,
  menuScreenAccent,
} from './bossRushTheme';

/**
 * The Boss Rush selection is themed by the boss you would enter on. These are the
 * values `MainMenu` puts on `--accent` and on the backdrop layer, and the copy the
 * rail heads itself with — so they are the thing worth pinning.
 */
describe('boss rush entry theme', () => {
  const entries = [1, 2, 3, 4, 5, 6, 7].map(bossRushEntryTheme);

  it('themes all seven fighters with their own accent and their own arena art', () => {
    entries.forEach((entry, index) => {
      const content = STAGE_DEFINITIONS[index];
      expect(entry.bossIndex).toBe(index + 1);
      expect(entry.roman).toBe(BOSS_ROMAN[index]);
      expect(entry.bossName).toBe(BOSS_NAMES[content.boss]);
      expect(entry.accent).toBe(content.accent);
      expect(entry.backdropFile).toBe(backdropForStage(index + 1, 'bossRush').file);
      expect(entry.arenaName).toBe(content.name);
      expect(entry.fightsLeft).toBe(7 - index);
    });
  });

  it('gives every fighter a distinct accent, so the rail is seven identities', () => {
    expect(new Set(entries.map((entry) => entry.accent)).size).toBe(7);
  });

  it('ends the gauntlet on the sovereign, on the throne', () => {
    expect(entries[6].bossId).toBe('kurokage');
    expect(entries[6].bossName).toBe('Sovereign Kurokage');
    expect(entries[6].arenaName).toBe('The Throne of the Six Seals');
    expect(entries[6].fightsLeft).toBe(1);
  });

  it('gives all seven fighters distinct arena art, so no two cards share a place', () => {
    // Stage 3 used to fall back to the Stage 1 shrine, which left I and III
    // differing by accent only. It has its own backdrop now, so every entry on
    // the rail is a different place — pinned so the fallback cannot creep back.
    expect(new Set(entries.map((entry) => entry.backdropFile)).size).toBe(7);
    expect(entries[0].accent).not.toBe(entries[2].accent);
  });

  it('heads the rail with the rank, the arena and what is left', () => {
    expect(bossRushHeaderLine(bossRushEntryTheme(4)))
      .toBe('Boss IV of VII · Blood Eclipse Citadel · 4 fights to the end');
    // the last boss is one fight, singular
    expect(bossRushHeaderLine(bossRushEntryTheme(7)))
      .toBe('Boss VII of VII · The Throne of the Six Seals · 1 fight to the end');
  });

  it('clamps whatever the save hands it', () => {
    expect(clampBossIndex(0)).toBe(1);
    expect(clampBossIndex(-3)).toBe(1);
    expect(clampBossIndex(9)).toBe(7);
    expect(clampBossIndex(2.8)).toBe(2);
    expect(bossRushEntryTheme(0).roman).toBe('I');
    expect(bossRushEntryTheme(42).bossName).toBe(BOSS_NAMES[stageContentFor(7).boss]);
  });

  it('carries each card its own boss accent', () => {
    [1, 2, 3, 4, 5, 6, 7].forEach((boss) => {
      expect(bossRushNodeAccent(boss)).toBe(stageContentFor(boss).accent);
    });
  });
});

describe('who owns the menu screen', () => {
  const heroAccent = '#ffad66'; // Ren

  it('hands the screen to the boss while the gauntlet rail is open', () => {
    const themed = menuScreenAccent({ mode: 'bossRush', selectingStage: true, entryBoss: 2, heroAccent });
    expect(themed.accent).toBe(stageContentFor(2).accent);
    expect(themed.bossTheme?.bossName).toBe(BOSS_NAMES[stageContentFor(2).boss]);
  });

  it('gives the screen back to the hunter when the rail closes', () => {
    expect(menuScreenAccent({ mode: 'bossRush', selectingStage: false, entryBoss: 2, heroAccent }).accent)
      .toBe(heroAccent);
  });

  it('leaves the hunter owning Story and Survival selection', () => {
    (['story', 'survival', 'lanternDefense', 'training'] as const).forEach((mode) => {
      const themed = menuScreenAccent({ mode, selectingStage: true, entryBoss: 4, heroAccent });
      expect(themed.accent).toBe(heroAccent);
      expect(themed.bossTheme).toBeNull();
    });
  });
});
