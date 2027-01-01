//! src/clients.rs — secure-sync CLIENT approval ceremony (owner orders
//! 2026-12-22: "most important to me is that BOTH Rootz AND Guardian
//! Angel PROMPT the user ON-DEVICE to APPROVE A NEW client/sync — this
//! will GUARANTEE USER TRUST").
//!
//! The relay node (rootmyandroid-relay f8ff769) now verifies every client
//! by Ed25519 key BEFORE bridging, then holds the bridge PENDING and asks
//! THIS daemon with a relay-generated control frame:
//!
//!     {"type":"approve_request","client_id":<64-hex>,
//!      "client_name":<string|null>,"client_type":<string|null>,
//!      "fingerprint":<16-hex>}
//!
//! The decision is the DEVICE HOLDER's, made locally — approvals live ON
//! THE DEVICE, never in server state (server breach cannot silently
//! attach a client; wiping the phone resets trust). The daemon answers:
//!
//!     {"type":"approve_result","client_id":<id>,"approved":true|false}
//!
//! over the tunnel socket (the node routes it to the ONE pending client
//! socket; deny arms a 60 s re-ask cooldown on the node, unanswered
//! ceremonies fail closed at 60 s with 4408 — the node's deadline is
//! the authority; this module mirrors it for honest notices + a
//! deterministic late reply).
//!
//! Decision surface (the approvals-socket pattern — a unix socket at
//! `$STATE_DIR/approvals.sock`, mode 0600, so connecting requires root;
//! same socket as gated-command approvals, one holder surface):
//!
//!     rootzd clients list
//!     rootzd clients approve <id>
//!     rootzd clients deny <id>
//!     rootzd clients forget      (mass revoke — every client re-asks)
//!
//! KNOWN clients (persisted in `$STATE_DIR/clients`, 0600, TSV) reconnect
//! SILENTLY — the ceremony fires exactly when trust is extended, never
//! on routine reconnects. "forget" clears the store so every client must
//! be re-approved (the one-tap kill of the handoff's wording).

use crate::identity::state_dir;
use serde_json::Value;
use std::collections::HashMap;
use std::io::{Read, Write};
use std::os::unix::fs::PermissionsExt;
use std::os::unix::process::CommandExt;
use std::process::{Command, Stdio};
use std::sync::mpsc::SyncSender;
use std::sync::{Mutex, OnceLock};
use std::time::{Duration, Instant};

/// The node's fail-close deadline (tunnel.js KEY_APPROVAL_TIMEOUT_MS) —
/// the daemon-side pending entry mirrors it so notices stay honest and
/// the sweeper can answer deterministically if the node's close races.
pub const CLIENT_TTL: Duration = Duration::from_secs(60);

/// One fixed notice tag, SEPARATE from the gated-command card
/// (approvals.rs owns "rootzd") so both queues can be visible at once.
const NOTICE_TAG: &str = "rootzd-clients";
const CLIENTS_FILE: &str = "clients";
/// The per-device prompt policy (owner ruling 2026-12-22: a per-device
/// "prompt on every connect" toggle, default OFF — known clients
/// reconnect silently unless the holder arms the strict mode).
const MODE_FILE: &str = "clients-mode";

struct PendingClient {
    client_id: String,
    client_name: String,
    client_type: String,
    created: Instant,
}

struct KnownClient {
    client_id: String,
    client_name: String,
    client_type: String,
    approved_at: u64,
}

fn pending_clients() -> &'static Mutex<HashMap<String, PendingClient>> {
    static P: OnceLock<Mutex<HashMap<String, PendingClient>>> = OnceLock::new();
    P.get_or_init(|| Mutex::new(HashMap::new()))
}

fn known_clients() -> &'static Mutex<Vec<KnownClient>> {
    static K: OnceLock<Mutex<Vec<KnownClient>>> = OnceLock::new();
    K.get_or_init(|| Mutex::new(Vec::new()))
}

