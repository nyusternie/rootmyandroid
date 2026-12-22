# HANDOFF 2026-12-22 — THE SUPPORT-WIDGET REWORK (shipped, deployed, owner-blessed)

Commit `e6d6cfa` · Web CI **50943798416 green (3m12s)** · live-verified in
the deployed CSS + bundle · owner verdict: **"PERFECT!"**. Three same-evening
owner orders, one package. Built while the api lane's CI held the window
(their runs 50936942037 + 50941047668; the push waited for their idle — the
standing collision rule honored).

## 1. The console dock (order: "it could push in from the right-side,
## shifting the entire page, similar to when i open the console.log panel")

- The panel is now a **full-height right drawer** (`100dvh`,
  `w-[min(24rem,100vw)]`) that **pushes the page body**
  (`body.support-dock-open { margin-right: min(24rem,100vw) }` with a
  matched 300ms transition; `motion-reduce` skips it). Open = the panel's
  translate class + the body class — the panel element never hides.
- **Mobile (CRITICAL, owner order):** full-screen sheet on phones; the
  view's bottom padding clears `env(safe-area-inset-bottom)`; **no
  auto-focus on open** (the keyboard never ambushes); mid-flow focuses
  (recovery, new chat) stay.
- Fixed-element sweep: the only fixed stragglers are the launcher itself
  (hidden while open) and the downloads verify modal (a deliberate
  overlay) — nothing visible misbehaves. Media queries see the full
  viewport (console behavior); the reflow is real layout reflow.

## 2. The de-clutter (order: "TOO MUCH TEXT and clutter")

- Static header title ("Support") — the tab row carries the surface; the
  "Resident Gurus" ×2 duplication died.
- Default-state notes are **SILENT** (fresh, picked, plain-assisted) — the
  placeholder carries the pick hint; only actionable notes render (the
  zero-balance /guru CTA + the AUTOMATED plan-covered copy).
- Guru cards are single-line (the "Standard answers, fast." captions
  died); the Send button is stateful — **"Ask Sage" / "Ask The Elder"**.
- The save-code **hex wall died** (A0 amended): one compact line points
  at the persistent "Copy code" row; the token still surfaces exactly
  once at creation.
- The thread grows `flex-1` — the 16rem cap is dead.
- **The email nudge amendment (amends 2026-11-08):** it NEVER fires while
  a Guru answer is the newest thread message, nor while a turn is
  mid-flight — only an unanswered visitor message nags after 60s.

## 3. No confirmation gate (order: "I DON'T THINK IT'S A GOOD UX TO ASK
## FOR CONFIRMATION BEFORE EVERY GURU ENGAGEMENT — JUST SHOW THE GURU
## BALANCE IN THE CHAT ALONG WITH THE COST OF THE RESPONSES, THE USER CAN
## MONITOR FOR THEMSELVES" — amends r.56)

- Send = the question posts + **the turn fires directly** — no quote
  card, no confirm button, zero interstitials (fresh threads still carry
  the question as the creation message — the create endpoint requires
  one, api support.js:377-378; the turn failing there still says plainly
  the question went to the human team).
- The **GURU balance rides the panel header** (`GURU balance 5.00`) — a
  verbatim string off the never-charging quote wire (never parsed,
  §4.1-F2), refreshed silently after every completed turn.
- The **per-response receipt** (verbatim charge, bottom of the response)
  is the primary transparency — un-quieted to text-dim.
- A 402 insufficient shows the honest numbers (`requiredUsd`/`balanceUsd`
  verbatim) + the /guru top-up link.
- The silent quote probe survives (tab entry + post-turn): it feeds the
  r.85 AUTOMATED collapse, the zero-balance CTA, and the balance display.

## 4. Gates + verification

vitest **325/325** (support suite: 19 — the quote-card tests became
direct-fire, 402-numbers, balance-header and nudge-amendment tests) ·
`astro check` **0 errors** · the styling gate OK · build green (935
pages). Live: the compiled CSS carries the push rule + the dock classes;
the deployed bundle carries the placeholder, `Ask ${name}`, the
balance-header prefix, the one-line save-code and the went-to-team note.

## 5. Open items

1. **api-lane ask (filed in the records):** display-formatted
   `chargeUsd` — the receipt shows wire-verbatim micro-charges (e.g.
   `0.0009128 USD`); formatting belongs to their lane, never client-side
   arithmetic (§4.1-F2).
2. The owner's on-device mobile eyeball (the sheet, safe areas, keyboard).
3. The ar-page RTL visual pass (dir=rtl shipped; physical-utility
   mirroring unaudited — the app glyph-audit precedent).

---

## ADDENDUM (same evening, f1f48ed, Web CI 50960234740 green) — four more
owner orders on the shipped drawer:

1. **"Ask a Resident Guru"** — /scan's READY TO ROOT verdict carries a
   second CTA that opens this drawer straight onto the Gurus tab
   (`window.rmaOpenGurus()`, exposed here; the automated lane).
2. **The × is BIGGER** — 2.5rem round hit area, 1.7rem glyph, hover fill
   + focus ring (was a 1.2rem text-only tap).
3. **The header reads "24x7 Support Center"** (amends the same-day
   plain-"Support" word; the tab row still carries the active surface).
4. **The intro greeting centers vertically** — `.support-greeting`
   (`margin-block:auto` / my-auto) splits the tall drawer's free space
   above/below the "Hi! Ask us anything…" intro; the greeting is removed
   on first message, so real threads are unaffected.

Tests 332/332; astro check 0; styling gate OK; build green; all strings
verified live in the deployed bundles + CSS.
