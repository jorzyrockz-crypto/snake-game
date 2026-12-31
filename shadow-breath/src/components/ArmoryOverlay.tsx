import { useEffect, useState } from 'react';
import type { AudioManager } from '../audio';
import { assetUrl } from '../game/assets';
import { CHARACTERS } from '../game/config';
import {
  EQUIP_MAX_LEVEL,
  EQUIP_RARITY_META,
  EQUIP_SLOTS,
  computeEquipBonuses,
  equipSalvageValue,
  equipUpgradeCost,
  getEquipTemplate,
  scaledItemStats,
  type EquipSlot,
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

function formatStatLine(stats: ReturnType<typeof scaledItemStats>): string {
  const parts: string[] = [];
  if (stats.atkPct > 0) parts.push(`+${Math.round(stats.atkPct * 100)}% ATK`);
  if (stats.hpPct > 0) parts.push(`+${Math.round(stats.hpPct * 100)}% HP`);
  if (stats.speedPct > 0) parts.push(`+${Math.round(stats.speedPct * 100)}% SPD`);
  if (stats.critChance > 0) parts.push(`+${Math.round(stats.critChance * 100)}% CRIT`);
  if (stats.energyPct > 0) parts.push(`+${Math.round(stats.energyPct * 100)}% ENG`);
  return parts.join(' · ') || 'No bonus';
}

export function ArmoryOverlay({
  heroId,
  equipSave,
  essence,
  audio,
  onEquip,
  onUpgrade,
  onSalvage,
  onSalvageCommons,
  onClose,
}: ArmoryOverlayProps) {
  const hero = CHARACTERS[heroId];
  const equippedSlots = equipSave.equippedByHero?.[heroId] ?? {};
  const [slotFilter, setSlotFilter] = useState<'all' | EquipSlot>('all');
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

  const filtered = slotFilter === 'all'
    ? equipSave.inventory
    : equipSave.inventory.filter((i) => getEquipTemplate(i.templateId)?.slot === slotFilter);

  const selected: OwnedEquipItem | undefined =
    equipSave.inventory.find((i) => i.uid === selectedUid) ?? filtered[0] ?? equipSave.inventory[0];
  const selectedTpl = selected ? getEquipTemplate(selected.templateId) : undefined;
  const selectedEquipped = selected && selectedTpl ? equippedSlots[selectedTpl.slot] === selected.uid : false;
  const upgradeCost = selected && selectedTpl ? equipUpgradeCost(selectedTpl.rarity, selected.level) : null;
  const salvageVal = selected && selectedTpl ? equipSalvageValue(selectedTpl.rarity, selected.level) : 0;
  const canUpgrade = upgradeCost !== null && essence >= upgradeCost;
  const totals = computeEquipBonuses(heroId, equipSave);

  const hasSpareCommons = equipSave.inventory.some((item) => {
    const tpl = getEquipTemplate(item.templateId);
    if (!tpl || tpl.rarity !== 'common') return false;
    return !Object.values(equipSave.equippedByHero ?? {}).some((s) => s && Object.values(s).includes(item.uid));
  });

  return (
    <div className="arm-backdrop" role="dialog" aria-modal="true" aria-label="Armory" onClick={onClose}>
      <div className="arm-panel" onClick={(e) => e.stopPropagation()}>
        <header className="arm-header">
          <div>
            <h2 className="arm-title">Armory</h2>
            <p className="arm-sub">
              {hero.name} loadout · {formatStatLine(totals)}
            </p>
          </div>
          <div className="arm-header-right">
            <span className="arm-essence">{essence.toLocaleString()} Essence</span>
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
                  <div className="arm-slot-item">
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
              {hasSpareCommons && (
                <button
                  type="button"
                  className="arm-salvage-all"
                  data-sfx="custom"
                  onClick={() => {
                    audio.click('soft');
                    onSalvageCommons(heroId);
                  }}
                >
                  Salvage commons
                </button>
              )}
            </div>

            <div className="arm-grid">
              {filtered.length === 0 ? (
                <p className="arm-empty-note">No items in this slot yet. Clear Episode stages to earn drops.</p>
              ) : (
                filtered.map((item) => {
                  const tpl = getEquipTemplate(item.templateId);
                  if (!tpl) return null;
                  const meta = EQUIP_RARITY_META[tpl.rarity];
                  const isEq = equippedSlots[tpl.slot] === item.uid;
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
                          {tpl.special ? '✦ ' : ''}{tpl.name}
                        </span>
                        <span className="arm-item-meta">
                          {SLOT_LABELS[tpl.slot]} · Lv. {item.level}{isEq ? ' · Equipped' : ''}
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
                      {EQUIP_RARITY_META[selectedTpl.rarity].label} · Lv. {selected.level} / {EQUIP_MAX_LEVEL}
                    </span>
                  </div>
                </div>
                <p className="arm-detail-desc">{selectedTpl.description}</p>
                <div className="arm-detail-stats">{formatStatLine(scaledItemStats(selectedTpl, selected.level))}</div>
                {selectedTpl.special && (
                  <div className="arm-detail-special" style={{ borderLeftColor: EQUIP_RARITY_META[selectedTpl.rarity].color }}>
                    <strong style={{ color: EQUIP_RARITY_META[selectedTpl.rarity].color }}>
                      ✦ {selectedTpl.special.name}
                    </strong>
                    <span>{selectedTpl.special.description}</span>
                  </div>
                )}

                <div className="arm-actions">
                  <button
                    type="button"
                    className="arm-btn-primary"
                    data-sfx="toggle"
                    onClick={() => onEquip(heroId, selectedTpl.slot, selectedEquipped ? null : selected.uid)}
                  >
                    {selectedEquipped ? 'Unequip' : `Equip to ${hero.name}`}
                  </button>
                  <button
                    type="button"
                    className="arm-btn-upgrade"
                    data-sfx="custom"
                    disabled={!canUpgrade}
                    onClick={() => {
                      if (!canUpgrade) return;
                      audio.playLevelUp();
                      onUpgrade(selected.uid);
                    }}
                  >
                    {upgradeCost === null ? 'Max level' : `Upgrade (${upgradeCost} Essence)`}
                  </button>
                  {!selectedEquipped && (
                    <button
                      type="button"
                      className="arm-btn-salvage"
                      data-sfx="toggle"
                      onClick={() => onSalvage(selected.uid)}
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