/// The tunnel socket sender for approve_result replies. Re-armed by the
/// relay loop at every dial (a re-dialed tunnel has a fresh socket; the
/// old sender's socket is gone).
/// A Mutex<Option<..>> rather than OnceLock::set: re-arming on every
/// tunnel dial must OVERWRITE the previous channel (a re-dialed tunnel
/// has a fresh socket; the old sender's socket is gone).
fn result_channel() -> &'static Mutex<Option<SyncSender<String>>> {
    static C: OnceLock<Mutex<Option<SyncSender<String>>>> = OnceLock::new();
    C.get_or_init(|| Mutex::new(None))
}

/// The strict-mode flag: false = only NEW clients prompt (the default),
/// true = EVERY connect prompts — even known clients re-ask the holder
/// (owner ruling 2026-12-22). Persisted in $STATE_DIR/clients-mode 0600.
fn prompt_every() -> &'static Mutex<bool> {
    static M: OnceLock<Mutex<bool>> = OnceLock::new();
    M.get_or_init(|| Mutex::new(false))
}

fn mode_label(every: bool) -> &'static str {
    if every { "every connect" } else { "new clients" }
}

/// Relay-loop hook: arm the reply channel for THIS tunnel dial.
pub fn arm_result_channel(tx: SyncSender<String>) {
    *result_channel().lock().unwrap() = Some(tx);
}

fn send_result(client_id: &str, approved: bool) {
    let guard = result_channel().lock().unwrap();
    if let Some(tx) = guard.as_ref() {
        let frame = format!(
            "{{\"type\":\"approve_result\",\"client_id\":\"{client_id}\",\"approved\":{approved}}}"
        );
        let _ = tx.try_send(frame);
    }
}

/// Boot hook: load the approved-client store (approvals live ON THE
/// DEVICE — this file IS the trust anchor for reconnects).
pub fn load() {
    let path = state_dir().join(CLIENTS_FILE);
    let mut count = 0usize;
    if let Ok(text) = std::fs::read_to_string(&path) {
        let mut k = known_clients().lock().unwrap();
        for line in text.lines() {
            let mut parts = line.split('\t');
            let (Some(id), Some(name), Some(kind), ts) =
                (parts.next(), parts.next(), parts.next(), parts.next())
            else {
                continue;
            };
            if id.len() != 64 || !id.bytes().all(|b| b.is_ascii_hexdigit()) {
                continue;
            }
            let approved_at = ts.and_then(|t| t.parse::<u64>().ok()).unwrap_or(0);
            k.push(KnownClient {
                client_id: id.to_string(),
                client_name: name.to_string(),
                client_type: kind.to_string(),
                approved_at,
            });
            count += 1;
        }
    }
    if count > 0 {
        eprintln!("rootzd: {count} approved client(s) loaded");
    }
    // The prompt policy rides the same boot hook (approvals.rs loads its
    // grants the same way — one file, one flag).
    if let Ok(text) = std::fs::read_to_string(state_dir().join(MODE_FILE)) {
        if text.trim() == "every" {
            *prompt_every().lock().unwrap() = true;
        }
    }
}

fn persist_known() {
    let dir = state_dir();
    let _ = std::fs::create_dir_all(&dir);
    let path = dir.join(CLIENTS_FILE);
    let k = known_clients().lock().unwrap();
    let body: String = k
        .iter()
        .map(|c| format!("{}\t{}\t{}\t{}\n", c.client_id, c.client_name, c.client_type, c.approved_at))
        .collect();
    if let Ok(mut file) = std::fs::OpenOptions::new().create(true).write(true).truncate(true).open(&path) {
        let _ = file.write_all(body.as_bytes());
    }
    let _ = std::fs::set_permissions(&path, std::fs::Permissions::from_mode(0o600));
}

