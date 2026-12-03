//! Component-level package control — the components manager's dedicated
//! rootzd operations (owner rulings 2026-12-04). Mirrors pkg.rs's
//! dedicated-op posture 1:1: THIS op is the holder's local writer (their
//! tap in the app UI is the confirmation); the raw `pm disable` /
//! `pm enable` verbs stay guarded on the relay lane (pm enable =
//! CAUTION, pm disable = DANGEROUS — CommandGuard.kt / guard.rs /
//! agent-demo.mjs, all 1:1).
//!
//! Boundary: family + framework + telephony components are refused
//! outright (1:1 with COMPONENT_NEVER_DISABLE in apps/android/apps.ts —
//! keep the mirrors in sync). SystemUI and the current launcher are
//! NOT refused here: the owner's critical warning list puts them behind
//! the app's explicit consequence warning instead. Enable is the
//! recovery path and is never refused (pkg.rs parity).
//!
//! Measured on redfin (Pixel 5, Android 14) 2026-12-04: component
//! enabled-state is signature|privileged — the SHELL tier (uid 2000)
//! gets a hard `SecurityException: Shell cannot change component
//! state`; only ROOT (uid 0) can toggle, which is why this op exists.
//! The pm receipt is `Component {pkg/class} new state: disabled`
//! (relayed verbatim to the caller).

use crate::audit;
use crate::pkg::NEVER_DISABLE_PKGS;

/// Components of these packages are never toggleable (framework +
/// telephony — disabling pieces can make the phone unbootable or break
/// calls). SystemUI is deliberately absent: the owner's warning list.
pub(crate) const COMPONENT_NEVER_SYSTEM: [&str; 2] = ["android", "com.android.phone"];

/// Component class-name charset: an optional leading '.' (the pm
/// in-package shorthand, measured resolving on redfin) followed by
/// Java class characters. No spaces, no slashes, no traversal — the
/// component rides as one argv to pm, and the boundary is enforced
/// here anyway (defense in depth).
pub(crate) fn valid_comp(c: &str) -> bool {
    let bytes = c.as_bytes();
    if bytes.is_empty() || bytes.len() > 200 {
        return false;
    }
    let (first, rest) = (bytes[0], &bytes[1..]);
    if first != b'.' && !first.is_ascii_alphanumeric() && first != b'_' {
        return false;
    }
    rest.iter().all(|&b| b.is_ascii_alphanumeric() || b == b'_' || b == b'.' || b == b'$')
}

/// The hard component boundary: family + framework + telephony.
pub(crate) fn never_toggle(pkg: &str) -> bool {
    NEVER_DISABLE_PKGS.contains(&pkg) || COMPONENT_NEVER_SYSTEM.contains(&pkg)
}

/// Run pm and relay its verdict line. Returns (ok, message).
fn run_pm(args: &[&str]) -> (bool, String) {
    match std::process::Command::new("pm").args(args).output() {
        Ok(o) => {
            let msg = String::from_utf8_lossy(&o.stdout).trim().to_string();
            (o.status.success(), msg)
        }
        Err(e) => (false, format!("pm failed to start: {e}")),
    }
}

fn set_state(pkg: &str, comp: &str, disable: bool) -> i32 {
    if !crate::apps::valid_pkg(pkg) {
        eprintln!("rootzd: invalid package name {pkg:?}");
        return 2;
    }
    if !valid_comp(comp) {
        eprintln!("rootzd: invalid component name {comp:?}");
        return 2;
    }
    if disable && never_toggle(pkg) {
        let why = if NEVER_DISABLE_PKGS.contains(&pkg) {
            "the Root My Android family"
        } else {
            "core system function (framework/telephony)"
        };
        eprintln!("rootzd: refusing to toggle component {comp:?} of {pkg} — {why} is never toggleable");
        return 1;
    }
    // Enable only ever re-enables a component (the recovery path); no
    // boundary — ENABLING must never be refused.
    let spec = format!("{pkg}/{comp}");
    let (ok, msg) = if disable {
        run_pm(&["disable", &spec])
    } else {
        run_pm(&["enable", &spec])
    };
    if !ok {
        eprintln!("rootzd: pm said: {msg}");
        return 1;
    }
    audit::event(&format!(
        "comp {} {pkg}/{comp}",
        if disable { "disable" } else { "enable" }
    ));
    println!("{msg}");
    0
}

/// `rootzd comp disable|enable <package> <component>` — local CLI
/// entry (main.rs).
pub fn cli(args: &[String]) -> i32 {
    let Some(op) = args.first() else {
        eprintln!("rootzd: comp needs disable|enable");
        return 2;
    };
    let (Some(pkg), Some(comp)) = (args.get(1), args.get(2)) else {
        eprintln!("rootzd: comp {op} needs a package and a component");
        return 2;
    };
    match op.as_str() {
        "disable" => set_state(pkg, comp, true),
        "enable" => set_state(pkg, comp, false),
        other => {
            eprintln!("rootzd: unknown comp op {other:?}");
            2
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn component_shorthand_and_full_names_validate() {
        // Measured forms from redfin 2026-12-04: the pm shorthand
        // '.BootCompletedReceiver' and full class names both resolve.
        assert!(valid_comp(".BootCompletedReceiver"));
        assert!(valid_comp("com.rootmyandroid.BootCompletedReceiver"));
        assert!(valid_comp("androidx.profileinstaller.ProfileInstallReceiver"));
        assert!(valid_comp("Outer$Inner"));
    }

    #[test]
    fn component_names_reject_injection_and_garbage() {
        assert!(!valid_comp(""));
        assert!(!valid_comp("A B"));
        assert!(!valid_comp("../x"));
        assert!(!valid_comp("a/b"));
        assert!(!valid_comp("-p"));
        assert!(!valid_comp(&"x".repeat(201)));
    }

    #[test]
    fn boundary_refuses_family_framework_telephony() {
        for pkg in [
            "com.rootmyandroid",
            "com.rootmyandroid.rootz",
            "android",
            "com.android.phone",
        ] {
            assert!(never_toggle(pkg), "{pkg} must be refused");
        }
    }

    #[test]
    fn boundary_allows_the_owner_warning_list_and_ordinary_apps() {
        // SystemUI + the launcher ride the app's consequence warning
        // instead of a rootzd refusal (owner ruling 2026-12-04).
        assert!(!never_toggle("com.android.systemui"));
        assert!(!never_toggle("com.google.android.apps.nexuslauncher"));
        assert!(!never_toggle("io.theficos.usuals"));
    }

    #[test]
    fn cli_demands_both_names() {
        let missing = Vec::new();
        assert_eq!(cli(&missing), 2);
        let no_comp = vec!["disable".to_string(), "com.example".to_string()];
        assert_eq!(cli(&no_comp), 2);
        let bad_op = vec!["explode".to_string(), "a".to_string(), "b".to_string()];
        assert_eq!(cli(&bad_op), 2);
    }
}
