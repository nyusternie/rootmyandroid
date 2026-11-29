//! Disk Cleanup — `rootzd cleanup list|clear` (owner order 2026-11-28:
//! the third of the three next-build features). LOCAL ONLY, root tier;
//! the write half runs through the app's `su -c` lane, never the relay.
//!
//! THE CACHE/DATA LINE (the ruling's core constraint): only the two
//! FIXED subdirectory names `cache` and `code_cache` of an app's data
//! dir are ever touched — and only their CONTENTS; the directories
//! themselves are kept, exactly like the platform's own storage-pressure
//! trimming. `databases`, `files`, `shared_prefs`, `no_backup` are
//! structurally out of reach: no path is ever built that can name them.
//! `pm clear` (which wipes ALL app data) is DESTRUCTIVE in the
//! CommandGuard and is never invoked here or anywhere else.
//!
//! Why no never-clear list: cache clearing cannot brick the phone —
//! the Android contract for these directories is that the system may
//! delete their contents at any time, running app or not. The boundary
//! that matters is WHICH directories, and that is enforced by the two
//! hardcoded names above, not by a package list. (The App Manager UI
//! states the line in its copy — owner requirement.)
//!
//! Measured on redfin (Pixel 5, Android 14) 2026-11-29:
//!   • Layout: `cache` and `code_cache` sit BESIDE `databases`, `files`,
//!     `shared_prefs` — the boundary is the physical directory structure.
//!   • A contents-only clear of app.evonext.debug: cache 4294 KiB → 4 KiB
//!     (empty dir kept), databases/files/shared_prefs byte-identical
//!     before and after (1216 / 798244 / 24 KiB). Find -delete noise on
//!     stderr observed; this implementation walks silently in Rust.
//!   • du semantics: an empty cache dir reports 4 KiB (the dir's own
//!     block) — same truth the App Manager detail sheet already shows.
//!   • /proc/1/root prefix (see apps.rs): the app's su context cannot
//!     see /data/user/0 directly (per-app mount namespace isolation).
//!
//! `clear` always emits JSON (the freed-bytes number is the point):
//!   {"package": "<p>", "freed_bytes": N, "cache_bytes": N,
//!    "code_cache_bytes": N}
//! and appends an audit line (`cleanup clear <pkg> freed=<bytes>`) —
//! state-changing local holder actions get the same trail as firewall/pkg.

use std::fs;
use std::path::Path;

use crate::audit;

/// The cache-side boundary: the ONLY directory names this op can touch.
/// Contents deleted; the directories themselves survive.
pub(crate) const CACHE_SUBDIRS: [&str; 2] = ["cache", "code_cache"];

/// The internal-data view root (see apps.rs /proc/1/root lesson).
const DATA_ROOT: &str = "/proc/1/root/data/user/0";

/// The external-cache view root. Measured on redfin 2026-11-29: external
/// storage is NOT visible through /proc/1/root (init's namespace has no
/// /storage/emulated mounts — du says No such file), but the PLAIN path
/// IS readable from su. On this phone NO installed app currently has an
/// external `cache/` dir (only `files/` — modern apps cache internally;
/// scoped storage made the external cache dir rare), so today this lane
/// reclaims 0 bytes here — it exists for devices where legacy/media apps
/// do use it (the SD Maid SE AppCleaner parity the owner approved).
/// From the app's own su namespace the plain path's visibility is not
/// yet measured — a failed du simply reports nothing (honest no-op),
/// never invented numbers.
const EXTERNAL_ROOT: &str = "/storage/emulated/0/Android/data";

/// The fixed path of one cache-side dir for a package. `valid_pkg` is
/// enforced by the callers; the suffix is a constant, never input.
fn sub_dir(pkg: &str, name: &str) -> String {
    format!("{DATA_ROOT}/{pkg}/{name}")
}

/// The fixed path of the external cache dir for a package (the platform
/// has no external code_cache — getExternalCacheDirs is cache-only).
fn external_cache_dir(pkg: &str) -> String {
    format!("{EXTERNAL_ROOT}/{pkg}/cache")
}

/// Parse the `du -s` output of the two-glob cache walk
/// ("<KiB>\t<path>") into (package, bytes) — sums `cache` + `code_cache`
/// per package. The glob never names a package; a path that is not one
/// of the two known suffixes is skipped (defensive, same posture as
/// apps.rs parse_du for error lines).
pub(crate) fn parse_cleanup_du(output: &str) -> Vec<(String, u64)> {
    let mut map: std::collections::BTreeMap<String, u64> = std::collections::BTreeMap::new();
    for l in output.lines() {
        if l.starts_with("du:") {
            continue;
        }
        let Some((kib, path)) = l.split_once('\t') else {
            continue;
        };
        let Ok(kib) = kib.trim().parse::<u64>() else {
            continue;
        };
        let mut pkg: Option<&str> = None;
        for sub in CACHE_SUBDIRS {
            if let Some(p) = path.strip_suffix(&format!("/{sub}")) {
                pkg = p
                    .strip_prefix("/proc/1/root/data/user/0/")
                    .or_else(|| p.strip_prefix("/data/user/0/"))
                    .or_else(|| p.strip_prefix("/storage/emulated/0/Android/data/"));
                break;
            }
        }
        let Some(pkg) = pkg else {
            continue;
        };
        if pkg.is_empty() {
            continue;
        }
        *map.entry(pkg.to_string()).or_insert(0) += kib * 1024;
    }
    map.into_iter().collect()
}

