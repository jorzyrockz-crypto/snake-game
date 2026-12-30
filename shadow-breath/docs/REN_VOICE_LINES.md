# Ren — Voice Lines (Speech) Documentation

Reference for Ren's (Fire Demon Hunter) spoken voice lines: exact text,
trigger, delivery style, file specs, and playback/tuning rules. Companion
to `YUKI_VOICE_LINES.md` — same playback system, per-hero file sets.

- **Hero:** Ren — Ember Slash / Fire Demon Hunter.
- **Files:** `public/resources/voice/ren/<bucket>-<n>.mp3` (copied to
  `dist/resources/voice/ren/` on build), precached by the service-worker
  manifest (`sw-manifest.json`). Cache-bust token `ren1` in
  `ASSET_CACHE_BUST` (`assets.ts`) — bump it whenever a take is replaced.
- **Voice:** core re-recorded at the user's request with a young,
  handsome warrior voice (`voice-31`, battle 31: 20-year-old heroic
  young adult male) — replaces the original user-selected Asian
  (Indian English) `voice-05` core. Reactive + idle-1 also re-recorded with `voice-31`
  (tokens `ren2`); only `idle-2` still carries the `voice-05` take
  pending the final swap.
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
| 1 | `select-1.mp3` | Hero select | "Ren. Point me at the demons." | Calm/confident | 2.35 s | 18,826 B |
| 2 | `select-2.mp3` | Hero select | "My flame never goes out." | Calm/confident | 1.93 s | 15,482 B |
| 3 | `battle-start-1.mp3` | Battle start | "Let's turn up the heat!" | Focused/fired up | 1.33 s | 10,675 B |
| 4 | `blazing-lunge-1.mp3` | Blazing Lunge cast | "Blazing Lunge — burn through!" | Fierce/explosive | 2.14 s | 17,154 B |
| 5 | `blazing-lunge-2.mp3` | Blazing Lunge cast | "Cut them down! Blazing Lunge!" | Fierce/explosive | 2.61 s | 20,915 B |
| 6 | `flame-wheel-1.mp3` | Flame Wheel cast | "Flame Wheel — out of my way!" | Fierce/explosive | 2.32 s | 18,617 B |
| 7 | `flame-wheel-2.mp3` | Flame Wheel cast | "Catch this! Flame Wheel!" | Fierce/explosive | 2.32 s | 18,617 B |
| 8 | `dragons-breath-1.mp3` | Dragon's Breath cast | "Dragon's Breath — scorch the earth!" | Fierce/explosive | 3.06 s | 24,468 B |
| 9 | `dragons-breath-2.mp3` | Dragon's Breath cast | "Burn to ash! Dragon's Breath!" | Fierce/explosive | 2.40 s | 19,244 B |
| 10 | `solar-inferno-1.mp3` | Solar Inferno (Ult) cast | "Feel the fire of my soul — Solar Inferno!" | Peak intensity + hall reverb | 4.21 s | 33,663 B |
| 11 | `hurt-1.mp3` | Player hurt | "Ghk—!" | Sharp gut grunt | 0.97 s | 7,750 B |
| 12 | `hurt-2.mp3` | Player hurt | "Tch— that's nothing!" | Annoyed/gritted | 1.91 s | 15,273 B |
| 13 | `hurt-3.mp3` | Player hurt | "Agh—! Damn it!" | Strained/angry | 1.80 s | 14,437 B |
| 14 | `lowhp-1.mp3` | Low HP (≤30% crossing) | "Haa… not done yet! My fire's still burning!" | Breathless → defiant | 3.47 s | 27,812 B |
| 15 | `lowhp-2.mp3` | Low HP (≤30% crossing) | "Tch… one more hit and I'm in trouble…" | Tense/quiet | 2.98 s | 23,841 B |
| 16 | `victory-1.mp3` | Victory (run won) | "Nothing left but ashes." | Cool/satisfied | 1.85 s | 14,855 B |
| 17 | `victory-2.mp3` | Victory (run won) | "Heh… barely broke a sweat!" | Warm chuckle | 2.19 s | 17,572 B |
| 18 | `death-1.mp3` | Death (defeat by damage) | "No… my flame… is fading…" | Breathless/fading | 5.02 s | 40,142 B |
| 19 | `death-2.mp3` | Death (defeat by damage) | "Gah… I couldn't… hold on…" | Pained/trailing | 3.47 s | 27,812 B |
| 20 | `idle-1.mp3` | Idle (hero-select linger) | "Hmph… waiting around makes my blade restless." | Casual/impatient | 3.08 s | 24,677 B |
| 21 | `idle-2.mp3` | Idle (hero-select linger) | "Don't let the embers die down." | Low/reflective | 2.45 s | 9,933 B |

Batch 1 (core) total: 197,661 B. Reactive batch (voice-31): hurt
0.97s/1.91s/1.80s, lowhp 3.47s/2.98s, victory 1.85s/2.19s, death
5.02s/3.47s, idle-1 3.08s. `idle-2` still voice-05 (2.45s) pending
final swap. Mixed set: 21 files, 421,765 B.

## Delivery guide (recorded lines)

- **1. "Ren. Point me at the demons."** — grounded and eager; firm pause
  after *Ren*, slight half-smirk on the second half.
