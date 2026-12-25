# Stage Loading Screen — Design Plan

**Shadow Breath** · Companion to `SB_Stage1` tuning · Status: implemented (Phases 1–2)

> Revision after first playtest screenshot: free-standing hunter-left / boss-right
> figures on the backdrop (no glass panels), slashed VS, nameplates under each
> character, integrated demons-ahead bar, and “Press ENTER to challenge” status.

## 1. Goal

Replace the bare canvas text banner ("Chapter 2 · Inferno Fortress") shown on stage
advance with a proper MLBB-style stage loading screen: full-bleed stage art, the
upcoming boss presented as a named threat, your hunter, real readiness progress,
and a stage-specific tip. It should feel like entering a new arena — and it is also
the natural place to teach the next boss's one big mechanic.

Non-goals: no new gameplay systems, no changes to stage/boss tuning, no fake
multi-second waits. The boot `LoadingScreen` (all-assets progress) stays as-is.

## 2. When it shows

| Moment | Behaviour |
| --- | --- |
| Story chapter advances (`checkProgress` increments chapter) | **Show** — next chapter's screen |
| Survival wave advances | **Show** — next wave's stage (stage content cycles via `stageContentFor`) |
| Final chapter boss dies → victory results | **Skip** — go straight to results |
| Retry / new run (stage 1) | **Skip** — boot loading already covered asset load; go straight in |
| Boss *summons* mid-stage | **Skip** — keep the existing in-game banner/telegraph; this screen is for stage entry only |

## 3. Layout (desktop-first, stacks on mobile)

```
┌──────────────────────────────────────────────────────────────┐
│  CHAPTER 2 · STORY                                           │  eyebrow, accent colour
│  Inferno Fortress                                            │  stage name, big serif
│  "Where the shrine's fire learned to hunt."                  │  one-line subtitle
│                                                              │
│   ┌──────────────────┐        ┌──────────────────┐           │
│   │   BOSS PREVIEW   │   VS   │  YOUR HUNTER     │           │
│   │  (live atlas     │        │  (live canvas,   │           │
│   │   animation)     │        │   selected hero) │           │
│   │  Inferno Warden  │        │  Ren · Flame     │           │
│   │  "Burn rotations │        │  Striker         │           │
│   │   punish greed." │        │                  │           │
│   └──────────────────┘        └──────────────────┘           │
│   Demons ahead: [demon][fast][armored]   ← pool chips        │
│                                                              │
│  [TIP] Armored demons shrug off light hits — heavy strikes   │
│        or burn them down.                                    │
│  ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓░░░░░░░░░░░░░░░░░░  68%   Entering…       │
└──────────────────────────────────────────────────────────────┘
Background: the next stage's backdrop art, darkened with a
vertical gradient + slow Ken Burns zoom (reduced-motion safe).
```

- **Boss card** is the hero of the screen: animated preview from the boss atlas
  (idle → attack loop), boss display name + one-line threat ("punishes greed"),
  accent-coloured frame. Players should learn *"who am I about to fight"* before
  the fight, not during it.
- **Your Hunter** reuses the existing `drawCharacterPreview` canvas so the player
  sees their chosen hero with the new model art.
- **Demon chips** show the stage's `demonPoolForStage` archetypes as small atlas
  previews — a quiet promise of what the run-up contains.
- **Tip** rotates every ~3s from a per-stage pool (boss mechanic first, then
  generic combat tips already used by the boot screen).

## 4. Visual design

- Reuse the existing design tokens (`--gold`, `--ice`, `--line`, Georgia display
  font) from `styles.css` so it matches the boot screen and menus.
- Per-stage accent colour (from backdrop/boss palette), used for the eyebrow,
  boss frame, and progress fill:
  Stage 1 shrine `#f9a8d4`/`#f6d58a` · Stage 2 inferno `#fb923c` ·
  Forest `#5eead4` · Abyss `#c084fc` · Reaper fields `#2dd4bf` · Overlord `#fb7185`.
- Panels: dark glass (`--panel2`), 1px `--line` borders, gold "BOSS" badge,
  staggered fade/slide-in (boss card first, then hunter, then tips/bar).
- Progress bar: same gold→ice gradient and % readout as the boot screen, with
  `role="progressbar"` + `aria-valuenow`, and a live-region status text.

## 5. Progress logic — real readiness, choreographed floor/ceiling

All assets are already loaded at boot (`AssetLibrary.loadAll`), so this screen
must not fake a long load. Progress = *readiness of the next stage*:

- **Decode tasks** (weighted): next backdrop image decode 40%, boss atlas decode
  35%, demon-pool atlases decode 25% (shared via the existing `loaded` map;
  `Image.decode()` where available, `onload` fallback, errors settle as done —
  mirroring `assets.ts` behaviour).