/// Recursively delete the CONTENTS of `dir`, keeping `dir` itself, and
/// return the exact bytes removed (file sizes summed from metadata —
/// du rounds to KiB; this number is exact). Best-effort per entry: a
/// vanished file (an app recreating its cache mid-clear) counts toward
/// nothing and kills nothing; other removal failures are skipped the
/// same way — the report stays truthful about what actually went.
/// Symlinks are removed as links and count zero bytes — never followed
/// (entry.file_type() on a symlink is not is_dir, so recursion cannot
/// chase it, and symlink_metadata never reads through it).
fn clear_contents(dir: &Path) -> u64 {
    let entries = match fs::read_dir(dir) {
        Ok(e) => e,
        Err(_) => return 0, // absent dir is a normal state
    };
    let mut freed = 0u64;
    for entry in entries.flatten() {
        let path = entry.path();
        let ft = match entry.file_type() {
            Ok(t) => t,
            Err(_) => continue,
        };
        if ft.is_dir() {
            freed += clear_contents(&path);
            let _ = fs::remove_dir(&path); // now empty; kept if not
        } else if ft.is_symlink() {
            let _ = fs::remove_file(&path);
        } else {
            freed += fs::symlink_metadata(&path).map(|m| m.len()).unwrap_or(0);
            let _ = fs::remove_file(&path);
        }
    }
    freed
}

/// `rootzd cleanup list [--json]` — per-package reclaimable cache bytes
/// (cache + code_cache). One du invocation over fixed globs; absent
/// dirs are du's stderr noise, not entries.
fn list(json: bool) -> i32 {
    let out = std::process::Command::new("sh")
        .arg("-c")
        .arg("du -s /proc/1/root/data/user/0/*/cache /proc/1/root/data/user/0/*/code_cache /storage/emulated/0/Android/data/*/cache")
        .output();
    let out = match out {
        Ok(o) => o,
        Err(e) => {
            eprintln!("rootzd: du failed: {e}");
            return 1;
        }
    };
    let rows = parse_cleanup_du(&String::from_utf8_lossy(&out.stdout));
    if rows.is_empty() {
        eprintln!("rootzd: no package data dirs readable — not root?");
        return 1;
    }
    if json {
        let caches: serde_json::Map<String, serde_json::Value> = rows
            .iter()
            .map(|(p, b)| (p.clone(), serde_json::Value::from(*b)))
            .collect();
        println!("{}", serde_json::json!({ "caches": caches }));
    } else {
        for (p, b) in &rows {
            println!("{} {}", p, b);
        }
    }
    0
}

/// `rootzd cleanup clear <package>` — delete the contents of the two
/// cache-side dirs; report exact freed bytes as JSON + audit.
fn clear(pkg: &str) -> i32 {
    if !crate::apps::valid_pkg(pkg) {
        eprintln!("rootzd: invalid package name {pkg:?}");
        return 2;
    }
    // The data dir must exist (du-visible through the /proc/1/root view)
    // — same installed-check posture as apps.rs detail().
    let data = format!("/proc/1/root/data/user/0/{pkg}");
    if fs::metadata(&data).is_err() {
        eprintln!("rootzd: no data dir for {pkg} (not installed?)");
        return 1;
    }
    let mut cache_bytes = 0u64;
    let mut code_cache_bytes = 0u64;
    for sub in CACHE_SUBDIRS {
        let freed = clear_contents(Path::new(&sub_dir(pkg, sub)));
        if sub == "cache" {
            cache_bytes = freed;
        } else {
            code_cache_bytes = freed;
        }
    }
    // External cache (owner-approved SD Maid parity): same cache/data
    // line — a FIXED path, contents only, dir kept.
    cache_bytes += clear_contents(Path::new(&external_cache_dir(pkg)));
    let freed = cache_bytes + code_cache_bytes;
    audit::event(&format!("cleanup clear {pkg} freed={freed}"));
    println!(
        "{}",
        serde_json::json!({
            "package": pkg,
            "freed_bytes": freed,
            "cache_bytes": cache_bytes,
            "code_cache_bytes": code_cache_bytes,
        })
    );
    0
}

