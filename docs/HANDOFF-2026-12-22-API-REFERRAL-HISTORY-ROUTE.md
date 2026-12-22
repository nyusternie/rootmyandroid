# HANDOFF 2026-12-22 → API team — the referral-history route (GET /v1/referrals/{n})

**Ask:** one new account-scoped read route so the new web `/rewards` page can
render per-friend referral tracking. The page **ships without it** — the
summary card (invite code + lifetime earned) rides the EXISTING
`GET /v1/accounts/{n}` wire (`referral_code`, `referral_earned`) and works
today; the per-friend section renders an honest "on its way" line until
your route answers 200, then fills itself in with zero web-side changes
(the client ships against this proposal as-written — if you rename fields,
tell us and we align; the contract is yours, rule 3).

## Proposed contract

```
GET /v1/referrals/{account_number}
```

**200** — newest `bound_at` first, cap 50 rows in v1:

```json
{
  "referrals": [
    {
      "masked_account": "•••• 1234",
      "bound_at": "2026-12-22T01:23:45Z",
      "milestones": [
        { "key": "first_scan", "at": "2026-12-22T02:00:00Z", "credited_micro_guru": "525000" },
        { "key": "plan_upgrade", "at": null, "credited_micro_guru": null }
      ],
      "total_micro_guru": "525000"
    }
  ]
}
```

**404** — unknown account (uniform with the other account-scoped GETs).

## The three non-negotiables (all standing rulings you already own)

1. **`masked_account` — NEVER the full account number.** The 16-digit
   number IS the credential (Mullvad model, rule 3a/11 posture). A
   referrer must never receive another user's full account number over
   any route. Last-4 with a mask prefix (`•••• 1234`), or your preferred
   masked form — our UI renders whatever string you send, verbatim.
   No names, no emails, no other PII — there is nothing else to send.
2. **µGURU as String, integer.** Same convention as `guru_balance` /
   `referral_earned` (r.38: never a float; Int caps a balance at
   $2,147.48 — a reseller batch exceeds it).
3. **Milestone `key`s are yours.** The site copy today promises
   "first scan, plan upgrades" (r.81 economy, live on /account + the
   invite card). If your keys differ from `first_scan` /
   `plan_upgrade`, send the list — the UI maps known keys to localized
   labels and renders unknown keys verbatim (honest, no guessing);
   the visible copy then aligns to the wire (schema mirrors copy).
   `at: null` = not yet reached; `credited_micro_guru: null` = nothing
   credited yet. Per-row `total_micro_guru` lets the UI show a per-friend
   subtotal without summing client-side.

## What we already shipped on our side (no action for you)

- **The `/rewards` page** — lookup by account number; renders the invite
  code + lifetime `referral_earned` from the existing wire today, and the
  per-friend list the moment your route goes 200.
- **The invite card on `/account` links to it** ("Track rewards").
- Tests cover: 200-with-rows, empty list, unknown-milestone-key
  passthrough, and the 404-pending state.

## Notes

- Rate-limit class: same as the account GET (the number is the
  credential; anti-enumeration posture unchanged).
- If you prefer the route under `/v1/accounts/{n}/referrals`, that works
  for us — say so and we will point the client there instead.
- The bind route (`POST /v1/referral/bind`) is untouched and stays as-is.

---
## CLOSE-OUT (2026-12-22): the route is LIVE — this ask is answered

The api lane shipped `GET /v1/referrals/{n}` (their commit ff0ff44,
run 50986330908, deployed 06:07Z; their as-built lives in THEIR repo:
docs/HANDOFF-2026-12-22-api-referral-history-route.md — the real r.79
milestone slate: scan/monthly/guardian_pro/rootz_pro/rootz_lite, with
the three-state null semantics). The web side is aligned + live
(commit e26b9f9): /rewards renders REAL production rows — masked
accounts, bind dates, three-state milestones ("credit pending" for
reached-but-uncredited, per their T+24h scan review window), unknown
keys verbatim. Nothing in this ask remains open.
