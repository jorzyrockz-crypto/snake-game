import { useState } from 'react';
import type { AudioManager } from '../audio';
import { assetUrl } from '../game/assets';
import { CurrencyIcon } from './CurrencyIcon';
import { PlayerTitleBadge } from './PlayerTitleBadge';
import {
  SHRINE_MEDAL_CATALOG,
  TITLE_CATALOG,
  isTitleUnlocked,
  resolveEquippedMedal,
  resolveEquippedTitle,
} from '../game/titles';
import {
  getMissionSnapshots,
  sanitizeMissionsState,
  unclaimedMissionsCount,
  type MissionTab,
} from '../game/missions';
import type { SaveData } from '../game/types';
import '../styles/editorial-missions.css';

export interface MissionsOverlayProps {
  save: SaveData;
  audio: AudioManager;
  onClaim: (missionId: string) => void;
  onClaimAll: () => void;
  onRerollDaily: () => void;
  onEquipTitle?: (titleId: string | null) => void;
  onEquipMedal?: (medalPath: string | null) => void;
  onClose: () => void;
}

type OverlayTab = MissionTab | 'titles';

const TABS: readonly { id: OverlayTab; label: string }[] = [
  { id: 'daily', label: 'Daily' },
  { id: 'story', label: 'Story & Modes' },
  { id: 'heroes', label: 'Heroes' },
  { id: 'feats', label: 'Feats' },
  { id: 'titles', label: 'Titles' },
];

const SHRINE_MEDALS = Array.from({ length: 8 }, (_, i) => `ui/medal-shrine-${i + 1}.webp`);

const CHAPTER_FILTERS: readonly { id: 'all' | 'modes' | number; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 1, label: 'Ch I' },
  { id: 2, label: 'Ch II' },
  { id: 3, label: 'Ch III' },
  { id: 4, label: 'Ch IV' },
  { id: 5, label: 'Ch V' },
  { id: 6, label: 'Ch VI' },
  { id: 'modes', label: 'Modes' },
];

