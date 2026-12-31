import { describe, expect, it } from 'vitest';
import {
  createGameState,
  damageEnemy,
  hurtPlayer,
  startDash,
  startUltimate,
  updateGame,
} from './simulation';
import type { EnemyStateData, GameState, InputState } from './types';

const NEUTRAL: InputState = { left: false, right: false, up: false, down: false };
const RIGHT: InputState = { left: false, right: true, up: false, down: false };

function gearedState(
  specials: string[],
  char: 'ren' | 'yuki' = 'ren',
  mode: 'story' | 'training' = 'training',
): GameState {
  return createGameState(char, mode, 'normal', false, 1, undefined, undefined, undefined, undefined, specials);
}

function step(state: GameState, seconds: number, dt = 1 / 60): void {
  const ticks = Math.ceil(seconds / dt);
  for (let i = 0; i < ticks; i += 1) updateGame(state, dt, NEUTRAL);
}

let nextId = 1;
function dummy(kind: 'demon' | 'boss' = 'demon', hp = 100000): EnemyStateData {
  return {
    id: nextId++,
    kind,
    x: 600,
    lane: 1,
    hp,
    maxHp: hp,
    speed: 0,
    damage: 0,
    attackCd: 99,
    slow: 0,
    burn: 0,
    hitFlash: 0,
    dead: false,
    state: 'chase',
    stateTimer: 0,
  } as unknown as EnemyStateData;
}

/** Lands one neutral hit (no knockback, no energy gain) and returns the HP removed. */
function strike(state: GameState, enemy: EnemyStateData, amount = 100): number {
  state.enemies = [enemy];
  const before = enemy.hp;
  damageEnemy(state, enemy, amount, 1, false, 0);
  return before - enemy.hp;
}

