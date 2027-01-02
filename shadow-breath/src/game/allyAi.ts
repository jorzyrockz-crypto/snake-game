import { CHARACTERS, GAME_WIDTH } from './config';
import { heroLevelBonuses } from './heroLevel';
import { spawnCloverMote } from './astaPassive';
import { spawnSpiritFlowerBurst } from './lumiPassive';
import { spawnHexBurst } from './vexaPassive';
import type { AllyHeroState, CharacterId, EnemyStateData, GameState } from './types';

export type AllyRole = 'healer' | 'zoner' | 'rushdown';

export interface AllyAssistDef {
  role: AllyRole;
  roleLabel: string;
  name: string;
  summary: string;
  synergy: string;
  cooldown: number;
  color: string;
  barks: readonly string[];
  /** Optional partner-specific duo lines (e.g. Wisteria Frontier bonds). */
  barksByPartner?: Partial<Record<CharacterId, string>>;
}

export const ALLY_TUNING = {
  hpBufferMult: 1.3,
  basicDmgMult: 0.5,
  bossDmgMult: 0.35,
  aiDamageReduction: 0.45, // Companion takes 55% of raw hit damage
  xpShareRatio: 0.2,       // 20% bonus persistent Hero XP on Story clear
  postHitInv: 0.6,
  threatWeight: 0.35,
  softFollowDist: 165,
  hardLeashDist: 420,
  hardLeashDelay: 1.2,
  comfortBehindPx: 88,
  defaultAssistCd: 16,
  barkMinCooldown: 7,
} as const;

export const ALLY_ASSIST_DEFS: Readonly<Record<CharacterId, AllyAssistDef>> = {
  yuki: { role: 'rushdown', roleLabel: 'Control', name: 'Frost Ring', summary: 'Chills & freezes nearby demons', synergy: 'Shatters frozen foes', cooldown: 16, color: '#7dd3fc', barks: ['Hold still!', 'Freeze them solid!'] },
  ren: { role: 'rushdown', roleLabel: 'Bruiser', name: 'Ember Flare', summary: 'Knocks back & burns the wave', synergy: 'Ignites & clears packs', cooldown: 16, color: '#fb923c', barks: ['Burn through!', 'Got your back!'] },
  zeko: { role: 'rushdown', roleLabel: 'Striker', name: 'Static Peel', summary: 'Chain-staggers flanking foes', synergy: 'Staggers & peels flanks', cooldown: 15, color: '#38bdf8', barks: ['Too slow!', 'Clearing the rear!'] },
  lumi: { role: 'zoner', roleLabel: 'Zoner', name: 'Spirit Lattice', summary: 'Slows & marks distant threats', synergy: 'Slows & weaves threads', cooldown: 16, color: '#c4b5fd', barks: ['Rest easy.', 'Binding their path!'], barksByPartner: { asta: 'The Frontier bells remember you.', hana: 'Sakura and wisteria, side by side.' } },
  theo: { role: 'rushdown', roleLabel: 'Guardian', name: 'Earth Aegis', summary: 'Shields you & pushes foes back', synergy: 'Emergency shield + peel', cooldown: 18, color: '#34d399', barks: ['Behind me!', 'Hold the line!'], barksByPartner: { asta: 'Our shrine’s bells match yours!', lumi: 'I read the old rite-stones!' } },
  vexa: { role: 'zoner', roleLabel: 'Debuffer', name: 'Hex Pulse', summary: 'Applies slow & shadow hex', synergy: 'Detonates Hex stacks', cooldown: 16, color: '#c084fc', barks: ['Marked.', 'Watch them shatter.'], barksByPartner: { gwyn: 'Dead kings’ gold leaves a trail.' } },
  hana: { role: 'zoner', roleLabel: 'Zoner', name: 'Petal Snare', summary: 'Pulls demons together & slows', synergy: 'Groups waves for combos', cooldown: 16, color: '#f9a8d4', barks: ['Bloom together!', 'Catch them all!'], barksByPartner: { lumi: 'My blossoms won’t sleep this time!', asta: 'This pollen tastes like home.' } },
  jorux: { role: 'zoner', roleLabel: 'Vanguard', name: 'Dragon Guard', summary: 'Sweeps foes & restores +15 energy', synergy: 'Feeds Ultimate gauge', cooldown: 16, color: '#fbbf24', barks: ['Strike now!', 'Rise with the dragon!'], barksByPartner: { ren: 'Brimstone blows off the eastern sea.' } },
  asta: { role: 'healer', roleLabel: 'Healer', name: 'Clover Mend', summary: 'Heals +22% HP & grants ward', synergy: 'Auto-heals below 65% HP', cooldown: 16, color: '#4ade80', barks: ['Stay standing!', 'Clovers, guide us!'], barksByPartner: { lumi: 'My groves began in that garden.', theo: 'Keep ringing the seventh bell!', zeko: 'Fastest thing awake!' } },
  gwyn: { role: 'rushdown', roleLabel: 'Monarch', name: 'Shadow Authority', summary: 'Yanks demons inward & stuns', synergy: 'Clusters & stuns waves', cooldown: 16, color: '#22d3ee', barks: ['Kneel.', 'Step into my shadow.'], barksByPartner: { vexa: 'The Pale Court collects every debt.' } },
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
  options?: { autoAssist?: boolean; stance?: 'balanced' | 'protect' },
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
    facing: playerFacing >= 0 ? 1 : -1,
    hp: maxHp,
    maxHp,
    inv: 1.5,
    level: effectiveLevel,
    atkMult: bonuses.atkMult,
    moving: false,
    aiState: 'follow',
    stance: options?.stance ?? 'balanced',
    autoAssist: options?.autoAssist ?? true,
    attackCd: 0.4,
    assistCd: 0,
    assistMaxCd: def.cooldown,
    reviveTimer: 0,
    combo: 0,
    attack: null,
    stuckTimer: 0,
    hurtTimer: 0,
    barkCooldown: 0,
    assistsCast: 0,
  };
}