fn persist_mode() {
    let dir = state_dir();
    let _ = std::fs::create_dir_all(&dir);
    let path = dir.join(MODE_FILE);
    let every = *prompt_every().lock().unwrap();
    let body = if every { "every\n" } else { "new\n" };
    if let Ok(mut file) = std::fs::OpenOptions::new().create(true).write(true).truncate(true).open(&path) {
        let _ = file.write_all(body.as_bytes());
    }
    let _ = std::fs::set_permissions(&path, std::fs::Permissions::from_mode(0o600));
}

/// Boot time for the persisted approved_at column.
fn now_unix() -> u64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0)
}

/// The app's broadcast action for the tappable approval notification
/// (2027-01-01, owner report: "i heard the notif bells ringing, but i
/// didn't know what i was supposed to do ... clicking on the NOTIF, but
/// NOTHING is happening"). The shell `cmd notification post` CANNOT
/// attach a content intent (getIntentSender denied for uid 2000 —
/// measured 2027-01-01), and a root post is dropped by the notification
/// service — so the Root My Android app posts the notification (it can
/// set a content intent → MainActivity → Sync Clients). rootzd runs as
/// root and broadcasts to the app's receiver.
const APP_BROADCAST_ACTION: &str = "com.rootmyandroid.action.ROOTZD_CLIENT_PENDING";
/// The receiver component (explicit — implicit action broadcasts are
/// blocked for manifest receivers on Android 8+).
const APP_RECEIVER: &str = "com.rootmyandroid/.RootzdNoticeReceiver";

/// True when the Root My Android app is installed (the tappable
/// notification surface). Cached once — an install mid-ceremony is rare
/// and the shell fallback still rings.
fn app_installed() -> bool {
    static INSTALLED: OnceLock<bool> = OnceLock::new();
    *INSTALLED.get_or_init(|| {
        Command::new("/system/bin/pm")
            .args(["path", "com.rootmyandroid"])
            .stdin(Stdio::null())
            .output()
            .map(|o| o.status.success() && String::from_utf8_lossy(&o.stdout).contains("package:"))
            .unwrap_or(false)
    })
}

/// Broadcast the pending-client queue to the app (the tappable
/// notification). An empty queue sends the clear broadcast (the receiver
/// cancels the posted notifications). EXPLICIT component (`-n`): an
/// implicit action-only broadcast is blocked for manifest receivers on
/// Android 8+ (measured 2027-01-01 on the Pixel 5 — the action-only
/// broadcast enqueued but never reached the receiver; the explicit
/// component delivered).
fn notify_app() {
    let entries: Vec<(String, String, String, u64)> = {
        let p = pending_clients().lock().unwrap();
        p.iter()
            .map(|(id, req)| {
                let short: String = id.chars().take(8).collect();
                let left = CLIENT_TTL.saturating_sub(req.created.elapsed()).as_secs();
                (short, req.client_name.clone(), req.client_type.clone(), left)
            })
            .collect()
    };
    if entries.is_empty() {
        let _ = Command::new("/system/bin/am")
            .args([
                "broadcast",
                "-n",
                APP_RECEIVER,
                "-a",
                APP_BROADCAST_ACTION,
                "--ez",
                "clear",
                "true",
            ])
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .spawn();
        return;
    }
    for (short, name, kind, left) in entries {
        let _ = Command::new("/system/bin/am")
            .args([
                "broadcast",
                "-n",
                APP_RECEIVER,
                "-a",
                APP_BROADCAST_ACTION,
                "--es",
                "id",
                &short,
                "--es",
                "name",
                &name,
                "--es",
                "type",
                &kind,
                "--es",
                "left",
                &left.to_string(),
            ])
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .spawn();
    }
}

