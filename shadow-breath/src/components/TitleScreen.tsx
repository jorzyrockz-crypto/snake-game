import { useState } from 'react';
import { assetUrl } from '../game/assets';
import type { SaveData } from '../game/types';

interface TitleScreenProps {
  save: SaveData;
  onNewGame: () => void;
  onContinue: () => void;
  onSurvival: () => void;
  onToggleMute: () => void;
  onCredits: () => void;
}

export function TitleScreen({ save, onNewGame, onContinue, onSurvival, onToggleMute, onCredits }: TitleScreenProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const style = {
    backgroundImage: `linear-gradient(90deg,rgba(3,7,15,.94) 0%,rgba(3,7,15,.72) 42%,rgba(3,7,15,.22) 72%,rgba(3,7,15,.62) 100%),linear-gradient(0deg,rgba(3,7,15,.72),transparent 55%),url("${assetUrl('splash-screen.webp')}")`,
  };
  return (
    <section className="title-screen" style={style}>
      <div className="title-topline"><span>AN ORIGINAL ACTION RPG</span><span>v1.0 · WISTERIA FRONTIER</span></div>
      <div className="title-content">
        <div className="title-mark">影</div>
        <div className="title-eyebrow">THE NIGHT IS NOT YOURS</div>
        <h1>SHADOW<br/><em>BREATH</em></h1>
        <div className="title-subtitle">DEMON HUNTER</div>
        <p className="title-description">When darkness rises, the blade remembers.<br/>Choose your path. Defy the night.</p>
        <div className="title-actions">
          <button className="title-primary" onClick={onNewGame}><span>01</span> NEW GAME <b>↗</b></button>
          <button className="title-secondary" onClick={onContinue}><span>02</span> CONTINUE <small>LAST LOADOUT</small></button>
          <button className="title-secondary" onClick={onSurvival}><span>03</span> ENDLESS SURVIVAL <b>∞</b></button>
        </div>
      </div>
      <div className="title-bottomline">
        <span>六人のハンター · SIX HUNTERS. ONE FRONTIER.</span>
        <div>
          <button onClick={() => setSettingsOpen(true)}>SETTINGS</button>
          <button onClick={onCredits}>CREDITS</button>
          <button onClick={onToggleMute}>{save.muted ? 'SOUND OFF' : 'SOUND ON'}</button>
        </div>
      </div>
      {settingsOpen && <div className="title-modal-backdrop" role="presentation" onClick={() => setSettingsOpen(false)}>
        <section className="title-modal" role="dialog" aria-modal="true" aria-label="Settings" onClick={event => event.stopPropagation()}>
          <div className="title-eyebrow">GAME OPTIONS</div><h2>Settings</h2>
          <button className="settings-row" onClick={onToggleMute}><span>Music & sound effects</span><strong>{save.muted ? 'OFF' : 'ON'}</strong></button>
          <p>Audio setting is saved on this device.</p>
          <button className="title-primary modal-close" onClick={() => setSettingsOpen(false)}>DONE</button>
        </section>
      </div>}
    </section>
  );
}