/** Revive & re-anchor companion cleanly on the NEXT Story stage or stage restart. */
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

export interface ResourceSplit {
  main: number;
  companion: number;
}

/** True 80% / 20% resource split between main hero and Story companion. */
export function splitCompanionResources(total: number, ratio: number = ALLY_TUNING.xpShareRatio): ResourceSplit {
  const safeTotal = Math.max(0, Math.round(total));
  const companion = Math.round(safeTotal * ratio);
  return { main: Math.max(0, safeTotal - companion), companion };
}

/** Fair 50/50 draw-lots roll deciding which hero wins a dropped gear piece. */
export function drawGearLot(mainChar: CharacterId, companionChar: CharacterId, roll: number = Math.random()): CharacterId {
  return roll < 0.5 ? mainChar : companionChar;
}

export interface AllyCallbacks {
  damageEnemy: (state: GameState, enemy: EnemyStateData, amount: number, direction: number, canCrit: boolean, kb: number) => void;
  burst: (state: GameState, x: number, y: number, color: string, count: number, speed: number) => void;
  floatText: (state: GameState, x: number, y: number, text: string, color: string) => void;
  addEnergy: (state: GameState, amount: number) => void;
}

function maybeBark(state: GameState, ally: AllyHeroState, text: string, color: string): void {
  if (ally.barkCooldown > 0) return;
  ally.barkCooldown = ALLY_TUNING.barkMinCooldown;
  // Use floating text for compact combat callout
  const y = groundY(ally.lane) - 142;
  state.texts.push({ x: ally.x, y, text, color, life: 1.05, maxLife: 1.05 } as never);
}

/**
 * Damage the Story companion hero.
 * Companions are NOT pets: when HP reaches 0 they stay FALLEN for the rest
 * of the current stage/boss fight and revive on the NEXT stage (unless a
 * future battle revive item is added).
 */
export function damageAlly(
  state: GameState,
  rawDamage: number,
  callbacks: Pick<AllyCallbacks, 'burst' | 'floatText'>,
): boolean {
  const ally = state.ally;
  if (!ally || state.mode !== 'story' || ally.aiState === 'downed' || ally.inv > 0) return false;
  const dmg = Math.max(1, Math.round(rawDamage * (1 - ALLY_TUNING.aiDamageReduction)));
  ally.hp = Math.max(0, ally.hp - dmg);
  ally.inv = ALLY_TUNING.postHitInv;
  ally.hurtTimer = 0.25;
  callbacks.floatText(state, ally.x, groundY(ally.lane) - 96, `-${dmg}`, '#fca5a5');
  if (ally.hp <= 0) {
    ally.aiState = 'downed';
    ally.reviveTimer = 0; // Stays down until next stage (no pet auto-revive!)
    ally.moving = false;
    ally.attack = null;
    callbacks.burst(state, ally.x, groundY(ally.lane) - 42, '#94a3b8', 16, 150);
    callbacks.floatText(state, ally.x, groundY(ally.lane) - 128, `${CHARACTERS[ally.char].name} Fell!`, '#f87171');
    return true;
  }
  return false;
}

