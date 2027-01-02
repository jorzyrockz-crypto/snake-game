import { useEffect, useRef, useState } from 'react';
import type { AudioManager } from '../audio';
import { assetUrl, loadedImageHeight, loadedImageWidth, type AssetLibrary } from '../game/assets';
import { CurrencyIcon } from './CurrencyIcon';
import { CHARACTERS } from '../game/config';
import {
  HERO_PET_IDS,
  PET_CONFIGS,
  PET_IDS,
  PET_MAX_RANK,
  PET_UNLOCK_FRAGMENTS,
  STAGE_PET_IDS,
  canSummonPet,
  findPetOwner,
  fragmentSourceHint,
  isPetUnlocked,
  isSignatureBondActive,
  petFragmentsFor,
  petRankFor,
  petStatMultiplierForRank,
  petUpgradeCost,
  resolveActivePetId,
  type PetAnimState,
  type PetId,
  type PetSaveState,
} from '../game/pets';
import { frameGate, previewCapMs } from '../game/frameGate';
import type { CharacterId } from '../game/types';
import '../styles/editorial-pets.css';

export interface PetSanctuaryOverlayProps {
  heroId: CharacterId;
  petSave: PetSaveState;
  essence: number;
  assets: AssetLibrary;
  audio: AudioManager;
  onEquip: (heroId: CharacterId, petId: PetId | null) => void;
  onUpgrade: (petId: PetId) => void;
  onSummon?: (petId: PetId) => void;
  onClose: () => void;
}

const PREVIEW_STATES: readonly { id: PetAnimState; label: string }[] = [
  { id: 'idle', label: 'Idle' },
  { id: 'follow', label: 'Follow' },
  { id: 'assist', label: 'Assist' },
  { id: 'sync', label: 'Sync' },
];

/**
 * Lightweight thumbnail URL for a 48–54px roster circle:
 * - Stage pets use their dedicated 512px portrait-mobile.webp (~30 KB, 16× less RAM).
 * - Hero pets use assets.fileForKey(...) so phones decode the 1024px -mobile.webp (4× less RAM).
 */
function petThumbnailUrl(petId: PetId, assets: AssetLibrary): { url: string; isPortrait: boolean } {
  const cfg = PET_CONFIGS[petId];
  if (cfg.sourceStage && cfg.atlas.path.endsWith('-pet-atlas.webp')) {
    const portrait = cfg.atlas.path.replace('-pet-atlas.webp', '-pet-portrait-mobile.webp');
    return { url: assetUrl(portrait), isPortrait: true };
  }
  return { url: assetUrl(assets.fileForKey(cfg.atlas.asset)), isPortrait: cfg.atlas.grid.cols === 1 };
}

function PetCanvasPreview({
  petId,
  animState,
  assets,
}: {
  petId: PetId;
  animState: PetAnimState;
  assets: AssetLibrary;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cfg = PET_CONFIGS[petId];

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return undefined;
    let cancelled = false;
    let raf = 0;
    let dueAt = 0;
    let lastDrawnFrame = '';
    const capMs = previewCapMs();
    const startAt = performance.now();

    let frameTimer = 0;
    const draw = (now: number) => {
      if (cancelled) return;
      const gate = frameGate(dueAt, now, capMs);
      dueAt = gate.dueAt;
      if (gate.draw) {
        const img = assets.get(cfg.atlas.asset);
        const fps = animState === 'idle' ? (cfg.anim?.idleFps ?? 4) : 8;
        const frame = Math.floor(((now - startAt) / 1000) * fps) % cfg.atlas.grid.cols;
        const row = cfg.atlas.rows[animState];
        const frameKey = img ? `${row}:${frame}` : 'none';
        if (frameKey !== lastDrawnFrame) {
          lastDrawnFrame = frameKey;
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          if (img) {
            const w = loadedImageWidth(img);
            const h = loadedImageHeight(img);
            const cellW = w / cfg.atlas.grid.cols;
            const cellH = h / cfg.atlas.grid.rows;
            const size = canvas.width * 0.86;
            const dx = (canvas.width - size) / 2;
            const dy = (canvas.height - size) / 2;
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(img, frame * cellW, row * cellH, cellW, cellH, dx, dy, size, size);
          }
        }
      }
      raf = requestAnimationFrame(draw);
    };

    void assets.ensureLoaded(cfg.atlas.asset).then(() => {
      if (cancelled) return;
      draw(performance.now());
    });
    // Start rAF only after a short beat so the modal opens smoothly first.
    frameTimer = window.setTimeout(() => {
      if (!cancelled) raf = requestAnimationFrame(draw);
    }, 60);
    return () => {
      cancelled = true;
      window.clearTimeout(frameTimer);
      cancelAnimationFrame(raf);
    };
  }, [animState, assets, cfg]);

  return <canvas ref={canvasRef} className="pets-canvas" width={360} height={360} aria-label={`${cfg.name} animated preview`} />;
}

