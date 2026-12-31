//! src/heartbeat.rs — the rootzd `/harness` heartbeat writer (owner order
//! 2026-11-28): posts the registry snapshot to the FREE dedicated route
//! `POST /v1/harness/heartbeat` every 60 s, mirroring the Rootz app's
//! HarnessHeartbeat.kt field-for-field so the `/harness` page joins the
//! device picker and the snapshot on device_id (rootzd is its OWN relay
//! identity — until this writer existed its card showed the SAMPLE badge).
//!
//! Sources on-device without Android framework APIs:
//!   - device: getprop model/device/release, /proc/meminfo,
//!     /sys/class/power_supply/battery/capacity.
//!   - thermal: DIVERGENCE from the app — the app reads
//!     PowerManager.currentThermalStatus (framework labels); a plain
//!     Linux process only has /sys/class/thermal zone temps, so rootzd
//!     maps the hottest zone (m°C) conservatively: >70 severe, >60
//!     moderate, >45 light, else nominal; unreadable -> "unknown".
//!     NOT framework parity — documented on /command-guard's sibling page
//!     and in the handoff.
//!   - runtime/agent: the on-device llama-server /health + /props
//!     (127.0.0.1:8399), same as the app. resident_gib uses the measured
//!     Qwen3-4B profile when healthy (the app does the same), so an
//!     unmeasured model reports 0 rather than inventing a number.
//!
//! No prompts, completions, chat history, model weights, files, shell
//! output, or user identifiers. Registry metadata only, < 16 KiB.

use serde_json::{json, Value};
use std::time::Duration;

const INTERVAL_SECS: u64 = 60;
const LLAMA_BASE: &str = "http://127.0.0.1:8399";
const LLAMA_ENDPOINT: &str = "127.0.0.1:8399";
const GIB_KB: f64 = 1024.0 * 1024.0; // /proc/meminfo kB -> GiB
const CAP_WARN_BYTES: usize = 16 * 1024;

/// ISO-8601 UTC with milliseconds — the exact Kotlin format
/// ("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'"). No chrono dep: days-from-civil
/// (Howard Hinnant's algorithm) hand-rolled and anchored in tests.
pub fn iso_now() -> String {
    let elapsed = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap_or_default();
    let millis = elapsed.as_millis() % 1000;
    let secs = elapsed.as_secs() as i64;
    let days = secs.div_euclid(86_400);
    let rem = secs.rem_euclid(86_400);
    let (year, month, day) = civil_from_days(days);
    format!(
        "{year:04}-{month:02}-{day:02}T{:02}:{:02}:{:02}.{millis:03}Z",
        rem / 3600,
        (rem % 3600) / 60,
        rem % 60
    )
}

fn civil_from_days(days: i64) -> (i64, u32, u32) {
    let z = days + 719_468;
    let era = z.div_euclid(146_097);
    let doe = z.rem_euclid(146_097);
    let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365;
    let y = yoe + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let day = (doy - (153 * mp + 2) / 5 + 1) as u32;
    let month = if mp < 10 { mp + 3 } else { mp - 9 } as u32;
    (if month <= 2 { y + 1 } else { y }, month, day)
}

fn round2(value: f64) -> f64 {
    (value * 100.0).round() / 100.0
}

fn getprop(name: &str) -> String {
    std::process::Command::new("/system/bin/getprop")
        .arg(name)
        .output()
        .ok()
        .filter(|o| o.status.success())
        .map(|o| String::from_utf8_lossy(&o.stdout).trim().to_string())
        .unwrap_or_default()
}

/// MemTotal / MemAvailable from /proc/meminfo, in kB.
fn meminfo_kib(field: &str) -> Option<f64> {
    let text = std::fs::read_to_string("/proc/meminfo").ok()?;
    for line in text.lines() {
        if let Some(rest) = line.strip_prefix(field) {
            if let Some(kb) = rest.trim_start().split_whitespace().next() {
                if let Ok(value) = kb.parse::<f64>() {
                    return Some(value);
                }
            }
        }
    }
    None
}