- **2. "My flame never goes out."** — steady, warm conviction; *flame*
  carries rich chest tone, clean ending on *out*.
- **3. "Let's turn up the heat!"** — energetic battle opener, bright and
  leaning forward into the fight.
- **4. "Blazing Lunge — burn through!"** — sharp upward push on the skill
  name, tiny beat, then a fierce forward-lunging *burn through!*
- **5. "Cut them down! Blazing Lunge!"** — fast two-beat combo: snappy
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

- **Reactive lines (11–19).** Hurt barks are quick clipped grunts (dry,
  shared hurt gating: 4.5 s dedicated cooldown + global 1.5 s, never on
  the killing blow). Low-HP lines carry audible breathlessness but keep
  the defiance (11–13 hurt: tight gut grunt / annoyed shake-off /
  breath-knocked-out anger; 14–15 low-HP: strained surge / tense grit).
  Victory is cool satisfaction (sheathing exhale / warm chuckle). Death
  lines fade breathlessly (hollow whisper / strength trailing off).

- **Idle lines (20–21).** Dry and close (menu linger only): a casual scoff
  about waiting, or a quiet ember-check.

## Idle lines (hero-select linger)

| File | Trigger bucket | Spoken text (exact) | Delivery |
|---|---|---|---|
| `idle-1.mp3` | Idle | "Hmph… waiting around makes my blade restless." | Casual scoff/exhale, almost to himself; relaxed but impatient. Dry. |
| `idle-2.mp3` | Idle | "Don't let the embers die down." | Low, quiet, reflective — checking the flame on his weapon. Dry. |

Trigger wiring for hurt/low-HP/death/victory is hero-aware in
`GameRuntime.tick` (same gates as Yuki: hurt 4.5s dedicated cooldown +
global 1.5s, never on killing blow; low-HP once per ≤30% crossing,
re-arms at ≥40%; death/victory bypass cooldowns, death only on defeat by
damage) and is active for Ren. Idle trigger: a `MainMenu` effect — while
Ren is the selected hero, an idle line plays after 12s and repeats every
45s (reset on hero change), backed by the 20s `idleCooldownMs` gate in
`playVoice`.

## Trigger map (where lines fire in code)

| Bucket | Fires when | Code hook |
|--------|-----------|-----------|
| `select` | Ren picked in hero selection | `MainMenu.handleSelectHunter` → `audio.playVoice('select', 0, 'ren')` |
| `battleStart` | Stage intro completes, battle begins | `StageLoadingScreen.enter()` (also `preloadHeroVoice('ren')`) |
| `idle` | Ren remains the selected hero on the select screen (12s, repeats 45s) | `MainMenu` idle-linger effect → `audio.playVoice('idle', 0, 'ren')` |
| `blazingLunge` / `flameWheel` / `dragonsBreath` | Skill successfully cast | `GameRuntime` skill dispatch via `HERO_CAST_VOICE.ren` |
| `solarInferno` | Solar Inferno ultimate cast, delayed 0.12 s | `AudioManager.playUltimate('ren')` → `playVoice('solarInferno', YUKI_SFX.renUlt.voiceDelaySec, 'ren')` |
| `hurt` | Ren takes damage (HP drops within a tick) | `GameRuntime.tick` HP-drop check → `audio.playVoice('hurt', 0, 'ren')` |
| `lowHp` | Ren's HP crosses to ≤30% (once per episode; re-arms at ≥40%) | `GameRuntime.tick` HP-fraction check → `audio.playVoice('lowHp', 0, 'ren')` |
| `victory` | Run ends in victory, delayed 0.5 s | `GameRuntime.tick` result-sent hook → `audio.playVoice('victory', 0.5, 'ren')` |
| `death` | Run ends in defeat **by damage** (`hp <= 0`), delayed 0.4 s | `GameRuntime.tick` result-sent hook → `audio.playVoice('death', 0.4, 'ren')` |

## Playback & tuning specs

Shared with Yuki (single voice spec in `YUKI_SFX`):

- `voice.volume` 0.7 — select / battle-start / idle lines.
- `voice.skillVolume` 0.38 — skill + ult lines, deliberately under the
  skill SFX.
- `renUlt.voiceDelaySec` 0.12 / `renUlt.reverbWet` 0.12 — Solar Inferno
  line delay and hall-reverb wet level (ult lines share the playback
  reverb chain with Glacial Nova).
- `voice.idleCooldownMs` 20000 — dedicated idle-bark gate (on top of the
  global cooldown; the menu timer itself fires at 12s/45s spacing).
- `voice.hurtVolume` 0.34 / `voice.lowHpVolume` 0.42 /
  `voice.victoryVolume` 0.6 / `voice.deathVolume` 0.55 — reactive buckets
  (shared spec with Yuki).
- Settings → Audio → Voice Lines slider scales all Ren lines the same way
  (master × slider; 0% silences voice, SFX keep playing).

## File management

- **Location:** `shadow-breath/public/resources/voice/ren/<bucket>-<n>.mp3`
  (served at `resources/voice/ren/<bucket>-<n>.mp3` via `assetUrl()`).
- **Naming:** `<bucket>-<variant#>.mp3` — buckets are `select`,
  `battle-start`, `blazing-lunge`, `flame-wheel`, `dragons-breath`,
  `solar-inferno`, `hurt`, `lowhp`, `victory`, and `idle`,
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
