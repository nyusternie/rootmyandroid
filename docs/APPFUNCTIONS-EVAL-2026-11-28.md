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

## Recommendation — yes, staged; do not rush code today

- **Now (design-level)**: this doc + the guarded-function design above.
  No code: the API is an experimental preview ("subject to change", with
  a whole migration doc in their skill), we own zero Android 16 devices,
  and nothing we ship could be live-verified — a violation of the
  verify-before-push rule if we pretended otherwise.
- **Beachhead (when we choose to enter)**: the read-only trio in Rootz,
  androidx.appfunctions pinned exact (rule 8), inert below Android 16,
  compile-verified in CI, live registration verified via
  `cmd app_function list-app-functions` on any 16+ device we can borrow
  or the emulator on blackhost. Zero security surface; gets us into the
  ecosystem and the AppFunctions sample gallery early.
- **The differentiator (after the API stabilizes past rc)**:
  `runCommand` through CommandGuard + interactive approval — "the
  agent asks, the device holder decides" as an OS-registered function
  is a genuinely distinctive, on-brand feature no other terminal app
  will match.
- **Owner decisions needed** (not ours to assume): join the Connected
  Apps Platform preview? Which package carries AppFunctions (Rootz on
  Play, or the Android-edition app)? Both are product/GoI-to-market
  calls.

License note: the AppFunctions skill is Google-authored with its own
LICENSE.txt (check before copying any of its text into our repo);
androidx.appfunctions is Apache-2.0 (Apache-2.0-licensed Jetpack).
