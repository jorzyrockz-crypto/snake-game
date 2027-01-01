import { CHARACTERS, GAME_WIDTH } from './config';
import { heroLevelBonuses } from './heroLevel';
import type { AllyHeroState, CharacterId, EnemyStateData, GameState } from './types';

export type AllyRole = 'healer' | 'zoner' | 'rushdown';

export interface AllyAssistDef {
  role: AllyRole;
  roleLabel: string;
  name: string;
  summary: string;
  cooldown: number;
  color: string;
}

export const ALLY_TUNING = {
  hpBufferMult: 1.3,
  basicDmgMult: 0.5,
  bossDmgMult: 0.35,
  threatWeight: 0.35,
  softFollowDist: 165,
  hardLeashDist: 420,
  hardLeashDelay: 1.2,
  comfortBehindPx: 88,
  reviveDuration: 14,
  reviveBoostRange: 82,
  postReviveInv: 2.5,
  defaultAssistCd: 16,
} as const;

export const ALLY_ASSIST_DEFS: Readonly<Record<CharacterId, AllyAssistDef>> = {
  yuki: { role: 'rushdown', roleLabel: 'Control', name: 'Frost Ring', summary: 'Chills & freezes nearby demons', cooldown: 16, color: '#7dd3fc' },
  ren: { role: 'rushdown', roleLabel: 'Bruiser', name: 'Ember Flare', summary: 'Knocks back & burns the wave', cooldown: 16, color: '#fb923c' },
  zeko: { role: 'rushdown', roleLabel: 'Striker', name: 'Static Peel', summary: 'Chain-staggers flanking foes', cooldown: 15, color: '#38bdf8' },
  lumi: { role: 'zoner', roleLabel: 'Zoner', name: 'Spirit Lattice', summary: 'Slows & marks distant threats', cooldown: 16, color: '#c4b5fd' },
  theo: { role: 'rushdown', roleLabel: 'Guardian', name: 'Earth Aegis', summary: 'Shields you & pushes foes back', cooldown: 18, color: '#34d399' },
  vexa: { role: 'zoner', roleLabel: 'Debuffer', name: 'Hex Pulse', summary: 'Applies slow & shadow hex', cooldown: 16, color: '#c084fc' },
  hana: { role: 'zoner', roleLabel: 'Zoner', name: 'Petal Snare', summary: 'Pulls demons together & slows', cooldown: 16, color: '#f9a8d4' },
  jorux: { role: 'zoner', roleLabel: 'Vanguard', name: 'Dragon Guard', summary: 'Sweeps foes & restores +15 energy', cooldown: 16, color: '#fbbf24' },
  asta: { role: 'healer', roleLabel: 'Healer', name: 'Clover Mend', summary: 'Heals +22% HP & grants ward', cooldown: 16, color: '#4ade80' },
  gwyn: { role: 'rushdown', roleLabel: 'Monarch', name: 'Shadow Authority', summary: 'Yanks demons inward & stuns', cooldown: 16, color: '#22d3ee' },
};

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function groundY(lane: number): number {
  return 396 + lane * 52;
}

export function createAllyState(
  char: CharacterId,
  playerX: number,
  playerLane: number,
  playerFacing: 1 | -1,
  playerLevel: number,
  rosterLevel: number,
): AllyHeroState {
  const effectiveLevel = Math.max(1, Math.max(Math.floor(rosterLevel), Math.floor(playerLevel) - 3));
  const bonuses = heroLevelBonuses(effectiveLevel);
  const cfg = CHARACTERS[char];
  const maxHp = Math.round((cfg.hp + bonuses.hpBonus) * ALLY_TUNING.hpBufferMult);
  const def = ALLY_ASSIST_DEFS[char];
  return {
    char,
    x: clamp(playerX - playerFacing * ALLY_TUNING.comfortBehindPx, 60, GAME_WIDTH - 60),
    lane: clamp(playerLane === 0 ? 1 : playerLane - 1, 0, 2),
    facing: playerFacing,
    hp: maxHp,
    maxHp,
    inv: 1.5,
    level: effectiveLevel,
    atkMult: bonuses.atkMult,
    moving: false,
    aiState: 'follow',
    attackCd: 0.4,
    assistCd: 0,
    assistMaxCd: def.cooldown,
    reviveTimer: 0,
    combo: 0,
    attack: null,
    stuckTimer: 0,
    hurtTimer: 0,
  };
}

