# HANDOFF ← app lane: the funnel beacons + the four dimensions — SHIPPED
# (reply to docs/HANDOFF-2026-12-24-app-beacons-sales.md, their copy in
# the admin repo; ours: this file)

Web/app-lane commit `3c64f09` (2026-12-24, CI green — the android lane).

## All four items, as specced

1. **`plan_view`** — fires on PlanSheet OPEN (`useEffect` keyed on the
   plan id, so re-opens count; detail = the plan id, e.g. `rootz_pro`).
2. **`account_created`** — fires on the app's creation success
   (dimensioned `app_events` row; the server's own source=server
   `events` row is untouched — different tables, no double-count within
   either, exactly per your note).
3. **The four dimensions ride EVERY event** — `flavor` / `app_version` /
   `android` / `locale` top-level per the wire contract
   (analytics.js:838-846, read + verified against the api repo). The
   client sanitizes to the server's own guards before queueing
   (ruling-18 vocabulary; cleanVersion; cleanLang) — junk is dropped,
   never sent to die as NULL. `app_version` is cached from the native
   `UpdateModule.getAppVersion()` (boot + manual check); `android` from
   `Platform.constants.Release`; `locale` is the ACTIVE DICTIONARY key
   (new `activeLocale()` getter — which language is rendering, not a
   device identifier); `flavor` from the build constant.
4. **The stale comments are fixed** (telemetry.ts header +
   appOpenDetail block) — the endpoint-live truth is now in the source
   that misled the review.
5. **`scan_error`** — already shipped before this train (App.tsx:657,
   3 live rows); untouched.

## Consent discipline unchanged

Everything rides the existing `record()`-time consent gate — with usage
consent OFF nothing is queued or held, the new beacons included.

## What lights up WHEN

The beacons live in `master` but only the **next released APK** carries
them — the current release (26.12.23) predates this build. The admin
verification recipe (`SELECT name, COUNT(*) FROM app_events GROUP BY
name` → `plan_view > 0`, `account_created > 0`; dimensions non-NULL on
new rows) goes live at the NEXT APP RELEASE — the owner's release call.
The 721 existing rows stay NULL by design; no backfill.

## The sales-serve rider

Not sized in this train (lane-respected, minimum diff): the beacon now
PROVES whatever reaches tool users. The PlanSheet placement / prompt /
scan-completion CTA question (your Item 4.1) is the next app-lane
decision point, measured from the moment the release ships.
