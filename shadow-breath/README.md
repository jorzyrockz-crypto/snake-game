# Shadow Breath: Demon Hunter — preview

A separate React 19 + TypeScript + Vite implementation of the supplied technical handoff. The playable roster now includes **Yuki Frostblade**, **Ren Flame Striker**, **Zeko Thunder-Spark Assassin**, **Lumi Spirit Weaver**, **Theo Spirit-Fist Prodigy** (with his pet Pebble), and **Vexa the Mirage Trickster** (with Grimm the shadow-cat); Jinwoo, Kael, and Akari remain future scope.

## Run locally

```sh
cd shadow-breath
npm install
npm run dev
```

The Vite server binds to `0.0.0.0` on port `5173` for the Arena preview. The repository root links to `shadow-breath/dist/index.html` for GitHub Pages, so `dist/` is intentionally committed; rebuild it after source or asset changes. Other useful commands:

```sh
npm test          # Vitest simulation and asset-metadata tests
npm run build     # TypeScript check + production Vite build
npm run preview   # Serve the production build on port 4173
```

## Gameplay

- Story Campaign: six chapters, with the handoff's `chapter × 20` kill thresholds. Each chapter includes a boss encounter and cannot advance until that boss is defeated.
- Endless Survival: repeating waves with `wave × 14` kill thresholds and escalating pressure; the six stage presentations cycle as waves increase.
- Light three-hit combo, heavy strike, jump, dash with invulnerability/cooldown, and energy ultimate.
- Yuki's **Basic Katana Slash** (`J`) chains frontal melee hits and builds Shadow Art energy.
- Yuki's frost kit: **Frost Crescent** (`U`/`1`, 3.5s) pierces her lane and chills; **Glacial Spire** (`I`/`2`, 6.5s) cascades five freezing pillars; **Blizzard Tempest** (`O`/`3`, 9s) spins for three seconds, pulses AoE damage, and boosts movement speed.
- **Glacial Nova (Shadow Burst)** (`E`/`K`) requires 100% Shadow Art and deals wide-radius damage while freezing surrounding demons.
- Ren's **Basic Ember Slash** (`J`) is a fast, free katana cleave with crisp hit-stop. It refreshes **Ignite** and grants 6 bonus energy when it hits a burning demon.
- Ren's flame kit: **Blazing Lunge** (`U`/`1`, 3.0s) dashes forward through a piercing lane and applies Ignite; **Flame Wheel** (`I`/`2`, 6.0s) leaps into a surrounding 360° fire-ring slash, knocks demons back, and leaves a brief burning trail; **Dragon’s Breath** (`O`/`3`, 8.5s) sends a serpentine flame dragon through multiple hits and detonates active Ignite stacks for bonus burst damage. Ignite stacks up to three and expires with its burn duration.
- **Solar Inferno (Shadow Burst)** (`E`/`K`) requires 100% Energy and turns a katana slam into a towering pillar and expanding arena shockwave with heavy AoE damage, knockback, and heavy Ignite.
- Zeko's **Dagger Slash** (`J`) builds up to six **Momentum** stacks. Each stack grants 5% attack speed and 4% movement speed; the tempo expires after 2.5 seconds without a landed hit. At max Momentum, every third landed basic attack releases a **Chain Spark** to a nearby enemy and applies Static.
- Zeko's lightning kit: **Volt Dash** (`U`/`1`, 2.8s) pierces a lane, applies two Static, and refunds 30% of its remaining cooldown once per cast when it crosses an already-Static enemy; **Stormbell Spin** (`I`/`2`, 5.5s) leaps into repeated AoE slashes, pushes light enemies, and grants a brief evasion window; **Crackling Barrage** (`O`/`3`, 7s) launches three thunder orbs that ricochet up to three times, apply Static, and briefly slow enemies.
- **Static** caps at five stacks. A heavy finisher detonates a maxed target for bonus lightning damage, stuns the survivor, and arcs to up to two nearby enemies. **Tempest Fang Overdrive (Shadow Burst)** (`E`/`K`) requires 100% energy, cleaves a wide forward arc, detonates all Static on hit targets, and stuns survivors for 1.5 seconds.
- Lumi's **Spirit Arrow** (`J`) is a long-range basic (215 range). Piercing hits plant a **Spirit Thread** (6s): threaded demons move 15% slower and take 25% increased damage from Lumi. Hitting an already-threaded demon with a basic or skill triggers **Blossom Bloom** — burst damage, splash damage that spreads fresh Threads to adjacent demons, and +3 energy. Every fourth landed Spirit Arrow becomes a **Trident Shot**, a three-arrow fan that instantly threads every demon it hits (including neighbouring lanes).
- Theo is a mid-reach companion brawler: his floating **Spirit-Fists** extend his basic combo to 148 range, and every third landed light attack triggers a **Spirit Echo** — longer reach, bonus cleave damage, and light stagger. **Spirit Fist Barrage** (`U`/`1`, 5s) manifests a front cone of spectral fists phased to the sheet at 17fps — startup (frames 0–2, no hitbox), stagger ticks on frames 3/5/7, a heavy finisher + knockback burst on frame 10, then a hitbox-off recovery tail (12–15) — anchored just ahead of Theo with cast facing locked; **Seismic Counter** (`I`/`2`, 7s) crosses his Spirit-Fists into a brace for 1.15s — a hit blocked inside the window is negated and answered 0.3s later (gold parry flash → fists dive) with a counter-slam: stone spikes erupt forward down his lane for 30 damage + knockdown, while the block's invulnerability covers the wind-up; **Earth-Spirit Aegis** (`O`/`3`, 10s) wraps him in a 45-point stone-spirit shield that absorbs damage before HP, phased to its sheet: activation plates lock shut on frame 3, the hollow jade orb orbits over Theo while it holds, Pebble's sync flashes gold (frame 8) and absorbed hits flash on the struck side (frames 9–10, mirrored), and break/expiry vents into scattering fragments (frames 12–15); His ultimate, **Colossal Golem Awakening**, is phased to its sheet at 15fps: Theo is invulnerable while the golem manifests (frames 0–3), the twin fists dive and land the initial 48-damage hit on frame 7, the cataclysm quake shakes and stuns the 430px radius (frames 8–10) with one last tick on frame 11, then an aftershock recovery tail with the hitbox off.
- **Pebble**, Theo's Earth-Sprite pet (`petId: 'pebble'`, the roster's first companion entity), hovers at his trailing shoulder on a dedicated 4×4 sheet (idle/follow/assist/sync), fully automatic with zero extra inputs. His **Mossy Bulwark** passive grants Theo +8% Max HP and 15% stagger (launch) resistance. Every 4.5s the **Jade Stone Toss** pelts the nearest demon (spawning on assist frame 2), applying a small stagger and an **Earth Mark** (+12% damage on Theo's next hit for 3s, then consumed). On Theo's S3 or ultimate, **Earth-Spirit Resonance** pulses (10s internal cooldown): a micro-shield worth 10% of Max HP and +8 Energy, with Pebble flaring into his sync pose. Pet tuning lives in the reusable `src/game/pets.ts` config stub (`PET_CONFIGS`), ready for future equippable pets.
- Lumi hovers via **Ethereal Flight**: she floats slightly above the lane and passes over small ground hazards and falling roof debris (tall fire pillars, boss body attacks, and the cursed shockwave still connect).
- Lumi's spirit kit: **Astral Pierce** (`U`/`1`, 4s) fires a high-velocity piercing lance through her whole lane and opens a 3-second starlight trail (+25% movement); **Spirit Bloom Barrage** (`I`/`2`, 9s) rains blossom arrows on a fixed zone ahead of her for 2.5s, slowing demons caught in it and blooming any Threads inside; **Faerie Ward** (`O`/`3`, 6s) floats Lumi backwards with a brief evasion window, leaving a Spirit Glyph that bursts for damage and heavy knockback on the first demon that touches it.
- **Celestial Soul Weaver (Shadow Burst)** (`E`/`K`) requires 100% energy, channels for about a second, then detonates every Spirit Thread on the battlefield into cascading blooms, dealing heavy spirit damage to all demons and stunning survivors for 2 seconds.
- Vexa is the roster's ranged trickster (98 HP, 252 speed, 205 basic range) built on **Hex**: a 4-second brand that makes demons take +15% damage from everything. Every application adds a **stack** (max 3) and refreshes the brand. Her **Crescent Hex Bolt** (`J`) fires true travelling bolts that pierce down the lane and Hex everything they touch; **Mirage Step** leaves a decoy behind every dash. **Shadow Blink** (`U`/`1`, 6s) teleports 230px forward through demons (Hex on contact, 0.35s invulnerability) and drops a taunting decoy at the departure point that bursts into **blinding** hex mist — blinded demons miss 40% of their strikes for 2.5s (bosses are immune); **Crescent Sweep** (`I`/`2`, 4.5s) launches twin homing crescents that cleave, push demons back, Hex on contact and disrupt wind-ups into recovery, with every connecting blade feeding +2 Energy to Grimm's sync gauge; **Hall of Mirrors** (`O`/`3`, 11s) conjures three spectral mirrors whose clones taunt for 2.5s and then shatter left → centre → right in a rapid cascade. Regular demons within 320px taunt-chase a decoy and detonate it by striking it. **Phantom Eclipse (Shadow Burst)** (`E`/`K`) empowers and detonates every live decoy, then hammers the screen for 26 damage **+30% per Hex stack consumed**, stuns survivors for 2s, and leaves Vexa surging at +15% movement for 5s.
- **Grimm**, Vexa's shadow-cat familiar (`petId: 'grimm'`), is the second companion entity and just as automatic. **Nightstalker's Guile** grants Vexa +6% movement speed and the game's only crit system (8% chance for ×1.5 damage). Every 4.0s **Shadow Pounce** blinks him onto the nearest Hexed demon (else the nearest one) for half Vexa's basic damage, a 1.2s slow, and a fresh Hex. On Vexa's S3 or ultimate, **Eclipse Howl** pulses (10s internal cooldown): +8 Energy and every live decoy empowered for ×1.3 burst damage. On Hall of Mirrors it also detonates the Hex marks it catches inside its 150px ring (+30% of Vexa's damage per stack, re-branding survivors) and surges her crits by +20% for 5s; on the ultimate it adds the +15% movement surge.
- Vexa's supplied 4×4 witch sheet drives idle/run/attack/special rows (`drawVexaFallback` remains the load-failure path), and Grimm's supplied sheet plays idle bob, wing-swept glide, the pounce (claw charge → lunge → slash → rebound), and the Eclipse Howl (gather → eye/crescent flare → expanding eclipse ring). Per-pet row rates live in `PET_CONFIGS[id].anim`, so new pets can retune playback without touching the renderer.
- All four of Vexa's supplied skill sheets are wired as 16-frame atlases (`VEXA_SKILL_ATLASES`): **Shadow Blink** (swirl → streak → dash blur → mirage → fade, 0.8s), **Crescent Sweep** (crescent arcs → blade lattice → burst → fade over the 0.85s flight), **Hall of Mirrors** (sigil → mirrors → clones → cascading shatter, 1.0s) and **Phantom Eclipse** (lunar sigil → eclipse rings → screen-wide burst, 1.2s). Her bolts, decoy hex mist, Howl ring and Grimm's pounce stay procedural.
- Typed enemy states include chase, telegraphed wind-up, recovery, and boss variants. A stage boss appears after 60% of that stage's kill quota, and the stage waits for its defeat. Story Stage 1 (SB_Stage1 final tuning) instead summons its boss at 24 kills toward a 30-kill quota, fields a 450 HP boss with adds throttled to 2 alive / 2.0s spawns while he lives, and clears the moment the boss dies.
- Chapters 1–4 use the supplied shrine/samurai, inferno-fortress/Asura, moonlit-temple/Dragon-Oni, and Blood Eclipse Citadel/Demon God pairs (Stage 3 reuses the shrine backdrop until dedicated temple art arrives). Stages 5–6 currently retain the original forest/overlord art as explicit temporary fallbacks until their remaining uploads arrive.
- Demon unlocks are cumulative: the purple winged demon joins at stage 4, the teal reaper at stage 5, and the fire-armored demon at stage 6. The six-chapter Story campaign and Survival both use the later pools.
- XP, levels, score, local best score, settings persistence, sound toggle, pause, results, retry, and return-to-menu.
- Every stage clear (and campaign victory or defeat) ends on a Victory results screen: winged gold header, MVP hunter portrait with S–D rank shield and stars, and live per-stage statistics — clear time (with a stored NEW RECORD per stage), damage dealt/taken, max combo chain, demons slain (minions and bosses), skills cast, and Shadow Art charge. RETURN TO CAMP exits to the lobby, REPLAY STAGE restarts the current stage in place, and NEXT STAGE advances through the stage loading screen. The REWARDS EARNED panel is a placeholder for a future rewards system.
- Keyboard and pointer-based touch controls share the same runtime input abstraction.

