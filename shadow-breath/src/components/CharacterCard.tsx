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
    <button className={`hunter-icon-card${selected ? ' selected' : ''}`} type="button"
      data-char={character.id} aria-label={`Select ${character.name}, ${character.className}`}
      aria-pressed={selected} onClick={() => onSelect(character.id)}>
      <canvas className="hunter-icon-art" ref={canvasRef} width={128} height={128} aria-hidden="true" />
      <span className="hunter-icon-name">{character.name}</span>
      <span className="hunter-icon-class">{character.className}</span>
      <span className="hunter-icon-check" aria-hidden="true">✓</span>
    </button>
  );
}
