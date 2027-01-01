# Agent instructions

## Skill triggers (user preference)

- When the user says **"research"** (or asks to research/investigate a broad
  topic), load `.agents/skills/deep-research/SKILL.md` and follow it.
- When the user says **"redesign"** (or asks to redesign a screen/page/UI),
  load `.agents/skills/gemini-frontend-design/SKILL.md` and follow it.

Mentioning a skill by name (`deep-research` / `gemini-frontend-design`) also
activates it. The full skill texts live in `.agents/skills/<name>/SKILL.md`;
read the relevant file before starting such a task.

## Build & Deploy Rules (MANDATORY — read before every change)

The live game is served from the **committed `shadow-breath/dist/` on
`main`** (GitHub Pages). Source changes alone do NOT reach players.
Full details + troubleshooting: `shadow-breath/docs/BUILD_AND_DEPLOY.md`.

1. **Work in `shadow-breath/`** (the repo-root app is the legacy snake
   game chooser — don't build there).
2. **Always build with `npm run build`** inside `shadow-breath/` — never
   bare `vite build`. The `prebuild` step regenerates
   `public/sw-manifest.json` (content hashes) + `generatedUpdates.ts`;
   skipping it freezes old art on returning players' devices (their
   service worker never sees a hash change).
3. **Commit `dist/` together with `src/`**, including
   `public/sw-manifest.json` and `src/game/generatedUpdates.ts` when
   changed. After building, `git status` must show dist changes whenever
   src changed — if it shows none, stop and investigate before
   committing.
4. **Land on `main` to go live** (merge the PR). Branch/PR previews are
   not live; players only see main's committed dist.
5. **Pull latest `main` BEFORE building/pushing.** Building from stale
   src ships a stale dist that clobbers newer agents' already-live
   assets (hashed bundles disappear → silent live rollback). If main
   moved, merge/rebase first, then rebuild.
6. **Verify the deploy**: wait ~1–2 min after landing on main, then
   compare the live page's JS asset hash with `dist/index.html`.
   Returning players may need one hard refresh (the service worker
   picks up the new manifest via its "update available" flow).
7. **Never hand-edit or copy another agent's dist files.** Builds are
   not bit-reproducible across trees (chunk-hash cascades) — always
   commit a dist you built yourself from the exact src you commit.
