# Theo — Voice Lines (Speech) Documentation

Reference for Theo's (Mountain-Shrine Guardian / Earth Guardian, with his
companion Pebble) spoken voice lines, vocal direction, and layered skill
SFX. Companion to `YUKI_VOICE_LINES.md` / `REN_VOICE_LINES.md` /
`ZEKO_VOICE_LINES.md` / `LUMI_VOICE_LINES.md` — same playback system,
per-hero file sets.

- **Hero:** Theo — Guardian of Pebble (Spirit Fist Barrage · Seismic
  Counter · Earth-Spirit Aegis · Colossal Golem Awakening).
- **Files:** `public/resources/voice/theo/<bucket>-<n>.mp3` (copied to
  `dist/resources/voice/theo/` on build), precached by the service-worker
  manifest. Cache-bust tokens (`?v=theo1`) in `ASSET_CACHE_BUST`
  (`assets.ts`) — bump when a take is replaced.
- **Voice:** `voice-15` — warm British masculine, user-selected
  (young-adult sturdy to match his art; the first audition pair was
  skipped by the user).
- **Playback:** `AudioManager.playVoice(line, delaySec, hero)` in
  `shadow-breath/src/audio.ts`; random variant, global cooldown, mute/SFX
  + Voice Lines slider aware, lazy-preloaded per hero.

## Core vocal profile

Theo is the anchor pole of the roster — where Ren is explosive, Zeko is
tempo, and Lumi is grace, Theo is **solid as a mountain**: steady, loyal,
unshakable, with a friendly protective warmth. With Pebble he's gentle and
encouraging; in battle he's booming and immovable.

- **Pitch & tone:** Low-to-mid male register — rich, grounded, resonant,
  with a friendly rumble in the chest. Young-adult sturdy (not an old
  man's rumble) to match his youthful martial-artist look.
- **Accent:** Warm Scottish (alt hearty Northern English) — earthy,
  reliable warmth that separates him from every other hero.
- **Articulation:** Rolled or lightly tapped **R**s; heavy, satisfying
  **D, G, B, T** landings; relaxed, open vowels.
- **Breath control:** Deep, unhurried chest support; hurt lines are
  absorbed grunts rather than flinches.
- **Pebble:** The companion's stone-chitter (tumbling-pebble ticks with a
  soft pitched chirp) is layered into the skill SFX in `THEO_SFX`
  (barrage chirps, ult echo-chirp), since voice files can't embed
  performed sound effects.

## Skill-name mapping (guide → in-game, by concept)

| Guide name | In-game skill | Voice bucket |
|---|---|---|
| Stone Slam | **Spirit Fist Barrage** (Skill 1 — flurry + slam finisher) | `spiritFistBarrage` |
| Quake Breaker | **Seismic Counter** (Skill 2 — brace + counter-slam) | `seismicCounter` |
| Earthen Bastion | **Earth-Spirit Aegis** (Skill 3 — earthen shield) | `earthAegis` |
| Mountain's Wrath | **Colossal Golem Awakening** (Ult, "Colossal Golem Awakening (Shadow Burst)") | `golemAwakening` |

## Voice lines (texts + delivery locked; generation pending)

