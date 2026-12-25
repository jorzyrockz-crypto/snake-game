import { useEffect, useRef, useState } from 'react';
import type { AssetLibrary } from '../game/assets';
import { assetUrl } from '../game/assets';
import { BACKGROUNDS, CHARACTERS } from '../game/config';
import { drawCharacterPreview } from '../game/renderer';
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

function HeroPanel({ id, selected, assets }: { id: CharacterId; selected: boolean; assets: AssetLibrary }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const character = CHARACTERS[id];

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    let frame = 0;
    const draw = (timestamp: number) => {
      drawCharacterPreview(context, id, assets, timestamp);
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [assets, id]);

  return (
    <div className={`loading-hero${selected ? ' selected' : ''}`} data-char={id}>
      <canvas ref={canvasRef} width={256} height={256} aria-hidden="true" />
      <div className="loading-hero-nameplate">
        <span className="loading-hero-name">{character.name}</span>
        <span className="loading-hero-class">{character.className}</span>
      </div>
      {selected && <div className="loading-hero-badge">YOUR HUNTER</div>}
    </div>
  );
}

export function LoadingScreen({ progress, char, assets }: LoadingScreenProps) {
  const [tipIndex, setTipIndex] = useState(0);
  const clamped = Math.max(0, Math.min(100, Math.round(progress)));

  useEffect(() => {
    const timer = window.setInterval(() => {
      setTipIndex((current) => (current + 1) % TIPS.length);
    }, 3500);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div
      className="loading-screen"
      role="status"
      aria-label="Loading Shadow Breath"
      style={{ backgroundImage: `linear-gradient(180deg, rgba(5,9,18,.72), rgba(5,9,18,.55) 42%, rgba(4,7,14,.92)), url(${assetUrl(BACKGROUNDS.forest.file)})` }}
    >
      <div className="loading-inner">
        <header className="loading-brand">
          <div className="loading-eyebrow">Shadow Breath</div>
          <h1 className="loading-title">DEMON<span> HUNTER</span></h1>
          <div className="loading-tagline">Four Hunters · One Horde</div>
        </header>

        <div className="loading-heroes">
          {(Object.keys(CHARACTERS) as CharacterId[]).map((id) => (
            <HeroPanel key={id} id={id} selected={id === char} assets={assets} />
          ))}
        </div>

        <div className="loading-bottom">
          <div className="loading-tip" key={tipIndex}>
            <span className="loading-tip-label">Tip</span>
            <span>{TIPS[tipIndex]}</span>
          </div>
          <div className="loading-bar-row">
            <div
              className="loading-bar"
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
          <div className="loading-status">
            {clamped >= 100 ? 'Entering the shrine…' : 'Loading battle resources…'}
          </div>
        </div>
      </div>
    </div>
  );
}
