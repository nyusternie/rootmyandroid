//! File-system browse — `rootzd fs list` / `rootzd fs read` (owner order
//! 2026-11-29: the ROOT File Explorer, reference github.com/d4rken-org/
//! butler — IDEAS ONLY, GPL code never copied). LOCAL ONLY, READ-ONLY:
//! directory listings with full file facts and a capped text preview.
//! v1 has NO write, NO delete, NO rename, NO copy (rule 6 discipline —
//! a write lane is its own future owner-scoped op with an audit line).
//! NEVER wired into the relay lane (owner confirmation 2026-11-29:
//! arbitrary root file reads through /terminal would bypass the whole
//! approval/guard discipline).
//!
//! Namespace rules (measured on redfin 2026-11-29, mirrors corpses.rs):
//!   • /data/user, /data/user_de, /data/app are read through
//!     /proc/1/root (the caller's su mount namespace sees an empty
//!     tree — apps.rs lesson).
//!   • /storage/emulated/0 and every other path are PLAIN paths (the
//!     external-storage lesson runs the other way — cleanup.rs).
//!
//! Path hygiene: input must be an absolute POSIX path with no '\0', no
//! '.'/'..' components, and no literal '/proc/1/root' prefix (the prefix
//! mapping is ours — user input never injects it). Returned entries
//! always carry USER-facing paths (the mapped prefix never leaks into
//! the UI).
//!
//! `fs list <path> --json`:
//!   {"path": "/data", "entries": [{"name": "…", "path": "/data/…",
//!     "dir": true|false, "size": N, "mtime_ms": N|null,
//!     "mode": "rw-rw----", "owner": "0", "group": "0",
//!     "symlink_target": "…"|null}]}
//!   Entries sort dirs-first, then case-insensitive name. Symlinks are
//!   lstat'd (listed, never followed) with their target shown.
//!
//! `fs read <path> --json`:
//!   {"path": "…", "size": N, "truncated": bool, "data_b64": "…"}
//!   Cap: READ_CAP bytes (262,144). Symlinks are refused ("symlink" —
//!   v1 never reads through a link; the list already shows the target).
//!
//! Errors: {"error": "human message"} on stdout --json (exit 1), or a
//! plain stderr line otherwise — same posture as the sibling ops.

use std::fs;

use base64::{engine::general_purpose::STANDARD as B64, Engine as _};
use serde_json::json;


/// The prefixes that must be read through init's namespace (measured:
/// the caller's su mount namespace sees empty trees under these). Input
/// starting with these is mapped; everything else stays plain.
const NS_PREFIXES: [&str; 3] = ["/data/user", "/data/user_de", "/data/app"];

/// Our own namespace hop — never legal in user input.
const PROC_ROOT: &str = "/proc/1/root";

/// Preview cap: 256 KiB. The UI states it; bigger files read partial.
const READ_CAP: usize = 262_144;

/// Validate a user-supplied path and map it to the path rootzd reads.
/// Rules: absolute, no '\0', no '..' components ('.' is normalized away
/// — it cannot escape), no /proc/1/root prefix, duplicate slashes
/// collapse. Returns
/// (user_path, mapped_path) — user_path is normalized (no trailing
/// slash except the root "/").
fn resolve(user: &str) -> Result<(String, String), String> {
    if user.is_empty() || !user.starts_with('/') {
        return Err(format!("not an absolute path: {user:?}"));
    }
    if user.contains('\0') {
        return Err("path contains a NUL byte".into());
    }
    if user.starts_with(PROC_ROOT) {
        return Err("direct /proc/1/root paths are not accepted".into());
    }
    // Normalize components: collapse duplicate slashes, reject . and ..
    let mut parts: Vec<&str> = Vec::new();
    for comp in user.split('/') {
        if comp.is_empty() || comp == "." {
            continue;
        }
        if comp == ".." {
            return Err("'..' components are not accepted".into());
        }
        parts.push(comp);
    }
    let normalized = if parts.is_empty() {
        "/".to_string()
    } else {
        format!("/{}", parts.join("/"))
    };
    let mapped = if NS_PREFIXES
        .iter()
        .any(|p| normalized == *p || normalized.starts_with(&format!("{p}/")))
    {
        format!("{PROC_ROOT}{normalized}")
    } else {
        normalized.clone()
    };
    Ok((normalized, mapped))
}

