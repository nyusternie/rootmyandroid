//! src/commands.rs — the device-execution-rail CONSUMER (owner order
//! 2026-12-19: "complete the harness, A-S-A-P"). The device half of
//! AUTOMATED mode's READ STATE → RUN → VERIFY → ADVANCE loop: the server
//! queues the Elder plan window as a `run` command; the daemon CLAIMS it
//! from its heartbeat response (the 60 s /harness/heartbeat poll already
//! runs — src/heartbeat.rs; `pending_commands` is a backward-compatible
//! wire addition) and posts the result to
//! `POST /v1/relay/commands/complete`.
//!
//! Wire contract (verified at the api lane's source, relay-commands.js +
//! index.js handleRelayCommandComplete, 2026-12-19):
//!   CLAIM    heartbeat response carries
//!            `pending_commands: [{id, kind, payload, expires_ts}]`
//!            (batch <= 5; payload <= 16 KiB; only kind `run` is queued
//!            today). Expired QUEUED rows are reaped server-side on the
//!            same pass — the daemon needs no new polling loop.
//!   COMPLETE `POST /v1/relay/commands/complete`
//!            `{account_number, device_id, command_id, ok, result}`
//!            (result <= 16 KiB; `ok: false` marks a failed run;
//!            idempotent per command). Same IP-budget idiom as the
//!            heartbeat — the 16-digit account number is the only secret.
//!
//! Device-side rules (the launch-map contract, docs/
//! HANDOFF-2026-12-19-LAUNCH-MAP-AND-UNBLOCKS.md §command-consumer):
//!   - EVERY claimed line passes guard::decision_for FIRST (fail-closed).
//!   - v1 execution posture: SAFE lines execute as one-shot
//!     `sh -c` runs at rootzd's own uid (root on rooted phones); gated
//!     lines (CAUTION/DANGEROUS/DESTRUCTIVE) are NEVER executed by the
//!     background rail — the DEVICE HOLDER decides on the phone, and a
//!     heartbeat thread holds for no tap. They are refused-and-reported:
//!     the result names the risk so the Elder's verify leg re-plans and
//!     the holder can grant interactively on the live relay session.
//!     DESTRUCTIVE is never approvable anywhere (standing ruling).
//!   - Plan-window extraction is FAIL-CLOSED: only fenced ``` block
//!     lines and single-backtick `code spans` are command candidates —
//!     the Elder plan window is free text ("terse, numbered execution
//!     plan", the api lane's PLANNING_SUFFIX) and PROSE NEVER EXECUTES.
//!     Steps that are not machine-extractable are simply not run; the
//!     assembled result reports exactly what ran, so the verify leg
//!     sees the truth.
//!   - Every guard decision and every completion is audit-logged
//!     (audit::event — $STATE_DIR/audit.log).
//!   - Nothing here is fatal to the heartbeat loop: a malformed
//!     response, an unsupported kind, an expired command, or a network
//!     failure logs and moves on.

use serde_json::{json, Value};
use std::io::Read;
use std::time::Duration;

/// Cap a String at `cap` bytes WITHOUT panicking on a UTF-8 char
/// boundary — plain truncate() panics on multibyte output from sh. The
/// boundary is walked back to the nearest whole character.
fn truncate_utf8(text: &mut String, cap: usize) {
    if text.len() <= cap {
        return;
    }
    let mut end = cap;
    while end > 0 && !text.is_char_boundary(end) {
        end -= 1;
    }
    text.truncate(end);
}

/// Claim batch + payload caps mirror the server (relay-commands.js).
pub const MAX_PAYLOAD_BYTES: usize = 16 * 1024;
pub const MAX_RESULT_BYTES: usize = 16 * 1024;
/// We assemble under the wire cap so the envelope never bounces.
const RESULT_ASSEMBLY_CAP: usize = 15 * 1024;
const PER_LINE_OUTPUT_CAP: usize = 2 * 1024;
const MAX_EXTRACTED_LINES: usize = 20;
const LINE_EXEC_TIMEOUT_SECS: u64 = 30;

pub struct PendingCommand {
    pub id: i64,
    pub kind: String,
    pub payload: String,
    pub expires_ts: i64,
}

