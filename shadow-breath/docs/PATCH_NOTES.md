# Patch notes

### One door for the Abyss: Story VII, and no mode tile

The Abyss was reachable two ways — a `Abyss` tile in the mode switch and the Story's
Chapter VII card — which meant two locks for one mode and a gauntlet-shaped tile
sitting in a row of game types. Next to Boss Rush it read as a fourth game mode
rather than the end of the campaign, and the two entries could disagree about the
gate.

Now there is exactly **one gate, and it is a chapter**:

- **The mode switch no longer lists Abyss.** Its pill reads Story · Survival · Boss
  Rush · Lantern · Dojo, and `selectMode` has no Abyss branch to guard. Boss Rush is
  the only gauntlet-shaped mode in the row, which is what it is.
- **Chapter VII is the door.** The Story chapter grid's seventh card carries the
  gate (`isAbyssPlayable(chapterStars, difficulty)`), and the Chapter VI victory
  handoff still teleports you straight in. Same gate, same overlay, no second lock.
- **Leaving the Abyss hands the dossier back to Story.** Since no mode tile owns the
  mode any more, exiting a run (menu button or results screen) returns you to the
  Story at your current tier, where Chapter VII is waiting — rather than to a mode
  row that no longer has a highlighted entry. A save whose stored mode was `abyss`
  already loads as Story.
- **The dev override still works, and only here.** `?unlock=abyss` opens Chapter VII
  on a tier with no clears at all; it does not put a tile back.

The Chapter VII card also took over the one record the mode tile used to show: its
note now ends with `best 4:05` once you have cleared it, since the Abyss is timed
rather than starred and the card is the only place it appears.

`abyssStoryGate.test.tsx` pins the mode row (five ids, no `abyss`, no "Abyss Locked"
copy) including with the override on and with a fully cleared save;
`stageSelectorAbyss.test.tsx` gains the override-opens-the-card and best-time cases.

### Boss Rush now ends on the Lord himself

The gauntlet was six lords and a victory screen — it stopped one fight short of the
thing the whole ladder is named after. Boss Rush is **seven fights** now: the six
lords in order, then **VII · Sovereign Kurokage** on the Throne of the Six Seals.

- **A seventh card and a seventh rank.** The rail carries `VII` with his own accent,
  his own arena art and his own name; the header reads *Boss VII of VII · The Throne
  of the Six Seals · 1 fight to the end*, and entering at VII starts the run there.
- **He is spawned as himself, not as a wrapped chapter.** Boss Rush counts lords, so
  it asks `bossForBossRush(chapter)` instead of `bossForStage` — which cycles at six
  for Survival and would have handed the finale the Samurai again. The run also ends
  on the seventh kill rather than the sixth.
- **His own pool, not the curve and not story HP.** Every rush lord fights at
  `ENEMIES.boss.hp` scaled by fight index (180 → 333), so the curve would put the
  sovereign at ~364. His seals are HP-gated at 66% and 30%, which means a hunter with
  contact damage would blow through Phase 1 before the iaido landed and the Awakened
  Form would never arrive. He joins the rush on `KUROKAGE_RUSH_HP = 900` — ~2.5× the
  curve, ~28% of his 3,200 story pool — so the three phases breathe while the fight
  stays a gauntlet fight. Abyss wave 7 still fights him at 3,200.
- **His intro follows the boss, not the mode.** The omen copy was gated on
  `mode === 'abyss'`; it now keys on `bossId`, and the intro plate reads
  `GAUNTLET 7 / 7 · BOSS` instead of a stray `WAVE 7`.
- **Old best times are wiped, deliberately.** A six-fight clear is shorter than any
  honest seven-fight clear, so keeping those records would leave a time nobody can
  beat. `shadowbreath-bossrush-reset-v1` clears `bossRushBestTime` once; every other
  record is untouched, because the six lords' half of the gauntlet is unchanged.

`modes.test.ts` now clears all seven and asserts the exact boss order
(`samurai … arachnid, kurokage`), that the run only finishes on the seventh kill, and
that the finale's pool is `KUROKAGE_RUSH_HP` while Abyss's stays 3,200;
`bossRushTheme.test.ts`, `modeSelectors.test.tsx`, `bossRushFigure.test.tsx` and
`modeEntry.test.ts` were re-pinned from six to seven.

### The Abyss is now Chapter VII in the Story grid

Announcing the Abyss after Chapter VI was only half the job: the mode lived in
the mode switcher, so the Story's chapter grid still ended at VI and the seventh
step had nowhere to be seen. The Story now shows **seven** chapters.

- **A card in the same grid, in the same voice.** After Webbed Cavern comes
  **VII · The Abyss** — the Throne of the Six Seals backdrop, the Abyss crest,
  the Finale tag, and a one-line note naming what waits inside (`7 minified
  lords · Kurokage · <tier>`). It closes the grid as a full-width row, because it
  is not a seventh boss arena and does not pretend to be one.
- **It follows the difficulty tab.** The card's gate is the same per-tier gate as
  the mode tile: Easy's Abyss opens on Easy's Chapter VI, Normal's on Normal's,
  Hell's on Hell's. Switch tabs and the card re-evaluates. Locked, it says what
  opens it — `Ch VI` on the lock, `Locked · clear Chapter VI on <tier>` under the
  name — instead of `Ch 6`, which read like a chapter index.
- **Clicking it starts the run.** No star row, no selection step: the Abyss is
  timed, not starred, and the card is its own entry point. One click selects the
  tier you are on and teleports into wave 1, the same handoff the Chapter VI
  victory overlay performs.
- The mode-switcher tile is unchanged — the Abyss is reachable both ways, but the
  Story no longer stops at six.

`stageSelectorAbyss.test.tsx` renders the panel with the branch's dev override
pinned shut and asserts the card's order, its lock copy per tier, that Easy's
clear never opens Normal's or Hell's card, and that it carries no star row.

