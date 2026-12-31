# HANDOFF — THE MOBILE CYBERPUNK MAKE-OVER + THE SCAN-REPORT FUNNEL — 2026-12-30

**From:** the mobile/app lane · **To:** the next session (post-compaction)
**Branch:** `mobile-cyberpunk-funnel` (from master `98e268f`; NOT merged —
master pushes are release events only). Head `4e5c7bf`.
**Commits:** `8b0267d` (make-over 1st wave + funnel) · `9af53ab` (funnel
analytics) · `da58449` (copy sweep: Plans → Upgrades, Order Waiting →
Upgrade Waiting) · `4e5c7bf` (cold-start pending check + dismiss clears
the pending order).
**Build:** `gh workflow run android.yml --ref mobile-cyberpunk-funnel -f
build_only=true` → run `52868286944` GREEN (both release APKs, apksigner
cert gate green). APK `rootmyandroid.apk` 15,241,975 B, sha256
`671a269263c1058b532e2512c89fd40cfb30fd45e453961e5746df1d632ff26f`
(verified both hops: host download + `/data/local/tmp`).
**Installed on the Pixel 5** (redfin, `0C151FDD400648`) for the owner's
review; left on the Scan tab. Gates measured: apps/android jest
**254/254** green (incl. new `__tests__/funnel.test.ts` + nav-choice
cases), tsc clean except the pre-existing `usb-host.ts:264` flag, eslint
0 errors, gate-10 **151 controls, 0 dead**.

**The admin handoff this builds:** `rootmyandroid-admin/docs/HANDOFF-2026-12-30-scan-report-funnel.md`
(owner: "YES, THAT'S THE HANDOFF") + companions `HANDOFF-2026-12-30-money-pipe.md`
and `HANDOFF-2026-12-30-hazel-funneling.md`. NOT yet copied into this
repo's `docs/` — the admin-lane file stays the source (read-only sibling).

---

## §1 — THE OWNER RULINGS THIS SESSION (all recorded in AGENTS.md)

**Objective 1 — the Cyberpunk 2077 UI make-over (mobile):**
1. **Theme:** BOTH THEMES — dark neon console components in BOTH OS
   themes, page background follows the OS light/dark setting (the web
   rule, apps/web/src/styles/global.css:478-556).
2. **Palette:** "the NEW web theme is what i want in the mobile app as
   well ... be sure to AVOID the OLD themes" — the console token block
   verbatim (global.css:505-556) + the neon trio #fcee0a / #00f0ff /
   #ff2a6d (global.css:40-45); old themes retired (the #3DDC84-seeded
   M3 defaults, the blue accents, the retired amber #D29922).
3. **Scope:** a 1ST WAVE to confirm agreement on the makeover, then the
   COMPLETE PROCESS (remaining screens).
4. **Typography:** "YES! i want you to adopt the SAME FONTS AS WEB" —
   the system body stack + Orbitron (--font-display; static instances
   Orbitron-Bold.ttf + Orbitron-Black.ttf bundled, SIL OFL).
5. **Native approximation:** "close should be good enough" — closest
   native RN approximation, zero new dependencies.

**Objective 2 — the scan-report sales funnel:**
1. **Plain-text law amended (2026-12-30):** the tappable funnel ships
   for F-Droid + direct APK ONLY; Google Play / Apple Store versions
   keep the plain-text direction ("we cannot afford to remove it,
   because we'll need it later"). Gate = INSTALL SOURCE, not flavor
   (the direct APK is the appstore flavor — same binary as Play).
2. **New Upgrades screen:** "PRICING SCREEN WITH ALL 4 OPTIONS" ...
   "THIS PAGE SHOULD BE LINKED TO DIRECTLY FROM THE FREE SCAN REPORT" ...
   "FEWER SCREENS THE BETTER, DIRECT PAYPAL BUTTONS ARE IDEAL".
3. **Report block:** "FOR THE DEVICE SCAN FUNNEL, LET'S FOCUS ON ROOTZ
   LITE/PRO NOT SO MUCH THE GUARDIAN ANGEL".
4. **Account moment:** "PLEASE AUTO-CREATE A NEW ACCOUNT AFTER THE FREE
   DEVICE SCAN — NOTE: THIS IS THE SAME AS WEB"; if still no account at
   the Upgrades screen → direct them to the ACCOUNT SCREEN to create OR
   to the FREE SCAN.
5. **Return-to-app:** "CAN RETURN TO THE ACCOUNT SCREEN, WHICH SHOULD BE
   WIRED TO DETECT A RECENT PAYMENT AND THEN OFFER A CLEAR NOTIFICATION,
   PERHAPS A BOTTOM SHEET" + "PLEASE USE PAYPAL 'BEST PRACTICES'"
   (server-side create, approval via approve_url, idempotent status
   poll/capture, webhook as source of truth, never trust the redirect).
6. **Rails:** "PRIORITIZE CREDIT CARD + PAYPAL (SAME AS THE PAYMENT
   COMPONENT ON WEB). HOWEVER, WE CAN OFFER ADDITIONAL OPTIONS, INCL
   CRYPTO" — PayPal/card shipped first; crypto pending.
