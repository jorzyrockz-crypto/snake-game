// The battle pose is a renderer feature with one hard constraint: the DEFAULT must
// stay the menu's selection sway. These tests drive drawCharacterPreview with a
// recording context so the row it picks is observable without a canvas.
import { describe, expect, it } from 'vitest';
import {
  ATLASES,
  CHARACTERS,
  STATE_ATLASES,
  SURVIVAL_ARENA_BLURBS,
  survivalArenaBlurbFor,
  survivalArenaNameFor,
} from '../game/config';
import type { AssetLibrary } from '../game/assets';
import {
  BATTLE_FLOURISH_LENGTH_MS,
  BATTLE_FLOURISH_PERIOD_MS,
  battlePoseBeat,
  previewPoseForMode,
  CELEBRATE_FRAME_MS,
  AIR_FRAME_MS,
  AIR_LIFT_PX,
  RUN_FRAME_MS,
  drawCharacterPreview,
} from './renderer';

const char = 'hana' as const;
const atlas = ATLASES[char];

/** A just-enough 2d context that records which atlas cell was drawn. */
function recordingContext() {
  const drawn: Array<{ sx: number; sy: number; dx: number; dy: number }> = [];
  const gradient = { addColorStop: () => {} };
  const ctx = {
    canvas: { width: 256, height: 256 },
    clearRect: () => {},
    fillRect: () => {},
    createRadialGradient: () => gradient,
    beginPath: () => {},
    ellipse: () => {},
    fill: () => {},
    save: () => {},
    restore: () => {},
    drawImage: (
      _img: unknown,
      sx: number,
      sy: number,
      _sw: number,
      _sh: number,
      dx: number,
      dy: number,
    ) => { drawn.push({ sx, sy, dx, dy }); },
    globalAlpha: 1,
    fillStyle: '',
    imageSmoothingEnabled: false,
    imageSmoothingQuality: 'low',
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, drawn };
}

/** Asset library whose hero atlas resolves to a complete image of the right size. */
function fakeAssets(): AssetLibrary {
  const image = { complete: true, naturalWidth: atlas.width, naturalHeight: atlas.height };
  return { get: () => image } as unknown as AssetLibrary;
}

function rowOf(drawn: Array<{ sx: number; sy: number; dx: number; dy: number }>): number | undefined {
  return drawn.length ? Math.floor(drawn[0].sy / atlas.cellSize) : undefined;
}

function frameOf(drawn: Array<{ sx: number; sy: number; dx: number; dy: number }>): number | undefined {
  return drawn.length ? Math.floor(drawn[0].sx / atlas.cellSize) : undefined;
}

function liftOf(drawn: Array<{ sx: number; sy: number; dx: number; dy: number }>): number | undefined {
  return drawn.length ? drawn[0].dy : undefined;
}

describe('hero preview poses', () => {
  it('keeps the selection sway as the default pose', () => {
    const { ctx, drawn } = recordingContext();
    drawCharacterPreview(ctx, char, fakeAssets(), 1200);
    expect(rowOf(drawn)).toBe(atlas.rowMap.idle);
  });

  it('stays idling in the battle pose between flourishes', () => {
    const { ctx, drawn } = recordingContext();
    drawCharacterPreview(ctx, char, fakeAssets(), BATTLE_FLOURISH_LENGTH_MS + 200, 'full', undefined, 'battle');
    expect(rowOf(drawn)).toBe(atlas.rowMap.idle);
  });

  it('swings on the attack row inside the flourish window', () => {
    const { ctx, drawn } = recordingContext();
    drawCharacterPreview(ctx, char, fakeAssets(), Math.floor(BATTLE_FLOURISH_LENGTH_MS / 2), 'full', undefined, 'battle');
    expect(rowOf(drawn)).toBe(atlas.rowMap.attack);
  });

  it('flourishes once per period, for the flourish length', () => {
    expect(battlePoseBeat(0).attacking).toBe(true);
    expect(battlePoseBeat(BATTLE_FLOURISH_LENGTH_MS - 1).attacking).toBe(true);
    expect(battlePoseBeat(BATTLE_FLOURISH_LENGTH_MS + 1).attacking).toBe(false);
    expect(battlePoseBeat(BATTLE_FLOURISH_PERIOD_MS + 10).attacking).toBe(true); // next cycle
    expect(battlePoseBeat(BATTLE_FLOURISH_LENGTH_MS / 2).progress).toBeCloseTo(0.5, 2);
  });
});

