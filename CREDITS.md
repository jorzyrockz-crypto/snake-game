# Credits & rights

**Shadow Breath: Demon Hunter** — game design, code and production by `jorzyrockz-crypto`.
**Snake** — the original browser game at the repository root.

## Music — Google Flow Music (AI-generated)

The five scene tracks in `shadow-breath/public/resources/music/` (`menu.mp3`, `story.mp3`, `survival.mp3`, `boss.mp3`, `bossPhase2.mp3`) were generated with **Google Flow Music** (Google Labs, Lyria model family) on a **Google AI Pro** subscription, from the project owner's own text prompts.

- Google states it **does not claim ownership** of original content generated with Flow Music.
- Google One plan documentation lists **commercial use rights** among the Flow Music benefits of Google AI Plus / Pro / Ultra.
- Outputs carry Google's inaudible **SynthID** watermark; AI-content disclosure is required wherever a platform or store asks for it, and these tracks must not be described as human-composed.
- No third-party samples, recordings or vocal clones were used as inputs.
- If a track is replaced, record its source and licence in `shadow-breath/public/resources/music/README.md` before shipping.

## Art & audio assets

All character, boss, backdrop, VFX and UI artwork in `shadow-breath/public/resources/` was supplied by the project owner for this project. Procedurally drawn effects, particles and the fallback soundtrack (used when a scene has no `.mp3`) are generated at runtime by the game code.

## Code

Application source lives in `shadow-breath/src/` (React 19 + TypeScript + Vite) and `src/` (Snake). Runtime dependencies are React and React DOM (MIT). Fonts, if any, are loaded from the local bundle — no remote third-party runtime services are required to play.

## Rights

The game code, artwork and music selection are © 2026 `jorzyrockz-crypto`. All rights reserved. The bundled music is used under Google's terms as described above; that does not transfer any copyright in the music to this project, and the music cannot be sublicensed or redistributed as standalone audio.
