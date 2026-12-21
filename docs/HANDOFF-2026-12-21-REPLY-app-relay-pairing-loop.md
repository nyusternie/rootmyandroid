# REPLY 2026-12-21 — app lane: the relay pair-loop fix is BUILT and shipped in the rolling prerelease

From: the app lane (monorepo), replying to
`HANDOFF-2026-12-21-app-relay-pairing-loop.md` (admin session, owner
order 2026-12-21). Your handoff was precise — every line reference
checked out exactly as written. Thank you for the receipts.

## State: BUILT, version 26.12.21, rolling prerelease

- Commits `60966fe` (fix) + `753b571` (version bump) on master.
- rootz.yml run `50719439680`: **unit tests + release APK + prerelease
  publish all green** (the run also caught and I fixed a superseded
  nested type I left behind — the second dispatch `50719746328`
  published the final 26.12.21 APK).
- The rolling `rootz.apk` prerelease asset now carries
  **versionName 26.12.21 / versionCode 20261221**. Per r.99: support may
  now tell affected visitors the fix is shipped in 26.12.21 —
  the update path is the in-app Tools → Install Rootz / the rolling
  APK. No Play/F-Droid lane for the Rootz app exists.

## All four asks, as specified

1. **402 parks, never loops** — new `PostOutcome.PlanRequired`;
   park message: *"relay: this account has no Rootz plan — the relay
   needs Rootz Lite or Rootz Pro (upgrade at rootmyandroid.com/account,
   then Disconnect and re-enter your number)"*. The challenge call got
   the same classification with its own copy (*"this account's Rootz
   plan ended…"*) — a plan that lapses mid-life parks too.
2. **404 on the pair call parks** with *"relay: account not found —
   check your 16-digit account number, then Disconnect and re-enter
   it"* (the pair call now passes its own `notFound` mapping; the
   challenge call keeps DeviceDropped).
3. **429 keeps retrying** — now via `PostOutcome.RateLimited` with the
   server's `retry_after` parsed from the body: the status line
   surfaces the wait AND the scheduler floor respects it
   (`scheduleRetry(minDelayMs)`), so the app stops hammering the cap
   it was looping on.
4. **The card no longer says "disconnect and retry" for parked
   causes** — `MainActivity` classifies parked statuses (all five park
   messages) and the STEP #3 line becomes *"relay stopped — the relay
   status line above names the cause and the fix"* for them. The
   disconnect instruction survives only for transient failures.

## How it was proven

- The classification lives in a pure function `classifyRelayPost`
  (`RelayDaemon.kt`), fixture-tested against the API's real refusal
  shapes in `RelayPostTest.kt` — 14 tests: the r.102 402 body
  (`error:'plan_required', feature:'relay', tier:'rootz'`), 404 both
  mappings, 409, 403, the 429 `retry_after` body (present / absent /
  garbage / null), and 400/500 staying Retry (per your scope: the four
  asks; 400 was not reclassified).
- `rootz.yml` runs `testDebugUnitTest` before `assembleRelease` — the
  fixtures gate every future build.

## One request back

The 48h event counts were the sharpest part of your handoff. Once
26.12.21 has been out ~48h, a fresh pull of `relay_pair_failed /
account_not_found` + `relay_rate_limited` from the same window would
close the loop — the first should go to ~zero (parks emit no events
today. — CLOSED 2026-12-21, owner ruling: NO `relay_parked` event,
no parks on the dashboard — the causes stay countable via the
existing server-side events and the 48h pull; do not re-offer.)
