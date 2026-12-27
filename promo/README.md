# Shadow Breath — promo art

Generated key art for marketing. Source images live in `art/` (no text); the sized
exports below have the title lockup composited on top so the spelling is exact.

Every file here is stored as **JPEG q94 (progressive, 4:4:4)** rather than PNG so the
art set stays ~10MB in the repo instead of ~50MB. If you need a lossless master for
print, regenerate from the prompts rather than re-saving these.

| File | Size | Use |
| --- | --- | --- |
| `key-art-1080x1350.jpg` | 1080×1350 (4:5) | Main poster — Instagram/Facebook feed, `og:image` for portrait cards, printable/shareable key art |
| `banner-1200x630.jpg` | 1200×630 (1.91:1) | Link previews (Discord, X/Twitter, Facebook, Open Graph), YouTube thumbnail base, site header |
| `itch-cover-630x500.jpg` | 630×500 | itch.io store cover |
| `art/cover.jpg` | 930×1280 | Textless portrait art — add your own lockup or use as a story/post backdrop |
| `art/banner.jpg` | 1536×864 | Textless wide art — thumbnails, video end cards, ad creative |

Composition notes: Yuki Frostblade (silver-haired samurai, frost katana) facing
Asura, Six-Armed Warlord (horned fire demon, twin flame blades) in front of the
corrupted shrine. Teal-vs-orange split ties the game's ice/fire hero pair together.

## Before you publish

- The art is AI-generated and composited with a real type lockup. Tick the
  "AI-generated" disclosure where a platform offers one (Meta ads, TikTok,
  YouTube), consistent with the music provenance in `../CREDITS.md`.
- Front-facing hero art is a stylistic interpretation, not the in-game sprite.
  Do not present it as a screenshot; label gameplay footage as gameplay.
- The wordmark here is a plain DejaVu Serif lockup — if you want a permanent
  logo, have that drawn once and reuse it instead of regenerating text.

## Fonts / regeneration

Everything above is produced with `Pillow` and the DejaVu family
(`DejaVuSerif-Bold` for the title, `DejaVuSans-Bold` for the kicker/tagline).
Title sizes are auto-fitted to the canvas width, so re-running the composition
with different copy will not overflow.

## Character splash cards

`heroes/` holds one painted splash card per hunter, all composed identically
(1080×1350, bottom name lockup in the hero's accent colour):

| Card | Hero | Class |
| --- | --- | --- |
| `heroes/yuki-1080x1350.jpg` | Yuki | Frostblade |
| `heroes/ren-1080x1350.jpg` | Ren | Flame Striker |
| `heroes/zeko-1080x1350.jpg` | Zeko | Thunder-Spark Assassin |
| `heroes/lumi-1080x1350.jpg` | Lumi | Spirit Weaver |
| `heroes/theo-1080x1350.jpg` | Theo | Spirit-Fist Prodigy |
| `heroes/vexa-1080x1350.jpg` | Vexa | Mirage Trickster |
| `heroes/hana-1080x1350.jpg` | Hana | Sakura Arcanist |

- `heroes/roster-1632x1016.jpg` — all seven in one sheet with the wordmark tile
  (post-ready "seven hunters" lineup).
- `heroes/raw-<hero>.jpg` — textless originals for your own lockups/crops.

Each card was generated from that hero's actual idle sprite as the reference, so
the designs match the in-game roster: Yuki's snowflake kimono, Ren's ember cape,
Zeko's bat wings and twin daggers, Lumi's fairy wings and halo, Theo's jade
spirit-fists with Pebble, Vexa's witch hat, hexes and Grimm, Hana's blossom staff.

Same pre-publish rules apply: it is AI-generated art, not a game screenshot —
disclose it where a platform asks and don't caption it as gameplay.
