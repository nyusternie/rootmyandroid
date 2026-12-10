# Tracker scanner — matching semantics VERIFIED + v1 design (2026-12-10)

Owner order 2026-12-10: "YES! start the tracker scanner." This doc pins
the matching rule against Exodus's own source (repo rule 3 — never from
the field shape), then the v1 architecture. Data source:
`GET https://rootmyandroid.com/v1/trackers` — the api lane's mirror,
reviewed + accepted in `docs/HANDOFF-2026-12-10-trackers-api-reply.md`
(contract: 432 entries, `version` = sha256 of source bytes, bulk sans
descriptions, uniform 404s, lazy bootstrap, 503 keeps serving).

## 1. Matching semantics — verified against the matcher source (2026-12-10)

Sources read (repo Exodus-Privacy, branch master):
`exodus-core/exodus_core/analysis/static_analysis.py` (the analyzer the
platform wraps in `exodus/exodus/core/static_analysis.py` — that wrapper
only adds icon/report plumbing).

- **The signature IS a regex.** `_compile_signatures()` does
  `re.compile(track.code_signature)`; detection is `sig.search(clazz)` —
  an UNANCHORED regex search per class name
  (`detect_trackers_in_list` → `_detect_tracker`). NOT literal, NOT
  startsWith.
- **The match target is the list of DEFINED Java classes of the app.**
  `_get_embedded_classes()` unzips every `classes*.dex` from the APK,
  runs `dexdump` on each, and extracts class names with
  `re.findall(r'[A-Z]+((?:\w+\/)+\w+)', output)` — names in SLASH form
  (`com/databerries/Foo`, no `L`/`;`, dots never appear). It recurses
  into APK files EMBEDDED inside the APK (depth cap 10 — zipbomb guard).
- **The dot-wildcard subtlety:** DB signatures are dot-form
  (`com.databerries.`) but class names are slash-form. It matches anyway
  because in a regex `.` is the any-char wildcard:
  `com.databerries.` matches `com/databerries/` byte-for-byte (the dots
  eat the separators). A "smart" port that converts dots to slashes or
  splits on pipes as literals changes semantics — do NOT.
- **Guard: `len(code_signature) > 3`** — signatures at or under 3 chars
  are skipped entirely (empty ones above all).
- **`network_signature` is NOT used in static detection.** It is loaded
  as metadata (displayed in their reports) but the detection path
  compiles and matches `code_signature` only. Our v1 mirrors static
  detection: code_signature only.