/// One self-updating system notice listing the pending client queue (the
/// approvals.rs card pattern — `cmd notification` has no cancel; the
/// same-tag re-post replaces, so the countdown stays fresh).
///
/// 2027-01-01: when the Root My Android app is installed, the app posts
/// the TAPPABLE notification (a content intent → MainActivity → Sync
/// Clients — the shell notice cannot carry one); the shell notice stays
/// as the fallback (app missing) with a title + plain-language copy.
fn post_notice() {
    if app_installed() {
        notify_app();
        return;
    }
    // Idle = a BASIC notice (owner order 2026-12-31): no verbiage when
    // there is no activity — the same-tag re-post still clears the queue
    // text after a decision.
    let mut text = String::from("Rootz Daemon is idle...");
    {
        let p = pending_clients().lock().unwrap();
        if !p.is_empty() {
            text = format!(
                "{} client(s) want to sync. Open Root My Android → Device → Sync Clients to approve or deny (60 s). Or run:",
                p.len()
            );
            for (id, req) in p.iter() {
                let left = CLIENT_TTL.saturating_sub(req.created.elapsed()).as_secs();
                let short: String = id.chars().take(8).collect();
                text.push_str(&format!(
                    "\n• {short} — {} ({}), {left}s left — rootzd clients approve {short} | rootzd clients deny {short}",
                    req.client_name, req.client_type
                ));
            }
        }
    }
    // uid 2000 (shell): `cmd notification post` run as root (uid 0) is
    // DROPPED by the notification service — measured 2026-12-31 on the
    // Pixel 5 (shell post -> dumpsys count 1; root post -> count 0), so
    // the device holder saw no prompt. Spawn the notice as the shell
    // user the way adb shell does.
    let _ = Command::new("cmd")
        .args(["notification", "post", "-t", "Rootz: new sync client", NOTICE_TAG, &text])
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .uid(2000)
        .gid(2000)
        .spawn();
}

/// The relay's approve_request control frame arrived. Known client →
/// approve immediately (silent reconnect — trust was already extended);
/// unknown client → hold PENDING, notify the device holder, and wait.
/// The node fail-closes the client socket at 60 s if nobody decides.
pub fn handle_approve_request(text: &str) {
    let frame: Value = match serde_json::from_str(text) {
        Ok(v) => v,
        Err(_) => return,
    };
    if frame.get("type").and_then(Value::as_str) != Some("approve_request") {
        return;
    }
    let client_id = match frame.get("client_id").and_then(Value::as_str) {
        Some(id) if id.len() == 64 && id.bytes().all(|b| b.is_ascii_hexdigit()) => id.to_string(),
        _ => return,
    };
    let client_name = frame
        .get("client_name")
        .and_then(Value::as_str)
        .unwrap_or("unknown client")
        .to_string();
    let client_type = frame
        .get("client_type")
        .and_then(Value::as_str)
        .unwrap_or("unknown")
        .to_string();

    // Known client: reconnect silently — no prompt, immediate approval
    // — UNLESS the holder armed the strict policy (owner ruling
    // 2026-12-22): every connect re-asks, even known clients.
    let every = *prompt_every().lock().unwrap();
    if !every {
        let k = known_clients().lock().unwrap();
        if k.iter().any(|c| c.client_id == client_id) {
            crate::audit::event(&format!(
                "client APPROVED id={} name={} (known client reconnect)",
                &client_id[..16.min(client_id.len())],
                client_name
            ));
            send_result(&client_id, true);
            return;
        }
    }

    // New client: the trust centerpiece. Hold pending + ask the holder.
    {
        let mut p = pending_clients().lock().unwrap();
        p.insert(
            client_id.clone(),
            PendingClient { client_id: client_id.clone(), client_name: client_name.clone(), client_type: client_type.clone(), created: Instant::now() },
        );
    }
    crate::audit::event(&format!(
        "client PENDING id={} name={} type={}",
        &client_id[..16.min(client_id.len())],
        client_name,
        client_type
    ));
    post_notice();
}