/// Parse the claimed commands out of a heartbeat response body. Never
/// fails: a non-object, a missing `pending_commands`, or malformed
/// entries are skipped — the loop must survive any response shape.
pub fn parse_pending(body: &Value) -> Vec<PendingCommand> {
    let Some(entries) = body.get("pending_commands").and_then(|v| v.as_array()) else {
        return Vec::new();
    };
    entries
        .iter()
        .filter_map(|entry| {
            let id = entry.get("id")?.as_i64()?;
            if id <= 0 {
                return None;
            }
            let kind = entry.get("kind")?.as_str()?.to_string();
            let payload = entry
                .get("payload")
                .and_then(|v| v.as_str())
                .unwrap_or("")
                .to_string();
            if payload.len() > MAX_PAYLOAD_BYTES {
                return None; // the server never queues oversize payloads
            }
            let expires_ts = entry
                .get("expires_ts")
                .and_then(|v| v.as_i64())
                .unwrap_or(0);
            Some(PendingCommand { id, kind, payload, expires_ts })
        })
        .collect()
}

/// Extract command candidates from the Elder plan window: the lines of
/// fenced ``` blocks, plus single-backtick `code spans`, in order, one
/// candidate each, trimmed, non-empty, capped at MAX_EXTRACTED_LINES.
/// Prose NEVER executes — anything outside a fence or a code span is not
/// a command candidate.
pub fn extract_command_lines(plan: &str) -> Vec<String> {
    let mut lines: Vec<String> = Vec::new();
    let mut in_fence = false;
    for raw in plan.lines() {
        let trimmed = raw.trim();
        if trimmed.starts_with("```") {
            in_fence = !in_fence;
            continue;
        }
        if in_fence {
            if !trimmed.is_empty() && lines.len() < MAX_EXTRACTED_LINES {
                lines.push(trimmed.to_string());
            }
            continue;
        }
        // Code spans: every `...` run in a prose line is one candidate.
        let mut rest = raw;
        while lines.len() < MAX_EXTRACTED_LINES {
            let Some(open) = rest.find('`') else { break };
            let after = &rest[open + 1..];
            let Some(close) = after.find('`') else { break };
            let candidate = after[..close].trim();
            if !candidate.is_empty() {
                lines.push(candidate.to_string());
            }
            rest = &after[close + 1..];
        }
    }
    lines
}

pub struct LineOutcome {
    pub line: String,
    /// SAFE | CAUTION | DANGEROUS | DESTRUCTIVE — the guard's label.
    /// FORM — the canonical-form gate refused the line BEFORE the guard
    /// (non-canonical text; see [line_is_canonical]).
    pub risk: &'static str,
    pub executed: bool,
    pub output: String,
}

/// The canonical-form gate (2026-12-20 queued-command proof, attempt 1
/// — CO-SIGN-2026-12-20-queued-command-proof.md §2): the api lane's
/// manual insert carried literal `\n` sequences and the MANGLED
/// `pm disable-user` line slipped past the guard's pattern match into
/// execution (it failed only because the mangled args were garbage —
/// no harm, but the evasion class is real). The AUTONOMOUS rail is
/// narrower than the interactive terminal — no holder is watching it —
/// so an extracted line that is not clean, plain, printable command
/// text is NEVER executed, regardless of the guard verdict: backslash
/// sequences (the observed evasion artifact) and control bytes are
/// refused outright, reported honestly, and the verify leg re-plans.
/// The Elder's plan-window commands are machine-generated and clean —
/// a mangled line is never legitimate on this rail. The interactive
/// terminal keeps its ruled SAFE fall-through with the holder
/// watching; only the rail is fail-closed on form.
pub fn line_is_canonical(line: &str) -> bool {
    !line.contains('\\') && line.chars().all(|c| !c.is_control())
}

