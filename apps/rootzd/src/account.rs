//! src/account.rs — `rootzd account <16 digits>`: the in-daemon relay
//! account switch (owner order 2026-12-20: a daemon with NO reset path
//! is "UNACCEPTABLE" — handoff docs/HANDOFF-2026-12-20-api-relay-account-switch.md §4).
//!
//! WHAT IT DOES: re-marries the daemon to a different account number.
//! A device pubkey binds to exactly one account (the 2026-11-09
//! permanent-revoke design), so switching = a FRESH identity — exactly
//! the documented 11-28 procedure (archive the old identity files, new
//! keypair, pair once) — but driven in-daemon, holder-locally, no
//! laptop: the main app calls it over su (the Device lanes tile), or
//! the holder runs it from any root shell they hold.
//!
//! ORDERING — pair first, commit second: the pair POST with the fresh
//! pubkey must succeed BEFORE any identity file is touched, so a typo,
//! a plan-less account, or a dead network can never leave the device
//! worse than it started. On pair failure NOTHING local changes.
//!
//! AUTHORITY — the 0600 approvals socket (approvals.rs): the CLI is a
//! thin client; the daemon itself performs the switch. The relay lane
//! can NEVER run it: `rootzd account` is a DESTRUCTIVE guard verb in
//! all three mirrors (a remote operator re-marrying the device to
//! their own account would hand them the root lane), and the socket
//! itself requires root to connect.
//!
//! COMMIT — archive (never delete) the identity files into
//! `<state>/pre-<stamp>/`: device.key, device_id, paired, approvals,
//! audit.log — they all belong to the OLD identity; firewall.json and
//! manual.log are device-level state and stay put. The fresh audit.log
//! opens with the SWITCHED event naming the archive. Then the daemon
//! self-exec's (std's CommandExt — no libc): the new process starts in
//! EXACTLY the service.sh state — fresh identity loaded, marker-driven
//! dial, heartbeat under the new device_id. ROOTZD_ACCOUNT is dropped
//! from the exec env so the new marker always wins (the bootstrap
//! override must not resurrect the old account).

use crate::audit;
use crate::heartbeat::iso_now;
use crate::identity::state_dir;
use crate::proto;
use crate::relay::{RelayConfig, resolve_account};
use ed25519_dalek::SigningKey;
use rand::{rng, RngCore};
use std::fs;
use std::io::{Read, Write};
use std::os::unix::fs::PermissionsExt;
use std::os::unix::net::UnixStream;
use std::os::unix::process::CommandExt;
use std::process::Command;
use std::time::Duration;

/// The account argument must be exactly 16 ASCII digits (the account
/// wire format; the marker stores the same shape).
fn valid_account(s: &str) -> bool {
    s.len() == 16 && s.bytes().all(|b| b.is_ascii_digit())
}

/// Archive dir name: `pre-<compact-iso-stamp>` — sortable, no colons
/// (the 11-28 manual convention was rootzd.pre-<date>; the op keeps the
/// archive INSIDE the state dir, one per switch, never deleted).
fn archive_name() -> String {
    let stamp: String = iso_now().chars().filter(|c| c.is_ascii_alphanumeric()).collect();
    format!("pre-{stamp}")
}

/// Same-account guard: switching to the number we already dial as is a
/// no-op that must NOT mint a fresh identity.
fn is_same_account(current: Option<&str>, requested: &str) -> bool {
    current == Some(requested)
}

/// The eviction notice off the pair response — app parity
/// (RelayDaemon.kt): `evicted_device_name`, falling back to
/// `evicted_device_id` when the name is null (JSONObject.optString
/// turns a JSON null into the string "null"; the same guard applies).
fn eviction_notice(body: &serde_json::Value) -> Option<String> {
    let name = body
        .get("evicted_device_name")
        .and_then(|v| v.as_str())
        .filter(|s| !s.is_empty() && *s != "null");
    let id = body
        .get("evicted_device_id")
        .and_then(|v| v.as_str())
        .filter(|s| !s.is_empty() && *s != "null");
    let label = match (name, id) {
        (Some(n), _) => n.to_string(),
        (None, Some(i)) => format!("device {}…", &i[..i.len().min(12)]),
        (None, None) => return None,
    };
    Some(format!("5-device limit — dropped {label}"))
}

