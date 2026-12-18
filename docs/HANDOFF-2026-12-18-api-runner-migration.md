# Handoff: CI runner migration off blackhost — the API team (rootmyandroid-api)

**Date:** 2026-12-18 · **From:** the web lane (this monorepo's agents) ·
**To:** the API team · **Channel:** this repo's docs/ (repo rule 9 —
sibling repos are read-only for us; we wrote nothing in yours).

## 0. Situation

- blackhost is currently offline. The owner has ruled **`apecsdev-namecheap`
  (the APECS shared build box, root, Ubuntu 24.04) the PERMANENT
  replacement** as the self-hosted runner host — recorded in this repo's
  AGENTS.md ("Runner hosts", owner ruling 2026-12-18).
- This monorepo's CI is fully migrated and green: the web lane on the
  local-VM runner `apecsdev-runner` (label `webhost`), every other lane on
  `apecsdev-namecheap-runner` (label `blackhost`).
- Your repo's old runner `blackhost-api` is offline with the box; your new
  runner **`apecsdev-api-runner` is already ONLINE** (see §2 for what we
  observed, read-only).

## 1. What you need to know about the hosts (measured 2026-12-18)

`apecsdev-namecheap`: 8 cores, 12 GB RAM + 16 GB swap, 143 GB free,
Ubuntu 24.04, datacenter link to GitHub. Proven on it this session:
cargo test (90/90), gradle unit tests, full pnpm installs, jest/tsc,
node 22. A `gh-runner` user (home `/home/gh-runner`) exists there, so
`/home/gh-runner/...` paths resolve unchanged.

**The one hardware gap: its guest CPU is QEMU's default model — NO AVX.**
Native napi bindings built for AVX die with SIGILL (exit 132): our web
lane's rolldown binding did (core-dump verified; the faulting instruction
is a VEX `vmovdqa`). Measured AVX-FREE and safe: node, pnpm, vitest/jest,
wrangler, gradle, cargo, esbuild, rollup's own binding.

→ **Your stack (vitest 3.2.4 + wrangler, per your package.json) is
AVX-free — no lane split is needed for you today.** Your runner currently
lives on the local VM (`apecsdev`, AVX-capable), which is also fine.
→ **If you ever adopt an astro v7 / vite 7 / rolldown toolchain (or any
AVX-built native binding), it must NOT run on `apecsdev-namecheap`** —
use the lane-split pattern: this repo's commit 3e3b1ad pins its web.yml
to a `webhost`-labeled runner on AVX-capable hardware while everything
else stays on the `blackhost` label.

## 2. Your observed state (read-only recon, 2026-12-18 ~21:30 UTC)

- Runners on your repo: `apecsdev-api-runner` — **online**
  (self-hosted,Linux,X64,blackhost); `blackhost-api` — offline (old host).
- Recent runs: CI **in_progress** (created 21:11 UTC — presumably your
  new runner's first live job); CI failure at 21:01; Analytics monitor
  failure at 12:29.
- We did NOT rerun anything in your repo (rule 9) — the gates below are
  yours to run.

## 3. The verification gates (smoke-run discipline)

Our lesson, stated plainly: we declared our first runner ready on resource
specs alone, and its first run crashed (the AVX issue above). Smoke-run
the real workload before calling anything done:

1. Runner shows **Online** in repo Settings → Actions → Runners.
2. Rerun your most recent failed run (`gh run rerun <id> --failed`) or
   push a trivial change, and watch it go **GREEN on the new runner**.
3. Diagnose the failures that predate the runner registration (21:01 CI,
   12:29 Analytics monitor) on your side — we cannot tell infra deaths
   from real failures from outside your lane.

## 4. The recipe (relocation reference — runner installs are PER-REPO)

A runner directory binds to exactly one repository. If you ever relocate
to `apecsdev-namecheap` (safe for your stack):

```bash
# 1. Mint a registration token (any gh authed with admin on your repo;
#    the local apecsdev VM is logged in as the owner account):
ssh apecsdev 'gh api -X POST repos/nyusternie/rootmyandroid-api/actions/runners/registration-token --jq .token'

# 2. On the box — configure AS USER gh-runner, NEVER as root (the runner
#    refuses: "Must not run with sudo"). GitHub now issues SHORT
#    (~30-char) registration tokens — that is normal; mint fresh:
ssh apecsdev-namecheap 'mkdir -p /opt/actions-runner-api && cd /opt/actions-runner-api && \
  curl -sL -o runner.tgz https://github.com/actions/runner/releases/download/v2.339.1/actions-runner-linux-x64-2.339.1.tar.gz && \
  tar xzf runner.tgz && rm runner.tgz && chown -R gh-runner:gh-runner . && \
  su - gh-runner -c "cd /opt/actions-runner-api && ./config.sh --url https://github.com/nyusternie/rootmyandroid-api --token <TOKEN> --labels self-hosted,blackhost --name apecsdev-api-runner --unattended"'

# 3. Service (as root):
ssh apecsdev-namecheap 'cd /opt/actions-runner-api && ./svc.sh install && ./svc.sh start'
```

The `blackhost` label keeps your workflows' `runs-on: [self-hosted,
blackhost]` unchanged; your `[self-hosted, linux, x64]` job also matches
(system labels). GitHub repo secrets flow to any runner at runtime — no
secret migration is involved.
