# Build & Deploy — how an update actually reaches players

**The live game is not built by a server on deploy.** GitHub Pages serves the
**committed `shadow-breath/dist/` folder from `main`**. If `dist/` on `main`
doesn't change, players see nothing new — no matter what `src/` says in any
agent's working tree. This is the single most common cause of "my update
doesn't pick up".

## The pipeline ("shipping" means all of these)

1. Edit source in **`shadow-breath/`** (the repo-root app is the legacy
   snake-game chooser — don't build there).
2. Run **`cd shadow-breath && npm run build`** — never bare `vite build`:
   - `prebuild` runs `scripts/generate-updates.mjs` → `src/game/generatedUpdates.ts`
   - `prebuild` runs `scripts/generate-sw-manifest.mjs` → `public/sw-manifest.json`
     (SHA-256 content hash of every file in `public/resources/`, plus an
     overall `version`)
   - `tsc --noEmit && vite build` → `shadow-breath/dist/`
3. Commit **source + generated files + `dist/` together**: `src/…`,
   `dist/…`, `public/sw-manifest.json`, `src/game/generatedUpdates.ts`.
4. **Land on `main`** (merge the PR). Pages serves `main`'s committed `dist/`
   only; branch/PR previews are never live.
5. Players' service workers fetch the new `sw-manifest.json`, hash-diff it,
   and refresh only the assets whose content changed ("update available"
   flow in `src/swRegister.ts`).

## Golden rules for every agent

1. **Always `npm run build`.** Skipping `prebuild` (e.g. `npx vite build`)
   leaves `sw-manifest.json` unchanged → the service worker sees no hash
   changes → returning players keep old sprites/art **forever**, while new
   JS still arrives via hashed bundle names. Classic "half update".
2. **After any src change + build, `git status` MUST show `dist/` changes.**
   No dist diff after a real src change = stop and investigate (wrong
   directory? editing the wrong tree? build writing elsewhere?).
3. **Pull latest `main` BEFORE building and pushing.** A dist built from
   stale src, when pushed, deletes the newer hashed bundles other agents
   already shipped → the live site silently rolls back features even
   though `src/` on main looks complete. Multi-agent rule #1:
   **fetch → merge/rebase `main` → fresh build → push.**
4. **Never hand-edit `dist/`, copy another agent's dist files, or
   cherry-pick dist across branches.** Builds are not bit-reproducible
   across trees/machines (Rollup chunk-hash cascades: one chunk's hash
   change renames every chunk that imports it). Always commit a dist you
   built yourself from the exact src you are committing.
5. **Re-fetch right before merging.** Several agents work in parallel;
   main moves underneath you.

## Symptom → cause → fix

| Symptom | Likely cause | Fix |
|---|---|---|
| Nothing changed live at all | Not landed on `main`, or src committed without rebuilt dist | Merge to main; rebuild + commit dist |
| Code/menu new, sprites/art old on returning players | `prebuild` skipped → stale `sw-manifest.json` → SW never prunes old art | Full `npm run build`; commit `public/sw-manifest.json` + dist |
| Works in my preview, not live | Preview builds the agent branch; live = `main` | Land on main; verify live asset hash (below) |
| Live site lost a feature that src has | An agent pushed a dist built from older src (clobber) | Pull main, rebuild from current src, re-land |
| Live lags a few minutes behind the push | GitHub Pages propagation | Wait 1–2 min, then hard-refresh |
| One device stuck on the old version | SW / HTTP cache on that device | Hard refresh once; or DevTools → Application → Clear storage; the in-game update pill appears when the manifest version changes |
| `git status` clean after build despite edits | Editing the wrong tree, or build output landing elsewhere | Work in `shadow-breath/`; confirm `dist/index.html` asset hash changed |

## Verify a deploy actually shipped

1. Locally: `grep -o 'assets/index-[^"]*\.js' shadow-breath/dist/index.html`
2. Fetch the live page HTML and compare the JS asset hash — must match.
3. Fetch the live `sw-manifest.json` — its `version` must match the
   committed one.
4. Hard-reload the live game (bypass cache) and confirm the new hashed
   assets load (DevTools → Network).

## Support script (player stuck on an old build)

> Hard-refresh once (Ctrl/Cmd+Shift+R). If still old: DevTools →
> Application → Storage → Clear site data, then reload — the game
> re-downloads current art, and the manifest hash-diff keeps later loads
> fast.

## CI note

`.github/workflows/ci.yml` runs lint, typecheck, tests, and a build on
push/PR to `main` — but CI's build output is discarded. **CI green ≠
shipped.** Shipping happens only when `dist/` is committed on `main`.
There is deliberately no CI "dist freshness" diff-gate: builds are not
bit-reproducible across trees (see rule 4), so the gate would
false-fail. The `git status` check in rule 2 is the manual gate.
