import type { CSSProperties } from 'react';
import { assetUrl } from '../game/assets';
import { BASIC_ATTACK_NAMES, CHARACTERS, HERO_SKILL_IDS, SKILL_DEFINITIONS, STORY_CHAPTERS } from '../game/config';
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
    backgroundImage: `linear-gradient(90deg,rgba(5,8,15,.97) 0%,rgba(5,8,15,.88) 34%,rgba(5,8,15,.34) 62%,rgba(5,8,15,.58) 100%),url("${assetUrl('splash-screen.webp')}")`,
    backgroundSize: 'cover',
    backgroundPosition: '65% 24%',
  } as CSSProperties;

  const hunterCount = Object.keys(CHARACTERS).length;
  const selectedHunter = CHARACTERS[save.char];

  return (
    <section className="screen menu-screen" id="menuScreen">
      <div className="hero" style={heroStyle}>
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-mark" /> ORIGINAL ANIME ACTION RPG</div>
          <h1>Shadow Breath <span>Demon Hunter</span></h1>
          <p>Choose your hunter. Master a signature combat style. Face the demons of the Wisteria Frontier through a story campaign or an endless night of survival.</p>
          <div className="hero-meta" aria-label="Game features">
            <div><strong>{String(hunterCount).padStart(2, '0')}</strong><span>PLAYABLE HUNTERS</span></div>
            <div><strong>{String(STORY_CHAPTERS).padStart(2, '0')}</strong><span>STORY CHAPTERS</span></div>
            <div><strong>02</strong><span>GAME MODES</span></div>
          </div>
          <div className="hero-tag">✦ THE WISTERIA FRONTIER AWAITS</div>
        </div>
      </div>

      <div className="menu-grid">
        <div className="roster-panel">
          <div className="section-head">
            <div className="section-intro">
              <div className="section-kicker">YOUR SQUAD</div>
              <h2>Choose your hunter</h2>
              <p>Select a fighter to reveal their strengths and signature abilities.</p>
            </div>
            <div className="mode-switch" aria-label="Game mode">
              <button className={`mode-btn${save.mode === 'story' ? ' active' : ''}`} type="button" data-mode="story" aria-pressed={save.mode === 'story'} onClick={() => onSelectMode('story')}>
                <span className="mode-icon">✧</span><span>Story Campaign</span>
              </button>
              <button className={`mode-btn${save.mode === 'survival' ? ' active' : ''}`} type="button" data-mode="survival" aria-pressed={save.mode === 'survival'} onClick={() => onSelectMode('survival')}>
                <span className="mode-icon">∞</span><span>Endless Survival</span>
              </button>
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

        <aside className="mission-panel" aria-label="Mission briefing">
          <div className="mission-topline"><span className="mission-seal">✦</span><span>MISSION BRIEFING</span></div>
          <div className="mission-kicker">{save.mode === 'story' ? 'THE MAIN CAMPAIGN' : 'SURVIVE THE NIGHT'}</div>
          <h3>{save.mode === 'story' ? 'The Wisteria Frontier' : 'Endless Night'}</h3>
          <p>{save.mode === 'story'
            ? 'A corrupted shrine. A growing demon army. Fight through six chapters and face the darkness waiting at the end.'
            : 'The demon ranks never stop. Hold your ground, build your score, and see how long your hunter can endure.'}</p>

          <div className="mission-facts">
            <div><span>SELECTED HUNTER</span><strong>{selectedHunter.name} <small>{selectedHunter.className}</small></strong></div>
            <div><span>{save.mode === 'story' ? 'CAMPAIGN LENGTH' : 'RUN TYPE'}</span><strong>{save.mode === 'story' ? `${STORY_CHAPTERS} chapters` : 'Unlimited waves'}</strong></div>
            <div><span>LOCAL BEST</span><strong>{save.best ? save.best.toLocaleString() : '—'}</strong></div>
          </div>

          <button className="primary-btn" type="button" id="startBtn" onClick={onStart}>
            <span><small>YOUR NEXT CHAPTER BEGINS</small>Enter the hunt</span><b aria-hidden="true">↗</b>
          </button>
          <div className="mission-foot"><span className="mission-dot" /> Progress is saved locally on this device.</div>
        </aside>

        <div className="control-strip" aria-label="Game controls">
          <div className="control-strip-kicker">FIELD CONTROLS</div>
          <span className="control-chip"><b>A D / ← →</b> Move</span>
          <span className="control-chip"><b>W S / ↑ ↓</b> Change lane</span>
          <span className="control-chip"><b>Space</b> Jump</span>
          <span className="control-chip"><b>J</b> {BASIC_ATTACK_NAMES[save.char]}</span>
          <span className="control-chip"><b>L</b> Heavy strike</span>
          {HERO_SKILL_IDS[save.char].map((skill) => (
            <span className="control-chip" key={skill}><b>{SKILL_DEFINITIONS[skill].key}</b> {SKILL_DEFINITIONS[skill].name}</span>
          ))}
          <span className="control-chip"><b>E / K</b> {selectedHunter.ultimate.replace(' (Shadow Burst)', '')}</span>
          <span className="control-chip"><b>Shift</b> Dash</span>
          <span className="control-chip"><b>P / Esc</b> Pause</span>
        </div>

        <div className="menu-footer">
          <span>SHADOW BREATH <i>·</i> A hunter's resolve is stronger than the night.</span>
          <button type="button" className="reset-btn" onClick={onResetSave}>Reset local save</button>
        </div>
      </div>
    </section>
  );
}
