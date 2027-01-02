import { useMemo, useState } from 'react';
import { CHARACTERS } from '../game/config';
import { CurrencyIcon } from './CurrencyIcon';
import {
  ARENA_RULES,
  ARENA_TIERS,
  decodeDuelCode,
  duelCodeFromBuild,
  generateArenaRivals,
  tierForTrophies,
  type ArenaRivalProfile,
  type ArenaRuleset,
  type ArenaSaveState,
} from '../game/arena';
import type { CharacterId } from '../game/types';
import type { AudioManager } from '../audio';
import '../styles/editorial-arena.css';

interface ArenaOverlayProps {
  heroId: CharacterId;
  arenaSave: ArenaSaveState;
  audio?: AudioManager | null;
  onSetRuleset: (ruleset: ArenaRuleset) => void;
  onChallenge: (rival: ArenaRivalProfile, ranked: boolean) => void;
  onClaimTier: (tierId: ArenaSaveState['claimedTierRewards'][number]) => void;
  onClose: () => void;
  initialDuelCode?: string;
}

export function ArenaOverlay({
  heroId,
  arenaSave,
  audio,
  onSetRuleset,
  onChallenge,
  onClaimTier,
  onClose,
  initialDuelCode = '',
}: ArenaOverlayProps) {
  const [seed, setSeed] = useState(() => Math.floor(Date.now() / 60000));
  const [ranked, setRanked] = useState(arenaSave.dailyTickets > 0);
  const [codeInput, setCodeInput] = useState(initialDuelCode);
  const [codeStatus, setCodeStatus] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const tierStatus = useMemo(() => tierForTrophies(arenaSave.trophies), [arenaSave.trophies]);
  const rivals = useMemo(
    () => generateArenaRivals(arenaSave.trophies, seed),
    [arenaSave.trophies, seed],
  );
  const myDuelCode = useMemo(
    () => duelCodeFromBuild(heroId, arenaSave.trophies),
    [heroId, arenaSave.trophies],
  );

  const claimableTiers = ARENA_TIERS.filter(
    (t) => arenaSave.trophies >= t.minTrophies && !arenaSave.claimedTierRewards.includes(t.id) && (t.marksReward > 0 || t.essenceReward > 0),
  );

  const canPlayRanked = ranked && arenaSave.dailyTickets > 0;

  const handleCopyCode = async () => {
    audio?.click('soft');
    try {
      await navigator.clipboard.writeText(myDuelCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCodeStatus(`Copy this code: ${myDuelCode}`);
    }
  };

  const handleLaunchCode = () => {
    audio?.click();
    const decoded = decodeDuelCode(codeInput);
    if (!decoded) {
      setCodeStatus('Invalid or corrupted Duel Code. Expected format: SB1...');
      return;
    }
    setCodeStatus(null);
    onChallenge(decoded, false);
  };

  return (
    <div className="arena-backdrop" role="dialog" aria-modal="true" aria-label="Shadow Arena">
      <div className="arena-shell">
        <header className="arena-header">
          <div>
            <p className="arena-eyebrow">SHADOW ARENA · ASYNC 1V1</p>
            <h2 className="arena-title">
              <span className="arena-tier-dot" style={{ background: tierStatus.tier.color }} />
              {tierStatus.tier.label} Division
            </h2>
          </div>
          <div className="arena-header-stats">
            <div className="arena-stat-pill">
              <span className="arena-stat-label">Trophies</span>
              <span className="arena-stat-val">{arenaSave.trophies}</span>
            </div>
            <div className="arena-stat-pill">
              <span className="arena-stat-label">Marks</span>
              <span className="arena-stat-val arena-gold ui-currency-inline">
                <CurrencyIcon kind="marks" size={16} />
                {arenaSave.marks}
              </span>
            </div>
            <div className="arena-stat-pill">
              <span className="arena-stat-label">Tickets</span>
              <span className="arena-stat-val">
                {arenaSave.dailyTickets}/{ARENA_RULES.dailyTicketsMax}
              </span>
            </div>
            <button type="button" className="arena-close" onClick={onClose} aria-label="Close Arena">
              ×
            </button>
          </div>
        </header>

        <div className="arena-progress-row">
          <div className="arena-progress-bar">
            <div
              className="arena-progress-fill"
              style={{
                width: `${Math.round(tierStatus.progress * 100)}%`,
                background: tierStatus.tier.color,
              }}
            />
          </div>
          <span className="arena-progress-meta">
            {tierStatus.nextTier
              ? `${arenaSave.trophies} / ${tierStatus.nextTier.minTrophies} to ${tierStatus.nextTier.label}`
              : 'Peak Division Reached'}
            {arenaSave.streak > 0 ? ` · ${arenaSave.streak} Win Streak` : ''}
            {` · ${arenaSave.wins}W / ${arenaSave.losses}L`}
          </span>
        </div>

        <div className="arena-controls">
          <div className="arena-segmented" role="group" aria-label="Arena ruleset">
            <button
              type="button"
              className={`arena-seg-btn ${arenaSave.ruleset === 'equalized' ? 'is-active' : ''}`}
              onClick={() => {
                audio?.click('soft');
                onSetRuleset('equalized');
              }}
            >
              Equalized
            </button>
            <button
              type="button"
              className={`arena-seg-btn ${arenaSave.ruleset === 'softCapped' ? 'is-active' : ''}`}
              onClick={() => {
                audio?.click('soft');
                onSetRuleset('softCapped');
              }}
            >
              Soft-Capped
            </button>
          </div>

          <div className="arena-segmented" role="group" aria-label="Queue mode">
            <button
              type="button"
              className={`arena-seg-btn ${ranked ? 'is-active' : ''}`}
              onClick={() => {
                audio?.click('soft');
                setRanked(true);
              }}
            >
              Ranked
            </button>
            <button
              type="button"
              className={`arena-seg-btn ${!ranked ? 'is-active' : ''}`}
              onClick={() => {
                audio?.click('soft');
                setRanked(false);
              }}
            >
              Sparring
            </button>
          </div>

          <button
            type="button"
            className="arena-refresh-btn"
            onClick={() => {
              audio?.click('soft');
              setSeed((s) => s + 1);
            }}
          >
            Refresh Rivals
          </button>
        </div>

        {claimableTiers.length > 0 && (
          <div className="arena-claims">
            {claimableTiers.map((tier) => (
              <div key={tier.id} className="arena-claim-row">
                <span className="ui-currency-inline">
                  <strong style={{ color: tier.color }}>{tier.label}</strong> milestone unlocked
                  {' — '}
                  <CurrencyIcon kind="marks" size={13} /> +{tier.marksReward}
                  {' · '}
                  <CurrencyIcon kind="essence" size={13} /> +{tier.essenceReward}
                </span>
                <button
                  type="button"
                  className="arena-claim-btn"
                  data-sfx="custom"
                  onClick={() => {
                    audio?.uiCue('purchase');
                    onClaimTier(tier.id);
                  }}
                >
                  Claim
                </button>
              </div>
            ))}
          </div>
        )}

        <section className="arena-rivals-grid" aria-label="Available rivals">
          {rivals.map((rival) => {
            const hero = CHARACTERS[rival.heroId];
            return (
              <article key={rival.id} className="arena-rival-card">
                <div className="arena-rival-top">
                  <span className="arena-rival-tag">{rival.note}</span>
                  <span className={`arena-diff-badge is-${rival.difficulty}`}>{rival.difficulty}</span>
                </div>
                <h3 className="arena-rival-name">{rival.label}</h3>
                <p className="arena-rival-sub">
                  {hero.className} · {rival.aiStyle} AI
                </p>
                <div className="arena-rival-meta">
                  <span>{rival.trophies} trophies</span>
                  <span>{canPlayRanked ? 'Ranked' : 'Unranked'}</span>
                </div>
                <button
                  type="button"
                  className="arena-challenge-btn"
                  onClick={() => {
                    audio?.click();
                    onChallenge(rival, canPlayRanked);
                  }}
                >
                  {canPlayRanked ? 'Challenge Rival' : 'Spar (No Risk)'}
                </button>
              </article>
            );
          })}
        </section>

        <section className="arena-code-panel">
          <div className="arena-code-head">
            <div>
              <h3 className="arena-code-title">Shareable Duel Code</h3>
              <p className="arena-code-sub">
                Challenge friends asynchronously using your {CHARACTERS[heroId].name} build snapshot.
              </p>
            </div>
            <button type="button" className="arena-copy-btn" onClick={handleCopyCode}>
              {copied ? 'Copied!' : 'Copy My Code'}
            </button>
          </div>
          <div className="arena-code-input-row">
            <input
              type="text"
              className="arena-code-input"
              placeholder="Paste SB1... Duel Code here"
              value={codeInput}
              onChange={(e) => {
                setCodeInput(e.target.value);
                setCodeStatus(null);
              }}
            />
            <button type="button" className="arena-launch-code-btn" onClick={handleLaunchCode}>
              Challenge Code
            </button>
          </div>
          {codeStatus && <p className="arena-code-status">{codeStatus}</p>}
        </section>
      </div>
    </div>
  );
}
