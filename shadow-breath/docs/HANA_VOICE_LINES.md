# Hana — Voice Lines (Speech) Documentation

Reference for Hana's (Sakura Arcanist, ageless elf arcanist) spoken voice
lines, vocal direction, and layered skill SFX. Companion to
`YUKI_VOICE_LINES.md` / `REN_VOICE_LINES.md` / `ZEKO_VOICE_LINES.md` /
`LUMI_VOICE_LINES.md` / `THEO_VOICE_LINES.md` / `VEXA_VOICE_LINES.md` —
same playback system, per-hero file sets.

- **Hero:** Hana — Sakura Arcanist (Blossom Snare · Starfall Ribbon ·
  Dreamstep Bloom · Thousand-Petal Eclipse).
- **Files:** `public/resources/voice/hana/<bucket>-<n>.mp3` (copied to
  `dist/resources/voice/hana/` on build), precached by the service-worker
  manifest. Cache-bust tokens (`?v=hana1`) in `ASSET_CACHE_BUST`
  (`assets.ts`) — bump when a take is replaced.
- **Voice:** `voice-30` — young, high-pitch, anime-style Japanese
  feminine character voice, user-selected after many skips across
  ja/en-US/en-GB/en/ko/zh pools (user direction settled on: younger,
  thinner, playful, anime). First takes used Japanese-mode synthesis,
  which mora-timed the English text to 6–18s/line; at the user's
  request the core was re-recorded with `language='en'` — same voice,
  clear English, normal pace (tokens `hana2`).
- **Playback:** `AudioManager.playVoice(line, delaySec, hero)` in
  `shadow-breath/src/audio.ts`; random variant, global cooldown, mute/SFX
  + Voice Lines slider aware, lazy-preloaded per hero.

## Core vocal profile

Hana is the serenity pole of the roster — an ageless pink-haired elf
whose closed-eye smile never breaks. Even in battle she sounds
effortlessly composed and half-amused, like she doesn't need to open her
eyes to read your next move; only her heavy hit, low HP, and ultimate
break that composure into sharp focus.

- **Pitch & tone:** Bright mid-high female register — sweet, bell-like,
  youthful on the surface, but spoken with the unhurried, slightly
  teasing cadence of a 110-year-old elf. Soft melodic Japanese-English
  carries the crescent-moon poise.
- **Articulation:** Silky, musical vowels with crisp, dainty **L, S, P,
  T** consonants. Skill callouts sound like enchanted incantations,
  never strained yelling.
- **Breath control:** Light and floating; supported ringing authority
  only on the ultimate ("eyes open" moment).
- **Delivery signature:** The closed-eye smile — playful, teasing
  warmth with a knowing chuckle tucked into calm lines.

## Skill-name mapping (guide → in-game)

The supplied guide is already locked to canon names and code timings —
verified against `config.ts` (Blossom Snare hit 0.14s, Starfall Ribbon
0.12s, Dreamstep Bloom 0.08s, Thousand-Petal Eclipse 1.05s active
window). No swaps needed.

| Guide name | In-game skill | Voice bucket |
|---|---|---|
| Blossom Snare | **Blossom Snare** (Skill 1, hit 0.14s) | `blossomSnare` |
| Starfall Ribbon | **Starfall Ribbon** (Skill 2, hit 0.12s) | `starfallRibbon` |
| Dreamstep Bloom | **Dreamstep Bloom** (Skill 3, hit 0.08s) | `dreamstepBloom` |
| Thousand-Petal Eclipse | **Thousand-Petal Eclipse** (Ult, "Thousand-Petal Eclipse (Shadow Burst)", 1.05s) | `thousandPetalEclipse` |

## Voice lines (texts + delivery locked; generation pending)

