//! src/harness.rs — the `__harness_model__` stdin extension
//! (docs/e2e-protocol.md §3.1) for the daemon: a two-way model chat with
//! the on-device llama-server, plus on-demand llama-server management.
//!
//! Owner rulings 2026-11-27/28:
//!   - The model is NOT loaded at boot. rootzd starts llama-server on the
//!     FIRST model request (cold load measured ~5-15 s warm on redfin;
//!     the start ceiling is 180 s), and it stays resident afterwards — no
//!     auto-stop in v1 (Android's own memory management may reap it under
//!     pressure; the next request restarts it, so `ensure_llama_running`
//!     is idempotent per request). The root tier can do this because it
//!     runs as uid 0; the Rootz app (unprivileged) can only READ the
//!     llama-server state, never start it.
//!   - Mirror the Rootz app daemon's execModel 1:1 (RelayDaemon.kt): the
//!     fixed system prompt, 1-20 messages, 4000-char per-message content
//!     cap, 12000-char prompt cap, temperature default 0.6 clamped to
//!     0.0-1.5, n_predict default 256 clamped to 16-512, cache_prompt,
//!     stop tokens. Exit codes: request problems exit{2}, model-server
//!     problems exit{1}, success exit{0} (session.rs maps them).
//!
//! HTTP is plaintext loopback only (http://127.0.0.1:8399) — no TLS, no
//! off-device sockets. This is a protocol command, not a shell command:
//! no shell is executed for it and the model cannot run commands from
//! this chat.

use serde_json::Value;
use std::time::Duration;

/// e2e-protocol.md §3.1: the stdin line prefix intercepted BEFORE the shell
/// (session.rs routes it here; the rest of the line never reaches a shell).
pub const MARKER: &[u8] = b"__harness_model__";

const SYSTEM_PROMPT: &str = "You are the Rootz Agent on this Android device. Answer concisely and do not claim to have run commands. You may explain device evidence.";

// On-device llama-server layout (measured on redfin 2026-11-27; the bench
// scripts install here — HANDOFF-2026-11-12-on-device-agent-harness §3).
// The start command is byte-parity with the verified manual start:
// taskset ff (all 8 cores), 8 threads, ctx 4096, loopback bind.
const LLAMA_BIN: &str = "/data/local/tmp/llama/llama-server";
const LLAMA_MODEL: &str = "/data/local/tmp/llama/Qwen_Qwen3-4B-Instruct-2507-Q4_K_M.gguf";
const LLAMA_LOG: &str = "/data/local/tmp/llama/llama-server-rootzd.log";
const LLAMA_BASE: &str = "http://127.0.0.1:8399";
const START_TIMEOUT_SECS: u64 = 180;
const POLL_MS: u64 = 500;

// Caps — Kotlin parity (RelayDaemon.kt execModel).
const MAX_MESSAGES: usize = 20;
const CONTENT_CAP: usize = 4000;
const PROMPT_CAP: usize = 12000;

/// A validated model request, ready for /completion.
pub struct ModelRequest {
    pub prompt: String,
    pub temperature: f64,
    pub n_predict: i64,
}

/// Parse the JSON carried after the marker. `Err` carries the exact stderr
/// text the client sees; session.rs appends '\n' and exit{2} (Kotlin
/// parity: "invalid model request", "model request needs 1-20 messages",
/// "conversation too long — clear the chat and retry").
pub fn request_from_line(line: &[u8]) -> Result<ModelRequest, &'static str> {
    let text = std::str::from_utf8(line).map_err(|_| "invalid model request")?;
    // A trailing '\r' (CRLF senders) is JSON whitespace — serde accepts it,
    // matching the app daemon's line handling that strips one trailing '\r'.
    let value: Value = serde_json::from_str(text).map_err(|_| "invalid model request")?;
    let messages = value
        .get("messages")
        .and_then(|m| m.as_array())
        .ok_or("model request needs 1-20 messages")?;
    if messages.is_empty() || messages.len() > MAX_MESSAGES {
        return Err("model request needs 1-20 messages");
    }
    let mut prompt = String::new();
    prompt.push_str("<|im_start|>system\n");
    prompt.push_str(SYSTEM_PROMPT);
    prompt.push_str("\n<|im_end|>\n");
    for message in messages {
        // Kotlin parity: non-object entries are skipped (optJSONObject ?: continue).
        let Some(object) = message.as_object() else { continue };
        let role = if object.get("role").and_then(|r| r.as_str()) == Some("assistant") {
            "assistant"
        } else {
            "user"
        };
        let content: String = object
            .get("content")
            .and_then(|c| c.as_str())
            .unwrap_or("")
            .chars()
            .take(CONTENT_CAP)
            .collect();
        prompt.push_str("<|im_start|>");
        prompt.push_str(role);
        prompt.push('\n');
        prompt.push_str(&content);
        prompt.push_str("<|im_end|>\n");
    }
    prompt.push_str("<|im_start|>assistant\n");
    if prompt.chars().count() > PROMPT_CAP {
        return Err("conversation too long — clear the chat and retry");
    }
    let temperature = value
        .get("temperature")
        .and_then(|t| t.as_f64())
        .unwrap_or(0.6)
        .clamp(0.0, 1.5);
    let n_predict = value
        .get("n_predict")
        .and_then(|n| n.as_i64())
        .unwrap_or(256)
        .clamp(16, 512);
    Ok(ModelRequest { prompt, temperature, n_predict })
}