The crest itself was an opaque 2048² RGB plate, so the card drew a black badge.
`scripts/key-crest-sprite.py` now keys it by **connectivity** rather than
brightness — near-black pixels reachable from the border are plate, near-black
pixels enclosed by the emblem are the wings and hafts and stay — then feathers
the matte, trims to content, and writes a 640² RGBA WebP (424 KB → 160 KB).
`uiCrests.test.ts` reads the WebP headers and fails any crest in `ui/` without an
alpha channel, so an opaque plate cannot come back.

### Chapter VI now ends in the Abyss — on every difficulty

The Abyss used to sit beside the Story as a sibling mode behind a Hell clear, so a
hunter who finished the campaign on Easy or Normal finished the game and never saw
it. It is not a side mode: it is the Story's **seventh step**, and each difficulty
carries its own.

- **Easy, Normal and Hell each open their own Abyss.** Clear Chapter VI on a tier and
  that tier's Story run hands you straight to the gauntlet on the same difficulty.
  Nothing is borrowed across tiers: mastering Easy and Normal still leaves Hell's
  Abyss shut, because Hell's six seals are Hell's own.
- **The unlock fires once, on the first clear of Chapter VI.** Replaying a cleared
  Chapter VI does not re-teleport you — the handoff is a story beat, not a nag.
- **The CTA actually teleports.** "Enter the Abyss" used to drop you on the menu with
  the tile pre-selected; it now loads wave 1 of the tier you just finished, so the
  clear and the gauntlet read as one continuous run. "View Results" still lets you
  read the report first.
- **The celebration names your tier.** The overlay kicker was hard-coded
  `Hell Cleared · 6 / 6 Lords Broken`, which congratulated an Easy player on a clear
  they had not earned; it now reads `Easy` / `Normal` / `Hell Cleared`, and the
  difficulty trail lights only the step you cleared.
- **The menu tile follows the selected tier.** It opens on the difficulty in the
  dossier, so switching from Easy to Hell re-evaluates the gate instead of showing a
  single global unlock. Locked copy now reads *"The Abyss follows Chapter VI — clear
  all 6 Story chapters on this difficulty."*

