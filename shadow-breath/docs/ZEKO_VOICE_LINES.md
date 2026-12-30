# Zeko — Voice Lines (Speech) Documentation

Reference for Zeko's (Lightning Speedster / Thunder-Spark Assassin) spoken
voice lines, vocal direction, and layered skill SFX. Companion to
`YUKI_VOICE_LINES.md` / `REN_VOICE_LINES.md` — same playback system,
per-hero file sets.

- **Hero:** Zeko — Thunder-Spark Assassin (Volt Dash · Stormbell Spin ·
  Crackling Barrage · Tempest Fang Overdrive).
- **Files:** `public/resources/voice/zeko/<bucket>-<n>.mp3` (copied to
  `dist/resources/voice/zeko/` on build), precached by the service-worker
  manifest. Cache-bust tokens (`?v=zeko1`) in `ASSET_CACHE_BUST`
  (`assets.ts`) — bump when a take is replaced.
- **Voice:** `voice-16` — British masculine, user-selected (replacing
  the Russian `voice-11` set after the user felt this voice suited
  Zeko; core + reactive batches swapped; `idle-2` re-record follows).
- **Playback:** `AudioManager.playVoice(line, delaySec, hero)` in
  `shadow-breath/src/audio.ts`; random variant, global cooldown, mute/SFX
  + Voice Lines slider aware, lazy-preloaded per hero.

## Core vocal profile

Zeko is the tempo pole of the roster — where Yuki is surgical and Ren is
heavy/explosive, Zeko is **quick-witted, high-tempo, and always one step
ahead**: a bright, sharp young male register with a playful, cocky edge.

- **Pitch & tone:** Mid-to-high young male; bright, agile, grinning energy.
- **Articulation:** Snappy rapid-fire delivery; crisp **S, Z, T, K**
  consonants that crackle like electricity. Pauses stay tight and punchy
  to match dash speed and multi-hit combos.
- **Breath control:** Light and nimble — short intakes, no lingering air;
  hurt/low-HP lines get ragged or breathless without losing the tempo.
- **Archetype:** Cocky lightning speedster who treats every fight like a
  race he's already winning.

## Skill-name mapping (guide → in-game)

| Guide name | In-game skill | Voice bucket |
|---|---|---|
| Volt Dash | **Volt Dash** (Skill 1) | `voltDash` |
| Thunder Fang | **Stormbell Spin** (Skill 2) | `stormbellSpin` |
| Chain Lightning | **Crackling Barrage** (Skill 3) | `cracklingBarrage` |
| Heaven's Thunderclap | **Tempest Fang Overdrive** (Ult, "Tempest Fang Overdrive (Shadow Burst)") | `tempestFangOverdrive` |

## Voice lines (texts + delivery locked; generation pending)

