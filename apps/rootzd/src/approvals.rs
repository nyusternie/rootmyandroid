//! src/approvals.rs — interactive device-holder approval for gated
//! relay-lane commands (owner order 2026-11-28: "YES! please proceed").
//!
//! The approval model mirrors CommandGuard.kt's stores exactly:
//!   - SAFE lines pass untouched (guard).
//!   - DESTRUCTIVE lines are NEVER approvable — parity with the app:
//!     decide() ignores both stores for that class and recordAlways()
//!     refuses it. No interactive path exists, ever.
//!   - CAUTION / DANGEROUS lines that the stores do not cover enter the
//!     PENDING queue: the line is held (never reaches the shell), the
//!     remote client receives an `approval_required` inner frame plus a
//!     stderr note, and a system notification (cmd notification post —
//!     text-only, no actions; verified live on redfin) tells the device
//!     holder how to decide from any root shell they hold:
//!
//!         rootzd pending
//!         rootzd approve <id>          (CAUTION: once — session store)
//!         rootzd approve <id> always   (persisted: CAUTION / DANGEROUS)
//!         rootzd deny <id>
//!
//! The decision channel is a unix socket at `$STATE_DIR/approvals.sock`
//! (mode 0600, root-owned): connecting requires write permission on
//! the socket inode, so only the root-holding device holder can decide.
//! Anyone with root on the device does not need rootzd's permission to
//! run commands anyway — root IS the holder's authority class here.
//!
//! On approval the held line is re-fed through the session's stdin
//! channel — it re-enters the guard (the single choke point), now finds
//! the grant, and executes. Denials and TTL expiries (180 s) answer the
//! remote client with the app-parity refusal texts.

use crate::guard::{self, Decision, Finding, Risk};
use crate::identity::state_dir;
use crate::proto::Inner;
use crate::session::Outbound;
use std::collections::{HashMap, HashSet};
use std::io::{BufRead, BufReader, Read, Write};
use std::os::unix::fs::PermissionsExt;
use std::os::unix::net::{UnixListener, UnixStream};
use std::os::unix::process::CommandExt;
use std::process::{Command, Stdio};
use std::sync::mpsc::SyncSender;
use std::sync::{Mutex, OnceLock};
use std::time::{Duration, Instant};

/// How long a gated line waits for the device holder's decision before
/// it is refused (audited EXPIRED). App parity: the app's approval
/// notification uses the same 180 s ceiling.
pub const APPROVAL_TTL: Duration = Duration::from_secs(180);

/// One fixed notice tag: the shell's `cmd notification` has no cancel
/// subcommand (verified on redfin 2026-11-28), so every state change
/// re-posts ONE self-updating card that always lists the current queue
/// (same-tag posts replace — NotificationManager semantics).
const NOTICE_TAG: &str = "rootzd";
pub(crate) const SOCK_FILE: &str = "approvals.sock";
const APPROVALS_FILE: &str = "approvals";

struct Pending {
    /// The held line WITHOUT its terminator — re-fed with '\n' on
    /// approval so it re-enters the guard like fresh input.
    line: Vec<u8>,
    command: String,
    risk: Risk,
    findings: Vec<Finding>,
    sid: Vec<u8>,
    outbound: SyncSender<Outbound>,
    to_stdin: SyncSender<Vec<u8>>,
    created: Instant,
}

fn pending() -> &'static Mutex<HashMap<String, Pending>> {
    static P: OnceLock<Mutex<HashMap<String, Pending>>> = OnceLock::new();
    P.get_or_init(|| Mutex::new(HashMap::new()))
}

/// CAUTION "run once" grants — in-memory, so they live exactly as long
/// as the daemon process (parity: the app's sessionApproved set lives as
/// long as the app process).
fn session_store() -> &'static Mutex<HashSet<String>> {
    static S: OnceLock<Mutex<HashSet<String>>> = OnceLock::new();
    S.get_or_init(|| Mutex::new(HashSet::new()))
}

/// "Always allow" grants — persisted in `$STATE_DIR/approvals` (0600,
/// one pattern key per line) so they survive reboots.
fn always_store() -> &'static Mutex<HashSet<String>> {
    static A: OnceLock<Mutex<HashSet<String>>> = OnceLock::new();
    A.get_or_init(|| Mutex::new(HashSet::new()))
}

