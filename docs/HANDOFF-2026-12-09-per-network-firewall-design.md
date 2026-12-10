# Per-network firewall rules — design (redfin measurements 2026-12-09)

**Status:** DESIGN — owner review before build (P1 design-first discipline).
The queue item was "per-network firewall rules (needs a redfin window +
interface measurements)". The redfin window opened 2026-12-09; every
mechanical fact below was measured or probed on-device in that window.
Build plan in §7 — starts after the owner approves this design.

## 0. The ruling trail this design inherits

- Owner ruling 2026-11-28: firewall = root tier (iptables via rootzd
  dedicated ops) + non-root tier (VpnService blocklist). Raw `iptables`
  is DANGEROUS in CommandGuard — dedicated, audited rootzd operations
  ONLY, local UI only, never relay-exposed.
- Self-lockout invariant (firewall.rs, hardcoded): uids 0 + 2000 and
  the four Root My Android family packages can NEVER be blocked — in
  ANY scope this design adds. The relay/heartbeat routes survive every
  network by construction.
- Owner queue intent: rules that vary by the ACTIVE network — e.g.
  "block this app on cellular / on Wi-Fi / everywhere".

## 1. Measured facts (redfin, Pixel 5, Android 14, 2026-12-09)

- **Interface names on THIS device:** `wlan0` (Wi-Fi, 192.168.200.107/21),
  `rmnet_data0` (cellular — link-local v6 ONLY right now: with Wi-Fi
  off, "Active default network: none" — this SIM has no usable data
  service at the moment), `dummy0` (system fallback). Primary real-world
  case on this device today: Wi-Fi vs VPN-underlay, cellular is the
  third case when it has service.
- **The kernel seam already exists:** `ip rule` carries per-interface
  routing — `from all iif lo oif wlan0 lookup 1020`,
  `oif rmnet_data0 lookup 1010` (priority 11000) — traffic to each
  egress interface gets its own routing table.
- **THE PROBE (load-bearing, 2026-12-09):** on a scratch chain
  (`rma_probe`, created → verified → flushed → deleted, both stacks,
  device left clean):
  `iptables -A rma_probe -m owner --uid-owner 99999 -o wlan0 -j REJECT`
  → **accepted**; same with `-o rmnet+` (wildcard) → **accepted**;
  the SAME two rules on `ip6tables` → **accepted** (first v6 attempt
  failed only because the scratch chain existed in the v4 table alone —
  probe flaw, not a kernel limit; re-probed with the v6 chain created
  first: both accepted). The `-v` listing proves the interface match
  rides inside the rule: `out wlan0`, `out rmnet+` (v6 capture shows
  `icmp6-port-unreachable` reject).
- `iptables v1.8.7 (legacy)` (re-confirmed; matches firewall.rs's
  measured note from 2026-11-28).
- `dumpsys netpolicy`: metered ifaces `{}` (no metered networks here).

**Consequence — the design is STATELESS:** per-network rules need NO
runtime chain-switching, no network-change listener on the root tier, no
app-driven re-apply on Wi-Fi↔cellular handover. The kernel already
matches the egress interface per packet; we simply put the interface in
the rule. Blocks are instant both directions and survive reboots through
the existing reconcile-at-daemon-start machinery.

## 2. Root tier (rootzd) design

