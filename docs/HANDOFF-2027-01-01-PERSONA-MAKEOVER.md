<!-- docs/HANDOFF-2027-01-01-PERSONA-MAKEOVER.md -->

# HANDOFF 2027-01-01 — the persona makeover (Cyberpunk 2077 cyborgs) + Qwen official logo

Status: **all four persona assets are LIVE on media.rootmyandroid.com** —
the three cyborg personas under the new `/img/personas/` namespace and the
Qwen official logo under its own `/img/agency/` namespace. The monorepo's
client maps still point at the old `/img/brand/*.webp` avatars; this doc is
the wiring brief for the monorepo team. The media lane touched no client
code.

## 1. Owner orders (2027-01-01)

- "I WANT A 'CYBERPUNK 2077' THEME FOR ALL PERSONAS"
- "DO NOT MAKE THE PERSONAS LOOK LIKE REAL PEOPLE — THEY SHOULD LOOK LIKE CYBORGS, WITH ETHNICITIES"
- "I DO NOT WANT PHOTOREALISTIC — REMOVE THAT ENTIRELY FROM THE PROMPT"
- "NEW CONCEPT ENTIRELY — please use a FRESH prompt"
- Qwen: "just use the OFFICIAL LOGO" + "i still want us to host the BRANDED MODELS like https://qianwen-res.oss-accelerate-overseas.aliyuncs.com/logo_qwen3.png"
- One sample at a time; The Elder was accepted at v5.

## 2. The live assets (new namespaces `/img/personas/` + `/img/agency/`)

| Persona | URL | Bytes | md5 | Format |
| --- | --- | --- | --- | --- |
| The Elder | `https://media.rootmyandroid.com/img/personas/the-elder.webp` | 55,892 | `ef2e96810a77b52815894d730fd01cd2` | 512×512 webp q88 |
| Sage | `https://media.rootmyandroid.com/img/personas/sage.webp` | 47,118 | `f0f7dc8f8b499185a3e85333870d112d` | 512×512 webp q88 |
| Hazel | `https://media.rootmyandroid.com/img/personas/hazel.webp` | 55,588 | `a9ce00467440a93e5f52a815c553a206` | 512×512 webp q88 |
| Qwen (avatar tile) | `https://media.rootmyandroid.com/img/agency/qwen-icon.webp` | 10,508 | `a11612bfab0f340a27a95899cdf6a89c` | 512×512 webp q88 (icon-only, 464 px wide on `#0E0F13`) — the app's avatar URL (cache-busted filename 2027-01-01: the old `qwen.webp` URL was first deployed as the full logo WITH words and is immutable-cached on devices; `qwen.webp` stays byte-identical on the host) |
| Qwen (icon-only logo) | `https://media.rootmyandroid.com/img/agency/qwen-logo.png` | 150,058 | `dab7a95763848868c58298376ae0d71b` | 996×986 RGBA PNG (icon mark only, no words) |

