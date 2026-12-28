# Entrance meter → pill, decoder → description (plan)

*Asked for:* "is it possible that the loading meter be transferred to the
[button] and the decoder will be displayed in the description? this is for the
entrance only"

Reference: the screenshot is the menu CTA — the mint **SELECT CHAPTER →** pill with
`Six chapters · seven hunters · ← → cycle · Enter next` under it. That pairing
(one pill, one honest line beneath) is what the Survival entrance should use for
its own loading state.

---

## 1. What the entrance does today

`SurvivalEntryScreen` has two pieces of decode furniture, both pinned at the
bottom in `.sv-foot`:

- a **thin 2px bar** (`.sv-progress`) with a shimmer, `role="progressbar"`;
- a **readout** above it (`.sv-readout`): `Reading <file>…` / `<file> · 3/7` /
  `✓ Arena ready — entering`.

The title, arena name, blurb and hunter are up top, and the camera pushes in
behind them. So the loading UI is a *footer strip*, visually disconnected from
everything else, and the one piece of text that tells you what the machine is
doing is the smallest type on screen.

## 2. The change

Move both into the CTA language the rest of the game already speaks.

### The meter becomes the pill

One control, bottom centre, styled exactly like `.spotlight-cta`: accent-bordered
pill, 14px radius, uppercase, `min-height: 44px`.

- **While decoding** the pill is the meter: a bright fill grows inside it from the
  left (`--sv-fill: 0–100%`), the label reads `PREPARING THE ARENA`, and the pill
  sits in its *unlit* state (no glow, no hover lift) because pressing it does
  nothing yet.
- **When the gate opens** the fill completes, the pill snaps to the lit gradient,
  and the label becomes `ENTER THE HUNT →`. Now it is a button: it starts the run.
- The old 2px bar and shimmer are deleted. A filled pill reads as progress at a
  glance without a second element shouting for attention.

### The decoder becomes the description

The line under the pill (`.spotlight-cta-sub` in the menu, `.sv-cta-sub` here)
carries the real decode readout:

| State | Pill | Description |
| --- | --- | --- |
| reading | `PREPARING THE ARENA` + fill | `Decoding zeko-thunder-spark-v3.webp · 3/7` |
| settled | fill 100%, lit | `Arena ready · 7/7 · entering` |
| entered | — | — |

Same source as today: `ensureDecoded`'s per-file callback and `survivalDolly`'s
`decoded` value. Nothing is invented to make the meter move — a warm cache that
resolves in one frame shows `7/7` and the lit pill immediately, which is honest.

### What does not change

- The gate: `survivalEntryCanEnter(ready, elapsed)`, the 1800 ms hold, 650 ms
  auto-enter, 30 s ceiling.
- The camera: backdrop drift + hero scale to 1.14, origin at his feet.
- The hero in battle pose from frame one.
- `Esc` cancels, `Enter`/click starts — the whole screen stays a click target,
  the pill is just the affordance that says so.
- Title and blurb never fade.

## 3. Markup

```tsx
<footer className="sv-cta">
  {/* the meter IS the button */}
  <button
    type="button"
    className={`sv-pill${canEnter ? ' is-ready' : ' is-loading'}`}
    style={{ '--sv-fill': `${progress}%` }}
    role="progressbar"           // while loading
    aria-valuenow={progress}
    aria-valuemin={0}
    aria-valuemax={100}
    aria-label={canEnter ? 'Enter the arena' : 'Preparing the arena'}
    disabled={!canEnter}
  >
    <span className="sv-pill-fill" aria-hidden="true" />
    <span className="sv-pill-label">{canEnter ? 'Enter the hunt →' : 'Preparing the arena'}</span>
  </button>
  <p className="sv-cta-sub" aria-live="polite">{readout}</p>
</footer>
```

`role` swaps from `progressbar` to `button` semantics once ready (a control cannot
be both, and a disabled `progressbar` is a contradiction). `aria-live` stays on the
description so the filenames are announced without the pill re-announcing itself
every 140 ms.

## 4. Layout and edge cases

- Pill: `width: min(360px, 72%)`, `min-height: 46px`; on `max-height: 460px` it
  drops to 40px and the description is 9.5px.
- Long filenames: description is one line, `text-overflow: ellipsis`; the pill
  never reflows.
- Reduced motion: fill uses `transition: none`, no shimmer, no snap animation.
- The pill sits in the same pinned position as today's footer, so the camera can
  never scale or soften it.
- `--sv-accent` (difficulty colour) drives the fill and the lit border, so the
  entrance reads in the mode's colour, not a new one.

## 5. Scope

**Survival entrance only**, as asked. `StageLoadingScreen` (Story / Boss Rush) has
its own card and keeps its own progress line. Extending this to those cards is a
follow-up — say so and I'll do it as its own change.

## 6. Files, tests, size

| File | Change |
| --- | --- |
| `src/components/SurvivalEntryScreen.tsx` | footer → pill CTA + description; keep every timing constant |
| `src/styles/survival-entry.css` | delete `.sv-progress`/`.sv-readout`/shimmer; add `.sv-cta`/`.sv-pill`/`.sv-pill-fill` |
| `src/components/survivalEntry.test.tsx` | 3 new: pill label per state, progressbar attrs, decoder line present and capped at 96% until ready |

~90 lines net (mostly deleted CSS). One commit.

Tests that must exist before it ships: pill reads `Preparing the arena` and 0–96 %
while decoding; at the gate it reads `Enter the hunt` and 100 %; the description
carries the real filename (`Decoding <file>`); no `sv-progress` element remains, so
there is exactly one meter on screen.

## 7. Risk

The pill is a **button that is the meter**, which means its width is fixed by type
and its fill is inside it — if a label ever grows (`Enter at Wave 04`), the fill
reads oddly at small widths. Labels here are fixed strings, so this is safe; if the
copy changes later, shorten the label, never the pill.

## 8. The other reading of your message

If you meant instead: *"keep the entrance's footer as is, but while the run is
loading, put the meter on the menu's own SELECT CHAPTER button and its hint line"*
— that can't work as drawn: the entrance is a full-screen overlay above the menu,
so anything on the menu CTA is covered by it for exactly the duration it would be
useful.

If what you want is the entrance to *hand off*: entrance shows only the title,
blurb and hero, and the pill + decoder appear on the menu CTA the moment the
overlay closes — that's a different (and buildable) design, but it delays the
meter until the thing it measures is over. Say the word and I'll plan that one
instead.