describe('Equipment passives (simulation hooks)', () => {
  it('frostbite bites slowed targets only', () => {
    const state = gearedState(['frostbite']);
    const slowed = dummy();
    slowed.slow = 1;
    expect(strike(state, slowed)).toBeCloseTo(112, 0);
    expect(strike(state, dummy())).toBeCloseTo(100, 0);
  });

  it('executioner strikes targets below 35% HP harder', () => {
    const state = gearedState(['executioner']);
    const hurt = dummy('demon', 1000);
    hurt.hp = 300;
    expect(strike(state, hurt)).toBeCloseTo(120, 0);
    expect(strike(state, dummy('demon', 1000))).toBeCloseTo(100, 0);
  });

  it('sovereign-tithe and cinder-brand bite bosses', () => {
    const tithe = gearedState(['sovereign-tithe']);
    expect(strike(tithe, dummy('boss'))).toBeCloseTo(110, 0);
    const cinder = gearedState(['cinder-brand']);
    expect(strike(cinder, dummy('boss'))).toBeCloseTo(112, 0);
    expect(strike(cinder, dummy('demon'))).toBeCloseTo(100, 0);
  });

  it('tempest-heart needs the hunter above half health', () => {
    const state = gearedState(['tempest-heart']);
    expect(strike(state, dummy())).toBeCloseTo(115, 0);
    state.player.hp = Math.floor(state.player.maxHp * 0.4);
    expect(strike(state, dummy())).toBeCloseTo(100, 0);
  });

  it('phantom-fang needs the target above half health', () => {
    const state = gearedState(['phantom-fang']);
    expect(strike(state, dummy('demon', 1000))).toBeCloseTo(115, 0);
    const low = dummy('demon', 1000);
    low.hp = 400;
    expect(strike(state, low)).toBeCloseTo(100, 0);
  });

  it('gale-edge rewards the post-dash surge window', () => {
    const state = gearedState(['gale-edge']);
    state.player.dashSurgeTimer = 1;
    expect(strike(state, dummy())).toBeCloseTo(112, 0);
    state.player.dashSurgeTimer = 0;
    expect(strike(state, dummy())).toBeCloseTo(100, 0);
  });

  it('ult damage windows (crimson-crescendo / abyssal-heart) only open with the passive', () => {
    const crescendo = gearedState(['crimson-crescendo']);
    crescendo.player.ultBonusTimer = 3;
    expect(strike(crescendo, dummy())).toBeCloseTo(116, 0);

    const abyssal = gearedState(['abyssal-heart']);
    abyssal.player.ultBonusTimer = 3;
    expect(strike(abyssal, dummy())).toBeCloseTo(120, 0);

    const bare = gearedState([]);
    bare.player.ultBonusTimer = 3;
    expect(strike(bare, dummy())).toBeCloseTo(100, 0);
  });

  it.each([
    ['siphon-bell', 0.02],
    ['blood-moon', 0.01],
  ] as const)('%s heals on crit behind a shared 2s internal cooldown', (special, healPct) => {
    const state = gearedState([special], 'yuki');
    const enemy = dummy('demon', 1000000);
    enemy.freeze = 100;
    state.enemies = [enemy];
    state.player.hp = Math.floor(state.player.maxHp * 0.5);
    const hpBefore = state.player.hp;

    let healed = false;
    for (let i = 0; i < 400 && !healed; i += 1) {
      damageEnemy(state, enemy, 10, 1, false, 0);
      healed = (state.player.critHealCd ?? 0) > 0;
    }
    expect(healed).toBe(true);
    expect(state.player.hp - hpBefore).toBeCloseTo(state.player.maxHp * healPct, 0);
    expect(state.player.critHealCd).toBeCloseTo(2, 0);

    // While the internal cooldown stands, further crits cannot heal again.
    const hpAfterHeal = state.player.hp;
    for (let i = 0; i < 200; i += 1) damageEnemy(state, enemy, 10, 1, false, 0);
    expect(state.player.hp).toBe(hpAfterHeal);
  });

  it('still-water deepens Shadow Art energy from hits by 15%', () => {
    // addEnergy also scales by the hero's ULT_ENERGY_GAIN_MULT, so assert the ratio.
    const state = gearedState(['still-water']);
    const enemy = dummy();
    state.enemies = [enemy];
    damageEnemy(state, enemy, 10, 1, true, 0);

    const plain = gearedState([]);
    const other = dummy();
    plain.enemies = [other];
    damageEnemy(plain, other, 10, 1, true, 0);

    expect(plain.player.energy).toBeGreaterThan(0);
    expect(state.player.energy).toBeCloseTo(plain.player.energy * 1.15, 1);
  });

  it('windstep shortens the dash cooldown', () => {
    const state = gearedState(['windstep']);
    expect(startDash(state, RIGHT)).toBe(true);
    expect(state.player.dashCd).toBeCloseTo(1.1 * 0.85, 5);

    const plain = gearedState([]);
    expect(startDash(plain, RIGHT)).toBe(true);
    expect(plain.player.dashCd).toBeCloseTo(1.1, 5);
  });

  it('gale-edge and mirage-weave arm their 2s windows on dash', () => {
    const state = gearedState(['gale-edge', 'mirage-weave']);
    expect(startDash(state, RIGHT)).toBe(true);
    expect(state.player.dashSurgeTimer).toBe(2);
    expect(state.player.mirageTimer).toBe(2);
  });

  it('aegis-gale raises a dash shield behind an 8s internal cooldown', () => {
    const state = gearedState(['aegis-gale']);
    expect(startDash(state, RIGHT)).toBe(true);
    expect(state.player.aegisShield).toBe(Math.round(state.player.maxHp * 0.06));
    expect(state.player.aegisRelicCd).toBe(8);

    state.player.dash = 0;
    state.player.dashCd = 0;
    state.player.aegisShield = 0;
    expect(startDash(state, RIGHT)).toBe(true);
    expect(state.player.aegisShield).toBe(0);
  });

  it('foxfire-core refunds 25 energy on ultimate cast', () => {
    const state = gearedState(['foxfire-core']);
    state.player.energy = 100;
    expect(startUltimate(state)).toBe(true);
    expect(state.player.energy).toBe(25);
    expect(state.player.ultBonusTimer ?? 0).toBe(0);
  });

  it('crimson-crescendo opens the 3s ult damage window and spends the gauge', () => {
    const state = gearedState(['crimson-crescendo']);
    state.player.energy = 100;
    expect(startUltimate(state)).toBe(true);
    expect(state.player.energy).toBe(0);
    expect(state.player.ultBonusTimer).toBe(3);
  });

  it('iron-resolve only softens boss-sourced damage', () => {
    const state = gearedState(['iron-resolve']);
    const topUp = () => {
      state.player.hp = state.player.maxHp;
      state.player.inv = 0;
    };
    topUp();
    hurtPlayer(state, 30, true, true);
    expect(state.player.maxHp - state.player.hp).toBe(27);

    topUp();
    hurtPlayer(state, 30, true, false);
    expect(state.player.maxHp - state.player.hp).toBe(30);

    topUp();
    hurtPlayer(state, 30);
    expect(state.player.maxHp - state.player.hp).toBe(30);
  });

  it('eclipse-shroud softens damage while gravely hurt', () => {
    const state = gearedState(['eclipse-shroud']);
    state.player.hp = Math.floor(state.player.maxHp * 0.3);
    const before = state.player.hp;
    // Small, non-lethal amount: a gravely-hurt hunter must survive the probe.
    hurtPlayer(state, 20, true, false);
    expect(before - state.player.hp).toBe(17);

    const healthy = gearedState(['eclipse-shroud']);
    const full = healthy.player.hp;
    hurtPlayer(healthy, 20, true, false);
    expect(full - healthy.player.hp).toBe(20);
  });

  it('second-dawn hands back one reprieve at 20% HP, then the run ends', () => {
    const state = gearedState(['second-dawn'], 'ren', 'story');
    state.player.hp = 10;
    hurtPlayer(state, 9999, true);
    expect(state.secondDawnUsed).toBe(true);
    expect(state.player.hp).toBe(Math.max(1, Math.round(state.player.maxHp * 0.2)));
    expect(state.over).toBe(false);

    state.player.inv = 0;
    hurtPlayer(state, 9999, true);
    expect(state.over).toBe(true);
  });

  it('clarity ticks skill cooldowns 8% faster', () => {
    const state = gearedState(['clarity']);
    state.player.shadowBlinkCd = 1;
    step(state, 0.5);
    expect(state.player.shadowBlinkCd).toBeCloseTo(1 - 0.5 * 1.08, 1);

    const plain = gearedState([]);
    plain.player.shadowBlinkCd = 1;
    step(plain, 0.5);
    expect(plain.player.shadowBlinkCd).toBeCloseTo(0.5, 1);
  });

  it('equipment window timers decay in real time', () => {
    const state = gearedState([]);
    state.player.dashSurgeTimer = 2;
    state.player.ultBonusTimer = 3;
    state.player.critHealCd = 2;
    step(state, 0.5);
    expect(state.player.dashSurgeTimer).toBeCloseTo(1.5, 1);
    expect(state.player.ultBonusTimer).toBeCloseTo(2.5, 1);
    expect(state.player.critHealCd).toBeCloseTo(1.5, 1);
  });
});
