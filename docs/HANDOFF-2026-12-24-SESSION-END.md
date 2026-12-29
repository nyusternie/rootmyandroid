# HANDOFF — 2026-12-24 session end: the funnel wave, /pay surgery, the
# PayPal recipient, app release 26.12.24, and the F-Droid close-out

The continuation of the 2026-12-23/24 analytics-review wave. Read
AGENTS.md SESSION STATE PART 5 + the F-Droid section first — this doc
is the narrative record with the receipts.

## 1. The /pay surgery (owner: "rootmyandroid.com/pay looks completely
   USELESS — i think we should just DELETE IT")

**VERIFIED BEFORE TOUCHING — the page is not dead code.** /pay is the
whitelabel INVOICE SHELL: `public/_redirects` serves every
`/account/payment/<id>` URL from the /pay build (the 200 rewrite), and
`account.ts` forwards every crypto checkout's `?payment=<id>` there
(the live plan-time rail). A blind delete would have broken the
invoice flow.

What shipped instead (the useless surface died, the rail lives):
- The 5 locale wrappers (es/ru/ko/zh/ar pay.astro) DELETED — the shell
  renders English-only through the rewrite anyway.
- '/pay' OUT of LOCALIZED_ROUTES (no hreflang, no locale URLs); the
  pay dict entries stay registered (the shell renders d.pay; removing
  them would churn the dictFor union type for zero visible gain).
- Sitemap: the shell is excluded (the astro.config filter grows the
  /pay pair — never-index).
- Every BARE visit 301s to the payment entry: /pay + /pay/ → /account,
  the five former locale variants → their locale's /account (direct
  targets, no chains).
- The shell SELF-HEALS: `payment.ts` no-id branch →
  `location.replace('/account')` (the "Hold on" no-payment-id dead-end
  modal deleted with it; the attention modal stays for real errors).
  errNoId copy + data attr purged ×6 locales (dead-string law).

**THE INCIDENT (caught by the mandatory live probe, fixed forward):**
the first attempt changed the rewrite destination to the FILE form
`/pay/index.html` — live-probe: `/account/payment/<id>` answered 404
(Pages does not resolve file-path rewrite destinations; it 308-
normalizes file paths, and rewrites do not follow that). Reverted to
the route form `/pay/` within minutes + re-probed: the rail serves 200
with the shell markup, the no-id forward is in the deployed bundle,
bare /pay 301s. LESSON: after any _redirects change, probe BOTH the
rewrite source path AND its target class live before calling it done.

## 2. The timer-outlives-DOM class — SECOND instance + the law

The /pay push went CI-red on `document is not defined` AGAIN — but a
DIFFERENT timer this time: the support widget's placeholder rotator
(support.ts module-scope `setInterval` touching `document.activeElement`
after suite teardown). The b2a038f poll-chain guard had fixed only the
observed stack. Class sweep shipped: BOTH support.ts module-scope
intervals (the nudge tick + the rotator) now carry the
`typeof document` env guard — zero production change (a browser always
has document); a torn-down test env returns early. deposit.ts:220 is
exempt-by-design (stored + cleared + captured-ref callback only).

**THE LAW (VIOLATIONS.md 12-24(c), also in the code comment): NO
module-scope timer in a suite-tested script may touch the `document`
global unguarded.** When this class bites again, sweep the class, not
the stack.

## 3. The PayPal recipient notice (owner order: "IT'S IMPORTANT TO
   DISPLAY 'House of SDOT, LLC' … directly next to the PayPal button")

`payeeNote` renders DIRECTLY UNDER the #paypal-mount on /account (the
site's ONLY PayPal surface — verified by grep: one mount, both rail
scripts checkout.ts + plan-rails.ts target it). ×6 locales: the words
translate, the LLC name NEVER (glossary law). Live: "Payments received
by House of SDOT, LLC" / "付款由 House of SDOT, LLC 接收". The EVENTUAL
rename to "ROOTED DROID LLC" is owner-stated, NOT shipped — the code
comment guards the line; never change it without a fresh owner order.

## 4. APP RELEASE 26.12.24 + the F-Droid close-out

- **v26.12.24** (owner: "GO with the next release"): tag at the bump
  commit `c6cb877f97a2cb292ad129699ae4864c715e87c6`; changelogs en-US +
  es-ES (fastlane); the train = secure sync (the on-phone tap
  approvals + the every-connect prompt), the GURU energy display
  rebrand, the opt-in analytics refinement (the four funnel dimensions
  + plan_view + account_created; consent-first unchanged). Assets:
  app-fdroid-release.apk 14,460,542 B sha256
  `fb24975da3cf85de053e381f60ce70693f732f26dd8326a6ce4e9b9b927b1e53`;
  app-appstore-release.apk 14,460,590 B. No manifest changes
  (permission diff v26.12.23..v26.12.24 is empty — verified).
