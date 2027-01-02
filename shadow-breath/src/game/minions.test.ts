import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ARACHNID_BOSS_SIZE,
  ASURA_BOSS_SIZE,
  KUROKAGE_BOSS_SIZE,
  BOSS_MINION_ROSTER,
  DEMON_GOD_BOSS_SIZE,
  DRAGON_ONI_BOSS_SIZE,
  KITSUNE_BOSS_SIZE,
  MINION_ATLASES,
  MINION_CONFIGS,
  MINION_PROJECTILE_ATLASES,
  MINION_VFX_ATLASES,
  RANGED_MINION_SPECS,
  SAMURAI_BOSS_SIZE,
  bossForStage,
  pickMinionForStage,
} from './config';
import { advanceStage, bossTriggerForState, createGameState, killEnemy, restartStage, spawnEnemy, startArachnidBossAttack, updateGame } from './simulation';
import { drawGame } from './renderer';
import { applyGraphicsPreset, patchGraphicsSettings } from './graphicsSettings';
import type { BossId, EnemyProjectileStyle, MinionId } from './types';

const BOSS_SIZE_MAP: Record<Exclude<BossId, 'overlord'>, number> = {
  samurai: SAMURAI_BOSS_SIZE,
  inferno: ASURA_BOSS_SIZE,
  dragononi: DRAGON_ONI_BOSS_SIZE,
  demongod: DEMON_GOD_BOSS_SIZE,
  kitsune: KITSUNE_BOSS_SIZE,
  arachnid: ARACHNID_BOSS_SIZE,
  kurokage: KUROKAGE_BOSS_SIZE,
};

const NO_INPUT = { left: false, right: false, up: false, down: false };

