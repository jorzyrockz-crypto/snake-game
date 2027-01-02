import { useEffect, useRef } from 'react';
import {
  assetUrl,
  isDecodedLoadedImage,
  loadedImageHeight,
  loadedImageWidth,
  type AssetLibrary,
  type LoadedImage,
} from '../game/assets';
import { ABYSS_WAVE_COUNT, BACKGROUNDS, BOSS_ATLASES, STORY_CHAPTERS, backdropForStage, stageContentFor } from '../game/config';
import {
  DIFFICULTY_CONFIG,
  DIFFICULTY_ORDER,
  clearedCountFor,
  isAbyssPlayable,
  isChapterUnlocked,
  isDifficultyUnlocked,
  threeStarCountFor,
  totalPreBossKills,
  totalStarsFor,
  wavePlanFor,
  type ChapterStarsMap,
  type DifficultyId,
} from '../game/difficulty';
import type { BossId } from '../game/types';

interface StageSelectorPanelProps {
  difficulty: DifficultyId;
  chapterStars: ChapterStarsMap;
  selectedChapter: number;
  assets: AssetLibrary;
  onSelectDifficulty: (diff: DifficultyId) => void;
  onSelectChapter: (chapter: number) => void;
  onStartChapter: (chapter: number) => void;
  /** Chapter VI's seventh step: teleport into this tier's Abyss. */
  onEnterAbyss: () => void;
  /** Fastest full Abyss clear, in seconds (0/undefined = never cleared). */
  abyssBestTime?: number;
  onBackToHunter: () => void;
}

const CHAPTERS = Array.from({ length: STORY_CHAPTERS }, (_, i) => i + 1);

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'] as const;

const ABYSS_CREST_SRC = assetUrl('ui/crest-abyss.webp');

/** m:ss — the Chapter VII card's own record, since the Abyss is timed, not starred. */
function bestTime(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

const SHORT_CHAPTER_NAMES: Readonly<Record<number, string>> = {
  1: 'Blossom Shrine',
  2: 'Inferno Fortress',
  3: 'Dragon Peak',
  4: 'Blood Citadel',
  5: 'Kitsune Shrine',
  6: 'Webbed Cavern',
};

function LockGlyph({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 16 16"
      width="12"
      height="12"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3.2" y="7" width="9.6" height="6.8" rx="1.6" />
      <path d="M5.4 7V5a2.6 2.6 0 0 1 5.2 0v2" />
    </svg>
  );
}

/** Boss idle portrait, shared with the Boss Rush gauntlet rail. */
export function BossPortrait({ bossId, assets }: { bossId: BossId; assets: AssetLibrary }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const atlas = BOSS_ATLASES[bossId];
    let disposed = false;

    const drawFrom = (img: LoadedImage) => {
      if (disposed || !isDecodedLoadedImage(img)) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const cellW = loadedImageWidth(img) / atlas.columns;
      const cellH = loadedImageHeight(img) / atlas.rows;
      const row = atlas.rowMap.idle ?? 0;
      ctx.drawImage(img, 0, row * cellH, cellW, cellH, -18, -8, canvas.width + 36, canvas.height + 36);
    };

    const cached = assets.get(atlas.asset);
    if (isDecodedLoadedImage(cached)) {
      drawFrom(cached);
      return;
    }

    const loader = new Image();
    loader.decoding = 'async';
    loader.onload = () => drawFrom(loader);
    loader.src = assetUrl(atlas.file);
    return () => {
      disposed = true;
    };
  }, [assets, bossId]);

  return <canvas className="stage-card-boss-canvas" ref={canvasRef} width={180} height={180} aria-hidden="true" />;
}

