import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import type { AudioManager } from '../audio';
import { assetUrl, type AssetLibrary } from '../game/assets';
import type { MapJourneyEvent } from '../game/mapJourney';
import type { CharacterId } from '../game/types';
import { WorldMapHeroRunner } from './WorldMapHeroRunner';
import { CurrencyIcon } from './CurrencyIcon';
import { drawCharacterPreview } from '../game/renderer';
import { ABYSS_WAVE_COUNT, BACKGROUNDS, CHARACTERS, STORY_CHAPTERS, backdropForStage, stageContentFor } from '../game/config';
import { ALLY_ASSIST_DEFS } from '../game/allyAi';
import {
  DIFFICULTY_CONFIG,
  isAbyssPlayable,
  totalPreBossKills,
  wavePlanFor,
  type ChapterStarsMap,
  type DifficultyId,
} from '../game/difficulty';
import {
  WORLD_MAP_NODES,
  WORLD_MAP_REGIONS,
  abyssProgressFor,
  nodeById,
  nodeForChapter,
  nodeStatusFor,
  nodeTitleFor,
  type WorldMapNode,
} from '../game/worldMap';
import {
  getEpisodeStageDef,
  getEpisodeStages,
  getEpisodeStars,
  isEpisodeStageUnlocked,
  scaledEpisodeWavePlan,
  type EpisodePart,
  type EpisodeStarsMap,
} from '../game/episodes';
import { getMissionSnapshots, type MissionsState } from '../game/missions';
import { EQUIP_RARITY_META, stageDropsForChapter } from '../game/equipment';
import type { SaveData } from '../game/types';
import { BossPortrait } from './StageSelectorPanel';
import '../styles/editorial-world-map.css';

export interface WorldMapPanelProps {
  difficulty: DifficultyId;
  chapterStars: ChapterStarsMap;
  episodeStars?: EpisodeStarsMap;
  selectedChapter: number;
  assets: AssetLibrary;
  audio?: AudioManager;
  onSelectDifficulty: (diff: DifficultyId) => void;
  onSelectChapter: (chapter: number) => void;
  onStartChapter: (chapter: number, part?: EpisodePart) => void;
  onEnterAbyss: () => void;
  abyssBestTime?: number;
  onBackToHunter: () => void;
  onSwitchToGrid?: () => void;
  onOpenMissions?: () => void;
  unclaimedMissionsCount?: number;
  missions?: MissionsState;
  onClaimMission?: (missionId: string) => void;
  /** Active hero ID to display standing/running on the map. */
  activeHero?: CharacterId;
  /** Selected offline AI companion hero for Story mode (null = solo). */
  storySupportChar?: CharacterId | null;
  onSelectStorySupport?: (char: CharacterId | null) => void;
  heroLevels?: Partial<Record<CharacterId, number>>;
  /** One-shot post-dungeon victory journey (hero runs along the path, then drawer opens). */
  journey?: MapJourneyEvent | null;
  onJourneyConsumed?: () => void;
}

function PickerBust({ char, assets, color }: { char: CharacterId; assets: AssetLibrary; color: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawCharacterPreview(ctx, char, assets, 0, 'bust');
    const t = window.setTimeout(() => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      drawCharacterPreview(ctx, char, assets, 0, 'bust');
    }, 350);
    return () => window.clearTimeout(t);
  }, [char, assets]);
  return (
    <canvas
      ref={ref}
      width={64}
      height={64}
      aria-hidden="true"
      style={{
        width: '28px',
        height: '28px',
        borderRadius: '50%',
        flex: '0 0 auto',
        border: `1px solid ${color}`,
        background: '#0b1424',
      }}
    />
  );
}

function formatBestTime(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

function StarRow({ count, max = 3 }: { count: number; max?: number }) {
  return (
    <span className="wmap-stars" aria-label={`${count} of ${max} stars`}>
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className={`wmap-star${i < count ? ' is-earned' : ''}`}>★</span>
      ))}
    </span>
  );
}

