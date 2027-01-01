import { useMemo, useState } from 'react';
import type { AudioManager } from '../audio';
import { assetUrl } from '../game/assets';
import { CurrencyIcon } from './CurrencyIcon';
import { EQUIP_RARITY_META, getEquipTemplate } from '../game/equipment';
import {
  ARENA_EXCHANGE_OFFERS,
  ESSENCE_POUCH_AMOUNT,
  ESSENCE_POUCH_COIN_PRICE,
  KEYSTONE_SEAL_COIN_PRICE,
  KEYSTONE_SEAL_WEEKLY_CAP,
  PET_FRAGMENT_BUNDLE_AMOUNT,
  PET_FRAGMENT_BUNDLE_COIN_PRICE,
  PET_FRAGMENT_BUNDLE_WEEKLY_CAP,
  generateDailyMarketOffers,
  marketRerollCost,
  type ArenaExchangeOffer,
  type MarketGearOffer,
  type ShopSaveState,
  type ShopTabId,
} from '../game/shop';
import '../styles/editorial-shop.css';

interface ShopOverlayProps {
  coins: number;
  essence: number;
  marks: number;
  shop: ShopSaveState;
  audio?: AudioManager | null;
  onBuyMarketGear: (offer: MarketGearOffer) => void;
  onRerollMarket: () => void;
  onBuyEssencePouch: () => void;
  onBuyKeystoneSealCoins: () => void;
  onBuyPetFragments?: () => void;
  hasLockedPet?: boolean;
  onBuyArenaOffer: (offer: ArenaExchangeOffer) => void;
  onClose: () => void;
}

