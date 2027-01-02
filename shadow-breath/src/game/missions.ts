import { CHARACTERS, STORY_CHAPTERS, stageContentFor } from './config';
import { clearedCountFor, isAbyssPlayable, threeStarCountFor, twoStarCountFor, type ChapterStarsMap, type DifficultyId } from './difficulty';
import { getEpisodeStageDef, getEpisodeStars, type EpisodePart } from './episodes';
import type { BossId, CharacterId, GameMode, RunStats, SaveData } from './types';

export type MissionTab = 'daily' | 'story' | 'heroes' | 'feats';

export interface MissionReward {
  essence: number;
  medal?: string; // e.g. 'ui/medal-shrine-1.webp'
  crest?: string; // e.g. 'ui/crest-abyss.webp'
  title?: string;
}

export interface MissionDef {
  id: string;
  tab: MissionTab;
  title: string;
  description: string;
  target: number;
  reward: MissionReward;
  icon?: string;
  heroId?: CharacterId;
  /** Optional difficulty tier for Story & Mode missions (`easy` | `normal` | `hell`). */
  difficulty?: DifficultyId;
  /** Optional chapter (1..6) for Story level missions. */
  chapter?: number;
  /** Optional episode part (1 | 2 | 3) for Story level missions. */
  episodePart?: EpisodePart;
  /** Optional prerequisite label shown when locked. */
  hint?: string;
}

export interface MissionSnapshot {
  def: MissionDef;
  progress: number;
  complete: boolean;
  claimed: boolean;
}

export interface DailyMissionsState {
  date: string; // local YYYY-MM-DD
  rerollCount: number;
  progress: Record<string, number>;
  claimedIds: string[];
}

export interface LifetimeMissionStats {
  demonsSlain: number;
  bossesSlain: number;
  runsCompleted: number;
  noHitClears: number;
  maxComboEver: number;
  parriesTotal: number;
  speedClears: number;
  ultimatesCast: number;
  bossKillsById: Partial<Record<BossId, number>>;
  heroClears: Partial<Record<CharacterId, number>>;
  heroBossKills: Partial<Record<CharacterId, number>>;
  heroHardClears: Partial<Record<CharacterId, number>>;
}

export interface MissionsState {
  essence: number;
  claimedIds: string[];
  unlockedMedals: string[];
  unlockedTitles: string[];
  daily: DailyMissionsState;
  lifetime: LifetimeMissionStats;
}

export interface MissionRunEvent {
  mode: GameMode;
  difficulty: DifficultyId;
  char: CharacterId;
  chapter: number;
  episodePart?: EpisodePart;
  victory: boolean;
  stats: RunStats;
  /** Total waves survived / reached (used for Survival/Lantern). */
  stageReached?: number;
  /** Optional date override for deterministic tests. */
  dateKey?: string;
}

const ALL_HERO_IDS: readonly CharacterId[] = ['yuki', 'ren', 'zeko', 'lumi', 'theo', 'vexa', 'hana', 'jorux', 'asta', 'gwyn'];

const HERO_TITLES: Readonly<Record<CharacterId, string>> = {
  yuki: 'Frost Sentinel',
  ren: 'Ember Blade',
  zeko: 'Tempest Fang',
  lumi: 'Spirit Weaver',
  theo: 'Stone Bulwark',
  vexa: 'Mirror Witch',
  hana: 'Sakura Sage',
  jorux: 'Astral Sovereign',
  asta: 'Verdant Mender',
  gwyn: 'Pale Monarch',
};

export function todayDateKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function emptyLifetimeStats(): LifetimeMissionStats {
  return {
    demonsSlain: 0,
    bossesSlain: 0,
    runsCompleted: 0,
    noHitClears: 0,
    maxComboEver: 0,
    parriesTotal: 0,
    speedClears: 0,
    ultimatesCast: 0,
    bossKillsById: {},
    heroClears: {},
    heroBossKills: {},
    heroHardClears: {},
  };
}

