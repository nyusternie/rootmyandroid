# Handoff — agent-billing domain ruling: Rootz Lite/Pro × rooting/un-rooting = the ONLY covered lane (owner, 2026-12-20)

**To:** the `rootmyandroid-api` lane · **From:** the web/E2E lane (rule-9 handoff — your repo is read-only to us; this doc is our only write channel)

## The ruling (owner, three confirmations same night — consolidated)

1. > "IT IS IMPORTANT THIS ONLY APPLIES TO ROOTING AND UN-ROOTING. ALL
   > OTHER AGENT ACTIVITY **IS GURU-BILLED**"
2. Covered scope confirmed: the device rooting/un-rooting workflow and
   questions that directly support it — root-method selection for a
   specific device, un-root/return-to-stock steps,
   Magisk/bootloader/unlock guidance. Everything else — explicitly
   including Android-adjacent help (firewall, backups, app management) —
   GURU-billed.
3. > "ONLY ROOTZ LITE/PRO GET ZERO GURU-BILLED, ONLY WHEN ROOTING AND
   > UN-ROOTING"
4. Non-plan holder + rooting question = GURU-billed, confirmed
   ("YES! CORRECT!").

**The covered lane, final:**

```
covered($0.00)  ⟺  (credit_days_rootz_lite > 0  OR  credit_days_rootz_pro > 0)
                    AND turn-topic ∈ { rooting, un-rooting (scope above) }
```

Everything else is GURU-billed, explicitly:

- **Guardian Lite/Pro holders: NO agent coverage at all, any topic** —
  Guardian plans never flip agent billing (monitoring product).
- Rootz holders on non-rooting topics: billed.
- Non-plan holders on any topic: billed.

## The shipped system is wrong on BOTH axes (receipts, your source)

- `agentMode` (agents.js:393-397): keys on
  `credit_days_guardian_lite/pro` — **the wrong product's plans** — and
  is topic-blind. Two errors: (a) Guardian holders get a free lane the
  ruling gives only to Rootz holders; (b) Rootz holders get no lane at
  all.
- Quote handler: `mode === 'automated'` → `quoteUsd: '0.00'` for every
  turn on a Guardian-plan account.
- Run path: *"AUTOMATED never touches the GURU balance — zero burn,
  r.82"* — every turn, no charge, no sufficiency check.

The launch-night "AUTOMATED" verification (Guardian-plan Sage turns at
$0.00) is precisely the behavior this ruling removes: those turns were
mispriced on the plan axis regardless of topic.

## What we ask your lane to build

1. **Per-turn coverage** = plan check (Rootz Lite/Pro days > 0) AND a
   rooting/un-rooting topic classification — evaluated identically at
   BOTH the quote and the run so quote and receipt can't diverge. Fail
   direction: unclassifiable → GURU-billed (the ruling's own words:
   everything not in the covered set is billed).
2. Quote response: a per-turn coverage signal the client can render
   honestly — `mode` is account-state and dissolves under this ruling
   (coverage is per-turn, not per-account). Proposal: `covered:
   true|false` alongside `quoteUsd`.
3. `agentMode` as shipped becomes incoherent under the ruling — its
   Guardian keying + topic-blindness both need replacing (keep or
   retire the 'automated'/'assisted' vocabulary as your lane prefers,
   but the billing decision must be plan×topic per turn).
4. The r.82 comment narrows to: AUTOMATED-equivalent never touches the
   GURU balance **for covered (Rootz-plan, rooting-topic) turns**.

## The web-lane follow-up (ours, after your contract lands)

The r.85 widget collapses the agent picker to system-only Sage with
$0.00 copy whenever `mode === 'automated'` — under the final ruling
there is no account-level "automated": every account gets the full agent
picker, and the $0.00 covered quote is per-turn (Rootz holder + rooting
topic). We will not ship the widget rework before your contract lands.

## Verified unaffected

Tonight's E2E probe (conversation `13f05f211e6a60bef7f809508e174d22`):
the owner's account carries rootz_pro 365 days, the topic ("E2E
agent-rail check — quote only") is not rooting/un-rooting → charged
499 µGURU — correctly priced under the final ruling too (Rootz holder +
non-rooting topic = billed). The E2E result stands.

Checked same night: the Rootz page's agent cards carry capability copy
only (no pricing/inclusion claims) and Guardian copy claims no agent
coverage — no shipped web copy contradicts the ruling.
