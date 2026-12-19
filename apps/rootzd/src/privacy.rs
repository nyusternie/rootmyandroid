//! Privacy Lockdown — the lock-state radio/sensor privacy feature's
//! dedicated rootzd operations (owner rulings 2026-12-18; design
//! brief docs/HANDOFF-2026-12-18-lock-state-privacy-toggles.md).
//! Mirrors comp.rs's dedicated-op posture 1:1: THIS op is the
//! holder's local writer (their tap in the app UI, or the receiver's
//! lock/unlock automation, is the confirmation); the raw verbs stay
//! guarded on the relay lane (`svc` / `cmd sensor_privacy` /
//! `cmd nfc` / `cmd power set-mode` / `cmd connectivity
//! airplane-mode` / `settings put` — all CAUTION, CommandGuard.kt /
//! guard.rs / agent-demo.mjs), and the `rootzd privacy set` wrapper
//! itself is gated CAUTION on the relay lane so it cannot bypass the
//! ruling through this very binary (`rootzd privacy status` is a
//! read and stays SAFE).
//!
//! Every command, observable and edge case below was MEASURED on
//! redfin (Pixel 5, Android 14) 2026-12-18 — brief §4:
//!   - `svc wifi|bluetooth|nfc|data enable|disable`: rc=0 at BOTH
//!     tiers (uid 0 and uid 2000), works while LOCKED. Bluetooth is
//!     asynchronous — the radio needs ~4 s to settle; an instant
//!     read-back of the settings mirror is stale.
//!   - `cmd location set-location-enabled true|false` (+ the
//!     `is-location-enabled` read): both tiers, works while locked.
//!   - `cmd connectivity airplane-mode enable|disable`: kills Wi-Fi +
//!     BT (NFC untouched), both return on disable; works while
//!     locked. USB adb SURVIVES airplane mode — that is the recovery
//!     path for the relay-cut warn + direct-override ruling.
//!   - Battery saver = `settings put global low_power 1|0`. Engages
//!     ONLY when the framework believes the device is on battery;
//!     while charging the write silently does not engage and the
//!     settings mirror then LIES (reads 1 while the state is OFF).
//!     True observable: `dumpsys power` "Battery Saver is currently:
//!     ON|OFF". `cmd power set-mode` is a verified NO-OP dead end on
//!     this build and is deliberately not used.
//!   - Camera/mic = `cmd sensor_privacy enable|disable 0 camera|
//!     microphone`: SILENT NO-OP while the keyguard is up (rc=0,
//!     nothing written — verified at OFF_LOCKED and ON_LOCKED);
//!     works at BOTH tiers while unlocked; the state PERSISTS through
//!     locks. Owner ruling: MANUAL STANDING toggle — the receiver
//!     NEVER writes camera/mic (enforced here as well: profiles
//!     cannot reach them through this op's set path only by
//!     convention; the boundary that matters is the receiver's).
//!     State read: the per-sensor store,
//!     /data/system/sensor_privacy_impl.xml, read via /system/bin/
//!     abx2xml (verified present on redfin): sensor="1" is the
//!     microphone, sensor="2" the camera, state-type="1" privacy ON,
//!     state-type="2" privacy OFF.
//!   - Mobile data: redfin has NO SIM (gsm.sim.state=ABSENT), so the
//!     mobile_data settings mirror is the only read available — the
//!     radio-level effect is UNVERIFIED on this device and the app
//!     UI says so (owner ruling 2026-12-18: ships interface-verified,
//!     radio verification deferred to a SIM-bearing session).

use crate::audit;
use serde_json::json;

/// The toggle ids — the wire contract with the app
/// (apps/android/privacy.ts — keep the mirrors in sync).
pub(crate) const TOGGLES: [&str; 9] = [
    "wifi",
    "bluetooth",
    "nfc",
    "data",
    "location",
    "airplane",
    "saver",
    "camera",
    "mic",
];

pub(crate) fn valid_toggle(t: &str) -> bool {
    TOGGLES.contains(&t)
}