- **New op flag:** `rootzd firewall block <pkg> [--network any|wifi|cell]`
  (default `any` — today's behavior, backwards compatible).
- **Semantic keys, not interface literals:** `wifi` → `-o wlan0`,
  `cell` → `-o rmnet+` (wildcard covers `rmnet_data0` and siblings),
  `any` → no `-o` clause. Both literal + wildcard are PROBED on this
  device (§1). Other devices: Wi-Fi is conventionally `wlan0`; the build
  session verifies `wlan+` prefix acceptance too (probe list §6) so the
  rule is robust to `wlan1`-style variants.
- **State:** `firewall.json` entries gain `"network"` (`"any"` default;
  absent = `any` — old state files load unchanged). Reconcile at daemon
  start constructs rules WITH the `-o` clause when scope ≠ `any`.
- **Audit:** scope rides in the audit event (same best-effort lane).
- **Never-block:** `never_block()` applies at rule-creation regardless
  of scope — the invariant cannot be scoped away.

## 3. VPN tier (non-root) design

- The per-network set lives in SharedPreferences alongside today's
  `vpn_blocked` (JSON object keyed by scope: `any|wifi|cell` → arrays).
- `BlockedTrafficVpnService` gains a `ConnectivityManager`
  `NetworkCallback` (default-network listener): on change, recompute the
  EFFECTIVE blocked set for the active network (union of `any` + the
  active scope), and if the set differs, re-establish the VPN with the
  new `Builder.addAllowedApplication` set — **keeping the prepare()
  re-arm lesson from the 2026-11-29 VPN-consent forensics** (the
  re-establish path re-arms `prepare()` exactly like service start).
- `START_STICKY` restarts re-read persisted state (unchanged pattern).
- UX note (documented trade-off): a network switch may take ~1–2 s to
  re-establish the capture set — slower than the root tier's per-packet
  match, but needs no privileges.
- Family skip applies in every scope (by construction — same filter).

## 4. UI design (FirewallScreen + App Manager sheet)

- Per-app block toggle in the App Manager detail sheet gains a scope
  selector (ConfirmSheet house pattern — NEVER `Alert.alert`, ruling
  2026-11-29): **All networks / Wi-Fi only / Cellular only**.
  Async buttons disable AND dim per the same ruling.
- FirewallScreen ("what is blocked right now?") becomes network-aware:
  active network label + the effective list now + a line like
  "On other networks: N more".
- **Active-network label v1:** `Wi-Fi` / `Cellular` / `Ethernet` /
  `VPN` from ConnectivityManager — NO SSID in v1. SSID display requires
  location permission + services ON (Android 10+ gating) — UNVERIFIED
  on this device; flagged in §6. If the owner wants SSID-recognized
  profiles ("home vs public"), that is v2 and needs the permission
  ruling first.

## 5. Constraints that bind (unchanged, restated)

- Raw `iptables` lines: DANGEROUS, never from any app or relay lane.
  The dedicated ops are the only writers of `rma_fw`.
- Self-lockout: uids 0/2000 + family never blocked, any scope.
- Local UI only — the per-network toggle never rides the relay lane.
- Both stacks always (v4-only leaks v6 — existing measured lesson).

## 6. Verification plan (next redfin window, build session)

1. Probe `-o wlan+` prefix acceptance (wildcard family robustness).
2. Capture the v4 `-v` listing showing the `out` column (v6 captured;
   v4 add-success already proven — cosmetic completeness).
3. SSID + location-permission behavior on Android 14 (decides v2
   per-SSID profiles).
4. End-to-end root tier: block a test package `--network wifi` →
   verify REJECT while `wlan0` is active (blocked app's ping fails
   fast per the existing measured REJECT behavior) → unblock. Cellular
   scope: rule installs + `-C` verifies; live cell-path test waits for
   a SIM with data service.
5. End-to-end VPN tier: block `wifi` scope on the VPN tier → toggle
   Wi-Fi → capture set recomputes (verify via VpnFirewallModule stats).

## 7. Build plan (after owner design approval)

1. `rootzd firewall.rs`: `--network` flag, rule_args with `-o`,
   state round-trip with scope, reconcile; Rust fixture tests
   (rule construction per scope, old-state load).
2. `AppsModule.kt`: `rootzdFirewallBlock(pkg, scope)` cast extension;
   `useFirewallLane` scope support (shared.tsx).
3. VPN tier: callback listener + effective-set recompute + re-establish;
   pure set-diff helpers (jest).
4. UI: scope selector (ConfirmSheet) in the App Manager sheet;
   network-aware FirewallScreen; gate-10 run.
5. Device smoke on redfin per §6, then the standard release train
   (version per rule 10, changelog, CI gates: jest + tsc + eslint +
   gate-10, then the owner's live eyeball).
