# RECORD — the icon BUST wave: every surface replaced (2026-12-29)

Audience: the web + mobile lanes of THIS repo (the monorepo owns the two
icon generators). Shipped in `7b57155`; Web CI green (4m24s), F-Droid
recipe gate green (40s); the live bytes were md5-checked against the
build.

## 1. What the owner ordered

- 2026-12-29: **"100% TOTAL REPLACE ACROSS ALL PLATFORMS, DEVICES,
  EVERYTHING"** — the Modern Robot **BUST** replaces the SU superhero
  render on every icon surface.
- Same day: **"PLEASE BE SURE TO RESPECT BOTH THE ANDROID AND APPLE SAFE
  ZONES … BUT STAY ON THE LARGEST SIZE OF THE RECOMMENDED RANGE, TO
  MAXIMIZE DETAIL RECOGNITION."**
- Same day: the `brand-mark.png` (header/footer inline mark) **follows the
  bust**.
- The bust brief, in the owner's words: **head + chest**, the **cape
  visible on the shoulders**, **both arms down at their sides, nothing
  held**, and the **"SU" must be visible on the chest**.

## 2. The art

| File (media repo) | What it is |
| --- | --- |
| `tools/assets/contextual-icon-bust-v1.png` | the img2img render — `nano-banana-3` 2k, seed `guru-hero-v1.png`, 2048×2048, **$0.054255**, OCR sweep 0 text |
| `tools/assets/icon-modern-bust-cutout-v1.png` | the alpha cutout (border-connected key, bg mode `(16,17,22)`, 55.9% of frame; 19 components kept, 1,785 specks dropped), 1887×1867 |
| `tools/assets/icon-modern-bust-v3.png` | **the canon the generators read** — rect `(250,0,1770,1800)` = antenna + head + shoulders + cape collar + upper chest; shield whole; 0 px cut left/right |

The shield sits at render `x 665-1383, y 1405-1932`; an earlier rect that
stopped at cutout `y 1300` clipped it, which is why the canon runs to
`y 1800`. Shield legibility: 122 px at 512, 43 px at 180, 7 px at 32,
3 px at 16 — a chest emblem cannot read at tab size, by arithmetic.

## 3. The sizes now in force (largest safe value)

| Surface | Fraction | Measured on the shipped file |
| --- | --- | --- |
| web `icon.svg` / `apple-touch-icon.png` / `brand-mark.png` / iOS AppIcon | **0.80** | iOS 1024 → 0.800 · apple-touch → 0.792 · brand-mark → 0.794 |
| Android adaptive foreground | **0.611** | 432 → 0.609 |
| Android legacy square + round | **0.88** | xxxhdpi → 0.876 |
| Play / listing 512 | **0.80** | → 0.797 |

`AGENTS.md` (Icons paragraph + the brand-identity hard rules) and
`.agents/skills/brand-image/SKILL.md` (rule 4, rule 5, the asset table)
were updated in the same wave — the repo no longer contradicts itself.

## 4. The generator patch (keep it)

Both scripts cropped by colour distance from `#0E0F13`
(`BG=(14,15,19)`, `DIFF=40`, `FG_CUT=12`). On an **RGBA** source that
breaks two ways, both measured:

1. a transparent field composites to `(0,0,0)` — max channel delta 19,
   **above** `FG_CUT=12`, so every clear pixel counted as content and the
   silhouette radius became the full canvas;
2. the bust's dark outline `(36,52,47)` sits at delta 37 — **below**
   `DIFF=40`, so it fell out of the bbox.

Now: `robot_image()` takes the bbox from the **alpha** channel when the
source has one, `content_radius()` reads `alpha > 8` in that case, and
`paste_robot()` pastes **with** the alpha as the mask. The opaque SU
render stays supported as a fallback (`SOURCE_CANDIDATES` order).

## 5. Files written

Web 3 · iOS 9 · Android 20 mipmaps + 2 adaptive XML · 512 listing +
`metadata/com.rootmyandroid/icon.png` + `fastlane/metadata/android/en-US/images/icon.png`
(all three byte-identical) · `apps/android/assets/brand-mark.png` (now
byte-identical to `apps/web/public/brand-mark.png`) · the two generators ·
this record · the admin handoff.

## 6. What is NOT done

- **No binary was rebuilt here** (standing rule: no builds on the
  workstation). The APK and the iOS build pick the new art up on their
  next release build — `android.yml` / `android-preview.yml` are
  `workflow_dispatch`, so a push does not produce one.
- **The admin lane** carries its own re-cut of the favicon:
  `docs/HANDOFF-2026-12-29-ADMIN-icon-modern-bust.md`.
- The pre-existing master Web CI failure before this push (run
  52432593322, the Concierge-header commit) was not touched by this wave.
