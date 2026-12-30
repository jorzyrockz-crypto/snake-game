# Yuki — Voice Lines (Speech) Documentation

Reference for all of Yuki's (Frostblade) spoken voice lines: exact text,
trigger, delivery style, file specs, and playback/tuning rules.

- **Hero:** Yuki — Frostblade (age 25).
- **Files:** 19 MP3s in `public/resources/voice/yuki/` (copied to
  `dist/resources/voice/yuki/` on build), ~224 KB total, precached by the
  service-worker manifest (`sw-manifest.json`).
- **Playback:** `AudioManager.playVoice(line, delaySec)` in
  `shadow-breath/src/audio.ts`. Random variant per play, global cooldown,
  respects mute + SFX enable, lazy-preloaded (first hero select or battle
  start fetches all lines; elements are cached afterwards).

## Core vocal profile

Yuki's voice should feel like a **disciplined, poised swordswoman** — cool,
crisp, and controlled. Even in her fierce combat lines, her power comes
from sharp precision and icy authority rather than wild screaming.

- **Pitch & tone:** Mid-to-slightly-low female register, smooth and clear.
  Avoid overly high, cutesy, or bubbly inflections.
- **Articulation:** Crisp, clean consonants — especially **T, K, S, and F**
  sounds — which naturally give her speech a "sharp, cold" edge.
- **Breath control:** Calm lines use a soft, steady exhale; fierce lines
  use a quick, tight diaphragmatic push (like a martial-arts *kiai*)
  without straining or screeching.
- **Archetype:** Stoic anime swordswoman / *kuudere* — composed on the
  surface, lethal when she draws her blade.

## Line catalog

Durations are full file lengths (generated files include head/tail silence).

| # | File | Trigger bucket | Spoken text (exact) | Delivery | Duration | Size |
|---|------|----------------|---------------------|----------|----------|------|
| 1 | `select-1.mp3` | Hero select | "Yuki... Frostblade." | Calm | 2.81 s | 11,373 B |
| 2 | `select-2.mp3` | Hero select | "The cold is with me." | Calm | 2.23 s | 9,069 B |
| 3 | `battle-start-1.mp3` | Battle start | "End this quickly." | Calm | 1.75 s | 7,149 B |
| 4 | `crescent-1.mp3` | Frost Crescent cast | "Frost Crescent! Tear through them!" | Fierce (controlled) | 3.07 s | 12,429 B |
| 5 | `crescent-2.mp3` | Frost Crescent cast | "Frozen slash! Frost Crescent!" | Fierce (controlled) | 3.96 s | 15,981 B |
| 6 | `spire-1.mp3` | Glacial Spire cast | "Glacial Spire! Rise from the ground!" | Fierce (controlled) | 4.08 s | 16,461 B |
| 7 | `spire-2.mp3` | Glacial Spire cast | "Rise! Glacial Spire!" | Fierce (controlled) | 3.60 s | 14,541 B |
| 8 | `tempest-1.mp3` | Blizzard Tempest cast | "Blizzard Tempest — bury them all!" | Fierce (controlled) | 3.79 s | 15,309 B |
| 9 | `tempest-2.mp3` | Blizzard Tempest cast | "Blizzard Tempest! Freeze everything!" | Fierce (controlled) | 3.79 s | 15,309 B |
| 10 | `nova-1.mp3` | Glacial Nova (Ult) cast | "Freeze to death... Glacial Nova!" | Fierce (controlled) + hall reverb | 3.84 s | 15,501 B |
| 11 | `hurt-1.mp3` | Player hurt | "Ugh!" | Pure interjection (sharp, clipped) | 1.25 s | 5,133 B |
| 12 | `hurt-2.mp3` | Player hurt | "Gah!" | Pure interjection (sharp, clipped) | 1.13 s | 4,653 B |
| 13 | `hurt-3.mp3` | Player hurt | "Hngh..." | Pure interjection (sharp, clipped) | 1.44 s | 5,901 B |
| 14 | `death-1.mp3` | Death (defeat by damage) | "The cold... takes me..." | Quiet, fading | 2.81 s | 11,373 B |
| 15 | `death-2.mp3` | Death (defeat by damage) | "My blade... rests here now." | Quiet, fading | 3.65 s | 14,733 B |
| 16 | `lowhp-1.mp3` | Low HP (≤30% crossing) | "I'm... still standing..." | Strained, quiet (composed) | 3.05 s | 12,333 B |
| 17 | `lowhp-2.mp3` | Low HP (≤30% crossing) | "This body... still moves..." | Strained, quiet (composed) | 4.15 s | 16,749 B |
| 18 | `victory-1.mp3` | Victory (run won) | "The cold... prevails." | Calm, satisfied | 3.12 s | 12,621 B |
| 19 | `victory-2.mp3` | Victory (run won) | "Done. Sheathe the blade." | Calm, clipped | 1.75 s | 7,149 B |

