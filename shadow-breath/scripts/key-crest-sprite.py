#!/usr/bin/env python3
"""Key a crest off a flat black plate and turn it into a soft cut-out.

Generated crest art arrives square and opaque: the emblem sits on a solid black
plate (crest-abyss was a 2048x2048 RGB WebP, alpha 255 everywhere). Dropped into
the Story grid it draws as a black card, and the unlock overlay only got away with
it because its backdrop is dark too.

The plate cannot be keyed by luminance alone — the crest's own wings, hafts and
shadowed gold are nearly as black as the plate, and a luminance ramp turns them
translucent. So the plate is found by *connectivity*: near-black pixels reachable
from the border are plate; near-black pixels enclosed by the emblem are art. The
mask is computed on a downscaled copy (a 2048² border flood fill in pure Python is
slow) and upscaled as a soft matte, which doubles as the edge feather.

Output matches the other UI crests (crest-hell, crest-normal): an RGBA cut-out,
trimmed to its own content, alpha intact.

Usage:
    python3 scripts/key-crest-sprite.py art/crest-abyss-source.png \\
        --out public/resources/ui/crest-abyss.webp

    # see what it would do without writing
    python3 scripts/key-crest-sprite.py <src> --out <dst> --dry-run

After writing, run `node scripts/generate-sw-manifest.mjs` and
`npm run optimize:assets`.
"""
from __future__ import annotations

import argparse
import pathlib

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

RESOURCES = pathlib.Path(__file__).resolve().parent.parent / "public" / "resources"

WORK = 512          # resolution the connectivity mask is solved at
PLATE_MAX = 60      # max(r,g,b) at or below this counts as "could be plate"
TARGET = 640        # longest edge of the written crest
PAD = 0.03          # padding around trimmed content, as a fraction of the edge
QUALITY = 88


def plate_mask(rgb: Image.Image) -> Image.Image:
    """0 = plate-reachable-from-border, 255 = keep."""
    small = rgb.convert("RGB").resize((WORK, WORK), Image.LANCZOS)
    arr = np.asarray(small).max(axis=2)
    # Candidate plate: 0. Everything else (and the flood fill's own mark, 128)
    # stays untouched, so the fill can never leak into the emblem.
    # `.copy()` matters: Pillow 13 refuses to write through an image that was
    # built from a numpy buffer, and `floodfill` then silently fills nothing.
    mask = Image.fromarray(np.where(arr <= PLATE_MAX, 0, 255).astype(np.uint8), "L").copy()
    for x in range(WORK):
        for y in (0, WORK - 1):
            if mask.getpixel((x, y)) == 0:
                ImageDraw.floodfill(mask, (x, y), 128, thresh=0)
    for y in range(WORK):
        for x in (0, WORK - 1):
            if mask.getpixel((x, y)) == 0:
                ImageDraw.floodfill(mask, (x, y), 128, thresh=0)
    keep = np.asarray(mask)
    alpha = np.where(keep == 128, 0, 255).astype(np.uint8)
    out = Image.fromarray(alpha, "L").filter(ImageFilter.GaussianBlur(WORK / 512))
    return out


def key_plate(image: Image.Image) -> Image.Image:
    rgb = image.convert("RGB")
    rgba = np.asarray(rgb).copy()

    matte = plate_mask(rgb).resize(rgb.size, Image.BILINEAR)
    alpha = np.asarray(matte).astype(np.float32) / 255.0

    # Dark plate fringe: at the boundary the plate's own edge is dimmer than the
    # emblem, so pull the matte toward the luminance ramp instead of cutting a
    # hard line through glowing lightning.
    lum = np.asarray(rgb.convert("L")).astype(np.float32)
    ramp = np.clip(lum / 48.0, 0.0, 1.0)
    edge = (alpha > 0.02) & (alpha < 0.98)
    alpha[edge] *= ramp[edge]

    a8 = np.round(np.clip(alpha, 0.0, 1.0) * 255).astype(np.uint8)
    return Image.fromarray(np.dstack([rgba, a8]), "RGBA")


def trim(image: Image.Image) -> Image.Image:
    bbox = image.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
    if not bbox:
        return image
    image = image.crop(bbox)
    side = max(image.size)
    pad = int(round(side * PAD))
    canvas = Image.new("RGBA", (side + pad * 2, side + pad * 2), (0, 0, 0, 0))
    canvas.paste(image, ((canvas.width - image.width) // 2, (canvas.height - image.height) // 2))
    return canvas


def resize_premultiplied(image: Image.Image, size: int) -> Image.Image:
    """Lanczos downscale without the black halo plain RGBA resizing adds."""
    if max(image.size) <= size:
        return image
    scale = size / max(image.size)
    target = (max(1, round(image.width * scale)), max(1, round(image.height * scale)))
    arr = np.asarray(image).astype(np.float32)
    a = arr[..., 3:4] / 255.0
    pm = np.concatenate([arr[..., :3] * a, arr[..., 3:4]], axis=2).astype(np.uint8)
    pm_img = Image.fromarray(pm, "RGBA").resize(target, Image.LANCZOS)
    out = np.asarray(pm_img).astype(np.float32)
    alpha = out[..., 3:4]
    safe = np.where(alpha > 0, alpha / 255.0, 1.0)
    rgb = np.clip(out[..., :3] / safe, 0, 255)
    return Image.fromarray(
        np.concatenate([rgb, alpha], axis=2).round().astype(np.uint8), "RGBA"
    )


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", help="plate image (PNG/WebP) with an opaque backdrop")
    parser.add_argument("--out", required=True, help="destination .webp")
    parser.add_argument("--target", type=int, default=TARGET)
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    src = pathlib.Path(args.source)
    dst = pathlib.Path(args.out)
    image = Image.open(src)
    keyed = key_plate(image)
    trimmed = trim(keyed)
    final = resize_premultiplied(trimmed, args.target)

    # Zero the RGB under fully transparent texels so downscaling elsewhere cannot
    # pull plate black into the edge.
    arr = np.asarray(final).copy()
    arr[arr[..., 3] < 6] = 0
    final = Image.fromarray(arr, "RGBA")

    print(f"{src.name}: {image.size[0]}x{image.size[1]} -> {final.size[0]}x{final.size[1]} RGBA")

    if args.dry_run:
        return

    dst.parent.mkdir(parents=True, exist_ok=True)
    final.save(dst, "WEBP", quality=QUALITY, method=6, alpha_quality=100)
    print(f"wrote {dst} ({dst.stat().st_size / 1024:.0f} KB)")


if __name__ == "__main__":
    main()
