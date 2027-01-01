import { assetUrl } from '../game/assets';

export function PlayerTitleBadge({
  medalPath,
  titleLabel,
  accent,
  size = 'sm',
  className,
}: {
  medalPath?: string | null;
  titleLabel?: string | null;
  accent?: string;
  size?: 'sm' | 'md';
  className?: string;
}) {
  if (!medalPath && !titleLabel) return null;
  const iconSize = size === 'md' ? 18 : 15;
  return (
    <span
      className={`ui-title-badge is-${size}${className ? ` ${className}` : ''}`}
      style={accent ? { color: accent, borderColor: `${accent}55` } : undefined}
    >
      {medalPath && (
        <img
          src={assetUrl(medalPath)}
          alt=""
          width={iconSize}
          height={iconSize}
          draggable={false}
          aria-hidden="true"
          className="ui-title-badge-medal"
        />
      )}
      {titleLabel && <span className="ui-title-badge-text">{titleLabel}</span>}
    </span>
  );
}
