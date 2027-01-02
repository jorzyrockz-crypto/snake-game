import { useEffect, useRef, useState } from 'react';
import type { AudioManager } from '../audio';
import { assetUrl, type AssetLibrary } from '../game/assets';
import { CurrencyIcon } from './CurrencyIcon';
import { frameGate } from '../game/frameGate';
import { drawCharacterPreview } from '../game/renderer';
import { CHARACTERS, stageContentFor } from '../game/config';
import {
  EQUIP_MAX_LEVEL,
  EQUIP_RARITY_META,
  EQUIP_SLOTS,
  computeEquipBonuses,
  equipSalvageValue,
  equipUpgradeCost,
  getEquipTemplate,
  scaledItemStats,
  type EquipRarity,
  type EquipSlot,
  type EquipStatBonuses,
  type EquipmentSaveState,
  type OwnedEquipItem,
} from '../game/equipment';
import type { CharacterId } from '../game/types';
import '../styles/editorial-armory.css';

export interface ArmoryOverlayProps {
  heroId: CharacterId;
  equipSave: EquipmentSaveState;
  essence: number;
  audio: AudioManager;
  assets: AssetLibrary;
  onEquip: (heroId: CharacterId, slot: EquipSlot, uid: string | null) => void;
  onUpgrade: (uid: string) => void;
  onSalvage: (uid: string) => void;
  onSalvageCommons: (heroId: CharacterId) => void;
  onClose: () => void;
}

const SLOT_LABELS: Readonly<Record<EquipSlot, string>> = {
  weapon: 'Weapon',
  garment: 'Garment',
  charm: 'Charm',
  relic: 'Relic',
};

const RARITY_RANK: Readonly<Record<EquipRarity, number>> = {
  common: 0,
  rare: 1,
  epic: 2,
  sovereign: 3,
};

const STAT_KEYS: ReadonlyArray<{ key: keyof EquipStatBonuses; label: string }> = [
  { key: 'atkPct', label: 'ATK' },
  { key: 'hpPct', label: 'HP' },
  { key: 'speedPct', label: 'SPD' },
  { key: 'critChance', label: 'CRIT' },
  { key: 'energyPct', label: 'ENG' },
];

const ZERO_STATS: EquipStatBonuses = {
  atkPct: 0, hpPct: 0, speedPct: 0, critChance: 0, energyPct: 0,
};

type SortMode = 'quality' | 'level' | 'newest' | 'forHero';

/** Per-hero gear affinity: the stats each kit actually wants, mirroring how
 *  Honkai: Star Rail and Genshin highlight a character's recommended affixes
 *  in gold. Primary stats render bright gold, secondary stats pale gold, and
 *  the "Best for" sort ranks pieces by the same preference. */
const HERO_GEAR_AFFINITY: Readonly<
  Record<CharacterId, { primary: keyof EquipStatBonuses; secondary: keyof EquipStatBonuses }>
> = {
  yuki: { primary: 'critChance', secondary: 'atkPct' },
  ren: { primary: 'atkPct', secondary: 'energyPct' },
  zeko: { primary: 'speedPct', secondary: 'energyPct' },
  lumi: { primary: 'energyPct', secondary: 'atkPct' },
  theo: { primary: 'hpPct', secondary: 'atkPct' },
  vexa: { primary: 'critChance', secondary: 'speedPct' },
  hana: { primary: 'energyPct', secondary: 'speedPct' },
  jorux: { primary: 'atkPct', secondary: 'energyPct' },
  asta: { primary: 'hpPct', secondary: 'energyPct' },
  gwyn: { primary: 'critChance', secondary: 'atkPct' },
};

function formatStatLine(stats: EquipStatBonuses): string {
  const parts: string[] = [];
  if (stats.atkPct > 0) parts.push(`+${Math.round(stats.atkPct * 100)}% ATK`);
  if (stats.hpPct > 0) parts.push(`+${Math.round(stats.hpPct * 100)}% HP`);
  if (stats.speedPct > 0) parts.push(`+${Math.round(stats.speedPct * 100)}% SPD`);
  if (stats.critChance > 0) parts.push(`+${Math.round(stats.critChance * 100)}% CRIT`);
  if (stats.energyPct > 0) parts.push(`+${Math.round(stats.energyPct * 100)}% ENG`);
  return parts.join(' · ') || 'No bonus';
}

