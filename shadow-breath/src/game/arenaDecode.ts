import { CHARACTERS, backdropForStage } from './config';
import type { CharacterId, GameMode } from './types';

export interface ArenaDecodeEntry {
  key: string;
  weight: number;
}

/**
 * Lightweight decode set for Shadow Arena: only the arena backdrop and the
 * two fighters' sprite atlases (never Story bosses, demons, or clan minions).
 */
export function arenaDecodeEntries(
  stage: number,
  playerChar: CharacterId,
  rivalChar: CharacterId,
  mode: GameMode = 'arena',
): ArenaDecodeEntry[] {
  return [
    { key: backdropForStage(stage, mode).asset, weight: 34 },
    { key: CHARACTERS[playerChar].asset, weight: 33 },
    { key: CHARACTERS[rivalChar].asset, weight: 33 },
  ];
}