/// Run ONE extracted line through the standing choke point: the
/// canonical-form gate FIRST (autonomous-rail evasion defense), then
/// guard::decision_for (fail-closed); SAFE executes as a one-shot
/// `sh -c` with a bounded wait; gated lines are refused without
/// execution (the holder decides on the phone — never a background
/// auto-run). Never panics, never blocks past LINE_EXEC_TIMEOUT_SECS.
pub fn execute_line(line: &str) -> LineOutcome {
    if !line_is_canonical(line) {
        crate::audit::event(&format!("command rail REFUSED form (non-canonical) :: {}", line));
        return LineOutcome {
            line: line.to_string(),
            risk: "FORM",
            executed: false,
            output: String::new(),
        };
    }
    let decision = crate::guard::decision_for(line);
    let risk = decision.risk.label();
    if !decision.allow {
        crate::audit::event(&format!(
            "command rail REFUSED risk={} :: {}",
            risk, line
        ));
        return LineOutcome {
            line: line.to_string(),
            risk,
            executed: false,
            output: String::new(),
        };
    }
    crate::audit::event(&format!("command rail EXECUTE safe :: {}", line));
    let output = run_sh(line);
    LineOutcome { line: line.to_string(), risk, executed: true, output }
}

/// One-shot `sh -c` with a bounded wait: poll try_wait every 100 ms up
/// to LINE_EXEC_TIMEOUT_SECS, then kill. stdout+stderr are captured and
/// capped at PER_LINE_OUTPUT_CAP bytes (honest `…` truncation marker).
/// Runs at rootzd's own uid (root on rooted phones).
fn run_sh(line: &str) -> String {
    let mut child = match std::process::Command::new("sh")
        .arg("-c")
        .arg(line)
        .stdout(std::process::Stdio::piped())
        .stderr(std::process::Stdio::piped())
        .spawn()
    {
        Ok(child) => child,
        Err(e) => return format!("exit ? · sh spawn failed: {e}"),
    };
    let deadline = std::time::Instant::now() + Duration::from_secs(LINE_EXEC_TIMEOUT_SECS);
    let mut timed_out = false;
    loop {
        match child.try_wait() {
            Ok(Some(status)) => {
                // Byte reads + lossy UTF-8: sh output is arbitrary bytes;
                // read_to_string hard-fails on invalid UTF-8.
                let mut raw: Vec<u8> = Vec::new();
                if let Some(mut s) = child.stdout.take() {
                    let _ = s.take((PER_LINE_OUTPUT_CAP + 1) as u64).read_to_end(&mut raw);
                }
                if let Some(mut s) = child.stderr.take() {
                    let mut err_bytes: Vec<u8> = Vec::new();
                    let _ = s.take((PER_LINE_OUTPUT_CAP + 1) as u64).read_to_end(&mut err_bytes);
                    if !err_bytes.is_empty() {
                        raw.push(b'\n');
                        raw.extend_from_slice(&err_bytes);
                    }
                }
                let mut combined = format!(
                    "exit {} · {}",
                    status.code().unwrap_or(-1),
                    String::from_utf8_lossy(&raw).trim_end()
                );
                if combined.len() > PER_LINE_OUTPUT_CAP {
                    truncate_utf8(&mut combined, PER_LINE_OUTPUT_CAP);
                    combined.push_str(" …");
                }
                return combined;
            }
            Ok(None) => {
                if timed_out {
                    let _ = child.kill();
                    let _ = child.wait();
                    return format!("timed out after {LINE_EXEC_TIMEOUT_SECS}s (killed)");
                }
                if std::time::Instant::now() >= deadline {
                    timed_out = true; // one extra poll for the kill path
                }
                std::thread::sleep(Duration::from_millis(100));
            }
            Err(e) => return format!("exit ? · wait failed: {e}"),
        }
    }
}

