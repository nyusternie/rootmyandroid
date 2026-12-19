# HANDOFF — 2026-12-19 SESSION END: the payment wave shipped; next session completes ALL remaining integrations

Owner mission (verbatim): **"in the NEXT session we will complete ALL
remaining integrations so that NOTHING IS UNDELIVERED to the
end-user."**

## 1. What shipped this session (all CI-green, deployed, live-verified)

Head at close: `0b527ee`. Session commits: `78f506f` (dead widget
surfaces), `889a3c7` (agent-first tabs), `47cfb66` (Privacy Lockdown
first-run deadlock fix, android), `9e5a7a9` (/guru page + the-gurus
CTA), `1af7e99` (llms.txt header), `4a005f6` (r.41 price flip),
`509f963` (violations ledger), `b127777` (/gurus → /the-gurus),
`7cae489` (the payment wave), `0b527ee` (r.72 seal). The full
live-state table lives in AGENTS.md's SESSION STATE 2026-12-19 block.
Everything user-facing in the web lane is DEPLOYED: the widget tabs,
/guru (crypto-only + on-ramps), the /pricing makeover + r.25 sweep,
PayPal plan rails on /account, r.21's post-scan CTA, the crash-lane web
half, the r.41 prices everywhere.

## 2. The remaining integrations (the next session's list)

Ordered by dependency, not size:

1. **The two real purchases** (OWNER-side, real money): the buy path is
   live-verified to the buyer-approval boundary (real order create,
   real paypal.com token, honest 422 on unapproved capture) — the last
   unexercised link is the buyer's click + capture + crediting. Cheapest
   full-validation pair: **Rootz Lite $2.50 + Monthly $5** (one 30-day
   term + the aliased monthly plan). After both settle → **r.22's
   bring-back copy ships** (it waits on exactly this).
2. **The api lane's two routes** (handoffs delivered, read from their
   side): `POST /v1/billing/crypto/checkout` (plan whitelabel crypto —
   docs/HANDOFF-2026-12-19-api-plan-crypto-rail.md) and
   `POST /v1/telemetry` (the GlitchTip tunnel —
   docs/HANDOFF-2026-12-19-api-telemetry-tunnel.md, which also carries
   their r.72 label fixes: 3 comment spots + the create_card_checkout
   MCP tool name). When each lands: the /account crypto entry wires in
   (PayPal + crypto both rails, r.19) and the crash lane goes live
   (the web half is shipped + inert).
3. **BE-1** (the api lane's queue — chat agents backend; needs
   `wrangler secret put NANOGPT_API_KEY` at switch-on): when it lands,
   the widget tabs' agent turns go live end-to-end (today the agent
   surface degrades 404 → collapse by design).
4. **The agent-mark pick** (OWNER): candidates a + b are committed at
   `apps/web/tools/assets/agent-mark-v1-{a,b}.png` (prompt:
   `agent-mark-prompt-v1.txt`; generator: `apps/web/tools/gen-image.py`
   — the NanoGPT key is read at runtime from pi's auth store, never in
   git). Pick one → swap the picker art + the toggle icon.
5. **Rootz Lite metered count** (OWNER's number, rec 10/mo): one-line
   dict edit ×4 locales when ruled — the card ships count-free today,
   honest.
6. **The /guru pack cards** can get the same sales-card treatment as
   the /account plan cards (gradients + graphics) if the owner wants
   visual unity.
7. **The /account "forget this account" affordance** — flagged when
   r.67 made /account persist the number; unruled. Ask.
8. Infra leftovers: raise `src/lib/e2e.test.ts` testTimeout above
   vitest's 5s default (VM flake, environmental); the namecheap AVX
   capability question (optional — the web lane is permanently on the
   webhost VM).

## 3. Standing rulings that bind the next session

- **r.72**: NOWPayments 100% crypto-only FOREVER (admin seal d9d9cd1;
  carried in this repo's AGENTS.md). Cards = PayPal on /account, period.
- **r.67**: /account is the exclusive sign-in surface — no account
  entry fields anywhere else, ever.
- **r.25**: "subscription"/"Subscribe" banned sitewide — "upgrades
  with term limits", "Upgrade".
- **r.57/68 + 1(a)**: widget tabs render only for stored-account
  visitors; anonymous = the plain human chat, exactly.
- **Zero-code pushes never pay a CI gate** (rule 8) — the paths-ignore
  sets are tuned; check `git diff --name-only @{push}` before pushing.
- **Any kill of pnpm/runner processes on a shared box gets a survivor
  check in the same command** (the store-sqlite incident, VIOLATIONS.md).

## 4. Device + runner state

- redfin: app 26.12.17 rolling (47cfb66 content), rootzd module
  v26.12.19/code 10, radios at byte-identical baseline, Privacy
  Lockdown profile dormant (empty, verified). The device was handed
  back mid-matrix after all four steps passed.
- webhost VM (apecsdev): clock self-heals hourly (sudoers NOPASSWD
  date + cron); the runner is a systemd --user service (linger on);
  the other three lane listeners run as before. The VM root password is
  with the owner — never in git (rule 3a).
- namecheap runner: healthy, carries the android/rootzd lanes.
