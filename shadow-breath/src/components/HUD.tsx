import {
  BASIC_ATTACK_NAMES,
  CELESTIAL_SOUL_WEAVER,
  CHARACTERS,
  GLACIAL_NOVA,
  GOLEM_AWAKENING,
  PHANTOM_ECLIPSE,
  THOUSAND_PETAL_ECLIPSE,
  SCARLET_STARFALL,
  HERO_SKILL_IDS,
  SKILL_DEFINITIONS,
  SOLAR_INFERNO,
  TEMPEST_FANG_OVERDRIVE,
} from '../game/config';
import type { CharacterId, HudSnapshot } from '../game/types';

interface HUDProps {
  snapshot: HudSnapshot;
}

function ultimateFor(char: CharacterId) {
  if (char === 'yuki') return GLACIAL_NOVA;
  if (char === 'ren') return SOLAR_INFERNO;
  if (char === 'lumi') return CELESTIAL_SOUL_WEAVER;
  if (char === 'theo') return GOLEM_AWAKENING;
  if (char === 'vexa') return PHANTOM_ECLIPSE;
  if (char === 'hana') return THOUSAND_PETAL_ECLIPSE;
  if (char === 'jorux') return SCARLET_STARFALL;
  return TEMPEST_FANG_OVERDRIVE;
}

