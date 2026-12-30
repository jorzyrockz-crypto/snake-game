# Lumi — Voice Lines (Speech) Documentation

Reference for Lumi's (Celestial Spirit Archer / Spirit Weaver) spoken
voice lines, vocal direction, and layered skill SFX. Companion to
`YUKI_VOICE_LINES.md` / `REN_VOICE_LINES.md` / `ZEKO_VOICE_LINES.md` —
same playback system, per-hero file sets.

- **Hero:** Lumi — Spirit Weaver (Spirit Bloom Barrage · Spirit Lattice ·
  Faerie Ward · Celestial Soul Weaver).
- **Files:** `public/resources/voice/lumi/<bucket>-<n>.mp3` (copied to
  `dist/resources/voice/lumi/` on build), precached by the service-worker
  manifest. Cache-bust tokens (`?v=lumi1`) in `ASSET_CACHE_BUST`
  (`assets.ts`) — bump when a take is replaced.
- **Voice:** `voice-13` — light, youthful British (RP) female,
  user-selected to suit Lumi's chibi fairy look (a mature serene read
  was rejected in favor of a younger, sweeter delivery).
- **Playback:** `AudioManager.playVoice(line, delaySec, hero)` in
  `shadow-breath/src/audio.ts`; random variant, global cooldown, mute/SFX
  + Voice Lines slider aware, lazy-preloaded per hero.

## Core vocal profile

Lumi is the grace pole of the roster — where Yuki is surgical, Ren is
heavy, and Zeko is electric tempo, Lumi is **serene, luminous, and
quietly resolute**: a clear, bright mid-to-high female register, airy and
warm, turning fiercely protective when she draws her spirit bow. British
(RP) or light Mid-Atlantic delivery gives her soft, rounded, non-rhotic
vowels a naturally ethereal, celestial quality.

- **Pitch & tone:** Clear, bright mid-to-high female; warm and floating.
- **Articulation:** Soft, smooth vowels with crisp, bell-like clarity on
  **L, S, SH, R** sounds. No harsh yelling — fierce lines ring out like a
  clear, resonant chime rather than a shout.
- **Breath control:** Light, floating exhales on idle/select/victory;
  supported, soaring resonance on skill casts so callouts feel ethereal
  yet commanding.
- **Archetype:** Gentle celestial guardian whose light protects first and
  pierces darkness only when it must.

## Skill-name mapping (guide → in-game)

| Guide name | In-game skill | Voice bucket |
|---|---|---|
| Starlight Arrow | **Spirit Bloom Barrage** (Skill 1) | `spiritBloomBarrage` |
| Spirit Volley | **Spirit Lattice** (Skill 2) | `spiritLattice` |
| Radiant Sanctuary | **Faerie Ward** (Skill 3) | `faerieWard` |
| Celestial Luminescence | **Celestial Soul Weaver** (Ult, "Celestial Soul Weaver (Shadow Burst)") | `celestialSoulWeaver` |

## Voice lines (texts + delivery locked; generation pending)

