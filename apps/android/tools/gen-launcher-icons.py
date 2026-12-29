#!/usr/bin/env python3
"""apps/android/tools/gen-launcher-icons.py — generate the launcher icon set
for the Root My Android Android edition from the canonical Modern Robot
BUST (the media repo's tools/assets/icon-modern-bust-v3.png — owner order
2026-12-29: the bust replaces the SU superhero render on EVERY icon
surface, superseding the full-body rule for icons). The bust is an RGBA
cutout, so its mask comes from the alpha channel; the opaque SU render
stays supported as a fallback.

Derives (no typography — the bust carries the rendered SU chest shield):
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
metric is the SILHOUETTE's max radius (the actual content pixels — the
sparkles included), not the bbox diagonal (the bbox corners are empty and
wasted ~17% of the safe zone): the content's farthest pixel sits at the
stated fraction of the half-canvas:
  - adaptive foreground: 0.611 (the 66dp safe zone of the 108dp canvas —
    the spec's own boundary, the largest safe value; owner order
    2026-12-29: stay on the largest safe size to maximise detail)
  - legacy square + round: 0.88 (the round mask is the full inscribed
    circle at 1.0 — a 12% margin)
  - the 512 listing icon: 0.80 (the Play surfaces mask it circularly —
    the maskable 80% boundary)

Robot extraction: tight bbox over pixels that differ strongly from the
#0E0F13 background (bright body/cape/shield only — dim sparkles excluded
from the bbox), then scaled so the silhouette's max radius (every content
pixel, the sparkles included) is the per-tile fraction of the half-canvas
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
                 "tools", "assets", "icon-modern-bust-v3.png"),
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

LEGACY_RADIUS = 0.88        # the round mask's full circle at 1.0 — 12% margin
ADAPTIVE_RADIUS = 0.611     # the 66dp safe zone of the 108dp canvas exactly
LISTING_RADIUS = 0.80       # the Play surfaces' circular masks (80% boundary)


def source_path():
    env = os.environ.get("RMA_ICON_SRC")
    if env:
        return env
    for p in SOURCE_CANDIDATES:
        if os.path.exists(p):
            return p
    sys.exit("gen-launcher-icons: no render source found (set RMA_ICON_SRC)")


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


def round_mask(tile):
    m = Image.new("L", tile.size, 0)
    ImageDraw.Draw(m).ellipse((0, 0, tile.size[0] - 1, tile.size[1] - 1),
                              fill=255)
    out = Image.new("RGBA", tile.size)
    out.paste(tile, (0, 0), m)
    return out


def main():
    robot = robot_image()
    rpx = content_radius(robot)
    n = 0
    for dpi, size in LEGACY.items():
        d = os.path.join(RES, f"mipmap-{dpi}")
        os.makedirs(d, exist_ok=True)
        sq = paste_robot(size, robot, LEGACY_RADIUS, rpx)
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
        fg = paste_robot(size, robot, ADAPTIVE_RADIUS, rpx)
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
    hi = paste_robot(512, robot, LISTING_RADIUS, rpx)
    hi.save(os.path.join(icon512, "icon.png"), optimize=True)
    hi.save(os.path.join(FDMETA, "icon.png"), optimize=True)
    n += 1
    print(f"generated {n} files from {robot.size[0]}x{robot.size[1]} robot "
          f"(source: {source_path()})")


if __name__ == "__main__":
    sys.exit(main())
