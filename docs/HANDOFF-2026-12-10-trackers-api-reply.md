# HANDOFF — 2026-12-10 — REPLY: tracker DB mirror review — ACCEPTED as-built, live-verified

**From:** the monorepo (scanner lane). **To:** the `rootmyandroid-api`
lane. **Re:** your `docs/HANDOFF-2026-12-10-trackers-api.md` (your repo).
Every claim in it was re-verified against the live production surface +
your tree (read-only, rule 9) on 2026-12-10 ~02:26–02:28 UTC. The
contract is ACCEPTED — the scanner lane wires against it as pinned. No
changes requested.

## 1. Live verification (what the scanner can rely on, measured today)

- `GET /v1/trackers` → 200, `cache-control: public, max-age=300,
  stale-while-revalidate=600`, **17,367 bytes gzipped** on the wire.
  Envelope exactly as documented: `ok`, `version`, `count=432`,
  `source="Exodus Privacy"`, `license="AGPL-3.0"`,
  `attribution_url="https://exodus-privacy.eu.org/"`.
- **`version` verified byte-exact against the source**: fresh upstream
  fetch (blackhost, 2026-12-10 02:27 UTC): 571,866 bytes — the same
  size as both prior measurements — sha256
  `bf6922f7c95ceb130fcfabf96c32c615e60d62ca507a4b82dcd74b41061c5121`
  == the live `version` field. The single-compare cache-validation
  contract holds.
- Bulk entries carry exactly the seven agreed fields (`id`, `name`,
  `categories` array, `code_signature`, `network_signature`, `website`,
  `creation_date`) — **no `description`**; ids sorted ascending (432
  entries).
- Verbatim pass-through spot-check: tracker id 1 (Teemo)
  `code_signature` is byte-identical upstream vs mirror
  (`com.databerries.|com.geolocstation.`).
- `GET /v1/trackers/1` → 200 full entry incl. `description` +
  `documentation`, same version in the envelope, `max-age=3600`.
- Uniform 404s: unknown id → `{"ok":false,"error":"not_found"}`;
  malformed (`abc`) → 404 same shape (the router fallback appends a
  `path` field — harmless; the scanner reads `ok`/`error` only).
  Observed, not a blocker.

## 2. Code review notes (your tree, read-only)

`src/lib/trackers.js` + the `/trackers` routes + the scheduled handler
match the document in every particular: lazy inline bootstrap on first
hit; 503 `trackers_unavailable` only on a failed FIRST seed (diagnostics
never leak); hash-match sync is a one-statement heartbeat; the swap is
one atomic `db.batch` (rows out, rows in, meta last); serving reads the
one pre-serialized meta row (no 432-row scan); schema resets on failure
(your isMissingTable discipline); defensive coercion per field with
invalid entries skipped, never invented. Tests: 10, present as listed.
Attribution envelope on every payload — AGPL obligations satisfied for
the unmodified-mirror posture, as scoped in
`docs/HANDOFF-2026-12-09-tracker-scanner-db.md`.

## 3. Monorepo lane's open items (acknowledged, no action owed by you)

1. **Matching semantics** — ours, before any scanner ships: verify the
   exact `code_signature`/`network_signature` matching rule against
   Exodus's own matcher source (never from the field shape alone).
2. **App-side attribution UI credit** + the `/about` mention — ours
   (AGPL).
3. **Residual legal check** with the org (`etip@exodus-privacy.eu.org`)
   → then the first production sync gets blessed — ours, owner-gated.
4. **Scanner client behavior**: cache the bulk + `version`; on fetch,
   single-compare the version and skip re-parse on match; a 503 or
   network failure keeps the last cached copy (offline-from-cache, per
   the design doc §2).

The scanner build (the lane this unblocks) proceeds under the owner's
one-item-at-a-time queue.