### Boss 1 — Corrupted Shrine Guardian Oni Lord

- **Phase 1 (100–50% HP):** **Kanabō Cleave** has a red directional ground warning and a short shockwave; **Corrupted Charge** crosses 60% of the arena with dust/roar telegraphs and a launching uppercut; **Shrine Slammer** marks the player's target with a shadow circle before leaping down into a radial shockwave and falling roof debris.
- **Phase 2 (below 50% HP):** crossing the threshold triggers **Demon Awakening**, clears the current hazards, darkens the shrine with purple miasma, and lights the guardian's horns and club with demonic flames.
- **Enraged attacks:** **Hell-Flame Ground Pound** creates three sequential waves of fire pillars; **Demonic Cyclone** spins forward with repeated hits and pulls nearby players inward.
- **Ultimate:** below 25% HP in phase 2, **Cataclysmic Shrine Shatter** marks two cyan **SAFE** seals, bursts jagged rocks, and releases a screen-wide cursed-fire shockwave. Players inside a highlighted seal avoid the shockwave; dash i-frames also work.
- **Defense:** jump or dash through ground hazards as appropriate. A timed heavy strike (`L`) close to the guardian parries **Corrupted Charge** and breaks the attack; a successful charge hit launches the player.
- **Supplied effect artwork:** the six Boss 1 skill sheets drive the cleave, charge, shrine-slam, fire-pound, cyclone, and shrine-shatter visuals. Their animation timelines follow the existing attack state; damage, parry, launch, suction, awakening, and safe-zone rules are unchanged.