/// One listed entry. `path` is always the USER-facing path.
struct Entry {
    name: String,
    user_path: String,
    dir: bool,
    symlink: bool,
    size: u64,
    mtime_ms: Option<u64>,
    mode: String,
    uid: u32,
    gid: u32,
    symlink_target: Option<String>,
}

/// 9-char ls-style mode string from st_mode bits.
fn mode_string(mode: u32) -> String {
    let bit = |m: u32, c: char| if mode & m != 0 { c } else { '-' };
    let mut s = String::new();
    s.push(bit(0o400, 'r'));
    s.push(bit(0o200, 'w'));
    s.push(bit(0o100, 'x'));
    s.push(bit(0o040, 'r'));
    s.push(bit(0o020, 'w'));
    s.push(bit(0o010, 'x'));
    s.push(bit(0o004, 'r'));
    s.push(bit(0o002, 'w'));
    s.push(bit(0o001, 'x'));
    s
}

/// mode/uid/gid/size — identical on Android and unix host builds (the
/// std unix extension covers both; the CLI only ever runs on Android,
/// the tests run on the Linux build host).
fn meta_unix(md: &fs::Metadata) -> (u32, u32, u32, u64) {
    use std::os::unix::fs::MetadataExt;
    (md.mode(), md.uid(), md.gid(), md.size())
}

fn mtime_of(md: &fs::Metadata) -> Option<u64> {
    md.modified()
        .ok()
        .and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok())
        .map(|d| d.as_millis() as u64)
}

/// List one directory. Reads with lstat semantics (symlinks listed, never
/// followed) through the namespace-mapped path; entries carry user paths.
fn list(user: &str, json: bool) -> i32 {
    match list_json(user) {
        Ok(payload) => {
            println!("{payload}");
            0
        }
        Err(e) => fail(&e, json),
    }
}

/// Build the listing payload (pure — testable without stdout capture).
fn list_json(user: &str) -> Result<String, String> {
    let (normalized, mapped) = resolve(user)?;
    let read_dir = fs::read_dir(&mapped)
        .map_err(|e| format!("cannot read {normalized}: {e}"))?;
    let mut entries: Vec<Entry> = Vec::new();
    for item in read_dir {
        let item = match item {
            Ok(it) => it,
            Err(_) => continue, // one unreadable child never kills the list
        };
        let name = item.file_name().to_string_lossy().to_string();
        let md = match fs::symlink_metadata(item.path()) {
            Ok(m) => m,
            Err(_) => continue,
        };
        let symlink = md.file_type().is_symlink();
        let (mode, uid, gid, size) = meta_unix(&md);
        let child_user = if normalized == "/" {
            format!("/{name}")
        } else {
            format!("{normalized}/{name}")
        };
        let target = if symlink {
            fs::read_link(item.path()).ok().map(|p| p.to_string_lossy().to_string())
        } else {
            None
        };
        entries.push(Entry {
            name,
            user_path: child_user,
            dir: md.is_dir(),
            symlink,
            size,
            mtime_ms: mtime_of(&md),
            mode: mode_string(mode),
            uid,
            gid,
            symlink_target: target,
        });
    }
    entries.sort_by(|a, b| {
        b.dir
            .cmp(&a.dir)
            .then_with(|| a.name.to_lowercase().cmp(&b.name.to_lowercase()))
    });
    let rows: Vec<serde_json::Value> = entries
        .iter()
        .map(|e| {
            json!({
                "name": e.name,
                "path": e.user_path,
                "dir": e.dir,
                "symlink": e.symlink,
                "size": e.size,
                "mtime_ms": e.mtime_ms,
                "mode": e.mode,
                "owner": format!("{}", e.uid),
                "group": format!("{}", e.gid),
                "symlink_target": e.symlink_target,
            })
        })
        .collect();
    Ok(json!({ "path": normalized, "entries": rows }).to_string())
}