/// Run a command and capture stdout (trimmed). Empty on failure —
/// callers treat missing reads as `null` state, never as a guess.
fn run_out(argv: &[&str]) -> String {
    match std::process::Command::new(argv[0]).args(&argv[1..]).output() {
        Ok(o) => String::from_utf8_lossy(&o.stdout).trim().to_string(),
        Err(_) => String::new(),
    }
}

/// The first line of `haystack` containing `needle`, trimmed.
fn line_with(haystack: &str, needle: &str) -> Option<String> {
    haystack
        .lines()
        .map(str::trim)
        .find(|l| l.contains(needle))
        .map(str::to_string)
}

/// `true` only when the token after `=` (or `: `) in the found line is
/// exactly `want` — substring matches are NOT enough ("BLE_ON" must
/// never read as "ON").
pub(crate) fn value_is(dump: &str, needle: &str, want: &str) -> bool {
    let Some(line) = line_with(dump, needle) else {
        return false;
    };
    let tail = match line.rfind(needle) {
        Some(i) => &line[i + needle.len()..],
        None => return false,
    };
    let val: String = tail
        .trim_start_matches(|c: char| c == ':' || c.is_whitespace())
        .trim_end_matches(|c: char| c.is_whitespace() || c == ';')
        .trim()
        .to_string();
    val == want
}

/// Parse one `<sensor-state … sensor="N" … state-type="M" …/>` row out
/// of the abx2xml-rendered sensor-privacy store. Returns the
/// state-type digit for the given sensor index, if present.
pub(crate) fn sensor_state_type(xml: &str, sensor: &str) -> Option<String> {
    for line in xml.lines() {
        let l = line.trim();
        if !l.contains("sensor-state") || !l.contains(&format!("sensor=\"{sensor}\"")) {
            continue;
        }
        // state-type="N" — take the value between the quotes after the
        // attribute name (the attribute order in the ABX output is
        // stable: toggle-type, user-id, sensor, state-type, last-change).
        if let Some(i) = l.find("state-type=\"") {
            let rest = &l[i + "state-type=\"".len()..];
            if let Some(end) = rest.find('"') {
                return Some(rest[..end].to_string());
            }
        }
    }
    None
}

/// Read camera/mic privacy state out of the persistent store via
/// abx2xml. Privacy ON ⇔ state-type "1" (measured: enabling camera
/// flips sensor 2 state-type 2→1; disabling flips it back).
fn sensor_privacy_on(sensor: &str) -> Option<bool> {
    const STORE: &str = "/data/system/sensor_privacy_impl.xml";
    const TMP: &str = "/data/local/tmp/.rootzd-privacy-impl.xml";
    let conv = std::process::Command::new("/system/bin/abx2xml")
        .arg(STORE)
        .arg(TMP)
        .output()
        .ok()?;
    if !conv.status.success() {
        return None;
    }
    let xml = std::fs::read_to_string(TMP).ok()?;
    let _ = std::fs::remove_file(TMP);
    match sensor_state_type(&xml, sensor).as_deref() {
        Some("1") => Some(true),
        Some("2") => Some(false),
        _ => None,
    }
}