export function emptyMissionsState(dateKey = todayDateKey()): MissionsState {
  return {
    essence: 0,
    claimedIds: [],
    unlockedMedals: [],
    unlockedTitles: [],
    daily: {
      date: dateKey,
      rerollCount: 0,
      progress: {},
      claimedIds: [],
    },
    lifetime: emptyLifetimeStats(),
  };
}

function nonNegInt(v: unknown): number {
  return typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
}

function sanitizeNumberRecord(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object') return {};
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const n = nonNegInt(v);
    if (n > 0) out[k] = n;
  }
  return out;
}

function sanitizeStringArray(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item === 'string' && item && !seen.has(item)) {
      seen.add(item);
      out.push(item);
    }
  }
  return out;
}

export function sanitizeMissionsState(raw: unknown, fallbackDate = todayDateKey()): MissionsState {
  if (!raw || typeof raw !== 'object') return emptyMissionsState(fallbackDate);
  const src = raw as Partial<MissionsState>;
  const dailySrc = (src.daily && typeof src.daily === 'object' ? src.daily : {}) as Partial<DailyMissionsState>;
  const lifeSrc = (src.lifetime && typeof src.lifetime === 'object' ? src.lifetime : {}) as Partial<LifetimeMissionStats>;

  const date = typeof dailySrc.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dailySrc.date)
    ? dailySrc.date
    : fallbackDate;
  const sameDay = date === fallbackDate;

  return {
    essence: nonNegInt(src.essence),
    claimedIds: sanitizeStringArray(src.claimedIds),
    unlockedMedals: sanitizeStringArray(src.unlockedMedals),
    unlockedTitles: sanitizeStringArray(src.unlockedTitles),
    daily: {
      date: fallbackDate,
      rerollCount: sameDay ? Math.min(1, nonNegInt(dailySrc.rerollCount)) : 0,
      progress: sameDay ? sanitizeNumberRecord(dailySrc.progress) : {},
      claimedIds: sameDay ? sanitizeStringArray(dailySrc.claimedIds) : [],
    },
    lifetime: {
      demonsSlain: nonNegInt(lifeSrc.demonsSlain),
      bossesSlain: nonNegInt(lifeSrc.bossesSlain),
      runsCompleted: nonNegInt(lifeSrc.runsCompleted),
      noHitClears: nonNegInt(lifeSrc.noHitClears),
      maxComboEver: nonNegInt(lifeSrc.maxComboEver),
      parriesTotal: nonNegInt(lifeSrc.parriesTotal),
      speedClears: nonNegInt(lifeSrc.speedClears),
      ultimatesCast: nonNegInt(lifeSrc.ultimatesCast),
      bossKillsById: sanitizeNumberRecord(lifeSrc.bossKillsById) as Partial<Record<BossId, number>>,
      heroClears: sanitizeNumberRecord(lifeSrc.heroClears) as Partial<Record<CharacterId, number>>,
      heroBossKills: sanitizeNumberRecord(lifeSrc.heroBossKills) as Partial<Record<CharacterId, number>>,
      heroHardClears: sanitizeNumberRecord(lifeSrc.heroHardClears) as Partial<Record<CharacterId, number>>,
    },
  };
}