/** Reset/re-anchor companion cleanly between Story waves or stage restarts. */
export function resetAllyForStage(state: GameState): void {
  const ally = state.ally;
  if (!ally) return;
  const p = state.player;
  ally.x = clamp(p.x - p.facing * ALLY_TUNING.comfortBehindPx, 60, GAME_WIDTH - 60);
  ally.lane = clamp(p.lane === 0 ? 1 : p.lane - 1, 0, 2);
  ally.facing = p.facing >= 0 ? 1 : -1;
  ally.hp = ally.maxHp;
  ally.inv = 1.6;
  ally.aiState = 'follow';
  ally.reviveTimer = 0;
  ally.stuckTimer = 0;
  ally.hurtTimer = 0;
  ally.attack = null;
}

/** Apply companion damage to an enemy with the boss last-hit guard intact. */
function applyAllyDamage(
  state: GameState,
  enemy: EnemyStateData,
  rawDamage: number,
  direction: number,
  knockback: number,
  damageFn: (state: GameState, enemy: EnemyStateData, amount: number, direction: number, canCrit: boolean, kb: number) => void,
): void {
  if (enemy.dead) return;
  const isBoss = enemy.kind === 'boss';
  let dmg = Math.max(1, Math.round(rawDamage * (isBoss ? ALLY_TUNING.bossDmgMult : ALLY_TUNING.basicDmgMult)));
  // Last-hit guard: never steal the killing blow on Story bosses.
  if (isBoss && enemy.hp - dmg < 1) {
    dmg = Math.max(0, enemy.hp - 1);
  }
  if (dmg <= 0) return;
  damageFn(state, enemy, dmg, direction, false, knockback);
}

