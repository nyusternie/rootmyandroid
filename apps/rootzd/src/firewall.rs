//! Per-app network blocking — `rootzd firewall block|allow|list` (owner
//! order 2026-11-28: Firewall and Package Control; the firewall lives in
//! the MAIN app; the main app reaches the root tier through
//! `su -c rootzd …` — rootzd stays root-only, and this surface is LOCAL
//! ONLY: never wired into the relay lane).
//!
//! This is the dedicated-operation pattern (owner ruling 2026-11-28):
//! `iptables` is DANGEROUS in CommandGuard — a raw `iptables` line never
//! runs from any app or relay lane. This operation is the ONLY writer of
//! the `rma_fw` chain, with the self-lockout invariant enforced in code:
//! uid 0 (rootzd's own relay/heartbeat lane), uid 2000 (adb/shell — the
//! wireless-ADB remote-support lane), and the Root My Android package
//! family (the app UI, API, backups and the Rootz relay daemon) can
//! NEVER be blocked. Everything else the holder may block.
//!
//! Mechanics — ALL measured on redfin (Pixel 5, Android 14) 2026-11-28:
//!   • iptables v1.8.7 (legacy), /system/bin/iptables; ip6tables is a
//!     SYMLINK to the same image. The guard classifies both verbs
//!     DANGEROUS; this op is the sanctioned writer.
//!   • `-m owner --uid-owner N -j REJECT` works on BOTH stacks
//!     (probe: rule accepted, listing shows
//!     `-A <chain> -m owner --uid-owner N -j REJECT
//!     --reject-with icmp-port-unreachable`).
//!   • Blocking is instant and fails the app FAST: ping as the blocked
//!     app uid via run-as → `0 packets transmitted, +1 errors`, exit 1
//!     (REJECT, not a DROP hang). Removing the rule restores 38 ms RTT.
//!   • `-C` is the idempotent existence check (absent → exit 1
//!     "No chain/target/match by that name."; present → exit 0), so both
//!     stacks are reconciled with check-then-add/check-then-delete.
//!   • Single-user device (pm list users → UserInfo{0:Owner}); uid
//!     resolution via `stat -c %u /data/data/<pkg>` (measured:
//!     com.topjohnwu.magisk → 10258, app.evonext.debug → 10263).
//!   • ip6tables is REQUIRED alongside iptables: a v4-only block leaks
//!     IPv6 and the "blocked" app keeps working over v6.
//!
//! Rules live in a dedicated chain `rma_fw` hooked first in OUTPUT so no
//! earlier terminating ACCEPT can bypass the block:
//!   iptables -N rma_fw; iptables -I OUTPUT 1 -j rma_fw
//!   iptables -A rma_fw -m owner --uid-owner N -j REJECT
//! Kernel rules die on reboot — the block list is persisted to
//! `$STATE_DIR/firewall.json` (0600) and re-applied (and reconciled
//! against reality: uid drift, uninstalls) at every daemon start, so
//! blocks survive reboots. The saved uid lets a stale rule (whose uid
//! could be REUSED by a new install) be deleted by uid even after the
//! package is gone.
//!
//! Output shapes (su-invoked by AppsModule.kt rootzdFirewall*):
//!   rootzd firewall list --json → {"blocked": [{"package": p, "uid": n,
//!                                "network": "any|wifi|cell",
//!                                "rules_v4": bool, "rules_v6": bool}]}
//!   rootzd firewall block <pkg> [--network any|wifi|cell]  → human lines, exit 0
//!   rootzd firewall allow <pkg>  → human lines, exit 0
//!
//! Per-network scoping (owner-approved v1 design 2026-12-09,
//! docs/HANDOFF-2026-12-09-per-network-firewall-design.md): wifi = -o wlan+,
//! cell = -o rmnet+, any = no -o clause — ALL probed on redfin 2026-12-09
//! on both stacks; scoped rules are stateless per-packet interface matches
//! (no runtime chain-switching). Absent `network` in old state files loads
//! as Any (serde default) — backwards compatible.
//!
//! Audit: state-changing local holder actions append to $STATE_DIR/audit.log
//! via audit::event (same best-effort posture as the relay lane's).

use std::process::Command;

use serde::{Deserialize, Serialize};

use crate::audit;

/// The only chain this op writes. Never touched by any other writer; the
/// relay lane's raw `iptables` lines are refused by the guard.
const CHAIN: &str = "rma_fw";

