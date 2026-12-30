# Yuki — Voice Lines (Speech) Documentation

Reference for all of Yuki's (Frostblade) spoken voice lines: exact text,
trigger, delivery style, file specs, and playback/tuning rules.

- **Hero:** Yuki — Frostblade (age 25).
- **Files:** 10 MP3s in `public/resources/voice/yuki/` (copied to
  `dist/resources/voice/yuki/` on build), ~247 KB total, precached by the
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
| 1 | `select-1.mp3` | Hero select | "Yuki... Frostblade." | Calm | 2.80 s | 22,378 B |
| 2 | `select-2.mp3` | Hero select | "The cold is with me." | Calm | 2.19 s | 17,572 B |
| 3 | `battle-start-1.mp3` | Battle start | "End this quickly." | Calm | 1.67 s | 13,392 B |
| 4 | `crescent-1.mp3` | Frost Crescent cast | "Frost Crescent! Tear through them!" | Fierce (controlled) | 3.00 s | 24,050 B |
| 5 | `crescent-2.mp3` | Frost Crescent cast | "Frozen slash! Frost Crescent!" | Fierce (controlled) | 3.89 s | 31,155 B |
| 6 | `spire-1.mp3` | Glacial Spire cast | "Glacial Spire — rise and impale them!" | Fierce (controlled) | 3.08 s | 24,677 B |
| 7 | `spire-2.mp3` | Glacial Spire cast | "Rise! Glacial Spire!" | Fierce (controlled) | 3.00 s | 24,050 B |
| 8 | `tempest-1.mp3` | Blizzard Tempest cast | "Blizzard Tempest — bury them all!" | Fierce (controlled) | 2.48 s | 19,871 B |
| 9 | `tempest-2.mp3` | Blizzard Tempest cast | "Blizzard Tempest! Freeze everything!" | Fierce (controlled) | 4.91 s | 39,306 B |
| 10 | `nova-1.mp3` | Glacial Nova (Ult) cast | "Freeze to death... Glacial Nova!" | Fierce (controlled) + hall reverb | 3.76 s | 30,111 B |

> **Pending re-record:** `spire-1.mp3` still holds the previous take
> ("…rise and impale them!"). Its replacement —
> "Glacial Spire! Rise from the ground!" — is queued for the next
> generation pass (per-turn cap was reached; the alternate phrasing also
> avoids a content-moderation flag on the word "impale").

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

## Recording & mix notes

- **Presence:** lines 1–3 carry a slightly closer, intimate calm presence;
  lines 4–10 are stepped back and projected so the fierce delivery reads
  powerful without clipping.
- **Dry mix:** lines 1–9 are kept dry and crisp so they cut through battle
  SFX.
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

Notes:

- Skill lines only play on a **successful** cast (cooldown-blocked presses
  stay silent), matching the existing SFX trigger gating.
- **Basic attacks are never voiced** by design (too frequent).
- Casting during the global voice cooldown, or while muted / SFX disabled,
  skips the line silently.
- The menu skill-preview (dossier cast preview) plays SFX only, no voice.

## Playback & tuning specs

All voice behavior is tuned in the `YUKI_SFX` block in
`shadow-breath/src/audio.ts`:

| Parameter | Current value | Meaning |
|-----------|--------------|---------|
| `voice.volume` | 0.7 | HTMLAudio volume for select / battle-start lines (0–1) |
| `voice.skillVolume` | 0.38 | HTMLAudio volume for skill-cast + Nova lines — deliberately under the skill SFX |
| `voice.cooldownMs` | 1500 | Minimum gap between any two voice lines (anti-spam) |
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
  `battle-start`, `crescent`, `spire`, `tempest`, `nova`.
- **Replace a take:** regenerate with the same filename and rebuild —
  no code change needed.
- **Add a variant:** drop the new file in the folder and add its name to
  the matching array in `YUKI_VOICE_FILES` (`src/audio.ts`); the file
  joins the precache manifest on the next build.
- **Other heroes (future):** same pattern per hero — folder
  `voice/<hero>/`, a `<HERO>_VOICE_FILES` map, a cast-line map like
  `YUKI_CAST_VOICE`, and voice triggers at the same code hooks.

## Not voiced yet (backlog)

- Basic attack slash lines — intentionally silent.
- Hurt reactions — planned as rare, heavily cooldown-gated barks.
- Victory / defeat lines on the results screen — planned.
- Shadow Art full — crystal chime only (no voice), by design.
- `spire-1.mp3` re-record ("Rise from the ground!") — pending, see catalog note.
