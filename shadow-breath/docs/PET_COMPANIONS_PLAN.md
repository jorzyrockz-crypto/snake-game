# Pet Companions Plan — Creative & Uniquely Cute Roster

**Top line:** The six "Soon" pets (Frost Wisp, Ember Pup, Spark Kit, Lotus Moth, Petal Crane, Ruby Owl) become fully designed companions: each gets a baby-schema chibi silhouette with exactly one asymmetry, a texture signature, a folklore hook, and two idle quirks — built from the same Lorenz "baby schema" rules that make kawaii mascots effective, and themed in their hero's colors. Production rides the existing `PetConfig` system (Pebble/Grimm atlases, passives, assists, syncs) with a portrait-first art pipeline so the Sanctuary cards look adorable long before the combat atlases land.

Status: **Phases 1–3 shipped** — portraits + Sanctuary cards (Phase 1), combat atlases/configs/wiring (Phase 2), ambient quirk motes + proper Crane/Owl sync poses (Phase 3). Ruby Owl's element was settled to `spirit`.

---

## 1. Design pillars (from research)

1. **Baby schema proportions.** Lorenz's cluster — large head relative to body, high forehead, large eyes set low, short thick extremities, plump body, chubby cheeks — reliably reads as "cute" and triggers protective affection [5](https://www.researchgate.net/publication/328462785_Yuru-kyara_and_Mascot_Characters_Cute_Aesthetics_and_the_Empathic_Effect_of_Kawaii_in_Japanese_Commercials), [2](https://korekawaii.com/pages/what-is-kawaii). Every pet below is ≥50% head, with oversized eyes and stubby limbs.
2. **Silhouette test.** Each pet must be recognizable as a pure silhouette at 32px — one unmistakable outline hook (bolt tail, horn tufts, petal wings…) [1](https://www.creativebloq.com/character-design/10-tips-kawaii-character-design-514833).
3. **Organic, never perfect circles.** Egg/oval bodies and off-center features instead of predictable round mascots [1](https://www.creativebloq.com/character-design/10-tips-kawaii-character-design-514833).
4. **Exactly one asymmetry per pet** — a flopped ear, curled antenna, singed tip, raised brow tuft. Symmetry reads sterile; one irregularity creates charm [1](https://www.creativebloq.com/character-design/10-tips-kawaii-character-design-514833).
5. **Texture signature.** Rime frost, crackle-ember fur, static-fried fur, moth down, layered petal feathers, owl fluff — surface texture is what separates "a fox" from "*the* fox" [1](https://www.creativebloq.com/character-design/10-tips-kawaii-character-design-514833).
6. **Gaze at the viewer.** Portraits use eye contact / face turned to camera even mid-action; it establishes connection instantly [1](https://www.creativebloq.com/character-design/10-tips-kawaii-character-design-514833), [3](https://unbor.ing/en/journal/the-country-that-learned-to-be-cute/).
7. **Personality through behavior, not just looks.** Beloved game companions have autonomous idle quirks, reactions, and pet-initiated unpredictability — a static icon isn't a companion [2](https://yukaichou.com/advanced-gamification/the-pet-companion-design-in-gamification/), [1](https://www.marianabase.com/2026/05/pubg-mobile-companion-guide-best-pets.html). Each pet gets **2 idle quirks + 1 combat reaction**.
8. **Hero-color theming.** Body/shading derived from the bonded hero's `color`, highlights from `secondary` — the pet visually belongs to its hero at a glance.

Folklore grounding: kitsune fox spirits serve Inari and grow tails with age [1](https://japan.je/yokai-encyclopedia.html); raijū are thunder beasts that fall with lightning and, in the old warning, hide in houses — even belly buttons — during storms [1](https://japan.je/yokai-encyclopedia.html), [5](https://mythicalarchives.com/mythical-creatures/japanese-folklore-monsters-complete-yokai-guide-origins/); hitodama spirit-flames trail a tendril of light [4](https://blogs.libraries.indiana.edu/lilly/2025/07/30/beasts-of-belief-installment-1-yokai-spirits-of-japanese-folklore/); lantern-fire spirits (chōchinbi) manifest at lantern height along footpaths [4](https://blogs.libraries.indiana.edu/lilly/2025/07/30/beasts-of-belief-installment-1-yokai-spirits-of-japanese-folklore/); dog spirits (inugami) are traditionally *kept* by families [2](https://japan.je/types-of-yokai.html); yuki-onna freezes with her breath [3](https://bokksu.com/blogs/news/japanese-yokai-explained-guide).

---

## 2. Roster concepts

Names/titles/elements are the shipped placeholders in `pets.ts` — keep them (they're good); notes flag the two that need a decision.

| Pet | Hero | Element | Silhouette hook | Signature flaw (asymmetry) | Idle quirks |
| --- | --- | --- | --- | --- | --- |
| Frost Wisp | Yuki | ice | orb + fox-ear tufts + icicle tail | one ear flopped | sneezes snow puffs; drifts upside-down |
| Ember Pup | Ren | fire | big ears + wick tail | one singed ear-curl | statue-sits like a komainu; chases dragon fire |
| Spark Kit | Zeko | lightning | lightning-bolt tail | one fried cheek tuft | zoomies + follow-flicker; hides during boss ults |
| Lotus Moth | Lumi | spirit | lotus-petal wings | curled antenna + dew drop | nods off mid-hover; glow-pollen drift |
| Petal Crane | Hana | spirit | long neck + petal crest | one wing plain, one petal-layered | trips on own feet; preens mid-idle |
| Ruby Owl | Jorux | fire* | horn tufts + eye discs | one brow raised, one flat | 180° head swivel; falls asleep mid-nod |

\* Ruby Owl element is an open decision — see §6.

### Frost Wisp — Yuki · *Rime Spirit*
A hitodama snow-sprite: egg-shaped translucent ice-orb body with a glowing core, two tiny fox-ear ice tufts (one flopped over), a crescent-moon marking on its forehead echoing Yuki's Glacial Nova, and a dangling icicle tail-tendril. Eyes are sleepy half-lidded — aloof, superior — but it blushes frost-pink when Yuki lands her ultimate. Texture: sparkling rime frost over ice-blue glass. Palette: `#8de7ff` / `#e0f8ff`, deep indigo shade for outline depth. Quirks: sneezes tiny snow puffs; follows upside-down (wisp physics); drifts closer to Yuki when her HP is low. Assist sketch: **Rime Breath** — a chilling exhale that slows what it hits, feeding Yuki's conditional-damage loops.

### Ember Pup — Ren · *Cinder Hound*
A charcoal shiba pup whose fur carries glowing ember-crack patterns like cooling lava rock; its tail tip smolders permanently like a candle wick. Ears are comically oversized (one singed into a curl), brows set in a fierce scowl the round face immediately betrays. Texture: crackle-glaze charcoal over ember-orange glow. Palette: `#ffad66` / `#ffe0a3` over near-black fur. Personality: the loudest, bravest, smallest creature alive; Ren's energy in puppy form. Quirks: sits statue-still komainu-guardian style when idle, then springs; tries to catch Ren's dragon-fire during his ultimate; sneezes sparks when excited. Assist sketch: **Cinder Pounce** — a spark-burst pounce that applies a short ignite.

### Spark Kit — Zeko · *Storm Fox*
A baby raijū-fox: tiny fox cub wreathed in crackling static, fur standing on end from the storm. One cheek tuft is fried upright, the other lies flat; the tail tip forks into a lightning bolt; a tiny shrine bell hangs at its neck. Texture: electric static fuzz that never settles. Palette: `#67e8f9` cyan shading, `#f6d58a` gold bell and tail-tip (Zeko's secondary). Personality: pure hyperactivity — zoomies are its idle state. Quirks: races ahead of Zeko then flickers back (follow teleport-stutter); when a boss unleashes anything huge, it curls up hiding behind Zeko — a straight nod to raijū seeking shelter in homes during storms [5](https://mythicalarchives.com/mythical-creatures/japanese-folklore-monsters-complete-yokai-guide-origins/). Assist sketch: **Arc Blink** — blinks to a slowed/stunned target with a zap.

### Lotus Moth — Lumi · *Dawn Wing*
A plump, downy moth whose wings are layered like lotus petals, teal at the root fading to dawn-pink tips; its abdomen glows like a paper lantern (chōchinbi nod [4](https://blogs.libraries.indiana.edu/lilly/2025/07/30/beasts-of-belief-installment-1-yokai-spirits-of-japanese-folklore/)). One antenna curls around a dew drop. Huge crescent eyes, perpetually half-asleep. Texture: soft moth down + translucent petal wings. Palette: `#8be9e2` body, `#f9c5d5` wing edges, warm lantern amber. Personality: serene, unbothered, drowsy — droops mid-hover, jerks awake. Quirks: nods off standing; sheds drifting glow-pollen, and in combat hovers over Lumi's bloomed Spirit Flowers. Assist sketch: **Dawn Pollen** — a glittering dusting that marks the target for bonus damage.

### Petal Crane — Hana · *Sakura Herald*
A baby tsuru crane chick: round white body under an oversized head, a neck adorably too long, stubby wobbly legs, and wings folded like layered sakura petals. Where the adult crane wears a red crown, the chick wears a single pink sakura petal. One wing is fully petal-layered, the other plain — it notices, then forgets. Texture: layered-soft petal feathers. Palette: white, `#f472b6` crest/wing tips, `#fde68a` beak and legs. Personality: graceful wannabe — bows deeply, then topples over. Quirks: high-step prancy follow; preens mid-idle; sneezes a burst of petals when startled by big hits. Assist sketch: **Petal Flurry** — a sweeping gust of petals that nudges enemies together for Hana's snares.

### Ruby Owl — Jorux · *Astral Familiar*
A tiny round night owl with huge forward eyes holding ruby-red irises — maximum gaze-to-viewer impact [1](https://www.creativebloq.com/character-design/10-tips-kawaii-character-design-514833). Its ear tufts are shaped like miniature dragon horns (the Azure Dragon nod); plumage is deep indigo with a crimson chest bib echoing Jorux's sash and azure wing accents. Left brow-tuft raised (stern sensei), right flat (sleepy). Texture: dense round owl fluff. Palette: indigo, `#dc2626`, `#38bdf8`. Personality: a stern tiny sensei who nods sagely and falls asleep mid-nod. Quirks: full 180° head swivel double-take at big hits; blinks sleepily while "watching" from above; perches high during follow. Assist sketch: **Astral Dive** — a silent strike that marks its target vulnerable.

---

## 3. Sanctuary card refresh

The current cards are text-only dashed boxes — replace with:

- Circular **portrait** (master art, §4) filling the card face; hero-color ring around it.
- Name + title under the portrait; one-line personality quip (e.g. Ember Pup: *"Brave. Loud. Size: no."*).
- Locked/"Soon" state keeps the dashed ring + ribbon, but the portrait drops to a soft grayscale-teaser so players can already fall in love with the design.
- Equipped state (when pets launch): hero-color glow ring + bond-rank pips.

Layout must hold 8 pets (2 live + 6 soon) on 390×844 — 2-column grid, scrollable.

---

## 4. Art production pipeline

Real pets use 4×4 animated atlas sheets (`idle / follow / assist / sync`), so art production is the long pole.

1. **Style reference:** crop one Pebble frame and one Grimm frame as generation references so the six newcomers match the house style.
2. **Master portraits** (1024², pure black background): painterly chibi, gaze to viewer, asymmetry + texture locked per §2. Used for Sanctuary cards immediately.
3. **Combat chibi + atlas compositing:** key the portrait from black in PIL (luminance threshold + edge feather); build `idle`/`follow` rows from squash/bob transforms of the base frame (matches Pebble timing: idle 2fps bob, follow 10fps glide); generate **2 action poses** per pet (assist strike, sync glow) with the portrait as reference image for consistency; reach 4 frames/row via transforms (flip, squash, glow variants) where generation drifts.
4. **QC gates per pet:** silhouette reads at 32px; asymmetry visible at combat scale; rim-light separation on dark stages; portrait gaze lands.

Atlas budget: 6 × (1024² webp, 4×4×256 cells) — same footprint class as Pebble/Grimm.

---

## 5. Gameplay mapping (sketches — numbers tuned in Phase 2)

All six ride the existing `PetConfig` shape (passive / assist / sync / signatureBond) with Pebble/Grimm-magnitude values (passive ≈5–8% in one stat, assist cooldown ≈4.5s at ~0.35× hero basic damage, rank multiplier per `petStatMultiplierForRank`). Signature bond applies only with the paired hero; the universal equip override already lets any pet follow any hero.

| Pet | Passive sketch | Assist sketch | Sync sketch |
| --- | --- | --- | --- |
| Frost Wisp | chill mastery: +crit vs slowed (conditional flavor) | Rime Breath: slow mark | Glacial Halo shield on ult |
| Ember Pup | ignite fury: +attack while Ignite burns nearby | Cinder Pounce: ignite burst | Ember Guard shield |
| Spark Kit | swiftness: +speed & dash refund flavor | Arc Blink: zap stunned/slowed | Stormroll: speed-burst shield |
| Lotus Moth | spirit bloom: +energy gain | Dawn Pollen: damage vulnerability mark | Lattice Bloom shield |
| Petal Crane | poised grace: +crit chance | Petal Flurry: gather/nudge | Sakura Veil shield |
| Ruby Owl | dragon gaze: +boss damage | Astral Dive: vulnerability mark | Dragon's Gaze shield |

Behavior garnishes (code-side, cheap): element particle puffs on quirks (snow/spark/petal/pollen/star motes via existing burst systems), per-pet follow-offset drift, and the hide/nod-off reaction poses where the atlas rows allow.

---

## 6. Unresolved decisions

1. **Ruby Owl element — `fire` (current placeholder) vs `spirit`.** Title says *Astral Familiar*, which reads spirit; but Jorux's identity is dragon-fire and crimson. Recommendation: `spirit`, justified by the astral design; three spirit pets (Moth/Crane/Owl) stay distinct via behavior. Owner call.
2. **Generated action-pose consistency.** Assist/sync poses generated from portrait references may drift in markings. Mitigation: composite-transform fallback (§4.3); worst case ships transform-only rows.
3. **Frost Wisp abstractness.** An orb risks reading as a spell icon, not a creature. The fox-ear tufts + crescent + tail tendril are the mitigation; needs an eyeball check at the portrait stage (Phase 1) before atlas work.
4. **Names lock.** Placeholder names/titles are charming and specific ("Spark Kit" = baby fox is a feature). Recommendation: lock as-is unless you want renames.

---

## 7. Phases

- **Phase 0 — this plan.** Concepts, silhouettes, palettes, quirks locked. ✅
- **Phase 1 — Portraits + cards.** ✅ shipped (later superseded by live roster cards in Phase 2).
- **Phase 2 — Combat pets.** ✅ shipped: 4×4 atlases (desktop + mobile), six `PetConfig`s, generalized assist/sync presentation, signature defaults per hero.
- **Phase 1 — Portraits + cards.** Generate 6 master portraits (§4.2); refresh Sanctuary cards (§3). Pets remain "Soon" but now with faces. *Unlocks owner art review.*
- **Phase 2 — Combat pets.** Atlases (§4.3), `PetId` widening + six `PetConfig` entries, signature bonds, Sanctuary equip wiring (universal override already exists).
- **Phase 3 — Quirk polish.** ✅ shipped: per-pet ambient quirk motes (snow/embers/sparks/pollen/petals/star motes) shed from `updatePet`, proper sync poses for Petal Crane and Ruby Owl regenerated, Ruby Owl element settled to `spirit`. Deferred garnish: Spark Kit's boss-ult hiding reaction.

## Sources

Kawaii/baby-schema design: Creative Bloq kawaii tips [1](https://www.creativebloq.com/character-design/10-tips-kawaii-character-design-514833) · Kore Kawaii aesthetic guide [2](https://korekawaii.com/pages/what-is-kawaii) · Unboring Studio on kawaii's rise [3](https://unbor.ing/en/journal/the-country-that-learned-to-be-cute/) · Clearly kawaii history [4](https://www.clearly.sh/blog/kawaii-japanese-aesthetic-design-history) · Lorenz baby-schema / yuru-kyara study (ResearchGate) [5](https://www.researchgate.net/publication/328462785_Yuru-kyara_and_Mascot_Characters_Cute_Aesthetics_and_the_Empathic_Effect_of_Kawaii_in_Japanese_Commercials)

Yokai folklore: Japan.je Yokai Encyclopedia [1](https://japan.je/yokai-encyclopedia.html) · Japan.je yokai types [2](https://japan.je/types-of-yokai.html) · Bokksu yokai guide [3](https://bokksu.com/blogs/news/japanese-yokai-explained-guide) · IU Libraries "Beasts of Belief" [4](https://blogs.libraries.indiana.edu/lilly/2025/07/30/beasts-of-belief-installment-1-yokai-spirits-of-japanese-folklore/) · Mythical Archives folklore guide [5](https://mythicalarchives.com/mythical-creatures/japanese-folklore-monsters-complete-yokai-guide-origins/)

Companion behavior design: PUBG Mobile companion behaviors [1](https://www.marianabase.com/2026/05/pubg-mobile-companion-guide-best-pets.html) · Octalysis pet-companion design [2](https://yukaichou.com/advanced-gamification/the-pet-companion-design-in-gamification/) · Desktop Pet: Idle Cats [3](https://store.steampowered.com/app/4923900/Desktop_Pet_Idle_Cats_Cozy_Chaotic_Companions_for_your_screen/)