/** Apply companion damage to an enemy with the boss last-hit guard intact. */
function applyAllyDamage(
  state: GameState,
  enemy: EnemyStateData,
  rawDamage: number,
  direction: number,
  knockback: number,
  damageFn: AllyCallbacks['damageEnemy'],
): void {
  if (enemy.dead) return;
  const isBoss = enemy.kind === 'boss';
  let dmg = Math.max(1, Math.round(rawDamage * (isBoss ? ALLY_TUNING.bossDmgMult : ALLY_TUNING.basicDmgMult)));
  if (isBoss && enemy.hp - dmg < 1) {
    dmg = Math.max(0, enemy.hp - 1);
  }
  if (dmg <= 0) return;
  damageFn(state, enemy, dmg, direction, false, knockback);
}

/** Trigger the companion hero's signature support move on demand (key Q / tap HUD chip / Auto-Assist). */
export function triggerAllyAssist(state: GameState, callbacks: AllyCallbacks): boolean {
  const ally = state.ally;
  if (!ally || state.over || state.paused || ally.aiState === 'downed' || ally.assistCd > 0) return false;
  const def = ALLY_ASSIST_DEFS[ally.char];
  const p = state.player;
  ally.assistCd = ally.assistMaxCd;
  ally.assistsCast += 1;
  ally.attack = { time: 0, duration: 0.55, kind: 'assist' };

  const baseDmg = Math.round(CHARACTERS[ally.char].damage * ally.atkMult * 2.1);
  const center = ally.char === 'asta' || ally.char === 'theo' ? p.x : ally.x + ally.facing * 120;
  const partnerBark = def.barksByPartner?.[state.char];
  const barkText = partnerBark && ally.assistsCast % 2 === 0
    ? partnerBark
    : def.barks[ally.assistsCast % def.barks.length];
  maybeBark(state, ally, barkText, def.color);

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
    if (Math.abs(enemy.x - center) > 280) return;
    const dir = Math.sign(enemy.x - ally.x) || ally.facing;
    let synergyBonus = 1;
    // Elemental synergy detonations against player statuses!
    if ((enemy.freeze ?? 0) > 0) {
      synergyBonus = 1.4;
      callbacks.floatText(state, enemy.x, groundY(enemy.lane) - 96, 'SHATTER!', '#bae6fd');
    } else if ((enemy.burn ?? 0) > 0 && (ally.char === 'ren' || ally.char === 'hana' || ally.char === 'jorux')) {
      synergyBonus = 1.3;
      callbacks.floatText(state, enemy.x, groundY(enemy.lane) - 96, 'SEAR!', '#fdba74');
    } else if ((enemy.hexTimer ?? 0) > 0 && (ally.char === 'vexa' || ally.char === 'gwyn')) {
      synergyBonus = 1.35;
      callbacks.floatText(state, enemy.x, groundY(enemy.lane) - 96, 'HEX BURST!', '#e9d5ff');
    }

    if (ally.char === 'gwyn' || ally.char === 'hana') {
      enemy.x = enemy.x + (center - enemy.x) * 0.55;
      enemy.slow = Math.max(enemy.slow, 2.5);
    }
    if (ally.char === 'yuki' || ally.char === 'gwyn' || ally.char === 'zeko') {
      enemy.stun = Math.max(enemy.stun ?? 0, enemy.kind === 'boss' ? 0.55 : 1.15);
    } else if (ally.char === 'lumi' || ally.char === 'vexa') {
      enemy.slow = Math.max(enemy.slow, 3.2);
    }
    applyAllyDamage(state, enemy, Math.round(baseDmg * synergyBonus), dir, ally.char === 'ren' || ally.char === 'theo' ? 42 : 20, callbacks.damageEnemy);
  });
  callbacks.burst(state, center, groundY(ally.lane) - 48, def.color, 24, 210);
  return true;
}

