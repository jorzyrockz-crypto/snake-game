# Basic Attack SFX — Generation Prompts & File Slots

Text-to-SFX prompts for the continuous basic combo sounds (all 7 heroes:
Hit 1 → Hit 2 → Hit 3 + Heavy). The game code references these exact
paths (`BASIC_SFX_FILES` in `src/audio.ts`); until a file exists, that
tier falls back to the synthesized `BASIC_COMBO_SFX` recipe, so each
generated file can replace its synth tier independently.

## Generation settings

- **Duration:** shortest available setting (**0.5s – 1.0s**).
- **Trim:** cut the silence cleanly at the head/tail in Audacity (or your
  editor of choice) so hits stay tight in rapid combos.
- **Export:** MP3, named exactly as listed, dropped into
  `public/resources/sfx/basic/<hero>/` (e.g.
  `public/resources/sfx/basic/yuki/hit-1.mp3`). Rebuild after adding —
  the service-worker precache picks the folder up automatically.
- **Re-takes:** bump the `sfx/basic/*` cache token in
  `ASSET_CACHE_BUST` (`src/game/assets.ts`) when replacing a file, or
  returning players may hear the old cached take.

## Yuki (Ice Katana) — `sfx/basic/yuki/`

- `hit-1.mp3` — `Short anime game SFX, crisp metallic katana sword slash with a light frosty air slice, clean and sharp, dry studio sound, no music`
- `hit-2.mp3` — `Short anime game SFX, fast reverse katana sword slash slightly higher pitch with a delicate ice crystal chime, crisp and airy, no music`
- `hit-3.mp3` — `Short anime game SFX, wide sweeping ice katana slash ending in a sharp shattering frost-glass tink, clean anime combat sound, no music`
- `heavy.mp3` — `Anime game SFX, resonant katana blade draw into a heavy biting icy shock-slice with a brief cold blizzard mist tail, crisp and punchy, no music`

## Ren (Flame Blade) — `sfx/basic/ren/`

- `hit-1.mp3` — `Short anime game SFX, punchy steel sword whoosh with a quick match-ignition flame fwoosh, warm and snappy, no music`
- `hit-2.mp3` — `Short anime game SFX, heavy horizontal flame sword sweep with dry crackling embers, energetic combat sound, no music`
- `hit-3.mp3` — `Short anime game SFX, fierce roaring fire-blade slash bursting with bright fiery sparks, punchy anime combat SFX, no music`
- `heavy.mp3` — `Anime game SFX, deep bass-driven heavy sword cleave with an explosive furnace fire flare and brief sizzling ash tail, no music`

## Zeko (Lightning Strikes) — `sfx/basic/zeko/`

- `hit-1.mp3` — `Ultra-short anime game SFX, razor-fast electric zip with a tiny crisp static snap, high-speed combat sound, no music`
- `hit-2.mp3` — `Ultra-short anime game SFX, rapid double-tap electric arc-spark with a bright plasma whoosh, snappy and electric, no music`
- `hit-3.mp3` — `Short anime game SFX, whip-sharp lightning crack slash followed by a brief crisp ozone sizzle, high-energy anime SFX, no music`
- `heavy.mp3` — `Anime game SFX, quick electrical coil charge into a sharp thunder-snap impact with scattering static crackles, punchy, no music`

## Lumi (Celestial Spirit Bow) — `sfx/basic/lumi/`

- `hit-1.mp3` — `Short anime game SFX, soft harp-like bowstring twang releasing an airy light-arrow zip, bright and melodic, no music`
- `hit-2.mp3` — `Short anime game SFX, crisp chime-plucked bow release with a shimmering celestial sparkle trail, weightless and clean, no music`
- `hit-3.mp3` — `Short anime game SFX, twin-harmonic spirit bow release ending in a clear ringing star-bell impact, ethereal anime SFX, no music`
- `heavy.mp3` — `Anime game SFX, brief radiant bow draw hum releasing a soaring light-beam arrow with a bright cathedral chime burst, no music`

## Theo & Pebble (Earth Gauntlets / Hammer) — `sfx/basic/theo/`

- `hit-1.mp3` — `Short anime game SFX, heavy stone-swing whoosh landing in a solid granite thud, deep punchy impact, no music`
- `hit-2.mp3` — `Short anime game SFX, heavy crunching rock impact with tumbling gravel rattle, grounded and weighty combat sound, no music`
- `hit-3.mp3` — `Short anime game SFX, crushing boulder slam with a sharp mineral crack and a tiny cute stone-chirp accent, punchy bass, no music`
- `heavy.mp3` — `Anime game SFX, massive ground-shaking tectonic slam with bursting rock shards and a brief low seismic rumble, heavy impact, no music`

## Vexa & Grim (Shadow Magic / Hexes) — `sfx/basic/vexa/`

- `hit-1.mp3` — `Short anime game SFX, silky dark-cloth whoosh with an eerie whispered shadow snap, sharp and mysterious, no music`
- `hit-2.mp3` — `Short anime game SFX, whipping shadow-tendril lash layered with a hollow spectral chime, sleek dark magic SFX, no music`
- `hit-3.mp3` — `Short anime game SFX, sharp dark-magic hex pop with a brief mischievous ghostly chitter and faint reverse-reverb tail, no music`
- `heavy.mp3` — `Anime game SFX, quick vacuum-like void pull into a dark metallic bell-clang impact with a dissolving smoky hiss, no music`

## Hana (Crescent-Moon Lotus Staff) — `sfx/basic/hana/`

- `hit-1.mp3` — `Short anime game SFX, soft wooden magic staff flick with a delicate bead-tassel clink and an airy pink-petal zing, light and graceful, no music`
- `hit-2.mp3` — `Short anime game SFX, silky sleeve whoosh with a bright golden lunar-bell chime and fluttering blossom petals, melodic anime SFX, no music`
- `hit-3.mp3` — `Short anime game SFX, sweeping magic staff arc bursting into a bright blossoming sakura shimmer-pop, crisp and magical, no music`
- `heavy.mp3` — `Anime game SFX, resonant golden crescent-bell ring into a wide swirling sakura petal wave with a crisp crystalline ting chime, no music`

## Playback behavior (already wired)

- `playBasic` tries the generated file first, synthesized
  `BASIC_COMBO_SFX` tier as fallback (missing/errored files fall back
  automatically per tier).
- Micro-pitch via `playbackRate` ±5.5% (the sheet's randomization);
  3-element round-robin pool per tier caps polyphony at 3 voices.
- File gain 0.65 × SFX slider scale — basics stay under skills
  (`SKILL_SFX_GAIN` 4.0 on synth skills) per the mix hierarchy.
  Tune `BASIC_FILE_VOLUME` in `audio.ts` after listening.
- Preloaded at battle enter (`preloadBasicSfx` in
  `StageLoadingScreen`) so first hits don't lag.
