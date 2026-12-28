---
name: build
description: Build and deploy rules for the Root My Android monorepo. Use for ANY build, test, or deploy task — web or mobile. Covers the no-host-builds rule, release-only mobile builds, and runner/deploy topology.
---

# Build rules (owner-mandated)

These rules are standing owner decisions (2026-10). Follow them for every
build task in this repository; do not "optimize" around them.

## 1. Never build on the host

Do NOT run builds (gradle, pnpm build, astro build, bundling, compiles) on
the interactive host (`shomari-elitebook`). Always use a runner or VM:

- **Self-hosted CI runners (owner ruling 2026-12-18 + same-day lane
  split):** `apecsdev-namecheap` — runner `apecsdev-namecheap-runner`,
  labels `self-hosted, blackhost`, user `gh-runner` via systemd — the
  PERMANENT blackhost replacement for every lane EXCEPT web (its
  QEMU-default guest CPU has no AVX; the rolldown binding the web
  toolchain loads needs it). The WEB lane (`web.yml`) runs on the
  `webhost` label = the local-VM runner `apecsdev-runner`. Web CI is
  `.github/workflows/web.yml`; the mobile preview build is
  `.github/workflows/android-preview.yml` (`workflow_dispatch` — dispatch
  it, watch with `gh run watch`, fetch artifacts with `gh run download`).
- **macOS/Xcode runner** — for real iOS builds (Podfile + xcodebuild).
- Local file editing, `git` operations, and `adb install` (deployment, not
  compilation) are fine on the host.

## 2. Mobile: release builds ONLY

Build mobile apps in the RELEASE configuration only
(`./gradlew assembleRelease`, never `assembleDebug`). Rationale: release
builds bundle the JS (Hermes bytecode) into the APK via
`bundleReleaseJsAndAssets`, so **no Metro dev server is needed** — Metro
running on the host slows it down. Slower builds are accepted.

Consequences:

- The preview shell (`apps/ios/android`, applicationId
  `com.rootmyandroid.preview`) signs release builds with the **public debug
  key** — preview-only, never publish such APKs. See
  `apps/ios/android/app/build.gradle`.
- The real Android app (`apps/android`, applicationId `com.rootmyandroid`)
  signs release with the out-of-band upload keystore
  (`ROOTMYANDROID_UPLOAD_*` env/project properties). The keystore and its
  passwords are PRIVATE: never commit them, never echo them into CI logs,
  workflow files, or artifacts (repo rule 3a). `gradle.properties` is
  gitignored for this reason — runners write their own (see the preview
  workflow). Owner ruling 2026-11-13: the gitignored local copies of the
  keystore + its gradle.properties passwords stay where they are on dev
  machines (do not delete or relocate them).
- `.github/workflows/android.yml` (owner ruling 2026-11-13) builds
  `apps/android` release APKs for on-device UI/UX iteration, linked from
  /downloads (session goal: builds downloadable from
  rootmyandroid.com/downloads). Signing (owner ruling 2026-11-13): the
  v1.0.0 upload key (`CN=RootMyAndroid Upload`, cert SHA-256 `0f3d92ee…`)
  could not be located on any sanctioned credential store (searched this
  workstation's keystores + gradle.properties and blackhost — only debug
  keystores there; never tracked in git), so a NEW upload keystore is
  generated ONE-TIME inside the CI run into `/home/gh-runner/secrets/` on
  blackhost (repo rule 11 — mirror it to apecsdev as well; the random
  password is written to the runner-local properties file and never leaves
  the runner); foreign runners fall back to the public debug key. The
  v1.0.0 legacy installs and any earlier debug-signed install cannot
  upgrade-in-place over the new key (uninstall first). BACK UP
  `/home/gh-runner/secrets/` — losing it means a new key identity.
- **Every published APK carries a STABLE pinned signer — never a
  per-machine key (owner order 2026-12-26, the rootz debug-key incident,
  docs/VIOLATIONS.md (o)).** Every APK-publishing workflow (android.yml,
  guardian.yml, rootz.yml) carries the SIGNATURE GATE: `apksigner verify
  --print-certs` against the pinned SHA-256 (1c59c433… — the same upload
  key the F-Droid recipe pins), and the publish step REFUSES on mismatch.
  A `signingConfig signingConfigs.debug` on a publish path is a defect —
  missing signing properties must produce an UNSIGNED build (fail-loud),
  never a debug-signed one. Rootz signs with the SAME upload key as the
  main app (one identity for the app family). After ANY runner/
  infrastructure move, verify the served artifact's actual cert before
  calling the lane healthy — a green pipeline is not "signed correctly".
- `reactNativeArchitectures` for preview builds: `armeabi-v7a,arm64-v8a`
  (physical phones; no emulator ABIs — keeps runner builds shorter).

## 3. Deploy to devices from the host via adb