## Controls

| Action | Keyboard | Touch |
| --- | --- | --- |
| Move / change lane | A/D or arrows; W/S or arrows | Direction pad |
| Jump | Space | Jump |
| Basic Katana Slash / Ember Slash / Dagger Slash / Spirit Arrow | J | Katana / Ember / Daggers / Arrow |
| Heavy strike | L | Heavy |
| Frost Crescent / Blazing Lunge / Volt Dash / Astral Pierce | U or 1 | Crescent / Lunge / Volt / Pierce |
| Glacial Spire / Flame Wheel / Stormbell Spin / Spirit Bloom Barrage | I or 2 | Spire / Wheel / Spin / Bloom |
| Blizzard Tempest / Dragon’s Breath / Crackling Barrage / Faerie Ward | O or 3 | Tempest / Dragon / Barrage / Ward |
| Glacial Nova / Solar Inferno / Tempest Fang Overdrive / Celestial Soul Weaver | E or K | Nova / Inferno / Overdrive / Weaver |
| Dash | Shift | Dash |
| Pause / resume | P or Escape | Pause button |

## Rendering and assets

The logical Canvas is **960 × 540**, rendered with Canvas 2D and `requestAnimationFrame`. React only receives throttled HUD snapshots; mutable combat state stays in the runtime.

