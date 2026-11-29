//! Local inventory subcommand — `rootzd apps` (owner orders 2026-11-28:
//! the App Manager lives in the MAIN app; the main app reaches the root
//! tier through `su -c rootzd …` — rootzd stays root-only, and this
//! surface is LOCAL ONLY: never wired into the relay lane).
//!
//! Read-only `du` walks of the package data directories. This is the
//! read-only half of the dedicated-operation pattern (owner ruling
//! 2026-11-28: operations that would directly violate a CommandGuard
//! class — like cache deletion, `rm -r` = DESTRUCTIVE — get a
//! purpose-built, boundary-checked operation instead of a raw shell
//! line; the `cleanup` sibling arrives with the Disk Cleanup build).
//! No audit lines: the relay-lane audit log records guard decisions;
//! this is a local read-only query by the device holder.
//!
//! Output shapes (su-invoked by AppsModule.kt rootzdApps/rootzdAppDetail):
//!   rootzd apps                        → "<package> <bytes>" lines
//!   rootzd apps --json                 → {"sizes": {"<package>": <bytes>, …}}
//!   rootzd apps --pkg <package> --json → {"package": "<p>", "data_bytes": N,
//!                                        "cache_bytes": N|null,
//!                                        "code_cache_bytes": N|null}
//!
//! du reports 1 KiB blocks; all outputs are BYTES (KiB × 1024). Measured
//! on redfin (Pixel 5, Android 14) 2026-11-28: the full /data/user/0/*
//! walk is 317 dirs in 235 ms — confirming fixture
//! tests/fixtures/du-user0-redfin-20261128.txt. Absent cache/code_cache
//! dirs are normal (du then reports the miss on stderr and the path is
//! simply missing from stdout → null).

use std::process::Command;

/// Parse `du -s` stdout lines ("<KiB>\t<path>") into (path, bytes).
/// Defensive: `du:` error lines are skipped (they normally go to stderr,
/// but a mixed capture must never produce a bogus entry).
pub(crate) fn parse_du(output: &str) -> Vec<(String, u64)> {
    output
        .lines()
        .filter_map(|l| {
            if l.starts_with("du:") {
                return None;
            }
            let (kib, path) = l.split_once('\t')?;
            let kib: u64 = kib.trim().parse().ok()?;
            Some((path.trim().to_string(), kib * 1024))
        })
        .collect()
}

/// Package-name gate for path embedding. The caller is root (su) — this
/// is discipline, not a security boundary — but a path is never built
/// from anything that could escape the data dir.
pub(crate) fn valid_pkg(p: &str) -> bool {
    !p.is_empty()
        && !p.starts_with('.')
        && p.chars().all(|c| c.is_ascii_alphanumeric() || c == '.' || c == '_')
}

fn data_dir(pkg: &str) -> String {
    format!("/proc/1/root/data/user/0/{pkg}")
}

/// WHY /proc/1/root: measured on redfin 2026-11-28 (wrapper log, the
/// main app's own su context) — this Magisk build runs su commands in
/// the CALLER's mount namespace, and Android app-data isolation makes
/// both /data/data AND /data/user/0 EMPTY there (0 entries, even the
/// caller's own package) — while init's namespace via /proc/1/root
/// shows the full shared tree (318 dirs; stat uid 10263; the whole du
/// walk). The boot lane runs in init's namespace where the prefix is
/// a no-op view of the same tree.
const DATA_ROOT: &str = "/proc/1/root/data/user/0";

/// One `du -s` invocation over fixed paths (single traversal). Absent
/// paths are reported by du on stderr and simply missing from stdout.
fn du(paths: &[String]) -> Vec<(String, u64)> {
    match Command::new("du").arg("-s").args(paths).output() {
        Ok(o) => parse_du(&String::from_utf8_lossy(&o.stdout)),
        Err(_) => Vec::new(),
    }
}

/// Package name of a du path — strips the /proc/1/root prefix (the
/// runtime view) or the bare /data/user/0 prefix (fixture captures).
fn pkg_of(path: &str) -> &str {
    let p = path
        .strip_prefix("/proc/1/root/data/user/0/")
        .unwrap_or(path);
    p.strip_prefix("/data/user/0/").unwrap_or(p)
}

fn list(json: bool) -> i32 {
    // Single traversal: the shell expands the FIXED glob — no user input
    // ever reaches this command line.
    let out = Command::new("sh")
        .arg("-c")
        .arg(format!("du -s {DATA_ROOT}/*"))
        .output();
    let out = match out {
        Ok(o) => o,
        Err(e) => {
            eprintln!("rootzd: du failed: {e}");
            return 1;
        }
    };
    let rows = parse_du(&String::from_utf8_lossy(&out.stdout));
    if rows.is_empty() {
        eprintln!("rootzd: no package data dirs readable — not root?");
        return 1;
    }
    if json {
        let sizes: serde_json::Map<String, serde_json::Value> = rows
            .iter()
            .map(|(p, b)| (pkg_of(p).to_string(), serde_json::Value::from(*b)))
            .collect();
        println!("{}", serde_json::json!({ "sizes": sizes }));
    } else {
        for (p, b) in &rows {
            println!("{} {}", pkg_of(p), b);
        }
    }
    0
}

