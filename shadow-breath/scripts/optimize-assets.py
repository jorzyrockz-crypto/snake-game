#!/usr/bin/env python3
"""Optimize the WebPs in public/resources.

Desktop passes (unchanged behaviour, full resolution):
1. Lossless (VP8L) files — replaced whenever the lossy q90 version is smaller.
2. Oversized lossy files (>1MB) that were encoded at very high quality —
   replaced only when q90 saves at least 15%, which makes the pass idempotent
   (already-q90 files are untouched, so repeated runs never accumulate
   generation loss).

Lossless/high-quality WebPs are 2-4x larger and slower to decode than q90
at visually identical quality for game art (verified by side-by-side
crops). Alpha is preserved throughout.

Mobile pass (the ``*-mobile.webp`` phone variants only):
3. Every ``*-mobile.webp`` is **regenerated from its full-resolution desktop
   source** (never re-encoded from the mobile file itself, so repeated runs
   cannot compound generation loss), downscaled with Lanczos resampling
   (``Image.Resampling.LANCZOS``) to the mobile file's established size —
   1/2 for sprite atlases (2048² -> 1024²), 2/3 for backdrops — and encoded
   at WebP quality 80 with ``method=6``. q80 at the mobile size keeps anime
   linework sharp while the smaller dimensions cut decoded RGBA RAM by
   ~75% (1/2 atlases) and file size noticeably versus the old q90 encodes.
   Desktop files are never touched by this pass, so High/Ultra visuals on
   desktop are unchanged. A mobile file whose bytes already match the fresh
   encode is left alone, keeping the script idempotent.

Usage:  npm run optimize:assets     (or: python3 scripts/optimize-assets.py)
Requires Pillow (`pip install pillow`). Test guards fail if a lossless or
>2MB WebP sneaks back into public/resources.
"""
import pathlib

from PIL import Image

RESOURCES = pathlib.Path(__file__).resolve().parent.parent / "public" / "resources"

MOBILE_SUFFIX = "-mobile.webp"


def is_lossless(path: pathlib.Path) -> bool:
    with open(path, "rb") as fh:
        return fh.read(16)[12:16] == b"VP8L"


def _js_round(value: float) -> int:
    """Match JS Math.round for positive values (Python rounds .5 to even)."""
    return int(value + 0.5)


def mobile_source_path(mobile_path: pathlib.Path) -> pathlib.Path:
    """`boss-1-shrine-backdrop-mobile.webp` -> `boss-1-shrine-backdrop.webp`."""
    return mobile_path.with_name(mobile_path.name[: -len(MOBILE_SUFFIX)] + ".webp")


def mobile_target_size(
    source_size: tuple[int, int],
    existing_size: tuple[int, int] | None,
    mobile_path: pathlib.Path,
) -> tuple[int, int]:
    """Established mobile dimensions for a variant.

    An existing mobile file's size is the contract the runtime validates
    against (see `registerAtlas`/`registerBackdrop` in assets.ts), so it is
    preserved verbatim. Only a not-yet-created variant falls back to the
    classification rule: 2/3 for backdrops, 1/2 for sprite atlases.
    """
    if existing_size is not None:
        return existing_size
    stem = mobile_path.name[: -len(MOBILE_SUFFIX)]
    if "backdrop" in stem or stem.endswith("-bg"):
        return (_js_round(source_size[0] * 2 / 3), _js_round(source_size[1] * 2 / 3))
    return (_js_round(source_size[0] / 2), _js_round(source_size[1] / 2))


def regenerate_mobile_variant(mobile_path: pathlib.Path) -> tuple[int, int] | None:
    """Rebuild one ``*-mobile.webp`` from its full-res source at q80/method=6.

    Returns (old_bytes, new_bytes) when the file was rewritten, else None
    (already up to date, or no full-res source to regenerate from).
    """
    source_path = mobile_source_path(mobile_path)
    if not source_path.exists():
        print(f"skipped (no full-res source): {mobile_path.name}")
        return None

    existing_size = None
    old_size = 0
    if mobile_path.exists():
        old_size = mobile_path.stat().st_size
        with Image.open(mobile_path) as existing:
            existing_size = existing.size

    with Image.open(source_path) as source:
        source.load()
        if source.mode == "P":
            source = source.convert("RGBA")
        target = mobile_target_size(source.size, existing_size, mobile_path)
        resized = source.resize(target, Image.Resampling.LANCZOS)

    tmp = mobile_path.with_suffix(".tmp.webp")
    resized.save(tmp, "WEBP", quality=80, method=6)
    try:
        with Image.open(tmp) as check:
            assert check.size == target, f"dimensions changed for {mobile_path.name}"
        # Idempotency: a variant that already matches the fresh encode is
        # left untouched, so rerunning never churns files (or re-encodes
        # an already-q80 mobile file from anything but the desktop source).
        if mobile_path.exists() and tmp.read_bytes() == mobile_path.read_bytes():
            return None
        new_size = tmp.stat().st_size
        tmp.replace(mobile_path)
        return (old_size, new_size)
    finally:
        if tmp.exists():
            tmp.unlink()


def main() -> None:
    converted = []
    for path in sorted(RESOURCES.rglob("*.webp")):
        # Mobile variants are rebuilt from their full-res sources by the
        # mobile pass below — never same-dimension q90 re-encodes of
        # themselves (that would compound generation loss run over run).
        if path.name.endswith(MOBILE_SUFFIX):
            continue
        lossless = is_lossless(path)
        oversized_lossy = (
            not lossless
            and path.stat().st_size > 1_000_000
        )
        if not lossless and not oversized_lossy:
            continue
        with Image.open(path) as image:
            image.load()
            tmp = path.with_suffix(".tmp.webp")
            image.save(tmp, "WEBP", quality=90, method=4)
            check_size = image.size
        with Image.open(tmp) as check:
            assert check.size == check_size, f"dimensions changed for {path.name}"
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
        print(f"\nconverted {len(converted)} desktop files: {before:.1f}MB -> {after:.1f}MB (saved {before - after:.1f}MB)")
    else:
        print("nothing to do — all desktop WebPs already at q90")

    # Mobile pass: regenerate every phone variant from its full-res source.
    mobile_converted = []
    for path in sorted(RESOURCES.rglob(f"*{MOBILE_SUFFIX}")):
        result = regenerate_mobile_variant(path)
        if result is not None:
            old_size, new_size = result
            mobile_converted.append(result)
            print(f"{path.name}: {old_size / 1e6:.2f}MB -> {new_size / 1e6:.2f}MB")
    if mobile_converted:
        before = sum(c[0] for c in mobile_converted) / 1e6
        after = sum(c[1] for c in mobile_converted) / 1e6
        print(f"\nregenerated {len(mobile_converted)} mobile files: {before:.1f}MB -> {after:.1f}MB (saved {before - after:.1f}MB)")
    else:
        print("nothing to do — all mobile WebPs already at q80")


if __name__ == "__main__":
    main()
