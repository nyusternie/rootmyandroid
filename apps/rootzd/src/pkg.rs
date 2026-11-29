//! Package state control — `rootzd pkg disable|enable|stop <package>`
//! (owner order 2026-11-28: Firewall and Package Control — the Package
//! Control half; `stop` = `am force-stop`, added by owner approval
//! 2026-11-29 after the de1984 + Inure reviews). LOCAL ONLY, root tier: `pm disable-user` / `pm enable` are
//! DANGEROUS verbs in CommandGuard — raw lines never run from the relay
//! lane; this dedicated operation is the single boundary-checked writer,
//! invoked by the MAIN app through `su -c rootzd …` with the holder's
//! explicit tap in the app UI.
//!
//! Boundary (the 2026-10-19 launcher incident rule: a launcher pm
//! operation destroyed the user's home-screen layout — never again):
//! the operation REFUSES the Root My Android package family (the app
//! UI itself — disabling it would strand the phone with no re-enable
//! surface), the currently resolved DEFAULT LAUNCHER (disabling it
//! kills home-screen rendering — a visible brick until pm enable), and
//! the core system trio `android` (the framework), `com.android.systemui`
//! (status bar + navigation) and `com.android.phone` (telephony). A
//! `--force` escape does NOT exist on purpose.
//!
//! Measured on redfin (Pixel 5, Android 14) 2026-11-28:
//!   • `pm disable-user --user 0 com.android.egg` →
//!     "Package com.android.egg new state: disabled-user" and the
//!     package appears in `pm list packages -d`; `pm enable` restores
//!     ("new state: enabled", gone from -d). Fully reversible.
//!   • Launcher resolution — the exact output shape of
//!     `cmd package resolve-activity --brief -a android.intent.action.MAIN
//!     -c android.intent.category.HOME`:
//!     "priority=0 preferredOrder=0 match=0x108000 specificIndex=-1 isDefault=true\n
//!      com.google.android.apps.nexuslauncher/.NexusLauncherActivity"
//!     → launcher package = second line, component before the '/'.
//!
//! Both ops append to $STATE_DIR/audit.log (audit::event) — state-changing
//! local holder actions deserve the same trail as relay decisions.

use std::process::Command;

use crate::audit;

/// Hardcoded never-disable set. The launcher is resolved live (see
/// `launcher_package`) because the default home app can change.
pub(crate) const NEVER_DISABLE_PKGS: [&str; 4] = [
    "com.rootmyandroid",
    "com.rootmyandroid.preview",
    "com.rootmyandroid.guardian_angel",
    "com.rootmyandroid.rootz",
];

/// System trio: framework, UI, telephony. Disabling any of these
/// bricks core phone function — recoverable only from adb/root.
pub(crate) const NEVER_DISABLE_SYSTEM: [&str; 3] = [
    "android",
    "com.android.systemui",
    "com.android.phone",
];

/// Parse `cmd package resolve-activity --brief` output into the launcher
/// package. Fixture (redfin, measured 2026-11-28): a stats line, then the
/// ComponentName `<package>/<activity>`. The package is the part before
/// the first '/' on the LAST non-empty line.
pub(crate) fn parse_launcher(resolve_out: &str) -> Option<String> {
    let line = resolve_out
        .lines()
        .map(|l| l.trim())
        .filter(|l| !l.is_empty())
        .last()?;
    if line.starts_with("priority=") {
        return None; // no component line — resolution failed
    }
    let comp = line.split_whitespace().last()?;
    let pkg = comp.split('/').next()?;
    if pkg.is_empty() || !pkg.contains('.') {
        return None;
    }
    Some(pkg.to_string())
}

/// Resolve the current default launcher (HOME category) live.
fn launcher_package() -> Option<String> {
    let out = Command::new("cmd")
        .args([
            "package",
            "resolve-activity",
            "--brief",
            "-a",
            "android.intent.action.MAIN",
            "-c",
            "android.intent.category.HOME",
        ])
        .output()
        .ok()?;
    parse_launcher(&String::from_utf8_lossy(&out.stdout))
}

/// The full never-disable boundary.
pub(crate) fn never_disable(pkg: &str, launcher: Option<&str>) -> bool {
    NEVER_DISABLE_PKGS.contains(&pkg)
        || NEVER_DISABLE_SYSTEM.contains(&pkg)
        || launcher == Some(pkg)
}

/// Run pm and relay its verdict line. Returns (ok, message).
fn run_pm(args: &[&str]) -> (bool, String) {
    match Command::new("pm").args(args).output() {
        Ok(o) => {
            let msg = String::from_utf8_lossy(&o.stdout).trim().to_string();
            (o.status.success(), msg)
        }
        Err(e) => (false, format!("pm failed to start: {e}")),
    }
}

fn set_state(pkg: &str, disable: bool) -> i32 {
    if !crate::apps::valid_pkg(pkg) {
        eprintln!("rootzd: invalid package name {pkg:?}");
        return 2;
    }
    let launcher = launcher_package();
    if never_disable(pkg, launcher.as_deref()) {
        let why = if NEVER_DISABLE_PKGS.contains(&pkg) {
            "the Root My Android family"
        } else if NEVER_DISABLE_SYSTEM.contains(&pkg) {
            "core system function (framework/SystemUI/telephony)"
        } else {
            "the current default launcher"
        };
        eprintln!("rootzd: refusing to disable {pkg} — {why} is never disableable");
        return 1;
    }
    let (ok, msg) = if disable {
        run_pm(&["disable-user", "--user", "0", pkg])
    } else {
        // Enable only ever targets packages this op disabled (or any
        // disabled-user package the holder re-enables); no boundary —
        // ENABLING is the recovery path and must never be refused.
        run_pm(&["enable", pkg])
    };
    if !ok {
        eprintln!("rootzd: pm said: {msg}");
        return 1;
    }
    audit::event(&format!(
        "pkg {} {pkg}",
        if disable { "disable" } else { "enable" }
    ));
    println!("{msg}");
    0
}