/// Text mode: human lines, no JSON.
fn list_text(user: &str) -> i32 {
    match list_json(user) {
        Ok(payload) => {
            let v: serde_json::Value =
                serde_json::from_str(&payload).expect("list_json always emits valid JSON");
            println!("{}", v["path"].as_str().unwrap_or(""));
            if let Some(rows) = v["entries"].as_array() {
                for e in rows {
                    let kind = if e["dir"].as_bool().unwrap_or(false) {
                        "d"
                    } else if e["symlink"].as_bool().unwrap_or(false) {
                        "l"
                    } else {
                        "-"
                    };
                    let target = match e["symlink_target"].as_str() {
                        Some(t) => format!(" -> {t}"),
                        None => String::new(),
                    };
                    println!(
                        "{} {} {} {} {}{}",
                        kind,
                        e["mode"].as_str().unwrap_or(""),
                        e["owner"].as_str().unwrap_or("?"),
                        e["group"].as_str().unwrap_or("?"),
                        e["name"].as_str().unwrap_or(""),
                        target
                    );
                }
            }
            0
        }
        Err(e) => {
            eprintln!("rootzd: {e}");
            1
        }
    }
}

/// Read one regular file (capped). Symlinks are refused; directories are
/// refused; the response states truncation so the UI never pretends the
/// preview is the whole file.
fn read(user: &str, json: bool) -> i32 {
    match read_json(user) {
        Ok(payload) => {
            println!("{payload}");
            0
        }
        Err(e) => fail(&e, json),
    }
}

/// Build the read payload (pure — testable without stdout capture).
fn read_json(user: &str) -> Result<String, String> {
    let (normalized, mapped) = resolve(user)?;
    let md = fs::symlink_metadata(&mapped)
        .map_err(|e| format!("cannot stat {normalized}: {e}"))?;
    if md.file_type().is_symlink() {
        return Err("symlinks are never read in v1 (the listing shows the target)".into());
    }
    if md.is_dir() {
        return Err(format!("{normalized} is a directory"));
    }
    let size = md.len();
    let mut file = fs::File::open(&mapped)
        .map_err(|e| format!("cannot open {normalized}: {e}"))?;
    use std::io::Read;
    let mut take = std::io::Read::by_ref(&mut file).take(READ_CAP as u64);
    let mut bytes: Vec<u8> = Vec::new();
    take.read_to_end(&mut bytes)
        .map_err(|_| format!("cannot read {normalized}"))?;
    let truncated = size > READ_CAP as u64;
    Ok(json!({
        "path": normalized,
        "size": size,
        "truncated": truncated,
        "data_b64": B64.encode(&bytes),
    })
    .to_string())
}

/// Text mode: summary line, binary data stays out of stdout.
fn read_text(user: &str) -> i32 {
    match read_json(user) {
        Ok(payload) => {
            let v: serde_json::Value =
                serde_json::from_str(&payload).expect("read_json always emits valid JSON");
            let path = v["path"].as_str().unwrap_or("");
            let size = v["size"].as_u64().unwrap_or(0);
            let truncated = v["truncated"].as_bool().unwrap_or(false);
            println!(
                "{path}: {size} bytes{}, preview withheld (use --json)",
                if truncated { " (preview capped)" } else { "" }
            );
            0
        }
        Err(e) => {
            eprintln!("rootzd: {e}");
            1
        }
    }
}

fn fail(msg: &str, json: bool) -> i32 {
    if json {
        println!("{}", json!({ "error": msg }));
    } else {
        eprintln!("rootzd: {msg}");
    }
    1
}