/// The self-lockout invariant, hardcoded (measured uids + family):
/// uid 0 = rootzd's own relay/heartbeat lane; uid 2000 = adb/shell
/// (wireless-ADB remote support); the family = the main app UI/API/
/// backups and the Rootz relay daemon. Family list mirrors the repo's
/// own-package set (repo rule 6). BLOCKING ANY OF THESE COULD BRICK
/// REMOTE SUPPORT — never remove an entry without an owner ruling.
pub(crate) const NEVER_BLOCK_UIDS: [u32; 2] = [0, 2000];
pub(crate) const NEVER_BLOCK_PKGS: [&str; 4] = [
    "com.rootmyandroid",
    "com.rootmyandroid.preview",
    "com.rootmyandroid.guardian_angel",
    "com.rootmyandroid.rootz",
];

/// Per-network rule scope (owner-approved v1 design 2026-12-09,
/// docs/HANDOFF-2026-12-09-per-network-firewall-design.md — Wi-Fi /
/// Cellular / All, no SSID in v1).
#[derive(Serialize, Deserialize, Clone, Copy, PartialEq, Eq, Debug, Default)]
#[serde(rename_all = "lowercase")]
pub(crate) enum Scope {
    /// Every egress network — no `-o` clause (today's behavior, the
    /// default; absent field in old state files deserializes to this).
    #[default]
    Any,
    /// Wi-Fi only — `-o wlan+` (prefix wildcard: covers wlan0 and
    /// siblings; probed on redfin 2026-12-09, both stacks).
    Wifi,
    /// Cellular only — `-o rmnet+` (covers rmnet_data0 and siblings;
    /// probed on redfin 2026-12-09, both stacks).
    Cell,
}

impl Scope {
    /// The egress-interface clause for rule construction. The kernel
    /// matches the egress interface per packet (the ip-rule per-oif
    /// tables measured 2026-12-09), so scoped rules need NO runtime
    /// chain-switching — stateless per-packet matching.
    fn out_iface(self) -> Option<&'static str> {
        match self {
            Scope::Any => None,
            Scope::Wifi => Some("wlan+"),
            Scope::Cell => Some("rmnet+"),
        }
    }

    /// Parse the CLI value for `--network` (case-insensitive).
    fn parse(s: &str) -> Option<Scope> {
        match s.to_ascii_lowercase().as_str() {
            "any" => Some(Scope::Any),
            "wifi" => Some(Scope::Wifi),
            "cell" | "cellular" => Some(Scope::Cell),
            _ => None,
        }
    }

    fn label(self) -> &'static str {
        match self {
            Scope::Any => "any",
            Scope::Wifi => "wifi",
            Scope::Cell => "cell",
        }
    }
}

/// Persisted block-list entry. The uid is saved so a rule whose package
/// was uninstalled can still be deleted by uid (uids are reused by new
/// installs — a stale rule must never outlive its package). `network`
/// is the per-network scope (owner-approved 2026-12-09); it defaults to
/// Any so pre-scope state files load unchanged (serde default).
#[derive(Serialize, Deserialize, Clone, PartialEq, Debug)]
pub(crate) struct Blocked {
    pub package: String,
    pub uid: u32,
    #[serde(default)]
    pub network: Scope,
}

#[derive(Serialize, Deserialize, Clone, PartialEq, Debug, Default)]
struct FirewallState {
    blocked: Vec<Blocked>,
}

fn state_path() -> std::path::PathBuf {
    crate::identity::state_dir().join("firewall.json")
}

fn load_state() -> FirewallState {
    match std::fs::read_to_string(state_path()) {
        Ok(s) => serde_json::from_str(&s).unwrap_or_default(),
        Err(_) => FirewallState::default(),
    }
}

fn save_state(state: &FirewallState) -> i32 {
    let dir = crate::identity::state_dir();
    let _ = std::fs::create_dir_all(&dir);
    let path = state_path();
    let body = match serde_json::to_string_pretty(state) {
        Ok(b) => b,
        Err(e) => {
            eprintln!("rootzd: firewall state encode failed: {e}");
            return 1;
        }
    };
    if let Err(e) = std::fs::write(&path, body) {
        eprintln!("rootzd: firewall state write failed: {e}");
        return 1;
    }
    use std::os::unix::fs::PermissionsExt;
    let _ = std::fs::set_permissions(&path, std::fs::Permissions::from_mode(0o600));
    0
}

/// The never-block boundary as one check — family package or reserved uid.
pub(crate) fn never_block(pkg: &str, uid: u32) -> bool {
    NEVER_BLOCK_PKGS.iter().any(|p| *p == pkg) || NEVER_BLOCK_UIDS.contains(&uid)
}

