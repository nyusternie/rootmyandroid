# HANDOFF → rootmyandroid-api — the app-release endpoint (updater must ride our API)

**Owner order 2026-12-21, verbatim:** "why is the app talking directly
to `api.github.com` and NOT via our API? UNLESS THERE IS 'TECHNICAL
BLOCKAGE' THIS MUST BE CORRECTED IMMEDIATELY."

**Our answer first, honestly: there is NO technical blockage.** The
GitHub call was a zero-backend convenience when the updater shipped
(26.12.22): no API endpoint existed for release metadata, GitHub's
public `releases/latest` needed no auth (60 req/hr/IP — ample for a
24h-throttled check), and the APK bytes sit on GitHub's CDN at no
Worker/R2 cost to us. All of that is convenience, not necessity.

## The ask

Expose the latest-release metadata behind OUR origin so the app's
update check (and, ideally, the APK download URL) never leaves
`rootmyandroid.com`. The store listing's honesty sentence — "The only
network destination is rootmyandroid.com" — depends on it, and the
owner has ruled the sentence STAYS.

## The wire contract the app needs today

`apps/android/App.tsx:4` — `LATEST_RELEASE_API`; the parser is
`parseLatestRelease` in `apps/android/apps.ts:1380` (jest-pinned). Two
drop-in shapes work for us:

1. **Mirror shape (zero app change beyond the URL):** the route
   returns the GitHub `releases/latest` JSON as-is (tag_name, name,
   assets[] with the flavor asset name + browser_download_url + size).
   The app swap is a one-line constant change. Downside: the APK
   download still goes to github assets.
2. **Native shape (preferred):** a small canonical JSON the API owns —
   `{ tag, notes, apk_url, apk_bytes, apk_sha256 }` per flavor
   (`fdroid` / `appstore`) — and **the APK bytes hosted on our own
   infra** (R2 is the natural home; the APK is ~14 MB, far too big to
   proxy through a Worker, so a direct R2/edge URL is the right
   pattern). Add `apk_sha256` and the app gets a transport-level
   integrity check in addition to the pinned-signer verification it
   already does.

With shape 2, the app change is still small: the constant +
`parseLatestRelease` (pure, fixture-tested — we update the fixtures in
the same commit).

## Interim state (what is true right now)

- The 26.12.22 APKs in the wild check `api.github.com` at most once
  per 24h (install-source-gated; never on Play installs) and download
  from GitHub release assets after explicit consent. Failures are
  silent — a dead endpoint degrades to "no update sheet", nothing else.
- The store listing (en + es-ES, both updated tonight) keeps the
  "only network destination is rootmyandroid.com" sentence per the
  owner's ruling — truthful for every build before 26.12.22 and for
  every build after your endpoint ships; the gap is exactly the
  interim above. F-Droid publishes metadata only on version-append
  cycles (measured 43–95h), so the sentence reaches the store shelf
  after your endpoint is live, not before, if you ship it inside that
  window. Not a constraint — just the honest picture.
- The download authenticity does NOT depend on the host: the updater
  verifies the APK against our pinned signer certificate
  (`1c59c433…`) before handing it to the OS installer, wherever the
  bytes come from.

## What we will do the moment your route is live

One commit on our side: swap `LATEST_RELEASE_API` to
`https://rootmyandroid.com/v1/<your-route>`, extend
`parseLatestRelease` (+ fixtures) if you pick the native shape, and
re-pin the tests. It rides the next app release train.

Questions, wire refinements, or a different route shape — reply here
or in the API repo's handoff queue; we will match whatever contract
you rule.
