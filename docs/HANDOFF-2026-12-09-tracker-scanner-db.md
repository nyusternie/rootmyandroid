# HANDOFF — 2026-12-09 — Tracker scanner database: mirror on our infra

**From:** the monorepo session (owner ruling 2026-12-09: "Mirror on our
infra" — chosen from bundle / fetch-from-Exodus / **mirror** / hybrid).
**To:** the `rootmyandroid-api` team. **Scope:** the DB mirror — sync job +
serving endpoint. The scanner itself (on-device APK matching) is the
monorepo's lane (app Manager, `com.rootmyandroid`); it consumes what this
handoff specifies. Rule 9: this document is the request channel — the api
repo owns the implementation and the final shape.

## 0. The mission

The main app gains a **tracker scanner**: scan installed apps' APKs
on-device against a tracker-signature database and show which apps embed
which trackers (name + categories, Exodus attribution). The owner ruled
the DB source: **we mirror Exodus Privacy's tracker DB on our
infrastructure**; phones fetch from us. Fresh data + our uptime; we carry
the sync.

## 1. Verified facts (measured 2026-12-09, from blackhost)

- **Source:** Exodus Privacy — French non-profit; public reports at
  `reports.exodus-privacy.eu.org`. NOTE the current domain is
  `.exodus-privacy.eu.org` — the plain `.eu` variants failed (curl 000)
  from our hosts.
- **The DB endpoint:** `GET https://reports.exodus-privacy.eu.org/api/trackers`
  → JSON `{"trackers": {"<id>": {…}, …}}`. Measured: **432 entries,
  571,866 bytes**, `content-type: application/json`, server nginx.
- **No conditional requests:** the response carries NO `etag`,
  `last-modified`, or `cache-control` headers — a sync cannot ask "changed
  since?"; it must pull the full payload and hash-compare locally.
- **Entry shape** (first entry, id 1 "Teemo"): `id`, `name`,
  `description` (LONG markdown — the bulk of the 572 KB),
  `creation_date`, `code_signature` (`"com.databerries.|com.geolocstation."`
  — pipe-delimited package/class-prefix matchers; this is what the
  on-device scanner matches against), `network_signature`,
  `website`, `categories` (array, e.g. `["Analytics"]`), `documentation`.
- **Licenses (GitHub API, org `Exodus-Privacy`, 2026-12-09):** platform
  `exodus` **AGPL-3.0**, tracker-DB tooling `etip` **AGPL-3.0**,
  `exodus-core` AGPL-3.0, their Android app GPL-3.0, pedagogical kit
  CC-BY-SA-4.0. AGPL-3.0 permits redistribution WITH obligations: license
  notice + attribution + offering source to network users (an UNMODIFIED
  mirror satisfies the source obligation trivially — the DB is the
  source); any MODIFICATIONS we make must also be offered under AGPL.
  Their own tooling (`exodus-standalone` CLI, `exodus-android-app`)
  consumes the DB via the same public API. **Residual legal check
  (flagged, not blocking design):** whether the DB data carries a license
  apart from the AGPL repo license — if in any doubt, confirm with the
  org (`etip@exodus-privacy.eu.org`, per the ETIP README) before the
  first production sync.

## 2. Proposed implementation (api lane owns the final shape)

- **Sync:** daily pull of the full `/api/trackers` payload (one request —
  no documented rate limits; be a polite mirror), sha256 the payload,
  diff against the stored hash, update only on change. The worker
  currently exports only `fetch`; whether this becomes a `triggers`
  block + `scheduled()` export or a GitHub Action is the api lane's
  call (their Support Feature-A Option 2 analysis covers the same cost).
- **Storage (suggestion, not a ruling):** D1 table
  `trackers(id PK, name, categories, code_signature, network_signature,
  website, creation_date, description, db_hash)` — 432 rows, one per
  tracker — plus a meta row (hash, fetched_at, count). Alternatively R2
  with the normalized JSON blob + D1 meta; the app's primary need is a
  ONE-REQUEST full-DB fetch with a version hash.
- **Serving to the app (the contract the scanner wires against):**
  - `GET /v1/trackers` → `{ version: <sha256 of source payload>,
    count, trackers: [{id, name, categories, code_signature,
    network_signature, website, creation_date}] }` — the BULK payload
    **without `description`** (keeps the phone fetch ~tens of KB instead
    of 572 KB);
  - `GET /v1/trackers/{id}` → the full entry INCLUDING `description`
    (detail view fetches on demand);
  - attribution fields included (see below); standard anti-enumeration
    posture is irrelevant here (public data), but uniform 404 for unknown
    ids keeps it boring.
- **Attribution (AGPL obligations):** the served payload carries the
  source + license notice (e.g. `"source":
  "Exodus Privacy", "license": "AGPL-3.0", "attribution_url":
  "https://exodus-privacy.eu.org/"`), and the app UI credits Exodus
  Privacy with a link. Our `/about` or the scanner's info sheet should
  name the source + license too.
- **Versioning:** the `version` hash lets the app cache-validate with a
  single byte-compare; if unchanged the app keeps its cached copy
  (offline scanning works from cache — this recovers the "bundle"
  option's offline benefit without shipping a frozen snapshot).

## 3. App-side (monorepo lane, recorded here for the contract)

- Scanner lives in the main app's App Manager lane: pure, fixture-tested
  matching functions (`code_signature` prefix matching against APK
  contents), on-device only. No PII leaves the device — the ONLY network
  is the DB fetch itself.
- The app caches the DB keyed by the version hash; refresh opportunistically.
- UI shows per-app tracker names + categories + Exodus attribution/link.

## 4. Open items

1. Api lane: storage choice, endpoint shape confirmation, sync mechanics,
   AGPL notice wording.
2. Monorepo lane: the matching engine + UI (next session).
3. Legal: confirm the DB license with the org if the AGPL reading is in
   any doubt (§1).
