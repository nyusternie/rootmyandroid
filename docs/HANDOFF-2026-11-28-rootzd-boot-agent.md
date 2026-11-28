<!-- docs/HANDOFF-2026-11-28-rootzd-boot-agent.md -->

# HANDOFF — rootzd at boot: relay lane + on-device agent, zero wireless ADB

**To:** owner + daemon workstream (`apps/rootzd`)
**Date:** 2026-11-28
**Owner rulings this session (2026-11-27/28):** the model is NOT loaded at
boot — rootzd starts llama-server on demand (first model request) and it
stays resident; `__harness_model__` implemented in rootzd so BOTH legs
(model + shell) ride the E2E relay — no wireless ADB, no USB anywhere.

---

## 1. What shipped (v26.11.28, versionCode 4)

- `src/harness.rs` (new): the `__harness_model__` chat extension in Rust,
  1:1 with the app daemon's `execModel` (fixed system prompt, 1-20 messages,
  4000-char content cap, 12000-char prompt cap, temperature default 0.6
  clamped 0.0-1.5, n_predict default 256 clamped 16-512, `cache_prompt`,
  stop tokens; request errors exit{2}, model-server errors exit{1}, success
  exit{0}) + `ensure_llama_running`: on-demand start of llama-server with
  the bench-parity command (`taskset ff`, 8 threads, ctx 4096, loopback
  8399), 180 s health poll, stderr progress lines for the cold load.
- `src/session.rs`: the session stdin pump intercepts `__harness_model__`
  lines (byte-level prefix scanner, everything else passes through raw —
  interactive terminal behavior unchanged); the chat ends the session
  (Kotlin `closing` parity — client re-handshakes per turn). Line cap
  256 KiB (documented divergence; the app has no line cap).
- `src/relay.rs`: `paired_account()` — with `ROOTZD_ACCOUNT` unset the
  state-dir `paired` marker is the account, so a paired device boots onto
  the relay with zero setup. The marker is enforced 0600 (it is a
  credential; it was world-readable 0644 before).
- `docs/e2e-protocol.md` §3.1/§5 updated; README/module.prop bumped.

## 2. Stale-module discovery (why "at boot" never worked)

The module installed on redfin (binary dated 2026-11-08 23:24,
`module.prop` claiming v26.11.9) PREDATES the relay lane (commit `0bdb69c`,
2026-11-09): zero occurrences of `relay tunnel` / `ROOTZD_ACCOUNT` in the
shipped binary, one thread only (the LAN listener), no `device_id=` log
line. **No root-tier relay lane has ever run at boot**; the 2026-11-10
both-tier verification ran a newer binary outside the module. Verify a
deployed module by `su -c "grep -ac 'relay tunnel'
/data/adb/modules/rootzd/rootzd"` (>0 = capable) or the startup log, never
by module.prop alone.

## 3. Pairing / re-pairing / switching accounts (owner question 2026-11-27)

- **First pair:** start rootzd once with `ROOTZD_ACCOUNT=<16 digits>` (env
  is the bootstrap/dev override). rootzd POSTs `/v1/relay/devices`
  (idempotent), writes the `paired` marker (0600) — every later boot is
  env-free via the marker.
- **Switching accounts = a FRESH identity.** A pubkey binds to exactly one
  account server-side, and revoke (`DELETE /v1/relay/devices/<id>`) is
  PERMANENT by design (owner ruling 2026-11-09: a revoked key never
  re-pairs). Archive/clear the state dir (new keypair = new device_id),
  then start once with the new account in the env. Revocation is for
  lost/compromised keys, not for switching.
- Found on redfin: rootzd's marker held a DIFFERENT account than the app's
  (the 2026-11-10 test account) — the two identities were never on one
  account. Moving rootzd onto the owner's current account requires the
  fresh-identity procedure above (do it at deploy time).
- Known copy bug (flagged, not fixed): the app's parked-403 text says
  "unpair it in account settings to reuse this identity"
  (`RelayDaemon.kt`) — contradicts the permanent-revoke ruling.

## 4. Plain-English notes (owner questions 5 + 6)

- **/harness heartbeat options:** the registry card joins the device picker
  and the snapshot on `device_id`. The app writes a heartbeat for ITS
  device only. rootzd is a second identity — after the fresh-identity
  re-pair it appears in the picker, its chat works immediately (once the
  model extension is deployed), but its card shows SAMPLE until rootzd
  writes its own heartbeat (free B route, every 60 s — PROPOSED, not yet
  ruled or built). Both identities count against the 5-device cap.
- **"Unguarded root shell":** the app daemon checks every command against
  CommandGuard and runs as the unprivileged `shell` user; rootzd runs
  whatever line arrives as ROOT with no gate. Plain English: the account
  number is a master key to the whole phone. E2E encryption means even the
  relay cannot read/inject, and the API kill switch parks a revoked
  device — but a rootzd-side guard + audit log remain OPEN (PROPOSED,
  awaiting owner ruling).

## 5. Verification status — ALL LIVE 2026-11-28 on redfin

- CI: cargo tests green on the push (25 tests; one test-expectation fix
  landed after the first red run — the assertion now builds its expected
  prompt from the same SYSTEM_PROMPT constant). Full build dispatched:
  `rootzd-magisk-module-v26.11.28.zip` on `rootzd-preview`, sha256
  verified before install. No local builds (rule).
- **Fresh-identity account switch (§3) executed as documented:** old
  state dir archived (`rootzd.pre-20261128`, old identity was paired to
  the 2026-11-10 test account), one bootstrap start with the env → new
  identity `4a53a0d1262d…`, paired to the account, marker written, lane
  up.
- **Root lane over the relay:** `id` → `uid=0(root) context=u:r:magisk:s0`,
  session_info `Pixel 5 / tier=root / v26.11.28`, clean `exit 0`
  round-trip.
- **Model chat over the relay:** with llama-server NOT running
  beforehand, `__harness_model__` started it on demand (progress stderr
  visible to the client) and returned
  `"I am running on an Android device."` with `exit{0}`.
- **Boot path (the deliverable):** after a plain reboot the module's
  service.sh started rootzd (pid 1538, uid 0) with **zero** env vars —
  the paired-marker fallback armed the lane (3 socket fds vs the parked
  binary's 1) — and the host probe over the production relay returned
  `BOOT-LANE-OK / Pixel 5`, exit 0. llama-server was NOT running after
  reboot (on-demand ruling in effect at boot).
- Evidence: `apps/rootzd/tools/results/rootzd-boot-agent-20261128.log`.
- Remaining follow-ups (not blocking): a rootzd heartbeat writer for its
  own `/harness` row (PROPOSED — its card shows SAMPLE until then; the
  chat itself works via the device picker today); a rootzd-side
  CommandGuard + audit log (PROPOSED, awaiting owner ruling); the old
  identity on the old account is abandoned — revoke it there if that
  account is still in use.
