import { GAME_WIDTH, groundY } from './config';
import type { DifficultyId } from './difficulty';
import type { CoinDrop, CoinDropTier, EnemyStateData, GameState } from './types';

export const COIN_DROP_GRAV_UP = 980;
export const COIN_DROP_GRAV_DOWN = 1420;
export const COIN_DROP_BOUNCE_RESTITUTION = 0.48;
export const COIN_DROP_MAX_BOUNCES = 2;
export const COIN_DROP_MAGNET_RADIUS = 280;
export const COIN_DROP_COLLECT_RADIUS = 36;
export const COIN_DROP_COLLECT_DURATION = 0.24;
export const COIN_DROP_COMBO_WINDOW = 0.65;

export const COIN_DROP_CAP_DESKTOP = 40;
export const COIN_DROP_CAP_MOBILE = 28;

export const COIN_TIER_SIZE_DESKTOP: Record<CoinDropTier, number> = {
  sm: 24,
  md: 32,
  lg: 42,
  boss: 50,
};

export const COIN_TIER_SIZE_MOBILE: Record<CoinDropTier, number> = {
  sm: 28,
  md: 36,
  lg: 46,
  boss: 54,
};

export function coinDiffMult(difficulty: DifficultyId = 'normal'): number {
  return difficulty === 'hell' ? 1.3 : difficulty === 'normal' ? 1.0 : 0.8;
}

/**
 * Probabilistic integer rounding so fractional multipliers (e.g. Easy 0.8×, Hell 1.3×)
 * never systematically underpay or overpay over many kills.
 */
export function roundProbabilistic(value: number, rng: () => number = Math.random): number {
  if (value <= 0) return 0;
  const lo = Math.floor(value);
  const frac = value - lo;
  return lo + (rng() < frac ? 1 : 0);
}

/**
 * Differentiated base coin payout per monster archetype (before difficulty multiplier).
 * Keeps average non-boss kill close to ~12 coins while making heavy brutes and lords
 * noticeably more rewarding.
 */
export function baseCoinValueForEnemy(enemy: Pick<EnemyStateData, 'kind' | 'bossId' | 'minionId' | 'calamityEcho'>): number {
  if (enemy.calamityEcho) return 0;
  if (enemy.kind === 'boss') {
    return enemy.bossId === 'kurokage' ? 200 : 112;
  }
  switch (enemy.kind) {
    case 'fast':
      return 8;
    case 'demon':
      return 10;
    case 'winged':
      return 13;
    case 'reaper':
      return 15;
    case 'armored':
      return 20;
    case 'inferno':
      return 24;
    default:
      return 12;
  }
}

export function primaryTierForEnemy(enemy: Pick<EnemyStateData, 'kind' | 'bossId'>): CoinDropTier {
  if (enemy.kind === 'boss') return 'boss';
  if (enemy.kind === 'armored' || enemy.kind === 'inferno') return 'lg';
  if (enemy.kind === 'winged' || enemy.kind === 'reaper') return 'md';
  return 'sm';
}

interface CoinChunk {
  tier: CoinDropTier;
  value: number;
}

/**
 * Splits a monster's exact integer coin payout into visually tiered Sakura Mon coins.
 * Always preserves the exact sum: sum(chunks.value) === payout.
 */
export function splitPayoutIntoCoins(
  payout: number,
  primaryTier: CoinDropTier,
  isKurokage = false,
): CoinChunk[] {
  const total = Math.max(0, Math.round(payout));
  if (total === 0) return [];

  let count = 1;
  if (primaryTier === 'boss') {
    count = isKurokage ? Math.min(20, Math.max(14, total)) : Math.min(14, Math.max(9, total));
  } else if (primaryTier === 'lg') {
    count = Math.min(4, Math.max(2, Math.floor(total / 6)));
  } else if (primaryTier === 'md') {
    count = Math.min(3, Math.max(2, Math.floor(total / 6)));
  } else {
    count = total >= 8 ? 2 : 1;
  }

  const base = Math.floor(total / count);
  let remainder = total - base * count;
  const chunks: CoinChunk[] = [];

  for (let i = 0; i < count; i += 1) {
    const val = base + (remainder > 0 ? 1 : 0);
    if (remainder > 0) remainder -= 1;
    let tier: CoinDropTier = primaryTier;
    if (primaryTier === 'boss') {
      tier = i < 2 ? 'boss' : i < 6 ? 'lg' : i < 10 ? 'md' : 'sm';
    } else if (primaryTier === 'lg') {
      tier = i === 0 ? 'lg' : i === 1 ? 'md' : 'sm';
    } else if (primaryTier === 'md') {
      tier = i === 0 ? 'md' : 'sm';
    } else {
      tier = 'sm';
    }
    chunks.push({ tier, value: val });
  }
  return chunks;
}

