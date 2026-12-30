import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { BOSS_ATLASES, BOSS_DEATH_SPRITES } from './config';
import type { BossId } from './types';

/**
 * Sprite audit: every lord must have real art on disk for the body sheet and
 * the death sheet. A missing or misnamed file is the only way a boss can be
 * drawn with the procedural fallback for the whole fight (the triangle body,
 * or Kitsune's procedural fox), so this pins the files the renderer asks for.
 */

const here = dirname(fileURLToPath(import.meta.url));
const RESOURCES = join(here, '..', '..', 'public', 'resources');

const LORDS: BossId[] = ['samurai', 'inferno', 'dragononi', 'demongod', 'kitsune', 'arachnid', 'kurokage'];

function onDisk(file: string): boolean {
  return existsSync(join(RESOURCES, file));
}

describe('boss sprite audit', () => {
  it.each(LORDS)('%s has a body sheet on disk', (bossId) => {
    const atlas = BOSS_ATLASES[bossId];
    expect(atlas, `${bossId} is missing a body atlas`).toBeDefined();
    expect(onDisk(atlas.file), `${atlas.file} not found`).toBe(true);
  });

  it.each(LORDS)('%s has a death sheet on disk', (bossId) => {
    const death = BOSS_DEATH_SPRITES[bossId];
    expect(death, `${bossId} is missing a death sprite`).toBeDefined();
    expect(onDisk(death.file), `${death.file} not found`).toBe(true);
  });

  it('Kurokage has its Awakened Form sheet on disk', () => {
    const phase3 = BOSS_ATLASES.kurokage.phase3;
    expect(phase3, 'Kurokage is missing its phase-3 atlas').toBeDefined();
    expect(onDisk(phase3!.file), `${phase3!.file} not found`).toBe(true);
  });

  it('every body sheet uses the 4x4 row contract the renderer reads', () => {
    for (const bossId of LORDS) {
      const atlas = BOSS_ATLASES[bossId];
      expect(atlas.columns, bossId).toBe(4);
      expect(atlas.rows, bossId).toBe(4);
      expect(atlas.width / atlas.columns, bossId).toBe(atlas.cellSize);
    }
  });
});