/// Device-holder decision: approve → persist the client as KNOWN (it
/// reconnects silently from now on) + answer the node.
pub fn approve(id_or_prefix: &str) -> Result<String, String> {
    let full = match find_pending(id_or_prefix)? {
        Some(id) => id,
        None => return Err("unknown client id".to_string()),
    };
    let (name, kind) = {
        let mut p = pending_clients().lock().unwrap();
        let req = p.remove(&full).expect("find_pending held the lock");
        (req.client_name, req.client_type)
    };
    // Strict mode re-approves KNOWN clients (every connect prompts) — a
    // duplicate known row would grow the store per connect, so the push
    // only happens for genuinely new trust.
    let already_known = {
        let k = known_clients().lock().unwrap();
        k.iter().any(|c| c.client_id == full)
    };
    if !already_known {
        let mut k = known_clients().lock().unwrap();
        k.push(KnownClient {
            client_id: full.clone(),
            client_name: name.clone(),
            client_type: kind.clone(),
            approved_at: now_unix(),
        });
    }
    persist_known();
    let why = if already_known { "strict-mode re-approval" } else { "new client — now known" };
    crate::audit::event(&format!(
        "client APPROVED id={} name={} ({why})",
        &full[..16.min(full.len())],
        name
    ));
    send_result(&full, true);
    post_notice();
    Ok(format!("approved client {} ({name}, {kind})", &full[..16.min(full.len())]))
}

/// Device-holder decision: deny → answer the node (the client socket
/// closes 4403 + the node arms its 60 s re-ask cooldown).
pub fn deny(id_or_prefix: &str) -> Result<String, String> {
    let full = match find_pending(id_or_prefix)? {
        Some(id) => id,
        None => return Err("unknown client id".to_string()),
    };
    {
        let mut p = pending_clients().lock().unwrap();
        p.remove(&full);
    }
    crate::audit::event(&format!("client DENIED id={}", &full[..16.min(full.len())]));
    send_result(&full, false);
    post_notice();
    Ok(format!("denied client {}", &full[..16.min(full.len())]))
}

/// Mass revoke: every known client is forgotten, every pending is
/// denied — the next connect of ANY client re-asks (one tap, the
/// handoff's "forget clients").
pub fn forget() -> String {
    let denied: Vec<String> = {
        let mut p = pending_clients().lock().unwrap();
        p.drain().map(|(_, req)| req.client_id).collect()
    };
    for id in &denied {
        send_result(id, false);
    }
    let count = {
        let mut k = known_clients().lock().unwrap();
        k.len()
    };
    known_clients().lock().unwrap().clear();
    persist_known();
    crate::audit::event(&format!(
        "client FORGOT {} known, {} pending denied",
        count,
        denied.len()
    ));
    post_notice();
    format!("forgot {count} client(s); {denied} pending denied", denied = denied.len())
}

/// Resolve a pending id by unique prefix (the notice shows 8-char
/// prefixes; the CLI accepts any unambiguous prefix). Ok(None) = no
/// pending matches.
fn find_pending(id_or_prefix: &str) -> Result<Option<String>, String> {
    let p = pending_clients().lock().unwrap();
    let needle = id_or_prefix.to_ascii_lowercase();
    let exact = p.keys().find(|id| id.eq_ignore_ascii_case(&needle)).cloned();
    if exact.is_some() {
        return Ok(exact);
    }
    let matches: Vec<&String> = p
        .keys()
        .filter(|id| id.to_ascii_lowercase().starts_with(&needle))
        .collect();
    match matches.len() {
        0 => Ok(None),
        1 => Ok(Some(matches[0].clone())),
        _ => Err("ambiguous client id prefix".to_string()),
    }
}