- **MR !63988** (the owner's MR-route order): opened per the
  fdroid-submission skill, 13a preflight PASSED (recipe sha256
  `6f6083bab132bb7ede951a2eba0d767424cc3ff85f1b7a17b5324dc3bddb4244`,
  scanner ERROR count 0, +34/−2 off upstream master), pipeline GREEN.
- **the maintainer CLOSED it: "It's on auto update so no need to open MRs."**
  — and the close was correct: the bot commit `d4c0682399` had already
  appended 26.12.24; upstream master carries CurrentVersion 26.12.24.
  The owner sent the follow-up himself (agent drafted /tmp/the maintainer-
  followup-63988.md, never posted; final wording the owner's): the
  index-lag misread acknowledged, the proactive telemetry heads-up,
  "we'll trust the bot going forward").
  **STANDING POLICY (recorded in AGENTS): NEVER open another
  version-update MR for this app — the bot appends every tag; version
  bumps need NOTHING from us but the tag.**
- **Index state at close**: the 2026-12-23T17:56Z index deploy shipped
  **26.12.19** (suggestedVersionCode 20261219; "keep latest" skipped
  26.12.22/23). 26.12.24 rides the next deploy (cadence 43–95h,
  median ~57h) — watch with
  `node apps/android/tools/check-fdroid-public.mjs` + the repo-APK
  `/repo/com.rootmyandroid_20261224.apk` 404→200 tripwire.
- Operational trap (hit + recovered): the 13a preflight leaves the
  fdroiddata checkout dirty → `checkout -b` silently ABORTS and the
  commit lands on the OLD branch — always `git status`/branch-confirm
  before the recipe commit. (Moot under the standing policy, but
  recorded for any future fdroiddata work.)

## 5. Where everything stands (the queue)

- **The funnel beacons are LIVE in the released APK** — the admin
  verification recipe (`plan_view > 0`, `account_created > 0`,
  dimensions non-NULL on new rows) lights up as users update; re-read
  with the admin lane ~14 days after adoption.
- **The on-device smoke of the v26.12.24 APKs** (owner window).
- **F-Droid index watch** for the 26.12.24 deploy (above).
- The app-beacons reply to the admin lane:
  docs/HANDOFF-2026-12-24-app-beacons-reply.md (the release gate it
  flagged is now satisfied — the release shipped).
- Standing from earlier: hazel.webp at the media origin (the
  admin/media lanes mint it), the e2e timeout raise, the /guru funnel
  watch (the owner's "if I'm missing them, so are others" concern —
  the modal standard + this session's fixes are the answer so far).

## 6. THE SECOND WAVE (late 12-24 — read AGENTS SESSION STATE PARTS
   6 + 7 for the full records)

- **The delivery set reconciled** (admin manifest bf794ff): the
  crypto-first P0 SHIPPED + LIVE (all three pay surfaces reorder +
  payeeNote on every mount); the retry-with-hints "unimplemented" row
  CORRECTED (live-bundle receipts); the Guardian URL-merge
  recommendation WITHDRAWN by the admin lane themselves and superseded
  by the client-buildout order.
- **/guardian is the parental-control console** (Phase 1, live): the
  PRO-gated media/camera-roll viewer (server-authoritative 402 → the
  locked state mounting the full rails) + the consent panel (grant/
  revoke; state from action responses — a consent READ route is asked
  of the api lane). Beacons: guardian_media_locked/view,
  guardian_consent_change.
- **Hazel's guaranteed scan chip** (live): persistent, composer-
  adjacent, tab-open-visible; hazel_scan_offer_click + /scan.
- **OWNER TEST MODE** (live): ?rma_test=1/0 toggle; armed = beacons
  dropped + X-RMA-Test on every API call + the observable badge with
  the × off-switch.
- **CI discipline hardened**: astro check is a standing pre-push step
  after any .ts change (VIOLATIONS (e) — the first red was mine);
  network-guarded waitFors carry explicit windows (VIOLATIONS (f) —
  the second red rode the VM's crash-loop).
- **Runner infra**: the APECS VM crash-looped twice; restarted
  headless from the workstation (VBoxManage); the runner
  auto-recovered; POST-REBOOT CLOCK FLAG — the VM clock came up ~10h
  ahead, verify on the next runner touch.

**The queue after the second wave:** the terminal surfacing + the KAO
countdown (the two web P1s, specs read), the api lane's consent READ +
their Owner Test Mode server half + Phase 2 read rails (messages/calls),
the admin Phase 2s (scan→widget handshake, the mobile dead-end
recovery), the F-Droid index watch for 26.12.24 (the check-fdroid-public
probe + the repo-APK 404→200 tripwire), and the 2027-01-07 joint
analytics re-read.
