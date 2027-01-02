import { Component, Suspense, lazy, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';
import './hybrid.css';
import './desktop-hud.css';
import './touch-controls.css';
import './styles/hero-spotlight.css';
import './styles/editorial-settings.css';
import './styles/editorial-results.css';
import './styles/editorial-unlock.css';
import './styles/editorial-stage-loading.css';
import './styles/touch-safeguards.css';
import { registerGameServiceWorker } from './swRegister';
import { DEV_UNLOCK_DEFAULTS, applyDevUnlockFromQuery, isDevUnlocked } from './game/devUnlocks';

// `?unlock=abyss` before the first render, so the menu never paints a locked mode
// it is about to open. Cleared with `?unlock=none`.
const devUnlock = applyDevUnlockFromQuery();
if (devUnlock.unlocked.length > 0) {
  console.info(`[dev] unlocked: ${devUnlock.unlocked.join(', ')} (close with ?unlock=none)`);
} else if (devUnlock.cleared) {
  console.info('[dev] development unlocks closed (reopen with ?unlock=abyss)');
}
if (DEV_UNLOCK_DEFAULTS.some((feature) => isDevUnlocked(feature))) {
  console.info(`[dev] this branch opens: ${DEV_UNLOCK_DEFAULTS.join(', ')} (?unlock=none to see the locked path)`);
}

registerGameServiceWorker();

// Isolated PixiJS proofs-of-concept: `?pixi-prototype=1` renders the toy-scene
// Canvas-vs-Pixi benchmark and `?pixi-battle=1` renders a real Stage 1 fight
// through PixiJS, both instead of the Canvas 2D game. The chunks are lazy so
// normal play never loads PixiJS.
const PixiPrototype = lazy(() => import('./components/PixiPrototype'));
const PixiBattlePrototype = lazy(() => import('./components/PixiBattlePrototype'));
const searchParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams();
const isPixiPrototype = searchParams.has('pixi-prototype');
const isPixiBattle = searchParams.has('pixi-battle');

interface ErrorBoundaryState {
  error: Error | null;
}

/** Prevents blank white/black screens on mobile browsers by showing a clear recovery UI. */
class AppErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            display: 'grid',
            placeItems: 'center',
            padding: '24px',
            background: '#05080f',
            color: '#f8fafc',
            textAlign: 'center',
            fontFamily: 'system-ui, -apple-system, sans-serif',
          }}
        >
          <div style={{ maxWidth: 420 }}>
            <div style={{ fontSize: 10, letterSpacing: '0.24em', textTransform: 'uppercase', color: '#fde68a', fontWeight: 800 }}>
              Shadow Breath
            </div>
            <h1 style={{ fontFamily: 'Georgia, serif', fontWeight: 500, fontSize: 32, margin: '8px 0' }}>
              Unable to load
            </h1>
            <p style={{ fontSize: 13, color: 'rgba(203,213,225,0.8)', lineHeight: 1.5, marginBottom: 18 }}>
              {this.state.error.message || 'An unexpected display error occurred on this device.'}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{
                padding: '10px 26px',
                border: '1px solid rgba(253,230,138,0.7)',
                background: 'rgba(212,168,87,0.2)',
                color: '#fffbeb',
                fontSize: 11,
                fontWeight: 800,
                letterSpacing: '0.2em',
                textTransform: 'uppercase',
                cursor: 'pointer',
              }}
            >
              Reload Game
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const root = document.getElementById('root');
if (!root) throw new Error('Root element is missing.');
createRoot(root).render(
  <AppErrorBoundary>
    {isPixiBattle ? (
      <Suspense fallback={null}>
        <PixiBattlePrototype />
      </Suspense>
    ) : isPixiPrototype ? (
      <Suspense fallback={null}>
        <PixiPrototype />
      </Suspense>
    ) : (
      <App />
    )}
  </AppErrorBoundary>,
);
