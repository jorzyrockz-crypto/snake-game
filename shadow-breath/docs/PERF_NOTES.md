# Perf notes — what was verified, what was fixed, what is still guesswork

Written after a static-analysis review of the renderer. Every claim below was checked
against the source before anything was changed. Where the review and the code disagreed,
the code wins and the disagreement is recorded here so nobody re-litigates it.

## Fixed in this pass

| Change | Why |
| --- | --- |
| `enemies.slice().sort(...)` → reused `laneDrawOrder` buffer | A fresh array + comparator closure 30–60×/s in the render loop. Steady allocation is the classic source of GC hitches mid-fight; the array was discarded immediately every frame. |
| `getContext('2d', { alpha: false, desynchronized: true })` | `alpha:false` drops per-pixel blending for the whole frame (the stage backdrop paints every pixel, so nothing is lost). `desynchronized` lets the browser skip compositor sync for a lower-latency touch loop; browsers that ignore it hand back a normal context. Creation-time hints only — the context object is never re-shaped afterwards. |
| Mobile preset `dprCap` 2.0 → 1.5 | On a DPR-3 phone a 2.0 cap meant a **4× backing store**; fill cost scales with the square. At 1.5 the art is still 1.5× supersampled against its display size. `low` (1.0) and `ultra` (2.0) unchanged — this is the touch-middle preset only. |
| `releaseHeroStateAtlas()` on battle unmount | A 2048² atlas is ~16.8 MB decoded. Held for exactly as long as the battle screen is mounted, then dropped (`img.src = ''`); the next battle re-fetches ~600 KB from the service-worker cache. Its own effect with `[assets, char]` deps, because the creation effect re-runs when its callbacks change identity and releasing mid-fight would drop the hero to the base sheet. |

## Reviewed and rejected

**"The per-frame `Object.defineProperty(ctx, 'shadowBlur', …)` is the top suspect."**
Already fixed before this review — `applyShadowPatch()` in `renderer.ts` guards on
`shadowPatchedCtx` and patches once, reverting only when glow is switched back on. The
review appears to have read an older revision of the file.

**"`isLowMemoryDevice()` returns true for every touch device, so a flagship gets the
low-memory path and looks worse than it needs to."**
The flag does not touch render quality. It decides *how much art is resident*: boot
breadth, whether the next stage's art is decoded in advance, and whether inactive
chapters are evicted. Sharpness is `renderScale` / `dprCap`, which is a separate axis
with its own preset. Requiring two of three signals would start preloading
next-stage decoded RGBA on every touch phone — the exact thing that gets an iOS tab
killed — and buy nothing visible. Rejected.

**`createImageBitmap(blob, { resizeWidth })` + `bitmap.close()` for the whole library.**
The pipeline is `HTMLImageElement` throughout (`img.src = ''` is the Image equivalent of
`close()`), and the state-sheet release above now does the deterministic drop for the one
set of atlases that is per-battle. Migrating all 87 atlases to ImageBitmaps is a real
change with a real payoff, but it needs a device to validate sharpness after downscale —
see below rather than shipping it blind.

## The remaining ceiling, measured

Boot block ≈13 MB compressed / ~100 MB decoded; the full manifest is ~197 MB compressed
and **1+ GB decoded RGBA** if every atlas is resident. Per-atlas cost at 2048² is
**16.8 MB**, at 4096² it is **64 MB** before mipmaps. That is a memory ceiling, not a
frame-rate one — it will kill a tab before it drops a frame.

Order of attack, cheapest first:

1. `releaseHeroStateAtlas` (done) — bounds the newest, most wasteful per-battle art.
2. Phone backdrop variants (already shipped) — 2/3 size, ~½ the decoded RAM.
3. Decode-at-display-size for sprite atlases drawn far below source resolution (state
   sheets are 512 px cells drawn at ~170 px — a 1024-wide decode is still 1.5×
   supersampled). Needs `usableImage` to accept non-2048 sources.
4. Evict base atlases for heroes that are not in the current run.

## What source cannot tell us

- **Is the canvas GPU-composited at all?** Software rasterisation is the most common
  cause of "fine on desktop, awful on phone", and it is invisible in source.
  `chrome://gpu` on the device answers it.
- **Real frame time.** The game reports `draw Xms · sim Xms` on screen; those two numbers
  at Low/30 fps on the actual phone would turn everything above from inference into a
  bottleneck.
- **Whether `desynchronized` costs us anything on this particular Android.** The spec
  permits a software fallback in some configurations. If the phone shows a regression
  after this change, delete `desynchronized: true` from `runtime.ts` and re-measure — it
  is a one-token revert.
