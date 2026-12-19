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

## 4. Verification RESULTS (executed 2026-12-18, redfin — Pixel 5,
   Android 14, both tiers unless noted; device state restored to
   baseline after every test)

| toggle | command (both tiers unless noted) | locked | read observable |
|---|---|---|---|
| Wi-Fi | `svc wifi enable\|disable` | WORKS | `settings global wifi_on` flips instantly; `dumpsys wifi` "Wi-Fi is" |
| Bluetooth | `svc bluetooth enable\|disable` | WORKS | ASYNC ~4s settle; `dumpsys bluetooth_manager` state (settings mirror lags) |
| NFC | `svc nfc enable\|disable` | WORKS | `dumpsys nfc` mState; NOT affected by airplane mode |
| Location | `cmd location set-location-enabled true\|false` (+ `is-location-enabled`) | WORKS | master switch; `location_mode` setting untouched (stayed 3) |
| Airplane | `cmd connectivity airplane-mode enable\|disable` | WORKS | kills Wi-Fi+BT (NOT NFC); radios restored on disable |
| Camera/mic privacy | `cmd sensor_privacy enable\|disable 0 camera\|microphone` | **SILENT NO-OP** | store `/data/system/sensor_privacy_impl.xml` (read: `su -c abx2xml …`); camera=sensor 2, mic=sensor 1; state-type 1=on 2=off; while unlocked works at BOTH tiers |
| Battery saver | `settings put global low_power 1\|0` (BOTH tiers write) | n/a | engages ONLY when framework believes on-battery; charging = silent non-engagement; `cmd power set-mode` is a NO-OP dead end on this build; true read: `dumpsys power` "Battery Saver is currently" |
| Mobile data | `svc data enable\|disable` (rc=0) | rc=0 | **redfin has NO SIM** — radio effect unverifiable on this device |

Also verified: lock-state observable `dumpsys nfc` mScreenState
(ON_UNLOCKED/…/OFF_LOCKED); lock via `input keyevent KEYCODE_POWER`,
wake via KEYCODE_WAKEUP; rootzd's relay self-heals after full Wi-Fi
cuts (two airplane rounds) and USB adb SURVIVES airplane mode (the
recovery path for the §2.4 warning — a wireless-ADB-only setup
would be remotely unreachable while radios are cut).

### 4a. Findings that need an owner ruling (not silent scope cuts)

1. **Camera/mic at lock: silent no-op.** rc=0, nothing written while
   keyguard is up (confirmed twice, bracketed OFF_LOCKED reads).
   Lock-time automation CANNOT include sensor privacy on Android 14
   redfin. It works while unlocked (manual/local/relay toggles) and
   could ride the unlock-restore side. Owner must rule where
   camera/mic lives in v1.
2. **Battery saver is charging-gated.** On a charging phone the
   write silently does not engage (setting mirror reads 1 while
   state stays OFF — the mirror lies). UI must read the TRUE state
   and show non-engagement honestly (or skip saver while charging).
3. **Mobile data: unverifiable on redfin (no SIM).** Interface
   verified only; radio-level behavior needs a SIM-bearing device
   (blueline unverified for SIM presence).

Fixtures from these captures are named with model + capture date
per the repo pattern; pure logic jest-pinned (the `apps.ts`
pattern) before UI (gate-10).

### 4b. Rulings on the findings (owner, 2026-12-18)

1. Camera/mic: ships as a MANUAL STANDING toggle — holder tap or
   relay CAUTION approval while unlocked; the state persists
   through locks. The locked-time no-op is a platform fact the UI
   states, not a defect we hide.
2. Battery saver: UI reads the TRUE state (dumpsys power) and
   shows "not engaged — charging" honestly when the write does
   not engage.
3. Mobile data: ships interface-verified; radio-level
   verification DEFERRED to a SIM-bearing session (owner ruling
   2026-12-18). An ACTIVE eSIM profile serves the same purpose as
   a physical SIM: `svc data` acts at the subscription/framework
   layer, above the SIM medium — the telephony stack treats an
   eUICC profile like a UICC. Pre-flight for that session:
   `gsm.sim.state=LOADED` + `mServiceState=IN_SERVICE` before the
   matrix run. [mechanism-level reasoning is certain; the
   device-level confirmation rides the deferred session per
   rule 3]

## 5. Status

Design FULLY RULED (2026-12-18) — all four §2 rulings + all three
§4b findings rulings recorded. The §4 rule-3 verification pass on
redfin is DONE (2026-12-18, owner-granted device window; device
restored to baseline). CODE LANDED same day, commit `28f9d51`:
rootzd privacy op + the CAUTION wrapper rule (three mirrors), the
app module + lock/unlock receiver + pure spec (jest-pinned against
the captured fixtures) + the screen + hub tile. Gates green
pre-push (jest 98/98, cargo 96/96, rootz gradle, main-app Kotlin
compile — all on namecheap) and in CI (rootzd + web lanes at the
commit). REMAINING: android.yml full build + the on-device live
verification on redfin.