/// Parse `stat -c %u` output ("10263\n") into a uid. Non-numeric or
/// empty output (missing data dir → not installed) is None.
pub(crate) fn parse_uid(stat_out: &str) -> Option<u32> {
    stat_out.trim().parse::<u32>().ok()
}

/// Thin executor for one iptables-family binary. Never surfaces raw
/// command text to any relay lane — this is rootzd's own call.
///
/// `-w 2`: wait up to 2 s on the xtables lock before failing (de1984
/// review adoption, owner approval 2026-11-29). Without it a concurrent
/// iptables user (any other root app mid-apply) makes our call die with
/// the lock error instead of waiting its turn. Measured on redfin
/// 2026-11-29: iptables v1.8.7 (and its ip6tables symlink) accept -w.
fn run_iptables(binary: &str, args: &[&str]) -> (bool, String) {
    let mut full: Vec<&str> = vec!["-w", "2"];
    full.extend_from_slice(args);
    match Command::new(binary).args(&full).output() {
        Ok(o) => (
            o.status.success(),
            String::from_utf8_lossy(&o.stderr).trim().to_string(),
        ),
        Err(e) => (false, format!("{binary} failed to start: {e}")),
    }
}

/// Both stacks — the v6 lane is not optional (a v4-only block leaks).
const STACKS: [&str; 2] = ["iptables", "ip6tables"];

fn rule_args(uid: u32, verb: &str, scope: Scope) -> Vec<String> {
    let mut args = vec![
        verb.to_string(),
        CHAIN.to_string(),
        "-m".to_string(),
        "owner".to_string(),
        "--uid-owner".to_string(),
        uid.to_string(),
    ];
    // The scoped clause rides INSIDE the rule (probe 2026-12-09: the -v
    // listing shows `out wlan+` / `out rmnet+` in the rule itself) —
    // stateless per-packet interface matching, same order as probed:
    // -A rma_fw -m owner --uid-owner N -o <iface> -j REJECT.
    if let Some(iface) = scope.out_iface() {
        args.push("-o".to_string());
        args.push(iface.to_string());
    }
    args.push("-j".to_string());
    args.push("REJECT".to_string());
    args
}

/// Ensure the chain exists and is hooked first in OUTPUT (idempotent).
fn ensure_chain() -> Result<(), String> {
    for stack in STACKS {
        let (ok, err) = run_iptables(stack, &["-N", CHAIN]);
        if !ok && !err.contains("already exists") {
            return Err(format!("{stack} -N {CHAIN}: {err}"));
        }
        // Hooked first so no earlier terminating ACCEPT can bypass us.
        let (hooked, _) = run_iptables(stack, &["-C", "OUTPUT", "-j", CHAIN]);
        if !hooked {
            let (ok, err) = run_iptables(stack, &["-I", "OUTPUT", "1", "-j", CHAIN]);
            if !ok {
                return Err(format!("{stack} -I OUTPUT 1 -j {CHAIN}: {err}"));
            }
        }
    }
    Ok(())
}

/// Check (with -C) whether the uid rule exists on one stack.
fn rule_exists(stack: &str, uid: u32, scope: Scope) -> bool {
    let args: Vec<String> = rule_args(uid, "-C", scope);
    let refs: Vec<&str> = args.iter().map(|s| s.as_str()).collect();
    let (ok, _) = run_iptables(stack, &refs);
    ok
}

/// Add or remove the uid rule on one stack; idempotent on both paths.
fn rule_set(stack: &str, uid: u32, scope: Scope, add: bool) -> Result<(), String> {
    let verb = if add { "-A" } else { "-D" };
    let want = rule_exists(stack, uid, scope);
    if add == want {
        return Ok(());
    }
    let args = rule_args(uid, verb, scope);
    let refs: Vec<&str> = args.iter().map(|s| s.as_str()).collect();
    let (ok, err) = run_iptables(stack, &refs);
    if !ok && !(add && err.contains("Chain already exists")) {
        return Err(format!("{stack} {verb} {CHAIN} uid {uid}: {err}"));
    }
    Ok(())
}