> **Voice pass (user-selected Asian voice):** all 10 lines were re-recorded
> with a user-selected Asian (Indian English) voice after the user rejected
> the earlier British-sounding takes. This pass also delivered the pending
> `spire-1.mp3` replacement — "Glacial Spire! Rise from the ground!" (the
> alternate phrasing avoids a content-moderation flag on "impale").

## Line-by-line delivery guide

### Calm identity lines (1–3)

Keep volume moderate, pacing unhurried, pitch steady with a slight downward
inflection at the end of each line.

1. **"Yuki... Frostblade."** — Confident, grounded introduction. Slight
   pause between *Yuki* and *Frostblade*, letting *Frostblade* land firmly
   and cleanly.
2. **"The cold is with me."** — Quiet, almost meditative, like she's
   feeling the chill in the air. Softly emphasize *cold*; let *with me*
   trail off gently on a calm exhale.
3. **"End this quickly."** — Cool and dismissive, zero hesitation. Crisp
   *End* and *quickly*, flat focused intensity, right as she grips her
   katana.

### Fierce skill lines (4–9)

Project from the chest with sharp attack on the first word. Keep pacing
snappy so lines sync with fast 2D combat animations. Power = precision,
never screaming.

4. **"Frost Crescent! Tear through them!"** — Call out *Frost Crescent*
   with sharp, cutting upward energy, split-second beat, then drive *tear
   through them!* forward like a horizontal sword slash.
5. **"Frozen slash! Frost Crescent!"** — Fast two-beat combo: *Frozen
   slash!* quick and punchy (wind-up), immediately followed by a louder,
   ringing *Frost Crescent!* on the release.
6. **"Glacial Spire — rise and impale them!"** — Commanding and heavy:
   steady, authoritative *Glacial Spire*, pitch lifting slightly on
   *rise*, snapping down hard on *impale them!*
7. **"Rise! Glacial Spire!"** — Explosive opener: *Rise!* like a sharp,
   short, decisive command, then *Glacial Spire!* with a resonant, icy ring.
8. **"Blizzard Tempest — bury them all!"** — Wide, sweeping intensity:
   surging, breathless momentum on *Blizzard Tempest*, tone dropping
   slightly darker and heavier on *bury them all!*
9. **"Blizzard Tempest! Freeze everything!"** — Urgent and overwhelming:
   pressure builds on *Blizzard Tempest!*, then *Freeze everything!* hits
   with hard, cold emphasis on *Freeze*.

### Ultimate line (10)

10. **"Freeze to death... Glacial Nova!"** — Peak vocal moment: hold back
    slightly on the first half so the skill name explodes at full power.
    *Freeze to death...* with chilling, ruthless clarity (intense, not
    rushed — almost a cold glare), tiny half-beat breath, then *Glacial
    Nova!* at maximum projection, holding the "No-" syllable a fraction
    longer so it rings over the impact SFX.

### Hurt lines (11–13) & death lines (14–15)

Hurt barks are short, sharp reactions — pained but composed: pure
interjections with no words at all (cut back per feedback), just the
clipped exhalation, never a scream or a yelp.
Death lines are the inverse of the fierce skill lines: quiet, breathy, and
fading, each ending with a slight downward fall as if the words cost effort.