/// True when llama-server answers /health. Network errors (connection
/// refused while it is down, mid-start binds, etc.) are simply "not
/// healthy" — never a panic and never an off-device socket.
fn llama_healthy() -> bool {
    let agent = ureq::Agent::new_with_config(
        ureq::config::Config::builder()
            .timeout_global(Some(Duration::from_secs(2)))
            .build(),
    );
    agent.get(format!("{LLAMA_BASE}/health")).call().is_ok()
}

/// Ensure llama-server is running (owner ruling 2026-11-27: on demand, NOT
/// at boot). `progress` receives human-readable status lines — session.rs
/// forwards them to the client as stderr, so a cold load is visible instead
/// of a silent wait. Two racing requests may spawn two servers; the second
/// fails to bind 127.0.0.1:8399 and exits, and the poll below sees the
/// first one — harmless by construction.
pub fn ensure_llama_running(mut progress: impl FnMut(&str)) -> Result<(), String> {
    if llama_healthy() {
        return Ok(());
    }
    progress(&format!(
        "llama-server: starting on demand (cold model load — up to {START_TIMEOUT_SECS} s)"
    ));
    // The `sh -c '… &'` daemonizes: llama-server reparents to init and
    // SURVIVES rootzd restarts (owner intent: managed, but not tied to the
    // daemon's lifetime); its own log goes to the llama dir for diagnosis.
    let command = format!(
        "nohup taskset ff {LLAMA_BIN} -m {LLAMA_MODEL} -t 8 -c 4096 \
         --host 127.0.0.1 --port 8399 >{LLAMA_LOG} 2>&1 </dev/null &"
    );
    let spawned = std::process::Command::new("/system/bin/sh")
        .arg("-c")
        .arg(&command)
        .status();
    if let Err(e) = spawned {
        return Err(format!("llama-server spawn failed: {e}"));
    }
    let deadline = std::time::Instant::now() + Duration::from_secs(START_TIMEOUT_SECS);
    while std::time::Instant::now() < deadline {
        if llama_healthy() {
            return Ok(());
        }
        std::thread::sleep(Duration::from_millis(POLL_MS));
    }
    Err(format!(
        "llama-server did not become healthy within {START_TIMEOUT_SECS}s (see {LLAMA_LOG})"
    ))
}

