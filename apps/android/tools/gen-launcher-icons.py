#!/usr/bin/env python3
"""apps/android/tools/gen-launcher-icons.py — generate the launcher icon set
for the Root My Android Android edition from the canonical SU superhero
render (the media repo's tools/assets/hero-superman.jpg — the source that
the 2026-12-23 media migration moved out of the monorepo).

Derives (no typography, full-body robot per .agents/skills/brand-image/ —
head-only icons are banned):
  - legacy mipmap ic_launcher.png / ic_launcher_round.png (48..192 px)
  - adaptive layers (mipmap-anydpi-v26 XML + foreground/background PNGs
    108..432 px): foreground = robot inside the 66dp safe zone, background
    = solid brand near-black navy #0E0F13
  - the Triple-T listing icon at 512x512
    (apps/android/metadata/com.rootmyandroid/en-US/icon.png)

SAFE ZONE (owner order 2026-12-27 — the right antenna, the right foot and
the cape were clipped by the circular launcher masks). The Android adaptive
icon spec (108dp canvas, 66dp safe circle = 61.1%, 72dp visible viewport)
is the binding guide; the maskable web-icon spec adds the 80% rule. The
robot's whole silhouette bbox (antenna + cape + foot) is contained in a
circle whose diameter is the stated fraction of the canvas:
  - adaptive foreground: 0.611 (the 66dp safe zone)
  - legacy square + round: 0.90 (the round mask is the full inscribed
    circle; 0.90 leaves a 10%-of-diameter margin)
  - the 512 listing icon: 0.80 (the Play surfaces mask it circularly)

Robot extraction: tight bbox over pixels that differ strongly from the
#0E0F13 background (bright body/cape/shield only — dim sparkles excluded),
then scaled so the bbox DIAGONAL is the per-tile fraction of the canvas
and centered.

Usage: python3 apps/android/tools/gen-launcher-icons.py
       RMA_ICON_SRC=/path/to/render.jpg python3 ...   # explicit source
"""
import os
import sys
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))          # apps/android/tools
ROOT = os.path.dirname(HERE)                                # apps/android
RES = os.path.join(ROOT, "android/app/src/main/res")
TRIPLE_T = os.path.join(ROOT, "android/app/src/fdroid/play/listings/en-US")
FDMETA = os.path.join(ROOT, "metadata/com.rootmyandroid")

# The render source: the media repo's canonical source (the 2026-12-23
# migration moved the bytes there), with the legacy in-repo path as a
# fallback for older checkouts. RMA_ICON_SRC overrides both.
SOURCE_CANDIDATES = [
    os.path.join(ROOT, "..", "..", "..", "rootmyandroid-media",
                 "tools", "assets", "hero-superman.jpg"),
    os.path.join(ROOT, "..", "web", "public", "img", "hero-su.webp"),
]

BG = (14, 15, 19)          # #0E0F13 brand near-black navy
DIFF = 40                  # strong-diff threshold: body/cape/shield only
FG_CUT = 12                # the adaptive foreground's transparency cut

LEGACY = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144,
          "xxxhdpi": 192}
ADAPTIVE = {"mdpi": 108, "hdpi": 162, "xhdpi": 216, "xxhdpi": 324,
            "xxxhdpi": 432}

LEGACY_DIAG = 0.90         # the round mask's full circle, 10% margin
ADAPTIVE_DIAG = 0.611      # the 66dp safe zone of the 108dp canvas
LISTING_DIAG = 0.80        # the Play surfaces' circular masks


def source_path():
    env = os.environ.get("RMA_ICON_SRC")
    if env:
        return env
    for p in SOURCE_CANDIDATES:
        if os.path.exists(p):
            return p
    sys.exit("gen-launcher-icons: no render source found (set RMA_ICON_SRC)")


def robot_image():
    im = Image.open(source_path()).convert("RGB")
    px = im.load()
    w, h = im.size
    xs, ys = [], []
    for y in range(h):
        for x in range(w):
            r, g, b = px[x, y]
            if max(abs(r - BG[0]), abs(g - BG[1]), abs(b - BG[2])) > DIFF:
                xs.append(x)
                ys.append(y)
    box = (min(xs), min(ys), max(xs) + 1, max(ys) + 1)
    return im.crop(box)


def paste_robot(canvas_size, robot, diag_fraction):
    """Center the robot on a BG tile; the robot's bbox DIAGONAL =
    diag_fraction * size (the safe-zone law)."""
    tile = Image.new("RGB", (canvas_size, canvas_size), BG)
    diag = (robot.width ** 2 + robot.height ** 2) ** 0.5
    scale = canvas_size * diag_fraction / diag
    rw = max(1, int(round(robot.width * scale)))
    rh = max(1, int(round(robot.height * scale)))
    r = robot.resize((rw, rh), Image.LANCZOS)
    tile.paste(r, ((canvas_size - rw) // 2, (canvas_size - rh) // 2))
    return tile


def round_mask(tile):
    m = Image.new("L", tile.size, 0)
    ImageDraw.Draw(m).ellipse((0, 0, tile.size[0] - 1, tile.size[1] - 1),
                              fill=255)
    out = Image.new("RGBA", tile.size)
    out.paste(tile, (0, 0), m)
    return out


def main():
    robot = robot_image()
    n = 0
    for dpi, size in LEGACY.items():
        d = os.path.join(RES, f"mipmap-{dpi}")
        os.makedirs(d, exist_ok=True)
        sq = paste_robot(size, robot, LEGACY_DIAG)
        sq.save(os.path.join(d, "ic_launcher.png"), optimize=True)
        round_mask(sq).save(os.path.join(d, "ic_launcher_round.png"),
                            optimize=True)
        n += 2
    for dpi, size in ADAPTIVE.items():
        d = os.path.join(RES, f"mipmap-{dpi}")
        # the background layer is the SOLID brand navy (the robot lives
        # only in the foreground layer)
        Image.new("RGB", (size, size), BG).save(
            os.path.join(d, "ic_launcher_background.png"), optimize=True)
        fg = paste_robot(size, robot, ADAPTIVE_DIAG)
        # adaptive foreground must be transparent outside the robot
        rgba = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        fg_rgb = fg.load()
        rgba_px = rgba.load()
        for y in range(size):
            for x in range(size):
                r, g, b = fg_rgb[x, y]
                if max(abs(r - BG[0]), abs(g - BG[1]), abs(b - BG[2])) > FG_CUT:
                    rgba_px[x, y] = (r, g, b, 255)
        rgba.save(os.path.join(d, "ic_launcher_foreground.png"),
                  optimize=True)
        n += 2
    anydpi = os.path.join(RES, "mipmap-anydpi-v26")
    os.makedirs(anydpi, exist_ok=True)
    for name in ("ic_launcher.xml", "ic_launcher_round.xml"):
        with open(os.path.join(anydpi, name), "w") as f:
            f.write(
                '<?xml version="1.0" encoding="utf-8"?>\n'
                '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n'
                '    <background android:drawable="@mipmap/ic_launcher_background"/>\n'
                '    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>\n'
                '</adaptive-icon>\n')
        n += 1
    icon512 = os.path.join(TRIPLE_T, "graphics", "icon")
    os.makedirs(icon512, exist_ok=True)
    hi = paste_robot(512, robot, LISTING_DIAG)
    hi.save(os.path.join(icon512, "icon.png"), optimize=True)
    hi.save(os.path.join(FDMETA, "icon.png"), optimize=True)
    n += 1
    print(f"generated {n} files from {robot.size[0]}x{robot.size[1]} robot "
          f"(source: {source_path()})")


if __name__ == "__main__":
    sys.exit(main())