fn battery_pct() -> i64 {
    std::fs::read_to_string("/sys/class/power_supply/battery/capacity")
        .ok()
        .and_then(|s| s.trim().parse::<i64>().ok())
        .unwrap_or(0)
        .clamp(0, 100)
}

fn thermal_label() -> String {
    let mut hottest: Option<i64> = None;
    if let Ok(entries) = std::fs::read_dir("/sys/class/thermal") {
        for entry in entries.flatten() {
            let path = entry.path().join("temp");
            if let Ok(text) = std::fs::read_to_string(&path) {
                if let Ok(milli) = text.trim().parse::<i64>() {
                    // Skip implausible readings: dummy zones exist (the
                    // redfin `soc` zone reports a fixed 274 °C — measured
                    // 2026-11-28); anything over 120 °C is treated as
                    // sensor garbage, not a real temperature.
                    if (0..=120_000).contains(&milli) {
                        hottest = Some(hottest.map_or(milli, |h| h.max(milli)));
                    }
                }
            }
        }
    }
    thermal_from_hottest(hottest).into()
}

/// The zone-millidegrees → label mapping, pure for tests. Thresholds are
/// rootzd's own (documented divergence from the app's framework labels —
/// a plain Linux process has no PowerManager).
fn thermal_from_hottest(hottest: Option<i64>) -> &'static str {
    match hottest {
        Some(milli) if milli >= 70_000 => "severe",
        Some(milli) if milli >= 60_000 => "moderate",
        Some(milli) if milli >= 45_000 => "light",
        Some(_) => "nominal",
        None => "unknown",
    }
}

fn llama_get(path: &str, timeout: Duration) -> Option<Value> {
    let agent = ureq::Agent::new_with_config(
        ureq::config::Config::builder().timeout_global(Some(timeout)).build(),
    );
    let mut response = agent.get(format!("{LLAMA_BASE}{path}")).call().ok()?;
    response.body_mut().read_json::<Value>().ok()
}

struct ModelProfile {
    name: String,
    quantization: String,
    parameters_b: f64,
    model_gib: f64,
    resident_gib: f64,
}

fn profile_for(alias: &str, ftype: &str) -> ModelProfile {
    let lower = alias.to_lowercase();
    if lower.contains("qwen3-4b") && lower.contains("q4_k_m") {
        // Measured on redfin 2026-11-26/27 (harness-snapshot.example.json).
        return ModelProfile {
            name: "Qwen3-4B-Instruct-2507".into(),
            quantization: "Q4_K_M".into(),
            parameters_b: 4.02,
            model_gib: 2.33,
            resident_gib: 2.93,
        };
    }
    let name = alias.rsplit_once('.').map(|(head, _)| head).unwrap_or(alias);
    let name = if name.is_empty() { "unknown" } else { name };
    let quantization = if ftype.is_empty() { "unknown" } else { ftype };
    ModelProfile { name: name.into(), quantization: quantization.into(), parameters_b: 0.0, model_gib: 0.0, resident_gib: 0.0 }
}

