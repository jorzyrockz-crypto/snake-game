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