| # | Planned file | Trigger bucket | Spoken text (exact) | Delivery |
|---|---|---|---|---|
| 1 | `select-1.mp3` | Hero select | "Theo here — and this little fella's Pebble." | Friendly, welcoming rumble; warm smile on *this little fella's Pebble*, tiny beat after (Pebble's chirp lives in the SFX layer). |
| 2 | `select-2.mp3` | Hero select | "Stand behind us. Nothing's getting past." | Calm, rock-solid reassurance — deep chest tone, zero hesitation. |
| 3 | `battle-start-1.mp3` | Battle start | "Ready, Pebble? Let's shake the ground!" | Upbeat, hearty energy — glance down on *Ready, Pebble?*, lift boldly on *shake the ground!* |
| 4 | `idle-1.mp3` | Idle (hero-select linger) | "Easy there, Pebble… don't eat the loose gravel." | Amused, affectionate chuckle — relaxed, conversational. Dry. |
| 5 | `idle-2.mp3` | Idle (hero-select linger) | "Good solid earth under our feet. Just how I like it." | Deep, contented sigh — unhurried and grounded. Dry. |
| 6 | `spirit-fist-barrage-1.mp3` | Spirit Fist Barrage cast | "Spirit Fist Barrage — flatten 'em!" | Heavy downward vocal weight — chest push on the name, hard decisive drop on *flatten 'em!* |
| 7 | `spirit-fist-barrage-2.mp3` | Spirit Fist Barrage cast | "Go get 'em, Pebble! Spirit Fist Barrage!" | Encouraging and loud — bright lift on *Go get 'em, Pebble!*, slamming down on the name. |
| 8 | `seismic-counter-1.mp3` | Seismic Counter cast | "Seismic Counter — tear the earth apart!" | Massive, rumbling projection — grit rolling through the name, heavy punch on *earth*. |
| 9 | `seismic-counter-2.mp3` | Seismic Counter cast | "Rumble! Seismic Counter!" | Explosive opener — growl *Rumble!* from deep in the chest into a thunderous name. |
| 10 | `earth-spirit-aegis-1.mp3` | Earth-Spirit Aegis cast | "Earth-Spirit Aegis — hold the line!" | Commanding and immovable — broad, steady delivery on the name, locking in firmly on *hold the line!* |
| 11 | `earth-spirit-aegis-2.mp3` | Earth-Spirit Aegis cast | "Not a scratch! Earth-Spirit Aegis!" | Confident, protective shout — proud grin on *Not a scratch!* into a resonant name. |
| 12 | `colossal-golem-awakening-1.mp3` | Colossal Golem Awakening (Ult) cast | "Together, Pebble — Colossal Golem Awakening!" | Fierce rallying bond energy on *Together, Pebble*, deep heavy breath, name unleashed at full booming power (delay 0.48s, lands on the quake-frame eruption; light ult reverb). |
| 13 | `hurt-1.mp3` | Player hurt (light) | "Hmph!" | Solid, unbothered grunt — like shrugging off a pebble. Quick/clipped. Dry. |
| 14 | `hurt-2.mp3` | Player hurt (medium) | "Grr— barely felt it!" | Low, stubborn growl shaking off the blow. Dry. |
| 15 | `hurt-3.mp3` | Player hurt (heavy) | "Agh—! Steady now!" | Heavy exhale on *Agh—!*, planting his feet immediately on *Steady now!* Dry. |
| 16 | `lowhp-1.mp3` | Low HP (≤30% crossing) | "Haa… stay back, Pebble… I can still take it!" | Heavy, strained breathing, voice tight with effort — still putting Pebble first. Dry. |
| 17 | `lowhp-2.mp3` | Low HP (≤30% crossing) | "Tch… armor's cracking… won't budge yet…" | Low, gravelly grit — refusing to give an inch. Dry. |
| 18 | `victory-1.mp3` | Victory (run won) | "Hah! Good job, Pebble — you earned a shiny rock." | Big, warm laugh on *Hah!*, playful and proud. |
| 19 | `victory-2.mp3` | Victory (run won) | "Still standing. Just like always." | Satisfied, deep exhale — dusting off his hands with quiet pride. |
| 20 | `death-1.mp3` | Death (defeat by damage) | "Run… Pebble… I'm… sorry…" | Breathless, heavy whisper — last strength spent warning Pebble. |
| 21 | `death-2.mp3` | Death (defeat by damage) | "Ugh… the mountain… falls…" | Deep, hollow exhale trailing off slowly into silence. |

Core + reactive batches generated with `voice-15` (20/21; `idle-2`
lands with the final take — tokens pre-wired). Durations: select
3.24s/3.36s, battle-start 3.24s, spirit-fist-barrage 3.53s/4.25s,
seismic-counter 4.27s/3.07s, earth-spirit-aegis 3.41s/3.84s, ult
4.39s, hurt 1.13s/3.24s/2.11s, lowhp 4.49s/4.63s, victory 4.13s/3.31s,
death 5.71s/4.68s, idle-1 3.72s; 20 files, 297,828 B.