export function MissionsOverlay({
  save,
  audio,
  onClaim,
  onClaimAll,
  onRerollDaily,
  onEquipTitle,
  onEquipMedal,
  onClose,
}: MissionsOverlayProps) {
  const [activeTab, setActiveTab] = useState<OverlayTab>('daily');
  const [diffFilter, setDiffFilter] = useState<'all' | 'easy' | 'normal' | 'hell'>(save.difficulty);
  const [chapterFilter, setChapterFilter] = useState<'all' | 'modes' | number>('all');
  const m = sanitizeMissionsState(save.missions);
  const equippedTitle = resolveEquippedTitle(save);
  const equippedMedal = resolveEquippedMedal(save);
  const readyCount = unclaimedMissionsCount(save);
  const rawSnapshots = activeTab === 'titles' ? [] : getMissionSnapshots(save, activeTab);
  const tierSnapshots = activeTab === 'story' && diffFilter !== 'all'
    ? rawSnapshots.filter((s) => !s.def.difficulty || s.def.difficulty === diffFilter)
    : rawSnapshots;
  const snapshots = activeTab === 'story' && chapterFilter !== 'all'
    ? tierSnapshots.filter((s) => (
      chapterFilter === 'modes'
        ? s.def.chapter === undefined
        : s.def.chapter === chapterFilter
    ))
    : tierSnapshots;

  const handleClaim = (id: string) => {
    audio.playLevelUp();
    onClaim(id);
  };

  const handleClaimAll = () => {
    if (readyCount <= 0) return;
    audio.playLevelUp();
    onClaimAll();
  };

  return (
    <div className="miss-backdrop" role="dialog" aria-modal="true" aria-label="Missions and Bounties">
      <div className="miss-panel">
        {/* Header */}
        <header className="miss-header">
          <div>
            <div className="miss-kicker">SHADOW BREATH · GUILD BOARD</div>
            <h2 className="miss-title">Missions &amp; Medals</h2>
          </div>

          <div className="miss-header-meta">
            <span className="miss-essence-pill ui-currency-inline" title="Demon Essence">
              <CurrencyIcon kind="essence" size={16} />
              {m.essence.toLocaleString()} Essence
            </span>
            <span className="miss-medal-pill" title="Shrine Medals Collected">
              ♛ {m.unlockedMedals.length}/8 Medals
            </span>
            {readyCount > 0 && (
              <button
                type="button"
                className="miss-claim-all-btn"
                data-sfx="custom"
                onClick={handleClaimAll}
              >
                Claim All ({readyCount})
              </button>
            )}
            <button
              type="button"
              className="miss-close-btn"
              data-sfx="toggle"
              aria-label="Close Missions"
              onClick={onClose}
            >
              ✕
            </button>
          </div>
        </header>

        {/* Tabs */}
        <div className="miss-tabs" role="tablist" aria-label="Mission categories">
          {TABS.map((tab) => {
            const tabReady = tab.id === 'titles' ? 0 : getMissionSnapshots(save, tab.id).filter((s) => s.complete && !s.claimed).length;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                data-sfx="toggle"
                aria-selected={activeTab === tab.id}
                className={`miss-tab${activeTab === tab.id ? ' is-active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
              >
                <span>{tab.label}</span>
                {tabReady > 0 && <span className="miss-tab-dot">{tabReady}</span>}
              </button>
            );
          })}
          {activeTab === 'daily' && (
            <button
              type="button"
              className="miss-reroll-btn"
              data-sfx="toggle"
              disabled={m.daily.rerollCount >= 1}
              onClick={onRerollDaily}
              title={m.daily.rerollCount >= 1 ? 'Free reroll used today' : 'Reroll today’s 3 hunts once for free'}
            >
              {m.daily.rerollCount >= 1 ? 'Rerolled Today' : '↻ Free Reroll (1)'}
            </button>
          )}
        </div>

        {/* Content */}
        <div className="miss-body">
          {activeTab === 'story' && (
            <>
              <div className="miss-diff-filters" role="group" aria-label="Filter story missions by difficulty">
                {(['all', 'easy', 'normal', 'hell'] as const).map((tier) => (
                  <button
                    key={tier}
                    type="button"
                    data-sfx="toggle"
                    className={`miss-diff-pill${diffFilter === tier ? ' is-active' : ''}`}
                    aria-pressed={diffFilter === tier}
                    onClick={() => setDiffFilter(tier)}
                  >
                    {tier === 'all' ? 'All Tiers' : tier.toUpperCase()}
                  </button>
                ))}
              </div>
              <div className="miss-chapter-filters" role="group" aria-label="Filter story missions by chapter">
                {CHAPTER_FILTERS.map((cf) => {
                  const hasReady = tierSnapshots.some((s) => {
                    if (!s.complete || s.claimed) return false;
                    if (cf.id === 'all') return true;
                    if (cf.id === 'modes') return s.def.chapter === undefined;
                    return s.def.chapter === cf.id;
                  });
                  return (
                    <button
                      key={String(cf.id)}
                      type="button"
                      data-sfx="toggle"
                      className={`miss-chapter-pill${chapterFilter === cf.id ? ' is-active' : ''}`}
                      aria-pressed={chapterFilter === cf.id}
                      onClick={() => setChapterFilter(cf.id)}
                    >
                      <span>{cf.label}</span>
                      {hasReady && <span className="miss-pill-ready-dot" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
              <div className="miss-medals-shelf" aria-label="Shrine Medals collection">
                {SHRINE_MEDALS.map((path, idx) => {
                  const earned = m.unlockedMedals.includes(path);
                  const isEquipped = equippedMedal?.path === path;
                  const meta = SHRINE_MEDAL_CATALOG[idx];
                  return (
                    <button
                      key={path}
                      type="button"
                      disabled={!earned || !onEquipMedal}
                      className={`miss-medal-slot${earned ? ' is-earned' : ''}${isEquipped ? ' is-equipped' : ''}`}
                      title={
                        earned
                          ? `${meta?.name ?? `Medal #${idx + 1}`}${isEquipped ? ' (Equipped — click to unequip)' : ' — click to showcase'}`
                          : `${meta?.name ?? `Medal #${idx + 1}`} Locked — ${meta?.hint ?? ''}`
                      }
                      aria-pressed={isEquipped}
                      data-sfx="toggle"
                      onClick={() => {
                        if (!earned || !onEquipMedal) return;
                        audio.click('soft');
                        onEquipMedal(isEquipped ? null : path);
                      }}
                    >
                      <img src={assetUrl(path)} alt={meta?.name ?? `Shrine Medal ${idx + 1}`} />
                      {isEquipped && <span className="miss-medal-equipped-dot" aria-hidden="true">✓</span>}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {activeTab === 'titles' ? (
            <div className="miss-titles-view">
              <div className="miss-title-preview">
                <span className="miss-title-preview-label">Active Showcase</span>
                <PlayerTitleBadge
                  medalPath={equippedMedal?.path}
                  titleLabel={equippedTitle?.label ?? 'No Title Equipped'}
                  accent={equippedTitle?.accent}
                  size="md"
                />
              </div>
              <div className="miss-titles-grid">
                {TITLE_CATALOG.map((entry) => {
                  const unlocked = isTitleUnlocked(save, entry);
                  const isEquipped = equippedTitle?.id === entry.id;
                  return (
                    <article
                      key={entry.id}
                      className={`miss-title-card${unlocked ? ' is-unlocked' : ' is-locked'}${isEquipped ? ' is-equipped' : ''}`}
                    >
                      <div className="miss-title-card-meta">
                        <strong style={unlocked ? { color: entry.accent } : undefined}>{entry.label}</strong>
                        <span className="miss-title-card-hint">{entry.hint}</span>
                      </div>
                      {unlocked && onEquipTitle ? (
                        <button
                          type="button"
                          className={`miss-title-equip-btn${isEquipped ? ' is-active' : ''}`}
                          data-sfx="toggle"
                          onClick={() => {
                            audio.click('soft');
                            onEquipTitle(isEquipped ? null : entry.id);
                          }}
                        >
                          {isEquipped ? 'Equipped' : 'Equip'}
                        </button>
                      ) : (
                        <span className="miss-title-lock">Locked</span>
                      )}
                    </article>
                  );
                })}
              </div>
            </div>
          ) : (
          <div className="miss-list">
            {snapshots.map(({ def, progress, complete, claimed }) => {
              const pct = Math.min(100, Math.round((progress / Math.max(1, def.target)) * 100));
              return (
                <article
                  key={def.id}
                  className={`miss-card${complete && !claimed ? ' is-ready' : ''}${claimed ? ' is-claimed' : ''}`}
                >
                  {def.icon && (
                    <img
                      className="miss-card-icon"
                      src={assetUrl(def.icon)}
                      alt=""
                      aria-hidden="true"
                    />
                  )}
                  <div className="miss-card-main">
                    <div className="miss-card-top">
                      <h3 className="miss-card-title">
                        {def.chapter && def.episodePart && (
                          <span className={`miss-stage-badge${def.episodePart === 3 ? ' is-boss' : ''}`}>
                            {def.chapter}-{def.episodePart}{def.episodePart === 3 ? ' ♛' : ''}
                          </span>
                        )}
                        {def.title}
                      </h3>
                      <span className="miss-card-reward ui-currency-inline">
                        <CurrencyIcon kind="essence" size={13} /> +{def.reward.essence}
                        {def.reward.medal ? ' · Medal' : ''}
                        {def.reward.title ? ` · "${def.reward.title}"` : ''}
                      </span>
                    </div>
                    <p className="miss-card-desc">{def.description}</p>
                    <div className="miss-progress-row">
                      <span className="miss-progress-track">
                        <span className="miss-progress-fill" style={{ width: `${pct}%` }} />
                      </span>
                      <span className="miss-progress-num">{progress}/{def.target}</span>
                    </div>
                  </div>
                  <div className="miss-card-action">
                    {claimed ? (
                      <span className="miss-claimed-stamp">✓ Claimed</span>
                    ) : complete ? (
                      <button
                        type="button"
                        className="miss-claim-btn"
                        data-sfx="custom"
                        onClick={() => handleClaim(def.id)}
                      >
                        Claim
                      </button>
                    ) : (
                      <span className="miss-pending-label">{pct}%</span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
          )}
        </div>
      </div>
    </div>
  );
}