`?unlock=abyss` (the branch's development override) still opens the tile on every
tier and is still labelled **dev unlock**, so an override can never be mistaken for
the real gate. The gate helpers were renamed to say what they do —
`isAbyssPlayable(chapterStars, difficulty)` and
`chapterClearOpensAbyss(before, after, difficulty)` — and `modes.test.ts`,
`devUnlocks.test.ts`, plus the rendered-menu and overlay tests all assert the
per-tier semantics.

### The warp comes every 1.7 seconds now, not 2.2

The stride boost needed a partner. Phase 3 only has 45px of arena where footwork
matters — he stops to attack at 175px and warps at 220px — so a faster walk mostly
read during the 2.2s the warp was down. Shortening that window is what actually
changes the last third of the fight: **Kurokage warps every 1.7s in Phase 3**, ~29%
more often, so the arena he can cross in a cooldown is ~22% smaller.

`KUROKAGE_BLINK_COOLDOWN` is a Phase-3 knob by construction — `updateKurokageBoss`
only runs the warp inside the `kurokagePhase === 3` branch — so there is no
sealed-form value to keep in sync with it. Everything else about the warp is
untouched: 220px gate, lands at 150px, 0.45s afterimage, no warping out of a cast.

Guard rails kept: the warp still cannot fire mid-attack, still leaves the afterimage
at the spot he left, and still lands at threat range rather than on top of the hunter.
`kurokageBalance.test.ts` now pressure-tests the cadence by re-opening the gap every
time he closes it — exactly one warp inside the cooldown, a second one past it, and
the landing distance checked against `KUROKAGE_BLINK_LANDING`.

### The Awakened Form walks faster and shrugs off a tenth

Phase 3 had one answer to a kite — the warp — and between warps he still shuffled
at the sealed form's 124 px/s. Now the last third of the fight is not the same boss
with a different mixer:

- **Stride ×1.35** — 124 → **167 px/s** from the moment the seventh seal breaks, so
  the gap you open during the warp's 2.2s cooldown closes on foot as well. Still
  slower than the hunter: outrunning him is a real answer, it just stops being a
  free one. The warp itself is unchanged (lands at 150 px, 220 px gate, same cooldown).
- **Damage taken ×0.9** — his ō-yoroi hardens as the seals break, so **a tenth of
  every hit is shrugged off**. Every path into `damageEnemy` goes through it: basics,
  skills, ults, projectiles, Spirit Lattice, ignites.

One deliberate exception: **the exhaustion window is not armoured.** The 1.2s kneel
after Calamity Convergence is the only punish window the phase offers, and putting a
10% tax on it would undercut the one thing P3 asks the hunter to learn. Land your
burst inside the kneel and you get full value; trade into his guard outside it and
you pay the 10%.

Net effect on the finale: his effective P3 pool rises ~11% (the last third of the bar
reads ~11% longer) and the footwork pressure rises ~35%, without touching his HP
anchor, his skill damage or his telegraph timings.

Pinned in `kurokageBalance.test.ts`: the stride ratio is measured frame-by-frame
(1.343× measured against the 1.35 spec), a 100-damage hit deals exactly 90 in P3 and
exactly 100 during the kneel, and the sealed form keeps its 124 px/s stalk.

### The Overlord stops borrowing a death too

The last boss sharing defeat art was the Overlord — its collapse played with the Oni
Lord's kneeling frame recoloured. `overlord-death.webp` is now his own: down on one
knee, clawed fist braced on the floor, the chest sigil cracked open and dimming, torn
crimson cape dragged behind him, mane fallen forward.

Same conventions as the seven lords (alpha cut-out, bottom-edge baseline, 480 px of
the 512 cell, `scripts/key-death-sprite.py` for the key and fit), and his own styling
in the scene — rust-on-black burst colours and the kanji 覇滅 instead of borrowing
討伐.

That makes the defeat-art set complete: **no two bosses share a death sprite**, which
is now an assertion rather than a hope (`lordDeathArt.test.ts` checks the file names
are unique, exist on disk, and decode to their declared 512²). `bossDeath.test.ts`
was also lying by omission — its boss list skipped Kurokage entirely, so his borrowed
sprite never tripped the naming rule. It now enumerates all eight and accepts the art
families actually in use (`boss-<n>-…`, `lord1-…`, `overlord-…`) instead of demanding
a story chapter number from every file.

### The Lord has his own defeat art

Kurokage was the last lord borrowing a death sprite — the Oni Lord's, tinted with
his own rust-and-gold palette. That was a deliberate stopgap ("no new defeat art
yet"), and it showed: a horned, white-haired samurai collapsing reads as the Oni
Lord no matter what colours are laid over it, in the exact frame where the game
says *the sovereign is dead*.

`lord1-death.webp` is now his own 512² defeat frame: on one knee, the six seal
medallions shattered out of their ring, tattered cloak pooled on the floor, katana
planted to hold himself up. Same conventions as the other five, so
`drawBossDeathScene` needs no special case —

- **alpha cut-out**, not a matte;
- **bottom-edge baseline** with the art's bottom pixel on the cell's bottom edge;
- **480px content height** of the 512 cell (Samurai's box: 408×480 at y=32).

`scripts/key-death-sprite.py` does the keying and normalisation, because generated
art arrives on a flat chroma plate and a hand-keyed cut-out is not something to
redo per boss: it keys by hue (no lord is green), despills the fringe instead of
clipping the antialiasing, zeroes RGB under transparent texels so downscaling
cannot bleed a halo, then trims and sits the art on the baseline. `--dry-run`
reports the trim box without writing; `npm run optimize:assets` after a write, as
usual.

The Overlord still borrows the Samurai's frame — it is an arena boss with no
dedicated art pass yet, and unlike Kurokage it is not the end of the campaign.

Pinned by `lordDeathArt.test.ts`: the Lord's spec no longer points at the Samurai's
file, and every declared defeat sprite exists on disk at its declared size (read
from the WebP header, so a truncated or wrong-size export fails the suite).

### Testing the Abyss on Normal or Hell needs no campaign

The Abyss is tuned against Normal (1.0×) and Hell (1.3×) boss budgets — its finale
sovereign is 3,200 / 4,160 HP against Easy's 2,720 — but a fresh save can only pick
Easy. Normal needs all six Story chapters cleared and Hell needs ★★★ across all six
in **both** Easy and Normal, so the mode's two intended difficulties were hours of
play away from a test run. Every Abyss playtest so far has therefore been on the
lightest boss numbers in the game.

`?unlock=normal` and `?unlock=hell` open a tier through the development-unlock
mechanism the branch already uses for Abyss itself — comma-separated, so
`?unlock=abyss,hell` opens both, `?unlock=none` closes everything, `?unlock=reset`
returns to the branch defaults. The choice persists per browser.

Deliberately **not** in `DEV_UNLOCK_DEFAULTS`: a branch that hands out Hell from
chapter one cannot be playtested honestly, which is exactly the class of bug this
mechanism exists to avoid. Only Abyss stays open by default.

The real rules are untouched underneath: `isDifficultyUnlocked` still answers the
campaign question, and `isDevUnlocked` short-circuits it only while a token is held.
Shipping means dropping the tokens — no rule to unwind.

### Every lord now leaves a fight record

The Victory / Game Over page could tell you a run dealt 6,574 damage across 16 kills,
but not which lord ate how much of it — and a boss-rush clear lives or dies on exactly
that question. A level 6 hunter taking 25 seconds off a 3,200 HP sovereign and one who
needed four minutes produced the same screen.

Each lord now opens a record when he walks in and closes it on the blow that drops
him (or when the hunter does), and the results page grows a **Lords Fought** panel:

```
Lords Fought                 7/7 felled · longest 01:36 (Sovereign Kurokage)
Sovereign Kurokage   01:36 · 3,200 dmg · 33 dps · P3/3 · Lv. 6   ████████████
Oni Lord             00:12 ·   510 dmg · 41 dps · P2/2 · Lv. 4   ████████████
```

What each number is:

- **Clock** — seconds from his entry to his defeat, on the same clock as Clear Time,
  so a 2:36 Abyss clear now shows where those 156 seconds went.
- **Damage** — health actually removed from him. Overkill on the killing blow is not
  counted, so the figure tops out at his pool instead of inflating past it.
- **DPS** — that damage over that clock: the number that says "this lord's pool is
  not the problem, my uptime is".
- **P _/_ ** — the deepest phase he reached, out of how many his kit defines (2 for
  the six lords, 3 for the sovereign's Awakened Form). A `P2/3` on a Kurokage row is
  a fight that ended early.
- **Lv.** — the hunter's level *when that fight ended*, which is the whole point of a
  gauntlet: the Samurai row at Lv. 4 next to the Kurokage row at Lv. 6 is the run's
  progression curve in two lines.

Three details worth stating because they are easy to get wrong:

- Hero clones (Dojo) and calamity echoes are boss-class but not lords — a mirror match
  and a repeat of a fight already on the page — so neither opens a record. Both spawn
  as ordinary enemies and are promoted afterwards, so the guard reads the flags rather
  than trusting `kind`.
- Abyss waves trim `maxHp` *after* the spawn (`spawnAbyssWave`), so the record reads
  the pool off the living lord instead of capturing it at the door; a `P1` wave row
  shows the minified pool, not the story one.
- A lord still standing when the hunter falls is logged as **still standing** with his
  clock and the damage he had taken: a Game Over now reports who stopped the run.

In the fight itself, the plate above a lord's health bar reads
`ONI LORD · 0:12 · P2/2` — the live clock and phase, where it used to show the
hunter's own level. Echoes and any other boss-class enemy the log does not track keep
the old label.

The panel collapses on narrow screens (the results page is height-bound there) behind
a summary line that keeps the felled count and the longest fight; a full Abyss
gauntlet scrolls inside the panel rather than the page.

Pinned by `bossFightLog.test.ts` (9 cases: pool recorded after wave scaling, overkill
excluded, clock and level on the killing blow, phase ceiling, the sovereign's third
phase, clones and echoes excluded, a standing lord on a lost run, gauntlet order) and
`lordFightLog.test.tsx` (the panel's rows, the standing marker, and no panel when no
lord was fought).

### The Abyss gauntlet stops being lighter than the story it recaps

A cleared Abyss run read as "every boss got nerfed" — the six lord waves died before
they finished their intros. They were not tuned down recently. They were tuned down
from the start, and a bug was hiding it.

`ABYSS_WAVES[].hpScale` began at **0.55** and ramped to 0.98, i.e. wave 1 spawned a
330 HP Samurai against the 600 HP Samurai the same difficulty fights in Story. What
kept that from feeling like trash was the old hitbox: boss damage tested against
`enemy.x` while the lords are drawn 300–400 px wide, so a hunter lost most of a
point-blank combo. Once the hurt box started following the drawn body
(`df48b7e`, `8d2aee6`), the whiffs stopped — an ~18 % free DPS increase on every
boss in the game — and six 3–7 second wave fights were left with nothing padding
them.

The ramp is now `1 / 1.05 / 1.1 / 1.15 / 1.25 / 1.35` — each wave at least the full
weight of its own Story incarnation, climbing to +35 % by the Arachnid, then the
sovereign at his own anchor. Easy (×0.85) / Normal (×1.0) / Hell (×1.3) still
multiply on top, so nothing here changes the difficulty knobs.

| wave | boss | before (normal) | now (normal) |
| --- | --- | --- | --- |
| 1 | Samurai | 330 | 600 |
| 2 | Inferno | 390 | 683 |
| 3 | Dragononi | 442 | 715 |
| 4 | Demon God | 468 | 690 |
| 5 | Kitsune | 616 | 875 |
| 6 | Arachnid | 882 | 1215 |
| 7 | Kurokage | 3200 | 3200 |

Gauntlet total rises 3128 → 4778 on Normal (+53 %); with the sovereign, a full Abyss
run is 7978 HP of boss, against 5381 before.

The 0.7 `sizeScale` on the six waves is untouched: they are still minified lords, so
the silhouette contrast with the full-size finale survives. Two regression guards
pin the intent — `climbs its HP scale` (the ramp stays monotone, the finale stays at
his own anchor) and the new `never recaps a lord lighter than the story it recaps`
(spawns each Story chapter's boss and asserts every Abyss wave is at least that
heavy).

Kurokage himself was wrapped up in the same report, but his numbers are the one part
of the run the gauntlet ramp cannot explain: he is 3200 against a 1215 HP wave 6,
four to five times the longest fight in the roster, and his specials are the only
boss attacks in the game that do not scale with difficulty — which is why he still
kills on Easy. If he still feels light after the waves are fixed, the levers are his
HP anchor, a per-phase armour multiplier, or giving his specials a difficulty scale
(that last one makes Easy *softer* and Hell much harsher, which is a design call, not
a bug fix).

### Kurokage's VFX stop drawing themselves twice

`drawKurokageAttackEffects` painted its procedural layer on top of the loaded `.webp`
sheets — the same slash arcs, shockwave rings, web strands, barrier aura, blade bars
and beat rings the atlases already contain. Its own comment called it the fallback
"until the actual .webp art is supplied"; the art has been supplied since `f26248f`.

Each procedural branch is now gated on its sheet: `kurokageVfxSheetReady()` checks
the atlas decoded at 2048² and the branch only paints when it did not. So a cold
cache, a failed decode or a device that drops the file still gets the whole fight,
and a normal run gets the art alone.

What deliberately did **not** change: the ground telegraphs. `drawKurokageTelegraph`
reads only the attack state, so the gold seal markers still mark every skill through
its windup whatever the art does, and the live hazard zones from `drawBossHazards`
still draw the danger through the active window. Readability never depended on a
load.

Pinned by `kurokageVfxFallback.test.ts`: with a decoded sheet, every skill paints
zero canvas draws in its active window; without one, all but S2 (whose orbs are
projectiles) paint; and the telegraph paints for all seven either way.

### Lord 1's VFX sheets were never missing

The audit trail says Kurokage's `S1–S7` and `P1–P3` effect sheets still need to be
generated. They do not: all ten have been in the repo since the boss landed
(`f26248f`), and `scripts/verify-vfx-sheets.py` now proves it — 2048², 4×4, opaque
black matte, real 16-frame energy curves (dim telegraph row → impact → fade), wired
to every skill and projectile.

`docs/LORD1_VFX_SPEC.md` writes the contract down so a restyle drops straight in:
filenames, `public/resources` location, black-matte + `screen`/`lighter` compositing,
the frame timing per row, and the per-skill destination size/anchor/flip that the
renderer has already hard-coded. Two things it catches that a fresh export would not:
a replaced file at an existing name needs an `ASSET_CACHE_BUST` token or the service
worker keeps serving the old sheet, and S3/S6 are authored full-bleed on purpose.

Also noted, not changed: `drawKurokageAttackEffects` still draws its procedural
kurokage layer on top of the loaded atlases — the comment above it says that layer is
the fallback "until the actual .webp art is supplied", and the art is supplied. Left
as-is deliberately: whether the effect reads better with or without the extra layer is
a look-at-it judgement, and there is no browser in this environment to make it in.

### Skills measure to the body too, not just basics

The hurt box fixed swings; every **skill radius** still resolved against `enemy.x`,
the lord's centre. So a spell could wash visibly over Kurokage's ō-yoroi and land
nothing — edge-of-cloak casts felt worse than edge-of-cloak swings. All of them now
go through one conversion, `bodyGapFrom()`, which measures from a point to the
nearest edge of the drawn body (0 once the effect is inside it):

- **Circles:** Yuki's Blizzard Tempest, Zeko's Stormbell Spin, Hana's Dreamstep
  Bloom, Theo's Golem Awakening, Vexa's Eclipse Howl, the Faerie Ward burst, Lumi's
  Spirit Bloom zone, the Yuki/Ren ultimate nova.
- **Cones and dashes:** Theo's Spirit Fist Barrage, Vexa's Shadow Blink sweep,
  Zeko's Volt Dash, Ren's Blazing Lunge, Pebble's assist.
- **Travelling projectiles:** Vexa's Hex Bolt and Crescent Sweep, Lumi's Spirit
  Arrow, Yuki's Frost Crescent — their contact windows extend by the body, so the
  bolt touches the cloak instead of the centre.
- **Fixed-target skills:** Yuki's Glacial Spire, Ren's Dragon's Breath ticks, Zeko's
  Stormbell radius, and Spirit Lattice's target lock.

Verified per option: Stormbell Spin (165px) now lands at 267px from his centre and
still misses at 337; Blizzard Tempest (155) lands at 257 and misses at 327; Spirit
Fist Barrage (260) lands at 362 and misses at 452. A demon at 267px is still missed
by Stormbell Spin, so this is the body talking, not a global range buff.

**A/B on what the fixes cost the earlier six lords** (level-6 Yuki, light attacks,
120–130px, so the hurt box matters least here):

| | Samurai | Asura | Dragon-Oni | Demon God | Kitsune | Arachnid |
|---|---|---|---|---|---|---|
| before `df48b7e` | 8.3s | 7.7s | 7.7s | 7.1s | 8.1s | 11.0s |
| now | 6.8s | 7.4s | 7.4s | 6.8s | 7.8s | 10.1s |

That is −4% to −8% for five of the six, −18% for the Samurai (a 320px body against
the slowest lord, so contact time dominates). **No HP was changed**: the "bump them
15–20% because nobody whiffs anymore" condition isn't met by measurement yet, and
the honest instrument for it is a human Normal run, not a bot glued to the boss. The
Samurai is the only one that clears the threshold, and he is the tutorial fight.

### The silhouette hurt box: no more swinging through a lord's cloak

Every lord is drawn from one square sheet cell scaled to 310–400px, but his `x` is a
single point. Melee range was measured from that point, so a 400px Kurokage carried a
dead zone *inside his own body*: the hunter stood in the cloak, visibly overlapping
the art, and hit nothing. A smaller katana reach made it worse — Yuki's window is
~117px from his centre, against a body whose half-width is 112.

The hurt box is now part of the drawn body:

- **`BOSS_RENDER_SIZES` and `BOSS_HURTBOX_HALF_FRACTION` (0.28) live in config**, next
  to the size table the renderer already used, so the sprite and the hit box can never
  disagree. The 0.28 is measured, not guessed: the torso/cloak holds 0.54–0.58 of the
  cell on the idle rows (alpha-column profile), while the slash arcs reach 0.9–1.0 —
  hitting to the outermost pixel would connect from a body-length away.
- **Melee reach now extends by that half-width** for every lord, in all five hero
  basics (Yuki/Ren, Zeko, Theo, Hana). A blade that overlaps the body lands; a blade
  past it still whiffs, so the box has an edge. Demons, minions and dojo hero clones
  are unchanged: the fix is for oversized bosses only.
- **Verified:** the Abyss finale now takes the same 38s of committed contact whether
  the hunter stands 120px or 200px from his centre (at 200px every hit used to whiff),
  and the Stage-6 Arachnid goes down in 10.1s at the same 200px where she was
  previously untouchable.

### Knocking a lord around (and why you no longer can)

Boss knockback was unclamped: a few dozen light hits walked a lord into the wall and
out past the hunter's own clamp, leaving him a few pixels out of reach — visibly on
top of him, unhittable. Knockback for bosses is now clamped to the same
`BOSS_WALL_PAD` band the hunter is, so a wall-pinned lord is always in reach.

And the sovereign specifically: **80% knockback resistance** (`KUROKAGE_KNOCKBACK_RESIST`),
rising to **full super-armour while he is casting in the Awakened Form**. He is 400px
of ō-yoroi on a throne of seals; a katana does not reposition the Supreme Demon
Commander.

### The Awakened Form stops conceding the arena

Phases 1–2 keep the regal 124px/s stalk — a good kite is a real answer for two thirds
of the fight. At <30% HP he now **blink-steps**: the moment the hunter opens more than
220px between attacks, he warps in to 150px, snapping to the hunter's lane and leaving
a gold-cast afterimage of the silhouette he abandoned, on a 2.2s cooldown. If the
hunter is pinned against a wall the warp comes in from the other side rather than
landing on top of them. Measured over a 20-second pure kite: two warps, and he stays
in threat range instead of being led around the arena.

### The sovereign was a statue: Kurokage now moves, and takes real work to kill

"He seems too slow and don't even move" was measurable, and right on both counts.

- **He barely moved.** Over a 30-second kiting window he was in motion in **13%**
  of frames; the six lords below him sit at **35–56%**. Every windup, every active
  window and every recovery left him planted, so the arena read as a statue that
  occasionally damaged you.
- **He was squishy.** A level-6 hunter lands ~82 damage/s in sustained contact, so
  the 1800 HP bar was a **22-second** finale — shorter than the walk up to it, in a
  game where every other lord dies in 7–11 seconds.

What changed:

- **He closes.** Speed 60 → 124 px/s (half the hunter's), lane tracking 1.4 → 2.8
  lanes/s, and every close-range edict now carries a **half-speed stalk through its
  windup** — he walks you down while the telegraph is up, so the slash lands where
  he is, not where he was. Arena-wide casts (Judgment, Calamity, the Decree
  barrier) keep him planted on purpose: there the telegraph is the arena.
- **He keeps a rhythm.** Windups trimmed (0.5–1.3s), dead air trimmed out of the
  skill tails, and recover/cooldown cut 0.4 + 0.5 → **0.28 + 0.45** — deliberately
  not zero, because the gap is the window where he *walks*: ~0.7s and ~90px of
  visible movement between blows. 30 seconds now holds **11 attacks** and **28%**
  motion frames, up from 8 and 13%.
- **He is no longer squishy.** HP 1800 → **3200** (3.5× the Stage-6 Arachnid anchor).
  Perfect-uptime kill time goes 22s → **38s**; a hunter who never dodges dies to him
  in 29s with a third of his bar left.
- **He has poses now.** The renderer had no Kurokage block at all — he fell through
  to the generic path and played the RUN cycle while standing still, then dropped
  back into it the instant a windup ended. Every other lord has a dedicated block;
  he now has one too: idle / stride / per-skill attack frames / special, with the
  kneel, the phase-3 shatter and the Decree barrier on the special row. The sealed
  and Awakened sheets share that row contract, so the Phase-3 swap carries over.

## Unreleased — the Boss Rush fix, and the records it invalidated

### Fixed: Boss Rush was six Samurai

`stageFor()` read the **wave** for every non-story mode, but Boss Rush only ever
advances **chapter**. Wave stayed `1` for the whole run, so all six fights
resolved to stage 1 and spawned the same Samurai — with the banner counting
`1 / 6 … 6 / 6` over them. Every per-fight scaling keyed to the stage was frozen
with it.

`stageFor()` now returns the chapter for Boss Rush (Survival and Lantern keep the
wave, which is correct for them), and the mode keeps `wave` in step with the lord
index so nothing reading the raw field sees a stale `1`. Verified: fight 1
`samurai`, fight 2 `inferno`, and the six lords are distinct.

If you ever formed an opinion about Boss Rush difficulty: throw it out. It was
six Samurai.

### Records wiped (once)

- **`bossRushBestTime` reset.** A time set against six identical Samurai cannot
  be compared to one set against six different lords. Keeping the old bests would
  leave the leaderboard as a permanent record of the bug. The wipe runs once, on
  first load of this build, and is marked in localStorage.
- **`survivalBestScore` reset.** Survival rewards now scale with depth (below), so
  pre-change scores sit on a different scale.
- **`survivalBestWave` deliberately kept.** Wave *difficulty* did not change, and
  peak wave is the metric the roster is ranked by (`docs/BALANCE.md`). Wiping it
  would destroy the only balance instrument the project has.

### Balance: survival pays along the curve it makes you fight

Enemy HP has always grown `1 + (stage − 1) × 0.17`, while a kill paid flat score
and XP. Depth was strictly more work for the same money — and entering at a later
arena would have been the best farm in the game. `stageRewardScale()` is now the
HP curve applied to score and XP, survival only: a wave-12 demon is worth 2.87×
a wave-1 demon, exactly as tanky. Story and Boss Rush keep flat rewards; they are
authored ladders, and changing their payouts would move the level curve.

### New: entry runs

A run can start at a later point (arena ladder in Survival, lord index in Boss
Rush). Entry runs:

- are **never records** — `Best wave` must mean waves survived, not waves skipped
  (`isRecordEligible`);
- are **logged** in `save.runLog` with the stage they began at, so entry-vs-organic
  can be analysed later instead of thrown away;
- say so on the results screen: `Entry run · started at wave 3 · not a record`.

### Boss Rush selection: the boss actually stands there

Re-theming the screen was only half of it. The dossier half of the menu — where the
hunter's figure is— emptied out when the gauntlet opened, so the screen whose subject
is a boss had no boss on it. `BossRushFigure` fills that column: the entry boss,
animated from its own atlas (idle, then an attack swing) with the same preview the
stage loading card already uses, an aura and pedestal in the boss's own accent, and
the same cursor parallax the hunter's figure has.

It is the same source of truth as everything else on that screen — `bossRushEntryTheme`
— so the figure, the accent, the arena backdrop and the copy can't disagree. Picking
Boss IV swaps the figure to Demon God in the same interaction that re-themes the
screen.

The rail and the figure are siblings, not a wrapper: the menu's stage grid places them
in its two columns, exactly where the dossier and the figure sit on the hunter screen.
Below 860 px (and in short landscape) the figure steps aside — the rail's own portrait
cards already carry every boss, and the panel needs the width more.

The hunter now steps out of that column while the gauntlet is open, which is the one
state where it is not their screen: two figures there pushed one onto a second grid
row, and the wrong one in the column told the wrong story. `menuFigureOwner` decides
it for both sides, and the hero canvas draw loop re-attaches when the figure comes
back — otherwise returning from the rail would have brought the hunter back blank,
the loop still animating a node that is no longer on screen.

### The Abyss is the Story's last step, not a mode beside it

The Abyss opens with Hell unlocking — ★★★ on all six chapters in Easy and Normal —
which made them siblings rather than steps: a hunter could walk into the sovereign's
gauntlet having never fought a Hell chapter, while the unlock overlay announced
"Hell Cleared · 6/6 Lords Broken".

It sits next to Hell now, on the same ladder, after it:

- **The gate is Hell *cleared*,** not Hell unlocked: all six Story chapters finished
  on Hell, any star count. `hellChaptersCleared` is the story's progress counter, and
  `isAbyssUnlocked` reads it.
- **The overlay finally tells the truth.** It used to be queued when *Hell* unlocked;
  it is now queued by the sixth Hell clear, via `chapterClearUnlocksAbyss` — which is
  pure, so the "only that once" part is tested rather than assumed. Replaying an
  already-cleared chapter cannot re-announce it, and no Easy/Normal clear can.
- **The lock hint names the gate that exists:** "The Abyss follows Hell — clear all 6
  Story chapters on Hell".

This branch still opens the mode for development (`DEV_UNLOCK_DEFAULTS`), so the
playtests are unaffected; `?unlock=none` is how the new gate gets exercised by hand.

### The sovereign was a weak lord: Kurokage brought up to his rank

Read against the rest of the roster, the final boss was the least dangerous thing in
the game. His biggest hit was 18 — the *average* hit of the six lords he stands on
top of — on the longest attack cycle of any boss, and the first third of his bar held
one damaging move and a counter barrier. He was long, not lethal: a 100 HP hunter
needed six of his hits, and four of the Oni Lord's.

He stayed a wall and became a threat:

- **Hits that mean it.** Iaido 16→24, Twin-Flame 14→20, Tempest 16→24, Mirage Snare
  14→18, Judgment of the Six Seals 18→**32** (the hardest single hit in the game),
  Calamity Convergence 18→26 per beat.
- **A phase 1 that fights.** The eclipse storm was promoted to phase 1 and into his
  opening rotation. The counter barrier stays in it: the pool is a rotation with
  range bands, so a distant sovereign still raises the barrier instead of quietly
  losing his only defensive answer to the storm.
- **No panting between blows.** 0.7 s recover + 0.9 s cooldown became 0.4 + 0.5, and
  the kneel after Calamity Convergence went from 2.5 s to 1.2 s.
- **Echoes that cost something.** The Calamity Echoes were 60–80 HP — two to four
  hunter hits — so his signature mechanic read as extra targets. They are 120–150
  now.
- **Bulk to match.** 1200 → 1800 HP, because threat without a bar to spend it on is
  just a longer fight.

**The gauntlet ramps into him.** Six waves at one `hpScale` (0.55) made the back half
of the Abyss a warm-up. It climbs now, wave 1 untouched: 330 → 390 → 442 → 468 → 616
→ 882 → **1800** for the sovereign.

`kurokageBalance.test.ts` pins the intent rather than the numbers being lucky: he owns
the roster's hardest hit and beats its average, every phase pool holds at least two
damaging skills, the barrier survives in phase 1, the kneel stays short, the HP scale
strictly climbs, waves 4–6 are heavier than wave 1 by a third or more, and the echoes
stay above 100 HP.

### Fixed: Kurokage's Awakened Form had no sheet to draw

The phase-3 swap was wired — the renderer switches the body atlas the moment his HP
crosses 30% — but nothing decoded the Awakened Form sheet. The entrance set carried
one atlas per boss, so `lord1-phase3-atlas.webp` only ever arrived with a background
wave, if at all. When the swap happened before those bytes landed, `usableImage`
returned null and the boss simply was not drawn: shadow, telegraphs and health bar,
no body.

Two changes, one for the cause and one for the symptom:

- `stageDecodeEntries` now decodes a boss's second form as part of that stage's
  entry (weight 12), the same way it decodes the death sheet. Kurokage's finale
  entry carries both sheets, and so will the next boss that gets one — the rule is
  written generally and tested that way.
- The renderer falls back to the sealed sheet when the awakened one is not usable
  yet. A boss wearing the wrong form for a beat is a seam; a boss with no body is a
  bug report.

Still borrowed: Kurokage's defeat art is Samurai's sheet (`boss-1-samurai-death.webp`),
tinted with his own colors. That is recorded as an art fallback in `config.ts`, and
stays until a dedicated sheet is supplied.

### Development: Abyss Mode is open on this branch

Abyss Mode is gated behind ★★★ on all six chapters in Easy *and* Normal, which is
hours of play between a developer and a single test run of Kurokage. On this branch
it is simply open — `DEV_UNLOCK_DEFAULTS` in `devUnlocks.ts` — so testing the mode
needs no setup at all.

- Nothing to type: the tile is unlocked, the CTA reads `Enter the Abyss →`, and the
  hint line ends with `· dev unlock`.
- `?unlock=none` closes it in that browser to exercise the locked path;
  `?unlock=abyss` re-opens it; `?unlock=reset` goes back to the branch default. The
  console says which of those happened on boot.
- The real rule is untouched: `isAbyssUnlocked` still answers the rules question and
  every surface asks `isAbyssPlayable`, which is that rule **or** the override.
  Shipping to players means emptying `DEV_UNLOCK_DEFAULTS`; the locked path is
  already covered by tests, so nothing else has to change.

### Boss Rush enters the way Survival does

Two modes, two different entrances: Survival's arena ladder had become its own
loading screen (press the pill, the pill turns into the meter, the arena opens when
the art is decoded), while Boss Rush still handed you to a full-screen entrance card
on the other side. Same game, same act, two different feelings — and Boss Rush's
version asked you to wait twice.

Both now go through one loader (`entryLoader`). The rail's pill is the start control
*and* the meter, the line under it names the file the asset library is actually
decoding, the gate opens only when that boss's art has decoded **and** the panel has
been readable for 1.8 s, and there is the same 650 ms hand-off beat, the same 30 s
ceiling so a cold cache can never strand you, and the same Escape-to-cancel (the
back link turns into `← Cancel` while it runs).

Because the panel holds the decode, Boss Rush no longer arrives behind an entrance
card: `entryArrivesDecoded` marks the two modes that preload their own entry, and
`BattleScreen` starts them unpaused, straight into the boss intro. Story is
unchanged — its chapter grid has no meter, so the menu's own CTA still starts it,
and the between-chapter card still decodes the next chapter.

One start control per screen still holds: while either panel is open the menu's CTA
steps aside (`menuPanelOwnsEntry`), and so does the Enter shortcut — which used to
skip the ladder's decode entirely.

### Fixed: first load fought with the download, and lost the art

Lifting Home early exposed a real ordering bug. `startBackgroundPreload()` fires its
waves the moment the boot tier lands, and a stage card's `ensureDecoded()` had no way
to say "me first". On a cold cache the card's eight-odd files raced 135 background
ones for the same pipe, hit the 12 s per-file timeout, and gave up — the fight then
started with fallback slabs. The card is *supposed* to survive that (two attempts,
then let you in rather than strand you), which is exactly why it looked broken
instead of blocked.

Two changes:

- **Foreground outranks background.** `ensureDecoded` (boot tier, stage card, battle
  self-heal) now holds a foreground token, and the background waves and disk warms
  park at `waitForForeground()` between files. Yielding is a pause, not a cancel —
  the queue still finishes, it just stops competing with the thing you are waiting on.
- **The fight retries its own art on the first frame.** A file that failed during the
  card stayed failed for the whole chapter; `BattleScreen` now re-ensures the stage's
  decode set on mount. Every draw already looks the atlas up per frame, so the slabs
  are replaced as soon as the bytes land, no remount.

Both are covered: request ordering (the card's file is requested before wave 1's first
file), the queue still completing, and `prefersLightPreload()` capping the waves on
save-data/3G.

### Boot: the checklist is back, failures are visible, and Home stops waiting for 110 MB

Three things had drifted apart.

**The checklist was gone.** `81a715c` deleted `BootLoadingScreen` + `LoadFileList`, and
the boot readout became a single moving line (`✓ file.webp · 12/61 files`). With the
boot at 61 files that line can't tell "one file is stuck" from "everything is fine".
The list is back on the title panel: **every boot file is listed from the first frame**
as `queued → reading… → loaded`, with `N/M ready` and its own scroll area (bounded, so
61 rows never push the buttons off the screen). The bar is driven by the same reveal,
so the name and the percentage can't disagree.

**Failures were invisible *and* swallowed.** `loadBootAssets` gave up after two
attempts and then reported `done` regardless — a file that never arrived looked
identical to one that did (`ensureDecoded` must keep doing that mid-run; a stage has to
start). Boot files now report **`failed`**: shown in the list with a ✕, counted in the
header, and retried **twice automatically** while you're still on the title, then by
hand via `Retry N failed`. `retryBootFailures()` flips each one to `loaded` in front of
you, which is what lets a cold cache actually finish at 100 % instead of quietly
starting a broken session.

**Home was gated on the whole game.** `fdfc635` made the lift wait for `artSettled`,
i.e. every background wave — **135 requests / 110.9 MB** on desktop-class hardware
(87 % of the 124.6 MB manifest) — behind a bar that was already at 100 %. The gate is
now `bootGateOpen()` (pure, tested): boot tier read **and shown**, plus the **first**
preload wave. Stage 1 is in, Home appears, and waves 2–6 keep streaming behind the menu
where the download pill already tracks them. The 15 s ceiling still exists and still
finishes the checklist rather than jumping the bar.

Also: `prefersLightPreload()` — `saveData` or a 2G/3G effective type — now caps the
background waves to stage 1, same as a low-RAM device. Nothing about the desktop first
launch changes: it still pulls the whole game down, it just stops making you watch a
finished bar while it does.

### Boss Rush: the gauntlet is themed by the boss, not the hunter

Pressing **Choose Gauntlet** used to open the rail *inside Ren's screen* — his
backdrop behind it, his accent on the CTA, his particles drifting past six boss
cards. The one screen in the game whose subject is a boss was still painted in
the hunter's colours.

Now the screen changes owner while the rail is open:

- **Accent.** `--accent` becomes the entry boss's own colour (Oni Lord pink,
  Asura orange, Dragon-Oni violet, Demon God crimson, Kitsune sky, Arachnid
  magenta), so the CTA gradient, the scrim, the panel chrome and the ambient
  particles all follow it. `--accent` is registered with `@property`, so it
  *travels* to the new colour over 0.45 s instead of snapping — and back to the
  hunter's when you press `← Hunter`.
- **Backdrop.** The hunter's arena art crossfades to the arena that boss is
  fought in. The image is fetched as soon as Boss Rush is the chosen mode, and
  the flip waits for the decode: without that, a 300–730 KB arena fades the
  screen to black and then pops in. The boss you just left stays mounted for the
  crossfade; older arenas are dropped so six 2688px decodes never sit in memory.
- **Copy.** Kicker says the mode and the difficulty; the headline is the boss;
  the line under it is the rank, the arena and what is left
  (`Boss IV of VI · Blood Eclipse Citadel · 3 fights to the end`). The best full
  clear moved into the rail's note, where it is not competing with the arena name.
- **Cards.** Each rail card now wears its *own* boss's accent instead of the
  difficulty colour, so the rail reads as six bosses and the selected card
  matches the screen behind it. Difficulty moved into the kicker to pay for it.

What did **not** change: the seven hunter portraits keep their own colours (the
dock is still the hunter's, and its `Updated` ribbons stay on the hero accent),
the hero screens keep the hero's accent and backdrop in every mode, and Story and
Survival selection are untouched. No start button was added — the menu CTA is
still the only one.

Two bosses still share an arena file: stage 3 (`artFallback`) uses the shrine art,
so Boss I and Boss III differ by accent only. That is the art, not the theming.

### Survival: the arena ladder is the loading screen

The full-screen Survival entrance is gone. Pressing `Enter at Wave 04 →` on the
ladder turns that panel into the loader:

- the CTA **is** the meter — an accent fill growing inside the pill, labelled
  `Preparing the arena`, with a 96% cap until the decode finishes, then
  `Loading Survival Mode…` for the 650 ms hand-off;
- the line under it **is** the decoder — `Decoding zeko-atlas-v3.webp · 3/7`,
  then `Arena ready · 7/7`;
- `← Cancel` / `Esc` returns to choosing without starting.

Timings are unchanged (1800 ms hold, 650 ms auto-enter, 30 s ceiling), and they
moved with the gate: the menu now owns the decode, so `BattleScreen` no longer
mounts a survival entrance and starts the run already loaded.
Survival also no longer mounts paused: the battle used to sit behind the loading
card with the sim frozen, so removing the card exposed the pause overlay over an
arena that was ready to play. `BattleScreen` now starts survival unpaused.

`SurvivalEntryScreen`, `survival-entry.css` and their tests are deleted; the
gate, decode-set and readout assertions moved to
`survivalLadderLoad.test.tsx`.

### Copy

- Boss Rush card: `+45% HP between bosses` → **`+45% HP healed between fights`**.
  Nothing raises boss HP between fights; the 45% is the heal on advance.

### New: every mode picks where it starts

- **Survival — the arena ladder.** Six arena slivers, each numbered by the wave it
  starts (arena *n* is wave *n*), the arena's own line underneath, and a tail that
  reads `∞ · Then back to 01, harder`. The selected tile states the cost:
  `Starts at Wave 04 · demons ×1.51 HP · bosses ×1.51`. CTA `Enter at Wave 04 →`.
- **Boss Rush — the gauntlet rail.** Six lords chained by the real between-fight
  heal (`+45% HP`), picking Lord IV crosses I–III out as *Skipped* and prints
  `3 fights`. CTA `Begin at Lord IV →`.
- Story keeps its chapter selector untouched; Lantern and Dojo start directly.

Switching mode returns to the dossier and resets the entry point to the top, so a
chapter number can never leak into a wave slot.