/// The full status read — one JSON line on stdout. Missing reads are
/// `null`, never guessed (rule 3).
fn status() -> i32 {
    let wifi_dump = run_out(&["dumpsys", "wifi"]);
    let wifi = if wifi_dump.is_empty() {
        let v = run_out(&["settings", "get", "global", "wifi_on"]);
        match v.as_str() {
            "1" => Some(true),
            "0" => Some(false),
            _ => None,
        }
    } else {
        Some(value_is(&wifi_dump, "Wi-Fi is", "enabled"))
    };

    let bt_dump = run_out(&["dumpsys", "bluetooth_manager"]);
    // Full ON only — "BLE_ON" (the post-disable resting state,
    // measured) is not "on" for the user's purpose.
    let bluetooth = if bt_dump.is_empty() {
        None
    } else {
        Some(value_is(&bt_dump, "state:", "ON"))
    };

    let nfc_dump = run_out(&["dumpsys", "nfc"]);
    let nfc = if nfc_dump.is_empty() {
        None
    } else {
        Some(value_is(&nfc_dump, "mState=", "on"))
    };

    let data_mirror = run_out(&["settings", "get", "global", "mobile_data"]);
    let data = match data_mirror.as_str() {
        "1" => Some(true),
        "0" => Some(false),
        _ => None,
    };

    let location_out = run_out(&["cmd", "location", "is-location-enabled"]);
    let location = match location_out.as_str() {
        "true" => Some(true),
        "false" => Some(false),
        _ => None,
    };

    let airplane_mirror = run_out(&["settings", "get", "global", "airplane_mode_on"]);
    let airplane = match airplane_mirror.as_str() {
        "1" => Some(true),
        "0" => Some(false),
        _ => None,
    };

    let power_dump = run_out(&["dumpsys", "power"]);
    let saver = if power_dump.is_empty() {
        None
    } else {
        Some(value_is(&power_dump, "Battery Saver is currently:", "ON"))
    };
    // The engagement gate measured with the dumpsys battery harness:
    // while the framework believes the device is powered, a low_power
    // write silently does not engage.
    let battery_dump = run_out(&["dumpsys", "battery"]);
    let saver_charging = if battery_dump.is_empty() {
        None
    } else {
        Some(
            value_is(&battery_dump, "AC powered:", "true")
                || value_is(&battery_dump, "USB powered:", "true"),
        )
    };

    let camera = sensor_privacy_on("2");
    let mic = sensor_privacy_on("1");

    println!(
        "{}",
        json!({
            "wifi": wifi,
            "bluetooth": bluetooth,
            "nfc": nfc,
            "data": data,
            "location": location,
            "airplane": airplane,
            "saver": saver,
            "saver_charging": saver_charging,
            "camera_privacy": camera,
            "mic_privacy": mic,
        })
    );
    0
}

/// Apply one toggle. The argv is fully built here from a validated id
/// and a validated target — no caller-supplied string ever reaches a
/// shell (same defense-in-depth posture as comp.rs).
fn set_state(toggle: &str, on: bool) -> i32 {
    if !valid_toggle(toggle) {
        eprintln!("rootzd: unknown privacy toggle {toggle:?}");
        return 2;
    }
    let argv: Vec<&str> = match toggle {
        "wifi" => vec!["svc", "wifi", if on { "enable" } else { "disable" }],
        "bluetooth" => vec!["svc", "bluetooth", if on { "enable" } else { "disable" }],
        "nfc" => vec!["svc", "nfc", if on { "enable" } else { "disable" }],
        "data" => vec!["svc", "data", if on { "enable" } else { "disable" }],
        "location" => vec![
            "cmd",
            "location",
            "set-location-enabled",
            if on { "true" } else { "false" },
        ],
        "airplane" => vec![
            "cmd",
            "connectivity",
            "airplane-mode",
            if on { "enable" } else { "disable" },
        ],
        "saver" => vec![
            "settings",
            "put",
            "global",
            "low_power",
            if on { "1" } else { "0" },
        ],
        "camera" => vec![
            "cmd",
            "sensor_privacy",
            if on { "enable" } else { "disable" },
            "0",
            "camera",
        ],
        "mic" => vec![
            "cmd",
            "sensor_privacy",
            if on { "enable" } else { "disable" },
            "0",
            "microphone",
        ],
        _ => unreachable!("valid_toggle guards the id"),
    };
    let target = if on { "on" } else { "off" };
    match std::process::Command::new(argv[0]).args(&argv[1..]).output() {
        Ok(o) if o.status.success() => {
            audit::event(&format!("privacy set {toggle} {target}"));
            println!("privacy: {toggle} {target}");
            0
        }
        Ok(o) => {
            let msg = String::from_utf8_lossy(&o.stdout).trim().to_string();
            let err = String::from_utf8_lossy(&o.stderr).trim().to_string();
            eprintln!("rootzd: privacy set {toggle} {target} failed: {msg}{err}");
            1
        }
        Err(e) => {
            let prog = argv[0];
            eprintln!("rootzd: failed to start {prog}: {e}");
            1
        }
    }
}