| # | Planned file | Trigger bucket | Spoken text (exact) | Delivery |
|---|---|---|---|---|
| 1 | `select-1.mp3` | Hero select | "Lumi. May the light guide our path." | Soft, welcoming smile in the voice; gentle pause after *Lumi*, *guide our path* floats warmly. |
| 2 | `select-2.mp3` | Hero select | "I'll watch over you from above." | Reassuring and airy, tender lift on *watch over you*. |
| 3 | `battle-start-1.mp3` | Battle start | "Darkness has no place here." | Calm but firm — no anger, unwavering conviction; land steadily on *here*. |
| 4 | `idle-1.mp3` | Idle (hero-select linger) | "The spirits are singing softly today…" | Dreamy, quiet murmur — almost humming as she looks around. Dry. |
| 5 | `idle-2.mp3` | Idle (hero-select linger) | "Stay close. My light won't let you fall." | Warm and protective, soft steady pace. Dry. |
| 6 | `spirit-bloom-barrage-1.mp3` | Spirit Bloom Barrage cast | "Spirit Bloom Barrage — pierce the shadow!" | Bright, ringing callout on the name, crisp beat, swift focused second half matching the bowstring release. |
| 7 | `spirit-bloom-barrage-2.mp3` | Spirit Bloom Barrage cast | "Take flight! Spirit Bloom Barrage!" | Uplifting two-beat combo — airy lift on *Take flight!* into a clear, soaring name. |
| 8 | `spirit-lattice-1.mp3` | Spirit Lattice cast | "Spirit Lattice — snare them tight!" | Quick, rhythmic cadence — energized lift on the name, decisive snap on *snare them tight!* (adapted from the guide's *rain down* to match the snare; not yet recorded). |
| 9 | `spirit-lattice-2.mp3` | Spirit Lattice cast | "No hiding from the light! Spirit Lattice!" | Determined and swift — lean firmly on *light!* before releasing the name brightly. |
| 10 | `faerie-ward-1.mp3` | Faerie Ward cast | "Faerie Ward — heal and protect!" | Warm, expansive projection — open vowels on the name, soothing authoritative second half. |
| 11 | `faerie-ward-2.mp3` | Faerie Ward cast | "Blessing of light! Faerie Ward!" | Reverent and glowing — let the name ring out smoothly at the end. |
| 12 | `celestial-soul-weaver-1.mp3` | Celestial Soul Weaver (Ult) cast | "Heavens open — Celestial Soul Weaver!" | Soaring authority on *Heavens open*, poised breath on the dash, then the name unleashed with full shimmering resonance (delay 0.62s, lands on the eruption; light ult reverb). |
| 13 | `hurt-1.mp3` | Player hurt (light) | "Ah—!" | Brief, airy gasp — surprised but composed. Quick/clipped. Dry. |
| 14 | `hurt-2.mp3` | Player hurt (medium) | "Ngh— I'm alright!" | Quick wince on *Ngh—*, steadying herself right away. Dry. |
| 15 | `hurt-3.mp3` | Player hurt (heavy) | "Khh—! That's… heavy…" | Breath knocked out sharply, voice strained as she catches her balance. Dry. |
| 16 | `lowhp-1.mp3` | Low HP (≤30% crossing) | "Haa… my wings feel heavy… but I won't give up." | Soft breathless pant, fragile on *wings feel heavy…*, rallying gently on *won't give up.* Dry. |
| 17 | `lowhp-2.mp3` | Low HP (≤30% crossing) | "The light is flickering… hold on…" | Quiet, urgent whisper — focusing all remaining strength. Dry. |
| 18 | `victory-1.mp3` | Victory (run won) | "Peace returns once more." | Gentle, relieved exhale as she lowers her bow — serene and contented. |
| 19 | `victory-2.mp3` | Victory (run won) | "See? The dawn always wins." | Bright, playful smile in the voice — lighthearted and encouraging. |
| 20 | `death-1.mp3` | Death (defeat by damage) | "My light… is fading… forgive me…" | Soft, sorrowful whisper — each phrase drifting away like fading sparkles. |
| 21 | `death-2.mp3` | Death (defeat by damage) | "Ah… I'm… falling…" | Airy, breathless sigh trailing off gently into silence. |

Core + reactive batches generated with `voice-13` (20/21; `idle-2`
lands with the final take — tokens pre-wired). Durations: select
3.55s/2.57s, battle-start 2.64s, spirit-bloom-barrage 4.39s/3.89s,
spirit-lattice 3.84s/3.89s, faerie-ward 3.29s/3.41s, ult 4.25s, hurt
1.44s/2.45s/3.65s, lowhp 5.04s/3.77s, victory 2.64s/3.43s, death
5.40s/3.12s, idle-1 3.36s; 20 files, 282,852 B. This voice speaks
slowly and sweetly, so skill callouts ring over the SFX tails; tighter
re-takes are possible if wanted.

## Trigger map (core + reactive wired; idle-2 lands with the final take)

| Bucket | Fires when | Code hook |
|--------|-----------|-----------|
| `select` | Lumi picked in hero selection | `MainMenu.handleSelectHunter` → `playVoice('select', 0, 'lumi')` |
| `battleStart` | Stage intro completes | `StageLoadingScreen.enter()` (also `preloadHeroVoice('lumi')`) |
| `spiritBloomBarrage` / `spiritLattice` / `faerieWard` | Skill successfully cast | `GameRuntime` dispatch via `HERO_CAST_VOICE.lumi` |
| `celestialSoulWeaver` | Ult cast, delayed 0.62 s (`LUMI_SFX.soulWeaver.voiceDelaySec`), light ult reverb | `AudioManager.playUltimate('lumi')` |
| `hurt` / `lowHp` / `victory` / `death` | Same gates as Yuki/Ren/Zeko | `GameRuntime.tick` hero-aware hooks |
| `idle` | Hero-select linger (12 s / 45 s repeat, 20 s gate) | `MainMenu` effect (Ren/Zeko/Lumi) |

## Lumi SFX (layered spec)

Implemented in `LUMI_SFX` (`audio.ts`) from the supplied layer sheet:

| Sound | Layers (start → peak → tail) | Total |
|---|---|---|
| Spirit Arrow (basic) | bowstring twang → whistling zip + sparkle head | ~0.3s |
| Spirit Bloom Barrage | harp draw gliss → 3 panning arrow zips + sparkle trail → bloom detonation chime cluster + soft thump | ~0.9s |
| Spirit Lattice | thread-weave ascending gliss → shimmer snare ticks panning L/R → bind chime → shatter sparkles + chimes → airy tail | ~1.3s |
| Faerie Ward | lowpass choir-pad swell + bell ignition → warm harmonic bloom chord → flutter chimes → highpass aura tail (no harsh transients) | ~1.8s |
| Celestial Soul Weaver | choir rise + halo hum → 0.05s hush at ~0.6s → radiant eruption (roar + 5 panning lance zips + cathedral chimes + sunburst sub/thump at 0.78s) → stardust wash + sparkle tail | ~2.9s |

Unlike the instant-burst ults, Lumi's ult visual unfolds over 1.33s
(phoenix raise → lance rain → sunburst), so the sheet's silent
build-up fits as written; the voice line lands on the eruption.

## Playback & tuning specs

Shared voice spec (`YUKI_SFX.voice`): `volume` 0.7 (select/battle/idle),
`skillVolume` 0.38 (skills/ult, under the SFX), `hurtVolume` 0.34,
`lowHpVolume` 0.42, `victoryVolume` 0.6, `deathVolume` 0.55,
`cooldownMs` 1500, `hurtCooldownMs` 4500, `idleCooldownMs` 20000.
Skill/ult SFX loudness rides the global `SKILL_SFX_GAIN` (1.6×).
Settings → Audio → Voice Lines slider scales all Lumi lines identically.

## File management

- **Location:** `shadow-breath/public/resources/voice/lumi/<bucket>-<n>.mp3`
  via `assetUrl()`.
- **Naming:** `<bucket>-<variant#>.mp3` — buckets: `select`,
  `battle-start`, `idle`, `spirit-bloom-barrage`, `spirit-lattice`,
  `faerie-ward`, `celestial-soul-weaver`, `hurt`, `lowhp`, `victory`,
  `death`.
- **Replace a take:** regenerate same filename, bump `?v=lumi1` token in
  `ASSET_CACHE_BUST`, rebuild. **Add files:** extend
  `HERO_VOICE_FILES.lumi` in `audio.ts`.