/// Daemon side — runs on the approvals-socket handler thread (root).
/// Ok(reply) = the switch IS COMMITTED (caller relays the reply, then
/// calls [restart]); Err(reply) = nothing changed on the device.
pub(crate) fn switch(requested: &str) -> Result<String, String> {
    if !valid_account(requested) {
        return Err("the account number must be exactly 16 digits".into());
    }
    let current = resolve_account();
    if is_same_account(current.as_deref(), requested) {
        return Err("already paired to this account — nothing to switch".into());
    }
    audit::event(&format!("account switch ATTEMPT to {requested}"));

    // 1. Mint the fresh identity IN MEMORY — nothing on disk yet.
    let mut seed = [0u8; 32];
    rng().fill_bytes(&mut seed);
    let signing = SigningKey::from_bytes(&seed);
    let pubkey = signing.verifying_key().to_bytes();
    let new_id = crate::e2e::device_id_from_pubkey(&pubkey);

    // 2. Pair first (the op's core safety rule): the server must accept
    //    the NEW pubkey under the NEW account before any local file
    //    moves. Same transport shape as relay.rs's post_json, but the
    //    status code is kept — the 402 plan-gate needs its own honest
    //    copy (handoff A2).
    let cfg = RelayConfig::from_env();
    let url = format!("{}/relay/devices", cfg.api_base());
    let body = serde_json::json!({
        "account_number": requested,
        "device_pubkey": proto::b64e(&pubkey),
    });
    let agent = ureq::Agent::new_with_config(
        ureq::config::Config::builder().timeout_global(Some(Duration::from_secs(15))).build(),
    );
    let notice = match agent.post(&url).send_json(&body) {
        Ok(mut resp) => {
            let parsed = resp
                .body_mut()
                .read_json::<serde_json::Value>()
                .unwrap_or(serde_json::Value::Null);
            eviction_notice(&parsed)
        }
        Err(ureq::Error::StatusCode(code)) => {
            let why = match code {
                402 => "that account has no plan time — the relay lane is plan-gated (add plan time to it, then switch again)",
                409 => "the server refused the fresh key (409) — unexpected for a new identity; report to support",
                _ => "pair POST failed",
            };
            audit::event(&format!("account switch ABORTED to {requested}: HTTP {code}"));
            return Err(format!("{why} (HTTP {code}) — nothing changed on the device"));
        }
        Err(e) => {
            audit::event(&format!("account switch ABORTED to {requested}: network"));
            return Err(format!("pair POST unreachable ({e}) — nothing changed on the device; try again"));
        }
    };

    // 3. Commit: archive the old identity files, then install the new
    //    key + marker. fs::rename preserves each file's 0600 mode.
    let dir = state_dir();
    let archive = dir.join(archive_name());
    if let Err(e) = fs::create_dir_all(&archive) {
        return Err(format!("cannot create the identity archive ({e}) — nothing changed on the device"));
    }
    let old_id = fs::read_to_string(dir.join("device_id"))
        .map(|s| s.trim().to_string())
        .unwrap_or_else(|_| "unknown".into());
    for file in ["device.key", "device_id", "paired", "approvals", "audit.log"] {
        let from = dir.join(file);
        if from.exists() {
            if let Err(e) = fs::rename(&from, archive.join(file)) {
                return Err(format!(
                    "archiving {file} failed ({e}) — ABORTED before any identity change; report to support"
                ));
            }
        }
    }
    if let Err(e) = fs::write(dir.join("device.key"), seed) {
        return Err(format!("writing the new identity failed ({e}) — the archive holds the old one; report to support"));
    }
    let _ = fs::set_permissions(dir.join("device.key"), fs::Permissions::from_mode(0o600));
    if let Err(e) = fs::write(dir.join("paired"), format!("{requested}\n")) {
        return Err(format!("writing the paired marker failed ({e}) — the archive holds the old one; report to support"));
    }
    let _ = fs::set_permissions(dir.join("paired"), fs::Permissions::from_mode(0o600));
    // device_id is rewritten by identity::load_or_generate at restart.

    // 4. The fresh audit log opens with the switch record (the old log
    //    rides the archive).
    let archive_label = archive.file_name().map(|s| s.to_string_lossy().to_string()).unwrap_or_default();
    audit::event(&format!(
        "account SWITCHED old_device={old_id} new_device={new_id} archive={archive_label}{}",
        notice.as_ref().map(|n| format!(" ({n})")).unwrap_or_default()
    ));

    Ok(format!(
        "switched to ••••• ••••• ••••• {} — device {old_id} → {new_id}, old identity archived to {archive_label}; daemon restarting{}",
        &requested[12..],
        notice.as_ref().map(|n| format!("; {n}")).unwrap_or_default()
    ))
}

