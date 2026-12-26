import { useEffect, useRef } from 'react';
import { BASIC_ATTACK_NAMES, CHARACTERS, HERO_SKILL_IDS, SKILL_DEFINITIONS, STORY_CHAPTERS } from '../game/config';
import type { CharacterId, GameMode, SaveData } from '../game/types';
import { CharacterCard } from './CharacterCard';
import { drawCharacterPreview } from '../game/renderer';
import type { AssetLibrary } from '../game/assets';

interface MainMenuProps {
  save: SaveData;
  assets: AssetLibrary;
  onSelectChar: (id: CharacterId) => void;
  onSelectMode: (mode: GameMode) => void;
  onStart: () => void;
  onBack: () => void;
  onResetSave: () => void;
}

const roles: Record<CharacterId, string> = {
  yuki: 'CONTROL · DEFENSE', ren: 'AGGRESSION · BURN', zeko: 'MOBILITY · CHAIN LIGHTNING',
  lumi: 'RANGE · SPIRIT THREADS', theo: 'GUARD · COMPANION', vexa: 'ILLUSION · SHADOW HEX',
};

export function MainMenu({ save, assets, onSelectChar, onSelectMode, onStart, onBack, onResetSave }: MainMenuProps) {
  const hunterCount = Object.keys(CHARACTERS).length;
  const selectedHunter = CHARACTERS[save.char];
  const portraitRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = portraitRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    let frame = 0;
    const draw = (timestamp: number) => {
      drawCharacterPreview(context, save.char, assets, timestamp);
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [assets, save.char]);

  const stats = [
    { label: 'Attack', value: selectedHunter.damage, max: 30 },
    { label: 'Defense', value: selectedHunter.hp, max: 140 },
    { label: 'Mobility', value: selectedHunter.speed, max: 300 },
    { label: 'Reach', value: selectedHunter.range, max: 230 },
  ];

  return (
    <section className="screen menu-screen dossier-screen" id="menuScreen">
      <div className="selection-topbar"><button className="back-home-btn" onClick={onBack}>← MAIN MENU</button><span>HUNTER SELECTION · THE WISTERIA FRONTIER</span></div>
      <header className="hunter-select-heading">
        <div><div className="eyebrow">THE WISTERIA FRONTIER · SIX WARRIORS</div><h1>Choose your <span>Hunter</span></h1><p>Select a hunter icon to view their profile and prepare for the mission.</p></div>
        <div className="hunter-select-count"><strong>{String(hunterCount).padStart(2, '0')}</strong><span>HUNTERS AVAILABLE</span></div>
      </header>

      <div className="selection-stage">
        <section className="hunter-profile-card" aria-label={selectedHunter.name + ' hunter profile'}>
          <div className="profile-art">
            <div className="dossier-portrait-glow" style={{ background: selectedHunter.color }} />
            <canvas className="dossier-portrait" ref={portraitRef} width={500} height={560} aria-label={selectedHunter.name + ' animated preview'} />
            <div className="profile-art-caption"><span>SELECTED HUNTER</span><strong>{selectedHunter.name}</strong><small>{selectedHunter.className}</small></div>
          </div>
          <div className="profile-details">
            <div className="dossier-kicker">HUNTER DOSSIER / {selectedHunter.id.toUpperCase()}</div>
            <div className="dossier-role">{roles[save.char]}</div>
            <h2>{selectedHunter.name}</h2>
            <h3>{selectedHunter.className}</h3>
            <p className="dossier-description">{selectedHunter.description}</p>
            <div className="dossier-stats" aria-label="Hunter attributes">
              {stats.map(stat => <div className="dossier-stat" key={stat.label}>
                <div><span>{stat.label}</span><strong>{stat.value}</strong></div>
                <div className="dossier-stat-track"><i style={{ width: Math.max(8, Math.min(100, stat.value / stat.max * 100)) + '%' }} /></div>
              </div>)}
            </div>
            <div className="dossier-skill">
              <span>SIGNATURE ABILITY · SHADOW BURST</span>
              <strong>{selectedHunter.ultimate}</strong>
              <p>{selectedHunter.skillDescription}</p>
            </div>
            <div className="dossier-controls">
              <span><b>J</b> {BASIC_ATTACK_NAMES[save.char]}</span>
              {HERO_SKILL_IDS[save.char].map(skill => <span key={skill}><b>{SKILL_DEFINITIONS[skill].key}</b> {SKILL_DEFINITIONS[skill].name}</span>)}
              <span><b>E / K</b> Ultimate</span>
            </div>
          </div>
        </section>

        <aside className="dossier-mission-panel" aria-label="Game mode and mission briefing">
          <div className="mission-topline"><span className="mission-seal">✦</span><span>GAME MODE & MISSION</span></div>
          <div className="mode-switch" aria-label="Game mode">
            <button className={`mode-btn${save.mode === 'story' ? ' active' : ''}`} type="button" aria-pressed={save.mode === 'story'} onClick={() => onSelectMode('story')}>✧ Story Campaign</button>
            <button className={`mode-btn${save.mode === 'survival' ? ' active' : ''}`} type="button" aria-pressed={save.mode === 'survival'} onClick={() => onSelectMode('survival')}>∞ Survival</button>
          </div>
          <div className="mission-kicker">{save.mode === 'story' ? 'AVAILABLE CAMPAIGN' : 'ENDLESS CHALLENGE'}</div>
          <h3>{save.mode === 'story' ? 'The Wisteria Frontier' : 'Endless Night'}</h3>
          <p>{save.mode === 'story' ? 'A corrupted shrine. A growing demon army. Fight through six chapters and face the darkness waiting at the end.' : 'The demon ranks never stop. Hold your ground, build your score, and see how long your hunter can endure.'}</p>
          {save.mode === 'story' ? (
            <div className="mission-list">
              <div className="mission-list-heading">CAMPAIGN MISSIONS <span>{STORY_CHAPTERS} CHAPTERS</span></div>
              {['The Wisteria Outskirts', 'The Forgotten Shrine', 'Emberfall Fortress', 'Blood Moon Citadel', 'Kitsune’s Domain', 'The Demon God’s Throne'].map((mission, index) => (
                <div className={`mission-row${index === 0 ? ' mission-available' : ' mission-locked'}`} key={mission}>
                  <span className="mission-number">{String(index + 1).padStart(2, '0')}</span><span>{mission}</span><small>{index === 0 ? 'AVAILABLE' : 'LOCKED'}</small>
                </div>
              ))}
            </div>
          ) : (
            <div className="survival-brief"><span>OBJECTIVE</span><strong>Survive as long as possible</strong><p>Defeat incoming waves, collect upgrades, and beat your local high score.</p></div>
          )}
          <div className="mission-facts"><div><span>LOCAL BEST</span><strong>{save.best ? save.best.toLocaleString() : '—'}</strong></div><div><span>HUNTER</span><strong>{selectedHunter.name}</strong></div></div>
          <button className="primary-btn" type="button" id="startBtn" onClick={onStart}><span><small>{save.mode === 'story' ? 'BEGIN YOUR FIRST MISSION' : 'TEST YOUR LIMITS'}</small>Enter the hunt</span><b aria-hidden="true">↗</b></button>
        </aside>
      </div>

      <section className="dossier-roster-panel">
        <div className="dossier-roster-heading"><span>SELECT YOUR HUNTER</span><small>{selectedHunter.name.toUpperCase()} SELECTED · {hunterCount} WARRIORS</small></div>
        <div className="dossier-roster" id="roster">{Object.values(CHARACTERS).map(character => <CharacterCard key={character.id} character={character} selected={save.char === character.id} assets={assets} onSelect={onSelectChar} />)}</div>
      </section>
      <div className="menu-footer"><span>SHADOW BREATH <i>·</i> A hunter's resolve is stronger than the night.</span><button type="button" className="reset-btn" onClick={onResetSave}>Reset local save</button></div>
    </section>
  );
}
