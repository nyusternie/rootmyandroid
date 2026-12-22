# HANDOFF — 2026-12-22 SESSION END, PART 2 (the secure-sync build + two product rulings)

The day's FIRST close-out is `docs/HANDOFF-2026-12-22-SESSION-END.md`
(commit `4f56417`) — the guide art + URL split + five-order + symmetric-
cards morning/evening. THIS record covers the late session: the
secure-sync client halves shipped end-to-end, the module release, the
two product rulings, and the admin-lane review that corrected the
runbook.

## The commit chain (all pushed; every code gate green, every docs push CI-silent)

- `b2811a3` — the secure-sync ingestion + our reply-scoping (docs)
- `caa6463` — **the browser client half** (deployed + live-probed):
  `relay-client.ts` (Ed25519 identity via @stablelib — zero new deps;
  per-account seed store; the ensureClient decision table;
  buildClientAuth cross-checked against WebCrypto; dialKeyMode —
  enroll → challenge → key-mode /connect → client_auth → the ceremony →
  client_authed), /terminal + /harness both key-mode, api.js +2 wire
  fns. Tests 375/375 (32 files). Live-probed: fresh account → honest
  402 plan_required; 404 uniformity; the deployed chunks carry the
  ceremony core. The CI-collision interlude: the admin lane's guide
  push landed 14 s later (web.yml cancel-in-progress killed my run),
  their run went RED on their own Astro fragment bug, they self-healed
  (`e78e8f7`) mid-revert — both ships deployed green together.
- `db505d2` + `95c90b1` — **the rootzd half** (122/122 after the
  one-line E0599 fix; first push was the compile-red, VIOLATIONS line
  logged): `src/clients.rs` — the approvals.rs pattern mirrored;
  approve_request prefix-sniffed; known clients silent (the
  `$STATE_DIR/clients` 0600 trust anchor); pending 60 s TTL + the
  notification card; `rootzd clients list|approve|deny|forget`;
  audit at every transition. Version 26.12.22 / versionCode 12.
- `bdb5f49` — **the Rootz app half** (unit tests + release APK green):
  ClientNotifier + ClientApprovalReceiver (exported=false) +
  RelayDaemon ceremony (filesDir/relay/clients.json, 60 s TTL,
  forgetSyncClients) + the Forget Sync Clients button. The captured-val
  Kotlin error was caught by review RACING the dispatched build —
  cancelled, fixed, redispatched clean.
- `fbd44e9` — **wave 2: the on-phone TAP UI + the every-connect policy**
  (owner: "how can a user GUARANTEE that EVERY CLIENT requires DIRECT
  HUMAN APPROVAL ON THE PHYSICAL DEVICE?"): the main app's
  SyncClientsScreen (RootzdLaneModule +4 su ops, hex-gated ids; Approve
  behind a consequence ConfirmSheet, Deny direct; the approved list;
  the policy toggle; Forget-all destructive ConfirmSheet; jest 141/141,
  tsc 0, gate-10 96/0) + rootzd `clients mode [new|every]` (persisted +
  audited; strict mode = even known clients re-ask; no-dup re-approval;
  test phases 7-8) + the Rootz app's ON/OFF policy button.
- `6df95b7`/`afffcac` — the wave records (docs)
- `4b31c5c` — **the GA request-driven product ruling** (docs): GA's
  chief purpose = guardians REQUEST any and all data from the phone
  (owner: "THAT WAS ALWAYS THE POINT"); the push-only build was a
  stepping stone; the brief maps the architecture (GA app = relay
  device, read-only op set — never a shell, async queue) + the three
  open rulings (child-phone approval surface, the Pro data menu, the
  GA plan gate on client enroll).
- `c42e7bf` — **the device-ops ruling + the Guru-training runbook**
  (docs): device ops (re-roots, rolls, boot flashes) are the job of the
  Webapp + Resident Gurus; the agent's manual adb/fastboot lane is
  SUPERSEDED; the runbook carries the canonical process for the admin
  team's Guru training.
- **The module RELEASE** (run 51180211306, head `4b31c5c`):
  `rootzd-magisk-module-v26.12.22.zip` published on rootzd-preview
  (1,167,183 B, sha256 `db629f24…`), fetched + verified byte-perfect
  (workstation + on-device), STAGED on redfin at /data/local/tmp/. Both
  app trains landed too (rootz-preview-apk rebuilt with the ceremony +
  toggle; android-apk run 51181105144 with the Sync-clients screen).
- `d3ad6b7` (admin lane) — **the runbook review verdict**: my claims
  verified; THREE corrections — (1) the fastboot-over-WebUSB basis was
  STALE (their PoC live-verified the protocol on redfin: interface
  filter, ASCII framing, the bootloader PID flip; flash.android.com =
  the at-scale proof; the spec is in the admin repo — "specced, not
  blocked"), (2) the Gurus ground on guru_knowledge + bge-m3
  embeddings (31 entries live), guides = the linked public layer,
  (3) "train the Gurus" = the KB mint pass (§7 added; the 5-entry set
  pending the owner's OK per the mint law).
- `3f3fada` — my AGENTS fastboot basis synced to the new fact state
  (the /scan v1 scope UNCHANGED: flashing stays out of scope +
  un-promised until ruled).

## Incidents + lessons (VIOLATIONS.md carries the lines)

- The E0599 compile-red rootzd push (the runner is the only rustc;
  fix-only same-minute re-push) — the 2026-12-20 discipline held.
- The captured-val Kotlin error — caught by review racing the
  dispatched build; cancel + fix + redispatch, no red pushed.
- The blackhost lesson: I ssh'd a RETIRED host (the runner LABEL
  kept the name; the host is gone). Same class as the stale
  npm-lookup: operational facts go stale — refresh against the live
  AGENTS + ask before executing.

## The redfin state at session end (hands OFF per the ruling)

Deliberately unrooted since the owner's 12-20 minimal unroot (verified
live: no su, no magisk, zero rootzd processes; bootloader unlocked;
slot _b). Staged on the phone: BOTH module zips (26.12.19 + 26.12.22)
+ the preunroot-backup second copy (the patched boot `df97c699…`).
Workstation: /Workspace/hos/device-backups/redfin/pre-unroot-20261220/
(every image sha256-pinned in its MANIFEST.json). The relay registry
row for the old identity is GONE (the 2026-12-20 finding) — any roll
includes a fresh pair. The busy-hold logcat died 12-21 21:57.

## NEXT SESSION (in order)

1. **The owner's OK on the 5-entry KB mint** — the actual Guru-training
   step; then the Guru lane runs the process (re-root → roll → re-pair
   → ceremony proof) on redfin.
2. **The GA relay-lane rulings** (the request-driven brief,
   `docs/HANDOFF-2026-12-22-GA-RELAY-RULING.md`): the child-phone
   approval surface + parent gate, the Pro data menu, the GA plan gate
   (the api-lane handoff). Then the build order: api handoff → GA app
   daemon lane skeleton + ga_apps (the inventory module exists) → web
   request UI → ga_messages.
3. **The flip** — `CLIENT_KEY_ENFORCEMENT` on the relay node (the
   owner's one word) after the Guru-driven proof.
4. Standing queue: F-Droid MR !63475 (maintainer review + the index
   deploy tripwire), the /account transparency + revoke panel (scoped,
   not ordered), GURU rail, updater, Play pre-warn, e2e timeout, admin
   rerun window, DiSoRcc #21, DE web dicts, M3 visual pass, the
   api-lane chargeUsd receipts, the media-account balance watch.