Verified source assets in `public/resources/`:

| Asset | Dimensions / format | Atlas mapping |
| --- | --- | --- |
| `yuki-frostblade-spritesheet-v2.webp` | 2048×2048, RGBA WebP | Remodeled Yuki sheet (transparent PNG, hair tied up so her face is visible, dark bow/boots) with feet normalized to ~96% cell height; 4×4 grid; 512px cells; idle/run/attack/special rows 0/1/2/3 |
| `ren-flame-striker-spritesheet-v3.webp` | 2048×2048, RGBA WebP | Supplied Ren sheet with near-white specular/flame-core pixels warmed to saturated gold/cream and every frame shifted onto a common ground baseline (feet normalized to ~96% cell height); 4×4 grid; 512px cells; idle/run/attack/special rows 0/1/2/3 |
| `zeko-thunder-spark-spritesheet-v3.webp` | 2048×2048, transparent WebP | Supplied transparent-PNG Zeko sheet (clean alpha, no bright halo) with feet normalized to ~97% cell height; 4×4 grid; 512px cells; idle/run/attack/special rows 0/1/2/3 |
| `lumi-spirit-weaver-spritesheet.webp` | 2048×2048, transparent lossless WebP | Supplied Lumi sheet; 4×4 grid; 512px cells; idle/run/attack/special rows 0/1/2/3 |
| `theo-spirit-fist-spritesheet-v2.webp` | 2048×2048, transparent WebP | Supplied Theo sheet rebuilt from its real alpha channel (v2 — the v1 brightness-keyed build baked the sheet's grey matte in as opaque boxes); 4×4 grid; 512px cells; idle stance / run leap / spirit-fist punches / raise-and-slam rows 0/1/2/3; feet normalized |
| `theo-pebble-pet-atlas-v2.webp` | 2048×2048, transparent WebP | Pebble pet sheet rebuilt from its real alpha channel (v2, same matte fix); 4×4 grid; 512px cells; idle bob / follow zip / assist toss / sync awakening rows 0/1/2/3; drawn at 42% hero scale |
| `theo-spirit-fist-barrage-atlas-v2.webp` | 2048×2048, transparent WebP | Theo S1 Spirit Fist Barrage VFX (phase-timed front cone at 17fps: startup manifest → rapid flurry → twin-fist finisher → aftershock fade); 16 frames; 512px cells; built from the sheet's real alpha channel |
| `theo-seismic-counter-atlas-v2.webp` | 2048×2048, transparent WebP | Theo S2 Seismic Counter VFX — two-part sheet: brace loops frames 0–3 while the guard waits, slam jumps to frame 4 and plays 4–15 (parry flash → wind-up dive → stone-spike eruption → aftershock); 16 frames; 512px cells; built from the sheet's real alpha with the baked floor strip feathered into the ground |
| `theo-earth-aegis-atlas-v2.webp` | 2048×2048, transparent WebP | Theo S3 Earth-Spirit Aegis VFX — four-phase sheet: activation lock-in (0–3), orbit loop (4–7), resonance/deflect flashes (8–11), break/expiry (12–15); 16 frames; 512px cells; built from the sheet's real alpha channel |
| `theo-golem-awakening-atlas.webp` | 2048×2048, transparent WebP | Theo ultimate Colossal Golem Awakening VFX; 16 frames; 512px cells |
| `forest-demon-atlas.webp` | 2048×2048, RGBA WebP | Standard/fast demons; 512px cells; idle/run/attack/special rows 0/1/2/3 |
| `crimson-elite-atlas.webp` | 2048×2048, RGBA WebP | Armored/elite demons; 512px cells; idle/run/attack/special rows 0/1/2/3 |
| `demon-overlord-atlas.webp` | 2048×2048, RGBA WebP | Original/final boss and temporary later-stage fallback; 512px cells; idle/run/attack/special rows 0/1/2/3 |
| `boss-1-samurai-atlas.webp` | 2048×2048, transparent lossless WebP | Supplied boss 1; 4×4 grid; 512px cells |
| `boss-1-kanabo-cleave-atlas.webp` | 2048×2048, transparent WebP | Boss 1 Kanabō Cleave; 16 frames; 512px cells |
| `boss-1-corrupted-charge-atlas.webp` | 2048×2048, transparent WebP | Boss 1 Corrupted Charge; 16 frames; 512px cells |
| `boss-1-shrine-slammer-atlas.webp` | 2048×2048, transparent WebP | Boss 1 Shrine Slammer; 16 frames; 512px cells |
| `boss-1-hell-flame-ground-pound-atlas.webp` | 2048×2048, transparent WebP | Boss 1 Hell-Flame Ground Pound; 16 frames; 512px cells |
| `boss-1-demonic-cyclone-atlas.webp` | 2048×2048, transparent WebP | Boss 1 Demonic Cyclone; 16 frames; 512px cells |
| `boss-1-cataclysmic-shatter-atlas.webp` | 2048×2048, transparent WebP | Boss 1 Cataclysmic Shrine Shatter; 16 frames; 512px cells |
| `boss-2-asura-atlas.webp` | 2048×2048, transparent WebP | Boss 2 Asura; 4×4 grid (idle/march · vanguard flurry · siege chain/leap · phase-2 roar/spin/stagger/defeat); 512px cells |
| `boss-2-asura-flurry-atlas.webp` | 2048×2048, transparent WebP | Asura S1 Twin-Blade Flurry VFX; 16 frames; 512px cells |
| `boss-2-asura-chain-atlas.webp` | 2048×2048, transparent WebP | Asura S2 Molten Chain Snare VFX; 16 frames; 512px cells |
| `boss-2-asura-volley-atlas.webp` | 2048×2048, transparent WebP | Asura S3 Brazier Leap & Spear Volley VFX; 16 frames; 512px cells |
| `boss-2-asura-tempest-atlas.webp` | 2048×2048, transparent WebP | Asura S4 Ash Tempest VFX; 16 frames; 512px cells |
| `boss-2-asura-shatter-atlas.webp` | 2048×2048, transparent WebP | Asura S5 Titan's Shatter VFX; 16 frames; 512px cells |
| `boss-2-asura-cataclysm-atlas.webp` | 2048×2048, transparent WebP | Asura S6 Thousand-Arm Cataclysm VFX; 16 frames; 512px cells |
| `boss-3-dragon-oni-atlas-v2.webp` | 2048×2048, transparent WebP | Boss 3 Dragon-Oni; 4×4 grid (stance · Shadow-Glaive lunge · draconic maw/dive · storm eruption/vortex/roar/kneel); 512px cells |
| `boss-3-dragon-oni-crescent-atlas.webp` | 2048×2048, transparent WebP | Dragon-Oni S1 Shadow-Glaive Crescent VFX; 16 frames; 512px cells |
| `boss-3-dragon-oni-maw-atlas.webp` | 2048×2048, transparent WebP | Dragon-Oni S2 Draconic Maw Projection VFX; 16 frames; 512px cells |
| `boss-3-dragon-oni-dive-atlas.webp` | 2048×2048, transparent WebP | Dragon-Oni S3 Storm-Glaive Dive VFX; 16 frames; 512px cells |
| `boss-3-dragon-oni-vortex-atlas.webp` | 2048×2048, transparent WebP | Dragon-Oni S4 Twin Abyssal Vortex VFX; 16 frames; 512px cells |
| `boss-3-dragon-oni-fangs-atlas.webp` | 2048×2048, transparent WebP | Dragon-Oni S5 Obsidian Fang Eruption VFX; 16 frames; 512px cells |
| `boss-3-dragon-oni-eclipse-atlas.webp` | 2048×2048, transparent WebP | Dragon-Oni S6 Crescent Eclipse VFX; 16 frames; 512px cells |
| `boss-4-demon-god-atlas.webp` | 2048×2048, transparent WebP | Boss 4 Demon God; 4×4 grid (regal hover · eclipse glide · blood-moon crescent/judgment dive · crimson storm/rift/ult poses); 512px cells |
| `boss-4-demon-god-glide-atlas.webp` | 2048×2048, transparent WebP | Demon God S1 Abyssal Eclipse Glide VFX; 16 frames; 512px cells |
| `boss-4-demon-god-crescent-atlas.webp` | 2048×2048, transparent WebP | Demon God S2 Blood-Moon Crescent VFX; 16 frames; 512px cells |
| `boss-4-demon-god-plunge-atlas.webp` | 2048×2048, transparent WebP | Demon God S3 Judgment Plunge VFX; 16 frames; 512px cells |
| `boss-4-demon-god-barrage-atlas.webp` | 2048×2048, transparent WebP | Demon God S4 Crimson Lightning Barrage VFX; 16 frames; 512px cells |
| `boss-4-demon-god-rift-atlas.webp` | 2048×2048, transparent WebP | Demon God S5 Abyssal Rift & Crystal Snare VFX; 16 frames; 512px cells |
| `boss-4-demon-god-cataclysm-atlas.webp` | 2048×2048, transparent WebP | Demon God S6 Cataclysm of the Blood Eclipse VFX; 16 frames; 512px cells |
| `boss-4-blood-citadel-backdrop.webp` | 1920×1080, WebP | Blood Eclipse Citadel stage backdrop; giant red eclipse over shattered gothic ruins |
| `boss-1-shrine-backdrop.webp` | 2688×1512, opaque lossless WebP | Chapter 1 Cherry Blossom Shrine backdrop |
| `boss-2-inferno-backdrop.webp` | 2688×1512, opaque lossless WebP | Chapter 2 Inferno Fortress backdrop |
| `demon-4-purple-winged-atlas.webp` | 2048×2048, transparent lossless WebP | Demon 4 / winged; 4×4 grid; 512px cells |
| `demon-5-teal-reaper-atlas.webp` | 2048×2048, transparent lossless WebP | Demon 5 / reaper; 4×4 grid; 512px cells |
| `demon-6-fire-armored-atlas.webp` | 2048×2048, transparent lossless WebP | Demon 6 / inferno; 4×4 grid; 512px cells |
| `forest-stage.webp` | 2688×1512, opaque WebP | Cover-cropped battlefield background |
| `splash-screen.webp` | 1920×1080, WebP | Boot splash artwork (all four hunters, baked title) behind the loading progress/tips |
| `fortress-bg.webp` | 1920×1080, WebP | Erupting fortress backdrop (darkened) behind the home screen and battle page margins |
| `yuki-frost-crescent-atlas-v2.webp` | 2048×2048, transparent WebP | Frost Crescent; 4×4 sequence, 512px cells |
| `yuki-glacial-spire-atlas-v2.webp` | 2048×2048, transparent WebP | Glacial Spire; 4×4 sequence, 512px cells |
| `yuki-blizzard-tempest-atlas-v2.webp` | 2048×2048, transparent WebP | Blizzard Tempest; 4×4 sequence, 512px cells |
| `yuki-glacial-nova-atlas-v2.webp` | 2048×2048, transparent WebP | Glacial Nova; 4×4 sequence, 512px cells |
| `ren-blazing-lunge-atlas.webp` | 2048×2048, transparent lossless WebP | Blazing Lunge; 4×4 sequence, 512px cells |
| `ren-flame-wheel-atlas.webp` | 2048×2048, transparent lossless WebP | Flame Wheel; 4×4 sequence, 512px cells |
| `ren-dragons-breath-atlas.webp` | 2048×2048, transparent lossless WebP | Dragon’s Breath; 4×4 sequence, 512px cells |
| `ren-solar-inferno-atlas.webp` | 2048×2048, transparent lossless WebP | Solar Inferno; 4×4 sequence, 512px cells |
| `zeko-volt-dash-atlas.webp` | 2048×2048, transparent lossless WebP | Volt Dash; 4×4 sequence, 512px cells |
| `zeko-stormbell-spin-atlas.webp` | 2048×2048, transparent lossless WebP | Stormbell Spin; 4×4 sequence, 512px cells |
| `zeko-crackling-barrage-atlas.webp` | 2048×2048, transparent lossless WebP | Crackling Barrage; 4×4 sequence, 512px cells |
| `zeko-tempest-fang-overdrive-atlas.webp` | 2048×2048, transparent lossless WebP | Tempest Fang Overdrive; 4×4 sequence, 512px cells |
| `lumi-astral-pierce-atlas-v2.webp` | 2048×2048, transparent lossless WebP | Astral Pierce; 4×4 sequence, 512px cells |
| `lumi-spirit-bloom-barrage-atlas-v2.webp` | 2048×2048, transparent lossless WebP | Spirit Bloom Barrage; 4×4 sequence, 512px cells |
| `lumi-faerie-ward-atlas-v2.webp` | 2048×2048, transparent lossless WebP | Faerie Ward; 4×4 sequence, 512px cells |
| `lumi-celestial-soul-weaver-atlas-v2.webp` | 2048×2048, transparent lossless WebP | Celestial Soul Weaver; 4×4 sequence, 512px cells |
| `lumi-spirit-arrow-atlas.webp` | 2048×2048, transparent lossless WebP | Spirit Arrow (basic projectile); 4×4 sequence, 512px cells |
| `lumi-trident-shot-atlas.webp` | 2048×2048, transparent lossless WebP | Trident Shot fan (basic projectile); 4×4 sequence, 512px cells |

The six Boss 1 skill sheets were inspected as 2048×2048 opaque JPEGs with white backgrounds. Each was partitioned into its verified 4×4 grid of 512px cells, cleaned with background and edge-alpha processing, and saved as a transparent WebP atlas. The charge frames also have a soft cell-edge feather to prevent clipped dust from forming a rectangular edge. The renderer plays all 16 frames for each attack and retains the established procedural telegraphs and fallbacks.

The samurai uses a dedicated **320px** render size, visibly larger than the 170px heroes and every regular demon. Hero, regular-demon, and other boss sizes are unchanged.

Yuki's four skill sheets were remade as generated 4×4 sequences in a saturated deep-azure/ice-cyan style (minimal white), converted from black to transparency with a boosted alpha curve, upscaled to the standard 2048×2048 atlases (v2 filenames), and re-anchored to their gameplay positions (spire bases on the lane line, crescent on her slash line). The renderer plays all 16 frames and retains procedural effect fallbacks if an atlas cannot load. Ren’s five supplied PNGs were inspected as 2048×2048 sRGBA sheets with transparent alpha and converted losslessly to WebP; the character sheet (v3, near-white highlights warmed down and frame baselines normalized so Ren sits planted in the lane, backed by a wider warm contact shadow in the renderer) and all four Ren skill sequences use the same 4×4, 512px-cell mapping.

Zeko’s supplied character sheet was inspected as a 2048×2048 opaque sRGB JPEG with a white background and a verified 4×4 grid of 512px cells. The sheet was rebuilt again from a supplied transparent PNG (v3) — cleaner alpha than the JPEG white-background cutout, with no bright halo and interior whites (hair, scarf, cloud trim) intact; transparent texels carry no RGB to avoid downscale bleeding. Every frame was shifted onto a common ground baseline (~97% cell height), and the renderer gives Zeko the same wide contact shadow as Ren (cool electric bounce instead of warm ember). The result is saved as a transparent lossless WebP with the same idle/run/attack/special rows. The four supplied Zeko skill sheets (Volt Dash, Stormbell Spin, Crackling Barrage, and Tempest Fang Overdrive, in that order) were inspected as 2048×2048 RGBA PNGs with genuine transparent alpha and converted losslessly to WebP without resampling. As with Ren’s sheet, a few late Tempest Fang frames overflow their source cell borders; they are partitioned on the same 4×4 contract and played by the existing generic skill-atlas renderer, which retains the procedural lightning fallback if an atlas cannot load. Zeko’s Chain Spark and Overload micro-effects have no supplied sheets and remain procedural.

Lumi’s supplied character sheet was inspected as a 2048×2048 sRGBA PNG with genuine transparent alpha and no frame overflow at the cell borders, and converted losslessly to WebP without cropping — the same 4×4, 512px-cell idle/run/attack/special mapping (her run row is a flying pose, matching Ethereal Flight). Her four skill sheets were remade as generated 4×4 sequences in a saturated deep-teal/blossom-pink style (minimal white), converted from black to transparency with a boosted alpha curve, upscaled to the standard 2048×2048 atlases, and re-anchored to their gameplay positions (barrage ring on the lane line, ward shield at her torso, dragon/pierce shaft on her bow line). All four use the established plain 4×4, 512px-cell slicing and generic skill-atlas renderer; the dedicated procedural teal/blossom drawings remain only as load-failure fallbacks. Her basic Spirit Arrow uses a generated 4×4 sprite sheet (spark → forming arrow → full arrow → blossom impact → fade), converted from black to transparency and upscaled to the standard 2048×2048 atlas; The Trident fan uses a second generated 4×4 sheet; the Spirit Bloom micro-effect stays procedural. Lumi's basic attacks are true travelling projectiles that pierce down the lane and hit on contact at long range.

The original three demon source sheets were inspected as 1254×1254 transparent RGBA PNGs. Their 4×4 source partition uses 314/313/313/314px rows and columns; each verified cell was normalized to a 512px cell in the delivered atlases. The three newly supplied demon sheets were inspected as 2048×2048 sRGBA PNGs with full alpha range and converted losslessly to WebP without cropping. The loader checks image dimensions and keeps each image independent. Missing or invalid art activates procedural fallbacks instead of stopping the game. The renderer uses verified source rectangles, player-facing enemy transforms, and the real run row in character-selection cards.

Both supplied boss sheets were inspected as 2048×2048 sRGBA PNGs with alpha range `0`–`65535`; their 4×4 layouts use 512px cells and the idle/run/attack/special rows 0/1/2/3. They and the two 2688×1512 backdrops were converted losslessly to WebP. The loader validates dimensions and keeps each asset independent.

Demon atlases are mapped as follows: `demon` and `fast` use the forest sheet, `armored` uses the crimson elite sheet, `winged` uses demon 4, `reaper` uses demon 5, and `inferno` uses demon 6. Boss variants are selected by stage: samurai for chapter 1, inferno (Asura) for chapter 2, dragononi for chapter 3, demongod for chapter 4, and the original overlord for the final stage and temporary later-stage fallbacks. Chapter 4's boss is the Demon God, Sovereign of the Eclipse (Story HP 600 per the SB_B04 calibration, continuing the 450 → 480 → 520 → 600 ramp; the calibration's cliff sits between 600 and 700 HP): a regal hovering duelist who hovers between attacks and picks his Phase 1 opener by range — a parryable Abyssal Eclipse Glide sweep trailed by delayed afterimage slashes at close range, a Blood-Moon Crescent (horizontal arc, then a jumpable ground wave) at mid range, and an aerial Judgment Plunge that erupts a five-crystal blood bloom at long range; below 50% HP the Blood Eclipse Ascension adds a blinking Crimson Lightning Barrage across shifting lanes, an Abyssal Rift that drags a grounded hunter inward before its crystal ring erupts and his cleave lands, and a once-per-fight Cataclysm of the Blood Eclipse ultimate below 25% HP (center pillar, side bolts, outward crystal shatter, shockwave ring). Chapter 3's boss is Dragon-Oni, Warlord of the Cursed Storm (Story HP 520 per the SB_B03 calibration, continuing the 450 → 480 → 520 ramp): a mid-to-long-range aerial bruiser whose Phase 1 mixes a parryable Shadow-Glaive Crescent lunge, a lane-wide Draconic Maw surge across 75% of the arena, and a Storm-Glaive Dive that electrifies its landing; below 50% HP the Cursed Storm Awakening adds pull-force Twin Abyssal Vortexes with orb volleys, telegraphed Obsidian Fang eruptions, and a once-per-fight Crescent Eclipse ultimate (twin dragon surges, violet lightning lanes, center-stage spike crash) at 25% HP. Chapter 2's boss is Asura, the Six-Armed Warlord: a Vanguard/Siege stance rotation (parryable Twin-Blade Flurry, jumpable Molten Chain Snare, stance-shifting Brazier Leap spear volley) that shatters his shackles at 50% HP into the Wrath of the Unchained phase (Ash Tempest lava wheel, front-guarded Titan's Shatter geysers, and a once-per-fight Thousand-Arm Cataclysm below 25% HP). Story HP is 480 per the SB_B02 calibration; the spear fan uses widened spacing for readable gaps, and the flurry steps in from range (SB_B02 §4.1–4.2). The original three demon sheets were checked in the running Canvas renderer, including the boss attack row and telegraph.

## Architecture

- `src/App.tsx` — screen shell, local save/settings, asset loading.
- `src/components/` — menu, character cards, HUD, battle screen, touch controls.
- `src/game/config.ts` — character, enemy, atlas, and mode balance data.
- `src/game/simulation.ts` — deterministic combat/progression model.
- `src/game/runtime.ts` — input, animation loop, cleanup, HUD snapshots.
- `src/game/renderer.ts` — background, sprites, enemies, effects, fallbacks.
- `src/game/simulation.test.ts` — 47 existing Vitest checks covering Yuki/Ren, Ignite, stage-based demon unlocks, six-stage boss selection, the complete Boss 1 phase kit, samurai-only scaling, and boss-gated progression.
- `src/game/zeko.test.ts` — 10 additional checks for Zeko's roster metadata, Static/Momentum caps and expiry, Chain Spark targeting, attack-speed tempo, all three skills, Overload chaining/stun, ultimate detonation, and character-specific skill isolation.
- `src/game/theo.test.ts` — 12 checks for Theo's roster/pet registration, generated VFX atlases, Mossy Bulwark, and Resonance, Spirit Echo cadence, Barrage phase ticks/finisher + anchor, Seismic Counter brace loop/expiry, negation + delayed forward slam, Aegis frame-3 activation, deflect mirroring, break/expiry phases, Pebble's assist stones + Earth Mark amplification/consumption, pet trailing, and the Colossal Golem Awakening manifest invulnerability, frame-7 hit + frame-11 quake tick (139 tests total).
- `src/game/lumi.test.ts` — 10 additional checks for Lumi's roster metadata and supplied character/skill atlases, Spirit Thread amplification/slow/expiry, Blossom Bloom spread and energy refund, every-fourth Trident Shot, all three skills, the ultimate's battlefield-wide bloom/stun, Ethereal Flight hazard behaviour, and character-specific skill isolation (67 tests total).
- `src/game/vexa.test.ts` — 23 checks for Vexa's roster/pet registration and supplied witch + Grimm + skill atlas metadata, Hex amplification/stacks/expiry, Mirage Step and Shadow Blink decoys (taunt, blind, boss immunity), homing crescents + wind-up disruption + per-blade energy, mirror fan and cascade timing, Eclipse Howl's hex detonation and crit surge, Phantom Eclipse's per-stack burst/stun/speed surge, Grimm's pounce targeting/Hex refresh, and input-map coverage (162 tests total).

## Scope and release status

This is a preview implementation, not a production deployment. It does not claim the complete hunter roadmap (Jinwoo, Kael, and Akari remain), unique phased movesets for every boss, online leaderboard, cloud save, or all later v2.0 progression features. The supplied Boss 1 and Boss 2 art is integrated; later boss artwork remains unavailable, so stages 3–6 retain the documented forest/overlord fallbacks until those uploads arrive. Zeko is fully playable with the supplied character sheet and the four supplied skill atlases; the dedicated procedural cyan/gold fighter remains only as a load-failure fallback, and Chain Spark/Overload stay procedural. Lumi is fully playable with her supplied character sheet and four supplied skill atlases; the dedicated procedural teal/blossom fighter remains only as a load-failure fallback, while Spirit Bloom stays procedural; her Spirit Arrow/Trident basics are travelling projectiles using generated atlases, with modest per-hit damage, a slower draw tempo, and a 0.5s between-shot arrow cooldown to offset their long-range spam potential. Vexa is fully playable on her supplied witch sheet, Grimm's familiar sheet and her four supplied skill sheets; her decoy hex mist, Howl ring and Grimm's pounce remain procedural, and the procedural Vexa portrait/Grimm cat remain only as load-failure fallbacks. Deploy and smoke-test the production preview before calling any character or mode live in production. The existing Snake application and its open PR are left unchanged; this directory is a separate preview.
