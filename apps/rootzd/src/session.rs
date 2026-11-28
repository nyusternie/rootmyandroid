//! src/session.rs — one E2E session = one piped /system/bin/sh, the same
//! bridge as the v26.11.8 TCP terminal (crate::pump / handle_terminal),
//! with the relay-encrypted channel instead of a socket. Pump threads push
//! plaintext inner frames onto the daemon's bounded outbound queue (the
//! daemon's single WS pump thread encrypts — docs/e2e-protocol.md §4) —
//! a full queue blocks the pump, so backpressure reaches the shell's pipe
//! buffers and nothing is ever buffered unboundedly.

use std::process::{Command, Stdio};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::mpsc::{sync_channel, Receiver, SyncSender};
use std::sync::{Arc, Mutex};
use std::thread;
use std::time::Instant;

use crate::proto::Inner;

/// Reaped by the daemon's WS pump thread after this much inbound silence
/// (docs/e2e-protocol.md §4).
pub const IDLE_REAP_SECS: u64 = 600;

pub struct SessionHandle {
    /// Client stdin bytes (decrypted) — the session's stdin thread owns
    /// the receiving end. Dropping this (reap / teardown) closes the
    /// shell's stdin pipe: /system/bin/sh EOF-exits (the v26.11.8 TCP
    /// terminal relies on the same semantics).
    pub to_stdin: SyncSender<Vec<u8>>,
    pub last_active: Arc<Mutex<Instant>>,
    /// Set by the session's watchdog once the shell is reaped and the
    /// exit frame has been queued; the daemon then forgets the session.
    pub done: Arc<AtomicBool>,
}

/// Outbound queue item: (sid, plaintext inner frame) — encrypted by the
/// daemon's WS pump thread.
pub type Outbound = (Vec<u8>, Inner);

pub fn spawn(
    sid: Vec<u8>,
    outbound: SyncSender<Outbound>,
    tier_name: &'static str,
    version: &'static str,
    device_name: Option<String>,
) -> SessionHandle {
    let (to_stdin, stdin_rx) = sync_channel::<Vec<u8>>(64);
    let last_active = Arc::new(Mutex::new(Instant::now()));
    let done = Arc::new(AtomicBool::new(false));

    let spawn_result = Command::new("/system/bin/sh").stdin(Stdio::piped()).stdout(Stdio::piped()).stderr(Stdio::piped()).spawn();
    let mut child = match spawn_result {
        Ok(c) => c,
        Err(e) => {
            eprintln!("rootzd: session shell spawn failed: {e}");
            // Tell the client the session is over, then mark done — the
            // daemon forgets it on the next reap sweep.
            let _ = outbound.try_send((sid, Inner::Exit { code: None }));
            done.store(true, Ordering::Relaxed);
            return SessionHandle { to_stdin, last_active, done };
        }
    };

    let mut shell_in = child.stdin.take().expect("piped stdin");
    let shell_out = child.stdout.take().expect("piped stdout");
    let shell_err = child.stderr.take().expect("piped stderr");

    // session_info is the FIRST inner frame per session (docs/e2e-protocol.md §3).
    let _ = outbound.try_send((
        sid.clone(),
        Inner::SessionInfo { name: device_name, tier: tier_name.to_string(), version: version.to_string() },
    ));
    // Operator-side audit trail (audit.rs): one line per session open,
    // every guard decision, and every raw-mode transition.
    crate::audit::event(&format!("session open tier={tier_name} version={version}"));

    // client stdin -> shell — model lines are intercepted en route
    // (docs/e2e-protocol.md §3.1) and never reach the shell. A clone of
    // to_stdin rides along: an approved pending line is re-fed through
    // it, so the LineGuard re-classifies the grant (single choke point).
    let stdin_sid = sid.clone();
    let stdin_tx = outbound.clone();
    let stdin_feed = to_stdin.clone();
    let stdin_done = done.clone();
    thread::spawn(move || stdin_loop(stdin_rx, &mut shell_in, stdin_sid, stdin_tx, stdin_done, stdin_feed));

    // shell stdout/stderr -> outbound queue (backpressure: sync_channel blocks)
    let out_sid = sid.clone();
    let out_tx = outbound.clone();
    let out_done = done.clone();
    let out_pump = thread::spawn(move || pump_loop(shell_out, &out_sid, &out_tx, false, &out_done));
    let err_sid = sid.clone();
    let err_tx = outbound.clone();
    let err_done = done.clone();
    let err_pump = thread::spawn(move || pump_loop(shell_err, &err_sid, &err_tx, true, &err_done));

    // Watchdog: parity with handle_terminal — once BOTH pipes EOF the
    // shell is dead (closing one side must NOT kill a session mid-command,
    // e.g. `cat | grep x`); reap it and queue the exit frame.
    let wd_done = done.clone();
    thread::spawn(move || {
        let _ = out_pump.join();
        let _ = err_pump.join();
        let code = child.wait().ok().and_then(|s| s.code());
        let _ = child.kill(); // defensive; already reaped
        eprintln!("rootzd: session shell exited (code {code:?})");
        // Best effort: the queue (or its receiver) may already be gone if
        // the tunnel dropped first.
        let _ = outbound.try_send((sid, Inner::Exit { code }));
        wd_done.store(true, Ordering::Relaxed);
    });

    SessionHandle { to_stdin, last_active, done }
}

