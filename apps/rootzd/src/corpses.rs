//! CorpseFinder — `rootzd corpses` (owner order 2026-11-29, the fourth
//! of the next-build features, SD Maid CorpseFinder parity). LOCAL
//! ONLY, root tier, READ-ONLY: find leftover directories of apps that
//! are no longer installed and report them with sizes. v1 LIST ONLY —
//! no delete exists in this op at all (rule 6: never wipe third-party
//! app data; any future delete needs its own explicit owner scoping
//! and will be a separate op with an audit line).
//!
//! Measured on redfin (Pixel 5, Android 14) 2026-11-29:
//!   • /data/user/0 and /data/user_de/0: plain package-name dirs (one
//!     real corpse on this phone: com.google.android.trichromelibrary_
//!     567263633, 11 KiB in BOTH roots — the old Trichrome version left
//!     behind when Chrome updated; the textbook CorpseFinder case).
//!   • /data/app: two levels — `~~<b64>/` parents, inner dirs named
//!     `<pkg>-<b64url hash>==`. Android package names never contain
//!     `-`, so the package is everything before the FIRST dash; the
//!     hash itself may legally contain dashes (measured:
//!     com.google.android.trichromelibrary_567263633-h3JEXAY…).
//!   • /storage/emulated/0/Android/data: plain package dirs (no corpses
//!     here today); obb: empty. Both scopes are cheap to walk and exist
//!     for devices that use them.
//!   • /data/user/0 is read through /proc/1/root (the caller's su
//!     mount namespace sees an empty tree — apps.rs lesson); external
//!     storage is the opposite: plain path only, NOT /proc/1/root
//!     (cleanup.rs lesson).
//!
//! `corpses` emits JSON:
//!   {"corpses": [{"package": "…", "path": "…", "bytes": N,
//!                 "scope": "data"|"de"|"app"|"extdata"|"obb"}]}
//! Family packages are never reported (mirrors NEVER_BLOCK_PKGS) —
//! even a hypothetical uninstalled family dir stays out of the report.

use std::fs;

use crate::apps::valid_pkg;

/// The package scopes walked. `data`/`de`/`app` go through init's
/// namespace; the two external ones are plain paths (measured above).
const DATA_ROOT: &str = "/proc/1/root/data/user/0";
const DE_ROOT: &str = "/proc/1/root/data/user_de/0";
const APP_ROOT: &str = "/proc/1/root/data/app";
const EXT_DATA_ROOT: &str = "/storage/emulated/0/Android/data";
const EXT_OBB_ROOT: &str = "/storage/emulated/0/Android/obb";

/// Mirrors NEVER_BLOCK_PKGS (firewall.rs) / FAMILY_PACKAGES (apps.ts) —
/// the Root My Android family is never listed as a corpse.
const FAMILY_PKGS: [&str; 4] = [
    "com.rootmyandroid",
    "com.rootmyandroid.preview",
    "com.rootmyandroid.guardian_angel",
    "com.rootmyandroid.rootz",
];

/// One reported corpse.
struct Corpse {
    package: String,
    path: String,
    bytes: u64,
    scope: &'static str,
}

/// The package part of a /data/app inner dir name: everything before
/// the FIRST `-` (package names cannot contain `-`; the hash after it
/// may). Falls back to the whole name when there is no dash — the
/// valid_pkg gate filters whatever this returns.
pub(crate) fn package_part(dir_name: &str) -> &str {
    dir_name.split('-').next().unwrap_or(dir_name)
}

/// `pm list packages` → installed set ("package:xxx" lines).
fn installed_set() -> Option<std::collections::BTreeSet<String>> {
    let out = std::process::Command::new("sh")
        .arg("-c")
        .arg("pm list packages")
        .output()
        .ok()?;
    let text = String::from_utf8_lossy(&out.stdout);
    Some(
        text.lines()
            .filter_map(|l| l.strip_prefix("package:"))
            .map(|p| p.trim().to_string())
            .collect(),
    )
}

/// Collect the (package, path) candidates of one plain-package-dir
/// scope (data, de, extdata, obb). Non-package-looking entries (hidden
/// or staging dirs) are skipped by the valid_pkg gate.
fn scan_plain(root: &str, scope: &'static str, installed: &std::collections::BTreeSet<String>, out: &mut Vec<(String, String, &'static str)>) {
    let entries = match fs::read_dir(root) {
        Ok(e) => e,
        Err(_) => return, // absent scope = normal state (measured: obb)
    };
    for entry in entries.flatten() {
        if !entry.file_type().map(|t| t.is_dir()).unwrap_or(false) {
            continue;
        }
        let name = entry.file_name();
        let Some(name) = name.to_str() else { continue };
        if !valid_pkg(name) || installed.contains(name) || FAMILY_PKGS.contains(&name) {
            continue;
        }
        out.push((name.to_string(), entry.path().to_string_lossy().into_owned(), scope));
    }
}

