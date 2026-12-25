import { useEffect, useState } from 'react';
import type { AssetLibrary } from '../game/assets';
import { assetUrl } from '../game/assets';
import { CHARACTERS } from '../game/config';
import type { CharacterId } from '../game/types';

const TIPS = [
  'Parry the samurai\'s charge with a heavy strike (L) to break his assault.',
  'Lumi\'s Spirit Thread makes demons take +25% damage — bloom it with your next arrow.',
  'Zeko builds Momentum with every hit; at max stacks his strikes chain lightning.',
  'Ren\'s Ignite stacks detonate when he breathes dragon fire. Feed the burn!',
  'Yuki\'s frost slows demons and her tempest speeds her up. Stay chilly, stay alive.',
  'Dash (Shift) grants brief invulnerability — slip through telegraphs, not into them.',
  'Stand in glowing safe zones when the shrine shatters. The floor is not lava. It\'s worse.',
  'A full Shadow Gauge (E/K) unleashes your ultimate. Spend it before the boss does.',
  'Lumi\'s arrows pierce whole lanes — line demons up and let one shot thread them all.',
];

interface LoadingScreenProps {
  progress: number;
  char: CharacterId;
  assets: AssetLibrary;
}

export function LoadingScreen({ progress, char }: LoadingScreenProps) {
  const [tipIndex, setTipIndex] = useState(0);
  const clamped = Math.max(0, Math.min(100, Math.round(progress)));
  const hunter = CHARACTERS[char];

  useEffect(() => {
    const timer = window.setInterval(() => {
      setTipIndex((current) => (current + 1) % TIPS.length);
    }, 3500);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div
      className="loading-screen splash-screen"
      role="status"
      aria-label="Loading Shadow Breath"
      style={{
        backgroundImage: `linear-gradient(180deg, rgba(5,9,18,.28), rgba(5,9,18,.08) 40%, rgba(4,7,14,.55) 72%, rgba(4,7,14,.92)), url(${assetUrl('splash-screen.webp')})`,
        backgroundPosition: 'center 38%',
      }}
    >
      <div className="loading-inner splash-inner">
        <div className="splash-hunter" aria-hidden="true">
          Your Hunter · <strong>{hunter.name}</strong> · {hunter.className}
        </div>
        <div className="loading-bottom splash-bottom">
          <div className="loading-tip stage-loading-tip" key={tipIndex}>
            <span className="loading-tip-label">Tip</span>
            <span>{TIPS[tipIndex]}</span>
          </div>
          <div className="loading-bar-row">
            <div
              className="loading-bar stage-loading-bar"
              role="progressbar"
              aria-valuenow={clamped}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Loading progress"
            >
              <i style={{ width: `${clamped}%` }} />
            </div>
            <div className="loading-percent">{clamped}%</div>
          </div>
          <div className="loading-status splash-status">
            {clamped >= 100 ? 'Entering the shrine…' : 'Loading battle resources…'}
          </div>
        </div>
      </div>
    </div>
  );
}
