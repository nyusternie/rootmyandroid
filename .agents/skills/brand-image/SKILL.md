---
name: brand-image
description: Root My Android brand canon for generated imagery — palette, the two robot characters (SU superhero default, Guardian Angel halo), asset specs and ship procedure. Use together with the generic workspace `image-generation` skill (which owns the nano-gpt API mechanics and gen-image.py) for ANY rootmyandroid site/app image task.
---

# brand-image (rootmyandroid)

Engine: the workspace-level `image-generation` skill provides `gen-image.py`, verified
nano-gpt model roster, and QA doctrine. This file is the PROJECT layer: what to draw.

**Engine routing (owner ruling 2026-12-22):** brand/site art renders on the
MEDIA team's DEDICATED NanoGPT account — the key lives at
`apecsdev:~/.config/rootmyandroid/nanogpt.env` (rule 11 location, mode 600).
`apps/web/tools/gen-image.py` reads `NANOGPT_API_KEY` from the process env
BEFORE the pi auth store; the sanctioned invocation pipes the key from the
VM (`ssh apecsdev cat ~/.config/rootmyandroid/nanogpt.env | launcher`) —
never copied to the workstation, never on disk, never in git. The web lane's
own pi-login key measured $0.0011 on 2026-12-22 (drained by a probe render)
and is NOT the art budget. Model note: the roster lists
`gemini-3-pro-image-preview` but the /images/generations endpoint 400s on
it (measured 2026-12-22) — renders run on the default
`google/gemini-nano-banana-3`, the same Gemini-3 image family ($0.036
per 1200x630 card).

## Brand tokens (owner-set, 2026-11-04)

- **NO WINGS, EVER (owner order 2026-12-27, asked twice): the winged
  robot is purged from every platform — only the Superman-CAPE render is
  the brand mark (web favicon/header/footer + the app header all carry
  brand-mark.png). A winged glyph on any new surface is a regression.
- **Robot body: ANDROID GREEN `#3DDC84`** — owner: "ALL ROBOTS GREEN! THAT IS ANDROID!"
  (Legacy blue `#3D9DF2` robots are superseded; legacy root-tendril art is retired.)
