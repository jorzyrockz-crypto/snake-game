import { describe, expect, it } from 'vitest';
import {
  BACKGROUNDS,
  BOSS_ATLASES,
  KITSUNE_BOSS_ATLASES,
  KITSUNE_BOSS_SIZE,
  KITSUNE_BOSS_SKILLS,
  KITSUNE_STORY_HP,
  STAGE_DEFINITIONS,
  bossForStage,
} from './config';
import {
  bossTriggerForState,
  burst,
  createGameState,
  damageEnemy,
  spawnEnemy,
  startKitsuneBossAttack,
  updateGame,
} from './simulation';
import { drawGame } from './renderer';
import { applyGraphicsPreset } from './graphicsSettings';
import type { EnemyStateData, GameState, InputState } from './types';

const idleInput: InputState = { left: false, right: false, up: false, down: false };

function step(state: GameState, seconds: number): void {
  const frames = Math.ceil(seconds / (1 / 60));
  for (let i = 0; i < frames; i += 1) updateGame(state, 1 / 60, idleInput);
}

function setup(): GameState {
  const state = createGameState('yuki', 'story');
  state.spawnIn = 999;
  state.enemies = [];
  state.bossHazards = [];
  state.player.x = 300;
  state.player.lane = 1;
  state.player.facing = 1;
  state.player.hp = 1000;
  state.player.maxHp = 1000;
  state.player.inv = 0;
  state.player.attack = null;
  state.player.jump = 0;
  state.player.jumpVy = 0;
  return state;
}

function addKitsune(state: GameState): EnemyStateData {
  state.chapter = 5;
  state.kills = bossTriggerForState(state);
  const boss = spawnEnemy(state);
  Object.assign(boss, {
    x: 650,
    lane: 1,
    speed: 0,
    attackCd: 999,
    state: 'chase',
    timer: 0,
    hp: boss.maxHp,
  });
  state.spawnIn = 999;
  return boss;
}

describe('Kitsune boss registration (Stage 5)', () => {
  it('takes over Stage 5 with her shrine backdrop, atlas contract, and 700 HP recalibration anchor', () => {
    expect(bossForStage(5)).toBe('kitsune');
    const stage = STAGE_DEFINITIONS[4];
    expect(stage).toMatchObject({
      stage: 5,
      name: 'Moonlit Kitsune Shrine',
      backdrop: 'kitsuneShrine',
      boss: 'kitsune',
      bossTitle: 'Kitsune, the Nine-Tailed Mirage',
    });
    expect(BACKGROUNDS.kitsuneShrine).toMatchObject({ file: 'boss-5-kitsune-shrine-backdrop.webp', width: 1920, height: 1080 });
    expect(BOSS_ATLASES.kitsune).toMatchObject({
      asset: 'boss5Kitsune',
      file: 'boss-5-kitsune-atlas.webp',
      width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
      rowMap: { idle: 0, run: 1, attack: 2, special: 3 },
    });
    expect(KITSUNE_STORY_HP).toBe(700); // SB_B05 recalibration band (600/650/650/600/700)
    expect(KITSUNE_BOSS_SIZE).toBe(380); // widest tails in the roster; 380 renders ~319px tall like the samurai
    expect(Object.values(KITSUNE_BOSS_SKILLS).filter((s) => s.phase === 1)).toHaveLength(3);
    expect(Object.values(KITSUNE_BOSS_SKILLS).filter((s) => s.phase === 2)).toHaveLength(3);
    expect(KITSUNE_BOSS_SKILLS.kitsuneRequiem.phase).toBe(2);
  });

  it('registers the six supplied skill-VFX sheets as 4x4 atlas contracts', () => {
    const expected: Array<[string, string]> = [
      ['spiritMistDash', 'boss-5-kitsune-spirit-mist-atlas.webp'],
      ['phantomThrust', 'boss-5-kitsune-phantom-thrust-atlas.webp'],
      ['foxFireSpire', 'boss-5-kitsune-fox-fire-spire-atlas.webp'],
      ['mirageAmbush', 'boss-5-kitsune-mirage-clone-atlas.webp'],
      ['wispBarrage', 'boss-5-kitsune-soul-wisp-atlas.webp'],
      ['kitsuneRequiem', 'boss-5-kitsune-requiem-atlas.webp'],
    ];
    expect(Object.keys(KITSUNE_BOSS_ATLASES).sort()).toEqual(expected.map(([kind]) => kind).sort());
    expected.forEach(([kind, file]) => {
      expect(KITSUNE_BOSS_ATLASES[kind as keyof typeof KITSUNE_BOSS_ATLASES]).toMatchObject({
        file, width: 2048, height: 2048, columns: 4, rows: 4, cellSize: 512,
      });
    });
    // one asset key per sheet, so the loader downloads each exactly once
    const assets = Object.values(KITSUNE_BOSS_ATLASES).map((a) => a.asset);
    expect(new Set(assets).size).toBe(assets.length);
  });

  it('spawns tuned at 700 HP as the fastest boss body', () => {
    const state = setup();
    state.chapter = 5;
    state.kills = bossTriggerForState(state);
    const boss = spawnEnemy(state);
    expect(boss.bossId).toBe('kitsune');
    expect(boss.maxHp).toBe(KITSUNE_STORY_HP);
    expect(boss.bossPhase).toBe(1);
    expect(boss.speed).toBe(88); // fastest boss in the roster (SB_B05 modelled 95)
  });

  it('gates phase-2 skills until the Nine-Tailed Mirage', () => {
    const state = setup();
    const boss = addKitsune(state);
    expect(startKitsuneBossAttack(state, boss, 'mirageAmbush')).toBe(false);
    expect(startKitsuneBossAttack(state, boss, 'wispBarrage')).toBe(false);
    expect(startKitsuneBossAttack(state, boss, 'kitsuneRequiem')).toBe(false);
    expect(startKitsuneBossAttack(state, boss, 'spiritMistDash')).toBe(true);
  });

  it('ascends at 50% HP and locks phase-1 skills', () => {
    const state = setup();
    const boss = addKitsune(state);
    boss.hp = 300; // below 50% of 700
    damageEnemy(state, boss, 5, -1, false, 0);
    expect(boss.bossPhase).toBe(2);
    expect(state.banner).toBe('Nine-Tailed Mirage');
    expect(startKitsuneBossAttack(state, boss, 'foxFireSpire')).toBe(false);
    step(state, 1.5); // ride out the ascension transition
    expect(startKitsuneBossAttack(state, boss, 'wispBarrage')).toBe(true);
  });
});