/** Mulberry32 deterministic PRNG for offline rotating Daily Hunts. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashDateSeed(dateKey: string, rerollCount: number): number {
  const num = Number(dateKey.replace(/-/g, '')) || 20260101;
  return num * 100 + rerollCount * 31;
}

interface DailyTemplate extends MissionDef {
  requiresAbyss?: boolean;
}

const DAILY_TEMPLATES: readonly DailyTemplate[] = [
  { id: 'd-slay-25', tab: 'daily', title: 'Demon Patrol', description: 'Slay 25 demons in any mode.', target: 25, reward: { essence: 180 } },
  { id: 'd-slay-50', tab: 'daily', title: 'Purge the Line', description: 'Slay 50 demons in any mode.', target: 50, reward: { essence: 300 } },
  { id: 'd-boss-1', tab: 'daily', title: 'Lord Bounty', description: 'Defeat 1 chapter lord or boss.', target: 1, reward: { essence: 260 } },
  { id: 'd-combo-25', tab: 'daily', title: 'Unbroken Rhythm', description: 'Reach a 25-hit combo in a run.', target: 25, reward: { essence: 220 } },
  { id: 'd-ult-2', tab: 'daily', title: 'Shadow Art Unleashed', description: 'Cast 2 Ultimates in any mode.', target: 2, reward: { essence: 200 } },
  { id: 'd-story-1', tab: 'daily', title: 'Campaign Sortie', description: 'Clear 1 Story episode or stage.', target: 1, reward: { essence: 200 } },
  { id: 'd-survival-1', tab: 'daily', title: 'Hold the Night', description: 'Finish a Survival run (any wave).', target: 1, reward: { essence: 240 } },
  { id: 'd-lantern-1', tab: 'daily', title: 'Lantern Watch', description: 'Defend the Spirit Lantern once.', target: 1, reward: { essence: 240 } },
  { id: 'd-abyss-1', tab: 'daily', title: 'Abyssal Trial', description: 'Complete 1 Abyss run.', target: 1, reward: { essence: 420 }, requiresAbyss: true },
];

export function getDailyMissions(
  chapterStars: ChapterStarsMap,
  dateKey: string,
  rerollCount: number,
): MissionDef[] {
  const abyssOpen = isAbyssPlayable(chapterStars, 'easy') || isAbyssPlayable(chapterStars, 'normal') || isAbyssPlayable(chapterStars, 'hell');
  const pool = DAILY_TEMPLATES.filter((t) => !t.requiresAbyss || abyssOpen);
  const rand = mulberry32(hashDateSeed(dateKey, rerollCount));
  const copy = [...pool];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, 3);
}

export function buildStoryMissions(): MissionDef[] {
  const list: MissionDef[] = [];
  const tierMeta: ReadonlyArray<{
    diff: DifficultyId;
    label: string;
    baseEssence: number;
    stepEssence: number;
    sweepEssence: number;
    sweepTitle: string;
    twoStarEssence: number;
    twoStarCrest?: string;
    threeStarEssence: number;
    threeStarTitle: string;
  }> = [
    {
      diff: 'easy',
      label: 'Easy',
      baseEssence: 300,
      stepEssence: 60,
      sweepEssence: 650,
      sweepTitle: 'Pathfinder',
      twoStarEssence: 550,
      threeStarEssence: 800,
      threeStarTitle: 'Dawn Warden',
    },
    {
      diff: 'normal',
      label: 'Normal',
      baseEssence: 480,
      stepEssence: 95,
      sweepEssence: 1000,
      sweepTitle: 'Night Hunter',
      twoStarEssence: 850,
      twoStarCrest: 'ui/crest-normal.webp',
      threeStarEssence: 1300,
      threeStarTitle: 'Moonblade',
    },
    {
      diff: 'hell',
      label: 'Hell',
      baseEssence: 750,
      stepEssence: 140,
      sweepEssence: 1800,
      sweepTitle: 'Calamity Bane',
      twoStarEssence: 1400,
      twoStarCrest: 'ui/crest-hell.webp',
      threeStarEssence: 2400,
      threeStarTitle: 'Immortal Sovereign',
    },
  ];

  for (const tier of tierMeta) {
    for (let ch = 1; ch <= STORY_CHAPTERS; ch += 1) {
      const name = stageContentFor(ch).name;
      const medal = `ui/medal-shrine-${ch}.webp`;
      const finaleEssence = tier.baseEssence + ch * tier.stepEssence;
      for (const part of [1, 2, 3] as const) {
        const stage = getEpisodeStageDef(ch, part);
        const essence = part === 1
          ? Math.round(finaleEssence * 0.35)
          : part === 2
            ? Math.round(finaleEssence * 0.45)
            : finaleEssence;
        list.push({
          id: `story-${tier.diff}-ep-${ch}-${part}`,
          tab: 'story',
          difficulty: tier.diff,
          chapter: ch,
          episodePart: part,
          title: `${stage.label} ${stage.title} (${tier.label})`,
          description: part === 3
            ? `Clear ${name} Boss Finale (${stage.label}) on ${tier.label}.`
            : `Clear ${name} Episode ${stage.label} on ${tier.label}.`,
          target: 1,
          icon: medal,
          reward: {
            essence,
            ...(part === 3 && tier.diff === 'easy' ? { medal } : {}),
          },
        });
      }
    }
    list.push(
      {
        id: `story-${tier.diff}-episodes-all`,
        tab: 'story',
        difficulty: tier.diff,
        title: `${tier.label}: Full Campaign Sweep`,
        description: `Clear all 18 Episode stages (X-1/X-2/X-3) on ${tier.label}.`,
        target: STORY_CHAPTERS * 3,
        reward: { essence: tier.sweepEssence, title: tier.sweepTitle },
      },
      {
        id: `story-${tier.diff}-stars-12`,
        tab: 'story',
        difficulty: tier.diff,
        title: `${tier.label}: Abyss Gate Seal`,
        description: `Earn ★★ on all 6 Chapters in ${tier.label}.`,
        target: STORY_CHAPTERS,
        ...(tier.twoStarCrest ? { icon: tier.twoStarCrest } : {}),
        reward: {
          essence: tier.twoStarEssence,
          ...(tier.twoStarCrest ? { crest: tier.twoStarCrest } : {}),
        },
      },
      {
        id: `story-${tier.diff}-all-3star`,
        tab: 'story',
        difficulty: tier.diff,
        title: `${tier.label}: Flawless Mastery`,
        description: `Earn ★★★ on all 6 Chapters in ${tier.label}.`,
        target: STORY_CHAPTERS,
        reward: { essence: tier.threeStarEssence, title: tier.threeStarTitle },
      },
    );
  }

  // Cross-difficulty mode bounties
  list.push(
    {
      id: 'story-clear-abyss',
      tab: 'story',
      title: 'Sovereign of the Abyss',
      description: 'Clear the 7-boss Abyss gauntlet.',
      target: 1,
      icon: 'ui/medal-shrine-7.webp',
      reward: { essence: 1200, medal: 'ui/medal-shrine-7.webp', crest: 'ui/crest-abyss.webp', title: 'Abyss Walker' },
    },
    { id: 'mode-survival-3', tab: 'story', title: 'First Night Survived', description: 'Reach Wave 3 in Survival.', target: 3, reward: { essence: 250 } },
    { id: 'mode-survival-5', tab: 'story', title: 'Endless Resolve', description: 'Reach Wave 5 in Survival.', target: 5, reward: { essence: 400, title: 'Wavebreaker' } },
    { id: 'mode-survival-7', tab: 'story', title: 'Dawnless Vigil', description: 'Reach Wave 7 in Survival.', target: 7, reward: { essence: 700, title: 'Night Eternal' } },
    {
      id: 'mode-bossrush-clear',
      tab: 'story',
      title: 'Gauntlet Champion',
      description: 'Complete a full Boss Rush run.',
      target: 1,
      icon: 'ui/medal-shrine-8.webp',
      reward: { essence: 800, medal: 'ui/medal-shrine-8.webp', title: 'Lordslayer' },
    },
    { id: 'mode-lantern-3', tab: 'story', title: 'Keeper of the Flame', description: 'Reach Wave 3 in Lantern Defense.', target: 3, icon: 'ui/spirit-lantern.webp', reward: { essence: 360, title: 'Lantern Keeper' } },
    { id: 'mode-lantern-5', tab: 'story', title: 'Sacred Bastion', description: 'Reach Wave 5 in Lantern Defense.', target: 5, icon: 'ui/spirit-lantern.webp', reward: { essence: 620 } },
  );
  return list;
}

export function buildHeroMissions(): MissionDef[] {
  const list: MissionDef[] = [];
  for (const id of ALL_HERO_IDS) {
    const hero = CHARACTERS[id];
    list.push(
      {
        id: `hero-${id}-1`,
        tab: 'heroes',
        heroId: id,
        title: `${hero.name}: First Blood`,
        description: `Clear any stage or run with ${hero.name}.`,
        target: 1,
        reward: { essence: 180 },
      },
      {
        id: `hero-${id}-2`,
        tab: 'heroes',
        heroId: id,
        title: `${hero.name}: Lord Breaker`,
        description: `Defeat 3 bosses while playing ${hero.name}.`,
        target: 3,
        reward: { essence: 320 },
      },
      {
        id: `hero-${id}-3`,
        tab: 'heroes',
        heroId: id,
        title: `${hero.name}: Mastery`,
        description: `Achieve 1 victory on Normal+ (or Boss Rush) with ${hero.name}.`,
        target: 1,
        reward: { essence: 520, title: HERO_TITLES[id] },
      },
    );
  }
  return list;
}

export function buildFeatMissions(): MissionDef[] {
  return [
    { id: 'feat-no-hit', tab: 'feats', title: 'Untouchable', description: 'Clear a stage or run taking 0 damage.', target: 1, reward: { essence: 500, title: 'Ghost Step' } },
    { id: 'feat-combo-40', tab: 'feats', title: 'Blade Tempest', description: 'Reach a 40-hit combo.', target: 40, reward: { essence: 380, title: 'Combo Virtuoso' } },
    { id: 'feat-speed-60', tab: 'feats', title: 'Swift Execution', description: 'Clear a victorious stage in 60 seconds or less.', target: 1, reward: { essence: 350 } },
    { id: 'feat-ults-10', tab: 'feats', title: 'Shadow Conduit', description: 'Cast 10 Ultimates across all runs.', target: 10, reward: { essence: 400 } },
    { id: 'feat-zeko-parry', tab: 'feats', title: 'Spark Deflector', description: 'Parry 3 projectiles with Zeko’s Crackling Barrage.', target: 3, reward: { essence: 320 } },
    { id: 'feat-demons-200', tab: 'feats', title: 'Relentless Hunt', description: 'Slay 200 demons across all runs.', target: 200, reward: { essence: 600, title: 'Demon Scourge' } },
  ];
}

export function allStaticMissions(): MissionDef[] {
  return [...buildStoryMissions(), ...buildHeroMissions(), ...buildFeatMissions()];
}

function countClearedEpisodeStages(save: SaveData, diff: DifficultyId): number {
  let count = 0;
  for (let ch = 1; ch <= STORY_CHAPTERS; ch += 1) {
    for (const part of [1, 2, 3] as const) {
      if (getEpisodeStars(save.episodeStars, diff, ch, part, save.chapterStars) >= 1) count += 1;
    }
  }
  return count;
}

function progressForStaticMission(save: SaveData, def: MissionDef): number {
  const m = save.missions ?? emptyMissionsState();
  const life = m.lifetime;

  const epMatch = def.id.match(/^story-(easy|normal|hell)-ep-(\d+)-([123])$/);
  if (epMatch) {
    const diff = epMatch[1] as DifficultyId;
    const ch = Number(epMatch[2]);
    const part = Number(epMatch[3]) as EpisodePart;
    return getEpisodeStars(save.episodeStars, diff, ch, part, save.chapterStars) >= 1 ? 1 : 0;
  }
  const chMatch = def.id.match(/^story-(easy|normal|hell)-ch-(\d+)$/);
  if (chMatch) {
    const diff = chMatch[1] as DifficultyId;
    const ch = Number(chMatch[2]);
    return getEpisodeStars(save.episodeStars, diff, ch, 3, save.chapterStars) >= 1 ? 1 : 0;
  }
  const epAllMatch = def.id.match(/^story-(easy|normal|hell)-episodes-all$/);
  if (epAllMatch) {
    return Math.min(STORY_CHAPTERS * 3, countClearedEpisodeStages(save, epAllMatch[1] as DifficultyId));
  }
  const twoStarMatch = def.id.match(/^story-(easy|normal|hell)-stars-12$/);
  if (twoStarMatch) {
    return Math.min(STORY_CHAPTERS, twoStarCountFor(save.chapterStars, twoStarMatch[1] as DifficultyId));
  }
  const threeStarMatch = def.id.match(/^story-(easy|normal|hell)-all-3star$/);
  if (threeStarMatch) {
    return Math.min(STORY_CHAPTERS, threeStarCountFor(save.chapterStars, threeStarMatch[1] as DifficultyId));
  }

  if (def.id === 'story-clear-abyss') return (save.abyssBestTime ?? 0) > 0 ? 1 : 0;
  if (def.id === 'mode-survival-3') return Math.min(3, save.survivalBestWave ?? 0);
  if (def.id === 'mode-survival-5') return Math.min(5, save.survivalBestWave ?? 0);
  if (def.id === 'mode-survival-7') return Math.min(7, save.survivalBestWave ?? 0);
  if (def.id === 'mode-bossrush-clear') return (save.bossRushBestTime ?? 0) > 0 ? 1 : 0;
  if (def.id === 'mode-lantern-3') return Math.min(3, save.lanternBestWave ?? 0);
  if (def.id === 'mode-lantern-5') return Math.min(5, save.lanternBestWave ?? 0);
  void clearedCountFor;

  if (def.tab === 'heroes' && def.heroId) {
    if (def.id.endsWith('-1')) return Math.min(1, life.heroClears[def.heroId] ?? 0);
    if (def.id.endsWith('-2')) return Math.min(3, life.heroBossKills[def.heroId] ?? 0);
    if (def.id.endsWith('-3')) return Math.min(1, life.heroHardClears[def.heroId] ?? 0);
  }

  switch (def.id) {
    case 'feat-no-hit': return Math.min(1, life.noHitClears);
    case 'feat-combo-40': return Math.min(40, life.maxComboEver);
    case 'feat-speed-60': return Math.min(1, life.speedClears);
    case 'feat-ults-10': return Math.min(10, life.ultimatesCast);
    case 'feat-zeko-parry': return Math.min(3, life.parriesTotal);
    case 'feat-demons-200': return Math.min(200, life.demonsSlain);
    default: return 0;
  }
}

export function getMissionSnapshots(save: SaveData, tab: MissionTab, dateKey = todayDateKey()): MissionSnapshot[] {
  const m = sanitizeMissionsState(save.missions, dateKey);
  if (tab === 'daily') {
    const defs = getDailyMissions(save.chapterStars, m.daily.date, m.daily.rerollCount);
    return defs.map((def) => {
      const progress = Math.min(def.target, m.daily.progress[def.id] ?? 0);
      return {
        def,
        progress,
        complete: progress >= def.target,
        claimed: m.daily.claimedIds.includes(def.id),
      };
    });
  }
  const defs = tab === 'story' ? buildStoryMissions() : tab === 'heroes' ? buildHeroMissions() : buildFeatMissions();
  return defs.map((def) => {
    const progress = Math.min(def.target, progressForStaticMission(save, def));
    // Backward compatibility: legacy `story-{diff}-ch-{n}` and `story-ch-{n}` claims credit `story-{diff}-ep-{n}-3`.
    const epFinaleMatch = def.id.match(/^story-(easy|normal|hell)-ep-(\d+)-3$/);
    const legacyMatch = def.id.match(/^story-easy-ch-(\d+)$/);
    const claimed = m.claimedIds.includes(def.id)
      || (epFinaleMatch
        ? m.claimedIds.includes(`story-${epFinaleMatch[1]}-ch-${epFinaleMatch[2]}`)
          || (epFinaleMatch[1] === 'easy' && m.claimedIds.includes(`story-ch-${epFinaleMatch[2]}`))
        : false)
      || (legacyMatch ? m.claimedIds.includes(`story-ch-${legacyMatch[1]}`) : false);
    return {
      def,
      progress,
      complete: progress >= def.target,
      claimed,
    };
  });
}

export function getLevelMissionSnapshot(
  save: SaveData,
  difficulty: DifficultyId,
  chapter: number,
  part: EpisodePart,
): MissionSnapshot | null {
  const id = `story-${difficulty}-ep-${chapter}-${part}`;
  return getMissionSnapshots(save, 'story').find((s) => s.def.id === id) ?? null;
}

export function unclaimedMissionsCount(save: SaveData, dateKey = todayDateKey()): number {
  let count = 0;
  for (const tab of ['daily', 'story', 'heroes', 'feats'] as const) {
    for (const snap of getMissionSnapshots(save, tab, dateKey)) {
      if (snap.complete && !snap.claimed) count += 1;
    }
  }
  return count;
}

/** Evaluates a completed run or stage clear, updating lifetime stats, daily progress, and instant run Essence. */
export function evaluateRunForMissions(
  save: SaveData,
  event: MissionRunEvent,
): { nextMissions: MissionsState; essenceEarned: number } {
  const dateKey = event.dateKey ?? todayDateKey();
  const base = sanitizeMissionsState(save.missions, dateKey);
  if (event.mode === 'training') return { nextMissions: base, essenceEarned: 0 };

  const life: LifetimeMissionStats = {
    ...base.lifetime,
    bossKillsById: { ...base.lifetime.bossKillsById },
    heroClears: { ...base.lifetime.heroClears },
    heroBossKills: { ...base.lifetime.heroBossKills },
    heroHardClears: { ...base.lifetime.heroHardClears },
  };

  const s = event.stats;
  const slain = Math.max(0, Math.floor(s.demonsSlain || 0));
  const bosses = Math.max(0, Math.floor(s.bossesSlain || 0));
  life.demonsSlain += slain;
  life.bossesSlain += bosses;
  life.parriesTotal += Math.max(0, Math.floor(s.barrageParries || 0));
  life.ultimatesCast += Math.max(0, Math.floor(s.ultimatesCast || 0));
  life.maxComboEver = Math.max(life.maxComboEver, Math.floor(s.maxCombo || 0));

  for (const fight of s.bossLog ?? []) {
    if (fight.slain) {
      life.bossKillsById[fight.bossId] = (life.bossKillsById[fight.bossId] ?? 0) + 1;
    }
  }

  if (bosses > 0) {
    life.heroBossKills[event.char] = (life.heroBossKills[event.char] ?? 0) + bosses;
  }

  if (event.victory) {
    life.runsCompleted += 1;
    life.heroClears[event.char] = (life.heroClears[event.char] ?? 0) + 1;
    if (s.damageTaken <= 0) life.noHitClears += 1;
    if (s.clearTime > 0 && s.clearTime <= 60) life.speedClears += 1;
    if (event.difficulty !== 'easy' || event.mode === 'bossRush') {
      life.heroHardClears[event.char] = (life.heroHardClears[event.char] ?? 0) + 1;
    }
  }

  // Update active Daily Hunts progress
  const dailyProg = { ...base.daily.progress };
  const dailyDefs = getDailyMissions(save.chapterStars, base.daily.date, base.daily.rerollCount);
  for (const def of dailyDefs) {
    if (def.id === 'd-slay-25' || def.id === 'd-slay-50') {
      dailyProg[def.id] = (dailyProg[def.id] ?? 0) + slain;
    } else if (def.id === 'd-boss-1' && bosses > 0) {
      dailyProg[def.id] = (dailyProg[def.id] ?? 0) + bosses;
    } else if (def.id === 'd-combo-25') {
      dailyProg[def.id] = Math.max(dailyProg[def.id] ?? 0, Math.floor(s.maxCombo || 0));
    } else if (def.id === 'd-ult-2') {
      dailyProg[def.id] = (dailyProg[def.id] ?? 0) + Math.floor(s.ultimatesCast || 0);
    } else if (def.id === 'd-story-1' && event.mode === 'story' && event.victory) {
      dailyProg[def.id] = (dailyProg[def.id] ?? 0) + 1;
    } else if (def.id === 'd-survival-1' && event.mode === 'survival') {
      dailyProg[def.id] = (dailyProg[def.id] ?? 0) + 1;
    } else if (def.id === 'd-lantern-1' && event.mode === 'lanternDefense') {
      dailyProg[def.id] = (dailyProg[def.id] ?? 0) + 1;
    } else if (def.id === 'd-abyss-1' && event.mode === 'abyss' && event.victory) {
      dailyProg[def.id] = (dailyProg[def.id] ?? 0) + 1;
    }
  }

  // Instant Demon Essence payout per run (scaled to reward Hell effort)
  const diffMult = event.difficulty === 'hell' ? 1.6 : event.difficulty === 'normal' ? 1.0 : 0.8;
  const rawEssence = slain * 8 + bosses * 65 + (event.victory ? 90 : 20);
  const essenceEarned = Math.round(rawEssence * diffMult);

  return {
    nextMissions: {
      ...base,
      essence: base.essence + essenceEarned,
      daily: { ...base.daily, progress: dailyProg },
      lifetime: life,
    },
    essenceEarned,
  };
}

