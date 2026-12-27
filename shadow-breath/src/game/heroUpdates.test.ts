import { describe, expect, it } from 'vitest';
import {
  BASIC_ATTACK_DESCRIPTIONS,
  CHARACTERS,
  HERO_SKILL_IDS,
  HERO_UPDATES,
  SKILL_DEFINITIONS,
} from './config';
import type { CharacterId } from './types';

const HEROES = Object.keys(CHARACTERS) as CharacterId[];

describe('hero presentation data (dossier descriptions + update showcase)', () => {
  it('every hero skill carries a player-facing description', () => {
    for (const hero of HEROES) {
      for (const skillId of HERO_SKILL_IDS[hero]) {
        const description = SKILL_DEFINITIONS[skillId].description;
        expect(description, `${skillId} description`).toBeTruthy();
        expect(description.length).toBeGreaterThanOrEqual(20);
      }
    }
  });

  it('basic attack descriptions cover every hero', () => {
    for (const hero of HEROES) {
      expect(BASIC_ATTACK_DESCRIPTIONS[hero]?.length).toBeGreaterThanOrEqual(20);
    }
  });

  it('hero update entries reference real heroes and carry change notes', () => {
    for (const [id, entry] of Object.entries(HERO_UPDATES)) {
      expect(HEROES).toContain(id as CharacterId);
      expect(entry?.tag.length).toBeGreaterThan(0);
      expect(entry?.changes.length).toBeGreaterThan(0);
      for (const change of entry?.changes ?? []) {
        expect(change.length).toBeGreaterThan(10);
      }
    }
  });
});
