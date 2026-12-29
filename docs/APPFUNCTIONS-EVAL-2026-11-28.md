# AppFunctions ("Android MCP") — evaluation for Rootz (2026-11-28)

Owner ask: review `developer.android.com/ai/appfunctions` +
`github.com/android/skills/tree/main/device-ai/appfunctions` and say
whether Rootz should implement AppFunctions "so that device Agents can
access its resources", with the thought of advertising Rootz features to
other app developers.

Sources (fetched 2026-11-28): the developer.android.com overview page
(last updated 2026-11-16, "Experimental preview") and the
`device-ai/appfunctions` agent skill (SKILL.md + reference list, author
Google LLC, last-updated 2026-11-17).

## What AppFunctions is

- An **Android platform API + Jetpack library** (androidx.appfunctions
  1.0.0-rc01+, KSP compiler) that lets an app act as an **on-device MCP
  server**: `@AppFunctionDeclaration` suspend functions +
  `@AppFunctionSerializable` DTOs, described by KDoc, indexed by the OS
  into a registry; `AppFunctionService` is the entry point. Callers
  discover and execute via `AppFunctionManager`. "The mobile equivalent
  of tools within the Model Context Protocol" — local execution, no
  server outside the app (their FAQ contrasts with cloud MCP).
- **Callers**: agents/assistants — i.e. **Gemini**. Discovering or
  executing OTHER apps' functions requires the
  `EXECUTE_APP_FUNCTIONS` permission, which "Android grants only to
  authorized system assistants". A normal app can only call its own
  functions. **"Other app developers" cannot call ours** — see below.
- **Runtime gate: Android 16+ (API 36)**; build gate: targetSdk 36+,
  compileSdk 37+ (the Jetpack lib handles backward compat — inert below).
- **Gemini distribution**: the Connected Apps Platform developer preview
  — apply, then publish via Google Connected Console with a Play bundle
  upload and tester lists. Until published, only listed testers, only on
  the submitted bundle version.
- **Testing on device**: `adb shell cmd app_function list-app-functions
  --package <pkg>`.
- The **agent skill** (the second link) is a pi-style skill for AI
  agents: 4-step lifecycle — discover an app's workflows → generate the
  Kotlin + config → refine KDoc for agents → ADB test/debug. Its
  critical constraints are notable: "Expose only safe, non-destructive
  tasks that the app's UI already offers… never give agents
  wide-ranging access to user data or system resources."

## Fit with Rootz — the honest read

**Strong conceptual fit.** Rootz's entire product is on-device,
privacy-first, and agent-shaped (we ship our own on-device agent
harness + a guarded terminal). AppFunctions is the OS-level
standardization of exactly that posture, and their security constraint
("only safe, non-destructive tasks the UI already offers") is a
near-verbatim description of our CommandGuard philosophy. Our gradle
ALREADY sits at targetSdk 36 / compileSdk 37 (apps/rootz), so the build
gate is already met.

**Three corrections to the framing:**

1. **"Other app developers" is not the audience.** Third-party agents
   cannot invoke our functions — only system assistants (Gemini today)
   hold `EXECUTE_APP_FUNCTIONS`. The realistic play is "Gemini drives
   Rootz", not cross-app developer reach.
2. **Our users cannot run it yet.** Android 16+ only; our own fleet is
   redfin (14) and blueline (12) — and our product's core audience is
   people holding OLDER devices (rooting/upgrade paths). Consumer value
   today ≈ zero; it grows as 16+ penetration grows.
3. **Rootz has no Play presence.** The Connected Apps path requires a
   Play bundle upload; the Rootz app ships as a sideloaded preview APK
   and com.rootmyandroid.rootz is not on Play. Gemini reach would need
   either Rootz on Play or AppFunctions implemented in the Play-listed
   Android-edition app (com.rootmyandroid) — an owner-level product
   decision either way.

**What we would expose** (all mirroring what the UI already offers —
their constraint and ours):

- `getDeviceStatus` — the free scan-core snapshot (read-only).
- `getRelayStatus` / `getHarnessSnapshot` — relay lane + harness rows
  (read-only).
- `runCommand` — the guarded terminal line, riding CommandGuard AND the
  just-shipped interactive device-holder approval: the agent's call
  PENDS, the holder taps, then it executes. This is the differentiator —
  even a system agent's invocation respects the holder's tap; raw exec
  is never exposed. (DESTRUCTIVE stays unapprovable, as everywhere.)
- `startRelay`/`stopRelay` — CAUTION-class via the same approval flow.

## Owner ruling 2026-11-28 (post-evaluation): Rootz will NEVER be on Play

The Rootz lane is DEAD — confirmed non-starter: Gemini reach requires a
Play bundle upload through the Connected Apps Platform preview, and the
owner ruled Rootz stays sideloaded forever. `runCommand`-as-AppFunction
(the guarded differentiator sketched above) dies with it; the guarded
interactive approval remains our OWN agents' feature regardless.

## Re-target: com.rootmyandroid (the Android-edition app, WILL be on Play)

