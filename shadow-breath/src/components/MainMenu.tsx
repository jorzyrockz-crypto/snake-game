import type { CSSProperties } from 'react';
import { assetUrl } from '../game/assets';
import { BASIC_ATTACK_NAMES, CHARACTERS, HERO_SKILL_IDS, SKILL_DEFINITIONS } from '../game/config';
import type { CharacterId, GameMode, SaveData } from '../game/types';
import { CharacterCard } from './CharacterCard';
import type { AssetLibrary } from '../game/assets';

interface MainMenuProps {
  save: SaveData;
  assets: AssetLibrary;
  onSelectChar: (id: CharacterId) => void;
  onSelectMode: (mode: GameMode) => void;
  onStart: () => void;
  onResetSave: () => void;
}

export function MainMenu({ save, assets, onSelectChar, onSelectMode, onStart, onResetSave }: MainMenuProps) {
  const heroStyle = {
    backgroundImage: `linear-gradient(90deg,rgba(5,8,15,.97) 0%,rgba(5,8,15,.88) 36%,rgba(5,8,15,.38) 58%,rgba(5,8,15,.62) 100%),url("${assetUrl('splash-screen.webp')}")`,
    backgroundSize: 'cover',
    backgroundPosition: '65% 24%',
  } as CSSProperties;

  return (
    <section className="screen" id="menuScreen">
      <div className="hero" style={heroStyle}>
        <div className="hero-copy">
          <div className="eyebrow">A four-hunter action RPG</div>
          <h1>Shadow Breath <span>Demon Hunter</span></h1>
          <p>Step into a world where the shadows are waking. Choose your hunter, chain your signature attacks, and unleash an ultimate before the demons close in.</p>
          <div className="hero-tag">✦ Roster: Yuki · Ren · Zeko · Lumi</div>
        </div>
      </div>

      <div className="menu-grid">
        <div>
          <div className="section-head">
            <div>
              <h2>Choose your path</h2>
              <p>
                {save.mode === 'survival'
                  ? (save.survivalBestWave > 0 || save.survivalBestScore > 0
                    ? `Best wave · W${save.survivalBestWave} · Best score · ${save.survivalBestScore.toLocaleString()}`
                    : 'No Survival runs yet')
                  : (save.best ? `Local best score · ${save.best.toLocaleString()}` : 'No Story runs yet')}
              </p>
            </div>
            <div className="mode-switch" aria-label="Game mode">
              <button className={`mode-btn${save.mode === 'story' ? ' active' : ''}`} type="button" data-mode="story" aria-pressed={save.mode === 'story'} onClick={() => onSelectMode('story')}>Story Campaign</button>
              <button className={`mode-btn${save.mode === 'survival' ? ' active' : ''}`} type="button" data-mode="survival" aria-pressed={save.mode === 'survival'} onClick={() => onSelectMode('survival')}>Endless Survival</button>
            </div>
          </div>
          <div className="roster" id="roster">
            {Object.values(CHARACTERS).map((character) => (
              <CharacterCard
                key={character.id}
                character={character}
                selected={save.char === character.id}
                assets={assets}
                onSelect={onSelectChar}
              />
            ))}
          </div>
        </div>
        <div className="menu-actions">
          <div className="menu-note">
            <strong>{save.mode === 'story' ? 'Six chapters · escalating demons and bosses' : 'Non-stop waves · mixed hordes · scaled bosses'}</strong><br />
            Progress and best scores are saved locally on this device.
          </div>
          <button className="primary-btn" type="button" id="startBtn" onClick={onStart}>Enter the hunt →</button>
        </div>
        <div className="control-strip">
          <span><b>A D / ← →</b> move</span><span><b>W S / ↑ ↓</b> change lane</span><span><b>Space</b> jump</span><span><b>J</b> {BASIC_ATTACK_NAMES[save.char]}</span><span><b>L</b> heavy</span>{HERO_SKILL_IDS[save.char].map((skill) => <span key={skill}><b>{SKILL_DEFINITIONS[skill].key}</b> {SKILL_DEFINITIONS[skill].name}</span>)}<span><b>E / K</b> {CHARACTERS[save.char].ultimate.replace(' (Shadow Burst)', '')}</span><span><b>Shift</b> dash</span><span><b>P / Esc</b> pause</span>
        </div>
        <div className="menu-footer"><span>Local prototype · four hunters · no cloud save</span><button type="button" className="reset-btn" onClick={onResetSave}>Reset save</button></div>
      </div>
    </section>
  );
}