| # | Planned file | Trigger bucket | Spoken text (exact) | Delivery |
|---|---|---|---|---|
| 1 | `select-1.mp3` | Hero select | "Zeko. Blink and you'll miss me." | Quick confident smirk; crisp beat after *Zeko*, brisk grin ending. |
| 2 | `select-2.mp3` | Hero select | "Ready to spark things up?" | Playful/teasing, light lean on *spark*. |
| 3 | `battle-start-1.mp3` | Battle start | "Let's see if you can keep up!" | Bright taunting challenge, fast pacing, lift on *keep up!* |
| 4 | `idle-1.mp3` | Idle (hero-select linger) | "Man, standing still is boring… let's move!" | Impatient sigh on *boring…*, perking up on *let's move!* Dry. |
| 5 | `idle-2.mp3` | Idle (hero-select linger) | "Static's building up… feels like a storm's coming." | Lower, amused murmur — flicking sparks off his fingers. Dry. |
| 6 | `volt-dash-1.mp3` | Volt Dash cast | "Volt Dash — right through you!" | Lightning-fast attack on the name, split-second snap, cocky slicing second half. |
| 7 | `volt-dash-2.mp3` | Volt Dash cast | "Too slow! Volt Dash!" | Taunting grin on *Too slow!*, sharp ringing name. |
| 8 | `stormbell-spin-1.mp3` | Stormbell Spin cast | "Stormbell Spin — strike!" | Fierce and biting; hard push on the name, whip-crack on *strike!* |
| 9 | `stormbell-spin-2.mp3` | Stormbell Spin cast | "Feel the shock! Stormbell Spin!" | High-voltage two-beat: urgent first half into crisp loud name. |
| 10 | `crackling-barrage-1.mp3` | Crackling Barrage cast | "Crackling Barrage! Every last spark!" | Wild energized grin; name surges up, punch on *every last spark!* (reworded from *fry 'em all!* — moderation blocked the original) |
| 11 | `crackling-barrage-2.mp3` | Crackling Barrage cast | "No escape! Crackling Barrage!" | Commanding snap; *Lightning*-equivalent name crackles at top of range. |
| 12 | `tempest-fang-overdrive-1.mp3` | Tempest Fang Overdrive (Ult) cast | "Ride the storm — Tempest Fang Overdrive!" | Fast soaring opener, razor-sharp breath, name slammed at maximum projection with booming syllable punch. |
| 13 | `hurt-1.mp3` | Player hurt (light) | "Tch—!" | Sharp annoyed flinch, barely slowed. Quick/clipped. Dry. |
| 14 | `hurt-2.mp3` | Player hurt (medium) | "Whoa— lucky shot!" | Quick yelp on *Whoa—*, immediate defiant recovery. Dry. |
| 15 | `hurt-3.mp3` | Player hurt (heavy) | "Gah—! That stung!" | Wind knocked out on *Gah—!*, strained wincing second half. Dry. |
| 16 | `lowhp-1.mp3` | Low HP (≤30% crossing) | "Haa… alright, alright, now I'm serious!" | Ragged breath, playing it cool, locking in gritty on *now I'm serious!* Dry. |
| 17 | `lowhp-2.mp3` | Low HP (≤30% crossing) | "Tch… running on fumes here…" | Low breathless mutter, teeth-gritted but on his toes. Dry. |
| 18 | `victory-1.mp3` | Victory (run won) | "Ha! Told you I was too fast." | Bright breezy laugh, relaxed and effortlessly cocky. |
| 19 | `victory-2.mp3` | Victory (run won) | "All charged up and nowhere to go." | Casual upbeat exhale, still buzzing with leftover energy. |
| 20 | `death-1.mp3` | Death (defeat by damage) | "No way… caught… off guard…" | Shocked breathless disbelief, voice cracking/fading on *off guard…* |
| 21 | `death-2.mp3` | Death (defeat by damage) | "Ugh… my spark's… out…" | Weak pained exhale dropping to a whisper on *out…* |

Voice swap in progress: core re-recorded with `voice-16` (British).
New core durations: select ~3s/2.23s (select-1 re-taken punchier after
the user flagged the first take's energy vs the audition sample;
token `zeko3`), battle-start 2.11s, volt-dash
2.83s/3.00s, stormbell-spin 3.31s/4.03s, crackling-barrage
4.27s/4.03s, ult 4.99s (all `zeko2` tokens). Reactive batch re-recorded with `voice-16` too (hurt
0.91s/2.76s/2.52s, lowhp 4.63s/2.95s, victory 2.88s/3.00s, death
4.56s/2.71s, idle-1 4.51s; all `zeko2` tokens); only `idle-2` still
carries the `voice-11` take (3.27s) pending the final swap batch.
Mixed set currently 291,136 B.

## Trigger map (all buckets wired)

| Bucket | Fires when | Code hook |
|--------|-----------|-----------|
| `select` | Zeko picked in hero selection | `MainMenu.handleSelectHunter` → `playVoice('select', 0, 'zeko')` |
| `battleStart` | Stage intro completes | `StageLoadingScreen.enter()` (also `preloadHeroVoice('zeko')`) |
| `voltDash` / `stormbellSpin` / `cracklingBarrage` | Skill successfully cast | `GameRuntime` dispatch via `HERO_CAST_VOICE.zeko` |
| `tempestFangOverdrive` | Ult cast, delayed 0.18 s (`ZEKO_SFX.overdrive.voiceDelaySec`) | `AudioManager.playUltimate('zeko')` |
| `hurt` / `lowHp` / `victory` / `death` | Same gates as Yuki/Ren | `GameRuntime.tick` hero-aware hooks |
| `idle` | Hero-select linger (12 s / 45 s repeat, 20 s gate) | `MainMenu` effect (Ren/Zeko) |

## Zeko SFX (layered spec)

Implemented in `ZEKO_SFX` (`audio.ts`) from the supplied layer sheet:

| Sound | Layers (start → peak → tail) | Total |
|---|---|---|
| Spark Jab (basic) | electric snap noise + tick + dropping body | ~0.1s |
| Volt Dash | snap pop → plasma zip whoosh + static crackle → ozone fizzle (highpass) | ~0.8s |
| Stormbell Spin | coil whine charge → thunderbolt crack at 0.2s + arc slash → static discharge + low rumble | ~1.1s |
| Crackling Barrage | tesla ignition → 4 bouncing zap arcs panning L/R as they chain → electric hum + sizzle + sparks | ~1.6s |
| Tempest Fang Overdrive | static charge + storm wind swell → detonation (sub + crack + lowpass thump) → rolling thunder + spark bursts → storm wash + ground arcs + low tail | ~2.8s |

Adaptation: the ult's silent build-up was compressed to the cast instant
(the Overdrive visual bursts immediately — a 0.55s gap would boom after
the on-screen strike). Voice delay 0.18s lands the line on the detonation.

## Playback & tuning specs

Shared voice spec (`YUKI_SFX.voice`): `volume` 0.7 (select/battle/idle),
`skillVolume` 0.38 (skills/ult, under the SFX), `hurtVolume` 0.34,
`lowHpVolume` 0.42, `victoryVolume` 0.6, `deathVolume` 0.55,
`cooldownMs` 1500, `hurtCooldownMs` 4500, `idleCooldownMs` 20000.
Settings → Audio → Voice Lines slider scales all Zeko lines identically.

## File management

- **Location:** `shadow-breath/public/resources/voice/zeko/<bucket>-<n>.mp3`
  via `assetUrl()`.
- **Naming:** `<bucket>-<variant#>.mp3` — buckets: `select`,
  `battle-start`, `idle`, `volt-dash`, `stormbell-spin`,
  `crackling-barrage`, `tempest-fang-overdrive`, `hurt`, `lowhp`,
  `victory`, `death`.
- **Replace a take:** regenerate same filename, bump `?v=zeko1` token in
  `ASSET_CACHE_BUST`, rebuild. **Add files:** extend
  `HERO_VOICE_FILES.zeko` in `audio.ts`.
