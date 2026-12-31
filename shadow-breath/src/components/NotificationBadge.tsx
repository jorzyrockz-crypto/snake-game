import type { MenuBadgeState } from '../game/notifications';
import '../styles/editorial-notifications.css';

export function NotificationBadge({ state }: { state?: MenuBadgeState }) {
  if (!state || state.kind === 'none') return null;
  if (state.kind === 'count') {
    const label = state.count > 99 ? '99+' : String(state.count);
    return (
      <span className="notif-pill" aria-hidden="true">
        {label}
      </span>
    );
  }
  return <span className="notif-dot" aria-hidden="true" />;
}
