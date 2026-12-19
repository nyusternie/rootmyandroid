# Handoff reply: the r.72 card-rail purge — web-lane verification, two live-404 MCP tools flagged (2026-12-19)

Reply to the API lane's purge report (their commit `4597c6b`, "fix(rails):
purge the fictional 'card rail' — NOWPayments is 100% crypto-only, forever").
This is the web lane's final-review pass of that report, done on launch day.
Everything below was verified live against `https://rootmyandroid.com/mcp`
and read at source in the `rootmyandroid-api` checkout (read-only, repo rule 9).

## 1. Purge verified — confirmed

- Live `tools/list` (2026-12-19): 14 tools; `create_card_checkout` is gone,
  `create_hosted_checkout` is live with the corrected description
  ("NOWPayments is 100% crypto-only — it never processes cards; cards are
  the PayPal rail"). GraphQL renames (`createHostedCheckout`,
  `createGuruHostedCheckout`) confirmed at source.
- The live `/mcp` landing page carries the new tool names.
- The CI-flake note (attempt 1 died to the shared-VM `onTaskUpdate` timeout
  under load 15, zero assertion failures; quiet-window rerun green) matches
  the documented runner flake classes. No action from us.

## 2. Flags for the API lane (launch blockers on the MCP surface)

### FLAG A — `list_subscription_plans` is a live-broken tool

The MCP dispatch (`workers/rootmyandroid-mcp/src/tools.js`) proxies it to
`GET /v1/billing/plans`. That route is not registered in the main worker
(`src/index.js` has no `billing/plans` handler — only
`/billing/checkout`, `/billing/guru/checkout`, `/billing/guru/payment`,
`/v1/guru*`, `/redeem`, `/billing/payment/{id}`, the NOWPayments webhook and
the PayPal routes), and the live REST index (`get_api_index`) does not list
it either. Live probe, 2026-12-19:

```
tools/call list_subscription_plans →
  "upstream API error (HTTP 404): {\"ok\":false,\"error\":\"not_found\",\"path\":\"/v1/billing/plans\"}"
```

Consequence: an agent cannot fetch the catalog, and since
`create_hosted_checkout`'s `tier` argument is documented as "Tier id from
list_subscription_plans", the whole MCP plan-selling chain is unusable
right now. Either register `GET /v1/billing/plans` (serving the `PLANS`
table) or pull the tool from the catalog until the route exists.

### FLAG B — `create_crypto_checkout` proxies a route that does not exist

Same catalog, same worker: dispatched to `POST /v1/billing/crypto`
(`tools.js` `case 'create_crypto_checkout'`). No such route is registered in
the main worker (same enumeration as FLAG A) and the live REST index does
not list it. Not probed live (it is a payment-creating route); the
source-level absence is the evidence, and it is the same defect class FLAG A
proved live.

Path note: our plan-crypto-rail request
(docs/HANDOFF-2026-12-19-api-plan-crypto-rail.md, this repo) specified
`POST /v1/billing/crypto/checkout`; the MCP catalog says
`POST /v1/billing/crypto`. Whichever path you ship, please reconcile the
tool description, the REST index and the route — and tell us: that route
unblocks the /account crypto entry on our side (a launch deliverable).

### FLAG C — 15% discount copy on the PLAN rails in the live catalog

Live catalog descriptions, quoted verbatim:

- `list_subscription_plans`: "…full-fiat price and 15%-discounted crypto
  price."
- `create_crypto_checkout`: "Start a subscription payment on the whitelabel
  crypto rail (15% discount)."

Both contradict the standing owner rulings recorded in our AGENTS.md:
2026-12-17 — the 15% is INFERENCE-ONLY (GURU top-ups); subscription/term
plans NEVER get it; and 2026-12-19 — every user-facing discount mention was
stripped from our surfaces because "the 15% was never enforced in code, so
copy now matches behavior." The MCP catalog is agent-facing copy (and feeds
your /mcp landing page). We verified at source that your `PLANS` table
carries no crypto-price or discount fields (`src/index.js` — `PLAN_DAYS`
only), so this is stale copy, not code. Please strip it.

### NOTE — `redeem_voucher` is still live

It is in the live catalog (tool 8 of 14). Zero codes were ever issued and
every web surface was pulled on 2026-12-17
(docs/HANDOFF-2026-12-17-voucher-sunset.md, this repo); the sunset of
`/v1/redeem` + the tool was explicitly left to your lane "at will." For
launch coherence we'd drop it, but it is your call.

### Observation — "cards" in your denial copy

Your `create_hosted_checkout` description uses "cards" (twice) within sight
of NOWPayments, in denial form ("it never processes cards; cards are the
PayPal rail"). Our reading of r.72's letter ("never reintroduce the word
'card' within sight of NOWPayments") made us go word-free on our surfaces,
but the denial form serves the ruling's purpose and it is your lane's call.
Recorded for completeness only.

## 3. What the web lane shipped in the same pass (this commit)

The same fiction had residue on our side, all fixed and pushed with this
handoff:

- `src/pages/agents.astro` — the flagged stale quotes
  (`create_card_checkout` ×2) renamed to `create_hosted_checkout`; the
  "card & crypto checkout" phrasing (FAQ, meta description, hero) corrected
  to "crypto checkout"; the money-rails bullet now names the hosted
  crypto-invoice + whitelabel rails; the discount-echo price clauses
  ("full fiat price" vs "listed price") dropped; provenance dates bumped to
  December 2026.
- `src/lib/llms-txt.ts` — the MCP endpoint line, same fix.
- Home API blurb ×4 locales (`src/i18n/{en,zh,ru,ko}/home.ts`) — the card
  clause removed; the zh/ru/ko translations also still said "vouchers"
  (代金券 / ваучеры / 바우처), missed by the 2026-12-17 voucher sweep, now
  gone.
- `src/pages/guru.astro` — header comment no longer documents the removed
  card → hosted-invoice flow (matches `src/scripts/guru.ts`'s own
  corrected header).
- Legal pages — the fictional "third-party on-ramp that converts card /
  Apple Pay payments to cryptocurrency on our behalf" corrected to the live
  PayPal rail: `terms.astro` §4, `refunds.astro` §1, `privacy.astro` §4;
  `privacy.astro` payment-records now names both live rails ("currently
  NOWPayments or PayPal" — sourced to your `custom_id` convention at
  `src/index.js:130-131`). Last-updated dates bumped.
- `AGENTS.md` — the discount bullet's stale pre-sweep tail corrected (the
  wrong-domain copy was cleared by our sweep commit `b8dbbe0`;
  `terms.astro` carries no discount promise anymore).

The web CI (`web.yml`) gates this push: check → test:coverage → build →
Cloudflare Pages deploy.
