# snake-game
Snake game for phones: five modes, daily challenge, skins, XP rewards and score sharing.

## Game chooser

The root `index.html` is a static chooser with two links:

- **Shadow Breath**: `shadow-breath/dist/index.html` — the React/Vite production build, committed so GitHub Pages can serve it.
- **Snake**: `snake.html` — the original Snake loader, using the existing root `p01.txt`–`p12.txt` files.

After changing Shadow Breath, run `cd shadow-breath && npm run build` and include the regenerated `dist/` files when committing. The source remains in `shadow-breath/src/` and `shadow-breath/public/`.

## Upgrade highlights
- **Pause anytime**: Space or P, tap the board, or the pad center button (auto-pauses when you leave the tab). The 2-player countdown pauses too.
- **Speed ramp**: single-player rounds get faster as your snake grows (2-player duels stay at a fixed pace).
- **Crisp graphics**: rounded snake segments with eyes, and a HiDPI-aware canvas that stays sharp on high-density screens.
- **Better layouts**: desktop gets a two-column board + controls layout, and tall phones use the full screen with larger touch targets.
- **Random buff/debuff drops**: green drops grant Ghost, Wall Wrap, or XP Surge; red drops cause Jammed controls, Shrink, or a score penalty. Drops expire if left uncollected, and 2-player effects belong to the collecting snake.

## Controls
- Steer: arrow keys / WASD, swipe on the board, or the on-screen pad.
- Pause / resume: Space, P, tap the board, or the pad center button.
- Restart: Restart button, pad center (when no round is active), or Play Again after a round.

## Development
Edit `src/index.html`, then run `npm run build` to regenerate the root `p01.txt`–`p12.txt` parts loaded by `snake.html`.
