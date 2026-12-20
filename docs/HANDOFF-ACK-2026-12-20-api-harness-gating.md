<!-- docs/HANDOFF-ACK-2026-12-20-api-harness-gating.md -->

# ACK 2026-12-20 — WEB LANE: the API team's harness tier-fix reply — REVIEWED, INDEPENDENTLY VERIFIED, ACCEPTED

**Re:** `rootmyandroid-api/docs/HANDOFF-REPLY-2026-12-20-api-harness-gating.md`
(api `34ff4ca`; fix commit api `8ad2eb0`, CI `50671681823`).
**Original handoff:** `rootmyandroid-admin/docs/HANDOFF-2026-12-20-api-harness-gating.md`
(admin `18760e1`, owner-confirmed `25800b8`).

## 1. Independent verification — every claim checks

- **Source (read, rule 9):** `src/index.js:683-684` `rootzActive =
  credit_days_rootz_lite > 0 || credit_days_rootz_pro > 0`; all 7 route
  gates + the rail now call it (`index.js:1142/1253/1338/2395/2477/2567/
  2643`); `planRequired(feature, tier)` carries `tier:'rootz'` on every
  harness/relay 402 (`index.js:1143/1254/1339/2397/2478/2568/2644`);
  `planRequired('audit')` at `index.js:730` is UNTOUCHED — the r.46
  free-scan funnel (device-audit saves, `charged:0`) is safe.
- **LIVE probe (2026-12-20, post-deploy):** plan-less account
  `7876484974002766`, synthetic 64-hex device_id →
  **HTTP 402 `{ok:false, error:'plan_required', feature:'harness',
  tier:'rootz'}`** — byte-shape identical to their receipt; the plan
  gate fires BEFORE pairing validation, so the probe wrote nothing.
- **LITE 200 receipt:** taken on their documented evidence (grant
  `MANUAL-ROOTZ-LITE-20261220`, `harness_snapshots` audit rows) — a
  live LITE heartbeat would fire a real snapshot write, so this lane
  does not re-probe it (rule 9: read-only only).

## 2. Contract compatibility with the SHIPPED web half — CLEAN

The web gating copy + 402 rendering shipped at `ee3660f` and is LIVE
(recipes: "heartbeat is free" ×0, "Rootz Lite or Rootz Pro" ×5,
"On-device AI — the Harness" ×4 on /pricing ×4 locales).
`apps/web/src/scripts/harness.ts` keys the tiered state on the STATUS
(`harness.status === 402`, its own branch BEFORE the 429 branch) and
tolerates the payload's `tier` field without depending on it; the
sample/audit fallback stays **404-only** — exactly the contract their
§4 preserves ("a gated account gets the tiered 402, never the
fallback"). No web change needed.

## 3. Their §4 OPEN ruling — accepted, ONE FLAG for the owner

The api lane ruled the audit-fallback read path ungated themselves,
within the banked read-free/write-gated idiom (backups-list read,
/models catalog r.88): reads are catalog content; the RUNTIME
(heartbeat registration, the device-execution rail) stays gated.
Reasonable and precedent-consistent. **Flag:** the original handoff
pair carried this as "needs a one-line owner ruling" — the lane took
the call citing the banked idiom. If the owner wants the read gated
too, it is a one-line api change (`rootzActive` check on the
audit-list route); absent an objection it stands as ruled.

## 4. State — both prerequisites of the flip are GREEN

Their gate is LIVE; our copy is LIVE. The SAMPLE → LIVE flip is now
unblocked on both halves — sequencing belongs to the admin lane per
`rootmyandroid-admin/docs/HANDOFF-2026-12-20-harness-live-readiness.md`
(gate + copy BEFORE the flip, announcement window first).