11. **"Ugh!"** — a short voiced grunt of pain/annoyance, clipped short.
    (Replaced a "Tch..." take that came out as just a click sound.)
12. **"Gah!"** — a sharp pained grunt on the hit (hard *g* attack, tight
    push, no screech), over instantly. (Replaced an "Ah!" take that read
    as pleasure rather than pain.)
13. **"Hngh..."** — a suppressed grunt through clenched effort, trailing
    off.
14. **"The cold... takes me..."** — slow, breath thinning across the ellipses;
    the final word trails off downward.
15. **"My blade... rests here now."** — composed acceptance, very quiet, the
    last syllable released rather than pushed.
16. **Low-HP lines (16–17)** — "I'm... still standing..." / "This body...
    still moves...": breathy and strained but still controlled, pauses
    between the words selling the effort without breaking composure.
17. **Victory lines (18–19)** — "The cold... prevails." / "Done. Sheathe the
    blade.": calm satisfaction with steady pitch and a slight downward
    ending; composed relief, never celebratory shouting. The second line's
    final consonants land crisp and final.

## Recording & mix notes

- **Presence:** lines 1–3 carry a slightly closer, intimate calm presence;
  lines 4–10 are stepped back and projected so the fierce delivery reads
  powerful without clipping. Hurt lines (11–13) sit close and clipped;
  low-HP lines (16–17) sit close and strained; victory lines (18–19) return to calm/close; death lines (14–15) are
  intimate, almost whispered.
- **Dry mix:** lines 1–9 and 11–19 are kept dry and crisp so they cut
  through battle SFX.
- **Nova reverb:** line 10 only gets a very light, bright hall reverb
  (default wet 0.12, decay 1.4 s) applied in the playback chain
  (`AudioManager.playVoice` routes `glacialNova` through a generated
  convolver impulse; knobs are `YUKI_SFX.nova.reverbWet` /
  `reverbDecaySec`). Cinematic on the ultimate without muddying the mix.

## Trigger map (where each line fires in code)

| Bucket | Fires when | Code hook |
|--------|-----------|-----------|
| `select` | Yuki picked in hero selection (dock click or ←/→ cycling) | `MainMenu.handleSelectHunter` → `audio.playVoice('select')` |
| `battleStart` | Stage intro completes, battle begins | `StageLoadingScreen.enter()` (also calls `preloadYukiVoice()`) |
| `frostCrescent` | Frost Crescent successfully cast | `GameRuntime` skill dispatch via `YUKI_CAST_VOICE` |
| `glacialSpire` | Glacial Spire successfully cast | `GameRuntime` skill dispatch via `YUKI_CAST_VOICE` |
| `blizzardTempest` | Blizzard Tempest successfully cast | `GameRuntime` skill dispatch via `YUKI_CAST_VOICE` |
| `glacialNova` | Glacial Nova ultimate cast, delayed 0.45 s so the line lands on the boom | `AudioManager.playUltimate('yuki')` → `playVoice('glacialNova', YUKI_SFX.nova.voiceDelaySec)` |
| `hurt` | Yuki takes damage (HP drops within a tick) | `GameRuntime.tick` HP-drop check → `audio.playVoice('hurt')` |
| `lowHp` | Yuki's HP crosses to ≤30% (once per episode; re-arms at ≥40%) | `GameRuntime.tick` HP-fraction check → `audio.playVoice('lowHp')` |
| `death` | Run ends in defeat **by damage** (`hp <= 0`), delayed 0.4 s so the killing blow lands first | `GameRuntime.tick` result-sent hook → `audio.playVoice('death', 0.4)` |
| `victory` | Run ends in victory, delayed 0.5 s so the line lands as results arrive | `GameRuntime.tick` result-sent hook → `audio.playVoice('victory', 0.5)` |

Notes:

- Skill lines only play on a **successful** cast (cooldown-blocked presses
  stay silent), matching the existing SFX trigger gating.
- **Basic attacks are never voiced** by design (too frequent).
- Casting during the global voice cooldown, or while muted / SFX disabled,
  skips the line silently.