/// Store-aware decision — decide() over the live stores. This replaces
/// the old fail-closed decision_for() on every guarded line.
pub fn evaluate(cmd: &str) -> Decision {
    // decide() borrows its key sets (&HashSet<&str>); the live stores
    // own Strings — snapshot into borrowed views per call (tiny sets).
    // The guards bind first so the borrows outlive the statement.
    let session_guard = session_store().lock().unwrap();
    let session: std::collections::HashSet<&str> = session_guard.iter().map(|s| s.as_str()).collect();
    let always_guard = always_store().lock().unwrap();
    let always: std::collections::HashSet<&str> = always_guard.iter().map(|s| s.as_str()).collect();
    guard::decide(&guard::classify(cmd), &session, &always)
}

/// Boot hook: load persisted "always" grants.
pub fn load() {
    let path = state_dir().join(APPROVALS_FILE);
    if let Ok(text) = std::fs::read_to_string(&path) {
        let mut count = 0usize;
        let mut a = always_store().lock().unwrap();
        for line in text.lines() {
            if !line.is_empty() {
                a.insert(line.to_string());
                count += 1;
            }
        }
        if count > 0 {
            eprintln!("rootzd: {count} persisted approval(s) loaded");
        }
    }
}

fn persist_always() {
    let dir = state_dir();
    let _ = std::fs::create_dir_all(&dir);
    let path = dir.join(APPROVALS_FILE);
    let a = always_store().lock().unwrap();
    let body: String = a.iter().map(|k| format!("{k}\n")).collect();
    if let Ok(mut file) = std::fs::OpenOptions::new().create(true).write(true).truncate(true).open(&path) {
        let _ = file.write_all(body.as_bytes());
    }
    let _ = std::fs::set_permissions(&path, std::fs::Permissions::from_mode(0o600));
}

/// 6-hex id from /dev/urandom.
fn new_id() -> String {
    let mut buf = [0u8; 3];
    if let Ok(mut f) = std::fs::File::open("/dev/urandom") {
        let _ = f.read_exact(&mut buf);
    }
    buf.iter().map(|b| format!("{b:02x}")).collect()
}

/// Hold a gated line and surface it to both principals. Returns the id.
pub fn register(
    line: Vec<u8>,
    risk: Risk,
    findings: Vec<Finding>,
    sid: Vec<u8>,
    outbound: SyncSender<Outbound>,
    to_stdin: SyncSender<Vec<u8>>,
) -> String {
    let command = String::from_utf8_lossy(&line).trim_end().to_string();
    let id = new_id();
    {
        let mut p = pending().lock().unwrap();
        p.insert(
            id.clone(),
            Pending { line, command: command.clone(), risk, findings, sid: sid.clone(), outbound: outbound.clone(), to_stdin: to_stdin.clone(), created: Instant::now() },
        );
    }
    crate::audit::event(&format!("guard PENDING id={id} risk={} :: {}", risk.label(), command));
    let _ = outbound.try_send((
        sid.clone(),
        Inner::ApprovalRequired { id: id.clone(), risk: risk.label().to_string(), command: command.clone(), ttl_secs: APPROVAL_TTL.as_secs() },
    ));
    let _ = outbound.try_send((
        sid,
        Inner::stderr(
            format!(
                "approval required (id {id}, risk {}) — the device holder decides on the phone; {} s to decide\n",
                risk.label(),
                APPROVAL_TTL.as_secs()
            )
            .as_bytes(),
        ),
    ));
    post_notice();
    id
}

/// One self-updating system notice listing the current queue.
fn post_notice() {
    // Idle = a BASIC notice (owner order 2026-12-31): no verbiage when
    // there is no activity — the same-tag re-post still clears the queue
    // text after a decision.
    let mut text = String::from("Rootz Daemon is waiting...");
    {
        let p = pending().lock().unwrap();
        if !p.is_empty() {
            text = format!("Rootz Daemon: {} gated command(s) awaiting YOUR approval:", p.len());
            for (id, req) in p.iter() {
                let left = APPROVAL_TTL.saturating_sub(req.created.elapsed()).as_secs();
                text.push_str(&format!("\n• [{}] {} ({}s left) — rootzd approve {id} | rootzd deny {id}", req.risk.label(), req.command, left));
            }
        }
    }
    // Fire-and-forget: never block a session thread on systemui.
    // uid 2000 (shell): `cmd notification post` run as root (uid 0) is
    // DROPPED by the notification service (measured 2026-12-31 on the
    // Pixel 5 — shell post -> dumpsys count 1, root post -> count 0).
    // Spawn the notice as the shell user the way adb shell does.
    let _ = Command::new("cmd")
        .args(["notification", "post", NOTICE_TAG, &text])
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .uid(2000)
        .gid(2000)
        .spawn();
}

