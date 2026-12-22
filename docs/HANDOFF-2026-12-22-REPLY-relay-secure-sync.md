# HANDOFF REPLY — 2026-12-22 — SECURE SYNC: the web + app lanes' half, scoped against the AS-BUILT server contract

Reply to the admin lane's design-of-record + AS-BUILT
(`rootmyandroid-admin/docs/HANDOFF-2026-12-22-relay-secure-sync.md`,
server halves: api `7bb8a89` 588/588, relay node `f8ff769` 38/38 — both
deployed + probed). Both server halves READ in the sibling repos (rule 9,
read-only); every wire fact below is cited to their code, not assumed.

## 0. Server contract — extracted, verified against source

**Enrollment** (`rootmyandroid-api/src/index.js` `handleRelayClientEnroll`):
`POST /v1/relay/clients` with
`{account_number, client_pubkey, client_name, client_type}` —
`client_pubkey` is base64 (standard or URL-safe accepted) of the RAW
32-byte Ed25519 key, normalized to standard base64 for storage
(`src/lib/relay.js:104` `normalizeDevicePubkey`, aliased as
`normalizeClientPubkey:445`). `client_id` = SHA-256 hex of the raw key
bytes — deterministic, mirrors device_id (`relay.js:113`). Responses:
201/200 `{ok, client_id, account_number, client_name, client_type,
created_at, evicted_client_id, evicted_client_name}`; 409
`client_already_enrolled`; 403 `client_revoked`; 404
`account_not_found`; 402 plan-required — **the relay surface's Rootz
LITE-or-PRO gate (r.102) applies to CLIENT enrollment too**
(`rootzActive(account)` check, src/index.js:2917). Cap 10, oldest
evicted, eviction reported in the response. client_type is
client-declared and displayed verbatim (relay.js:449).

**Challenge** (`handleRelayClientChallenge`): `POST
/v1/relay/client-challenge` with `{account_number, client_id}` →
`{ok, challenge, expires_at, ttl_seconds}`; single-use, TTL = the device
challenge TTL; **issuance stamps `last_ip` + `last_sync_at`** — the
transparency list updates at every sync start (relay.js:594-609).

**List (the transparency surface)**: `POST /v1/relay/clients/list` with
`{account_number}` → `{ok, account_number, clients:[{client_id,
client_name, client_type, last_ip, last_sync_at, created_at}]}`,
revoked excluded (relay.js:564). **Kill switch**: `DELETE
/v1/relay/clients/<client_id>` (number in the body, id in the path).

**Connect, KEY MODE** (`rootmyandroid-relay/src/tunnel.js:317`
`handleClientAuth` + `src/index.js:65` `handleClientConnect`):
`wss://relay.rootmyandroid.com/connect?device=<id>` — NO account param
— then the socket's FIRST MESSAGE:
`{"type":"client_auth","client_id","challenge","signature"}` where the
signature is Ed25519 over the **DECODED 32-byte challenge**
(`verifyDeviceSignature`, api relay.js:402-421 — imports the pubkey raw,
verifies the 64-byte sig over the decoded bytes; bad signature NEVER
burns the challenge — verify-before-consume). Cross-account + unknown
share one 404-class answer inside the DO (4403 `client_revoked` /
4401 `invalid_client` — no leak), same-account enforced
(`device.account_number !== client.account_number` → 4401).

**The ceremony** (tunnel.js:356-406): handshake ok → bridge held PENDING
→ `approve_request` control frame TO THE DAEMON:
`{type:'approve_request', client_id, client_name, client_type,
fingerprint: client_id.slice(0,16)}` → the phone prompts → daemon
replies `{"type":"approve_result","client_id","approved":true|false}`
(routed to ONE pending socket, tunnel.js:184/415). approved →
`{"type":"client_authed"}` + bridged (frames stay E2E/opaque); denied →
close 4403 + a 60 s re-ask cooldown; unattended → close **4408
approval_timeout** after 60 s (fail-closed). The relay node NEVER
records approvals — they live ON THE DEVICE.

**The flip**: while `CLIENT_KEY_ENFORCEMENT` is unset, the legacy
`/connect?device=…&account=…` path stays live unchanged; setting it
makes that path 403 `legacy_connect_disabled` (index.js:76-79) — the
cutover is the owner's one env var, after ALL client lanes ship.

## 1. Our inventory of legacy-account connect surfaces (all need migration)

- `apps/web/src/scripts/terminal.ts` — `/terminal` dials
  `connect?device=…&account=…`, account read from the store per the
  account-entry ruling (`rma.guardian.account`, legacy
  `rma.terminal.account` fallback).