7. **Hazel:** "HAZEL SHOULD BE PRIORITIZING EITHER: FREE DEVICE SCAN /
   UPGRADE TO LITE/PRO — SHE MUST KNOW HOW TO OFFER BUTTON/INTENTS
   DIRECTLY IN CONCIERGE CONVERSATIONS" (the app routes those intents
   natively; the prompt/catalog is the api lane's half).
8. **`report_plan_view` detail:** owner did not know → sources reviewed:
   no consumer exists yet (zero matches in rootmyandroid-admin/src; the
   app-events reader uses detail only for screen_view/tool_launch/
   app_open); the existing convention is the app plan id (`plan_view`
   keyed on plan.id; receipt `plan_view guardian-lite`; report_checkout_click
   = plan id) → **detail = app plan id** (`rootz-lite` / `rootz-pro` /
   `guardian-lite` / `guardian-pro`).
9. **Copy:** "CHANGE 'PLANS' TO 'UPGRADES' — WE DO NOT WANT TO GIVE THE
   IMPRESSION OF 'SUBSCRIPTIONS'"; "CHANGE 'ORDER WAITING' TO 'UPGRADE
   WAITING' — ALL LANGUAGE SHOULD BE FRAMED AROUND LITE/PRO UPGRADE".
10. **Privacy + analytics:** "MAKE SURE TO RESPECT OUR PRIVACY POLICY,
    WHILE ALSO MAXIMIZING OUR ANALYTICS — WE WANT TO KNOW HOW SUCCESSFUL
    OUR FREE SCAN => PAYMENT FUNNELS IS PERFORMING".

---

## §2 — WHAT SHIPPED (branch `mobile-cyberpunk-funnel`)

### 2.1 The token system (the web's NEW theme verbatim)
- `apps/android/global.css`: `--page-*` tokens (OS light = web
  `html[data-theme='light']` block :352-419; OS dark = the web `@theme`
  block :48-176) + the fixed console ladder on the existing `--m3-*`
  names (web console block :505-556) + `--console-*` extras + the neon
  trio `--cyber-yellow/#fcee0a`, `--cyber-cyan/#00f0ff`,
  `--cyber-magenta/#ff2a6d`.
- `apps/android/tailwind.config.js`: existing M3 color names now resolve
  to the console ladder; new `p*` page colors, `console*` colors,
  `cyberYellow/Cyan/Magenta`, `font-display` (Orbitron-Black) +
  `font-displayBold` (Orbitron-Bold).
- `apps/android/cyber-theme.ts`: the JS twin (`cyberColors` = the
  console M3 ladder; `cyberNeon`; `consoleInk`). `useM3()` (shared.tsx)
  returns `cyberColors` in both themes. `packages/shared/src/theme.ts`
  untouched (guardian-angel + ios keep their current tokens — out of
  scope; owner did not object).
- Fonts: `apps/android/android/app/src/main/assets/fonts/Orbitron-Black.ttf`
  + `Orbitron-Bold.ttf` (static instances generated from the OFL
  variable font `Orbitron[wght].ttf` with fontTools; the web ships
  `apps/web/public/fonts/orbitron-latin-var.woff2`).

