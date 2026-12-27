# HANDOFF 2026-12-27 — THE UI-ITERATION SESSION (read FIRST after compaction)

The owner-driven device-review session: every order went local-build →
redfin → owner verdict, NO CI per change (the CI-discipline law born
here). **v26.12.27 is NOT cut — it awaits the owner's GO under the
release-cut sign-off law.**

## 1. THE LOOP (the law, proven ~8× this session)

1. Commit on the **`ui-review` branch** (branch pushes are CI-silent —
   web.yml fires on master only).
2. `gh workflow run android.yml --ref ui-review -f build_only=true` —
   assembles both release APKs, NO test suites, the apksigner CERT
   GATE always on, publishes the rolling prerelease → **~5 minutes**.
   A new dispatch AUTO-CANCELS the in-flight one (concurrency group).
3. `gh release download android-apk --pattern rootmyandroid.apk` →
   sha256 at every hop → `adb push` + `pm install -r` on redfin
   (`0C151FDD400648`, attached, powered) → `am start` → verify by
   uiautomator dump + **pixel sampling** (screencap → PIL → RGB
   values; NEVER eyeball images into context).
4. The ONE CI runs at the release point; the web support.test.ts
   dead-air flake (create-never-observed, 4 reds this session, green
   on rerun twice) resolves THERE.

## 2. THE SHIPS (ui-review chain, master HEAD = 906df1a for web+laws)

- **The GURU chip** (e280249): the dead dash is DEAD — `billingChipState`
  (balance | setup | pending); no account = the setup label; a failed
  one-shot fetch heals via the AppState-foreground refetch; the labels
  My GURU + USD Value (the display: GURU Energy title, My GURU row).
- **The locale wave** (8ad96bc): the app speaks SEVEN — de/ko/ru/zh
  dictionaries ×585 keys typed `typeof en` (tsc-enforced), 16 jest
  gates, i18n/index registration; the store listings ×4 (caps measured)
  + the 20261227 changelogs ×7 locales in the ruled bullet format
  (lines ≤61 chars / CJK ≤30; totals ≤500 — the F-Droid documented cap).
- **The Account screen** (f271f8f + 3f362df + the create-block fixup):
  the intro renders ONLY with no account; the registered state hides
  the raw input behind a **Switch Account** button → bottom sheet
  (instruction + input; the consequence ConfirmSheet still gates);
  `CreateTopUpBlock` = its own component, POSITIONAL (first section
  with no account; LAST section — after About — when signed in);
  the spent line = a small faded caption broken before "(1.00 GURU…)".
- **Docs OUT of UI** (3f362df): the reusable **HelpSheet + InfoRow**
  (shared.tsx) — 17 long-note sites converted across every screen;
  screens keep one-liners; "Learn more" opens the sheet.
- **About expanded** (3f362df): Check for updates + version + Open
  Source (MIT) → the repo + Website + Community → Discord + X.
- **TITLE-CASE law**: 56 en titles swept (es/de/ru keep their native
  conventions; ko/zh/ar caseless).
- **Spacing FINAL** (5689fdb, after the churn — READ THE DOCTRINE):
  **the vertical = M3 16dp rhythm (Panel mb-4)** was compliant ALL
  ALONG; the owner's complaints were ALWAYS the HORIZONTAL **GUTTER**
  (= the page padding). GUTTER = **12dp** (paddingHorizontal: 12).
  The 4dp/8dp compaction detours were my misreads — the doctrine: the
  gutter is horizontal, the rhythm is vertical, never conflate.