/// The /data/app scope: inner `pkg-hash==` dirs under `~~<b64>` parents.
fn scan_app(installed: &std::collections::BTreeSet<String>, out: &mut Vec<(String, String, &'static str)>) {
    let parents = match fs::read_dir(APP_ROOT) {
        Ok(e) => e,
        Err(_) => return,
    };
    for parent in parents.flatten() {
        if !parent.file_type().map(|t| t.is_dir()).unwrap_or(false) {
            continue;
        }
        let Ok(inner) = fs::read_dir(parent.path()) else { continue };
        for entry in inner.flatten() {
            if !entry.file_type().map(|t| t.is_dir()).unwrap_or(false) {
                continue;
            }
            let name = entry.file_name();
            let Some(name) = name.to_str() else { continue };
            let pkg = package_part(name);
            if !valid_pkg(pkg) || installed.contains(pkg) || FAMILY_PKGS.contains(&pkg) {
                continue;
            }
            out.push((pkg.to_string(), entry.path().to_string_lossy().into_owned(), "app"));
        }
    }
}

/// One `du -s` over every corpse path — absent paths are du's stderr
/// noise (a dir can vanish between scan and du: an app reinstalled mid-
/// scan); the missing entries simply report no size and are dropped.
fn du_all(paths: &[String]) -> std::collections::BTreeMap<String, u64> {
    if paths.is_empty() {
        return std::collections::BTreeMap::new();
    }
    let mut cmd = String::from("du -s");
    for p in paths {
        cmd.push(' ');
        cmd.push_str(&format!("'{}'", p.replace('\'', "'\\''")));
    }
    let out = std::process::Command::new("sh").arg("-c").arg(cmd).output();
    let mut map = std::collections::BTreeMap::new();
    if let Ok(out) = out {
        for l in String::from_utf8_lossy(&out.stdout).lines() {
            if let Some((kib, path)) = l.split_once('\t') {
                if let Ok(kib) = kib.trim().parse::<u64>() {
                    map.insert(path.trim().to_string(), kib * 1024);
                }
            }
        }
    }
    map
}

/// `rootzd corpses [--json]` — list leftover dirs of uninstalled apps.
fn list(json: bool) -> i32 {
    let Some(installed) = installed_set() else {
        eprintln!("rootzd: could not list installed packages — not root?");
        return 1;
    };
    let mut found: Vec<(String, String, &'static str)> = Vec::new();
    scan_plain(DATA_ROOT, "data", &installed, &mut found);
    scan_plain(DE_ROOT, "de", &installed, &mut found);
    scan_app(&installed, &mut found);
    scan_plain(EXT_DATA_ROOT, "extdata", &installed, &mut found);
    scan_plain(EXT_OBB_ROOT, "obb", &installed, &mut found);
    let sizes = du_all(&found.iter().map(|(_, p, _)| p.clone()).collect::<Vec<_>>());
    let mut corpses: Vec<Corpse> = found
        .into_iter()
        .filter_map(|(package, path, scope)| {
            let bytes = *sizes.get(&path)?;
            Some(Corpse { package, path, bytes, scope })
        })
        .collect();
    corpses.sort_by(|a, b| b.bytes.cmp(&a.bytes).then(a.path.cmp(&b.path)));
    if json {
        let rows: Vec<serde_json::Value> = corpses
            .iter()
            .map(|c| {
                serde_json::json!({
                    "package": c.package,
                    "path": c.path,
                    "bytes": c.bytes,
                    "scope": c.scope,
                })
            })
            .collect();
        println!("{}", serde_json::json!({ "corpses": rows }));
    } else {
        for c in &corpses {
            println!("{}\t{}\t{}\t{}", c.package, c.bytes, c.scope, c.path);
        }
    }
    0
}

/// `rootzd corpses` — local CLI entry (main.rs). Read-only, so there is
/// exactly one op; `--json` switches the output shape.
pub fn cli(args: &[String]) -> i32 {
    match args.first().map(|s| s.as_str()) {
        None => list(false),
        Some("--json") if args.len() == 1 => list(true),
        Some(other) => {
            eprintln!("rootzd: unknown corpses arg {other:?}");
            2
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn package_part_splits_at_first_dash() {
        assert_eq!(
            package_part("com.google.android.trichromelibrary_567263633-h3JEXAYT9A=="),
            "com.google.android.trichromelibrary_567263633"
        );
        assert_eq!(package_part("com.example.app-9QHEv-LjVqF3krKIanyo3w=="), "com.example.app");
        assert_eq!(package_part("com.example.app"), "com.example.app");
    }

    #[test]
    fn package_part_never_panics_on_weird_names() {
        assert_eq!(package_part("-leading"), "");
        assert_eq!(package_part(""), "");
    }

    #[test]
    fn family_never_a_corpse_gate() {
        // The gate itself is inline in the scans; the constant mirrors
        // NEVER_BLOCK_PKGS — keep both in sync (checked by hand here).
        assert_eq!(FAMILY_PKGS.len(), crate::firewall::NEVER_BLOCK_PKGS.len());
        for (a, b) in FAMILY_PKGS.iter().zip(crate::firewall::NEVER_BLOCK_PKGS.iter()) {
            assert_eq!(a, b);
        }
    }
}
