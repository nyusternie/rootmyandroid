//! src/guard.rs — CommandGuard for the root tier: a 1:1 port of the Rootz
//! app's CommandGuard.kt (the Kotlin file is the SOURCE OF TRUTH; the
//! agent-demo driver mirrors it in JS — three implementations must stay in
//! sync deliberately). Public documentation: /command-guard.
//!
//! Repo rule 6 ("never wipe third-party app data; any wipe needs a
//! separate, explicit confirmation naming the exact consequence") enforced
//! inside the daemon as code. Design (from the 2026-11-10 ecosystem
//! review, recorded in CommandGuard.kt's header):
//!   - Per-command tri-state Allow / Ask / Deny; default ASK for anything
//!     known-risky.
//!   - Fail-closed on remote lanes: rootzd v1 has NO interactive approval
//!     surface, so both approval stores are EMPTY and every gated command
//!     is REFUSED with a stderr frame — exactly the app's relay-daemon
//!     behavior with empty stores (RelayDaemon.kt execLine).
//!   - Classification is conservative: only KNOWN-dangerous verbs are
//!     gated; unrecognized commands pass as SAFE (a terminal cannot
//!     enumerate the world, and nagging on every unknown command trains
//!     the user to dismiss dialogs).
//!
//! rootzd hooks the guard into the session stdin pump (session.rs): each
//! COMPLETE line is checked before it reaches the shell. Interactive
//! control input (Ctrl+C, escape sequences) switches the session to raw
//! mode — bytes then flow unexamined and the transition is audit-logged
//! (defense-in-depth for a persistent shell, documented honestly on
//! /command-guard; the app's one-shot line execution is the stronger
//! mode by construction).

/// Risk classes, ordered SAFE < CAUTION < DANGEROUS < DESTRUCTIVE.
#[derive(Debug, PartialEq, Eq, Clone, Copy, PartialOrd, Ord)]
pub enum Risk {
    Safe,
    Caution,
    Dangerous,
    Destructive,
}

impl Risk {
    pub fn label(self) -> &'static str {
        match self {
            Risk::Safe => "SAFE",
            Risk::Caution => "CAUTION",
            Risk::Dangerous => "DANGEROUS",
            Risk::Destructive => "DESTRUCTIVE",
        }
    }
}

/// One classified command segment (a single simple command after the
/// input is split on shell operators).
#[derive(Debug, PartialEq, Clone)]
pub struct Finding {
    pub segment: String,
    pub risk: Risk,
    /// Stable pattern key an approval store would remember — verb +
    /// gated subcommand/flag, never arguments.
    pub pattern_key: &'static str,
    /// Human-readable consequence (shown in the app's confirm dialog;
    /// rootzd sends it in the refusal stderr frame).
    pub reason: &'static str,
}

/// The guard's verdict for a whole input line.
#[derive(Debug)]
pub struct Decision {
    pub risk: Risk,
    pub allow: bool,
    pub needs_ask: bool,
    /// Whether an approval UI may offer "Always allow" (never for
    /// DESTRUCTIVE — wipes are re-confirmed every time).
    pub offer_always: bool,
    pub findings: Vec<Finding>,
}

/// Split a command line into simple commands on unquoted shell operators
/// (`;`, `&&`, `|`, `||`) — quotes are honored so `echo "a;b"` stays one
/// segment. Mirrors CommandGuard.kt splitSegments exactly (a single `&`
/// is NOT a split; `||` consumes both chars).
pub fn split_segments(cmd: &str) -> Vec<String> {
    let mut out: Vec<String> = Vec::new();
    let mut cur = String::new();
    let mut quote = '\0';
    let chars: Vec<char> = cmd.chars().collect();
    let mut i = 0;
    while i < chars.len() {
        let c = chars[i];
        if quote == '\0' && (c == '"' || c == '\'') {
            quote = c;
            cur.push(c);
        } else if quote != '\0' && c == quote {
            quote = '\0';
            cur.push(c);
        } else if quote == '\0' && (c == ';' || c == '|') {
            if !cur.trim().is_empty() {
                out.push(cur.trim().to_string());
            }
            cur.clear();
            if c == '|' && i + 1 < chars.len() && chars[i + 1] == '|' {
                i += 1; // skip the second char of "||"
            }
        } else if quote == '\0' && c == '&' && i + 1 < chars.len() && chars[i + 1] == '&' {
            if !cur.trim().is_empty() {
                out.push(cur.trim().to_string());
            }
            cur.clear();
            i += 1; // skip the second '&'
        } else {
            cur.push(c);
        }
        i += 1;
    }
    if !cur.trim().is_empty() {
        out.push(cur.trim().to_string());
    }
    out
}