/// Current uid of a package via its data dir (`stat -c %u`); None when
/// the package has no user-0 data dir (not installed for this user).
///
/// PATH IS `/proc/1/root/data/user/0/<pkg>` — NEVER bare `/data/...`:
/// measured on redfin 2026-11-28 (logging wrapper around the module
/// binary, the main app's own su context), this Magisk build runs su
/// commands in the CALLER's mount namespace and Android app-data
/// isolation makes BOTH `/data/data` AND `/data/user/0` empty there
/// (0 entries, stat ENOENT even as uid 0) — while init's view via
/// /proc/1/root shows the full shared tree: `stat` resolved
/// app.evonext.debug → 10263 and `ls` saw all 318 packages live from
/// the app's own lane.
fn uid_of(pkg: &str) -> Option<u32> {
    let out = Command::new("stat")
        .arg("-c")
        .arg("%u")
        .arg(format!("/proc/1/root/data/user/0/{pkg}"))
        .output()
        .ok()?;
    parse_uid(&String::from_utf8_lossy(&out.stdout))
}

/// Apply/reconcile the persisted state against the live kernel rules:
/// for every blocked package re-resolve the uid (installs move uids),
/// repair drifted rules, delete rules for uninstalled packages (stale
/// uids must not linger — they get reused), and prune the state file.
/// Called at every daemon start; never fatal.
pub fn reapply() {
    let mut state = load_state();
    let mut changed = false;
    let mut kept: Vec<Blocked> = Vec::new();
    for entry in state.blocked.drain(..) {
        match uid_of(&entry.package) {
            Some(uid) if !never_block(&entry.package, uid) => {
                if let Err(e) = ensure_chain() {
                    eprintln!("rootzd: firewall reapply: {e}");
                    continue;
                }
                let mut ok = true;
                if uid != entry.uid {
                    for stack in STACKS {
                        let _ = rule_set(stack, entry.uid, entry.network, false);
                    }
                }
                for stack in STACKS {
                    if let Err(e) = rule_set(stack, uid, entry.network, true) {
                        eprintln!("rootzd: firewall reapply: {e}");
                        ok = false;
                    }
                }
                if ok {
                    if uid != entry.uid {
                        changed = true;
                    }
                    kept.push(Blocked {
                        package: entry.package.clone(),
                        uid,
                        network: entry.network,
                    });
                }
            }
            _ => {
                // Uninstalled (or never-touch) → remove every stale rule.
                for stack in STACKS {
                    let _ = rule_set(stack, entry.uid, entry.network, false);
                }
                changed = true;
            }
        }
    }
    state.blocked = kept;
    if changed {
        let _ = save_state(&state);
    }
    if !state.blocked.is_empty() {
        println!(
            "rootzd: firewall: {} blocked package(s) re-applied",
            state.blocked.len()
        );
    }
}

fn block(pkg: &str, scope: Scope) -> i32 {
    if !crate::apps::valid_pkg(pkg) {
        eprintln!("rootzd: invalid package name {pkg:?}");
        return 2;
    }
    let Some(uid) = uid_of(pkg) else {
        eprintln!("rootzd: no data dir for {pkg} (not installed?)");
        return 1;
    };
    if never_block(pkg, uid) {
        eprintln!(
            "rootzd: refusing to block {pkg} — the Root My Android family, root and adb are never blockable (self-lockout invariant)"
        );
        return 1;
    }
    if let Err(e) = ensure_chain() {
        eprintln!("rootzd: firewall: {e}");
        return 1;
    }
    // Rescoping an existing block: the previous scope's rules must go
    // first (both stacks, old scope) — e.g. wifi→any must not leave the
    // wifi-only rule behind alongside the new broader one, and
    // any→wifi must remove the all-networks rule.
    let mut failed = false;
    if let Some(existing) = load_state().blocked.iter().find(|b| b.package == pkg) {
        if existing.network != scope {
            for stack in STACKS {
                let _ = rule_set(stack, uid, existing.network, false);
            }
        }
    }
    for stack in STACKS {
        if let Err(e) = rule_set(stack, uid, scope, true) {
            eprintln!("rootzd: firewall: {e}");
            failed = true;
        }
    }
    if failed {
        return 1;
    }
    let mut state = load_state();
    if let Some(existing) = state.blocked.iter_mut().find(|b| b.package == pkg) {
        existing.uid = uid;
        existing.network = scope;
    } else {
        state.blocked.push(Blocked {
            package: pkg.to_string(),
            uid,
            network: scope,
        });
    }
    state.blocked.sort_by(|a, b| a.package.cmp(&b.package));
    let rc = save_state(&state);
    audit::event(&format!(
        "firewall block {pkg} uid={uid} network={}",
        scope.label()
    ));
    println!(
        "{pkg} blocked (uid {uid}, IPv4 + IPv6, network: {})",
        scope.label()
    );
    rc
}

