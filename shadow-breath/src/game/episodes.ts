import { BOSS_NAMES, STORY_CHAPTERS, stageContentFor } from './config';
import type { ChapterStarsMap, DifficultyId } from './difficulty';

export type EpisodePart = 1 | 2 | 3;
export type EpisodeStarsMap = Partial<Record<DifficultyId, Record<string, number>>>;

export interface EpisodeStageDef {
  id: string;
  episode: number;
  part: EpisodePart;
  label: string;
  title: string;
  lore: string;
  hasBoss: boolean;
  /** Wave count multiplier relative to the chapter's base difficulty wave plan. */
  waveScale: number;
}

const EPISODE_STAGE_META: Readonly<Record<number, readonly [Omit<EpisodeStageDef, 'id' | 'episode' | 'part' | 'label' | 'hasBoss' | 'waveScale'>, Omit<EpisodeStageDef, 'id' | 'episode' | 'part' | 'label' | 'hasBoss' | 'waveScale'>, Omit<EpisodeStageDef, 'id' | 'episode' | 'part' | 'label' | 'hasBoss' | 'waveScale'>]>> = {
  1: [
    { title: 'Outer Approach', lore: 'Scouts prowl the petal-strewn path leading to the shrine.' },
    { title: 'Shrine Courtyard', lore: 'Lanterns flicker crimson as acolytes hold the inner steps.' },
    { title: "Guardian's Gate", lore: 'The corrupted Oni Lord waits beneath the torii arch.' },
  ],
  2: [
    { title: 'Ash Causeway', lore: 'Ember drifts choke the bridge toward the iron ramparts.' },
    { title: 'Foundry Hall', lore: 'Cinder bells toll as Asura’s furnace guard closes ranks.' },
    { title: 'Furnace Sanctum', lore: 'Asura rises from the molten pit to crush intruders.' },
  ],
  3: [
    { title: 'Mist Ascent', lore: 'Storm winds whip the jade stairs climbing Dragon Peak.' },
    { title: 'Cloud Pavilion', lore: 'Wyrmlings and sentinels defend the upper gale terrace.' },
    { title: 'Tempest Crest', lore: 'The Dragon-Oni descends through splitting thunderclouds.' },
  ],
  4: [
    { title: 'Eclipse Gate', lore: 'Beneath a bleeding sun, heralds guard the outer moat.' },
    { title: 'Crimson Nave', lore: 'Blood-rift reavers swarm the shattered cathedral hall.' },
    { title: 'Altar of Blood', lore: 'The Demon God claims judgment beneath the dark eclipse.' },
  ],
  5: [
    { title: 'Torii Labyrinth', lore: 'Fox-fire phantoms flicker between rows of vermilion gates.' },
    { title: 'Lantern Court', lore: 'Illusion dancers weave traps across the moonlit stones.' },
    { title: 'Spirit Shrine', lore: 'The Kitsune unmasks her nine-tailed requiem.' },
  ],
  6: [
    { title: 'Silk Descent', lore: 'Broodlings skitter down web-draped limestone shafts.' },
    { title: 'Weaving Vault', lore: 'Venom spinners seal the cavern’s vaulted arches.' },
    { title: "Brood's Throne", lore: 'The Arachnid sovereign rises from the abyssal silk.' },
  ],
};

export function episodeStageId(episode: number, part: EpisodePart): string {
  return `${episode}-${part}`;
}

export function getEpisodeStages(episode: number): EpisodeStageDef[] {
  const safeEp = Math.max(1, Math.min(STORY_CHAPTERS, Math.floor(episode)));
  const meta = EPISODE_STAGE_META[safeEp];
  const content = stageContentFor(safeEp);
  const bossName = BOSS_NAMES[content.boss] ?? 'the Lord';

  return ([1, 2, 3] as const).map((part) => {
    const entry = meta?.[part - 1] ?? {
      title: part === 1 ? 'Outer Approach' : part === 2 ? 'Inner Sanctum' : `${bossName}'s Duel`,
      lore: part === 3 ? `Face ${bossName} in the final clash.` : 'Clear the garrison to advance.',
    };
    return {
      id: episodeStageId(safeEp, part),
      episode: safeEp,
      part,
      label: `${safeEp}-${part}`,
      title: entry.title,
      lore: entry.lore,
      hasBoss: part === 3,
      waveScale: part === 1 ? 0.55 : part === 2 ? 0.75 : 1.0,
    };
  });
}

export function getEpisodeStageDef(episode: number, part: EpisodePart): EpisodeStageDef {
  return getEpisodeStages(episode)[part - 1];
}

/** Scales a chapter's base wave plan for Episode parts 1 (0.55×) and 2 (0.75×); part 3 stays 1.00×. */
export function scaledEpisodeWavePlan(plan: readonly number[], part?: EpisodePart): number[] {
  if (!part || part === 3) return [...plan];
  const scale = part === 1 ? 0.55 : 0.75;
  const floor = part === 1 ? 5 : 6;
  return plan.map((count) => Math.max(floor, Math.round(count * scale)));
}

export function getEpisodeStars(
  episodeStars: EpisodeStarsMap | undefined,
  difficulty: DifficultyId,
  episode: number,
  part: EpisodePart,
  fallbackChapterStars?: ChapterStarsMap,
): number {
  const direct = episodeStars?.[difficulty]?.[episodeStageId(episode, part)];
  if (typeof direct === 'number' && direct >= 0) return direct;
  // Backward compat: existing saves with chapterStars already cleared X-3.
  if (part === 3 && fallbackChapterStars) {
    return fallbackChapterStars[difficulty]?.[episode] ?? 0;
  }
  return 0;
}

export function isEpisodeStageUnlocked(
  episode: number,
  part: EpisodePart,
  difficulty: DifficultyId,
  chapterStars: ChapterStarsMap,
  episodeStars?: EpisodeStarsMap,
): boolean {
  if (episode === 1 && part === 1) return true;
  // If the chapter's finale was already cleared in legacy saves, allow replaying any part.
  if ((chapterStars[difficulty]?.[episode] ?? 0) >= 1) return true;
  if (part === 1) {
    // Episode N-1 unlocks once Episode (N-1)'s finale (X-3) is cleared.
    return (chapterStars[difficulty]?.[episode - 1] ?? 0) >= 1
      || getEpisodeStars(episodeStars, difficulty, episode - 1, 3, chapterStars) >= 1;
  }
  // Part 2 requires Part 1; Part 3 requires Part 2.
  return getEpisodeStars(episodeStars, difficulty, episode, (part - 1) as EpisodePart, chapterStars) >= 1;
}

export function sanitizeEpisodeStars(raw: unknown): EpisodeStarsMap {
  if (!raw || typeof raw !== 'object') return {};
  const src = raw as Record<string, unknown>;
  const out: EpisodeStarsMap = {};
  for (const diff of ['easy', 'normal', 'hell'] as const) {
    const bucket = src[diff];
    if (!bucket || typeof bucket !== 'object') continue;
    const clean: Record<string, number> = {};
    for (const [key, val] of Object.entries(bucket as Record<string, unknown>)) {
      if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
        clean[key] = Math.min(3, Math.floor(val));
      }
    }
    if (Object.keys(clean).length > 0) out[diff] = clean;
  }
  return out;
}