describe('Boss-clan minion wiring (Sets 1–3)', () => {
  it('defines 18 unique minion character atlases and 18 unique VFX atlases (2048x2048 4x4)', () => {
    const minionIds = Object.keys(MINION_CONFIGS) as MinionId[];
    expect(minionIds).toHaveLength(18);
    expect(Object.keys(MINION_ATLASES)).toHaveLength(18);
    expect(Object.keys(MINION_VFX_ATLASES)).toHaveLength(18);

    const uniqueFiles = new Set<string>();
    const uniqueAssets = new Set<string>();
    for (const id of minionIds) {
      const charAtlas = MINION_ATLASES[id];
      const vfxAtlas = MINION_VFX_ATLASES[id];
      expect(charAtlas.width).toBe(2048);
      expect(charAtlas.height).toBe(2048);
      expect(charAtlas.columns).toBe(4);
      expect(charAtlas.rows).toBe(4);
      expect(charAtlas.cellSize).toBe(512);
      expect(charAtlas.file).toMatch(/^minion[23]?-[1-6]-.+-atlas\.webp$/);

      expect(vfxAtlas.width).toBe(2048);
      expect(vfxAtlas.height).toBe(2048);
      expect(vfxAtlas.columns).toBe(4);
      expect(vfxAtlas.rows).toBe(4);
      expect(vfxAtlas.cellSize).toBe(512);
      expect(vfxAtlas.file).toMatch(/^minion[23]?-[1-6]-.+-vfx-atlas\.webp$/);

      uniqueFiles.add(charAtlas.file);
      uniqueFiles.add(vfxAtlas.file);
      uniqueAssets.add(charAtlas.asset);
      uniqueAssets.add(vfxAtlas.asset);
    }
    expect(uniqueFiles.size).toBe(36);
    expect(uniqueAssets.size).toBe(36);
  });

  it('enforces the 45%–55% boss height scale lock across all 18 minions', () => {
    for (const cfg of Object.values(MINION_CONFIGS)) {
      const bossHeight = BOSS_SIZE_MAP[cfg.bossId];
      const ratio = cfg.size / bossHeight;
      expect(ratio).toBeGreaterThanOrEqual(0.45);
      expect(ratio).toBeLessThanOrEqual(0.55);
    }
  });

  it('maps every stage 1–6 strictly to its own boss clan 3-tier roster', () => {
    for (let stage = 1; stage <= 6; stage += 1) {
      const bossId = bossForStage(stage) as Exclude<BossId, 'overlord'>;
      const roster = BOSS_MINION_ROSTER[bossId];
      expect(new Set([roster.scout, roster.striker, roster.elite]).size).toBe(3);

      expect(pickMinionForStage(stage, 'armored')).toBe(roster.elite);
      expect(pickMinionForStage(stage, 'inferno')).toBe(roster.elite);
      expect(pickMinionForStage(stage, 'boss')).toBeUndefined();
      for (const sample of [0.1, 0.4, 0.7, 0.95]) {
        const picked = pickMinionForStage(stage, 'demon', () => sample);
        expect(picked).toBeDefined();
        expect(MINION_CONFIGS[picked!].bossId).toBe(bossId);
      }
      for (const sample of [0.2, 0.8]) {
        const picked = pickMinionForStage(stage, 'fast', () => sample);
        expect(picked).toBeDefined();
        expect(MINION_CONFIGS[picked!].bossId).toBe(bossId);
      }
    }
  });

  it('assigns minionId on spawn, triggers defeat VFX bursts, and clears bursts on transitions', () => {
    const state = createGameState('yuki', 'story');
    state.chapter = 3; // Dragon-Oni
    const enemy = spawnEnemy(state);
    expect(enemy.kind).not.toBe('boss');
    expect(enemy.minionId).toBeDefined();
    expect(MINION_CONFIGS[enemy.minionId!].bossId).toBe('dragononi');

    killEnemy(state, enemy);
    expect(state.minionVfxBursts).toHaveLength(1);
    expect(state.minionVfxBursts![0].row).toBe(3);
    expect(state.minionVfxBursts![0].minionId).toBe(enemy.minionId);

    for (let i = 0; i < 20; i += 1) {
      updateGame(state, 0.033, NO_INPUT);
    }
    expect(state.minionVfxBursts).toHaveLength(0);

    const nextEnemy = spawnEnemy(state);
    killEnemy(state, nextEnemy);
    expect(state.minionVfxBursts!.length).toBeGreaterThan(0);
    restartStage(state);
    expect(state.minionVfxBursts).toHaveLength(0);

    state.stageCleared = true;
    const leftover = spawnEnemy(state);
    killEnemy(state, leftover);
    advanceStage(state);
    expect(state.minionVfxBursts).toHaveLength(0);
  });

  it('gives each boss clan one ranged caster minion that fires dodgeable projectiles', () => {
    const casters = Object.keys(RANGED_MINION_SPECS);
    expect(casters).toHaveLength(6);

    const state = createGameState('yuki', 'story', 'normal', false, 1);
    const enemy = spawnEnemy(state);
    enemy.minionId = 'shrineAcolyte';
    enemy.x = state.player.x + 260;
    enemy.lane = state.player.lane;
    enemy.state = 'chase';
    enemy.attackCd = 0;

    // Caster winds up from range (well outside 54px melee) and launches a projectile
    for (let i = 0; i < 30; i += 1) {
      updateGame(state, 0.03, NO_INPUT);
      if ((state.enemyProjectiles?.length ?? 0) > 0) break;
    }
    expect(state.enemyProjectiles?.length).toBeGreaterThan(0);
    const proj = state.enemyProjectiles![0];
    expect(proj.vx).toBeLessThan(0);

    // Jumping over the projectile cleanly avoids damage
    const hpBeforeJump = state.player.hp;
    proj.x = state.player.x;
    proj.lane = state.player.lane;
    state.player.jump = 70;
    updateGame(state, 0.016, NO_INPUT);
    expect(state.player.hp).toBe(hpBeforeJump);

    // Dash i-frames cleanly pass through without taking damage
    proj.x = state.player.x;
    state.player.jump = 0;
    state.player.inv = 0.25;
    updateGame(state, 0.016, NO_INPUT);
    expect(state.player.hp).toBe(hpBeforeJump);

    // Standing unshielded takes damage and consumes the projectile
    proj.x = state.player.x;
    state.player.inv = 0;
    updateGame(state, 0.016, NO_INPUT);
    expect(state.player.hp).toBeLessThan(hpBeforeJump);
  });
});

