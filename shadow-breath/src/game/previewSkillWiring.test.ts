import { describe, expect, it } from 'vitest';
import { drawCharacterPreview, type PreviewSkillSlot } from './renderer';
import { CHARACTERS } from './config';
import type { CharacterId } from './types';

/**
 * Dossier-preview skill wiring.
 *
 * Two bugs this guards against, both invisible in battle:
 *  - Asta had an empty `PREVIEW_SKILL_ATLAS` entry, so her dossier preview
 *    played no skill VFX at all (only the generic cast ring).
 *  - Gwyn's entry pointed at Vexa's effect kinds, so his preview painted
 *    Vexa's sheets over Gwyn.
 *
 * Both heroes keep their skill/ult art on hero-specific sheets rather than
 * SKILL_ATLASES, so they need their own preview branch — the same way Jorux
 * already had one. Their action atlas only carries idle/run/jump/basic, so
 * the preview must also swap to their dedicated cast sheets for the pose.
 */

const SLOTS: PreviewSkillSlot[] = ['basic', 'skill1', 'skill2', 'skill3', 'ult'];
const HEROES = Object.keys(CHARACTERS) as CharacterId[];

interface Blit {
  key: string;
  sx: number;
  sy: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

const fakeImage = (key: string) => ({
  __key: key,
  complete: true,
  naturalWidth: 2048,
  naturalHeight: 2048,
  src: `fake:${key}`,
});

const assets = {
  get: (key: string) => fakeImage(key),
  ensureLoaded: () => Promise.resolve(),
} as unknown as Parameters<typeof drawCharacterPreview>[2];

/** Renders one preview frame and records every drawImage (sheet + source cell). */
function renderPreview(hero: CharacterId, slot: PreviewSkillSlot, elapsed = 0.3, duration = 0.85): Blit[] {
  const blits: Blit[] = [];
  const grad = { addColorStop: () => undefined };
  const target: Record<string, unknown> = {
    canvas: { width: 420, height: 520 },
    measureText: () => ({ width: 10 }),
    createLinearGradient: () => grad,
    createRadialGradient: () => grad,
    drawImage: (...args: unknown[]) => {
      if (args.length < 9) return;
      const img = args[0] as { __key?: string };
      blits.push({
        key: img.__key ?? 'unknown',
        sx: args[1] as number,
        sy: args[2] as number,
        x: args[5] as number,
        y: args[6] as number,
        w: args[7] as number,
        h: args[8] as number,
      });
    },
  };
  const ctx = new Proxy(target, {
    get: (t, prop) => (prop in t ? t[prop as string] : () => undefined),
    set: (t, prop, value) => {
      t[prop as string] = value;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
  drawCharacterPreview(ctx, hero, assets, 0, 'full', { slot, elapsed, duration }, 'spotlight', null);
  return blits;
}

const keysOf = (blits: Blit[]) => blits.map((b) => b.key);

/** The figure's own action atlas — everything else is VFX, a cast sheet or a pet. */
const isFigureAtlas = (hero: CharacterId, key: string) => key === `${hero}Action`;
const isPet = (key: string) => key.endsWith('Pet');

describe('dossier preview skill wiring', () => {
  it('keeps every hero\'s preview on that hero\'s own sheets', () => {
    for (const hero of HEROES) {
      for (const slot of SLOTS) {
        const keys = keysOf(renderPreview(hero, slot));
        const foreign = keys.filter((k) => HEROES.some((other) => other !== hero && k.startsWith(other)));
        expect(foreign, `${hero} ${slot} borrowed another hero's sheet`).toEqual([]);
      }
    }
  });

  it('plays real VFX for every skill slot of every hero (no empty preview)', () => {
    for (const hero of HEROES) {
      for (const slot of SLOTS) {
        const vfx = keysOf(renderPreview(hero, slot)).filter(
          (k) => !isFigureAtlas(hero, k) && !isPet(k),
        );
        expect(vfx.length, `${hero} ${slot} drew no skill VFX`).toBeGreaterThan(0);
      }
    }
  });

  it('wires Asta\'s preview to her own projectile, cast and Sanctuary sheets', () => {
    for (const slot of SLOTS) {
      const keys = keysOf(renderPreview('asta', slot));
      expect(keys.every((k) => k.startsWith('asta'))).toBe(true);
      if (slot === 'ult') {
        expect(keys).toContain('astaSanctuaryVfx');
        expect(keys).toContain('astaUltCast');
        expect(keys).not.toContain('astaAction');
      } else if (slot === 'basic') {
        // Basic still uses the action atlas's own attack row.
        expect(keys).toContain('astaProjectiles');
        expect(keys).toContain('astaAction');
      } else {
        // Skill poses come from her dedicated cast sheet, not the action atlas.
        expect(keys).toContain('astaProjectiles');
        expect(keys).toContain('astaSkills');
        expect(keys).not.toContain('astaAction');
      }
    }
  });

  it('never paints Vexa\'s VFX over Gwyn, and uses his own sheets instead', () => {
    for (const slot of SLOTS) {
      const keys = keysOf(renderPreview('gwyn', slot));
      expect(keys.filter((k) => k.startsWith('vexa')), `${slot} drew Vexa art`).toEqual([]);
      expect(keys.every((k) => k.startsWith('gwyn'))).toBe(true);
      if (slot === 'ult') {
        expect(keys).toContain('gwynUltVfx');
        expect(keys).toContain('gwynUltCast');
        expect(keys).not.toContain('gwynAction');
      } else if (slot === 'basic') {
        expect(keys).toContain('gwynProjectiles');
        expect(keys).toContain('gwynAction');
      } else {
        expect(keys).toContain('gwynProjectiles');
        expect(keys).toContain('gwynSkills');
        expect(keys).not.toContain('gwynAction');
      }
    }
  });

  it('advances Asta\'s and Gwyn\'s ult frames across the preview window', () => {
    for (const hero of ['asta', 'gwyn'] as const) {
      const early = renderPreview(hero, 'ult', 0.05, 1.15);
      const late = renderPreview(hero, 'ult', 0.95, 1.15);
      const cells = (blits: Blit[]) => blits.filter((b) => b.key.endsWith('Vfx')).map((b) => `${b.sx}:${b.sy}`);
      expect(cells(early)).not.toEqual(cells(late));
    }
  });

  it('still plays Jorux\'s dedicated dragonfire preview', () => {
    const keys = keysOf(renderPreview('jorux', 'skill1'));
    expect(keys).toContain('joruxVfx');
  });
});