/// Assemble the run report: one numbered block per line — the command,
/// then the outcome (exit + output excerpt, or the refusal with its risk
/// label). Capped at RESULT_ASSEMBLY_CAP bytes with an honest `…result
/// truncated` marker. `ok` is false ONLY when the executor itself could
/// not run (spawn failure on every line) — refusals and non-zero exits
/// are honest outcomes of a completed run.
pub fn assemble_result(outcomes: &[LineOutcome]) -> (bool, String) {
    let mut ok = false;
    let mut parts: Vec<String> = Vec::new();
    for (index, outcome) in outcomes.iter().enumerate() {
        let body = if outcome.executed {
            ok = true;
            outcome.output.clone()
        } else if outcome.risk == "FORM" {
            "REFUSED (non-canonical form) — the line carries backslash/control-byte artifacts that could evade the guard's pattern match; the background rail never executes non-canonical text".to_string()
        } else {
            format!(
                "REFUSED ({}) — needs the device holder's interactive approval; the background rail never auto-runs gated verbs",
                outcome.risk
            )
        };
        parts.push(format!("[{}] $ {}\n    → {}", index + 1, outcome.line, body));
    }
    let mut text = if parts.is_empty() {
        "no machine-extractable commands found in the plan window (only fenced ``` lines and `code spans` execute; prose never does)".to_string()
    } else {
        parts.join("\n")
    };
    if text.len() > RESULT_ASSEMBLY_CAP {
        truncate_utf8(&mut text, RESULT_ASSEMBLY_CAP);
        text.push_str("\n    …result truncated");
    }
    (ok, text)
}

/// Execute one claimed command's payload and produce the (ok, result)
/// pair — the pure core, offline-testable. `now_secs` gates expiry.
pub fn run_payload(payload: &str, now_secs: i64, expires_ts: i64) -> (bool, String) {
    if expires_ts > 0 && expires_ts <= now_secs {
        return (false, "command expired before execution".to_string());
    }
    let lines = extract_command_lines(payload);
    let mut outcomes: Vec<LineOutcome> = Vec::new();
    for line in &lines {
        outcomes.push(execute_line(line));
    }
    assemble_result(&outcomes)
}

