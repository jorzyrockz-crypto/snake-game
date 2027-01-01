# Custom Sound Files — Filename Guide

Drop your own sound files into `shadow-breath/public/resources/` using the
**exact filenames below** and the game will use them automatically.

**How it works:** the app always tries the file first. If the file is missing,
broken, or removed, the built-in synthesized sound plays instead — so you can
add, replace, or delete files freely, per sound, at any time. No code changes
needed for any filename in this guide.

```
public/resources/
├── SOUNDS-README.md          ← this file
├── sfx/
│   ├── ui/                   ← UI click sounds (create folder if missing)
│   └── basic/<hero>/         ← basic-attack sounds (create per-hero folders)
├── voice/
│   ├── <hero>/               ← hero voice lines
│   └── announcer/            ← fight / victory / defeat announcer
└── music/                    ← BGM tracks (see music/README.md)
```

> Uploading via GitHub web UI? Typing a path like `sfx/ui/click.mp3` as the
> filename creates the folders for you.

---

## 1. UI click sounds — `sfx/ui/`

| Filename | Used for |
| --- | --- |
| `click.mp3` | Every normal click: buttons, toggles, chips, canvas taps, settings previews |
| `click-danger.mp3` | Destructive confirms (delete data, reset save, …) — optional |

- **Length:** very short, **0.05–0.3 s**; trim **all silence from the start** (silence feels like lag).
- **Loudness:** peak-normalize. It plays at your UI/SFX volume settings, with a tiny pitch wobble per tap so rapid clicking never sounds robotic.
- No file → the built-in cinematic synth click plays (sub thump + metallic tick). The big CTA buttons keep their synth unsheathe sound.

## 2. Basic attack sounds — `sfx/basic/<hero>/`

One folder per hero, same four filenames in each:

| Filename | Sound |
| --- | --- |
| `hit-1.mp3` | Basic combo hit 1 |
| `hit-2.mp3` | Basic combo hit 2 |
| `hit-3.mp3` | Basic combo hit 3 |
| `heavy.mp3` | Heavy finisher |

Hero folders: `yuki/`, `ren/`, `zeko/`, `lumi/`, `theo/`, `vexa/`, `hana/`

- **Length:** short one-shots, under ~0.5 s, no leading silence.
- Played at **65% volume** with ±5% pitch wobble and a 3-voice pool (fast tapping works). Err on the loud side when normalizing.
- Partial sets are fine: e.g. only `heavy.mp3` for Lumi — the other tiers keep their synth sounds.

## 3. Hero voice lines — `voice/<hero>/`

**Replace a file with the same name = instant swap.** The game picks randomly
among the `-1`, `-2`, … variants of each line.

Common lines (every hero):

| Line | Filenames |
| --- | --- |
| Select | `select-1.mp3`, `select-2.mp3` |
| Battle start | `battle-start-1.mp3` |
| Hurt | `hurt-1.mp3`, `hurt-2.mp3`, `hurt-3.mp3` |
| Low HP | `lowhp-1.mp3`, `lowhp-2.mp3` |
| Victory | `victory-1.mp3`, `victory-2.mp3` |
| Death | `death-1.mp3`, `death-2.mp3` |
| Idle | `idle-1.mp3`, `idle-2.mp3` (all heroes except Yuki ship these today) |

Skill + ultimate lines per hero (skill order: Skill 1 / Skill 2 / Skill 3 / Ultimate):

| Hero | Skill 1 | Skill 2 | Skill 3 | Ultimate |
| --- | --- | --- | --- | --- |
| `yuki` | `crescent-1/2.mp3` | `spire-1/2.mp3` | `tempest-1/2.mp3` | `nova-1.mp3` |
| `ren` | `blazing-lunge-1/2.mp3` | `flame-wheel-1/2.mp3` | `dragons-breath-1/2.mp3` | `solar-inferno-1.mp3` |
| `zeko` | `volt-dash-1/2.mp3` | `stormbell-spin-1/2.mp3` | `crackling-barrage-1/2.mp3` | `tempest-fang-overdrive-1.mp3` |
| `lumi` | `faerie-ward-1/2.mp3` | `spirit-lattice-1/2.mp3` | `spirit-bloom-barrage-1/2.mp3` | `celestial-soul-weaver-1.mp3` |
| `theo` | `spirit-fist-barrage-1/2.mp3` | `seismic-counter-1/2.mp3` | `earth-spirit-aegis-1/2.mp3` | `colossal-golem-awakening-1.mp3` |
| `vexa` | `shadow-blink-1/2.mp3` | `crescent-sweep-1/2.mp3` | `hall-of-mirrors-1/2.mp3` | `phantom-eclipse-1.mp3` |
| `hana` | `blossom-snare-1/2.mp3` | `starfall-ribbon-1/2.mp3` | `dreamstep-bloom-1/2.mp3` | `thousand-petal-eclipse-1.mp3` |
| `jorux` | `dragon-core-blast-1.mp3` | `coiling-dragon-rush-1.mp3` | `tri-dragon-roar-1.mp3` | `inferno-dragon-descent-1.mp3` |
| `asta` | `herb-tonic-toss-1/2.mp3` | `vine-ward-1/2.mp3` | `clover-breeze-1/2.mp3` | `sanctuary-bloom-1.mp3` |
| `gwyn` | `sovereigns-authority-1/2.mp3` | `shadow-exchange-1/2.mp3` | `pale-domain-1/2.mp3` | `command-arise-1.mp3` |