/// `rootzd pkg stop <package>` — `am force-stop` (de1984 + Inure parity,
/// owner approval 2026-11-29). The raw `am force-stop` verb stays
/// DANGEROUS in the CommandGuard (relay lane: FORCE-KILLS the target,
/// unsaved state lost); THIS dedicated operation is the holder's local
/// writer, with the holder's tap in the app UI as the confirmation.
/// Same boundary as disable — force-stopping the family kills the very
/// UI surface mid-tap (a self-DoS), the system trio breaks
/// framework/SystemUI/telephony, and the launcher kills home rendering.
/// Measured on redfin 2026-11-29: tips app launched via monkey →
/// `am force-stop` rc 0 → process gone from ps (0 lines).
fn force_stop(pkg: &str) -> i32 {
    if !crate::apps::valid_pkg(pkg) {
        eprintln!("rootzd: invalid package name {pkg:?}");
        return 2;
    }
    let launcher = launcher_package();
    if never_disable(pkg, launcher.as_deref()) {
        let why = if NEVER_DISABLE_PKGS.contains(&pkg) {
            "the Root My Android family"
        } else if NEVER_DISABLE_SYSTEM.contains(&pkg) {
            "core system function (framework/SystemUI/telephony)"
        } else {
            "the current default launcher"
        };
        eprintln!("rootzd: refusing to force-stop {pkg} — {why} is never force-stoppable");
        return 1;
    }
    // `am force-stop` prints nothing on success; pm is not used here.
    let out = std::process::Command::new("am")
        .arg("force-stop")
        .arg(pkg)
        .output();
    let ok = match out {
        Ok(o) => o.status.success(),
        Err(e) => {
            eprintln!("rootzd: am failed to start: {e}");
            return 1;
        }
    };
    if !ok {
        eprintln!("rootzd: am force-stop failed for {pkg}");
        return 1;
    }
    audit::event(&format!("pkg stop {pkg}"));
    println!("{pkg} stopped");
    0
}

/// `rootzd pkg disable|enable|stop <package>` — local CLI entry (main.rs).
pub fn cli(args: &[String]) -> i32 {
    let Some(op) = args.first() else {
        eprintln!("rootzd: pkg needs disable|enable|stop");
        return 2;
    };
    let pkg = match args.get(1) {
        Some(p) => p,
        None => {
            eprintln!("rootzd: pkg {op} needs a package name");
            return 2;
        }
    };
    match op.as_str() {
        "disable" => set_state(pkg, true),
        "enable" => set_state(pkg, false),
        "stop" => force_stop(pkg),
        other => {
            eprintln!("rootzd: unknown pkg op {other:?}");
            2
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Verbatim capture from redfin 2026-11-28 (rule 3 — no invented
    /// formats). This is the exact bytes `cmd package resolve-activity
    /// --brief` printed for the HOME intent.
    const RESOLVE_FIXTURE: &str = "priority=0 preferredOrder=0 match=0x108000 specificIndex=-1 isDefault=true\ncom.google.android.apps.nexuslauncher/.NexusLauncherActivity\n";

    #[test]
    fn parse_launcher_redfin_fixture() {
        assert_eq!(
            parse_launcher(RESOLVE_FIXTURE),
            Some("com.google.android.apps.nexuslauncher".to_string())
        );
    }

    #[test]
    fn parse_launcher_edge_shapes() {
        // Trailing whitespace/newlines must not defeat the component line.
        // Real Android package names always contain a dot — the dotted
        // form parses, and the dot-less one is rejected below.
        assert_eq!(
            parse_launcher("priority=0 x=y\ncom.pkg/.Activity\n\n"),
            Some("com.pkg".to_string())
        );
        // Dot-less garbage on the component line must NOT become a launcher.
        assert_eq!(parse_launcher("priority=0 x=y\npkg/.Activity\n"), None);
        // Resolution with no component line → None (fail closed).
        assert_eq!(parse_launcher("priority=0 preferredOrder=0\n"), None);
        assert_eq!(parse_launcher(""), None);
        // A bare component line (brief mode already filters) still parses.
        assert_eq!(parse_launcher("com.foo/.Main"), Some("com.foo".to_string()));
        // Activity-less component (should not happen) → package anyway.
        assert_eq!(parse_launcher("priority=0 a=b\ncom.foo.bar\n"), Some("com.foo.bar".to_string()));
    }

    #[test]
    fn never_disable_boundary() {
        let launcher = Some("com.google.android.apps.nexuslauncher");
        // Family — disabling our own app strands the phone's UI surface.
        assert!(never_disable("com.rootmyandroid", launcher));
        assert!(never_disable("com.rootmyandroid.preview", launcher));
        assert!(never_disable("com.rootmyandroid.guardian_angel", launcher));
        assert!(never_disable("com.rootmyandroid.rootz", launcher));
        // Core system trio.
        assert!(never_disable("android", launcher));
        assert!(never_disable("com.android.systemui", launcher));
        assert!(never_disable("com.android.phone", launcher));
        // The resolved launcher — this exact rule is the 2026-10-19 lesson.
        assert!(never_disable("com.google.android.apps.nexuslauncher", launcher));
        // Everything else: the holder's choice, reversible via enable.
        assert!(!never_disable("com.android.egg", launcher));
        assert!(!never_disable("com.topjohnwu.magisk", launcher));
        // Launcher unresolved (extraordinary) — family+system still refuse.
        assert!(!never_disable("com.android.egg", None));
        assert!(never_disable("com.rootmyandroid", None));
    }
}
