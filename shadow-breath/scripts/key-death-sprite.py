#!/usr/bin/env python3
"""Key a boss defeat sprite off a flat chroma backdrop and normalise it.

The death sprites are single 512x512 RGBA WebPs drawn by `drawBossDeathScene`
(the fall/shatter/banner phases are all procedural on top of the one image), so a
new one only has to satisfy three things:

* **alpha**, not a matte — every existing defeat sprite is a cut-out;
* the **same baseline** — the art's bottom pixel sits on the cell's bottom edge
  (Samurai's content runs y=32..512), so the fall animation does not hop;
* the **same scale** — content height ~480px of the 512 cell.

Generated art arrives on a solid chroma plate instead, which is what this script
undoes. It keys by hue (green is safe for the roster: no lord is green), then
despills the edge pixels so a downscaled sprite cannot carry a green halo, zeroes
RGB under transparent texels, and fits the trim box onto the baseline.

Usage:
    python3 scripts/key-death-sprite.py art/lord1-death-candidate.png \\
        --out public/resources/lord1-death.webp

    # check what it would do without writing
    python3 scripts/key-death-sprite.py art/… --out … --dry-run

After writing, run `npm run optimize:assets` — the repo guard fails on lossless or
oversized WebPs in public/resources.
"""
from __future__ import annotations

import argparse
import pathlib
import sys

from PIL import Image

RESOURCES = pathlib.Path(__file__).resolve().parent.parent / "public" / "resources"
CELL = 512
CONTENT_HEIGHT = 480  # Samurai's content box: 480px tall, bottom at the cell edge


def key_green(image: Image.Image) -> Image.Image:
    """Make the green chroma plate transparent and despill its fringe.

    A pixel counts as plate when green dominates both other channels by a wide
    margin and is bright. Everything kept near the edge gets its green channel
    pulled back to the max of red/blue so the cut-out has no lime outline.
    """
    rgba = image.convert("RGBA")
    pixels = rgba.load()
    width, height = rgba.size
    out = Image.new("RGBA", rgba.size, (0, 0, 0, 0))
    target = out.load()
    for y in range(height):
        for x in range(width):
            r, g, b, a = pixels[x, y]
            if a == 0:
                continue
            dominance = g - max(r, b)
            if g > 90 and dominance > 45:
                # Solid plate: fully transparent, and keep the RGB for nothing.
                continue
            if dominance > 12:
                # Fringe: drop the green cast rather than cut the antialiasing.
                g = max(r, b)
            target[x, y] = (r, g, b, a)
    return out


def fit_to_cell(sprite: Image.Image) -> Image.Image:
    """Trim to the artwork, scale to the convention, and sit it on the baseline."""
    bbox = sprite.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
    if bbox is None:
        raise SystemExit("nothing survived the key: the whole frame was plate")
    art = sprite.crop(bbox)
    scale = CONTENT_HEIGHT / art.height
    if art.width * scale > CELL:
        scale = CELL / art.width
    size = (max(1, round(art.width * scale)), max(1, round(art.height * scale)))
    art = art.resize(size, Image.LANCZOS)
    cell = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
    cell.paste(art, ((CELL - size[0]) // 2, CELL - size[1]))
    # Zero RGB under transparent texels: downscaling must not bleed a grey halo.
    data = cell.load()
    for y in range(CELL):
        for x in range(CELL):
            r, g, b, a = data[x, y]
            if a == 0:
                data[x, y] = (0, 0, 0, 0)
    return cell


def main(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", help="generated PNG on a flat green plate")
    parser.add_argument("--out", required=True, help="destination .webp (512x512)")
    parser.add_argument("--quality", type=int, default=90)
    parser.add_argument("--dry-run", action="store_true", help="report, write nothing")
    args = parser.parse_args(argv)

    source = pathlib.Path(args.source)
    if not source.exists():
        print(f"missing source: {source}", file=sys.stderr)
        return 2
    sprite = fit_to_cell(key_green(Image.open(source)))
    alpha = sprite.getchannel("A")
    print(
        f"{source.name}: {alpha.getbbox()} opaque={sum(1 for v in alpha.getdata() if v > 8)}"
        f" bbox_height={alpha.point(lambda v: 255 if v > 8 else 0).getbbox()[3]}"
    )
    if args.dry_run:
        return 0

    out = pathlib.Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    sprite.save(out, "WEBP", quality=args.quality, method=6)
    print(f"wrote {out} ({out.stat().st_size / 1024:.0f} KB)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
