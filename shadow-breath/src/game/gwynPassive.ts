// gwynPassive.ts — Soul Extraction ("Awaken") Passive + Shadow Soldier State Machine

export type PassiveMode = 'pve' | 'pvp';

export type MinionPhase =
  | 'remnant_drop'    // F01 (110ms)
  | 'extract_trigger' // F02 (100ms)
  | 'materialize'     // F03 (120ms)
  | 'spawn_idle'      // F04 (150ms)
  | 'chase'           // F05-F08 (410ms loop)
  | 'attack'          // F09-F12 (430ms cycle)
  | 'death';          // F13-F16 (460ms one-shot)

export type ChargeSource = 'basic_3rd' | 's1_authority' | 's2_exchange';

export interface PassiveConfig {
  maxSoldiers: number;
  maxSoldiersInDomain: number;
  soldierHpRatio: number;       // % of Gwyn maxHP
  soldierAtkRatio: number;      // % of Gwyn ATK
  soldierDurationMs: number;
  remnantLifetimeMs: number;
  moveSpeed: number;            // units/sec
  attackRange: number;          // px
  hitstopMs: number;            // 0 in PvP to avoid combo interruption
  domainAtkBonus: number;
  domainSpeedBonus: number;
  domainLifestealToGwyn: number; // 0 in PvP
  deathAoeRatio: number;
  deathDropChance: number;
  ultHealRatio: number;         // 1.0 in PvE, 0.5 in PvP
  chargesPerSummon: number;
  chargeCooldownMs: Record<ChargeSource, number>;
}

export const PASSIVE_CONFIG: Record<PassiveMode, PassiveConfig> = {
  pve: {
    maxSoldiers: 3,
    maxSoldiersInDomain: 4,
    soldierHpRatio: 0.35,
    soldierAtkRatio: 0.24,
    soldierDurationMs: 12_000,
    remnantLifetimeMs: 5_000,
    moveSpeed: 340,
    attackRange: 120,
    hitstopMs: 30,
    domainAtkBonus: 0.22,
    domainSpeedBonus: 0.15,
    domainLifestealToGwyn: 0.07,
    deathAoeRatio: 0.35,
    deathDropChance: 0.10,
    ultHealRatio: 1.0,
    chargesPerSummon: 3,
    chargeCooldownMs: { basic_3rd: 800, s1_authority: 1500, s2_exchange: 1500 },
  },
  pvp: {
    maxSoldiers: 2,
    maxSoldiersInDomain: 3,
    soldierHpRatio: 0.32,
    soldierAtkRatio: 0.25,
    soldierDurationMs: 10_000,
    remnantLifetimeMs: 4_000,
    moveSpeed: 320,
    attackRange: 120,
    hitstopMs: 0,
    domainAtkBonus: 0.25,
    domainSpeedBonus: 0.15,
    domainLifestealToGwyn: 0,
    deathAoeRatio: 0.15,
    deathDropChance: 0,
    ultHealRatio: 0.50,
    chargesPerSummon: 3,
    chargeCooldownMs: { basic_3rd: 1200, s1_authority: 2500, s2_exchange: 2500 },
  },
};

export interface FrameRange {
  start: number; // 0-indexed (0..15)
  durationsMs: number[];
}

export const PASSIVE_FRAMES: Record<MinionPhase, FrameRange> = {
  remnant_drop:    { start: 0,  durationsMs: [110] },                 // F01
  extract_trigger: { start: 1,  durationsMs: [100] },                 // F02
  materialize:     { start: 2,  durationsMs: [120] },                 // F03
  spawn_idle:      { start: 3,  durationsMs: [150] },                 // F04
  chase:           { start: 4,  durationsMs: [100, 100, 100, 110] },  // F05-F08
  attack:          { start: 8,  durationsMs: [110, 90, 110, 120] },   // F09-F12
  death:           { start: 12, durationsMs: [100, 100, 120, 140] },  // F13-F16
};

export interface ShadowSoldier {
  id: number;
  x: number;
  y: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  atk: number;
  remainingMs: number;
  phase: MinionPhase;
  frameIndex: number; // local offset within PASSIVE_FRAMES[phase]
  frameTimerMs: number;
  hit1Dealt: boolean;
  hit2Dealt: boolean;
  dead: boolean;
}

export class SoulChargePassive {
  private readonly cfg: PassiveConfig;
  private nextId = 1;
  private charges = 0;
  private lastChargeAt: Record<ChargeSource, number> = {
    basic_3rd: -Infinity,
    s1_authority: -Infinity,
    s2_exchange: -Infinity,
  };

  public soldiers: ShadowSoldier[] = [];

  constructor(private readonly mode: PassiveMode) {
    this.cfg = PASSIVE_CONFIG[mode];
  }

  public getChargeCount(): number {
    return this.charges;
  }

  public getCap(inDomain: boolean): number {
    return inDomain ? this.cfg.maxSoldiersInDomain : this.cfg.maxSoldiers;
  }

  public onEnemyKill(
    x: number,
    y: number,
    gwynMaxHp: number,
    gwynAtk: number,
    inDomain: boolean,
  ): void {
    if (this.mode !== 'pve') return;
    this.trySpawnSoldier(x, y, gwynMaxHp, gwynAtk, inDomain);
  }

