import type { Ref } from 'react';

interface SettingsButtonProps {
  onClick: () => void;
  /** 'chrome' floats over menus/title, 'battle' sits clear of the in-battle HUD. */
  variant?: 'chrome' | 'battle';
  hidden?: boolean;
  buttonRef?: Ref<HTMLButtonElement>;
}

/**
 * The single settings entry point for the whole app.
 *
 * Every screen renders this same component (App for the shell, BattleScreen for
 * the fight) so the gear looks and behaves identically everywhere; screens only
 * differ in what they do on click.
 */
export function SettingsButton({ onClick, variant = 'chrome', hidden = false, buttonRef }: SettingsButtonProps) {
  if (hidden) return null;
  return (
    <button
      ref={buttonRef}
      id={variant === 'battle' ? 'battleSettingsBtn' : 'settingsBtn'}
      type="button"
      className={`settings-gear settings-gear-${variant}`}
      data-sfx="toggle"
      aria-label="Settings"
      title="Settings"
      onClick={onClick}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path
          fill="currentColor"
          d="M19.14 12.94c.04-.3.06-.61.06-.94s-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.49.49 0 0 0-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.48.48 0 0 0-.48-.41h-3.84a.48.48 0 0 0-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96a.49.49 0 0 0-.59.22L2.74 8.87a.49.49 0 0 0 .12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32a.49.49 0 0 0-.12-.61l-2.01-1.58ZM12 15.6A3.6 3.6 0 1 1 12 8.4a3.6 3.6 0 0 1 0 7.2Z"
        />
      </svg>
    </button>
  );
}
