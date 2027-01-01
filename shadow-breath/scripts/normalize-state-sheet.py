#!/usr/bin/env python3
"""Normalize a hero state sheet (4x4, 512px cells) onto that hero's baseline.

Every hero's base spritesheet has its own ground baseline — the gap between the
art's bottom pixel and the cell's bottom edge. Measured 2026-12:

    theo 12 · hana 14 · zeko 16 · ren 18 · lumi 18-21 · yuki 19 · vexa 27

The renderer draws a cell with its bottom edge at the hero's feet, so a state
frame that does not sit on the same baseline makes the hero hop the instant the
state changes. This script measures the *base* sheet you point it at and rewrites
every state cell to that baseline, centred horizontally.

Usage:
    python3 scripts/normalize-state-sheet.py sheet.png \\
        --base yuki-frostblade-spritesheet-v2.webp \\
        --out yuki-states.webp

    # report only, write nothing
    python3 scripts/normalize-state-sheet.py sheet.png --base … --out … --dry-run

The input may be opaque (white/grey background) or Already transparent; opaque
backgrounds are keyed out from the corners before cutting. RGB under transparent
texels is zeroed so downscaling cannot bleed a grey halo.

After writing, run `npm run optimize:assets` — the repo guard fails on lossless
or oversized WebPs in public/resources.
"""
from __future__ import annotations

import argparse
import pathlib
import sys

from PIL import Image

RESOURCES = pathlib.Path(__file__).resolve().parent.parent / "public" / "resources"
CELL = 512
GRID = 4


def alpha_bbox(cell: Image.Image):
    return cell.getchannel("A").getbbox()


def measure_base(path: pathlib.Path) -> tuple[int, int]:
    """Return (median bottom gap, median art height) of a hero base sheet."""
    base = Image.open(path).convert("RGBA")
    gaps: list[int] = []
    heights: list[int] = []
    for row in range(GRID):
        for col in range(GRID):
            box = alpha_bbox(base.crop((col * CELL, row * CELL, (col + 1) * CELL, (row + 1) * CELL)))
            if not box:
                continue
            gaps.append(CELL - box[3])
            heights.append(box[3] - box[1])
    if not gaps:
        raise SystemExit(f"no opaque pixels found in {path.name} — is it really a spritesheet?")
    gaps.sort()
    heights.sort()
    return gaps[len(gaps) // 2], heights[len(heights) // 2]


def key_out_background(image: Image.Image) -> Image.Image:
    """Opaque sheets: remove the corner colour; transparent ones pass through."""
    image = image.convert("RGBA")
    if image.getchannel("A").getextrema()[0] > 0:
        return image  # already transparent
    width, height = image.size
    corners = [image.getpixel(p) for p in ((2, 2), (width - 3, 2), (2, height - 3), (width - 3, height - 3))]
    key = corners[0][:3]
    pixels = image.load()
    for y in range(height):
        for x in range(width):
            r, g, b, _ = pixels[x, y]
            if abs(r - key[0]) < 12 and abs(g - key[1]) < 12 and abs(b - key[2]) < 12:
                pixels[x, y] = (0, 0, 0, 0)
    return image


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("sheet", type=pathlib.Path, help="the supplied 2048x2048 state sheet")
    parser.add_argument("--base", required=True, help="the hero's base spritesheet filename in public/resources")
    parser.add_argument("--out", required=True, help="output filename in public/resources, e.g. yuki-states.webp")
    parser.add_argument("--dry-run", action="store_true", help="report the mapping, write nothing")
    args = parser.parse_args()

    base_path = RESOURCES / args.base
    if not base_path.exists():
        return f"base sheet not found: {base_path}" and 2

    gap, art_height = measure_base(base_path)
    baseline_y = CELL - gap
    print(f"base {args.base}: baseline gap {gap}px, median art height {art_height}px")

    source = key_out_background(Image.open(args.sheet))
    if source.size != (CELL * GRID, CELL * GRID):
        return (f"expected a {CELL * GRID}x{CELL * GRID} sheet (4x4 of {CELL}px cells), "
                f"got {source.size[0]}x{source.size[1]}") and 2

    out = Image.new("RGBA", source.size, (0, 0, 0, 0))
    print("\nrow,col | art h x w | gap before -> after | centre")
    for row in range(GRID):
        for col in range(GRID):
            cell = source.crop((col * CELL, row * CELL, (col + 1) * CELL, (row + 1) * CELL))
            box = alpha_bbox(cell)
            if not box:
                print(f"{row},{col} | EMPTY")
                continue
            art = cell.crop(box)
            width, height = art.size
            x = max(0, min(CELL - width, round(CELL / 2 - width / 2)))
            y = max(0, min(CELL - height, baseline_y - height))
            out.paste(art, (col * CELL + x, row * CELL + y), art)
            print(f"{row},{col} | {height:3d}x{width:3d} | {CELL - box[3]:3d} -> {CELL - (y + height):3d} | {x}")
            if height > art_height * 1.25:
                print(f"    ! art is {height}px vs the base sheet's {art_height}px — check the scale")

    if args.dry_run:
        print("\ndry run: nothing written")
        return 0

    target = RESOURCES / args.out
    out.save(target, "WEBP", quality=90, method=4)
    print(f"\nwrote {target.relative_to(RESOURCES.parent.parent)} "
          f"({target.stat().st_size / 1024:.0f}KB)")
    print("next: npm run optimize:assets && npx vitest run")
    return 0


if __name__ == "__main__":
    sys.exit(main())
