# Ren — Voice Lines (Speech) Documentation

Reference for Ren's (Fire Demon Hunter) spoken voice lines: exact text,
trigger, delivery style, file specs, and playback/tuning rules. Companion
to `YUKI_VOICE_LINES.md` — same playback system, per-hero file sets.

- **Hero:** Ren — Ember Slash / Fire Demon Hunter.
- **Files:** `public/resources/voice/ren/<bucket>-<n>.mp3` (copied to
  `dist/resources/voice/ren/` on build), precached by the service-worker
  manifest (`sw-manifest.json`). Cache-bust token `ren1` in
  `ASSET_CACHE_BUST` (`assets.ts`) — bump it whenever a take is replaced.
- **Voice:** user-selected Asian (Indian English) male voice (auditioned
  alongside Yuki's selected voice family).
- **Playback:** `AudioManager.playVoice(line, delaySec, hero)` in
  `shadow-breath/src/audio.ts`. Random variant per play, global cooldown,
  respects mute + SFX enable and the Settings → Audio → Voice Lines slider,
  lazy-preloaded per hero (`preloadHeroVoice`).

## Core vocal profile

Ren is the opposite pole from Yuki: where she is cool and surgical, he is
**explosive, defiant, and full of heat** — a passionate, fearless young
adult male register, warm and bold with a slightly gritty edge when pushed.

- **Pitch & tone:** Mid-to-slightly-low young adult male; warm, bold,
  slightly raspy on fierce shouts.
- **Articulation:** Punchy attacks on hard consonants (**B, D, G, K, R**) —
  *Burn, Blazing, Pillar* should land clean (stepped-back recording to
  avoid plosive clipping).
- **Breath control:** Relaxed and confident on select/idle/victory lines;
  deep, chest-driven projection on skill casts so shouts stay powerful
  without thinning out.
- **Archetype:** Classic anime fire-wielding demon hunter — charges in
  grinning, refuses to stay down.

## Skill-name mapping (guide → in-game)

The supplied direction guide used draft skill names; lines use the game's
actual skills (`config.ts`):

| Guide name | In-game skill | Voice bucket |
|---|---|---|
| Flame Slash | **Blazing Lunge** (Skill 1) | `blazingLunge` |
| Ember Rush | **Flame Wheel** (Skill 2) | `flameWheel` |
| Blazing Pillar | **Dragon's Breath** (Skill 3) | `dragonsBreath` |
| Crimson Inferno | **Solar Inferno** (Ult, "Solar Inferno (Shadow Burst)") | `solarInferno` |

## Line catalog

Durations are full file lengths (generated files include head/tail silence).

| # | File | Trigger bucket | Spoken text (exact) | Delivery | Duration | Size |
|---|------|----------------|---------------------|----------|----------|------|
| 1 | `select-1.mp3` | Hero select | "Ren. Point me at the demons." | Calm/confident | 2.88 s | 11,661 B |
| 2 | `select-2.mp3` | Hero select | "My flame never goes out." | Calm/confident | 2.45 s | 9,933 B |
| 3 | `battle-start-1.mp3` | Battle start | "Let's turn up the heat!" | Focused/fired up | 2.40 s | 9,741 B |
| 4 | `blazing-lunge-1.mp3` | Blazing Lunge cast | "Blazing Lunge — burn through!" | Fierce/explosive | 3.29 s | 13,293 B |
| 5 | `blazing-lunge-2.mp3` | Blazing Lunge cast | "Cut 'em down! Blazing Lunge!" | Fierce/explosive | 3.07 s | 12,429 B |
| 6 | `flame-wheel-1.mp3` | Flame Wheel cast | "Flame Wheel — out of my way!" | Fierce/explosive | 2.57 s | 10,413 B |
| 7 | `flame-wheel-2.mp3` | Flame Wheel cast | "Catch this! Flame Wheel!" | Fierce/explosive | 2.76 s | 11,181 B |
| 8 | `dragons-breath-1.mp3` | Dragon's Breath cast | "Dragon's Breath — scorch the earth!" | Fierce/explosive | 3.65 s | 14,733 B |
| 9 | `dragons-breath-2.mp3` | Dragon's Breath cast | "Burn to ash! Dragon's Breath!" | Fierce/explosive | 3.84 s | 15,501 B |
| 10 | `solar-inferno-1.mp3` | Solar Inferno (Ult) cast | "Feel the fire of my soul — Solar Inferno!" | Peak intensity + hall reverb | 5.21 s | 20,973 B |

Batch 1 total: 129,858 B (~130 KB).

## Delivery guide (recorded lines)

- **1. "Ren. Point me at the demons."** — grounded and eager; firm pause
  after *Ren*, slight half-smirk on the second half.
- **2. "My flame never goes out."** — steady, warm conviction; *flame*
  carries rich chest tone, clean ending on *out*.
- **3. "Let's turn up the heat!"** — energetic battle opener, bright and
  leaning forward into the fight.
- **4. "Blazing Lunge — burn through!"** — sharp upward push on the skill
  name, tiny beat, then a fierce forward-lunging *burn through!*
- **5. "Cut 'em down! Blazing Lunge!"** — fast two-beat combo: snappy
  first half into a loud, ringing skill name.
- **6. "Flame Wheel — out of my way!"** — high-momentum dash energy,
  aggressive snap on the second half.
- **7. "Catch this! Flame Wheel!"** — cocky grin into an explosive name.
- **8. "Dragon's Breath — scorch the earth!"** — heavy booming projection;
  pitch drops slightly on *scorch the earth!* so it feels massive.
- **9. "Burn to ash! Dragon's Breath!"** — gritty intensity; hard push on
  *Burn*, clean ring on *Pillar*-equivalent name.
- **10. "Feel the fire of my soul — Solar Inferno!"** — steady rising
  intensity through the first half, quick sharp breath, then the skill
  name unleashed at full power with the "-fer-" stretched slightly so it
  cuts through the detonation SFX; light hall reverb (wet 0.12) applied
  in playback like Yuki's Nova line.

## Pending reactive batch (texts + delivery locked, awaiting generation)

| Planned file | Trigger bucket | Spoken text (exact) | Delivery |
|---|---|---|---|
| `idle-1.mp3` | Idle | "Hmph… waiting around makes my blade restless." | Casual scoff/exhale, almost to himself; relaxed but impatient. Dry. |
| `idle-2.mp3` | Idle | "Don't let the embers die down." | Low, quiet, reflective — checking the flame on his weapon. Dry. |
| `hurt-1.mp3` | Player hurt (light) | "Ghk—!" | Tight, sharp gut grunt; surprised, not panicked. Quick/clipped. Dry. |
| `hurt-2.mp3` | Player hurt (medium) | "Tch— that's nothing!" | Annoyed click/scoff, shaking it off with grit. Quick/clipped. Dry. |
| `hurt-3.mp3` | Player hurt (heavy) | "Agh—! Damn it!" | Breath knocked out on *Agh!*, strained angry second half. Dry. |
| `lowhp-1.mp3` | Low HP (≤30% crossing) | "Haa… not done yet! My fire's still burning!" | Audible breathlessness up front, tight/strained, then stubborn surge on *still burning!* Dry. |
| `lowhp-2.mp3` | Low HP (≤30% crossing) | "Tch… one more hit and I'm in trouble…" | Lower volume, tense, teeth-gritted focus. Dry. |
| `victory-1.mp3` | Victory (run won) | "Nothing left but ashes." | Satisfied cool exhale as he sheathes his weapon; low, confident, relaxed. |
| `victory-2.mp3` | Victory (run won) | "Heh… barely broke a sweat!" | Warm chuckle, upbeat and proud; tension released. |
| `death-1.mp3` | Death (defeat by damage) | "No… my flame… is fading…" | Breathless and hollow; strained *No…* dropping to a weak, airy whisper. |
| `death-2.mp3` | Death (defeat by damage) | "Gah… I couldn't… hold on…" | Sharp pained exhale trailing off as strength gives out. |

Trigger wiring for hurt/low-HP/death/victory is already hero-aware in
`GameRuntime.tick` (same gates as Yuki: hurt 4.5s dedicated cooldown +
global 1.5s, never on killing blow; low-HP once per ≤30% crossing,
re-arms at ≥40%; death/victory bypass cooldowns, death only on defeat by
damage). Idle bucket exists in the voice types/volume map; its trigger
(hero-select idle timer) lands with the batch.

## Trigger map (where lines fire in code)

| Bucket | Fires when | Code hook |
|--------|-----------|-----------|
| `select` | Ren picked in hero selection | `MainMenu.handleSelectHunter` → `audio.playVoice('select', 0, 'ren')` |
| `battleStart` | Stage intro completes, battle begins | `StageLoadingScreen.enter()` (also `preloadHeroVoice('ren')`) |
| `blazingLunge` / `flameWheel` / `dragonsBreath` | Skill successfully cast | `GameRuntime` skill dispatch via `HERO_CAST_VOICE.ren` |
| `solarInferno` | Solar Inferno ultimate cast, delayed 0.12 s | `AudioManager.playUltimate('ren')` → `playVoice('solarInferno', YUKI_SFX.renUlt.voiceDelaySec, 'ren')` |

## Playback & tuning specs

Shared with Yuki (single voice spec in `YUKI_SFX`):

- `voice.volume` 0.7 — select / battle-start / idle lines.
- `voice.skillVolume` 0.38 — skill + ult lines, deliberately under the
  skill SFX.
- `renUlt.voiceDelaySec` 0.12 / `renUlt.reverbWet` 0.12 — Solar Inferno
  line delay and hall-reverb wet level (ult lines share the playback
  reverb chain with Glacial Nova).
- Settings → Audio → Voice Lines slider scales all Ren lines the same way
  (master × slider; 0% silences voice, SFX keep playing).

## File management

- **Location:** `shadow-breath/public/resources/voice/ren/<bucket>-<n>.mp3`
  (served at `resources/voice/ren/<bucket>-<n>.mp3` via `assetUrl()`).
- **Naming:** `<bucket>-<variant#>.mp3` — buckets are `select`,
  `battle-start`, `blazing-lunge`, `flame-wheel`, `dragons-breath`,
  `solar-inferno`, and (pending) `idle`, `hurt`, `lowhp`, `victory`,
  `death`.
- **Replace a take:** regenerate with the same filename, bump the `?v=`
  token for `voice/ren/*` in `ASSET_CACHE_BUST` (`assets.ts`), rebuild.
- **Add a bucket:** drop files in the folder and extend
  `HERO_VOICE_FILES.ren` (`src/audio.ts`); precache manifest picks them up
  on the next build.
- **Other heroes (future):** same pattern — folder `voice/<hero>/`, a
  `HERO_VOICE_FILES` entry, cast map entry in `HERO_CAST_VOICE`, triggers
  at the same hooks (reactive triggers are already hero-aware).

## Ren SFX (layered spec)

Skill sounds are synthesized from the `REN_SFX` spec in `audio.ts`
(user-supplied layer sheet; names mapped as above):

| Sound | Layers (start → peak → tail) | Total |
|---|---|---|
| Ember Slash (basic) | noise whoosh + steel tick + dropping body | ~0.1s |
| Blazing Lunge | draw ticks → ignition fwoosh → flame whoosh (syncs "burn through!") → ember tail; no sub content | ~1.0s |
| Flame Wheel | jet-ignition pop → rushing streak panned L→R → skid thud + spark crackles | ~1.2s |
| Dragon's Breath | sub rumble + charge whirl → lowpass furnace roar (1–3 kHz kept clear for the voice) → embers, ash hiss, low tail | ~1.8s |
| Solar Inferno | magma hum + charge swell → detonation (sub + lowpass thump) → furnace roar + spark bursts → firestorm wash → cinders | ~2.8s |

Adaptation: the sheet's silent build-up before the ult detonation was
compressed to the cast instant — the Solar Inferno visual bursts
immediately, so a 0.55s gap would desync sound from picture. Voice line
delay remains 0.12s (`renUlt.voiceDelaySec`).
