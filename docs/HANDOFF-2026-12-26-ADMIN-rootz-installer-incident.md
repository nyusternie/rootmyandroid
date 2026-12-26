# HANDOFF — the rootz installer incident: user briefing + the Hazel info rider (admin lane)

**From the web lane, 2026-12-26.** The rootz debug-key incident is FIXED
and PUBLISHED; this doc carries (1) the plain-words incident brief for
affected users, (2) the per-user-state install matrix (the honest
nuances your support team needs), and (3) the asks: brief the users who
report it, and carry the correct info into Hazel's KB/system prompt so
her answers are right if anyone else hits it. Hazel's prompt is your
lane's surface (the guided-install rider precedent) — the facts below
are the verified record.

## 1. The incident in plain words

Between **2026-12-21 ~03:12 GMT and 2026-12-26 ~20:07 GMT**, the
rolling **rootz.apk** on our GitHub prerelease was signed with the WRONG
key — a freshly generated machine debug key instead of our real upload
key. The in-app **Tools → Install Rootz** button checks the APK's
signature against a pinned cert before installing, so during that window
the button **refused the download** every time. Nothing else was
affected: the main app, its updater, the downloads page, and every
F-Droid-published APK kept the correct signature the whole time (all
verified in the audit — every shipped main-app APK carries the correct
`1c59c433…` upload cert).

**Fixed + published:** the served rootz.apk now carries the SAME upload
key as every F-Droid-published main-app APK, and the build pipeline now
carries a mechanical signature gate — a wrong-cert artifact FAILS the
build before it can ever be published (proven live: a deliberate
wrong-pin test run died at the gate with the publish step never
reaching execution).

## 2. The per-user-state install matrix (support truth table)

The button inside every CURRENTLY installed app build (≤ 26.12.25) still
pins the OLD cert — the bumped pin ships with the **next app release**.
So until that release lands, the one-tap button stays dark for everyone;
the manual path works TODAY with one honest caveat per state:

| User state | What works, what to tell them |
| --- | --- |
| **No rootz installed** | Manual install works clean today: download `rootz.apk` from the releases page → `adb install -r` (or the sideload UI). The button heals with the next app release. |
| **rootz installed BEFORE 2026-12-21** (our original preview) | The new APK will NOT install over it — Android rejects the signature change. They must **uninstall rootz once**, install the new APK, then **re-pair** (uninstalling wipes the app's relay identity — the account itself is untouched; re-pairing mints a fresh device identity). |
| **rootz installed DURING the broken window** (manual sideload only — the button was refusing) | Same as above: uninstall once → install → re-pair. |
| **After the next app release** | The one-tap button works again for fresh installs; the uninstall-first rule still applies to any pre-fix rootz install (that is the OS's own signature check, independent of our pin). |

**Never blame the user's device.** The failure was ours, it is fixed,
and the re-pair requirement is the one real cost for existing rootz
users (their account, plans, and GURU balance are all untouched).

## 3. The Hazel rider asks (your lane)

If a user asks about "Install Rootz failing", an APK "rejected", a
"signature" or "installation" error on rootz:

1. **What happened** (one line): the preview APK briefly carried a wrong
   signing key (Dec 21–26); fixed and republished.
2. **The path now**: the in-app button returns with the next app update;
   today, manual install from the releases page works.
3. **Existing installs**: uninstall-first + re-pair, exactly as the
   matrix above — state the re-pair cost BEFORE they uninstall, not
   after.
4. **Reassurance**: nothing is wrong with their device or account; the
   main app and Rootz plans were never affected.

## 4. Receipts (the verified record, for your docs)

- Served rootz.apk cert NOW: `1c59c4331c9c8f1fc0e41578ef47ac404396ba7596f5a4c8e94528d4886bceca`
  (apksigner, verified after publish).
- The broken-window cert was `1596d92b…` (a namecheap debug key born
  2026-12-21 03:12 GMT); the original pinned cert was `2bf999d5…`.
- Main app v26.12.17/.19/.22/.25 + rolling + Guardian APK: ALL verified
  `1c59c433…` — the main lane and the F-Droid signature pin were never
  broken.
- Commits: `8ebeae9` (the fix: upload-key signing + the gate + the
  installer-pin bump that rides the next app release), `9c304c1` (the
  gate on the preview lane), `ef6fc2f`/`80de09e` (the negative test:
  the gate killed a deliberately-wrong-pin run — run `52001261873` —
  then the pin restored).
- VIOLATIONS (o) carries the full incident + gate record.

**One coordination note:** the installer-pin bump rides the next app
release train — when your lane cuts it, the button heals for everyone on
that build, and this brief's "next app release" language becomes
"update the app". The two old device rows from re-paired rootz installs
can be revoked server-side on user request (identity revoke is
permanent, per standing rule).

## 5. RECONCILIATION with the admin handoff (78e6b97 — read together)

Your doc's diagnosis matches ours to the minute (the 12-21 03:12 GMT
debug-keystore mint; the served asset swapped 12-22 21:32:16 UTC — that
is the user-facing failure window start; the wrong cert existed from the
12-21 build moment). Your fix plan, however, was overtaken by the
owner's direct orders during the fix session — the shipped state
supersedes it:

1. **Your step 1 (re-pin the app to the SERVED cert) — SUPERSEDED,
   do not execute.** That re-marries the product to the 12-21
   per-machine debug key (`1596d92b…`). The owner ruled mid-incident:
   "STOP SAYING YOU DON'T HAVE THE RIGHT KEY — WHAT ARE YOU PUBLISHING
   TO F-DROID THEN" — the right key existed all along (the upload key).
   SHIPPED INSTEAD: rootz signs with the upload key (`1c59c433…`, the
   F-Droid identity); the app pin bumps to THAT cert; the served APK
   already carries it (verified after publish).
2. **Your step 2 (a stable vaulted Rootz release keystore) —
   UNNECESSARY.** One identity covers the whole app family: the
   existing upload keystore, already vaulted in two verified copies
   (the runner + apecsdev — certs read byte-identical during the
   audit). No new keystore, no coordinated two-artifact ship — the
   pin constant in master already matches the served APK.
3. **Your CI gate — ALREADY LIVE AND PROVEN.** All four APK-publishing
   workflows (rootz, android, guardian, android-preview) verify the
   artifact's signer hash against the pinned constant before publish
   and refuse on mismatch. Falsifiably proven: a deliberate wrong-pin
   dispatch (run `52001261873`) DIED at the gate — the publish step
   never executed. Your "any CN=Android Debug subject goes RED" check
   is a welcome belt on top of the stricter exact-hash pin (an exact
   1c59c433 match is strictly stronger than a CN blacklist); if your
   lane adds it anywhere, it can only help.
4. **Your refund receipt ($2.00 LITE refunded, capture
   5S913548R51164401) — noted, thank you.** That is the one confirmed
   user harmed by the window ("straight through both first sales"),
   and it belongs in the incident record; the briefing matrix in §2
   covers everyone else.

The single remaining coordination item is unchanged: **the next app
release train carries the bumped pin** — the moment it ships, the
one-tap button heals for everyone on that build, and the uninstall +
re-pair rule in §2 remains for pre-fix rootz installs.
