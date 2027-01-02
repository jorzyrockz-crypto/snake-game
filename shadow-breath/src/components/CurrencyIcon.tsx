import { assetUrl } from '../game/assets';

export type CurrencyKind = 'coin' | 'essence' | 'marks' | 'fragment';

const CURRENCY_PATHS: Record<CurrencyKind, string> = {
  coin: 'ui/coin.webp',
  essence: 'ui/essence.webp',
  marks: 'ui/marks.webp',
  fragment: 'ui/pet-fragment.webp',
};

export function CurrencyIcon({
  kind,
  size = 14,
  className,
}: {
  kind: CurrencyKind;
  size?: number;
  className?: string;
}) {
  return (
    <img
      src={assetUrl(CURRENCY_PATHS[kind])}
      alt=""
      width={size}
      height={size}
      draggable={false}
      aria-hidden="true"
      className={className ? `ui-currency-icon ${className}` : 'ui-currency-icon'}
    />
  );
}
