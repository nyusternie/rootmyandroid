# HANDOFF 2026-12-20 — SESSION END: launch day, the web lane shipped 100% in one CI cycle

To: the next web/monorepo session (this session is being compacted —
this doc + the AGENTS.md SESSION STATE 2026-12-20 block are the record).
From: the 2026-12-19/20 web-lane session.

## 1. The commit ledger (what shipped, what didn't)

| Commit | Content | State |
|---|---|---|
| `58daff1` | vitest testTimeout 30s (the webhost-VM e2e flake fix) | pushed; deployed via the admin cycle |
| `a71ddcb` | the r.72 card-rail purge, web side (agents.astro tool rename + crypto-only copy, llms.txt, home blurb ×4 incl. the zh/ru/ko voucher words the 12-17 sweep missed, guru.astro comment, terms/refunds/privacy on-ramp→PayPal, date bumps) + the api-lane review reply doc | pushed; deployed; live-verified |
| `7c297bd` | the ADMIN team's r.81/r.87 wave — ABSORBED this lane's four completion fixes (the-gurus FAQ#1 + description, aiPromise ×4, llms.txt Gurus line) | pushed; deployed; live-verified (§1 below) |
| `ecdf007` | the admin handoff builds: mode-aware widget (r.85), /r route + Invite cards (web+app), r.78 backup CTA + FOSS, app PLAN_CATALOG r.41 fix + r.15 plain-text top-up | pushed (superseded in CI by 0516b78) |
| `2c64708` | the launch map (docs-only, CI-silent) | pushed |
| `0516b78` | **everything gated + deployed in ONE run (50540057938, GREEN)**: ecdf007's content + the /account crypto entry + the /scan save signal + the api→web handoff doc | **pushed, deployed, LIVE** |
| `68f1381` | the truthful-fdroid verbiage (r.16) — SEVEN spots | **PUSHED, LIVE** (deployed via the a11c481 green run) |
| `f47092b` | /agents: MCP catalog re-verified live — 13 tools, verify_feature row retired | **PUSHED, LIVE** (curl -L: "13 tools", verify_feature 0 hits) |
| `c92c7d5` | app version 26.12.19 (versionCode 20261219) + changelog | **PUSHED — the RELEASE: android.yml green, tag v26.12.19 cut at c92c7d5, both APKs published (app-fdroid-release.apk = the F-Droid recipe's Binaries name)** |
| `a11c481` | the harness consumer re-land (rootzd commands.rs + heartbeat hook) | **PUSHED, rootzd GREEN — the device half of the AUTOMATED loop is on master** |
| api `2fe5249` + `0fe5139` | Sage greeting "your Root My Android agent" + The Elder "senior" identity (their repo, owner's direct same-task order) | **PUSHED — their run deploys both on green (one load-flake rerun in flight)** |

## 2. What is LIVE and verified (cache-busted, `curl -L`!)

- The r.72 + r.81 + r.87 corrections: "never act" 0 / "does the work" >0
  on /the-gurus; "beta" 0 on /agents AND in the live widget bundle
  (`support.BuAFGwxH.js` — tags now `standard`/`premium`); /rootz ×4
  shows "runs every step" + plain PLANNED; the zh/ru/ko voucher words,
  the legal-page on-ramp fiction, and llms.txt "card & crypto" all GONE;
  agents.astro shows `create_hosted_checkout` (0 `create_card`).
- The new surfaces ship in 0516b78: the mode-aware widget, /r/{code},
  the /account Invite card + crypto entry, the /scan save panel. The
  crypto entry + scan save answer HONESTLY (503/404 paths) until the api
  team's deploy activates their routes — nothing pretends.
- **`curl -L` is mandatory** in every live grep: the site 308s to the
  trailing-slash canonical; without -L every check false-passes at 0.

## 3. The api lane's state at session end

Their 5-commit wave PUSHED + green + deployed + verified probe-by-probe
(their own report + my re-probes). The device rail is LIVE
(pending_commands claims on the heartbeat; the rootzd consumer landed
same night). Two owner-ordered prompt copy changes (Sage greeting +
senior Elder) committed to their repo (2fe5249 + 0fe5139); one load-flake
rerun in flight at session end — all their tests passed in the red run's
log (a vitest-worker RPC timeout under my concurrent web build), the
standard rerun recovery fired once the box calmed.

## 4. The next session's checklist (in order)

1. **Check the api lane's run state** (read-only: `gh run list -R
   nyusternie/rootmyandroid-api --limit 3`). When green + deployed:
2. **Live re-verify the MCP catalog** (`tools/list` — their wave fixed
   FIVE dead tools; the /agents "14 tools" count may have moved — update
   the page if so).
3. **Live-verify the /account crypto entry + the /scan save** against the
   real routes (the charge stub for audit_report currently no-ops at 0 —
   no price copy shows until the api lane activates it; that is correct).
4. **PUSH `68f1381`** (the fdroid verbiage) in the next CI window.
5. **Owner actions** (nobody else can): `NANOGPT_API_KEY`
   (`wrangler secret put ... --name rootmyandroid-api` — every agent turn
   503s without it); the r.74 two real purchases (Rootz Lite $2.50 +
   Guardian Monthly $5) → unblocks the referral ANNOUNCE; the
   analytics-monitor D1 secret (red since 12-08).
6. **Still queued (roadmap class, not launch-blocking):** the r.16 full
   UI work (the REAL balance chip + PRO state DISPLAYED on the fdroid
   flavor — App.tsx:366 gate; the verbiage half already shipped); the app
   release train (android.yml dispatch + on-device smoke + release —
   carries the PLAN_CATALOG fix, the Invite card, the r.78 countdown, the
   r.15 fix, the fdroid verbiage to PHONES); the on-device command
   consumer (harness lane — contract in the launch map).

## 5. Session lessons (standing)

- **One CI cycle**: web.yml has `cancel-in-progress: true` — a push during
  a running web run CANCELS it and gates the new head (safe: the new head
  contains everything). The owner's launch-day discipline: finish 100%
  locally (pnpm check + vitest; app: jest/tsc/eslint/gate-10), THEN one
  push. Two local-gate failures were caught BEFORE the push this session
  (a wrong import path; a missing component prop) — the discipline works.
- **The runner queue is the sequencing tool**: both lanes' CI run on the
  same single webhost-labeled runner; pushes QUEUE (serialized, no
  contention). The freeze exists to avoid concurrent load, not queueing.
- **Docs-only pushes are CI-silent** (canonical paths-ignore — verified
  twice this session) — but under a freeze order, hold even those.
- **Sibling-repo reads are the contract source**: every route-gated build
  this session was written against the api repo's WORKING TREE (their
  unpushed code) before their deploy — the builds activated cleanly.