fn detail(pkg: &str, json: bool) -> i32 {
    if !valid_pkg(pkg) {
        eprintln!("rootzd: invalid package name {pkg:?}");
        return 2;
    }
    let data = data_dir(pkg);
    let cache = format!("{data}/cache");
    let code_cache = format!("{data}/code_cache");
    let paths = vec![data.clone(), cache.clone(), code_cache.clone()];
    let rows = du(&paths);
    let bytes_of = |want: &str| rows.iter().find(|(p, _)| p == want).map(|(_, b)| *b);
    let data_bytes = bytes_of(&data);
    if data_bytes.is_none() {
        eprintln!("rootzd: no data dir for {pkg} (not installed?)");
        return 1;
    }
    if json {
        println!(
            "{}",
            serde_json::json!({
                "package": pkg,
                "data_bytes": data_bytes,
                "cache_bytes": bytes_of(&cache),
                "code_cache_bytes": bytes_of(&code_cache),
            })
        );
    } else {
        println!("{pkg} data={}", data_bytes.unwrap_or(0));
        if let Some(c) = bytes_of(&cache) {
            println!("{pkg} cache={c}");
        }
        if let Some(c) = bytes_of(&code_cache) {
            println!("{pkg} code_cache={c}");
        }
    }
    0
}

/// `rootzd apps [--json] [--pkg <package>]` — local CLI entry (main.rs).
pub fn cli(args: &[String]) -> i32 {
    let mut json = false;
    let mut pkg: Option<String> = None;
    let mut i = 0;
    while i < args.len() {
        match args[i].as_str() {
            "--json" => json = true,
            "--pkg" => match args.get(i + 1) {
                Some(p) => {
                    pkg = Some(p.clone());
                    i += 1;
                }
                None => {
                    eprintln!("rootzd: --pkg needs a package name");
                    return 2;
                }
            },
            other => {
                eprintln!("rootzd: unknown arg {other:?}");
                return 2;
            }
        }
        i += 1;
    }
    match pkg {
        Some(p) => detail(&p, json),
        None => list(json),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const FIXTURE: &str = include_str!("../tests/fixtures/du-user0-redfin-20261128.txt");

    #[test]
    fn parse_du_fixture() {
        let rows = parse_du(FIXTURE);
        // Full walk captured on redfin 2026-11-28 (Pixel 5, Android 14).
        assert_eq!(rows.len(), 317);
        let find = |pkg: &str| {
            rows.iter()
                .find(|(p, _)| p == &format!("/data/user/0/{pkg}"))
                .map(|(_, b)| *b)
                .unwrap_or(0)
        };
        // Spot values (KiB → bytes) verified against the capture.
        assert_eq!(find("android"), 11 * 1024);
        assert_eq!(find("com.topjohnwu.magisk"), 305 * 1024);
        assert_eq!(find("com.rootmyandroid"), 13093 * 1024);
        assert_eq!(find("com.rootmyandroid.rootz"), 392 * 1024);
        assert_eq!(find("app.evonext.debug"), 808260 * 1024);
        // Odd but real names survive verbatim.
        assert!(rows
            .iter()
            .any(|(p, _)| p.ends_with("android.auto_generated_rro_product__")));
    }

    #[test]
    fn pkg_of_strips_both_prefixes() {
        // Fixture paths (bare /data/user/0) and the runtime view
        // (/proc/1/root/data/user/0 — measured live from the app's
        // isolated su namespace 2026-11-28) both reduce to the package.
        assert_eq!(pkg_of("/data/user/0/a.b"), "a.b");
        assert_eq!(pkg_of("/proc/1/root/data/user/0/a.b"), "a.b");
        assert_eq!(pkg_of("/some/other/path"), "/some/other/path");
        assert_eq!(
            pkg_of("/proc/1/root/data/user/0/app.evonext.debug"),
            "app.evonext.debug"
        );
    }

    #[test]
    fn parse_du_skips_error_lines() {
        let out = "42\t/data/user/0/com.example\ndu: /data/user/0/com.example/cache: No such file or directory\n";
        let rows = parse_du(out);
        assert_eq!(rows.len(), 1);
        assert_eq!(rows[0], ("/data/user/0/com.example".to_string(), 42 * 1024));
    }

    #[test]
    fn parse_du_ignores_malformed() {
        // Not du output: no tab, non-numeric KiB field, empty fields,
        // CR junk — none produce rows. (A bare "9\t<name>" IS valid du
        // output and must parse — the fixture proves the real format.)
        let rows = parse_du("garbage\n\r\nnine\tcom.example\n\t\n");
        assert!(rows.is_empty());
    }

    #[test]
    fn valid_pkg_rejects_path_escapes() {
        assert!(valid_pkg("com.example.app"));
        assert!(valid_pkg("android.auto_generated_rro_product__"));
        assert!(!valid_pkg(""));
        assert!(!valid_pkg("."));
        assert!(!valid_pkg(".."));
        assert!(!valid_pkg("../other"));
        assert!(!valid_pkg("a/b"));
        assert!(!valid_pkg("a b"));
        assert!(!valid_pkg("-x"));
    }

    #[test]
    fn pkg_of_strips_the_data_prefix() {
        assert_eq!(pkg_of("/data/user/0/com.foo"), "com.foo");
        assert_eq!(pkg_of("/data/user/0/android.auto_generated_rro_product__"),
                   "android.auto_generated_rro_product__");
        assert_eq!(pkg_of("/other/place"), "/other/place");
    }
}
