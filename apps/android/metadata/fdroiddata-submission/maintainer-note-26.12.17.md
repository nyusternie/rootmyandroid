# Maintainer note — 26.12.17 update (crash reporting + share prompt)

Prepared for review by the maintainer(s) when the 26.12.17 version
entry lands (checkupdates bot, `UpdateCheckMode: Tags`). Also the
answer we would give if the new-in-this-version crash reporting raises
a question.

## What is new in 26.12.17

1. **Optional crash reporting — first-party, no SDK.** The app now
   offers opt-in crash reporting built entirely on platform APIs
   (`ApplicationExitInfo` + the default uncaught-exception handler).
   There is no crash-reporting SDK in the build — nothing for a
   tracker database to match. The report goes to our own API
   (`rootmyandroid.com`, the app's only network destination, same as
   every other feature) and contains a stack trace, the exit reason,
   and coarse device facts (model, Android version). No account
   numbers, no device identifiers, no advertising IDs, no user content.
2. **A one-time share prompt.** After a successful device scan, the app
   asks once, ever, whether the user wants to share the app via the
   Android system share sheet. Any dismissal is final; it collects
   nothing.

## Consent design (screenshots below)

- OFF by default on every build; nothing is constructed, recorded, or
  sent before the user consents.
- The consent sheet renders with **both checkboxes unticked** — the
  user must actively tick. (Community reviewers have tagged
  pre-checked consent boxes as Tracking before; we designed against
  every pattern we found in the corpus that earns the tag.)
- Two independent reversible toggles in Settings afterwards.
- Revocation is instant: turning it off deletes everything pending
  ("not collect and hold").
- The crash that prompted the consent sheet is the first report sent —
  only if the user ticks.

## Evidence (in-repo links, per the MR template's no-attachments rule)

- Consent sheet, both boxes unticked:
  https://github.com/nyusternie/rootmyandroid/raw/master/apps/android/metadata/fdroiddata-submission/img/ex1-consent-sheet.png
- Diagnostics toggles, both OFF (default state):
  https://github.com/nyusternie/rootmyandroid/raw/master/apps/android/metadata/fdroiddata-submission/img/ex2-diagnostics-off.png
- The one-time share prompt:
  https://github.com/nyusternie/rootmyandroid/raw/master/apps/android/metadata/fdroiddata-submission/img/ex3-share-sheet.png

All three captured on a live Pixel 5 (redfin), build 26.12.17.

## Verification done before this note

- Cold launch: no crash.
- Consent OFF: zero telemetry traffic (one socket total — the app's
  own API host; `pm` consent state absent).
- Share prompt: appears exactly once on first scan completion, never
  again on subsequent scans (verified live, twice).
- Consent sheet: appears on the crash-detector path, both boxes
  `checked=false`, "Not now" leaves no state behind and sends nothing.
