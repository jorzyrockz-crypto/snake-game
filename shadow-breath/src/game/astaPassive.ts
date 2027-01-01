import type { CloverMotePhase, CloverMoteState, GameState } from './types';

export const CLOVER_MOTE_TUNING = {
  lifetimeSec: 8.0,
  magnetRadius: 170,
  magnetSpeed: 480,
  pickupRadius: 36,
  healPct: 0.08,
  speedBuffSec: 2.8,
} as const;

export const CLOVER_MOTE_FRAMES: Readonly<Record<CloverMotePhase, { start: number; durationsMs: readonly number[] }>> = {
  spawn:  { start: 0,  durationsMs: [90, 100, 110, 120] },  // F01–F04 (420 ms)
  idle:   { start: 4,  durationsMs: [140, 140, 140, 140] }, // F05–F08 (560 ms loop)
  magnet: { start: 8,  durationsMs: [80, 80, 80, 90] },     // F09–F12 (330 ms)
  burst:  { start: 12, durationsMs: [90, 110, 120, 140] },  // F13–F16 (460 ms)
  expire: { start: 14, durationsMs: [120, 140] },           // F15–F16 (260 ms, no heal)
};

export function cloverMoteCellIndex(mote: CloverMoteState): number {
  const def = CLOVER_MOTE_FRAMES[mote.phase];
  const ms = Math.max(0, mote.phaseTime * 1000);
  const total = def.durationsMs.reduce((a, b) => a + b, 0);
  const t = mote.phase === 'idle' ? (ms % total) : ms;
  let acc = 0;
  for (let i = 0; i < def.durationsMs.length; i += 1) {
    acc += def.durationsMs[i];
    if (t < acc) return def.start + i;
  }
  return def.start + def.durationsMs.length - 1;
}

export function spawnCloverMote(state: GameState, x: number, lane: number): void {
  if (!state.cloverMotes) state.cloverMotes = [];
  if (state.cloverMotes.length >= 6) state.cloverMotes.shift();
  state.cloverMotes.push({
    id: state.nextEnemyId++,
    x,
    lane,
    facing: 1,
    phase: 'spawn',
    phaseTime: 0,
    life: CLOVER_MOTE_TUNING.lifetimeSec,
    targetIsAlly: false,
  });
}

function groundY(lane: number): number {
  return 396 + lane * 52;
}

export function updateCloverMotes(
  state: GameState,
  dt: number,
  callbacks: {
    burst: (state: GameState, x: number, y: number, color: string, count: number, speed: number) => void;
    floatText: (state: GameState, x: number, y: number, text: string, color: string) => void;
  },
): void {
  const list = state.cloverMotes;
  if (!list || list.length === 0) return;
  const p = state.player;
  const ally = state.ally && state.ally.aiState !== 'downed' ? state.ally : null;

  for (let i = list.length - 1; i >= 0; i -= 1) {
    const m = list[i];
    m.phaseTime += dt;

    if (m.phase === 'spawn') {
      if (m.phaseTime >= 0.42) {
        m.phase = 'idle';
        m.phaseTime = 0;
      }
      continue;
    }

    if (m.phase === 'burst') {
      if (m.phaseTime >= 0.46) list.splice(i, 1);
      continue;
    }

    if (m.phase === 'expire') {
      if (m.phaseTime >= 0.26) list.splice(i, 1);
      continue;
    }

    // Active lifetime decay for idle/magnet states
    m.life -= dt;
    if (m.life <= 0 && m.phase === 'idle') {
      m.phase = 'expire';
      m.phaseTime = 0;
      continue;
    }

    // Pick lowest-HP nearby target within magnet radius (player vs active ally)
    const pDist = Math.abs(p.x - m.x);
    const aDist = ally ? Math.abs(ally.x - m.x) : Infinity;

    if (m.phase === 'idle') {
      const pCanPull = pDist <= CLOVER_MOTE_TUNING.magnetRadius;
      const aCanPull = ally !== null && aDist <= CLOVER_MOTE_TUNING.magnetRadius;
      if (pCanPull || aCanPull) {
        const pPct = p.hp / Math.max(1, p.maxHp);
        const aPct = ally ? ally.hp / Math.max(1, ally.maxHp) : 2;
        m.targetIsAlly = aCanPull && (!pCanPull || aPct < pPct);
        m.phase = 'magnet';
        m.phaseTime = 0;
      }
      continue;
    }

    // Magnet pull tracking target dynamically
    const tx = m.targetIsAlly && ally ? ally.x : p.x;
    const tLane = m.targetIsAlly && ally ? ally.lane : p.lane;
    const dx = tx - m.x;
    m.facing = dx >= 0 ? 1 : -1;
    const step = CLOVER_MOTE_TUNING.magnetSpeed * dt;
    if (Math.abs(dx) <= step) m.x = tx;
    else m.x += Math.sign(dx) * step;
    m.lane += (tLane - m.lane) * Math.min(1, dt * 8);

    if (Math.abs(tx - m.x) <= CLOVER_MOTE_TUNING.pickupRadius) {
      m.x = tx;
      m.lane = tLane;
      m.phase = 'burst';
      m.phaseTime = 0;
      if (m.targetIsAlly && ally) {
        const heal = Math.max(5, Math.round(ally.maxHp * CLOVER_MOTE_TUNING.healPct));
        ally.hp = Math.min(ally.maxHp, ally.hp + heal);
        callbacks.burst(state, ally.x, groundY(ally.lane) - 48, '#4ade80', 12, 140);
        callbacks.floatText(state, ally.x, groundY(ally.lane) - 118, `+${heal} HP · Grace`, '#86efac');
      } else {
        const heal = Math.max(5, Math.round(p.maxHp * CLOVER_MOTE_TUNING.healPct));
        p.hp = Math.min(p.maxHp, p.hp + heal);
        p.astaWardTimer = Math.max(p.astaWardTimer ?? 0, CLOVER_MOTE_TUNING.speedBuffSec);
        callbacks.burst(state, p.x, groundY(p.lane) - 48, '#4ade80', 14, 150);
        callbacks.floatText(state, p.x, groundY(p.lane) - 122, `+${heal} HP · Grace`, '#86efac');
      }
    }
  }
}