pub fn cli(args: &[String]) -> i32 {
    // No-arg usage help (the sibling ops print their own usage lines).
    if args.len() < 2 {
        eprintln!("usage: rootzd fs list <path> [--json] | rootzd fs read <path> --json");
        return 2;
    }
    let json = args.iter().any(|a| a == "--json");
    // args[0] is the subcommand ("list"/"read"); the path is the first
    // non-flag argument after it.
    let path = match args[1..].iter().find(|a| !a.starts_with("--")) {
        Some(p) => p.clone(),
        None => return fail("fs needs a path", json),
    };
    match args[0].as_str() {
        "list" => {
            if json {
                list(&path, true)
            } else {
                list_text(&path)
            }
        }
        "read" => {
            if json {
                read(&path, true)
            } else {
                read_text(&path)
            }
        }
        _ => {
            eprintln!("usage: rootzd fs list <path> [--json] | rootzd fs read <path> --json");
            2
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn resolve_rejects_relative_and_traversal() {
        assert!(resolve("data/x").is_err());
        assert!(resolve("").is_err());
        assert!(resolve("a\0b").is_err());
        assert!(resolve("/a/../b").is_err());
        assert!(resolve("/proc/1/root/data").is_err());
        assert!(resolve("/..").is_err());
    }

    #[test]
    fn resolve_normalizes_slashes() {
        let (user, mapped) = resolve("//data//app//x").unwrap();
        assert_eq!(user, "/data/app/x");
        assert_eq!(mapped, "/proc/1/root/data/app/x");
    }

    #[test]
    fn resolve_maps_only_measured_prefixes() {
        let (user, mapped) = resolve("/data/data/com.x").unwrap();
        assert_eq!(user, "/data/data/com.x");
        assert_eq!(mapped, "/data/data/com.x"); // plain (measured rule)
        let (_, mapped2) = resolve("/storage/emulated/0/Download").unwrap();
        assert_eq!(mapped2, "/storage/emulated/0/Download"); // plain
        let (_, mapped3) = resolve("/data/user_de/0/com.x").unwrap();
        assert_eq!(mapped3, "/proc/1/root/data/user_de/0/com.x");
        let (user4, mapped4) = resolve("/").unwrap();
        assert_eq!(user4, "/");
        assert_eq!(mapped4, "/");
    }

    #[test]
    fn mode_string_rwx() {
        assert_eq!(mode_string(0o777), "rwxrwxrwx");
        assert_eq!(mode_string(0o600), "rw-------");
        assert_eq!(mode_string(0o644), "rw-r--r--");
    }

    #[test]
    fn list_and_read_on_a_tempdir() {
        let dir = std::env::temp_dir().join(format!("rootzd-fs-test-{}", std::process::id()));
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(dir.join("subdir")).unwrap();
        fs::write(dir.join("hello.txt"), b"hello world").unwrap();
        // A symlink: listed with target, never followed.
        #[cfg(unix)]
        std::os::unix::fs::symlink("hello.txt", dir.join("link.txt")).unwrap();

        let path = dir.to_str().unwrap().to_string();
        // The temp dir is not under the mapped prefixes — plain paths.
        let payload = list_json(&path).unwrap();
        let v: serde_json::Value = serde_json::from_str(&payload).unwrap();
        let entries = v["entries"].as_array().unwrap();
        assert_eq!(entries.len(), 3);
        // dirs first
        assert_eq!(entries[0]["name"], "subdir");
        assert_eq!(entries[0]["dir"], true);
        assert_eq!(entries[1]["name"], "hello.txt");
        assert_eq!(entries[1]["size"], 11);
        assert_eq!(entries[1]["symlink"], false);
        assert_eq!(entries[2]["name"], "link.txt");
        assert_eq!(entries[2]["symlink"], true);
        assert_eq!(entries[2]["symlink_target"], "hello.txt");
        // user paths inside the entries
        assert_eq!(entries[1]["path"], format!("{}/hello.txt", path));

        // read the file (base64 round-trip)
        let payload = read_json(&format!("{path}/hello.txt")).unwrap();
        let v: serde_json::Value = serde_json::from_str(&payload).unwrap();
        assert_eq!(v["size"], 11);
        assert_eq!(v["truncated"], false);
        let b64 = v["data_b64"].as_str().unwrap();
        let bytes = B64.decode(b64).unwrap();
        assert_eq!(bytes, b"hello world");

        // symlink refused
        assert!(read_json(&format!("{path}/link.txt")).is_err());

        // directory refused
        assert!(read_json(&path).is_err());

        // error payload shape from the CLI edge
        let rc = list("/definitely/not/here", true);
        assert_eq!(rc, 1);

        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn read_cap_truncates() {
        let dir = std::env::temp_dir().join(format!("rootzd-fs-cap-{}", std::process::id()));
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).unwrap();
        let big = vec![b'a'; READ_CAP + 1024];
        fs::write(dir.join("big.bin"), &big).unwrap();
        let payload = read_json(&format!("{}/big.bin", dir.to_str().unwrap())).unwrap();
        let v: serde_json::Value = serde_json::from_str(&payload).unwrap();
        assert_eq!(v["size"], (READ_CAP + 1024) as u64);
        assert_eq!(v["truncated"], true);
        let bytes = B64.decode(v["data_b64"].as_str().unwrap()).unwrap();
        assert_eq!(bytes.len(), READ_CAP);
        let _ = fs::remove_dir_all(&dir);
    }
}
