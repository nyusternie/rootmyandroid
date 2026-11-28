//! src/audit.rs — the operator-side audit log (owner order 2026-11-28):
//! one line per guard decision, raw-mode transition, and session open,
//! appended to `$STATE_DIR/audit.log` (0600 — it records command text).
//! Rollover at 5 MiB keeps disk use bounded: the current file becomes
//! `audit.log.1` (the previous .1 is replaced) and a fresh file starts.
//!
//! Audit failures NEVER kill sessions — every write is best-effort
//! (same posture as the rest of the daemon's non-critical I/O).

use std::io::Write;
use std::os::unix::fs::PermissionsExt;

const ROLLOVER_BYTES: u64 = 5 * 1024 * 1024;

/// Append one timestamped event line.
pub fn event(text: &str) {
    let dir = crate::identity::state_dir();
    let path = dir.join("audit.log");
    let _ = std::fs::create_dir_all(&dir);
    if let Ok(meta) = std::fs::metadata(&path) {
        if meta.len() > ROLLOVER_BYTES {
            let _ = std::fs::rename(&path, dir.join("audit.log.1"));
        }
    }
    let line = format!("{} {}\n", crate::heartbeat::iso_now(), text);
    if let Ok(mut file) = std::fs::OpenOptions::new().create(true).append(true).open(&path) {
        let _ = file.write_all(line.as_bytes());
    }
    let _ = std::fs::set_permissions(&path, std::fs::Permissions::from_mode(0o600));
}