export function PetSanctuaryOverlay({
  heroId,
  petSave,
  essence,
  assets,
  audio,
  onEquip,
  onUpgrade,
  onSummon,
  onClose,
}: PetSanctuaryOverlayProps) {
  const hero = CHARACTERS[heroId];
  const equippedPetId = resolveActivePetId(heroId, petSave, hero.petId as PetId | undefined);
  const [selectedId, setSelectedId] = useState<PetId>(equippedPetId ?? 'pebble');
  const [animState, setAnimState] = useState<PetAnimState>('idle');
  const [rosterTab, setRosterTab] = useState<'all' | 'hero' | 'stage'>('all');
  const visiblePetIds = rosterTab === 'hero' ? HERO_PET_IDS : rosterTab === 'stage' ? STAGE_PET_IDS : PET_IDS;

  const cfg = PET_CONFIGS[selectedId];
  const unlocked = isPetUnlocked(petSave, selectedId);
  const frags = petFragmentsFor(petSave, selectedId);
  const readyToSummon = canSummonPet(petSave, selectedId);
  const unlockedCount = PET_IDS.filter((id) => isPetUnlocked(petSave, id)).length;
  const rank = petRankFor(petSave, selectedId);
  const mult = petStatMultiplierForRank(rank);
  const nextCost = petUpgradeCost(rank);
  const canAfford = nextCost !== null && essence >= nextCost;
  const isEquipped = equippedPetId === selectedId;
  const takenByHeroId = findPetOwner(petSave, selectedId, heroId);
  const takenByName = takenByHeroId ? (CHARACTERS[takenByHeroId as CharacterId]?.name ?? takenByHeroId) : null;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const assistPct = Math.round(cfg.assist.damageMultiplier * mult * 100);
  const passiveParts: string[] = [];
  if (cfg.passive.bonusMaxHpPct > 0) passiveParts.push(`+${Math.round(cfg.passive.bonusMaxHpPct * mult * 100)}% Max HP`);
  if (cfg.passive.staggerResistPct > 0) passiveParts.push(`+${Math.round(cfg.passive.staggerResistPct * 100)}% Stagger Resist`);
  if (cfg.passive.bonusSpeedPct) passiveParts.push(`+${Math.round(cfg.passive.bonusSpeedPct * mult * 100)}% Speed`);
  if (cfg.passive.critChance) passiveParts.push(`+${Math.round(cfg.passive.critChance * mult * 100)}% Crit`);

  return (
    <div
      className="pets-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Pet Sanctuary"
      onClick={() => {
        audio.uiCue('dismiss');
        onClose();
      }}
    >
      <div className="pets-panel" onClick={(e) => e.stopPropagation()}>
        <header className="pets-header">
          <div>
            <h2 className="pets-title">Companion Sanctuary</h2>
            <p className="pets-sub">{unlockedCount} / {PET_IDS.length} Unlocked · Equip companions for {hero.name} and strengthen their bond.</p>
          </div>
          <div className="pets-header-right">
            <span className="pets-essence ui-currency-inline">
              <CurrencyIcon kind="essence" size={16} />
              {essence.toLocaleString()} Essence
            </span>
            <button type="button" className="pets-close" data-sfx="toggle" aria-label="Close Pet Sanctuary" onClick={onClose}>
              ✕
            </button>
          </div>
        </header>

        <div className="pets-body">
          <div className="pets-preview-col">
            <div className="pets-stage">
              <PetCanvasPreview petId={selectedId} animState={animState} assets={assets} />
            </div>
            <div className="pets-anim-tabs" role="tablist" aria-label="Pet animation preview">
              {PREVIEW_STATES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={animState === s.id}
                  data-sfx="toggle"
                  className={`pets-anim-tab${animState === s.id ? ' is-active' : ''}`}
                  onClick={() => setAnimState(s.id)}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="pets-detail-col">
            <div className="pets-name-row">
              <h3 className="pets-name">{cfg.name}</h3>
              <span className="pets-rank-text">
                {unlocked ? (
                  `Rank ${rank} / ${PET_MAX_RANK}`
                ) : (
                  <span className="ui-currency-inline">
                    <CurrencyIcon kind="fragment" size={14} />
                    {`${Math.min(frags, PET_UNLOCK_FRAGMENTS)} / ${PET_UNLOCK_FRAGMENTS} Fragments`}
                  </span>
                )}
              </span>
            </div>
            <p className="pets-role">{cfg.title} · Automatic companion</p>
            {cfg.lore && (
              <p style={{ margin: '0 0 6px', fontSize: '11px', fontStyle: 'italic', color: 'rgba(203, 213, 225, 0.78)', lineHeight: 1.3 }}>
                {cfg.lore}
              </p>
            )}

            <div className="pets-stats">
              <div className="pets-stat-row">
                <span className="pets-stat-name">Passive · {cfg.passive.name}</span>
                <span className="pets-stat-val">{passiveParts.join(' · ')}</span>
              </div>
              <div className="pets-stat-row">
                <span className="pets-stat-name">Assist · {cfg.assist.name}</span>
                <span className="pets-stat-val">{assistPct}% hero ATK every {cfg.assist.cooldownSec}s</span>
              </div>
              <div className="pets-stat-row">
                <span className="pets-stat-name">Sync · {cfg.sync.name}</span>
                <span className="pets-stat-val">
                  Triggers on Skill 3 / Ultimate
                  {cfg.sync.shieldPctMaxHp > 0 ? ` · ${Math.round(cfg.sync.shieldPctMaxHp * mult * 100)}% shield` : ''}
                  {cfg.sync.bonusEnergy > 0 ? ` · +${cfg.sync.bonusEnergy} energy` : ''}
                </span>
              </div>
              {cfg.signatureBond && cfg.signatureHeroId && (
                <div className="pets-stat-row">
                  <span className="pets-stat-name">
                    Signature Bond · {cfg.signatureBond.name}
                    {isSignatureBondActive(selectedId, heroId) ? ' (Active)' : ` (Requires ${CHARACTERS[cfg.signatureHeroId as CharacterId]?.name ?? cfg.signatureHeroId})`}
                  </span>
                  <span
                    className="pets-stat-val"
                    style={{ color: isSignatureBondActive(selectedId, heroId) ? '#f6d58a' : '#94a3b8' }}
                  >
                    {cfg.signatureBond.description}
                  </span>
                </div>
              )}
            </div>

            <div className="pets-actions">
              {unlocked ? (
                <>
                  <button
                    type="button"
                    className="pets-btn-primary"
                    data-sfx="toggle"
                    disabled={Boolean(takenByHeroId) && !isEquipped}
                    onClick={() => {
                      if (takenByHeroId && !isEquipped) return;
                      onEquip(heroId, isEquipped ? null : selectedId);
                    }}
                  >
                    {isEquipped
                      ? `Unequip from ${hero.name}`
                      : takenByName
                        ? `Equipped by ${takenByName}`
                        : `Equip to ${hero.name}`}
                  </button>
                  <button
                    type="button"
                    className="pets-btn-upgrade"
                    data-sfx="custom"
                    disabled={!canAfford}
                    onClick={() => {
                      if (!canAfford) return;
                      audio.playLevelUp();
                      onUpgrade(selectedId);
                    }}
                  >
                    {nextCost === null ? 'Max Rank' : (
                      <span className="ui-currency-inline">Upgrade Rank (<CurrencyIcon kind="essence" size={13} /> {nextCost} Essence)</span>
                    )}
                  </button>
                </>
              ) : (
                <div className="pets-frag-panel">
                  <div className="pets-frag-bar">
                    <div
                      className="pets-frag-fill"
                      style={{ width: `${Math.min(100, Math.round((frags / PET_UNLOCK_FRAGMENTS) * 100))}%` }}
                    />
                  </div>
                  <p className="pets-frag-hint">{fragmentSourceHint(selectedId)}</p>
                  <button
                    type="button"
                    className="pets-btn-primary"
                    disabled={!readyToSummon || !onSummon}
                    onClick={() => {
                      if (!readyToSummon || !onSummon) return;
                      audio.playLevelUp();
                      onSummon(selectedId);
                    }}
                  >
                    {readyToSummon ? (
                      <span className="ui-currency-inline"><CurrencyIcon kind="fragment" size={15} />{`Summon ${cfg.name}!`}</span>
                    ) : (
                      <span className="ui-currency-inline"><CurrencyIcon kind="fragment" size={14} />{`${frags} / ${PET_UNLOCK_FRAGMENTS} Fragments`}</span>
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <footer className="pets-roster" aria-label="Companion selection">
          <div style={{ display: 'flex', gap: 6, marginRight: 8, alignSelf: 'center' }} role="tablist" aria-label="Pet category filter">
            {(['all', 'hero', 'stage'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={rosterTab === tab}
                data-sfx="toggle"
                onClick={() => setRosterTab(tab)}
                style={{
                  padding: '4px 10px',
                  fontSize: 10,
                  fontWeight: 800,
                  letterSpacing: '0.12em',
                  textTransform: 'uppercase',
                  borderRadius: 999,
                  border: rosterTab === tab ? '1px solid #f6d58a' : '1px solid rgba(255,255,255,0.12)',
                  background: rosterTab === tab ? 'rgba(246,213,138,0.18)' : 'rgba(11,16,29,0.75)',
                  color: rosterTab === tab ? '#f6d58a' : '#94a3b8',
                  cursor: 'pointer',
                }}
              >
                {tab}
              </button>
            ))}
          </div>
          {visiblePetIds.map((id) => {
            const p = PET_CONFIGS[id];
            const active = selectedId === id;
            const pUnlocked = isPetUnlocked(petSave, id);
            const pFrags = petFragmentsFor(petSave, id);
            const pReady = canSummonPet(petSave, id);
            const pRank = petRankFor(petSave, id);
            const pEquipped = equippedPetId === id;
            const pTakenBy = findPetOwner(petSave, id, heroId);
            const pTakenName = pTakenBy ? (CHARACTERS[pTakenBy as CharacterId]?.name ?? pTakenBy) : null;
            const stageTag = p.sourceStage === 7 ? 'ABYSS' : p.sourceStage ? `CH.${p.sourceStage}` : null;
            const pBadge = !pUnlocked ? (pReady ? '!' : `${pFrags}`) : pTakenBy ? 'USED' : `R${pRank}`;
            const pStatus = !pUnlocked
              ? (pReady ? 'ready to summon' : `${pFrags}/${PET_UNLOCK_FRAGMENTS} fragments`)
              : `rank ${pRank}${pEquipped ? ', equipped' : pTakenName ? `, equipped by ${pTakenName}` : ''}`;
            const thumb = petThumbnailUrl(id, assets);
            return (
              <button
                key={id}
                type="button"
                data-sfx="toggle"
                className={`pets-roster-btn${active ? ' is-active' : ''}${pEquipped ? ' is-equipped' : ''}${!pUnlocked ? ' is-locked' : ''}${pReady ? ' is-ready' : ''}`}
                aria-label={`${p.name}${stageTag ? ` (${stageTag})` : ''} — ${pStatus}`}
                title={`${p.name}${stageTag ? ` · ${stageTag}` : ''} · ${pStatus}`}
                aria-pressed={active}
                onClick={() => setSelectedId(id)}
              >
                <span
                  className="pets-roster-portrait"
                  aria-hidden="true"
                  style={{
                    backgroundImage: `url(${thumb.url})`,
                    backgroundSize: thumb.isPortrait ? 'cover' : undefined,
                  }}
                >
                  <span className={`pets-roster-badge${pReady && !pUnlocked ? ' is-ready' : ''}`}>{pBadge}</span>
                </span>
                <span className="pets-roster-name">{p.name}</span>
                {stageTag && <span className="pets-roster-stage">{stageTag}</span>}
              </button>
            );
          })}
        </footer>
      </div>
    </div>
  );
}