| # | Planned file | Trigger bucket | Spoken text (exact) | Delivery |
|---|---|---|---|---|
| 1 | `select-1.mp3` | Hero select | "Hana, Sakura Arcanist. Don't let the smile fool you — I've had a century to practice." | Light, teasing warmth; gentle pause after *Arcanist*, tiny knowing chuckle into *a century to practice.* |
| 2 | `select-2.mp3` | Hero select | "Moonlight and blossoms… what a lovely night for a little magic." | Airy and melodic, gently emphasizing *Moonlight*. |
| 3 | `battle-start-1.mp3` | Battle start | "I don't even need to open my eyes for this." | Soft, playful confidence — serene closed-eye smirk, zero malice. |
| 4 | `idle-1.mp3` | Idle (hero-select linger) | "Mm… the lotus on my staff only blooms when spirits are near." | Dreamy, quiet hum on *Mm…*, speaking fondly to her staff. Dry. |
| 5 | `idle-2.mp3` | Idle (hero-select linger) | "A hundred and ten years, and my ribbons still never tangle." | Lighthearted, amused murmur — playfully vain and unbothered. Dry. |
| 6 | `blossom-snare-1.mp3` | Blossom Snare cast | "Blossom Snare — stay right there, dear." | Crisp, sparkling command on the name, tiny beat, then sweetly teasing *stay right there, dear.* |
| 7 | `blossom-snare-2.mp3` | Blossom Snare cast | "Tangled in petals! Blossom Snare!" | Bright, playful cadence — bouncy lift on *Tangled in petals!* locking cleanly on the name. |
| 8 | `starfall-ribbon-1.mp3` | Starfall Ribbon cast | "Starfall Ribbon — dance for me!" | Sweeping, musical arc on the name, wrist-flick sharpness on *dance for me!* |
| 9 | `starfall-ribbon-2.mp3` | Starfall Ribbon cast | "Moonlight, strike! Starfall Ribbon!" | Clear, ringing chime-like attack — bright push on *strike!* straight into the name. |
| 10 | `dreamstep-bloom-1.mp3` | Dreamstep Bloom cast | "Dreamstep Bloom — over here~!" | Feather-light, playful teleport energy — quick name, cheeky sing-song second half. |
| 11 | `dreamstep-bloom-2.mp3` | Dreamstep Bloom cast | "Missed me! Dreamstep Bloom!" | Light, teasing giggle-edge on *Missed me!* vanishing smoothly into the name. |
| 12 | `thousand-petal-eclipse-1.mp3` | Thousand-Petal Eclipse (Ult) cast | "The crescent rises… Thousand-Petal Eclipse!" | The eyes-open moment: drop the playful lilt — low, mystical command on *The crescent rises…*, crisp half-beat breath, then the name unleashed with radiant ringing authority (delay 0.2s as the cyclone peaks; shared ult reverb). |
| 13 | `hurt-1.mp3` | Player hurt (light) | "Oh—!" | Brief, mildly surprised gasp — barely fazed. Quick/clipped. Dry. |
| 14 | `hurt-2.mp3` | Player hurt (medium) | "My, how rude!" | Crisp, playfully indignant scold as she straightens her sleeves. Dry. |
| 15 | `hurt-3.mp3` | Player hurt (heavy) | "Khh—! You'll ruffle my blossoms!" | Sharp breath knocked out, catching herself with a flash of rare irritation. Dry. |
| 16 | `lowhp-1.mp3` | Low HP (≤30% crossing) | "Haa… alright, now you have my full attention." | Soft breathless exhale dropping into cool, focused seriousness — smile fading slightly. Dry. |
| 17 | `lowhp-2.mp3` | Low HP (≤30% crossing) | "Ngh… keep the lantern lit… just a little longer…" | Quiet, steady murmur holding her staff tight, channeling remaining energy. Dry. |
| 18 | `victory-1.mp3` | Victory (run won) | "All done already? And my hair didn't even move." | Bright, breezy chuckle — back to her effortless closed-eye smile. |
| 19 | `victory-2.mp3` | Victory (run won) | "Rest under the moonlight. You fought well." | Gentle, graceful bow of the head — warm and timeless. |
| 20 | `death-1.mp3` | Death (defeat by damage) | "My lotus… is closing…" | Soft, wistful whisper — voice fading like a dying glow. |
| 21 | `death-2.mp3` | Death (defeat by damage) | "Ah… time to… sleep…" | Airy, peaceful sigh drifting gently into silence. |