/// The pending queue as display rows (id-prefix, name, type, seconds
/// left) — for `rootzd clients list` + the socket protocol.
pub fn pending_summary() -> String {
    let p = pending_clients().lock().unwrap();
    let k = known_clients().lock().unwrap();
    let every = *prompt_every().lock().unwrap();
    let mut out = format!("OK {} known, prompt {}", k.len(), mode_label(every));
    for c in k.iter() {
        let short: String = c.client_id.chars().take(8).collect();
        out.push_str(&format!(
            "\nknown {short} — {} ({}) since {}",
            c.client_name, c.client_type, c.approved_at
        ));
    }
    if p.is_empty() {
        out.push_str("\nno clients waiting for approval");
    } else {
        out.push_str(&format!("\n{} client(s) waiting:", p.len()));
        for (id, req) in p.iter() {
            let left = CLIENT_TTL.saturating_sub(req.created.elapsed()).as_secs();
            let short: String = id.chars().take(8).collect();
            out.push_str(&format!("\npending {short} — {} ({}) {left}s left", req.client_name, req.client_type));
        }
    }
    out
}

/// TTL expiry — the node's own 60 s fail-close governs the client socket;
/// the daemon-side expiry clears the queue entry and answers late-best-
/// effort (harmless: the node dropped its pending entry at close).
fn expire_due() {
    let due: Vec<String> = {
        let p = pending_clients().lock().unwrap();
        p.iter()
            .filter(|(_, req)| req.created.elapsed() > CLIENT_TTL)
            .map(|(id, _)| id.clone())
            .collect()
    };
    for id in due {
        pending_clients().lock().unwrap().remove(&id);
        crate::audit::event(&format!(
            "client EXPIRED id={} (no decision within {} s)",
            &id[..16.min(id.len())],
            CLIENT_TTL.as_secs()
        ));
        send_result(&id, false);
    }
    if !pending_clients().lock().unwrap().is_empty() {
        post_notice();
    }
}

/// Called from the approvals sweeper thread (5 s cadence).
pub fn sweep() {
    expire_due();
}

/// The strict-policy toggle (owner ruling 2026-12-22). Query or set;
/// setting persists + audits. `Some("new"|"every")` sets, None queries.
pub fn prompt_mode(set: Option<bool>) -> String {
    match set {
        None => {
            let every = *prompt_every().lock().unwrap();
            format!("OK prompt mode: {}", mode_label(every))
        }
        Some(every) => {
            *prompt_every().lock().unwrap() = every;
            persist_mode();
            crate::audit::event(&format!(
                "client PROMPT MODE {}",
                mode_label(every)
            ));
            format!("OK prompt mode set: {}", mode_label(every))
        }
    }
}

/// Approvals-socket protocol arms (approvals.rs handle_conn delegates):
/// CLIENTS | CLIENTS APPROVE <id> | CLIENTS DENY <id> | CLIENTS FORGET
/// | CLIENTS MODE [new|every].
pub fn socket_command(parts: &[&str]) -> Option<String> {
    match parts {
        ["CLIENTS"] => Some(pending_summary()),
        ["CLIENTS", "APPROVE", id] => Some(approve(id).unwrap_or_else(|e| format!("ERR {e}"))),
        ["CLIENTS", "DENY", id] => Some(deny(id).unwrap_or_else(|e| format!("ERR {e}"))),
        ["CLIENTS", "FORGET"] => Some(format!("OK {}", forget())),
        ["CLIENTS", "MODE"] => Some(prompt_mode(None)),
        ["CLIENTS", "MODE", val] => {
            let set = match *val {
                "every" => Some(true),
                "new" => Some(false),
                _ => None,
            };
            match set {
                Some(v) => Some(prompt_mode(Some(v))),
                None => Some("ERR mode must be new or every".to_string()),
            }
        }
        _ => None,
    }
}