function applyReward(state: MissionsState, reward: MissionReward): MissionsState {
  const unlockedMedals = reward.medal && !state.unlockedMedals.includes(reward.medal)
    ? [...state.unlockedMedals, reward.medal]
    : state.unlockedMedals;
  const unlockedTitles = reward.title && !state.unlockedTitles.includes(reward.title)
    ? [...state.unlockedTitles, reward.title]
    : state.unlockedTitles;
  return {
    ...state,
    essence: state.essence + reward.essence,
    unlockedMedals,
    unlockedTitles,
  };
}

export function claimMissionById(save: SaveData, missionId: string, dateKey = todayDateKey()): MissionsState {
  let state = sanitizeMissionsState(save.missions, dateKey);
  for (const tab of ['daily', 'story', 'heroes', 'feats'] as const) {
    const snap = getMissionSnapshots({ ...save, missions: state }, tab, dateKey)
      .find((s) => s.def.id === missionId);
    if (!snap || !snap.complete || snap.claimed) continue;
    if (tab === 'daily') {
      state = applyReward(
        { ...state, daily: { ...state.daily, claimedIds: [...state.daily.claimedIds, missionId] } },
        snap.def.reward,
      );
    } else {
      state = applyReward(
        { ...state, claimedIds: [...state.claimedIds, missionId] },
        snap.def.reward,
      );
    }
    break;
  }
  return state;
}

export function claimAllReadyMissions(save: SaveData, dateKey = todayDateKey()): MissionsState {
  let state = sanitizeMissionsState(save.missions, dateKey);
  for (const tab of ['daily', 'story', 'heroes', 'feats'] as const) {
    for (const snap of getMissionSnapshots({ ...save, missions: state }, tab, dateKey)) {
      if (snap.complete && !snap.claimed) {
        state = claimMissionById({ ...save, missions: state }, snap.def.id, dateKey);
      }
    }
  }
  return state;
}

export function rerollDailyMissions(save: SaveData, dateKey = todayDateKey()): MissionsState {
  const state = sanitizeMissionsState(save.missions, dateKey);
  if (state.daily.rerollCount >= 1) return state;
  return {
    ...state,
    daily: {
      ...state.daily,
      rerollCount: 1,
      progress: {},
      claimedIds: [],
    },
  };
}