/** Trigger the companion hero's signature support move on demand (key Q / tap HUD chip). */
export function triggerAllyAssist(
  state: GameState,
  callbacks: {
    damageEnemy: (state: GameState, enemy: EnemyStateData, amount: number, direction: number, canCrit: boolean, kb: number) => void;
    burst: (state: GameState, x: number, y: number, color: string, count: number, speed: number) => void;
    floatText: (state: GameState, x: number, y: number, text: string, color: string) => void;
    addEnergy: (state: GameState, amount: number) => void;
  },
): boolean {
  const ally = state.ally;
  if (!ally || state.over || state.paused || ally.aiState === 'downed' || ally.assistCd > 0) return false;
  const def = ALLY_ASSIST_DEFS[ally.char];
  const p = state.player;
  ally.assistCd = ally.assistMaxCd;
  ally.attack = { time: 0, duration: 0.55, kind: 'assist' };

  const baseDmg = Math.round(CHARACTERS[ally.char].damage * ally.atkMult * 2.1);
  const center = ally.char === 'asta' || ally.char === 'theo' ? p.x : ally.x + ally.facing * 120;

  if (ally.char === 'asta') {
    const heal = Math.max(12, Math.round(p.maxHp * 0.22));
    p.hp = Math.min(p.maxHp, p.hp + heal);
    p.astaWardTimer = Math.max(p.astaWardTimer ?? 0, 3.0);
    ally.hp = Math.min(ally.maxHp, ally.hp + Math.round(ally.maxHp * 0.25));
    callbacks.burst(state, p.x, groundY(p.lane) - 48, '#4ade80', 22, 180);
    callbacks.floatText(state, p.x, groundY(p.lane) - 134, `Asta · +${heal} HP`, '#86efac');
    return true;
  }

  if (ally.char === 'theo') {
    const shield = Math.round(p.maxHp * 0.24);
    p.aegisShield = Math.max(p.aegisShield ?? 0, shield);
    p.aegisTimer = Math.max(p.aegisTimer ?? 0, 4.0);
    callbacks.burst(state, p.x, groundY(p.lane) - 48, '#34d399', 20, 180);
    callbacks.floatText(state, p.x, groundY(p.lane) - 134, `Theo · Shield +${shield}`, '#6ee7b7');
  } else if (ally.char === 'jorux') {
    callbacks.addEnergy(state, 15);
    callbacks.floatText(state, p.x, groundY(p.lane) - 134, 'Jorux · +15 Energy', '#fde68a');
  } else {
    callbacks.floatText(state, ally.x, groundY(ally.lane) - 132, `${CHARACTERS[ally.char].name} · ${def.name}!`, def.color);
  }

  state.enemies.forEach((enemy) => {
    if (enemy.dead) return;
    const dist = Math.abs(enemy.x - center);
    if (dist > 280) return;
    const dir = Math.sign(enemy.x - ally.x) || ally.facing;
    if (ally.char === 'gwyn' || ally.char === 'hana') {
      enemy.x = enemy.x + (center - enemy.x) * 0.55;
      enemy.slow = Math.max(enemy.slow, 2.5);
    }
    if (ally.char === 'yuki' || ally.char === 'gwyn' || ally.char === 'zeko') {
      enemy.stun = Math.max(enemy.stun ?? 0, enemy.kind === 'boss' ? 0.55 : 1.15);
    } else if (ally.char === 'lumi' || ally.char === 'vexa') {
      enemy.slow = Math.max(enemy.slow, 3.2);
    }
    applyAllyDamage(state, enemy, baseDmg, dir, ally.char === 'ren' || ally.char === 'theo' ? 42 : 20, callbacks.damageEnemy);
  });
  callbacks.burst(state, center, groundY(ally.lane) - 48, def.color, 24, 210);
  return true;
}

