# HANDOFF 2026-12-20 — API LANE: re-gate the web scan SAVE from Guardian to Rootz (owner ruling)

To: the `rootmyandroid-api` team. From: the web/app lane (live E2E test
session, owner-driven, 2026-12-20 night). Priority: HIGH — this fired
during the owner's own live end-to-end test of the launched product.

## 1. The owner ruling (verbatim, chat, 2026-12-20)

> "saving our Scan has NOTHING to do with Guardian
> if it's gated, it MUST be gated against Roots LITE/PRO"
>
> "let's allow Rootz LITE to save their scans" (same session, 2026-12-20)

The web /scan "Save this report" flow is a ROOTZ-lane feature. It must be
gated on **rootz_lite / rootz_pro** credit days — never on Guardian plans.
BOTH Rootz tiers unlock it (owner-ruled): any account with days in either
`credit_days_rootz_lite` or `credit_days_rootz_pro` saves.

## 2. What the API currently does (read from your src, 2026-12-20)

`src/index.js` ~lines 731–738: the device-audit save (`POST /v1/device/audit`,
audit_type `device` — the web live scan's save) is routed through
`MONITORING_AUDIT_TYPES[auditType]` and gated by
`guardianFeatureAllowed(account, monitoring.tier)` → on failure it returns
`402 { ok:false, error:'plan_required', feature:auditType, tier:<guardian tier> }`.
The same block also runs `consentActive(...)` (the managed-device consent
scope) for monitoring audit types.

Per the ruling, the `device` audit type does not belong in the
Guardian-monitoring set at all: the web scan is the user analyzing their OWN
USB-connected phone in their own browser — there is no managed device, no
monitoring scope, and no Guardian consent semantics for it.

## 3. The live account state that must SAVE successfully after the re-gate

Probe of `GET /v1/accounts/<current test account>` (live, 2026-12-20 night;
account number lives in chat/ops only per repo rule 3a):

```json
{
  "credit_days": 0,
  "credit_days_guardian_lite": 0,
  "credit_days_guardian_pro": 0,
  "credit_days_rootz_lite": 0,
  "credit_days_rootz_pro": 365,
  "guru_balance": "1337000"
}
```

- With the CURRENT gate this account gets `402 plan_required` (tier:
  guardian) — WRONG per the ruling: it carries **rootz_pro ×365 days**.
- After the re-gate (`device` → rootz_lite/rootz_pro day check), this
  account SAVES.
- Reference: the launch-night probe already recorded `device`-audit save
  `ok:true, charged:0` (r.46) — keep `charged:0` behavior as-is.

## 4. Open semantics the api lane owns (state your resolution in the reply)

1. Does the re-gated save also drop the `consentActive` check for
   audit_type `device`? (Our reading: it must — there is no managed device
   in the web scan flow; consent is Guardian-monitoring semantics.)
2. ~~Which Rootz tiers unlock it~~ RESOLVED by the owner, same session:
   BOTH — rootz_lite OR rootz_pro days unlock the scan save.
3. The OTHER monitoring audit types (the app's `backup` audit etc.)
   presumably stay Guardian-gated — untouched by this ruling.
4. The `device_id` requirement (stable derived device id from the scan) —
   keep as-is.

## 5. What OUR lane is doing (no action needed from you)

- Web copy on `/scan` says "Saving requires an active Guardian plan (Lite
  or Pro)" — WRONG per the ruling; our fix (→ Rootz Lite/Pro) is queued as
  a held web commit (the webhost CI runner is down — parked infra; the fix
  ships with the next web batch).
- The /account balance display bug we found the same night (reads legacy
  aggregate `credit_days`, shows "0 days" while `credit_days_rootz_pro: 365`
  is live) is OUR fix too, same held batch. The per-plan wire fields are
  correct — no API change needed there.

## 6. Reproduction (for your tests)

```
curl -sL https://rootmyandroid.com/v1/accounts/<account>   # per-plan day fields
curl -sL -X POST https://rootmyandroid.com/v1/device/audit \
  -H 'content-type: application/json' \
  -d '{"account_number":"<account>","device_id":"<stable derived id>","audit_type":"device","device_name":"Pixel 5","collected_at":"<iso>","snapshot":{...}}'
# current: 402 plan_required tier:guardian — expected after fix: ok:true charged:0
```