fn is_env_assignment_start(s: &str) -> bool {
    // ^[A-Za-z_][A-Za-z0-9_]*=\S*\s+  — a leading NAME=value prefix.
    let bytes = s.as_bytes();
    let mut i = 0;
    if i >= bytes.len() || !(bytes[i] == b'_' || bytes[i].is_ascii_alphabetic()) {
        return false;
    }
    i += 1;
    while i < bytes.len() && (bytes[i] == b'_' || bytes[i].is_ascii_alphanumeric()) {
        i += 1;
    }
    if i >= bytes.len() || bytes[i] != b'=' {
        return false;
    }
    i += 1;
    while i < bytes.len() && !bytes[i].is_ascii_whitespace() {
        i += 1; // \S*
    }
    // \s+ — at least one whitespace must follow the value.
    i < bytes.len() && bytes[i].is_ascii_whitespace()
}

/// Strip leading environment assignments (`FOO=bar `) so the real verb is
/// classified; mirrors CommandGuard.kt stripEnvAssignments (loop, so
/// `A=1 B=2 cmd` strips both).
pub fn strip_env_assignments(segment: &str) -> String {
    let mut s = segment.to_string();
    while is_env_assignment_start(&s) {
        // Find the first whitespace run and skip it (the regex consumes
        // `NAME=value\s+` — the whole assignment AND one+ spaces).
        let bytes = s.as_bytes();
        let mut i = 0;
        while i < bytes.len() && !bytes[i].is_ascii_whitespace() {
            i += 1;
        }
        while i < bytes.len() && bytes[i].is_ascii_whitespace() {
            i += 1;
        }
        s = s[i..].to_string();
    }
    s
}

/// The gated-verb table. Order matters: the FIRST matching rule wins.
/// KEEP THIS LIST SMALL AND DELIBERATE — unknown verbs fall through to
/// SAFE by design (file header).
struct Rule {
    risk: Risk,
    pattern_key: &'static str,
    reason: &'static str,
    matches: fn(&[String], &str) -> bool,
}

fn tok<'a>(tokens: &'a [String], index: usize) -> &'a str {
    tokens.get(index).map(|s| s.as_str()).unwrap_or("")
}