/// `rootzd privacy status|set <toggle> <on|off>` — local CLI entry
/// (main.rs).
pub fn cli(args: &[String]) -> i32 {
    let Some(op) = args.first() else {
        eprintln!("rootzd: privacy needs status|set");
        return 2;
    };
    match op.as_str() {
        "status" => status(),
        "set" => {
            let (Some(toggle), Some(target)) = (args.get(1), args.get(2)) else {
                eprintln!("rootzd: privacy set needs a toggle and on|off");
                return 2;
            };
            match target.as_str() {
                "on" => set_state(toggle, true),
                "off" => set_state(toggle, false),
                other => {
                    eprintln!("rootzd: privacy set target must be on|off, got {other:?}");
                    2
                }
            }
        }
        other => {
            eprintln!("rootzd: unknown privacy op {other:?}");
            2
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    // Real dumpsys fragments captured on redfin (Pixel 5, Android 14),
    // 2026-12-18 — the fixtures the field reads parse.

    #[test]
    fn wifi_enabled_and_disabled_lines_parse() {
        assert!(value_is("Wi-Fi is enabled", "Wi-Fi is", "enabled"));
        assert!(!value_is("Wi-Fi is disabled", "Wi-Fi is", "enabled"));
        assert!(value_is("Wi-Fi is disabled", "Wi-Fi is", "disabled"));
    }

    #[test]
    fn bluetooth_ble_on_is_not_on() {
        // "BLE_ON" is the post-disable resting state (measured): the
        // radio is NOT on for the user's purpose, and a substring
        // match would lie.
        assert!(value_is("  state: ON", "state:", "ON"));
        assert!(!value_is("  state: BLE_ON", "state:", "ON"));
        assert!(!value_is("  state: OFF", "state:", "ON"));
    }

    #[test]
    fn nfc_state_line_parses() {
        assert!(value_is("mState=on", "mState=", "on"));
        assert!(!value_is("mState=off", "mState=", "on"));
    }

    #[test]
    fn saver_and_charging_lines_parse() {
        // The true saver state (the settings mirror lies while
        // charging — measured) and the engagement gate.
        assert!(value_is(
            "Battery Saver is currently: ON",
            "Battery Saver is currently:",
            "ON"
        ));
        assert!(!value_is(
            "Battery Saver is currently: OFF",
            "Battery Saver is currently:",
            "ON"
        ));
        assert!(value_is("  AC powered: true", "AC powered:", "true"));
        assert!(value_is("  USB powered: true", "USB powered:", "true"));
        assert!(!value_is("  AC powered: false", "AC powered:", "true"));
    }

    #[test]
    fn sensor_privacy_store_rows_parse() {
        // abx2xml output of /data/system/sensor_privacy_impl.xml,
        // captured 2026-12-18: sensor 2 = camera, sensor 1 = mic,
        // state-type 1 = privacy ON, 2 = OFF.
        let xml = concat!(
            "<?xml version='1.0' encoding='UTF-8' standalone='yes' ?>\n",
            "<sensor-privacy persistence-version=\"2\" version=\"2\">\n",
            "  <sensor-state toggle-type=\"1\" user-id=\"0\" sensor=\"1\" state-type=\"2\" last-change=\"28902144\" />\n",
            "  <sensor-state toggle-type=\"1\" user-id=\"0\" sensor=\"2\" state-type=\"1\" last-change=\"28959577\" />\n",
            "</sensor-privacy>\n",
        );
        assert_eq!(sensor_state_type(xml, "2").as_deref(), Some("1"));
        assert_eq!(sensor_state_type(xml, "1").as_deref(), Some("2"));
        assert_eq!(sensor_state_type(xml, "3"), None);
    }

    #[test]
    fn toggle_ids_are_the_wire_contract() {
        for t in TOGGLES {
            assert!(valid_toggle(t), "expected valid toggle {t:?}");
        }
        assert!(!valid_toggle("rm"));
        assert!(!valid_toggle("wifi; reboot"));
        assert!(!valid_toggle(""));
    }
}