export function ShopOverlay({
  coins,
  essence,
  marks,
  shop,
  audio,
  onBuyMarketGear,
  onRerollMarket,
  onBuyEssencePouch,
  onBuyKeystoneSealCoins,
  onBuyPetFragments,
  hasLockedPet = false,
  onBuyArenaOffer,
  onClose,
}: ShopOverlayProps) {
  const [tab, setTab] = useState<ShopTabId>('market');

  const marketOffers = useMemo(
    () => generateDailyMarketOffers(shop.dateKey, shop.rerollCount),
    [shop.dateKey, shop.rerollCount],
  );
  const rerollCost = marketRerollCost(shop.rerollCount);
  const sealCoinBought = shop.weeklyPurchases['market-seal'] ?? 0;
  const sealCoinLeft = Math.max(0, KEYSTONE_SEAL_WEEKLY_CAP - sealCoinBought);
  const fragBundleBought = shop.weeklyPurchases['market-pet-frag'] ?? 0;
  const fragBundleLeft = Math.max(0, PET_FRAGMENT_BUNDLE_WEEKLY_CAP - fragBundleBought);

  return (
    <div className="shop-backdrop" role="dialog" aria-modal="true" aria-label="In-Game Shop">
      <div className="shop-shell">
        <header className="shop-header">
          <div>
            <h2 className="shop-title">Shrine Market</h2>
            <p className="shop-sub">In-game currency only · {shop.keystoneSeals} Keystone Seal{shop.keystoneSeals === 1 ? '' : 's'} owned</p>
          </div>
          <div className="shop-balances">
            <span className="shop-bal is-coin ui-currency-inline">
              <CurrencyIcon kind="coin" size={18} />
              <strong>{coins.toLocaleString()}</strong> Coins
            </span>
            <span className="shop-bal ui-currency-inline">
              <CurrencyIcon kind="essence" size={18} />
              <strong>{essence.toLocaleString()}</strong> Essence
            </span>
            <span className="shop-bal is-mark ui-currency-inline">
              <CurrencyIcon kind="marks" size={18} />
              <strong>{marks.toLocaleString()}</strong> Marks
            </span>
            <button type="button" className="shop-close" onClick={onClose} aria-label="Close Shop">×</button>
          </div>
        </header>

        <nav className="shop-tabs" role="tablist" aria-label="Shop sections">
          {([
            ['market', 'Gear Stall'],
            ['arena', 'Arena Exchange'],
            ['seals', 'Staples & Seals'],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              className={`shop-tab ${tab === id ? 'is-active' : ''}`}
              onClick={() => {
                audio?.click('soft');
                setTab(id);
              }}
            >
              {label}
            </button>
          ))}
        </nav>

        {tab === 'market' && (
          <section className="shop-section">
            <div className="shop-section-head">
              <span>Daily Rotating Gear ({shop.dateKey})</span>
              <button
                type="button"
                className="shop-reroll-btn"
                disabled={rerollCost === null || coins < rerollCost}
                onClick={() => {
                  audio?.click();
                  onRerollMarket();
                }}
              >
                {rerollCost === null ? 'Reroll limit reached' : (
                  <span className="ui-currency-inline">Refresh · <CurrencyIcon kind="coin" size={13} /> {rerollCost} Coins</span>
                )}
              </button>
            </div>
            <div className="shop-grid">
              {marketOffers.map((offer) => {
                const tpl = getEquipTemplate(offer.templateId);
                if (!tpl) return null;
                const meta = EQUIP_RARITY_META[tpl.rarity];
                const bought = shop.purchasedOfferIds.includes(offer.id);
                const affordable = !bought && coins >= offer.coinPrice;
                return (
                  <article key={offer.id} className="shop-card">
                    <div className="shop-card-top">
                      <img src={assetUrl(tpl.icon)} alt="" className="shop-item-icon" />
                      <div>
                        <span className="shop-rarity" style={{ color: meta.color }}>{meta.label} · {tpl.slot}</span>
                        <h3 className="shop-card-title">{tpl.name}</h3>
                      </div>
                    </div>
                    {tpl.special && (
                      <p className="shop-card-desc"><strong>{tpl.special.name}:</strong> {tpl.special.description}</p>
                    )}
                    <button
                      type="button"
                      className="shop-buy-btn"
                      disabled={!affordable}
                      onClick={() => {
                        audio?.click();
                        onBuyMarketGear(offer);
                      }}
                    >
                      {bought ? 'Purchased' : (
                        <span className="ui-currency-inline"><CurrencyIcon kind="coin" size={14} /> {offer.coinPrice.toLocaleString()} Coins</span>
                      )}
                    </button>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {tab === 'arena' && (
          <section className="shop-section">
            <div className="shop-section-head">
              <span>Spend Arena Marks earned in ranked duels</span>
            </div>
            <div className="shop-grid">
              {ARENA_EXCHANGE_OFFERS.map((offer) => {
                const isTitleOwned = offer.titleId ? shop.unlockedShopTitles.includes(offer.titleId) : false;
                const boughtThisWeek = offer.weeklyCap ? (shop.weeklyPurchases[offer.id] ?? 0) : 0;
                const capped = offer.weeklyCap !== undefined && boughtThisWeek >= offer.weeklyCap;
                const affordable = !isTitleOwned && !capped && marks >= offer.marksCost;
                return (
                  <article key={offer.id} className="shop-card">
                    <span className="shop-rarity is-mark">
                      {offer.weeklyCap ? `${offer.weeklyCap - boughtThisWeek}/${offer.weeklyCap} left this week` : 'One-time prestige'}
                    </span>
                    <h3 className="shop-card-title">{offer.label}</h3>
                    <p className="shop-card-desc">{offer.description}</p>
                    <button
                      type="button"
                      className="shop-buy-btn is-mark"
                      disabled={!affordable}
                      onClick={() => {
                        audio?.click();
                        onBuyArenaOffer(offer);
                      }}
                    >
                      {isTitleOwned ? 'Owned' : capped ? 'Weekly cap reached' : (
                        <span className="ui-currency-inline"><CurrencyIcon kind="marks" size={14} /> {offer.marksCost} Marks</span>
                      )}
                    </button>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {tab === 'seals' && (
          <section className="shop-section">
            <div className="shop-section-head">
              <span>Fixed staples available every day</span>
            </div>
            <div className="shop-grid">
              <article className="shop-card">
                <span className="shop-rarity is-coin">{sealCoinLeft}/{KEYSTONE_SEAL_WEEKLY_CAP} left this week</span>
                <h3 className="shop-card-title">Keystone Seal</h3>
                <p className="shop-card-desc">
                  Counts as a Shrine Medal for unlocking Tier-3 Skill Tree Keystones across your 8-hero roster.
                </p>
                <button
                  type="button"
                  className="shop-buy-btn"
                  disabled={sealCoinLeft <= 0 || coins < KEYSTONE_SEAL_COIN_PRICE}
                  onClick={() => {
                    audio?.click();
                    onBuyKeystoneSealCoins();
                  }}
                >
                  {sealCoinLeft <= 0 ? 'Weekly cap reached' : (
                    <span className="ui-currency-inline"><CurrencyIcon kind="coin" size={14} /> {KEYSTONE_SEAL_COIN_PRICE.toLocaleString()} Coins</span>
                  )}
                </button>
              </article>

              <article className="shop-card">
                <span className="shop-rarity">Always in stock</span>
                <h3 className="shop-card-title ui-currency-inline">
                  <CurrencyIcon kind="essence" size={16} /> Essence Pouch (+{ESSENCE_POUCH_AMOUNT})
                </h3>
                <p className="shop-card-desc">
                  Convert spare Coins into Demon Essence for Armory, Pet, or Skill Tree upgrades.
                </p>
                <button
                  type="button"
                  className="shop-buy-btn"
                  disabled={coins < ESSENCE_POUCH_COIN_PRICE}
                  onClick={() => {
                    audio?.click();
                    onBuyEssencePouch();
                  }}
                >
                  <span className="ui-currency-inline"><CurrencyIcon kind="coin" size={14} /> {ESSENCE_POUCH_COIN_PRICE.toLocaleString()} Coins</span>
                </button>
              </article>

              {onBuyPetFragments && (
                <article className="shop-card">
                  <span className="shop-rarity is-coin">{fragBundleLeft}/{PET_FRAGMENT_BUNDLE_WEEKLY_CAP} left this week</span>
                  <h3 className="shop-card-title">Pet Fragment Bundle (+{PET_FRAGMENT_BUNDLE_AMOUNT})</h3>
                  <p className="shop-card-desc">
                    Grants {PET_FRAGMENT_BUNDLE_AMOUNT} fragments toward your active hero&apos;s locked companion (or lowest-progress pet).
                  </p>
                  <button
                    type="button"
                    className="shop-buy-btn"
                    disabled={!hasLockedPet || fragBundleLeft <= 0 || coins < PET_FRAGMENT_BUNDLE_COIN_PRICE}
                    onClick={() => {
                      audio?.click();
                      onBuyPetFragments();
                    }}
                  >
                    {!hasLockedPet
                      ? 'All pets unlocked'
                      : fragBundleLeft <= 0
                        ? 'Weekly cap reached'
                        : <span className="ui-currency-inline"><CurrencyIcon kind="coin" size={14} /> {PET_FRAGMENT_BUNDLE_COIN_PRICE.toLocaleString()} Coins</span>}
                  </button>
                </article>
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