fn allow(pkg: &str) -> i32 {
    if !crate::apps::valid_pkg(pkg) {
        eprintln!("rootzd: invalid package name {pkg:?}");
        return 2;
    }
    let mut state = load_state();
    let Some(idx) = state.blocked.iter().position(|b| b.package == pkg) else {
        println!("{pkg} not blocked");
        return 0;
    };
    let entry = state.blocked.remove(idx);
    let mut failed = false;
    // Remove by the CURRENT uid first; if the uid drifted, also sweep the
    // saved one. Uninstalled packages have no current uid — the saved
    // rule is exactly what must go. The saved scope decides WHICH rule
    // goes (the entry's own network).
    for uid in [uid_of(pkg), Some(entry.uid)].into_iter().flatten() {
        for stack in STACKS {
            if let Err(e) = rule_set(stack, uid, entry.network, false) {
                eprintln!("rootzd: firewall: {e}");
                failed = true;
            }
        }
    }
    if failed {
        return 1;
    }
    let rc = save_state(&state);
    audit::event(&format!(
        "firewall allow {pkg} (was uid={}, network={})",
        entry.uid,
        entry.network.label()
    ));
    println!("{pkg} unblocked");
    rc
}

fn list(json: bool) -> i32 {
    let state = load_state();
    if json {
        let entries: Vec<serde_json::Value> = state
            .blocked
            .iter()
            .map(|b| {
                serde_json::json!({
                    "package": b.package.clone(),
                    "uid": b.uid,
                    "network": b.network.label(),
                    "rules_v4": rule_exists("iptables", b.uid, b.network),
                    "rules_v6": rule_exists("ip6tables", b.uid, b.network),
                })
            })
            .collect();
        println!("{}", serde_json::json!({ "blocked": entries }));
    } else {
        if state.blocked.is_empty() {
            println!("no blocked packages");
        }
        for b in &state.blocked {
            let v4 = if rule_exists("iptables", b.uid, b.network) { "v4✓" } else { "v4✗" };
            let v6 = if rule_exists("ip6tables", b.uid, b.network) { "v6✓" } else { "v6✗" };
            println!(
                "{} uid={} [{}] {} {}",
                b.package,
                b.uid,
                b.network.label(),
                v4,
                v6
            );
        }
    }
    0
}

