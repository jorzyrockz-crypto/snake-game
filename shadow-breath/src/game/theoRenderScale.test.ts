import { describe, expect, it } from 'vitest';
import {
  drawGame,
  heroBodyBox,
  heroBodyScale,
  heroHeadLift,
} from './renderer';
import { CHARACTERS, HERO_RENDER_SIZE, groundY } from './config';
import { PET_CONFIGS } from './pets';
import { createGameState } from './simulation';
import { applyGraphicsPreset } from './graphicsSettings';

/**
 * Theo's body sprite is drawn at `renderScale` 0.85 (a 14-year-old silhouette)
 * while his 2K atlas, hurtbox, 148 melee reach, Aegis shield, Earth Mark VFX and
 * Pebble all stay at 1.0. Lumi shares the 0.85 visual scale but shrinks about
 * her hovering centre (she flies — no lane line to pin to), so her head drops
 * by half as much. These tests read the actual draw calls: a recording
 * 2D context tracks the transform stack, so every blit can be checked in
 * canvas space — width, height, and where its bottom edge landed.
 */

type Mat = { a: number; b: number; c: number; d: number; e: number; f: number };
const identity = (): Mat => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });

interface Blit {
  key: string;
  /** Canvas-space bounding box of the destination rect (after the transform stack). */
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  w: number;
  h: number;
  op: unknown;
}

interface TextDraw {
  text: string;
  x: number;
  y: number;
}