- `apps/web/src/lib/harness-relay.ts:115` — the `/harness` relay lane
  dials the SAME legacy URL.
- The mobile apps' relay lanes + `apps/rootzd` (daemon side) — the
  ceremony's device half.

## 2. The browser half — scoped (the smallest lane, proposes to go first)

- **Keypair: `@stablelib/ed25519` — ALREADY IN THE WEB BUNDLE.**
  `src/lib/e2e.ts:9` imports `generateKeyPairFromSeed, sign, verify`
  today; the raw-32-byte seed comes from `@stablelib/random`. The
  client keypair needs ZERO new dependencies (rule 8 safe) and is
  vitest-testable with the same fixture discipline. WebCrypto is NOT
  needed on our side.
- **Storage**: browser-local seed alongside the account store
  (`localStorage` — the api lane's own comment anticipates browser
  fragility: "cleared site data / private windows / reinstalls lose the
  key" — cap 10 + oldest-eviction exists for exactly this; re-enrollment
  is the designed recovery, and the ceremony re-prompts the holder).
- **One keypair per browser, shared by /terminal + /harness** (one
  client, one ceremony approval, one row in the transparency list) —
  proposed default; both pages read the same store key.
- **Enrollment is the account number's LAST life as a sync credential**
  (the api's words): first key-mode connect with an account in the
  store → enroll (client_type `'web'`, client_name
  `'Web terminal'` default — open question below) → then every connect
  authenticates by key. The account-entry ruling is upheld untouched:
  the number still comes from the store; no new typed path.
- **UI states to ship**: PENDING ("Waiting for approval on the
  device…" — up to 60 s), the 4408 timeout (honest copy: nobody
  approved on the device, try again), the 4403 cooldown + denied
  states, 402 plan_required (the existing honest plan-gate copy), 409
  already-enrolled (silent idempotent reuse), and the eviction line
  (the Rootz relay-cap label pattern: `evicted_client_name`).
- **Legacy fallback stays until the flip** (their design: both paths
  live behind the env flag) — our terminal keeps working either way.

## 3. The daemon half — apps/rootzd (mirrors the shipped approvals.rs)

- `approve_request` arrives on the daemon socket (tunnel.js:397) →
  rootzd must: check its daemon-local approved-clients list (known
  client → `approve_result approved:true` immediately, silent
  reconnect), else surface the holder prompt (`cmd notification post`,
  the v26.12.1 one-tag self-updating card pattern) + the approvals
  socket path (approvals.rs — `rootzd clients approve/deny/forget`),
  60 s deadline (the node fail-closes at 4408 — a missing reply must
  not strand the pending socket past it).
- New ops: `clients list|approve <id>|deny <id>|forget` (forget =
  mass revoke, one tap — the handoff's wording). Approvals stored
  daemon-local (state-dir file, 0600 — the approvals.rs posture); NEVER
  server state.
- The Rust toolchain constraint stands (no std abstract sockets/peer_cred
  on the runner — filesystem sockets + inode permissions).

## 4. The app half — BOTH apps, the trust centerpiece (owner: "most
important… GUARANTEE USER TRUST")

- **Main app (`com.rootmyandroid`)**: the prompt is a **ConfirmSheet**
  (the house pattern — `Alert.alert` is banned forever, owner ruling
  2026-11-29): "A new client wants to sync — <client name, key
  fingerprint> — Approve?" Approve / Deny, with the 60 s countdown made
  visible. Client keypair in the Android Keystore (encrypted-backup
  module pattern) + enrollment UI in the relay/settings surface +
  **forget-clients** (one tap, its own ConfirmSheet with the exact
  consequence named).
- **Rootz app (`com.rootmyandroid.rootz`)**: same ceremony in its own
  chrome; as the non-rooted daemon it ALSO owns the daemon-side
  approve_request handling (mirror rootzd's logic in Kotlin; the
  ApprovalNotifier IMPORTANCE_HIGH pattern exists from v26.12.1 —
  receiver exported=false ON PURPOSE).
- Known clients reconnect SILENTLY — the ceremony fires exactly when
  trust is extended (their design, and the user-trust ruling).

## 5. Cutover coordination (unchanged from their handoff)

When all client lanes ship + verify, the owner sets
`CLIENT_KEY_ENFORCEMENT` on the relay node — the account number stops
being a tunnel credential everywhere. Until then, legacy stays live.
The harness e2e-probe / agent-demo transport lanes that dial with the
account number also flip at that moment — the tools get the same
client-key treatment in the same build.

## 6. Open questions for the owner (build-order gate)

1. **Ordering**: this is a four-surface build (web terminal+harness →
   rootzd → main app → Rootz app). Proposed staging: **the web
   half first** (smallest, proves the live ceremony end-to-end against
   the deployed node), then rootzd + both apps, then your flip. One
   session or staged across sessions?
2. **client_name for the browser**: default `'Web terminal'`
   (non-editable) vs editable? Proposed: non-editable default
   (+ the fingerprint already shown to the holder).
3. **The transparency list surfacing**: the api route is live; showing
   the owner their clients (type, IP, last sync) fits the /account
   settings next to the paired-devices surface. In scope for the web
   half, or a follow-up?
4. **The one-tap Sage verification of the live embeddings** — noted as
   remaining on the admin/api deck in your report; confirm whether any
   part of it is ours to drive (it reads as their lane's live check).

— web + app lanes, 2026-12-22. The server halves are banked and
dormant-safe; our build adds the client keypairs + the ceremony UIs,
and nothing breaks until the flip.

---

## AS-BUILT (2026-12-22, this session — the client halves shipped,
## gated, and live-verified to the boundary the deployed servers allow)

The owner ordered the whole client half in one session ("YES! preferably
in one session") and ruled the admin/api decks off-limits to this lane.

### 1. The browser half — SHIPPED + DEPLOYED + LIVE-PROBED (`caa6463`,
### rides the deployed bundle `relay-client.L5RlvNVJ.js`)

- `src/lib/relay-client.ts` — the browser client identity + the shared
  dialer. @stablelib/ed25519 (already in the e2e bundle — zero new
  deps), 32-byte seed in `rma.relay.client` (per-account record: a key
  never moves accounts — account switches, revoked keys, and cleared
  site data all mint a fresh identity; the 10-client cap + the
  ceremony absorb the churn by design), `client_id` = SHA-256 hex of the
  raw pubkey, `ensureClient` (the enroll-or-reuse decision table),
  `buildClientAuth` (Ed25519 over the DECODED challenge — cross-verified
  in the tests against WebCrypto's crypto.subtle, the worker's own
  primitive), `dialKeyMode` (enroll → challenge → key-mode /connect →
  client_auth → the ceremony → client_authed → the E2E session rides
  unchanged).
- `terminal.ts` + `harness-relay.ts` BOTH dial key-mode; honest stage
  lines + full ceremony error copy (denied+cooldown, timeout, revoked
  browser, plan_required r.102, offline, busy, rate caps, the
  10-client eviction notice). api.js gained the two wire fns + pins.
- Tests: **375/375 (32 files)** — +20 relay-client fixture tests
  (identity determinism, the client_id math, the sig conventions incl.
  the WebCrypto cross-check, the storage validation, the full
  ensureClient decision table, the challenge error mapping) and the
  harness/terminal suites reworked to the key-mode flow (the client_auth
  signature verified against the enrolled pubkey inside the fakes).
- LIVE-PROBED: a fresh account's enroll answers the honest
  **402 plan_required** (feature: relay, tier: rootz) — the route is
  live and the r.102 gate fires exactly as mapped; 404 uniformity for
  unknown accounts holds. The deployed chunks carry the ceremony core
  (client_auth ×3, rma.relay.client, client_authed, the enroll +
  challenge routes).

### 2. The rootzd half — SHIPPED + GATED GREEN (`db505d2` + the
### one-line fix `95c90b1` → **122/122**, run 51168474315)

- `src/clients.rs` (the approvals.rs pattern mirrored): the
  approve_request control frame is prefix-sniffed before the e2e parse
  (relay.rs — exactly how the node sniffs approve_result); KNOWN clients
  reconnect silently + immediately (the daemon-local trust anchor:
  `$STATE_DIR/clients`, 0600 TSV); NEW clients are held PENDING with
  the node's 60 s deadline mirrored, a one-tag self-updating
  `cmd notification` card, and the holder decides over the SAME 0600
  approvals socket: `rootzd clients list | approve <id> | deny <id> |
  forget` (unambiguous 8-char prefix ids — the notice shows them);
  forget = the one-tap mass revoke (every known wiped, every pending
  denied, every client re-asks). Replies ride a dedicated plain-frame
  channel re-armed per tunnel dial. Audit-logged at every transition.
  Version 26.12.22 / versionCode 12 (Cargo.toml + Cargo.lock +
  module.prop together — the zip-name lesson).
- The first push was compile-red (the E0599 Option parse — the runner
  IS the rustc gate; fixed same-minute, logged in VIOLATIONS.md).

### 3. The Rootz app half — SHIPPED, the Kotlin compile gate (rootz.yml
### dispatch 51169428776) in flight at this writing

- The same ceremony in Kotlin: `ClientNotifier` (IMPORTANCE_HIGH card:
  client name + type + key fingerprint + Approve/Deny actions) +
  `ClientApprovalReceiver` (**exported=false** — the decision is the
  holder's tap; no local app may synthesize one) + RelayDaemon:
  handleFrame prefix-sniffs approve_request, known-clients persisted in
  `filesDir/relay/clients.json` (silent reconnects), 60 s TTL on the
  drain sweep, resolution on the approval executor, `forgetSyncClients()`
  + `knownClientCount()`; MainActivity gains the "Forget Sync Clients"
  outlined button (rides the Disconnect/Switch visibility rule) with a
  MaterialAlertDialog confirm naming the consequence.
- **GA + main apps: ZERO relay usage today** (verified by grep — the GA
  app is REST /v1/guardian/sync; the main app is the local rootzd
  lane). When a relay-client lane lands in them, it enrolls + receives
  the ceremony — the server contract is already there for it.

### What remains (the verification ladder + the flip)

1. The rootz.yml Kotlin compile (in flight) → then the rootzd 26.12.22
   MODULE RELEASE (rootzd.yml manual dispatch) + the Rootz app release
   train → the redfin roll (owner device window; the phone currently
   runs the rolled-back 26.12.9 daemon, which cannot answer
   approve_request — key-mode connects fail 4408 until the roll).
2. The full ceremony proof on real hardware: enroll with the owner's
   plan'd account → key-mode connect → the phone prompts → approve →
   bridge → `id` through the tunnel (the account number stays
   chat-only, rule 3a/11).
3. The legacy account-param path stays live (CLIENT_KEY_ENFORCEMENT
   unset — zero disruption) until the owner's one-word flip after all
   client lanes verify.

---

## ADDENDUM 2 (same session, later): the ON-PHONE TAP UI + the
## EVERY-CONNECT policy (owner orders: "YES! let's move fwd with this" +
## "YES!" to the toggle; the GUARANTEE question answered in chat)

Commit `fbd44e9` — all lanes gated green (rootzd cargo **122/122**
18 s warm-cache, Rootz MVP build 1m34s incl. the release APK + unit
tests, Web CI 2m55s; main-app gates jest 141/141, tsc 0, eslint 0,
gate-10 **96/0**).

- **MAIN APP (rooted phones) — the ceremony as real TAPS**:
  `RootzdLaneModule` +4 ops (`rootzdClientsList/Decide/Forget/
  SetPromptMode` — same module-binary path + the 0600 approvals socket;
  the client id rides a 1–64-hex charset gate, the injection boundary;
  stdout resolves verbatim, rejects only timeout/su-unavailable) +
  `screens/SyncClientsScreen.tsx` (pending asks: Approve behind a
  consequence-naming ConfirmSheet, Deny direct — the node's cooldown
  governs re-asks; the approved list; the policy toggle; Forget-all
  behind a destructive ConfirmSheet; 5 s refresh while asks decay to
  the 60 s fail-close; async buttons disable+dim, Alert.alert banned)
  + the hub tile inside the relay-lanes panel + i18n en/es/ar.
- **rootzd**: `rootzd clients mode [new|every]` (socket arm + CLI),
  persisted `$STATE_DIR/clients-mode` 0600, audit-logged; armed → even
  KNOWN clients go PENDING (no silent fast path); strict-mode
  re-approval never duplicates the known row; the list head carries the
  policy (`OK <n> known, prompt <mode>`); test phases 7–8 (arm → known
  re-prompts → re-approval no-dup → disarm → silent again).
- **Rootz app (non-rooted)**: `promptEveryConnect` app-private prefs
  read AT CEREMONY TIME (instant toggle, no restart) + the
  "Prompt on every connect: ON/OFF" outlined button in the account card.
- **The GUARANTEE, stated plainly**: the relay NODE fail-closes every
  bridge without an approve_result from the device (60 s deadline);
  every NEW client must be decided on the physical device; with the
  policy armed, every CONNECT (even approved clients) re-asks; the
  known-store lives only on the device; Forget-all + the account-side
  kill switch revoke instantly. The GA app has NO relay lane
  (grep-verified: zero wss/WebSocket/listener anywhere in its tree —
  all its network is voluntary outbound push: POST /v1/guardian/sync
  + POST /v1/device/audit; nobody can REQUEST anything from a GA
  device — there is no inbound channel to control).