### 2.2 The 1st-wave UI (shared primitives + shell + Scan)
- `apps/android/shared.tsx`: Panel = console card (bg surfaceContainerLow
  #080d11, border consoleLine #1e3038, 2px top hairline as 3 native
  segments yellow→cyan→green, HUD brackets yellow TL / cyan BR, Orbitron
  uppercase title); PrimaryButton = angular yellow CTA (font-displayBold,
  dark page ink); GhostButton = cyan HUD chip; Badge = yellow/cyan mono
  tag; InfoRow = cyan HUD chip; TabButton = yellow active pill (frozen
  pill fix preserved) + mono uppercase labels; ScreenTitle = Orbitron
  uppercase + cyan glitch shadow; BillingChip = cyan-hairline console
  chip; HelpSheet/ShareSheet/ConfirmSheet/TelemetryConsentSheet = console
  bottom sheets (cyan top border, yellow CTA / cyan chip pair); ToolRow,
  BackRow restyled.
- `apps/android/App.tsx`: status bar light-content on the console band;
  root `bg-pPage`; header band console + neon bottom hairline (3
  segments); floating dock console + consoleLine border; account / QR /
  Upgrades modal headers console + neon hairline (header-dark/light
  images removed); UpdateSheet console buttons.
- `apps/android/screens/ScanScreen.tsx`: page-level text moved to `p*`
  tokens; all panels/rows/buttons inherit the console primitives.
- NOT yet restyled (the complete process awaits the owner's 1st-wave
  verdict): Device hub + its 11 sub-screens, Files, Concierge screen,
  Account modal inner panels (they inherit console panels/rows/sheets via
  shared.tsx, but their outer page text still uses M3 classes — in LIGHT
  mode that text is console-light on the light page: the sweep is the
  complete-process work; the Pixel 5 review device is in DARK mode where
  it reads correctly).

### 2.3 The funnel
- `apps/android/funnel.ts` (new, pure, jest-pinned): `API_PLAN_IDS` (app
  catalog ids → api PLANS ids: rootz-lite→rootz_lite, rootz-pro→rootz_pro,
  guardian-lite→monthly, guardian-pro→guardian_pro), `apiPlanIdOf`,
  `funnelEnabledFor` (install-source gate: `!installerIsPlay(source)`),
  `parsePaypalCheckout`, `parsePaypalOrderStatus`, `PendingOrder` codec
  (`PREF_PENDING_ORDER`, 7-day max age), `parseCreatedAccount`,
  `isOrderComplete`.
- `apps/android/screens/ScanScreen.tsx`: auto-create account after a
  completed scan when none exists (`POST /v1/accounts` → `onAccountChange`
  + `account_created` beacon; "scan_account_creating/auto" notes);
  `scan_complete` beacon (coarse verdict `<rooted|unrooted>|<bootloader>`);
  the UPGRADE TO ROOTZ block directly under the Root panel (Rootz LITE +
  Rootz PRO rows + the r.122 automation line + CTA) — non-Play only;
  `report_plan_view` beacon (detail `rootz-lite`) on render.
