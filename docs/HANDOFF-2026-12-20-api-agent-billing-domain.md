# Handoff — agent-billing domain: ANY active plan × rooting/un-rooting = the covered lane (owner, final 2026-12-20; supersedes the same-night interim "Rootz-only" reading)

**To:** the `rootmyandroid-api` lane · **From:** the web/E2E lane (rule-9 handoff — your repo is read-only to us; this doc is our only write channel)

> **AMENDED same night.** The first version of this handoff carried the
> interim ruling *"ONLY ROOTZ LITE/PRO GET ZERO GURU-BILLED."* The owner
> RE-RULED the plan set before your build started:
> > "I DECIDED IT MADE SENSE TO GIVE ALL PLAN USERS FREE ACCESS TO
> > ROOTING/UN-ROOTING AUTOMATION WITH OUR GURUS"
>
> The interim wording is preserved above in the ruling history; everything
> below states the FINAL contract. Your lane's lock (cb5ad1e, the
> two-surface table + the lexicon-classifier spec) matches this final
> version — this doc is amended to match it, supersession noted.

## The ruling (owner, 2026-12-20 — final)

1. > "IT IS IMPORTANT THIS ONLY APPLIES TO ROOTING AND UN-ROOTING. ALL
   > OTHER AGENT ACTIVITY **IS GURU-BILLED**"
2. Covered scope confirmed: the device rooting/un-rooting workflow and
   questions that directly support it — root-method selection for a
   specific device, un-root/return-to-stock steps,
   Magisk/bootloader/unlock guidance. Everything else — explicitly
   including Android-adjacent help (firewall, backups, app management) —
   GURU-billed.
3. Interim plan-set ruling (superseded same night, kept for the record):
   > "ONLY ROOTZ LITE/PRO GET ZERO GURU-BILLED, ONLY WHEN ROOTING AND
   > UN-ROOTING"
4. **The re-ruling (final):** > "I DECIDED IT MADE SENSE TO GIVE ALL PLAN
   USERS FREE ACCESS TO ROOTING/UN-ROOTING AUTOMATION WITH OUR GURUS" —
   every plan in the r.41 catalog covers the rooting/un-rooting lane.
5. Non-plan holder + rooting question = GURU-billed, confirmed
   ("YES! CORRECT!").

**The covered lane, final:**

```
covered($0.00) ⟺ (credit_days_guardian_lite > 0 OR credit_days_guardian_pro > 0
                  OR credit_days_rootz_lite > 0  OR credit_days_rootz_pro  > 0)
                 AND turn-topic ∈ { rooting, un-rooting (scope above) }
```

Symmetric on both surfaces (support-widget chat + the automated rail).
Everything else is GURU-billed:

- Any plan holder + any other topic: billed.
- No plan + any topic: billed.

## The shipped system vs. the final contract (receipts, your source)

- `agentMode` (agents.js:393-397): keys on
  `credit_days_guardian_lite/pro` ONLY, and is topic-blind. Under the
  FINAL contract it errs both ways on the plan axis — it misses covered
  Rootz-only holders (a rootz_pro 365-day account with no Guardian plan
  reads 'assisted' today and is billed for rooting topics) and the
  topic-blindness over-covers non-rooting turns for the plans it does
  key.
- Quote handler: `mode === 'automated'` → `quoteUsd: '0.00'` for every
  turn — no topic classification exists anywhere in the pipeline.
- Run path: *"AUTOMATED never touches the GURU balance — zero burn,
  r.82"* — every turn on a keyed account, no charge, no sufficiency
  check.

## The locked build spec (your cb5ad1e — matches our ask)

Deterministic lexicon classifier, **fail-closed → GURU-billed** for
unclassifiable turns; identical evaluation at quote and run so the quote
and the receipt can never diverge; a per-turn `covered: true|false` wire
signal alongside `quoteUsd` so the widget renders coverage honestly.

## The web-lane follow-up (ours, after your contract lands)

The r.85 widget currently collapses the agent picker to system-only Sage
with $0.00 copy whenever `mode === 'automated'`. Under the final
contract there is no account-level "automated": every account gets the
full agent picker, and coverage is per-turn (any-plan × rooting topic).
We will not ship the widget rework before your contract — we will not
guess the wire.

## Verified unaffected

Tonight's E2E probe (conversation `13f05f211e6a60bef7f809508e174d22`):
the owner's account carries rootz_pro 365 days, the topic ("E2E
agent-rail check — quote only") is not rooting/un-rooting → charged
499 µGURU — correctly priced under the final contract (any-plan holder +
non-rooting topic = billed). The ledger arithmetic itself verified
byte-exact (1,337,000 − 499 = 1,336,501). Checked same night: the Rootz
page's agent cards carry capability copy only (no pricing/inclusion
claims) and Guardian copy claims no agent coverage — no shipped web copy
contradicts the final contract.
