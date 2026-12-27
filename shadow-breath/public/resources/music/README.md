# Custom BGM Tracks

Drop any `.mp3` files matching the scene names below into this folder (`shadow-breath/public/resources/music/`).  
`DungeonMusicEngine` automatically detects and plays each uploaded track with smooth crossfading, full **Settings → Audio** mixer control, and automatic fallback to the built-in procedural soundtrack for any missing scene.

| Filename | Scene |
| --- | --- |
| `menu.mp3` | Title screen & Hero Select |
| `story.mp3` | Story campaign chapters |
| `survival.mp3` | Endless Survival mode |
| `boss.mp3` | Boss Phase 1 |
| `bossPhase2.mp3` | Boss Phase 2 (enraged) |

## Recommended specs
- **Format:** `.mp3` (universal desktop & iOS/Android support)
- **Bitrate:** `128–160 kbps`, stereo, `44.1 kHz`
- **Length:** `60–120 seconds` (automatically looped)
- **Loudness:** `-14 to -16 LUFS` so scenes stay evenly balanced

## Provenance & rights

All five tracks in this folder are **AI-generated with Google Flow Music** (Google Labs, Lyria model family) on the project owner's **Google AI Pro** subscription, from text prompts authored for this game. No third-party samples, no vocal clones, no pre-existing compositions were uploaded.

| Filename | Source | Rights basis |
| --- | --- | --- |
| `menu.mp3` | Google Flow Music (Lyria), own prompt | Google AI Pro — commercial use rights; Google claims no ownership |
| `story.mp3` | Google Flow Music (Lyria), own prompt | Google AI Pro — commercial use rights; Google claims no ownership |
| `survival.mp3` | Google Flow Music (Lyria), own prompt | Google AI Pro — commercial use rights; Google claims no ownership |
| `boss.mp3` | Google Flow Music (Lyria), own prompt | Google AI Pro — commercial use rights; Google claims no ownership |
| `bossPhase2.mp3` | Google Flow Music (Lyria), own prompt | Google AI Pro — commercial use rights; Google claims no ownership |

Notes for anyone reusing or promoting this build:

- Google's Terms of Service state that Google **does not claim ownership** of original content generated with Flow Music.
- Google One's plan documentation lists **commercial use rights** as a Flow Music benefit of Google AI Plus / Pro / Ultra (the plans that map to Flow Music Starter / Plus / Member).
- Flow Music output carries Google's inaudible **SynthID** watermark. Do not attempt to strip it, and tick the "AI-generated content" disclosure where a platform or store asks for one (TikTok, YouTube, Meta ads, Steam, itch.io).
- Because the music is AI-generated, it should not be described as human-composed, and it cannot be enrolled in Content ID or claimed as exclusive copyright.
- Keep your own record of prompt text and generation dates per track — that is the documentation to produce if an ad platform or distributor ever asks.

If a track is ever swapped for commissioned or third-party music, add its composer/source and licence to the table above **before** shipping the build.
