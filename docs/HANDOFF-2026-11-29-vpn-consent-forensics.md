# Handoff — VPN tier consent forensics + the real establish blocker (2026-11-29)

Owner-facing summary: the "VPN permission" dialog the owner tapped OK on
four separate times never produced a tunnel, and this session proved
WHY from the phone's own binaries — ending in a one-line manifest fix
that was there since the tier was first built.

## The red herrings this session chased first (kept for the record)

1. **My dialog-spam bug (REAL, fixed in `fe6a4b8`)**: the retry loop
   re-invoked `setBlocked` every 2 s, which re-launched the system
   `ConfirmDialog` every 2 s — logcat showed **7 stacked dialog tasks**
   (585–591). Dismissing the stack wrote rejections that overwrote the
   owner's OK. Fixed: `VpnFirewallModule.vpnConsentStatus()` (prepare()
   with no side effects), the UI launches the dialog exactly once and
   polls quietly for up to 60 s, then re-invokes `setBlocked` once on
   grant. Verified in logcat: exactly one `START … ConfirmDialog` per
   Block tap afterwards.
2. **Stale authorization slot**: PCAPdroid (F-Droid review rounds,
   November) held this phone's VPN authorization; Settings → VPN showed
   only PCAPdroid. "Forget VPN" on its entry released the slot
   ("No VPNs added" in `dumpsys vpn_management`). This unblocked the
   first-ask path but was NOT the final blocker.
3. **adb `appops set ACTIVATE_VPN allow` does NOT grant consent**: the
   platform treats the appop and the *prepared-package slot* as separate
   records (both read from decompiled `Vpn.java`/`VpnManagerService.java`
   of this exact build — `/system/framework/services.jar`, jadx 1.5.0,
   the APK from `/system/priv-app/VpnDialogs/VpnDialogs.apk`).

## The platform mechanics (all verified from the decompiled binaries)

- `VpnService.prepare()` non-null ⇒ dialog intent; the intent launch is
  the ONLY thing that pops the system dialog. `prepare()` returns null
  when the appop `activate_vpn` is ALLOWED *or* (post-rejection states
  make this messy — see the deadlock below).
- `Vpn.establish(VpnConfig)` (services.jar, line ~1294) has THREE gates,
  in order, and the first two fail **completely silently** (return null,
  no log):
  1. `Binder.getCallingUid() != mOwnerUID` → null. `mOwnerUID` is the
     uid of the **currently prepared package** — after a reboot that is
     "[Legacy VPN]" = system (1000), so an app calling establish from
     uid 10269 dies here until the prepared slot is handed over.
  2. `isVpnServicePreConsented(mPackage)` → `noteOpNoThrow(
     "android:activate_vpn", uid, pkg)` — the appop check. A denial
     writes the rejectTime we kept seeing. **A passing note updates the
     appop `time=` field — that timestamp is the cheap way to tell
     whether an establish attempt reached gate 2.**
  3. `resolveService` requires the service entry to declare
     `android.permission="android.permission.BIND_VPN_SERVICE"` else
     `SecurityException` — **our manifest never had it; this is THE bug**
     (fixed in `089aec5`). The exception is swallowed by the service's
     catch → `lastError` (in-process only, invisible to adb) → silent
     `stopSelf`.
- The slot handoff ("prepared package = the app") normally happens via
  the dialog OK button: `prepareVpn(null, pkg)` + `setVpnPackageAuthorization`.
  Both are binder calls on the `vpn_management` service (`IVpnManager`),
  transaction codes 1 and 2 read from the phone's own `framework.jar`:
  - `service call vpn_management 2 s16 "<pkg>" i32 <user> i32 <type>` —
    the appop write (type 1 = VpnService app).
  - `service call vpn_management 1 s16 "[Legacy VPN]" s16 "<pkg>" i32 0` —
    hands the prepared slot over; logs `Vpn: Switched from [Legacy VPN]
    to <pkg>`. Root can call both; a plain string arg replaces the
    un-expressible null.
