# Audio — SFX recipes & voice lines

Canonical audio reference. Runtime source: `src/audio.ts` (the `AudioManager`
engine — there is no `game/audio.ts`). Tuning constants at the top of that
file are the spec: numbers there are what ships, mirrored here by pointer,
not by copy.

## Engine (`AudioManager`)

- Web Audio synthesis for SFX (noise/tone recipes), plus HTMLAudio playback
  for recorded voice lines and file-based SFX (`BASIC_SFX_FILES`).
- Settings (`AudioSettings`, `DEFAULT_AUDIO_SETTINGS`, mute/volume in
  `AudioSettingsPanel.tsx`) persist in the save. Skill SFX pass through a
  shared gain stage (`SKILL_SFX_GAIN`); voice lines have their own volumes
  and cooldown gates (skill lines, hurt barks, idle barks, low-HP warnings).
- The runtime (`src/game/runtime.ts`) watches simulation state sequences and
  triggers cues: wave-advance chime, boss entrance/defeat stings, hero
  ultimates, and Yuki's Frostbite freeze-snap/shatter hits.
- Boot patcher check: the title loading panel verifies every shipped audio
  file (music/SFX/voice from the build-generated `sw-manifest.json`, via
  `src/game/audioBootCheck.ts`) into the service-worker cache alongside the
  art boot files — same rows, progress, failure reporting, and retry. If the
  manifest is unreadable it falls back to the runtime registries pruned to
  shipped takes. Home lifts only after the audio check settles (or the 15s
  boot safety ceiling forces the lift).

## SFX tuning specs (in `audio.ts`)

One exported spec object per hero/system — edit values there, not in callers:

| Spec | Covers |
|---|---|
| `YUKI_SFX` | slash combo (pitch-climbing), Frost Crescent, Glacial Spire, Blizzard Tempest storm bed, Glacial Nova (swell/sub/thump/cracks), freeze snap, shatter, voice volumes/cooldowns |
| `REN_SFX` | flame basics/skills/ult layers |
| `ZEKO_SFX` | volt dash, stormbell, barrage, Tempest Fang |
| `LUMI_SFX` | spirit bloom, lattice, ward, Soul Weaver rain/burst |
| `THEO_SFX` | fist barrage, seismic counter, aegis, golem |
| `ASTA_SFX` | blink, crescent sweep, mirrors/decoys, Phantom Eclipse |
| `HANA_SFX` | blossom snare, starfall ribbon, dreamstep, petal eclipse |
| `JORUX_SFX` | dragon sphere/rush/barrage, Sky Dragon Descent (`renUlt`-style reverb on ult lines) |
| `EVENT_STING_SFX` | FIGHT / VICTORY / DEFEAT stings |
| `DASH_SFX`, `JUMP_STOMP_SFX` | movement |
| `BOSS_ROAR_SFX` | boss entrances |
| `ARROW_SHOT_SFX`, `ARROW_RAIN_SFX` | Lumi arrows |
| `BASIC_COMBO_SFX` | per-hero 3-hit light combo + heavy finisher recipes (pitch steps per combo tier) |

File-based one-shots resolve through `BASIC_SFX_FILES` (per hero/tier MP3s
under `public/resources/sfx/` where shipped) with synth fallback.

## Voice lines

Recorded lines are MP3s in `public/resources/voice/{hero}/*.mp3` (plus
`announcer/` for FIGHT/VICTORY/DEFEAT callouts), registered in
`HERO_VOICE_FILES` by line id (select, battle-start, per-skill casts, hurt,
low-HP, death, victory). Playback goes through `playVoice` with per-hero
volume/cooldown tuning in each `*_SFX.voice` block.

Per-hero scripts (the words behind the takes) live in:

- `docs/YUKI_VOICE_LINES.md`, `docs/REN_VOICE_LINES.md`,
  `docs/ZEKO_VOICE_LINES.md`, `docs/LUMI_VOICE_LINES.md`,
  `docs/THEO_VOICE_LINES.md`, `docs/ASTA_VOICE_LINES.md`,
  `docs/HANA_VOICE_LINES.md`

(Jorux's takes ship in `voice/jorux/` but don't have a script doc yet — add
one next to the others when his lines are next revised.)

Re-recorded takes keep the same filenames, so bump their `ASSET_CACHE_BUST`
tokens in `assets.ts` or browsers/elements keep serving the old audio
(see ART_ASSETS.md).
