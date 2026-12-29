/** What the Momentum decay window actually costs: how often the aura dies, and
 *  how much of a fight he spends holding sparks. Run at several MOMENTUM_TIMEOUTs. */
import { CHARACTERS, HERO_SKILL_IDS } from '../src/game/config';
import { createGameState, startAttack, startSkill, startUltimate, updateGame } from '../src/game/simulation';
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
  const state = createGameState(char, 'survival', 'human' === 'human' ? 'normal' : 'normal');
  const input: InputState = { left: false, right: false, up: false, down: false };
  const skills = HERO_SKILL_IDS[char];
  let attackReadyAt = 0;
  let laneIntent = 0;
  let drops = 0;
  let wasHolding = false;
  let heldSeconds = 0;
  let fullSeconds = 0;
  let guardBlocks = 0;
  let lastMomentum = state.player.momentum;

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

    const momentum = state.player.momentum;
    if (lastMomentum > 0 && momentum === 0) drops += 1;
    if (lastMomentum > momentum && state.player.momentumTimer > 0) guardBlocks += lastMomentum - momentum;
    if (momentum > 0) heldSeconds += DT;
    if (momentum >= 6) fullSeconds += DT;
    wasHolding = momentum > 0;
    lastMomentum = momentum;
  }
  void wasHolding;
  return { drops, heldSeconds, fullSeconds, guardBlocks, seconds: state.elapsed };
}

const seeds = Array.from({ length: 9 }, (_, i) => i + 1);
const runs = seeds.map((seed) => runOnce(seed, 240));
const sum = (pick: (r: typeof runs[number]) => number) => runs.reduce((a, r) => a + pick(r), 0) / runs.length;
console.log(`${seeds.length} seeds · 240s · zeko · momentum economy`);
console.log(`aura drops/run        ${sum((r) => r.drops).toFixed(1)}`);
console.log(`seconds holding 1+    ${sum((r) => r.heldSeconds).toFixed(1)}  of 240`);
console.log(`seconds at 6/6        ${sum((r) => r.fullSeconds).toFixed(1)}`);
console.log(`stacks spent guarding ${sum((r) => r.guardBlocks).toFixed(1)}`);
