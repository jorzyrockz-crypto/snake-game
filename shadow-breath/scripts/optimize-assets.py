#!/usr/bin/env python3
"""Re-encode lossless (VP8L) WebPs in public/resources as lossy q90 WebPs.

Lossless WebP files are 2-4x larger and slower to decode than lossy at
visually identical quality for game art (verified by side-by-side crops).
Same dimensions, alpha preserved; a file is only replaced when the lossy
version is strictly smaller, so the script is idempotent — running it on
an already-optimized tree is a no-op.

Usage:  npm run optimize:assets     (or: python3 scripts/optimize-assets.py)
Requires Pillow (`pip install pillow`). A test guard fails CI if any
lossless WebP sneaks back into public/resources.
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
        if not is_lossless(path):
            continue
        image = Image.open(path)
        tmp = path.with_suffix(".tmp.webp")
        image.save(tmp, "WEBP", quality=90, method=4)
        check = Image.open(tmp)
        assert check.size == image.size, f"dimensions changed for {path.name}"
        if tmp.stat().st_size < path.stat().st_size:
            print(f"{path.name}: {path.stat().st_size / 1e6:.2f}MB -> {tmp.stat().st_size / 1e6:.2f}MB")
            converted.append((path.stat().st_size, tmp.stat().st_size))
            tmp.replace(path)
        else:
            tmp.unlink()
            print(f"kept (lossy not smaller): {path.name}")
    if converted:
        before = sum(c[0] for c in converted) / 1e6
        after = sum(c[1] for c in converted) / 1e6
        print(f"\nconverted {len(converted)} files: {before:.1f}MB -> {after:.1f}MB (saved {before - after:.1f}MB)")
    else:
        print("nothing to do — no lossless WebPs found")


if __name__ == "__main__":
    main()