Core + reactive batches generated with `voice-30` in English mode
(19/21 files, 494,361 B; `dreamstep-bloom-2` re-taken at 2.35s, token
`hana3`). Durations: select 6.30s/5.77s, battle-start 2.46s,
blossom-snare 3.06s/2.87s, starfall-ribbon 2.56s/3.06s, dreamstep-bloom
2.61s/2.35s, ult 3.19s, hurt 0.84s/1.80s/2.93s, lowhp 3.81s/3.74s,
victory 4.55s/2.93s, death 4.02s/2.93s. Idle takes land with the final
batch (tokens pre-wired).

## Trigger map (core + reactive wired; idle lands with the final takes)

| Bucket | Fires when | Code hook |
|--------|-----------|-----------|
| `select` | Hana picked in hero selection | `MainMenu.handleSelectHunter` → `playVoice('select', 0, 'hana')` |
| `battleStart` | Stage intro completes | `StageLoadingScreen.enter()` (also `preloadHeroVoice('hana')`) |
| `blossomSnare` / `starfallRibbon` / `dreamstepBloom` | Skill successfully cast | `GameRuntime` dispatch via `HERO_CAST_VOICE.hana` |
| `thousandPetalEclipse` | Ult cast, delayed 0.2 s (`HANA_SFX.thousandPetal.voiceDelaySec`), light ult reverb | `AudioManager.playUltimate('hana')` |
| `hurt` / `lowHp` / `victory` / `death` | Same gates as the other six heroes | `GameRuntime.tick` hero-aware hooks |
| `idle` | Hero-select linger (12 s / 45 s repeat, 20 s gate) | `MainMenu` effect (all voiced heroes) |

## Hana SFX (layered spec)

Implemented in `HANA_SFX` (`audio.ts`) from the supplied sheet, locked
to her code hit frames (her skill cases were previously absent from
`playSkill` — silent — and are added here):

| Sound | Layers (start → peak → tail) | Total |
|---|---|---|
| Petal Bolt (basic) | wooden staff flick + bead-tassel clink ticks + airy petal zing + sparkle head | ~0.45s |
| Blossom Snare | staff butt-tap at 0.0s + rising lotus-bloom chime → floral snare snap locked to the 0.14s hit + panning petal wraps + warm harp chord → arcane tether fade | ~1.05s |
| Starfall Ribbon | crescent-moon shimmer + silk ribbon swish → ribbon slice at the 0.12s hit layered with cascading glassy star bells (4–9 kHz, panning) → stardust trail + bead tinkle | ~1.15s |
| Dreamstep Bloom | instantaneous airy chime blink + cloth flutter → plush petal burst at the 0.08s hit + high lunar bell ping → dreamy echo tail | ~0.85s |
| Thousand-Petal Eclipse | lunar-bell toll + lotus-bloom swell → sakura cyclone peak locked inside the 0.2–1.05s active window (celestial harp arpeggio + heal-lantern chime + sub bloom) → night breeze + temple chimes + drifting petals tail | ~2.0s |

The staff tap/clink transients tie the audio to her wooden crescent
staff and bead tassel; bell harmonics stay bright and glassy to match
the golden crescent aesthetic (#f472b6 pink / #fde68a gold).

## Playback & tuning specs

Shared voice spec (`YUKI_SFX.voice`): `volume` 0.7 (select/battle/idle),
`skillVolume` 0.38 (skills/ult, under the SFX), `hurtVolume` 0.34,
`lowHpVolume` 0.42, `victoryVolume` 0.6, `deathVolume` 0.55,
`cooldownMs` 1500, `hurtCooldownMs` 4500, `idleCooldownMs` 20000.
Skill/ult SFX loudness rides the global `SKILL_SFX_GAIN` (1.6×).
Settings → Audio → Voice Lines slider scales all Hana lines identically.

## File management

- **Location:** `shadow-breath/public/resources/voice/hana/<bucket>-<n>.mp3`
  via `assetUrl()`.
- **Naming:** `<bucket>-<variant#>.mp3` — buckets: `select`,
  `battle-start`, `idle`, `blossom-snare`, `starfall-ribbon`,
  `dreamstep-bloom`, `thousand-petal-eclipse`, `hurt`, `lowhp`,
  `victory`, `death`.
- **Replace a take:** regenerate same filename, bump `?v=hana1` token in
  `ASSET_CACHE_BUST`, rebuild. **Add files:** extend
  `HERO_VOICE_FILES.hana` in `audio.ts`.