/// Cap on one captured model line. The relay's 64 KiB frame cap is per
/// frame — a line can span frames, so the cap here is line-level (the
/// request caps inside harness.rs are what actually bound a valid request;
/// this only stops unbounded buffering in root memory). Divergence from
/// the app daemon (which has no line cap) is deliberate and documented in
/// e2e-protocol.md §3.1.
const MAX_MODEL_LINE: usize = 256 * 1024;

/// Stdin router: forwards bytes to the shell unchanged EXCEPT lines that
/// BEGIN `__harness_model__` (docs/e2e-protocol.md §3.1 — the app's
/// `startsWith` parity: the marker only matches at a line START), which
/// are captured whole and never reach the shell. Everything else keeps
/// raw byte forwarding — interactive terminal behavior is unchanged; at
/// most the first 17 bytes of a line are held while they still match the
/// marker prefix (flushed verbatim on mismatch).
struct ModelLineScanner {
    /// Bytes matching a marker prefix — forwarded verbatim on mismatch.
    held: Vec<u8>,
    /// Next byte may start a new line (beginning of stream or after a
    /// forwarded '\n'). Only when this is true may a marker match START.
    line_start: bool,
    /// Full marker seen — accumulating the JSON line.
    in_model: bool,
    line: Vec<u8>,
}

enum Scan {
    /// Byte consumed, nothing to forward yet (still matching / capturing).
    Hold,
    /// Forward these bytes to the shell verbatim.
    Pass(Vec<u8>),
    /// Complete model line captured (marker and `\n` stripped; a
    /// trailing `\r` is kept — JSON allows trailing whitespace).
    ModelLine(Vec<u8>),
    /// Model line exceeded MAX_MODEL_LINE before a newline.
    ModelLineOverflow,
}

impl ModelLineScanner {
    fn new() -> Self {
        ModelLineScanner { held: Vec::new(), line_start: true, in_model: false, line: Vec::new() }
    }