describe('black-matte VFX sheets keep additive blending with glow off', () => {
  // The 18 minion VFX sheets (and the Arachnid/Kurokage boss sheets) are
  // opaque pure-black art with no alpha channel: on glow-off devices they
  // must still composite additively, or the black matte paints as a solid
  // rectangle around the effect — demons dying inside a black box.
  function recordingCtx(draws: Array<{ op: unknown; w: number; q: unknown; sw: unknown }>): CanvasRenderingContext2D {
    const gradient = { addColorStop: () => undefined };
    const target: Record<string, unknown> = {
      canvas: { width: 960, height: 540 },
      measureText: () => ({ width: 10 }),
      createLinearGradient: () => gradient,
      createRadialGradient: () => gradient,
      drawImage: (...args: unknown[]) => {
        if (args.length >= 9 && typeof args[7] === 'number') {
          draws.push({
            op: target.globalCompositeOperation,
            w: args[7] as number,
            q: target.imageSmoothingQuality,
            sw: typeof args[3] === 'number' ? args[3] : undefined,
          });
        }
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
    // Full-res hero twins (`<asset>-full`, Crisp dial) report 2048 wide;
    // everything else reports the 1024 mobile variant.
    get: (key: string) => ({
      complete: true,
      naturalWidth: typeof key === 'string' && key.endsWith('-full') ? 2048 : 1024,
      naturalHeight: typeof key === 'string' && key.endsWith('-full') ? 2048 : 1024,
      src: 'fake-atlas',
    }),
    ensureLoaded: () => Promise.resolve(),
  } as unknown as Parameters<typeof drawGame>[2];

  it('draws minion defeat bursts with lighter even on the Low preset', () => {
    const draws: Array<{ op: unknown; w: number; q: unknown; sw: unknown }> = [];
    const state = createGameState('yuki', 'story');
    state.enemies = [];
    state.bossHazards = [];
    state.minionVfxBursts = [{
      minionId: 'shrineAcolyte', x: 400, lane: 1, facing: 1, row: 3, time: 0.1, duration: 0.48, size: 140,
    }];
    drawGame(recordingCtx(draws), state, fakeAssets, undefined, applyGraphicsPreset('low'));
    // 140px burst at the 0.72 mobile sheet scale.
    const burstDraws = draws.filter((d) => d.w === 140 * 0.72);
    expect(burstDraws.length).toBeGreaterThan(0);
    expect(burstDraws.every((d) => d.op === 'lighter')).toBe(true);
  });

  it('draws Arachnid black-matte boss sheets with screen even on the Low preset', () => {
    const draws: Array<{ op: unknown; w: number; q: unknown; sw: unknown }> = [];
    const state = createGameState('yuki', 'story');
    state.chapter = 6;
    state.kills = bossTriggerForState(state);
    const boss = spawnEnemy(state);
    expect(boss.bossId).toBe('arachnid');
    state.enemies = [boss];
    state.bossHazards = [];
    expect(startArachnidBossAttack(state, boss, 'skitteringRush')).toBe(true);
    if (boss.bossAttack) boss.bossAttack.time = boss.bossAttack.windup + 0.1; // active window: 320px sheet
    drawGame(recordingCtx(draws), state, fakeAssets, undefined, applyGraphicsPreset('low'));
    // 320px sheet at the 0.72 mobile sheet scale.
    const sheetDraws = draws.filter((d) => d.w === 320 * 0.72);
    expect(sheetDraws.length).toBeGreaterThan(0);
    expect(sheetDraws.every((d) => d.op === 'screen')).toBe(true);
  });

  it('keeps the hero on HQ smoothing + full-res art on the Low preset (crisp seed)', () => {
    const draws: Array<{ op: unknown; w: number; q: unknown; sw: unknown }> = [];
    // Ren (square 2048 atlas) so the square fake sheets below are usable
    // images; Yuki's 2048x3072 sheet would reject the fake's 1024 height.
    const state = createGameState('ren', 'story');
    state.enemies = [];
    state.bossHazards = [];
    drawGame(recordingCtx(draws), state, fakeAssets, undefined, applyGraphicsPreset('low'));
    // Hero renders at HERO_RENDER_SIZE (148px); its blit must not drop to
    // the glow-off 'low' filter reserved for enemies/FX.
    const heroDraws = draws.filter((d) => d.w === 148);
    expect(heroDraws.length).toBeGreaterThan(0);
    expect(heroDraws.every((d) => d.q === 'high')).toBe(true);
    // Low now seeds 'crisp' like every other preset: HQ smoothing with the
    // full-res hero sheet (512px cell), not the half-res mobile variant —
    // at the new bounded-crisp backing (1.0 / DPR 1.5) the half-res sheet
    // was the visible blur on low-end phones. Per-frame savings stay in
    // effects/frame cap; the governor trims resolution under load.
    expect(heroDraws.every((d) => d.sw === 512)).toBe(true);
  });

  it('Hero Performance dial drops the hero to cheap smoothing + default art', () => {
    const draws: Array<{ op: unknown; w: number; q: unknown; sw: unknown }> = [];
    // Ren (square 2048 atlas): see the balanced-seed test above — Yuki's
    // 2048x3072 sheet rejects this harness's square fake images.
    const state = createGameState('ren', 'story');
    state.enemies = [];
    state.bossHazards = [];
    const graphics = patchGraphicsSettings(applyGraphicsPreset('low'), { heroSpriteQuality: 'performance' });
    drawGame(recordingCtx(draws), state, fakeAssets, undefined, graphics);
    const heroDraws = draws.filter((d) => d.w === 148);
    expect(heroDraws.length).toBeGreaterThan(0);
    expect(heroDraws.every((d) => d.q === 'low')).toBe(true);
    expect(heroDraws.every((d) => d.sw === 256)).toBe(true);
  });
});

describe('ranged-minion projectile sheets', () => {
  // The acolyte's Cursed Talisman is a dedicated black-matte 4×4 sheet; the
  // procedural rect is only the fallback when that art is absent.
  function recordingCtx(draws: Array<{ op: unknown; w: number; q: unknown; sw: unknown }>): CanvasRenderingContext2D {
    const gradient = { addColorStop: () => undefined };
    const target: Record<string, unknown> = {
      canvas: { width: 960, height: 540 },
      measureText: () => ({ width: 10 }),
      createLinearGradient: () => gradient,
      createRadialGradient: () => gradient,
      drawImage: (...args: unknown[]) => {
        if (args.length >= 9 && typeof args[7] === 'number') {
          draws.push({
            op: target.globalCompositeOperation,
            w: args[7] as number,
            q: target.imageSmoothingQuality,
            sw: typeof args[3] === 'number' ? args[3] : undefined,
          });
        }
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

  function projectileState() {
    const state = createGameState('yuki', 'story');
    state.enemies = [];
    state.bossHazards = [];
    state.enemyProjectiles = [{
      id: 7, x: 480, lane: 1, vx: -280, damage: 10, radius: 11,
      color: '#f97316', coreColor: '#fef08a', style: 'talisman',
      life: 2.0, maxLife: 2.2, minionId: 'shrineAcolyte',
    }];
    return state;
  }

  function assetsWith(keys: Record<string, { w: number; complete?: boolean }>) {
    return {
      get: (key: string) => {
        const entry = keys[key];
        if (!entry) return undefined;
        return {
          complete: entry.complete ?? true,
          naturalWidth: entry.w,
          naturalHeight: entry.w,
          src: `fake:${key}`,
        };
      },
      ensureLoaded: () => Promise.resolve(),
    } as unknown as Parameters<typeof drawGame>[2];
  }

  it('declares a projectile sheet for the acolyte and ships the file', async () => {
    const atlas = MINION_PROJECTILE_ATLASES.shrineAcolyte;
    expect(atlas).toBeDefined();
    expect(atlas!.width).toBe(2048);
    expect(atlas!.height).toBe(2048);
    expect(atlas!.columns).toBe(4);
    expect(atlas!.rows).toBe(4);
    expect(atlas!.file).toBe('minion-1-acolyte-talisman-projectile-atlas.webp');

    const bytes = readFileSync(join('public', 'resources', atlas!.file));
    // 2048×2048 4×4 grid, opaque #000000 matte (no alpha) — a VP8 lossy WebP.
    expect(String.fromCharCode(...bytes.subarray(12, 16))).toBe('VP8 ');
    expect(bytes.length).toBeLessThan(3_000_000);
    const mobile = readFileSync(join('public', 'resources', atlas!.file.replace('.webp', '-mobile.webp')));
    expect(String.fromCharCode(...mobile.subarray(12, 16))).toBe('VP8 ');
  });

  it('draws the talisman sheet additively at the projectile, not the procedural rect', () => {
    const draws: Array<{ op: unknown; w: number; q: unknown; sw: unknown }> = [];
    const state = projectileState();
    const assets = assetsWith({ minionProj1ShrineAcolyte: { w: 1024 } });
    drawGame(recordingCtx(draws), state, assets, undefined, applyGraphicsPreset('low'));
    // 11px radius × 9 = the 99px sheet cell.
    const sheetDraws = draws.filter((d) => d.w === 99);
    expect(sheetDraws.length).toBeGreaterThan(0);
    // Opaque black-matte art must stay additive even on the Low preset.
    expect(sheetDraws.every((d) => d.op === 'lighter')).toBe(true);
  });

  it('falls back to the procedural talisman when the sheet is missing', () => {
    const draws: Array<{ op: unknown; w: number; q: unknown; sw: unknown }> = [];
    const rects: Array<{ x: number; y: number; w: number; h: number }> = [];
    const ctx = recordingCtx(draws);
    // The procedural talisman is a filled rect (`p.radius * 1.8` wide); the
    // sheet path never calls fillRect. Track it directly.
    (ctx as unknown as { fillRect: (x: number, y: number, w: number, h: number) => void }).fillRect =
      (x, y, w, h) => { rects.push({ x, y, w, h }); };
    const state = projectileState();
    const assets = assetsWith({});
    expect(() => drawGame(ctx, state, assets, undefined, applyGraphicsPreset('low'))).not.toThrow();
    // No 99px sheet blit ...
    expect(draws.filter((d) => d.w === 99)).toHaveLength(0);
    // ... and the projectile still renders procedurally: a talisman rect
    // 1.8 × the 11px radius wide.
    expect(rects.some((r) => Math.abs(r.w - 11 * 1.8) < 0.01)).toBe(true);
  });

  it('gives every ranged caster exactly one projectile sheet', () => {
    // One sheet per caster, keyed by minion id, and every caster in
    // RANGED_MINION_SPECS is covered — no caster silently keeps the
    // procedural projectile.
    expect(Object.keys(MINION_PROJECTILE_ATLASES).sort()).toEqual(
      Object.keys(RANGED_MINION_SPECS).sort(),
    );
    for (const id of Object.keys(RANGED_MINION_SPECS)) {
      const atlas = MINION_PROJECTILE_ATLASES[id as keyof typeof MINION_PROJECTILE_ATLASES];
      expect(atlas, `${id} is missing a projectile sheet`).toBeDefined();
      expect(atlas!.columns).toBe(4);
      expect(atlas!.rows).toBe(4);
      expect(atlas!.width).toBe(2048);
    }
  });

  it('draws each caster sheet for its own style, additively', () => {
    const cases: Array<[MinionId, EnemyProjectileStyle, number]> = [
      ['shrineAcolyte', 'talisman', 99],
      ['cinderBellCaster', 'orb', 108],
      ['stormWyrmling', 'bolt', 99],
      ['eclipseHerald', 'bolt', 108],
      ['lanternKitsune', 'wisp', 108],
      ['webSpinnerWeaver', 'venom', 99],
    ];
    for (const [minionId, style, expectW] of cases) {
      const draws: Array<{ op: unknown; w: number; q: unknown; sw: unknown }> = [];
      const atlas = MINION_PROJECTILE_ATLASES[minionId]!;
      const spec = RANGED_MINION_SPECS[minionId]!;
      const state = createGameState('yuki', 'story');
      state.enemies = [];
      state.bossHazards = [];
      state.enemyProjectiles = [{
        id: 7, x: 480, lane: 1, vx: -spec.speed, damage: 10, radius: spec.radius,
        color: spec.color, coreColor: spec.coreColor, style,
        life: 2.0, maxLife: 2.2, minionId,
      }];
      const assets = assetsWith({ [atlas.asset]: { w: 1024 } });
      drawGame(recordingCtx(draws), state, assets, undefined, applyGraphicsPreset('low'));
      const sheetDraws = draws.filter((d) => d.w === expectW);
      expect(sheetDraws.length, `${minionId} sheet`).toBeGreaterThan(0);
      // Opaque black-matte art stays additive even with glow off.
      expect(sheetDraws.every((d) => d.op === 'lighter'), `${minionId} blend`).toBe(true);
    }
  });

  it('ships every projectile sheet and its -mobile twin', async () => {
    const { readFileSync } = await import('node:fs');
    for (const [id, atlas] of Object.entries(MINION_PROJECTILE_ATLASES)) {
      const bytes = readFileSync(join('public', 'resources', atlas!.file));
      expect(String.fromCharCode(...bytes.subarray(12, 16)), id).toBe('VP8 ');
      expect(bytes.length, id).toBeLessThan(3_000_000);
      const mobile = readFileSync(join('public', 'resources', atlas!.file.replace('.webp', '-mobile.webp')));
      expect(String.fromCharCode(...mobile.subarray(12, 16)), `${id} mobile`).toBe('VP8 ');
    }
  });
});

describe('ranged-minion projectile spec colours', () => {
  // The spec colour drives the procedural fallback (halo, trail, core shapes)
  // that shows on a cold cache, so it has to sit in the same hue family as the
  // minion's own sheets — otherwise the shot visibly changes colour the moment
  // the atlas decodes. This drifted once: the Storm Wyrmling's body, cast burst
  // and projectile art were all Dragon-Oni violet while its spec said sky blue.
  const hueOf = (hex: string): number => {
    const v = parseInt(hex.slice(1), 16);
    const r = ((v >> 16) & 255) / 255;
    const g = ((v >> 8) & 255) / 255;
    const b = (v & 255) / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    if (max === min) return 0;
    const d = max - min;
    let h: number;
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    return h < 0 ? h + 360 : h;
  };
  const hueGap = (a: number, b: number): number => {
    const d = Math.abs(a - b) % 360;
    return d > 180 ? 360 - d : d;
  };

  it('keeps every spec colour within 40° of the minion accent', () => {
    const casters = Object.keys(RANGED_MINION_SPECS) as MinionId[];
    expect(casters.length).toBe(6);
    casters.forEach((id) => {
      const spec = RANGED_MINION_SPECS[id]!;
      const body = MINION_CONFIGS[id].color;
      const gap = hueGap(hueOf(spec.color), hueOf(body));
      expect({ id, spec: spec.color, body, gap: Math.round(gap) }).toEqual({
        id,
        spec: spec.color,
        body,
        gap: Math.round(gap),
      });
      expect({ id, gap: Math.round(gap) }).toEqual({ id, gap: expect.any(Number) });
      expect(gap, `${id}: ${spec.color} vs ${body}`).toBeLessThan(40);
    });
  });

  it('gives every caster a brighter core colour than its body colour', () => {
    const lum = (hex: string): number => {
      const v = parseInt(hex.slice(1), 16);
      return 0.2126 * ((v >> 16) & 255) + 0.7152 * ((v >> 8) & 255) + 0.0722 * (v & 255);
    };
    (Object.keys(RANGED_MINION_SPECS) as MinionId[]).forEach((id) => {
      const spec = RANGED_MINION_SPECS[id]!;
      expect({ id, brighter: lum(spec.coreColor) > lum(spec.color) }).toEqual({ id, brighter: true });
    });
  });
});