/// Self-exec: replace this process with a fresh start of the same
/// binary — the committed switch takes effect exactly like a service.sh
/// boot: fresh identity loaded, marker-driven dial, no stale threads
/// holding the old identity. The approvals socket is rebound by the
/// new process (run_listener removes the stale file first).
/// ROOTZD_ACCOUNT is dropped from the exec env so the new paired
/// marker always wins. std's CommandExt::exec — no libc dependency.
/// Only returns on exec failure: the switch IS committed at that point,
/// so the honest exit is 0 with the failure on stderr (the lane starts
/// at the next daemon start).
pub(crate) fn restart() -> ! {
    let exe = std::env::current_exe()
        .unwrap_or_else(|_| "/data/adb/modules/rootzd/rootzd".into());
    eprintln!("rootzd: account switch committed — self-restarting");
    let err = Command::new(exe).env_remove("ROOTZD_ACCOUNT").exec();
    eprintln!("rootzd: self-restart failed ({err}) — the switch IS committed; the new lane starts at the next daemon start");
    std::process::exit(0);
}

/// CLI client — `rootzd account <16 digits>`: a thin socket client
/// (approvals.rs owns the transport); the DAEMON performs the switch.
pub fn cli(args: &[String]) -> i32 {
    let Some(account) = args.first() else {
        eprintln!("usage: rootzd account <16-digit account number>");
        return 2;
    };
    if !valid_account(account) {
        eprintln!("rootzd: the account number must be exactly 16 digits");
        return 2;
    }
    let path = state_dir().join(crate::approvals::SOCK_FILE);
    let mut stream = match UnixStream::connect(&path) {
        Ok(s) => s,
        Err(_) => {
            eprintln!("rootzd: daemon not reachable (is rootzd running?)");
            return 1;
        }
    };
    if let Err(e) = stream.write_all(format!("ACCOUNT {account}\n").as_bytes()) {
        eprintln!("rootzd: send failed: {e}");
        return 1;
    }
    // The daemon half-closes after one reply block — read to EOF.
    let mut buf = String::new();
    if let Err(e) = stream.read_to_string(&mut buf) {
        eprintln!("rootzd: read failed: {e}");
        return 1;
    }
    print!("{buf}");
    let _ = std::io::stdout().flush();
    if buf.starts_with("OK") { 0 } else { 1 }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn valid_account_is_16_ascii_digits() {
        assert!(valid_account("1234567890123456"));
        assert!(!valid_account("123456789012345")); // 15
        assert!(!valid_account("12345678901234567")); // 17
        assert!(!valid_account("1234 5678 9012 3456")); // spaces
        assert!(!valid_account("12345678901234a6")); // letter
        assert!(!valid_account(""));
    }

    #[test]
    fn archive_name_is_prefixed_and_compact() {
        let name = archive_name();
        assert!(name.starts_with("pre-"), "archive dir must keep the pre- convention: {name}");
        assert!(name.chars().all(|c| c.is_ascii_alphanumeric() || c == '-'));
        assert!(name.len() > "pre-20261220010241Z".len() - 1);
    }

    #[test]
    fn same_account_is_a_noop_guard() {
        assert!(is_same_account(Some("1234567890123456"), "1234567890123456"));
        assert!(!is_same_account(Some("1234567890123456"), "6543210987654321"));
        assert!(!is_same_account(None, "1234567890123456"));
    }

    #[test]
    fn eviction_notice_prefers_name_then_id_and_filters_json_null() {
        let with_name = serde_json::json!({ "evicted_device_name": "Pixel 3" });
        assert_eq!(eviction_notice(&with_name).unwrap(), "5-device limit — dropped Pixel 3");
        let id_only = serde_json::json!({ "evicted_device_id": "aa95e62b5fcf916a42d225db58e0d76259428edab110094f0b75dd29d610f4ce" });
        assert_eq!(eviction_notice(&id_only).unwrap(), "5-device limit — dropped device aa95e62b5fcf…");
        // JSONObject.optString turns a JSON null into the string "null" — the
        // same guard as the app (RelayDaemon.kt).
        let null_name = serde_json::json!({ "evicted_device_name": "null", "evicted_device_id": "null" });
        assert!(eviction_notice(&null_name).is_none());
        assert!(eviction_notice(&serde_json::Value::Null).is_none());
    }
}