- Namespace note (owner order): the Qwen image lives in `/img/agency/` ("just
  for the Qwen image"); the three cyborg personas stay in `/img/personas/`.

- All served with `access-control-allow-origin: *` and
  `cache-control: public, max-age=31536000, immutable` (`public/_headers`
  `/*.webp` + `/*.png`).
- Manifest ledger live: `images.count` **209**, `images.bytes` **76,792,120**.
- The art: The Elder = Indian elderly spiritual-guru cyborg (saffron
  circuit-trace shawl, glowing rudraksha beads, half-moon holographic glasses);
  Sage = young East Asian man cyborg (cyan optic lens, temple neural plate,
  navy hoodie with neon circuit trim); Hazel = young Black woman cyborg (amber
  optic lens, chrome cheekbone plate, ear implant with boom mic, amber
  cardigan with neon circuit trim); Qwen = the official Qwen3 logo, ICON
  ONLY (owner order 2027-01-01: "the Qwen logo needs to be ICON ONLY / NO
  WORDS"): the icon mark cropped from the official logo (x 267–1262,
  y 314–1299 of the 3944×1555 source; no wordmark), avatar tile = the same
  icon centered on `#0E0F13`. The full official logo is banked at
  `tools/assets/qwen-logo-full.png` (not deployed).
- **Old `/img/brand/{sage,the-elder,hazel}.webp` files remain live and
  unchanged** — switch the clients first; do not delete the old files in the
  same change.

## 3. Client wiring (the monorepo changes)

### Web
1. `apps/web/src/scripts/support.ts:134-141` — `GURU_AVATARS`:
   - `sage` → `https://media.rootmyandroid.com/img/personas/sage.webp`
   - `elder` → `https://media.rootmyandroid.com/img/personas/the-elder.webp`
   - `hazel` → `https://media.rootmyandroid.com/img/personas/hazel.webp`
   The monogram fallback (`mono`) and the `onerror` removal stay as-is.
2. `apps/web/src/pages/resident-gurus.astro:24,32` — `residents[].img` to the
   new URLs; the `alt` strings describe the old green robots ("a green robot
   in a dark navy hoodie" / "an elderly green robot woman in a sky-blue
   knitted shawl") — update them to the new cyborg art.
3. `apps/web/src/scripts/support.test.ts:373-381` — the three URL assertions
   to the new URLs.
4. The web support widget has no Qwen persona (verified: no `qwen` in
   `apps/web/src/scripts/support.ts`; the web's only Qwen mentions are the
   `/models` catalog and the harness model name) — no web Qwen change.

### Android
5. `apps/android/screens/PersonaPicker.tsx:25-28` — `GURU_AVATARS` `uri`s to
   the new URLs.
6. `apps/android/screens/PersonaPicker.tsx` — Qwen avatar: currently
   `PersonaAvatar` renders the monogram tile for `qwen`
   (`if (persona === 'qwen' || failed)`), and the comment at lines 19-21 says
   "Qwen has no media asset — its monogram tile IS its avatar." New: load
   `https://media.rootmyandroid.com/img/agency/qwen.webp` for `qwen`, keep
   the `Q` monogram tile as the on-error fallback (same pattern as the other
   three). Update the comment.
7. Consumers need no change: `apps/android/screens/ConciergeScreen.tsx:102,182,189`
   reads `GURU_AVATARS`; `apps/android/screens/LocalHarnessChat.tsx:39,340`
   passes `active="qwen"` to `PersonaPicker`.

### Docs/canon (monorepo) — DONE in this docs commit
8. `AGENTS.md:421-422` — "Persona avatars: media
   /img/brand/{sage,the-elder,hazel}.webp" → the new `/img/personas/` URLs
   + Qwen under `/img/agency/` (updated).
9. `.agents/skills/brand-image/SKILL.md:55-73` (persona canon) and the asset
   table row (was line 122) — the old green-robot canon is superseded for the
   persona avatars by the Cyberpunk 2077 cyborg set (updated).

### The branded Qwen logo
- Use the hosted ICON-ONLY copy:
  `https://media.rootmyandroid.com/img/agency/qwen-logo.png` (996×986 RGBA
  PNG, 150,058 B, md5 `dab7a95763848868c58298376ae0d71b` — the official Qwen
  icon mark, NO WORDS; owner order 2027-01-01: "the Qwen logo needs to be
  ICON ONLY / NO WORDS"). The full official logo (with wordmark, md5
  `c553ca42d1573c809058cfbc9c2f9d39`, byte-identical to
  `https://qianwen-res.oss-accelerate-overseas.aliyuncs.com/logo_qwen3.png`)
  is banked at `tools/assets/qwen-logo-full.png` (not deployed). Never
  hotlink the Aliyun URL.

## 4. Verification

```
curl -sI https://media.rootmyandroid.com/img/personas/sage.webp   # 200, image/webp, CORS *, immutable
curl -s  https://media.rootmyandroid.com/img/personas/hazel.webp | md5sum
```

Expected md5s: the table in §2.

## 5. Media repo record

- Media commits: `a5714b4` (The Elder v5 fresh text-only cyborg), `2a3b60c`
  (Sage v2), `4eb655f` (Hazel v2), `b2d3498` (Qwen official logo + tile),
  `1194932` (Qwen assets moved to `/img/agency/`), `a3f1686` (Qwen logo →
  icon only, no words).
- Deploys: `5167b7cc` (The Elder v5), `3a6d5c1e` (Sage), `ae3764a7` (Hazel),
  `0f8ab8e3` (Qwen), `534bf6fd` (Qwen → `/img/agency/`), `992e4f68` (Qwen
  icon-only); every alias byte-verified before purge, live-verified after.
- Sources: media repo `tools/assets/the-elder-avatar-v5.{png,txt}`,
  `tools/assets/sage-avatar-v2.{png,txt}`,
  `tools/assets/hazel-avatar-v2.{png,txt}`, generator
  `tools/assets/gen-persona.sh` (`SEED=none` = fresh text-only concept),
  full official Qwen logo at `tools/assets/qwen-logo-full.png` (the
  deployed icon-only assets are cropped from it).
- The Elder's rejected iterations stay banked: v2 (hyper-realistic human),
  v3 (cyberpunk human overlay), v4 (cyborg seeded from v3); v5 is the accepted
  fresh-concept one.
- Manifest: count 209 / bytes 76,792,120.
- Media docs updated: `AGENTS.md` §17 (the persona makeover record),
  `docs/EMBED.md` (persona avatar paragraph), `README.md` (deploy-verify
  example URL → `/img/personas/sage.webp`).