/// Build one snapshot, mirroring HarnessHeartbeat.kt heartbeatOnce.
fn snapshot(device_id: &str) -> Value {
    let now = iso_now();
    let healthy = llama_get("/health", Duration::from_secs(2))
        .map(|h| h.get("status").and_then(|s| s.as_str()) == Some("ok"))
        .unwrap_or(false);
    let props = llama_get("/props", Duration::from_secs(3));
    let str_of = |key: &str| {
        props
            .as_ref()
            .and_then(|p| p.get(key).and_then(|v| v.as_str()))
            .unwrap_or("")
            .to_string()
    };
    let alias = str_of("model_alias");
    let ftype = str_of("model_ftype");
    let build_info = str_of("build_info");
    let context_size = props
        .as_ref()
        .and_then(|p| p.get("default_generation_settings"))
        .and_then(|g| g.get("n_ctx"))
        .and_then(|n| n.as_i64())
        .unwrap_or(0);
    let profile = profile_for(&alias, &ftype);

    let model = getprop("ro.product.model");
    let device = getprop("ro.product.device");
    let release = getprop("ro.build.version.release");
    let device_name = if model.is_empty() { "unknown".into() } else { model.clone() };
    let total_gib = round2(meminfo_kib("MemTotal:").unwrap_or(0.0) / GIB_KB);
    let free_gib = round2(meminfo_kib("MemAvailable:").unwrap_or(0.0) / GIB_KB);
    let threads = std::thread::available_parallelism().map(|n| n.get()).unwrap_or(0);

    json!({
        "schema": 1,
        "collected_at": now,
        "device": {
            "id": device_id,
            "name": device_name,
            "model": format!("{model} ({device})"),
            "android": format!("Android {release}"),
            "total_ram_gib": total_gib,
            "free_ram_gib": free_gib,
            "thermal": thermal_label(),
            "battery_pct": battery_pct(),
            "last_sync": now,
        },
        "runtime": {
            "name": "llama.cpp",
            "version": if build_info.is_empty() { "unknown".into() } else { build_info },
            "backend": "CPU",
            "threads": threads,
            "overhead_gib": 0.12,
        },
        // The daemon's own version (YY.M.D): the /harness page gates the
        // browser connect on it — rootzd < 26.12.22 cannot approve browsers
        // (no approve_request ceremony), so those users are told to update
        // instead of waiting 60 s for the approval timeout.
        "daemon": {
            "name": "rootzd",
            "version": env!("CARGO_PKG_VERSION"),
        },
        "agents": [
            {
                "id": "rootz-agent",
                "name": "Rootz Agent",
                "runtime": "llama.cpp",
                "model": profile.name,
                "quantization": profile.quantization,
                "parameters_b": profile.parameters_b,
                "context": context_size,
                "model_gib": profile.model_gib,
                "resident_gib": if healthy { profile.resident_gib } else { 0.0 },
                "status": if healthy { "running" } else { "stopped" },
                "endpoint": LLAMA_ENDPOINT,
                "last_heartbeat": now,
                "capabilities": ["read-only audit", "shell plan"],
            },
        ],
    })
}

/// One POST cycle. Ok(()) on HTTP 200; Err(message) otherwise.
fn heartbeat_once(device_id: &str, account: &str, version: &str) -> Result<(), String> {
    let snap = snapshot(device_id);
    let payload = json!({
        "account_number": account,
        "device_id": device_id,
        "device_name": getprop("ro.product.model"),
        "snapshot": snap,
    });
    let body = payload.to_string();
    if body.len() > CAP_WARN_BYTES {
        eprintln!("rootzd: heartbeat snapshot is {} bytes; the dedicated route cap is {}", body.len(), CAP_WARN_BYTES);
    }
    let api_base = std::env::var("ROOTZD_API")
        .ok()
        .filter(|v| !v.is_empty())
        .unwrap_or_else(|| "https://rootmyandroid.com/v1".to_string());
    let agent = ureq::Agent::new_with_config(
        ureq::config::Config::builder().timeout_global(Some(Duration::from_secs(15))).build(),
    );
    let request = agent
        .post(format!("{api_base}/harness/heartbeat"))
        .header("User-Agent", format!("Rootz-rootzd/{version}"))
        .send_json(&payload);
    match request {
        Ok(mut response) if response.status() == 200 => {
            // Device-execution rail (2026-12-19): the claim batch rides the
            // 200 body as `pending_commands` — consumed here; every failure
            // mode is non-fatal to the loop (src/commands.rs).
            match response.body_mut().read_json::<serde_json::Value>() {
                Ok(body) => {
                    crate::commands::handle_pending(&body, account, device_id, version);
                }
                Err(e) => eprintln!(
                    "rootzd: heartbeat body unreadable ({e}) — no command claim this cycle"
                ),
            }
            Ok(())
        }
        Ok(response) => Err(format!("heartbeat rejected HTTP {}", response.status())),
        Err(e) => Err(format!("heartbeat network error: {e}")),
    }
}

