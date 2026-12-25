# Snake game source

All edits go in **src/index.html**. That is the readable game.

After you edit it, rebuild the game files. The build script makes the
`p01.txt` to `p12.txt` files in the repo root from `src/index.html`.

```
npm install
npm run build
```

Then commit and push the changed files: `src/`, `p01.txt` to `p12.txt`, and
any other changed files. GitHub Pages serves the site from the repo root.
`index.html` in the root is the game chooser. `snake.html` is the small Snake
loader; it loads `p01.txt` to `p12.txt` and shows the game.

`src/sw.js`, `src/manifest.webmanifest` and `src/icon.svg` are copies of the
same files in the repo root. Keep them the same if you change them.