export function spawnEnemyCoins(
  state: GameState,
  enemy: EnemyStateData,
  opts?: { isMobile?: boolean; rng?: () => number },
): number {
  if (state.mode === 'training' || state.mode === 'arena' || enemy.calamityEcho) return 0;

  const rng = opts?.rng ?? Math.random;
  const base = baseCoinValueForEnemy(enemy);
  if (base <= 0) return 0;

  const payout = Math.max(1, roundProbabilistic(base * coinDiffMult(state.difficulty), rng));
  const primaryTier = primaryTierForEnemy(enemy);
  const chunks = splitPayoutIntoCoins(payout, primaryTier, enemy.bossId === 'kurokage');
  const sizeTable = opts?.isMobile ? COIN_TIER_SIZE_MOBILE : COIN_TIER_SIZE_DESKTOP;
  const cap = opts?.isMobile ? COIN_DROP_CAP_MOBILE : COIN_DROP_CAP_DESKTOP;

  let spawnedTotal = 0;
  for (let i = 0; i < chunks.length; i += 1) {
    const chunk = chunks[i];
    if (state.coinDrops.length >= cap) {
      // Zero-loss overflow: merge into an active non-collect coin if possible, else credit directly.
      const mergeTarget = state.coinDrops.find((c) => c.state === 'idle' || c.state === 'spawn');
      if (mergeTarget) {
        mergeTarget.value += chunk.value;
        if (chunk.tier === 'boss' || (chunk.tier === 'lg' && mergeTarget.tier !== 'boss')) {
          mergeTarget.tier = chunk.tier;
          mergeTarget.sizePx = sizeTable[chunk.tier];
        }
      } else {
        state.runCoins += chunk.value;
      }
      spawnedTotal += chunk.value;
      continue;
    }

    const spread = primaryTier === 'boss' ? 190 : primaryTier === 'lg' ? 130 : 95;
    const vx = (rng() * 2 - 1) * spread;
    const vz = (primaryTier === 'boss' ? 320 : 210) + rng() * (primaryTier === 'boss' ? 180 : 120);
    const vLane = (rng() * 2 - 1) * (primaryTier === 'boss' ? 1.1 : 0.65);

    const drop: CoinDrop = {
      id: state.nextCoinDropId++,
      x: enemy.x + (rng() - 0.5) * 24,
      lane: Math.max(0, Math.min(2, enemy.lane + (rng() - 0.5) * 0.2)),
      z: Math.max(12, enemy.kind === 'boss' ? 48 : 22),
      vx,
      vLane,
      vz,
      value: chunk.value,
      tier: chunk.tier,
      sizePx: sizeTable[chunk.tier],
      state: 'spawn',
      age: 0,
      linger: primaryTier === 'boss' ? 0.45 : 0.3,
      bounces: 0,
      spinOffset: rng() * 4,
      spawnDelay: primaryTier === 'boss' ? i * 0.032 : i * 0.02,
      collectT: 0,
    };
    state.coinDrops.push(drop);
    spawnedTotal += chunk.value;
  }

  return spawnedTotal;
}

function registerPickup(state: GameState, drop: CoinDrop): void {
  state.runCoins += drop.value;
  if (state.coinPickupTimer <= COIN_DROP_COMBO_WINDOW) {
    state.coinPickupCombo = Math.min(8, state.coinPickupCombo + 1);
  } else {
    state.coinPickupCombo = 0;
  }
  state.coinPickupTimer = 0;
  state.coinPickupSeq += 1;
  state.coinLastPickupPan = Math.max(-0.7, Math.min(0.7, (drop.x - state.player.x) / 420));
  state.coinLastPickupTier = drop.tier;
  drop.state = 'collect';
  drop.collectT = 0;
}