describe('dossier pose per mode', () => {
  it('gives each mode its own dossier pose', () => {
    expect(previewPoseForMode('survival')).toBe('battle');
    expect(previewPoseForMode('bossRush')).toBe('running');
    expect(previewPoseForMode('lanternDefense')).toBe('celebrate');
    expect(previewPoseForMode('training')).toBe('air');
    expect(previewPoseForMode('story')).toBe('spotlight');
  });

  it('draws the run row, cut at sprint cadence, for the running pose', () => {
    const { ctx, drawn } = recordingContext();
    drawCharacterPreview(ctx, char, fakeAssets(), 0, 'full', undefined, 'running');
    expect(rowOf(drawn)).toBe(atlas.rowMap.run);
    expect(atlas.rowMap.run).not.toBe(atlas.rowMap.idle);
    // four steps inside one cycle, then it repeats
    expect(frameOf(drawn)).toBe(0);
    const { ctx: ctx2, drawn: drawn2 } = recordingContext();
    drawCharacterPreview(ctx2, char, fakeAssets(), RUN_FRAME_MS * 3, 'full', undefined, 'running');
    expect(frameOf(drawn2)).toBe(3 % atlas.columns);
  });

  it('celebrates on the special row, pumping the frames instead of snapping back', () => {
    const at = (t: number) => {
      const { ctx, drawn } = recordingContext();
      drawCharacterPreview(ctx, char, fakeAssets(), t, 'full', undefined, 'celebrate');
      return { row: rowOf(drawn), frame: frameOf(drawn) };
    };
    expect(at(0).row).toBe(atlas.rowMap.special);
    expect(at(0).frame).toBe(0);
    expect(at(CELEBRATE_FRAME_MS * 3).frame).toBe(3 % atlas.columns);
    // last authored frame, then the gesture reverses rather than wrapping
    expect(at(CELEBRATE_FRAME_MS * atlas.columns).frame).toBe(atlas.columns - 2);
  });

  it('draws the jump from the second state sheet, not the action atlas', () => {
    const states = STATE_ATLASES[char];
    expect(states).toBeDefined();
    const { ctx, drawn } = recordingContext();
    drawCharacterPreview(ctx, char, fakeAssets(), 0, 'full', undefined, 'air');
    expect(rowOf(drawn)).toBe(states!.rowMap.air);
    // Row 0 happens to be both the action sheet's idle and the state sheet's jump,
    // so the cadence is what proves the state sheet is what got drawn: at 150 ms
    // the jump has already stepped to frame 1, while an idle loop would still be
    // on frame 0 (210 ms per frame).
    const frameAt = (t: number) => {
      const { ctx: c, drawn: d } = recordingContext();
      drawCharacterPreview(c, char, fakeAssets(), t, 'full', undefined, 'air');
      return frameOf(d);
    };
    expect(frameAt(AIR_FRAME_MS)).toBe(1 % states!.columns);
    expect(frameAt(AIR_FRAME_MS * 2)).toBe(2 % states!.columns);
    expect(frameAt(AIR_FRAME_MS * states!.columns)).toBe(0);
    const idle = recordingContext();
    drawCharacterPreview(idle.ctx, char, fakeAssets(), AIR_FRAME_MS, 'full');
    expect(frameOf(idle.drawn)).toBe(0);
    // ...and the arc is drawn, not baked: the cells are ground-locked, so the
    // pose alone would stay on the floor.
    const groundY = liftOf(idle.drawn)!;
    expect(liftOf(drawn)).toBe(groundY); // push-off frame is grounded
    const apex = recordingContext();
    drawCharacterPreview(apex.ctx, char, fakeAssets(), AIR_FRAME_MS * 2, 'full', undefined, 'air');
    expect(liftOf(apex.drawn)).toBe(groundY - AIR_LIFT_PX);
    const rise = recordingContext();
    drawCharacterPreview(rise.ctx, char, fakeAssets(), AIR_FRAME_MS, 'full', undefined, 'air');
    expect(liftOf(rise.drawn)!).toBeLessThan(groundY);
    expect(liftOf(rise.drawn)!).toBeGreaterThan(groundY - AIR_LIFT_PX);
  });

  it('falls back to the idle row when the state sheet is not loaded', () => {
    // The sheet is never preloaded (16.8MB decoded per hero), so a caller that
    // forgets to ask for it gets an idle hero, not a crash and not a blank.
    const actionAtlasOnly = {
      get: (key: string) =>
        key === CHARACTERS[char].asset
          ? { complete: true, naturalWidth: atlas.width, naturalHeight: atlas.height }
          : undefined,
    } as unknown as AssetLibrary;
    const { ctx, drawn } = recordingContext();
    drawCharacterPreview(ctx, char, actionAtlasOnly, 0, 'full', undefined, 'air');
    expect(rowOf(drawn)).toBe(atlas.rowMap.idle);
  });

  it('keeps the running pose off unless it is asked for', () => {
    const { ctx, drawn } = recordingContext();
    drawCharacterPreview(ctx, char, fakeAssets(), RUN_FRAME_MS * 3, 'full');
    expect(rowOf(drawn)).toBe(atlas.rowMap.idle);
  });
});

describe('survival arena copy', () => {
  it('gives every arena a line, and cycles with the wave', () => {
    expect(SURVIVAL_ARENA_BLURBS).toHaveLength(6);
    SURVIVAL_ARENA_BLURBS.forEach((line) => expect(line.trim().length).toBeGreaterThan(8));
    for (let wave = 1; wave <= 12; wave += 1) {
      expect(survivalArenaBlurbFor(wave)).toBe(SURVIVAL_ARENA_BLURBS[(wave - 1) % 6]);
    }
    // wave 7 is the same arena as wave 1, so it must carry the same line
    expect(survivalArenaBlurbFor(7)).toBe(survivalArenaBlurbFor(1));
    expect(survivalArenaBlurbFor(7)).not.toBe(survivalArenaBlurbFor(2));
  });

  it('names and blurb stay in step with the hero roster config', () => {
    expect(survivalArenaNameFor(1)).toBe('Frozen Abyss');
    expect(CHARACTERS.hana.className.length).toBeGreaterThan(3);
  });
});