/// Device-holder decision (CLI / approvals socket). Kotlin parity:
/// recordRunOnce records only CAUTION keys in the session store;
/// recordAlways persists every non-SAFE key. DANGEROUS has NO once-path
/// (the app asks again every time) — once-approving it is an error.
pub fn approve(id: &str, always: bool) -> Result<String, String> {
    let (line, to_stdin, keys, risk) = {
        let p = pending().lock().unwrap();
        let req = p.get(id).ok_or_else(|| "unknown id".to_string())?;
        if req.risk == Risk::Dangerous && !always {
            return Err("DANGEROUS approvals must be `always` (app parity: no once-path)".into());
        }
        if req.risk == Risk::Destructive {
            return Err("DESTRUCTIVE commands are never approvable".into());
        }
        (req.line.clone(), req.to_stdin.clone(), req.findings.clone(), req.risk)
    };
    if always {
        {
            let mut a = always_store().lock().unwrap();
            for f in &keys {
                if f.risk != Risk::Safe && f.risk != Risk::Destructive {
                    a.insert(f.pattern_key.to_string());
                }
            }
        }
        persist_always();
    } else {
        let mut s = session_store().lock().unwrap();
        for f in &keys {
            if f.risk == Risk::Caution {
                s.insert(f.pattern_key.to_string());
            }
        }
    }
    // Resolve FIRST (drop from the queue + refresh the notice), then
    // re-feed — the re-fed line re-enters the guard on the session's
    // stdin thread and must not re-register as pending.
    resolve(id);
    crate::audit::event(&format!("guard APPROVED id={id} risk={} ({})", risk.label(), if always { "always" } else { "once" }));
    let mut feed = line;
    feed.push(b'\n');
    let _ = to_stdin.send(feed);
    Ok(format!("approved id={id} ({})", if always { "always" } else { "once" }))
}

pub fn deny(id: &str) -> Result<String, String> {
    // Emit the refusal to the remote session, then forget the request.
    let (sid, outbound) = {
        let mut p = pending().lock().unwrap();
        if !p.contains_key(id) {
            return Err("unknown id".to_string());
        }
        let req = p.remove(id).unwrap();
        crate::audit::event(&format!("guard DENIED id={id}"));
        (req.sid, req.outbound)
    };
    let _ = outbound.try_send((sid, Inner::stderr(format!("denied by the device holder (id {id})\n").as_bytes())));
    post_notice();
    Ok(format!("denied id={id}"))
}

/// TTL expiry — same effect as deny, different words.
fn expire(id: &str) {
    let (sid, outbound) = {
        let mut p = pending().lock().unwrap();
        match p.remove(id) {
            Some(req) => (req.sid, req.outbound),
            None => return,
        }
    };
    crate::audit::event(&format!("guard EXPIRED id={id} (no decision within {} s)", APPROVAL_TTL.as_secs()));
    let _ = outbound.try_send((
        sid,
        Inner::stderr(format!("approval expired — no decision from the device holder within {} s (id {id})\n", APPROVAL_TTL.as_secs()).as_bytes()),
    ));
}

/// Remove a pending entry WITHOUT answering the session (used by
/// approve — the re-fed line produces its own frames).
fn resolve(id: &str) {
    pending().lock().unwrap().remove(id);
    post_notice();
}

/// Sweeper: refuse whatever outlived the TTL. Runs every 5 s.
pub fn expire_due() {
    let due: Vec<String> = {
        let p = pending().lock().unwrap();
        p.iter()
            .filter(|(_, req)| req.created.elapsed() > APPROVAL_TTL)
            .map(|(id, _)| id.clone())
            .collect()
    };
    for id in due {
        expire(&id);
    }
    if !pending().lock().unwrap().is_empty() {
        post_notice(); // keep the countdown in the notice fresh
    }
}