/** Detect imminent boss hazard or projectile threatening the companion's lane. */
function findSafeEvadeLane(state: GameState, ally: AllyHeroState): number | null {
  const dangerLanes = new Set<number>();
  for (const h of state.bossHazards ?? []) {
    const remaining = h.delay - h.time;
    if (remaining > 0 && remaining < 0.78 && Math.abs(h.x - ally.x) <= (h.radius ?? 90) + 42) {
      dangerLanes.add(Math.round(h.lane ?? ally.lane));
    }
  }
  for (const proj of state.enemyProjectiles ?? []) {
    if (Math.abs(proj.x - ally.x) <= 190 && Math.abs(proj.lane - ally.lane) < 0.55) {
      dangerLanes.add(Math.round(proj.lane));
    }
  }
  const myLane = Math.round(ally.lane);
  if (!dangerLanes.has(myLane)) return null;
  for (const candidate of [0, 1, 2]) {
    if (!dangerLanes.has(candidate)) return candidate;
  }
  return null;
}

/** Update the offline Story companion hero each physics step. */
export function updateAlly(state: GameState, dt: number, callbacks: AllyCallbacks): void {
  const ally = state.ally;
  if (!ally || state.mode !== 'story') return;

  ally.inv = Math.max(0, ally.inv - dt);
  ally.attackCd = Math.max(0, ally.attackCd - dt);
  ally.assistCd = Math.max(0, ally.assistCd - dt);
  ally.hurtTimer = Math.max(0, ally.hurtTimer - dt);
  ally.barkCooldown = Math.max(0, ally.barkCooldown - dt);

  if (ally.attack) {
    ally.attack.time += dt;
    if (ally.attack.time >= ally.attack.duration) ally.attack = null;
  }

  // Fallen companions stay down for the rest of the stage / boss fight!
  if (ally.aiState === 'downed') {
    ally.moving = false;
    return;
  }

  const p = state.player;
  const cfg = CHARACTERS[ally.char];
  const def = ALLY_ASSIST_DEFS[ally.char];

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

  // Smart Auto-Assist ("they must assist one another") — strictly respects MAN toggle.
  if (ally.assistCd <= 0 && ally.autoAssist) {
    const livingNear = state.enemies.filter((e) => !e.dead && Math.abs(e.x - p.x) <= 300);
    const bossWindup = livingNear.some((e) => e.kind === 'boss' && e.state === 'windup');
    const shouldAssist =
      (ally.char === 'asta' && p.hp < p.maxHp * 0.65) ||
      (ally.char === 'theo' && (p.hp < p.maxHp * 0.55 || bossWindup)) ||
      (ally.char === 'jorux' && p.energy < 45 && livingNear.length > 0) ||
      (ally.char !== 'asta' && ally.char !== 'theo' && ally.char !== 'jorux' && (livingNear.length >= 3 || bossWindup));
    if (shouldAssist) {
      triggerAllyAssist(state, callbacks);
      return;
    }
  }

  // Active Evade state: hop lanes away from imminent boss hazards / projectiles.
  const evadeLane = findSafeEvadeLane(state, ally);
  if (evadeLane !== null) {
    ally.aiState = 'evade';
    if (ally.char === 'theo' || ally.char === 'jorux') {
      ally.inv = Math.max(ally.inv, 0.35);
    }
    const dl = evadeLane - ally.lane;
    ally.lane += clamp(dl, -dt * 3.4, dt * 3.4);
    ally.moving = true;
    return;
  }

  // Pick target (Protect prioritizes threats closest to the player).
  const living = state.enemies.filter((e) => !e.dead && Math.abs(e.x - p.x) <= 560);
  const sortRefX = ally.stance === 'protect' ? p.x : ally.x;
  const target = living.sort((a, b) => Math.abs(a.x - sortRefX) - Math.abs(b.x - sortRefX))[0] ?? null;

  const isRanged = def.role === 'healer' || def.role === 'zoner';
  const desiredRange = isRanged ? 210 : Math.min(130, cfg.range * 0.72);
  let targetX = p.x - p.facing * ALLY_TUNING.comfortBehindPx;
  let targetLane = clamp(p.lane === 0 ? 1 : p.lane - 1, 0, 2);

  if (target) {
    const closeToPlayer = Math.abs(target.x - p.x) < 125;
    ally.aiState = closeToPlayer || ally.stance === 'protect' ? 'peel' : 'engage';
    // Pincer flank bosses on the opposite side from the player in Balanced stance!
    const side =
      ally.stance === 'balanced' && target.kind === 'boss'
        ? (p.x >= target.x ? -1 : 1)
        : (ally.x >= target.x ? 1 : -1);
    targetX = target.x + side * desiredRange;
    targetLane = isRanged ? clamp(p.lane === 0 ? 1 : p.lane - 1, 0, 2) : target.lane;
    ally.facing = target.x < ally.x ? -1 : 1;
  } else {
    ally.aiState = 'follow';
    ally.facing = p.facing >= 0 ? 1 : -1;
  }

  const dx = targetX - ally.x;
  const moveSpeed = cfg.speed * (distToPlayer > ALLY_TUNING.softFollowDist ? 1.12 : 0.96);
  if (Math.abs(dx) > 18) {
    ally.x += Math.sign(dx) * Math.min(Math.abs(dx), moveSpeed * dt);
    ally.moving = true;
  } else {
    ally.moving = false;
  }

  const dLane = targetLane - ally.lane;
  if (Math.abs(dLane) > 0.04) {
    ally.lane += clamp(dLane, -dt * 2.4, dt * 2.4);
  }

  // Autonomous basic attack when target is in range.
  if (target && ally.attackCd <= 0 && !ally.attack) {
    const tDist = Math.abs(target.x - ally.x);
    const laneDist = Math.abs(target.lane - ally.lane);
    const hitReach = isRanged ? cfg.range + 40 : Math.max(150, cfg.range + 20);
    if (tDist <= hitReach && laneDist <= 1.15) {
      ally.combo = (ally.combo % 3) + 1;
      ally.attackCd = isRanged ? 0.92 : 0.7;
      ally.attack = { time: 0, duration: 0.34, kind: 'light' };
      const dmg = Math.round(cfg.damage * ally.atkMult * (ally.combo === 3 ? 1.25 : 1));
      const wasDead = target.dead;
      applyAllyDamage(state, target, dmg, ally.facing, ally.combo === 3 ? 18 : 8, callbacks.damageEnemy);
      callbacks.burst(state, target.x, groundY(target.lane) - 52, cfg.color, 6, 105);

      // Always-on Hero Companion Passive!
      const hitCount = (ally.hits ?? 0) + 1;
      ally.hits = hitCount;

      switch (ally.char) {
        case 'asta':
          // Four-Leaf Grace: every 4th cast spawns a real animated Clover Mote pickup!
          if (hitCount % 4 === 0) {
            spawnCloverMote(state, ally.x + ally.facing * 42, ally.lane);
            const heal = Math.max(4, Math.round(p.maxHp * 0.05));
            p.hp = Math.min(p.maxHp, p.hp + heal);
            callbacks.burst(state, p.x, groundY(p.lane) - 46, '#4ade80', 10, 120);
            callbacks.floatText(state, p.x, groundY(p.lane) - 118, `Grace · +${heal} HP`, '#86efac');
          }
          break;
        case 'gwyn':
          // Soul Extraction: companion kills (or every 5th hit) awaken a real Shadow Soldier (cap 2)!
          if ((!wasDead && target.dead) || hitCount % 5 === 0) {
            if (!state.shadowSoldiers) state.shadowSoldiers = [];
            if (state.shadowSoldiers.filter((s) => s.phase !== 'death').length < 2) {
              state.shadowSoldiers.push({
                id: state.nextEnemyId++,
                x: target.x,
                lane: target.lane,
                facing: ally.facing,
                hp: Math.round(ally.maxHp * 0.5),
                maxHp: Math.round(ally.maxHp * 0.5),
                phase: 'spawn',
                phaseTime: 0,
                life: 10,
                hit1Done: false,
                hit2Done: false,
                deathBurstDone: false,
              });
              callbacks.floatText(state, target.x, groundY(target.lane) - 108, 'Arise!', '#22d3ee');
            }
          }
          break;
        case 'hana':
          // Petal Drift: every 4th attack spawns a real drifting Blossom Ward petal!
          if (hitCount % 4 === 0) {
            if (!state.hanaPetals) state.hanaPetals = [];
            if (state.hanaPetals.filter((pt) => pt.phase !== 'pop').length < 2) {
              state.hanaPetals.push({
                id: state.nextEnemyId++,
                x: ally.x + ally.facing * 48,
                lane: ally.lane,
                phase: 'spawn',
                phaseTime: 0,
                life: 6.0,
              });
            }
          }
          break;
        case 'yuki': {
          // Frostbite: builds Chill stacks and converts 4 stacks into Freeze (enables SHATTER!).
          target.slow = Math.max(target.slow, 1.5);
          const nextChill = ((target.chillTimer ?? 0) > 0 ? (target.chillStacks ?? 0) : 0) + 1;
          target.chillTimer = 3.2;
          if (nextChill >= 4 && !target.dead) {
            target.chillStacks = 0;
            target.freeze = Math.max(target.freeze ?? 0, target.kind === 'boss' ? 1.2 : 2.2);
            callbacks.floatText(state, target.x, groundY(target.lane) - 102, 'FROZEN!', '#8de7ff');
          } else {
            target.chillStacks = Math.min(4, nextChill);
          }
          break;
        }
        case 'ren':
          // Ignite: adds Burn stacks on every hit and feeds a small +2 Energy on already-burning foes.
          if ((target.burn ?? 0) > 0) callbacks.addEnergy(state, 2);
          target.burn = Math.max(target.burn ?? 0, 2.6);
          target.igniteStacks = Math.min(3, (target.igniteStacks ?? 0) + 1);
          break;
        case 'zeko':
          // Momentum Sparks: every 3rd hit arcs lightning to a nearby second enemy and applies Static.
          if (hitCount % 3 === 0) {
            target.staticStacks = Math.min(5, (target.staticStacks ?? 0) + 1);
            target.staticTimer = 5.0;
            const chain = state.enemies.find((e) => !e.dead && e.id !== target.id && Math.abs(e.x - target.x) <= 180);
            if (chain) {
              chain.staticStacks = Math.min(5, (chain.staticStacks ?? 0) + 1);
              chain.staticTimer = 5.0;
              applyAllyDamage(state, chain, Math.round(dmg * 0.6), ally.facing, 10, callbacks.damageEnemy);
              callbacks.burst(state, chain.x, groundY(chain.lane) - 48, '#38bdf8', 7, 130);
            }
          }
          break;
        case 'lumi':
          // Spirit Threads: slows targets and triggers real Spirit Flower burst +2 energy every 3rd hit.
          target.slow = Math.max(target.slow, 1.4);
          if (hitCount % 3 === 0) {
            spawnSpiritFlowerBurst(state, target.x, target.lane, 2);
            callbacks.addEnergy(state, 2);
          }
          break;
        case 'theo':
          // Stone Bulwark: every 4th hit grants the player a mini +6% Jade Shield.
          if (hitCount % 4 === 0) {
            const miniShield = Math.max(4, Math.round(p.maxHp * 0.06));
            p.aegisShield = Math.max(p.aegisShield ?? 0, miniShield);
            p.aegisTimer = Math.max(p.aegisTimer ?? 0, 2.5);
            callbacks.floatText(state, p.x, groundY(p.lane) - 118, `Bulwark · +${miniShield}`, '#6ee7b7');
          }
          break;
        case 'vexa':
          // Eclipse Hex: stacks Hex marks up to 4 and spawns real Hex Burst detonation VFX every 3rd hit.
          target.hexStacks = Math.min(4, ((target.hexTimer ?? 0) > 0 ? (target.hexStacks ?? 0) : 0) + 1);
          target.hexTimer = Math.max(target.hexTimer ?? 0, 2.8);
          if (hitCount % 3 === 0) spawnHexBurst(state, target.x, target.lane, target.hexStacks);
          break;
        case 'jorux':
          // Dragon Ki: every 3rd hit feeds +6 Energy into the player's Ultimate gauge!
          if (hitCount % 3 === 0) {
            callbacks.addEnergy(state, 6);
            callbacks.floatText(state, p.x, groundY(p.lane) - 118, 'Ki · +6 Energy', '#fde68a');
          }
          break;
      }
    }
  }
}