/** Hand-traced terrain-hugging SVG paths following the valleys, rivers & mountain passes of world-map.webp. */
const TERRAIN_PATHS: Readonly<Record<string, string>> = {
  'ch-1->ch-2': 'M 15 62 C 18 54, 21 48, 22 41 C 23 36, 20 32, 21 27',
  'ch-2->ch-3': 'M 21 27 C 27 31, 35 35, 34 45 C 33 53, 36 59, 40 68',
  'ch-3->ch-4': 'M 40 68 C 43 58, 41 49, 45 42 C 48 37, 46 33, 49 30',
  'ch-4->ch-5': 'M 49 30 C 56 32, 58 37, 60 41 C 61 44, 60 45, 61 47',
  'ch-5->ch-6': 'M 61 47 C 64 52, 62 58, 64 62 C 65 65, 65 66, 66 68',
  'ch-6->ch-7-abyss': 'M 66 68 C 71 66, 73 60, 76 56 C 78 53, 79 52, 81 52',
  'ch-7-abyss->exp-1': 'M 81 52 C 85 51, 88 49, 93 46',
};

function curvedPath(a: WorldMapNode, b: WorldMapNode): string {
  const mapped = TERRAIN_PATHS[`${a.id}->${b.id}`];
  if (mapped) return mapped;
  const mx = (a.x + b.x) / 2;
  const bend = a.y < b.y ? -6 : 6;
  return `M ${a.x} ${a.y} Q ${mx} ${(a.y + b.y) / 2 + bend} ${b.x} ${b.y}`;
}

