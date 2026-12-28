/** Measures what the Static window actually buys, so "is 12s too much" is a
 *  number instead of a feeling. Run with STATIC_DURATION at 9 and at 12. */
import { CHARACTERS, HERO_SKILL_IDS, RANGED_MINION_SPECS } from '../src/game/config';
import { STATIC_DURATION, STATIC_CAP, createGameState, startAttack, startSkill, startUltimate, updateGame } from '../src/game/simulation';
import type { CharacterId, InputState } from '../src/game/types';

function seedRandom(seed: number): void {
  let a = seed;
  Math.random = () => {
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DT = 1 / 60;
const char: CharacterId = 'zeko';

function runOnce(seed: number, seconds: number) {
  seedRandom(seed);
  const state = createGameState(char, 'survival', 'normal');
  const input: InputState = { left: false, right: false, up: false, down: false };
  const skills = HERO_SKILL_IDS[char];
  let attackReadyAt = 0;
  let laneIntent = 0;

  let apps = 0;
  let lapses = 0;
  let mature = 0;        // seconds some enemy sits at the cap, ready for a heavy
  let matureRanged = 0;  // of which: a shooter that is still out of reach
  let lapsesRanged = 0;
  let lapsedStacks = 0;  // stacks thrown away when a mark lapsed
  let killsAtCap = 0;    // enemies that died holding the cap (spent, never cashed)
  const prev = new Map<number, { stacks: number; timer: number }>();

  const steps = Math.floor(seconds / DT);
  for (let i = 0; i < steps; i += 1) {
    const player = state.player;
    if (state.over) break;
    let target: typeof state.enemies[number] | undefined;
    let best = Infinity;
    for (const enemy of state.enemies) {
      if (enemy.dead) continue;
      const d = Math.abs(enemy.x - player.x);
      if (d < best) { best = d; target = enemy; }
    }
    input.left = false; input.right = false; input.up = false; input.down = false;
    const jitter = 0.75 + Math.random() * 0.5;
    if (target) {
      const dx = target.x - player.x;
      const reach = CHARACTERS[char].range * 0.6 * jitter;
      if (dx > reach) input.right = true;
      else if (dx < -reach) input.left = true;
      if (Math.random() < 0.02) laneIntent = target.lane + (Math.random() < 0.15 ? 1 : 0);
      if (laneIntent > player.lane) input.down = true;
      else if (laneIntent < player.lane) input.up = true;
    }
    if (state.elapsed >= attackReadyAt) {
      startAttack(state, 'light');
      attackReadyAt = state.elapsed + 0.12 + Math.random() * 0.08;
    }
    for (const skill of skills) startSkill(state, skill);
    startUltimate(state);

    updateGame(state, DT, input);

    for (const enemy of state.enemies) {
      const stacks = enemy.staticStacks ?? 0;
      const timer = enemy.staticTimer ?? 0;
      const was = prev.get(enemy.id);
      const shooter = Boolean(enemy.minionId && RANGED_MINION_SPECS[enemy.minionId]);
      if (was) {
        if (was.stacks === 0 && stacks > 0) apps += 1;
        if (was.stacks > 0 && timer === 0 && was.timer > 0) {
          lapses += 1; lapsedStacks += was.stacks;
          if (shooter) lapsesRanged += 1;
        }
        if (enemy.dead && was.stacks >= STATIC_CAP) killsAtCap += 1;
      }
      if (stacks >= STATIC_CAP) {
        mature += DT;
        if (shooter && Math.abs(enemy.x - state.player.x) > CHARACTERS[char].range) matureRanged += DT;
      }
      prev.set(enemy.id, { stacks, timer });
    }
  }
  return { apps, lapses, mature, lapsesRanged, matureRanged, lapsedStacks, killsAtCap, seconds: state.elapsed };
}

const seeds = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const runs = seeds.map((seed) => runOnce(seed, 240));
const sum = (pick: (r: typeof runs[number]) => number) => runs.reduce((a, r) => a + pick(r), 0) / runs.length;
console.log(`STATIC_DURATION=${STATIC_DURATION} · zeko · 240s · ${seeds.length} seeds · policy=human`);
console.log(`marks applied/run   ${sum((r) => r.apps).toFixed(1)}`);
console.log(`marks lapsed/run    ${sum((r) => r.lapses).toFixed(1)}  (${(sum((r) => r.lapses) / Math.max(1, sum((r) => r.apps)) * 100).toFixed(1)}% of them)`);
console.log(`stacks thrown away  ${sum((r) => r.lapsedStacks).toFixed(1)}`);
console.log(`seconds at cap      ${sum((r) => r.mature).toFixed(1)}  (spendable window)`);
console.log(`  vs shooters out of reach ${sum((r) => r.matureRanged).toFixed(1)}`);
console.log(`lapses on shooters  ${sum((r) => r.lapsesRanged).toFixed(1)}`);
console.log(`died holding cap    ${sum((r) => r.killsAtCap).toFixed(1)}`);
