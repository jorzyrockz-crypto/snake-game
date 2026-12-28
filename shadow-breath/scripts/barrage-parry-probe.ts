/** How many ranged shots does the Crackling Barrage parry actually eat?
 *  Counts shots that vanish far from Zeko (the spark guard only fires in contact
 *  range, so anything dying out there was the arcs). */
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
  const state = createGameState(char, 'survival', 'normal');
  const input: InputState = { left: false, right: false, up: false, down: false };
  const skills = HERO_SKILL_IDS[char];
  let attackReadyAt = 0;
  let laneIntent = 0;
  let parried = 0;
  let shotsSeen = 0;
  let casts = 0;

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
    const before = new Map<number, number>();
    for (const shot of state.enemyProjectiles ?? []) before.set(shot.id, shot.x);
    const arcsNow = state.effects.filter((effect) => effect.kind === 'cracklingBarrage' && !effect.hostile);
    for (const skill of skills) if (startSkill(state, skill) && skill === 'cracklingBarrage') casts += 1;
    startUltimate(state);

    updateGame(state, DT, input);

    const after = new Set((state.enemyProjectiles ?? []).map((shot) => shot.id));
    for (const [id, x] of before) {
      if (after.has(id)) continue;
      shotsSeen += 1;
      // Only count it as a parry when an arc was actually in position to eat it.
      const inArc = arcsNow.some((arc) => Math.abs(arc.x - x) <= 72);
      if (inArc) parried += 1;
    }
  }
  void casts; void parried;
  return { shotsSeen, seconds: state.elapsed, exact: state.stats.barrageParries };
}

const seeds = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const runs = seeds.map((seed) => runOnce(seed, 240));
const sum = (pick: (r: typeof runs[number]) => number) => runs.reduce((a, r) => a + pick(r), 0) / runs.length;
console.log(`zeko barrage parry · 240s · ${seeds.length} seeds · policy=human`);
console.log(`shots leaving the air  ${sum((r) => r.shotsSeen).toFixed(1)}`);
console.log(`  ...parried by arcs   ${sum((r) => r.exact).toFixed(1)}  (exact, from stats)`);
console.log(`  ...otherwise gone    ${(sum((r) => r.shotsSeen) - sum((r) => r.exact)).toFixed(1)}  (expiry, walls, spark guard)`);