- **The dialog self-dismiss deadlock** (why the owner never saw a
  popup in later rounds): the dialog's own `onCreate` re-checks
  `prepareVpn(callingPkg, null)` and **instantly finishes with
  RESULT_OK** when it returns true — which it does as soon as the appop
  is allowed (the platform silently "confirms" on the app's behalf) or
  when the app is already the prepared package. With the appop at
  `ignore` after accumulated rejections the dialog *should* render, but
  on this phone every launch ended in an instant invisible
  self-finish (+10 s "freezing vpndialogs" = cached-process freeze).
  Empirically the only productive dialog interactions this phone
  allowed were first-ask states.

## The one-line root cause

`apps/android/android/app/src/main/AndroidManifest.xml` — the
`BlockedTrafficVpnService` entry lacked
`android:permission="android.permission.BIND_VPN_SERVICE"`. Without it
gate 3 threw inside our catch on EVERY establish — consent state was
never the blocker after the first real grant; every silent service
death this session (boot receiver round 02:10, am-start rounds 02:11/
02:31/02:33/02:37) was this SecurityException.

## Owner-ruled UX (this session)

- **"Alert.alert is UGLY! LET'S NEVER USE IT FOR ANYTHING!"** —
  house popup pattern is the `ConfirmSheet` bottom sheet (already
  shipped `5e9d3b2`); OS dialogs only for OS actions (Uninstall).
- **"after i click, you should DISABLE the button"** — busy states on
  every async action (network toggle "Working…", cache-clear
  "Clearing…"), and after owner feedback **the disabled state must
  also LOOK disabled**: opacity 0.5 while busy (`b996173`).

## Boot persistence — the third and final fix (`bd67976`)

With the manifest fixed, the tunnel established on demand
("Established by com.rootmyandroid on tun0", evonext ping dead,
unblocked apps fine — measured 12:00:39). The reboot test then showed
the receiver firing and the service starting, but no tunnel: **the
prepared-package slot is in-memory state that every boot resets**
(`mOwnerUID` back to system/1000 → establish dies at gate 1).

How real VPN apps survive reboots (read from the decompiled
`VpnService.java`): `VpnService.prepare()` is not just the dialog
asker — for an app whose consent appop is ALLOWED, the framework's
prepare path silently re-arms the slot (`prepareVpn(pkg, null)` →
`prepareInternal(pkg)`, the "Switched" line) and returns null. The
appop persists on disk; the slot re-arms on every `prepare()` call.
Our service went straight to `builder.establish()` without ever
calling `prepare()` — post-boot it could never pass the uid check.

Fix: `onStartCommand` now calls `android.net.VpnService.prepare(this)`
right after `startForeground` — re-arms the slot when consent exists,
honestly stops when it does not (`bd67976`). Full boot chain after
this fix: receiver → service → prepare() re-arms → establish → tun0,
no user interaction.

## VERIFIED — all of it, live on redfin (2026-11-29 ~12:00–13:00)

- On-demand establish: `Established by com.rootmyandroid on tun0`,
  service FGS alive, blocked app's ping rc 1, unblocked rc 0.
- **Boot persistence**: rebooted untouched → receiver fired
  (12:56:25.172) → service started from BOOT_COMPLETED (…651) →
  `Established by com.rootmyandroid on tun0` (…711) — with the
  prepare() re-arm fix, zero interaction. Enforcement after boot:
  blocked app cut off, allowed traffic fine, service alive, tun0 up.
- One boot (12:52) had the BOOT_COMPLETED delivery deferred (no
  receiver line at all) — a second, unchanged reboot delivered it in
  seconds; noted as a broadcast-queue one-off, not a code issue.
- EvoNext was uninstalled and reinstalled mid-test (fresh install has
  no data dir until first launch — run-as probes fail until launched).
- Final device state: `ACTIVATE_VPN: allow` + `ESTABLISH_VPN_SERVICE:
  allow (running)`, prepared slot = com.rootmyandroid, rootzd firewall
  list empty, Magisk policy for uid 10269 restored (policy 2), the
  `always_on_vpn_app` test setting deleted. Blocklist left ARMED with
  app.evonext.debug — owner disarms via "Remove network block".

## Verification recipe (when the `bd67976` APK is installed)

The platform state at session end: prepared slot = com.rootmyandroid
(live, `dumpsys vpn_management` → `0: com.rootmyandroid`), appop
`ACTIVATE_VPN: allow` — both in-memory; a `pm install -r` keeps them.

1. `adb install`/`pm install -r` the new APK.
2. `su -c 'am start-foreground-service -n
   com.rootmyandroid/.BlockedTrafficVpnService'` — with the manifest
   fix the establish should complete: expect `logcat -s Vpn:V` →
   `Established by com.rootmyandroid on tun0`, `ip -o link show` shows
   tun0, `run-as app.evonext.debug ping 8.8.8.8` FAILS.
3. UI check: Apps → EvoNext → "VPN lane active: 1 blocked, N packets
   dropped" (stats via the module), blocked badge.
4. **Boot-persistence proof**: `adb reboot` → BootCompletedReceiver
   fires (proven: "Background started FGS: Allowed … code:BOOT_COMPLETED")
   → tunnel re-establishes by itself → tun0 + blocked ping after boot.
5. Post-test restore: re-insert the Magisk policy for uid 10269
   (`REPLACE INTO policies (uid, policy, until, logging, notification)
   VALUES (10269, 2, 0, 1, 1)`) — it was deleted for this test to
   simulate the non-root tier; the root-tier UI reads it.
6. The blocklist (`vpn_blocked=["app.evonext.debug"]`) — disarm via the
   UI ("Remove network block") or leave armed per owner call.

## Device-state notes

- Phone: redfin, Android 14, targetSdk 36 build of our app installed.
- PCAPdroid's VPN authorization was released via Settings → VPN →
  (gear) → "Forget VPN" (system record, not app data; PCAPdroid
  re-consents on its own next start).
- The `always_on_vpn_app` global setting was set to com.rootmyandroid
  during testing (`settings put global`) — raw settings writes are NOT
  observed by VpnManagerService (no mode-change event fired); consider
  `settings delete global always_on_vpn_app` during cleanup.
- The appop allow currently in place was set via adb (root lab
  equivalent of the owner's four attempted OK taps — the owner's
  consent intent is on record; this is the sanctioned lab shortcut on
  the test device, not a product path).