    fn feed(&mut self, byte: u8) -> Scan {
        if self.in_model {
            if byte == b'\n' {
                self.in_model = false;
                self.line_start = true;
                Scan::ModelLine(std::mem::take(&mut self.line))
            } else {
                self.line.push(byte);
                if self.line.len() > MAX_MODEL_LINE {
                    self.in_model = false;
                    self.line_start = true;
                    self.line.clear();
                    Scan::ModelLineOverflow
                } else {
                    Scan::Hold
                }
            }
        } else if self.held.len() == crate::harness::MARKER.len() {
            // The held bytes completed the marker; this byte starts the
            // JSON line. An immediate '\n' is an empty (invalid) request —
            // Kotlin parity (empty jsonText fails to parse).
            self.held.clear();
            self.line.clear();
            if byte == b'\n' {
                self.line_start = true;
                Scan::ModelLine(Vec::new())
            } else {
                self.in_model = true;
                self.line.push(byte);
                Scan::Hold
            }
        } else if (self.line_start || !self.held.is_empty())
            && self.held.len() < crate::harness::MARKER.len()
            && byte == crate::harness::MARKER[self.held.len()]
        {
            // A marker prefix can only START at a line start (startsWith
            // parity with the app); once started, continuation bytes extend
            // it until match, mismatch (flush verbatim) or completion.
            self.held.push(byte);
            self.line_start = false;
            Scan::Hold
        } else if self.held.is_empty() {
            self.line_start = byte == b'\n';
            Scan::Pass(vec![byte])
        } else {
            let mut flush = std::mem::take(&mut self.held);
            flush.push(byte);
            self.line_start = byte == b'\n';
            Scan::Pass(flush)
        }
    }
}

/// Cap on one guarded line before it is flushed and the session degrades to
/// raw mode — a "line" this size is stream/binary usage, not a typed
/// command (same rationale as MAX_MODEL_LINE).
const MAX_GUARD_LINE: usize = 1024 * 1024;

/// Per-session stdin line guard (owner order 2026-11-28): every COMPLETE
/// line is classified through guard.rs BEFORE it reaches the shell, and
/// refusals are answered with the app's exact stderr text. The first
/// control byte (Ctrl+C, ESC sequences, tabs — 0x7f DEL) switches the
/// session to RAW MODE: bytes then flow unexamined for the rest of the
/// session, and the transition is audit-logged. Defense-in-depth for a
/// persistent shell, honestly documented on /command-guard: the app's
/// one-shot line execution is the stronger mode by construction. Every
/// complete line is classified: SAFE forwards, DESTRUCTIVE is refused
/// outright (never approvable — app parity), and uncovered
/// CAUTION/DANGEROUS lines are held PENDING for the device holder's
/// interactive decision (approvals.rs, owner order 2026-11-28) —
/// interactive approval shipped on BOTH daemons in v26.12.1.
struct LineGuard {
    raw: bool,
    line: Vec<u8>,
    sid: Vec<u8>,
    outbound: SyncSender<Outbound>,
    /// Clone of the session's stdin channel: an approved pending line is
    /// re-fed through it so the guard stays the single choke point.
    stdin_tx: SyncSender<Vec<u8>>,
}

enum GuardScan {
    /// Byte consumed into the forming line — nothing to forward yet.
    Hold,
    /// Forward these bytes to the shell verbatim.
    Forward(Vec<u8>),
    /// The completed line was REFUSED — the bytes must NOT reach the
    /// shell; the client gets the app-parity refusal on stderr.
    Refused,
}

impl LineGuard {
    fn new(sid: Vec<u8>, outbound: SyncSender<Outbound>, stdin_tx: SyncSender<Vec<u8>>) -> Self {
        LineGuard { raw: false, line: Vec::new(), sid, outbound, stdin_tx }
    }