pub fn run_sweeper() {
    loop {
        std::thread::sleep(Duration::from_secs(5));
        expire_due();
        // Secure-sync pending clients (clients.rs) share the cadence.
        crate::clients::sweep();
    }
}

/// The decision listener: a unix socket at `$STATE_DIR/approvals.sock`,
/// mode 0600 — connecting to a unix socket requires WRITE permission
/// on the socket inode, so the 0600 root-owned file IS the authority
/// gate (the runner's toolchain predates std's peer_cred/abstract
/// sockets, so the filesystem permission is the mechanism; a non-root
/// process cannot connect even though the state dir is 0755).
pub fn run_listener() {
    let dir = state_dir();
    let _ = std::fs::create_dir_all(&dir);
    let path = dir.join(SOCK_FILE);
    // A stale socket file from a crash blocks bind — remove and rebind
    // (the daemon is the only listener).
    if path.exists() {
        let _ = std::fs::remove_file(&path);
    }
    let listener = match UnixListener::bind(&path) {
        Ok(l) => l,
        Err(e) => {
            eprintln!("rootzd: approvals socket unavailable ({e}) — CLI decisions go to the other daemon instance");
            return;
        }
    };
    let _ = std::fs::set_permissions(&path, std::fs::Permissions::from_mode(0o600));
    eprintln!("rootzd: approvals socket at {} (decisions: root only)", path.display());
    for conn in listener.incoming() {
        match conn {
            Ok(stream) => {
                std::thread::spawn(move || handle_conn(stream));
            }
            Err(e) => eprintln!("rootzd: approvals accept failed: {e}"),
        }
    }
}

fn handle_conn(mut stream: UnixStream) {
    // The 0600 socket file already gated the connection to uid 0 (see
    // run_listener); no per-connection credential check is possible on
    // this toolchain, and none is needed — the connect itself required
    // root.
    let reader = BufReader::new(match stream.try_clone() {
        Ok(s) => s,
        Err(_) => return,
    });
    for line in reader.lines().map_while(|l| l.ok()) {
        let parts: Vec<&str> = line.trim().split_whitespace().collect();
        // Set by the ACCOUNT arm: the switch is committed and the reply
        // is on the wire — replace the whole process image AFTER the
        // client has the outcome (account.rs restart()).
        let mut restart_after_reply = false;
        let reply = match parts.as_slice() {
            // Secure-sync client ceremony (owner orders 2026-12-22 —
            // clients.rs): one holder surface, the same 0600 socket.
            ["CLIENTS", ..] => {
                crate::clients::socket_command(&parts).unwrap_or_else(|| {
                    "ERR usage: CLIENTS | CLIENTS APPROVE <id> | CLIENTS DENY <id> | CLIENTS FORGET".to_string()
                })
            }
            ["PENDING"] => {
                let p = pending().lock().unwrap();
                if p.is_empty() {
                    "OK no pending approvals".to_string()
                } else {
                    let mut out = format!("OK {} pending:", p.len());
                    for (id, req) in p.iter() {
                        let left = APPROVAL_TTL.saturating_sub(req.created.elapsed()).as_secs();
                        out.push_str(&format!("\n{id} {} {left}s {}", req.risk.label(), req.command));
                    }
                    out
                }
            }
            ["ALLOW", id] => approve(id, false).unwrap_or_else(|e| format!("ERR {e}")),
            ["ALLOW", id, "ALWAYS" | "always"] => approve(id, true).unwrap_or_else(|e| format!("ERR {e}")),
            ["DENY", id] => deny(id).unwrap_or_else(|e| format!("ERR {e}")),
            ["ACCOUNT", digits] => match crate::account::switch(digits) {
                Ok(msg) => {
                    restart_after_reply = true;
                    format!("OK {msg}")
                }
                Err(e) => format!("ERR {e}"),
            },
            _ => "ERR usage: PENDING | ALLOW <id> [ALWAYS] | DENY <id> | ACCOUNT <16 digits> | CLIENTS ...".to_string(),
        };
        let _ = writeln!(stream, "{reply}");
        let _ = stream.flush();
        // One command per connection: half-close so the CLI can read the
        // reply block to EOF without guessing its length.
        let _ = stream.shutdown(std::net::Shutdown::Write);
        if restart_after_reply {
            crate::account::restart();
        }
        return;
    }
    let _ = stream;
}