/// CLI client — `rootzd clients list|approve <id>|deny <id>|forget|mode
/// [new|every]`. Rides the approvals socket (the 0600 socket file is
/// the authority gate; one command per connection, the daemon
/// half-closes).
pub fn cli(args: &[String]) -> i32 {
    let line = match args {
        [sub] if sub == "list" => "CLIENTS".to_string(),
        [sub, id] if sub == "approve" => format!("CLIENTS APPROVE {id}"),
        [sub, id] if sub == "deny" => format!("CLIENTS DENY {id}"),
        [sub] if sub == "forget" => "CLIENTS FORGET".to_string(),
        [sub] if sub == "mode" => "CLIENTS MODE".to_string(),
        [sub, val] if sub == "mode" && (val == "new" || val == "every") => {
            format!("CLIENTS MODE {val}")
        }
        _ => {
            eprintln!("usage: rootzd clients list | rootzd clients approve <id> | rootzd clients deny <id> | rootzd clients forget | rootzd clients mode [new|every]");
            return 2;
        }
    };
    let path = state_dir().join(crate::approvals::SOCK_FILE);
    let mut stream = match std::os::unix::net::UnixStream::connect(&path) {
        Ok(s) => s,
        Err(_) => {
            eprintln!("rootzd: daemon not reachable (is rootzd running?)");
            return 1;
        }
    };
    if let Err(e) = stream.write_all(format!("{line}\n").as_bytes()) {
        eprintln!("rootzd: send failed: {e}");
        return 1;
    }
    let mut buf = String::new();
    if let Err(e) = stream.read_to_string(&mut buf) {
        eprintln!("rootzd: read failed: {e}");
        return 1;
    }
    print!("{buf}");
    0
}

#[cfg(test)]
mod tests {
    use super::*;

    // The ceremonies never touch disk in unit tests: state_dir() points at
    // /data/local/tmp/rootzd on-device; here persist_known() simply fails
    // silently (its writes are all `let _ =`), which keeps the in-memory
    // stores testable.
    //
    // ONE test fn, sequential phases: the module's stores are process
    // globals and cargo runs #[test] fns on parallel threads — one fn is
    // the race-free way to exercise the whole ceremony lifecycle.

    fn fake_frame(id: &str, name: &str, kind: &str) -> String {
        format!(
            "{{\"type\":\"approve_request\",\"client_id\":\"{id}\",\"client_name\":\"{name}\",\"client_type\":\"{kind}\",\"fingerprint\":\"{}\"}}",
            &id[..16]
        )
    }

    fn arm_test_channel() -> std::sync::mpsc::Receiver<String> {
        let (tx, rx) = std::sync::mpsc::sync_channel(16);
        arm_result_channel(tx);
        rx
    }

