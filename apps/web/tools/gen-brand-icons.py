#!/usr/bin/env python3
"""apps/web/tools/gen-brand-icons.py — regenerate the web + iOS brand icons
from the canonical Modern Robot BUST (the media repo's
tools/assets/icon-modern-bust-v3.png — owner order 2026-12-29: the bust
replaces the SU superhero render on EVERY icon surface; RMA_ICON_SRC
overrides the lookup). The bust is an RGBA cutout, so its mask comes from
the alpha channel; the opaque SU render stays supported as a fallback.

Derives:
  - apps/web/public/icon.svg          the site favicon (128 viewBox, the
                                      embedded PNG of the safe master)
  - apps/web/public/apple-touch-icon.png   180x180
  - apps/web/public/brand-mark.png   192x192, transparent cutout (the
                                      header/footer inline mark)
  - apps/ios/ios/RootMyAndroid/Images.xcassets/AppIcon.appiconset/*.png
                                      the 9 AppIcon sizes

SAFE ZONE (owner order 2026-12-27 — the right antenna, the right foot and
the cape were clipped by the circular icons): the metric is the
SILHOUETTE's max radius (the actual content pixels — the sparkles
included), not the bbox diagonal (the bbox corners are empty): the
content's farthest pixel sits at 0.80 of the half-canvas — the maskable
80% safe circle's own boundary, the largest value in the recommended
range (owner order 2026-12-29: stay on the largest safe size to maximise
detail recognition); the Google SERP favicon circle and the iOS squircle
both sit inside it. The Android adaptive icons use the stricter
66dp/108dp rule — see apps/android/tools/gen-launcher-icons.py.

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
                 "tools", "assets", "icon-modern-bust-v3.png"),
    os.path.join(os.path.dirname(REPO), "rootmyandroid-media",
                 "tools", "assets", "hero-superman.jpg"),
    os.path.join(PUBLIC, "img", "hero-su.webp"),   # the pre-migration path
]

BG = (14, 15, 19)          # #0E0F13 brand near-black navy
DIFF = 40                  # strong-diff threshold: body/cape/shield only
FG_CUT = 12                # the transparent cutout's threshold

SAFE_RADIUS = 0.80         # the silhouette's max radius / the half-canvas
                           # (the maskable 80% circle's boundary — the
                           # largest safe value, owner order 2026-12-29)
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
    src = Image.open(source_path())
    if "A" in src.getbands():
        # an alpha cutout (the Modern Robot bust): the mask IS the alpha
        # channel. The colour key cannot be used here — a transparent
        # field composites to near-black, which reads as content.
        im = src.convert("RGBA")
        box = im.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
        return im.crop(box)
    im = src.convert("RGB")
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


def content_radius(robot):
    """The max distance of any content pixel from the crop's center (the
    true silhouette extent — the bbox corners are empty)."""
    px = robot.load()
    w, h = robot.size
    cx, cy = (w - 1) / 2, (h - 1) / 2
    worst = 0.0
    alpha = robot.mode == "RGBA"
    for y in range(h):
        for x in range(w):
            if alpha:
                on = px[x, y][3] > 8
            else:
                r, g, b = px[x, y]
                on = max(abs(r - BG[0]), abs(g - BG[1]),
                         abs(b - BG[2])) > FG_CUT
            if on:
                d = ((x - cx) ** 2 + (y - cy) ** 2) ** 0.5
                if d > worst:
                    worst = d
    return worst


def paste_robot(canvas_size, robot, radius, radius_px=None):
    """Center the robot on a BG tile; the silhouette's max radius (the
    farthest content pixel from the crop's center) = radius * the
    half-canvas (the safe-zone law)."""
    tile = Image.new("RGB", (canvas_size, canvas_size), BG)
    if radius_px is None:
        radius_px = content_radius(robot)
    scale = (canvas_size / 2 * radius) / radius_px
    rw = max(1, int(round(robot.width * scale)))
    rh = max(1, int(round(robot.height * scale)))
    r = robot.resize((rw, rh), Image.LANCZOS)
    pos = ((canvas_size - rw) // 2, (canvas_size - rh) // 2)
    if r.mode == "RGBA":
        tile.paste(r, pos, r)          # the alpha channel is the mask
    else:
        tile.paste(r, pos)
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
        "<!-- apps/web/public/icon.svg — site favicon: the Modern Robot\n"
        "     BUST (owner order 2026-12-29 — total replace on every icon\n"
        "     surface; media repo tools/assets/icon-modern-bust-v3.png,\n"
        "     the img2img render with the SU chest shield in frame).\n"
        "     SAFE ZONE (owner order 2026-12-27): the bust's whole\n"
        "     silhouette (antenna, shoulders, cape) sits inside the 80%\n"
        "     circle — the Google SERP favicon circle and the PWA masks\n"
        "     never clip it. Generated by apps/web/tools/gen-brand-icons.py. -->\n"
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">\n'
        f'  <image width="128" height="128" href="data:image/png;base64,{b64}"/>\n'
        "</svg>\n"
    )
    with open(os.path.join(PUBLIC, "icon.svg"), "w") as f:
        f.write(svg)


def main():
    robot = robot_image()
    rpx = content_radius(robot)
    # the 128 PNG for icon.svg
    small = paste_robot(ICON_SVG_SIZE, robot, SAFE_RADIUS, rpx)
    buf = BytesIO()
    small.save(buf, "PNG", optimize=True)
    write_icon_svg(buf.getvalue())
    # the apple-touch icon
    paste_robot(180, robot, SAFE_RADIUS, rpx).save(
        os.path.join(PUBLIC, "apple-touch-icon.png"), optimize=True)
    # the header/footer inline brand mark (transparent)
    cutout(paste_robot(192, robot, SAFE_RADIUS, rpx)).save(
        os.path.join(PUBLIC, "brand-mark.png"), optimize=True)
    # the iOS AppIcon set
    os.makedirs(IOS, exist_ok=True)
    for name, size in IOS_SIZES:
        paste_robot(size, robot, SAFE_RADIUS, rpx).save(
            os.path.join(IOS, name), optimize=True)
    # verify the containment (the whole silhouette inside the 80% circle)
    for label, size in [("apple-touch 180", 180), ("brand-mark 192", 192),
                        ("ios 1024", 1024)]:
        tile = paste_robot(size, robot, SAFE_RADIUS, rpx)
        print(f"  {label}: content radius {content_radius_fraction(tile):.3f}"
              f" of the half-canvas (target <= {SAFE_RADIUS:.2f})")
    print(f"generated the web + iOS brand icons from "
          f"{robot.size[0]}x{robot.size[1]} robot (source: {source_path()})")


if __name__ == "__main__":
    sys.exit(main())