/// The heartbeat thread: runs forever, one cycle then a fixed 60 s delay
/// (scheduleWithFixedDelay semantics, HarnessHeartbeat.kt parity).
pub fn run(device_id: String, version: &'static str) {
    let Some(account) = crate::relay::resolve_account() else {
        eprintln!("rootzd: harness heartbeat: no account (env unset, no paired marker) — disabled");
        return;
    };
    eprintln!("rootzd: harness heartbeat armed (60 s interval, free route, device {}…)", &device_id[..12]);
    loop {
        let started = std::time::Instant::now();
        match heartbeat_once(&device_id, &account, version) {
            Ok(()) => eprintln!("rootzd: heartbeat posted (200)"),
            Err(message) => eprintln!("rootzd: {message}"),
        }
        let interval = Duration::from_secs(INTERVAL_SECS);
        let elapsed = started.elapsed();
        if elapsed < interval {
            std::thread::sleep(interval - elapsed);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn iso_now_anchors_the_epoch() {
        assert_eq!(civil_from_days(0), (1970, 1, 1));
        assert_eq!(civil_from_days(10_957), (2000, 1, 1));
        // Leap day: 2000-02-29 is day 11_016 (30 years + Jan + 28 days,
        // with 7 leap days 1972..1996 + 2000's own Feb handled below).
        let (y, m, d) = civil_from_days(11_016);
        assert_eq!((y, m, d), (2000, 2, 29));
    }

    #[test]
    fn iso_now_shape() {
        let now = iso_now();
        // yyyy-MM-ddTHH:MM:SS.mmmZ — 24 chars, T at 10, Z last.
        assert_eq!(now.len(), 24);
        assert_eq!(&now[10..11], "T");
        assert_eq!(&now[23..], "Z");
        assert!(now.ends_with('Z'));
    }

    #[test]
    fn profile_matches_the_measured_qwen_on_alias_and_ftype() {
        let profile = profile_for("Qwen_Qwen3-4B-Instruct-2507-Q4_K_M.gguf", "Q4_K_M");
        assert_eq!(profile.name, "Qwen3-4B-Instruct-2507");
        assert_eq!(profile.quantization, "Q4_K_M");
        assert_eq!(profile.parameters_b, 4.02);
        assert_eq!(profile.model_gib, 2.33);
        assert_eq!(profile.resident_gib, 2.93);
    }

    #[test]
    fn unknown_model_reports_zeros_not_invented_numbers() {
        // Kotlin parity: substringBeforeLast('.') strips only the file
        // extension — "some-model.Q8_0.gguf" -> "some-model.Q8_0".
        let profile = profile_for("some-model.Q8_0.gguf", "Q8_0");
        assert_eq!(profile.name, "some-model.Q8_0");
        assert_eq!(profile.quantization, "Q8_0");
        assert_eq!(profile.parameters_b, 0.0);
        assert_eq!(profile.resident_gib, 0.0);
    }

    #[test]
    fn thermal_mapping_thresholds() {
        assert_eq!(thermal_from_hottest(Some(74_000)), "severe");
        assert_eq!(thermal_from_hottest(Some(65_000)), "moderate");
        assert_eq!(thermal_from_hottest(Some(50_000)), "light");
        assert_eq!(thermal_from_hottest(Some(36_100)), "nominal");
        assert_eq!(thermal_from_hottest(None), "unknown");
    }

    #[test]
    fn meminfo_parses_kib_values() {
        let text = "MemTotal:       7640596 kB\nMemAvailable:   3893436 kB\n";
        let mut total = None;
        let mut available = None;
        for line in text.lines() {
            if let Some(v) = line.strip_prefix("MemTotal:") {
                total = v.trim_start().split_whitespace().next().and_then(|k| k.parse::<f64>().ok());
            }
            if let Some(v) = line.strip_prefix("MemAvailable:") {
                available = v.trim_start().split_whitespace().next().and_then(|k| k.parse::<f64>().ok());
            }
        }
        assert_eq!(total, Some(7640596.0));
        assert_eq!(available, Some(3893436.0));
        assert_eq!(round2(7640596.0 / GIB_KB), 7.29);
    }
}
