import { BOSS_NAMES, BOSS_RUSH_FIGHTS, backdropForStage, stageContentFor } from './config';
import type { BossId, GameMode } from './types';

/**
 * The gauntlet is ranked in Roman numerals — cards, header and CTA share them.
 * Seven ranks: the six lords, then VII for the sovereign on the throne.
 */
export const BOSS_ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'] as const;

export interface BossRushEntryTheme {
  /** 1–7 (six lords, then the sovereign). */
  bossIndex: number;
  roman: string;
  bossId: BossId;
  /** The boss standing there (`Oni Lord`), not the chapter (`Cherry Blossom Shrine`). */
  bossName: string;
  bossTitle: string;
  bossThreat: string;
  /** The place the boss is fought in — context for the header, never a card label. */
  arenaName: string;
  accent: string;
  backdropFile: string;
  fightsLeft: number;
}

export function clampBossIndex(boss: number): number {
  return Math.max(1, Math.min(BOSS_RUSH_FIGHTS, Math.floor(boss) || 1));
}

/**
 * Everything the Boss Rush selection needs to be themed by the boss you would
 * enter on: its accent, its own arena art, its arena, its rank.
 *
 * The values are not new — they are the ones the stage loading screen already
 * uses (`stageContentFor` / `backdropForStage`), so the rail, the load card and
 * the fight all describe the same boss the same way.
 */
export function bossRushEntryTheme(boss: number): BossRushEntryTheme {
  const bossIndex = clampBossIndex(boss);
  const content = stageContentFor(bossIndex);
  return {
    bossIndex,
    roman: BOSS_ROMAN[bossIndex - 1],
    bossId: content.boss,
    bossName: BOSS_NAMES[content.boss],
    bossTitle: content.bossTitle ?? 'Demon',
    bossThreat: content.bossThreat ?? '',
    arenaName: content.name,
    accent: content.accent ?? '#fde68a',
    backdropFile: backdropForStage(bossIndex, 'bossRush').file,
    fightsLeft: BOSS_RUSH_FIGHTS - bossIndex + 1,
  };
}

/** The accent an individual rail card carries: its own boss's, not the difficulty's. */
export function bossRushNodeAccent(boss: number): string {
  return stageContentFor(boss).accent ?? '#fde68a';
}

/**
 * Whose screen the menu is.
 *
 * The hunter's accent is the default, in every mode, on the dossier. While the
 * gauntlet rail is open in Boss Rush the screen belongs to the boss you are about
 * to enter on — that is the one place where the hero is no longer the subject, so
 * its accent (and, in `MainMenu`, its arena backdrop) takes over. Nothing else in
 * the app reads this.
 */
export function menuScreenAccent(args: {
  mode: GameMode;
  selectingStage: boolean;
  entryBoss: number;
  heroAccent: string;
}): { accent: string; bossTheme: BossRushEntryTheme | null } {
  const bossTheme = args.mode === 'bossRush' && args.selectingStage
    ? bossRushEntryTheme(args.entryBoss)
    : null;
  return { accent: bossTheme?.accent ?? args.heroAccent, bossTheme };
}

/**
 * Whether a mode panel owns the act of starting the run.
 *
 * Story's chapter grid has no meter, so the menu's own CTA starts it. Survival's
 * arena ladder and Boss Rush's gauntlet rail both *become* their loading screen,
 * so the panel's pill is the start control and the menu's has to step aside —
 * two start buttons on one screen, or an Enter key that skips the decode, would
 * break the promise the meter makes.
 */
export function menuPanelOwnsEntry(args: {
  mode: GameMode;
  selectingStage: boolean;
}): boolean {
  return args.selectingStage && (args.mode === 'survival' || args.mode === 'bossRush');
}

/**
 * Whose figure the menu's stage carries.
 *
 * The hunter stands in that column in every mode and every state — except while
 * the Boss Rush gauntlet is open, where the boss you would enter on takes the
 * column over. One figure there, never two: `MainMenu` renders the hunter only
 * when this says so, and `BossRushSelection` renders the boss on the same terms.
 */
export function menuFigureOwner(args: {
  mode: GameMode;
  selectingStage: boolean;
}): 'hunter' | 'boss' {
  return args.mode === 'bossRush' && args.selectingStage ? 'boss' : 'hunter';
}

/**
 * The rail's header line: the rank, the arena you land in, and how much gauntlet
 * is left. The rank stays in words because that is what the mode counts.
 */
export function bossRushHeaderLine(theme: BossRushEntryTheme): string {
  const fights = `${theme.fightsLeft} fight${theme.fightsLeft === 1 ? '' : 's'} to the end`;
  return `Boss ${theme.roman} of ${BOSS_ROMAN[BOSS_RUSH_FIGHTS - 1]} · ${theme.arenaName} · ${fights}`;
}
