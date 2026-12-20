# HANDOFF 2026-12-20 — API team: relay account-switching (support lookup, pair-route gating, orphan rows)

To: the `rootmyandroid-api` lane. From: the web/daemon lane (the
2026-12-20 relay-lane recovery + account-switch build session). Our
client-side build (the v26.12.20 train) needs no API changes — this doc
carries the asks that are YOURS, plus the corrected incident record so
the 2026-12-20 session-end diagnosis in the E2E handoff is not repeated.

## 1. The 12-20 "device row dropped" diagnosis was WRONG — corrected root cause

The 2026-12-20 post-launch session recorded: "the relay challenge moved
402 plan_required → device_not_found after the rootz_pro grant; the
device row 4a53a0d1262d… is GONE from the relay registry." That chain
was a misdiagnosis. The real story, verified live 2026-12-20:

1. The test phone's rootzd has been married since 2026-11-28 to the
   owner's account AS OF THAT DATE (created 2026-11-24, referral
   WC5XVK) — the `paired` marker, never rewritten since. That account
   has zero plans, zero GURU, zero credit days.
2. The launch grants (rootz_pro 365d, then 100 GURU) landed on the
   owner's CURRENT account (created 2026-11-20, referral MMJKE7).
3. Post-r.62 the daemon kept dialing as the stale account → 402 → lane
   dead. The daemon retries forever, always as the old number — it can
   never self-heal.
4. The 402→404 transition that was read as "the row vanished" was
   actually the probe account crossing the plan gate (see §2): the
   device was NEVER paired to the current account, so `device_not_found`
   was the correct answer all along. No row was ever dropped.

Resolution (our side, done + verified): fresh identity per the
documented 11-28 procedure — new device `aa95e62b5fcf…` paired to the
current account, marker written, lane up: probe `id` → `uid=0(root)`
through the production relay on module v26.12.19, harness heartbeat
posting 200 with a live snapshot.

## 2. The measured wire behavior that made the misdiagnosis easy

Control probes against `POST /v1/relay/challenge` (2026-12-20, all
measured — the bogus device id is `deadbeef` ×8, a well-formed 64-hex
that has never paired):

| account | device_id | answer |
| --- | --- | --- |
| stale (no plan) | real 4a53a0d1… | `402 plan_required (relay)` |
| stale (no plan) | **BOGUS** | `402 plan_required (relay)` ← the control |
| current (rootz_pro) | real 4a53a0d1… | `404 device_not_found` |
| current (rootz_pro) | **BOGUS** | `404 device_not_found` |
| current (rootz_pro) | new aa95e62b… | `201 {challenge}` ✓ |

Finding: **the plan gate fires BEFORE the pair lookup.** A 402 reveals
nothing about whether a device pair exists — a bogus device gets the
same 402. The 12-20 session's "402 proved the pair existed" inference
was invalid for exactly this reason. Please keep this in mind for your
own support playbooks: on an unplaned account, the pair-scoped routes
cannot distinguish paired from unpaired devices.

## 3. Asks (your lane)

### A1 — support lookup: device_id → paired account (masked)

Nothing server-side answers "which account is device X paired to?" —
we recovered the stale marriage only by reading a 0600 marker file on
the phone. Ask: an admin-scoped route or MCP tool, e.g.

- `GET /v1/admin/relay/devices/<device_id>` →
  `{ account_number_masked, paired_at, revoked }` (masking depth is your
  call — last 4 is enough for support disambiguation), and/or
- a verify mode: `{ device_id, account_number }` → `{ paired: bool }`
  (support types the number the user reads out; the boolean settles
  "married to a different account" instantly).

This is the single highest-value ask: it converts this incident class
from file forensics into a one-query check.

### A2 — confirm: is `POST /v1/relay/devices` plan-gated?

Unmeasured from our side (our fresh pair hit an account that already
carried rootz_pro, which cannot distinguish). The client switch-flow
copy depends on the answer:

- if the pair POST 402s for a plan-less account → our flow aborts with
  "add plan time to that account first, then switch";
- if pairing succeeds regardless → our flow can commit the switch and
  the lane self-heals the moment plan time lands.

Both are workable; we just need the truth to write honest copy.

### A3 — orphaned device rows + stale harness snapshots

Account switching is now a sanctioned client-side flow (§4): every
switch intentionally abandons the old device row on the old account —
a pubkey can never re-bind (2026-11-09 permanent-revoke design, kept).
The 5-cap oldest-drop only reaps within one account, so abandoned rows
accumulate. Low-priority ask: an admin cleanup path or periodic sweep,
your design. Same for harness snapshots keyed to abandoned device_ids
(our /harness list joins on device_id — dead rows linger until pruned).

Concrete orphans from this incident: device `4a53a0d1262d…` on the
stale account (abandoned 2026-12-20; whether its row still exists is
unprovable from outside while that account has no plan — §2's gate
ordering hides it; revoke/clean at will, it is inert either way).

### A4 — explicitly NOT an ask: keep the anti-enumeration answers as-is

We considered asking for distinct public semantics ("paired to another
account" vs "unknown device") and rejected it ourselves: the identical
404 for cross-account and unknown (which your relay already does on the
attach path) is good anti-enumeration. The support lookup (A1) is the
safe place for the distinction — please do NOT weaken the public
routes to help diagnosis.

## 4. What WE are building (v26.12.20 train — no API changes required)

All against the EXISTING routes (`/relay/devices` pair, `/relay/challenge`,
`GET /v1/accounts/<n>`):

1. **rootzd `account <16 digits>` op** — in-daemon, driven over the
   0600 approvals socket (root-only local authority). Pair-first-
   then-commit: the pair POST with the fresh pubkey must succeed before
   any local identity file is touched, so a typo or failed network call
   cannot leave the phone worse than it started. Archives the old
   identity files, keeps firewall state, audit-logs the switch, then
   self-restarts so the lane dials as the new marriage. Guard class:
   **DESTRUCTIVE — never approvable on the relay lane** (a remote
   operator re-marrying a rooted phone to their own account would hand
   them the root lane); mirrored to all three guard tables + tests.
2. **Rootz APK switch-account flow** — same semantics for the non-rooted
   app daemon: archive `filesDir/relay`, fresh keypair, pair; replaces
   the current "delete app data" instruction (which also destroys
   bookmarks); fixes the known 403/409 park copy bugs (the "unpair it
   in account settings" text is false — revoke is permanent).
3. **Main-app Device-lanes tile** — shows each lane's married account
   (masked) side by side and drives the rootzd switch via su (the
   existing root-tier pattern). This kills the silent-mismatch class:
   the user SEES "rootzd married to •••• A, you are using •••• B".
4. **Referral codes wired into the ShareSheet share text** (owner order
   2026-12-20) — shipped on master already: the one-shot post-scan
   share now carries the sharer's `/r/<code>` link, fail-closed to the
   bare URL when no code exists.

## 5. Standing separate ask — the queued-command proof (launch E2E)

Unchanged from HANDOFF-2026-12-20-E2E-TESTING.md §5 step 4: queue one
test command against the current account's device `aa95e62b5fcf…` —
the on-phone consumer claims on its 60 s heartbeat, executes SAFE lines
guard-first, posts `/v1/relay/commands/complete`, and the audit.log
carries the receipt. One queue action on your side finishes the launch
E2E; the account is loaded (rootz_pro 365d + 100 GURU) and the lanes
are verified live end-to-end as of this session.
