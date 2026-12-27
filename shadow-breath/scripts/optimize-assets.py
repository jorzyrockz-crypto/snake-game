#!/usr/bin/env python3
"""Re-encode WebPs in public/resources at lossy q90 (same dimensions).

Two passes:
1. Lossless (VP8L) files — replaced whenever the lossy version is smaller.
2. Oversized lossy files (>1MB, excluding -mobile phone variants) that were
   encoded at very high quality — replaced only when q90 saves at least
   15%, which makes the pass idempotent (already-q90 files are untouched,
   so repeated runs never accumulate generation loss).

Lossless/high-quality WebPs are 2-4x larger and slower to decode than q90
at visually identical quality for game art (verified by side-by-side
crops). Alpha is preserved throughout.

Usage:  npm run optimize:assets     (or: python3 scripts/optimize-assets.py)
Requires Pillow (`pip install pillow`). Test guards fail if a lossless or
>2MB WebP sneaks back into public/resources.
"""
import pathlib

from PIL import Image

RESOURCES = pathlib.Path(__file__).resolve().parent.parent / "public" / "resources"


def is_lossless(path: pathlib.Path) -> bool:
    with open(path, "rb") as fh:
        return fh.read(16)[12:16] == b"VP8L"


def main() -> None:
    converted = []
    for path in sorted(RESOURCES.rglob("*.webp")):
        lossless = is_lossless(path)
        oversized_lossy = (
            not lossless
            and path.stat().st_size > 1_000_000
            and "-mobile" not in path.name
        )
        if not lossless and not oversized_lossy:
            continue
        image = Image.open(path)
        tmp = path.with_suffix(".tmp.webp")
        image.save(tmp, "WEBP", quality=90, method=4)
        check = Image.open(tmp)
        assert check.size == image.size, f"dimensions changed for {path.name}"
        # Lossless: any saving wins. Lossy: demand >=15% so already-q90
        # files are never pointlessly re-encoded (generation loss).
        threshold = path.stat().st_size if lossless else path.stat().st_size * 0.85
        if tmp.stat().st_size < threshold:
            print(f"{path.name}: {path.stat().st_size / 1e6:.2f}MB -> {tmp.stat().st_size / 1e6:.2f}MB")
            converted.append((path.stat().st_size, tmp.stat().st_size))
            tmp.replace(path)
        else:
            tmp.unlink()
            print(f"kept (q90 not smaller enough): {path.name}")
    if converted:
        before = sum(c[0] for c in converted) / 1e6
        after = sum(c[1] for c in converted) / 1e6
        print(f"\nconverted {len(converted)} files: {before:.1f}MB -> {after:.1f}MB (saved {before - after:.1f}MB)")
    else:
        print("nothing to do — all WebPs already at q90")


if __name__ == "__main__":
    main()