- The menu skill-preview (dossier cast preview) plays SFX only, no voice.
- Hurt barks are **heavily gated**: a dedicated 4.5 s cooldown on top of the
  global 1.5 s voice cooldown, and never on the killing blow (the death line
  owns that moment).
- The death line **bypasses** the cooldown gates so a killing blow right
  after a skill cast can't swallow it. It only fires on defeat by damage —
  lantern-escort failures (Yuki still standing) and training respawns stay
  silent.
- The low-HP line also bypasses the global cooldown (rare, one-shot per
  crossing) and takes priority over the hurt bark on the crossing tick.
- The victory line likewise bypasses the global cooldown (once per won run)
  so a final skill cast can't swallow it.

## Playback & tuning specs

All voice behavior is tuned in the `YUKI_SFX` block in
`shadow-breath/src/audio.ts`:

| Parameter | Current value | Meaning |
|-----------|--------------|---------|
| `voice.volume` | 0.7 | HTMLAudio volume for select / battle-start lines (0–1) |
| `voice.skillVolume` | 0.38 | HTMLAudio volume for skill-cast + Nova lines — deliberately under the skill SFX |
| `voice.cooldownMs` | 1500 | Minimum gap between any two voice lines (anti-spam) |
| `voice.hurtVolume` | 0.34 | HTMLAudio volume for hurt barks — reactive, under the hit SFX |
| `voice.deathVolume` | 0.55 | HTMLAudio volume for the death line — present but fading |
| `voice.lowHpVolume` | 0.42 | HTMLAudio volume for the low-HP line (≤30% HP crossing) |
| `voice.victoryVolume` | 0.6 | HTMLAudio volume for the victory line (results moment) |
| `voice.hurtCooldownMs` | 4500 | Dedicated hurt-bark cooldown (on top of the global cooldown) |
| Settings → Audio → Voice Lines slider (`voiceVolume` in the save) | 100% default | Player-facing multiplier: final line volume = spec volume × master × this slider. 0% silences voice lines (skill SFX keep playing). Lives in `AudioSettings`, persisted in the save, sanitized on load |
| `nova.voiceDelaySec` | 0.45 s | Delay before the Nova line so it lands on the boom |
| `nova.reverbWet` | 0.12 | Wet level of the Nova line's hall reverb (0 = dry) |
| `nova.reverbDecaySec` | 1.4 s | Hall impulse decay length for the Nova reverb |

The in-game slider is the player's control; the spec values above are the
*relative* mix (skill lines deliberately quieter than select/battle lines).
Effective playback volume = spec volume × `effectiveVoiceMultiplier`
(master × voice slider; gated off entirely by mute or the SFX switch).
Dragging the slider previews a select line at the new volume.

Related skill-SFX tuning lives in the same `YUKI_SFX` block (volumes roughly
doubled from the first pass after device testing showed them inaudible under
voice/music on phone speakers).

## File management

- **Location:** `shadow-breath/public/resources/voice/yuki/<bucket>-<n>.mp3`
  (served at `resources/voice/yuki/<bucket>-<n>.mp3` via `assetUrl()`).
- **Naming:** `<bucket>-<variant#>.mp3` — buckets are `select`,
  `battle-start`, `crescent`, `spire`, `tempest`, `nova`, `hurt`, `death`,
  `lowhp`, `victory`.
- **Replace a take:** regenerate with the same filename, bump the `?v=`
  token for `voice/yuki/*` in `ASSET_CACHE_BUST` (`assets.ts`) so cached
  copies (browser HTTP cache, the session's cached `<audio>` elements)
  can't keep serving the old voice, then rebuild.
- **Add a variant:** drop the new file in the folder and add its name to
  the matching array in `YUKI_VOICE_FILES` (`src/audio.ts`); the file
  joins the precache manifest on the next build.
- **Other heroes (future):** same pattern per hero — folder
  `voice/<hero>/`, a `<HERO>_VOICE_FILES` map, a cast-line map like
  `YUKI_CAST_VOICE`, and voice triggers at the same code hooks.

## Not voiced yet (backlog)

- Basic attack slash lines — intentionally silent.
- Shadow Art full — crystal chime only (no voice), by design.