- **Live-DB survey (432 entries, 2026-12-10):** the only regex
  metacharacters present are `.` (428 sigs) and `|` (101 sigs —
  alternation of prefixes); zero occurrences of `* + ? ( ) [ ] { } ^ $ \`.
  4 signatures are EMPTY (len ≤ 3 → skipped by their own guard). Java's
  `java.util.regex` compiles all of them identically to Python `re` for
  this character class.

**Port rule (1:1):** Kotlin `Regex(sig).containsMatchIn(className)` over
slash-form class descriptors, per tracker, skipping `len(sig) <= 3`;
a compile failure skips that tracker (counted, never crashes the scan).
Match against the DEFINED classes (not the raw string pool — referenced
classes would false-positive).

## 2. v1 architecture

### Scan scope
USER apps only (23 on redfin; system apps are not the user's trackers).
On demand — a Device hub tile "Tracker scan" — not continuous. Free
core, like the device scan.

### Class extraction (the dexdump port)
No host `dexdump` on-device: a minimal dex reader in Kotlin. The dex
format gives us exactly what we need in three table walks:
header → `class_defs` (each entry: `class_idx` → `type_ids` →
`string_ids` → MUTF-8 descriptor string). We collect the type descriptor
per class_def = the DEFINED classes list, slash form, deduped into a
`Set<String>` (dexdump parity). Read every `classes*.dex` entry of every
APK the package resolves to (`pm path` returns base + splits — scan all:
`classes2.dex` may live in either). Pure, fixture-testable
(`apps/android/tools/` builds a tiny dex fixture? NO — simpler: capture
REAL dex header bytes from a real APK as a fixture; see §4 tests).

### Tiers
- **root (rootzd)**: read any APK via `su cat` (rootzd lane) — full
  speed, any app.
- **non-root (app uid)**: `base.apk` + splits are `-rw-r--r--` system:
system,
  SELinux `apk_data_file` (measured on redfin 2026-12-10:
  /data/app/~~EPS7Ctrd9…/app.evonext.debug…/base.apk). The definitive
  untrusted_app-domain read is the v1 device smoke gate — measured, not
  assumed; if SELinux denies, the non-root tier reports "scan needs
  root" for that app instead of guessing.

### Data flow (client)
1. Cached `trackers.json` (app-private file) + its `version`; on scan,
   fetch `GET /v1/trackers`, single-compare `version` — unchanged → use
   cache (offline-from-cache; a 503/network failure keeps the cache,
   per the api contract).
2. Compile the signature regexes once per scan (skip len ≤ 3; compile
   failures counted).
3. Per app: read APK(s) → defined classes → per-tracker
   `containsMatchIn` over the set → hits list (tracker id + name).
4. UI: per-app row with found tracker names; tap → detail sheet
   (name, categories, code_signature shown verbatim, "what Exodus says"
   link to https://reports.exodus-privacy.eu.org/report/search?q=<pkg>).
   Attribution footer on every scan surface:
   "Tracker database: Exodus Privacy (AGPL-3.0)".

### Divergences from the Exodus analyzer (deliberate, v1)
- Embedded-APK recursion (apk-in-apk) NOT scanned in v1 — rare, and the
  zipbomb depth-guard is host-side. Recorded divergence.
- Their per-class regex runs on dexdump text output; ours runs on parsed
  descriptors — same defined-classes set, no text-parsing loss.
- We scan the phone's installed user apps, not store uploads.

## 3. Attribution + legal (open)
- App UI credit (§2 — live in TrackersScreen: database panel rows
  + the results footer) + the SITWIDE WEB FOOTER credit in
  Base.astro (there is no /about page — the footer-bottom bar, next to
  the copyright/API line, is the crawlable attribution home; proper
  noun + license name, untranslated per the glossary). Both live.
- Residual legal check with the org (etip@exodus-privacy.eu.org), owner-
  gated, before blessing the first production sync
  (`docs/HANDOFF-2026-12-10-trackers-api-reply.md` §3).

## 4. Tests (the repo's fixture discipline)
- Pure matching core in `apps/android/apps.ts`: `matchTrackers(classes,
  trackers)` — jest fixtures: a class list with known prefixes (Teemo's
  `com.databerries.`), a pipe-alternation sig, the len≤3 skip, a
  compile-failure sig (e.g. `[unclosed`), empty class list → no hits.
- Kotlin dex reader: a REAL minimal dex fixture (header + one
  class_def) — generated host-side from a real classes.dex slice,
  byte-checked in jest via the shared bridge? No: the Kotlin reader is
  exercised on-device; its fixture lives in `apps/android/__tests__/`
  as base64 bytes of a hand-built minimal dex (two classes), decoded by
  the SAME pure helper used from Kotlin (the reader itself is Kotlin —
  jest tests the JS-side plumbing; the Kotlin unit gate is the android
  CI build + the device smoke).
- Device smoke (redfin, window open): scan → expect a KNOWN tracker in a
  KNOWN app — verify against https://reports.exodus-privacy.eu.org
  report for the same package (parity check, e.g. EvoNext or an app the
  owner picks).

## 5. Build order
1. Pure core: types + `matchTrackers` + fixtures (jest green).
2. Kotlin: DexClassReader + the su/direct APK read + scan module.
3. UI: hub tile + results screen + detail sheet + attribution footer.
4. Web: `/about` mention (one paragraph, zero-JS page edit).
5. Device smoke on redfin + parity check against a live Exodus report.
6. Version bump + changelog at release (rule 10).