    fn feed(&mut self, byte: u8) -> GuardScan {
        if self.raw {
            return GuardScan::Forward(vec![byte]);
        }
        if byte == b'\n' || byte == b'\r' {
            // Complete line: classify the CONTENT (terminator excluded);
            // allowed lines forward verbatim including their terminator.
            let line = std::mem::take(&mut self.line);
            let text = String::from_utf8_lossy(&line);
            let decision = crate::approvals::evaluate(&text);
            if decision.allow {
                crate::audit::event(&format!(
                    "guard allow risk={} :: {}",
                    decision.risk.label(),
                    text.trim_end()
                ));
                let mut forward = line;
                forward.push(byte);
                GuardScan::Forward(forward)
            } else if decision.risk == crate::guard::Risk::Destructive {
                let worst = decision
                    .findings
                    .iter()
                    .find(|f| f.risk == decision.risk)
                    .map(|f| f.pattern_key)
                    .unwrap_or("");
                crate::audit::event(&format!(
                    "guard REFUSED risk={} key={} :: {}",
                    decision.risk.label(),
                    worst,
                    text.trim_end()
                ));
                // The app's exact refusal text (RelayDaemon.kt execLine) —
                // DESTRUCTIVE is the one class interactive approval can
                // never unlock (app parity: decide() ignores the stores).
                let message = "blocked by on-device CommandGuard (risk: DESTRUCTIVE) — destructive commands are never approvable over the relay lane\n";
                let _ = self.outbound.try_send((self.sid.clone(), Inner::stderr(message.as_bytes())));
                GuardScan::Refused
            } else {
                // Uncovered CAUTION/DANGEROUS: hold the line for the
                // device holder's interactive decision (approvals.rs).
                // The queue owns the bytes; register() answers the remote
                // client itself (approval_required frame + stderr note).
                crate::approvals::register(
                    line,
                    decision.risk,
                    decision.findings.clone(),
                    self.sid.clone(),
                    self.outbound.clone(),
                    self.stdin_tx.clone(),
                );
                GuardScan::Refused
            }
        } else if byte >= 0x20 && byte != 0x7f {
            self.line.push(byte);
            if self.line.len() > MAX_GUARD_LINE {
                // Stream/binary usage — flush the buffer and degrade.
                crate::audit::event("guard raw-mode: line exceeded 1 MiB (stream usage) — guard off for this session");
                self.raw = true;
                let mut forward = std::mem::take(&mut self.line);
                forward.push(byte);
                GuardScan::Forward(forward)
            } else {
                GuardScan::Hold
            }
        } else {
            // Control byte (Ctrl+C, ESC, tab, DEL…): flush the forming
            // line unguarded and degrade to raw mode for the session —
            // interactive input cannot be line-guarded (documented on
            // /command-guard; the audit trail records the transition).
            crate::audit::event(&format!(
                "guard raw-mode: control byte 0x{byte:02x}, {} buffered bytes flushed — guard off for this session",
                self.line.len()
            ));
            self.raw = true;
            let mut forward = std::mem::take(&mut self.line);
            forward.push(byte);
            GuardScan::Forward(forward)
        }
    }
}

fn stdin_loop(
    rx: Receiver<Vec<u8>>,
    shell_in: &mut impl std::io::Write,
    sid: Vec<u8>,
    outbound: SyncSender<Outbound>,
    done: Arc<AtomicBool>,
    stdin_feed: SyncSender<Vec<u8>>,
) {
    let mut scanner = ModelLineScanner::new();
    let mut line_guard = LineGuard::new(sid.clone(), outbound.clone(), stdin_feed);
    // Pass-through bytes batched per relay chunk — raw forwarding stays
    // whole-chunk writes in the common case (no per-byte pipe syscalls).
    let mut passthrough: Vec<u8> = Vec::new();
    'outer: while let Ok(bytes) = rx.recv() {
        for &byte in &bytes {
            match scanner.feed(byte) {
                Scan::Hold => {}
                Scan::Pass(chunk) => {
                    for &guard_byte in &chunk {
                        match line_guard.feed(guard_byte) {
                            GuardScan::Hold => {}
                            GuardScan::Forward(data) => passthrough.extend_from_slice(&data),
                            GuardScan::Refused => {
                                // The refused line is dropped; earlier
                                // buffered bytes still flush at chunk end.
                            }
                        }
                    }
                }
                Scan::ModelLine(line) => {
                    // Flush anything buffered first (best effort — the chat
                    // itself does not need the shell), then handle the chat.
                    if !passthrough.is_empty() {
                        let _ = shell_in.write_all(&passthrough);
                        passthrough.clear();
                    }
                    handle_model_line(&sid, &outbound, &line);
                    // Kotlin parity (execModel sets closing): the model
                    // chat ENDS the session. The watchdog still reaps the
                    // shell (it queues its own exit frame after ours — the
                    // client closes on the first one; duplicate is harmless).
                    done.store(true, Ordering::Relaxed);
                    return; // dropping shell_in here EOFs the shell
                }
                Scan::ModelLineOverflow => {
                    if !passthrough.is_empty() {
                        let _ = shell_in.write_all(&passthrough);
                        passthrough.clear();
                    }
                    let _ = outbound.try_send((sid.clone(), Inner::stderr(b"model request line too long\n")));
                    let _ = outbound.try_send((sid.clone(), Inner::Exit { code: Some(2) }));
                    done.store(true, Ordering::Relaxed);
                    return;
                }
            }
        }
        if !passthrough.is_empty() {
            if shell_in.write_all(&passthrough).is_err() {
                break 'outer; // shell died — watchdog reaps
            }
            passthrough.clear();
        }
    }
    // rx closed (reap/teardown): dropping shell_in here EOFs the shell.
}