/** Per-stat differences of `candidate` against the currently equipped piece,
 *  in whole percentage points (Diablo IV's Advanced Tooltip Compare pattern:
 *  gains and losses against equipped gear, never raw arithmetic for the player). */
function statDeltas(
  candidate: EquipStatBonuses,
  equipped: EquipStatBonuses,
): Array<{ label: string; pct: number }> {
  const out: Array<{ label: string; pct: number }> = [];
  for (const { key, label } of STAT_KEYS) {
    const pct = Math.round((candidate[key] - equipped[key]) * 100);
    if (pct !== 0) out.push({ label, pct });
  }
  return out;
}

/** Essence counter that tweens between values (ease-out, ~450ms) and flashes
 *  green on gain / rose on spend, so salvage and upgrade payouts are felt in
 *  the header instead of silently changing a number. Snaps instantly under
 *  prefers-reduced-motion. */
function AnimatedEssence({ value }: { value: number }) {
  const [displayed, setDisplayed] = useState(value);
  const [flash, setFlash] = useState<'up' | 'down' | null>(null);
  const displayedRef = useRef(value);

  useEffect(() => {
    const from = displayedRef.current;
    const to = value;
    if (from === to) return;
    setFlash(to > from ? 'up' : 'down');
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      displayedRef.current = to;
      setDisplayed(to);
      return undefined;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / 450);
      const eased = 1 - Math.pow(1 - p, 3);
      const cur = Math.round(from + (to - from) * eased);
      displayedRef.current = cur;
      setDisplayed(cur);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  useEffect(() => {
    if (!flash) return undefined;
    const id = window.setTimeout(() => setFlash(null), 550);
    return () => window.clearTimeout(id);
  }, [flash]);

  return (
    <span className={`arm-essence ui-currency-inline${flash === 'up' ? ' is-up' : flash === 'down' ? ' is-down' : ''}`}>
      <CurrencyIcon kind="essence" size={16} />
      {displayed.toLocaleString()} Essence
    </span>
  );
}

export function ArmoryOverlay({
  heroId,
  equipSave,
  essence,
  audio,
  assets,
  onEquip,
  onUpgrade,
  onSalvage,
  onSalvageCommons,
  onClose,
}: ArmoryOverlayProps) {
  const hero = CHARACTERS[heroId];
  const equippedSlots = equipSave.equippedByHero?.[heroId] ?? {};
  const [slotFilter, setSlotFilter] = useState<'all' | EquipSlot>('all');
  const [sortMode, setSortMode] = useState<SortMode>('quality');
  const [selectedUid, setSelectedUid] = useState<string | null>(
    () => equipSave.inventory[0]?.uid ?? null,
  );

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

  // Header portrait: the same canvas bust the menu paints, throttled to ~20fps
  // (frameGate) so an open modal never burns a full display-rate repaint loop.
  const bustRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = bustRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    let frame = 0;
    let dueAt = 0;
    const render = (ts: number) => {
      const gate = frameGate(dueAt, ts, 50);
      dueAt = gate.dueAt;
      if (gate.draw && !document.hidden) {
        drawCharacterPreview(ctx, heroId, assets, ts, 'bust');
      }
      frame = requestAnimationFrame(render);
    };
    frame = requestAnimationFrame(render);
    return () => cancelAnimationFrame(frame);
  }, [assets, heroId]);

  // Which hero (if any) currently wears each piece. Modern armory screens mark
  // equipped gear with its owner's portrait (Genshin); here the owner's name
  // rides along in the row meta and the detail panel.
  const ownerByUid = new Map<string, CharacterId>();
  Object.entries(equipSave.equippedByHero ?? {}).forEach(([hid, slots]) => {
    Object.values(slots ?? {}).forEach((uid) => {
      if (uid) ownerByUid.set(uid, hid as CharacterId);
    });
  });

  const slotFiltered = slotFilter === 'all'
    ? equipSave.inventory
    : equipSave.inventory.filter((i) => getEquipTemplate(i.templateId)?.slot === slotFilter);

  // Sorting is a display order only; it never hides items (filtering does that).
  // Default mirrors Genshin's Quality > Level baseline so the best new drop is
  // always at the top of the pile.
  const affinity = HERO_GEAR_AFFINITY[heroId];
  const visible = [...slotFiltered].sort((a, b) => {
    const ta = getEquipTemplate(a.templateId);
    const tb = getEquipTemplate(b.templateId);
    if (sortMode === 'newest') return 0; // inventory order is acquisition order
    if (!ta || !tb) return 0;
    if (sortMode === 'forHero') {
      const score = (stats: Partial<EquipStatBonuses>) =>
        ((stats[affinity.primary] ?? 0) > 0 ? 2 : 0) + ((stats[affinity.secondary] ?? 0) > 0 ? 1 : 0);
      return score(tb.baseStats) - score(ta.baseStats)
        || RARITY_RANK[tb.rarity] - RARITY_RANK[ta.rarity]
        || b.level - a.level;
    }
    if (sortMode === 'level') {
      return b.level - a.level || RARITY_RANK[tb.rarity] - RARITY_RANK[ta.rarity];
    }
    return RARITY_RANK[tb.rarity] - RARITY_RANK[ta.rarity] || b.level - a.level;
  });
  if (sortMode === 'newest') visible.reverse();

  const selected: OwnedEquipItem | undefined =
    equipSave.inventory.find((i) => i.uid === selectedUid) ?? visible[0] ?? equipSave.inventory[0];
  const selectedTpl = selected ? getEquipTemplate(selected.templateId) : undefined;
  const selectedEquipped = selected && selectedTpl ? equippedSlots[selectedTpl.slot] === selected.uid : false;
  const selectedOwner = selected ? ownerByUid.get(selected.uid) : undefined;
  const upgradeCost = selected && selectedTpl ? equipUpgradeCost(selectedTpl.rarity, selected.level) : null;
  const salvageVal = selected && selectedTpl ? equipSalvageValue(selectedTpl.rarity, selected.level) : 0;
  const canUpgrade = upgradeCost !== null && essence >= upgradeCost;
  const selectedScaled = selected && selectedTpl ? scaledItemStats(selectedTpl, selected.level) : null;
  const totals = computeEquipBonuses(heroId, equipSave);

  // Compare block inputs: the piece currently in this slot for this hero.
  const equippedUid = selectedTpl ? equippedSlots[selectedTpl.slot] : undefined;
  const equippedItem = equippedUid && equippedUid !== selected?.uid
    ? equipSave.inventory.find((i) => i.uid === equippedUid)
    : undefined;
  const equippedTpl = equippedItem ? getEquipTemplate(equippedItem.templateId) : undefined;
  const deltas = selected && selectedTpl && equippedItem && equippedTpl
    ? statDeltas(
      scaledItemStats(selectedTpl, selected.level),
      scaledItemStats(equippedTpl, equippedItem.level),
    )
    : null;

  let hasSpareCommons = false;
  let spareCommonsTotal = 0;
  equipSave.inventory.forEach((item) => {
    const tpl = getEquipTemplate(item.templateId);
    if (!tpl || tpl.rarity !== 'common' || ownerByUid.has(item.uid)) return;
    hasSpareCommons = true;
    spareCommonsTotal += equipSalvageValue(tpl.rarity, item.level);
  });

  // Transient "+N / -N" floater beside the essence counter (salvage / upgrade).
  const [floater, setFloater] = useState<{ id: number; text: string; kind: 'gain' | 'cost' } | null>(null);
  useEffect(() => {
    if (!floater) return undefined;
    const id = window.setTimeout(() => setFloater(null), 1000);
    return () => window.clearTimeout(id);
  }, [floater]);
  const showFloater = (text: string, kind: 'gain' | 'cost') =>
    setFloater({ id: Date.now(), text, kind });

  // Floating stat-change text over the header totals: "+5% ATK" when gear goes
  // on, "-5% ATK" when it comes off (and on upgrading worn gear).
  const [statFloaters, setStatFloaters] = useState<Array<{ id: number; text: string; kind: 'gain' | 'down' }>>([]);
  useEffect(() => {
    if (statFloaters.length === 0) return undefined;
    const id = window.setTimeout(() => setStatFloaters([]), 1650);
    return () => window.clearTimeout(id);
  }, [statFloaters]);
  const pushStatFloaters = (from: EquipStatBonuses, to: EquipStatBonuses) => {
    const next: Array<{ id: number; text: string; kind: 'gain' | 'down' }> = [];
    STAT_KEYS.forEach(({ key, label }) => {
      const d = Math.round((to[key] - from[key]) * 100);
      if (d !== 0) {
        next.push({
          id: Date.now() + next.length,
          text: `${d > 0 ? '+' : ''}${d}% ${label}`,
          kind: d > 0 ? 'gain' : 'down',
        });
      }
    });
    if (next.length > 0) setStatFloaters(next);
  };

  return (
    <div
      className="arm-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Armory"
      onClick={() => {
        audio.uiCue('dismiss');
        onClose();
      }}
    >
      <div className="arm-panel" onClick={(e) => e.stopPropagation()}>
        <header className="arm-header">
          <canvas
            ref={bustRef}
            className="arm-hero-bust"
            width={112}
            height={112}
            aria-hidden="true"
          />
          <div>
            <h2 className="arm-title">Armory</h2>
            <p className="arm-sub">
              <span className="arm-hero-name">{hero.name}</span>
              <span className="arm-sub-sep" aria-hidden="true"> · </span>
              <span key={formatStatLine(totals)} className="arm-sub-stats">{formatStatLine(totals)}</span>
              {statFloaters.length > 0 && (
                <span className="arm-stat-floaters" aria-hidden="true">
                  {statFloaters.map((f, i) => (
                    <span
                      key={f.id}
                      className={`arm-stat-floater is-${f.kind}`}
                      style={{ animationDelay: `${i * 90}ms` }}
                    >
                      {f.text}
                    </span>
                  ))}
                </span>
              )}
            </p>
          </div>
          <div className="arm-header-right">
            <span className="arm-essence-wrap">
              <AnimatedEssence value={essence} />
              {floater && (
                <span key={floater.id} className={`arm-essence-floater is-${floater.kind}`} aria-hidden="true">
                  {floater.text}
                </span>
              )}
            </span>
            <button type="button" className="arm-close" data-sfx="toggle" aria-label="Close Armory" onClick={onClose}>
              ✕
            </button>
          </div>
        </header>

        {/* Equipped 4-slot row */}
        <section className="arm-slots" aria-label="Equipped gear">
          {EQUIP_SLOTS.map((slot) => {
            const uid = equippedSlots[slot];
            const item = uid ? equipSave.inventory.find((i) => i.uid === uid) : undefined;
            const tpl = item ? getEquipTemplate(item.templateId) : undefined;
            const rMeta = tpl ? EQUIP_RARITY_META[tpl.rarity] : undefined;
            return (
              <button
                key={slot}
                type="button"
                data-sfx="toggle"
                className={`arm-slot${selected?.uid === uid && uid ? ' is-active' : ''}`}
                style={rMeta ? { borderColor: `${rMeta.color}88` } : undefined}
                onClick={() => {
                  if (item) setSelectedUid(item.uid);
                  else setSlotFilter(slot);
                }}
              >
                <span className="arm-slot-kind">{SLOT_LABELS[slot]}</span>
                {tpl && item ? (
                  <div key={item.uid} className="arm-slot-item">
                    <img src={assetUrl(tpl.icon)} alt="" aria-hidden="true" className="arm-slot-icon" />
                    <div className="arm-slot-copy">
                      <strong className="arm-slot-name" style={{ color: rMeta?.color }}>{tpl.name}</strong>
                      <span className="arm-slot-lv">Lv. {item.level}</span>
                    </div>
                  </div>
                ) : (
                  <span className="arm-slot-empty">Empty</span>
                )}
              </button>
            );
          })}
        </section>

        <div className="arm-body">
          {/* Inventory Column */}
          <div className="arm-inv-col">
            <div className="arm-filters">
              {(['all', ...EQUIP_SLOTS] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  data-sfx="toggle"
                  className={`arm-filter-tab${slotFilter === f ? ' is-active' : ''}`}
                  onClick={() => setSlotFilter(f)}
                >
                  {f === 'all' ? 'All' : SLOT_LABELS[f]}
                </button>
              ))}
              <label className="arm-sort">
                <span className="arm-sort-label">Sort</span>
                <select
                  value={sortMode}
                  aria-label="Sort gear"
                  data-sfx="toggle"
                  onChange={(e) => setSortMode(e.target.value as SortMode)}
                >
                  <option value="quality">Quality</option>
                  <option value="level">Level</option>
                  <option value="newest">Newest first</option>
                  <option value="forHero">Best for {hero.name}</option>
                </select>
              </label>
              {hasSpareCommons && (
                <button
                  type="button"
                  className="arm-salvage-all"
                  data-sfx="custom"
                  onClick={() => {
                    audio.click('danger');
                    showFloater(`+${spareCommonsTotal}`, 'gain');
                    onSalvageCommons(heroId);
                  }}
                >
                  Salvage commons
                </button>
              )}
            </div>

            <div className="arm-grid">
              {visible.length === 0 ? (
                <p className="arm-empty-note">
                  {equipSave.inventory.length === 0
                    ? 'No gear yet. Clear stages to earn your first drops.'
                    : `No ${slotFilter === 'all' ? '' : `${SLOT_LABELS[slotFilter]} `}gear in this view yet.`}
                </p>
              ) : (
                visible.map((item) => {
                  const tpl = getEquipTemplate(item.templateId);
                  if (!tpl) return null;
                  const meta = EQUIP_RARITY_META[tpl.rarity];
                  const owner = ownerByUid.get(item.uid);
                  return (
                    <button
                      key={item.uid}
                      type="button"
                      data-sfx="toggle"
                      className={`arm-item${selected?.uid === item.uid ? ' is-active' : ''}`}
                      style={{ borderColor: selected?.uid === item.uid ? meta.color : `${meta.color}44` }}
                      onClick={() => setSelectedUid(item.uid)}
                    >
                      <img src={assetUrl(tpl.icon)} alt="" aria-hidden="true" className="arm-item-icon" />
                      <div className="arm-item-copy">
                        <span className="arm-item-name" style={{ color: meta.color }}>
                          {(tpl.baseStats[affinity.primary] ?? 0) > 0 && (
                            <span className="arm-item-affinity" aria-hidden="true">◆ </span>
                          )}
                          {tpl.special ? '✦ ' : ''}{tpl.name}
                        </span>
                        <span className="arm-item-meta">
                          {SLOT_LABELS[tpl.slot]} · Lv. {item.level}{owner ? ` · ${CHARACTERS[owner].name}` : ''}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Detail Column */}
          <div className="arm-detail-col">
            {selected && selectedTpl ? (
              <>
                <div className="arm-detail-head">
                  <img
                    src={assetUrl(selectedTpl.icon)}
                    alt=""
                    aria-hidden="true"
                    className="arm-detail-icon"
                    style={{ borderColor: `${EQUIP_RARITY_META[selectedTpl.rarity].color}88` }}
                  />
                  <div>
                    <h3 className="arm-detail-name" style={{ color: EQUIP_RARITY_META[selectedTpl.rarity].color }}>
                      {selectedTpl.name}
                    </h3>
                    <span className="arm-detail-lv">
                      {EQUIP_RARITY_META[selectedTpl.rarity].label} · Lv. {' '}
                      <span key={selected.level} className="arm-lv-pop">{selected.level}</span>
                      {' '}/ {EQUIP_MAX_LEVEL}
                    </span>
                  </div>
                </div>
                <p className="arm-detail-desc">{selectedTpl.description}</p>
                <div className="arm-detail-stats">
                  {selectedScaled && STAT_KEYS.some(({ key }) => selectedScaled[key] > 0)
                    ? STAT_KEYS
                      .filter(({ key }) => selectedScaled[key] > 0)
                      .map(({ key, label }, idx) => (
                        <span
                          key={key}
                          className={
                            key === affinity.primary ? 'is-affinity'
                              : key === affinity.secondary ? 'is-affinity-soft'
                                : undefined
                          }
                        >
                          {`${idx > 0 ? ' · ' : ''}+${Math.round(selectedScaled[key] * 100)}% ${label}`}
                        </span>
                      ))
                    : 'No bonus'}
                </div>
                {selectedOwner && (
                  <p className="arm-detail-note">
                    Equipped to {CHARACTERS[selectedOwner].name}
                    {selectedOwner === heroId ? '' : ' (switches on equip)'}
                  </p>
                )}
                {selectedTpl.chapterDrop !== undefined && (
                  <p className="arm-detail-note">
                    Drops in Chapter {selectedTpl.chapterDrop} · {stageContentFor(selectedTpl.chapterDrop).name}
                  </p>
                )}
                {selectedTpl.special && (
                  <div className="arm-detail-special" style={{ borderLeftColor: EQUIP_RARITY_META[selectedTpl.rarity].color }}>
                    <strong style={{ color: EQUIP_RARITY_META[selectedTpl.rarity].color }}>
                      ✦ {selectedTpl.special.name}
                    </strong>
                    <span>{selectedTpl.special.description}</span>
                  </div>
                )}

                {upgradeCost !== null && (
                  <p className="arm-detail-next">
                    Upgrade to Lv. {selected.level + 1}: {formatStatLine(scaledItemStats(selectedTpl, selected.level + 1))}
                  </p>
                )}

                {!selectedEquipped && selectedTpl && (
                  equippedItem && equippedTpl && deltas ? (
                    <div className="arm-compare">
                      <span className="arm-compare-title">
                        Vs equipped {equippedTpl.name}
                      </span>
                      {deltas.length > 0 ? (
                        <div className="arm-compare-stats">
                          {deltas.map((d) => (
                            <span key={d.label} className={`arm-delta ${d.pct > 0 ? 'is-up' : 'is-down'}`}>
                              {d.pct > 0 ? `+${d.pct}%` : `${d.pct}%`} {d.label}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="arm-compare-even">Same stats as equipped</span>
                      )}
                    </div>
                  ) : (
                    <p className="arm-detail-note">No {SLOT_LABELS[selectedTpl.slot]} equipped yet</p>
                  )
                )}

                <div className="arm-actions">
                  <button
                    type="button"
                    className="arm-btn-primary"
                    data-sfx="custom"
                    onClick={() => {
                      // Equip lands the latch snap; unequip releases softer.
                      audio.click(selectedEquipped ? 'soft' : 'toggle');
                      if (selectedScaled) {
                        if (selectedEquipped) {
                          pushStatFloaters(selectedScaled, ZERO_STATS);
                        } else {
                          pushStatFloaters(
                            equippedItem && equippedTpl
                              ? scaledItemStats(equippedTpl, equippedItem.level)
                              : ZERO_STATS,
                            selectedScaled,
                          );
                        }
                      }
                      onEquip(heroId, selectedTpl.slot, selectedEquipped ? null : selected.uid);
                    }}
                  >
                    {selectedEquipped ? 'Unequip' : `Equip to ${hero.name}`}
                  </button>
                  <button
                    type="button"
                    className="arm-btn-upgrade"
                    data-sfx="custom"
                    disabled={!canUpgrade}
                    onClick={() => {
                      if (!canUpgrade || upgradeCost === null) return;
                      audio.playLevelUp();
                      showFloater(`-${upgradeCost}`, 'cost');
                      if (selectedEquipped && selectedScaled) {
                        pushStatFloaters(
                          selectedScaled,
                          scaledItemStats(selectedTpl, selected.level + 1),
                        );
                      }
                      onUpgrade(selected.uid);
                    }}
                  >
                    {upgradeCost === null ? 'Max level' : (
                      <span className="ui-currency-inline">Upgrade (<CurrencyIcon kind="essence" size={13} /> {upgradeCost} Essence)</span>
                    )}
                  </button>
                  {!selectedEquipped && (
                    <button
                      type="button"
                      className="arm-btn-salvage"
                      data-sfx="custom"
                      onClick={() => {
                        audio.click('danger');
                        showFloater(`+${salvageVal}`, 'gain');
                        onSalvage(selected.uid);
                      }}
                    >
                      Salvage (+{salvageVal})
                    </button>
                  )}
                </div>
              </>
            ) : (
              <p className="arm-empty-note">Select a piece of gear to inspect, upgrade, or salvage.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