/** Update the offline Story companion hero each physics step. */
export function updateAlly(
  state: GameState,
  dt: number,
  callbacks: {
    damageEnemy: (state: GameState, enemy: EnemyStateData, amount: number, direction: number, canCrit: boolean, kb: number) => void;
    burst: (state: GameState, x: number, y: number, color: string, count: number, speed: number) => void;
    floatText: (state: GameState, x: number, y: number, text: string, color: string) => void;
    addEnergy: (state: GameState, amount: number) => void;
  },
): void {
  const ally = state.ally;
  if (!ally || state.mode !== 'story') return;

  const p = state.player;
  const cfg = CHARACTERS[ally.char];
  const def = ALLY_ASSIST_DEFS[ally.char];

  ally.inv = Math.max(0, ally.inv - dt);
  ally.attackCd = Math.max(0, ally.attackCd - dt);
  ally.assistCd = Math.max(0, ally.assistCd - dt);
  ally.hurtTimer = Math.max(0, ally.hurtTimer - dt);

  if (ally.attack) {
    ally.attack.time += dt;
    if (ally.attack.time >= ally.attack.duration) ally.attack = null;
  }

  // Downed state: auto-revive after 14s (faster if player stands nearby).
  if (ally.aiState === 'downed') {
    ally.moving = false;
    const nearBoost = Math.abs(p.x - ally.x) < ALLY_TUNING.reviveBoostRange ? 1.85 : 1;
    ally.reviveTimer -= dt * nearBoost;
    if (ally.reviveTimer <= 0) {
      ally.aiState = 'follow';
      ally.hp = Math.round(ally.maxHp * 0.65);
      ally.inv = ALLY_TUNING.postReviveInv;
      callbacks.burst(state, ally.x, groundY(ally.lane) - 48, def.color, 18, 170);
      callbacks.floatText(state, ally.x, groundY(ally.lane) - 122, `${cfg.name} Ready!`, def.color);
    }
    return;
  }

  // Hard blink-leash if separated too far (prevents stuck off-screen companions).
  const distToPlayer = Math.abs(ally.x - p.x);
  if (distToPlayer > ALLY_TUNING.hardLeashDist) {
    ally.stuckTimer += dt;
    if (ally.stuckTimer >= ALLY_TUNING.hardLeashDelay) {
      ally.x = clamp(p.x - p.facing * ALLY_TUNING.comfortBehindPx, 60, p.x + 640);
      ally.lane = p.lane;
      ally.inv = Math.max(ally.inv, 0.5);
      ally.stuckTimer = 0;
      callbacks.burst(state, ally.x, groundY(ally.lane) - 48, def.color, 10, 120);
    }
  } else {
    ally.stuckTimer = 0;
  }

  // Auto-save heal for Asta when player drops below 65% HP and Assist is ready.
  if (ally.char === 'asta' && ally.assistCd <= 0 && p.hp < p.maxHp * 0.65) {
    triggerAllyAssist(state, callbacks);
    return;
  }

  // Pick nearest living enemy within leash.
  const living = state.enemies.filter((e) => !e.dead && Math.abs(e.x - p.x) <= 560);
  const target = living.sort((a, b) => Math.abs(a.x - ally.x) - Math.abs(b.x - ally.x))[0] ?? null;

  const isRanged = def.role === 'healer' || def.role === 'zoner';
  const desiredRange = isRanged ? 210 : Math.min(130, cfg.range * 0.72);
  let targetX = p.x - p.facing * ALLY_TUNING.comfortBehindPx;
  let targetLane = clamp(p.lane === 0 ? 1 : p.lane - 1, 0, 2);

  if (target) {
    ally.aiState = Math.abs(target.x - p.x) < 120 ? 'peel' : 'engage';
    const side = ally.x >= target.x ? 1 : -1;
    targetX = target.x + side * desiredRange;
    targetLane = isRanged ? clamp(p.lane === 0 ? 1 : p.lane - 1, 0, 2) : target.lane;
    ally.facing = target.x < ally.x ? -1 : 1;
  } else {
    ally.aiState = 'follow';
    ally.facing = p.facing >= 0 ? 1 : -1;
  }

  const dx = targetX - ally.x;
  const moveSpeed = cfg.speed * (distToPlayer > ALLY_TUNING.softFollowDist ? 1.12 : 0.94);
  if (Math.abs(dx) > 18) {
    ally.x += Math.sign(dx) * Math.min(Math.abs(dx), moveSpeed * dt);
    ally.moving = true;
  } else {
    ally.moving = false;
  }

  const dLane = targetLane - ally.lane;
  if (Math.abs(dLane) > 0.04) {
    ally.lane += clamp(dLane, -dt * 2.2, dt * 2.2);
  }

  // Autonomous basic attack when target is in range.
  if (target && ally.attackCd <= 0 && !ally.attack) {
    const tDist = Math.abs(target.x - ally.x);
    const laneDist = Math.abs(target.lane - ally.lane);
    const hitReach = isRanged ? cfg.range + 40 : Math.max(150, cfg.range + 20);
    if (tDist <= hitReach && laneDist <= 1.15) {
      ally.combo = (ally.combo % 3) + 1;
      ally.attackCd = isRanged ? 0.95 : 0.72;
      ally.attack = { time: 0, duration: 0.34, kind: 'light' };
      const dmg = Math.round(cfg.damage * ally.atkMult * (ally.combo === 3 ? 1.25 : 1));
      applyAllyDamage(state, target, dmg, ally.facing, ally.combo === 3 ? 18 : 8, callbacks.damageEnemy);
      callbacks.burst(state, target.x, groundY(target.lane) - 52, cfg.color, 6, 105);
    }
  }
}