Jorux additionally ships `atk-1.mp3` / `atk-2.mp3` / `atk-3.mp3` (basic-combo
kiai on hits 1 / 2 / 3, the finisher sharing hit 3) and `knockback-1.mp3`
(played when a hit physically knocks him back). His common lines currently
ship single takes (`select-1`, `hurt-1`, `lowhp-1`, `victory-1`, `death-1`);
recorded `-2` variants go live by listing them in `HERO_VOICE_FILES.jorux`
in `src/audio.ts`.

`asta` additionally ships basic-combo kiai (`atk-1/2/3.mp3`), dash lines
(`dash-1/2.mp3`), and Clover Mote passive lines (`clover-spawn-1.mp3`,
`clover-pickup-1.mp3`), all registered in `HERO_VOICE_FILES.asta`. `gwyn` ships the common lines plus basics (`atk-1/2/3.mp3`), dash (`dash-1/2.mp3`), and Soul Extraction lines (`awaken-1/2.mp3`, `soldier-expire-1.mp3`, PvP `shadow-claim-1.mp3`). Gwyn's SFX are synthesized recipes in `audio.ts` (`GWYN_SFX` + `BASIC_COMBO_SFX.gwyn`): reap basics, S1/S2/S3, Command: Arise, crescent projectile launch, remnant drop, extraction, clone slash 1/2, clone shatter/dissolve.

Tips: trim dead air at both ends (lines should start instantly), keep loudness
consistent across a hero's set, mono is fine.

## 4. Announcer — `voice/announcer/`

| Filename | Moment |
| --- | --- |
| `fight-1.mp3`, `fight-2.mp3` | Battle start callout |
| `victory-1.mp3`, `victory-2.mp3` | Run won |
| `defeat-1.mp3`, `defeat-2.mp3` | Run lost |

## 5. Music (BGM) — `music/`

See **`music/README.md`** in that folder for full specs. Files:

| Filename | Scene |
| --- | --- |
| `menu.m4a` / `menu.mp3` | Title screen & hero select |
| `story.m4a` / `story.mp3` | Story campaign |
| `survival.m4a` / `survival.mp3` | Endless survival |
| `boss.m4a` / `boss.mp3` | Boss phase 1 |
| `bossPhase2.m4a` / `bossPhase2.mp3` | Boss phase 2 (enraged) |

The engine checks `.m4a` first — keep only one format per scene. Missing
track → built-in synthesized soundtrack fallback.

---

## Global rules

- **Filenames are case-sensitive and must match exactly** (`bossPhase2` has a capital P; everything else is lowercase).
- **MP3 is the safe format everywhere** (music also accepts `.m4a`). 128 kbps+ is plenty for short sounds.
- **Trim silence from the start** of every one-shot — clicks, hits, and voice lines all fire instantly.
- **Peak-normalize** your files; the game mixes them live (basics at 65%).
- **Loops (music)** must be seamless — match the end back to the start cleanly.
- **Adding new variants** like `select-3.mp3` needs a one-line registration in
  the code (`HERO_VOICE_FILES` in `src/audio.ts`) — ask an agent, it takes a minute.
- **Currently synth-only** (no file slot yet): skill/ultimate SFX, boss cues,
  entrances, hover ticks. Ask an agent to wire a file-first hook (e.g.
  `sfx/skills/<name>.mp3`) if you want custom audio there too.

## Quick test

1. Drop the file in the folder above with the exact name.
2. Hard-refresh the game (downloads are cache-busted per file).
3. Trigger the sound — click a menu button, attack with that hero, or use
   **Settings → Audio** previews.
4. Remove the file again any time to go back to the synth sound.
