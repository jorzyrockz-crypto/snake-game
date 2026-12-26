import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { AssetLibrary } from '../game/assets';
import { CHARACTERS, stageContentFor } from '../game/config';
import { drawCharacterPreview } from '../game/renderer';
import type { CharacterId, GameMode, RunStats } from '../game/types';

interface ResultsScreenProps {
  char: CharacterId;
  mode: GameMode;
  stage: number;
  victory: boolean;
  /** True when the whole story campaign was cleared (no next stage exists). */
  finalVictory: boolean;
  stats: RunStats;
  level: number;
  maxHp: number;
  xp: number;
  nextXp: number;
  /** Kills required by this stage (boss included) — for bar scaling/subtext. */
  stageGoal: number;
  assets: AssetLibrary;
  onReturnCamp: () => void;
  onReplay: () => void;
  onNextStage?: () => void;
  survivalBestScore?: number;
  survivalBestWave?: number;
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function formatTime(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

function formatNumber(value: number): string {
  return Math.round(value).toLocaleString('en-US');
}

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined'
    && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Subtly counts 0 → target with an ease-out curve (numbers on the results screen). */
function useCountUp(target: number, delayMs = 0, durationMs = 900): number {
  const [value, setValue] = useState(() => (prefersReducedMotion() ? target : 0));
  useEffect(() => {
    if (prefersReducedMotion()) {
      setValue(target);
      return undefined;
    }
    let raf = 0;
    let start: number | null = null;
    const tick = (now: number) => {
      if (start === null) start = now;
      const progress = Math.min(1, Math.max(0, (now - start - delayMs) / durationMs));
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(target * eased));
      if (progress < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, delayMs, durationMs]);
  return value;
}

type Rank = 'S' | 'A' | 'B' | 'C' | 'D';

/** Deterministic stage rank from clear pace, damage taken and combo peak. */
function rankFor(stats: RunStats, stageGoal: number, maxHp: number): { rank: Rank; stars: number } {
  const parTime = 30 + stageGoal * 1.6;
  const timeScore = (stats.clearTime > 0 ? clamp01(parTime / stats.clearTime) : 0) * 40;
  const damagePool = Math.max(1, maxHp * 6);
  const damageScore = clamp01(1 - stats.damageTaken / damagePool) * 40;
  const comboScore = clamp01(stats.maxCombo / 40) * 20;
  const total = timeScore + damageScore + comboScore;
  if (total >= 88) return { rank: 'S', stars: 3 };
  if (total >= 72) return { rank: 'A', stars: 2 };
  if (total >= 56) return { rank: 'B', stars: 2 };
  if (total >= 40) return { rank: 'C', stars: 1 };
  return { rank: 'D', stars: 0 };
}

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg className="results-stat-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

const ICONS = {
  time: <Icon><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></Icon>,
  damage: <Icon><path d="M5 19L15.5 8.5" /><path d="M13.5 4.5L19 3l-1.5 5.5L8 19l-2.5.5L6 17l7.5-12.5z" /><path d="M4 4l2 2M20 20l-2-2" opacity="0.55" /></Icon>,
  combo: <Icon><path d="M12 3c.8 2.8-1.8 3.9-1.8 6.3a3.6 3.6 0 0 0 7.2 0c0-1.3-.5-2.2-1-3.1 1.5 1.2 2.6 3 2.6 5.3a7 7 0 1 1-14 0C5 7.6 8.7 5.7 12 3z" /></Icon>,
  taken: <Icon><path d="M12 3l7 2.6V12c0 4.6-3 7.7-7 9-4-1.3-7-4.4-7-9V5.6L12 3z" /><path d="M9 9.5h6M12 9.5V15" opacity="0.6" /></Icon>,
  demons: <Icon><path d="M7 4.5C5.5 3 4.5 3 4 3c.3 1.8 1 3 2 4M17 4.5C18.5 3 19.5 3 20 3c-.3 1.8-1 3-2 4" /><path d="M12 4a7 7 0 0 1 7 7c0 2.4-1.1 3.9-2.6 4.9V19h-2.3M12 4a7 7 0 0 0-7 7c0 2.4 1.1 3.9 2.6 4.9V19h2.3" /><circle cx="9.3" cy="11.5" r="1" fill="currentColor" stroke="none" /><circle cx="14.7" cy="11.5" r="1" fill="currentColor" stroke="none" /><path d="M12 19v-2.4" /></Icon>,
  skills: <Icon><path d="M12 3l1.9 6.1L20 11l-6.1 1.9L12 19l-1.9-6.1L4 11l6.1-1.9L12 3z" /><path d="M18.5 3.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2z" opacity="0.6" /></Icon>,
  shadowArt: <Icon><circle cx="12" cy="12" r="8.5" strokeDasharray="4.5 3.2" /><circle cx="12" cy="12" r="3.6" /><path d="M12 3.5v3M12 17.5v3M3.5 12h3M17.5 12h3" opacity="0.6" /></Icon>,
};

function MvpPortrait({ char, assets }: { char: CharacterId; assets: AssetLibrary }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return undefined;
    let frame = 0;
    const draw = (timestamp: number) => {
      drawCharacterPreview(context, char, assets, timestamp);
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [assets, char]);

  return <canvas className="results-portrait" ref={canvasRef} width={256} height={256} aria-hidden="true" />;
}

interface StatRowProps {
  icon: ReactNode;
  label: string;
  value: string;
  fill: number;
  subtext?: string;
  badge?: string;
  tone?: 'gold' | 'red' | 'violet' | 'teal' | 'amber';
  /** When set, the value counts up from 0 to this number (formatted with `format`). */
  countTo?: number;
  format?: (value: number) => string;
  /** Stagger delay in seconds — shared by the row entrance, bar grow, and count-up. */
  delay?: number;
}

function StatRow({ icon, label, value, fill, subtext, badge, tone = 'gold', countTo, format = formatNumber, delay = 0 }: StatRowProps) {
  const animated = useCountUp(countTo ?? 0, delay * 1000);
  const shown = countTo === undefined ? value : format(animated);
  return (
    <div className={`results-stat-row tone-${tone}`} style={{ '--results-delay': `${delay}s` } as CSSProperties}>
      <div className="results-stat-top">
        <span className="results-stat-label">{icon}{label}</span>
        <span className="results-stat-value">
          {shown}
          {badge && <span className="results-record-chip">{badge}</span>}
        </span>
      </div>
      <div className={`results-bar tone-${tone}`} aria-hidden="true">
        <span className="results-bar-fill" style={{ '--results-fill': clamp01(fill).toFixed(3) } as CSSProperties} />
      </div>
      {subtext && <div className="results-stat-sub">{subtext}</div>}
    </div>
  );
}

interface RewardPlaceholder {
  name: string;
  amount: string;
  countTo?: number;
  prefix?: string;
  tone: string;
  tag?: string;
}

const REWARD_PLACEHOLDERS: RewardPlaceholder[] = [
  { name: 'Demon Essence', amount: '+4,200', countTo: 4200, prefix: '+', tone: 'cyan' },
  { name: 'Cursed Shards', amount: '+350', countTo: 350, prefix: '+', tone: 'violet' },
  { name: 'Inferno Core', amount: 'EPIC', tone: 'orange', tag: 'RARE' },
  { name: "Warden's Fragment", amount: '×1', tone: 'red' },
  { name: 'Soul Thread', amount: '+120', countTo: 120, prefix: '+', tone: 'teal' },
];

function RewardAmount({ amount, countTo, prefix, delay }: { amount: string; countTo?: number; prefix?: string; delay: number }) {
  const animated = useCountUp(countTo ?? 0, delay * 1000, 800);
  return (
    <span className="results-reward-amount">
      {countTo === undefined ? amount : `${prefix ?? ''}${formatNumber(animated)}`}
    </span>
  );
}

export function ResultsScreen({
  char, mode, stage, victory, finalVictory, stats, level, maxHp, xp, nextXp, stageGoal,
  assets, onReturnCamp, onReplay, onNextStage, survivalBestScore = 0, survivalBestWave = 0,
}: ResultsScreenProps) {
  const character = CHARACTERS[char];
  const stageContent = stageContentFor(stage);
  const { rank, stars } = rankFor(stats, stageGoal, maxHp);
  const [isRecord, setIsRecord] = useState(false);
  const recordKey = `sb-best-time-${mode}-${stage}`;

  // Persist the fastest clear per stage; flag a first-ever or beaten best.
  useEffect(() => {
    if (!victory || stats.clearTime <= 0) return;
    const previous = Number(window.localStorage.getItem(recordKey));
    if (Number.isFinite(previous) && previous > 0 && stats.clearTime >= previous) return;
    setIsRecord(true);
    window.localStorage.setItem(recordKey, String(stats.clearTime));
  }, [recordKey, stats.clearTime, victory]);

  // Enter advances (Next Stage mid-run, Replay after a fall).
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Enter') return;
      if (onNextStage) onNextStage();
      else if (!victory) onReplay();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onNextStage, onReplay, victory]);

  const bossDefeated = stats.bossesSlain > 0;
  const bossTitle = (stageContent.bossTitle ?? 'THE BOSS').toUpperCase();
  const isNewSurvivalWave = mode === 'survival' && stage > survivalBestWave && stage >= 1;
  const bestSurvivalLabel = mode === 'survival'
    ? ` · ${isNewSurvivalWave ? `NEW BEST W${stage}` : `BEST W${Math.max(survivalBestWave, stage)}`}`
    : '';
  const bestScoreNote = mode === 'survival' && survivalBestScore > 0
    ? ` · BEST ${survivalBestScore.toLocaleString()}`
    : '';
  const subtitle = !victory
    ? mode === 'survival'
      ? `ENDLESS SURVIVAL · WAVE ${stage} · ${formatTime(stats.clearTime)}${bestSurvivalLabel}${bestScoreNote}`
      : `FALLEN AT CHAPTER ${stage} · ${stageContent.name.toUpperCase()}`
    : finalVictory
      ? `CAMPAIGN CLEAR · ${bossTitle} DEFEATED`
      : mode === 'story'
        ? `CHAPTER ${stage} · ${stageContent.name.toUpperCase()}${bossDefeated ? ` — ${bossTitle} DEFEATED` : ' CLEARED'}`
        : `WAVE ${stage} · ${stageContent.name.toUpperCase()} CLEARED`;

  const parTime = 30 + stageGoal * 1.6;
  const damagePool = Math.max(1, maxHp * 6);
  const xpPct = nextXp > 0 ? clamp01(xp / nextXp) : 0;
  const animatedExpGained = useCountUp(stats.expGained, 900);
  const animatedXp = useCountUp(xp, 850);

  return (
    <div className={`results-overlay${victory ? '' : ' defeat'}`} role="dialog" aria-label={victory ? 'Stage clear results' : 'Run results'}>
      <div className="results-scroll">
        <div className="results-panel">
          <header className="results-header">
            <div className="results-crest" aria-hidden="true">
              <span className="results-wing left" />
              <span className="results-gem" />
              <span className="results-wing right" />
            </div>
            <div className="results-kicker">{victory ? (finalVictory ? 'Campaign complete' : 'Stage clear') : 'The hunt ends'}</div>
            <h1 className="results-title">{victory ? 'VICTORY' : 'DEFEATED'}</h1>
            <div className="results-subtitle">{subtitle}</div>
          </header>

          <div className={`results-body${victory ? '' : ' no-rewards'}`}>
            <section className="results-mvp">
              <div className="results-portrait-frame">
                <MvpPortrait char={char} assets={assets} />
                {victory && (
                  <div className={`results-shield rank-${rank.toLowerCase()}`}>
                    <span className="results-shield-letter">{rank}</span>
                    <span className="results-stars" aria-label={`${stars} of 3 stars`}>
                      {[0, 1, 2].map((index) => (
                        <span key={index} className={index < stars ? 'lit' : ''}>★</span>
                      ))}
                    </span>
                  </div>
                )}
              </div>
              <div className="results-mvp-name">{victory ? 'MVP · ' : ''}{character.name.toUpperCase()}</div>
              <div className="results-mvp-class">{character.className}</div>
              <div className="results-mvp-level">
                Lv. {level}
                {stats.expGained > 0 && <span> (+{formatNumber(animatedExpGained)} EXP)</span>}
              </div>
              {victory && <div className="results-rank-word">{rank}-RANK CLEAR</div>}
            </section>

            <section className="results-stats" aria-label="Run statistics">
              <StatRow
                icon={ICONS.time} label="Clear Time" value={formatTime(stats.clearTime)}
                countTo={stats.clearTime} format={formatTime} delay={0.2}
                fill={stats.clearTime > 0 ? parTime / stats.clearTime : 0}
                badge={isRecord ? 'NEW RECORD!' : undefined} tone="amber"
              />
              <StatRow
                icon={ICONS.damage} label="Damage Dealt" value={formatNumber(stats.damageDealt)}
                countTo={stats.damageDealt} delay={0.3}
                fill={stats.damageDealt / Math.max(1000, stageGoal * 3000)} tone="gold"
              />
              <StatRow
                icon={ICONS.combo} label="Max Combo" value={formatNumber(stats.maxCombo)}
                countTo={stats.maxCombo} delay={0.4}
                fill={stats.maxCombo / 60} tone="red"
              />
              <StatRow
                icon={ICONS.taken} label="Damage Taken" value={formatNumber(stats.damageTaken)}
                countTo={stats.damageTaken} delay={0.5}
                fill={stats.damageTaken / damagePool} tone="violet"
              />
              <StatRow
                icon={ICONS.demons} label="Demons Slain" value={formatNumber(stats.demonsSlain + stats.bossesSlain)}
                countTo={stats.demonsSlain + stats.bossesSlain} delay={0.6}
                fill={(stats.demonsSlain + stats.bossesSlain) / Math.max(1, stageGoal)}
                subtext={`${formatNumber(stats.demonsSlain)} minions · ${formatNumber(stats.bossesSlain)} boss${stats.bossesSlain === 1 ? '' : 'es'} defeated`}
                tone="violet"
              />
              <StatRow
                icon={ICONS.skills} label="Skills Cast" value={formatNumber(stats.skillsCast)}
                countTo={stats.skillsCast} delay={0.7}
                fill={stats.skillsCast / 50}
                subtext={`Ultimate cast ×${formatNumber(stats.ultimatesCast)}`}
                tone="teal"
              />
              <StatRow
                icon={ICONS.shadowArt} label="Shadow Art Charge" value={formatNumber(stats.shadowArtCharge)}
                countTo={stats.shadowArtCharge} delay={0.8}
                fill={stats.shadowArtCharge / 1600} tone="violet"
              />
            </section>

            {victory && (
              <aside className="results-rewards" aria-label="Rewards (coming soon)">
                <div className="results-rewards-head">
                  <span>REWARDS EARNED</span>
                  <span className="results-coming-soon">COMING SOON</span>
                </div>
                <ul className="results-reward-list">
                  {REWARD_PLACEHOLDERS.map((reward, index) => (
                    <li
                      key={reward.name}
                      className="results-reward"
                      aria-hidden="true"
                      style={{ '--results-delay': `${0.55 + index * 0.12}s` } as CSSProperties}
                    >
                      <span className={`results-reward-gem tone-${reward.tone}`} />
                      <span className="results-reward-name">{reward.name}</span>
                      {reward.tag && <span className="results-reward-tag">{reward.tag}</span>}
                      <RewardAmount amount={reward.amount} countTo={reward.countTo} prefix={reward.prefix} delay={0.55 + index * 0.12} />
                    </li>
                  ))}
                </ul>
                <p className="results-rewards-note">Rewards arrive in a future update.</p>
                <div className="results-level-progress">
                  <div className="results-level-line">
                    <span>Lv. {stats.levelAtStart}</span>
                    <span className="results-level-arrow">{level > stats.levelAtStart ? '→' : '·'}</span>
                    <span>Lv. {level}</span>
                  </div>
                  <div className="results-bar tone-gold results-xp-bar" aria-hidden="true">
                    <span className="results-bar-fill" style={{ '--results-fill': xpPct.toFixed(3), '--results-delay': '0.85s' } as CSSProperties} />
                  </div>
                  <div className="results-xp-words">{formatNumber(animatedXp)} / {formatNumber(nextXp)} EXP</div>
                </div>
              </aside>
            )}
          </div>

          <footer className="results-actions">
            <button type="button" className="results-btn ghost" onClick={onReturnCamp}>RETURN TO CAMP</button>
            <button type="button" className="results-btn ghost" onClick={onReplay}>{victory ? 'REPLAY STAGE' : 'RETRY STAGE'}</button>
            {onNextStage && (
              <button type="button" className="results-btn gold" onClick={onNextStage}>NEXT STAGE →</button>
            )}
          </footer>
        </div>
      </div>
    </div>
  );
}