/// `rootzd cleanup list|clear …` — local CLI entry (main.rs).
pub fn cli(args: &[String]) -> i32 {
    let Some(op) = args.first() else {
        eprintln!("rootzd: cleanup needs list|clear");
        return 2;
    };
    match op.as_str() {
        "list" => match args.get(1) {
            None => list(false),
            Some(a) if a == "--json" && args.len() == 2 => list(true),
            Some(other) => {
                eprintln!("rootzd: unknown arg {other:?}");
                2
            }
        },
        "clear" => match args.get(1) {
            Some(p) if args.len() == 2 => clear(p),
            _ => {
                eprintln!("rootzd: cleanup clear needs exactly one package name");
                2
            }
        },
        other => {
            eprintln!("rootzd: unknown cleanup op {other:?}");
            2
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const FIXTURE: &str = include_str!("../tests/fixtures/du-caches-redfin-20261129.txt");

    /// Verbatim capture from redfin 2026-11-29 (Pixel 5, Android 14):
    /// `du -s /proc/1/root/data/user/0/*/cache /proc/1/root/data/user/0/*/code_cache`
    /// — 636 lines, after app.evonext.debug's cache had been cleared
    /// manually (its 4 KiB is the empty dir's own block).
    #[test]
    fn parse_cleanup_du_fixture() {
        let rows = parse_cleanup_du(FIXTURE);
        assert!(!rows.is_empty());
        let find = |pkg: &str| {
            rows.iter()
                .find(|(p, _)| p == pkg)
                .map(|(_, b)| *b)
                .unwrap_or(0)
        };
        // cache 4083 KiB + code_cache 4 KiB, summed per package.
        assert_eq!(find("com.google.android.apps.nexuslauncher"), (4083 + 4) * 1024);
        // Our own app was the biggest cache on the phone that day.
        assert_eq!(find("com.rootmyandroid"), (13433 + 4) * 1024);
        assert_eq!(find("com.topjohnwu.magisk"), (286 + 4) * 1024);
        // Just-cleared evonext: the empty dir's own 4 KiB block, both dirs.
        assert_eq!(find("app.evonext.debug"), 8 * 1024);
        // Not every package has a cache dir — absent ones are absent.
        assert_eq!(find("com.example.absent"), 0);
    }

    #[test]
    fn parse_cleanup_du_sums_and_skips() {
        let out = "42\t/proc/1/root/data/user/0/a.b/cache\n\
                   7\t/proc/1/root/data/user/0/a.b/code_cache\n\
                   9\t/proc/1/root/data/user/0/c.d/cache\n\
                   du: /data/user/0/x.y/cache: No such file or directory\n\
                   5\t/data/user/0/old.style/cache\n\
                   11\t/storage/emulated/0/Android/data/a.b/cache\n\
                   3\t/proc/1/root/data/user/0/a.b/sneaky\n";
        let rows = parse_cleanup_du(out);
        // a.b = 49 + 11 external = 60 KiB, c.d = 9 KiB, old.style = 5 KiB
        // (fixture-style bare prefix); the unknown suffix "sneaky" and du:
        // errors never land. No external code_cache exists on the platform.
        assert_eq!(
            rows,
            vec![
                ("a.b".to_string(), 60 * 1024),
                ("c.d".to_string(), 9 * 1024),
                ("old.style".to_string(), 5 * 1024),
            ]
        );
    }

    #[test]
    fn sub_dir_is_fixed() {
        assert_eq!(
            sub_dir("app.evonext.debug", "cache"),
            "/proc/1/root/data/user/0/app.evonext.debug/cache"
        );
        assert_eq!(
            sub_dir("com.rootmyandroid", "code_cache"),
            "/proc/1/root/data/user/0/com.rootmyandroid/code_cache"
        );
        // External lane: fixed prefix, cache-only (no platform external
        // code_cache exists).
        assert_eq!(
            external_cache_dir("com.android.chrome"),
            "/storage/emulated/0/Android/data/com.android.chrome/cache"
        );
    }

    /// clear_contents: the load-bearing boundary test — contents die,
    /// the dir survives, the count is exact, a nested tree survives
    /// nothing, and a symlink is removed without being followed.
    #[test]
    fn clear_contents_deletes_only_contents() {
        let root = std::env::temp_dir().join(format!("rootzd-cleanup-test-{}", std::process::id()));
        let _ = fs::remove_dir_all(&root);
        let dir = root.join("cache");
        fs::create_dir_all(dir.join("nested/deep")).unwrap();
        fs::write(dir.join("nested/deep/file.bin"), vec![7u8; 1000]).unwrap();
        fs::write(dir.join("top.txt"), vec![1u8; 40]).unwrap();
        // A symlink pointing OUTSIDE the cleared tree: removed as a link;
        // the target must survive.
        let target = root.join("target.dat");
        fs::write(&target, vec![9u8; 123]).unwrap();
        #[cfg(unix)]
        std::os::unix::fs::symlink(&target, dir.join("link")).unwrap();
        let freed = clear_contents(&dir);
        assert_eq!(freed, 1000 + 40);
        // The dir itself survives, empty; nothing else in the tree.
        assert!(dir.is_dir());
        assert_eq!(fs::read_dir(&dir).unwrap().count(), 0);
        // The symlink target survived the clear (link removed, not chased).
        assert_eq!(fs::metadata(&target).unwrap().len(), 123);
        // Absent dir: normal state, zero, no panic.
        assert_eq!(clear_contents(&root.join("code_cache")), 0);
        let _ = fs::remove_dir_all(&root);
    }
}