function recordingCtx(blits: Blit[], texts: TextDraw[]): CanvasRenderingContext2D {
  const stack: Mat[] = [];
  let m: Mat = identity();
  const gradient = { addColorStop: () => undefined };
  const target: Record<string, unknown> = {
    canvas: { width: 960, height: 540 },
    measureText: () => ({ width: 10 }),
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
    save: () => {
      stack.push({ ...m });
    },
    restore: () => {
      const prev = stack.pop();
      if (prev) m = prev;
    },
    translate: (tx: number, ty: number) => {
      m = { ...m, e: m.e + m.a * tx + m.c * ty, f: m.f + m.b * tx + m.d * ty };
    },
    scale: (sx: number, sy: number) => {
      m = { ...m, a: m.a * sx, b: m.b * sx, c: m.c * sy, d: m.d * sy };
    },
    rotate: (rad: number) => {
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      m = {
        a: m.a * cos + m.c * sin,
        b: m.b * cos + m.d * sin,
        c: -m.a * sin + m.c * cos,
        d: -m.b * sin + m.d * cos,
        e: m.e,
        f: m.f,
      };
    },
    setTransform: () => {
      m = identity();
    },
    drawImage: (...args: unknown[]) => {
      if (args.length < 9) return;
      const img = args[0] as { __key?: string };
      const [, , , , dx, dy, dw, dh] = args.slice(1, 9) as number[];
      const corners: Array<[number, number]> = [
        [dx, dy],
        [dx + dw, dy],
        [dx, dy + dh],
        [dx + dw, dy + dh],
      ];
      const xs = corners.map(([x, y]) => m.a * x + m.c * y + m.e);
      const ys = corners.map(([x, y]) => m.b * x + m.d * y + m.f);
      blits.push({
        key: img.__key ?? 'unknown',
        x0: Math.min(...xs),
        x1: Math.max(...xs),
        y0: Math.min(...ys),
        y1: Math.max(...ys),
        w: Math.max(...xs) - Math.min(...xs),
        h: Math.max(...ys) - Math.min(...ys),
        op: target.globalCompositeOperation,
      });
    },
    fillText: (text: string, x: number, y: number) => {
      texts.push({
        text,
        x: m.a * x + m.c * y + m.e,
        y: m.b * x + m.d * y + m.f,
      });
    },
  };
  return new Proxy(target, {
    get(t, prop) {
      if (prop in t) return t[prop as string];
      return () => undefined;
    },
    set(t, prop, value) {
      t[prop as string] = value;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
}

const fakeAssets = {
  get: (key: string) => ({
    __key: key,
    complete: true,
    naturalWidth: 2048,
    naturalHeight: 2048,
    src: 'fake-atlas',
  }),
  ensureLoaded: () => Promise.resolve(),
} as unknown as Parameters<typeof drawGame>[2];

const GRAPHICS = applyGraphicsPreset('low');

/** Body-sheet asset keys for a hero (desktop + `-full` crisp twins, pose + state sheets). */
const bodyKeys = (hero: string): string[] => [
  hero,
  `${hero}-full`,
  `${hero}States`,
  `${hero}States-full`,
];

function render(char: 'theo' | 'yuki' | 'lumi', mutate?: (state: ReturnType<typeof createGameState>) => void, overT = 0) {
  const blits: Blit[] = [];
  const texts: TextDraw[] = [];
  const state = createGameState(char, 'story');
  state.enemies = [];
  state.bossHazards = [];
  state.shake = 0;
  state.effects = [];
  state.pet = null;
  mutate?.(state);
  drawGame(recordingCtx(blits, texts), state, fakeAssets, undefined, GRAPHICS, undefined, overT);
  return { state, blits, texts };
}

const THEO_SCALE = CHARACTERS.theo.renderScale ?? 1;
const THEO_SIZE = HERO_RENDER_SIZE * THEO_SCALE;

describe('hero renderScale — config & helpers', () => {
  it('sets 0.85 on Theo and Lumi and leaves every other hero at the 1.0 default', () => {
    expect(CHARACTERS.theo.renderScale).toBe(0.85);
    expect(CHARACTERS.lumi.renderScale).toBe(0.85);
    for (const [id, hero] of Object.entries(CHARACTERS)) {
      if (id === 'theo' || id === 'lumi') continue;
      expect(hero.renderScale, id).toBeUndefined();
    }
    expect(heroBodyScale(CHARACTERS.theo)).toBeCloseTo(0.85, 10);
    expect(heroBodyScale(CHARACTERS.lumi)).toBeCloseTo(0.85, 10);
    for (const [id, hero] of Object.entries(CHARACTERS)) {
      if (id !== 'theo' && id !== 'lumi') expect(heroBodyScale(hero), id).toBe(1);
    }
  });

  it('keeps the feet edge fixed and moves only the top of the body box', () => {
    const feetY = 400;
    const theo = heroBodyBox(CHARACTERS.theo, 300, feetY);
    const yuki = heroBodyBox(CHARACTERS.yuki, 300, feetY);
    expect(theo.bottom).toBe(feetY);
    expect(theo.size).toBeCloseTo(HERO_RENDER_SIZE * 0.85, 10);
    expect(theo.top).toBeCloseTo(feetY - HERO_RENDER_SIZE * 0.85, 10);
    // Same centre line, same baseline — only the height differs.
    expect((theo.left + theo.right) / 2).toBe(300);
    expect((yuki.left + yuki.right) / 2).toBe(300);
    expect(yuki.bottom).toBe(feetY);
    expect(yuki.size).toBe(HERO_RENDER_SIZE);
    expect(theo.top).toBeGreaterThan(yuki.top);
  });

  it('lifts head-anchored overlays by exactly the height the head dropped (and 0 for everyone else)', () => {
    expect(heroHeadLift(CHARACTERS.theo)).toBeCloseTo(HERO_RENDER_SIZE * 0.15, 10);
    // Lumi scales about her hovering centre, so only half the shrink comes
    // off the top: her head drops by half the feet-anchored lift.
    expect(heroHeadLift(CHARACTERS.lumi)).toBeCloseTo((HERO_RENDER_SIZE * 0.15) / 2, 10);
    for (const [id, hero] of Object.entries(CHARACTERS)) {
      if (id !== 'theo' && id !== 'lumi') expect(heroHeadLift(hero), id).toBe(0);
    }
  });

  it('never touches gameplay constants — atlas files, hurtbox and 148 reach are unchanged', () => {
    // The atlas is still the full-resolution 2K sheet.
    expect(CHARACTERS.theo.atlasSize).toBe(2048);
    expect(CHARACTERS.theo.cellSize).toBe(512);
    // Reach/hp/speed are the shipped gameplay numbers.
    expect(CHARACTERS.theo.range).toBe(148);
    expect(CHARACTERS.theo.hp).toBe(100); // -20% base stats pass (was 125)
    expect(CHARACTERS.theo.speed).toBe(232);
    // And the scale is a pure visual field, not a gameplay one.
    expect('renderScale' in CHARACTERS.theo).toBe(true);
  });
});

describe('Theo body blits — scaled, feet-anchored, every state', () => {
  const cases: Array<{ name: string; mutate?: (s: ReturnType<typeof createGameState>) => void; overT?: number }> = [
    { name: 'idle' },
    { name: 'run', mutate: (s) => { s.player.moving = true; } },
    {
      name: 'attack',
      mutate: (s) => {
        s.player.attack = { kind: 'light', time: 0.1, duration: 0.3, hitAt: 0.12, combo: 0, hit: false };
      },
    },
    { name: 'jump', mutate: (s) => { s.player.jump = 60; s.player.jumpVy = 200; } },
    { name: 'hurt', mutate: (s) => { s.player.hurtT = 0.3; } },
    { name: 'death', mutate: (s) => { s.over = true; s.victory = false; }, overT: 0.5 },
  ];

  for (const c of cases) {
    it(`draws the ${c.name} body at 0.85 with its bottom edge on the lane line`, () => {
      const { state, blits } = render('theo', c.mutate, c.overT ?? 0);
      const keys = bodyKeys('theo');
      const body = blits.filter((b) => keys.includes(b.key));
      expect(body.length, `${c.name}: a body blit must exist`).toBeGreaterThan(0);
      const feet = groundY(state.player.lane) - state.player.jump;
      // Jump / hurt / death come from the second (state) sheet, so prove those
      // rows are the ones being scaled, not just the base atlas.
      if (c.name === 'jump' || c.name === 'hurt' || c.name === 'death') {
        expect(body.some((b) => b.key.includes('States')), `${c.name}: state sheet row`).toBe(true);
      }
      for (const b of body) {
        expect(b.w, `${c.name}: body width`).toBeCloseTo(THEO_SIZE, 6);
        expect(b.h, `${c.name}: body height`).toBeCloseTo(THEO_SIZE, 6);
        // Bottom edge pinned to the same baseline the 148px sprite used.
        expect(b.y1, `${c.name}: feet anchor`).toBeCloseTo(feet, 6);
        expect(b.y0, `${c.name}: head top`).toBeCloseTo(feet - THEO_SIZE, 6);
        // Horizontally centred on the hero, never drifting sideways.
        expect((b.x0 + b.x1) / 2, `${c.name}: centre`).toBeCloseTo(state.player.x, 6);
      }
    });
  }

  it('holds the same feet-anchored 0.85 box on the half-resolution mobile atlas', () => {
    // Phones draw the 1024² sibling (cellOf derives the cell from the image),
    // and the Performance dial skips the `-full` twin. The destination rect is
    // the same one, so the scale and the baseline must survive both.
    const mobileAssets = {
      get: (key: string) => ({
        __key: key,
        complete: true,
        naturalWidth: key.endsWith('-full') ? 2048 : 1024,
        naturalHeight: key.endsWith('-full') ? 2048 : 1024,
        src: 'fake-mobile',
      }),
      ensureLoaded: () => Promise.resolve(),
    } as unknown as Parameters<typeof drawGame>[2];
    const graphics = { ...GRAPHICS, heroSpriteQuality: 'performance' as const };
    const blits: Blit[] = [];
    const texts: TextDraw[] = [];
    const state = createGameState('theo', 'story');
    state.enemies = [];
    state.bossHazards = [];
    state.shake = 0;
    state.effects = [];
    state.pet = null;
    drawGame(recordingCtx(blits, texts), state, mobileAssets, undefined, graphics);
    const body = blits.filter((b) => b.key === 'theo');
    expect(body.length).toBeGreaterThan(0);
    const feet = groundY(state.player.lane) - state.player.jump;
    for (const b of body) {
      expect(b.w).toBeCloseTo(THEO_SIZE, 6);
      expect(b.y1).toBeCloseTo(feet, 6);
      expect(b.y0).toBeCloseTo(feet - THEO_SIZE, 6);
    }
  });

  it('keeps the 148px body for heroes without a renderScale', () => {
    const { state, blits } = render('yuki');
    const body = blits.filter((b) => bodyKeys('yuki').includes(b.key));
    expect(body.length).toBeGreaterThan(0);
    const feet = groundY(state.player.lane) - state.player.jump;
    for (const b of body) {
      expect(b.w).toBeCloseTo(HERO_RENDER_SIZE, 6);
      expect(b.y1).toBeCloseTo(feet, 6);
    }
  });

  it('does not let the scale leak into anything that is not his body', () => {
    // Same scene, same effect, two heroes: every non-body blit must measure
    // identically, so the 0.85 is confined to the body sprite.
    const effect = {
      kind: 'earthAegis' as const,
      x: 300,
      lane: 1,
      facing: 1,
      time: 0.6,
      duration: 4,
      delay: 0,
      hit: false,
      pulse: 0,
      hits: [],
      damage: 0,
    };
    // Pebble's Earth Mark passive VFX rides the shared pet-VFX sheet; it must
    // stay at 1.0 too (it is a debuff marker on the demon, not part of Theo).
    const mark = {
      kind: 'pebbleEarthMark' as const,
      x: 360,
      lane: 1,
      facing: 1,
      time: 0.4,
      duration: 3,
      delay: 0,
      hit: false,
      pulse: 0,
      hits: [],
    };
    const theo = render('theo', (s) => { s.effects = [{ ...effect }, { ...mark }]; });
    const yuki = render('yuki', (s) => { s.effects = [{ ...effect }, { ...mark }]; });
    const theoBody = new Set(bodyKeys('theo'));
    const yukiBody = new Set(bodyKeys('yuki'));
    const theoOther = theo.blits.filter((b) => !theoBody.has(b.key));
    const yukiOther = yuki.blits.filter((b) => !yukiBody.has(b.key));
    // The Aegis shield sheet is actually on screen in both frames.
    const aegisKeys = theoOther.map((b) => b.key).filter((k) => /theo|aegis/i.test(k));
    expect(aegisKeys.length).toBeGreaterThan(0);
    // And it is drawn at the same size for both heroes — VFX stay at 1.0.
    const theoAegis = theoOther.filter((b) => /aegis/i.test(b.key));
    const yukiAegis = yukiOther.filter((b) => /aegis/i.test(b.key));
    expect(theoAegis.length).toBe(yukiAegis.length);
    theoAegis.forEach((b, i) => {
      expect(b.w).toBeCloseTo(yukiAegis[i].w, 6);
      expect(b.h).toBeCloseTo(yukiAegis[i].h, 6);
      expect(b.w).not.toBeCloseTo(THEO_SIZE, 3);
    });
    // Nothing else in the frame picked up the body scale.
    for (const b of theoOther) {
      expect(b.w, `${b.key} must not be scaled by the hero body scale`).not.toBeCloseTo(THEO_SIZE, 3);
    }
    // Pebble's Earth Mark VFX sheet: same blits, same size, for both heroes.
    const theoMark = theoOther.filter((b) => b.key === 'pebbleVfx');
    const yukiMark = yukiOther.filter((b) => b.key === 'pebbleVfx');
    expect(theoMark.length).toBeGreaterThan(0);
    expect(theoMark.length).toBe(yukiMark.length);
    theoMark.forEach((b, i) => {
      expect(b.w).toBeCloseTo(yukiMark[i].w, 6);
      expect(b.h).toBeCloseTo(yukiMark[i].h, 6);
    });
  });
});

describe('Lumi body blits — scaled 0.85 about her hovering centre, never pinned', () => {
  const LUMI_SIZE = HERO_RENDER_SIZE * 0.85;
  // Lumi's Ethereal Flight hover (renderer): 12px base + a ±3px bob, full
  // unless knocked back. None of these states knock her back, so the dip is 0.
  const hoverOf = (s: ReturnType<typeof createGameState>) => 12 + Math.sin(s.elapsed * 3.2) * 3;

  const cases: Array<{ name: string; mutate?: (s: ReturnType<typeof createGameState>) => void }> = [
    { name: 'idle' },
    { name: 'run', mutate: (s) => { s.player.moving = true; } },
    {
      name: 'attack',
      mutate: (s) => {
        s.player.attack = { kind: 'light', time: 0.1, duration: 0.3, hitAt: 0.12, combo: 0, hit: false };
      },
    },
    { name: 'jump', mutate: (s) => { s.player.jump = 60; s.player.jumpVy = 200; } },
  ];

  for (const c of cases) {
    it(`draws the ${c.name} body at 0.85 about its hovering centre`, () => {
      const { state, blits } = render('lumi', c.mutate);
      const keys = bodyKeys('lumi');
      const body = blits.filter((b) => keys.includes(b.key));
      expect(body.length, `${c.name}: a body blit must exist`).toBeGreaterThan(0);
      if (c.name === 'jump') {
        expect(body.some((b) => b.key.includes('States')), `${c.name}: state sheet row`).toBe(true);
      }
      // The feet anchor she would have had unscaled: lane line minus jump and
      // hover (no lane hop in these states).
      const anchorY = groundY(state.player.lane) - state.player.jump - hoverOf(state);
      for (const b of body) {
        expect(b.w, `${c.name}: body width`).toBeCloseTo(LUMI_SIZE, 6);
        expect(b.h, `${c.name}: body height`).toBeCloseTo(LUMI_SIZE, 6);
        // Centre fixed at the hovered centre — NOT pinned to the feet anchor:
        // half the shrink comes off the bottom, so her feet rise into the hover.
        expect((b.y0 + b.y1) / 2, `${c.name}: centre`).toBeCloseTo(anchorY - HERO_RENDER_SIZE / 2, 6);
        expect(b.y1, `${c.name}: feet lifted off the anchor`).toBeCloseTo(
          anchorY + (HERO_RENDER_SIZE * (0.85 - 1)) / 2,
          6,
        );
        // Head dropped by exactly heroHeadLift — the same amount the clone-mark
        // overlays shift down, so the pips keep their gap above her halo.
        expect(b.y0 - (anchorY - HERO_RENDER_SIZE), `${c.name}: head drop`).toBeCloseTo(
          heroHeadLift(CHARACTERS.lumi),
          6,
        );
        expect((b.x0 + b.x1) / 2, `${c.name}: centre x`).toBeCloseTo(state.player.x, 6);
      }
    });
  }
});

describe('Theo companions & overlays keep their own scale', () => {
  it('draws Pebble at his own 0.42 scale, untouched by the 0.85', () => {
    const blits: Blit[] = [];
    const texts: TextDraw[] = [];
    const state = createGameState('theo', 'story');
    state.enemies = [];
    state.bossHazards = [];
    state.shake = 0;
    state.effects = [];
    drawGame(recordingCtx(blits, texts), state, fakeAssets, undefined, GRAPHICS);
    const pebbleKey = PET_CONFIGS.pebble.atlas.asset;
    const pebble = blits.filter((b) => b.key === pebbleKey);
    expect(pebble.length).toBeGreaterThan(0);
    const expected = HERO_RENDER_SIZE * PET_CONFIGS.pebble.scale;
    for (const b of pebble) {
      expect(b.w).toBeCloseTo(expected, 6);
      expect(b.h).toBeCloseTo(expected, 6);
      expect(b.w).not.toBeCloseTo(THEO_SIZE, 3);
    }
  });

  it('keeps the Dojo clone-mark rows the same distance above his (shorter) head', () => {
    const mark = (s: ReturnType<typeof createGameState>) => {
      s.player.cloneStunTimer = 1;
    };
    const theo = render('theo', mark);
    const yuki = render('yuki', mark);
    const theoText = theo.texts.find((t) => t.text === 'OVERLOADED!');
    const yukiText = yuki.texts.find((t) => t.text === 'OVERLOADED!');
    expect(theoText).toBeDefined();
    expect(yukiText).toBeDefined();
    // Same feet baseline for both heroes, so the difference is exactly the
    // height the scaled body lost — the label sits lower, hugging his head
    // instead of floating up where the 148px head used to be.
    expect(theoText!.y - yukiText!.y).toBeCloseTo(heroHeadLift(CHARACTERS.theo), 6);
  });
});