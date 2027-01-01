import { useEffect, useRef, useState } from 'react';
import { CHARACTERS } from '../game/config';
import { heroLevelBonuses } from '../game/heroLevel';
import {
  STAT_MAX_RANK,
  STAT_SOFT_CAP_RANK,
  STAT_UPGRADE_IDS,
  STAT_UPGRADE_SPECS,
  emptyAllocation,
  formatStatBonus,
  statBonusPct,
  totalAllocatedPoints,
  type HeroStatAllocation,
  type StatUpgradeId,
} from '../game/statUpgrades';
import type { CharacterId } from '../game/types';
import { IN_APP_BACK_EVENT } from './TouchSafeguardHost';
import '../styles/editorial-settings.css';

interface StatsAllocationOverlayProps {
  char: CharacterId;
  initial: HeroStatAllocation;
  totalPoints: number;
  heroLevel?: number;
  onConfirm: (next: HeroStatAllocation) => void;
  onClose: () => void;
  onClickSfx?: (variant?: 'soft' | 'toggle' | 'danger') => void;
}

export function StatsAllocationOverlay({
  char,
  initial,
  totalPoints,
  heroLevel = 1,
  onConfirm,
  onClose,
  onClickSfx,
}: StatsAllocationOverlayProps) {
  const hero = CHARACTERS[char];
  const levelBonuses = heroLevelBonuses(heroLevel);
  const [draft, setDraft] = useState<HeroStatAllocation>(() => ({ ...initial }));
  const doneRef = useRef<HTMLButtonElement>(null);

  const spent = totalAllocatedPoints(draft);
  const remaining = Math.max(0, totalPoints - spent);
  const dirty = STAT_UPGRADE_IDS.some((id) => draft[id] !== initial[id]);

  useEffect(() => {
    doneRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    const onBack = (event: Event) => {
      event.preventDefault();
      onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener(IN_APP_BACK_EVENT, onBack, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener(IN_APP_BACK_EVENT, onBack, true);
    };
  }, [onClose]);

  const adjust = (id: StatUpgradeId, delta: 1 | -1) => {
    setDraft((prev) => {
      const current = prev[id];
      const next = current + delta;
      if (next < 0 || next > STAT_MAX_RANK) return prev;
      if (delta === 1 && totalAllocatedPoints(prev) >= totalPoints) return prev;
      onClickSfx?.('toggle');
      return { ...prev, [id]: next };
    });
  };

  const resetDraft = () => {
    if (spent === 0) return;
    onClickSfx?.('danger');
    setDraft(emptyAllocation());
  };

  const commit = () => {
    onClickSfx?.('soft');
    onConfirm(draft);
    onClose();
  };

  const previewValue = (id: StatUpgradeId, rank: number): string => {
    const mult = 1 + statBonusPct(id, rank);
    if (id === 'hp') return String(Math.round((hero.hp + levelBonuses.hpBonus) * mult));
    if (id === 'attack') return String(Math.round(hero.damage * levelBonuses.atkMult * mult));
    if (id === 'speed') return String(Math.round(hero.speed * mult));
    if (id === 'crit') {
      const base = char === 'asta' ? 8 : 0;
      return `${base + Math.round(statBonusPct('crit', rank) * 100)}%`;
    }
    return `${Math.round(mult * 100)}%`;
  };

  return (
    <div
      className="title-modal-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="title-modal title-modal-editorial"
        role="dialog"
        aria-modal="true"
        aria-labelledby="stats-alloc-title"
        style={{ maxWidth: 680 }}
      >
        <div className="settings-header">
          <div>
            <p className="settings-kicker" style={{ color: hero.color }}>
              {hero.name} · Stat Allocation
            </p>
            <h2 id="stats-alloc-title">Spirit Points</h2>
          </div>
          <button
            ref={doneRef}
            type="button"
            className="settings-done-link"
            data-sfx="toggle"
            onClick={onClose}
          >
            Close
          </button>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
            padding: '10px 0 14px',
            borderBottom: '1px solid rgba(255,255,255,0.1)',
            fontSize: 13,
            color: '#cbd5e1',
          }}
        >
          <span>
            Unspent:{' '}
            <strong style={{ color: remaining > 0 ? '#fde68a' : '#94a3b8', fontSize: 16 }}>
              {remaining}
            </strong>{' '}
            <span style={{ color: '#64748b' }}>/ {totalPoints} pts</span>
          </span>
          <span style={{ fontSize: 11, color: '#94a3b8' }}>
            Soft cap at rank {STAT_SOFT_CAP_RANK} · free reset anytime
          </span>
        </div>

        <div className="settings-body" style={{ paddingTop: 6 }}>
          {STAT_UPGRADE_IDS.map((id) => {
            const spec = STAT_UPGRADE_SPECS[id];
            const committedRank = initial[id];
            const rank = draft[id];
            const changed = rank !== committedRank;
            const pastSoft = rank >= STAT_SOFT_CAP_RANK && rank < STAT_MAX_RANK;
            const maxed = rank >= STAT_MAX_RANK;
            return (
              <div
                key={id}
                className="audio-row"
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'minmax(130px, 1.3fr) minmax(140px, 1.4fr) auto',
                  alignItems: 'center',
                  gap: 14,
                  padding: '12px 0',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                    <strong style={{ color: '#f8fafc', fontSize: 15 }}>{spec.label}</strong>
                    <span style={{ fontSize: 11, color: spec.accent, fontWeight: 700, letterSpacing: '0.1em' }}>
                      {spec.shortLabel}
                    </span>
                  </div>
                  <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>{spec.description}</div>
                </div>

                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: 6 }}>
                    {Array.from({ length: STAT_MAX_RANK }, (_, idx) => {
                      const active = idx < rank;
                      const isSoftMarker = idx === STAT_SOFT_CAP_RANK - 1;
                      return (
                        <span
                          key={idx}
                          style={{
                            flex: 1,
                            height: 6,
                            borderRadius: 2,
                            background: active ? spec.accent : 'rgba(255,255,255,0.12)',
                            borderRight: isSoftMarker ? '2px solid rgba(253,230,138,0.65)' : undefined,
                            opacity: active && idx >= STAT_SOFT_CAP_RANK ? 0.72 : 1,
                          }}
                        />
                      );
                    })}
                  </div>
                  <div style={{ fontSize: 12, color: '#cbd5e1', display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                    <span>
                      {changed ? (
                        <>
                          <span style={{ color: '#94a3b8' }}>{previewValue(id, committedRank)}</span>
                          {' → '}
                          <strong style={{ color: '#fde68a' }}>{previewValue(id, rank)}</strong>
                        </>
                      ) : (
                        <strong>{previewValue(id, rank)}</strong>
                      )}
                    </span>
                    <span style={{ fontSize: 11, color: maxed ? '#fde68a' : pastSoft ? '#fbbf24' : spec.accent }}>
                      {formatStatBonus(id, rank)}
                      {maxed ? ' MAX' : pastSoft ? ' (soft)' : ''}
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <button
                    type="button"
                    data-sfx="none"
                    disabled={rank <= 0}
                    aria-label={`Decrease ${spec.label}`}
                    onClick={() => adjust(id, -1)}
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 6,
                      border: '1px solid rgba(255,255,255,0.18)',
                      background: rank <= 0 ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.1)',
                      color: rank <= 0 ? '#475569' : '#f8fafc',
                      fontSize: 18,
                      cursor: rank <= 0 ? 'not-allowed' : 'pointer',
                    }}
                  >
                    −
                  </button>
                  <span style={{ minWidth: 20, textAlign: 'center', fontWeight: 700, color: '#f8fafc' }}>{rank}</span>
                  <button
                    type="button"
                    data-sfx="none"
                    disabled={rank >= STAT_MAX_RANK || remaining <= 0}
                    aria-label={`Increase ${spec.label}`}
                    onClick={() => adjust(id, 1)}
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 6,
                      border: `1px solid ${rank >= STAT_MAX_RANK || remaining <= 0 ? 'rgba(255,255,255,0.12)' : spec.accent}`,
                      background: rank >= STAT_MAX_RANK || remaining <= 0 ? 'rgba(255,255,255,0.04)' : 'rgba(253,230,138,0.12)',
                      color: rank >= STAT_MAX_RANK || remaining <= 0 ? '#475569' : '#fde68a',
                      fontSize: 18,
                      cursor: rank >= STAT_MAX_RANK || remaining <= 0 ? 'not-allowed' : 'pointer',
                    }}
                  >
                    +
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            marginTop: 18,
            paddingTop: 14,
            borderTop: '1px solid rgba(255,255,255,0.1)',
          }}
        >
          <button
            type="button"
            className="audio-toggle"
            data-sfx="none"
            disabled={spent === 0}
            onClick={resetDraft}
            style={{ opacity: spent === 0 ? 0.45 : 1, minHeight: 40 }}
          >
            Reset All
          </button>
          <div style={{ display: 'flex', gap: 10 }}>
            <button
              type="button"
              className="audio-toggle"
              data-sfx="toggle"
              onClick={onClose}
              style={{ minHeight: 40 }}
            >
              Cancel
            </button>
            <button
              type="button"
              className="audio-toggle is-on"
              data-sfx="none"
              disabled={!dirty}
              onClick={commit}
              style={{
                minHeight: 40,
                padding: '0 18px',
                opacity: dirty ? 1 : 0.5,
                cursor: dirty ? 'pointer' : 'not-allowed',
              }}
            >
              Confirm
            </button>
          </div>
        </div>

        <p className="settings-foot-note">
          Points are shared per hero and earned by clearing Story chapters ({totalPoints} unlocked). Resets are always free.
        </p>
      </div>
    </div>
  );
}
