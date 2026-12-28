// Headless balance harness. Not a test — a measuring device.
//
//   npx vite-node scripts/balance-sim.ts                # all heroes, default budget
//   npx vite-node scripts/balance-sim.ts zeko 180 9     # one hero, 180s, 9 seeds
//
// Every hero is driven by the SAME scripted policy against the same seeded
// spawns, so the differences are the kits, not the pilot. Numbers to watch:
//   dps     damage dealt per second while alive
//   kpm     kills per minute
//   ttk     seconds to kill the first wave-1 pack (setup cost)
//   survive seconds until death (or the budget)
//   hp%     HP remaining at the end
import { CHARACTERS, HERO_SKILL_IDS } from '../src/game/config';
import type { CharacterId, Difficulty } from '../src/game/types';
import type { InputState } from '../src/game/types';
import { createGameState, updateGame, startAttack, startSkill, startUltimate } from '../src/game/simulation';

const HEROES: CharacterId[] = ['yuki', 'ren', 'zeko', 'lumi', 'theo', 'vexa', 'hana'];

/** Deterministic Math.random so every run is reproducible per seed. */
function seedRandom(seed: number): void {
  let a = seed >>> 0;
  Math.random = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface RunResult {
  dps: number;
  kpm: number;
  survive: number;
  hpPct: number;
  kills: number;
  wave: number;
  /** HP lost per kill — the efficiency number. Low reach and low HP both show up here. */
  takenPerKill: number;
}

/** 'tight' = perfect spacing and instant cadence (what the code can do).
 *  'human' = what a thumb can do: ~120ms reaction cadence, spacing jitter, and
 *  lane changes that land late. The second one is the one that matches a phone. */
type Policy = 'tight' | 'human';

const DT = 1 / 60;

function runOnce(char: CharacterId, seconds: number, seed: number, policy: Policy, difficulty: Difficulty): RunResult {
  seedRandom(seed);
  const state = createGameState(char, 'survival', difficulty);
  const input: InputState = { left: false, right: false, up: false, down: false };
  const skills = HERO_SKILL_IDS[char];
  let damageDealt = 0;
  let lastEnemyHp = new Map<number, number>();
  let diedAt = 0;
  let damageTaken = 0;
  let prevHp = state.player.hp;
  /** Reaction gate: a thumb cannot spam at 60Hz. */
  let attackReadyAt = 0;
  let laneIntent = 0;
  const startingHp = state.player.maxHp;

  const steps = Math.floor(seconds / DT);
  for (let i = 0; i < steps; i += 1) {
    const player = state.player;
    if (state.over) { diedAt = state.elapsed; break; }

    // --- drive: close on the nearest live enemy, match its lane, swing nonstop
    let target: typeof state.enemies[number] | undefined;
    let best = Infinity;
    for (const enemy of state.enemies) {
      if (enemy.dead) continue;
      const d = Math.abs(enemy.x - player.x);
      if (d < best) { best = d; target = enemy; }
    }
    input.left = false;
    input.right = false;
    input.up = false;
    input.down = false;
    const jitter = policy === 'human' ? 0.75 + Math.random() * 0.5 : 1;
    if (target) {
      const dx = target.x - player.x;
      const reach = CHARACTERS[char].range * 0.6 * jitter;
      if (dx > reach) input.right = true;
      else if (dx < -reach) input.left = true;
      // A thumb re-decides lanes on a delay, not every frame.
      if (policy === 'tight') laneIntent = target.lane;
      else if (Math.random() < 0.02) laneIntent = target.lane + (Math.random() < 0.15 ? 1 : 0);
      if (laneIntent > player.lane) input.down = true;
      else if (laneIntent < player.lane) input.up = true;
    }
    if (policy === 'tight' || state.elapsed >= attackReadyAt) {
      startAttack(state, 'light');
      if (policy === 'human') attackReadyAt = state.elapsed + 0.12 + Math.random() * 0.08;
    }
    for (const skill of skills) startSkill(state, skill);
    startUltimate(state);

    // --- measure damage dealt by summing HP removed from enemies
    for (const enemy of state.enemies) {
      const prev = lastEnemyHp.get(enemy.id) ?? enemy.maxHp;
      if (enemy.hp < prev) damageDealt += prev - enemy.hp;
      lastEnemyHp.set(enemy.id, enemy.hp);
    }

    updateGame(state, DT, input);
    if (state.player.hp < prevHp) damageTaken += prevHp - state.player.hp;
    prevHp = state.player.hp;
  }

  const alive = diedAt ? diedAt : state.elapsed;
  return {
    dps: damageDealt / Math.max(1, alive),
    kpm: (state.kills / Math.max(1, alive)) * 60,
    survive: alive,
    hpPct: Math.max(0, state.player.hp) / startingHp,
    kills: state.kills,
    wave: state.wave,
    takenPerKill: damageTaken / Math.max(1, state.kills),
  };
}

function mean(values: number[]): number {
  return values.reduce((a, b) => a + b, 0) / Math.max(1, values.length);
}

function main(): void {
  const only = process.argv[2] as CharacterId | undefined;
  const seconds = Number(process.argv[3] ?? 120);
  const seeds = Number(process.argv[4] ?? 7);
  const policy = (process.argv[5] as Policy | undefined) ?? 'tight';
  // Optional 6th arg: easy | normal | hard. The harness has always run normal;
  // easy-mode checks are what players actually report back.
  const difficulty = (process.argv[6] as Difficulty | undefined) ?? 'normal';
  const heroes = only ? [only] : HEROES;

  console.log(`survival/${difficulty} · ${seconds}s budget · ${seeds} seeds · policy=${policy} · dt=${DT.toFixed(4)}\n`);
  console.log('hero    dps    kpm   survive  hp%   kills  wave  taken/kill');
  const rows: { hero: string; dps: number }[] = [];
  for (const hero of heroes) {
    const runs: RunResult[] = [];
    for (let s = 1; s <= seeds; s += 1) runs.push(runOnce(hero, seconds, s * 1013 + hero.length, policy, difficulty));
    const dps = mean(runs.map((r) => r.dps));
    rows.push({ hero, dps });
    console.log(
      `${hero.padEnd(6)} ${dps.toFixed(1).padStart(5)} ${mean(runs.map((r) => r.kpm)).toFixed(1).padStart(6)}`
      + ` ${mean(runs.map((r) => r.survive)).toFixed(1).padStart(8)}`
      + ` ${(mean(runs.map((r) => r.hpPct)) * 100).toFixed(0).padStart(5)}`
      + ` ${mean(runs.map((r) => r.kills)).toFixed(0).padStart(6)}`
      + ` ${mean(runs.map((r) => r.wave)).toFixed(1).padStart(5)}`
      + ` ${mean(runs.map((r) => r.takenPerKill)).toFixed(1).padStart(11)}`,
    );
  }
  const ordered = [...rows].sort((a, b) => b.dps - a.dps);
  console.log(`\nrank: ${ordered.map((r) => r.hero).join(' > ')}`);
}

main();
