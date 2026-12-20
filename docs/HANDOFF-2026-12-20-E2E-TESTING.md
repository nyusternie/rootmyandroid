# HANDOFF 2026-12-20 — END-TO-END TESTING SESSION: the complete state + the test plan

> **STATUS 2026-12-20 (release-cut night): this mission is COMPLETE** —
> the relay lane re-paired + verified E2E (`aa95e62b…`, probe uid=0), the
> module v26.12.20 rolled, the queued-command proof co-signed, the
> account-switch wave shipped on all three surfaces, and v26.12.20
> released (app + module). The full completion record:
> docs/HANDOFF-2026-12-20-RELEASE-CUT-SESSION.md — read THAT first now.
>
> **UPDATE 2026-12-20 (later that night): the remaining AI-turns phase is
> ALSO COMPLETE — the E2E mission is now 100% closed.** Live receipts:
> conversation `13f05f211e6a60bef7f809508e174d22`, Sage quote $0.000465
> (mode assisted — rootz_pro correctly does not flip agentMode), the turn
> `complete` in ~4 s (BE-1's NanoGPT rail is LIVE), receipt chargeUsd
> `0.00049868` → ceil(498,680/1000) = 499 µGURU, and the ledger
> 1337000 → 1336501 **byte-exact**. Two findings went to the api lane
> as handoffs: the quote-cap exceed (docs/HANDOFF-2026-12-20-api-quote-
cap-exceed.md — resolved by their actual-cost + estimate-language lock;
> our web copy swept to match) and the agent-billing domain ruling
> (docs/HANDOFF-2026-12-20-api-agent-billing-domain.md — final: ANY
> active plan × rooting/un-rooting = covered on both surfaces).

To: the next session (fresh context). From: the 2026-12-19/20 launch-day
session. The AGENTS.md SESSION STATE 2026-12-20 + POST-LAUNCH NIGHT
blocks are the summary; this doc is the working brief.

## 1. What is LIVE and done (do not re-verify unless asked)

- The whole web wave (crypto entry, /scan save, /r route, Invite cards,
  r.78 copy, 13-tool /agents map, truthful-fdroid copy) — deployed,
  curl -L-verified.
- The v26.12.19 APP release — tag at c92c7d5, both APKs published
  (app-fdroid-release.apk = the F-Droid recipe's Binaries name; their
  bot appends on their cycle). The F-Droid listing still serves 26.11.30
  publicly as of session end.
- The API lane's launch wave — deployed + their own probes green; the
  r.62 gates (relay+harness plan-gated, Rootz PRO surfaces) are LIVE.
- The Sage greeting + senior-Elder copy changes — deployed (their rerun
  50550651092 GREEN).
- The media v2 promo films — live on the media host.
- The rootzd 26.12.19 module — pipeline GREEN, artifacts verified
  (module zip sha256 9716b6ec…, binary 2e7ebf34…, consumer strings
  present: relay/commands/complete + pending_commands in the shipped
  binary — hash-verified, the strongest stale-check).

## 2. THE BLOCKER — redfin's relay pair is GONE server-side

Chain, in order, all verified:

1. Post-module-roll, the daemon (26.12.19, then rolled-back 26.12.9 for
   the A/B — BOTH silent) showed no working relay/heartbeat lane.
2. The A/B rollback EXONERATED the new build: v26.12.9 is silent too.
3. The gates: relay challenge answered `402 plan_required (relay)`,
   harness list `402 plan_required (harness)` — the account (the
   owner's, referral code MMJKE7 — the NUMBER lives in chat with the
   owner only, NEVER the repo) had zero plan time.
4. The api team granted rootz_pro 365 days (manual_grant,
   MANUAL-ROOTZ-PRO-20261220) → the harness gate OPENED (the list
   route moved past plan_required).
5. **But the relay challenge NOW answers `device_not_found` for the
   account+device pair** — pre-grant the pair EXISTED (the 402 proved
   it). The device row 4a53a0d1262d… was dropped from the relay
   registry between the two probes. Candidates: their device-rail
   migration, the 5-cap oldest-drop, or the grant flow touching rows.

**First move: the api team checks the registry** (was the row
dropped by the migration/eviction? can they see it?) — or we re-pair:
fresh identity (archive/clear the state dir, pair once with
ROOTZD_ACCOUNT per the 11-28 recipe) + POST /v1/relay/devices.

## 3. The on-device state (redfin, at session end)

- Module on the phone: **v26.12.9 (the rollback)**. The verified
  26.12.19 zip is staged at
  /data/local/tmp/rootzd-magisk-module-v26.12.19.zip — re-roll after
  the pair is fixed (`magisk --install-module` + reboot; the binary +
  module.prop verify recipes are in §4).
- Daemon: runs at every boot (service.sh), bridge listener 7357 +
  approvals socket live; identity files intact (device.key 11-28,
  device_id 4a53a0d1262d…, paired marker 17 B — the account).
- Four reboots happened during the debugging; the phone is at the
  keyguard after reboot (root work fine; CE-gated apps need the
  owner's unlock).
- The state dir: /data/local/tmp/rootzd (audit.log last guard event
  02:05 today — the lane was ALIVE then; the gates deployed later
  that evening).

## 4. The diag recipes (measured tonight — reuse, do not re-derive)

- **The su walls:** the interactive su context cannot read the state
  files, exec the module binary, or write /data/adb/service.d
  (SELinux). PLAIN `adb shell` (shell context) reads 644 files in
  /data/local/tmp fine. The daemon's stderr is /dev/null'd by
  service.sh.
- **Never conclude "zero dials" from `ss` sampling** — refused dials
  are ~100 ms windows; probe the SERVER's account-scoped answers
  instead (challenge + harness list + GET /v1/accounts/<digits>).
- The E2E probe: `node apps/rootzd/tools/e2e-probe.mjs --device
  4a53a0d1262d… --account "<from owner>" --cmd "id; exit"` — fixture
  selftest first, then the production relay. Expected once the pair is
  fixed: `uid=0(root)`. With the pair missing: the relay refuses the
  attach (1006 / device offline).
- Socket check: `adb shell su -c 'ss -tn'` — a live tunnel shows an
  ESTAB to a Cloudflare IP (172.67.x/104.x/162.159.x), NOT the Google
  app traffic.
- The heartbeat lane: POST /v1/harness/agents/list
  {account_number, device_id} — answers harness_snapshot_not_found
  until the daemon's first successful post.

## 5. The E2E test plan (the session's mission, in order)

1. **Fix the relay pair** (§2) — the api team's registry check or a
   fresh re-pair.
2. **Re-roll the 26.12.19 module** (staged zip; verify module.prop
   v26.12.19/10 + the binary sha256 2e7ebf34… on-device).
3. **The probe** — `id` → uid=0(root) through the production relay.
4. **The world's-first queued-command proof:** an AUTOMATED chat turn
   (the account now carries rootz_pro — the device rail's gate; the
   automated CHAT side is r.82 Guardian-gated, so EITHER the owner
   grants Guardian time too OR the api team queues a test command
   internally — ask them; the queueing half is their lane either way).
   The daemon claims it on its heartbeat (≤60 s), executes SAFE lines
   through the guard (prose never executes; gated verbs
   refused-and-reported), posts the result — and the ON-DEVICE receipt
   is the audit.log "command rail …" lines.
5. **The broader buyer-journey E2E** the owner wants: the two payment
   rails end-to-end on real purchases, the plan crediting, the widget
   agent turns (NANOGPT is LIVE but the owner ruled NO top-up until
   real users drain the $4.95 — the rail fails honestly at empty),
   the referral bind, the /scan save on a real device, the app's
   flows on the new APK.

## 6. Standing disciplines carried into the next session

- The CI collision rule (VIOLATIONS.md a80abdd): the webhost VM runs
  TWO runner services — queued means PARALLEL. Hold every non-docs
  push while any lane runs; docs-only pushes are silent (proven).
- The scrub commit a1cf86e is on master with its web run cancelled —
  undeployed delta is comments only; the next code push carries it.
- Account numbers: chat-only, never the repo (rule 3a). Device
  window protocol: the phone is the owner's — reboots need the
  window (granted liberally tonight, re-ask each session).
- The owner's standing energy: DO NOT HOLD ANYTHING; everything ships
  live immediately; CI discipline = one cycle, locally gated first.