/// `rootzd firewall block|allow|list [--json] [--network any|wifi|cell]`
/// — local CLI entry (main.rs). The `--network` flag scopes a block to
/// one egress family (owner-approved v1 design 2026-12-09); it defaults
/// to Any (every network — today's behavior).
pub fn cli(args: &[String]) -> i32 {
    let Some(op) = args.first() else {
        eprintln!("rootzd: firewall needs block|allow|list");
        return 2;
    };
    // --network <value> (space form) or --network=<value> — only the
    // block op consumes it.
    let network_value: Option<String> = args
        .iter()
        .position(|a| a == "--network")
        .and_then(|i| args.get(i + 1).cloned())
        .or_else(|| {
            args.iter()
                .find_map(|a| a.strip_prefix("--network=").map(|s| s.to_string()))
        });
    match op.as_str() {
        "block" => match args.get(1) {
            Some(p) => {
                let scope = match network_value.as_deref() {
                    None => Scope::Any,
                    Some(v) => match Scope::parse(v) {
                        Some(s) => s,
                        None => {
                            eprintln!("rootzd: unknown network scope {v:?} (any|wifi|cell)");
                            return 2;
                        }
                    },
                };
                block(p, scope)
            }
            None => {
                eprintln!("rootzd: firewall block needs a package name");
                2
            }
        },
        "allow" => match args.get(1) {
            Some(p) => allow(p),
            None => {
                eprintln!("rootzd: firewall allow needs a package name");
                2
            }
        },
        "list" => list(args.iter().any(|a| a == "--json")),
        other => {
            eprintln!("rootzd: unknown firewall op {other:?}");
            2
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn never_block_boundary() {
        // Family + the two reserved uids (measured: root=0, adb=2000).
        assert!(never_block("com.rootmyandroid", 10247));
        assert!(never_block("com.rootmyandroid.preview", 10248));
        assert!(never_block("com.rootmyandroid.guardian_angel", 10249));
        assert!(never_block("com.rootmyandroid.rootz", 10250));
        assert!(never_block("anything", 0));
        assert!(never_block("anything", 2000));
        // Everyone else is blockable (holder's choice, local UI only).
        assert!(!never_block("com.topjohnwu.magisk", 10258));
        assert!(!never_block("app.evonext.debug", 10263));
        assert!(!never_block("com.google.android.apps.nexuslauncher", 10225));
    }

    #[test]
    fn parse_uid_stat_fixture() {
        // Measured on redfin 2026-11-28: `stat -c %u /data/data/<pkg>`.
        assert_eq!(parse_uid("10263\n"), Some(10263));
        assert_eq!(parse_uid("10258"), Some(10258));
        assert_eq!(parse_uid(""), None);
        assert_eq!(parse_uid("stat: '/data/data/x': No such file\n"), None);
        // stat prints the error on stderr; stdout is empty → None either way.
        assert_eq!(parse_uid("-1\n"), None); // u32 rejects negatives
    }

    #[test]
    fn state_roundtrip_and_sort() {
        let mut st = FirewallState::default();
        st.blocked.push(Blocked { package: "b.app".into(), uid: 2, network: Scope::Wifi });
        st.blocked.push(Blocked { package: "a.app".into(), uid: 1, network: Scope::Any });
        let json = serde_json::to_string(&st).unwrap();
        let back: FirewallState = serde_json::from_str(&json).unwrap();
        assert_eq!(back, st);
        // A corrupt file must never panic the daemon — default (empty).
        assert!(serde_json::from_str::<FirewallState>("{ nope").is_err());
    }

    #[test]
    fn old_state_loads_as_any() {
        // Pre-scope state files (2026-11-28 … 2026-12-09) carry no
        // `network` field — they must deserialize as Scope::Any and keep
        // working unchanged (serde default, backwards compatible).
        let old = r#"{"blocked":[{"package":"app.evonext.debug","uid":10263}]}"#;
        let st: FirewallState = serde_json::from_str(old).unwrap();
        assert_eq!(st.blocked.len(), 1);
        assert_eq!(st.blocked[0].package, "app.evonext.debug");
        assert_eq!(st.blocked[0].uid, 10263);
        assert_eq!(st.blocked[0].network, Scope::Any);
    }

    #[test]
    fn rule_args_shape() {
        // The exact argv the measured probes validated on redfin
        // (2026-11-28 unscoped; 2026-12-09 scoped — the -v listing shows
        // `out wlan+` / `out rmnet+` riding in the rule):
        // -A rma_fw -m owner --uid-owner N -j REJECT (Any: no -o clause).
        let a = rule_args(10263, "-A", Scope::Any);
        assert_eq!(
            a,
            vec!["-A", "rma_fw", "-m", "owner", "--uid-owner", "10263", "-j", "REJECT"]
        );
        let c = rule_args(0, "-C", Scope::Any);
        assert_eq!(c[0], "-C");
        assert_eq!(c[5], "0");
        // Scoped forms: the -o clause sits between the uid and the
        // target, exactly as probed.
        let w = rule_args(10263, "-A", Scope::Wifi);
        assert_eq!(
            w,
            vec!["-A", "rma_fw", "-m", "owner", "--uid-owner", "10263", "-o", "wlan+", "-j", "REJECT"]
        );
        let cell = rule_args(10263, "-D", Scope::Cell);
        assert_eq!(
            cell,
            vec!["-D", "rma_fw", "-m", "owner", "--uid-owner", "10263", "-o", "rmnet+", "-j", "REJECT"]
        );
    }

    #[test]
    fn scope_parse_and_labels() {
        // CLI parsing (case-insensitive; cell/cellular aliases).
        assert_eq!(Scope::parse("any"), Some(Scope::Any));
        assert_eq!(Scope::parse("wifi"), Some(Scope::Wifi));
        assert_eq!(Scope::parse("WiFi"), Some(Scope::Wifi));
        assert_eq!(Scope::parse("cell"), Some(Scope::Cell));
        assert_eq!(Scope::parse("CELLULAR"), Some(Scope::Cell));
        assert_eq!(Scope::parse("ssids"), None); // v2 territory, invalid in v1
        assert_eq!(Scope::parse(""), None);
        assert_eq!(Scope::Any.label(), "any");
        assert_eq!(Scope::Wifi.label(), "wifi");
        assert_eq!(Scope::Cell.label(), "cell");
        // The egress clause per scope (probed forms, design doc §1).
        assert_eq!(Scope::Any.out_iface(), None);
        assert_eq!(Scope::Wifi.out_iface(), Some("wlan+"));
        assert_eq!(Scope::Cell.out_iface(), Some("rmnet+"));
    }
}