## Trigger map (core + reactive wired; idle-2 lands with the final take)

| Bucket | Fires when | Code hook |
|--------|-----------|-----------|
| `select` | Theo picked in hero selection | `MainMenu.handleSelectHunter` → `playVoice('select', 0, 'theo')` |
| `battleStart` | Stage intro completes | `StageLoadingScreen.enter()` (also `preloadHeroVoice('theo')`) |
| `spiritFistBarrage` / `seismicCounter` / `earthAegis` | Skill successfully cast | `GameRuntime` dispatch via `HERO_CAST_VOICE.theo` |
| `golemAwakening` | Ult cast, delayed 0.48 s (`THEO_SFX.golemAwakening.voiceDelaySec`), light ult reverb | `AudioManager.playUltimate('theo')` |
| `hurt` / `lowHp` / `victory` / `death` | Same gates as Yuki/Ren/Zeko/Lumi | `GameRuntime.tick` hero-aware hooks |
| `idle` | Hero-select linger (12 s / 45 s repeat, 20 s gate) | `MainMenu` effect (Ren/Zeko/Lumi/Theo) |

## Theo SFX (layered spec)

Implemented in `THEO_SFX` (`audio.ts`) from the supplied layer sheet,
mapped by concept to the actual skills:

| Sound | Layers (start → peak → tail) | Total |
|---|---|---|
| Stone Fist (basic) | heavy palm thud + stone tick | ~0.15s |
| Spirit Fist Barrage | Pebble stone-chirp ticks + lowpass rock-drag whoosh → 4 flurry thuds → finisher sub slam + granite crack → tumbling-pebble rattle + settling dust | ~1.0s |
| Seismic Counter | sub-bass tectonic groan → granite slab-lock clacks (*clack-thoom*) → seismic hum + stone grinding → mineral resonance tail | ~1.4s |
| Earth-Spirit Aegis | tectonic groan → rising slab locks → warm hum-chord bloom → dome shimmer ticks + mineral tail | ~1.6s |
| Colossal Golem Awakening | subterranean rumble rise + Pebble echo-chirp + grinding crescendo → hush at ~0.45s → landslide detonation (sub + crack + lowpass thump) on the 0.5s quake frame → panning boulders → canyon rumble + gravel tail | ~2.6s |

Adaptation: the ult visual completes in ~1.07s (quake frame ≈0.5s), so
the sheet's 0.65s eruption is compressed to the quake frame; the voice
line lands at 0.48s. The 60–120 Hz weight is carried by the sub layers;
skill voice lines sit under the SFX per the shared mix.

## Playback & tuning specs

Shared voice spec (`YUKI_SFX.voice`): `volume` 0.7 (select/battle/idle),
`skillVolume` 0.38 (skills/ult, under the SFX), `hurtVolume` 0.34,
`lowHpVolume` 0.42, `victoryVolume` 0.6, `deathVolume` 0.55,
`cooldownMs` 1500, `hurtCooldownMs` 4500, `idleCooldownMs` 20000.
Skill/ult SFX loudness rides the global `SKILL_SFX_GAIN` (1.6×).
Settings → Audio → Voice Lines slider scales all Theo lines identically.

## File management

- **Location:** `shadow-breath/public/resources/voice/theo/<bucket>-<n>.mp3`
  via `assetUrl()`.
- **Naming:** `<bucket>-<variant#>.mp3` — buckets: `select`,
  `battle-start`, `idle`, `spirit-fist-barrage`, `seismic-counter`,
  `earth-spirit-aegis`, `colossal-golem-awakening`, `hurt`, `lowhp`,
  `victory`, `death`.
- **Replace a take:** regenerate same filename, bump `?v=theo1` token in
  `ASSET_CACHE_BUST`, rebuild. **Add files:** extend
  `HERO_VOICE_FILES.theo` in `audio.ts`.