  public onHeroHit(
    source: ChargeSource,
    nowMs: number,
    targetX: number,
    targetY: number,
    gwynMaxHp: number,
    gwynAtk: number,
    inDomain: boolean,
  ): void {
    if (this.mode !== 'pvp') return;
    if (nowMs - this.lastChargeAt[source] < this.cfg.chargeCooldownMs[source]) return;

    this.lastChargeAt[source] = nowMs;
    this.charges += 1;

    if (this.charges >= this.cfg.chargesPerSummon) {
      this.charges = 0;
      this.trySpawnSoldier(targetX, targetY, gwynMaxHp, gwynAtk, inDomain);
    }
  }

  public onUltimateCast(): void {
    for (const s of this.soldiers) {
      if (s.phase === 'death') continue;
      s.hp = Math.min(s.maxHp, s.hp + s.maxHp * this.cfg.ultHealRatio);
      s.remainingMs = this.cfg.soldierDurationMs;
    }
  }

  public update(
    dtMs: number,
    target: { x: number; y: number; takeDamage: (dmg: number, hitstopMs: number) => void } | null,
    inDomain: boolean,
    healGwyn: (amount: number) => void,
  ): void {
    const speedMult = inDomain ? 1 + this.cfg.domainSpeedBonus : 1;
    const atkMult = inDomain ? 1 + this.cfg.domainAtkBonus : 1;

    for (const s of this.soldiers) {
      if (s.phase !== 'death') {
        s.remainingMs -= dtMs;
        if (s.hp <= 0 || s.remainingMs <= 0) {
          this.enterPhase(s, 'death');
        }
      }

      const range = PASSIVE_FRAMES[s.phase];
      s.frameTimerMs += dtMs;

      if (s.phase === 'chase' && target) {
        const dx = target.x - s.x;
        s.facing = dx >= 0 ? 1 : -1;
        if (Math.abs(dx) <= this.cfg.attackRange) {
          this.enterPhase(s, 'attack');
        } else {
          s.x += s.facing * this.cfg.moveSpeed * speedMult * (dtMs / 1000);
        }
      }

      while (s.frameTimerMs >= range.durationsMs[s.frameIndex]) {
        s.frameTimerMs -= range.durationsMs[s.frameIndex];
        s.frameIndex += 1;

        if (s.phase === 'attack' && target) {
          if (s.frameIndex === 1 && !s.hit1Dealt) {
            s.hit1Dealt = true;
            const dmg = s.atk * atkMult * 0.4;
            target.takeDamage(dmg, this.cfg.hitstopMs);
            if (inDomain && this.cfg.domainLifestealToGwyn > 0) {
              healGwyn(dmg * this.cfg.domainLifestealToGwyn);
            }
          } else if (s.frameIndex === 2 && !s.hit2Dealt) {
            s.hit2Dealt = true;
            const dmg = s.atk * atkMult * 0.6;
            target.takeDamage(dmg, this.cfg.hitstopMs);
            if (inDomain && this.cfg.domainLifestealToGwyn > 0) {
              healGwyn(dmg * this.cfg.domainLifestealToGwyn);
            }
          }
        }

        if (s.phase === 'death' && s.frameIndex === 2 && target && Math.abs(target.x - s.x) <= 130) {
          target.takeDamage(s.atk * this.cfg.deathAoeRatio, 0);
        }

        if (s.frameIndex >= range.durationsMs.length) {
          if (s.phase === 'remnant_drop') this.enterPhase(s, 'extract_trigger');
          else if (s.phase === 'extract_trigger') this.enterPhase(s, 'materialize');
          else if (s.phase === 'materialize') this.enterPhase(s, 'spawn_idle');
          else if (s.phase === 'spawn_idle') this.enterPhase(s, 'chase');
          else if (s.phase === 'chase') s.frameIndex = 0;
          else if (s.phase === 'attack') this.enterPhase(s, 'chase');
          else if (s.phase === 'death') {
            s.dead = true;
            break;
          }
        }
      }
    }

    this.soldiers = this.soldiers.filter((s) => !s.dead);
  }

  public getSheetCellIndex(s: ShadowSoldier): number {
    const range = PASSIVE_FRAMES[s.phase];
    return range.start + Math.min(s.frameIndex, range.durationsMs.length - 1);
  }

  private trySpawnSoldier(
    x: number,
    y: number,
    gwynMaxHp: number,
    gwynAtk: number,
    inDomain: boolean,
  ): void {
    const aliveCount = this.soldiers.filter((s) => s.phase !== 'death').length;
    if (aliveCount >= this.getCap(inDomain)) return;

    const maxHp = Math.round(gwynMaxHp * this.cfg.soldierHpRatio);
    this.soldiers.push({
      id: this.nextId++,
      x,
      y,
      facing: 1,
      hp: maxHp,
      maxHp,
      atk: gwynAtk * this.cfg.soldierAtkRatio,
      remainingMs: this.cfg.soldierDurationMs,
      phase: 'remnant_drop',
      frameIndex: 0,
      frameTimerMs: 0,
      hit1Dealt: false,
      hit2Dealt: false,
      dead: false,
    });
  }

  private enterPhase(s: ShadowSoldier, phase: MinionPhase): void {
    s.phase = phase;
    s.frameIndex = 0;
    s.frameTimerMs = 0;
    if (phase === 'attack') {
      s.hit1Dealt = false;
      s.hit2Dealt = false;
    }
  }
}
