import { useEffect, useRef } from 'react';
import type { AssetLibrary } from '../game/assets';
import { drawCharacterPreview } from '../game/renderer';
import type { CharacterConfig } from '../game/types';

interface CharacterCardProps {
  character: CharacterConfig;
  selected: boolean;
  assets: AssetLibrary;
  onSelect: (id: CharacterConfig['id']) => void;
}

export function CharacterCard({ character, selected, assets, onSelect }: CharacterCardProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    let frame = 0;
    const draw = (timestamp: number) => {
      drawCharacterPreview(context, character.id, assets, timestamp);
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [assets, character.id]);

  return (
    <button
      className={`hunter-card${selected ? ' selected' : ''}`}
      type="button"
      data-char={character.id}
      aria-pressed={selected}
      onClick={() => onSelect(character.id)}
    >
      <canvas className="portrait" ref={canvasRef} width={256} height={256} aria-hidden="true" />
      <span className="card-copy">
        <span className="card-kicker">{character.id === 'yuki' ? 'Control · Defense' : character.id === 'ren' ? 'Aggression · Burn' : character.id === 'lumi' ? 'Range · Spirit Threads' : character.id === 'theo' ? 'Guard · Companion' : character.id === 'asta' ? 'Illusion · Shadow Hex' : character.id === 'hana' ? 'Range · Sakura Arcana' : character.id === 'jorux' ? 'Melee · Azure Dragon Ki' : 'Mobility · Chain Lightning'}</span>
        <span className="card-name">{character.name}</span>
        <span className="card-class">{character.className}</span>
        <span className="card-desc">{character.description}</span>
        <span className="card-skill"><strong>{character.ultimate}</strong>{character.skillDescription}</span>
      </span>
      <span className="card-check" aria-hidden="true">✓</span>
    </button>
  );
}
