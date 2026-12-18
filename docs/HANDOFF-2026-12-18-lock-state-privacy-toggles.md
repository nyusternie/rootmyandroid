# Privacy Lockdown — design brief + rulings (2026-12-18)

Product name: **Privacy Lockdown** (owner ruling 2026-12-18).
This feature is a rule-15 clean-room case: the general concept
(lock-time radio/sensor hygiene) is ours to build; nothing about any
studied inspiration appears in code, comments, docs, or history.

## 1. Concept

On screen lock: disable the selected radios/sensors. On unlock:
restore what the feature turned off. Complements the shipped per-app
firewall with per-radio/per-sensor control.

v1 scope — ALL tiers, the full candidate set (owner ruling
2026-12-18): Wi-Fi, Bluetooth, mobile data, location, NFC, camera/mic
sensor privacy (Android 12+), airplane mode, battery saver.

## 2. Rulings (owner, 2026-12-18)

1. Build into the MAIN app (`com.rootmyandroid`) as a Device-hub
   tile; native lock/unlock trigger (broadcast receiver +
   KeyguardManager); no new tab (hub-shell rule).
2. Transports: our own only — rootzd purpose-built ops (root tier) +
   the wireless-ADB lane (shell tier).
3. Guard: the toggle commands are CAUTION-class gated verbs on the
   relay lane — once/always/deny holder approval, audit-logged
   (AGENTS.md, Guard ruling 2026-12-18).
4. RELAY-CUT WARNING: any configuration that would take the device's
   own relay/heartbeat routes down at lock (both Wi-Fi and mobile
   data off, or airplane mode on) must WARN the user of the danger —
   the SSH-port-22 analogy: like disabling SSH, it can lock the
   operator out — and then REQUIRE A DIRECT OVERRIDE. Never a silent
   exemption, never a hard block. This deliberately deviates from the
   firewall's hard never-block-family invariant: the whole point of
   this feature is killing radios; the operator decides with a warned
   tap.
5. v1 SCOPE: ALL three tiers — the full candidate set (§1) — with the
   relay-cut warn + direct override (ruling 4) for the route-cutting
   combos. The rule-3 verification pass (§4) still precedes the
   build; a verified device-behavior failure comes back to the owner
   for a ruling, never a silent scope cut.
6. PLACEMENT: v1 ships free (the 2026-11-28 integrate-first rule
   holds for the integration itself) — and feature PAYWALLING begins
   as soon as Privacy Lockdown is integrated. WHICH features and at
   what prices are separate owner rulings; the price table + its
   pinned API test govern.
7. RELAY: relay-operable FROM v1 — remote toggle requests ride the
   CAUTION class through the interactive-approval system; the device
   holder's once/always/deny tap IS the direct override. The
   lock/unlock automation trigger itself stays local-only (it fires
   on the device's own screen state).

## 3. Architecture sketch

- Trigger: native BroadcastReceiver in `com.rootmyandroid`
  (screen-off / user-present + KeyguardManager); configurable
  lock/unlock delays; camera/mic restore-at-unlock semantics to be
  verified (rule 3) before any copy states them.
- Root tier: a purpose-built rootzd op (the `comp.rs` / `firewall.rs`
  pattern: one audited choke point, fail-closed guard, audit log) —
  never raw relay shell lines for the actions.
- Shell tier: the app's wireless-ADB one-shot lane (uid 2000).
- Relay lane: the same commands ride CommandGuard's CAUTION class
  through the interactive-approval system (v26.12.1 architecture).
- UI: Device-hub tile + screen; ConfirmSheet house patterns (no
  `Alert.alert`); the relay-cut warning + direct-override confirmation
  appears wherever a selection would cut our own routes.

## 4. Rule-3 verification plan (MUST precede the build)

Every device-behavior fact cited to OUR captures, verified on redfin
(Android 14; also blueline at the Android 12 floor for sensor
privacy), at BOTH tiers (uid 0 via su; uid 2000 via shell):

- each candidate command's behavior at both privilege levels
- whether sensor-privacy changes are refused while the device is
  locked (a behavior we have NOT verified — treat as unknown until
  captured)
- location_mode semantics per API level
- NFC enable/disable command forms
- the relay-route matrix: exactly which toggle combinations kill
  relay.rootmyandroid.com + rootmyandroid.com reachability (drives
  the §2.4 warning trigger)

Then: fixtures named with model + capture date, jest-pinned pure
logic (the `apps.ts` pattern), then UI (gate-10).

## 5. Status

Design FULLY RULED (2026-12-18) — all four owner rulings recorded
(§2: name, scope, placement, relay). Before code: the §4 rule-3
verification pass on redfin (requires a device window from the
owner); any verified device-behavior failure comes back for a ruling
before it changes scope.