- **The background** (5689fdb): FLAT deep base + the cypherpunk
  ghost-hex-dump pattern tile (~10% ink, REPEATed, both themes) —
  NO body gradient (the vertical strip experiment rejected: "the left
  side renders different at the top"). The ONE sanctioned gradient =
  **the modal header bands, HORIZONTAL fade** (green cast at the left
  → container tone; Account + QR modals, consistent; the main app
  header stays flat full-width).
- **The white-footer fix** (87ce214): the account modal's SafeAreaView
  must keep its `bg-surfaceContainerLowest` floor UNDER the pattern
  Image — without it RN renders default WHITE below the scroll content.
- **THE WINGS PURGE** (d1eb99e + 97fdfa2 + 10ba3b3, owner order asked
  TWICE): the winged robot is DELETED from every platform — the app's
  BrandIcon vector (icons.tsx) is GONE (the header carries the cape
  render brand-mark.png); the web favicon + header + footer marks =
  the cape (deployed + verified in the served bytes); **the ban is
  standing law** (AGENTS brand rules + the brand-image skill): a
  winged glyph ANYWHERE is a regression. Only the Superman-cape
  render is acceptable, ever.
- **The brand-mark black tile** (e1a0019 + 329392c): the render's own
  near-black background was baked in — removed by edge-connected flood
  fill (the robot's enclosed darks survive); the favicon + apple-touch
  KEEP their tiles (tab favicons want one; iOS renders transparency
  black).
- **The nav makeover** (f284204 + a731af4): the M3 **floating dock**
  (rounded-m3xl, mx-3 mb-2, elevation 6, surfaceContainerHigh) with
  the pattern field hoisted to the ROOT (flows under the dock + the
  inset); the tab press highlight = the SQUARE native ripple — DEAD
  (TabButton is a Pressable with NO android_ripple; the feedback is
  the rounded ghost pill, primaryContainer/40 on inactive).

## 3. THE RELEASE (v26.12.27 — awaiting the owner's GO)

The sign-off package (shown + measured): the changelogs ×7 (Added:
the four languages / Improved: the GURU chip, no dead dash). The cut:
ui-review merges to master → versionCode 20261227 → tag → the ONE CI
→ both APKs (cert gate live) → the bot appends (NEVER a version MR).
The local-currency display question is OPEN with the owner (GURU is
USD-pegged; a user-settable currency needs an FX source ruling — api
rates route vs bundled table — + which currencies first).

## 4. LESSONS + ONE VIOLATIONS LINE (to write if not yet)

- The web-purge commit first landed on ui-review (wrong branch; caught
  by the "Everything up-to-date" push, cherry-picked to master same
  minute) — the gate: **verify the branch BEFORE a master-intended
  commit** (`git branch --show-current` in the pre-commit ritual).
- The support.test.ts dead-air test = the chronic create-never-observed
  class; rerun-failed is sanctioned; the architectural fix lands at the
  ONE-CI point, not mid-iteration.
- Measured verification beats eyeballing: every UI change verified via
  uiautomator text dumps + screencap pixel sampling (RGB values only).

## 5. THE STANDING QUEUE

Rootz pass 2 (owner's live review pending) · the F-Droid index watch
(serves 26.12.23; the 25/26/27 tags await the bot; tripwire
check-fdroid-public.mjs) · the 2027-01-07 analytics re-read · the
EOL/media/device-page blocked items · the web dict sweeps ride the
pre-27 CI · the OTHER LANE's remaining favicon work (their unit
shipped as part of the purge — icon.svg + apple-touch + their
Base.astro header hunk).


---

## 6. THE RELEASE CUT — v26.12.27 IS LIVE (owner GO: "DONE! IT'S
## PERFECT! CUT THE NEW RELEASE", 2026-12-27)

- **Tag `v26.12.27` @ `d185b09`** (master: the ui-review merge + the
  icon-vanish fix + versionCode 20261227 / versionName 26.12.27).
  Release: "Root My Android (Android edition) v26.12.27", BOTH APKs:
  appstore 14,642,006 B sha256 `30aa8f0c…1481a`, fdroid 14,642,018 B
  sha256 `282e3711…43043`. The cert gate ran (unconditional).
- **THE NAVBAR SAGA (closed, for the record):** the square active-pill
  bug = a backgroundColor mutation on the re-render pass dropping
  borderRadius (rounded at first paint, square after ANY tab switch —
  measured 400/400 corner fills with native StyleSheet numbers, which
  killed the class theory). The fix = the MOUNT-FROZEN pill (shape+bg
  set once at mount; active/pressed toggles OPACITY only: 1 / 0.4
  ghost / 0) + the icon as an ALWAYS-VISIBLE sibling layer (the first
  fix hid inactive icons — the icon rode inside the opacity-0 pill).
  Final receipts: identical corner fills 87/113/100/128 in fresh +
  post-switch + switch-back states; all three tab icons present.
  THE NAVBAR LESSON: measure the ACTUAL pixels of the reported defect
  FIRST — two misdiagnoses (container, press-ripple) preceded the
  first measurement.
- **The ONE CI (the release push):** first run red on CODECOV INFRA
  ONLY (GPG key import; the suite itself 453/453 + astro check 0
  errors IN THE SAME LOG) — rerun-failed went GREEN + deployed. The
  known-external-infra class, not a code red.
- **Wrong-branch incidents (2, both logged):** the web purge
  (VIOLATIONS (q)) and the mount-frozen pill committed to master while
  ui-review was intended — caught by the byte-identical stale-APK sha
  (1f201912 served twice); the sha-differs check is now part of every
  install. THE GATE: `git branch --show-current` before EVERY commit.
- **F-Droid delivery = the bot only** (standing policy): the tag is
  the delivery; the bot appends on its cycle → buildserver compare →
  the index tripwire (check-fdroid-public.mjs; the repo APK
  com.rootmyandroid_20261227.apk 404→200). The recipe gate ran GREEN
  on the tag. The changelogs 20261227.txt ×7 (ruled bullet format,
  measured) ship with the append.
- **redfin state:** build `f2db321e…` installed + owner-signed-off
  ("IT'S PERFECT!"); the release APKs above are the same content.

- **THE CHANGELOG CLOSURE (owner, 2026-12-27 session end):** the
  texts were NOT re-presented at the cut moment — a skill-§5 violation
  (VIOLATIONS (r)); the owner reviewed + approved them post-cut ("it
  looks fine"), BEFORE any user-facing surface served the text (the
  bot had not appended). The gate: the review is PER-CUT — the cut
  checklist re-presents the texts, always. The changelog ships as
  approved: Added (the four languages + follows-the-phone) / Improved
  (the GURU chip decimals + the balance refresh) — the UI overhaul
  deliberately unlisted (the owner's call, no amendment requested).