Owner follow-up: "is there ANY value at all in Root My Android
implementing AppFunction?" Facts (verified 2026-11-28):

- **The build gate is already met**: apps/android sits at compileSdk 37
  / targetSdk 36 / minSdk 24 — exactly the skill's prerequisites — and
  it already carries native Kotlin modules (QrScanModule, AuditModule,
  MainApplication), so an `AppFunctionService` is native to this
  codebase, not a new stack.
- **The app's surface is the OPPOSITE of Rootz's**: read-only info
  (scan snapshot, battery/storage, backup-audit status) + account/
  backup plumbing. There is NO guarded terminal here to expose — so the
  security tension that shaped the Rootz design does not exist. Only
  read-only functions apply, which is exactly what their skill's own
  constraint demands.
- **F-Droid-clean**: androidx.appfunctions is an Apache-2.0 Jetpack
  artifact on public Maven — no proprietary blobs, no Play-services
  dependency (the registry is the Android 16 platform itself). The
  fdroid flavor can carry it inert below Android 16 without touching
  the fdroid gating (0 Guru chips, everything-free copy stays intact —
  AppFunctions adds no UI and no billing).

### The value, honestly

1. **Gemini-driven discovery of the free core** — "Hey Gemini, can my
   phone be rooted?" answered from OUR function, leading to the scan
   product. Modest, real, zero-risk.
2. **Early-ecosystem visibility** in the Android-dev / open-source
   community we deliberately court (the F-Droid review lane is proof we
   play there); being a well-behaved early AppFunctions app is cheap
   credibility.
3. **Forward position**: AppFunctions is the MCP-for-Android direction;
   a read-only trio keeps us on-ramp while the API stabilizes.

The value is REAL but CONDITIONAL and NOT urgent: it materializes only
  after (a) the Play listing ships, (b) Google accepts us into the
  Connected Apps Platform preview, and (c) Android 16+ penetration grows.
  None are near-term; the API is still rc.

### What com.rootmyandroid would expose (design pinned now)

- `getDeviceStatus` — the free scan snapshot (model, Android version,
  battery, storage) — read-only.
- `checkRootReadiness` — the app's existing root-detection status
  (Magisk/su presence) — read-only.
- `getBackupAuditStatus` — allow_backup audit state — read-only.

NEVER exposed: account creation/linking (the 16-digit account number is
  a credential — repo rule 3a and their own sensitive-data constraint),
  encrypted backup upload (write path carrying credentials), QR
  pairing. Read-only status only.

### Decision record (owner, 2026-11-28): agreed — implement in Root My
Android, folded into the Play-push train.

### Fresh facts from the same day's sizing pass

- **androidx.appfunctions hit `1.0.0` STABLE on 2026-11-18** (Google
  Maven metadata; the docs page still labels the platform API
  "experimental preview"). The churn objection weakened; the pin
  target is `1.0.0`.
- **apps/android has NO KSP plugin yet** (Kotlin 2.2.0,
  kotlin-gradle-plugin classpath only). The appfunctions schema
  generator is a KSP processor (`appfunctions-compiler`), so the wiring
  is a build-system change, not just new deps: add the KSP gradle plugin
  version-matched to Kotlin 2.2.0 (KSP releases are Kotlin-coupled),
  then exact-pin `androidx.appfunctions:appfunctions` and
  `…:appfunctions-compiler` at 1.0.0.
- F-Droid impact: mid-review perturbation is the reason NOT to rush —
  MR !58486 is live and "mostly ready" (the maintainer note 4304345948); a new
  dep tree would force the next fdroiddata recipe cycle + full rule-13a
  preflight for a feature that is inert everywhere today.

### Trigger + gates (the answer to "anything to do now?")

**Trigger: the Play push being scheduled, OR a v16 device landing in
our hands — whichever comes first.** Not before: the code is ~a day's
work with the design already pinned here, and their pi-style agent
skill (license-check its LICENSE.txt before committing any of its text)
automates discovery/KDoc/testing when we start.

The full gate for that task, in order:
1. Kotlin: `AppFunctionService` + the read-only trio + KDoc + exact
   pins (KSP plugin matched to 2.2.0, appfunctions 1.0.0).
2. CI: both flavors compile; fdroid gating untouched (0 Guru chips,
   no UI, no billing).
3. fdroid preflight (repo rule 13a): scanner ERROR count 0 with the
   new dep tree; recipe + scanignore re-checked for the next release.
4. redfin (14): non-regression smoke — app works normally, the
   functions are provably inert (`cmd app_function` does not even exist
   on 14).
5. Android 16 device/emulator: `adb shell cmd app_function
   list-app-functions --package com.rootmyandroid` shows the trio
   registered — THE live-verify gate; must pass BEFORE any Play /
   preview submission, not before the code lands dark.

Until the trigger fires: nothing further to build. The design, pins,
and gates live here so whoever picks it up starts at step 1, not at
research.

License note: the AppFunctions skill is Google-authored with its own
LICENSE.txt (check before copying any of its text into our repo);
androidx.appfunctions is Apache-2.0 (Apache-2.0-licensed Jetpack).