describe('Kitsune Phase 1 — Shrine Phantom', () => {
  it('Spirit-Mist Dash slices through the player and reappears on the far flank', () => {
    const state = setup();
    const boss = addKitsune(state);
    state.player.x = 430;
    expect(startKitsuneBossAttack(state, boss, 'spiritMistDash')).toBe(true);
    step(state, 0.5 + 0.3);
    expect(state.player.hp).toBeLessThan(1000); // caught mid-glide
    step(state, 0.4);
    expect(boss.x).toBeGreaterThan(state.player.x); // reappeared behind her dash line
  });

  it('Five-Fold Phantom Thrust fans five spectral blades ahead', () => {
    const state = setup();
    const boss = addKitsune(state);
    expect(startKitsuneBossAttack(state, boss, 'phantomThrust')).toBe(true);
    step(state, 0.8 + 0.45);
    const fan = state.bossHazards.filter((hazard) => hazard.kind === 'phantomThrust');
    expect(fan.length).toBeGreaterThanOrEqual(5);
    expect(fan.every((hazard) => hazard.damage === 8)).toBe(true);
  });

  it('Fox-Fire Spire pillars erupt on the locked spot — and can be leapt', () => {
    const grounded = setup();
    const bossA = addKitsune(grounded);
    expect(startKitsuneBossAttack(grounded, bossA, 'foxFireSpire')).toBe(true);
    step(grounded, 0.75 + 0.5);
    expect(grounded.player.hp).toBeLessThan(1000);
    const pillars = grounded.bossHazards.filter((hazard) => hazard.kind === 'foxFirePillar');
    expect(pillars.length).toBeGreaterThanOrEqual(1);

    const leaping = setup();
    const bossB = addKitsune(leaping);
    expect(startKitsuneBossAttack(leaping, bossB, 'foxFireSpire')).toBe(true);
    step(leaping, 0.75 + 0.28);
    leaping.player.jump = 70;
    leaping.player.jumpVy = 300;
    step(leaping, 0.25);
    expect(leaping.player.hp).toBe(1000); // airborne over the pillar when it erupted
  });

  it('blinks away when the hunter crowds her', () => {
    const state = setup();
    const boss = addKitsune(state);
    boss.attackCd = 2;
    state.player.x = 600;
    state.player.lane = 1;
    step(state, 0.15);
    expect(Math.abs(boss.x - state.player.x)).toBeGreaterThan(250);
  });
});