    #[test]
    fn the_client_ceremony_lifecycle() {
        // -- phase 1: malformed frames are ignored, fail closed, no reply.
        let rx = arm_test_channel();
        handle_approve_request("not json");
        handle_approve_request("{\"type\":\"approve_request\",\"client_id\":\"short\"}");
        handle_approve_request(&format!(
            "{{\"type\":\"other\",\"client_id\":\"{}\"}}",
            "ab".repeat(32)
        ));
        assert!(pending_clients().lock().unwrap().is_empty());
        assert!(
            rx.recv_timeout(Duration::from_millis(50)).is_err(),
            "no reply to malformed frames"
        );

        // -- phase 2: unknown client is held PENDING, no reply until the
        //    holder decides; approve persists it as KNOWN.
        let id = "cd".repeat(32);
        handle_approve_request(&fake_frame(&id, "Laptop browser", "web"));
        assert!(
            rx.recv_timeout(Duration::from_millis(50)).is_err(),
            "no reply until the holder decides"
        );
        assert!(pending_clients().lock().unwrap().contains_key(&id));
        let reply = approve(&id[..8]).expect("holder approves by prefix");
        assert!(reply.contains("approved client"));
        let frame = rx.recv_timeout(Duration::from_secs(1)).expect("approve_result on decision");
        assert!(frame.contains("\"approved\":true"), "{frame}");
        assert!(known_clients().lock().unwrap().iter().any(|c| c.client_id == id));

        // -- phase 3: the now-known client reconnects SILENTLY + immediately.
        handle_approve_request(&fake_frame(&id, "Laptop browser", "web"));
        let frame = rx.recv_timeout(Duration::from_secs(1)).expect("immediate approval");
        assert!(frame.contains("\"approved\":true"), "known client is approved: {frame}");
        assert!(
            pending_clients().lock().unwrap().is_empty(),
            "no prompt for known clients"
        );

        // -- phase 4: a different unknown client — the holder DENIES.
        let id2 = "ef".repeat(32);
        handle_approve_request(&fake_frame(&id2, "Stranger", "web"));
        deny(&id2[..8]).expect("holder denies");
        let frame = rx.recv_timeout(Duration::from_secs(1)).expect("deny reply");
        assert!(frame.contains("\"approved\":false"), "{frame}");
        assert!(!known_clients().lock().unwrap().iter().any(|c| c.client_id == id2));
        assert!(pending_clients().lock().unwrap().is_empty());

        // -- phase 5: unknown ids are honest errors.
        assert!(approve(&"99".repeat(32)).is_err());
        assert!(deny("zz").is_err());

        // -- phase 6: FORGET mass-revokes — every known wiped, every
        //    pending denied; every client re-asks on its next connect.
        let pending_id = "22".repeat(32);
        handle_approve_request(&fake_frame(&pending_id, "p", "web"));
        let summary_before = pending_summary();
        assert!(summary_before.contains("1 known, prompt new clients"), "{summary_before}");
        assert!(summary_before.contains("1 client(s) waiting"), "{summary_before}");
        let reply = forget();
        assert!(reply.contains("forgot 1 client(s); 1 pending denied"), "{reply}");
        let frame = rx.recv_timeout(Duration::from_secs(1)).expect("pending denied on forget");
        assert!(frame.contains("\"approved\":false"), "{frame}");
        assert!(known_clients().lock().unwrap().is_empty());
        assert!(pending_clients().lock().unwrap().is_empty());

        // -- phase 7: the strict policy (owner ruling 2026-12-22). Query
        //    the default, arm EVERY-CONNECT, and the KNOWN client now
        //    re-prompts instead of bridging silently.
        let known_id = "ab".repeat(32);
        handle_approve_request(&fake_frame(&known_id, "K", "web"));
        approve(&known_id[..8]).expect("approve the first known");
        let _ = rx.recv_timeout(Duration::from_secs(1)); // drain its approve_result
        let mode_reply = prompt_mode(None);
        assert!(mode_reply.contains("prompt mode: new clients"), "{mode_reply}");
        let set_reply = prompt_mode(Some(true));
        assert!(set_reply.contains("prompt mode set: every connect"), "{set_reply}");
        let summary = pending_summary();
        assert!(summary.contains("prompt every connect"), "{summary}");
        handle_approve_request(&fake_frame(&known_id, "K", "web"));
        assert!(
            rx.recv_timeout(Duration::from_millis(50)).is_err(),
            "strict mode: even a known client waits for the holder"
        );
        assert!(pending_clients().lock().unwrap().contains_key(&known_id));

        // -- phase 8: strict-mode approval answers WITHOUT duplicating the
        //    known row (the store must not grow per connect); disarming
        //    restores the silent known-client reconnect.
        approve(&known_id[..8]).expect("strict-mode re-approval");
        let frame = rx.recv_timeout(Duration::from_secs(1)).expect("re-approval replies");
        assert!(frame.contains("\"approved\":true"), "{frame}");
        let known_rows = known_clients().lock().unwrap().len();
        assert_eq!(known_rows, 1, "no duplicate known row from strict-mode re-approval");
        prompt_mode(Some(false));
        handle_approve_request(&fake_frame(&known_id, "K", "web"));
        let frame = rx.recv_timeout(Duration::from_secs(1)).expect("silent again once disarmed");
        assert!(frame.contains("\"approved\":true"), "{frame}");
        assert!(pending_clients().lock().unwrap().is_empty());
    }
}