- **Prefetch:** when a boss spawns, start decoding the *next* stage's backdrop +
  boss atlas in the background, so by boss death they're usually ready instantly.
- **Floor:** minimum display **1.2s** (enough to register boss + tip).
- **Ceiling:** force-dismiss at **4s** even if a decode stalls; never hard-block play.
- **Continue:** at 100% and past the floor, show "Press Enter / Tap to enter"
  and auto-enter after ~0.8s if ignored. Keyboard/touch both work.
- While visible: simulation is paused (`state.paused`), boss-preview canvases
  use `requestAnimationFrame` and stop when hidden.

## 6. Content model (config additions)

Extend `StageDefinition` (all optional, stages 3–6 get copy when their art lands):

```ts
{
  stage: 2,
  name: 'Inferno Fortress',
  backdrop: 'infernoFortress',
  boss: 'inferno',
  subtitle: 'Where the shrine’s fire learned to hunt.',
  bossTitle: 'Inferno Warden',
  bossThreat: 'Burn rotations punish greed.',
  accent: '#fb923c',
  tips: ['Four-sword spins leave a safe pocket behind him.', …],
}
```

Boss display names/titles live here (single source with `bossForStage`), not in
the component. Enemy pool comes from the existing `demonPoolForStage(stage)`.

## 7. Implementation steps

1. **Config:** add `subtitle/bossTitle/bossThreat/accent/tips` to
   `STAGE_DEFINITIONS`; write Stage 1–2 copy now (samurai + inferno mechanics),
   stub the rest.
2. **Renderer:** add `drawBossPreview(ctx, bossId, assets, timestamp)` and a
   small-enemy variant next to `drawCharacterPreview`, cycling idle/attack rows
   of `BOSS_ATLASES` / `DEMON_ATLASES` (respect facing; freeze-free).
3. **Assets:** add `AssetLibrary.ensureDecoded(keys/files)` returning weighted
   progress, reusing `loaded` images; add next-stage prefetch trigger.
4. **Component:** new `src/components/StageLoadingScreen.tsx`
   (props: `stage`, `char`, `assets`, `onReady`/`onEnter`), modelled on
   `LoadingScreen.tsx` (tip rotation, clamped progress, hero canvas).
5. **BattleScreen integration:** watch `snapshot.stage`; on increase (and not
   the final-victory transition) set the pending stage, pause the runtime,
   render the overlay, and resume on enter. Keep the canvas banner for
   boss-summon moments; suppress the stage-advance banner text while the
   loading screen owns the moment.
6. **Styles:** append a `/* Stage loading screen */` block reusing tokens;
   responsive stack under 760px; `@media (prefers-reduced-motion)` disables
   Ken Burns/stagger.
7. **Simulation:** no core changes expected — `checkProgress` already advances
   chapter/wave, heals +25, and resets `bossSpawned`. Only expose/confirm stage
   change observability via the HUD snapshot (`stage` already present).

## 8. Edge cases

- **Final chapter:** boss death → results screen, no stage loading.
- **Survival:** waves cycle presentations via `stageContentFor(wave)`; screen
  shows the cycled stage name/backdrop for that wave.
- **Pause overlay precedence:** stage screen outranks pause; Esc during it is ignored.
- **Retry mid-transition:** cancel pending transition, reset cleanly.
- **Asset errors:** settle as loaded (existing loader pattern) — never trap the player.
- **Small screens / touch:** cards stack, boss first; tap-to-enter target ≥ 44px.

## 9. Verification checklist (mirror of SB_Stage1 §7 style)

1. Clear Story Ch.1 → screen shows **Inferno Fortress + inferno boss card**,
   Ren/selected hunter, correct demon chips (demon/fast/armored).
2. Duration ~1.2–4s; progress reaches 100% from real decodes; Enter/tap enters.
3. Resume preserves level/score/energy and the +25 heal; Ch.2 boss trigger unaffected.
4. Survival wave advance shows the cycled stage; final-chapter victory skips to results.
5. Reduced-motion ON: no zoom/stagger; progressbar ARIA values update.
6. 70+ existing tests still pass; add a component-level test for stage-change → overlay.

## 10. Rollout phases

- **Phase 1 (v1):** overlay + layout + backdrop + hunter canvas + decode
  progress + tips + pause/resume wiring. Ships the feel.
- **Phase 2:** live boss/demon atlas previews + per-stage accents/copy polish.
- **Phase 3 (optional):** split boot `loadAll` into per-stage lazy loading so
  stage loads become genuinely progressive on slow networks.