/// CLI client — `rootzd pending | approve <id> [always] | deny <id>`.
/// Runs in the same binary (main() dispatches argv before daemon boot).
pub fn cli(args: &[String]) -> i32 {
    let line = match args {
        [cmd] if cmd == "pending" => "PENDING".to_string(),
        [cmd, id] if cmd == "approve" => format!("ALLOW {id}"),
        [cmd, id, mode] if cmd == "approve" && mode == "always" => format!("ALLOW {id} ALWAYS"),
        [cmd, id] if cmd == "deny" => format!("DENY {id}"),
        _ => {
            eprintln!("usage: rootzd pending | rootzd approve <id> [always] | rootzd deny <id>");
            return 2;
        }
    };
    let path = state_dir().join(SOCK_FILE);
    let mut stream = match UnixStream::connect(&path) {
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
    // The daemon half-closes after one reply block — read to EOF.
    let mut buf = String::new();
    if let Err(e) = stream.read_to_string(&mut buf) {
        eprintln!("rootzd: read failed: {e}");
        return 1;
    }
    print!("{buf}");
    let _ = std::io::stdout().flush();
    0
}

#[cfg(test)]
pub(crate) mod test_support {
    /// Serializes tests that hold a LIVE pending in the global queue.
    /// cargo runs tests in parallel; a deny_all_for_tests() drain from
    /// a concurrently-finishing test can deny a pending another test
    /// is still asserting on (seen live in CI run 46186712179: the
    /// held-CAUTION session test received a second, foreign "denied"
    /// stderr frame and counted 2 refusals). Hold this lock for the
    /// whole register→assert→drain window.
    pub(crate) fn queue_lock() -> std::sync::MutexGuard<'static, ()> {
        static LOCK: std::sync::Mutex<()> = std::sync::Mutex::new(());
        LOCK.lock().unwrap_or_else(|e| e.into_inner())
    }

    /// Guard tests (session.rs) create real pendings — this drains the
    /// queue so parallel tests never see each other's held lines.
    pub(crate) fn deny_all_for_tests() {
        let ids: Vec<String> = super::pending().lock().unwrap().keys().cloned().collect();
        for id in ids {
            let _ = super::deny(&id);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::mpsc::sync_channel;

    // NOTE: guard tests in session.rs call test_support::deny_all_for_tests();
    // both modules share the global queue — distinct pattern keys per
    // test keep store pollution out of the assertions.

    /// Unique per-test commands: the stores are process-global and
    /// cargo runs tests in parallel — distinct pattern keys keep them
    /// from poisoning each other.
    fn chan() -> (SyncSender<Outbound>, std::sync::mpsc::Receiver<Outbound>, SyncSender<Vec<u8>>, std::sync::mpsc::Receiver<Vec<u8>>) {
        let (otx, orx) = sync_channel(16);
        let (itx, irx) = sync_channel(16);
        (otx, orx, itx, irx)
    }

    #[test]
    fn new_ids_are_six_hex() {
        let a = new_id();
        assert_eq!(a.len(), 6);
        assert!(a.chars().all(|c| c.is_ascii_hexdigit()));
        assert_ne!(a, new_id());
    }

    #[test]
    fn caution_once_grant_covers_the_session_store_only() {
        let _queue = test_support::queue_lock();
        // appops set is a CAUTION key no other test uses.
        let cmd = "appops set com.example.t1 android:test_perm allow";
        let decision = evaluate(cmd);
        assert_eq!(decision.risk, Risk::Caution);
        assert!(decision.needs_ask);

        let (otx, _orx, itx, irx) = chan();
        let id = register(cmd.as_bytes().to_vec(), decision.risk, decision.findings.clone(), vec![1], otx, itx);
        assert!(evaluate(cmd).needs_ask); // pending alone grants nothing

        // DANGEROUS parity guard: a DANGEROUS line rejects once.
        // (different key: pm disable-user)
        assert!(approve(&id, false).is_ok());
        // The held line is re-fed through the session stdin channel.
        let fed = irx.recv_timeout(Duration::from_secs(2)).expect("re-fed");
        assert_eq!(fed, format!("{cmd}\n").into_bytes());
        // Now covered by the session store.
        let after = evaluate(cmd);
        assert!(after.allow, "session grant must cover the same line");
    }

    #[test]
    fn dangerous_has_no_once_path() {
        let _queue = test_support::queue_lock();
        // kill is a DANGEROUS key no other test uses.
        let cmd = "kill 4242";
        let decision = evaluate(cmd);
        assert_eq!(decision.risk, Risk::Dangerous);

        let (otx, _orx, itx, _irx) = chan();
        let id = register(cmd.as_bytes().to_vec(), decision.risk, decision.findings.clone(), vec![2], otx, itx);
        assert!(approve(&id, false).is_err(), "once must be rejected for DANGEROUS");
        let (otx, _orx, itx, irx) = chan();
        let id2 = register(cmd.as_bytes().to_vec(), decision.risk, decision.findings.clone(), vec![2], otx, itx);
        assert!(approve(&id2, true).is_ok(), "always covers DANGEROUS");
        let fed = irx.recv_timeout(Duration::from_secs(2)).expect("re-fed");
        assert_eq!(fed, format!("{cmd}\n").into_bytes());
        assert!(evaluate(cmd).allow, "always grant covers the line");
    }

    #[test]
    fn destructive_is_never_approvable_and_never_pends() {
        // dd of= is a DESTRUCTIVE key no other test uses.
        let cmd = "dd of=/dev/block/testdevx if=/dev/zero";
        let decision = evaluate(cmd);
        assert_eq!(decision.risk, Risk::Destructive);
        assert!(!decision.allow);
        // The session stores never cover DESTRUCTIVE even when stuffed.
        session_store().lock().unwrap().insert("dd of=".to_string());
        always_store().lock().unwrap().insert("dd of=".to_string());
        let stuffed = evaluate(cmd);
        assert!(!stuffed.allow, "decide() ignores both stores for DESTRUCTIVE");
        session_store().lock().unwrap().remove("dd of=");
        always_store().lock().unwrap().remove("dd of=");
    }

    #[test]
    fn deny_answers_the_remote_session() {
        let _queue = test_support::queue_lock();
        // setprop is a CAUTION key no other test uses.
        let cmd = "setprop persist.t2.testprop 1";
        let decision = evaluate(cmd);
        let (otx, orx, itx, _irx) = chan();
        let id = register(cmd.as_bytes().to_vec(), decision.risk, decision.findings.clone(), vec![3], otx, itx);
        // Drain register's own two frames (approval_required + stderr note)
        // so the next frame really is the denial.
        let _ = orx.recv_timeout(Duration::from_secs(2)).expect("register frame 1");
        let _ = orx.recv_timeout(Duration::from_secs(2)).expect("register frame 2");
        assert!(deny(&id).is_ok());
        let (sid, inner) = orx.recv_timeout(Duration::from_secs(2)).expect("refusal frame");
        match inner {
            Inner::Stderr { d } => {
                let text = String::from_utf8(crate::proto::b64d(&d).unwrap()).unwrap();
                assert!(text.contains("denied by the device holder"));
            }
            other => panic!("expected stderr, got {other:?}"),
        }
        assert_eq!(sid, vec![3]);
        // After denial the store grants nothing.
        assert!(evaluate(cmd).needs_ask);
    }

    #[test]
    fn approval_frame_carries_id_risk_and_ttl() {
        let _queue = test_support::queue_lock();
        // device_config put is a CAUTION key no other test uses.
        let cmd = "device_config put activity_manager t3_max 99";
        let decision = evaluate(cmd);
        let (otx, orx, itx, _irx) = chan();
        let id = register(cmd.as_bytes().to_vec(), decision.risk, decision.findings.clone(), vec![4], otx, itx);
        let (_sid, inner) = orx.recv_timeout(Duration::from_secs(2)).expect("frames");
        // Roundtrip through the wire codec proves the frame is parseable
        // by an updated client (serde tag + field names are the contract).
        let (inner, _d) = crate::proto::parse_inner(&crate::proto::encode_inner(&inner)).expect("roundtrip");
        match inner {
            Inner::ApprovalRequired { id: fid, risk, command, ttl_secs } => {
                assert_eq!(fid, id);
                assert_eq!(risk, "CAUTION");
                assert_eq!(command, cmd);
                assert_eq!(ttl_secs, APPROVAL_TTL.as_secs());
            }
            other => panic!("expected ApprovalRequired first, got {other:?}"),
        }
        let _ = deny(&id);
    }
}
