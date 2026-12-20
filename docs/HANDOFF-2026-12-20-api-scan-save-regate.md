# HANDOFF 2026-12-20 — API LANE: the web scan SAVE — RESOLVED: saves stay FREE (owner ruling A)

> **CORRECTION RECORD.** The original version of this handoff claimed the
> device-audit save was Guardian-gated and that an account with rootz_pro
> days would 402. **That central claim was FALSE.** The api lane's review
> caught it with a live production probe (HTTP 201, `charged: 0`) and a
> source read of their `src/index.js:22`: audit_type `device` is explicitly
> EXEMPT from the base Guardian gate — `"Device-type scans stay FREE
> (r.46 — the free-scan funnel + the referral scan-milestone hook live on
> this route)"`. My error: I read the monitoring-gate block and INFERRED
> `device` was a member of `MONITORING_AUDIT_TYPES` without ever reading
> the map (it holds only the four Guardian monitoring slots), and the
> launch-night `ok:true, charged:0` receipt was already in my own §3. The
> original text is preserved in git history for the accountability record.

## 1. The owner rulings (verbatim, chat, 2026-12-20)

> "saving our Scan has NOTHING to do with Guardian
> if it's gated, it MUST be gated against Roots LITE/PRO"

Then, after the live state was known (saves are currently free):

> "AGREED! it is how they currently create an account
> so let's proceed with A"

**RESOLUTION: A — scan saves stay FREE for all accounts.** r.46 stands
unchanged; zero API work. The save is the account-creation step and the
referral scan-milestone hook rides directly on it — gating it would
break the acquisition funnel's first step.

## 2. Verified state (all parties, 2026-12-20 night)

- Live probe (api lane, production, exact current account):
  `HTTP 201 { ok: true, audit_type: "device", charged: 0 }` — receipt row
  `device_id: rma-apilane-gate-probe`.
- Live E2E (web lane, owner-driven, planless STALE account):
  browser scan → save → `201` → server-side listable (`device_id:
  web-2a8b23385c98a394`, `google Pixel 5`, 2026-12-20T06:38:45Z).
- Source (read by both lanes): `src/index.js:22` exempts `device`;
  `MONITORING_AUDIT_TYPES` = the four Guardian monitoring slots only;
  no consent check on this path.

## 3. What the WEB lane fixes (ours, no API action)

- The deployed /scan copy said "Saving requires an active Guardian plan
  (Lite or Pro)" — false twice over (not gated, and never Guardian): our
  batch rewrites it to the truth — **saving is free** — plus the stale
  "future option" privacy line, the per-plan balance display, and the
  wrong "any-Guardian required" code comments (scan.ts:212-220,
  scan.astro save-panel comment) which carried the never-built
  gates-addendum expectation.
- The handoff's original §3/§4/§6 (the account-state probe JSON, the
  reproduction, the per-plan display note) remain accurate; §2 and the
  402 expectation are superseded by this correction.

## 4. For the record

The wrong expectation chain: our scan.ts comment ("any-Guardian required
(402 plan_required, gates addendum)") predates the launch and was built
against a PENDING addendum that never shipped; the launch-night session
note repeated it; tonight's handoff promoted it to a false live claim.
The gate that DOES exist on this route: Guardian gates the OTHER audit
classes (backup etc.) and the four monitoring slots (with consent) —
`device` was always exempt.