const RULES: &[Rule] = &[
    // --- DESTRUCTIVE: irreversible data loss / device state (rule 6) ---
    Rule { risk: Risk::Destructive, pattern_key: "pm clear", reason: "ERASES all data of the target app (settings, accounts, files). This is a wipe.", matches: |t, v| v == "pm" && tok(t, 1) == "clear" },
    Rule { risk: Risk::Destructive, pattern_key: "pm uninstall", reason: "REMOVES the target app and its data from the device.", matches: |t, v| v == "pm" && tok(t, 1) == "uninstall" },
    Rule { risk: Risk::Destructive, pattern_key: "rm -r/-f", reason: "DELETES files with -r (recursive) and/or -f (forced, no prompts). Gone means gone.", matches: |t, v| v == "rm" && t.iter().skip(1).any(|a| a.starts_with('-') && (a.contains('r') || a.contains('R') || a.contains('f'))) },
    Rule { risk: Risk::Destructive, pattern_key: "dd of=", reason: "Raw block-level WRITE (of=). Can overwrite partitions and brick the device.", matches: |t, v| v == "dd" && t.iter().skip(1).any(|a| a.starts_with("of=")) },
    Rule { risk: Risk::Destructive, pattern_key: "mkfs", reason: "FORMATS a filesystem. Irreversible.", matches: |_, v| v.starts_with("mkfs") },
    Rule { risk: Risk::Destructive, pattern_key: "wipe", reason: "WIPES device data partitions.", matches: |_, v| v == "wipe" },
    Rule { risk: Risk::Destructive, pattern_key: "fastboot flash/unlock", reason: "Bootloader-level flash/unlock — out of scope for a shell terminal, and unlock WIPES the device.", matches: |_, v| v == "fastboot" },
    Rule { risk: Risk::Destructive, pattern_key: "recovery --wipe_data", reason: "Boots into recovery to WIPE user data.", matches: |t, v| v == "recovery" && t.iter().any(|a| a.contains("wipe")) },
    // The account-switch op wrapper (owner order 2026-12-20): a relay
    // operator re-marrying the daemon to THEIR account would hand them
    // the device's root lane — the takeover primitive. DESTRUCTIVE,
    // never approvable, exactly like the wipe class. The op itself runs
    // only through the 0600 approvals socket (root-only, account.rs).
    Rule { risk: Risk::Destructive, pattern_key: "rootzd account", reason: "RE-MARRIES the daemon to a different account — hands that account the device's root lane. Only the device holder switches accounts, locally.", matches: |t, v| v == "rootzd" && tok(t, 1) == "account" },
    // --- DANGEROUS: significant state change, recoverable but painful ---
    Rule { risk: Risk::Dangerous, pattern_key: "rm", reason: "DELETES the named file(s).", matches: |_, v| v == "rm" },
    Rule { risk: Risk::Dangerous, pattern_key: "am force-stop", reason: "FORCE-KILLS the target app. Unsaved state in it is lost.", matches: |t, v| v == "am" && tok(t, 1) == "force-stop" },
    Rule { risk: Risk::Dangerous, pattern_key: "pm disable-user", reason: "DISABLES the target app for this user — it vanishes from the launcher until re-enabled.", matches: |t, v| v == "pm" && (tok(t, 1) == "disable-user" || tok(t, 1) == "disable") },
    Rule { risk: Risk::Dangerous, pattern_key: "kill", reason: "SENDS a signal to a process — can kill apps or system services.", matches: |_, v| v == "kill" || v == "killall" || v == "pkill" },
    Rule { risk: Risk::Dangerous, pattern_key: "mount", reason: "MOUNTS/REMOUNTS a filesystem — system modification. (Bare `mount` with no arguments only lists mounts and is NOT gated.)", matches: |t, v| v == "mount" && t.len() > 1 },
    Rule { risk: Risk::Dangerous, pattern_key: "iptables", reason: "REWRITES the device firewall — a bad rule can cut the device's network. (Remembered for ALL rules if approved always.)", matches: |_, v| v == "iptables" },
    // Same ruling, same binary: on-device (redfin 2026-11-28) ip6tables is a
    // symlink to the same iptables v1.8.7 image. Unknown verbs fall to SAFE by
    // design, so without this rule the v6 stack would bypass the iptables ruling.
    Rule { risk: Risk::Dangerous, pattern_key: "ip6tables", reason: "REWRITES the device firewall (IPv6) — a bad rule can cut the device's network. (Remembered for ALL rules if approved always.)", matches: |_, v| v == "ip6tables" },
    // --- CAUTION: reversible, session-scoped approval is enough ---
    Rule { risk: Risk::Caution, pattern_key: "settings put", reason: "CHANGES a system setting (reversible by writing the old value back).", matches: |t, v| v == "settings" && tok(t, 1) == "put" },
    Rule { risk: Risk::Caution, pattern_key: "setprop", reason: "CHANGES a runtime system property.", matches: |_, v| v == "setprop" },
    Rule { risk: Risk::Caution, pattern_key: "device_config put", reason: "CHANGES a DeviceConfig flag.", matches: |t, v| v == "device_config" && (tok(t, 1) == "put" || tok(t, 1) == "delete") },
    Rule { risk: Risk::Caution, pattern_key: "appops set", reason: "CHANGES an AppOps permission for an app.", matches: |t, v| v == "appops" && tok(t, 1) == "set" },
    Rule { risk: Risk::Caution, pattern_key: "pm enable", reason: "RE-ENABLES a disabled app.", matches: |t, v| v == "pm" && tok(t, 1) == "enable" },
    Rule { risk: Risk::Caution, pattern_key: "pm suspend/trim", reason: "CHANGES package state (suspend/trim-caches).", matches: |t, v| v == "pm" && (tok(t, 1) == "suspend" || tok(t, 1) == "unsuspend" || tok(t, 1) == "trim-caches") },
    Rule { risk: Risk::Caution, pattern_key: "svc", reason: "TOGGLES radios/services (wifi, data, bluetooth…).", matches: |_, v| v == "svc" },
    // Radio/sensor toggles behind `cmd` service managers — the same class
    // of action as `svc`, gated the same way (owner ruling 2026-12-18).
    Rule { risk: Risk::Caution, pattern_key: "cmd sensor_privacy", reason: "TOGGLES the camera/microphone privacy switch — blocks or restores that sensor for every app on the device.", matches: |t, v| v == "cmd" && tok(t, 1) == "sensor_privacy" && (tok(t, 2) == "enable" || tok(t, 2) == "disable") },
    Rule { risk: Risk::Caution, pattern_key: "cmd nfc", reason: "TOGGLES the NFC radio on/off.", matches: |t, v| v == "cmd" && tok(t, 1) == "nfc" && (tok(t, 2) == "enable" || tok(t, 2) == "disable" || tok(t, 2) == "enable-nfc" || tok(t, 2) == "disable-nfc") },
    Rule { risk: Risk::Caution, pattern_key: "cmd power set-mode", reason: "TOGGLES the device power mode (battery saver).", matches: |t, v| v == "cmd" && tok(t, 1) == "power" && tok(t, 2) == "set-mode" },
    Rule { risk: Risk::Caution, pattern_key: "cmd connectivity airplane-mode", reason: "TOGGLES airplane mode — cuts every radio on the device.", matches: |t, v| v == "cmd" && tok(t, 1) == "connectivity" && tok(t, 2) == "airplane-mode" },
    // The rootzd privacy-op wrapper: without this rule a relay line
    // `rootzd privacy set …` would fall through to SAFE and toggle a
    // radio/SENSOR past the CAUTION rules above through this very
    // binary (the same wrapper bypass exists for other rootzd ops —
    // flagged to the owner; fixed here for privacy only). `status` is
    // a read and stays SAFE. (Owner ruling 2026-12-18: the toggle
    // commands are CAUTION-class on the relay lane — no detours.)
    Rule { risk: Risk::Caution, pattern_key: "rootzd privacy set", reason: "TOGGLES a radio/sensor through rootzd's privacy op (wifi, bluetooth, NFC, data, location, airplane, saver, camera, mic).", matches: |t, v| v == "rootzd" && tok(t, 1) == "privacy" && tok(t, 2) == "set" },
    Rule { risk: Risk::Caution, pattern_key: "reboot", reason: "REBOOTS the device (or into a named mode).", matches: |_, v| v == "reboot" },
    Rule { risk: Risk::Caution, pattern_key: "logcat -c", reason: "CLEARS the log buffer — destroys log evidence Rootz Pro Log Analysis relies on.", matches: |t, v| v == "logcat" && t.iter().skip(1).any(|a| a == "-c" || a == "--clear") },
    Rule { risk: Risk::Caution, pattern_key: "input", reason: "INJECTS keys/taps into the foreground app — acts on YOUR behalf in whatever is open.", matches: |_, v| v == "input" },
    Rule { risk: Risk::Caution, pattern_key: "su", reason: "REQUESTS privilege escalation — may trigger the device's root-manager prompt.", matches: |_, v| v == "su" },
    Rule { risk: Risk::Caution, pattern_key: "sh -c/script", reason: "RUNS an arbitrary script — the guard cannot see inside it.", matches: |_, v| v == "sh" || v == "bash" || v.ends_with(".sh") },
];