describe('Kitsune Phase 2 — Nine-Tailed Mirage', () => {
  it('Mirage Clone Ambush: clones slash first, the real Kitsune strikes last', () => {
    const state = setup();
    const boss = addKitsune(state);
    boss.bossPhase = 2;
    state.player.x = 480;
    expect(startKitsuneBossAttack(state, boss, 'mirageAmbush')).toBe(true);
    step(state, 0.7 + 1.0);
    expect(state.player.hp).toBeLessThan(1000);
  });

  it('Phase 2 rotates only its own skills: Clone Ambush and Soul-Wisp Barrage, no dead slots', () => {
    const state = setup();
    const boss = addKitsune(state);
    boss.bossPhase = 2;
    const kinds: string[] = [];
    for (let i = 0; i < 6; i += 1) {
      boss.bossAttack = undefined;
      boss.bossTransition = 0;
      expect(startKitsuneBossAttack(state, boss)).toBe(true);
      kinds.push(boss.bossLastKind as string);
    }
    expect(kinds).toEqual(['mirageAmbush', 'wispBarrage', 'mirageAmbush', 'wispBarrage', 'mirageAmbush', 'wispBarrage']);
  });

  it('Soul-Wisp Barrage launches homing wisps that curve after a stationary hunter', () => {
    const state = setup();
    const boss = addKitsune(state);
    boss.bossPhase = 2;
    expect(startKitsuneBossAttack(state, boss, 'wispBarrage')).toBe(true);
    step(state, 0.8 + 0.15);
    const wisps = state.bossHazards.filter((hazard) => hazard.kind === 'soulWisp');
    expect(wisps).toHaveLength(2); // first pair is airborne (still hovering pre-launch)
    expect(wisps.every((hazard) => hazard.damage === 10 && (hazard.speed ?? 0) > 0)).toBe(true);
    step(state, 2.4);
    // Only the barrage is live in this window, so any damage taken is a homing hit.
    expect(state.player.hp).toBeLessThan(1000);
  });

  it('punishes a mid-attack hunter with an immediate Spirit-Mist Dash', () => {
    const state = setup();
    const boss = addKitsune(state);
    boss.attackCd = 0;
    state.player.attack = { time: 0, duration: 0.34, hitAt: 0.11, combo: 0, hit: false, kind: 'light' };
    step(state, 0.05);
    expect(boss.bossAttack?.kind).toBe('spiritMistDash');
  });

  it('Moonlit Kitsune Requiem surges fox spirits from both edges, then detonates center stage — once', () => {
    const state = setup();
    const boss = addKitsune(state);
    boss.bossPhase = 2;
    boss.hp = 150;
    expect(startKitsuneBossAttack(state, boss, 'kitsuneRequiem')).toBe(true);
    step(state, 1.8 + 0.35);
    expect(state.bossHazards.some((hazard) => hazard.kind === 'soulWisp')).toBe(true);
    step(state, 1.1);
    const center = state.bossHazards.find(
      (hazard) => hazard.kind === 'foxFirePillar' && hazard.radius === 150,
    );
    expect(center).toBeDefined();

    boss.bossAttack = undefined;
    expect(startKitsuneBossAttack(state, boss, 'kitsuneRequiem')).toBe(false);
  });
});

describe('Kitsune mobile FX budget (Chapter 5 collapse fixes)', () => {
  it('burst() honours the runtime emergency particle scale without touching gameplay', () => {
    const state = setup();
    burst(state, 100, 100, '#ffffff', 20, 100);
    expect(state.particles).toHaveLength(20);

    const emergency = setup();
    emergency.fxParticleScale = 0.15; // runtime level-5 floor
    burst(emergency, 100, 100, '#ffffff', 20, 100);
    expect(emergency.particles).toHaveLength(3);
  });

  it('draws the skill sheets at reduced size on the Low preset (glow off), full size on High', () => {
    const fakeImage = { complete: true, naturalWidth: 1024, naturalHeight: 1024, src: 'fake-atlas' };
    const assets = {
      get: () => fakeImage,
      ensureLoaded: () => Promise.resolve(),
    } as unknown as Parameters<typeof drawGame>[2];

    const recordWidths = (graphics: ReturnType<typeof applyGraphicsPreset>): number[] => {
      const widths: number[] = [];
      const gradient = { addColorStop: () => undefined };
      const target: Record<string, unknown> = {
        canvas: { width: 960, height: 540 },
        measureText: () => ({ width: 10 }),
        createLinearGradient: () => gradient,
        createRadialGradient: () => gradient,
        drawImage: (...args: unknown[]) => {
          // 9-arg blits: (img, sx, sy, sw, sh, dx, dy, dw, dh) — record dw.
          if (args.length >= 9 && typeof args[7] === 'number') widths.push(args[7] as number);
        },
      };
      const ctx = new Proxy(target, {
        get(t, prop) {
          if (prop in t) return t[prop as string];
          return () => undefined;
        },
        set(t, prop, value) {
          t[prop as string] = value;
          return true;
        },
      }) as unknown as CanvasRenderingContext2D;

      const state = setup();
      const boss = addKitsune(state);
      state.enemies = [boss];
      expect(startKitsuneBossAttack(state, boss, 'spiritMistDash')).toBe(true);
      if (boss.bossAttack) boss.bossAttack.time = boss.bossAttack.windup + 0.1;
      drawGame(ctx, state, assets, undefined, graphics);
      return widths;
    };

    // Low preset: glow off -> the 520px mist sheet renders at 72% (374.4px).
    expect(recordWidths(applyGraphicsPreset('low'))).toContain(520 * 0.72);
    // High preset: glow on -> untouched desktop size.
    expect(recordWidths(applyGraphicsPreset('high'))).toContain(520);
  });
});