- `apps/android/screens/PricingScreen.tsx` (new): the **Upgrades** screen
  (all 4 plans in planCatalog() order Rootz-first, direct yellow
  "UPGRADE TO <PLAN> — $X" buttons → `POST /v1/billing/paypal/checkout`
  {account_number, plan: apiPlanId} → store PendingOrder in prefs →
  `Linking.openURL(approve_url)` (native ACTION_VIEW, browser/Custom Tab);
  no-account panel (Create Account → Account modal; Run the Free Scan →
  Scan tab); payment notes panel (pay_note / checkout_note / payee_note);
  `report_checkout_click` beacon (detail plan id) on buy; `PaymentSheet`
  bottom sheet (confirmed / pending / error / cancelled).
- `apps/android/App.tsx`: `pricingOpen` full-screen modal (Account /
  GURU History pattern); `openPricing` (closes the account modal first;
  fires `plan_view` per plan — the funnel's plan-views step);
  `checkPendingOrder` (PayPal best practice: reads PREF_PENDING_ORDER →
  GET `/v1/billing/paypal/order/{id}` → credits/confirms COMPLETED;
  captures APPROVED via POST `.../capture`; shows PaymentSheet
  confirmed/pending/error; terminal non-completed clears the pref;
  `payment_confirmed` / `payment_pending` beacons; runs on cold start,
  app foreground (AppState active) and account-modal open); dismiss clears
  a pending pref (no nagging; webhook/status reconcile still credits);
  `funnelEnabled` from `UpdateModule.getAppVersion().installerSource`
  via `funnelEnabledFor` (resolved once at boot; default false until
  resolved).
- `apps/android/screens/AccountScreens.tsx`: AccountPanels props
  `funnelEnabled` + `onOpenPricing`; plan rows open the Upgrades screen
  when the funnel is enabled, else the existing PlanSheet (plain-text
  path kept for Play builds); `acc_plans_panel` = 'Upgrades'.
- `apps/android/screens/ConciergeScreen.tsx` + `concierge.ts`:
  `navTargetOf(route, { allowPricing })` — `/scan` → Scan tab; with
  allowPricing `/pricing`, `/rootz`, `/guardian-angel` → `{kind:'pricing'}`
  → `openPricing()`; everything else → the website guidance sheet
  (Play builds keep it); `choice_click` beacon (detail = choice label) on
  every choice tap; "Upgrade to Rootz" quick-action chip (non-Play only,
  `concierge_upgrade_offer_click`); props `openPricing` + `funnelEnabled`.
- `UpdateModule.kt`: API 24-29 `getInstallerPackageName` fallback so the
  install-source gate reads Play installs on Android 7-10 too (minSdk 24;
  previously API 30+ only).
- i18n: new keys in all 7 locales (`typeof en` parity): scan_upgrade_*,
  scan_account_*, pricing_*, pricing_pay_title, pay_sheet_*, 
  concierge_upgrade_chip; the Plans→Upgrades sweep + LITE/PRO upgrade
  framing (acc_plan_panel, acc_current_plan, acc_active_plans,
  acc_plans_panel, acc_pricing_note, acc_topup_note, acc_switch_msg,
  acc_replace_msg_saved, concierge_automated_note, pay_sheet_*).
- Tests: `apps/android/__tests__/funnel.test.ts` (plan-id map, gate,
  parsers, pending codec, account parser); `concierge.test.ts` nav-choice
  cases for allowPricing true/false.

### 2.4 The analytics (privacy-compliant, funnel-complete)
All through the existing opt-in, default-OFF sink (consent-gated at
record time; privacy policy §3 `apps/web/src/pages/privacy.astro:85-100`:
no identifiers, no account numbers, no device identifiers, no PII; the
server derives the daily-rotating hash; details are coarse):
- `scan_complete` — completed scan, detail `<rooted|unrooted>|<bootloader>`
  (the web's `scan_ready_root` twin).
- `report_plan_view` — the report block rendered, detail `rootz-lite`.
- `report_checkout_click` — a buy CTA tapped, detail = plan id.
- `plan_view` — per plan (4) on Upgrades screen open (the plan-views step;
  the existing PlanSheet keying preserved for Play).
- `payment_confirmed` / `payment_pending` — the return detection, detail =
  plan id.
- `choice_click` — every Concierge choice tap, detail = choice label.
- `concierge_upgrade_offer_click` — the upgrade chip, detail `app_pricing`.
- `account_created` — auto-create on scan (existing event, same sink).
- Server-side: `checkout_started` (detail `paypal:<api plan id>`) and
  `payment_completed` are already recorded by the api (unchanged).

---

## §3 — VERIFIED LIVE ON THE PIXEL 5 (2026-12-30/31, build `52868286944`)
- Installed `rootmyandroid.apk` sha256 `671a2692…` (both hops match);
  app launched; Scan tab rendered: Orbitron uppercase titles, console
  header band + neon hairline, console panels with the yellow→cyan→green
  top hairline + yellow TL bracket, yellow RUN SCAN CTA, yellow active
  dock pill. Pixel sampling: header `(15,21,25)`, panel bg `(9,13,17)`,
  hairline yellow/cyan/green at y657, CTA yellow `(250,238,80)`.
- Ran the scan: report populated (Pixel 5 redfin, Android 14, bootloader
  Unlocked, Rooted Yes, Integrity Failing); UPGRADE TO ROOTZ block
  rendered with Rootz LITE $2.00 / 30 days + Rootz PRO $15.00 / 365 days
  + the automation line + SEE UPGRADES CTA (the device already had an
  account, so no auto-mint happened — the auto-mint path is
  jest-covered + the web parity).
- Tapped the CTA → UPGRADES screen: all 4 plans, direct
  "UPGRADE TO ROOTZ LITE — $2.00" / "UPGRADE TO ROOTZ PRO — $15.00" /
  "UPGRADE TO GUARDIAN ANGEL LITE — $5.00" / "…PRO — $30.00" buttons,
  Payment panel with the card/PayPal note + payee note.
- Tapped UPGRADE TO ROOTZ LITE — **PayPal order-create worked live**
  (POST /v1/billing/paypal/checkout → approve_url opened in Chrome:
  paypal.com/pay?token=…); backed out WITHOUT approving (no charge) →
  returning to the app showed **UPGRADE WAITING** ("Your upgrade is
  waiting — one tap finishes it" / COMPLETE UPGRADE / DISMISS); cold
  start also showed it; DISMISS cleared the stored pending order (verified:
  next cold start, no sheet). NOTE: this left one unapproved PayPal order
  + a `checkout_started` event (paypal:rootz_lite) on the device's
  account; the pending pref was cleared by the DISMISS. The api's
  webhook/capture are server-side and untouched.
- Account modal: UPGRADE TIME / Current upgrade / UPGRADES panel; plan row
  → UPGRADES screen (verified).
- Telemetry consent left OFF (tapped NOT NOW on the crash-consent sheet);
  the device is left on the Scan tab.

---

## §4 — OPEN ITEMS / NEXT SESSION (session-end state, 2026-12-31)

**DONE this session:**
- **The complete makeover rollout** — every remaining screen migrated
  (Device hub + sub-screens, Files, Concierge, Account modal inner panels,
  GURU History, Scan leftovers, QR footer) + the light-mode page-text
  sweep (page `--page-*` tokens, console panels fixed dark neon).
- **The `/why` links** — About section (beside the social links) + the
  free scan report (below the plan-upgrade CTA).
- **The Device Readiness Certificate + the Manual Root / Assisted Root
  cards** — `rootReadiness()` (web twin), READY TO ROOT! only for an
  UNROOTED unlocked device, ALREADY ROOTED! for a rooted device, the
  locked-bootloader one-step / one-switch variants, unverified for
  unknown; Manual Root → the guide, Assisted Root (Our Gurus) → the
  Plans screen.
- **The Plans copy** — the 2026-12-30 Plans→Upgrades sweep REVERTED by
  owner order: still PLANS, "subscription" stays banned; the
  upgrade-action CTAs and the payment-sheet titles stay.
- **The v26.12.31 release cut** — see §5 (tag `v26.12.31` @ `73b30e9`,
  Android tag CI `52878151326` green, Web CI `52878132359` green on
  attempt 3, both APKs published).
- **The admin handoff reviews** — see §6.

**STILL OPEN (next session):**
1. **Crypto rail** on the Plans screen (owner: "we can offer additional
   options, incl crypto") — PayPal/card shipped first; the whitelabel
   crypto deposit panel (POST /v1/billing/crypto/checkout + status poll)
   is the follow-up; no QR lib in the app (address text + poll).
2. **The v26.12.31 F-Droid bot append watch** — the tag is the trigger
   (UpdateCheckMode: Tags + AutoUpdateMode: Version; no MR); watch with
   `node apps/android/tools/check-fdroid-public.mjs` + the repo-APK sha.
3. **The admin handoff docs** are only in the admin repo
   (`rootmyandroid-admin/docs/HANDOFF-2026-12-30-scan-report-funnel.md` +
   money-pipe + hazel-funneling + the 2026-12-31 handoffs); the admin
   file stays the source (not copied into this repo's docs/).
4. **The api lane's half:** the Hazel prompt/catalog reorder (scan first,
   LITE/PRO upgrade choices — rootmyandroid-api/src/lib/choices.js D1
   choice_sets), surface:'app' funnel stamping, pending-order
   account-state injection (the app already handles its own pending pref
   without it), the web parity check §4 of the scan-report handoff.
5. **The stale untracked docs** in the working tree (3 api handoffs) were
   left untouched (not committed by this lane).
6. **The free scan report iteration** — the owner: "we can always
   continue to iterate on the free scan report in future sessions"
   (the unrooted-device report expansion was paused for the release cut;
   the certificate + the Manual/Assisted cards shipped in v26.12.31).
7. **The pre-existing flags** (untouched): `usb-host.ts:264` tsc error;
   the RootDeviceScreen exhaustive-deps lint error; the Pushy branch
   (`pushy-concierge`, not merged — the reply-row mystery + the Doze
   degradation still gate it).

---

## §5 — THE v26.12.31 RELEASE CUT (2026-12-31, owner GO + changelog sign-off)

**Tag:** `v26.12.31` @ `73b30e9` — the merge of `mobile-cyberpunk-funnel`
(`c658ca5`) + the release-cut prep commit (`73b30e9`: versionCode
`20261231` / versionName `"26.12.31"` + the changelogs ×7 in
`fastlane/metadata/android/<locale>/changelogs/20261231.txt`).
**Android tag CI:** run `52878151326` GREEN — full workspace tests, both
release APKs (appstore + fdroid), the apksigner cert gate verified, the
v-tag release assets published.
**Release:** `v26.12.31` — "Root My Android (Android edition) v26.12.31"
(not prerelease), assets:
- `app-appstore-release.apk` 15,252,319 B sha256 `287d3e7caa5d7339d0092836f85051e215936eca3a7a0ce26a0f34bcf1b43960`
- `app-fdroid-release.apk` 15,252,307 B sha256 `28a6fb735e6328db67b4653bc60baff9ab3770c4641677acd9b19a179e0bac40`

**What the release carries (app delta since v26.12.29):** the Cyberpunk
2077 console make-over (complete screen rollout), the scan-report upgrade
funnel (F-Droid + direct APK; Play keeps the plain-text path), the Device
Readiness Certificate + Manual/Assisted Root cards, the `/why` links
(About + scan report), the Concierge upgrade chip + native pricing
intents, the Plans copy (the 2026-12-30 Plans→Upgrades sweep REVERTED
2026-12-31 by owner order — still PLANS; "subscription" stays banned;
the upgrade-action CTAs and the payment sheet titles stay), the
consent-gated funnel beacons, UpdateModule installer source on API 24-29.

**The certificate rule (owner confirmation 2026-12-31):** "READY TO
ROOT!" renders ONLY for a NOT-rooted device with an unlocked bootloader
(`rootReadiness()` checks `rooted` FIRST, `apps/android/scan.ts:246-257`;
pinned in `__tests__/scan.test.ts:135-136`); a rooted device (the Pixel 5
redfin fixture: `suPath` + Magisk) gets "ALREADY ROOTED!". A locked
bootloader renders "READY TO ROOT — ONE STEP FIRST" / "READY TO ROOT —
AFTER ONE SWITCH" (no "READY TO UNLOCK?" copy — owner ruled fine
2026-12-31). An unknown bootloader renders "READINESS NOT CONFIRMED".

**Changelogs ×7 (char counts / max line):** en-US 440 / 52 · es-ES 426 /
49 · de-DE 440 / 48 · ru-RU 421 / 46 · ko-KR 227 / 29 · zh-CN 194 / 28 ·
ar 366 / 47 — all under the 500-char file budget, max line under the
61-char cap.

**F-Droid:** the bot appends `v26.12.31` on its cycle (UpdateCheckMode:
Tags + AutoUpdateMode: Version — the tag is the trigger; no MR). Watch
with `node apps/android/tools/check-fdroid-public.mjs` + the repo-APK
sha.

**Pixel 3 (`blueline`, Android 12) review device:** the scan ran on the
unrooted unlocked device and the report rendered the certificate
(READY TO ROOT! / Bootloader unlocked — this device is ready to proceed.
/ PIXEL 3 (BLUELINE) / SCAN VERIFIED), the UPGRADE TO ROOTZ block
(Rootz LITE $2.00 / 30 days, Rootz PRO $15.00 / 365 days, SEE PLANS &
UPGRADE, WHY ROOT? — LEARN THE BENEFITS!) and the two cards (FREE GUIDE /
MANUAL ROOT / READ THE GUIDE › ; OUR GURUS / ASSISTED ROOT / SEE PLANS &
UPGRADE ›). The owner disconnected the Pixel 3 after the review.


---

## §6 — THE ADMIN HANDOFFS REVIEWED (2026-12-31)

**`HANDOFF-2026-12-31-fdroid-payment-rails-asap.md` (admin `12caca0`)** —
reviewed against the repo; findings:
- **Gate 1 was already resolved** by the api lane's reply
  (`rootmyandroid-api/docs/HANDOFF-REPLY-2026-12-31-api-money-pipe-1.md`,
  commit `83e99ef`, gate run `52866324883` green, deployed 2026-12-31
  00:31 UTC): `checkout_started` fires AFTER `createOrder` succeeds, so
  the two "deaths" were not order-create failures; the api shipped
  `checkout_failed`, server-side `paypal_order_created`, and the
  `paypal_orders` table; live probe order `1DF12491Y0080661A`
  (rootz_lite $2.00, D1 row `status:'created'`).
- **The 12-29 05:21 death cannot be an app-context checkout**: our
  funnel commit `8b0267d` is dated 2026-12-30 18:42 -0500 (= 23:42 UTC
  Dec 30); master had no `paypal/checkout` in apps/android and no
  PricingScreen before the merge.
- **The 12-30 23:56 `rootz_lite` $2.00 `checkout_started`** matches the
  app-lane Pixel 5 device test that night (POST 200 → Chrome opened the
  approve URL, backed out without approving) — not a buyer death.
- **Gate 2's premise was false**: the funnel was NOT on master (master
  was `98e268f`; the commits lived on `mobile-cyberpunk-funnel`). The
  release cut this session did the merge + prep + tag (see §5).
- **Gate 3 contradicts the standing F-Droid policy**: AGENTS.md "NEVER
  open another version-update MR — the bot appends every tag on its
  cycle"; the MR lane is the owner-ordered escalation only and ALL fork
  pushes go through `tools/fdroid-submit/wrapper.mjs` (owner-signed GO
  record, HMAC key `fdroid-go.key` — unarmed). Path error: the
  fdroiddata recipe is not `apps/android/android/app/src/fdroid/`
  (Triple-T store listings); the in-repo recipe copy is
  `apps/android/metadata/com.rootmyandroid.yml`, stale at
  `CurrentVersion: 26.11.30` / `CurrentVersionCode: 20261130`. The bot
  path (the tag) is the live one; measured cadence 43-95h, median ~57h.
- Unverifiable from this repo: "80% share", "20-30% direct APK",
  "queue just moved".

**`HANDOFF-2026-12-31-top-guides-makeover.md` (admin `a0954c3`)** —
reviewed against the repo; verified accurate: the `/guide/<id>` URLs,
the in-text-only scan mentions, `RootzUpsell mode="guides"`, the
`updated: 2026-10-16` frontmatter + visible/JSON-LD dates, the five
"What you gain" bullets mapping to the existing why slugs, the carrier
warning paragraph, the QA log "Invalid image model specified" failures,
the two 1200×630 hero cards in the media repo, `/kernelsu` redirect,
`/how-to` links in (guides never link back), the 5-guide corpus, guides
en-only. Corrections: `/why` is the Gallery of Solutions with 15
solutions and 15 `/why/<slug>` pages (not "SEVEN benefits + 14");
the beacon should be the declarative `data-rma-event` +
`data-rma-event-detail` attribute (`analytics.ts:259-265` binds
`[data-rma-event]` at load) rather than an inline `window.rmaEvent`
handler; check-bootloader's "outcomes table" is a bullet list; the hero
cards are 775,932 B and 770,966 B. The 24h receipts are admin analytics
(unverifiable here).