/// Classify one input line into per-segment findings. Empty input → no
/// findings (the caller treats that as SAFE).
pub fn classify(cmd: &str) -> Vec<Finding> {
    split_segments(cmd)
        .into_iter()
        .map(|raw| {
            let segment = strip_env_assignments(&raw);
            let tokens: Vec<String> = segment
                .split(|c: char| c.is_whitespace())
                .filter(|t| !t.is_empty())
                .map(|t| t.to_string())
                .collect();
            let verb = tokens.first().map(|s| s.to_lowercase()).unwrap_or_default();
            match RULES.iter().find(|rule| (rule.matches)(&tokens, &verb)) {
                Some(rule) => Finding {
                    segment,
                    risk: rule.risk,
                    pattern_key: rule.pattern_key,
                    reason: rule.reason,
                },
                None => Finding { segment, risk: Risk::Safe, pattern_key: "", reason: "" },
            }
        })
        .collect()
}

/// Pure decision, mirroring CommandGuard.kt decide() with the approval
/// sets as parameters. DESTRUCTIVE ignores the stores by construction —
/// wipes are re-confirmed every time, even if a buggy caller recorded
/// one. rootzd v1 passes EMPTY sets (fail-closed: no interactive
/// approval surface on the relay lane yet — the app's relay lane
/// behaves identically with empty stores).
pub fn decide(
    findings: &[Finding],
    session_approved: &std::collections::HashSet<&str>,
    always_approved: &std::collections::HashSet<&str>,
) -> Decision {
    let risk = findings.iter().map(|f| f.risk).max().unwrap_or(Risk::Safe);
    match risk {
        Risk::Safe => Decision { risk, allow: true, needs_ask: false, offer_always: false, findings: findings.to_vec() },
        Risk::Caution => {
            let covered = findings
                .iter()
                .filter(|f| f.risk == Risk::Caution)
                .all(|f| session_approved.contains(f.pattern_key) || always_approved.contains(f.pattern_key));
            Decision { risk, allow: covered, needs_ask: !covered, offer_always: true, findings: findings.to_vec() }
        }
        Risk::Dangerous => {
            let covered = findings
                .iter()
                .filter(|f| f.risk == Risk::Dangerous)
                .all(|f| always_approved.contains(f.pattern_key));
            Decision { risk, allow: covered, needs_ask: !covered, offer_always: true, findings: findings.to_vec() }
        }
        Risk::Destructive => Decision { risk, allow: false, needs_ask: true, offer_always: false, findings: findings.to_vec() },
    }
}

