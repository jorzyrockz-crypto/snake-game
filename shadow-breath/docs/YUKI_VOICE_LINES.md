# Yuki — Voice Lines (Speech) Documentation

Reference for all of Yuki's (Frostblade) spoken voice lines: exact text,
trigger, delivery style, file specs, and playback/tuning rules.

- **Hero:** Yuki — Frostblade (age 25). Voice direction: calm, cold,
  composed identity delivery for select/battle-start; **fierce** delivery
  for skill casts and the ultimate.
- **Files:** 10 MP3s in `public/resources/voice/yuki/` (copied to
  `dist/resources/voice/yuki/` on build), ~209 KB total, precached by the
  service-worker manifest (`sw-manifest.json`).
- **Playback:** `AudioManager.playVoice(line, delaySec)` in
  `shadow-breath/src/audio.ts`. Random variant per play, global cooldown,
  respects mute + SFX enable, lazy-preloaded (first hero select or battle
  start fetches all lines; elements are cached afterwards).

## Line catalog

Durations are full file lengths (generated files include head/tail silence).

| # | File | Trigger bucket | Spoken text (exact) | Delivery | Duration | Size |
|---|------|----------------|---------------------|----------|----------|------|
| 1 | `select-1.mp3` | Hero select | "Yuki Frostblade." | Calm | 1.67 s | 13,392 B |
| 2 | `select-2.mp3` | Hero select | "The cold is with me." | Calm | 1.62 s | 12,974 B |
| 3 | `battle-start-1.mp3` | Battle start | "End this quickly." | Calm | 1.78 s | 14,228 B |
| 4 | `crescent-1.mp3` | Frost Crescent cast | "Frost Crescent — tear through them!" | Fierce | 2.61 s | 20,915 B |
| 5 | `crescent-2.mp3` | Frost Crescent cast | "Frozen slash! Frost Crescent!" | Fierce | 3.81 s | 30,529 B |
| 6 | `spire-1.mp3` | Glacial Spire cast | "Glacial Spire — rise and impale them!" | Fierce | 3.08 s | 24,677 B |
| 7 | `spire-2.mp3` | Glacial Spire cast | "Rise! Glacial Spire!" | Fierce | 2.56 s | 20,498 B |
| 8 | `tempest-1.mp3` | Blizzard Tempest cast | "Blizzard Tempest — bury them all!" | Fierce | 2.48 s | 19,871 B |
| 9 | `tempest-2.mp3` | Blizzard Tempest cast | "Blizzard Tempest! Freeze everything!" | Fierce | 2.93 s | 23,423 B |
| 10 | `nova-1.mp3` | Glacial Nova (Ult) cast | "Freeze to death! Glacial Nova!" | Fierce | 3.60 s | 28,857 B |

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

All voice behavior is tuned in the `YUKI_SFX.voice` block in
`shadow-breath/src/audio.ts`:

| Parameter | Current value | Meaning |
|-----------|--------------|---------|
| `voice.volume` | 0.7 | HTMLAudio volume for select / battle-start lines (0–1) |
| `voice.skillVolume` | 0.38 | HTMLAudio volume for skill-cast + Nova lines — deliberately under the skill SFX |
| `voice.cooldownMs` | 1500 | Minimum gap between any two voice lines (anti-spam) |
| `nova.voiceDelaySec` | 0.45 s | Delay before the Nova line so it lands on the boom |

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