export function StageSelectorPanel({
  difficulty,
  chapterStars,
  selectedChapter,
  assets,
  onSelectDifficulty,
  onSelectChapter,
  onStartChapter,
  onEnterAbyss,
  abyssBestTime = 0,
  onBackToHunter,
}: StageSelectorPanelProps) {
  const diffCfg = DIFFICULTY_CONFIG[difficulty];
  const totalStars = totalStarsFor(chapterStars, difficulty);
  const clearedCount = clearedCountFor(chapterStars, difficulty);
  const threeStarCount = threeStarCountFor(chapterStars, difficulty);
  const easyThreeStarCount = threeStarCountFor(chapterStars, 'easy');
  const normalThreeStarCount = threeStarCountFor(chapterStars, 'normal');
  const nextDiffId: DifficultyId | null = difficulty === 'easy' ? 'normal' : difficulty === 'normal' ? 'hell' : null;
  const nextUnlocked = nextDiffId ? isDifficultyUnlocked(chapterStars, nextDiffId) : true;
  const nextReqCurrent = nextDiffId === 'normal' ? clearedCount : easyThreeStarCount + normalThreeStarCount;
  const nextReqTotal = nextDiffId === 'normal' ? STORY_CHAPTERS : STORY_CHAPTERS * 2;

  const panelRef = useRef<HTMLDivElement>(null);

  // On open, bring the selected chapter into view (on the mobile rail it may
  // start off-screen to the right; on desktop this is a no-op).
  useEffect(() => {
    panelRef.current
      ?.querySelector('.stage-card.is-selected')
      ?.scrollIntoView({ inline: 'center', block: 'nearest' });
  }, []);

  const activeContent = stageContentFor(selectedChapter);
  const activePlan = wavePlanFor('story', selectedChapter, difficulty);
  const activeFoes = totalPreBossKills(activePlan);

  return (
    <div ref={panelRef} className="stage-selector-panel spotlight-dossier-stage" role="region" aria-label="Story chapter selector">
      {/* Hairline kicker matching Hero Dossier */}
      <div className="stage-selector-kicker-row">
        <div className="spotlight-kicker stage-kicker">
          Story Campaign · {totalStars} / {STORY_CHAPTERS * 3} ★
        </div>
        <button
          type="button"
          className="stage-back-link"
          data-sfx="toggle"
          onClick={onBackToHunter}
        >
          ← Hunter
        </button>
      </div>

      {/* Editorial Georgia Serif preview of the currently selected chapter */}
      <div className="spotlight-title-group stage-title-group" key={`ch-head-${selectedChapter}-${difficulty}`}>
        <h1 className="stage-hero-title">{activeContent.name}</h1>
        <div className="stage-hero-subtitle">
          {activeContent.bossTitle ?? 'Demon Boss'} · {activePlan.length} Waves + Boss · {activeFoes} foes
        </div>
      </div>

      {/* Minimal underline difficulty tabs */}
      <div className="stage-diff-tabs" role="group" aria-label="Campaign difficulty">
        {DIFFICULTY_ORDER.map((diffId) => {
          const cfg = DIFFICULTY_CONFIG[diffId];
          const unlocked = isDifficultyUnlocked(chapterStars, diffId);
          const active = difficulty === diffId;
          const reqCurrent = diffId === 'normal'
            ? clearedCountFor(chapterStars, 'easy')
            : diffId === 'hell'
              ? easyThreeStarCount + normalThreeStarCount
              : STORY_CHAPTERS;
          const reqTotal = diffId === 'hell' ? STORY_CHAPTERS * 2 : STORY_CHAPTERS;
          const tip = unlocked
            ? `${cfg.label} · HP ${Math.round(cfg.enemyHpMul * 100)}% · DMG ${Math.round(cfg.enemyDmgMul * 100)}%`
            : `${cfg.unlockHint} (${reqCurrent}/${reqTotal}${diffId === 'hell' ? ' ★★★' : ' cleared'})`;
          return (
            <button
              key={diffId}
              type="button"
              data-difficulty={diffId}
              data-sfx="toggle"
              disabled={!unlocked}
              aria-pressed={active}
              title={tip}
              className={`stage-diff-tab${active ? ' active' : ''}${!unlocked ? ' is-locked' : ''}`}
              style={active ? ({ '--tab-accent': cfg.color } as React.CSSProperties) : undefined}
              onClick={() => onSelectDifficulty(diffId)}
            >
              {!unlocked && <LockGlyph className="stage-diff-lock-svg" />}
              <span>{cfg.label}</span>
              <span className="stage-diff-prog">
                {unlocked ? `${totalStarsFor(chapterStars, diffId)}/${STORY_CHAPTERS * 3}` : `${reqCurrent}/${reqTotal}`}
              </span>
            </button>
          );
        })}
      </div>

      {/* Clean, dramatic 2×3 boss-art tiles (no heavy card chrome, no truncation) */}
      <div className="stage-grid" role="listbox" aria-label="Chapters">
        {CHAPTERS.map((chapter) => {
          const content = stageContentFor(chapter);
          const backdrop = backdropForStage(chapter, 'story');
          const unlocked = isChapterUnlocked(chapterStars, difficulty, chapter);
          const stars = chapterStars[difficulty]?.[chapter] ?? 0;
          const isSelected = selectedChapter === chapter;

          return (
            <button
              key={chapter}
              type="button"
              role="option"
              aria-selected={isSelected}
              disabled={!unlocked}
              data-chapter={chapter}
              data-sfx="toggle"
              title={unlocked ? `Chapter ${chapter}: ${content.name}` : `Clear Chapter ${chapter - 1} on ${diffCfg.label} to unlock`}
              className={`stage-card${isSelected ? ' is-selected' : ''}${!unlocked ? ' is-locked' : ''}`}
              onClick={() => {
                if (!unlocked) return;
                onSelectChapter(chapter);
              }}
              onDoubleClick={() => {
                if (!unlocked) return;
                onStartChapter(chapter);
              }}
            >
              <img
                className="stage-card-bg"
                src={assetUrl(backdrop.file)}
                alt=""
                loading="lazy"
                draggable={false}
              />
              <div className="stage-card-scrim" aria-hidden="true" />
              <BossPortrait bossId={content.boss} assets={assets} />

              <div className="stage-card-top">
                <span className="stage-card-roman">{ROMAN[chapter - 1] ?? chapter}</span>
                <span className="stage-card-stars" aria-label={`${stars} of 3 stars`}>
                  {[1, 2, 3].map((n) => (
                    <span key={n} className={n <= stars ? 'star-filled' : 'star-empty'}>★</span>
                  ))}
                </span>
              </div>

              {!unlocked && (
                <div className="stage-card-lock-overlay" aria-hidden="true">
                  <LockGlyph className="stage-card-lock-svg" />
                  <span className="stage-card-lock-text">Ch {chapter - 1}</span>
                </div>
              )}

              <div className="stage-card-foot">
                <span className="stage-card-name">{SHORT_CHAPTER_NAMES[chapter] ?? content.name}</span>
              </div>
            </button>
          );
        })}

        {/* The Story's seventh step. It is not a chapter of the sim — it is where
            Chapter VI ends — so it sits in the same grid, in the same voice, and
            opens the gauntlet on the difficulty tab currently selected. */}
        {(() => {
          const abyssOpen = isAbyssPlayable(chapterStars, difficulty);
          const best = abyssBestTime > 0 ? ` · best ${bestTime(abyssBestTime)}` : '';
          return (
            <button
              type="button"
              role="option"
              aria-selected={false}
              disabled={!abyssOpen}
              data-chapter="abyss"
              data-sfx="toggle"
              title={abyssOpen
                ? `Chapter VII: The Abyss — ${ABYSS_WAVE_COUNT} waves, then Sovereign Kurokage on ${diffCfg.label}${best}`
                : `Earn ★★ on all ${STORY_CHAPTERS} chapters on ${diffCfg.label} to open the Abyss`}
              className={`stage-card is-abyss${!abyssOpen ? ' is-locked' : ''}`}
              onClick={() => {
                if (!abyssOpen) return;
                onEnterAbyss();
              }}
            >
              <img
                className="stage-card-bg"
                src={assetUrl(BACKGROUNDS.throneOfSixSeals.file)}
                alt=""
                loading="lazy"
                draggable={false}
              />
              <div className="stage-card-scrim" aria-hidden="true" />
              <img
                className="stage-card-abyss-crest"
                src={ABYSS_CREST_SRC}
                alt=""
                draggable={false}
                aria-hidden="true"
              />

              <div className="stage-card-top">
                <span className="stage-card-roman">VII</span>
                <span className="stage-card-abyss-tag">Finale</span>
              </div>

              {!abyssOpen && (
                <div className="stage-card-lock-overlay" aria-hidden="true">
                  <LockGlyph className="stage-card-lock-svg" />
                  <span className="stage-card-lock-text">★★ All</span>
                </div>
              )}

              <div className="stage-card-foot">
                <span className="stage-card-name">The Abyss</span>
                <span className="stage-card-abyss-note">
                  {abyssOpen
                    ? `${ABYSS_WAVE_COUNT} minified lords · Kurokage · ${diffCfg.label}${best}`
                    : `Locked · ★★ all ${STORY_CHAPTERS} chapters (${diffCfg.label})`}
                </span>
              </div>
            </button>
          );
        })()}
      </div>

      {/* Minimal silhouette progress bar matching Hero Dossier stat tracks */}
      <div className="stage-unlock-row">
        {nextDiffId ? (
          nextUnlocked ? (
            <span className="stage-unlock-label" style={{ color: DIFFICULTY_CONFIG[nextDiffId].color }}>
              ✓ {DIFFICULTY_CONFIG[nextDiffId].label} Mode Unlocked
            </span>
          ) : (
            <>
              <span className="stage-unlock-label">
                {nextDiffId === 'normal' ? 'Clear → Normal' : '3★ Easy & Normal → Hell'}
              </span>
              <span className="stage-unlock-track">
                <span
                  className="stage-unlock-fill"
                  style={{
                    width: `${Math.round((nextReqCurrent / nextReqTotal) * 100)}%`,
                    background: `linear-gradient(90deg, ${DIFFICULTY_CONFIG[nextDiffId].color}99, ${DIFFICULTY_CONFIG[nextDiffId].color})`,
                  }}
                />
              </span>
              <span className="stage-unlock-val" style={{ color: DIFFICULTY_CONFIG[nextDiffId].color }}>
                {nextReqCurrent} / {nextReqTotal}
              </span>
            </>
          )
        ) : (
          <span className="stage-unlock-label" style={{ color: diffCfg.color }}>
            Hell Mastery · {threeStarCount} / {STORY_CHAPTERS} Chapters ★★★
          </span>
        )}
      </div>
    </div>
  );
}