/// The rootzd verdict for one line: fail-closed decide() over empty
/// stores — SAFE passes, everything gated is refused (the interactive
/// approval flow is a later build for BOTH daemons).
pub fn decision_for(cmd: &str) -> Decision {
    let empty = std::collections::HashSet::new();
    decide(&classify(cmd), &empty, &empty)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn risk_of(cmd: &str) -> Risk {
        decision_for(cmd).risk
    }

    #[test]
    fn split_segments_honors_quotes_and_operators() {
        assert_eq!(split_segments("echo \"a;b\""), vec!["echo \"a;b\""]);
        // Kotlin splits on single '|' too (not just "||") — parity.
        assert_eq!(split_segments("a; b|c || d && e"), vec!["a", "b", "c", "d", "e"]);
        // A single & is NOT a split (Kotlin parity).
        assert_eq!(split_segments("rm x & sh"), vec!["rm x & sh"]);
        assert!(split_segments("   ").is_empty());
    }

    #[test]
    fn env_assignments_strip_to_the_real_verb() {
        assert_eq!(strip_env_assignments("FOO=bar cmd arg"), "cmd arg");
        assert_eq!(strip_env_assignments("A=1 B=2 cmd"), "cmd");
        assert_eq!(strip_env_assignments("cmd FOO=bar"), "cmd FOO=bar");
        assert_eq!(strip_env_assignments("X=1cmd"), "X=1cmd");
    }

    #[test]
    fn destructive_patterns_match() {
        for cmd in [
            "pm clear com.example",
            "pm uninstall com.example",
            "rm -rf /data/local/tmp/x",
            "rm -r /data/local/tmp/x",
            "dd if=/dev/zero of=/dev/block/sda",
            "mkfs.ext4 /dev/block/sda",
            "wipe data",
            "fastboot flashing unlock",
            "recovery --wipe_data",
            // The account-switch op wrapper (owner order 2026-12-20) —
            // never approvable on the relay lane: a remote re-marry is
            // the root-lane takeover primitive.
            "rootzd account 1234567890123456",
        ] {
            assert_eq!(risk_of(cmd), Risk::Destructive, "expected DESTRUCTIVE for {cmd}");
        }
    }

    #[test]
    fn rootzd_account_is_destructive_and_never_passable() {
        // decide() for DESTRUCTIVE: allow=false, offer_always=false — the
        // session layer refuses the line outright without ever registering
        // a pending (the stores are ignored by construction; the dd of=
        // test already proves that for the class). This pins the wrapper
        // verb specifically — the takeover primitive (owner order
        // 2026-12-20).
        let cmd = "rootzd account 1234567890123456";
        assert_eq!(risk_of(cmd), Risk::Destructive);
        let decision = crate::approvals::evaluate(cmd);
        assert!(!decision.allow, "DESTRUCTIVE never passes, stores or not");
        assert!(!decision.offer_always, "DESTRUCTIVE never offers an always-grant");
    }

    #[test]
    fn dangerous_patterns_match() {
        for cmd in [
            "rm /data/local/tmp/file",
            "am force-stop com.example",
            "pm disable-user --user 0 com.example",
            "kill 1234",
            "pkill foo",
            "mount -o remount,rw /",
            "iptables -A INPUT -j DROP",
            "iptables -t nat -F",
            "ip6tables -A OUTPUT -j REJECT",
            "ip6tables -F",
        ] {
            assert_eq!(risk_of(cmd), Risk::Dangerous, "expected DANGEROUS for {cmd}");
        }
        // Bare mount only lists — NOT gated (Kotlin parity).
        assert_eq!(risk_of("mount"), Risk::Safe);
    }

    #[test]
    fn caution_patterns_match() {
        for cmd in [
            "settings put global foo 1",
            "setprop ro.debuggable 1",
            "device_config put activity_manager max_phantom_procs 0",
            "appops set com.example READ_CONTACTS allow",
            "pm enable com.example",
            "pm trim-caches 1G",
            "svc wifi disable",
            "cmd sensor_privacy enable 0 camera",
            "cmd sensor_privacy disable 0 microphone",
            "cmd nfc disable",
            "cmd nfc enable-nfc",
            "cmd power set-mode 1",
            "cmd connectivity airplane-mode enable",
            "reboot",
            "logcat -c",
            "input keyevent 4",
            "su",
            "sh -c 'anything'",
            "./script.sh",
            "rootzd privacy set wifi off",
            "rootzd privacy set camera on",
        ] {
            assert_eq!(risk_of(cmd), Risk::Caution, "expected CAUTION for {cmd}");
        }
    }

    #[test]
    fn unknown_commands_pass_as_safe_by_design() {
        for cmd in ["getprop ro.product.model", "ls -la", "cat /proc/meminfo", "echo hi", "cmd notification post rootz hello", "rootzd privacy status", "rootzd apps"] {
            assert_eq!(risk_of(cmd), Risk::Safe, "expected SAFE for {cmd}");
        }
        assert_eq!(risk_of(""), Risk::Safe);
    }

    #[test]
    fn max_risk_segment_drives_the_verdict() {
        // A SAFE read piped into a DESTRUCTIVE verb: the whole line is
        // DESTRUCTIVE and refused.
        let decision = decision_for("cat x; pm clear com.example");
        assert_eq!(decision.risk, Risk::Destructive);
        assert!(!decision.allow);
        assert!(decision.needs_ask);
        assert!(!decision.offer_always);
    }

    #[test]
    fn fail_closed_with_empty_stores() {
        // SAFE passes even with empty stores...
        assert!(decision_for("getprop ro.product.model").allow);
        // ...and every gated class is refused (no interactive surface).
        for cmd in ["rm /data/local/tmp/f", "reboot", "pm clear com.example"] {
            assert!(!decision_for(cmd).allow, "expected refusal for {cmd}");
        }
    }

    #[test]
    fn approvals_cover_gated_classes_except_destructive() {
        use std::collections::HashSet;
        let session: HashSet<&str> = ["reboot"].into_iter().collect();
        let always: HashSet<&str> = ["rm"].into_iter().collect();
        assert!(decide(&classify("reboot"), &session, &always).allow);
        assert!(decide(&classify("rm x"), &session, &always).allow);
        // DESTRUCTIVE ignores the stores by construction.
        let mut bad: HashSet<&str> = HashSet::new();
        bad.insert("pm clear");
        let decision = decide(&classify("pm clear com.example"), &bad, &bad);
        assert!(!decision.allow);
        assert!(!decision.offer_always);
    }

    #[test]
    fn pattern_keys_remember_verbs_not_arguments() {
        let finding = classify("am force-stop com.anything")
            .into_iter()
            .find(|f| f.risk != Risk::Safe)
            .unwrap();
        assert_eq!(finding.pattern_key, "am force-stop");
    }
}