/// One /completion call (Kotlin httpPostJson parity: single non-streaming
/// POST, whole body read — the app's readTimeout is 300 s).
pub fn complete(request: &ModelRequest) -> Result<String, String> {
    let agent = ureq::Agent::new_with_config(
        ureq::config::Config::builder()
            .timeout_global(Some(Duration::from_secs(300)))
            .build(),
    );
    let body = serde_json::json!({
        "prompt": request.prompt,
        "temperature": request.temperature,
        "n_predict": request.n_predict,
        "cache_prompt": true,
        "stop": ["<|im_end|>", "\nuser:", "\nassistant:"],
    });
    let mut response = agent
        .post(format!("{LLAMA_BASE}/completion"))
        .send_json(body)
        .map_err(|e| format!("model server error: {e}"))?;
    let parsed: Value = response
        .body_mut()
        .read_json()
        .map_err(|e| format!("model server error: {e}"))?;
    Ok(parsed
        .get("content")
        .and_then(|c| c.as_str())
        .unwrap_or("")
        .to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn marker_constant_matches_the_protocol() {
        assert_eq!(MARKER, b"__harness_model__");
    }

    #[test]
    fn minimal_request_builds_the_chatml_prompt() {
        let request =
            request_from_line(br#"{"messages":[{"role":"user","content":"hi"}]}"#).unwrap();
        assert_eq!(
            request.prompt,
            "<|im_start|>system\nYou are the Rootz Agent on this Android device. Answer concisely and do not claim to have run commands. You may explain device evidence.\n<|im_end|>\n<|im_start|>user\nhi<|im_end|>\n<|im_start|>assistant\n"
        );
        assert_eq!(request.temperature, 0.6);
        assert_eq!(request.n_predict, 256);
    }

    #[test]
    fn roles_map_only_assistant_verbatim() {
        // "system" and a missing role both become "user" (Kotlin parity).
        let line = br#"{"messages":[{"role":"assistant","content":"a"},{"role":"system","content":"s"},{"content":"u"}]}"#;
        let request = request_from_line(line).unwrap();
        assert!(request.prompt.contains("<|im_start|>assistant\na<|im_end|>"));
        assert!(request.prompt.contains("<|im_start|>user\ns<|im_end|>"));
        assert!(request.prompt.contains("<|im_start|>user\nu<|im_end|>"));
    }

    #[test]
    fn non_object_message_entries_are_skipped() {
        let line = br#"{"messages":[{"content":"a"},"junk",{"content":"b"}]}"#;
        let request = request_from_line(line).unwrap();
        assert!(request.prompt.contains("<|im_start|>user\na<|im_end|>"));
        assert!(request.prompt.contains("<|im_start|>user\nb<|im_end|>"));
    }

    #[test]
    fn message_count_bounds() {
        for bad in [0usize, 21] {
            let messages: Vec<String> = (0..bad)
                .map(|i| format!(r#"{{"content":"m{i}"}}"#))
                .collect();
            let line = format!(r#"{{"messages":[{}]}}"#, messages.join(","));
            assert_eq!(
                request_from_line(line.as_bytes()).err(),
                Some("model request needs 1-20 messages")
            );
        }
        let twenty: Vec<String> = (0..20)
            .map(|_| r#"{"content":"m"}"#.to_string())
            .collect();
        let line = format!(r#"{{"messages":[{}]}}"#, twenty.join(","));
        assert!(request_from_line(line.as_bytes()).is_ok());
    }

    #[test]
    fn content_caps_at_4000_chars() {
        let long = "x".repeat(4100);
        let line = format!(r#"{{"messages":[{{"content":"{long}"}}]}}"#);
        let request = request_from_line(line.as_bytes()).unwrap();
        // Exact expected prompt: the turn carries exactly the first 4000
        // x's (the system prompt's own 'x' in "explain" is accounted for
        // by building the expectation from the same constant).
        let expected = format!(
            "<|im_start|>system\n{SYSTEM_PROMPT}\n<|im_end|>\n<|im_start|>user\n{}<|im_end|>\n<|im_start|>assistant\n",
            "x".repeat(4000)
        );
        assert_eq!(request.prompt, expected);
    }

    #[test]
    fn prompt_over_12000_chars_is_refused() {
        let twenty: Vec<String> = (0..20)
            .map(|_| format!(r#"{{"content":"{}"}}"#, "y".repeat(1000)))
            .collect();
        let line = format!(r#"{{"messages":[{}]}}"#, twenty.join(","));
        assert_eq!(
            request_from_line(line.as_bytes()).err(),
            Some("conversation too long — clear the chat and retry")
        );
    }

    #[test]
    fn invalid_json_and_missing_messages_are_request_errors() {
        assert_eq!(request_from_line(b"not json").err(), Some("invalid model request"));
        assert_eq!(request_from_line(b"").err(), Some("invalid model request"));
        assert_eq!(
            request_from_line(br#"{"messages":"nope"}"#).err(),
            Some("model request needs 1-20 messages")
        );
        assert_eq!(
            request_from_line(br#"{"messages":[]}"#).err(),
            Some("model request needs 1-20 messages")
        );
    }

    #[test]
    fn temperature_and_n_predict_clamp_like_the_app() {
        let line = br#"{"messages":[{"content":"x"}],"temperature":9.0,"n_predict":1}"#;
        let request = request_from_line(line).unwrap();
        assert_eq!(request.temperature, 1.5);
        assert_eq!(request.n_predict, 16);
        let line = br#"{"messages":[{"content":"x"}],"temperature":-3.0,"n_predict":9999}"#;
        let request = request_from_line(line).unwrap();
        assert_eq!(request.temperature, 0.0);
        assert_eq!(request.n_predict, 512);
        // Uncoercible values fall back to the defaults (Kotlin optDouble/optInt).
        let line = br#"{"messages":[{"content":"x"}],"temperature":"hot","n_predict":"lots"}"#;
        let request = request_from_line(line).unwrap();
        assert_eq!(request.temperature, 0.6);
        assert_eq!(request.n_predict, 256);
    }

    #[test]
    fn json_null_content_becomes_empty_string() {
        let line = br#"{"messages":[{"content":null}]}"#;
        let request = request_from_line(line).unwrap();
        assert!(request.prompt.contains("<|im_start|>user\n<|im_end|>"));
    }

    #[test]
    fn trailing_carriage_return_is_json_whitespace() {
        let request = request_from_line(b"{\"messages\":[{\"content\":\"c\"}]}\r").unwrap();
        assert!(request.prompt.contains("<|im_start|>user\nc<|im_end|>"));
    }
}