Fresh runner checkouts lack the app-local `node_modules` symlink farms that
RN gradle/codegen tooling hardcodes (pnpm hoisted installs only to the
workspace root; the farms on dev machines are untracked local state). Run
`scripts/materialize-rn-farm.sh <app-dir>` (bundled with this skill) before
any gradle/xcode build — the android-preview workflow does exactly this.

The physical test device (Pixel 5) is USB-attached to the host. After a
runner build finishes:

```bash
gh run download <run-id> -n rootmyandroid-preview-apk
adb install -r app-release.apk
```

`adb install` is deployment, not a build — allowed on the host. The
physical-device deploy target follows the active workstream (owner ruling
2026-11-13, superseding the 2026-10-30 preview-only rule): the
Rootz/Android workstream deploys the Android edition (`apps/android`,
applicationId `com.rootmyandroid`); the Guardian Angel/iOS workstream
deploys the iOS-edition preview shell (`com.rootmyandroid.preview`).
Guardian builds (`com.rootmyandroid.guardian_angel`) remain CI-verified
only. Never run data-destroying adb commands on third-party
packages (repo AGENTS.md rule 6).
Our package ids: `com.rootmyandroid` (Root My Android, Android), `com.rootmyandroid`
(RootMyAndroid, iOS bundle id), `com.rootmyandroid.preview` (Android preview
of the iOS edition — distinct id so it never clobbers Root My Android on-device),
`com.rootmyandroid.guardian_angel`, `com.rootmyandroid.rootz` (Rootz MVP app).

## 4. Pull before you push

Another team works on frontend + mobile in this repo. ALWAYS
`git pull --rebase origin master` immediately before `git push` — every
time, even if you pulled recently. Rebase local work onto their latest;
never force-push.

## Gates

Every push to `master` runs web check → tests → build on the self-hosted
runner and only then deploys to Cloudflare Pages (`web.yml`). The preview
workflow runs `pnpm -r test` (all workspace packages) before building the
APK. Never deploy with failing tests.

## 4-bis. CI discipline — the UI-iteration loop (owner rule 2026-12-27)

Owner verbatim: "DO NOT RUN CI ON EVERY UI CHANGE — PUSH THE UI CHANGES ONE
AT A TIME, THEN BEFORE WE CUT THE RELEASE RUN ONE CI AND RESOLVE ANY
ISSUES."

- **The per-change loop carries NO CI:** commit → push the review branch
  (branch pushes never trigger web.yml) → `gh workflow run android.yml
  --ref <branch> -f build_only=true` — the build_only dispatch input
  assembles the release APKs with NO test suites (the cert gate ALWAYS
  runs; the signing law is never skipped) → `adb install -r` on the
  attached device → the owner reviews.
- **Master pushes are release events ONLY** — the accumulated iteration
  commits land on master exactly once, at the release point.
- **ONE CI before the release cut** owns the full suite + every flake
  rerun. Nothing test-related is dispatched or rerun outside that point.
- Never use a full-test workflow for an iteration build; never rerun a
  documented flake mid-iteration.

## 5. User-facing release text — NO hard-wrapping, OWNER REVIEW FIRST

(owner rule 2026-12-26, born from the F-Droid 26.12.23 index deploy:
the changelog rendered with single words orphaned mid-sentence)

- **NEVER hard-wrap user-facing release text.** Changelog files
  (`fastlane/metadata/android/<locale>/changelogs/<versionCode>.txt`),
  release names/bodies, store-listing text: each paragraph = ONE line, no
  manual newlines inside sentences, no ~72-column wrapping. The wrapped
  prose style used in .md handoffs is a REPO-DOCUMENTATION convention
  only — it has NO place in text a store or F-Droid renders raw, where
  every hard newline becomes a visible line break and orphans words.
  (There is no width limit in fastlane/F-Droid changelogs; the Play
  release-notes limit is 500 chars for the supply flow — measure with
  `wc -m`, wrap never.)
- **THE OWNER REVIEWS EVERY USER-FACING RELEASE TEXT BEFORE THE CUT**
  (changelogs × locales, release name + body, any store-listing edit):
  the text is presented in the chat for explicit sign-off BEFORE the tag
  is cut. No silent shipping — the owner never again learns what was
  written from a live store page. A cut made without this review is a
  violation.
- **THE REVIEW IS PER-CUT (incident gate 2026-12-27, the v26.12.27
  cut):** re-present the changelog texts at the CUT MOMENT even when
  they were approved earlier in the same session — hours of intervening
  work (and agent compaction) stand between an earlier approval and
  the tag. The v26.12.27 cut ran on the GO without re-presenting (the
  texts had been shown pre-compaction) = a logged violation; the owner
  reviewed + approved post-cut, BEFORE any user-facing surface served
  the text (the F-Droid bot had not yet appended). Never again: the
  cut checklist INCLUDES the re-presentation, always.
