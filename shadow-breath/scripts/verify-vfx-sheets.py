#!/usr/bin/env python3
"""Verify Lord 1 (Kurokage) VFX sheets against the contract the renderer expects.

The renderer slices each VFX sheet as a 4x4 grid of 512px cells out of a
2048x2048 canvas and composites it with `screen` (skills) / `lighter`
(projectiles), i.e. it expects art painted on an opaque #000000 matte where
black reads as transparent.

This checks, per sheet:
  * exists at public/resources/<file>
  * exactly 2048x2048, 4x4 grid, 512px cells
  * opaque black matte (no alpha, or fully opaque alpha)
  * the 4 corners of every cell are near-black (reported as a warning, not a
    failure: S3/S6 are arena-wide and are authored full-bleed on purpose)
  * an energy curve: telegraph row dimmer than the impact peak, last row fading
  * consecutive frames differ (nothing frozen)

Usage:  python3 scripts/verify-vfx-sheets.py [--quiet]
Requires Pillow (`pip install pillow`).
"""
from __future__ import annotations

import pathlib
import sys

from PIL import Image

RESOURCES = pathlib.Path(__file__).resolve().parent.parent / "public" / "resources"

SIZE = 2048
GRID = 4
CELL = SIZE // GRID

SKILL_SHEETS = [
    ("lord1_s1_iaido.webp", "S1 Severing Iaido"),
    ("lord1_s2_twinflame.webp", "S2 Twin-Flame Edict"),
    ("lord1_s3_tempest.webp", "S3 Tempest Eclipse"),
    ("lord1_s4_miragesilk.webp", "S4 Mirage Silk Snare"),
    ("lord1_s5_decree.webp", "S5 Sovereign's Decree"),
    ("lord1_s6_judgment.webp", "S6 Judgment of the Six Seals"),
    ("lord1_s7_convergence.webp", "S7 Calamity Convergence"),
]

PROJECTILE_SHEETS = [
    ("lord1_proj_crescent.webp", "P1 Crescent Wave"),
    ("lord1_proj_magatama.webp", "P2 Magatama Orb"),
    ("lord1_proj_lance.webp", "P3 Counter Lance"),
]

MINION_PROJECTILE_SHEETS = [
    ("minion-1-acolyte-talisman-projectile-atlas.webp", "Cursed Shrine Acolyte — Cursed Talisman"),
    ("minion2-2-cinder-bell-projectile-atlas.webp", "Cinder Bell Caster — Molten Cinder Orb"),
    ("minion-3-wyrmling-bolt-projectile-atlas.webp", "Storm Wyrmling — Storm Bolt"),
    ("minion-4-herald-bolt-projectile-atlas.webp", "Eclipse Herald — Blood Eclipse Lance"),
    ("minion2-5-lantern-wisp-projectile-atlas.webp", "Shrine Lantern Kitsune — Fox-Fire Wisp"),
    ("minion2-6-weaver-venom-projectile-atlas.webp", "Web-Spinner Weaver — Venom Orb"),
]

MEAN_SCALE = 48
CORNER_PATCH = 12
CORNER_MAX = 10  # mean 0-255 of a 12x12 corner patch on a black matte


def cell_means(image: Image.Image) -> list[list[float]]:
    rows: list[list[float]] = []
    for row in range(GRID):
        means: list[float] = []
        for col in range(GRID):
            cell = image.crop((col * CELL, row * CELL, (col + 1) * CELL, (row + 1) * CELL))
            small = cell.resize((MEAN_SCALE, MEAN_SCALE)).convert("L")
            data = small.tobytes()
            means.append(sum(data) / len(data))
        rows.append(means)
    return rows


def corners_dark(image: Image.Image) -> tuple[bool, float]:
    worst = 0.0
    lum = image.convert("L")
    for row in range(GRID):
        for col in range(GRID):
            x0, y0 = col * CELL, row * CELL
            spots = [
                (x0, y0),
                (x0 + CELL - CORNER_PATCH, y0),
                (x0, y0 + CELL - CORNER_PATCH),
                (x0 + CELL - CORNER_PATCH, y0 + CELL - CORNER_PATCH),
            ]
            for sx, sy in spots:
                patch = lum.crop((sx, sy, sx + CORNER_PATCH, sy + CORNER_PATCH))
                data = patch.tobytes()
                worst = max(worst, sum(data) / len(data))
    return worst <= CORNER_MAX, worst


def frames_differ(image: Image.Image) -> bool:
    cells = []
    for row in range(GRID):
        for col in range(GRID):
            cell = image.crop((col * CELL, row * CELL, (col + 1) * CELL, (row + 1) * CELL))
            cells.append(cell.resize((16, 16)).convert("L").tobytes())
    for i in range(1, len(cells)):
        if cells[i] != cells[i - 1]:
            return True
    return False


def check(file: str, label: str, quiet: bool) -> tuple[list[str], list[str]]:
    problems: list[str] = []
    warnings: list[str] = []
    path = RESOURCES / file
    if not path.exists():
        return [f"missing file: {path}"], []
    with Image.open(path) as raw:
        image = raw.convert("RGBA")
        if image.size != (SIZE, SIZE):
            problems.append(f"size {image.size[0]}x{image.size[1]}, expected {SIZE}x{SIZE}")
        alpha = image.getchannel("A")
        lo, hi = alpha.getextrema()
        if lo != 255:
            problems.append(f"matte is not opaque (alpha min {lo}); paint on solid #000000")
        rgb = image.convert("RGB")
        dark, worst = corners_dark(rgb)
        if not dark:
            warnings.append(
                f"full-bleed cell (worst corner mean {worst:.1f}); fine for arena-wide S3/S6, "
                "but a centered effect would show a square cut edge"
            )
        means = cell_means(rgb)
        telegraph = sum(means[0]) / GRID
        body = sum(sum(means[r]) for r in (1, 2)) / (GRID * 2)
        tail = sum(means[3]) / GRID
        if telegraph > body:
            problems.append(f"telegraph row brighter than the active rows ({telegraph:.1f} > {body:.1f})")
        if tail > body * 1.05:
            problems.append(f"last row does not fade out ({tail:.1f} vs active {body:.1f})")
        if not frames_differ(rgb):
            problems.append("frames are identical across the sheet")
        if not quiet:
            curve = " ".join(f"{m:5.1f}" for row in means for m in row)
            print(f"    brightness (row-major): {curve}")
            print(f"    telegraph {telegraph:5.1f} · active {body:5.1f} · tail {tail:5.1f}")
    return problems, warnings


def main() -> int:
    quiet = "--quiet" in sys.argv
    failures = 0
    for group, sheets in (
        ("Lord 1 skills", SKILL_SHEETS),
        ("Lord 1 projectiles", PROJECTILE_SHEETS),
        ("Minion projectiles", MINION_PROJECTILE_SHEETS),
    ):
        print(f"{group}:")
        for file, label in sheets:
            problems, warnings = check(file, label, quiet)
            status = "OK  " if not problems else "FAIL"
            print(f"  {status} {file:<28} {label}")
            for problem in problems:
                print(f"       ! {problem}")
            for warning in warnings:
                print(f"       ~ {warning}")
            failures += len(problems) > 0
        print()
    if failures:
        print(f"{failures} sheet(s) do not match the renderer contract.")
        return 1
    total = len(SKILL_SHEETS) + len(PROJECTILE_SHEETS) + len(MINION_PROJECTILE_SHEETS)
    print(f"All {total} sheets match the renderer contract.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