/// The heartbeat hook: parse the claimed commands out of the response
/// body, run each, post the result. Nothing here is fatal — the
/// heartbeat loop survives every failure mode.
pub fn handle_pending(body: &Value, account: &str, device_id: &str, version: &str) {
    let commands = parse_pending(body);
    if commands.is_empty() {
        return;
    }
    eprintln!(
        "rootzd: command rail claimed {} command(s) from the heartbeat",
        commands.len()
    );
    let api_base = std::env::var("ROOTZD_API")
        .ok()
        .filter(|v| !v.is_empty())
        .unwrap_or_else(|| "https://rootmyandroid.com/v1".to_string());
    let now_secs = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_secs() as i64)
        .unwrap_or(0);
    for command in commands {
        let (ok, result) = if command.kind != "run" {
            (false, format!("unsupported command kind: {}", command.kind))
        } else {
            run_payload(&command.payload, now_secs, command.expires_ts)
        };
        crate::audit::event(&format!(
            "command rail complete id={} ok={} bytes={}",
            command.id,
            ok,
            result.len()
        ));
        let payload = json!({
            "account_number": account,
            "device_id": device_id,
            "command_id": command.id,
            "ok": ok,
            "result": result,
        });
        let agent = ureq::Agent::new_with_config(
            ureq::config::Config::builder()
                .timeout_global(Some(Duration::from_secs(15)))
                .build(),
        );
        let request = agent
            .post(format!("{api_base}/relay/commands/complete"))
            .header("User-Agent", format!("Rootz-rootzd/{version}"))
            .send_json(&payload);
        match request {
            Ok(response) if response.status() == 200 => {
                eprintln!("rootzd: command rail complete id={} posted (200)", command.id);
            }
            Ok(response) => {
                eprintln!(
                    "rootzd: command rail complete id={} rejected HTTP {}",
                    command.id,
                    response.status()
                );
            }
            Err(e) => {
                eprintln!("rootzd: command rail complete id={} network error: {e}", command.id);
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn fenced_block_lines_are_candidates_in_order() {
        let plan = "Plan:\n1. First read state.\n```\ngetprop ro.build.id\ngetprop ro.product.model\n```\n2. Then verify.";
        let lines = extract_command_lines(plan);
        assert_eq!(lines, vec!["getprop ro.build.id", "getprop ro.product.model"]);
    }

    #[test]
    fn code_spans_are_candidates_prose_is_not() {
        let plan = "Run `getprop ro.build.version.sdk` and note the value. Then reboot the device per the instructions.";
        let lines = extract_command_lines(plan);
        assert_eq!(lines, vec!["getprop ro.build.version.sdk"]);
    }

    #[test]
    fn mixed_fence_and_spans_keep_document_order() {
        let plan = "Start with `id`. Then:\n```\nuname -r\n```\nFinish with `uptime`.";
        let lines = extract_command_lines(plan);
        assert_eq!(lines, vec!["id", "uname -r", "uptime"]);
    }

    #[test]
    fn empty_and_prose_only_plans_extract_nothing() {
        assert!(extract_command_lines("").is_empty());
        assert!(extract_command_lines("Just prose, no code at all.").is_empty());
        assert!(extract_command_lines("```\n\n```").is_empty());
    }

    #[test]
    fn extraction_caps_at_twenty_lines() {
        let mut plan = String::new();
        for i in 0..30 {
            plan.push_str(&format!("```\necho {i}\n```\n"));
        }
        assert_eq!(extract_command_lines(&plan).len(), MAX_EXTRACTED_LINES);
    }

    #[test]
    fn unbalanced_backticks_do_not_panic_or_invent() {
        let lines = extract_command_lines("run `getprop and stop");
        assert!(lines.is_empty());
    }

    #[test]
    fn parse_pending_reads_a_full_heartbeat_body() {
        let body: Value = serde_json::from_str(
            r#"{"ok":true,"free":true,"pending_commands":[
                {"id":7,"kind":"run","payload":"`id`","expires_ts":1999999999}
            ]}"#,
        )
        .unwrap();
        let commands = parse_pending(&body);
        assert_eq!(commands.len(), 1);
        assert_eq!(commands[0].id, 7);
        assert_eq!(commands[0].kind, "run");
        assert_eq!(commands[0].payload, "`id`");
        assert_eq!(commands[0].expires_ts, 1999999999);
    }

    #[test]
    fn parse_pending_survives_every_bad_shape() {
        let empty: Value = serde_json::from_str(r#"{"ok":true}"#).unwrap();
        assert!(parse_pending(&empty).is_empty());
        let null = Value::Null;
        assert!(parse_pending(&null).is_empty());
        let malformed: Value = serde_json::from_str(
            r#"{"pending_commands":[
                {"kind":"run"},
                {"id":"not-a-number","kind":"run","payload":""},
                {"id":-3,"kind":"run","payload":"x","expires_ts":1},
                {"id":9,"payload":"no-kind","expires_ts":1}
            ]}"#,
        )
        .unwrap();
        assert!(parse_pending(&malformed).is_empty());
    }

    #[test]
    fn parse_pending_skips_oversize_payloads() {
        let huge = "x".repeat(MAX_PAYLOAD_BYTES + 1);
        let body: Value = serde_json::from_str(&format!(
            r#"{{"pending_commands":[{{"id":1,"kind":"run","payload":"{huge}","expires_ts":1}}]}}"#
        ))
        .unwrap();
        assert!(parse_pending(&body).is_empty());
    }

    #[test]
    fn safe_line_executes_and_reports_exit_code() {
        let outcome = execute_line("echo harness-ok");
        assert!(outcome.executed);
        assert_eq!(outcome.risk, "SAFE");
        assert!(outcome.output.contains("exit 0"), "got: {}", outcome.output);
        assert!(outcome.output.contains("harness-ok"));
    }

    #[test]
    fn gated_lines_are_refused_without_execution() {
        // DESTRUCTIVE: never approvable anywhere.
        let outcome = execute_line("pm clear com.some.app");
        assert!(!outcome.executed);
        assert_eq!(outcome.risk, "DESTRUCTIVE");
        // DANGEROUS: needs the holder; the background rail never runs it.
        let outcome = execute_line("iptables -L");
        assert!(!outcome.executed);
        assert_eq!(outcome.risk, "DANGEROUS");
    }

    #[test]
    fn canonical_form_gate_refuses_mangled_lines_before_the_guard() {
        // The 2026-12-20 attempt-1 artifact: literal \n-wrapped lines
        // slipped past the guard's pattern match into execution. The
        // rail now refuses any backslash-bearing or control-byte line
        // BEFORE the guard, regardless of what the guard would say.
        assert!(line_is_canonical("id"));
        assert!(line_is_canonical("getprop ro.product.model"));
        assert!(line_is_canonical("echo 'quoted argument'"));
        assert!(!line_is_canonical("\\nid\\n"));
        assert!(!line_is_canonical("\\npm disable-user --user 0 com.example.demosafe\\n"));
        assert!(!line_is_canonical("id\r")); // trailing CR
        assert!(!line_is_canonical("id\t--flag")); // raw tab
        assert!(!line_is_canonical("echo \u{0}x")); // NUL
        // The mangled DANGEROUS verb is refused on FORM before the guard
        // can misclassify it — the exact attempt-1 line.
        let outcome = execute_line("\\npm disable-user --user 0 com.example.demosafe\\n");
        assert!(!outcome.executed);
        assert_eq!(outcome.risk, "FORM");
    }

    #[test]
    fn assemble_reports_form_refusals_with_their_own_copy() {
        let outcomes = vec![LineOutcome {
            line: "\\npm disable-user\\n".to_string(),
            risk: "FORM",
            executed: false,
            output: String::new(),
        }];
        let (ok, text) = assemble_result(&outcomes);
        assert!(!ok);
        assert!(text.contains("REFUSED (non-canonical form)"));
        assert!(text.contains("never executes non-canonical text"));
    }

    #[test]
    fn assemble_reports_refusals_with_risk_labels() {
        let outcomes = vec![
            LineOutcome {
                line: "echo fine".to_string(),
                risk: "SAFE",
                executed: true,
                output: "exit 0 · fine".to_string(),
            },
            LineOutcome {
                line: "pm clear com.some.app".to_string(),
                risk: "DESTRUCTIVE",
                executed: false,
                output: String::new(),
            },
        ];
        let (ok, text) = assemble_result(&outcomes);
        assert!(ok);
        assert!(text.contains("echo fine"));
        assert!(text.contains("exit 0 · fine"));
        assert!(text.contains("REFUSED (DESTRUCTIVE)"));
        assert!(text.contains("device holder"));
    }

    #[test]
    fn assemble_ok_false_only_when_nothing_executed() {
        let outcomes = vec![LineOutcome {
            line: "pm clear com.some.app".to_string(),
            risk: "DESTRUCTIVE",
            executed: false,
            output: String::new(),
        }];
        let (ok, _) = assemble_result(&outcomes);
        assert!(!ok);
    }

    #[test]
    fn assemble_caps_honestly() {
        let outcomes: Vec<LineOutcome> = (0..40)
            .map(|i| LineOutcome {
                line: format!("echo line-{i} with a very long command tail repeated padding padding padding"),
                risk: "SAFE",
                executed: true,
                output: format!("exit 0 · output-{i} {}", "y".repeat(600)),
            })
            .collect();
        let (_, text) = assemble_result(&outcomes);
        assert!(text.len() <= RESULT_ASSEMBLY_CAP + 64);
        assert!(text.contains("…result truncated"));
    }

    #[test]
    fn empty_extraction_reports_honest_nothing_ran() {
        let (ok, text) = assemble_result(&[]);
        assert!(!ok);
        assert!(text.contains("no machine-extractable commands"));
    }

    #[test]
    fn truncate_utf8_never_panics_on_multibyte_output() {
        // A string of 4-byte chars truncated mid-character must walk
        // back, not panic.
        let mut text = "😀".repeat(600);
        truncate_utf8(&mut text, 100);
        assert!(text.len() <= 100);
        assert!(text.chars().all(|c| c != '\u{FFFD}'));
    }

    #[test]
    fn run_payload_gates_on_expiry() {
        let (ok, text) = run_payload("`id`", 100, 50);
        assert!(!ok);
        assert!(text.contains("expired before execution"));
    }

    #[test]
    fn run_payload_executes_a_fenced_plan() {
        let (ok, text) = run_payload("```\necho rail-live\n```", 0, 0);
        assert!(ok);
        assert!(text.contains("rail-live"));
        assert!(text.contains("exit 0"));
    }
}