export function WorldMapPanel({
  difficulty,
  chapterStars,
  episodeStars,
  selectedChapter,
  assets,
  audio,
  onSelectDifficulty: _onSelectDifficulty,
  onSelectChapter,
  onStartChapter,
  onEnterAbyss,
  abyssBestTime = 0,
  onBackToHunter: _onBackToHunter,
  onSwitchToGrid: _onSwitchToGrid,
  onOpenMissions: _onOpenMissions,
  unclaimedMissionsCount: _unclaimedMissionsCount = 0,
  missions,
  onClaimMission,
  activeHero = 'yuki',
  storySupportChar = null,
  onSelectStorySupport,
  heroLevels,
  journey,
  onJourneyConsumed,
}: WorldMapPanelProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [activeNodeId, setActiveNodeId] = useState<string>(() => nodeForChapter(selectedChapter)?.id ?? 'ch-1');
  const [selectedPart, setSelectedPart] = useState<EpisodePart>(1);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeJourney, setActiveJourney] = useState<MapJourneyEvent | null>(journey ?? null);
  const [journeyDone, setJourneyDone] = useState(false);
  const [highlightClaim, setHighlightClaim] = useState(false);
  const [supportPickerOpen, setSupportPickerOpen] = useState(false);
  const companionOptions = (Object.keys(CHARACTERS) as CharacterId[]).filter((id) => id !== activeHero);

  // Start the post-dungeon victory journey once when mounted with a pending journey event.
  useEffect(() => {
    if (!journey) return;
    setActiveJourney(journey);
    setJourneyDone(false);
    setHighlightClaim(false);
    setDrawerOpen(false);
    const fromNode = nodeForChapter(journey.fromChapter);
    if (fromNode) setActiveNodeId(fromNode.id);
    if (journey.episodePart) setSelectedPart(journey.episodePart);
    onJourneyConsumed?.();
  }, [journey, onJourneyConsumed]);

  // For same-chapter episode clears (e.g. 1-1, 1-2), celebrate briefly then auto-open the mission drawer.
  useEffect(() => {
    if (!activeJourney || journeyDone) return;
    if (activeJourney.fromChapter !== activeJourney.toChapter) return;
    const t = window.setTimeout(() => {
      setJourneyDone(true);
      setHighlightClaim(true);
      setDrawerOpen(true);
    }, 950);
  return () => window.clearTimeout(t);
  }, [activeJourney, journeyDone]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
  return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);
  const activeNode = nodeById(activeNodeId) ?? WORLD_MAP_NODES[0];
  const drawerSide: 'left' | 'right' = activeNode.x < 50 ? 'right' : 'left';
  const activeStatus = nodeStatusFor(activeNode, chapterStars, difficulty);
  const abyssUnlocked = isAbyssPlayable(chapterStars, difficulty);
  const twoStars = abyssProgressFor(chapterStars, difficulty);

  const edges = useMemo(() => {
    const out: Array<{ key: string; from: WorldMapNode; to: WorldMapNode; state: 'cleared' | 'active' | 'locked' }> = [];
    for (const from of WORLD_MAP_NODES) {
      for (const targetId of from.connectsTo) {
        const to = nodeById(targetId);
        if (!to) continue;
        const fs = nodeStatusFor(from, chapterStars, difficulty);
        const ts = nodeStatusFor(to, chapterStars, difficulty);
        const state = fs === 'cleared' && ts !== 'locked' && ts !== 'comingSoon'
          ? 'cleared'
          : fs === 'cleared' || ts === 'unlocked'
            ? 'active'
            : 'locked';
        out.push({ key: `${from.id}->${to.id}`, from, to, state });
      }
    }
    return out;
  }, [chapterStars, difficulty]);

  const handlePinClick = (node: WorldMapNode) => {
    const idx = WORLD_MAP_NODES.indexOf(node);
    const pan = 0.08 + Math.max(0, idx) * 0.12;
    audio?.click('soft', pan);
    setActiveNodeId(node.id);
    setSelectedPart(1);
    setDrawerOpen(true);
    if (node.kind === 'chapter' && node.chapter) {
      onSelectChapter(node.chapter);
    }
  };

  const storyMissionSnaps = useMemo(() => {
    const syntheticSave = { chapterStars, episodeStars, missions } as SaveData;
    return getMissionSnapshots(syntheticSave, 'story');
  }, [chapterStars, episodeStars, missions]);

  const chapterMission = useMemo(() => {
    const targetId = activeNode.kind === 'chapter' && activeNode.chapter
      ? `story-${difficulty}-ep-${activeNode.chapter}-${selectedPart}`
      : activeNode.kind === 'abyss'
        ? 'story-clear-abyss'
        : null;
    if (!targetId) return null;
    return storyMissionSnaps.find((s) => s.def.id === targetId) ?? null;
  }, [activeNode.chapter, activeNode.kind, difficulty, selectedPart, storyMissionSnaps]);

  const backdropSrc = activeNode.kind === 'chapter' && activeNode.chapter
    ? assetUrl(backdropForStage(activeNode.chapter, 'story').file)
    : activeNode.kind === 'abyss'
      ? assetUrl(BACKGROUNDS.throneOfSixSeals.file)
      : undefined;

  const activeStars = activeNode.kind === 'chapter' && activeNode.chapter
    ? chapterStars[difficulty]?.[activeNode.chapter] ?? 0
    : 0;
  const activeWavePlan = activeNode.kind === 'chapter' && activeNode.chapter
    ? scaledEpisodeWavePlan(wavePlanFor('story', activeNode.chapter, difficulty), selectedPart)
    : null;
  const activeContent = activeNode.kind === 'chapter' && activeNode.chapter
    ? stageContentFor(activeNode.chapter)
    : null;
  const activeEpisodeStages = activeNode.kind === 'chapter' && activeNode.chapter
    ? getEpisodeStages(activeNode.chapter)
    : [];
  const activeStageDef = activeNode.kind === 'chapter' && activeNode.chapter
    ? getEpisodeStageDef(activeNode.chapter, selectedPart)
    : null;
  const activePartStars = activeNode.kind === 'chapter' && activeNode.chapter
    ? getEpisodeStars(episodeStars, difficulty, activeNode.chapter, selectedPart, chapterStars)
    : activeStars;
  const activePartUnlocked = activeNode.kind === 'chapter' && activeNode.chapter
    ? isEpisodeStageUnlocked(activeNode.chapter, selectedPart, difficulty, chapterStars, episodeStars)
    : activeStatus === 'unlocked' || activeStatus === 'cleared';

  // Auto-center the active chapter pin horizontally on narrow mobile screens when opening the map.
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp || vp.scrollWidth <= vp.clientWidth + 4) return;
    const targetX = (activeNode.x / 100) * vp.scrollWidth;
    vp.scrollLeft = Math.max(0, Math.min(vp.scrollWidth - vp.clientWidth, targetX - vp.clientWidth / 2));
    // Intentionally run once on mount to frame the player's current chapter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section className={`wmap-shell${drawerOpen ? ' has-drawer' : ''}`} aria-label="Story World Map">
      {/* Main layout: pannable realm canvas + side preview card */}
      <div className="wmap-body">
        <div className="wmap-viewport" ref={viewportRef}>
          <div
            className="wmap-canvas"
            role="group"
            aria-label="Realm map nodes"
            style={{ backgroundImage: `url("${assetUrl('world-map.webp')}")` }}
            onClick={(e) => {
              if (e.target !== e.currentTarget) return;
              audio?.uiCue('dismiss');
              setDrawerOpen(false);
            }}
          >
            {/* Atmospheric realm glows & ink grid lines */}
            <div className="wmap-bg-glows" aria-hidden="true">
              {WORLD_MAP_REGIONS.map((region) => (
                <div
                  key={region.id}
                  className={`wmap-region-halo${region.fogged ? ' is-fog' : ''}`}
                  style={{
                    left: `${region.x}%`,
                    top: `${region.y + 32}%`,
                    '--region-accent': region.accent,
                  } as CSSProperties}
                />
              ))}
            </div>

            {/* Region labels */}
            {WORLD_MAP_REGIONS.map((region) => (
              <div
                key={region.id}
                className={`wmap-region-label${region.fogged ? ' is-fog' : ''}`}
                style={{ left: `${region.x}%`, top: `${region.y}%`, color: region.accent }}
                aria-hidden="true"
              >
                {region.label}
              </div>
            ))}

            {/* Curved SVG path trails */}
            <svg className="wmap-paths" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              {edges.map((edge) => (
                <path
                  key={edge.key}
                  d={curvedPath(edge.from, edge.to)}
                  className={`wmap-edge is-${edge.state}`}
                />
              ))}
            </svg>

            {/* Illustrated storm cloud banks covering lands II–VI+ */}
            <div className="wmap-east-fog" aria-hidden="true" />
            {WORLD_MAP_NODES.filter((n) => n.id !== 'ch-1').map((node, idx) => {
              const status = nodeStatusFor(node, chapterStars, difficulty);
              const isLockedOrFuture = status === 'locked' || status === 'comingSoon';
              const flip = idx % 2 === 1 ? -1 : 1;
  return (
                <img
                  key={`cloud-${node.id}`}
                  src={assetUrl('world-map-cloud.webp')}
                  alt=""
                  aria-hidden="true"
                  draggable={false}
                  className={`wmap-dark-cloud${isLockedOrFuture ? ' is-heavy' : ' is-soft'}${node.kind === 'comingSoon' ? ' is-expansion' : ''}`}
                  style={{
                    left: `${node.x}%`,
                    top: `${node.y}%`,
                    '--cloud-flip': flip,
                    animationDelay: `${-(idx * 2.1).toFixed(1)}s`,
                    animationDuration: `${14 + (idx % 4) * 3}s`,
                  } as CSSProperties}
                />
              );
            })}

            {/* Interactive location pins */}
            {WORLD_MAP_NODES.map((node) => {
              const status = nodeStatusFor(node, chapterStars, difficulty);
              const isSelected = activeNode.id === node.id;
              const stars = node.kind === 'chapter' && node.chapter
                ? chapterStars[difficulty]?.[node.chapter] ?? 0
                : 0;
  return (
                <button
                  key={node.id}
                  type="button"
                  data-sfx="custom"
                  className={`wmap-pin is-${status} is-${node.kind}${isSelected ? ' is-selected' : ''}`}
                  style={{
                    left: `${node.x}%`,
                    top: `${node.y}%`,
                    '--pin-accent': node.accent,
                  } as CSSProperties}
                  aria-label={`${node.roman}: ${node.label} (${status})`}
                  aria-pressed={isSelected}
                  onClick={() => handlePinClick(node)}
                >
                  <span className="wmap-pin-badge">
                    <img
                      src={assetUrl(`ui/medal-shrine-${Math.min(8, WORLD_MAP_NODES.indexOf(node) + 1)}.webp`)}
                      alt=""
                      aria-hidden="true"
                      draggable={false}
                      className="wmap-pin-shrine-img"
                    />
                    <span className="wmap-pin-roman-chip">
                      {status === 'locked' ? '🔒' : status === 'comingSoon' ? '?' : node.roman}
                    </span>
                  </span>
                  <span className="wmap-pin-label">{node.label}</span>
                  {node.kind === 'chapter' && <StarRow count={stars} />}
                  {node.kind === 'abyss' && (
                    <span className="wmap-pin-sub">
                      {abyssUnlocked ? (abyssBestTime > 0 ? formatBestTime(abyssBestTime) : 'OPEN') : `${twoStars}/6 ★★`}
                    </span>
                  )}
                </button>
              );
            })}

            {/* Animated hero figure: sprints between chapters after a dungeon clear, or stands at the active node */}
            {(() => {
              const fromNode = activeJourney ? (nodeForChapter(activeJourney.fromChapter) ?? activeNode) : activeNode;
              const toNode = activeJourney ? (nodeForChapter(activeJourney.toChapter) ?? fromNode) : activeNode;
              const pathD = activeJourney && fromNode.id !== toNode.id ? TERRAIN_PATHS[`${fromNode.id}->${toNode.id}`] ?? null : null;
              const isTraveling = Boolean(activeJourney && !journeyDone && fromNode.id !== toNode.id);
              const isCelebrating = Boolean(activeJourney && (!isTraveling || journeyDone));
  return (
                <WorldMapHeroRunner
                  char={activeJourney?.char ?? activeHero}
                  assets={assets}
                  from={{ x: fromNode.x, y: fromNode.y }}
                  to={{ x: toNode.x, y: toNode.y }}
                  pathD={pathD}
                  traveling={isTraveling}
                  celebrating={isCelebrating}
                  durationMs={isTraveling ? 1600 : 800}
                  onArrival={() => {
                    setJourneyDone(true);
                    setHighlightClaim(true);
                    setDrawerOpen(true);
                  }}
                />
              );
            })()}
          </div>
        </div>

        {/* Left slide-in Chapter & Mission overlay drawer (opens when a medal badge is clicked) */}
        {drawerOpen && (
        <aside className={`wmap-preview wmap-left-drawer is-${drawerSide}`} key={activeNode.id} style={{ '--pin-accent': activeNode.accent } as CSSProperties}>
          <div
            className="wmap-preview-banner"
            style={backdropSrc ? { backgroundImage: `linear-gradient(180deg, rgba(6,10,18,0.22), rgba(8,12,20,0.96)), url("${backdropSrc}")` } : undefined}
          >
            <div className="wmap-drawer-toprow">
              <span className="wmap-preview-kicker">
                {activeNode.kind === 'chapter'
                  ? `CHAPTER ${activeNode.roman} · ${DIFFICULTY_CONFIG[difficulty].label.toUpperCase()}`
                  : activeNode.kind === 'abyss'
                    ? 'CHAPTER VII · ABYSS'
                    : 'FUTURE EXPANSION'}
              </span>
              <button
                type="button"
                className="wmap-drawer-close"
                data-sfx="toggle"
                aria-label="Close chapter panel"
                onClick={() => setDrawerOpen(false)}
              >
                ✕
              </button>
            </div>
            <img
              src={assetUrl(`ui/medal-shrine-${Math.min(8, WORLD_MAP_NODES.indexOf(activeNode) + 1)}.webp`)}
              alt=""
              aria-hidden="true"
              className="wmap-drawer-medal"
            />
            {activeNode.bossId && activeNode.kind !== 'comingSoon' && (
              <div className="wmap-preview-portrait">
                <BossPortrait bossId={activeNode.bossId} assets={assets} />
              </div>
            )}
          </div>

          <div className="wmap-preview-body">
            <h2 className="wmap-preview-title">{nodeTitleFor(activeNode)}</h2>
            {activeNode.kind === 'chapter' && activeContent && activeWavePlan && activeStageDef && (
              <>
                <p className="wmap-preview-sub">
                  <strong>{activeStageDef.label} {activeStageDef.title}</strong> — {activeStageDef.lore}
                </p>
                <div className="wmap-preview-meta">
                  <div className="wmap-ep-pills" role="group" aria-label="Episode stages">
                    {activeEpisodeStages.map((st) => {
                      const unlocked = isEpisodeStageUnlocked(st.episode, st.part, difficulty, chapterStars, episodeStars);
                      const stStars = getEpisodeStars(episodeStars, difficulty, st.episode, st.part, chapterStars);
                      const partMission = storyMissionSnaps.find((s) => s.def.id === `story-${difficulty}-ep-${st.episode}-${st.part}`);
                      const partReady = Boolean(partMission && partMission.complete && !partMission.claimed);
  return (
                        <button
                          key={st.id}
                          type="button"
                          disabled={!unlocked}
                          data-sfx="toggle"
                          className={`wmap-ep-pill${selectedPart === st.part ? ' is-active' : ''}${st.hasBoss ? ' is-boss' : ''}`}
                          aria-pressed={selectedPart === st.part}
                          onClick={() => setSelectedPart(st.part)}
                          title={`${st.label}: ${st.title}${st.hasBoss ? ' (Boss)' : ''}${partReady ? ' — Mission Ready!' : ''}`}
                        >
                          <span>{st.label}</span>
                          {st.hasBoss && <span className="wmap-ep-crown" aria-hidden="true">♛</span>}
                          {stStars > 0 && <span className="wmap-ep-star">★{stStars}</span>}
                          {partReady && <span className="wmap-ep-ready-dot" aria-label="Mission ready to claim" />}
                        </button>
                      );
                    })}
                  </div>
                  <div className="wmap-ep-stats-row">
                    <span>{activeStageDef.hasBoss ? 'Boss Finale' : `${activeWavePlan.length} waves · ${totalPreBossKills(activeWavePlan)} foes`}</span>
                    <StarRow count={activePartStars} />
                  </div>
                </div>
                {!activePartUnlocked && (
                  <p className="wmap-lock-note">Clear the previous stage first to unlock {activeStageDef.label}.</p>
                )}
              </>
            )}

            {activeNode.kind === 'abyss' && (
              <>
                <p className="wmap-preview-sub">Face all {ABYSS_WAVE_COUNT} Sovereign lords back-to-back in a timed gauntlet.</p>
                <div className="wmap-ep-stats-row">
                  <span>{ABYSS_WAVE_COUNT} boss waves</span>
                  <span>{abyssBestTime > 0 ? `Best ${formatBestTime(abyssBestTime)}` : 'No XP · Mastery'}</span>
                </div>
                {!abyssUnlocked && (
                  <p className="wmap-lock-note">Locked · ★★ all {STORY_CHAPTERS} chapters ({twoStars}/{STORY_CHAPTERS})</p>
                )}
              </>
            )}

            {activeNode.kind === 'comingSoon' && (
              <p className="wmap-preview-sub">
                {activeNode.teaserSubtitle ?? 'New realm & chapters will unlock here as the campaign expands.'}
              </p>
            )}

            {activeNode.kind === 'chapter' && activeNode.chapter && (() => {
              const drops = stageDropsForChapter(activeNode.chapter);
              if (drops.length === 0) return null;
  return (
                <div className="wmap-drops-row" aria-label="Possible stage drops">
                  <span className="wmap-drops-label">Stage Drops</span>
                  <div className="wmap-drops-icons">
                    {drops.map((d) => {
                      const meta = EQUIP_RARITY_META[d.rarity];
  return (
                        <div
                          key={d.id}
                          className="wmap-drop-chip"
                          style={{ borderColor: `${meta.color}88` }}
                          title={`${d.name} (${meta.label})`}
                        >
                          <img src={assetUrl(d.icon)} alt={d.name} />
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {chapterMission && (
              <div className={`wmap-mission-card${chapterMission.complete && !chapterMission.claimed ? ' is-ready' : ''}`}>
                <div className="wmap-mission-head">
                  <span className="wmap-mission-kicker">
                    {activeNode.kind === 'chapter' && activeNode.chapter
                      ? `Level ${activeNode.chapter}-${selectedPart} Mission`
                      : 'Abyss Mission'}
                  </span>
                  <span className="wmap-mission-reward ui-currency-inline">
                    <CurrencyIcon kind="essence" size={13} /> +{chapterMission.def.reward.essence}
                    {chapterMission.def.reward.medal ? ' · Medal' : ''}
                  </span>
                </div>
                <div className="wmap-mission-title">{chapterMission.def.title}</div>
                <div className="wmap-mission-desc">{chapterMission.def.description}</div>
                <div className="wmap-mission-footer">
                  <span className="wmap-mission-track">
                    <span
                      className="wmap-mission-fill"
                      style={{ width: `${Math.min(100, Math.round((chapterMission.progress / Math.max(1, chapterMission.def.target)) * 100))}%` }}
                    />
                  </span>
                  <span className="wmap-mission-num">{chapterMission.progress}/{chapterMission.def.target}</span>
                  {chapterMission.claimed ? (
                    <span className="wmap-mission-claimed">✓ Claimed</span>
                  ) : chapterMission.complete && onClaimMission ? (
                    <button
                      type="button"
                      className={`wmap-mission-claim${highlightClaim ? ' is-attention' : ''}`}
                      data-sfx="custom"
                      onClick={() => {
                        setHighlightClaim(false);
                        audio?.playLevelUp();
                        onClaimMission(chapterMission.def.id);
                      }}
                    >
                      Claim
                    </button>
                  ) : null}
                </div>
              </div>
            )}

            {activeNode.kind === 'chapter' && onSelectStorySupport && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '10px' }}>
                <button
                  type="button"
                  data-sfx="toggle"
                  onClick={() => setSupportPickerOpen((v) => !v)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: '10px',
                    border: `1px solid ${storySupportChar ? CHARACTERS[storySupportChar].color : 'rgba(255,255,255,0.16)'}`,
                    background: 'rgba(8, 15, 28, 0.78)',
                    color: '#f1f5f9',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <span style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.2 }}>
                    <small style={{ fontSize: '10px', letterSpacing: '0.12em', color: '#94a3b8', fontWeight: 800 }}>COMPANION ALLY</small>
                    <strong style={{ fontSize: '13px' }}>
                      {storySupportChar
                        ? `${CHARACTERS[storySupportChar].name} · ${ALLY_ASSIST_DEFS[storySupportChar].roleLabel}`
                        : 'Solo (No Companion)'}
                    </strong>
                  </span>
                  <span style={{ fontSize: '11px', fontWeight: 800, color: '#7dd3fc' }}>
                    {supportPickerOpen ? 'Close' : 'Change'}
                  </span>
                </button>
                {supportPickerOpen && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '6px' }}>
                    <button
                      type="button"
                      data-sfx="toggle"
                      onClick={() => {
                        onSelectStorySupport(null);
                        setSupportPickerOpen(false);
                      }}
                      style={{
                        minHeight: '42px',
                        padding: '6px 10px',
                        borderRadius: '8px',
                        border: `1px solid ${storySupportChar === null ? '#7dd3fc' : 'rgba(255,255,255,0.12)'}`,
                        background: storySupportChar === null ? 'rgba(56,189,248,0.16)' : 'rgba(8,15,28,0.6)',
                        color: '#cbd5e1',
                        fontSize: '11px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      Solo (None)
                    </button>
                    {companionOptions.map((cid) => {
                      const c = CHARACTERS[cid];
                      const a = ALLY_ASSIST_DEFS[cid];
                      const active = storySupportChar === cid;
                      return (
                        <button
                          key={cid}
                          type="button"
                          data-sfx="toggle"
                          onClick={() => {
                            onSelectStorySupport(cid);
                            setSupportPickerOpen(false);
                          }}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '7px',
                            minHeight: '44px',
                            padding: '6px 8px',
                            borderRadius: '8px',
                            border: `1px solid ${active ? c.color : 'rgba(255,255,255,0.12)'}`,
                            background: active ? `${c.color}22` : 'rgba(8,15,28,0.6)',
                            color: '#f1f5f9',
                            fontSize: '11px',
                            cursor: 'pointer',
                            textAlign: 'left',
                          }}
                        >
                          <PickerBust char={cid} assets={assets} color={c.color} />
                          <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                            <strong style={{ color: c.color, fontSize: '11.5px' }}>{c.name} <span style={{ color: '#cbd5e1', fontSize: '10px' }}>Lv.{heroLevels?.[cid] ?? 1}</span></strong>
                            <small style={{ fontSize: '10px', color: '#94a3b8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{a.roleLabel} · {a.synergy}</small>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              className="wmap-enter-btn"
              data-sfx="custom"
              disabled={activeNode.kind === 'chapter' ? !activePartUnlocked : activeStatus === 'locked' || activeStatus === 'comingSoon'}
              onClick={() => {
                if (activeNode.kind === 'abyss') {
                  onEnterAbyss();
                } else if (activeNode.kind === 'chapter' && activeNode.chapter) {
                  onStartChapter(activeNode.chapter, selectedPart);
                }
              }}
            >
              {activeStatus === 'comingSoon'
                ? 'Shrouded in Mist'
                : activeNode.kind === 'chapter' && !activePartUnlocked
                  ? 'Locked'
                  : activeStatus === 'locked' && activeNode.kind !== 'chapter'
                    ? 'Locked'
                    : activeNode.kind === 'abyss'
                      ? 'Enter Abyss →'
                      : `Play ${activeNode.chapter}-${selectedPart} →`}
            </button>
          </div>
        </aside>
        )}
      </div>
    </section>
  );
}
