import { CHARACTERS, HUNTER_BACKDROPS, backdropForStage } from './config';
import type { CharacterId, GameMode } from './types';

export interface ArenaDecodeEntry {
  key: string;
  weight: number;
}

/**
 * Lightweight decode set for Shadow Arena: the arena backdrop, each
 * fighter's dossier backdrop (their side of the versus screen), and the
 * two sprite atlases (never Story bosses, demons, or clan minions).
 * Duplicate keys (mirror matches, shared dossier art) merge weights.
 */
export function arenaDecodeEntries(
  stage: number,
  playerChar: CharacterId,
  rivalChar: CharacterId,
  mode: GameMode = 'arena',
): ArenaDecodeEntry[] {
  const weights = new Map<string, number>();
  const add = (key: string, weight: number) =>
    weights.set(key, (weights.get(key) ?? 0) + weight);
  add(backdropForStage(stage, mode).asset, 14);
  add(HUNTER_BACKDROPS[playerChar], 11);
  add(HUNTER_BACKDROPS[rivalChar], 11);
  add(CHARACTERS[playerChar].asset, 32);
  add(CHARACTERS[rivalChar].asset, 32);
  return [...weights].map(([key, weight]) => ({ key, weight }));
}