- **THE RELEASE-CUT SIGN-OFF (owner law 2026-12-27):** NO version is
  bumped, NO tag is cut, NO GitHub release is published, NO F-Droid
  delivery happens without the owner's explicit GO in the same
  session. THE PACKAGE PRESENTATION FORMAT (owner order 2026-12-28):
  show ONLY the ENGLISH changelog IN FULL (every line, unwrapped as it
  lives in the file) — the other locales are LISTED, never re-rendered
  (locale name + its max-line and file-size measurements; the owner
  reads one text, trusts the parity gates for the translations). The
  package also carries: the line-length measurements, the release
  name + body, the changes the release carries, and the asset list.
  The tag is the single act that
  triggers everything downstream (the bot appends it, CI builds it,
  stores serve it) — so the tag is the gated act. A cut made without
  the sign-off is a VIOLATION, whatever the CI color.
- **THE CHANGELOG FORMAT = the labeled-bullet form (ruled by owner
  comparison with the industry standard, 2026-12-26):** category
  headers `Added:` / `Improved:` / `Fixed:` on their own lines, then
  one-line telegraphic bullets — verb-first, one topic per bullet, no
  prose sentences, no parenthetical essays, no second topic tacked on.
- **HARD CHARACTER CAP — 61 per line, TARGET ≤ 55 (owner rule
  2026-12-26: "DO NOT COUNT WORDS, COUNT CHARACTERS").** Basis,
  stated honestly: F-Droid's docs document a FILE-level cap only —
  `changelogs/<versionCode>.txt (max 500 chars)` (f-droid.org/docs,
  "All About Descriptions, Graphics and Screenshots", fetched
  2026-12-26; same table: title 50 / short-desc 80 / full-desc 4000)
  — and NO per-line width exists in their documentation, checked the
  same day. The 61/line cap is therefore EMPIRICAL, not documented:
  the industry exemplar's longest served line is 61 chars ("- New
  action icons with a heart for likes (can be turned off)"),
  owner-verified ZERO wrapping on the Pixel 7. Lines ≤ 61 do not wrap
  in the F-Droid What's-New panel on the target hardware; the doc'd
  500-char file budget bounds the whole changelog (~8 bullets at the
  cap). Measure EVERY line (python `len()` / `awk` — character count,
  `wc -m`); a line over the cap is SPLIT INTO TWO BULLETS — never
  wrapped, never continued on a second line. Ideally NOTHING wraps at
  all. The measurement rides the owner-review package (show the line
  lengths with the draft). ALSO check the total: `wc -m` the file —
  over 500 chars = trim bullets before the cut.
- **THE PERMANENT SAMPLE (the 26.12.26 content in the ruled form;
  every line measured ≤ 56):**
  ```
  Fixed:
  - Tools → Install Rootz accepts the Rootz app again
  - Old Rootz installs: uninstall once, reinstall, re-pair
  - Account, plans, and balance are untouched
  ```
  es-ES shape (headers translated; every line measured ≤ 54):
  ```
  Corregido:
  - Herramientas → Instalar Rootz acepta la app otra vez
  - Rootz anterior: desinstala, reinstala y re-empareja
  - Tu cuenta, planes y saldo no cambian
  ```
- Historical note: 20261223.txt + 20261224.txt shipped wrapped (the
  defect the owner caught); 20261225.txt + 20261226.txt shipped clean.
  The served F-Droid 26.12.23 copy is frozen in their index from the tag
  — reflowing our repo copies cannot change what their store displays,
  so those two files stay as-shipped (matching the deployed bytes) until
  the owner rules otherwise.

## Physical device

The deploy target follows the active workstream (owner ruling 2026-11-13,
superseding the 2026-10-30 preview-only rule): the Rootz/Android workstream
deploys the Android edition (`apps/android`, applicationId
`com.rootmyandroid` — debug-signed CI builds from `android.yml`) to the
owner's physical device; the Guardian Angel/iOS workstream deploys the
iOS-edition preview shell (`com.rootmyandroid.preview`). Both production
apps share the name `com.rootmyandroid` (iOS bundle id / Android
applicationId); the `.preview` suffix exists so the preview shell never
clobbers a production install. Guardian builds
(`com.rootmyandroid.guardian_angel`) remain CI-verified only.

## Styling: NativeWind

All three RN apps are styled with NativeWind v4 (`nativewind` +
`tailwindcss@^3`): className utilities instead of StyleSheet. Per-app
`tailwind.config.js` hex values MUST stay in sync with
`packages/shared/src/theme.ts` (`colors` = site palette for apps/ios,
`rootzColors` = Rootz/Guardian palette). `App.tsx` imports `./global.css`;
babel sets `jsxImportSource: 'nativewind'` + the `nativewind/babel` preset;
metro wraps the config with `withNativeWind`. Jest maps `.css` to
`jest-css-stub.js` and transforms `react-native-css-interop` (it ships raw
JSX in doctor.native.js).
