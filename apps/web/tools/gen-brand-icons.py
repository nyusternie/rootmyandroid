#!/usr/bin/env python3
"""apps/web/tools/gen-brand-icons.py — regenerate the web + iOS brand icons
from the canonical SU superhero render (the media repo's
tools/assets/hero-superman.jpg; the 2026-12-23 media migration moved the
bytes there — RMA_ICON_SRC overrides the lookup).

Derives:
  - apps/web/public/icon.svg          the site favicon (128 viewBox, the
                                      embedded PNG of the safe master)
  - apps/web/public/apple-touch-icon.png   180x180
  - apps/web/public/brand-mark.png   192x192, transparent cutout (the
                                      header/footer inline mark)
  - apps/ios/ios/RootMyAndroid/Images.xcassets/AppIcon.appiconset/*.png
                                      the 9 AppIcon sizes

SAFE ZONE (owner order 2026-12-27 — the right antenna, the right foot and
the cape were clipped by the circular icons): the robot's whole silhouette
bbox (antenna + cape + foot) is contained in a circle whose diameter is
80% of the canvas (the maskable web-icon spec; the Google SERP favicon
circle and the iOS squircle both sit inside it). The Android adaptive
icons use the stricter 66dp/108dp rule — see
apps/android/tools/gen-launcher-icons.py.

Usage: python3 apps/web/tools/gen-brand-icons.py
"""
import base64
import os
import sys
from io import BytesIO

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))          # apps/web/tools
ROOT = os.path.dirname(HERE)                                # apps/web
REPO = os.path.dirname(os.path.dirname(ROOT))               # the monorepo
PUBLIC = os.path.join(ROOT, "public")
IOS = os.path.join(REPO, "apps", "ios", "ios", "RootMyAndroid",
                   "Images.xcassets", "AppIcon.appiconset")

SOURCE_CANDIDATES = [
    os.path.join(os.path.dirname(REPO), "rootmyandroid-media",
                 "tools", "assets", "hero-superman.jpg"),
    os.path.join(PUBLIC, "img", "hero-su.webp"),   # the pre-migration path
]

BG = (14, 15, 19)          # #0E0F13 brand near-black navy
DIFF = 40                  # strong-diff threshold: body/cape/shield only
FG_CUT = 12                # the transparent cutout's threshold

SAFE_DIAG = 0.80           # the bbox diagonal as a fraction of the canvas
ICON_SVG_SIZE = 128        # the embedded PNG inside icon.svg

IOS_SIZES = [
    ("icon-20@2x.png", 40), ("icon-20@3x.png", 60),
    ("icon-29@2x.png", 58), ("icon-29@3x.png", 87),
    ("icon-40@2x.png", 80), ("icon-40@3x.png", 120),
    ("icon-60@2x.png", 120), ("icon-60@3x.png", 180),
    ("icon-1024@1x.png", 1024),
]


def source_path():
    env = os.environ.get("RMA_ICON_SRC")
    if env:
        return env
    for p in SOURCE_CANDIDATES:
        if os.path.exists(p):
            return p
    sys.exit("gen-brand-icons: no render source found (set RMA_ICON_SRC)")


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


def cutout(tile):
    """The robot on a transparent bg (the brand-mark)."""
    rgba = Image.new("RGBA", tile.size, (0, 0, 0, 0))
    src = tile.load()
    dst = rgba.load()
    for y in range(tile.size[1]):
        for x in range(tile.size[0]):
            r, g, b = src[x, y]
            if max(abs(r - BG[0]), abs(g - BG[1]), abs(b - BG[2])) > FG_CUT:
                dst[x, y] = (r, g, b, 255)
    return rgba


def content_radius_fraction(tile):
    """The max distance of any non-bg pixel from the center, as a
    fraction of the half-canvas (<= the target fraction proves the
    containment)."""
    src = tile.convert("RGBA").load()
    n = tile.size[0]
    c = (n - 1) / 2
    worst = 0.0
    for y in range(n):
        for x in range(n):
            r, g, b, a = src[x, y]
            if a and max(abs(r - BG[0]), abs(g - BG[1]),
                         abs(b - BG[2])) > FG_CUT:
                d = ((x - c) ** 2 + (y - c) ** 2) ** 0.5 / c
                worst = max(worst, d)
    return worst


def write_icon_svg(png_bytes):
    b64 = base64.b64encode(png_bytes).decode()
    svg = (
        "<!-- apps/web/public/icon.svg — site favicon: the Root My Android\n"
        "     hero (the SU superhero render, media repo\n"
        "     tools/assets/hero-superman.jpg = public/img/hero-su.webp).\n"
        "     SAFE ZONE (owner order 2026-12-27): the robot's whole\n"
        "     silhouette (antenna, cape, foot) sits inside the 80% circle —\n"
        "     the Google SERP favicon circle and the PWA masks never clip\n"
        "     it. Generated by apps/web/tools/gen-brand-icons.py. -->\n"
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">\n'
        f'  <image width="128" height="128" href="data:image/png;base64,{b64}"/>\n'
        "</svg>\n"
    )
    with open(os.path.join(PUBLIC, "icon.svg"), "w") as f:
        f.write(svg)


def main():
    robot = robot_image()
    # the 128 PNG for icon.svg
    small = paste_robot(ICON_SVG_SIZE, robot, SAFE_DIAG)
    buf = BytesIO()
    small.save(buf, "PNG", optimize=True)
    write_icon_svg(buf.getvalue())
    # the apple-touch icon
    paste_robot(180, robot, SAFE_DIAG).save(
        os.path.join(PUBLIC, "apple-touch-icon.png"), optimize=True)
    # the header/footer inline brand mark (transparent)
    cutout(paste_robot(192, robot, SAFE_DIAG)).save(
        os.path.join(PUBLIC, "brand-mark.png"), optimize=True)
    # the iOS AppIcon set
    os.makedirs(IOS, exist_ok=True)
    for name, size in IOS_SIZES:
        paste_robot(size, robot, SAFE_DIAG).save(
            os.path.join(IOS, name), optimize=True)
    # verify the containment (the whole silhouette inside the 80% circle)
    for label, size in [("apple-touch 180", 180), ("brand-mark 192", 192),
                        ("ios 1024", 1024)]:
        tile = paste_robot(size, robot, SAFE_DIAG)
        print(f"  {label}: content radius {content_radius_fraction(tile):.3f}"
              f" of the half-canvas (target <= {SAFE_DIAG:.2f})")
    print(f"generated the web + iOS brand icons from "
          f"{robot.size[0]}x{robot.size[1]} robot (source: {source_path()})")


if __name__ == "__main__":
    sys.exit(main())
