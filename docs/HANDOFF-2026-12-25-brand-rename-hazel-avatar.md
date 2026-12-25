# HANDOFF 2026-12-25 — Colonel Soo (the rename) + Hazel's avatar

Status: **BOTH SHIPPED AND LIVE.** The web lane's only action is a
two-line comment fix (ride it on the next code-bearing push — see §3).

## 1. Colonel Su → Colonel Soo (owner order 2026-12-25)

The character was renamed **Colonel Soo** (the SU emblem letters stay —
they are the superuser symbol, not the name).

- **Site: `42096cf`** — all six locales (the Rootz/Pricing/Download/Home
  alt strings, the rootz `aiColonelStrong` label, the 12 pricing badge
  URLs), the components (Account/UpgradeRails/Download/Home/Rootz), the
  comments, README, apps/rootzd/README, the AGENTS canon + the
  brand-image skill (the rename chain + all live refs). CI
  `51824341368` green (5m11s); live-verified "Colonel Soo" on
  `/pricing` ×6 locales.
- **Media: `6bc4831`** — the asset renames:
  - `/img/brand/colonel-su-staff.webp` → `/img/brand/colonel-soo-staff.webp`
  - `/img/colonel-su-terminal.webp` → `/img/colonel-soo-terminal.webp`

  Deploy `e411cfec` (the transition build, both names) → `ff78b9d5`
  (the final, old names dropped). The manifest paths follow; the bytes
  and md5s are unchanged (12,652 B / `ab372c40…`, 18,648 B /
  `0d5590bb…`).
- **The OLD paths are gone from the deployment.** The custom domain's
  edge may still answer the exact old URLs from a stale cache entry (it
  serves the identical bytes — the targeted purge and one
  `purge_everything` did not clear it); **do not rely on them** — any
  branch/PR still pointing at `colonel-su-*` must switch to the `soo`
  paths.
- **History stays history**: HANDOFF.md's 2026-11-08 entry, the dated
  handoff docs, the `support.ts` decision quote, and the AGENTS
  session-log heading all keep "Colonel Su" by design.

## 2. Hazel's avatar — live (the 404 is closed)

- `/img/brand/hazel.webp` — 512×512 webp q88, **30,202 B**, md5
  `08c46ffafad902b9319398931189f010` (media `1fba6b8`, deploy
  `51f0ba92`, purged; the manifest's images ledger: 113 files /
  53,233,512 B).
- **Zero site code changes**: `support.ts` already pointed at this URL.
  The picker card and the chat avatar now load the image; the `H`
  monogram stays the `onerror` fallback.
- Canon: the brand-image skill's persona entry (young-adult woman,
  shoulder-length hazel-brown hair `#8B5A2B`, charcoal support headset
  with a boom mic, open amber cardigan `#F59E0B` over the green torso;
  no glasses/bun/cape/halo/text) + the asset-table row now covering
  `{sage,the-elder,hazel}`.
- `/gurus` untouched — the Residents stay Sage + The Elder (owner
  ruling; Hazel is the free CS agent in the support widget only).
- The site AGENTS' support-widget OPEN item (the `hazel.webp` 404) is
  **CLOSED**.

## 3. The web lane's only action

`apps/web/src/scripts/support.ts` lines 123-124 still say "the image
asset lands later, the onerror fallback shows the monogram until
then" — now false. A two-line comment fix should ride the **next
code-bearing push** (a comment-only push would pay the full gate for no
code — do not push it alone).

**CLOSED 2026-12-25 (web lane):** the fix rode the KAO-countdown push
(`d52bc61`, CI green + deployed) — the comment now reads "the avatar is
live (media.rootmyandroid.com, 2026-12-25) and the monogram stays as
the onerror fallback." 

## 4. The record

- Site commits: `42096cf` (the rename), `2e22554` (the hazel docs);
  CI `51824341368` green; both live.
- Media commits: `6bc4831` (the renames), `1fba6b8` (the avatar +
  ledger), `702c8b9` (the source-art count 57 files / 22,535,224 B);
  deploys `e411cfec` → `ff78b9d5` → `51f0ba92`; purges: the old/new
  asset URLs, the manifest, and one `purge_everything`.