export function HUD({ snapshot }: HUDProps) {
  const character = CHARACTERS[snapshot.char];
  const ultimate = ultimateFor(snapshot.char);
  const ultimateName = ultimate.name.replace(' (Shadow Burst)', '');
  const hpPercent = Math.max(0, Math.min(100, (snapshot.hp / snapshot.maxHp) * 100));
  const objectivePercent = Math.max(0, Math.min(100, (snapshot.kills / snapshot.goal) * 100));
  const xpPercent = Math.max(0, Math.min(100, (snapshot.xp / snapshot.nextXp) * 100));
  const ultimateReady = snapshot.energy >= 100;
  const energyLabel = snapshot.char === 'yuki' ? 'Shadow Art' : snapshot.char === 'ren' ? 'Energy · Ignite' : snapshot.char === 'lumi' ? 'Energy · Threads' : snapshot.char === 'theo' ? 'Energy · Spirit Echo' : snapshot.char === 'vexa' ? 'Energy · Hex' : snapshot.char === 'hana' ? 'Energy · Sakura' : snapshot.char === 'jorux' ? 'Energy · Astral' : 'Energy · Static';
  const ultimateEffect = snapshot.char === 'yuki' ? 'glacialNova' : snapshot.char === 'ren' ? 'solarInferno' : snapshot.char === 'lumi' ? 'celestialSoulWeaver' : snapshot.char === 'theo' ? 'golemAwakening' : snapshot.char === 'vexa' ? 'phantomEclipse' : snapshot.char === 'hana' ? 'thousandPetalEclipse' : snapshot.char === 'jorux' ? 'scarletStarfall' : 'tempestFangOverdrive';
  const basicHint = snapshot.char === 'yuki'
    ? 'Combo · builds Shadow Art'
    : snapshot.char === 'ren'
      ? 'Refresh Ignite · +6 energy on burning targets'
      : snapshot.char === 'lumi'
        ? 'Threads 1-4 · +4 energy per hit'
        : snapshot.char === 'theo'
          ? 'Every 3rd hit · Spirit Echo'
          : snapshot.char === 'vexa'
            ? 'Piercing Hex Bolts · apply Hex'
            : snapshot.char === 'hana'
              ? 'Ranged Petal Bolts · Heavy clears projectiles'
              : snapshot.char === 'jorux'
                ? 'Ruby bolts · 3rd Snap · Heavy 3-sigil fan'
                : `Momentum ${snapshot.momentum}/6 · Static → Overload`;

  return (
    <div className="hud">
      <div className="hud-card">
        <div className="hud-label"><span>{character.name} · {character.className}</span><span>{Math.max(0, Math.ceil(snapshot.hp))} / {snapshot.maxHp}</span></div>
        <div className="hud-value">Level {snapshot.level}</div>
        <div className="bar hp-bar"><i style={{ width: `${hpPercent}%` }} /></div>
      </div>
      <div className="hud-card">
        <div className="hud-label" title={snapshot.char === 'ren' ? 'Ignite stacks detonate with Dragon’s Breath' : snapshot.char === 'zeko' ? 'Static detonates with Tempest Fang Overdrive' : snapshot.char === 'lumi' ? 'Spirit Threads slow · Lattice and Weaver detonate them' : snapshot.char === 'theo' ? 'Pebble marks demons · your next hit bites +12%' : snapshot.char === 'vexa' ? 'Hexed demons take +15% damage · Eclipse detonates every Hex' : snapshot.char === 'hana' ? 'Sakura spells pull waves, clear projectiles & heal the Lantern' : snapshot.char === 'jorux' ? 'Dragon Ki stacks (max 5) — at full stacks, Azure Overdrive grants a barrier and empowers his next skill' : undefined}><span>{energyLabel}</span><span>{Math.floor(snapshot.energy)}%</span></div>
        <div className="hud-value hud-ultimate-name" title={snapshot.ultimateName}>{snapshot.ultimateName}</div>
        <div className="bar energy-bar"><i style={{ width: `${snapshot.energy}%` }} /></div>
      </div>
      <div className="hud-card">
        <div className="hud-label"><span>Objective</span><span>{Math.min(snapshot.kills, snapshot.goal)} / {snapshot.goal}</span></div>
        <div className="hud-value">{snapshot.kills} kills</div>
        <div className="bar xp-bar"><i style={{ width: `${objectivePercent}%` }} /></div>
      </div>
      <div className="hud-card">
        <div className="hud-label"><span>Score</span><span>XP</span></div>
        <div className="hud-value">{snapshot.score.toLocaleString()}</div>
        <div className="bar xp-bar"><i style={{ width: `${xpPercent}%` }} /></div>
        <div className="hud-value hud-xp">{snapshot.xp} / {snapshot.nextXp} XP</div>
      </div>
      <div className={`skill-bar${snapshot.char === 'ren' ? ' ren-skill-bar' : snapshot.char === 'zeko' ? ' zeko-skill-bar' : snapshot.char === 'lumi' ? ' lumi-skill-bar' : ''}`} aria-label={`${character.name} skill controls`}>
        <div className="skill-item skill-ready">
          <b>J</b><span>{BASIC_ATTACK_NAMES[snapshot.char]}</span><small>{basicHint}</small>
        </div>
        {HERO_SKILL_IDS[snapshot.char].map((id) => {
          const definition = SKILL_DEFINITIONS[id];
          const cooldown = snapshot.skillCooldowns[id];
          return (
            <div className={`skill-item${cooldown > 0 ? ' skill-cooling' : ' skill-ready'}`} key={id} data-skill={id}>
              <b>{definition.key}</b><span>{definition.name}</span><small>{cooldown > 0 ? `${cooldown.toFixed(1)}s cooldown` : 'Ready'}</small>
            </div>
          );
        })}
        <div className={`skill-item${ultimateReady ? ' skill-ready' : ' skill-cooling'}`} data-skill={ultimateEffect}>
          <b>{ultimate.key}</b><span>{ultimateName}</span><small>{ultimateReady
            ? snapshot.char === 'zeko' ? 'Shadow Burst ready · detonate Static' : snapshot.char === 'lumi' ? 'Shadow Burst ready · bloom all Threads' : 'Shadow Burst ready'
            : `${Math.floor(snapshot.energy)}% ${snapshot.char === 'yuki' ? 'Shadow Art' : 'Energy'} required`}</small>
        </div>
      </div>
    </div>
  );
}