- Cape red `#E23A3A`; chest shield: yellow diamond `#F7D154` with bold red letters "SU".
- Halo gold `#EDA537` (the Guardian Angel's halo + the `/pricing` level badges only).
- Background near-black navy `#0E0F13`; headline white `#EAF1FA`; the word "FULL" and the
  URL line in sky blue `#3D9DF2` / dim `#8AB8E8` (site accent stays blue; only robots are green).

## Character canon (owner-set 2026-11-04; "Guru Daemon" renamed **The Guru** 2026-11-05, renamed **Colonel Rewt** 2026-11-07, renamed **Colonel Su** 2026-11-08, renamed **Colonel Soo** 2026-12-24 (owner order; "Colonel" = kernel, the original "Su" = superuser "kernel root" play lives on in the SU emblem letters)

1. **SU superhero — the Root My Android DEFAULT robot** (OG card, landing
   hero; the ICON surfaces are the Modern Robot BUST — see rule 4). Green
   body, red cape, yellow diamond chest shield with red "SU"
   (= superuser; also sidesteps DC's 'S' trademark). NO halo. Canon prompt:
   `references/su-mascot-prompt.txt`.
1b. **Colonel Soo — the Rootz Pro tools robot** (Terminal Editor, Log
   Analysis). OWNER-APPROVED CHARACTER (2026-11-04): a wise OLD robot — white beard,
   round eyeglasses, dark charcoal monk robe hex #1A1D24 with terminal-green trim,
   green head/hands, NO halo, NO cape — holding a slim staff topped with the yellow
   diamond SU emblem (red letters, matches the SU superhero's chest shield). Canonical
   render `img/brand/colonel-soo-staff.webp` — 2027-01-01 MODERN MAKEOVER (Modern
   Robot style, img2img seed `guru-hero-v1.png`), source `the media repo (nyusternie/rootmyandroid-media, tools/assets/)modern-makeover-colonel-soo-staff-v1.png`
   + prompt `colonel-soo-staff-makeover-v1.txt` (pre-makeover source
   `colonel-soo-staff-su.jpg` banked; red-isolation OCR-verified 'SU'). Rejected:
   circuit-robe variant, '>' staff glyph. SU fronted the product interim (ended 2026-11-04).
2. **Guardian Angel — the Guardian Angel monitoring product robot.** Green body, thin
   golden halo, NO cape. Canon prompt: `references/guardian-angel-prompt.txt`.
3. **Sage / The Elder / Hazel / Qwen — the AI assistant personas** (default Guru /
   escalation Guru / free CS agent / local LLM). **OWNER ORDER 2027-01-01 — the
   Cyberpunk 2077 cyborg makeover (SUPERSEDES the 2026-11-08 green-robot canon for
   these avatars):** "CYBERPUNK 2077 THEME FOR ALL PERSONAS", "DO NOT MAKE THE
   PERSONAS LOOK LIKE REAL PEOPLE — THEY SHOULD LOOK LIKE CYBORGS, WITH
   ETHNICITIES", "I DO NOT WANT PHOTOREALISTIC", fresh text-only concepts. 1:1
   bust, stylized Cyberpunk 2077 video-game concept-art cyborgs, no cape, no halo,
   no text. Canonical renders (512x512 webp q88, live 2027-01-01):
   **Sage** = young East Asian man cyborg (cyan optic lens, temple neural plate,
   navy hoodie with neon circuit trim) — `img/personas/sage.webp`, source
   `the media repo (nyusternie/rootmyandroid-media, tools/assets/)sage-avatar-v2.{png,txt}`.
   **The Elder** = Indian elderly spiritual-guru cyborg (silver-white bun with
   metal hairpins, half-moon holographic glasses, glowing bindi sensor, saffron
   circuit-trace shawl, glowing rudraksha beads) — `img/personas/the-elder.webp`,
   source `the media repo (nyusternie/rootmyandroid-media, tools/assets/)the-elder-avatar-v5.{png,txt}`.
   **Hazel** = young Black woman cyborg (amber optic lens, chrome cheekbone plate,
   ear implant with boom mic, amber cardigan with neon circuit trim) —
   `img/personas/hazel.webp`, source
   `the media repo (nyusternie/rootmyandroid-media, tools/assets/)hazel-avatar-v2.{png,txt}`.
   All three OCR-verified text-free; visually distinct from each other and from
   Colonel Soo. **Qwen** = the OFFICIAL Qwen3 logo, hosted by us under
   `/img/agency/` (owner order: "just use the OFFICIAL LOGO" + "host the BRANDED
   MODELS"; ICON ONLY — owner order 2027-01-01: "the Qwen logo needs to be
   ICON ONLY / NO WORDS"): `img/agency/qwen.webp` (512x512 avatar tile) +
   `img/agency/qwen-logo.png` (996x986 RGBA icon mark only, no wordmark; the
   full official logo is banked at `tools/assets/qwen-logo-full.png` in the
   media repo, not deployed). The pre-makeover `img/brand/{sage,the-elder,hazel}.webp` files remain
   live until the client switch lands — wiring brief
   `docs/HANDOFF-2027-01-01-PERSONA-MAKEOVER.md`. (The old 2026-11-08 canon:
   green bodies, Sage young man in navy hoodie `#1A1D24`, The Elder old woman in
   sky-blue `#3D9DF2` shawl, Hazel hazel-brown hair `#8B5A2B` + amber cardigan
   `#F59E0B` — superseded for the avatars by the 2027-01-01 cyborg set.)
   Wardrobe studies published under `/img/brand/`: hooded robe, swaddle blanket,
   baby-in-diaper (`guardian-{robe,blanket,baby}.webp`); the toga was owner-REJECTED
   (deleted 2026-11-04).
3. Halo rings (1/2) are the Guardian Angel level badges on `/pricing`
   (Lite/Pro) — level marks, not mascots. Rootz Pro carries the Colonel
   Su robot instead of a halo badge.
4. **App icons are the Modern Robot BUST** (owner order 2026-12-29 —
   supersedes the FULL-BODY rule for icon surfaces ONLY): head + chest,
   both arms down and hands empty, the cape over both shoulders, the SU
   chest shield in frame. The old objection still binds in spirit — a
   head floating with no body is wrong; a bust carries shoulders + chest.
   Source: the media repo's `tools/assets/icon-modern-bust-v3.png` (an
   RGBA cutout — the mask comes from the alpha channel, never the colour
   key). Banner/hero art stays full-body per the style law.
5. **THE ICON SAFE ZONE (owner order 2026-12-27 — the right antenna, the
   right foot and the cape were clipped by the circular icons; refined the
   same day: the bbox metric wasted the empty bbox corners, so the metric
   is the SILHOUETTE's max radius — every content pixel, the sparkles
   included).** The content's farthest pixel sits at the stated fraction
   of the half-canvas: the Android adaptive foreground = **0.611** (the
   66dp safe zone of the 108dp canvas exactly — the binding spec; 72dp
   is the visible viewport); the legacy square/round mipmaps = **0.88**
   (the round mask is the full inscribed circle at 1.0 — a 12% margin);
   the Play 512 = **0.80**; the web icon.svg / apple-touch / brand-mark
   and the iOS AppIcon set = **0.80** (the maskable 80% safe circle's own
   boundary; the Google SERP favicon circle and the iOS squircle sit
   inside it). Owner order 2026-12-29: stay on the LARGEST value of each
   recommended range to maximise detail recognition. Generators (never
   hand-tune the PNGs):
   `apps/android/tools/gen-launcher-icons.py` and
   `apps/web/tools/gen-brand-icons.py` — both read the media repo's
   `tools/assets/hero-superman.jpg` (the 2026-12-23 migration moved the
   bytes there; `RMA_ICON_SRC` overrides).

## Asset specs + pipelines (match what's live)

| Asset | Size | Format | Pipeline |
|---|---|---|---|
| `media.rootmyandroid.com/og-image.png` | 1200x630 | PNG optimize | full-art wide prompt (1.91:1, headline+URL rendered by model) → center-crop exact. Canonical = SU robot |
| `media.rootmyandroid.com/img/brand/og-variant-N-*.png` | 1200x630 | PNG | review shelf, unlinked pages |
| `media.rootmyandroid.com/img/hero-su.webp` | 880x880 | webp q84 | square SU prompt → center-crop → resize |
| `public/apple-touch-icon.png` | 180x180 | PNG | `apps/web/tools/gen-brand-icons.py` — the Modern Robot bust, the silhouette max radius at 0.80 of the half-canvas, on the #0E0F13 tile |
| `public/icon.svg` | 128 viewBox | SVG | `apps/web/tools/gen-brand-icons.py` — the 128px safe-master PNG embedded as base64 (the silhouette at 0.80 of the half-canvas); NOT a hand-drawn vector |
| `public/brand-mark.png` | 192x192 | PNG (RGBA) | `apps/web/tools/gen-brand-icons.py` — the transparent cutout of the safe master (the header/footer inline mark at 24/48 px, and the app header) |
| `apps/android/.../res/mipmap-*/ic_launcher{,_round}.png` | 48–192 | PNG | `apps/android/tools/gen-launcher-icons.py` — the silhouette max radius = 0.88 of the half-canvas (the round mask's full circle + margin) |
| `apps/android/.../res/mipmap-*/ic_launcher_{foreground,background}.png` | 108–432 | PNG | the same generator — foreground = the robot inside the 66dp safe zone (the silhouette at 0.611), background = the solid #0E0F13 |
| `apps/android/.../metadata/com.rootmyandroid/icon.png` + the Play listing icon | 512x512 | PNG | the same generator — the silhouette max radius = 0.80 (the Play's circular masks) |
| `apps/ios/.../AppIcon.appiconset/*.png` | 20–1024 | PNG | `apps/web/tools/gen-brand-icons.py` — the silhouette max radius = 0.80 (the iOS squircle) |
| `media.rootmyandroid.com/img/brand/guardian-angel.webp` | 512x512 | webp q88 | square Guardian prompt → resize |
| `media.rootmyandroid.com/img/personas/{sage,the-elder,hazel}.webp` | 512x512 | webp q88 | 2027-01-01 Cyberpunk 2077 cyborg makeover; sources `tools/assets/{sage-avatar-v2,the-elder-avatar-v5,hazel-avatar-v2}.{png,txt}` (media repo); generator `tools/assets/gen-persona.sh` |
| `media.rootmyandroid.com/img/agency/qwen.webp` + `qwen-logo.png` | 512x512 webp q88 / 996x986 PNG | the official Qwen3 logo, ICON ONLY (no words; cropped from the official logo; avatar tile = icon on `#0E0F13`; full official logo banked at `tools/assets/qwen-logo-full.png`) |
| `media.rootmyandroid.com/img/badge-guardian-{lite,pro}.webp` | 256x256 | webp q92 | PIL ring overlays (`apps/web/tools/gen-guardian-badges.py`) — RETIRED from the pricing cards 2026-12-22 (the 12-17 makeover had retired them for SVG shields; a 'Lite'/'LITE' case bug kept them live until the case was fixed; the owner then ordered NEW character art) |
| `media.rootmyandroid.com/img/brand/guardian-card-{lite,pro}.webp` | 512x512 | webp q92 | the PRICING-card Guardian character art — 2027-01-01 MODERN MAKEOVER (Modern Robot style, img2img seed `guru-hero-v1.png`; owner order 2026-12-22: "generate NEW graphics, the cards MUST be symmetrical"): ONE golden halo (LITE) / TWO stacked (PRO), NO cape, NO shield, navy `#0E0F13` bg; OCR text-free; all four pricing cards ship the SAME 256px `<img class="app-badge">`; sources `tools/assets/modern-makeover-guardian-card-lite-v1.png` + `tools/assets/modern-makeover-guardian-card-pro-v2-v1.png` + prompts `guardian-card-lite-makeover-v1.txt` + `guardian-card-pro-makeover-v2.txt` (PRO v2 = two stacked golden halo rings + glowing golden lightning bolt chest emblem + golden energy arcs + warm golden rim light, owner order 2027-01-01; PRO v1 stays banked; pre-makeover sources `guardian-card-{lite,pro}.{jpg,txt}` banked) |
| `media.rootmyandroid.com/img/guides/<slug>.png` | 1200x630 | PNG | per-GUIDE cards — the og-device family extended (2026-12-22, admin handoff web-guide-makeover): `tools/assets/og-guide-batch.sh` + `og-guide-prompt.txt` + `og-batch-guides.txt` manifest (`slug|Title|scene`); renders on the MEDIA team's dedicated NanoGPT account (see Engine note); every card OCR-verifies "rootmyandroid.com"; wired as the visible hero art + og:image on every guide page + thumbnails on the /guides index |
| `media.rootmyandroid.com/img/guides/rooted-success.png` | 1200x630 | PNG | the fixed success-state card ("ROOTED." + the robot triumphant) — `og-guide-success-prompt.txt`, same batch; renders before the upsell on procedure guides. MEASURED LESSON: the first render OCR-FLAGGED (no URL read) — a re-render cleared it; an OCR-FLAG is a re-render/review gate, never ship it uncleared |

- Source arts (jpg) for every published raster live in `the media repo (nyusternie/rootmyandroid-media, tools/assets/)` — commit
  them so derivatives/reruns are free. Fallback local compositor: `apps/web/tools/gen-og-image.py`
  (Inter font, `apps/web/tools/fonts/`) — fallback only; the model renders typography.
- Headline for OG posters is the landing H1 verbatim: "Unlock the FULL power of your
  Android phone." + "rootmyandroid.com" subline.

## Ship procedure

Web lane standing flow (amended 2026-12-22 — the PR/branch step is gone; the
repo ships master-push + Web CI): commit → push master → CI green → verify
live (sha256 hash-compare each asset, expect 200 + MATCH) → report ALL
links (canonical + variants) and per-image costs. The owner reviews every
art-bearing page live; a re-roll is one batch command per card.
Open question parked: `/rootz` page art (`hero.webp`, roots+padlock) — topical exception,
owner has not called it.