/**
 * Steps all physical Sakura Mon coin drops in-place (low GC churn).
 * Pass `forceVacuum = true` during wave clear or boss death sweep.
 */
export function updateCoinDrops(state: GameState, dt: number, forceVacuum = false): void {
  const drops = state.coinDrops;
  state.coinPickupTimer += dt;
  if (drops.length === 0) return;

  const minX = 40;
  const maxX = Math.max(GAME_WIDTH - 40, state.player.x + 640);
  const px = state.player.x;
  const pLane = state.player.lane;
  const pGroundY = groundY(pLane);

  let write = 0;
  for (let i = 0; i < drops.length; i += 1) {
    const d = drops[i];

    if (d.spawnDelay > 0) {
      d.spawnDelay -= dt;
      drops[write++] = d;
      continue;
    }

    d.age += dt;

    if (d.state === 'collect') {
      d.collectT += dt / COIN_DROP_COLLECT_DURATION;
      if (d.collectT < 1) {
        // Ride gently upward as the sakura petal burst fades out.
        d.z += 38 * dt;
        drops[write++] = d;
      }
      continue;
    }

    if (d.state === 'spawn') {
      const grav = d.vz > 0 ? COIN_DROP_GRAV_UP : COIN_DROP_GRAV_DOWN;
      d.vz -= grav * dt;
      d.z += d.vz * dt;
      d.x = Math.max(minX, Math.min(maxX, d.x + d.vx * dt));
      d.lane = Math.max(0, Math.min(2, d.lane + d.vLane * dt));

      if (d.z <= 0) {
        d.z = 0;
        if (d.bounces < COIN_DROP_MAX_BOUNCES && Math.abs(d.vz) > 95) {
          d.bounces += 1;
          d.vz = Math.abs(d.vz) * COIN_DROP_BOUNCE_RESTITUTION;
          d.vx *= 0.62;
          d.vLane *= 0.5;
        } else {
          d.vz = 0;
          d.vx = 0;
          d.vLane = 0;
          d.state = 'idle';
        }
      }
    } else if (d.state === 'idle') {
      const dx = px - d.x;
      const dy = pGroundY - groundY(d.lane);
      const dist = Math.hypot(dx, dy);
      if (forceVacuum || (d.age >= d.linger && dist <= COIN_DROP_MAGNET_RADIUS)) {
        d.state = 'magnet';
      }
    }

    if (d.state === 'magnet') {
      const dx = px - d.x;
      const dy = pGroundY - groundY(d.lane);
      const dist = Math.hypot(dx, dy);
      if (dist <= COIN_DROP_COLLECT_RADIUS) {
        d.x = px;
        d.lane = pLane;
        registerPickup(state, d);
        drops[write++] = d;
        continue;
      }
      const speedMult = forceVacuum ? 3.2 : 1.0;
      const pullAge = Math.max(0.05, d.age - d.linger + 0.12);
      const speed = Math.min(1250, (290 + pullAge * pullAge * 1800) * speedMult);
      const nx = dx / Math.max(1, dist);
      const ny = dy / Math.max(1, dist);
      d.x += nx * speed * dt;
      // Move lane proportionally toward player lane.
      d.lane += (pLane - d.lane) * Math.min(1, dt * (forceVacuum ? 14 : 9));
      // Float smoothly off the ground plane as it flies into the hero.
      d.z += (28 - d.z) * Math.min(1, dt * 8);
      if (Math.abs(ny) > 0 && dist < 80) {
        d.lane = pLane;
      }
    }

    drops[write++] = d;
  }
  drops.length = write;
}

/**
 * Guarantees 100% zero-loss payout on Victory, Defeat, or mid-chapter stage clear
 * by banking every uncollected world coin into `state.runCoins`.
 */
export function flushAllCoins(state: GameState): number {
  let banked = 0;
  for (let i = 0; i < state.coinDrops.length; i += 1) {
    const d = state.coinDrops[i];
    if (d.state !== 'collect') {
      state.runCoins += d.value;
      banked += d.value;
    }
  }
  state.coinDrops.length = 0;
  return banked;
}