/// One `__harness_model__` request (docs/e2e-protocol.md §3.1). Blocking
/// with a 300 s ceiling (llama-server read timeout — Kotlin parity); runs
/// on the session's stdin thread, which then ends the session. Exit codes:
/// request problems exit{2}, model-server problems exit{1}, success
/// exit{0} — exactly the app daemon's execModel contract.
fn handle_model_line(sid: &[u8], outbound: &SyncSender<Outbound>, line: &[u8]) {
    let stderr = |text: String| {
        let _ = outbound.try_send((sid.to_vec(), Inner::stderr(text.as_bytes())));
    };
    let exit = |code: i32| {
        let _ = outbound.try_send((sid.to_vec(), Inner::Exit { code: Some(code) }));
    };

    let request = match crate::harness::request_from_line(line) {
        Ok(request) => request,
        Err(message) => {
            stderr(format!("{message}\n"));
            exit(2);
            return;
        }
    };
    // Owner ruling 2026-11-27: the model is started on demand, not at boot.
    if let Err(message) = crate::harness::ensure_llama_running(|progress| stderr(format!("{progress}\n"))) {
        stderr(format!("{message}\n"));
        exit(1);
        return;
    }
    match crate::harness::complete(&request) {
        Ok(content) => {
            let bytes = content.as_bytes();
            let mut offset = 0;
            while bytes.len() - offset > 0 {
                let end = (offset + crate::proto::MAX_INNER_CHUNK).min(bytes.len());
                let _ = outbound.try_send((sid.to_vec(), Inner::stdout(&bytes[offset..end])));
                offset = end;
            }
            exit(0);
        }
        Err(message) => {
            stderr(format!("{message}\n"));
            exit(1);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Feed `input` through a fresh scanner; returns (passed-through bytes,
    /// captured model lines).
    fn scan_all(input: &[u8]) -> (Vec<u8>, Vec<Vec<u8>>) {
        let mut passthrough = Vec::new();
        let mut models = Vec::new();
        let mut scanner = ModelLineScanner::new();
        for &byte in input {
            match scanner.feed(byte) {
                Scan::Hold => {}
                Scan::Pass(data) => passthrough.extend_from_slice(&data),
                Scan::ModelLine(line) => models.push(line),
                Scan::ModelLineOverflow => {}
            }
        }
        (passthrough, models)
    }

    #[test]
    fn plain_command_passes_through_verbatim() {
        let (out, models) = scan_all(b"id; printf 'hi\\n'\n");
        assert_eq!(out, b"id; printf 'hi\\n'\n".to_vec());
        assert!(models.is_empty());
    }

    #[test]
    fn marker_prefix_mismatch_flushes_held_bytes() {
        let (out, models) = scan_all(b"__harnX\n");
        assert_eq!(out, b"__harnX\n".to_vec());
        assert!(models.is_empty());
    }

    #[test]
    fn model_line_is_captured_without_marker_or_newline() {
        let (out, models) = scan_all(b"__harness_model__{\"messages\":[]}\n");
        assert!(out.is_empty());
        assert_eq!(models, vec![b"{\"messages\":[]}".to_vec()]);
    }

    #[test]
    fn incomplete_model_line_is_held_not_forwarded() {
        let (out, models) = scan_all(b"__harness_model__{\"messages\":");
        assert!(out.is_empty());
        assert!(models.is_empty());
    }

    #[test]
    fn scanner_survives_a_model_line_for_unit_purposes() {
        // stdin_loop RETURNS at the first model line (the chat ends the
        // session); the scanner itself is stateless-safe afterwards.
        let (out, models) = scan_all(b"echo one\n__harness_model__{}\necho two\n");
        assert_eq!(out, b"echo one\necho two\n".to_vec());
        assert_eq!(models, vec![b"{}".to_vec()]);
    }

    #[test]
    fn crlf_model_line_keeps_the_carriage_return() {
        let (_out, models) = scan_all(b"__harness_model__{}\r\n");
        assert_eq!(models, vec![b"{}\r".to_vec()]);
    }

    #[test]
    fn immediate_newline_after_marker_is_an_empty_model_line() {
        let (_out, models) = scan_all(b"__harness_model__\n");
        assert_eq!(models, vec![Vec::<u8>::new()]);
    }

    #[test]
    fn oversized_model_line_overflows() {
        let mut input = b"__harness_model__".to_vec();
        input.extend(std::iter::repeat(b'x').take(MAX_MODEL_LINE + 1));
        let (out, models) = scan_all(&input);
        assert!(out.is_empty());
        assert!(models.is_empty());
    }

    #[test]
    fn mid_line_marker_is_not_captured_app_startswith_parity() {
        // The app checks startsWith(HARNESS_MODEL_PREFIX) — a marker in
        // the MIDDLE of a line is an ordinary shell command there, and the
        // Rust scanner must agree.
        let (out, models) = scan_all(b"echo; __harness_model__{}\n");
        assert_eq!(out, b"echo; __harness_model__{}\n".to_vec());
        assert!(models.is_empty());
    }

    #[test]
    fn marker_match_resumes_after_a_newline() {
        // A line-start marker after an ordinary command still captures.
        let (out, models) = scan_all(b"id\n__harness_model__{}\n");
        assert_eq!(out, b"id\n".to_vec());
        assert_eq!(models, vec![b"{}".to_vec()]);
    }

    /// Feed `input` through a LineGuard with a live outbound channel;
    /// returns (forwarded bytes, refusal frames seen).
    fn guard_all(input: &[u8]) -> (Vec<u8>, Vec<String>) {
        // The pump→collect→drain window holds a live pending in the
        // GLOBAL queue — serialize against every other queue-holding
        // test (a foreign drain inserts a denial frame into this
        // channel; seen live in CI run 46186712179).
        let _queue = crate::approvals::test_support::queue_lock();
        let (tx, rx) = sync_channel::<Outbound>(64);
        let (stdin_tx, _stdin_rx) = sync_channel::<Vec<u8>>(16);
        let mut guard = LineGuard::new(b"sid".to_vec(), tx.clone(), stdin_tx);
        let mut forwarded = Vec::new();
        for &byte in input {
            match guard.feed(byte) {
                GuardScan::Hold => {}
                GuardScan::Forward(data) => forwarded.extend_from_slice(&data),
                GuardScan::Refused => {}
            }
        }
        drop(tx);
        let mut refusals = Vec::new();
        while let Ok((_, frame)) = rx.try_recv() {
            if let Inner::Stderr { d } = frame {
                // `d` is base64 on the wire (proto.rs) — decode for asserts.
                if let Some(bytes) = crate::proto::b64d(&d) {
                    refusals.push(String::from_utf8_lossy(&bytes).to_string());
                }
            }
        }
        // Guard tests create REAL pendings in the global queue — clean up
        // so parallel tests never see each other's held lines.
        crate::approvals::test_support::deny_all_for_tests();
        (forwarded, refusals)
    }

    #[test]
    fn safe_line_forwards_verbatim() {
        let (forwarded, refusals) = guard_all(b"getprop ro.product.model\n");
        assert_eq!(forwarded, b"getprop ro.product.model\n".to_vec());
        assert!(refusals.is_empty());
    }

    #[test]
    fn destructive_line_is_refused_not_forwarded() {
        let (forwarded, refusals) = guard_all(b"pm clear com.example\n");
        assert!(forwarded.is_empty());
        assert_eq!(refusals.len(), 1);
        assert!(refusals[0].contains("blocked by on-device CommandGuard (risk: DESTRUCTIVE)"));
    }

    #[test]
    fn caution_is_held_pending_for_the_device_holder() {
        // v26.12.1: an uncovered CAUTION line is no longer refused — it
        // is held PENDING (approvals.rs) and the client gets the note.
        let (forwarded, refusals) = guard_all(b"reboot\n");
        assert!(forwarded.is_empty());
        assert_eq!(refusals.len(), 1);
        assert!(refusals[0].contains("approval required"));
        assert!(refusals[0].contains("risk CAUTION"));
        assert!(refusals[0].contains("the device holder decides on the phone"));
    }

    #[test]
    fn refusal_keeps_the_session_alive_for_later_lines() {
        // The app refuses one line and the session continues; a SAFE line
        // afterwards still forwards.
        let (forwarded, refusals) = guard_all(b"rm -rf /data\nid\n");
        assert_eq!(forwarded, b"id\n".to_vec());
        assert_eq!(refusals.len(), 1);
    }

    #[test]
    fn crlf_lines_forward_with_both_terminators() {
        let (forwarded, refusals) = guard_all(b"id\r\n");
        assert_eq!(forwarded, b"id\r\n".to_vec());
        assert!(refusals.is_empty());
    }

    #[test]
    fn bare_cr_terminates_a_line_like_a_netcat_enter() {
        let (forwarded, refusals) = guard_all(b"id\r");
        assert_eq!(forwarded, b"id\r".to_vec());
        assert!(refusals.is_empty());
    }

    #[test]
    fn control_byte_switches_to_raw_mode_and_flushes() {
        // Ctrl+C after typed text: the buffered bytes flush unguarded and
        // the session goes raw (subsequent destructive text flows through
        // — documented escape hatch, audit-logged in production).
        let (forwarded, _) = guard_all(b"ls\x03rm -rf /data\n");
        assert_eq!(forwarded, b"ls\x03rm -rf /data\n".to_vec());
    }

    #[test]
    fn empty_line_forwards_as_safe() {
        let (forwarded, refusals) = guard_all(b"\n");
        assert_eq!(forwarded, b"\n".to_vec());
        assert!(refusals.is_empty());
    }
}

fn pump_loop(
    mut reader: impl std::io::Read,
    sid: &[u8],
    tx: &SyncSender<Outbound>,
    is_err: bool,
    done: &AtomicBool,
) {
    let mut buf = [0u8; crate::proto::MAX_INNER_CHUNK];
    loop {
        match reader.read(&mut buf) {
            Ok(0) => break, // EOF — the shell exited
            Ok(n) => {
                let frame = if is_err { Inner::stderr(&buf[..n]) } else { Inner::stdout(&buf[..n]) };
                if tx.send((sid.to_vec(), frame)).is_err() {
                    break; // daemon WS pump thread gone (tunnel dropped)
                }
            }
            Err(_) if done.load(Ordering::Relaxed) => break,
            Err(_) => break, // read error: end the pump; watchdog reaps
        }
    }
}
