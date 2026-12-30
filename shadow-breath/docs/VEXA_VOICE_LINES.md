# Vexa — Voice Lines (Speech) Documentation

Reference for Vexa's (Shadow/Curse Weaver, with her companion Grim)
spoken voice lines, vocal direction, and layered skill SFX. Companion to
`YUKI_VOICE_LINES.md` / `REN_VOICE_LINES.md` / `ZEKO_VOICE_LINES.md` /
`LUMI_VOICE_LINES.md` / `THEO_VOICE_LINES.md` — same playback system,
per-hero file sets.

- **Hero:** Vexa — Mirage Trickster (Shadow Blink · Crescent Sweep ·
  Hall of Mirrors · Phantom Eclipse).
- **Files:** `public/resources/voice/vexa/<bucket>-<n>.mp3` (copied to
  `dist/resources/voice/vexa/` on build), precached by the service-worker
  manifest. Cache-bust tokens (`?v=vexa1`) in `ASSET_CACHE_BUST`
  (`assets.ts`) — bump when a take is replaced.
- **Voice:** `voice-19` — velvet Gothic British female, user-selected
  (two Slavic-inflected audition pairs were skipped in favor of the
  guide's alt direction).
- **Playback:** `AudioManager.playVoice(line, delaySec, hero)` in
  `shadow-breath/src/audio.ts`; random variant, global cooldown, mute/SFX
  + Voice Lines slider aware, lazy-preloaded per hero.

## Core vocal profile

Vexa is the chaos pole of the roster — where Yuki is cold and stoic,
Vexa is **amused by the darkness**: cunning, darkly playful, and
theatrically commanding, purring through calm lines and snapping with
eerie authority when she unleashes shadow magic.

- **Pitch & tone:** Low-to-mid smoky female register — silky, sly,
  theatrical. A subtle Eastern European / Slavic inflection (or velvet
  Gothic British) gives her sharp, enigmatic elegance.
- **Articulation:** Lingering **S, Z, SH, V** consonants with crisp,
  precise endings and deliberate, teasing pauses.
- **Breath control:** Lines 1–11 stay dry and intimate to keep her smoky
  tone sharp; the ult (line 12) rides the shared light ult reverb for
  uncanny resonance over the detonation.
- **Grim:** Her companion's shadow-chitter / echoed shriek / ghostly
  giggle is layered into the skill SFX in `VEXA_SFX` (blink chitters,
  ult echo-shriek, whisper ticks), since voice files can't embed
  performed sound effects.

## Skill-name mapping (guide → in-game)

| Guide name | In-game skill | Voice bucket |
|---|---|---|
| Hex Lash | **Shadow Blink** (Skill 1) | `shadowBlink` |
| Phantom Grasp | **Crescent Sweep** (Skill 2) | `crescentSweep` |
| Soul Siphon | **Hall of Mirrors** (Skill 3) | `hallOfMirrors` |
| Abyssal Requiem | **Phantom Eclipse** (Ult, "Phantom Eclipse (Shadow Burst)") | `phantomEclipse` |

## Voice lines (texts + delivery locked; generation pending)

| # | Planned file | Trigger bucket | Spoken text (exact) | Delivery |
|---|---|---|---|---|
| 1 | `select-1.mp3` | Hero select | "Vexa. And don't mind Grim — he only bites the living." | Smooth, amused smirk; slight pause after *Vexa*, playful purr landing on *only bites the living*. |
| 2 | `select-2.mp3` | Hero select | "Shadows obey those who aren't afraid of the dark." | Low, hypnotic cadence — stretch *Shadows* slightly, end coolly on *dark*. |
| 3 | `battle-start-1.mp3` | Battle start | "Come, Grim… let's see what shadows they cast." | Quiet, menacing delight — almost a whisper on *Come, Grim…*, lifting into a sharp confident grin. |
| 4 | `idle-1.mp3` | Idle (hero-select linger) | "Hush, Grim. You'll get your soul snack soon enough." | Fond, teasing scold — casual and slightly wicked. Dry. |
| 5 | `idle-2.mp3` | Idle (hero-select linger) | "Listen closely… the dark whispers all their secrets." | Soft, lingering murmur with a subtle breathy edge. Dry. |
| 6 | `shadow-blink-1.mp3` | Shadow Blink cast | "Shadow Blink — unravel them!" | Crisp, whipping attack on the name, razor-thin beat, vicious snapping second half. |
| 7 | `shadow-blink-2.mp3` | Shadow Blink cast | "Fetch, Grim! Shadow Blink!" | Playfully wicked opener — bright teasing lift on *Fetch, Grim!*, snapping straight into a loud ringing name. |
| 8 | `crescent-sweep-1.mp3` | Crescent Sweep cast | "Crescent Sweep — drag them down!" | Heavy, ominous downward inflection; let the name echo darkly, pull down hard on *drag them down!* |
| 9 | `crescent-sweep-2.mp3` | Crescent Sweep cast | "Nowhere to run! Crescent Sweep!" | Taunting and sharp — sinister grin on *Nowhere to run!* into a commanding name. |
| 10 | `hall-of-mirrors-1.mp3` | Hall of Mirrors cast | "Hall of Mirrors — which one is real?!" | Drawn-out, chilling intensity gliding through the name, teasing challenge at the end (adapted from the guide's *drain them dry* to match the mirror decoys; not yet recorded). |
| 11 | `hall-of-mirrors-2.mp3` | Hall of Mirrors cast | "Catch me if you can! Hall of Mirrors!" | Hungry, fierce command — punch the opener and let the name hiss out sharply (adapted from *Give it to me!*; not yet recorded). |
| 12 | `phantom-eclipse-1.mp3` | Phantom Eclipse (Ult) cast | "Swallow the light, Grim — Phantom Eclipse!" | Grand, chilling authority on *Swallow the light, Grim*, quiet eerie breath, then the name unleashed at full theatrical power (delay 0.15s on the detonation; shared ult reverb). |
| 13 | `hurt-1.mp3` | Player hurt (light) | "Tsk—!" | Irritated, disdainful tongue-click — annoyed rather than hurt. Quick/clipped. Dry. |
| 14 | `hurt-2.mp3` | Player hurt (medium) | "Ngh— how dare you!" | Sharp wince snapping instantly into indignant venom. Dry. |
| 15 | `hurt-3.mp3` | Player hurt (heavy) | "Khh—! Grim, watch out!" | Breath knocked out sharply — a rare flash of genuine urgency for Grim. Dry. |
| 16 | `lowhp-1.mp3` | Low HP (≤30% crossing) | "Haa… clever pests… the shadows are thinning…" | Ragged, tight breathing — barbed pride through the strain. Dry. |
| 17 | `lowhp-2.mp3` | Low HP (≤30% crossing) | "Tch… stay close, Grim… not finished yet…" | Low, breathless hiss — stubborn and dangerous even when cornered. Dry. |
| 18 | `victory-1.mp3` | Victory (run won) | "All bark, no shadow. Well done, Grim." | Cool, amused exhale — effortlessly superior, softening slightly on *Well done, Grim.* |
| 19 | `victory-2.mp3` | Victory (run won) | "Heh… did you really think the light would save you?" | Soft, mocking chuckle on *Heh…* with a teasing lilt at the end. |
| 20 | `death-1.mp3` | Death (defeat by damage) | "No… the dark… is taking me…" | Hollow, echoing disbelief — voice slipping into a breathy whisper on *taking me…* |
| 21 | `death-2.mp3` | Death (defeat by damage) | "Grim… back to the void…" | Faint, sorrowful exhale fading cleanly into silence. |

Core + reactive batches generated with `voice-19` (20/21; `idle-2`
lands with the final take — tokens pre-wired). Durations: select
4.49s/4.32s, battle-start 4.44s, shadow-blink 2.71s/2.93s,
crescent-sweep 3.65s/4.32s, hall-of-mirrors 3.65s/3.65s, ult 4.49s,
hurt 0.91s/2.69s/2.83s, lowhp 5.71s/5.40s, victory 4.03s/4.80s, death
4.25s/3.24s, idle-1 5.11s; 20 files, 313,284 B.

## Trigger map (core + reactive wired; idle-2 lands with the final take)

| Bucket | Fires when | Code hook |
|--------|-----------|-----------|
| `select` | Vexa picked in hero selection | `MainMenu.handleSelectHunter` → `playVoice('select', 0, 'vexa')` |
| `battleStart` | Stage intro completes | `StageLoadingScreen.enter()` (also `preloadHeroVoice('vexa')`) |
| `shadowBlink` / `crescentSweep` / `hallOfMirrors` | Skill successfully cast | `GameRuntime` dispatch via `HERO_CAST_VOICE.vexa` |
| `phantomEclipse` | Ult cast, delayed 0.15 s (`VEXA_SFX.phantomEclipse.voiceDelaySec`), light ult reverb | `AudioManager.playUltimate('vexa')` |
| `hurt` / `lowHp` / `victory` / `death` | Same gates as Yuki/Ren/Zeko/Lumi/Theo | `GameRuntime.tick` hero-aware hooks |
| `idle` | Hero-select linger (12 s / 45 s repeat, 20 s gate) | `MainMenu` effect (Ren/Zeko/Lumi/Theo/Vexa) |

## Vexa SFX (layered spec)

Implemented in `VEXA_SFX` (`audio.ts`) from the supplied layer sheet,
mapped to the actual skills:

| Sound | Layers (start → peak → tail) | Total |
|---|---|---|
| Hex Dart (basic) | glassy ping + tick + soft body | ~0.25s |
| Shadow Blink | whisper-whoosh + crackle ticks + Grim chitter → vacuum warp snap → metallic decoy chime → smoky hiss tail | ~0.9s |
| Crescent Sweep | subterranean void groan → crescent slash whoosh → 5 panning spectral claw ticks → snare lock + hex chime → whisper tail | ~1.3s |
| Hall of Mirrors | vacuum suction swell → 4 splitting mirror chimes panning L→R → spectral tether hum → mirror echo ticks panning → decoy lock chimes → shimmer tail | ~1.6s |
| Phantom Eclipse | Grim echo-shriek chirps + gravity swell → void detonation (sub + crack + tolling dark bell + rift roar at 0.15s) → sub drone + void wash + panning ghost-whisper ticks | ~2.8s |

Adaptation: the ult detonates screen-wide at cast (1.2s visual), so the
sheet's 0.65s build-up compresses to a quick swell with detonation +
voice at 0.15s — same treatment as the other instant-burst ults.

## Playback & tuning specs

Shared voice spec (`YUKI_SFX.voice`): `volume` 0.7 (select/battle/idle),
`skillVolume` 0.38 (skills/ult, under the SFX), `hurtVolume` 0.34,
`lowHpVolume` 0.42, `victoryVolume` 0.6, `deathVolume` 0.55,
`cooldownMs` 1500, `hurtCooldownMs` 4500, `idleCooldownMs` 20000.
Skill/ult SFX loudness rides the global `SKILL_SFX_GAIN` (1.6×).
Settings → Audio → Voice Lines slider scales all Vexa lines identically.

## File management

- **Location:** `shadow-breath/public/resources/voice/vexa/<bucket>-<n>.mp3`
  via `assetUrl()`.
- **Naming:** `<bucket>-<variant#>.mp3` — buckets: `select`,
  `battle-start`, `idle`, `shadow-blink`, `crescent-sweep`,
  `hall-of-mirrors`, `phantom-eclipse`, `hurt`, `lowhp`, `victory`,
  `death`.
- **Replace a take:** regenerate same filename, bump `?v=vexa1` token in
  `ASSET_CACHE_BUST`, rebuild. **Add files:** extend
  `HERO_VOICE_FILES.vexa` in `audio.ts`.
