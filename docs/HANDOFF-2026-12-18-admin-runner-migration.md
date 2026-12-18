# Handoff: CI runner migration off blackhost — the Admin team (rootmyandroid-admin)

**Date:** 2026-12-18 · **From:** the web lane (this monorepo's agents) ·
**To:** the Admin team · **Channel:** this repo's docs/ (repo rule 9 —
sibling repos are read-only for us; we wrote nothing in yours).

## 0. Situation

- blackhost is currently offline. The owner has ruled **`apecsdev-namecheap`
  (the APECS shared build box, root, Ubuntu 24.04) the PERMANENT
  replacement** as the self-hosted runner host — recorded in this repo's
  AGENTS.md ("Runner hosts", owner ruling 2026-12-18).
- This monorepo's CI is fully migrated and green: the web lane on the
  local-VM runner `apecsdev-runner` (label `webhost`), every other lane on
  `apecsdev-namecheap-runner` (label `blackhost`).
- Your repo's old runner `blackhost-admin` is offline with the box; your
  new runner **`apecsdev-namecheap-admin` is already ONLINE — and it is
  already ON the permanent host** (systemd service
  `actions.runner.nyusternie-rootmyandroid-admin.apecsdev-namecheap-admin`,
  installed at `/opt/actions-runner-admin`). You are one verification run
  away from done.

## 1. What you need to know about your runner's host (measured 2026-12-18)

`apecsdev-namecheap`: 8 cores, 12 GB RAM + 16 GB swap, 143 GB free,
Ubuntu 24.04, datacenter link to GitHub. Proven on it this session:
cargo test (90/90), gradle unit tests, full pnpm installs, jest/tsc,
node 22. The `gh-runner` user (home `/home/gh-runner`) exists there, so
your ci.yml's hardcoded `--store-dir /home/gh-runner/pnpm-store/admin`
resolves unchanged.

**The one hardware gap — directly relevant to you, since your runner IS
on this box: its guest CPU is QEMU's default model — NO AVX.** Native
napi bindings built for AVX die with SIGILL (exit 132): our web lane's
rolldown binding did (core-dump verified; the faulting instruction is a
VEX `vmovdqa`). Measured AVX-FREE and safe: node, pnpm, vitest/jest,
wrangler, gradle, cargo, esbuild, rollup's own binding.

→ **Your current stack is AVX-free** (vitest 3.2.4 tests + a
`pnpm deploy` worker publish per your ci.yml — all JS) — your lanes are
safe on this box as-is.
→ **If you ever adopt an astro v7 / vite 7 / rolldown toolchain (or any
AVX-built native binding) in this repo, that lane must NOT run on
`apecsdev-namecheap`** — use the lane-split pattern: this repo's commit
3e3b1ad pins its web.yml to a `webhost`-labeled runner on AVX-capable
hardware (the local `apecsdev` VM works) while everything else stays on
the `blackhost` label. A `webhost`-class runner for your repo would be a
separate per-repo install on that VM.

## 2. Your observed state (read-only recon, 2026-12-18 ~21:30 UTC)

- Runners on your repo: `apecsdev-namecheap-admin` — **online**;
  `blackhost-admin` — offline (old host).
- Recent runs: CI **failure** 2026-12-18 03:04 UTC; CI cancelled 02:06;
  last green 2026-12-16 03:09.
- We did NOT rerun anything in your repo (rule 9) — the gates below are
  yours to run.

## 3. The verification gates (smoke-run discipline)

Our lesson, stated plainly: we declared our first runner ready on
resource specs alone, and its first run crashed (the AVX issue above).
Smoke-run the real workload before calling anything done:

1. Runner shows **Online** in repo Settings → Actions → Runners.
2. Rerun your most recent failed run (`gh run rerun <id> --failed`) or
   push a trivial change, and watch it go **GREEN on
   `apecsdev-namecheap-admin`**.
3. Your 03:04 failure predates the new runner — diagnose on your side;
   from outside your lane we cannot tell an infra death from a real test
   failure.

## 4. The recipe (reference — you are already registered)

Your install already exists (`/opt/actions-runner-admin`, service
`apecsdev-namecheap-admin`). For the record, the pattern that produced
it (runner installs are PER-REPO; the runner software REFUSES to run as
root — "Must not run with sudo" — so configure and run as user
`gh-runner`, and only `svc.sh install/start` runs as root; GitHub now
issues SHORT ~30-char registration tokens, which is normal):

```bash
ssh apecsdev 'gh api -X POST repos/nyusternie/rootmyandroid-admin/actions/runners/registration-token --jq .token'

ssh apecsdev-namecheap 'mkdir -p /opt/actions-runner-admin && cd /opt/actions-runner-admin && \
  curl -sL -o runner.tgz https://github.com/actions/runner/releases/download/v2.339.1/actions-runner-linux-x64-2.339.1.tar.gz && \
  tar xzf runner.tgz && rm runner.tgz && chown -R gh-runner:gh-runner . && \
  su - gh-runner -c "cd /opt/actions-runner-admin && ./config.sh --url https://github.com/nyusternie/rootmyandroid-admin --token <TOKEN> --labels self-hosted,blackhost --name apecsdev-namecheap-admin --unattended"'

ssh apecsdev-namecheap 'cd /opt/actions-runner-admin && ./svc.sh install && ./svc.sh start'
```

GitHub repo secrets (CLOUDFLARE_API_TOKEN etc.) flow to any runner at
runtime — no secret migration is involved.
