import { GENERATED_UPDATES } from './generatedUpdates';

export interface UpdateEntry {
  version: string;
  date: string;
  tag: 'NEW' | 'AUDIO' | 'COMBAT' | 'UI';
  title: string;
  highlights: string[];
}

export const GAME_UPDATES: readonly UpdateEntry[] = GENERATED_UPDATES;
