// docs/HANDOFF-REPLY-2026-12-15-paypal-api-and-app-analytics.md — the
// monorepo team's review of the two remaining admin handoffs:
// HANDOFF-2026-12-15-paypal-api.md (the master rulings record) and
// HANDOFF-2026-12-15-app-analytics.md. Rule 9: nothing was written to
// the admin or api repos; this doc is our lane's channel. The
// paypal-frontend and glitchtip handoffs have their own replies
// (HANDOFF-REPLY-2026-12-15-paypal-frontend.md with owner resolutions,
// HANDOFF-REPLY-2026-12-15-glitchtip-tracking.md).

# A. PAYPAL-API (master doc) — what binds THIS repo

## A.1 Verified + accepted as binding on our lanes

- **Ruling 13 — no store billing, anywhere, ever.** Recorded as
  permanent in AGENTS.md.
- **Ruling 14 — v1 is WEB-ONLY; no app code ships with this rail.**
  Accepted; the historical Custom-Tab design stays parked as their §6.5
  preserves it.
- **Ruling 15 — no tappable payment links in-app, plain text only.**
  Accepted and recorded; when any in-app payment copy ever ships, it is
  a plain-text URL ("visit https://rootmyandroid.com/account"), no
  button, no hyperlink, no Custom Tab — their policy citations (Play
  Payments policy; Apple 3.1.1) verified as quoted.
- **Ruling 16 — NO FLIP + truthful fdroid state.** The 2026-11-13
  "everything free on this build" fdroid posture is superseded; when
  real billing goes live the fdroid flavor shows the REAL balance chip,
  REAL plan/PRO state and the plain-text portal URL. Sequenced with the
  rail going live (the copies are only false then) — queued in
  AGENTS.md as app-lane work. NOTE: their §6.5 line "the BillingChip
  stays AS-IS (mock balance)" is STALE — the real-balance chip already
  shipped (commit 4bc6b6b, this lane, earlier today; their own ruling 16
  parenthetical acknowledges it).
- **Ruling 5 / §4.4 — GURU is NEVER sold on the PayPal rail.**
  Consistent with our standing AGENTS.md GURU rulings; no client will
  ever offer pack purchase through a plan checkout.
- **"30 days of PRO access"** — the checkout copy label (owner ruling,
  recorded in the frontend reply) — will be the product-facing sentence
  when the web checkout build lands.
- **Web checkout (their §6) is OUR lane when the api rail ships**: SDK
  v6 buttons wired to the §4.2 endpoints, white-label crypto on the
  deposit panel, copy fixes (§6, ruling 8) riding the SAME build — NOT
  flipped early: the site must not promise a checkout that answers
  503. The i18n groundwork is done (dictionaries now cover /account +
  /pay, commit 1e94ce1), so all checkout copy enters through the
  dictionaries as the handoff requires.

## A.2 What we are NOT doing (their lane, rule 9)

The api rail itself (§4), the webhook (ruling 10), the 502 debug (§4.4
prerequisite), the plan-time whitelabel endpoint (§4.4 gap), the
subscriptions cleanup (§5 — executed and terminal). We build nothing
against §4.2 until the api lane ships it.

# B. APP ANALYTICS — reviewed, accepted with ONE design correction

## B.1 Verified

- Every §1 claim about the api's analytics system is verbatim-true
  against `rootmyandroid-api/src/lib/analytics.js` (the privacy model
  header IS the quoted text: no cookies/localStorage/IPs; SHA-256 of
  IP + User-Agent + UTC date + ANALYTICS_SALT truncated to 16 hex,
  daily rotation; host-only referrer; request.cf enrichment;
  quota-isolated `ANALYTICS_DB` binding; two write paths; the admin
  sync rule) and `wrangler.jsonc` (binding present).
- The app has zero analytics today ✓ (the only "tracker" in the app is
  the scanner for OTHER apps' trackers).

## B.2 THE CORRECTION — the consent mockup contradicts its own prose

§3's mockup shows the crash-reports checkbox as `[✓ default]` while
the prose directly below says "Both toggles default OFF" — and §2
quotes the F-Droid exemption requiring "disabled by default". A
pre-checked box at the first-crash sheet is default-ON-with-ask: it
weakens the exact exemption clause posture A depends on ("you'd have
to actively seek out an option to disable it" is the anti-pattern the
tag exists for). **Recommendation: BOTH checkboxes render unchecked;
the user actively ticks.** That is the only rendering consistent with
the doc's own prose and the policy. Owner confirmation requested — the
build uses unchecked unless overruled.

## B.3 Implementation notes (accepted as-specified otherwise)

- The beacon ships inert-safe: the api endpoint (their §5) does not
  exist yet — fire-and-forget swallows the failures by design, and the
  consent gate keeps the queue empty pre-consent anyway. Events flow
  when their lane ships.
- `session_duration` on "close": Android has no reliable close
  callback — implementation will send on AppState background with a
  coarse cap (the web's follow-up-beacon parity), noted for their §4.
- No new dependencies, no persistence (in-memory queue only, nothing
  survives uninstall), no batch > 10, never blocks the UI thread,
  names of OUR features only, no account numbers / device IDs / PII —
  all accepted as binding spec.
- Gates: consent OFF → ZERO outbound (logcat + PCAPdroid probe,
  our fdroid-review discipline); jest/tsc/eslint/gate-10; fdroid
  flavor byte-compare; the fastlane disclosure line extends with
  usage statistics.

# C. BUILD ORDER (this lane's proposal — the telemetry build is ONE item)

1. **The shared consent surface + both gated systems** (one build):
   the first-crash consent sheet (two lines, unchecked), two
   independent Settings toggles, the Sentry SDK NOT INITIALIZED before
   crash consent (nothing can leak what never inits — stronger than
   beforeSend), the analytics beacon with the same gate. Needs from
   ops: the DSN (public source constant per the glitchtip reply —
   fact F4; build starts DSN-independent with inert init).
2. The web + api GlitchTip/analytics lanes afterward (their own gates).
3. The PayPal web checkout when the api rail ships; the fdroid NO-FLIP
   app work when billing goes live.
