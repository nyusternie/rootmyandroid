# AGENTS.md ARCHIVE — the complete pre-compression record (2026-12-26)

This file is the VERBATIM copy of AGENTS.md as it stood at commit 1c56238,
immediately before the 2026-12-26 owner-ordered compression ("optimized for
OPERATIONAL purposes ONLY"). It contains every session state block, ship
chronicle, incident narrative, F-Droid release history, community-review
ledger, and superseded ruling that was removed from the live AGENTS.md.

Consult it when you need the HISTORY of a ruling or a ship (why it exists,
what was measured, which CI run proved it). The live AGENTS.md remains the
operational authority; nothing in this archive overrides it — where the two
disagree, the live file (or a newer archive block) wins.

The archive below begins at the original file's title line.

---

# AGENTS.md — Root My Android

Guidance for AI agents (and humans) working in this repository.

> [HANDOFF.md](HANDOFF.md) is the historical decision log (the Nitro→Halo
> rebrand and the pricing history through 2026-11-05). The working rules
> below — including the current price table — are the present-day
> authority.

## Mission

Restore and modernize rootmyandroid.com as a paid service (Mullvad-style
account model: no email, account-number-only). The core product uses **ADB** to
scan and analyze a physical Android device and produce a rooting / upgrade plan
— that scan core is FREE (no account). Two paid products (owner ruling
2026-11-05; GA Pro term re-ruled r.41, 2026-12-19): **Guardian Angel**
(monitoring top-ups — Lite $5/30 days with up to 2
devices, Pro $30/365 days with up to 5 devices) and **Rootz Pro**
(professional tools — Terminal Editor, Log Analysis — $15 per 365 days).
Top-ups are prepaid (Mullvad-style): add time anytime, no auto-renewal.

## Repository layout (pnpm workspace)

```
/
├── apps/
│   ├── web/          # Astro 7 static site (zero-JS content pages; vanilla TS
│   │                 # modules on the app pages that call the API at /v1)
│   ├── android/      # Root My Android (Android edition): RN 0.88 app
│   │                 # (com.rootmyandroid), jest
│   ├── ios/          # RootMyAndroid (iOS monitoring edition): RN 0.88 app
│   │                 # (bundle id com.rootmyandroid; android/ is a
│   │                 #  preview-only shell, com.rootmyandroid.preview), jest
│   ├── guardian-angel/ # React Native 0.88 app (com.rootmyandroid.guardian_angel), jest
│   ├── rootz/        # Rootz app (from scratch, com.rootmyandroid.rootz): plain Gradle
│   │                 # Kotlin — wireless-ADB pairing + shell client (complete 2026-11-09,
│   │                 # measured on blueline); rootzd bridge client for su tiers; the APK
│   │                 # is ALSO the relay DAEMON on non-rooted phones (owner ruling
│   │                 # 2026-11-11 — RelayDaemon.kt: pair → challenge → tunnel auth → E2E
│   │                 # sessions over wireless ADB, uid 2000); CI: rootz.yml
│   ├── rootzd/       # Rootz daemon: Rust, rooted Android devices — relay
│   │                 # tunnel + E2E verified live on redfin 2026-11-10
│   └── desktop/      # Root My Android Desktop — final relay CLIENT (owner
│                     # ruling 2026-11-11): Tauri v2 + Tailwind; SCAFFOLD
│                     # ONLY (see its README), not wired into CI yet
├── packages/
│   └── shared/       # rootmyandroid-shared — theme + typed /v1 API client
│                     # shared by the mobile apps (TS source, no build step)
├── .github/workflows/    # web.yml (web CI + Pages deploy gate),
│                       # android-preview.yml, rootz.yml, rootzd.yml (manual
│                       # build dispatch; rootzd cargo tests also auto-run on
│                       # master pushes touching the crate)
├── .agents/skills/   # Project agent skills (brand-image: brand canon)
├── pnpm-workspace.yaml
└── package.json      # root scripts only; private, no publish
```

- Package manager: **pnpm 11.x** (see `packageManager` in root package.json).
  Do not commit `node_modules`, `yarn.lock`, or `package-lock.json`.
- Node >= 18.17 required (CI uses Node 22).
- The API Worker (`rootmyandroid-api`, serving `rootmyandroid.com/v1`) is a
  separate codebase — it is NOT in this repository. Neither is
  `rootmyandroid-admin` (the analytics dashboard at admin.rootmyandroid.com).
  Both live in sibling repos; keep their contracts in sync deliberately
  (beacon wire contract in `src/scripts/analytics.ts`, `src/lib/api.js`).
- `nodeLinker: hoisted` is set in `pnpm-workspace.yaml` because React Native
  tooling cannot traverse pnpm's symlinked layout. Do not remove it.

## Commands

| Task            | Command                    |
| --------------- | -------------------------- |
| Install         | `pnpm install`             |
| Dev server      | `pnpm dev`                 |
| Type-check      | `pnpm check`               |
| Test (all pkgs) | `pnpm test`                |
| Build (static)  | `pnpm build`               |

CI mirrors these exactly: every push to `master` runs check → test:coverage →
build, and only then deploys `apps/web/dist` to Cloudflare Pages (see
`.github/workflows/web.yml`). **`astro check` type-checks the TEST
files too** (the `check` step = astro check + the repo gates), and
vitest says NOTHING about types — the two tools see different lib
universes (measured 2026-12-24: a push with 6 happy-dom typing errors
in new tests passed vitest 413/413 locally and went CI-red at check).
Standing pre-push law: **astro check runs whenever ANY .ts file
changed** — not just pages. **Zero-code pushes never pay a CI gate** (owner
order 2026-12-19, Pi AGENTS rule 8): `web.yml` carries the canonical
`paths-ignore: ['**.md', 'docs/**', …]` exclusion set (plus the sibling
`rootzd.yml` gate path so a combined workflow-config delivery push is silent
too); `rootzd.yml` carries the same set — crate markdown and workflow-config
pushes stay silent. Before ANY push, classify the changed files
(`git diff --name-only @{push}`); if every file is a non-executable artifact,
the push MUST trigger nothing, and a started run means the filter is wrong:
cancel it, fix it, do not poll it.

**Runner hosts (owner ruling 2026-12-18 + same-day lane split):** the
self-hosted CI runner is `apecsdev-namecheap` — runner
`apecsdev-namecheap-runner`, labels `[self-hosted, blackhost]`, running
as user `gh-runner` via systemd — the PERMANENT replacement for blackhost
for every lane EXCEPT web: its guest CPU (QEMU default model) exposes no
AVX, and the rolldown native binding the astro/vite web toolchain loads
executes AVX-only instructions — web CI SIGILLs there (core-dump-verified
2026-12-18). The WEB lane is therefore pinned AWAY: `web.yml` runs on
`[self-hosted, webhost]` = the local-VM runner `apecsdev-runner`
(relabeled from `blackhost` the same day). All other lanes (gradle,
cargo, jest, python — measured green on the new box) ride the `blackhost`
label. The `/home/gh-runner/...` paths the workflows reference resolve
unchanged on the new box, and the runner-side operational gates
(pre-push `df -h`/load preflight) now target it. blackhost's
credential-store role (rule 11) is unaffected.
**Runner-readiness gate (2026-12-18 lesson):** a runner is declared
ready only after a real workflow run goes GREEN on it — never on
resource specs alone (the namecheap box's specs said yes; its first
web run died at an AVX-only instruction its guest CPU cannot
execute — the lane split exists because of that).
**webhost runner fragility (2026-12-18, measured):** the local-VM
webhost runner (`apecsdev-runner`, ~/actions-runner) has NO systemd
service — it runs as a session process (nohup run.sh) and DIED
under a heavy load spike on the VM (15-min load avg 14), killing a
mid-job Web CI run (job failed with NO step marked red — the
signature of a dead runner). Recovery: restart run.sh + rerun the
failed job (done, green). The proper fix — installing it as a
systemd --user service — is a pending runner-infra task.
**UPDATE 2026-12-24 — the VM itself crash-loops:** the APECS
VirtualBox VM powered OFF twice within one hour (VBoxManage showed
VMState=poweroff at 17:42Z; CI runs rode the post-boot storm — the
support file ran 3× slower and a bare `vi.waitFor` (DEFAULT 1000ms)
missed its window, CI-red with 421/422 passing). Recovery measured:
`VBoxManage startvm APECS --type headless` from the workstation;
the runner auto-recovered (3 Runner processes at 1-minute uptime —
no manual run.sh needed this time), the queued job picked up, run
green. **POST-REBOOT CLOCK FLAG:** the VM clock came up ~10h AHEAD
of real time (2026-12-25 05:18 UTC vs real 2026-12-24 18:50); the
2026-12-19 hourly self-heal cron should correct it — VERIFY on the
next runner touch; never change the clock MID-JOB. **Test-discipline
law from the storm:** network-guarded `vi.waitFor` calls carry
EXPLICIT windows ({ timeout: 5000 }) — the 1000ms default is a
runner-load trap (16 hardened in support.test.ts).
**rootzd-lane provisioning on namecheap (2026-12-18):** the
rootzd.yml `cargo test --locked` step needs cargo on the scrubbed
runner PATH — the GITHUB_PATH handoff from the workflow's
self-healing rustup branch does not survive the step boundary on
this runner's env (measured: rustup installed to /root/.cargo,
next step still `cargo: command not found`, exit 127). Fix in
place: `cargo`/`rustc`/`rustup` symlinked from /root/.cargo/bin
into /usr/local/bin (the runner steps execute as root with
HOME=/root, so rustup resolves /root/.rustup; symlink fix verified
by the rerun going green).
**Known web-lane flake (2026-12-18, first red on the webhost VM):**
`src/lib/e2e.test.ts` — the real-crypto session tests — can exceed
vitest's default 5 s `testTimeout` on the VM runner under host load
(4/10 timed out on a docs-only push; rerun green, same suite passed
at c13ae14). Fix when the web lane is next touched: raise the e2e
testTimeout; rerun-failed-job is the interim recovery.

## Hard rules for agents

1. **Tests gate deploys.** `pnpm test` and `pnpm build` must both pass before
   anything is deployed to Cloudflare. Never deploy with failing or skipped
   tests, and never delete a test just to make CI green.
2. **Minimum diff.** Preserve existing logic, comments, debug sections, and
   blank-line structure. 1:1 logic parity unless a change is explicitly asked
   for. Treat every file as production-critical.
3. **No guessing.** If a fact (device behavior, ADB command semantics, payment
   provider capability) cannot be verified from the repo or an authoritative
   source, say so explicitly and ask — do not invent it.
3a. **Public repo — private matters stay out of the record.** This repository
   (commits, messages, code comments, issues, CI logs) is PUBLIC. Never put
   billing internals, payment-provider account details, business/entity
   formation details (LLC registration, agents, addresses), account numbers,
   wallet addresses, or any other private business matter into git history or
   committed files. Commit messages describe code changes only. Discuss those
   topics in chat, not in the repo.
4. **Static export.** `apps/web` is a purely static **Astro** site
   (`astro build` → `dist/`). No SSR, no Astro server adapters. Client-side
   JavaScript is limited to the vanilla TS modules on the app pages
   (`/account`, `/audit`, `/pay`, `/profile`, `/scan`, `/guardian`,
   `/terminal`, `/harness`, and `/app/<package>` — the last one ships exactly three
   modules: the analytics beacon, the inline "is it on your device?" block,
   and the support widget; its indexed content is static HTML, and the
   device answer is fetched only after the visitor types an account number,
   because an indexed page must never reveal who has what installed) that
   talk to the API Worker at `rootmyandroid.com/v1`. Content pages
   (`/`, `/guides/*`) must ship
   **zero JavaScript**. All dynamic/backend functionality lives in the
   separate `rootmyandroid-api` Cloudflare Worker. The landing page `/` is a
   sanctioned exception: it ships the support widget (owner request
   2026-11-04) and the Keep Android Open banner's dismissal-persistence
   inline script (owner ruling 2026-11-08 — once dismissed, the banner must
   not reappear on later page loads, which static HTML + CSS alone cannot
   do; the banner therefore renders ONLY on the JS-shipping pages — /,
   /account, /audit, /pay, /scan — via Base.astro's `banner` prop).
   A SECOND sanctioned exception (owner ruling 2026-12-22): the
   `/guides` INDEX ships a search filter (the owner ordered it "a
   searchable index of ALL guides") — the complete static card list
   renders unfiltered without JS; `src/scripts/guides-index.ts` is the
   progressive-enhancement filter (individual guide pages at
   `/guide/<id>` stay zero-JS).
5. **Guides are Astro content collections** (`src/content/guides/*.md`, schema
   in `src/content.config.ts`). Real, device-accurate content only — per the
   no-guessing rule, do not invent device behavior.
   **URL split (owner ruling 2026-12-22):** individual guides serve
   from `/guide/<id>` SINGULAR (the `/device/<id>` pattern);
   `/guides` is the searchable index. One-way 301s in
   `public/_redirects` (`/guides/:id` → `/guide/:id`, incl. the `.md`
   agent endpoint; bare `/guide` → `/guides`). Every guide ships WITH
   its hero card (`public/img/guides/<id>.png` + the ROOTED. success
   frame on procedure guides — see the brand-image skill's asset
   table); a new guide = one `og-batch-guides.txt` manifest line +
   `tools/assets/og-guide-batch.sh` (resumable, OCR-verified) — no
   guide page ever renders a 404ing image.
   **App detail pages** (`/app/<package>`, `src/content/apps/*.md`, shell
   `src/layouts/AppDetail.astro`) are a store-style listing per Android
   package: `/app/com.topjohnwu.magisk` answers the package-name query while
   `/Magisk` stays the editorial profile — distinct pages, linked to each
   other, never redirected into one another. Curated only: a page exists
   where the package name and the copy can be sourced from the project's own
   listing (verify `applicationId`/`namespace` upstream, never from memory).
   No ratings, download counts or screenshots — we have none. The device
   block is client-side only: an indexed page must not reveal who has what
   installed. `/apps.json` is the build-time manifest the `/guardian` list
   reads to decide which rows may link, and system apps never link.
6. **Never wipe third-party app data.** Do NOT run `pm clear`, `pm uninstall`,
   or any other data-destroying command on any package other than our own
   (`com.rootmyandroid`, `com.rootmyandroid.preview`,
   `com.rootmyandroid.guardian_angel`, `com.rootmyandroid.rootz`). Even for
   our own
   packages — and ALWAYS for anything system-level such as the launcher
   (`com.google.android.apps.nexuslauncher`) — a wipe requires a separate,
   explicit, same-turn user confirmation whose prompt names the exact
   consequence (e.g. "this erases your entire home-screen layout"). (Rule added
   2026-10-19 after a launcher `pm clear` destroyed the user's home-screen
   layout; restored from Google backup via `bmgr restore`.)
7. **Web styling is 100% Tailwind.** Since the 2026-12-20 M3 migration
   (owner order, handoff docs/HANDOFF-2026-12-20-web-m3-tailwind.md) the
   `@theme` tokens ARE the Material 3 role set — hexes verbatim from
   `packages/shared/src/theme.ts` (m3Dark default, m3Light under
   `[data-theme='light']`), with the legacy token names aliased onto M3
   roles; new styling uses the canonical M3 names (bg-surface,
   text-on-surface, bg-secondary-container…) and the M3 type + shape
   scale tokens. Everything below still applies:
   `apps/web` styles exclusively through
   Tailwind v4 (Vite plugin in `astro.config.mjs`, entry
   `src/styles/global.css`): markup uses **utilities**; shared design-system
   classes (`.panel`, `.btn`, `.row`, `.hero`, …) are composed with `@apply`
   inside global.css's `@layer base/components`; the `@theme` block is the
   single source of truth for tokens (colors are `--color-*` — `text-ok`,
   `border-line`, `bg-raise`… — fonts, and `--animate-*` keyframes). **Never**
   use inline `style=""` attributes, **never** add `<style>` blocks (scoped or
   global) to `.astro` files, and never introduce another styling system
   (CSS modules, styled-components, plain `.css` files besides global.css).
   Breakpoints are responsive variants (`min-[720px]:grid-cols-2`, …);
   pseudo-elements/states are variants (`before:content-['✓_']`, `hover:`).
   ONE sanctioned exception: **dynamic runtime-computed values** (an SVG
   gauge's `stroke-dasharray` set from TS, a frontmatter-derived max-width)
   may be carried via a CSS custom property set in `style={…}` and consumed
   by an arbitrary-value utility (`max-w-(--profile-img-w)`); client scripts
   may also write `.style.*` at runtime. Everything static is utilities-only.
   (Rule added 2026-11-08 after the owner mandated Tailwind for ALL styling
   and the whole web app was converted: inline styles and scoped `<style>`
   blocks were removed from every page and layout.)
8. **Dependencies are pinned — always.** Every dependency specifier in every
   workspace `package.json` must be EXACT (`4.3.3`, not `^4.3.3` / `~4.3.3` /
   `*` / `latest`); `workspace:*` / `file:` protocols are allowed (inherently
   exact). `.npmrc` carries `save-exact=true` so `pnpm add` writes exact
   versions; `tools/check-pinned-versions.mjs` runs in `pnpm check` (CI gate)
   and fails on any ranged specifier. Pin to the version actually resolved
   in `pnpm-lock.yaml`, then run `pnpm install` to sync the lockfile.
   (Rule added 2026-11-08: owner mandate — no package may be installable
   un-pinned.)
9. **Sibling repos are READ-ONLY — handoff docs are the only write
   channel.** `rootmyandroid-api`, `rootmyadmin`, `rootmyandroid-relay`,
   and every other sibling repo are other workstreams' codebases. In them
   the agent may ONLY read files/docs (to keep contracts in sync) and run
   read-only verification commands (test suites, status queries). It must
   NEVER: edit their files, commit or push to them, run their builds or
   deploys (`wrangler deploy`, `gradle`, `astro build`, …), provision
   secrets, or execute any other state-changing operational command —
   not even when it possesses working credentials for their
   infrastructure (credential possession confers NO authority), and not
   even when their commits carry the agent's own authorship from an
   earlier engagement. Requests to the owning team are written as handoff
   docs in THIS repo's `docs/` only. Stated explicitly per owner ruling
   2026-11-10: the agent MAY **write** handoff docs (here, in this repo);
   it may NEVER **commit** (or push) ANYTHING — code, docs, or comments —
   to a sibling repo. Only a direct, explicit, same-task
   instruction from the owner can suspend this rule.
   (Rule added 2026-11-10 after the agent prepared — and repeatedly
   offered — to deploy the `client-relay` worker itself; owner ruling:
   the relay is NOT this agent's lane.)
10. **Date-based versioning, universal.** Every version label in this
   monorepo uses `YY.M.D` (e.g. `v26.11.10`), bumped at each release;
   Android `versionCode` integers keep incrementing independently. (Ruled
   2026-11-09 for Rootz/rootzd — HANDOFF.md; extended monorepo-wide
   2026-11-10.)
11. **Credentials and critical data live on blackhost AND apecsdev — always
   two copies, never only one.** Owner ruling 2026-11-23, superseding the
   2026-11-10 "blackhost only" wording: blackhost is NOT our server, so a
   single store is a single point of loss. Both hosts are PRIMARY stores
   for sensitive data:
   - `blackhost` — `/root/...` (dir `700`, file `600`)
   - `apecsdev` — `/home/apecs/...` (dir `700`, file `600`); its existing
     convention is `~/.config/<service>/api_token`
   Every secret is written to BOTH hosts in the same task, a rotation
   rewrites BOTH, and the two copies must be byte-identical
   (`sha256sum` on each host). Adding a secret to one host only is a
   violation, and so is deleting one copy "because it is a duplicate".
   Critical data that cannot be regenerated (keystores, runner secrets,
   tokens, state) follows the same rule: at least two independent copies.
   Never store secrets on the interactive workstation outside those VMs
   (no env files, no dotfiles, no shell rc), and never in git — this repo
   is public (rule 3a). Read secrets where they live (`ssh blackhost …`,
   `ssh apecsdev …`); do not copy them to the workstation to use them.
   Verified pairs at adoption (2026-11-23, byte-identical, files `600`,
   dirs `700`): the VirusTotal key
   (`blackhost:/root/.virustotal/api-key` vs
   `apecsdev:~/.config/virustotal/api_key`), the runner secrets
   (`/home/gh-runner/secrets/` vs `apecsdev:~/.config/rootmyandroid/secrets/`),
   the Cloudflare envs (`/root/.cloudflare/` vs `apecsdev:~/.config/cloudflare/`)
   and the gh config (`/root/.config/gh/` vs `apecsdev:~/.config/gh/`).
   Added 2026-12-09: the support-mailbox credentials
   (`blackhost:/root/.pi/agent/secrets/rootmyandroid-email.env` vs
   `apecsdev:~/.config/rootmyandroid/email.env`; byte-identical, sha256
   `fa0aadf0416ddcb442f73d8f475f3f8076212877d407baa6a32d2f91fad88387`).
   **This repo's Cloudflare credentials are in `rootmyandroid.env` in those two
   directories** — `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, the R2 keys
   and the zone id (byte-identical, `sha256 b31d1815…`, checked 2026-11-26).
   The sibling `api_token` file is **not** it: it is account-scoped elsewhere
   (empty `/accounts` list, `7403`), and reaching for it wastes a session.
   `sansbank:~/.cloudflare/api-token-d1` is D1-capable but belongs to Sansbank
   DAO, which does not contain this project's databases.
   Complements rule 9
   (possession confers no authority) and rule 3a. History: the 2026-11-10
   wording ("EVERYTHING SHOULD STAY ON blackhost",
   docs/HANDOFF-2026-11-10-bootimg-agent-token-storage.md) is superseded.
12. **Every command timeout ≤ 60 s; poll in tight bursts; never block on
   long waits; check whether a thing already completed before re-running
   it.** Sustained transfers through this host are broken (docs/HANDOFF.md
   §0) — do not retry them; use the healthy legs (blackhost, the phone's
   own HTTPS). (Owner ruling 2026-11-15/16, re-enforced 2026-11-16.)
13. **VERIFY BEFORE PUSHING — the gates below are mandatory.** Owner order
   2026-11-23, verbatim: "IF YOU ARE NOT 100% SURE THEN FUCKING TEST".

   The incident that produced this rule: the agent read
   `INFO: Ignoring gzip file archive at .vendor/…` in a GREEN pipeline log
   as proof that fdroidserver skips such files by itself, published that
   reading as fact ("dead lines", "no-op"), and pushed a commit deleting
   two `scanignore` entries. Pipeline 3101366239 failed:
   `ERROR: Found gzip file archive at .vendor/hermes-compiler-260318099.0.4.tgz`
   and `ERROR: Found dependency file without lock at apps/desktop/src-tauri/Cargo.toml`.
   **The `INFO: Ignoring … at <path>` line IS the scanignore match being
   logged** — it is not a built-in rule. Reproduced locally 2026-11-23:
   with the two entries `ERROR:` count 0; without them `ERROR:` count 2.

   **13a. Preflight gate, keyed to the bytes.** Before ANY commit to an
   fdroiddata fork, copy the exact new recipe to
   `<fdroiddata-checkout>/metadata/<appid>.yml` (local checkout:
   `/Workspace/fdroiddata`, fdroidserver 2.4.4) and run:
   `fdroid lint <appid>` then
   `fdroid scanner <appid> -e > /tmp/scan.out 2>&1; grep -c 'ERROR:' /tmp/scan.out`.
   The `ERROR:` count MUST be 0. Measured 2026-11-23: the exit code is 0
   even with 2 ERROR lines, so the grep count is the gate — never `$?`.
   The tested bytes are the committed bytes: sha256 the recipe and record
   it with the scan output; any later edit invalidates the record.
   The local fdroidserver is a PROXY for the CI's pinned version; when they
   disagree, CI is the authority and the discrepancy goes in the incident log.
   **13b. No hand-made API commits.** Every fork write goes through one
   wrapper that refuses to POST content with no passing preflight record
   for that exact sha256. A direct `POST /projects/…/repository/commits`
   is itself a violation.
   **13c. Claims of effect need an evidence token.** `no-op`, `safe`,
   `harmless`, `identical`, `dead`, `does nothing` are banned unless
   followed by `[evidence: path:line | command + output | job id]`.
   **13d. `confirms` is banned in plans.** A plan step says *tests*. A step
   written as confirmation has already skipped the test — that is exactly
   the wording that preceded this incident.
   **13e. Revert-first on red.** A push that turns the head red is reverted
   to the last green commit BEFORE any diagnosis.
   **13f. One semantic change per recipe commit.** Learned in the JDK-21
   round (release 26.11.27, wasted); applied here too late.
   **13g. Incident log.** `docs/VIOLATIONS.md`, one line per incident:
   what was claimed, what was true, which gate would have caught it, which
   gate was added. The metric is ZERO REPEAT violations of a gated class —
   not zero mistakes overall.
14. **Text readability floor (owner ruling 2026-12-09, dark theme —
    ruled twice the same day, second pass after a live /harness
    review).** [M3 NOTE 2026-12-20: the FLOOR RATIOS and the ladder
    ORDER are the standing ruling; with the M3 migration the token
    hexes now flow from the scheme — dark ladder on surface #101510:
    ink #dfe4dc 14.3 > body #dce1d9 13.9 > dim #d5dbd2 13.1 > faint
    #cdd3ca 12.1; light on #f6fbf3: 16.3/13.5/8.9/5.8 — body/dim/faint
    are on-surface-variant stepped toward on-surface, NEVER darker
    greys (handoff §3.8); the retired-hex bans in
    tools/check-web-styling.mjs are unchanged and still enforced.] NO text may sit at the retired grey tiers — THREE pairs
    are now forbidden: dim `#9aa3ad`/faint `#8b95a3` (7.5:1/6.3:1 on
    page — WCAG-passing, owner-rejected), then the first-pass
    dim `#c0cad6`/faint `#b1bcc9` (11.6:1/10.0:1 — ALSO owner-rejected
    as still too poor), plus the first-pass body `#ccd4de`. Ratios are
    a lower bound, not the bar. The dark-theme tokens are the
    enforcement point (global.css `@theme`): `--color-body: #d5dce6`
    (13.9:1 on page, 12.9:1 on raise), `--color-dim: #ced6e0` (13.1:1 /
    12.1:1), `--color-faint: #c4cdd8` (12.0:1 / 11.1:1); ladder
    ink 15.9 > body 13.9 > dim 13.1 > faint 12.0 (all on
    `--color-page`) — every grey tier close to white. New text styles
    use the token ladder — never invent darker greys, never hand-roll
    grey hexes. Placeholder text is the ONE sanctioned subtler tier: it
    rides `placeholder:text-faint`, deliberately one step below input
    text (`text-ink`) — placeholders are affordances, not content. The
    LIGHT theme is CONFIRMED GOOD by the owner (2026-12-09: “light-mode
    looks PERFECT”) — do not retune it without a fresh owner ruling
    (light faint #6b7280 measures ≈4.6:1 on light page). (Rule added
    2026-12-09.)
    **Mechanically enforced (same day, site-wide audit + CI gate):** a
    full-tree audit found ZERO bypasses (no hardcoded grey hexes, no
    default-palette greys, no opacity-dimmed text, no rgb() greys, no
    runtime color writes — every text color rides the token ladder; the
    only hexes in markup are the Base.astro brand SVGs + theme-color
    meta and deposit.ts's confetti hues, all graphics, none text).
    `tools/check-web-styling.mjs` (root `pnpm check`, runs in CI per
    `.github/workflows/web.yml`) now also FAILS the build on ANY of:
    a retired grey hex (`#9aa3ad`/`#8b95a3`/`#6b7280`/`#5b6673`/
    `#ccd4de`/`#c0cad6`/`#b1bcc9`), a hand-rolled hex outside the brand
    allowlist, a Tailwind default-palette grey (gray/slate/zinc/neutral/
    stone in any utility position), opacity-dimmed text
    (`text-<tier>/<n>`), or `text-black` — across ALL of apps/web/src
    INCLUDING content-collection .md (guides may quote HTML in code
    fences, so the rule-7 style-attribute checks stay .md-exempt, but
    color discipline is not). Tested both ways 2026-12-09: exit 1 on a
    fixture with every violation class, exit 0 on the clean tree. New
    content cannot regress the floor silently.
    **SPACE-SWALLOW GATE (added 2026-12-23, the 'Magiskmodules'
    incident):** the same script ALSO fails the build on any .astro
    newline that directly separates an inline tag
    (<a|em|strong|code|span|b|i>) from adjacent text — all three
    shapes (close-at-line-end + text next line; text-at-line-end +
    open tag next; prettier's split `</a⏎ >` close). Astro swallows
    the rendered space at such boundaries ("…<a>Magisk</a>⏎ modules"
    builds "Magiskmodules"); the fix is always same-line contact at
    the boundary (or the `{' '}` explicit-space idiom). Excluded as
    verified non-prose: `{' '}`, expression closers (`))}`, `) : (`),
    comments.

15. **Inspiration-source hygiene (owner ruling 2026-12-18).** When a
    third-party app or service is studied as inspiration for one of our
    own products, services, or features, that source is NEVER named in
    this repository — not in docs, commit messages, code comments,
    handoff files, store metadata, or any other committed artifact —
    and it is never credited or attributed anywhere in the record. Its
    source code, comments, and assets are never copied, vendored, or
    lifted into ours: we take the FEATURES and write our own code to
    replicate them — our own architecture, our own UX, our own product
    name. Every device-behavior fact is verified against our own
    devices and cited to OUR captures (rule 3), never to the inspiration
    source. The source may be named in chat only; the repo record
    (rule 3a) stays free of any such linkage. Standing rule for every
    inspiration source, past and future.

## Web SEO (live)

- `public/robots.txt` and the auto-generated sitemap (`@astrojs/sitemap`, see
  `astro.config.mjs`) ship from `apps/web`. Keep every indexable page in the
  sitemap; keep app-shell-only pages out of search if that is ever decided
  (`noindex`, not `robots.txt` disallow).
- `src/layouts/Base.astro` owns sitewide meta: OG/Twitter cards
  (`public/og-image.png`, 1200×630 — overridable per page via `og*` props),
  `theme-color`, favicons, and Organization + WebSite JSON-LD.
  Page-specific schema lives in the page itself (e.g.
  SoftwareApplication + Offer on `/`).
- **Page-purpose ruling 2026-12-19 (owner):** `/the-gurus` is for HUMANS
  (the user-facing AI assistants — Sage, The Elder, capabilities, safety);
  `/agents` is for AI AGENTS — the developer/MCP platform page, at minimum
  instructions for humans on how to connect their AI agents to our MCP
  server. They coexist; never merge them.
  **SUPERSEDED same day (owner order):** `/the-gurus` now 301s to
  **`/resident-gurus`** — the Residents page IS the humans Gurus page and
  ABSORBS the former /the-gurus in full (FAQ + FAQPage schema, the
  pay-per-use GURU energy section, the safety trio + limits sentence, the
  hardware-backed security table, the three PLANNED product Gurus under
  "The product roadmap"). Every legacy gurus URL goes DIRECT
  (`/gurus` + `/the-gurus`, slash forms included). Honest badges: LIVE
  Residents, PLANNED trio. English-only for now, like `/agents`. Nav +
  footer "Gurus" links point /resident-gurus; the duplicate Residents
  footer row was reverted (one link, one target).
- SEO profile pages: ten third-party product/service profiles
  (`/GrapheneOS`, `/Magisk`, `/TWRP`, `/Shizuku`, `/AOSP`, `/ADB`,
  `/KernelSU`, `/APatch`, `/LineageOS`, `/Dhizuku`) share
  `src/layouts/Profile.astro` (layered on Base.astro): per-page
  title/description/canonical, per-page OG art (SVG art falls back to the
  sitewide card), optional page JSON-LD via the `schema` prop. Brand-cased
  paths are canonical; case variants 301 via `public/_redirects` (never add
  bidirectional rules — they loop). Art lives in `public/img/topics/`:
  licensed Commons images with attribution, or self-generated CC0 (source
  art committed to `apps/web/tools/assets/`).
- Structured data MUST mirror visible page copy — pricing above all. Never
  publish schema (offers, ratings, FAQs) for content that is not on the page,
  and never invent ratings or reviews.
- The landing-page SEO roadmap (Phases 2–3: keyword-targeted rebuild, FAQ +
  FAQPage schema, illustration set) is specified in HANDOFF.md.

## Web i18n (live)

- Astro native i18n (`astro:i18n` in `astro.config.mjs`): `defaultLocale: 'en'` (unprefixed URLs — existing SEO equity untouched), `locales: ['en', 'zh', 'ru', 'ko', 'es', 'ar']` (es + ar registered 2026-12-22, owner order after the app gained them — ar is the FIRST RTL web locale: Base.astro sets `dir="rtl"` on `<html>`), `prefixDefaultLocale: false`. Translated pages live under `/zh`, `/ru`, `/ko`. **No `fallback` is configured** — an untranslated page must never emit a locale URL.
- `apps/web/src/i18n/i18n.ts` is the single source of truth: `LOCALES`, `LOCALE_NAMES`, `OG_LOCALES`, `LOCALIZED_ROUTES` (explicit allowlist of default-locale paths whose translations are fully shipped), and the `DICTS` registry. Helpers: `localeOf()`, `dictFor()`, `defaultPath()`, `lp(locale, path)` (locale-aware href builder — falls back to the default-locale URL for unlocalized routes), `alternateLinks()` (drives Base.astro hreflang + `og:locale:*` meta).
- Per-page pattern (repeat exactly when localizing a page): (1) English dictionary `src/i18n/en/<section>.ts` is the typed contract; (2) markup extracted to `src/components/pages/<Page>.astro`, copy via `d.<section>.*`, internal hrefs via `lp(locale, '/path')`, JSON-LD built from the SAME dictionary arrays that render the visible markup (no copy/schema drift); (3) six thin route wrappers (`src/pages/<page>.astro` + `src/pages/{zh,ru,ko,es,ar}/<page>.astro`); (4) translated dictionaries `src/i18n/{zh,ru,ko,es,ar}/<section>.ts` typed `typeof en` (CI type-check enforces key parity); (5) register imports + `DICTS` entry + `LOCALIZED_ROUTES` in `i18n.ts`; (6) `pnpm build` and diff the English output against the pre-i18n page — only hreflang links, `og:locale` meta, and the language switcher may change.
- Glossary: product/plan names (Root My Android, Guardian Angel, Rootz, Guardian Angel FREE/LITE/PRO, Colonel Soo), third-party names, status labels (LIVE/LABS/PLANNED), commands/paths, and ALL prices are never translated; descriptive copy is.
- Chrome: header (drop-down) + footer (drop-up) get a language switcher — `src/components/LangSwitcher.astro`, a zero-JS `<details>`/`<summary>` dropdown with flag emoji (`LOCALE_FLAGS` in `i18n.ts`) + own-language locale names, `aria-current` + ✓ on the current locale — linking only to existing translations, and Base.astro emits `hreflang` (incl. `x-default`) + per-locale `og:locale` for every `LOCALIZED_ROUTES` page. Content-page zero-JS rule (hard rule 4) is preserved — the switcher is markup only.
- Analytics: the beacon carries Astro's `data-astro-rerun` attributes as before; locale is derivable from the page URL path (`/zh/…`). Do NOT add locale fields to the wire contract without the API team.
- Currently localized (×6 locales: en, zh, ru, ko, es, ar): `/`,
  `/pricing`, `/guardian-angel`, `/rootz`, `/downloads`, `/account`,
  `/pay`, `/guru` — all eight pages ship complete dictionaries in every
  locale (the lockstep law held: es + ar landed with all 8 pages at once,
  2026-12-22, 9 dicts × 2 locales typed `typeof en`, astro check 0 first
  try). Next candidates: `/why`, `/rooting`, `/parents`; `/the-gurus`
  and `/agents` are intentionally English-only for now (the human/AI-
  agent split, 2026-12-19). Guides are a content collection and need a
  separate MD-per-locale strategy. OPEN follow-up: the ar pages ship
  dir=rtl with unaudited physical-utility mirroring (the app's glyph-
  audit precedent — visual pass pending an owner window). (Updated
  2026-12-19: /guru shipped localized in the payment wave; /account + /pay
  were already localized — this line had drifted.)

## Promo videos (live 2026-12-18)

Three promo films (1:35–1:52), embedded click-to-play after the hero on
`/` (Root My Android), `/rootz` and `/guardian-angel`, with the section
copy localized in all six locales (the `videoH2`/`videoP`/`videoFallback`
keys in the home/rootz/guardian dicts).

- The bytes live in the PRIVATE media repo `nyusternie/rootmyandroid-media`
  (branch `master`), served from **media.rootmyandroid.com** (Cloudflare
  Pages project `rootmyandroid-media`, Direct Upload). **No video bytes in
  this repo** — the pages carry only the URLs.
- URLs (stable): `https://media.rootmyandroid.com/{rootz,guardian-angel,app}/promo.mp4`
  plus `poster.jpg` + `captions.vtt`; the ledger is
  `https://media.rootmyandroid.com/manifest.json`.
- The element: `<video controls preload="metadata" playsinline poster=…>`
  + a cross-origin `<track kind="captions" srclang="en">` (the media
  host's `_headers` sends the CORS); zero JS (hard rule 4).
- The media side's home: the media repo's `AGENTS.md`,
  `docs/PRODUCTION.md` (the decks + the capture/render runbook) and
  `docs/EMBED.md` (this integration). The session handoff:
  `docs/HANDOFF-2026-12-18-promo-videos.md`.
- Updating a film: re-render + publish in the media repo (the URLs are
  stable — no change here); a copy change touches the three components'
  dictionaries ×6 locales. The owner reviews every cut before publish.
- The live section copy says "Ninety seconds of real recordings" in the
  three en dicts — it predates the 1:35–1:52 cuts (the media side's
  `docs/EMBED.md` §6 flags it); a copy fix is this repo's lane.

## The Downloads page — the Play Protect guidance (live 2026-12-23)

`/downloads` (the `Download.astro` component, shared by every locale)
carries "The Google security check" panel inside the Install section,
right after steps 1–3: two REAL Pixel 5 screenshots (2026-12-23) — the
install-time Play Protect dialog ("Send app for a security check?" →
"Send this time") and the result ("No harmful apps found", 37 apps
scanned) — with step captions in all six locales (`scanH3`, `scanP`,
`scanStep1`, `scanStep2`, `scanStep1Alt`, `scanStep2Alt` in the download
dicts; the Play Protect button labels stay English — system UI text).

- The crops live on the media host (NOT in this repo):
  `/img/downloads/play-protect-prompt.png` (957×1485, 97,350 B) and
  `/img/downloads/play-protect-result.png` (1080×1650, 119,422 B),
  ledgered in the media manifest's `images` section.
- The figures are `<img loading="lazy">` with explicit width/height (no
  CLS), `rounded-[0.6rem]`, inside the panel; the grid is 2-col from
  720px.
- Capture provenance: the rolling `android-apk` release
  (`rootmyandroid.apk`, installed 26.12.23). The dialog appeared on the
  first two installs and did not reappear on the third; the result was
  captured from Play Store → Play Protect after a fresh scan.
- GRID LAW (extended 2026-12-23): the three app cards were staggered by
  the global `.panel + .panel` margin (the grid lacked a marker class);
  the grid now carries `dl-grid`, and the structural rule is
  `.steps-grid .panel + .panel, .tier-grid .panel + .panel,
  .dl-grid .panel + .panel { mt-0 }`. ANY grid of `.panel`s must carry
  `steps-grid`, `tier-grid`, or `dl-grid`.

## Brand identity (live)

Three Android-green characters — palette, prompts, and the ship procedure
live in `.agents/skills/brand-image/` (read it before ANY image task):

- **SU superhero** (red cape, yellow SU diamond shield) — the Root My
  Android default: OG card, landing hero, favicons.
- **Guardian Angel** (golden halo, no cape) — the monitoring product;
  wardrobe studies under `/img/brand/` await the owner's pick.
- **Colonel Soo** (white beard, round glasses, charcoal monk robe, staff
  bearing the SU emblem) — the Rootz Pro professional-tools product
  ("Colonel" = kernel; the original "Su" = superuser "kernel root" play
  lives on in the SU emblem letters; name ruled FINAL 2026-11-08, after
  the 2026-11-07 interim "Colonel Rewt"; renamed **Colonel Soo**
  2026-12-24, owner order).
  "Guru" now belongs to the AI-assistant product surface (the Gurus —
  docs/HANDOFF-2026-11-08-gurus-page.md), never to this mascot.

Hard rules: Android green `#3DDC84`; no root/plant motifs; icons must show
the FULL body (head-only crops banned); any typography is rendered by the
image LLM itself, never composited in post (no PIL text).

## Payments direction (REWRITTEN 2026-12-15 — supersedes the 2026-11-26
"site takes no payment" direction; rulings 0.1/0.8/11–16 from the
2026-12-15 PayPal session, recorded in the admin repo's master handoff
`HANDOFF-2026-12-15-paypal-api.md`; our lane's review:
`docs/HANDOFF-REPLY-2026-12-15-paypal-api-and-app-analytics.md`)

- **PayPal re-admitted — PLAN-TIME ONLY.** Buyer-facing vendor:
  "House of SDOT, LLC" (re-confirm `brand_name` at the first sandbox
  checkout render). GURU/inference is NEVER sold on this rail (the
  final-payment principle: inference only where payment is final).
  Live+sandbox credentials are VAULTED (rule 11, blackhost + apecsdev,
  never in git); the live rail is smoke-proven (OAuth 200 → order
  create → custom_id round-trip, admin session 2026-12-15).
- **Direct checkout returns to the site** — the 2026-11-26 direction is
  REVERSED. The web checkout build rides the api lane's §4.2 contract
  (`POST /v1/billing/paypal/checkout` → order create; capture server-side).
  **POPUP ERA DEAD (2026-12-21, owner-verified "PayPal working now!"):
  the v6 SDK renders the `<paypal-button>` ONLY — the click creates the
  order and navigates the TOP-LEVEL page to the API's `approve_url`
  (the popup session died in third-party-cookie-blocked browsers — the
  owner's live report: popup opens, title paypal.com, closes instantly,
  NO ad-blocker — Chrome's modern default blocks the popup's 3P cookie
  session; it worked at the 12-19 launch). Capture now fires on RETURN:
  PayPal appends `token=<order_id>` to the api-wired `?paid=1` return
  URL and /account captures + refreshes the plan display (the capture
  the popup's onApprove used to fire). `session.start`/createOrder
  machinery retired; never re-introduce a popup PayPal flow.**
  The checkout copy sells the monthly plan as **"30 days of PRO access"**
  (owner ruling 2026-12-15). Copy fixes (the "returns soon" line,
  marketplace copy, Pricing footer) ship WITH the checkout build — never
  flipped early (the site must not promise a checkout that answers 503).
  **SHIPPED 2026-12-19 (r.19/r.20 window, owner order "wire-up our PLAN
  PAYMENT RAILS")**: `/account` now carries the plan picker (all four
  r.41 catalog plans, dict-priced display + server-authoritative
  amounts) + the PayPal button (`src/scripts/checkout.ts`; the
  client_id comes from the live `GET /v1/billing/paypal/config`).
  Live-verified to the buyer-approval boundary: real order create
  (guardian_pro $30/365d, real paypal.com token), honest 422 on capture
  of an unapproved order, `?paid/?cancelled` reflection + beacon
  events.
  **RAILS EVERYWHERE (owner order 2026-12-22 #5, ship 42915c1): the
  SAME rails now ALSO run on `/rootz` and `/guardian-angel` — the new
  shared component `src/components/UpgradeRails.astro` + driver
  `src/scripts/plan-rails.ts` (family-scoped plan cards: rootz_lite +
  rootz_pro on /rootz, monthly + guardian_pro on /guardian-angel;
  PayPal JS SDK v6 top-level redirect; the plan-time whitelabel crypto
  rail + one-tap coin chips + the shared DepositPanel; the account
  DISPLAYED readonly from the store per the account-entry ruling, no
  typed path; the ?paid capture handler stays on /account — the api
  wires return_url there server-side). The /pricing Upgrade CTAs link
  to the product pages (Rootz cards → /rootz, Guardian cards →
  /guardian-angel). /account's own rails are UNTOUCHED. The "returns soon" line + the "no payment yet" Pricing
  footnote are DEAD in the same release. GURU is bought on `/guru`
  (owner ruling 2026-12-19); the plan-crypto entry waits for the api
  lane's plan whitelabel route (`/v1/billing/crypto/checkout` 404s),
  and the /pricing r.24/r.25 makeover stays its own build.
- **GURU = CRYPTO-ONLY; plans = BOTH rails (owner rulings 2026-12-19).**
  **r.72 (admin ledger, sealed 2026-12-19, binds this lane): NOWPayments
  is 100% CRYPTO-ONLY, FOREVER.** There has NEVER been a card rail on
  NOWPayments — the "card rail" label was fiction invented in the api
  lane (route-table + handler comments + the create_card_checkout MCP
  tool name), repeated by the admin handoff, traced by the web lane's
  dossier and purged from all 10 admin artifacts (admin dbffdfc/d9d9cd1).
  Cards are PayPal, period (on /account since 2026-12-19; the same
  rails ALSO on /rootz + /guardian-angel since 2026-12-22 — the
  UpgradeRails component). Hosted NOWPayments pages are
  banned outright (white-label ruling); the web surface for crypto is
  OUR deposit panel only. This extends the owner's r.4 (2026-11-28:
  "Guru Inference MUST be crypto ONLY") to the whole NOWPayments rail.
  `/guru` offers ONLY the whitelabel NOWPayments deposit rail — the
  hosted-invoice option (a NOWPayments page mislabeled "card" in the
  api route table — NOWPayments is CRYPTO-ONLY; there is NO card rail on
  NOWPayments, cards are PayPal-only on /account) was REMOVED from the
  page and the dead
  `createGuruCheckout` client with it (crypto is "essentially the ONLY
  option for GURU credits"). /account will offer PayPal AND crypto
  for PLANS once the api lane ships the plan whitelabel route (ask:
  docs/HANDOFF-2026-12-19-api-plan-crypto-rail.md).
  **REWORKED 2026-12-21 (owner ruling — supersedes the $5/$20/$30 pack
  surface): the pack cards are GONE; /guru is an OPEN TOP-UP** — one
  amount input, any amount, minimum 1.00 GURU = $1.00, rate 1 GURU =
  $1.00 unchanged, prepaid, no auto-renewal, CRYPTO-ONLY. The wire
  carries the amount as an integer µGURU string (amountMicroGuru:
  $2.50 → '2500000', $1.00 → '1000000') — the api lane's contract is
  docs/HANDOFF-2026-12-21-REPLY-guru-topup-wire.md; until they ship the
  amount-parameterized /v1/billing/guru/payment the page answers
  invalid_pack/400 HONESTLY (the failure window is sanctioned), and the
  pack-copy sweep in agents.js rides their same deploy.
- **Crypto on-ramp links (owner ruling 2026-12-19):** `/guru` carries
  plain external links to Cash App + Robinhood ("one of the primary
  ways to access crypto" in the US) with honest not-affiliated copy —
  auto-tracked outbound links like every other external link.
- **DASH chip RETIRED (2026-12-21, commit 5a2f755):** the NOWPayments
  DASH pair is dead at every price (a guaranteed one-tap 502), so the
  dash chip was removed from the /account `coinChips` in all four
  locales — live /account ships exactly btc/xmr/zec/bch/ltc — and the
  /guru coin example left dash for ltc. A 502's `detail` is rendered
  RAW as server diagnostics, never translated. **relay_parked is CLOSED
  by owner ruling (2026-12-21): NO** — no event, no dashboard parks;
  the reply doc is sealed, do not re-offer.
- **Marketplace DEPRECATED + PULLED** (owner order 2026-12-17,
  verbatim: "PULL IT OUT!" — it never was live, mock since 2026-11-26).
  The /marketplace page + footer links are REMOVED; /marketplace 301s
  to /pricing; the voucher/marketplace sentences in the /pricing
  footnote (all four locales) + refunds.astro are corrected in the same
  pull. ALL web voucher surfaces are ALSO pulled (same-day owner
  order — "NO NEED TO KEEP THIS. WE NEVER SENT ANY CODES": the
  /account redeem input + redeemCode client, refunds §3 Voucher
  codes, the redeem_voucher MCP tool row + every voucher mention in
  agents.astro/llms.txt/home.ts, the 9 redeem dictionary keys in all
  four locales). ZERO codes were ever issued, so the api lane can
  sunset /v1/redeem + the redeem_voucher MCP tool at will
  (docs/HANDOFF-2026-12-17-voucher-sunset.md). Crypto + PayPal are
  the first payment rails. **Crypto = NOWPayments
  WHITE-LABEL ONLY** (ruling 11): the surface is OUR deposit panel
  (address + QR — deposit.ts/DepositPanel.astro), never a hosted
  NOWPayments page; the whitelabel 502 (payment_creation_failed, live
  probe 2026-10-29) is the crypto-lane prerequisite and is the API
  team's to debug.
- **v1 is WEB-ONLY (ruling 14): NO app code ships with the rail.**
  Mobile buyers use the responsive checkout page in their mobile
  browser (SDK redirect mode).
- **NO store billing, anywhere, ever (ruling 13):** Google Play Billing
  and Apple StoreKit are permanently excluded on every flavor;
  payment runs only on our own web properties.
- **NO tappable payment links in-app (ruling 15):** both store policies
  ban direct links to outside payment; in-app direction is PLAIN TEXT
  only ("visit https://rootmyandroid.com/account") — no button, no
  hyperlink, no Custom Tab.
- **FLAVOR CONVERGENCE — the fdroid flavor gates NOTHING (owner
  ruling 2026-12-20 late, supersedes BOTH the 2026-11-13 "everything
  free" posture AND r.16's partial un-hide):** the fdroid and appstore
  builds are FEATURE-IDENTICAL — same account creation, same plan
  rows, same PRO badges, same panels; the only surviving differences
  are the build-variant name and the analytics flavor label.
  VERIFIED against F-Droid's own pages (fetched live 2026-12-20): the
  Inclusion Policy contains ZERO paid/paying prohibitions — the one
  hard rule is proprietary tracking/ad SDKs, already satisfied
  app-wide by the ZXing swap (ML Kit is gone from BOTH flavors), and
  our recipe's declared NonFreeNet tag already covers the
  rootmyandroid.com/v1 relationship. **This must never resurface:**
  no future change may hide, gate, or fork a FEATURE by flavor — if a
  feature is fit for one build it is fit for both; a flavor split is
  legitimate ONLY for a proprietary-dependency need, and there is
  none. The flavor PAIR itself stays (F-Droid's buildserver compiles
  assembleFdroidRelease from public source and byte-compares it).
  (r.16 first un-hid the REAL chip/plan state 2026-12-20; the full
  convergence — Create-new-account, Plans catalog, PRO badges, the
  shared subtitle, the note deleted — shipped as v26.12.21. History:
  the appstore real-balance chip shipped earlier as commit 4bc6b6b —
  parseAccountState/formatGuruBalance in apps.ts, fetch on mount +
  account change + account-modal transitions; BillingChip renders
  string|null, null → dash, never a fake number;
  MOCK_GURU_BALANCE_USD deleted.)
- **The 15% crypto discount is INFERENCE-ONLY** (GURU top-ups / AI-usage
  purchases) — owner ruling 2026-12-17, reversing the 2026-11-08
  plans-only narrowing. Subscription/term plans NEVER get it. Still
  unenforced in code and the marketplace vendor lane is where pricing
  lives — verify vendor pricing before publishing any positive
  inference-discount claim. The wrong-domain web copy those rulings
  targeted was cleared sitewide in commit b8dbbe0 (2026-12-19 sweep:
  plan pages, the-gurus, terms §4 — no discount promise remains in
  web copy). Pre-sweep inventory:
  docs/HANDOFF-REPLY-2026-12-17-pricing-makeover.md §2.
- **NO PLAN IS EVER PRE-SELECTED** (owner order 2026-12-25, verbatim:
  "I'M ALSO VERY UNCOMFORTABLE HAVING ANY PLAN PRE-SELECTED — IF THE
  USER TRIES TO CONTINUE WITHOUT SELECTING A PLAN, THEY MUST RECEIVE
  OUR FULL SCREEN MODAL WITH CLEAR GUIDANCE"): every plan picker ships
  with NOTHING checked; the no-pick continuation (PayPal button, crypto
  button, chips) fires the attention modal (modal.ts) with the
  pick-first guidance copy; no default-checked radios anywhere, ever.
- Mullvad-style accounts: random account number, no personal data,
  time-based credit. Design all billing code around that model.
- **The Refund Policy is LIVE (ruled + shipped 2026-12-23)**: the
  14-day money-back guarantee on **PayPal purchases only** (full price,
  no reason required, one per purchase, serial abuse declineable,
  NEVER crypto); wrong-purchase conversion stays within plan time
  (never GURU↔plans); GURU energy non-refundable in all cases; crypto
  is final with narrow make-it-right exceptions (credit never arrived,
  duplicate, service failure). Every payment page (/guru, /account,
  /pay) carries the refund callout linking /refunds; the request
  address is **hello@rootmyandroid.com** (the vaulted mailbox — the
  ONLY address; never invent another).

## ROOTZ-FIRST STANDING LAW (owner order 2026-12-25, verbatim: "THE
## PRIMARY FOCUS MUST ALWAYS BE ROOTZ! 90% OF USERS ARE TARGETING THIS
## APPLICATION" + "YOU MUST LIST ROOTZ AHEAD OF GUARDIAN — CORRECTED
## PLATFORM WIDE")

Rootz leads Guardian EVERYWHERE the two co-appear: plan lists (the
account rails plan cards — rootz_lite, rootz_pro first ×6 locales; the
/account default-checked plan is Rootz LITE), the /account devices
section (Rootz Terminal button + sentence first), the Home page (the
Rootz product section above the Guardian Angel section + the hero CTA
"Meet Rootz" → /rootz, key heroMeetRootz ×6), llms.txt price
sequences, and the app's planCatalog() (rootz-pro row first, jest-
pinned). Verified already-correct: /pricing tiers order, the footer
column, the downloads cards. New surfaces obey the same law — any
list pairing the two products puts Rootz first. The /account top-up
section heading is "Add Time To Your Plan" (timeH2 ×6, owner order
2026-12-25). FLAGGED (owner call, not changed): the app's DISPLAY
catalog carries three plans (Rootz PRO + both Guardian tiers) — the
Rootz LITE row is absent from the app catalog while the web sells it.

## Plans + pricing economy (owner-ruled 2026-11-05)

The Halo credit unit is DISCONTINUED — retired 2026-11-05 and fully purged
from this repo 2026-11-08 (owner ruling: no Halo references anywhere —
copy, code, class names, or asset filenames). Pricing is plain dollar
top-up subscriptions (Mullvad-style: add time anytime, no auto-renewal,
no stored card). The authoritative price table (also live on `/pricing`):

- **The unit of measure is GURU** (owner ruling 2026-11-26). An account's
  wallet is its **GURU balance** (`guruBalance` on the wire, `guru_balance`
  in D1). Display it in caps, like USD — this supersedes the 2026-11-08
  display string "Guru Balance".
- **DISPLAY TERM RULING 2026-12-23: a GURU balance is "GURU energy" —
  with the lightning emoji in the app-chip form Guru⚡.** Owner order
  (verbatim target: 'GURU energy 1.335588' + "the lightning emoji (same
  as in the mobile app)" + "PLEASE USE 'energy' to refer to a 'GURU
  balance' moving forward"). Shipped sitewide: the widget header now
  reads `GURU⚡ energy <amount>`, every user-facing "GURU balance"
  string became "GURU energy" (the widget's top-up CTA, receipts,
  insufficient/empty/plan-covered notes; the /guru + /rewards dicts ×6
  locales; the-gurus page + FAQ schema; llms.txt; the app's
  acc_guru_panel/acc_guru_balance strings en/es/ar). WIRE + DB NAMES
  ARE UNCHANGED: `guruBalance`/`balanceUsd` on the wire, `guru_balance`
  in D1 — the snake_case wire-shape rule governs those; only display
  copy uses "energy". The 2026-11-26 "display in caps like USD" note
  still governs the number format (6 decimals, verbatim USD strings).

- **1 GURU = USD 1.00, fixed peg, 6 decimals** (owner ruling 2026-11-26,
  superseding the same-day $0.01 peg). 1 GURU = 1,000,000 µGURU, so **one
  stored unit is exactly one micro-dollar** — the ledger's integer and µUSD
  are the same number, which is the whole reason for the change. $5 = 5
  GURU = 5,000,000 µGURU. The peg is what makes a per-request price
  publishable: price the request in GURU and the dollar figure is
  arithmetic, not a second price list.
- **SHIPPED in `rootmyandroid-api` `9bc6e0a`** (2026-11-26): the re-peg, the
  µGURU columns, `guru_5/20/30`, the nine String GraphQL fields, and the
  `ceil(nano/1000)` rule are live. The old pack ids survive only in
  `LEGACY_PACKS` (`src/index.js:82-86`) so a pre-rename invoice still
  settles; checkout rejects them.
- **Balances travel as integer µGURU, typed String.** µGURU is the only
  representation — never a float. REST and GraphQL both carry it as a
  decimal string, and GraphQL types it `String` (owner ruling 2026-11-26)
  because `Int` caps a balance at $2,147.48 (2,147,483,647 µGURU), which a
  reseller batch exceeds. Clients format by inserting a decimal point six
  from the right and trimming zeros — never `Number()`.
- **Charges round UP to the whole µGURU** (owner ruling 2026-11-26):
  `micro = ceil(nano / 1000)`. This extends the 2026-11-08 "never silently
  under-recover" rule; 1 µGURU = 1000 nUSD, so the cheap Sage turn
  (525,000 nUSD) is 525 µGURU exactly.
- **GURU is inference ONLY** (same ruling). It never buys subscription time,
  never converts to plan days, and is never a general-purpose balance. Days
  for plans, GURU for inference.
- **Subscriptions are NOT denominated in GURU.** They are time (days) at
  dollar prices. A single unit covering both time and consumption is
  exactly why Halo failed (`1 Halo = 30 days` of a lineup that no longer
  exists) — do not re-merge them.
- **Peg ≠ redeemability — do not publish the word "stablecoin".** The peg
  is a fixed conversion rate, not a promise to buy GURU back: `/the-gurus`
  states *"GURU balance top-ups are non-refundable"* (the-gurus.astro:212) and
  `/terms` states subscription time is *"not redeemable, exchangeable, or
  refundable for cash or cryptocurrency"* (terms.astro:51). Publishing
  "stablecoin" would imply cash-out and contradict both. The peg may be
  published; the label needs a terms change first.
- **The ledger stores µGURU — not whole GURU, not nano-GURU.** The AI
  pricing record bills in integer nano-USD (`rootmyandroid-api/docs/
  ai-pricing.md:17`, ruling 3) and its worked examples are 525,000 nUSD
  ($0.000525) and 15,525,000 nUSD ($0.015525). At the $1 peg, 1 µGURU =
  1000 nUSD, so a charge is `ceil(nano/1000)` µGURU. A whole-GURU column
  cannot express the cheap turn (0.000525 GURU); a nano-GURU column is
  1,000× larger than any display needs and overflows `GraphQLInt` at $5.
- **The AI billing backend does not exist yet.** `ai-pricing.md` describes
  `ai_sessions` / `ai_requests` / `ai_ledger_entries` / `model_price_versions`
  as a future handoff, and `grep -rli guru` in `rootmyandroid-api` finds only
  that document — while `apps/web/src/lib/api.js` (`postSupportGuru` /
  `postSupportGuruQuote`, api.js:211/222) already calls
  `POST /v1/support/conversations/{id}/guru` and `…/guru/quote`, which the
  API does not implement. So the GURU ledger is greenfield: build it in
  µGURU from the first row, never in cents.
- **Discounts do not move the peg.** Wholesale tiers discount the USD a
  vendor pays for a batch; they never change what 1 GURU is worth at retail
  — and per the 2026-12-17 ruling the crypto discount now applies to
  GURU top-ups ONLY (never to plans; the-gurus.astro:215 still carries the
  reversed old direction and is flagged for the sweep). If a discount
  ever reduced the GURU-per-dollar rate at retail, the peg would be
  broken — the peg rule itself is unchanged.
- **The Halo retirement is about the BILLING UNIT only.** The Guardian
  Angel has a golden halo — `dl-halo`, the lottie layer named `halo`,
  `guardian_notif.xml`, `App.tsx` backdrop, and alt text saying "a green
  Android robot with a golden halo". Those are the character, not the
  unit: never rename or remove them to "finish" the purge.
- Migration request to the API team (Halo → GURU, column by column):
  docs/HANDOFF-2026-11-26-guru-unit.md.

| product        | plan | price | period    |
| -------------- | ---- | ----- | --------- |
| — (free core)  | Free | $0    | —         |
| Guardian Angel | Lite | $5    | 30 days   |
| Guardian Angel | Pro  | $30   | 365 days  |
| Rootz          | Pro  | $15   | 365 days  |

(r.41 catalog swap, live 2026-12-19: guardian_pro $15/30d → $30/365d;
rootz_lite $2 → $2.50/30d — the catalog frame is LITE = monthly, PRO =
yearly. **RE-PRICED 2026-12-21 (all-lanes ruling, supersedes the $2.50):
Rootz LITE is $2.00/30d** — the live api catalog served price_amount: 2
(api aaf2705) before the $2.00 display flip shipped (2759817); the
"Rootz Lite is not sold on the web" line is stale — /pricing shows the
LITE card and /account sells every catalog plan.)

- **Style laws (owner orders 2026-12-21, ride every surface):** money is
  written with EXPLICIT decimals ($2.00, $5.00, $15.00, $30.00 — never a
  bare "$2"); the tier labels LITE and PRO are ALL CAPS everywhere
  user-facing; Rootz presents first and foremost as **the Android AI
  Harness** — open-model, on-device AI CATEGORY framing only, model
  family names NEVER in public copy.

- Guardian Angel Lite ↔ Pro: subscribers may switch plans anytime (Rootz
  Pro is a separate lane — no switching). Lite = `read_apps` +
  `read_messages`; Pro absorbs the remaining monitoring features; the exact
  feature packaging is still being finalized (owner: to be sorted out later).
- Crypto payments got 15% off listed prices (owner ruling 2026-11-05;
  NOT enforced in code and not advertised while the marketplace is the only
  purchase path — see the payments bullet above;
  narrowed 2026-11-08: subscription plans ONLY — never Guru Balance or
  AI-usage top-ups, and no discount badges on Guru Balance UI —
  **REVERSED 2026-12-17: INFERENCE-ONLY** (GURU top-ups get it, plans
  never do; whether Guru Balance UI may carry discount badges is OPEN);
  enforcement is server-side in `rootmyandroid-api` — do NOT hard-code
  discounted amounts in clients.
  **DISCOUNT MENTIONS REMOVED 2026-12-19 (owner order — marketplace-
  deprecated consequence): every user-facing discount mention stripped
  webwide** (guardian/rootz dictionaries ×4 locales incl. the crypto FAQ
  pairs, terms §4, the-gurus, agents ×4, llms.txt); the 15% was never enforced
  in code, so copy now matches behavior. Closes the Guru-UI-badge OPEN
  item. Do not reintroduce discount language.
- Guardian pairing caps are TIER-GATED (owner ruling 2026-12-17, r.31 —
  supersedes the 2026-11-05 Mullvad-parity 5): Lite links up to 2 devices,
  Pro up to 5, live in prod since 2026-12-18 via `POST /v1/guardian/sync`
  (over-cap 402 device_limit_reached; no free pairing — 402 plan_required). The
  Rootz relay path carries the same hard cap with oldest-drop (owner ruling
  2026-11-26; requested in
  `docs/HANDOFF-2026-11-26-harness-pair-cap.md`). A device-swap cooldown
  (~72h) is PROPOSED, not ruled — do not state an exact cooldown in
  user-facing copy until the owner rules it.
- Changing any price requires explicit owner approval; a pinned API test
  locks the table.
- The AI-usage balance is `guruBalance` ("GURU balance", unit GURU) —
  pay-per-use with a published per-request price before each request, a
  running balance, and an itemized receipt. GURU balance top-ups are
  NON-refundable (unit ruling 2026-11-26). The 15% crypto discount's
  domain is inference purchases per the 2026-12-17 ruling — it never
  touches subscription/term plans, and any GURU-side discount must come
  from vendor/marketplace pricing, never from code that moves the peg.
  The GURU contract is owned by
  `rootmyandroid-api` — do NOT invent it client-side
  (docs/HANDOFF-2026-11-08-gurus-page.md).
- The subscription-plan catalog is live via the MCP
  `list_subscription_plans` tool and its REST equivalent (verified
  2026-11-07 — see `apps/web/src/pages/agents.astro`). Never hard-code
  prices in clients; do NOT invent catalog contracts client-side.
- The old per-service burn model (`cloud_backup` / `guardian_angel_sync` /
  `audit_report` consumes) is RETIRED and its client surface was removed
  with the 2026-11-08 purge (HANDOFF.md §10). Do NOT present services as
  purchasable line items in new UI.
- Payment crediting is self-healing: the status-polling endpoint reconciles
  terminal payments server-side, so webhook delivery is not on the critical
  path.

## Analytics (live, first-party)

- The site runs OUR analytics, not a third party: `src/scripts/analytics.ts`
  (JS beacon on app pages) + a `<noscript>` pixel in `Base.astro`, both
  posting to `/v1/analytics/*` on the same origin (collector lives in
  `rootmyandroid-api`). Do NOT re-introduce third-party analytics.
- The wire contract (short field names, `pv`/`dur`/`ev` types) is documented
  at the top of `src/scripts/analytics.ts` — change it only together with
  the API collector.
- The dashboard is `rootmyandroid-admin` at admin.rootmyandroid.com (SIWE
  sign-in; daily/weekly/monthly snapshots also readable by trusted agents
  via bearer token). A scheduled monitor in `rootmyandroid-api`
  (`.github/workflows/analytics-monitor.yml`) alarms if collection stalls.
- Instrument new app pages with the existing patterns only
  (`window.rmaEvent('name', {detail})`, `data-rma-event` attributes);
  downloads/outbound links are auto-tracked.
- **OWNER TEST MODE (owner orders 2026-12-24 ×2, client half live in
  analytics.ts + api.js):** `?rma_test=1` arms the TAB (sessionStorage
  `rma.test`), `?rma_test=0` disarms — the toggle. Armed = the collector
  DROPS every beacon (pv/dur/ev) at the send sink AND every api.js
  request carries `X-RMA-Test: 1`. **The server half is LIVE
  (api lane, 2026-12-25, commit e13c93c, live-verified end-to-end
  against production D1):** an armed request's server funnel events
  (account_created, checkout_started, …) land TAGGED
  `source='owner_test'` — tagged, NOT dropped; the row keeps
  name/detail/amount/visitor-hash for audit, the admin funnel queries
  filter `source='server'` by construction (their finding: the dashboard
  needed ZERO changes; the planned read-side rider is DEAD), and the
  tag fires only on the exact value `'1'` — webhooks (NOWPayments/
  PayPal, no request object) can never be tagged, so the payment rails
  are untouchable. An OBSERVABLE bottom-left badge ("TEST MODE — your
  visits are excluded from analytics") with an × that disarms — the
  mode is never silent. **UNIVERSAL ARM + BADGE (owner-reported fix
  2026-12-25, f2d8d56): the arming + badge originally lived only in
  analytics.ts, so zero-JS content pages (/resident-gurus was caught)
  showed NO badge AND never armed the tab when used as the entry page
  (the param was consumed only at beacon-module load). Fix: a tiny
  is:inline arm + badge script in Base.astro's <head> on EVERY page —
  the THIRD rule-4 sanctioned exception (functional surface, not
  content; head+inline executes BEFORE the beacon modules, so arming
  precedes the first send; idempotent with analytics.ts via the same
  'rma.test' key + the #rma-test-badge id guard; MIRRORED-BUILDER law:
  keep the badge text, id, and × behavior identical in Base.astro +
  analytics.ts). Verified: 938/938 real pages in the build carry it
  (the 2 exceptions were redirect stubs: /profile preserves the query
  on its forward; /backup-audit was converted to a _redirects 301 —
  page deleted, the /pay-surgery pattern — so its query survives
  too). The dist-wide presence sweep is now the shipping gate for
  site-wide functional surfaces. The wire contract is UNCHANGED — our armed
  header is exactly `x-rma-test: '1'` (api.js rmaTestHeaders), matching
  their strict matcher; incognito never had the power (identity is
  IP+UA, server-derived).

## ADB / device analysis direction (ACTIVE — the /scan mission)

`/scan` is the product's free core: anyone with a physical Android device +
USB cable + a WebUSB-capable desktop browser analyzes their device entirely
in the browser — no installs, no account needed for the scan itself. The
binding rules are:

- Transport: ADB over WebUSB, client-side only. Verified libraries (npm
  registry, checked 2026-10-27): `@yume-chan/adb` 2.6.4,
  `@yume-chan/adb-daemon-webusb` 2.3.2, `@yume-chan/adb-credential-web`
  2.1.0, `@types/w3c-web-usb` 1.0.14 — all MIT. Importing them from
  `src/scripts/scan.ts` follows the proven `qrcode-generator` pattern in
  `src/scripts/deposit.ts` (Astro/Vite bundles npm deps for page modules).
  Flashing stays OUT OF SCOPE for /scan v1 and is
  NOT promised anywhere — but the old 'no verified fastboot-over-WebUSB
  package' basis is SUPERSEDED (2026-12-22): the protocol is LIVE-VERIFIED
  on redfin by the admin lane's PoC (interface filter, ASCII framing, the
  bootloader PID flip; getvar zero-writes) + flash.android.com is the
  at-scale existence proof; the spec lives in the admin repo
  (HANDOFF-2026-12-22-web-browser-fastboot.md) — specced, not blocked;
  buildable when ruled.
- READ-ONLY on the device. `getprop` + inspection shell commands only. Never
  write, never flash, never request `su`, and rule 6 (no data wipes) applies
  unconditionally.
- **THE MOBILE RULING (owner, verbatim 2026-12-23): a phone CANNOT scan
  itself** — "mobile can access the page, but they CANNOT actually run a
  SCAN, we should have a VERY BLATANT MESSAGE FOR THEM TO USE A
  DESKTOP/LAPTOP" + the /downloads redirect (the APK scans the phone
  it runs on). Shipped: the mobile panel (callout-warn, "A phone can't
  scan itself" + the desktop/laptop option + the Download-the-app
  primary CTA) replaces the dead-end connect flow on mobile; the
  beacon is `scan_unsupported` with detail `mobile_notice_view`
  (same series, distinct detail — the admin baseline stays
  comparable). Detection: coarse pointer OR mobile UA, BEFORE the
  WebUSB check. The scan cancel path carries a retry-with-hints state
  at the button (charge-only cable / USB debugging off / chooser
  dismissed) — `scan_cancelled` semantics unchanged.
- Privacy: nothing leaves the browser until the user explicitly saves the
  report to an account number (`saveAudit`, audit_type slug e.g. `scan` —
  the API's audit types are deliberately open-ended, pattern
  `^[a-z][a-z0-9-]{0,31}$`, so NO API change is needed; billed as
  `audit_report` service slug, price rendered dynamically).
- No guessing device behavior (rule 3): every detection rule cites its
  source (observed device + date) and unknown values render as "unknown".
- Detection/parsing logic lives in pure, fixture-tested functions under
  `src/lib/` — CI has no physical device, so correctness is proven with
  fixtures captured from real devices (each fixture named with model +
  capture date).
- Device scanning, bootloader/unlock detection, and root-method selection are
  the free core; advanced features (automated flashing, backups, fleet
  management) are candidates for the paid tier — still to be defined.

## Android app (live) — QR scanner + F-Droid

`apps/android` (`com.rootmyandroid`, RN 0.88) — the phone app. CI:
`.github/workflows/android.yml` — two flavors since 2026-11-15 (`fdroid`
and `appstore`); release APKs land as assets on tag `android-apk`.

- **Tools → Install Rootz (owner order 2026-11-27):**
  `RootzInstallerModule` downloads the rolling `rootz.apk`, verifies package
  `com.rootmyandroid.rootz` + the pinned preview signer, and opens the system
  installer (user confirmation; no silent install). Needs
  `REQUEST_INSTALL_PACKAGES` + the user's “Install unknown apps” grant; the
  FileProvider shares only the cached update. A production Rootz signer
  needs a new pin.

- **QR scanner VERIFIED on redfin (Pixel 5, 2026-11-16), fdroid build
  0ddbe5e:** the manual TextureView surface hand-off (commit 5389c36)
  ends the CameraX 5000 ms session-configure stall inside the RN Modal —
  logcat tag `QrScanView`: `surface texture available` → `camera bound
  (back, preview+analysis, manual surface)` → `preview surface delivered
  1600x1200` → `frames=N` ticking ~15 fps, zero stalls. Live decode ×2:
  a real pairing URL (account digits redacted per rule 3a) and a
  synthetic test QR (`https://rootmyandroid.com/qr-test`). PGM
  forensics: the analyzer dumps the latest ANALYZED luminance array to
  `/sdcard/Android/data/com.rootmyandroid/files/qr-frame.pgm` every ~300
  frames (~20 s); the pulled frame (480x640) decodes host-side (PIL +
  zxing-cpp) to the same real pairing URL — the camera→analysis-buffer
  →ZXing pipeline is proven at pixel level. Fallback preserved: the 6 s
  watchdog still rebinds analysis-only if the texture never arrives
  (decode survives, preview stays black). Test-QR discipline: black-on-
  white PNG only (`qrcode` lib) — terminal ASCII QR renders INVERTED on
  dark terminals and the Java ZXing port cannot decode it.
- **F-Droid Phase 2 COMPLETE (2026-11-16, commits 179791d + 9ed4c0c +
  94b38da):** byte-reproducibility proven on blackhost. (1) Conditional
  release-signing — a props-less clean checkout now yields
  `app-fdroid-release-unsigned.apk` instead of a config crash. (2) Base
  `gradle.properties` is COMMITTED (apps/android/android/gradle.properties):
  without it AGP's built-in Kotlin registers the `kotlin` extension and the
  standalone kotlin.android plugin fails evaluation ("Cannot add extension
  with name 'kotlin'") — the F-Droid from-source build would have crashed;
  caught by the two-path build. Secrets still append via CI only. (3)
  Reproducibility flags: `-ffile-prefix-map` (android root, repo root,
  gradle user home) on every CMake target via root `subprojects` + `:app`
  `androidComponents.finalizeDsl`, plus `-Wl,--build-id=none` linker args —
  measured two-path byte-diff was in libappmodules.so +
  libreact_codegen_rnsvg.so + libreact_codegen_safeareacontext.so (both
  ABIs). Proof at 94b38da: two different absolute paths → 460/460 zip
  payloads byte-identical, `apksigcopier compare --unsigned` → exit 0,
  signature implant verifies with cert
  1c59c4331c9c8f1fc0e41578ef47ac404396ba7596f5a4c8e94528d4886bceca, and the
  CI-published asset's sha256 equals the /tmp two-path build byte-for-byte
  (a5e65a4f…5740c0). RN 0.88 scanignore: ONLY
  ReactAndroid/publish.gradle carries local maven urls; sdks/ has NO
  hermesc binary (bundle task needs none from node_modules). Maintainer
  recipe draft: apps/android/metadata/com.rootmyandroid.yml.
- **F-Droid Phase 1 COMPLETE (commits 54f0cd3…0ddbe5e, all CI-green):**
  product flavors `fdroid`/`appstore`, dependenciesInfo off, legacy
  packaging, localhost dev-IP pin, ML Kit → ZXing 3.5.3 (TRY_HARDER,
  POSSIBLE_FORMATS QR-only, decode+reset per frame on a single-thread
  executor), `IS_FDROID_BUILD` from `./build-flavor` + metro redirect to
  `./build-flavor.fdroid.ts` (RN 0.88 argv carries the flavor in the
  bundle-output PATH, not the task name — commit 1214c1d). fdroid UI
  gating dump-verified on device (0 Guru chips, everything-free copy, no
  billing) — HISTORICAL: that was the 2026-11-16 build; the gate was
  fully removed by the FLAVOR CONVERGENCE ruling (see the standing
  rule above — the flavors are feature-identical since v26.12.21).
  fdroid asset sha256 7aa3a1d2…beaf4d02; appstore asset sha256
  e6880a38…d4184cf (both verified on-device). Kotlin gotcha (CI failure
  43790441412): properties initialize in declaration order — a listener
  consumed by a `val view = X().also{}` must be declared BEFORE it.
- **APK transfer traps (measured 2026-11-16):** the host's wifi eats
  sustained transfers (docs/HANDOFF.md §0) — do NOT move release APKs
  through it (a 17 MB download there is a half-day trap; measured
  streams die or trickle). Plain TCP phone→VPS is filtered by the
  phone's network (nc to :48519 cut at exactly 16 KB; plaintext :443 at
  0 KB), but real TLS to GitHub from the PHONE is fast (17 MB in
  seconds). Working path: `adb shell am start -a
  android.intent.action.VIEW -d <release-asset-URL>` → Chrome downloads
  → on-device `sha256sum` must match the release → `cp` to a paren-free
  path (the device shell chokes on unquoted parens) → `pm install -r`.
  Chrome's APK safety dialog appeared on the first download and
  auto-continued on the immediate retry. Both flavors share the same
  applicationId + signature — `pm install -r` swaps either over the
  other (verified both directions 2026-11-16).
  **SUPERSEDED 2026-11-17 (owner ruling): the browser-download path is
  RETIRED.** Install with `adb push <apk> /data/local/tmp/` then
  `pm install -r /data/local/tmp/<apk>`. `pm` CANNOT read `/sdcard`
  (system_server has no read on `fuse` — measured AVC denial), so the
  file MUST be staged under `/data/local/tmp/`.

### F-Droid — MR !58486 MERGED 2026-12-03; **PUBLIC since 2026-12-07** (26.11.30); v26.12.3 tagged 2026-12-09

**2026-12-24 — v26.12.24 CUT + MR !63988 OPEN (owner orders: "GO with
the next release" + "i would AGAIN prefer if we can go the MR route,
instead of the express bot route").** The release train since 26.12.23:
secure sync (the on-phone tap approvals — Sync clients screen + the
every-connect prompt policy), the GURU energy display rebrand, and the
opt-in analytics refinement (the four funnel dimensions + plan_view +
account_created; consent-first unchanged). Tag v26.12.24 at the bump
commit c6cb877f97a2cb292ad129699ae4864c715e87c6; release assets:
app-fdroid-release.apk 14,460,542 B sha256
`fb24975da3cf85de053e381f60ce70693f732f26dd8326a6ce4e9b9b927b1e53`,
app-appstore-release.apk 14,460,590 B. **!63475 (26.12.23) was MERGED**
— upstream master carries 26.12.23 as CurrentVersion (the bot also
appended 26.12.19 + 26.12.22; the PUBLIC index simply hasn't cycled —
the owner's "no proper update since v26.12.3" is the index cadence,
not the metadata). The 26.12.24 update MR: branch
`com.rootmyandroid-26.12.24` @ 0f3ea1343b (off upstream master
f961dc2b14; the recipe = master + the 26.12.24 entry + CurrentVersion
bump, +34/-2; 13a preflight PASSED — recipe sha256
`6f6083bab132bb7ede951a2eba0d767424cc3ff85f1b7a17b5324dc3bddb4244`,
lint clean, scanner ERROR count 0); pipeline 3242773336 running; the
description carries the proactive telemetry disclosure (the anti-
Tracking-tag defense) + the reference-binary sha256. NEVER merge/edit/
labels — maintainer review is theirs. Operational trap hit + recovered:
the 13a preflight leaves the checkout dirty → `checkout -b` silently
ABORTS and the commit lands on the OLD branch (unpushed, reset away) —
ALWAYS `git status`/branch-confirm before the recipe commit in the
fdroiddata checkout.

**!63988 CLOSED by the maintainer 2026-12-24T12:13Z — "It's on auto update so
no need to open MRs."** The close was CORRECT: the bot commit
`d4c0682399 "bot: Update Root My Android to 20261224"` had already
appended our version; upstream master carries 26.12.24 (CurrentVersion
26.12.24/20261224). The owner sent the maintainer the follow-up himself (his
channel, his final wording — the agent drafted it, never posted:
acknowledged the close, the index-lag misread, the proactive telemetry
heads-up for 26.12.24, "we'll trust the bot going forward").
**STANDING POLICY (supersedes the owner's earlier MR-route preference
AND the !63475 precedent): NEVER open another version-update MR for
this app — UpdateCheckMode: Tags + AutoUpdateMode: Version means the
bot appends every tag on its cycle; version bumps need NOTHING from us
but the tag.** (!63475's merge beat the bot once — the exception, not a
pattern.) Owner RE-CONFIRMED 2026-12-26 at the v26.12.25 cut
("the maintainer wants us to go back to using the BOT" — we never left it);
the tag alone delivered 25 (cut 2026-12-26T02:14Z; watch the bot
append → buildserver compare → the index tripwire,
check-fdroid-public.mjs). The F-Droid lane's only remaining watch: the index deploy
that publishes 26.12.24 (cadence 43–95h, median ~57h — probe with
`node apps/android/tools/check-fdroid-public.mjs` + the repo-APK
`/repo/com.rootmyandroid_20261224.apk` 404→200 tripwire). Index state
at close: the 2026-12-23T17:56Z deploy shipped 26.12.19
(suggestedVersionCode 20261219; the "keep latest" passes skipped
26.12.22/23).

**2026-12-09 — v26.12.3 TAG CUT (owner: "proceed with v26.12.3");
KEEP-OLD-RELEASES STANDING RULE.** F-Droid went PUBLIC with 26.11.30 in
their 2026-12-07 19:47 UTC index deploy (43.9h after the 12-04 cycle we
missed): API + package page + repo APK all 200 —
`node apps/android/tools/check-fdroid-public.mjs` prints PUBLIC (exit 0;
the tool also probes the repo layer now: the APK URL 404→200 tripwire and
the entry.json deploy ledger — 10 deploys / 14 days retained; cadence
measured 43–95h, median ~57h). The served 26.11.30 APK is byte-identical
to the release asset: `/repo/com.rootmyandroid_20261130.apk` is 14,136,517 B,
sha256 `89d3878c9d0a36f6566f36f12b241c09ec2e39bd9a20a67da989bcec20474f14`
(verified 2026-12-10 from blackhost), and the API answers
`suggestedVersionCode: 20261130` with one `packages` entry. Tag `v26.12.3` was cut at `e7ed345` —
ZERO commits exist after the tag point, so 26.12.9-of-the-same-bytes was
rejected (owner agreed after review). Release carries both flavors:
`app-fdroid-release.apk` 14,245,818 B sha256 `8bb3a972…` at the recipe's
Binaries URL; versionCode 20261203 / versionName 26.12.3. Their
checkupdates bot (UpdateCheckMode: Tags + AutoUpdateMode: Version) will
APPEND the 26.12.3 entry to `metadata/com.rootmyandroid.yml` on its own
schedule, then their next publish cycle ships it.

**STANDING RULE — never delete old GitHub releases or release assets
(owner order 2026-12-09: "KEEP THE OLD APK — that was a problem with my
other app").** The recipe's per-version `Binaries:` URLs point at OUR
releases forever, and F-Droid keeps every version both in the recipe and
as a binary: their bot APPENDS entries (org.fdroid.fdroid carries 252
version entries back to 0.17), superseded APKs stay in /repo/
(org.fdroid.fdroid 2000052 + 20000553 both 200) and older ones persist in
/archive/ (org.fdroid.fdroid versionCode 8, 2012-era, still 200 OK). The
only way to lose an old APK is deleting it on OUR side — v26.11.30 and
every earlier release stay, byte-for-byte, indefinitely.

**2026-12-03 — MERGED.** the maintainer merged !58486 at 2026-12-03T20:45:16Z
(merge commit `46ce4b29`, "New app: Root My Android");
`metadata/com.rootmyandroid.yml` is in fdroiddata master with
`versionName: 26.11.30`, `versionCode: 20261130`, commit `c4843261…` and
`AllowedAPKSigningKeys: 1c59c433…`. The test-request note (4390431010:
asset, sha256, 5-step plan, redfin smoke-test evidence) went up at 19:49Z
and the merge followed 56 minutes later. Next milestone: F-Droid's
buildserver publishes the first APK from the merged metadata — their
pipeline, not ours.

**2026-11-23 EVENING STATE:** MR head `7a7fd02`, pipeline `3104134481`
9/9 green, `mergeable`. the maintainer: "This MR is mostly ready. We'll test it
later. If everything works well we'll merge it" (note 4304345948) — nothing
further is owed until they test; update the MR only on a new release. A
community tester (MinekPo1, note 4304612051) challenged the "active
development since 2022-12" line (4 commits before 2026-10-01; the parked
2025-07-13 crawl; the public review tooling). Replied with note 4305024046:
first commit 2022-12-05, Wayback serving from 2022-12-07, 381/385 commits
from 2026-10, RDAP re-registration 2026-10-13 (NameCheap), owner
attestation of years of private development, and AI as ASSISTANCE only.
The description was deliberately LEFT UNCHANGED (owner decision). Their
follow-up claiming the Usuals review is AI-generated (note 4304860250 on
!58329) is recorded and deliberately NOT answered (owner decision).

Community reviews this day: !58329 (Usuals) review 4304038256 + cleartext
answer 4305183725; !58328 (Spunto) review 4304039049 + cleartext answer
4304914154; both VT-backfilled in place. Sensitive working docs (blackhost
runbook, session notes) were moved to the PRIVATE `rootmyandroid-admin`
repo (commit 169196f there) and deleted here — this repo is public.

**2026-11-23 END STATE:** the the maintainer scanignore suggestion (note 4294587955,
delete `- .vendor` + `- apps/desktop`) was applied as written and FAILED
(pipeline 3101366239: `Found gzip file archive at .vendor/…`, `Found
dependency file without lock at apps/desktop/src-tauri/Cargo.toml` —
`INFO: Ignoring …` is the scanignore MATCH being logged, not a built-in
skip; reproduced locally with `fdroid scanner`, ERROR count 0 vs 2). The
correct fix was UPSTREAM, shipped in release `v26.11.29`: the vendored
hermes tarball was DELETED (npm registry copy is byte-identical — sha512
in pnpm-lock.yaml == registry dist.integrity; the override only worked
around THIS host's slow link) and `apps/desktop/src-tauri/Cargo.lock`
was COMMITTED (the global Cargo.lock gitignore was swallowing it).
Both entries left the recipe for good. Head is `b108c321` (recipe bytes
sha256 `95a85d3b…`, preflighted: scanner 0 errors at the release commit,
lint + rewritemeta clean, blackhost frozen-install 3m17s + hermesc sha256
`44d76b1e…` == old vendored install). Pipeline 3103249177: 9/9 green incl.
`fdroid build` ("compared built binary to supplied reference binary
successfully", signer `1c59c433…`) and `checkupdates` — which now PASSES
because the recipe matches the newest tag. The MR description is fully
synced (commit hash, changelog file, pipeline 3098300035 reference,
version pairs, v26.11.29 screenshot URLs, scanignore justification per
BMR's "explain in the MR" rule, `/label ~"New App"` consumed — label
applied). The the maintainer reply is drafted at `/tmp/the maintainer-reply-58486.md` for
the OWNER to post manually (owner order 2026-11-23 — the agent never
posts it).

**MR !58486** — https://gitlab.com/fdroid/fdroiddata/-/merge_requests/58486
(fork `gitlab.com/nyusternie/fdroiddata`, project **89251913**, branch
`com.rootmyandroid` @ `b108c321`). All 9 pipeline jobs pass, including
`fdroid build` (*"compared built binary to supplied reference binary
successfully"*, signer `1c59c433…`) and `check apk`. One file in the diff:
`metadata/com.rootmyandroid.yml`. **!58356 was closed by the maintainer** on
2026-11-21 ("Merge Request template is not followed") and is superseded.

- **Release it points at:** `v26.11.30` — commit
  `c48432615b46bfc123dd3f900468b0be09f42574`, asset
  `app-fdroid-release.apk` 14,136,517 bytes, sha256
  `89d3878c9d0a36f6566f36f12b241c09ec2e39bd9a20a67da989bcec20474f14`
  (HTTP 200 + content-length, sha256sum on blackhost AND on-device at
  /data/local/tmp before pm install — same hash both, 2026-11-23).
  **R8 is enabled in this release** (the maintainer ask, note 4301728822): APK
  −21% (18M→14M), codequality report now shows the R8 marker
  (`r8-mode":"full"`, R8 9.2.14, pg-map-id `9267bed1…`); R8 forced memory
  caps in the COMMITTED apps/android/android/gradle.properties (Kotlin
  daemon -Xmx768m, workers.max=1, no parallel, SerialGC — the first
  uncapped build OOM-killed the gradle daemon at 2.4GB RSS on the
  2-core/4GB runner, kernel log 2026-11-23 14:59:24). Device smoke test
  on redfin PASSED before the recipe push (scan, backup audit, tools, 0
  crashes). Fastlane full_description.txt is HTML now (`<b>` survives
  f-droid.org rendering, `<code>` does NOT — checked against live store
  pages; the two backtick `su` spans became `<b>su</b>`); the Play-listing
  copy stays byte-identical. Pipeline 3104134481: 9/9 green incl.
  byte-compare + checkupdates. **Standing gate: read the Reports-tab
  codequality artifact after every green pipeline — every warning gets
  fixed or explicitly deferred with a reason (the r8_marker `minor` sat
  unread through three green pipelines until the reviewer raised it).
  2026-11-23.** Predecessors for history: `v26.11.29` @ `dee1357ea41af75a998a9b0eab28efd1ff7717ca`
  sha256 `869da59b3ac7f37343ba4c826e64e306da725a652db2af06cf2ac584439bfa75`
  (17,993,664 bytes); `v26.11.28` @ `13c3f958ff7a228acab958dc6d82b4bb5c32cded`,
  sha256 `954447cd79cd8c12b2d26a850d40a680ce8c0767799cc0d324e26c84f70c478e`.
- **JDK 21, not 17** (the maintainer, note 4292726192). The buildserver image is
  Debian trixie with openjdk-21; the recipe must NOT install a JDK 17 from
  bookworm. `templates/build-react-native.yml` prescribes a `prebuild` sed
  (`jvmToolchain`/`JavaVersion` 17→21), and **our CI must run the identical
  sed** — it recompiles `@react-native/gradle-plugin` at 21, which changes
  the Gradle artifact-transform cache key baked into `libappmodules.so`
  (`transforms/23ffe694…` vs F-Droid's `7db65e98…`), and that alone fails
  the byte comparison. Measured 2026-11-21; see
  `docs/HANDOFF-2026-11-21-fdroid-round2.md`.
- **Signing:** our upload key only —
  `/home/gh-runner/secrets/rootmyandroid-upload.keystore` (blackhost),
  alias `rootmyandroid-upload`, cert SHA-256
  `1c59c4331c9c8f1fc0e41578ef47ac404396ba7596f5a4c8e94528d4886bceca`,
  pinned as `AllowedAPKSigningKeys` in both recipe copies. NOTE: with
  Play App Signing, Play re-signs with Google's key, so Play builds and
  sideload/F-Droid builds carry DIFFERENT signatures (same appId, so no
  cross-update without uninstall — expected for upstream-signed apps).
- **Store metadata lives in the APP repo**, not the MR (the fdroiddata MR
  template forbids extra files; the 2026-11-21 resubmission carries exactly
  one file). Layout: `fastlane/metadata/android/en-US/` at the repo root —
  `title.txt`, `short_description.txt`, `full_description.txt`,
  `changelogs/<versionCode>.txt`, `images/icon.png`, `images/phoneScreenshots/`.
  Earlier note kept for history:
  `metadata/com.rootmyandroid/en-US/{name,summary,description}.txt` +
  `icon.png` + `phoneScreenshots/` (8 shots). fdroiddata's
  `tools/check-localized-metadata.py` REQUIRES those filenames (the
  Triple-T names `title/short_description/full_description` are
  rejected), and `tools/check-exif-in-images.sh` rejects any PNG carrying
  EXIF/ICC — strip with `convert -strip`.
- **The fdroiddata copy must be the `rewritemeta` OUTPUT**: that CI job
  compares TEXT, so every comment must be gone, `Binaries:` is a block
  list, and `Binaries:` carries a TRAILING SPACE. Our local fdroidserver
  2.4.5 formats differently from the CI's pinned version — the CI diff is
  the authority.
- **Recipe `init:` must materialize the app-local node_modules links.**
  RN resolves `react-native`, `@react-native/codegen` and
  `hermes-compiler` from the APP-local path regardless of `react {}`;
  with `nodeLinker: hoisted` a fresh checkout only has them at the
  workspace root. The recipe symlinks all three into
  `apps/android/node_modules/`.
- **`scanignore` entries that are load-bearing** (each one was a red
  pipeline): `node_modules/hermes-compiler/hermesc/linux64-bin/hermesc`
  (bundle step needs it; precedent: merged recipe `dev.djara.wafrn_rn`),
  and the four library `build.gradle` files that declare a LOCAL maven
  repo — `react-native/ReactAndroid/publish.gradle`,
  `lottie-react-native`, `react-native-safe-area-context`,
  `react-native-svg`. fdroidserver deletes those files (scandelete
  covers node_modules) and the libraries then lose their `namespace`, so
  autolinking dies with "No package name found". Enumerate with
  `grep -rl 'url "$projectDir|$rootDir|node_modules/react-native/android'`
  over `node_modules/*/android/build.gradle`, never from memory.

**2026-11-23 — `.vendor` and `apps/desktop` left the recipe.** Both were
upstream defects, fixed at the source: the vendored
`.vendor/hermes-compiler-260318099.0.4.tgz` was DELETED (it was a
byte-identical copy of the npm registry tarball — sha512 integrity in
`pnpm-lock.yaml` == registry `dist.integrity` == the file's own hash; the
override existed only because THIS host's link cannot fetch 19 MB — rule 12;
the registry resolution is what F-Droid's buildserver and our runner use),
and `apps/desktop/src-tauri/Cargo.lock` was COMMITTED (generated on
blackhost, 433 packages, tauri =2.12.5 pinned) so the scanner's
"dependency file without lock" walk finds the lock. The recipe's scanignore
is the five node_modules entries below. Local `pnpm install` on THIS host
now needs the healthy leg (blackhost) or a one-off
`--config.overrides.hermes-compiler=file:<path>` — sustained fetches here
are a rule-12 violation anyway.
- **Autolinking must not shell out to `npx`** on the build VM (offline,
  no TTY): `settings.gradle` invokes the CLI as
  `node <cli>/build/bin.js config` with an app-local → workspace-root
  fallback.
- **NO Shizuku, ever** (owner ruling 2026-11-17): no SDK, no dependency,
  no pairing with the Shizuku app. Capabilities are replicated through
  our own transports (wireless ADB in Rootz, rootzd, WebUSB /scan).
  Measured parity table in docs/HANDOFF.md §10.

### F-Droid COMMUNITY REVIEWS — use the official tester procedure

Reviewing other people's MRs is a separate workflow with its own published
rules: https://gitlab.com/fdroid/wiki/-/wikis/Tips-for-fdroiddata-contributors/Reviewing-new-apps
Read it before every review. **The operational skill now lives on Droid
Skills — the standing source** (published 2026-12-18, verified live same
day): https://droidskills.dev/fdroid-review/SKILL.md (the procedure) and
https://droidskills.dev/fdroid-review-tools/SKILL.md (the five scripts).
Both are also served over MCP at https://droidskills.dev/mcp
(`list_skills` / `get_skill`; `initialize` answers protocol 2025-06-18,
7 skills listed). Handoffs:
`docs/HANDOFF-2026-12-18-droidskills-fdroid-review.md` and
`docs/HANDOFF-2026-12-18-droidskills-fdroid-review-tools.md`.
Fetch it at the start of every review — it carries the corrections, the
workflow, the official template and the "ask the owner" rule. The local
`.agents/skills/fdroid-review/` suite (procedure, policy, report template,
pitfalls P1–P22, rounds, tools) was retired on 2026-12-18 by owner order and
is recoverable from git history (`git log -- .agents/skills/fdroid-review`);
the review ledger below stays here. The five helper scripts live in
`tools/fdroid-review/` (pool, vet, mr-apk, codequality, virustotal); the
generic variants are proposed as the companion skill
`fdroid-review-tools` (`docs/HANDOFF-2026-12-18-droidskills-fdroid-review-tools.md`),
and the store-host `virustotal.sh` stays local. A correction to a published
step goes to Droid Skills as an MR first; do not fork a local copy.

Four rules that are not negotiable:
1. Pool is `review-requested` + **fewest notes**; "no outside review" means no
   **non-maintainer** comment (check project membership, not just the count).
2. `INTERNET` apps get a network capture (PCAPdroid) started **before** the app
   is opened — `ss` samples and `strings` on the binary are not a network check.
3. Reports use the official template (Basic Function / Policy Compliance /
   Permissions / Network / Language / Security). No freeform prose.
4. **ALWAYS obtain a real VirusTotal scan** (owner ruling 2026-11-24): when the
   hash is unknown, `tools/virustotal.sh` uploads the sample and polls the
   analysis — an "unknown to VirusTotal" row is only acceptable when there is
   no sample to upload. The sample is staged on blackhost/apecsdev so the key
   never leaves the store. Our purpose is to do what other testers do not or
   cannot.

Rounds: `2026-11-21` (3 reviews), `2026-11-22` (2 reviews + TetheredNet
ruling), `2026-11-23` (Usuals !58329 + Spunto !58328), `2026-11-24`
(Counting Edge !53737, note 4324021185 — merged by the maintainer 2026-11-25 17:52Z,
52 minutes after the review; the first with a real upload scan:
`malicious=0 suspicious=0 harmless=0 undetected=66`, 0 of 66 engines),
`2026-11-27` (DropSauce !57505, note 4343511730 — `undetected=66 timeout=1
type-unsupported=5`, 0 detections; no app connections in a filtered
capture; pitfalls P14 added for large-APK uploads), `2026-12-03` (Sikka
!59902, note 4390351902 — QR decoded to `upi://pay?…&am=…&tn=…`,
`undetected=65 timeout=1`, 0 detections; P15 added for F-Droid-signed
builds under `tmp/signed/`; Misty Cube !60386, note 4390613974 — owner
played the win path, `undetected=67 type-unsupported=6`, 0 detections; P16
for animating Flutter dumps, P17 for ABI-split artifacts; regeventos
!51958, note 4390792453 —
created/pressed/edited/deleted log entries, export ZIP, `undetected=66
timeout=1`, 0 detections; P18 (an "offline" app can demand a server on first
launch — 24seven dropped) and P19 (probe that the core output is capturable
— AODLed dropped) added).
**!58486 was merged 2026-12-03T20:45:16Z** by the maintainer, 56 minutes after the
test-request note — the first Root My Android release in F-Droid.
`2026-12-10` (Naqbu !61269, note 4443574427 — a Capacitor WebView roguelike
played by hand: character sheet, shops, a full run ending "Killed at 50 ft
by a jackal", save/load round trip, `undetected=67 timeout=0`, 0 detections;
P20 added — canvas/WebView UI needs keyboard events, not uiautomator
coordinates; ImgEdt !62314, note 4521862756 — exposure and rotate verified
on the saved files, the Draw false alarm resolved by a hand-drawn stroke
(`undetected=65 timeout=0`, 0 detections), which produced SKILL rules 9-10:
ask the owner, and no negative claim without 100% certainty; Countersink
!62651, note 4522159434 — counting, groups with a derived counter, history,
volume keys, persistence, the widget, the JSON/CSV exports and the QR send
code all verified, `undetected=58 timeout=8 failure=1 type-unsupported=6`,
0 detections; P22 added — system document pickers need the owner's save; SPAZ Radio
!61456, note 4523581741 — first review run from the Droid Skills standing
source (skill fetched over MCP, scripts from tools/fdroid-review/): live
stream verified via the media session (PLAYING, position advancing),
schedule, 3848-show archive with search, capture showing spaz.org and
radio.spaz.org over HTTPS/443, declared NonFreeNet, `undetected=56
timeout=9`, 0 detections; the pool was thin — Karakept (self-hosted
server), Brixy and TextFlasher (outside review), Halora (Matrix
account), Droidspaces (kernel unsupported on redfin), TailMate (module +
Tailscale account) were all dropped before testing).

### F-Droid MR SUBMISSION FORMAT — the rule that cost a rejection

**MR !58356 was CLOSED by the maintainer on 2026-11-21 with exactly one reason:
"Merge Request template is not followed."** The pipeline was fully green —
`fdroid build` and `check apk` both passed — and it was still rejected.
A green pipeline is NOT acceptance.

Two things the template
(`.gitlab/merge_request_templates/Default.md` in fdroiddata) requires that
we got wrong:

1. **The MR description MUST use the template structure**: Abstract (what
   the app does + usage + screenshots), a second Abstract section
   explaining WHY the app exists and its unique value over similar
   F-Droid apps, then the Checklist with every box ticked and justified,
   the title `New app: <name>`, and `/label ~"New App"`.
2. **The MR must contain ONLY `metadata/<applicationId>.yml`.**
   Verbatim from the template: *"Don't add summary/description/changelog/
   images or anything that should be provided in upstream repo. Please
   check the Changes tab to make sure there is no other unrelated files
   added in the MR."* Store metadata (title/summary/description/icon/
   screenshots) belongs in the UPSTREAM app repo — `fastlane/metadata/
   android/<locale>/` or the Triple-T layout — never in the MR.

**Before ANY future submission: read these three, in this order —
`.gitlab/merge_request_templates/Default.md`, `CONTRIBUTING.md`, and
`templates/general.yml` + `templates/build-react-native.yml`.** The
pipeline gates (docs/FDROID-CHECKLIST.md) cover build failures only; the
template covers acceptance.

Prepared artifacts for the re-submission live in
`apps/android/metadata/fdroiddata-submission/` (the exact recipe to push
and the filled MR description).

### What the app actually ships (2026-11-20/21)

Real: device scan (getprop, read-only, no su exec) · backup audit
(PackageManager `allow_backup`) · QR scanner (ZXing) + local device
pairing stored in prefs · encrypted backup upload (AES-256-GCM, key in
the Android Keystore, `POST /v1/backups`, list from
`/v1/backups/list`) · account creation (`POST /v1/accounts`, 16-digit
number persisted) · Tools (live battery, real StatFs storage, links to
the three real `/guides` pages) · audit sync (`POST /v1/device/audit`).
Gate-10 checker: `node apps/android/tools/check-dead-controls.mjs`
(24 controls, 0 dead) — run it after ANY UI change. Since the hub-shell
split (2026-11-29) the UI spans multiple files — pass the list:
`node apps/android/tools/check-dead-controls.mjs App.tsx shared.tsx
screens/*.tsx` (51 controls, 0 dead at the split; run from apps/android).

**UI ruling 2026-11-29 (owner order, verbatim: "`Alert.alert` is UGLY!
LET'S NEVER USE IT FOR ANYTHING!"): the main app NEVER uses React
Native's `Alert` — every confirmation, popup or notice is custom UI.
The house pattern is `ConfirmSheet` (App.tsx): a bottom-sheet Modal
(slide, dimmed backdrop, backdrop-tap cancels) with Cancel + action
buttons. OS dialogs stay reserved for OS actions (Uninstall stays the
system's own dialog — that one is the OS's, not ours).**

## Tracker scanner (live)

Shipped 2026-12-10, live-verified on redfin with PARITY against
Exodus's own reports. Full design + build record:
docs/HANDOFF-2026-12-10-tracker-scanner-design.md; api-lane mirror
contract: docs/HANDOFF-2026-12-10-trackers-api-reply.md (the reply
accepting their `GET /v1/trackers` mirror as-built).

- **Data source**: `GET https://rootmyandroid.com/v1/trackers` (the
  api lane's mirror of Exodus Privacy's DB; `version` = sha256 of the
  exact source payload bytes — single-compare cache validation; a 503
  or network failure keeps the last copy). Bulk carries 432 entries
  sans descriptions; detail per id.
- **Matching rule (VERIFIED against exodus-core
  `exodus_core/analysis/static_analysis.py`, 2026-12-10 — never from
  field shape)**: `code_signature` is a REGEX compiled as-is and
  searched UNANCHORED over each class name in SLASH form
  (`com/databerries/Foo`); signatures with len <= 3 are skipped by
  their own guard; dot-form DB sigs match slash-form names because
  the regex dot eats the separator; `network_signature` is NEVER used
  in static detection (display metadata only). Live-DB survey: only
  `.` and `|` metachars, 4 empty sigs (skipped by the guard).
- **Dex walk (BYTE-VERIFIED on a real 13 MB dex)**: header uint32s —
  string_ids_off@60, type_ids_size@64, type_ids_off@68,
  class_defs_size@96, class_defs_off@100 (little-endian) →
  class_defs[i].class_idx → type_ids → string_ids → uleb128-length +
  NUL-terminated MUTF-8 `Lname;` descriptor → slash-form name.
  DEFINED classes only (their dexdump-text regex also leaks referenced
  classes; a real SDK must define classes in the app's dex).
- **Code map**: TS spec twin `apps.ts` (`parseTrackersJson`,
  `matchTrackers`, `parseTrackerScanResult` — jest-pinned; the
  executable spec) + Kotlin `TrackersScannerModule.kt` (dex reader,
  per-sig match 1:1, per-app errors never fatal, ZipFile ENTRY streams
  only — never a whole APK into memory) + the SOUND literal-run
  corpus prefilter (every match must contain the sig's longest
  dot-free run verbatim; indexOf intrinsics over the joined corpus;
  exotic-metachar sigs fall back to the full scan — ~200M regex
  calls become a ~30 s scan of 23 apps). UI: TrackersScreen + Device
  hub tile + useTrackers (DB fetched once per app session).
- **Attribution (AGPL)**: app panel rows + results footer; sitewide
  web footer credit in Base.astro (no /about page exists).
- **Parity proof**: our scan vs Exodus's own reports — F-Droid
  (report 798882): ACRA = ACRA; DashPay Wallet (report 800487):
  AppsFlyer, CrashLytics, Google Firebase Analytics — exact matches.
- **Follow-ups (recorded)**: cross-session DB cache keyed on
  `version`; embedded-APK (apk-inside-apk) recursion; the legal
  check with etip@exodus-privacy.eu.org — owner-gated, before
  blessing the first production sync.

## App telemetry (BUILT 2026-12-15, live-verification PENDING — GlitchTip
## crash reporting + first-party app analytics, one consent surface)

Owner rulings 17–18 (2026-12-15 PayPal/telemetry session; handoffs
`HANDOFF-2026-12-15-glitchtip-tracking.md` +
`HANDOFF-2026-12-15-app-analytics.md` in the admin repo; our reviews:
`docs/HANDOFF-REPLY-2026-12-15-glitchtip-tracking.md` +
`docs/HANDOFF-REPLY-2026-12-15-paypal-api-and-app-analytics.md`):

- **GlitchTip posture A — consent-first, EVERY flavor and store.**
  Default OFF from install; the consent sheet appears at the FIRST
  CRASH (owner verbatim: "DISREGARD what i just said, and leave it
  CONSENT-FIRST, at the TIME OF 1ST CRASH" — "DO NOT ASK BEFORE IT
  IS ACTUALLY REQUIRED"). NO flavor gating, NO F-Droid Tracking tag
  (the policy's own opt-in exemption, verified verbatim on the live
  Anti-Features page). The SDK is NOT INITIALIZED before consent —
  nothing can leak what never inits (stronger than beforeSend);
  `beforeSend` PII scrubbing on top; release/environment tags from
  build flavor. Dependency: `io.sentry:sentry-android`, MIT — pin the
  STABLE 8.x line exactly (9.x is alpha on mavenCentral); the SDK
  ships its own R8 consumer rules.
- **APP ANALYTICS IS LIVE + DIMENSIONED (2026-12-24, commit 3c64f09 —
  admin handoff docs/HANDOFF-2026-12-24-app-beacons-reply.md):** the
  endpoint `POST /v1/analytics/app` SHIPPED 2026-12-17 (api f7c7e89) —
  the old "beacon ships inert until the endpoint exists" state is DEAD.
  Every app event now carries the four funnel dimensions (flavor /
  app_version / android / locale — sanitized client-side to the
  server's guards; the wire contract is api analytics.js:838-846,
  READ-ONLY sibling). The two funnel beacons: `plan_view` (PlanSheet
  open) + `account_created` (creation success). Consent-gated at
  record time as before. The beacons reach production only at the NEXT
  APP RELEASE (the current APK predates them); the 721 pre-existing
  app_events rows stay NULL by design.
- **The DSN is a PUBLIC source constant, not a CI secret** (our
  correction, accepted rationale: DSNs are public-by-design,
  submit-only — admin plan fact F4; F-Droid's buildserver builds the
  fdroid flavor from public source with no secret access, so a
  CI-only DSN breaks the byte-compare). The appstore DSN may differ
  if ops asks; only the fdroid flavor is byte-compared.
- **KNOWN CONSEQUENCE: our own tracker scanner WILL flag our own
  app** — Exodus tracker id 447 IS "Sentry" (verified against our
  live /v1/trackers mirror). The scan reports code presence, not
  consent posture — accepted in writing, results copy may get a
  nuance line. Same hit appears in F-Droid's build-server scanner
  ("Detected: Sentry") — ship telemetry in its OWN release version
  and have the maintainer note ready citing the exemption.
- **App analytics rides the SAME consent sheet as a second line**
  (owner: "YES! let's proceed"): "Send anonymous usage statistics";
  BOTH checkboxes render UNCHECKED (our correction — the handoff's
  mockup showed a pre-checked crash box contradicting its own
  "default OFF" prose and the exemption's "disabled by default";
  build uses unchecked unless overruled). Two independent Settings
  toggles afterward; reversible.
- **Analytics spec:** extend the EXISTING first-party system — same
  D1, same privacy model (verified verbatim against
  rootmyandroid-api/src/lib/analytics.js: no cookies/localStorage/IPs;
  SHA-256(IP+UA+UTC date+ANALYTICS_SALT) 16-hex daily-rotated,
  derived SERVER-SIDE — the app sends NO identifier at all), same
  admin dashboard. Events: app_open (flavor/version/Android
  bucket/locale), screen_view, tool_launch (OUR features only),
  session_duration (AppState-background send, coarse cap — Android
  has no reliable close callback), funnel CLIENT half (server-side
  events stay authoritative). Transport: fire-and-forget in-memory
  queue, never blocks UI, never retries into a loop, no batch >10,
  NO persistence (nothing survives uninstall), failures dropped
  silently. NEVER send: account numbers, device IDs, install IDs,
  PII. Third-party analytics SDKs BANNED (F-Droid policy: proprietary
  analytics = REMOVAL from the repo, not a tag). The api endpoint
  (e.g. POST /v1/analytics/app) is the api lane's §5 — the beacon
  ships inert until it exists.
- **Verification gates:** consent OFF → ZERO outbound (logcat +
  PCAPdroid, the fdroid-review discipline); jest/tsc/eslint/gate-10;
  fdroid byte-compare; fastlane disclosure extended with usage
  statistics.
- **AS-BUILT (commits of 2026-12-15 evening):** TelemetryModule.kt
  (SentryAndroid init — the ONLY init path; auto-init at
  MainApplication.onCreate via initIfConsented; enable/disable
  persist the telemetry_crash pref + arm/close; DSN constant EMPTY
  until ops mints → every init is a NO-OP, inert build) +
  TelemetryPackage.kt + `io.sentry:sentry-android:8.69.0` pinned in
  app/build.gradle (ships on EVERY flavor per posture A);
  telemetry.ts (classifyStartup first-crash detector — stale 'active'
  session marker = crash; createTelemetrySink consent-gated in-memory
  queue, BATCH_MAX 10, drop-silently, drain-continue, nothing
  recorded pre-consent; appOpenDetail = flavor|sdk); the
  TelemetryConsentSheet in shared.tsx (BOTH boxes UNCHECKED per the
  owner ruling, independent ticks, Privacy policy link,
  Enable/Not-now); App.tsx wiring (startup classify + marker +
  app_open; AppState background → 'ended' marker + session_duration
  + flush; screen_view on tab/deviceScreen changes; tool_launch via
  deviceScreen; applyTelemetryConsent); the Diagnostics panel in
  AccountScreens (two independent reversible toggles — crash arms the
  native module, usage mirrors into the App's usageConsentRef via
  onUsageConsentChange so revocation is instant). Jest 82/82 (9 new
  pure-core tests), tsc clean, eslint 0 errors, gate-10 75/0.
  The store disclosure was REWRITTEN (the old "no analytics, no crash
  reporting" sentence became false with this build): opt-in, OFF by
  default, no account numbers/device identifiers/PII, destinations
  rootmyandroid.com + (crash, when enabled) glitchtip.com; /privacy §3
  renamed "Website and app analytics" + the app paragraph. REMAINING:
  the android.yml compile+smoke build; ops mints the DSN (one-line
  constant fill); the on-device consent-OFF zero-outbound probe;
  OWN-SCANNER note: the next APK from master WILL contain Sentry
  classes — our tracker scan lists "Sentry" (Exodus id 447) on our
  own app; the results-copy nuance is an open owner call; ship it in
  its OWN release version with the fdroid maintainer note ready.
- **BUILD GREEN (run 50157664374, 2026-12-17):** the Kotlin compiled
  first try against the verified sentry-java 8.69.0 API (getBeforeSend
  exists → the Kotlin `options.beforeSend =` synthetic-property form is
  valid); prerelease assets updated (rootmyandroid.apk 15,253,940 B,
  ~+1 MB from the SDK). TWO INFRA INCIDENTS on the way (both
  diagnosed, neither is code): (1) android.yml run 50131703078
  failed in the TESTS step — the guardian-angel sync.test.tsx
  after-teardown import race (the suite has always printed "Force
  exiting Jest" = a latent open handle; 4/4 pass locally incl.
  --detectOpenHandles; it did NOT recur on the calm-box re-run —
  known flake, fix when GA is next touched), and (2) run
  50136752682 was OOM-KILLED (kernel log 20:58:03, gradle daemon)
  while the box concurrently ran the api repo's CI on the SECOND
  runner service — two runners share blackhost (web + api dirs),
  2-core/3.8G cannot take two gradle farms + vitest; load peaked
  96, the runner SERVICE also died (systemctl failed) and needed a
  restart to pick up the queued run. LESSON: before any android
  dispatch, `ssh blackhost uptime` — if the api-side runner is
  mid-job (vitest/gradle visible), WAIT; a calm box completes the
  build in ~20 min without incident.

## Rootz app (live)


`apps/rootz` (`com.rootmyandroid.rootz`) — plain Gradle/Kotlin, Material 2
(dark, terminal-green identity; 4dp button corners per M2 spec, 8dp spacing
grid). CI: `.github/workflows/rootz.yml` (manual/mobile builds; `preview-apk`
prerelease updated on master). Reference docs:
`apps/rootz/docs/wireless-debugging-setup.md` (§1–8 pairing, §9 connect
phase — every claim below is measured and cited there).

- **Setup UI (owner order 2026-11-27):** STEP #1–#4 cards (Wireless
  debugging → ADB pairing → account/relay → wait for ready) are shown while
  setting up and hide automatically when `wireless adb: ready` and
  `relay: up`; the Device status card (with Disconnect) stays. They reappear
  if either state drops.
- **5-device pair cap:** the API hard-deletes the oldest device on the sixth
  pair (`docs/HANDOFF-2026-11-26-harness-pair-cap.md`). The app labels the
  eviction with `evicted_device_name`, falling back to
  `evicted_device_id` when the name is null (`RelayDaemon.kt`;
  `JSONObject.optString` turns a JSON null into the string `"null"`).
- **Harness heartbeat is automatic (owner order 2026-11-27):** the Rootz
  foreground relay service starts `HarnessHeartbeat.kt`, posting
  `POST /v1/harness/heartbeat` every 60 s (free; 240/h account; 16 KiB).
  The snapshot comes from Build/MemoryInfo/BatteryManager/PowerManager and
  the llama-server `/health` + `/props`; the Qwen3-4B Q4_K_M profile carries
  the measured 2.33 GiB model / 2.93 GiB resident. The manual
  `apps/rootzd/tools/harness-heartbeat.mjs` is a debugging tool only.
- **Setup display mode (owner order 2026-11-27):** completed STEP #1–#4
  cards hide their controls and show a success/waiting/failure line; STEP
  #3 replaces the account input with the formatted account number. The
  cards remain visible; the Device card owns Disconnect.

- **Wireless-ADB milestone COMPLETE (measured end-to-end on blueline,
  Pixel 3, Android 12, 2026-11-09):** mDNS discovery (`AdbWifiDiscovery`), SPAKE2 pairing
  (`PairingSession`), TLS connect + shell streams (`AdbConnection`), and
  same-device pairing via notification inline-reply (`PairingNotifier` +
  `PairingReplyReceiver`) all work. `id` / `ls` execute in-app over wireless
  ADB as uid 2000 (shell), ~90ms round-trip.
- **Connect-phase wire protocol (measured):** the `_adb-tls-connect` port
  speaks PLAINTEXT ADB framing until the client sends `A_STLS` (0x534C5453,
  version 0x01000000, no payload); only then does the socket upgrade to
  TLS 1.3 mutual auth. The client certificate must be presented
  UNCONDITIONALLY — adbd's CertificateRequest CA list carries per-key
  issuers (CN = SHA256(pubkey)) that never match a self-signed cert, so a
  default KeyManager sends nothing and the handshake dies with
  PEER_DID_NOT_RETURN_A_CERTIFICATE. After CNXN, adbd sends a stray A_STLS
  packet: ignore it, never echo it (echoing re-triggers the server-side
  handshake).
- **Enrollment trap (measured):** the framework's `AdbDebuggingManager`
  keeps its own grant store (`mKeyMap`, persisted to `adb_temp_keys.xml`)
  separate from adbd's `/data/misc/adb/adb_keys`; `setLastConnectionTime`
  SKIPS `writeKey` when the key is already in `mKeyMap`. Blueline wipes
  `adb_keys` on adbd restart but system_server's `mKeyMap` survives —
  re-pairing then silently does NOT re-enroll and TLS connects fail.
  Repair: Settings → Developer options → "Revoke USB debugging
  authorisations" (clears BOTH stores), re-allow the USB host, re-pair.
- **NSD resilience (measured pain):** failed resolves retry 4× at 1s
  intervals (code=3 / ALREADY_ACTIVE races are common); a watchdog restarts
  discovery (bounded 6×10s) while no endpoint is known — sessions started
  between mDNS announcements otherwise sit silent until the next state
  change. `settings put global adb_wifi_enabled 1` does NOT stick on this
  build (SystemUI consent gate reverts it) — toggle in the UI.
- **Output UX:** terminal-style append-only scrollback with auto-scroll,
  Clear button, explicit "(no output)" marker, busy state on Send, and a
  "wireless adb: ready/searching" status line driven by discovery. The log
  card has a FIXED 320dp height in a scrolling page — as a weighted sibling
  of the input cards it was squeezed to 26dp and output was invisible
  (measured via uiautomator bounds; uiautomator dump is the text-only way
  to inspect the UI — never screenshot into context, rule 6).
- **Relay DAEMON lane in the APK — SHIPPED + VERIFIED LIVE 2026-11-11
  on blueline (Pixel 3, Android 12) through the PRODUCTION relay**
  (owner ruling 2026-11-11: the APK IS the daemon on non-rooted phones;
  rootzd stays the root tier): RelayIdentity.kt (Ed25519 keypair at
  filesDir/relay/device.key; device_id = hex sha256(pubkey)),
  RelayDaemon.kt (pair-once marker filesDir/relay/paired → POST
  /v1/relay/challenge → wss tunnel → first-message Ed25519 auth; backoff
  1s→60s+jitter; 90 frames/s pacing under the relay's 100/s cap; 10-min
  idle reap; 403/4403 revoked park, 409 key-conflict operator-fatal park
  — relay.rs parity), E2eSession.kt daemon functions (daemon fixture
  replay tests in E2eVectorTest). Execution: each stdin LINE is a
  one-shot through the app's wireless-ADB loop (AdbConnection, uid 2000)
  — no persistent sh, no cwd/env across lines (a local Runtime sh would
  run at the app's lesser uid). Every line passes
  CommandGuard.decisionFor first; gated commands are REFUSED with an
  stderr frame + on-device receipt (interactive approval of remote
  commands is a later build). Owner ruling 2026-11-11: a line exactly
  `exit` (trimmed) emits exit{code:0} and closes the session
  server-side — the session is marked `closing` and the drain SENDS the
  exit frame BEFORE removing it (live probe caught the first cut
  removing first: the drain drops frames for removed sessions).
  Browser /terminal owner-verified: `id` → uid=2000(shell),
  `getprop ro.product.model` → Pixel 3, `exit` → code 0.
- **Live-test lessons (2026-11-11):** (1) cross-account client attach is
  refused by the relay with the SAME 404 as an unknown device
  (anti-enumeration — rootmyandroid-relay/src/index.js:74-76); browsers
  surface it as WS close 1006 — always drive /terminal with the account
  the device is ACTUALLY paired to (account numbers stay out of the
  repo, rule 3a). (2) The daemon is bound to the app process (no
  foreground service yet): with the screen off the backgrounded app's
  network access is suspended (observed: challenge POSTs fail in that
  state, recover on wake — Android doze/background restrictions); a
  foreground service is the TOP follow-up. (3) Always dispatch
  rootz.yml with an explicit `--ref master` — `gh workflow run` bare,
  fired seconds after a push, was observed resolving a STALE head
  (2026-11-11: run built f5070fa instead of the just-pushed 67cbecf).

## Rootz daemon (live)

`apps/rootzd` — Rust, single static binary (artifacts + Magisk module on
the `rootzd-preview` prerelease; CI `.github/workflows/rootzd.yml`: cargo
tests auto-run on every push, the full pipeline — incl. Android SDK setup
— on manual dispatch). Canonical protocol doc:
`apps/rootzd/docs/e2e-protocol.md` (v1); the web client is
`apps/web/src/lib/e2e.ts`, served at `/terminal` (`src/scripts/terminal.ts`).

- **Boot lane + model chat (v26.11.28, owner rulings 2026-11-27/28;
  VERIFIED LIVE on redfin 2026-11-28, including the reboot path —
  `docs/HANDOFF-2026-11-28-rootzd-boot-agent.md` §5):**
  `ROOTZD_ACCOUNT` is now the bootstrap/dev override only — with it unset,
  rootzd reads the account from the state-dir `paired` marker (enforced
  0600), so a paired device boots straight onto the relay with zero setup
  (`relay.rs` `paired_account`; proven: post-reboot module start with 0
  env vars → lane up → host probe `uid=0(root)`, `BOOT-LANE-OK`).
  Switching accounts = a FRESH identity (archive/clear the state dir,
  pair once with the env) — server-side revoke is PERMANENT (owner ruling
  2026-11-09), not an un-pair; executed live 2026-11-28 (old identity
  archived to `rootzd.pre-20261128`, new identity `4a53a0d1262d…` paired
  to the owner's account). The `__harness_model__` chat extension is
  implemented in Rust (`harness.rs`), 1:1 with the app's execModel (caps,
  ChatML, exit codes), plus root-only on-demand llama-server: NOT loaded
  at boot (verified: absent after reboot); the first model request starts
  it (bench-parity command, 180 s health poll, stderr progress lines),
  then it stays resident (no auto-stop in v1). Verified: model content
  + `exit{0}` through the relay with llama-server started by the request.
  The probe grew `--hard-timeout <secs>` for such long protocol commands
  (default 30 s unchanged).
- **Stale-module discovery (2026-11-28):** the module installed on redfin
  (binary dated 2026-11-08 23:24, `module.prop` claiming v26.11.9) PREDATES
  the relay lane (commit `0bdb69c`, 2026-11-09) — zero occurrences of
  `relay tunnel`/`ROOTZD_ACCOUNT` in the shipped binary. No root-tier relay
  lane has EVER run at boot; the 2026-11-10 verification ran a newer
  binary outside the module. The v26.11.28 module (versionCode 4) is the
  first correct boot install. Verify a deployed module by checking the
  binary itself (`su -c "grep -ac 'relay tunnel'
  /data/adb/modules/rootzd/rootzd"` — 0 on the stale binary, >0 on a
  relay-capable one) or the startup `device_id=` log line, never by
  `module.prop` alone.

- **Tiers** (from own uid, `src/main.rs`): root (uid 0, via `su`,
  persistable), shell (uid 2000, via `adb shell`, not persistable), app
  (embedded fallback). The tier label rides in `session_info`; the relay
  path is identical for all tiers.
- **Transports:** the relay tunnel is PRIMARY (since v26.11.9): outbound
  `wss://relay.rootmyandroid.com/tunnel?device=<device_id>`; pairing
  (`POST /v1/relay/devices`, account digits-only + device_pubkey) once per
  account (marker file in the state dir), then challenge
  (`POST /v1/relay/challenge`) + first-message Ed25519 auth per dial-out.
  Reconnect: exponential backoff 1s→60s+jitter, reset after `authed`;
  403/4403 (revoked) parks the lane, 409 (key bound elsewhere) is
  operator-fatal. The LAN listener (127.0.0.1:7357, `adb forward`) is
  fallback/dev only — it has NO AUTH. Pairing/challenge issuance live in
  `rootmyandroid-api`; the relay worker in `rootmyandroid-relay` (both
  siblings — rule 9).
- **E2E crypto:** Ed25519 identity (`device_id` = hex SHA-256(pubkey)) at
  `<state>/device.key` (0600; default state dir `/data/local/tmp/rootzd`),
  X25519 ephemeral per session, HKDF-SHA256, ChaCha20-Poly1305. The
  cross-implementation fixture (`apps/rootzd/tests/fixtures/e2e-vector.json`)
  is MIRRORED with `apps/web/src/lib/fixtures/e2e-vector.json` — regenerate
  both together with `apps/web/tools/gen-e2e-vector.mjs`, never edit one
  copy. Inner `d` payloads chunk at 32 KiB (`MAX_INNER_CHUNK`) so wrapped
  frames stay under the relay's 64 KiB cap.
- **VERIFIED LIVE 2026-11-10 on redfin (Pixel 5, Android 14):** full
  round-trip (pair → challenge → auth → E2E handshake → encrypted stdin →
  shell → stdout → exit → close) through the PRODUCTION relay in BOTH
  tiers (`uid=2000(shell) context=u:r:shell:s0` and
  `uid=0(root) context=u:r:magisk:s0`), and owner-confirmed in a real
  browser at `/terminal`. Driver: `apps/rootzd/tools/e2e-probe.mjs` — a
  scriptable client (Node ≥22) that self-validates against the fixture
  before networking; `--idle-before-cmd N` exercises mid-session DO
  eviction.
- **Relay DO hibernation incident (2026-11-10, RESOLVED):** the relay's
  Durable Object lost its in-memory daemon reference on eviction → idle
  devices refused clients (503 at the upgrade → browsers saw 1006). Fixed
  relay-side (restore-on-wake via socket attachments, relay@877b8c5) and
  re-validated with the probe (idle-connect + 75s mid-session eviction).
  Paper trail: `docs/HANDOFF-2026-11-10-relay-hibernation.md`,
  `docs/HANDOFF-REPLY-2026-11-10-relay-hibernation.md`,
  `docs/HANDOFF-2026-11-10-relay-hibernation-validation.md`.
- **Guard + audit + heartbeat (v26.11.29/30, owner orders 2026-11-28 —
  ALL VERIFIED LIVE 2026-11-28, evidence in
  `docs/HANDOFF-2026-11-28-rootzd-guard-heartbeat.md` §4):** rootzd
  sessions are now GUARDED —
  `guard.rs` is the 1:1 port of the app's CommandGuard.kt (same segments,
  same gated-verb table, same decide), hooked per complete stdin line in
  the session pump; fail-closed refusals carry the app's exact stderr
  text; the first control byte degrades the session to raw mode (audited).
  `$STATE_DIR/audit.log` (0600, 5 MiB rollover) records every decision.
  A heartbeat thread posts the free `/v1/harness/heartbeat` snapshot every
  60 s for rootzd's OWN device row (HarnessHeartbeat.kt parity; thermal is
  zone-mapped — documented divergence; readings over 120 °C are SKIPPED
  as implausible: the redfin `soc` zone is a dummy reporting a fixed
  274 °C, measured 2026-11-28). **WS tunnel keepalive (v26.11.30):**
  the session loop sends a protocol Ping every 25 s and re-dials after
  70 s of inbound silence — a half-open tunnel after a network flap
  otherwise looks "up" locally while the relay reports the device
  offline (measured on the guest-Wi-Fi flap); Cloudflare's runtime
  answers protocol pings with Pongs (verified live, 740 ms RTT).
  Public documentation lives at
  **`/command-guard`** (content page, zero-JS, FAQPage schema mirroring
  the visible FAQ). The abandoned 2026-11-10 rootzd identity was revoked
  from its test account (HTTP 204, permanent).
- **Build/toolchain facts learned the hard way (2026-11-28):** the
  blackhost runner's Rust predates std abstract sockets + peer_cred
  (use filesystem sockets + inode permissions); tungstenite 0.30's
  `Message::Ping` takes `Bytes` (`Vec::new().into()`); version
  convention: after 26.11.30 comes **26.12.1 — never 26.11.31**
  (app build.gradle comment is authoritative); `cmd notification`
  posts but has NO remove/cancel subcommand (same-tag posts replace).
- **Interactive device-holder approval (v26.12.1, owner order
  2026-11-28 — ALL VERIFIED LIVE same day on BOTH daemons, evidence in
  `docs/HANDOFF-2026-11-28-interactive-approval.md` §5):** gated
  relay-lane lines are HELD PENDING, not refused — the device holder
  decides on the phone and the remote operator NEVER can. rootzd:
  `approvals.rs` — `rootzd pending | approve <id> [always] |
  deny <id>` over a unix socket at `$STATE_DIR/approvals.sock` (mode
  0600 — the socket FILE is the root-only gate: connecting requires
  write on the inode; the runner's Rust toolchain predates std
  abstract sockets/peer_cred), `cmd notification post` holder notice
  (text-only, no actions in the shell cmd — verified; one fixed-tag
  self-updating card), approval re-feeds the held line through the
  session stdin channel so the guard stays the single choke point,
  180 s TTL, `$STATE_DIR/approvals` persists `always` grants. App:
  `ApprovalNotifier` (IMPORTANCE_HIGH notification, tap = the
  decision; receiver exported=false ON PURPOSE — an exported receiver
  would let any local app approve gated commands) onto the existing
  CommandGuard recordRunOnce/recordAlways stores; offer contract
  (CAUTION: once/always/deny; DANGEROUS: always/deny only) pinned by
  ApprovalOfferTest. DESTRUCTIVE is NEVER approvable on either daemon
  (new shared refusal text); DANGEROUS has no once-path. New inner
  frame `approval_required` (daemon→client only) in e2e-protocol.md
  §3.2; /command-guard page copy updated ("The device holder decides").
- **Open items:** no device-list endpoint yet (`/terminal` takes the
  device_id manually — API-team handoff still open,
  `apps/rootzd/docs/relay-api-todo-2026-11-10.md`); an operator-facing
  revoke endpoint is NOT in this build (`src/main.rs` header — the local
  audit log shipped in v26.11.29); the daemon silently drops undecodable
  inner frames — a one-line diagnostic log is PROPOSED, awaiting owner
  ruling (do not add unruled); a real PTY (forkpty) replaces the piped sh
  in a later release. The app's parked-403 copy ("unpair it in account
  settings to reuse this identity", `RelayDaemon.kt`) contradicts the
  permanent-revoke ruling — flag, not fixed.

## SECURE SYNC — THE CLIENT HALVES SHIPPED (owner order: "YES!
preferably in one session, when ready"; admin/api decks ruled off-limits)

Full AS-BUILT + the verification ladder:
`docs/HANDOFF-2026-12-22-REPLY-relay-secure-sync.md` (§ AS-BUILT).
(1) THE BROWSER HALF — `caa6463`, deployed + live-probed: the new
`src/lib/relay-client.ts` (browser Ed25519 identity via @stablelib —
ALREADY in the e2e bundle, zero new deps; per-account seed record
`rma.relay.client`; ensureClient decision table; buildClientAuth —
Ed25519 over the DECODED challenge, cross-verified against WebCrypto
crypto.subtle in the tests; dialKeyMode — the shared key-mode dialer:
enroll → single-use challenge → /connect?device= NO account param →
client_auth → the ON-DEVICE APPROVAL CEREMONY → client_authed → the E2E
session unchanged). terminal.ts + harness-relay.ts BOTH dial key-mode;
honest stage + error copy (denied+60s cooldown, 4408 timeout, revoked
browser, 402 plan_required r.102, offline, busy, caps, the 10-client
eviction line). api.js: enrollRelayClient + requestClientChallenge + pins.
Tests 375/375 (32 files; +20 relay-client fixture tests). LIVE-PROBED:
fresh-account enroll → honest 402 plan_required; 404 uniformity; the
deployed chunks carry the ceremony core. (2) THE ROOTZD HALF — `db505d2`
+ fix `95c90b1` → 122/122: `src/clients.rs` (approve_request
prefix-sniffed before the e2e parse; KNOWN clients silent+immediate —
`$STATE_DIR/clients` 0600 is the trust anchor; NEW clients PENDING with
the node's 60s deadline + the one-tag notification card; holder decides
over the same 0600 approvals socket: `rootzd clients list | approve |
deny | forget`; replies ride a dedicated plain-frame channel re-armed
per dial; audit at every transition). Version 26.12.22/12. First push
was compile-red (E0599 — the runner is the ONLY rustc; fixed
same-minute; VIOLATIONS.md line added). (3) THE ROOTZ APP HALF — the
same ceremony in Kotlin: ClientNotifier + ClientApprovalReceiver
(exported=false) + RelayDaemon (filesDir/relay/clients.json known-store,
60s TTL on the drain sweep, forgetSyncClients) + the MainActivity
"Forget Sync Clients" button; the rootz.yml compile gate was dispatched
(51169428776). GA + MAIN APPS: zero relay usage (grep-verified) — they
enroll + receive the ceremony when their client lanes ever land.
WAVE 2 (same session, `fbd44e9` — all gates green): the ON-PHONE TAP
UI + the EVERY-CONNECT policy. MAIN APP: RootzdLaneModule +4 ops
(clients list/decide/forget/set-prompt-mode — module-binary path + the
0600 approvals socket, hex-gated ids) + SyncClientsScreen (pending asks:
Approve behind a consequence-naming ConfirmSheet, Deny direct; the
approved list; the policy toggle; Forget-all destructive ConfirmSheet;
5s refresh while asks decay; async buttons disable+dim) + the relay-lane
hub tile + i18n en/es/ar + the jest-pinned parseRootzdClients. ROOTZD:
`rootzd clients mode [new|every]` persisted+audited; armed → even known
clients re-ask (no silent fast path); strict re-approval never duplicates
the known row; list head carries the policy; test phases 7-8. ROOTZ APP:
prompt-every-connect prefs read at ceremony time + the ON/OFF button.
THE GUARANTEE: the node fail-closes every bridge without an on-device
approve_result; every new client = a physical-device decision; policy
armed = every connect re-asks; known-store device-local; Forget-all +
the kill switch revoke instantly. GA has NO relay lane (grep-verified —
outbound push only; nothing can request from a GA device). Gates: cargo
122/122, Rootz MVP 1m34s, Web CI green, jest 141/141, tsc 0, eslint 0,
gate-10 96/0.

REMAINING: the rootz.yml compile → the rootzd 26.12.22 module release
(manual dispatch) + the app release train → the redfin roll (the phone
runs the OLD 26.12.9 daemon — key-mode fails 4408 until rolled) → the
real-hardware ceremony proof (the owner's plan'd account, chat-only) →
then the owner's one-word CLIENT_KEY_ENFORCEMENT flip kills the legacy
account-number connect everywhere.

## RULING 2026-12-22 — DEVICE OPS BELONG TO THE WEBAPP + RESIDENT GURUS
(owner, verbatim: "NO! NO! NO! that is NOW the job of the Webapp using
the Resident Gurus — that was ALWAYS THE POINT"; "Admin team is
currently TRAINING THE GURUS on the process — so that is how i want to
proceed")

The agent's manual adb/fastboot device operations (re-roots, boot
flashes, daemon/module rolls) are SUPERSEDED as a working lane: the
product path — the Webapp + the Resident Gurus — owns device ops, and
the admin team is TRAINING the Gurus on the process right now. The
agent: (a) wrote the canonical process runbook for that training
(docs/HANDOFF-2026-12-22-GURU-DEVICE-OPS-TRAINING.md — the re-root +
module-roll + re-pair + ceremony-proof procedures, every checksum +
staged-asset inventory + the webapp-surface map incl. the measured
NO-fastboot-over-WebUSB boundary), (b) builds webapp surfaces when
ruled, (c) does NOT touch the device again without a fresh same-task
order. redfin stays as it is (deliberately unrooted since 2026-12-20,
all assets staged) until the Guru lane runs the process. The module
release stands SHIPPED (26.12.22 on rootzd-preview, sha-verified +
staged on the phone); the flip remains the owner's one word after the
Guru-driven proof.

## PRODUCT RULING 2026-12-22 — GA IS REQUEST-DRIVEN (owner, verbatim:
"THAT WAS ALWAYS THE POINT! WE WANT TO BE ABLE TO REQUEST ANY AND ALL
DATA FROM THE PHONE, THAT IS THE CHIEF PURPOSE OF THE APP AND HOW IT
WORKS AS A 'GUARDIAN ANGEL' FOR PARENTS & GUARDIANS")

Guardian Angel's chief purpose = guardians REQUEST any and all data
from the phone. The push-only GA build (grep-verified: zero inbound
channels, outbound /v1/guardian/sync + /v1/device/audit only) was a
stepping stone; the destination is the REQUEST-driven model: the GA
app becomes a relay DEVICE (the Rootz RelayDaemon pattern + the client
ceremony), the guardian's web surface is the CLIENT (relay-client.ts
already shipped), the ops are a purpose-built READ-ONLY set (ga_apps,
ga_messages, … — data requests, NEVER a shell), tier-gated (GA Lite =
apps+messages ruled 2026-11-05; the Pro menu + the child-phone approval
surface + the GA plan gate on client enroll are OPEN OWNER RULINGS —
docs/HANDOFF-2026-12-22-GA-RELAY-RULING.md). The api lane's enroll
route is Rootz-gated today (r.102) — GA clients need their handoff.

## CROSS-LANE DELIVERY INGESTED 2026-12-22 (late) — SECURE SYNC server
halves LIVE (admin/api + relay lanes); OUR HALF IS THE QUEUED BUILD

The admin lane's design-of-record + AS-BUILT:
`rootmyandroid-admin/docs/HANDOFF-2026-12-22-relay-secure-sync.md`.
Shipped by them, deployed + probed: api worker `7bb8a89` (588/588 — the
relay_clients registry mirroring the device registry: enrollment cap 10 +
oldest-eviction + kill switch, the owner's transparency list (client
type, IP, last-sync stamped at every challenge issuance), four routes:
enroll / list / client-challenge / revoke; the account number's LAST
life as a sync credential is ENROLLMENT) and relay node `f8ff769`
(38/38 — key-mode /connect: client_auth handshake Ed25519 over
single-use challenges, verify-before-consume; the ON-DEVICE APPROVAL
CEREMONY: handshake ok → bridge held PENDING → approve_request to the
daemon (name + type + fingerprint) → the phone prompts → approved =
bridged / denied = 4403 + 60 s cooldown / unattended = 4408 fail-closed
at 60 s; approvals live ON THE DEVICE, never server state; the
CLIENT_KEY_ENFORCEMENT flip kills the legacy account-number connect —
unset today, zero disruption). Enrollment is Rootz-plan-gated (r.102,
rootzActive) — the terminal's honest 402 copy covers it.

**Our reply + build scoping: `docs/HANDOFF-2026-12-22-REPLY-relay-secure-
sync.md`** — the full wire contract extracted with citations (pubkey =
base64 of the raw 32-byte Ed25519 key; client_id = SHA-256 hex of the
raw bytes; the signature is over the DECODED challenge bytes — stablelib
compat), the legacy-surface inventory (terminal.ts + harness-relay.ts
BOTH dial account-param connect), and the four-surface plan: (1) the
BROWSER half proposes to go first — @stablelib/ed25519 is ALREADY in
the web bundle (e2e.ts:9), zero new deps, one browser keypair shared by
/terminal + /harness, enrollment silent from the account store (the
account-entry ruling untouched), PENDING/timeout/402/409/eviction UI
states; (2) rootzd: approve_request handling mirroring approvals.rs,
daemon-local approved-clients memory, `clients list|approve|deny|
forget` ops, the 60 s deadline; (3) main app: the ceremony as a
ConfirmSheet (Alert.alert stays banned), Keystore client keypair,
enrollment + forget-clients; (4) Rootz app: same ceremony, own chrome,
and the daemon-side handling on non-rooted phones. Known clients
reconnect SILENTLY. Cutover = the owner's one env flip AFTER all client
lanes ship + verify. OPEN for the owner: build staging, browser
client_name default, transparency-list surfacing on /account, and
whether the one-tap Sage embeddings verification (their deck's item) has
any web-lane part.

## SESSION STATE 2026-12-26 (post-compaction) — the no-plan ship
## + the flake FIX + 2x cards + the guided-install web half + HAZEL
## OUT of the pill/header + THE v26.12.25 RELEASE + THE GURUS-CHOICE
## WEB HALF + THE TWO SOCIAL CENTERS + THE PRICING FAQ COMPONENT
## (read SESSION-END-3 first)

**Master HEAD: e8d0c52 — everything below is CI-green + deployed +
live-verified.** (The release cut acf2b95 → the gurus-choice
150fd04 — rerun-green after the api-lane collision, VIOLATIONS (n) —
→ the social-centers ship 13be651 + the pricing FAQ fe4857e → the
component + OPTION A f3e0e3f → the docs passes, CI-silent.) The
full-coverage law now reads: the suite is 447/447 (35 files — CI run
51977082446); astro check is verified by its SUMMARY LINE
('- 0 errors') — NEVER by grepping colored per-line output
(VIOLATIONS (j): the ANSI-blind grep false-passed twice and shipped
five real ts(2352) errors).

### The ships, in order

1. **NO PLAN PRE-SELECTED + the attention modal** (34abe17 + cd2d216
   + cast fix 3169493): every plan radio ships unchecked on all
   three pay surfaces; the no-pick continuation (PayPal button,
   crypto button, chips) fires the #rma-modal with the pick-first
   guidance ('Pick a plan first — tap one of the plan cards above
   (the ✓ marks your choice), then…' — PayPal/card + coin variants,
   errNoPlan ×6 + upgraded errCryptoPickPlan ×6). checkout.ts show()
   gained warn-modal parity; account.ts crypto branch calls
   showModal explicitly. Tests pick plans through the real UX
   (label-tap helpers). The standing law is in the payments section.
2. **THE TAB-1 FLAKE IS FIXED** (cd2d216): support.test.ts moved to
   per-test fresh Windows (the 2026-12-21 law it predated) — the
   shared-Window timer debt was the root cause (armed pollers
   survived the body-wipe reset). Proof: 431/431 twice
   consecutively after two consecutive 430/431 reds. mount() does
   the close→new Window→stubGlobals swap with url + seed params;
   the window-seeded matchMedia/rmaEvent chips moved onto win.
   The pill KEEPS its pre-wave text-only form (see Hazel below).
3. **2x the accepted-cards row** (d0d4241, owner order): the six
   glyphs 1.15→2.3rem; the six brand chips 0.7→1.4rem with
   container metrics ×2 (px 0.4→0.8, py 0.1→0.2, radius
   0.35→0.7). Fixture in lockstep.
4. **THE GUIDED-INSTALL WEB HALF** (d8f0c83, riding the live api
   rider 487bad5): analytics.ts download classification moved
   BEFORE the origin guard — OUR APKS ARE CROSS-ORIGIN (GitHub), so
   APK taps previously fired 'outbound github.com' and NEVER
   counted as downloads at all (a real bug the admin handoff's
   'what exists' missed). data-rma-src rides the detail as
   '?src=<lane>': hazel_chat / deadend_panel / deadend_guardian;
   /downloads anchors stay untagged (their apk_download_click_*
   data-rma-event chain IS the downloads_page baseline —
   same-source law). support.ts: the APK chip tap seeds the
   conversation (openPanel + the install question auto-sent on the
   composer lane, agentLane off the wire) + the beacon
   hazel_install_guide (chat|panel) + the 'Help me install' chip
   revealed after the tap; window.rmaOpenHazelInstall is the
   panel's entry. scan.astro: the 'Help me install the app'
   recovery chip (hidden until the APK tap) + src tags on both
   CTAs. The fence holds: install help = CS scope, Hazel never
   roots. Reply to the admin lane:
   docs/HANDOFF-REPLY-2026-12-26-guided-install-web-half.md.
5. **HAZEL OUT OF THE PILL/HEADER** (d8f0c83, owner order verbatim:
   'WHY IS HAZEL IN MY PROFILE VIEW?? I ASKED YOU TO PUT HER IN
   THE CHAT BUBBLE, WHICH WE NO LONGER NEED'): the header-right
   Hazel avatar (the 12-25 wave's unasked placement) is REMOVED
   ENTIRELY + its support.ts upgrade; the pill reverts to the
   pre-wave text-only 'Questions? Chat with us'; the
   .support-pill-avatar class is gone. STANDING LAW: Hazel the
   PERSONA lives ONLY inside the threads (the free auto-responder
   + her picker card, admin ruling 2026-12-23; GURU_AVATARS.hazel
   stays load-bearing for her in-thread avatar) — she is NEVER a
   pill/header/launcher placement again; the drawer toggle stays
   chat-bubble-for-anonymous / SAGE-for-signed-in (the 12-21 pick).
   The two orders share commit d8f0c83 — the removal arrived
   mid-build and the amend absorbed the staged files; the message
   records both honestly (VIOLATIONS (k): amend commits STAGED
   changes — check the stage before amending).

### The admin/api lane state (read-only receipts)

- The guided-install API half is LIVE (api 487bad5, run 51863739244:
  the sideload walk rides Hazel's system prompt; the OEM guard in —
  never invent menu paths, the warning dialog's own Settings
  shortcut is the universal route; the fence held on a live turn).
- The APP lane owes its ONE line: app_first_open on the 'first'
  classifyStartup class (the install-tracking handoff) — not ours.
- The desktop auto-install rider stays HELD (an offer, not spec'd).

### THE v26.12.25 RELEASE — CUT + LIVE (the admin directive 34997e2
### executed; owner order verbatim: 'let's cut a new version
### v26.12.25 with the FIXES so many users are waiting for')

**Tag `v26.12.25` @ `acf2b95` — published 2026-12-26T02:14Z, BOTH APK
assets (appstore 14,461,622 B + fdroid 14,461,650 B), LIVE on
`releases/latest` — the trigger for the api STATE-2 flip + the owner's
Vito reply + the admin fire-watch.** Master chain:
`c26b415` (the release commit) → `a339259` (the CI task fix) →
`acf2b95` (the test hardening).

1. **THE PIPE-DEADLOCK FIX** (ProcessRunner.kt, new file): runCommand
   drains stdout AND stderr on daemon reader threads WHILE waitFor
   runs — the old read-after-wait shape let a >64 KB getprop dump
   block the pipe, so the process could never exit and the scan burned
   the whole timeout ('timeout after 5000ms' — the ONE mechanism behind
   Vito's 12T Pro, the Android 16/17 telemetry rows, redfin's clean
   byte-identical no-repro, and the original December F-Droid
   all-unknown saga). CmdOutcome's wire classification (timeout /
   exception / empty → getpropError) is byte-identical; the jest pins
   pass untouched. ScanModule delegates; the design doc lives in the
   admin repo (HANDOFF-2026-12-25-app-scan-pipe-deadlock.md).
2. **THE REGRESSION PIN RUNS IN CI**: ProcessRunnerTest (the FIRST JVM
   unit-test source set — junit:junit:4.13.2 exact-pinned) pushes a
   synthetic 200 KB emitter ('yes | head -c 200000') through the real
   runCommand — deadlocks pre-fix, clean post-fix — plus the three
   classified-failure pins. android.yml runs `testFdroidDebugUnitTest`
   BEFORE the assembles. **TASK-NAME LAW (VIOLATIONS (l)): this
   project's AGP registers DEBUG unit-test tasks ONLY —
   `testFdroidReleaseUnitTest` does NOT exist; verify gradle task
   names on the runner (`ssh apecsdev-namecheap`, JAVA_HOME from
   `/opt/actions-runner/_work/_tool/…`, ANDROID_HOME=/opt/android-sdk,
   `./gradlew :app:tasks --all`) before writing them into a workflow.**
3. **app_first_open** (App.tsx): the 'first' startup class records the
   beacon — installs are countable the moment users run this build
   (the fire-watch chain download(src) → hazel_install_guide →
   app_first_open).
4. Carries the Rootz LITE display-catalog row (77cfdf9) + everything
   in master; versionCode 20261225 (YYYYMMDD); en-US/es-ES changelogs.
5. **THE WEB-FLAKE FIX ON THE WAY** (`acf2b95`): the new
   guided-install tests shipped with vi.waitFor's DEFAULT 1s timeout
   and flaked red on the webhost VM twice (the box full-suite repro
   discipline: file-run passes, full-suite fails → fix → box full-suite
   436/436 proof → CI green). All four waits carry the file's
   `{ timeout: 20000 }` convention now; the re-seed test settles on
   the SAVE-CODE CARD (rendered at the end of the create branch)
   before the stuck-again tap — composer-clear was a WEAK marker (it
   clears BEFORE the poll, so the tap could still land mid-send and
   the sending guard correctly drops it). **LAW (repeat, VIOLATIONS
   (m)): every new wire-wait in a suite-tested script takes the
   explicit timeout from day one — the 1s default is a CI-red you
   ship baked-in.**
6. **redfin smoke: PASSED — run by the admin lane 02:30–02:40Z**
   on the attached phone (26.12.23 → 26.12.25 in place, real values
   everywhere, zero unknown rows, no timeout; receipts in their
   HANDOFF-2026-12-26-api-state2-and-riders.md — the record was
   first cut as PENDING while the phone sat unplugged; corrected
   same day when their run landed).
7. **F-Droid: THE BOT IS THE DELIVERY (owner re-confirmed 2026-12-26;
   the maintainer's own ruling). NOTHING from us but the tag — which is cut.**
   Live state at the cut: upstream recipe carries entries through
   26.12.24 (CurrentVersion 26.12.24, bot commit d4c0682399); 26.12.25
   awaits the bot's ~daily pass; the live index still serves 26.12.19
   (last deploy 2026-12-23T17:56Z — cadence 43-95h, median ~57h, so a
   deploy is due; it will publish at most 26.12.24). The 26.12.3
   precedent: ~3.4 days append→index. The victims get the fix TODAY
   only via the GitHub release (releases/latest = v26.12.25) — the
   Vito reply + Hazel's STATE-2 script route them there, NOT to
   'wait for F-Droid'. Watch: the bot append on upstream master → the
   buildserver compare → the index tripwire
   (com.rootmyandroid_20261225.apk 404→200;
   `node apps/android/tools/check-fdroid-public.mjs`).

### THE GURUS-CHOICE WEB HALF — SHIPPED + LIVE (`150fd04`; the
### admin relay's flagged money item: 9 Hazel INTENT:gurus hand-off
### turns, ZERO switches — the client wire type only knew kind
### 'nav' | 'reply', so the api's Talk-to-Sage/Elder buttons never
### rendered)

- **The fix**: the choices type carries `'guru'` + `guru?: 'sage' |
  'elder'`; renderChoices handles it — one-shot like 'reply', the
  beacon **support_guru_choice** (detail sage|elder — the switch is
  now COUNTABLE in the fire-watch), then setTab('agent') +
  selectAgent (the b52efa0 sticky-pick law) + focus. Anonymous
  visitors land the same tab's honest sign-in card (GURU turns are
  billed — no bypass); the pick survives their sign-in. Two tests:
  the signed-in pick + the anonymous sign-in-card landing.
- **Live-verified in the deployed bundle** (support.CGkRsF5o.js):
  the guru-guard, the beacon, hn('agent')=setTab, yn(e.guru)=
  selectAgent — the 9-asks-zero-switches leak is CLOSED at the
  surface; the fire-watch reads support_guru_choice + the existing
  guru-turn events.
- **CI INCIDENT + recovery (VIOLATIONS (n))**: the first run
  (51891074644) went RED on the guided-install tests — the
  DOCUMENTED box-load flake class (the 12-25 record: "a create POST
  resolves but is never observed in-window"; the box was at load 22
  — the API LANE'S CI WAS MID-RUN ON THE SAME VM — the recorded
  two-runner collision, and I pushed without holding for their
  window: a repeat of the gated discipline). The guided describe
  now carries the same `{ retry: 2 }` interim as the Guru-tab
  describe (the file's own documented pattern). After their run
  completed and the box calmed (load 1.12), `gh run rerun --failed`
  went FULLY GREEN incl. the deploy — no revert (the failing tests
  pre-date the feature, shipped CI-green the same morning, and both
  new guru tests passed in the red run itself).
- **redfin smoke record CORRECTED**: the smoke PASSED — run by the
  admin lane 02:30–02:40Z on the attached phone (26.12.23 →
  26.12.25 in place, real values everywhere, zero unknown rows, no
  timeout; receipts in their HANDOFF-2026-12-26-api-state2-and-
  riders.md). The phone is attached (8CHX1PEQ1) — no device work
  owed from this lane.
- **The api-lane handoff state** (admin doc, their 4600f41): the
  STATE-2 flip + the re-greeting rider + the GlitchTip embeddings
  signal + the first-purchase co-verify are ALL api-lane items; the
  gurus-choice ask was correctly kept OFF their handoff (their half
  shipped in choices.js) — the web half closed it here.

### THE TWO SOCIAL MEDIA CENTERS + THE PRICING FAQ — SHIPPED +
### LIVE (`13be651` + `fe4857e`, both CI-green + deployed +
### live-verified; the /scan Telegram share button REMOVED in the same
### push)

- **THE SOCIAL ORDER (owner, 2026-12-26): Discord
  (discord.gg/deMmHtTJ8t) + X (x.com/RootMyAndroid_) are the TWO
  social media centers. TELEGRAM IS BANNED** (owner note: no Telegram
  for anything at this time — the /scan share row's Telegram button
  was removed; X/Reddit/WhatsApp remain; the ban is recorded in the
  scan.astro comment + here). Shipped: the footer-bottom Discord link
  beside X (every page ×6 locales — the simple-icons glyph inlined via
  the live-CDN fetch pattern, brand-name label 'Discord'
  untranslated), the Organization sameAs gains the invite, llms.txt
  carries a Community section (both centers, agent-facing). Live:
  discord.gg ×2 on every page (footer + sameAs), the share row clean.
  Base.astro was staged HUNK-SELECTIVELY — the other lane's in-flight
  favicon work stays uncommitted in the tree (untouched).
- **RELEASE-TRAIN RIDERS (queued, not shippable without a version
  bump): the app's About panel + the fastlane listings should carry
  the two centers** (es-ES fastlane has no char budget without
  trimming — the release-train moment decides).
- **THE PRICING FAQ (admin handoff
  docs/HANDOFF-2026-12-26-web-pricing-faq.md, delivered in THEIR repo
  at 69a55a8; our reply:
  docs/HANDOFF-REPLY-2026-12-26-pricing-faq.md): the seven-question
  money-moment FAQ on /pricing, ×6 locales, <details> under the plan
  cards + footnote, the FAQPage JSON-LD from the SAME dict array that
  renders (no drift).** Every answer ruled-sourced (r.46 free scans,
  r.105/77/78 retention, r.120 dynamic minimums, the GURU no-packs +
  peg, the LIVE 12-23 refund policy, r.43 no-discounts). 9 test pins
  (src/i18n/pricing-faq.test.ts). **The admin lane's item-6 flag
  ("no refund ruling exists") was STALE** — the 14-day PayPal-only
  ruling shipped 12-23 + the guarantee badge was already on /pricing
  (12-24); the correction is in the reply doc.
- **BOTH OWNER-OPEN ITEMS RULED + SHIPPED (`f3e0e3f`, CI-green +
  live-verified on all four surfaces): (a) THE RETENTION CLOCK =
  OPTION A** (owner, verbatim: "let's proceed with option A") — the
  clock runs from the backup's CREATION, always, plan active or not;
  post-lapse nothing changes, backups age out on their normal
  schedule; the lapse answer states it verbatim ×6 locales
  ("counted from the backup's creation, plan active or not") and the
  test pin is the positive (A) pin (creation + plan-state verbatim;
  NEVER a restart-at-expiry clock). **(b) THE COMPONENT** (owner:
  "YES! … please make sure its a COMPONENT") — the block lives in
  src/components/PricingFaq.astro (self-contained: resolves
  d.pricing itself, carries the FAQPage JSON-LD from the same array
  that renders) and renders on /pricing (under the cards + footnote),
  /rootz + /guardian-angel (right after the UpgradeRails money
  moment), /guru (after the DepositPanel). Both admin-lane flags
  (item 2 + the reuse ask) are now CLOSED — the reply doc is
  updated.

### The queue (standing)

The AGENTS PART 4 queue minus the shipped: kernels og-card (media
lane), Guardian Phase 2 (api read-rail), api-lane P1 relay
strike-ban (awaiting owner GO), scan→widget handshake, GSC, DE
localization, e2e timeout raise, 2027-01-07 analytics re-read (now
includes the funnel beacons + the src-tagged downloads + the
install-guide chain + the support_guru_choice switches — the
gurus-choice leak's before/after), F-Droid index watch (the
26.12.25 bot append → the index tripwire), the support.test.ts
window-hardening interim is SUPERSEDED by the refactor (the retry
describe lines remain as harmless headroom — the fresh-Window
refactor is the queued real fix for the create-never-observed
class).

## SESSION STATE 2026-12-25, PART 4 — THE FLAKE WAR + THE NO-PRESELECTED-PLAN
## BUILD (read SESSION-END-2 FIRST next session — the tree carries an
## UNCOMMITTED ship; master is NOT in sync with the working tree)

**Master HEAD: b7e78f7** (all pushes through it CI-green + deployed).
**The working tree carries an UNCOMMITTED, mostly-gated ship** — do
NOT blow it away; its file-level gates are all green.

### Shipped + live earlier this segment (CI-green, deployed, verified)

1. **The universal test-mode arm+badge** (f2d8d56): the
   /resident-gurus report — arming+badge lived only in analytics.ts, so
   zero-JS pages showed NO badge AND never armed the tab (the worse
   bug). The Base.astro head inline now ships on EVERY page (the THIRD
   rule-4 sanctioned exception; head+is:inline executes before the
   beacon modules; idempotent via the same 'rma.test' key + the
   #rma-test-badge id guard; MIRRORED-BUILDER law: keep the badge
   text/id/× identical in Base.astro + analytics.ts). Verified
   938/938 built pages; /backup-audit converted to a _redirects 301
   (be6a1d0, page deleted — query preserved); VIOLATIONS (g): any
   site-wide feature ships with a dist-wide presence sweep.
2. **The mobile dead-end funnel** (cc0d019): the router panel —
   primary direct-APK CTA, the Guardian-intent secondary (revealed
   ONLY on site-internal /guardian* referrers; five-case matrix
   test-pinned), the copy-link tertiary + toast, the context-aware
   chip (mobile = direct APK anchor, beacon detail 'app_scan'), named
   recovery beacons: mobile_app_scan_offer_click,
   mobile_guardian_app_offer_click, mobile_scan_copy_link (baseline
   scan_unsupported/mobile_notice_view unchanged). Reply:
   docs/HANDOFF-REPLY-2026-12-25-mobile-deadend-funnel.md. The
   deferred-deep-link app rider is the APP lane's call — not started.
3. **The three-order wave** (45f30b0): PayPal/CC PRIMARY + the
   cardNote signal (×6; TRUTH GATE: the guest-checkout promise rides
   the merchant setting — CONFIRMED ON by the owner 2026-12-25;
   the promise leaves the line if it ever turns off) + ROOTZ-FIRST
   platform-wide (plans arrays ×6 rootz first — the /account
   default-checked plan became Rootz LITE at the time; devices
   section; Home Rootz-section-first + heroMeetRootz ×6; llms.txt
   price sequences; app planCatalog rootz first) + timeH2 "Add Time
   To Your Plan" ×6. App: 146/146. Records: b7e78f7 stamped the
   payments reversal + the ROOTZ-FIRST standing law.
4. **Rootz LITE app row** (77cfdf9, owner YES on the flagged gap):
   the app display catalog is the full four plans (rootz-lite first);
   i18n ×3 locales; jest pins updated.

### The flake war (the support.test.ts create/turn family)

The 1fcd5d2 push (gradient distinctness + card icons + Hazel
pill/header) went CI-red ×2 on "the composer lane carries NO
agent_lane" (create POST never observed in-window). Reverted first
per 13e (c659f25, green). Investigation receipts: the failure class
PRE-EXISTS — support.test.ts failed on the runner box at the GREEN
reverted head too (a DIFFERENT test, same signature); the box hit
load avg 20 (crash-loop day); the file predates the per-test-fresh-
Window law. Local evidence after re-landing (459b909 + window
hardening 62b5b71): the TAB-1 create/turn test fails in FULL-SUITE
runs at high rate — with the pill img (3/3), with a text-only pill
(2/4), with NO pill change (1/3) — and passes ALONE + in file runs.
The pill img was exonerated (happy-dom never fetches img src —
probed twice, 0 fetch calls). CURRENT interim in the tree: windows
×4 (5s→20s, 15s→30s, retry-3 test 120s) + retry: 2 on the Guru-tab
describe — and the TAB-1 test STILL failed a full-suite run
(430/431, 3 attempts). THE REAL FIX (queue, next session): the
support.test.ts per-test-fresh-Window refactor (the 2026-12-21
architecture law) + THEN investigate vitest worker/pool interactions
(the config: environment 'node' + per-file pragmas; isolation
defaults ON — full-suite-only failure contradicts isolation, UNLESS
worker-internal reuse leaks; OPEN). The pill avatar returns with the
refactor.

### VIOLATIONS this segment

(h) THE 1200s TOOL CALL — the owner's law is 180s MAX + polling
(rule 6-bis); I ran a 6×-suite loop at timeout 1200. NEVER again:
long work = nohup background + sleep/tail polls ≤180s (the pattern
now in use). (i) The 1fcd5d2 CI-red ×2 → reverted first per 13e ✓,
but the root cause took three theories (img fetch, window size,
box load) before the honest one (a pre-existing cross-test
instability my timing shifts expose); the discipline lesson: the
FIRST local "1 failed | 428 passed" after building the wave was the
signal to stop, not "a flake, rerun".

### THE NO-PRESELECTED-PLAN SHIP — SHIPPED + LIVE (34abe17 + cd2d216
### + 3169493, CI green; the flake FIXED in the same wave)

**Owner order: NO PRE-SELECTED PLAN + THE FULL-SCREEN MODAL**
(verbatim: "I'M ALSO VERY UNCOMFORTABLE HAVING ANY PLAN
PRE-SELECTED — IF THE USER TRIES TO CONTINUE WITHOUT SELECTING A
PLAN, THEY MUST RECEIVE OUR FULL SCREEN MODAL WITH CLEAR GUIDANCE"):
- Both surfaces' plan radios: NO checked default (Account.astro +
  UpgradeRails.astro — the aec0e7f-era defaults GONE).
- New dict key errNoPlan ×6 + errCryptoPickPlan copy upgraded ×6
  ("Pick a plan first — tap one of the plan cards above (the ✓ marks
  your choice), then …").
- checkout.ts: the no-plan branch fires the new copy + showModal —
  and its show() gained the modal parity on warn (plan-rails.ts's
  show() already had it).
- account.ts: the crypto no-plan branch fires show + showModal.
- data-msg-err-no-plan wired on both surfaces' checkoutMsgs.
- Tests: account.test.ts 21/21 (pickRootzPro helper + the modal
  assert + every flow picks first), plan-rails.test.ts 13/13
  (pickLite + TWO new no-plan modal tests), checkout.test.ts 9/9
  (no-default + the modal test + picks) — ALL file-level GREEN.
- ALSO in the tree: the pill is TEXT-ONLY ("Questions? Chat with
  Hazel"; the img pulled pending the harness refactor) + global.css
  avatar class dropped + support.test.ts retry interim.
- SHIPPED: commit 34abe17 (the no-plan wave) + cd2d216 (the
  support.test.ts per-test-fresh-Window refactor — the TAB-1 flake
  ROOT-CAUSED AND FIXED: the file predates the 2026-12-21 law; one
  shared happy-dom Window served all 35 tests and the body-wipe reset
  never cancelled armed pollers — close() at every test boundary
  kills them; proof: 431/431 TWICE consecutively after two
  consecutive 430/431 reds) + 3169493 (the five test-helper casts —
  happy-dom querySelector needs the codebase's `as unknown as`
  double-cast idiom). CI GREEN, deployed, live-verified: ZERO
  checked plan radios on /account, /rootz, /guardian-angel; the
  #rma-modal builder chunk wired into both surfaces' bundles; both
  guidance variants verbatim in the deployed bytes ('then pay with
  PayPal or a card' / 'then choose a coin below'). The pill KEEPS
  its Hazel avatar (the img was exonerated; the recorded plan — img
  returns after the refactor — executed). VIOLATIONS (j): astro
  check is verified by the SUMMARY LINE grep, never by counting
  per-line errors (ANSI color codes made 'error ts' never match —
  two false '0 errors' readings shipped five real ts(2352) errors
  and cost one CI red).
- The Hazel pill label + the header avatar + the gradient
  distinctness + the card icons ride the SAME uncommitted tree
  (they were re-landed as 459b909 — WAIT: 459b909 + 62b5b71 ARE
  COMMITTED on master; only the LATER edits (pill text-only,
  global.css, the no-plan wave, the retry interim) are uncommitted.
  Verify with git status + git log --oneline -5 before anything.)

### Owner orders queued (NOT started — 9.3)

- **The guided-install handoff** (admin 36048d6): the web half = the
  APK tap SEEDS the conversation (Hazel proactively posts the short
  install guide while the download runs) + a "Help me install" chip
  on the mobile lane. Guardrails: NO fabricated per-OEM menu paths
  (device-verified KB rows only, later); Hazel's fence untouched
  (install help = free CS scope; rooting = the Gurus'). Fire-watch
  chain: offer click → download (source-tagged) → hazel_install_
  guide started → app_first_open. Read
  rootmyandroid-admin/docs/HANDOFF-2026-12-25-mobile-deadend-funnel.md
  companion pieces (the admin's own 36048d6 carries the api half).
- The desktop auto-install rider (Hazel pushing the app onto a
  cable-connected phone post-scan): an OFFER on the table — handoff
  only on the owner's word.

## SESSION STATE 2026-12-25, PART 3 — OWNER TEST MODE COMPLETED FULL-STACK
## (the server half ingested, the universal-arm fix, the 938/938 sweep,
## the /backup-audit 301)

Three same-day follow-ups on the Owner Test Mode story:

- **THE API LANE'S SERVER HALF IS LIVE** (their e13c93c, 631 tests,
  live-verified against production D1): an armed request's server
  funnel events land TAGGED `source='owner_test'` — tagged, not
  dropped; the admin funnel queries already filter `source='server'`
  (ZERO dashboard changes; the planned read-side rider is DEAD); the
  tag fires only on the exact value '1' — webhooks (NOWPayments/
  PayPal, no request object) can never be tagged. Our armed header is
  exactly `x-rma-test: '1'` (api.js rmaTestHeaders) — contract match
  verified. Books: their repo 1f93f19, admin c49ab23.
- **THE UNIVERSAL ARM + BADGE FIX (f2d8d56)** — owner report:
  `/resident-gurus/?rma_test=1` showed NO badge. Root cause: the
  Gurus page ships zero JS (content page, JSON-LD only) and BOTH the
  arming and the badge lived in analytics.ts, which only beacon pages
  load. TWO defects: no badge on any zero-JS page + (worse) entering
  via such a page NEVER ARMED the tab → onward browsing contaminated.
  Fix: the Base.astro head inline on every page (the third rule-4
  sanctioned exception) — see the Analytics block above for the
  mechanics. Live-verified: resident-gurus, a guide, a device page,
  /account all carry the builder; 423/423, astro check 0, build 940.
- **THE NO-MISSING-PAGES CONFIRMATION + the /backup-audit 301**: the
  full-build grep = 938/938 real pages carry arm + badge; the only
  2 non-carriers were redirect stubs. /profile preserves the query on
  its forward ✓; /backup-audit's meta refresh DROPPED it — owner OK'd
  the conversion: page DELETED + `_redirects` 301 (both slash forms),
  the /pay-surgery pattern; the 301 preserves query strings
  automatically (incl. ?rma_test=1).

VIOLATIONS.md gains the incident line (g): a site-wide functional
surface shipped without a dist-wide presence sweep — the zero-JS page
class was never in the test matrix; the sweep is now the gate.

## SESSION STATE 2026-12-25, PART 2 — THE /KERNELS SURFACE LIVE + THE
## FOOTER MAKEOVER + TWO HEADER/FOOTER OWNER ORDERS (48ce6bb, CI green +
## deployed + live-verified)

The kernel-release wave (admin handoff
HANDOFF-2026-12-25-web-kernels-surface.md + the marketing note
NOTE-2026-12-25-kernel-release.md): the first kernel release
(rootmyandroid-redfin v0.1.0) is LIVE and the site now sells it
everywhere it converts. The release asset verified byte-exact BEFORE
any copy was written (fetched: 100,663,296 B, sha256 caadff4c…d8de6b8b
— the page's sha is the download's trust surface; re-verify on every
future release-row change).

**OWNER ORDERS 2026-12-25 (binding):** (1) **NO MORE HEADER LINKS —
the header nav is CLOSED** (recorded at the nav site in Base.astro;
new surfaces go in the footer Resources column). (2) **KERNELS IN THE
FOOTER** — the existing 2026-12-23 repo-link row repointed to /kernels
(lp fallback → the en page; the page links the repo itself).

**The build (one code push, two commits):**
- **/kernels** (EN-only, JS-shipping — the widget + beacon + KAO
  banner ride it): orphaned-kernel hero, the LIVE redfin card (FULL
  sha in a code block, requirements, reversibility), the free-trial
  block (fastboot boot from memory = the free trial of root, KB #38;
  permanent flash when convinced), RootzUpsell + scan + Gurus CTAs,
  the request CTA per the NEW-DEVICE ADD LAW, the public-build-book
  section. **NO hero/og art yet** (the held-hunks law — no 404ing img
  ever ships): the /kernels card render rides the media pipeline as
  the follow-up (the marketing composite kernel-card-v1 is POST media,
  not site art; the screenshots/ dir is not deployed).
- **src/data/kernels.ts** — the tracked index, codename-keyed; NEVER
  the TWRP-generated device frontmatter (re-syncs die there). Future
  devices = one row, zero layout edits.
- **Device.astro kernel panel** (the guide-panel visual precedent) —
  live on /device/redfin.
- **KernelSU.astro** — the deferred "our answer" section SHIPPED
  (after the fully-orphaned paragraph; the 12-23 hold's release
  condition is met) + the safety-line extension (our kernels' trusted
  source = our releases).
- **why.astro** seventh reason links /kernels; **Download.astro**
  carries the Kernels catalog row (device/version/LIVE from the index,
  connective copy kernelH2/kernelBlurb/kernelCta in the download dicts
  ×6); both guides carry the honest cross-links (the universal guide's
  second-path aside; the motorola guide's general-form line — never
  "not yet").
- **THE FOOTER MAKEOVER** (owner: "a MORE INTERESTING BACKGROUND"):
  three composed layers over the retained 2026-11-11 circuit tile — a
  primary glow from the top edge (color-mix, theme tokens), a vertical
  sink to surface-container-lowest (the footer reads as BELOW the page
  plane), and the brand-robot watermark (the SU silhouette as a
  data-URI SVG at ~6% net, bottom-right, cropped by overflow-hidden).
  Graphics ink only; the rule-14 ladder untouched; both themes.
- **llms.txt** carries the "## Our kernels" section (the LLM/GEO
  discovery surface — our biggest differentiator, machine-visible;
  the ai-surfaces test pins the section + the live-release line).
- Beacons: kernel_download {codename} on the release-link click (the
  declarative data-rma-event pattern); the 14-day re-read diffs
  against the 174-clicks/14d outbound baseline.
- Gates: astro check 0 errors, styling OK, vitest 422/422, build 940
  pages; the audit triad clean (the junction chains found are
  block-rendered nav siblings — correct semantics; /mcp +
  /v1/analytics in the asset audit are the Worker's own routes). Live:
  all nine surfaces verified (hero/sha/trial/beacon/CTA/banner, the
  redfin panel, the KernelSU answer + safety line, the why link, the
  downloads row ×2 locales, the zh footer repoint, both guide asides,
  the widget + analytics chunks in the /kernels entry, the three
  makeover layers in the deployed CSS).

## SESSION STATE 2026-12-25 — THE KAO COUNTDOWN LIVE (owner order
## 2026-12-24, GO 2026-12-25 — d52bc61, CI green + deployed +
## live-verified)

**Read docs/HANDOFF-2026-12-25-brand-rename-hazel-avatar.md first** —
the brand lane's rename (Colonel Soo, all six locales + assets live;
old colonel-su-* paths GONE from the deployment — any stale ref must
switch to soo; the gitlab/main mirror is stale, origin is the shipping
path) + Hazel's avatar (hazel.webp 30,202 B, 404 CLOSED, /gurus
untouched — Residents stay Sage + The Elder). Web-lane side verified:
canon/glossary read Colonel Soo; the lone "Colonel Su" left is the
session-log heading (history by design).

**THE COUNTDOWN CLOCK IS LIVE** (the spec:
HANDOFF-2026-12-24-web-kao-countdown-banner.md in the admin repo):
our own ~10-line counter in the existing banner head script — ceil()
of the remaining ms to the fixed epoch **Date.UTC(2027, 0, 1)**
(2027-01-01T00:00:00Z; their banner.js parses visitor-local midnight,
UTC picked for determinism). NEVER vendored their GPL-3.0 banner.js
(dates are facts; the code is original). The swap is JS-only: the
span carries bannerCountdown (template, {n} → bold days) +
bannerPostDeadline (zero-state) in data attributes; the STATIC
sentence (bannerText) stays as the no-JS fallback — zero regression.
Post-deadline the banner renders the begun-rollout copy, NEVER a
negative number. ceil matches the campaign's own display (their hero
said "9 days" on Dec 23). Copy keeps their framing (counts to the
START of the January 2027 rollout window; their FAQ: F-Droid is NOT
in the initial activation list — do not overclaim). New dict keys ×6
locales (bannerCountdown/bannerPostDeadline, typeof-en parity gate;
campaign name + URL never translated). Live receipts: the data
attributes + epoch script in the deployed HTML ×2 locales checked,
live math = **7 days** at ship. The outbound beacon baseline (174
keepandroidopen.org clicks/14d) rides the 2027-01-07 analytics
re-read — the countdown's lift reads there.

**BATCHED in the same push** (the brand handoff §3's assigned
vehicle): the stale Hazel comment in support.ts — closed (avatar live,
monogram = the onerror fallback).

Gates: astro check 0 errors (the standing pre-push law), styling OK,
vitest 422/422, CI green.

## SESSION STATE 2026-12-24, PART 7 — the guardian console built
## out (owner: "THIS MUST BE RESOLVED ASAP!!"), Hazel's guaranteed
## scan chip, OWNER TEST MODE, and two CI lessons

The admin lane's guardian-client handoff SUPERSEDED the URL-merge
recommendation (withdrawn by them — "I recommended URL surgery on a
page I never opened in an editor"; /guardian's URL NEVER dies). The
page IS the client surface. Three ships + infra:

**(1) /guardian IS THE PARENTAL-CONTROL CONSOLE (078a18b, live):** the
media/camera-roll viewer (media/list index rows + media/fetch blob
view — photos <img>, videos <video controls>, object URLs revoked on
every replace; PRO-gated SERVER-AUTHORITARIQUE — a LITE 402 renders
the locked state, never a client tier guess) + the consent management
panel (the four r.26 scopes, grant/revoke via /guardian/consent;
state renders from action RESPONSES — the rail has NO read-only
route; a device switch resets honestly). THE PRO WALL IS THE FUNNEL:
the locked state mounts the shared UpgradeRails family=guardian right
there — crypto-first + the House of SDOT notice + PayPal below. New
api.js legs: guardianConsent, listGuardianMedia, fetchGuardianMedia
(raw-bytes leg, deliberate bypass of the JSON helper). Beacons:
guardian_media_locked, guardian_media_view{id},
guardian_consent_change{scope,action}. 5 new tests; the rail wire
facts verified read-only from the api repo first (CONSENT_SCOPES =
messages|calls|media|camera; MEDIA_SLOTS = media|camera; the 402
shape). Phase 2 (messages any-Guardian, calls PRO) waits on the api
lane's read rails; the consent READ route is asked (the panel's
initial state has no source today).

**(2) HAZEL'S GUARANTEED SCAN CHIP (9dc749f, live in
support.BjxJTjMw.js):** the admin handoff's gap was real — the scan
offer was model-dependent (INTENT:scan in Hazel's reply). Now a
persistent 'Run the free scan' chip rides Hazel's lane,
composer-adjacent: visible from TAB OPEN, greeting-independent
(returning sessions see it), reusing the catalog's own button copy +
.support-choice-btn styling. Click = hazel_scan_offer_click beacon
(sendBeacon survives the nav) + routes /scan. The three existing
choice tests' selectors scoped to .support-msg rows (the chip shares
the class BY DESIGN).

**(3) OWNER TEST MODE — the client half + the toggle (f8844a2, live):
the owner's order verbatim: "I NEED AN ADMIN (TEST) MODE, THAT FLAGS
THE ANALYTICS ENGINE" + "I NEED A WAY TO TURN IT ON/OFF".** ?rma_test=1
arms the TAB (sessionStorage rma.test); ?rma_test=0 disarms — the
TOGGLE. While armed: the collector DROPS every beacon at the send sink
(pv/dur/ev — zero test rows) and every api.js request carries
X-RMA-Test: 1 (same-origin — no CORS entry needed; the api lane's
server half TAGS those requests' funnel events source='owner_test'
when it ships). THE BADGE: fixed bottom-left "TEST MODE — your visits
are excluded from analytics" with an × that disarms the tab and
removes it — the mode is OBSERVABLE, never silent. Storage throws
read as disarmed. Tests: api +3 (param truthtable, arm/disarm header
on real requests, spread-order), analytics +3 (armed = zero beacons +
badge; × disarms + the collector resumes; ?rma_test=0 disarms a
carried-over armed tab).

**(4) TWO CI LESSONS:** (a) VIOLATIONS (e): 078a18b went RED — the
pre-push gate list ran vitest/styling/build but NOT astro check,
which type-checks TEST files too (6 happy-dom typing errors — the
suite's own domEvent/unknown-cast patterns existed for both). astro
check is now a standing pre-push step whenever any .ts changed.
(b) The next run (f8844a2) rode the webhost VM's REBOOT STORM (the
VM crashed twice within the hour; the file ran 3x slower; a bare
vi.waitFor missed its DEFAULT 1000ms window). Fix: the Guru-tab
suite's 16 network-guarded waitFors carry explicit { timeout: 5000 }
(61b51dc, CI green, deployed). INFRA: the APECS VirtualBox VM
crash-looped (poweroff at 17:42Z observed via VBoxManage; started
headless from the host; the runner auto-recovered — 3 Runner
processes post-boot). KNOWN POST-REBOOT FLAG: the VM clock came up
~10h AHEAD (2026-12-25 05:18 UTC vs real 2026-12-24 18:50) — the
12-19 hourly self-heal cron should correct it; verify on the next
runner touch; never change the clock mid-job.

## SESSION STATE 2026-12-24, PART 6 — the delivery-set wave: the crypto
## rail FIRST-CLASS on all three pay surfaces (LIVE), the manifest
## reconciled, one lane error logged

The admin lane's consolidated delivery (their repo, commit bf794ff +
docs/DELIVERY-2026-12-24.md) put TWO web P0s on the money line. Read
PART 5 first; this block is the reconciliation + the first P0's ship.

**(1) P0 CRYPTO-RAIL SURFACING — SHIPPED (`aec0e7f`), then ITS
ORDERING REVERSED same week (owner order 2026-12-24 via
`HANDOFF-2026-12-24-web-paypal-primary-cc-signaling.md`, shipped
2026-12-25 in the 45f30b0 wave): PAYPAL/CC IS THE PRIMARY RAIL on
all three pay surfaces — the PayPal block (cardNote signal →
checkoutNote → #paypal-mount → payeeNote) renders ABOVE the crypto
rail, which stays fully present below as the secondary (the rail
itself unchanged, r.72 intact — no card language on the crypto
side). THE CARD-ACCEPTANCE SIGNAL: the cardNote dict line (×6) —
"Pay with PayPal or a credit/debit card — no PayPal account needed
for cards." — TRUTH GATE: the no-PayPal-account promise rides the
merchant account's guest-checkout setting, CONFIRMED ON by the owner
2026-12-25; if it ever turns off, the promise leaves the line.
**DISTINCTNESS (owner order 2026-12-25: the PayPal and crypto options
"MUST BE MORE DISTINCT — UTILIZE BACKGROUNDS (GRADIENTS)"): each rail
rides its own gradient wrapper on all three surfaces — PayPal the
accent-green money family (rounded border bg-linear-to-br
from-accent/15 to-raise), crypto the tertiary-cyan family
(from-tertiary/15 to-raise). ALL CARD ICONS (same order): the
accepted-cards row renders the FULL PayPal SDK card set (verified
source: @paypal/sdk-constants funding.js CARD enum, fetched
2026-12-25 — visa, mastercard, amex, discover, hiper, elo, jcb, cup,
diners, maestro, eftpos, cb_nationale): six simple-icons glyphs
inlined (src/lib/card-icons.ts — the CDN-fetch→inline-sourcing
pattern) + name chips for the six brands with no sanctioned icon
(MAESTRO, UNIONPAY, ELO, HIPERCARD, EFTPOS, CARTE BANCAIRE — never a
fabricated logo).**
Historical note for archaeology only: the aec0e7f state was plan
cards → crypto FIRST → checkoutNote → #paypal-mount. Beacon names,
prices, plans untouched (the fire-watch reads the same events).
payeeNote now renders under EVERY mount (was Account-only — the admin
lane caught that my f875d73 "/account is the only PayPal surface"
commit-message claim was wrong; three mounts exist; VIOLATIONS.md
(d): absence claims need the component layer in the verified scope).
cryptoNote reworked ×6 for the leading position: "Pay by crypto —
BTC, LTC, XRP, TON and 14 more coins…" (18-coin set verified against
the 12-21 minimums receipt). **The handoff's "No account needed" line
was NOT printed — it is FALSE for plan rails** (the 2026-12-22
account-entry ruling: runCryptoCheckout + the PayPal path both refuse
without the stored account; the wire carries accountNumber). Gates:
astro check 0, vitest 408/408, styling OK, build green; live probes:
crypto-leads + SDOT notice on /account, /rootz, /guardian-angel, es
variants. Reply to the admin lane:
docs/HANDOFF-REPLY-2026-12-24-delivery-set.md.

**(2) P0 GUARDIAN URL MERGE — SPEC'D, AWAITING THE OWNER'S GO.** The
handoff (admin recommendation, no owner verbatim): fold the 60-pv
/guardian brochure into /guardian-angel (9 pv) as the hero, rails
below (now crypto-first + noticed, so the merge riders already
shipped), 301 /guardian → /guardian-angel locale-aware, sitemap +
hreflang cleanup. NOT built: deleting a 60-pv URL needs the owner's
explicit order (the /pay precedent). Fallback if declined: the hard
"See the plans →" CTA.

**(3) THE MANIFEST'S retry-with-hints "verified unimplemented" ROW IS
WRONG:** the 82%-cliff item is LIVE (deployed bundle receipt:
scan_cancelled → getElementById('connect-hints') → hidden=false +
scrollIntoView + retry copy; the element is hidden until the cancel
fires — a static-HTML probe false-reads absence; verify against the
BUNDLE). Optional refinement from their §2: extend the hints reveal
to the four scan_failed stages (they carry per-stage retry copy
already).

**(4) Queued web rows:** P1 terminal surfacing (scan-results CTA,
guides code-block links, desktop nav placement with the mobile
use-a-desktop caveat, RootzUpsell), P1 KAO countdown (owner-ordered:
our own ~10-line counter, UTC 2027-01-01T00:00:00, NEVER vendor their
GPL banner.js, post-deadline zero-state, ×6), P2 Owner Test Mode
client half (?rma_test=1 → sessionStorage → beacons dropped + flag
rides API calls).

## SESSION STATE 2026-12-24, PART 5 — the funnel wave: the /pay surgery,
## the PayPal recipient notice, the app release 26.12.24 + F-Droid MR
## !63988, and the modal-layer fixes

The 12-24 continuation (read PART 4 + the analytics-review block above
first). Shipped + live-verified, in order: (1) **THE /pay SURGERY**
(owner: "rootmyandroid.com/pay looks completely USELESS — i think we
should just DELETE IT") — VERIFIED FIRST: /pay is the whitelabel
INVOICE SHELL served by the _redirects 200 rewrite for
/account/payment/<id> (the crypto-checkout deep link, account.ts:371);
a blind delete would have broken the invoice rail. What died: the 5
locale wrappers, the sitemap entry, the hreflang, and every BARE
visit (/pay + /pay/ + 5 locale variants → 301 /account); the shell
self-heals no-id visits client-side (payment.ts location.replace — the
"Hold on" dead-end modal deleted with it). INCIDENT (VIOLATIONS-worthy,
fully logged): the first rewrite-target change (file form
/pay/index.html) broke the rail LIVE (404 — Pages does not resolve
file-path rewrite destinations; caught by the mandatory live probe
within minutes, reverted to the route form + re-probed 200). (2) THE
TIMER-OUTLIVES-DOM CLASS (VIOLATIONS 12-24(c)): the second CI failure
of the class = the support placeholder rotator; BOTH support.ts
module-scope intervals now carry the `typeof document` guard — the
law: NO module-scope timer in a suite-tested script touches the
document global unguarded. (3) **THE PAYPAL RECIPIENT NOTICE** (owner:
display "House of SDOT, LLC" next to ALL PayPal buttons — "Payments
received by House of SDOT, LLC"): /account is the only PayPal surface
(one #paypal-mount; verified by grep); the notice renders directly
under the mount, payeeNote ×6 (words translate, the LLC name NEVER —
glossary law). EVENTUAL rename to "ROOTED DROID LLC" is owner-stated,
NOT shipped — the code comment guards the line. (4) **APP RELEASE
26.12.24 + MR !63988 — CLOSED BY THE MAINTAINER, DELIVERED BY THE
BOT** — see the F-Droid section block above for the full state (release
assets + hashes, !63475 MERGED, the !63988 preflight record, the
dirty-checkout trap) + the close-out: the maintainer closed !63988 ("It's on
auto update so no need to open MRs" — correct; the bot commit
d4c0682399 had already appended 26.12.24), the owner sent the
follow-up himself, and the STANDING POLICY is recorded: never another
version-update MR — the tag alone is the delivery.

## SESSION STATE 2026-12-24 — THE ANALYTICS-REVIEW BUILDS (the admin
## lane's full analytics review → our scan-funnel wave; full record:
## docs/HANDOFF-2026-12-23-SESSION-END-2.md §8 + the reply
## docs/HANDOFF-2026-12-24-analytics-review-web-reply.md)

The admin lane delivered the 2026-12-23 analytics review (their repo,
46ded2f; our handoff: items 1-3 of
docs/HANDOFF-2026-12-23-analytics-review-web.md — read it). Shipped
(520111d, live-verified): (1) THE MOBILE RULING (above, in the /scan
section — the biggest fix in the review: 93% of /scan traffic is
mobile); (2) the 82%-cancel retry-with-hints; (3) THE /pricing ORPHAN
FIX — the page earned ZERO pageviews because NOTHING linked it: now in
nav + mobile menu + footer ×6 locales; plus the scan-results plan CTA
(Rootz LITE first per r.122). QUEUED from the review: SEO discovery
(GSC owner-gated: the owner's Search Console property + token, then
the admin lane places the DNS TXT; internal linking scan→device needs
the model→slug mapping answered; structured data; the 837-page meta
audit; hreflang), DE localization (the highest-ROI gap, a full i18n
train), UTM attribution (marketing lane), the /ru/downloads
engagement audit. RE-READ the review's numbers 14 days after
2026-12-24 (the admin reply handoff sets 2027-01-07).

## SESSION STATE 2026-12-25 — Colonel Soo + Hazel's avatar (full
## record: docs/HANDOFF-2026-12-25-brand-rename-hazel-avatar.md)

Owner orders: (1) **Colonel Su → Colonel Soo** — the rename shipped
sitewide (42096cf: all six locales' alt strings + `aiColonelStrong` +
the 12 pricing badge URLs + the components + the docs; CI 51824341368
green, live-verified ×6) with the media assets renamed in the media
repo (6bc4831: `colonel-soo-staff.webp`, `colonel-soo-terminal.webp`;
deploys e411cfec → ff78b9d5; the old paths are gone — the dated
handoffs and HANDOFF.md keep "Colonel Su" as history). (2) **Hazel's
avatar** — the owner picked variant 1 of 3; `/img/brand/hazel.webp`
published (media 1fba6b8, deploy 51f0ba92: 512×512 webp q88, 30,202 B,
md5 `08c46ffa…`), the support-widget 404 CLOSED with ZERO site code
changes (`support.ts` already pointed at the URL; the H monogram stays
the onerror fallback); `/gurus` untouched (the Residents stay Sage +
The Elder). The web lane's only follow-up: the `support.ts` comment
("the image asset lands later") rides the next code-bearing push.

## SESSION STATE 2026-12-23, PART 4 — the payments-and-polish wave
## (full record: docs/HANDOFF-2026-12-23-SESSION-END-2.md §7)

**Read §7 of the part-4 handoff FIRST.** The state: (1) **THE REFUND
POLICY IS LIVE** (/refunds, 3f5a801): the 14-day money-back guarantee,
PayPal purchases ONLY (owner rulings: 14 days, FULL price, PayPal lane,
no Terms amendment — Terms §3 stays true), the wrong-purchase
conversion (plan→plan, never GURU↔plans), the GURU non-refundable
statement, the invoice-ID-not-transaction-ID process, the inline-SVG
GUARANTEE SEAL in the hero. (2) **THE ATTENTION-MODAL STANDARD IS
LIVE**: a11y-dialog 8.1.5 (exact-pinned, MIT) + src/scripts/modal.ts —
anything that MUST capture attention (STOP, LOOK, ACT/DISMISS) goes
through showModal (fixed overlay, M3 panel, tone kickers, focus trap,
labels from <body> data-* attrs ×6 locales); wired into /guru,
/account plan-rails, /pay — errors warn, the credited moment ok.
STANDING RULE for every new flow. (3) **/guru**: crypto pre-selected
(LTC chip + prefilled input — the /account five-coin row, select-only
behavior), the on-ramp FEATURED (Cash App + Robinhood logo cards —
the simple-icons CDN-fetch→inline-sourcing pattern), Continue DIRECTLY
under the coin container with the feedback boxes at the click site,
the GURU HERO (new canon art — the robot holding the bolt aloft; the
FIRST post-migration render — sources live in the MEDIA repo), the
refund callout. (4) **The cypherpunk body background** (769d0c9): the
SVG data-URI ghost-dump tile at ~5% — graphics ink, both themes.
(5) **THE PLACEHOLDER LAW**: ::placeholder colors ride an explicit
raw `color: var(--color-faint)` rule — @apply on pseudo-element
selectors SILENTLY VANISHES in this Tailwind v4 setup (measured
twice); do not re-apply-ify it. (6) **Equal-height cards discipline**:
containers stretch for free (grid items-stretch) — what the eye reads
is CONTENT line counts; balance the copy. (7) **hello@rootmyandroid.com
is THE ONE address** (the support@ fabrication was caught by the owner
— VIOLATIONS.md; identifiers are READ from the credential store,
never composed). (8) the admin lane's hazel.webp 404 is CLOSED
(2026-12-25): the media team published `/img/brand/hazel.webp`
(512×512 webp q88, 30,202 B, md5 `08c46ffa…`) — the picker + chat
avatar light up; the monogram stays the onerror fallback.

## SESSION STATE 2026-12-23, PART 3 — THE ALL-MEDIA MIGRATION SHIPPED
## (full record: docs/HANDOFF-2026-12-23-MEDIA-MIGRATION.md)

**The site's media surface now lives at media.rootmyandroid.com.** The
media team ingested 110 files (mirror-1:1, byte-identical, manifest
ledger, their 4e837a1); our switchover (315a64e) repointed 41 source
files to absolute URLs, deleted public/img + og-image.png + tools/assets
(~75MB of CC-licensed bytes out of the tree), and rewrote the LICENSE
to **CC0 1.0 Universal** (owner ruling) — repo contents public-domain,
site media licensed at the origin, trademarks not covered. Ruled STAYS:
the favicon chrome (icon.svg, apple-touch-icon.png), the in-APK app
assets, the fastlane store art. **Standing rules that changed:** the
brand-image skill's origins + the OG pipelines point at the MEDIA repo
(nyusternie/rootmyandroid-media, tools/assets/) — new art renders land
there, this repo carries only URLs; image ASSET REFS in audits are
absolute media URLs now (local /img paths = a regression); the deleted
bytes remain in git history (old licenses govern history — a rewrite
was not performed; owner-ruled if ever wanted). The og:image meta
construction (new URL(ogImage, Astro.site)) passes absolute media
URLs through unchanged.

## SESSION STATE 2026-12-23, PART 2 — /KERNELSU FULL VERSION + THE
## SPACE-SWALLOW FIX + THE KERNELS FOOTER LINK (full record:
## docs/HANDOFF-2026-12-23-SESSION-END-2.md)

**Read docs/HANDOFF-2026-12-23-SESSION-END-2.md FIRST.** The state:
(1) **/KernelSU is the first profile page upgraded mock → full** (2a67115
per the admin-lane handoff, then fcc9631 per its UPDATED version): GKI
defined, the kernel-mode payoff + metamodules, their Magisk quote,
the pre-GKI **abandoned-segment / fully-orphaned-device language**
(owner-ordered NEW LANGUAGE), redfin = kernel 4.19 (live-verified; the
first handoff's 5.4 was corrected same day), non-GKI = KernelSU v0.9.5
pinned, the EOL timeline (last Pixel 5 kernel Nov 2023; upstream 4.19
ended Dec 2024, final patch 4.19.325), the grounding closer, NO
future-tense teases (nothing promises our builds — that ships with the
pipeline artifact). (2) **THE SPACE-SWALLOW LAW (owner-reported
'Magiskmodules'): in .astro templates a NEWLINE directly between an
inline tag and adjacent text SWALLOWS the rendered space — BOTH
directions** (close-at-EOL + text next line; text-at-EOL + open tag
next; incl. prettier's split `</a⏎ >`). Every tag↔text boundary must
be same-line; break inside text runs or inside tags. Fixed platform-
wide: 59 sites across 23 files (81eb5c8, zero wording changes), and
the class is now CI-GATED: check-web-styling.mjs fails the build on
all three shapes (the `{' '}` idiom + expression closers excluded).
Deliberate shapes preserved: the sr-only chips, the attached Guru⚡
chip, same-line tight punctuation. (3) **The footer carries the
kernels repo link** (owner order): github.com/nyusternie/rootmyandroid-kernels
in the Resources column, `footerKernels` ×6 locales ("Kernels"
untranslated per the glossary). (4) The admin lane has UNCOMMITTED
in-tree work (why.astro's 7th benefit panel) — their lane ships it.
The walkthrough stays mid-flight (Prompt 1 awaits Sage).

## SESSION STATE 2026-12-23 — THE PIXEL 5 WALKTHROUGH WITH SAGE +
## MULTI-CONVERSATION + GURU ENERGY (full record:
## docs/HANDOFF-2026-12-23-SESSION-END.md)

**Read docs/HANDOFF-2026-12-23-SESSION-END.md FIRST.** The state, in
order: (1) the WALKTHROUGH is the device-ops ruling exercised live —
the owner drives Sage in their browser with the REAL user query
("how do i root my phone?"; operator-style prompts were explicitly
REJECTED), one step at a time, relaying Sage's responses; the agent
gives prompts + verifies against the runbook and EXECUTES NOTHING on
the device (owner order verbatim); the workstation adb server is
KILLED — the webapp's WebUSB owns the attached phone (web + CLI
cannot both hold ADB). The admin lane's KB mint (rows 32-36) shipped
first — the Gurus are trained on the canonical process. (2) The
MULTI-CONVERSATION ruling shipped (a744345): the browser-local
registry rma-support-threads ({id, token, title, lastTs} — the same
bearers, nothing account-keyed), the Conversations bar + switcher on
the Gurus tab, ＋ New conversation always available, the A0 resume
code still the per-thread cross-browser port, the one-time
'Previous conversation' migration, stale-401 self-cleaning.
(3) TWO live-caught regressions FIXED (both owner QA, both
regression-tested now): the sticky Guru pick (b52efa0 — the pick
survives every switch + new chat) and the picker restore (d86edd7 —
fresh conversations and thread entries bring the Sage/Elder cards
back; askAgent re-hides per the de-clutter rule). LESSON: new
conversation-lifecycle flows must preserve conversation-INDEPENDENT
UX state. (4) GURU ENERGY (0568662): the display term + the Guru⚡
lightning — see the ruling block in the plans section; wire/db names
unchanged. (5) The admin lane's same-day rulings landed after
(0192bb0/a0f2721/744d9cd): the widget is GURUS-ONLY (no Human Support
tab, no fallback surface — humans are the silent backstop in the
admin queue, never a visitor-facing path; the composer = the unsigned
input); their a0f2721 made the 402 fresh-thread note race-proof
against THIS lane's switcher renders. (6) The account-association
answer: the durable link is client-side implicit only; the server
columns are NULL/absent by design — a durable server-side link would
be an api-lane handoff + a privacy ruling, OFFERED not ruled.

## SESSION STATE 2026-12-22, PART 2 — SECURE SYNC SHIPPED END-TO-END +
## TWO PRODUCT RULINGS (the late session; full record:
## docs/HANDOFF-2026-12-22-SESSION-END-2.md)

**Read docs/HANDOFF-2026-12-22-SESSION-END-2.md FIRST next session.**
Shipped tonight, all gated green: (1) the secure-sync CLIENT HALVES —
the browser half (`caa6463`, deployed + live-probed: relay-client.ts +
key-mode dial in /terminal + /harness, 375/375), rootzd 26.12.22/12
(`db505d2`+`95c90b1`, 122/122 — src/clients.rs: the ceremony, known
clients silent, `rootzd clients list|approve|deny|forget`), the Rootz
app ceremony (ClientNotifier + exported=false receiver + Forget
button; unit tests + APK green) and WAVE 2 (`fbd44e9`): the main-app
SyncClientsScreen (the ceremony as TAPS — jest 141/141, gate-10 96/0)
+ the EVERY-CONNECT prompt policy on all three daemons (default OFF;
armed = even approved clients re-ask). (2) The MODULE RELEASED:
rootzd-magisk-module-v26.12.22.zip on rootzd-preview (sha db629f24…,
byte-verified + STAGED on redfin) + both app APK trains rebuilt.
(3) RULING — GA IS REQUEST-DRIVEN (owner: "THAT WAS ALWAYS THE
POINT!…REQUEST ANY AND ALL DATA FROM THE PHONE… FOR PARENTS &
GUARDIANS"; brief: docs/HANDOFF-2026-12-22-GA-RELAY-RULING.md; three
open rulings: child-phone approval surface, Pro data menu, GA plan
gate). (4) RULING — DEVICE OPS BELONG TO THE WEBAPP + RESIDENT GURUS
(the agent's manual adb/fastboot lane is SUPERSEDED; the Guru-training
runbook: docs/HANDOFF-2026-12-22-GURU-DEVICE-OPS-TRAINING.md). (5) The
admin-lane review (their d3ad6b7 + my 3f3fada): fastboot-over-WebUSB
is LIVE-VERIFIED on redfin (specced in the admin repo — the old
npm-lookup basis STALE), the Gurus ground on guru_knowledge + bge-m3
embeddings (guides = the linked public layer), training = the KB mint
pass. redfin: hands OFF (deliberately unrooted since 12-20, everything
staged — the MANIFEST at
/Workspace/hos/device-backups/redfin/pre-unroot-20261220/ is the
state authority). PENDING: the owner's OK on the 5-entry KB mint →
the Guru-driven process run; the flip (CLIENT_KEY_ENFORCEMENT) after
the Guru-driven proof.

## SESSION STATE 2026-12-22 — SESSION END: guide art + URL split live;
the five-order ship (guide timeline, pricing tiers+tags, LEFT-aligned
hanging-indent features, RAILS ON /rootz + /guardian-angel); symmetric
character-art pricing cards

**Read docs/HANDOFF-2026-12-22-SESSION-END.md FIRST — the full session
record + the next-session queue.** The session's ships, in order (all
CI-green, live-verified, recorded in the blocks below): the guide art
batch on the MEDIA team's DEDICATED NanoGPT account (owner ruling — the
transient rule-11 key path: `ssh apecsdev cat
~/.config/rootmyandroid/nanogpt.env` piped to the process env,
gen-image.py reads NANOGPT_API_KEY BEFORE the pi store) + hero/og/
success-frame wiring + index thumbnails; the guide URL split
(/guide/<id> singular, /guides searchable index, one-way 301s); the
Rootz upsell on all guides + 837 device pages; the five-order ship —
guide "The Path, Step by Step" vertical timeline, Rootz PRO Recommended
+ tier-carrying card titles + level tags gone + LEFT-aligned features,
Upgrade rails (PayPal + crypto) on BOTH product pages via the shared
UpgradeRails.astro; NEW Guardian card art (guardian-card-{lite,pro}.webp,
canon, OCR text-free) with all four pricing cards symmetric at the same
256px img; the tier-grid alignment fix (the global stacked-panel margin
was staggering the grid — any grid of .panels MUST carry tier-grid,
steps-grid, or dl-grid); the two walls of text reformatted (ledeLines +
footnotePoints ×6, the stale checkout-locations sentence corrected).
Test count at session end: 352/352 (31 files); build 943 pages; coverage
ratchet unchanged (91/80). VIOLATIONS.md gained one line (the ea20973
partial commit + the commit-completeness gate: never push a multi-file
ship without `git show --stat HEAD` against the intended file list).

**Standing queue for the next session** (nothing CI-blocking): the
NanoGPT media-account balance watch (today's renders: 5 guide cards +
1 re-render + 2 Guardian cards ≈ $0.29 total spend, all receipted in
AGENTS/commit messages); GURU rail; updater; Play pre-warn; e2e
timeout; admin rerun window; DiSoRcc #21; DE web dicts; M3 visual pass;
api-lane display-formatted chargeUsd receipts; MR !63475 (F-Droid
26.12.23) awaiting maintainer review + the index-deploy tripwire; the
adb hold still live on Pixel 5 (`0C151FDD400648`, logcat busy-stream —
owner says "release" → `adb kill-server`). The owner may want re-roll
rounds on the new Guardian card art (one command per card).

## SESSION STATE 2026-12-21 — THE COVERAGE CAMPAIGN COMPLETE (18% → 91.87%); the all-lanes rulings EXECUTED; GURU is an open top-up; DASH retired; relay_parked closed

**Read docs/HANDOFF-2026-12-21-SESSION-END.md FIRST — the full session
record + the next-session queue.** The earlier same-session work (relay
pair-loop fix → rootz 26.12.21, F-Droid issue #19 closed three ways on
hardware, the PayPal redirect fix, the web-runner setup-node fix, M3,
the updater, the account redesign) is recorded in the 2026-12-20 (LATE)
section below and is not repeated here.

**The owner's coverage order (verbatim): 18% is "ENTIRELY UNACCEPTABLE —
WE NEED AN IMMEDIATE PLAN TO GET IT ABOVE 80% AND PRERABLY [sic] ABOVE
90%."** Delivered the same day: a phased plan (admin lane handoff
`docs/HANDOFF-2026-12-21-web-coverage-plan.md`, their repo), then every
phase executed and pushed through green CI. Root cause: a 7,613-line
denominator with `src/scripts/` (5,419 lines) at 0% — the framework-free
page scripts had never been tested. Final: **91.87% lines at the push
(91.96% on the post-deploy verification run — v8 run-to-run jitter),
28 test files, 319/319 tests**, floor ratcheted to **91** in
`apps/web/vitest.config.js` — the CI gate now PERMANENTLY fails any
regression below 91%. Zero script files remain at 0%. The binding rules
that rode the plan, now standing: never delete a test to go green; no
denominator games (no widening globs with data files); behavior over
lines; the ratchet raises and never lowers.

The wave log (one wave per CI window — the discipline is 13g-logged,
see VIOLATIONS.md): Phase 0+1 (1ea8ef4, run 50832792695): the honest
floor + harness-relay.ts 0→100% via 15 tests with REAL protocol crypto
→ 23.13%. Phase 2 waves: support.ts 83% (1475b05) → harness.ts 98.6%
(662e1ef; its run 50837258620 was CANCELLED by the next push — the
same-lane hold-rule gate) → scan.ts 92.5% (7131800, run 50837942697;
the yume-chan WebUSB stack mocked at the module boundary, the ANALYSIS
core real) → guardian.ts 95.8% (e68f734) → terminal.ts 93.4% (0506063 —
CI RED, the astro-check-tail miss, fix 59eb804) → account.ts 96%
(2236f69, run 50842182352) → audit.ts 94% + deposit.ts 99.4% +
analytics.ts 82.5% (c722ae2, run 50843651531) → **82.33%, past the
owner's 80% floor**. Phase 3 (4c6fc9c, run 50845485269 GREEN +
deployed): checkout.ts 95.9% (the clientId kebab-form death pinned;
the REDIRECT flow — no popup anywhere), guru.ts 91.5% (integer µGURU
wire strings), payment.ts 100%, app-detail.ts ~96%, downloads.ts ~98%,
referral.ts ~97%, telemetry.ts ~92% (the REAL beforeSend scrubber:
query strings stripped, headers deleted, ≥6-digit runs redacted) →
**91.87%**.

**The Phase-2/3 DOM test architecture is now LAW for every future
script test:** a fresh happy-dom `Window` per test +
`win.happyDOM.close()` in afterEach (stale windows leave armed 450 ms
de debounce timers that phantom-double later tests — measured); the
per-file `// @vitest-environment happy-dom` pragma; happy-dom 21.0.4
exact-pinned (rule 8); modules that register DOMContentLoaded on import
get it dispatched manually; fetch-stub routes assert the WIRE through
the real api.js client; the UI is driven with real DOM events; hidden
note states are asserted via `.hidden === false` on the specific
element — NEVER body.textContent (it matches hidden elements — the
coverage lie caught in review); polls are made deterministic (deliver
pending+completed in ONE payload — never depend on the 4 s scheduled
timer); the real module sources are read for wire formats BEFORE
writing tests (96-hex resume code vs 32-hex verify code, U+2019
apostrophes in copy); and astro check's "- 0 errors" line is read
EXPLICITLY (grep), never with tail.

**The all-lanes rulings 2026-12-21 executed (2759817, run 50830717592
green + live):** Rootz LITE $2.00 (amends r.41 — live api catalog
verified at 2 BEFORE the display flip; no early copy), the money-
decimal + LITE/PRO-caps + Harness-classification laws (now in the
pricing section above), and the GURU OPEN TOP-UP — the pack cards are
gone, `amountMicroGuru` (lib/micro-usd.ts, fixture-tested) converts
USD→cents→µGURU in pure integer math, the wire posts the amount as an
integer µGURU string. The api-lane ask is delivered:
docs/HANDOFF-2026-12-21-REPLY-guru-topup-wire.md (they still validate
GURU_PACKS — until their amount rail ships, /guru fails honestly with
invalid_pack/400). Also this window: the DASH chip retired + the 502
`detail` surfaced raw (5a2f755, run 50734808735 green, live-verified);
relay_parked CLOSED by owner ruling NO (2f14cb9); the LICENSE entity
line (Rooted Software LLC, c50ac37 — web.yml gained LICENSE on
paths-ignore in the same commit per rule 8b); the README staleness
sweep (263916c); the community es-ES fastlane PR #20 scanned clean.

**Gates at end:** full web suite 28 files / 319 tests green, coverage
91.87% (floor 91 enforced by CI), astro check 0 errors (the line read
explicitly), check-web-styling OK, CI 50845485269 green + deployed,
site live (200). **Queue:** the F-Droid bot append for v26.12.22 (then
confirm to the admin lane; reporter's device model is issue #19's last
thread); the api lane's GURU amount rail (agents.js pack-copy sweep
rides their deploy); the rootz 26.12.21 relay soak follow-up (~48 h →
request fresh relay_pair_failed/account_not_found counts, should trend
to ~zero); the dynamic per-plan coin chips (blocked on per-coin
NOWPayments minimums from the api lane); the Play publishing lane
("sooner than later") → then DELETE the Play Protect pre-warn; the
accountability review (mint bug, workflow-YAML orphan, nested-class
leftover, pm-uninstall-in-cleanup-block, astro-tail — all in
VIOLATIONS.md); the owner's M3 visual pass (both themes); the standing
API asks (queueDeviceRun canonical-form proof, the `covered` wire, the
r.85 widget); e2e.test.ts testTimeout raise (webhost VM flake). The
admin lane's same-night Weblate deployment (translate.rootmyandroid.com,
the r.119 two-track localization plan) is their record — the web-lane
integration brief arrives via their handoff doc.

**THE LOCALIZATION PLAN — RECEIVED, VERIFIED, EXECUTING (same night,
owner order: PR #20 merge + contributor acceptance are HELD — verbatim:
"we STILL NEED TO FINALIZE OUR VERBIAGE BEFORE WE ACCEPT CONTRIBUTORS —
GO! FOR EVERYTHING ELSE").** The admin lane's robust plan
(admin repo, `docs/HANDOFF-2026-12-21-localization-robust.md`) was read
in FULL, verified against our tree (9 sections ✓, 8 LOCALIZED_ROUTES ✓,
res/values en-only ✓, fastlane en-US-only ✓, 836 device files ✓; their
394-key count corrected: the live corpus is 467+ after the same-day
payment-wave commits), and answered by our reply doc
`docs/HANDOFF-2026-12-21-REPLY-localization-plan.md` (commit 5951968).
**THE APP I18N SCAFFOLD WAVE 1 IS LANDED GREEN (f70b645, CI 50852825842
success — the public "structure this week" commitment satisfied):**
`apps/android/i18n/` — en.ts (229-key dictionary) + index.ts (pure
resolveLocale/interpolate/t; the verified RN 0.88 system-locale read
I18nManager.getConstants().localeIdentifier wired ONCE at App module
scope — the app follows the DEVICE language, no in-app picker; **owner
ruling 2026-12-22: an in-app language row (stored override of the
device locale, offered after the es/ar launch) is DEFERRED — "maybe in
a future session, not a priority right now" — do not re-offer**;
English answers until a locale registers — a locale ships ONLY
when complete: every future locale file is typed `typeof en`, the same
compiler-enforced parity law as the web dictionaries; ZERO new
dependencies — no i18next, no native bridge). PLAN_CATALOG const →
planCatalog() function (call-time resolution; shape + money law
jest-pinned). Swept: shared.tsx (the M3 design system), App.tsx
(update sheet + tabs + account/QR modals + About), AccountScreens,
ScanScreen. **1:1 parity PROVEN mechanically** — all 229 values trace
byte-exact into the pre-change sources (multi-line JSX collapse +
`{' '}` normalization); zero prose literals remain unwired in the four
files; scan.ts's four jest-pinned rules-engine literals (Unlocked/
Locked/Unknown/Failing) are the documented wave-2 decision point. Gates:
tsc 0 errors, jest 127/127 (12 new i18n tests), eslint 0 errors, gate-10
91/0, `pnpm check` '- 0 errors' read explicitly, `pnpm -r test` green
(web 319 + android 127). **Wave 2 queue:** the ten Device-hub screens
(AppManager 41 · DeviceHub 30 · RootRom 23 · Trackers 19 · Files 14 ·
Components 14 · Privacy 11 · Firewall 11 · CorpseFinder 6 · Cleanup 6
strings) + the apps.ts call-time strings (shareSheetMessage et al.) →
then es-ES when the contributor is accepted; web DE + ES dictionary
drafts (the #1/#3 analytics gaps) follow per the plan's Phase 1, native
review MANDATORY before any locale activates; the RTL/AR sweep
sequences AFTER the owner's M3 visual pass. es-ES store listing
(PR #20): content verified clean TWICE, merge mechanics ready
(action_required → approve → green → squash) — HELD until the verbiage
finalizes; the issue #21 update inviting the contributor rides the same
hold.

**WAVE 2 LANDED SAME SESSION (owner order: "proceed thru Wave 2, until
the end" — commit b978c75, CI 50857254943 GREEN + DEPLOYED): the ten
Device-hub screens + every screen-owned string swept; en.ts 229 → 585
keys (356 added); parity PROVEN mechanically both ways — all 356 new
keys trace into the ten pre-change screens (349 byte-exact fragments,
7 restructured interpolations proven at render level: the Battery
health template + the plural-suffix splits); one duplicate-key
collision caught by tsc (trackers_db_failed was already wave-1's
useTrackers hook copy — the screen row now rides trackers_status_*).
Documented v1 boundary, unchanged: pure-module pinned literals stay
English (scan.ts status tokens, privacy.ts labels/stateLabels/
RELAY_CUT_WARNING, apps.ts compStateLabel/shareSheetMessage/
maskAccountTail) — moving any of them is a deliberate follow-up with
test updates; ROOT_QUICK paths are technical data, not copy. Gates:
tsc 0 errors, jest 127/127, eslint 0 errors, gate-10 91/0, pnpm check
'- 0 errors', pnpm -r test green. THE ENTIRE APP UI IS NOW
DICTIONARY-DRIVEN — a locale file (typed `typeof en`) is a complete
translation; es-ES ships the moment the owner's verbiage review
clears.** Verbiage draft delivered for owner edit: /tmp/
RMA-VERBIAGE-DRAFT.md (§A copy laws, §B store listing, §C changelog
style, §D the public contributor-facing record + acceptance-message
draft, §E in-app voice samples, §F open ruling questions). **Native
reviewer ruling (owner, same session): NOT waited on this round** —
de/es web dictionaries proceed best-effort (machine-drafted, copy
laws enforced by the typeof-en compiler + review); the DE + ES wave
(9 sections × 2 locales, ~467 values each — must ship COMPLETE or
LOCALIZED_ROUTES loses routes) is the NEXT session's first wave.
**M3 visual pass: READY on the Pixel 5 NOW** — the phone runs the
v26.12.22 appstore build (sha e7ab90f9, restored post-unroot), which
carries the full M3 theme; both themes via the system dark-mode
toggle. The on-device build predates the i18n sweep — identical
English rendering, no visual difference; the pass reviews THEME, not
strings.

**CONTRIBUTOR ACCEPTED + THE §G LISTING REBALANCE (same evening — the
owner's verbiage rulings on the draft, then the merge):** rulings on
the draft: GURU amounts carry 2 decimals (law amended; app rate line
'1.00 GURU = $1.00' + pin updated; wallet BALANCE keeps its exact
6-decimal ledger display — a balance, not a price, flagged not
changed); cape line STAYS; acceptance tone warm/direct/no-emoji; es-ES
= generic Spanish; **CONTRIBUTING.md created** (v1, the standard
filename — the owner caught my CONTRIBUTOR.md miss); F-Droid-build
paragraph + NonFreeNet note corrected in the shipped fastlane
listing (ruled wording: 'optional cloud-based services: account sync
and backup storage' / 'The cloud services are NOT FREE software
(FOSS)'). §G rulings: **G1 YES** (Device-control section in), **G2
REVERSED into a correction order** (the app must NOT talk to
api.github.com — the 26.12.22 updater's GitHub check was a
zero-backend convenience, NO technical blockage; handoff delivered:
docs/HANDOFF-2026-12-21-api-release-endpoint.md — the API lane's
route + R2-hosted APK; our swap is one commit when live), **G3 YES**
(the rebalanced listing, G2 sentence removed, 'only network
destination is rootmyandroid.com' RESTORED — truthful again once the
correction ships). **PR #20 MERGED** (his CI approved via the runs
API — gh api needs --method POST on the approve endpoint — squash
merge, authorship preserved, 0c22ed8) and the SAME-SESSION es-ES fix
landed: the two stale paragraphs translated in HIS voice (the English
source had changed under his translation — flavor convergence),
file tightened to 3998/4000 (his 3890 + the corrected paragraphs
overran 4000; my paragraphs were the ones trimmed). The rebalanced
en-US listing landed at 3788/4000 (G1's Device-control section +
the approved trims). The acceptance message + the issue #21 update
carry: his review of our two paragraphs (he is the native speaker),
the app-UI invitation (585 keys, es.ts typed typeof en), his first
assignment (translate the new Device-control section), and the
translate.rootmyandroid.com join request (owner instruction).

**NOWPayments per-pair minimums — r.120 RECEIVED + RECORDED (owner
relay, informational; the full live-probed table + method live in the
ADMIN repo's `docs/HANDOFF-2026-12-21-nowpayments-minimums.md`, commit
ec87562 — account-probing details belong in the private repo):** the
$1.00 GURU top-up is buildable TODAY — **$1.00 is accepted on 18
coins**, zero account changes (floors: LTC/XLM/XRP/ALGO ≈ 5¢; every
USDT variant high-min or disabled — a USDT wallet adds NOTHING for
$1.00 tops; `is_fee_paid` dead on our account). The rail was never
the blocker; the binding constraint is OUR $1.00 GURU ruling. **Web
lane's bindings from r.120:** (1) the /guru surfaces advertise ONLY
the $1.00 product minimum (the per-coin floors are an implementation
detail the platform owns); (2) NO USDT/wallet copy anywhere, and
none exists; (3) NEVER hard-code or filter by the snapshot minimums —
this RESOLVES the 'dynamic per-plan coin chips' queue item to
platform-owned curation (the hosted page re-checks per invoice): no
client-side per-coin minimum logic is ours to build. **Open flag from
the table (not ruled, recorded only):** XMR's live minimum is ABOVE
$1.00 — the /account PLAN-rail chips still serve xmr, and the plan
prices start at $2.00 (rootz LITE) — whether XMR accepts $2.00+ plan
tops is UNPROBED; if a plan-rail chip ever misleads, the probe + any
retirement is a fresh owner ask.

---

## SESSION STATE 2026-12-21 — EVENING CLOSE-OUT (read this block
## FIRST after compaction; full record:
## docs/HANDOFF-2026-12-21-LOCALIZATION-CONTRIBUTOR-SESSION.md)

The evening segment shipped: the localization-plan REPLY (`5951968`),
**app i18n WAVE 1** (`f70b645` — `apps/android/i18n/`: en.ts 229 keys,
pure index.ts, `typeof en` compiler law, zero deps) + **WAVE 2**
(`b978c75` — the ten Device-hub screens; en.ts **585 keys**; parity
proven mechanically both ways), the **verbiage rulings executed**
(`9018bba` — GURU 2-decimal law, the truthful convergence listing,
CONTRIBUTING.md), **PR #20 MERGED** (`0c22ed8` — DiSoRcc's es-ES
listing; his action_required CI approved via `gh api --method POST
…/runs/<id>/approve`), the **es-ES correction + §G rebalanced listing**
(`d084b46` — en 3788/4000 with the NEW Device-control section; es-ES
3998/4000 corrected in his voice), the **updater-correction handoff**
to the api lane (docs/HANDOFF-2026-12-21-api-release-endpoint.md —
G2 was REVERSED: the app must NOT talk to api.github.com; no technical
blockage; our swap is ONE COMMIT when their route ships), the
acceptance messages (PR issuecomment-7922133583 + issue #21
issuecomment-7922136300 — his review + the app-UI invitation + his
first assignment + the translate.rootmyandroid.com join), and the
r.120 NOWPayments record. Verbiage record preserved at
docs/HANDOFF-2026-12-21-VERBIAGE-RULINGS.md. Gates at close: tsc 0
errors, jest 127/127, eslint 0 errors, gate-10 91/0, web vitest
319/319, `astro check` '- 0 errors' (grep'd, never tail'd), check-
web-styling clean; latest green CI `50866683136`.

**The open queue (owner-gated first):** (1) the api lane's release
endpoint → our one-commit updater swap; (2) DE + ES web dictionaries
(complete-or-nothing per LOCALIZED_ROUTES lockstep; machine best-effort
per the no-native-review ruling); (3) DiSoRcc's four answers (es-ES
paragraph review, Device-control translation, es.ts, platform join);
(4) the app release train (owner version bump — i18n 1+2 + GURU law
ride it; redfin runs v26.12.22, identical English rendering); (5)
F-Droid bot append watch (syncs the new listings); (6) the M3 visual
pass on redfin — READY now, gates RTL/AR; (7) standing smalls: Play
Protect pre-warn deletion after Play publishing, admin b87ec2e rerun
window, e2e.test.ts testTimeout raise. **The dynamic coin-chips item
is CLOSED** (r.120: platform-owned curation — never hard-code minimums;
web binds to $1.00-only copy). One same-class repeat logged
(VIOLATIONS.md, b44d8fe): the merge+fix same-lane cancel — **A PR
MERGE IS A PUSH**; wait for its run to go green before the next
same-lane push. Standing law from the wave: fastlane full_description
= 4000 chars MAX, measured with `wc -m`.

**ES LANDED (same evening, owner order "i want to see the new
localization on the Pixel 5"): commit `5f2c79c`, Web CI 50873899836
green, android.yml dispatch 50873968523 green** — `apps/android/i18n/es.ts`
(all 585 keys, machine best-effort per the no-native-review ruling;
tú voice; glossary/money/GURU-rate laws carried; token parity proven 0
mismatches; key parity proven 585=585 three ways) + es registered in
index.ts (resolveLocale es-ES/es_MX → es now answers) + i18n.test.ts
updated (the anticipated flip + 5 new gates: runtime key parity, token
parity, shape, Spanish copy-law pins, money law under es — jest
132/132). Installed live on redfin (rolling android-apk asset, sha256
92f756352b…, pm install -r over v26.12.22) and VERIFIED via
uiautomator: scan screen, Device hub (all ten tiles + live badges),
and the Account modal render full Spanish; the GURU balance keeps its
exact 6-decimal display; the rate line is the 2-decimal law verbatim.
**Demo mechanism (measured):** the per-app locale, NOT a device-language
switch — `adb shell cmd locale set-app-locales com.rootmyandroid
--locales es-US` → force-stop → relaunch (the locale is read once at
App module scope); reversible with `--locales ""` or in system
Settings → Apps → Root My Android → Language. **Known mixed-English
pockets on es, all documented v1 boundary (pure-module pinned
literals, moving them = the deliberate follow-up):** scan boot-status
words (Unlocked/Locked/Unknown), privacy toggle labels + RELAY_CUT_
WARNING, comp-state chips, the scan share-sheet text, maskAccountTail
— PLUS one SERVER-sourced string: the active-plan period in the
Account modal shows the API's English '365 days' (the app's own
catalog rows render '365 días') — a future api-lane localization ask
(period codes or localized periods), recorded not ruled. The es.ts
 review invite stands with DiSoRcc (issue #21).

**RTL PREVIEW LANDED (same evening, owner ask "how can I see RTL?"):
commit `30db693`, Web CI 50875865347 + android build 50875927572 both
green; installed live on redfin (sha256 28430160…)** —
`I18nManager.allowRTL(true)` wired at App module scope (the verified
RN 0.88 surface, I18nManager.d.ts:25; manifest already carried
android:supportsRtl="true"). **The mirroring is PROVEN by coordinates**
on-device: the tab bar inverts (Scan left→x[860-939] right, Files
right→x[142-218] left), the header chips swap, row labels/values swap
edges — with English fallback strings, since NO RTL dictionary is
registered (the documented fallback; only en+es exist). Demo path =
the same per-app locale mechanism: `cmd locale set-app-locales
com.rootmyandroid --locales ar` → force-stop → relaunch. **Measured
demo artifacts:** (1) force-stop leaves the telemetry 'active' marker
stale → the next boot fires the consent-at-first-crash sheet — DESIGNED
detection, dismiss with Not now, not a real crash; (2) the layout
mirrors but directional GLYPHS (chevrons, arrows) do not auto-flip —
the documented phase-0 audit surface. **The full RTL/AR phase (ruled
sequence: M3 pass → RTL/AR) still needs:** ar.ts (585 keys, machine
Arabic per the no-native-review ruling), the glyph/direction audit
(chevrons ›, back arrows, the ↑ Up row, progress direction), both
themes, and the release train must not ship RTL before that audit
passes. Revert one-liners: `--locales es-US` (Spanish) / `--locales ""`
(system English) / system Settings → Apps → Root My Android → Language.

**AR LANDED — the first RTL locale, real Arabic (owner order: "I WANT
TO SEE RTL IN A LANGUAGE THAT USES IT"): commit `16e37dc`, Web CI
50878745377 + android build 50878806751 both green; installed live on
redfin (sha256 2f8d3c3c…) and VERIFIED via uiautomator** — ar.ts (all
585 keys, machine MSA best-effort; glossary/money/GURU-rate laws; no
Arabic subscription-word; Latin tech terms kept per Arabic Android
community usage; Western digits). The scan screen renders real Arabic
RIGHT-ALIGNED with the mirrored layout ("فحص الجهاز" x[723-1025],
labels right / values left, tabs inverted), Latin terms embedded
correctly. jest 136/136 (the locale gates now parameterized over
es+ar: key parity, token parity, copy-law pins per arm, money law per
locale). The glyph/direction audit (chevrons, back arrows) remains
the ruled follow-up — release train must not ship RTL before it.
**F-DROID UPDATE-NOTIFICATION ANSWER (owner alarm 2026-12-21/22,
REWRITTEN FROM MEASURED FACTS after two analysis errors — see
VIOLATIONS.md):** the publish gate for OUR app (a Binaries: app) is
SOURCE-BUILD-THEN-COMPARE — fdroidserver publish.py:367-386 verbatim:
"It's an app where we build from source, and verify the apk contents
against a developer's binary, and then publish their version if
everything checks out." Every new version therefore waits for: bot
append → buildserver slot → full RN source build → comparison vs our
release APK → the next index deploy. MEASURED FACT CHAIN (f-droid.org
repo diff files + entry.json ledger + GitLab commit log):
(a) 26.12.3: appended 12-10 06:56Z → INSERTED into the index 12-13
17:10Z (diff-file added-stamp; file com.rootmyandroid_20261203.apk
sha256 8bb3a972… size 14245818 — byte-exact our release asset) →
deployed 12-13 18:38Z. End-to-end latency: ~3.4 days. That insert is
also the proof their buildserver comparison PASSED for 26.12.3.
(b) 26.12.17: appended 12-18 09:07Z, then REMOVED from the recipe by
the maintainer 12-20 16:35Z ("keep latest", bulk trim across many apps) BEFORE
any deploy processed it — it will never publish (superseded same-day
by 26.12.19 anyway).
(c) 26.12.19: appended 12-20 15:26Z. The only deploy since (12-20
20:13Z) ran its update step at 18:50Z (950 package timestamps cluster
exactly 18:50) — 3h24m after the append; no buildserver verification
could exist yet; the publish gate skips it. MEASURED: our package has
ZERO changes in that deploy's diff (absent from
/diff/1797442303038.json).
(d) 26.12.22: appended 12-21 09:13Z; no deploy has run since (the live
index is still the 12-20 20:13Z one).
(e) Deploy cadence from the retained ledger: 12-13 18:38 → 12-16 17:31
→ 12-20 20:13 (2.5d, then 4.1d).
(f) The owner's Pixel 7 runs 26.12.3 = the index's current suggestion;
the notification for it already fired long ago. The phone gets the
next notification at the first deploy AFTER the buildserver verifies
26.12.19/26.12.22 — by the 26.12.3 precedent, days-scale.
NOT VERIFIABLE from outside: whether the buildserver builds for
26.12.19/26.12.22 have already run (our app is absent from every
monitor.f-droid.org stage page grepped: /builds, /builds/build,
/builds/publish, /builds/update, /builds/running — measured). If a
build FAILS on their side, the version never publishes and the reason
lives only in their logs. THE FALSIFIABLE TEST: after the next deploy,
re-run the diff grep — our package absent again ⇒ escalate with the
diff-file evidence (their forum/IRC, the maintainer, or our own update MR per
their template — the fdroid-submission skill covers the MR path).
The keep-old-releases
rule + Binaries: URLs are intact (all four recipe entries live).

---
---

## LATE SESSION ADDITION (2026-12-21 ~23:45 UTC) — THE GURUS' OWN CHAT
## SHIPPED + LIVE (793e15a, Web CI 50926395799 green, deployed +
## bundle-verified: support.ZIdFNwae.js carries all eight new strings).
## Built from the admin handoff HANDOFF-2026-12-21-web-gurus-own-chat.md +
## two owner orders: (1) TAB 1 is a full chat surface — its own input
## (agent cards are the send, r.56 unchanged) + the shared thread; the
## typed question posts with the confirmed turn (existing thread) or as
## the creation message (fresh thread — the create REQUIRES a body, api
## support.js:377-378; a cancelled fresh quote says plainly the message
## went to the human team); unsigned visitors get the real /account
## path on TAB 1; the "send your first message on the Human support
## tab" line + the "Anonymous — no sign-in" header are DEAD; the flow
## is PICK-THEN-ASK (owner copy verbatim: "Pick a Resident Guru, then
## ask your question below" — the Guru cards SELECT, the TAB-1 input
## has a real Send button, the Gurus sit SIDE BY SIDE killing the
## fresh-open scrollbar; r.56 intact — Send triggers the quote card);
## (2) the
## launcher icon swaps to SAGE /img/brand/sage.webp (owner journey,
## same evening: "the Elder icon" → "Colonel Su, until dedicated
## persona graphics" → final: "just change to Sage, NOT The Elder";
## chat bubble otherwise, image-failure fallback to the bubble) and an
## empty GURU
## balance (verbatim zero string off the quote wire, ZERO_USD_RE —
## never parsed, §4.1-F2) surfaces the /guru top-up CTA (r.72 verified:
## /guru carries ONLY the crypto whitelabel rail). Gates: vitest
## 324/324 (18 support tests: 13 parity + 5 new), astro check 0 errors,
## styling gate OK. The reply to the admin lane:
## docs/HANDOFF-2026-12-21-REPLY-web-gurus-own-chat.md.

## /SCAN, TWO OWNER ORDERS — SHIPPED + DEPLOYED + LIVE-VERIFIED
## (2026-12-22, 7536564, Web CI 50953616897 — cancelled once per the
## two-runner collision discipline while the api lane's run 50951930794
## finished, then rerun green 5m01s). (1) THE BUSY ALERT: the
## device-busy error (another tab/program holds the USB interface) is a
## STOP-EVERYTHING full-screen overlay — page-tint 70% + backdrop-blur,
## centered card (role=alertdialog, aria-modal), "Device is busy" +
## the adb devices / adb kill-server guidance in code chips, Esc /
## backdrop-tap / Got-it dismiss, focus moves into the dialog (desktop
## WebUSB only — no keyboard risk); the inline error box keeps the same
## message. CSS: .scan-alert-* in @layer components (z-60 — above the
## launcher). REFINED + LIVE-TESTED BY THE OWNER same day (0b5582c, Web
## CI 50957654103 green 4m08s, owner verdict: "PERFECT! WELL DONE!!"):
## the title carries the STOP emoji — "Device is busy 🛑" (owner pick
## over 🚫: halt-and-resolve, not permanent-prohibition; 🔒 explicitly
## avoided — "locked" is bootloader vocabulary in this product); BOTH
## CLI commands carry one-tap copy icons (clipboard write, ✓ icon +
## aria-label "Copied:" feedback, scan_copy_command beacon; blocked-
## clipboard fallback SELECTS the command text for Ctrl+C — the support
## code-row posture). The live test: adb held the Pixel 5 (server + a
## logcat stream), owner clicked Connect on the production page → the
## overlay fired as ordered.
## (2) STEP #4 READY TO ROOT (ROM catalog renumbered #5):
## a pure rootReadiness() core in src/lib/scan-report.ts drives the
## ok-tinted verdict panel — kinds: rooted (su/Magisk detected →
## "already rooted" + the /rootz CTA) / ready (bootloader unlocked →
## "READY TO ROOT ✓ ... immediately" + the rooting-guide CTA) /
## ready_after_unlock / toggle_off / toggle_unknown (locked: "can be
## rooted", the OEM-unlock toggle named, the guide-sourced WIPE warning)
## / unverified (bootloader unknown → honest NO root promise — "we never
## guess"). The scan_ready_root beacon carries the kind (funnel).
## Tests 331/331 (six readiness branches + overlay + the no-overlay
## negative; the busy test also pins the emoji, both copy labels, the
## clipboard write + done-state + the Ctrl+C fallback), astro check 0,
## styling OK, build green; live-verified in the deployed HTML (Ready
## to Root, #5, ready-panel) + bundle (all verdict strings, the
## alertdialog builder) + CSS (tint + blur live). Full brief:
## docs/HANDOFF-2026-12-22-SCAN-BUSY-ALERT-READY-TO-ROOT.md.

## /REWARDS — THE REFERRAL-TRACKING PAGE (owner order 2026-12-22,
## 1ca38d9, Web CI 50984949636 green 2m56s, LIVE ×6 locales). The
## /account Invite card links to it ("Track rewards"). The summary
## (invite code + lifetime referral_earned) rides the EXISTING account
## wire and works TODAY; the per-friend history rides the PROPOSED
## GET /v1/referrals/{n} — handoff to the API team:
## docs/HANDOFF-2026-12-22-API-REFERRAL-HISTORY-ROUTE.md (masked_account
## rows — NEVER the full number, the number IS the credential; milestone
## keys + credited µGURU as String; the API owns the key vocabulary —
## unknown keys render VERBATIM). Until their route answers 200 the
## section shows the honest "on its way" line — ZERO MOCK DATA; the day
## it goes live the rows fill in with zero web-side changes. Fail-closed
## no-code state (no card share button), µGURU formatter reused,
## referral_invite_copy beacon. LOCALIZED ×6 (rewards dicts en/zh/ru/
## ko/es/ar typed typeof en; LOCALIZED_ROUTES + DICTS registered; all 6
## URLs in the sitemap). Tests 339/339 (7 new).

## THE ACCOUNT-ENTRY RULING (owner, 2026-12-22, + two same-day
## clarifications) — SHIPPED + LIVE (b79214b, CI 50989208297; e26b9f9,
## CI 50990148708). /account IS THE ONLY ACCOUNT-NUMBER INPUT, "NO
## WHERE ELSE"; all other locations DISPLAY the value only. The pattern
## (every future page follows it — full brief:
## docs/HANDOFF-2026-12-22-ACCOUNT-ENTRY-RULING.md): non-/account pages
## render <input readonly disabled> PRE-POPULATED from the store
## (rma.guardian.account; rma.terminal/rma.harness keys stay read-only
## fallbacks) and every flow reads the STORE, never the field; no store
## → the honest /account note, zero fetch. Converted: /rewards (lookup
## form GONE — the page self-loads), /scan + /audit save panels (the
## /scan account MINT died with the ruling), /guardian, /harness,
## /terminal (typed-debounce auto-loads died; boot auto-load + Refresh
## remain), and /r (the bind form GONE — the CTA carries the code to
## /account?invite=<code>, account.ts strips the param + binds after
## the sanctioned sign-in, source redirect, five honest outcomes ×6).
## THE REFERRAL-HISTORY WIRE IS LIVE (api ff0ff44, GET /v1/referrals/{n},
## deployed 06:07Z): /rewards renders REAL rows now — the real r.79
## milestone slate (scan/monthly/guardian_pro/rootz_pro/rootz_lite —
## their as-built answered our rule-3 ask; their doc:
## docs/HANDOFF-2026-12-22-api-referral-history-route.md in the api
## repo), three-state null semantics (not reached / "credit pending" —
## their T+24h scan review or capped rows / credited amount + date),
## masked accounts only, µGURU strings. Tests 337/337, astro check 0,
## styling OK, build 942 pages, live-verified incl. the AR labels.
## SPACING FIX same day (09da87a, CI 50992133289): the owner caught the
## Copy-invite button flush against the balance card — the /account
## card's gap rides the earned line's mb-2, but this panel folded both
## values into .balance (no bottom margin) and the row had NO token.
## Fixed on the 8dp grid (row mt-2 + the display input mt-2 under its
## intro line). LESSON: when porting a panel, port the SPACING TOKENS
## with it — margins ride sibling elements, not the classes.
## THE COPY TOAST + THE HIDDEN-CLASS BUG (7f60ad5, CI 50994114418,
## owner order: "add a toast... otherwise there's no way to know if
## it even worked"): FOUR /rewards elements carried hidden as a
## TAILWIND CLASS while the script toggles the hidden ATTRIBUTE —
## display:none forever; the copy confirmation could NEVER appear and
## the tests stayed green because the FIXTURE had the attribute form
## (fixture/markup drift). Fixed to the /account attribute pattern +
## THE TOAST: .toast in @layer components (M3-snackbar pill, bottom-
## center, --animate-toast-in keyframe in @theme) + role=status +
## aria-live=polite, auto-dismiss 2.5 s, success → "Invite link
## copied.", clipboard-blocked → "Clipboard unavailable — the link is
## shown below." + the inline link (msgClipboard ×6). Tests 338/338
## incl. the auto-dismiss window under fake timers (bare setTimeout —
## window.setTimeout is happy-dom's own, unfaked). LESSON: the test
## PAGE fixture MUST mirror production markup byte-for-byte — a class-
## vs-attribute drift ships invisible UI behind green tests.

## THE ROOTZ UPSELL ON ALL GUIDES + ALL 837 DEVICE PAGES — SHIPPED
## + LIVE (42362ad, CI 50997087755; admin handoff
## docs/HANDOFF-2026-12-22-web-guides-rootz-upsell.md in the ADMIN repo —
## owner order: REMEMBER THE POINT IS TO UPSELL ONE OF OUR ROOTZ PLANS).
## ONE shared src/components/RootzUpsell.astro included by BOTH
## surfaces: mode=device (leads with the backup moment — the unlock
## factory-resets the phone; encrypted-on-device backups, LITE 72h /
## PRO 365d, 5 GB) and mode=guides (leads with the harness —
## open-model on-device AI, model families never named — + the r.82
## Guru line: agent-guided rooting burns zero GURU on an active plan).
## PRICES verified against the LIVE catalog + live /pricing BEFORE
## writing: Rootz LITE $2.00 / 30 days (the 2026-12-21 reprice from
## $2.50; the r.41 AGENTS note was STALE — rule 3 caught it), Rootz
## PRO $15.00 / 365 days. TIER caps, explicit decimals, dead words
## banned, CTA Upgrade → /pricing. NOT sold: done-for-you rooting
## (r.64 not built), SLA (forbidden), discounts (dead word). ZERO JS —
## links only (both surfaces ship ld+json only). Placements: device
## pages get the close-of-page panel + a Before-you-root backups
## pointer + a no-recovery Guru line (same-page #rootz-upsell
## anchors); the guides [...id] wrapper gets the end-of-guide
## callout. En-only today (guides/device routes not in
## LOCALIZED_ROUTES); if they localize, the copy moves to dicts and
## rides the typeof-en parity gate. Live-verified on all 3 guides +
## scout/redfin/blueline/panther/flame device pages. Tests 338/338,
## astro check 0, styling OK, build 942 pages (no new routes).

## THE GUIDE URL SPLIT + THE SEARCHABLE INDEX (owner ruling
## 2026-12-22, SHIPPED + LIVE 309da62, CI 51069756973): individual
## guides serve from /guide/<id> SINGULAR (the /device pattern) and
## /guides is the SEARCHABLE INDEX of ALL guides. _redirects carries
## the automatic one-way 301s (/guides/:id → /guide/:id incl. the .md
## agent endpoint; bare /guide → /guides). The index ships the FULL
## static card list (crawlable; the complete index renders without JS)
## PLUS the owner-sanctioned search filter (src/scripts/guides-index.ts
## — the JS exception on /guides is THIS ruling, recorded here like the
## landing-page exception; live title+description filtering, honest
## empty state, live count). Every internal reference re-pointed
## (scan-report CTAs, llms.txt, guide-markdown, scout frontmatter,
## Device.astro, what-is-rooting cross-link, content.config) + tests;
## the ai-surfaces route test maps singular URL → plural content dir.
## THE GUIDE MAKEOVER, non-art half (admin handoff
## HANDOFF-2026-12-22-web-guide-makeover.md): the derived step timeline
## ("The path" — accent chips from Astro headings on Step-N guides) +
## the plain TOC on conceptual guides + the .prose pre accent polish.
## THE ART HALF IS HELD ON THE NANOGPT TOP-UP (owner-gated): the
## per-guide OG/hero cards + the success graphic + og:image are BLOCKED
## — the account measured $0.0011 after the probe render drained it
## ($0.0359/render, ~$0.18 for the 5-card batch). The pipeline is
## COMMITTED AND READY: tools/assets/og-guide-batch.sh + the prompts +
## the manifest (same family as the device cards; the roster still
## lists gemini-3-pro-image-preview but the endpoint 400s — the batch
## runs the default google/gemini-nano-banana-3, probe-verified). The
## hero <img> + ogImage Base props + success-frame hunks are held out
## of the wrapper until the art exists (no 404ing <img> ever ships) —
## they re-apply the moment the top-up lands. Tests 341/341, astro
## check 0, styling OK, build 943 pages.
## THE FIVE-ORDER SHIP (owner, 2026-12-22 — 42915c1, CI 51082524268
## green 3m49s, every surface live-verified)

1. **Guide "The path" → "The Path, Step by Step" + the vertical
   timeline**: the old horizontal chip-wrap crowded 8 steps on mobile;
   now an accent rail runs down the left with every numbered node ON
   it (Title Case title per the order). Markup-only, zero JS.
2. **Rootz PRO carries Recommended alongside GA PRO** (the owner said
   "'Rootz — the Android AI Harness'" — the PRO tier got it, the GA
   PRO parallel; the full featured treatment: accent border + primary
   CTA + the chip). One-line flip if the owner meant both Rootz cards.
3. **Pricing card titles carry the tiers**: Rootz LITE / Rootz PRO /
   Guardian Angel LITE / Guardian Angel PRO, glossary-pure in ALL six
   locales; the LITE/PRO tag lines below the titles are GONE (the
   dict `level` field removed ×6).
4. **Every pricing feature list is text-left** (cards stay centered).
5. **The Upgrade CTAs funnel to the product pages — and the product
   pages now SELL**: pricing Rootz cards → /rootz, Guardian cards →
   /guardian-angel (the GA PRODUCT page — /guardian is the device-
   registry app page, not a sales surface), and BOTH product pages
   carry the SAME rails as /account (PayPal JS SDK v6 + the plan-time
   whitelabel crypto rail + one-tap coin chips + the shared
   DepositPanel) via the NEW shared component UpgradeRails.astro +
   driver src/scripts/plan-rails.ts — family-scoped (rootz_lite +
   rootz_pro on /rootz; monthly + guardian_pro on /guardian-angel).
   ACCOUNT-ENTRY RULING upheld: the account is DISPLAYED
   (readonly+disabled, prefilled from the store); no store → the
   honest sign-in line; every flow reads the store, no typed path.
   The PayPal return handler stays on /account (the api wires
   return_url there server-side — buyers are captured + confirmed
   there). New upgrade dict ×6 (three strings); the rails copy reuses
   the account + pay dictionaries verbatim. /account's own rails are
   UNTOUCHED (production-critical, test-pinned).

**LIVE BUG FOUND + FIXED IN THE SAME SHIP**: the pricing mark picker
compared `t.level === 'Lite'` against the dicts' `'LITE'` — never
matched, so the RETIRED raster Guardian badges rendered on ALL FOUR
cards live (caught during this build's read of Pricing.astro; the
picker now goes by product+position — halo1/halo2/su — and the inline
SVGs are back live).

**Gates**: plan-rails 11/11 (fixture mirrors the component markup
byte-for-byte — the toast lesson), suite 352/352, astro check 0,
styling OK, build 943 pages.

**THE OWNER FOLLOW-UPS, same day — ea20973 + e8b129c (CI 51089057193
green, live-verified):** (a) "WHAT HAPPENED TO THE GA GRAPHICS / the
cards look completely mis-aligned" — root cause: the 12-17 makeover
retired the raster GA badges for 56px inline SVG shields, but the
'Lite'/'LITE' case bug kept the RETIRED 256px rasters rendering until
the five-order fix restored the SVGs — 56px shields next to Colonel
Su's 256px imgs = the misalignment the owner saw. FIXED PER THE OWNER
ORDER ("generate NEW graphics, but the cards MUST be symmetrical"):
**guardian-card-{lite,pro}.webp** — NEW canon art generated on the
MEDIA team's dedicated NanoGPT account (green robot, ONE golden halo
LITE / TWO stacked halos PRO, navy bg, 512x512 webp q92 = the Colonel
Su card spec, OCR text-free) — and ALL FOUR pricing cards now render
the SAME `<img class="app-badge">` at the same 256px: same element,
same size, same margins. Alts rewritten x6. (b) The feature rows got
the HANGING INDENT the owner asked for ("line-wraps INDENTED so they
align better"): absolute checkmark + pl-[1.6rem] text — wrapped lines
align under the text start (the Guardian page's own tier-card
pattern), 20 rows live. The svg tier-mark branches are GONE from
Pricing.astro (mark picked by dict badge path now). NOTE: the first
push of this ship (ea20973) was a PARTIAL COMMIT — a bad git-add
pathspec dropped the art + component; web.yml's cancel-in-progress
concurrency killed its run before any deploy, the completing push
(e8b129c) superseded it — logged in VIOLATIONS.md with the new
post-commit completeness gate.

**ROUND 3, same day — d3f260e (CI 51092841610 green, live-verified):**
(a) "ROOTZ LITE IS HIGHER" — the owner blamed the Recommended tag, but
the real cause was the GLOBAL STACKED-PANEL MARGIN: `.panel + .panel`
carries mt-[1.25rem], and INSIDE a grid it lands on every card after
the first — Rootz PRO, GA LITE and GA PRO each got 20px of top margin
in their grid cells while card 1 (Rootz LITE) had none. The structural
override (`.tier-grid .panel + .panel { mt-0 }`) has existed since the
tier-grid rule was written; the pricing grid simply never carried the
class. FIX: the grid now rides `tier-grid` — all four cards
top-aligned identically, zero new CSS. LAW: any grid of `.panel`s must
carry `tier-grid`, `steps-grid`, or `dl-grid` or the sibling margin will
stagger it. (b) BOTH WALLS OF TEXT REFORMATTED (owner order): the pricing hero
lede is now `ledeLines` — three short stacked lines ×6 locales; the
footnote is now `footnotePoints` — a left-aligned list of five short
hanging-indent bullet rows ×6 (the feature-row pattern). The stale
"card checkout runs on the account page" sentence was corrected inside
the reformat: checkout runs on the Rootz, Guardian Angel, and account
pages (true since the rails-everywhere ship this morning).

## THE ART IS IN — SHIPPED + LIVE (fd4da76, CI 51073996897, owner
## ruling: use the MEDIA team's DEDICATED NanoGPT account, "theirs is
## DEDICATED for this purpose"). 5 cards (4 guides + the ROOTED.
## success frame) via the committed batch — 4 OCR-OK first render, the
## success card OCR-FLAGGED then cleared on a re-render (the flagged
## original kept as a raw source); ~$0.215 total, ALL on the media
## account (the web lane's own key stays drained, $0.0011). THE KEY
## PATH (rule 11 compliant): gen-image.py reads NANOGPT_API_KEY from
## the process env BEFORE the auth.json store; the launcher pipes the
## key straight from apecsdev ~/.config/rootmyandroid/nanogpt.env —
## never copied to this workstation, never in git. THE WIRING, all
## live-verified: per-guide og:image into Base (guides shipped none
## before), the hero card under the title on every guide, the success
## frame before the upsell on procedure guides, thumbnails on the
## /guides index cards. NEW-GUIDE LAW henceforth: every new guide
## ships WITH its card (one og-batch-guides.txt manifest line + the
## resumable batch) — no guide page ever renders a 404ing <img>.

## FOUR MORE OWNER ORDERS ON THE SUPPORT SURFACE — SHIPPED + DEPLOYED
## + LIVE-VERIFIED (2026-12-22, f1f48ed, Web CI 50960234740 green
## 3m24s, owner verdict on READY TO ROOT: "YOU DID AN AMAZING JOB"):
## (1) THE RESIDENT-GURU CTA: the /scan READY TO ROOT verdict carries
## "Ask a Resident Guru" beside the guide CTA — support.ts exposes
## window.rmaOpenGurus() (opens the drawer + lands TAB 1, the automated
## lane); scan_ready_root_guru beacon rides the click. (2) THE × IS
## BIGGER: 2.5rem round hit area, 1.7rem glyph, hover fill + focus
## ring. (3) THE HEADER reads "24x7 Support Center" (amends the
## same-day plain-Support word). (4) THE INTRO GREETING CENTERS
## VERTICALLY in the tall drawer (.support-greeting my-auto =
## margin-block:auto; the greeting is removed on first message so real
## threads are unaffected). Tests 332/332 (rmaOpenGurus drawer+TAB-1
## landing, the CTA click-through, the greeting class pin, both title
## asserts).

## THE WIDGET REWORK — SHIPPED + DEPLOYED + LIVE-VERIFIED (2026-12-22,
## e6d6cfa, Web CI 50943798416 green 3m12s; owner verdict: "PERFECT!";
## full brief: docs/HANDOFF-2026-12-22-WIDGET-REWORK.md). Three owner
## orders, one package: (1) THE CONSOLE DOCK — the support panel is now a
## full-height right drawer (100dvh, w-min(24rem,100vw)) that PUSHES the
## page body (margin-right transition) — DevTools-style; mobile = a
## full-screen sheet with safe-area bottom padding; NO auto-focus on open
## (mobile-friendly ruling); the panel never hides, open = translate class
## + body.dock class. (2) THE DE-CLUTTER — static header title (tabs
## carry the surface), default-state notes SILENT (placeholder carries the
## pick hint), Guru cards single-line (captions dead), stateful "Ask
## Sage" Send button, the save-code hex wall replaced by a one-line
## pointer at the persistent code row, the thread grows flex-1, the
## email nudge NEVER fires while a Guru answer is the newest message
## (amends the 2026-11-08 ruling) nor mid-turn. (3) NO CONFIRMATION GATE
## (amends r.56, owner 2026-12-22): "JUST SHOW THE GURU BALANCE IN THE
## CHAT ALONG WITH THE COST OF THE RESPONSES... THE USER CAN MONITOR FOR
## THEMSELVES" — Send = the question posts + the turn fires, zero
## interstitials; the GURU balance rides the header (verbatim string off
## the never-charging quote wire, refreshed after each completed turn);
## the per-response receipt (verbatim charge) is the primary transparency
## (un-quieted); the 402 shows requiredUsd/balanceUsd + the /guru link.
## The silent quote probe stays (mode collapse r.85 + zero-CTA + balance).
## Tests: 19 in the support suite (the quote-card tests became direct-
## fire + 402 + balance-header tests). Live-verified in the deployed
## bundle: the dock CSS + body-push rule, the dock class wiring, the
## placeholder, the Ask-${name} button, the GURU-balance header, the
## one-line save-code, the went-to-team note, the static header. OPEN:
## the api-lane ask (display-formatted chargeUsd — the 8-decimal
## receipt), the owner's on-device mobile eyeball, the ar-page RTL
## visual pass.

## SESSION STATE 2026-12-21 — END (the localization-to-release
## session). READ docs/HANDOFF-2026-12-21-SESSION-END.md FIRST — it is
## the complete close-out; docs/HANDOFF-2026-12-21-RELEASE-TASK.md
## §EXECUTION RECORD carries the release detail.

**The standing state: v26.12.23 is CUT + MR !63475 "Update Root My
Android to 26.12.23" is OPEN, FULLY GREEN (pipeline 3230329674,
all 9 jobs incl. the fdroid build source-build + byte-compare;
branch @ c4104927f5 after the one-line rewritemeta fix, proven
locally first) and AWAITING MAINTAINER APPROVAL**
(https://gitlab.com/fdroid/fdroiddata/-/merge_requests/63475;
the bot race was WON — upstream master had no 26.12.23 when the
MR opened). Per the owner ruling: WAIT. Never
merge, never edit the description, never touch labels. The watch
queue: (1) the MR pipeline (fdroid build byte-compare) + review;
(2) the bot residual race — the checkupdates bot may still append
26.12.23 to master while the MR is open (!62803 precedent: closed
as redundant; if it happens, record it and keep watching — after
merge the bot goes idle on CurrentVersion 26.12.23); (3) the
deploy tripwire: next index deploy ~12-23/24 → the entry.json diff
probe — our package appears ⇒ published (the owner's Pixel 7 gets
the notification), absent again ⇒ escalate with the measured
timeline (26.12.3 precedent: 3.4 days append→index; 19/22 appended
12-20/12-21, awaiting their buildserver per publish.py:367-386).
Release facts: tag v26.12.23 @ 2f4f946; fdroid asset sha256
0dbe8f6eecb440acef7cadacc48afc31bb0bc3a03d1e9052356ff685a371b089
(14,441,670 B; Binaries URL 200); 13a preflight PASSED (scanner
ERROR 0, recipe cedb54e2…). The RTL glyph audit PASSED live on
redfin before the tag (f40941b: ar ‹ chevrons + › back at the right
edge, en parity intact; the ◂ dir marker jest-pinned, SAF lane needs
the holder's finger). Gates: tsc 0 · jest 140/140 · eslint 0 ·
gate-10 91/0. redfin: English, 26.12.23 build. Then: DiSoRcc's four
hooks (issue #21), DE+ES web dictionaries, the M3 visual pass.

**OWNER RULING (verbatim): "i want us to NOT USE THE BOT ON THE NEXT
RELEASE AND GO THROUGH A MERGE REQUEST, THAT WE WAIT TO GET APPROVED!
I CAN'T AFFORD TO JUST KEEP DOING TRIAL AND ERROR. WHEN YOU ARE READY
CUT THE NEXT RELEASE AND PROCEED"** — the sequence: (1) resolve the
RTL glyph-audit gate (the standing rule: no RTL ships before the audit
— either run it on redfin + fix trivial direction-glyph issues, or get
the owner's explicit ship-as-is sign-off); (2) cut v26.12.23
(versionCode 20261223 — 21 + 22 exist; bump mirrors c92c7d5: build.gradle
+ en-US/es-ES changelogs; local gates tsc/jest 136/eslint/gate-10;
push master in a quiet window; tag v26.12.23 → android.yml auto-builds
the release, fdroid asset MUST be app-fdroid-release.apk); (3) the
fdroiddata update MR per the fdroid-submission skill (fetch upstream,
compose from the bot's 22fb7ea977 26.12.3 format, 13a preflight —
scanner ERROR count 0, branch locally + push SSH to the fork, MR via
the FORK API 89251913 → target 36528, update-MR description with the
localization story + proactive telemetry disclosure); (4) **WAIT FOR
APPROVAL — never merge, never edit after posting; the session ENDS in
the wait state.** THE BOT RACE IS REAL: !62803 (our 26.12.17 update
MR, 12-18) was closed not merged the same day the bot appended 17
itself — push the MR promptly after the tag. After merge, publish
still needs THEIR buildserver source-build + binary comparison
(publish.py:367-386) + the next index deploy (cadence 2.5–4d; the
26.12.3 precedent: 3.4 days append→index) — probe with the entry.json
diff grep. The owner's PIXEL 7 (the F-Droid phone, runs v26.12.3)
gets the notification only when the index carries something newer;
redfin (Pixel 5, dev phone) is back to English, running the
26.12.22+i18n build (sha 2f8d3c3c…).

## SESSION STATE 2026-12-20 (LATE) — THE E2E MISSION 100% CLOSED + THE ACCOUNT REDESIGN; PayPal beta-drift fixed live; the unit system re-proven

**Read docs/HANDOFF-2026-12-20-ACCOUNT-REDESIGN-SESSION.md FIRST — it
carries every design ruling from this session (the GURU/Plan split, the
sheet pattern, the tab removal, r.16) that a future agent MUST honor.**

- **The AI-turns phase ran — the E2E mission is fully complete:**
  conversation 13f05f21…, Sage quote $0.000465 (assisted — rootz_pro
  correctly does NOT flip agentMode), the turn complete in ~4 s (BE-1's
  NanoGPT rail is LIVE), receipt $0.00049868 → 499 µGURU, ledger
  1337000 → 1336501 BYTE-EXACT. The quote-cap exceed (+7.3% over the
  "maximum") went to the api lane as a handoff; they locked
  ACTUAL-COST CHARGING + ESTIMATE LANGUAGE — our widget + /guru copy
  swept to estimate language (×4 locales; zero cap-promises left).
- **THE AGENT-BILLING RULING, FINAL (re-ruled same night):** ANY active
  plan (Guardian Lite/Pro, Rootz Lite/Pro) × rooting/un-rooting topic =
  $0.00 covered on BOTH surfaces (chat + automated rail); everything
  else GURU-billed, no-plan included. The interim "ONLY ROOTZ
  LITE/PRO" reading is superseded (preserved in the handoff history);
  their cb5ad1e lock + lexicon classifier (fail-closed → billed,
  quote+run parity, covered:true|false wire) matches our amended
  handoff. Our r.85 widget rework waits for their wire.
- **The app Account surface REDESIGNED (3 owner-review rounds):** the
  GURU-wallet/Plan-time SPLIT (formatGuruUsd — the exact USD mirror;
  Current plan + Time remaining labeled rows), Plans = compact rows +
  M3 bottom-sheet details (chevron affordance), storage row deleted
  (a strict duplicate of Backups' StatFs panel), Create-new-account
  CONFIRM-GATED (the owner hit an instant no-confirmation wipe — the
  incident that produced the gate), the direct 16-digit re-entry
  field (only when no account is stored).
- **THE ACCOUNT TAB IS REMOVED (owner-ruled; amends the 2026-11-29
  4-tab hub ruling):** 3-tab bar (Scan · Device · Files); the profile
  modal absorbs Invite/Backups/Devices; Device-hub deep links open
  the modal. r.16 truthful-fdroid SHIPPED (the REAL chip + REAL
  panels on fdroid; the 11-13 mock-chip hide is superseded) — then
  **SUPERSEDED SAME NIGHT by the FLAVOR CONVERGENCE ruling (see
  AGENTS.md payments section): the fdroid flavor gates NOTHING —
  Create-new-account, the Plans catalog, PRO badges and the shared
  subtitle render on BOTH builds; the "no billing UI" note is
  deleted; only the build-variant name + the analytics flavor label
  differ. Verified against F-Droid's live pages: zero paid/paying
  prohibitions in their Inclusion Policy. Anti-resurface law in
  AGENTS.md: no feature may ever be forked by flavor again.
  Shipped as v26.12.21.
- **PayPal v6 beta drift FIXED LIVE:** the moving web-sdk renamed
  createInstance's key client-id → clientId overnight (owner's live
  probe: SdkInitError; the bundle: clientId ×36, client-id ×0); the
  bare session await gained the failure banner. /account now REMEMBERS
  the account number (was one-way localStorage; auto-lookup via a
  cancelable synthetic submit event — requestSubmit is absent from the
  pinned DOM lib types, run 50599339146, revert-first per 13e).
- **Rule-15 scrub (owner order):** the account-model inspiration
  source's name removed from 14 live surfaces (app UI, home+guardian
  FAQs ×4 locales, /agents, support.ts, llms-txt); fastlane was clean;
  the internal-record mentions remain, owner call pending.
- **The µGURU unit system re-proven under owner challenge:** 1 µGURU =
  0.000001 GURU = $0.000001 = 1,000 nUSD; pricing nano (token prices
  sub-micro), ledger micro. The assistant's "~0.81 left" (a 1000×
  unit blunder) is accountability-review material.
- **API-team closures:** knowledge-base injection (gated), quote +
  billing contracts locked, GlitchTip timer fix + F12 gate CLEARED
  (the /v1/telemetry tunnel is LIVE — our web crash lane active
  end-to-end), runner rescued, queued-command co-sign delivered.
- **THE IN-APP UPDATER SHIPPED LIVE (owner orders 2026-12-20 late):
  consent-first bottom sheet** (24h-gated cold-start check against
  GitHub releases/latest; tag -> versionCode via the rule-10 date
  parse; Upgrade Now = download + package/pinned-upload-signer/
  newer-versionCode verify + the OS installer's own sheet — NEVER
  silent, F-Droid-policy-compliant opt-in verified live), **Skip this
  version** (permanent per versionCode; backdrop/slide dismiss only
  snoozes — owner-confirmed three-way), **About panel** in the profile
  modal (version line + manual "Check for updates" — the owner-approved
  "later" home; a Device-hub twin was offered and remains a 5-line
  option). Play-installed builds never prompt (install SOURCE, not
  flavor). **Proven end-to-end on redfin the same night:** sheet ->
  download -> verify -> OS installer -> Play Protect "Harmful app
  blocked" (first time Protect ever saw our signature — the app has
  never shipped via Play; screenshot /tmp/playprotect-harmful-blocked.png)
  -> owner tapped "Install anyway" -> 26.12.22 running. v26.12.22
  released (f3a935b) with the updater + the always-visible account-switch
  field (owner: "worked PERFECTLY!!") + the Plans-row fix.
- **THE PLAY PROTECT PRE-WARN (owner ruling 2026-12-20):** the update
  sheet carries an honest scanner-warning line ("even 'This app may be
  harmful' — tap 'Install anyway' to continue") to prepare users.
  REMOVAL CONDITION (owner): delete the pre-warn AFTER the Play Store
  deployment retires the Protect screen. The Play publishing lane is
  owner-ruled "SOONER than later" — it also teaches Protect our
  signature for every sideload/F-Droid user.
- **THE WEB LANE'S EVENING TRAIN (post-release, all CI-green +
  LIVE-verified):** (1) the /harness r.102 gating copy (ee3660f — both
  dead 2026-11-26 "heartbeat is free" citations replaced, gating FAQ,
  402 plan_required its own state + /pricing CTA, 404-only fallback,
  /pricing carries the Harness in all four locales; live recipes
  `curl -sL` — "heartbeat is free" 0, "Rootz Lite or Rootz Pro" 5,
  "On-device AI" 4). (2) The /scan owner adjustments, then REWORKED
  to the final automatic-account ruling the same night (fa8d837 +
  8a6c726 + a82539a + d4bd576): the account field is NEVER empty —
  stored prefill OR a freshly API-minted number THE MOMENT the scan
  completes, NO "Create your account" button (owner: the scan is THE
  recommended way to get an account; /account is the manual
  alternative), the number shown + a "Created a new account for you"
  line; "Step #N · Title Case" headings with the #N doubled +
  primary (.step-num); ONE ROM-catalog surface (the Next-steps
  duplicate removed); "What the scan does" as bullet lists. LIVE BUG
  fixed (owner-caught): the API returns account_number
  space-formatted — the mint's bare-16 test rejected every successful
  mint; now digit-normalized, displayed 4-4-4-4, stored bare (the
  shared-key writers on account.ts/app-detail.ts normalized the same
  night). (3) **THE M3 MIGRATION (7f5530e, owner order via the
  admin handoff docs/HANDOFF-2026-12-20-web-m3-tailwind.md)** — the
  site rides the app's M3 system: full m3Dark/m3Light role set verbatim
  from packages/shared/src/theme.ts under canonical names, legacy
  tokens aliased (page->surface, raise->surface-container,
  line->outline-variant, accent->primary — the BLUE RETIRES, ok->
  primary, danger->error, *-ink->on-container pairs) so every utility
  followed with ZERO markup churn; the r.14 ladder re-derived as
  on-surface-variant stepped toward on-surface (never darker greys);
  M3 type + shape scale tokens; .btn tonal / .btn-primary filled /
  4px text fields / on-error badge pair / focus-visible outlines.
  Live CSS verification: #96d5a6 in, #3d9df2 GONE, ladder hexes exact,
  both themes green. Docs: the full execution record is
  docs/HANDOFF-2026-12-20-WEB-LANE-M3-EXECUTION.md.
- **APP LANE, 2026-12-21 early hours — TWO admin-lane handoffs executed
  same-session.** (1) **The relay pair-loop fix** (handoff
  HANDOFF-2026-12-21-app-relay-pairing-loop.md; the visitor's endless
  "disconnect and retry" loop): postJson classified only 403/409 —
  402/404-pair/429 all fell into Retry, so PERMANENT refusals looped
  forever (2,356 not-found + 1,969 rate-limit + 136 plan-less events in
  48h). Fixed: the classification lives in the fixture-tested pure
  classifyRelayPost (RelayPostTest, 14 fixtures keyed to the api's real
  bodies); 402 parks with a needs-Rootz-Lite-or-Pro message, the pair
  call's 404 parks with a check-your-16-digit-number message, 429 keeps
  retrying but surfaces AND respects the server's retry_after
  (scheduleRetry minDelayMs floor); the setup card no longer tells
  parked users to disconnect-and-retry (the parked branch points at the
  daemon status line). Shipped as **rootz 26.12.21** (the rolling
  prerelease APK; commits 60966fe/6248bf9/753b571; rootz.yml green;
  reply: docs/HANDOFF-2026-12-21-REPLY-app-relay-pairing-loop.md).
  (2) **The F-Droid all-unknown scan bug** (priority handoff, owner
  order "IMMEDIATELY"; tracked as GitHub issue #19): the honesty
  contract + classified getpropError wire (d833a6c) were already in
  tags v26.12.20+; the scan_error telemetry wire landed (f71c1e6,
  ScanScreen onScanFailedRead -> sink.record('scan_error', reason) —
  the api collector accepts the name, no contract change); the ask-1
  logcat session ran on redfin with the v26.12.22 FDROID-flavor APK
  (sha 8e3c561f…, pm install -r swap) — **NO REPRO: full real
  values, zero unknown rows, zero exec errors** (both admin suspects —
  flavor diff, targetSdk-36 exec — tested negative on real hardware).
  Owner correction (2026-12-21): the reporter runs v26.12.3, the most
  recent version actually DEPLOYED on F-Droid — but git diff
  v26.12.3..v26.12.22 over the scan path shows the exec mechanics
  BYTE-IDENTICAL (same ProcessBuilder getprop, same 5000 ms timeout;
  the only delta is the honesty fix itself), so the session exercised
  his exact exec code; his failure fired on his device. THE OWNER
  SAID YES to the bytes-level test — the 26.12.3 fdroid APK (sha
  8bb3a972…, the exact F-Droid-served bytes) ran on redfin after the
  confirmed uninstall: **FULL REAL VALUES, NO REPRO** — closed three
  ways (26.12.22 flavor clean, 26.12.3 bytes clean, exec path
  identical); his device/OS build is the remaining unknown. The phone
  was restored (26.12.22 appstore, account re-entered, balance +
  plan live); the accidental second uninstall during cleanup is in
  VIOLATIONS.md with its no-destructive-commands-in-compound-blocks
  gate;
  the reporter's failure is device-specific and his model is unknown
  (asked via the admin lane); the honest-failure reason string IS the
  diagnostic instrument on his next scan. The F-Droid append (bot
  watch, MR lane if stalled) is the last mile to reach him. Reply:
  docs/HANDOFF-2026-12-21-REPLY-fdroid-scan-bug.md. Incidents logged
  in docs/VIOLATIONS.md: the rootz nested-class leftover (a
  replacement left the old declaration behind — gate: grep the old
  site after any declaration move; twice in one night with the web.yml
  orphan).
- **THE PAYMENT-RAIL EVENING (2026-12-21 early hours, owner-verified):
  "both rails failing" was TWO DIFFERENT THINGS, neither what it
  looked like.** CRYPTO: the rail is healthy — a live matrix (fresh
  account, real checkouts) proved btc/ltc/xmr-at-$5 all create real
  payments; DASH is refused by NOWPayments outright (pair broken at
  every price — the API team owns that relationship, handoff
  docs/HANDOFF-2026-12-20-api-crypto-dash-pair.md) and XMR below the
  per-pair MINIMUM fails at $2.50 (the owner's own deduction,
  confirmed: rootz_lite+xmr FAIL / monthly+xmr OK / rootz_lite+btc OK).
  Shipped: one-tap coin chips (BTC/XMR/ZEC/BCH/DASH/LTC, i18n x4) +
  the search input for every other coin; the "Complete your payment"
  panel CLEARS on coin or plan change (owner order); honest 502 copy
  ("that coin may be temporarily unavailable"); the dynamic per-plan
  chips (owner directive) wait on the api lane surfacing per-pair
  minimums — no client-side guesses. PAYPAL: the popup diagnosis
  above (3P-cookie session block) + the redirect fix + capture-on-
  return — **owner-verified working end-to-end** ("PayPal working
  now!"). The old placeholder example 'dash' steered the owner into
  the one broken coin — replaced everywhere with btc/usdttrc20
  examples.
- **THE WEB-RUNNER WEDGE, PERMANENTLY FIXED (2026-12-21):** three
  measured wedges (two 35-min deploy-job hangs + one 20-min dispatch
  grind) all inside `actions/setup-node@v7` — its nodejs.org manifest
  fetch hangs indefinitely on the webhost VM's degraded egress, even
  with the toolchain cached AND the version exact-pinned (v7 fetches
  regardless). web.yml now pins the runner's cached node directly
  (`RUNNER_TOOL_CACHE/node/22.24.0/x64/bin` >> GITHUB_PATH — zero
  network, zero resolution; the dispatch run went green in ~2 MINUTES
  vs the 12-17 min norm). web.yml also gained `workflow_dispatch`
  (the sanctioned post-wedge recovery — runs the FULL gate on master
  incl. the deploy, whose `if` now takes dispatch runs too; a
  workflow-only push is paths-ignored/silent by design, so the dispatch
  is how a fixed workflow gets exercised without manufacturing a code
  change). Ops recipe: wedge suspected -> ps the VM for
  setup/index.js + flatlined CPU time -> cancel the run ->
  `gh workflow run web.yml --ref master`.
- **Runner ops note (the harness-gating deploy):** the webhost VM ran
  the web deploy WHILE the api repo's runner was mid-job on the same
  box — the deploy step looked hung for ~40 min ("steps pending") but
  the processes proved it LIVE (Runner.Worker executing wrangler);
  it completed green. The VM carries BOTH runner services — slow ≠
  dead; check `ps aux | grep Runner` before declaring a runner down.
- **Gates at end:** jest 115/115, tsc clean, eslint 0 errors, gate-10
  87/0; android.yml green at v26.12.22 (both APKs on the release; the
  F-Droid recipe gate green — the bot will append v26.12.22 as the
  newest tag, skipping .20/.21, both cumulative supersets); web CI
  green on the final head. Open: the fdroid swap-install smoke, the
  F-Droid bot append (their cycle), the accountability review, the
  internal-record scrub call, the owner's M3 visual pass (both themes),
  the admin lane's "fix shipped" reply (waits on the F-Droid store).

## SESSION STATE 2026-12-20 — RELEASE-CUT NIGHT: v26.12.20 CUT + LIVE; module rolled; the E2E train DONE; the discipline block LANDED

**Read docs/HANDOFF-2026-12-20-RELEASE-CUT-SESSION.md FIRST — the full
record + the open-item queue.** Post-launch-gap session, owner-mission
complete:

1. **The relay blocker was a stale marriage, not a dropped device row** —
   the daemon was married since 11-28 to an abandoned account while grants
   landed on the current one. Fresh-identity re-pair: device
   `aa95e62b5fcf916a…` (old `4a53a0d1…` row abandoned); E2E probe
   `uid=0(root)` through production.
2. **The account-switch wave SHIPPED, all three surfaces**: rootzd
   `account <16 digits>` op (pair-first-then-commit, archive-never-delete,
   DESTRUCTIVE-class, never relay-approvable), Rootz APK Switch flow
   (RelayIdentity.archiveForSwitch), main-app Device-hub Relay lanes panel
   (RootzdLaneModule, marriage visible + mismatch warning). Verified live
   on redfin both paths: the honest no-op `already paired to this account
   — nothing to switch`.
3. **v26.12.20 RELEASED** (tag `5d4fca8`, android.yml green, both APKs on
   the release — fdroid asset sha256 `b3c23b3d…`); carries the scan
   honesty fix (the 10-day F-Droid all-unknown report — reason wire +
   honest failure state), the share sheet with the live
   `/r/<referral-code>` link (chooser-verified on-device), the Relay lanes
   panel, the widget "Resident Gurus" rename + the 24-hour human-reply
   note (deployed LIVE).
4. **rootzd module v26.12.20/11 BUILT + PUBLISHED + ROLLED + VERIFIED** on
   redfin (zip sha256 `9ebef8f0…`): carries the account op + the
   command-rail canonical-form gate (the CO-SIGN guard-finding fix —
   backslash/control-byte lines refused on FORM before the guard;
   rail-only, interactive fall-through preserved). fdroid-gate on the tag
   fixed (namecheap runner lacked python3-venv; rerun GREEN).
5. **F-Droid: the BOT lane (owner ruling — no MR; the bot beat our 62803
   last cycle).** The bot appends newest-only (~daily pass; 26.12.9 and
   26.12.19 are skipped forever — fine, every release is a cumulative
   superset); store arrival 1–3 days on their build+deploy cycles.
   **TRAP for the admin lane: the reporter's "fix shipped" reply waits
   until the STORE serves 26.12.20 — the next deploy may serve 26.12.17
   first (it lacks the scan fix).**
6. **AGENT DISCIPLINE — the owner's five hard blocks are NOW GLOBAL LAW**:
   Pi-harness AGENTS.md §9 (9.1 PRIORITY LOCK, 9.2 HOLDS ARE TOTAL, 9.3
   PREPARATION IS ACTION, 9.4 ANSWER FIRST, 9.5 NO INVENTED ESTIMATES —
   owner order 2026-12-20). They bind every lane and session.
7. **AI-turns phase READY**: account carries Rootz PRO ×365d; test GURU
   balance adjusted to 1.337 (owner, 2026-12-20 — was 100, "too much for
   testing"); relay lane up (`aa95e62b…`), heartbeat live.

**Open**: webhost runner DEAD (infra — the version-bump Web CI died
mid-job after tests passed; restart + rerun when the owner re-opens web
work); fdroid-flavor APK smoke (appstore flavor smoked — fdroid flavor
optional, phone window permitting); bot watch; the api-lane live rail
FORM probe (one mangled line via queueDeviceRun → must complete
refused-form); the owner's accountability review.

## SESSION STATE 2026-12-20 — LAUNCH DAY: the web lane is 100% SHIPPED + DEPLOYED; the api lane is mid-CI; ONE commit sits local

**Read docs/HANDOFF-2026-12-20-SESSION-END.md FIRST — the full session
record + the post-deploy checklist.**

The web lane shipped everything in ONE CI cycle (run 50540057938, GREEN,
DEPLOYED — commit 0516b78): the r.72 card-rail sweep + the r.81/r.87
completion fixes (live-verified incl. the zh/ru/ko voucher words the
12-17 sweep missed); the mode-aware widget (r.85 — AUTOMATED collapses
the picker to system-only Sage with plan-covered $0.00 copy, ASSISTED
keeps both agents per r.82); the /r/{code} referral deep-link (_redirects
rewrite + bind form, noindex) + Invite cards (web /account + the app's
self-fetching InvitePanel); the r.78 backup countdown CTA + FOSS copy
(guardian + pricing dicts ×4 + the app's BackupsPanels); the /account
CRYPTO ENTRY (plan-time whitelabel rail — createPlanCryptoCheckout → the
shared DepositPanel; live now, answers honestly until the api deploy
activates the route); the /scan SAVE SIGNAL (explicit opt-in saveAudit,
audit_type 'device', FREE for all accounts per r.46 — the earlier
"any-Guardian 402" note in this line was the never-built gates-addendum
expectation, WRONG: the live 201-charged:0 + the api lane's source read
at src/index.js:22 proved the exemption 2026-12-20; owner ruling A keeps
saves free — they are the account-creation + referral-milestone step;
stable derived device id);
the app's PLAN_CATALOG r.41 price fix (Guardian Pro was still $15/30d —
DEAD price) + the r.15 plain-text top-up (the tappable payment link
died); the µGURU formatter (lib/micro-usd, fixture-tested ×3).

**API lane state at session end:** their 5-commit wave PUSHED; their CI run
on c9232a5 FAILED, the follow-up (c29bdd9) was IN PROGRESS — the CI window
is theirs until green + deployed. Contracts live in two docs: their
HANDOFF-2026-12-20-api-to-web-launch.md + our launch map
HANDOFF-2026-12-19-LAUNCH-MAP-AND-UNBLOCKS.md (the full dependency chain,
the command-consumer handoff for the harness lane, the owner-only
actions).

**SHIPPED + DEPLOYED + LIVE-VERIFIED (same night, the owner's
no-hold order):** the truthful-fdroid verbiage (68f1381) is LIVE; the
/api 13-tool map is LIVE (verify_feature retired by the api lane —
count 14→13, f47092b, verified with curl -L); the /account crypto
entry + the /scan save panel + the /r rewrite are LIVE and were
re-probed end-to-end against the api lane's real routes (fresh test
account → real rootz_lite/LTC checkout 5427525239, DepositData shape
exact; device-audit save ok:true charged:0 r.46; the account input
strips spaces client-side). The **v26.12.19 APP RELEASE IS
PUBLISHED** (version bump c92c7d5, android.yml green, tag cut at
c92c7d5, both APKs on the release incl. app-fdroid-release.apk — the
F-Droid recipe's Binaries name; their bot appends on their cycle).
The **HARNESS CONSUMER IS LANDED GREEN** (a11c481 — the device half
of the AUTOMATED run→verify loop: claims pending_commands on the 60s
heartbeat, guard-first fail-closed, SAFE-only one-shot exec, gated
verbs refused-and-reported for the holder, plan prose never executes,
POST /v1/relay/commands/complete, audit-logged, 20 fixture tests;
landed through a red→revert→fix→re-land loop — two incidents logged
in docs/VIOLATIONS.md: the u64 cast + the revert --no-commit staging
miss; the runner compile is the ONLY rustc gate, no local rustc
exists). The NanoGPT top-up is owner-ruled DEFERRED (no top-up until
live users drain it).

**Remaining (none CI-blocking, none code):** (1) the api lane's
in-flight run deploys the owner's two prompt copy changes (Sage's
greeting 'Hi, I'm Sage — your Root My Android agent.' + The Elder's
'senior' identity) — committed to their repo under the owner's direct
same-task order (rule-9 suspension), pushes 2fe5249 + 0fe5139, one
load-flake rerun in flight; (2) the rootzd MODULE RELEASE (rootzd.yml
manual dispatch — ships the consumer + Privacy Lockdown ops as the
26.12.19 module to rooted phones) waits for a CI window + the redfin
roll; (3) the app on-device smoke of the v26.12.19 APKs (owner
window); (4) the F-Droid bot
append for v26.12.19 (their cycle).

**Standing verification lesson: live grep recipes need `curl -L`** — the
site 308s to the trailing-slash canonical; without -L every check
false-passes at 0 (caught during the §1 verification; the admin handoff's
own recipes had the flaw).

## POST-LAUNCH NIGHT — the rootzd roll, the relay-lane root-cause chain,
and the E2E handoff (read BEFORE the end-to-end session)

Full brief: `docs/HANDOFF-2026-12-20-E2E-TESTING.md` — the next
session's mission is END-TO-END TESTING. The state, in order:

- **The rootzd 26.12.19 module is BUILT, VERIFIED, and was rolled to
  redfin — but the phone NOW RUNS v26.12.9 (rolled BACK for the A/B
  test that exonerated the new build).** The 26.12.19 zip is staged on
  the phone at /data/local/tmp/rootzd-magisk-module-v26.12.19.zip
  (sha256 9716b6ec…, binary hash 2e7ebf34… — both match the release
  SHA256SUMS); re-roll it once the relay pair is fixed.
- **The relay lane on redfin is DOWN, and the ROOT CAUSE IS
  SERVER-SIDE, chain-verified:** the api lane's launch-night gates
  (r.62) plan-gate relay+harness; the account had ZERO plans → both
  lanes got 402s; the api team then granted rootz_pro 365 days
  (manual_grant, ledger MANUAL-ROOTZ-PRO-20261220) → the harness gate
  opened — but the relay challenge for the account+device pair NOW
  answers **`device_not_found`** (pre-grant it answered 402
  plan_required — the pair EXISTED then). **The device row
  4a53a0d1262d… is GONE from the relay registry.** Either their device
  rail/migration dropped it or the 5-cap evicted it. FIRST MOVE next
  session: the api team checks the registry / we re-pair the device
  (fresh identity + POST /v1/relay/devices, or rootzd env-bootstrap),
  THEN re-roll 26.12.19, THEN the probe (`id` → uid=0), THEN the
  world's-first queued-command proof.
- **On-device diag facts (measured tonight):** the phone's su context is
  SELinux-walled from reading the daemon's state files, exec'ing the
  module binary, and writing /data/adb/service.d — but PLAIN `adb shell`
  (shell context) reads 644 files in /data/local/tmp fine; the daemon
  logs its stderr to /dev/null by service.sh; transient refused dials
  (~100 ms windows) are invisible to `ss` sampling — never conclude
  "zero dials" from missed samples alone, probe the SERVER's answers
  (the challenge + harness-list routes are account-scoped — get the
  number from the owner, chat-only, NEVER the repo).
- **The CI collision incident** (VIOLATIONS.md, committed a80abdd): the
  webhost VM runs TWO runner services — queued means PARALLEL; hold
  every non-docs push while any lane runs. The api lane's rerun went
  GREEN (50550651092) — the Sage greeting + senior-Elder copy changes
  are DEPLOYED LIVE.
- **Scrub note:** commit a1cf86e (owner-ordered scrub) is on master but
  its web run was cancelled in the collision — the undeployed delta is
  COMMENTS ONLY; the next code push's web run carries them. The local
  gates already passed on it (check 0 errors, vitest 142/142,
  jest 101/101).
- The media team's v2 promo films are live (app film with the real
  Invite + Backups beats; the Guardian + Rootz films carry the live
  /pricing cards) — their repo owns the record + the _headers
  immutable-cache purge trap.

## SESSION STATE 2026-12-19 — the payment wave SHIPPED; the NEXT session completes ALL remaining integrations

**Owner mission for the next session (verbatim): "we will complete ALL
remaining integrations so that NOTHING IS UNDELIVERED to the end-user."
Full brief: docs/HANDOFF-2026-12-19-SESSION-END.md.**

Shipped this session, all CI-green + deployed + live-verified:

1. **The agent-first support widget** (78f506f + 889a3c7): TAB 1 =
   AI agent (Sage / The Elder picker → quote → consent → run), TAB 2 =
   human support; anonymous visitors keep the plain chat (r.57/68,
   1(a)). Sage + The Elder both bill the GURU balance (BE-1 wire:
   account_number on both, quote on both).
2. **`/guru` — the GURU inference-credits page** (9e5a7a9, then the
   crypto-only rework in 7cae489): what GURU is, the three packs
   ($5/$20/$30), ×4 locales, and the WIRED purchase — **CRYPTO-ONLY
   (r.72)**: the whitelabel deposit rail + Cash App / Robinhood on-ramp
   links (owner ruling 2026-12-19). `/the-gurus` (renamed from /gurus,
   b127777) is the human-facing agents page; `/agents` stays the MCP
   platform page.
3. **The r.41 price flip** (4a005f6): GA Pro $30/365d everywhere, the
   AGENTS.md authority table follows the catalog.
4. **The /pricing FULL MAKEOVER** (7cae489, r.24/r.25/r.30): one
   four-card grid (Rootz Lite → Rootz Pro → GA Lite → GA Pro), inline
   shield+halo SVG marks (the raster Guardian badges retired), Colonel
   Su stays, ONE tag (Recommended, GA Pro), schema in display order,
   `grid-cols-1 md:grid-cols-2 lg:grid-cols-4`.
5. **The r.25 language sweep, sitewide ×4 locales** (7cae489):
   "subscription"/"Subscribe" BANNED — "upgrades with term limits",
   "Upgrade" CTA, swept across the pricing/account/guardian/rootz/
   common/home/guru dicts.
6. **PayPal plan rails on /account** (7cae489, r.19): real sales cards
   (gradient product-family backgrounds, shield/Su graphics, equal-size
   grid, ✓-on-select) → JS SDK v6 → live order create (`{orderId}`,
   amounts server-side) → server-side capture → balance refresh.
   Live-verified to the buyer-approval boundary: real guardian_pro
   order (real paypal.com token), honest 422 on unapproved capture.
   The "returns soon" line + the "no payment yet" footnote are DEAD;
   r.21's post-scan CTA shipped (hidden for signed-in visitors); funnel
   events wired (pricing_cta, paypal render/click, paid/cancelled).
7. **The GlitchTip crash lane, web half** (7cae489): @sentry/browser
   8.55.2 pinned, DSN + same-origin `/v1/telemetry` tunnel, PII-scrubbed
   (digits + query strings), disclosed at /privacy — INERT until the api
   lane ships the tunnel route (envelopes 404 + drop silently).
8. **Privacy Lockdown, app side** (28f9d51 earlier + 47cfb66): the
   first-run deadlock fixed (DEFAULT_PROFILE draft) — live-caught on
   redfin during the on-device matrix; all four matrix steps verified
   live (status read, ConfirmSheet round-trip, lock apply + unlock
   restore, relay-cut warn + override).
9. **Runner infra**: the webhost VM clock was 13m05s behind GitHub (the
   real root cause of the "registration deleted" red herring) — fixed
   with the provided root password + sudoers NOPASSWD date + hourly
   self-heal cron; the runner is now a systemd --user unit (linger on,
   @reboot cron removed). VIOLATIONS.md carries the survived-pnpm
   store-sqlite incident + the new kill-verification gate.

**The next session's deliverables (the complete-ALL-integrations
list, owner-ruled):** r.22's bring-back copy; the api lane's two routes (plan crypto
+ telemetry tunnel — handoffs delivered: docs/HANDOFF-2026-12-19-api-
plan-crypto-rail.md + docs/HANDOFF-2026-12-19-api-telemetry-tunnel.md,
which also carries their r.72 label fixes) → then the /account crypto
entry + the live crash lane; BE-1 (their queue — needs NANOGPT_API_KEY
at switch-on) → the widget tabs' agent turns go live; the agent-mark
pick (candidates a/b committed under apps/web/tools/assets/) → the
picker art swap; the Rootz Lite metered count (owner's number, rec
10/mo) → one-line dict edit ×4; the /guru pack cards can get the same
sales-card treatment; the /account "forget this account" affordance
(owner flag, unruled). Infra leftovers: e2e.test.ts timeout raise,
namecheap AVX question (optional).

## Next builds — per-network firewall + tracker scanner SHIPPED
2026-12-10; M3 + components SHIPPED 2026-12-01→09; Support emails admin
lane HANDED OFF + Feature A web lane (A0) SHIPPED 2026-12-09

**SESSION STATE 2026-12-10 — PER-NETWORK FIREWALL v1 + TRACKER SCANNER,
BOTH SHIPPED AND LIVE-VERIFIED ON REDFIN; v26.12.9 CUT BUT UNTAGGED
(owner: "no release yet").**

(1) **Per-network firewall v1** (owner approved the design same-day:
docs/HANDOFF-2026-12-09-per-network-firewall-design.md). rootzd
`firewall block <pkg> [--network any|wifi|cell]` — scoped rules are
STATELESS per-packet interface matches (wifi `-o wlan+`, cell `-o
rmnet+`, any = no `-o` clause; ALL forms probed on redfin on BOTH
iptables stacks), `firewall.json` gains `network` with a serde default
(old state loads as any, verified on-device), rescoping sweeps the old
scope's rule first, never-block family invariant applies to every
scope. App: AppsModule `rootzdFirewallBlock(pkg, network)` with a
Kotlin-side scope WHITELIST (never free text into a su command); VPN
tier per-scope lists (the original `vpn_blocked` prefs key IS the any
scope — zero migration) + NetworkCallback re-arm on handover + the
IDLE-ARMED state (a wifi-only rule while on cellular keeps the service
alive waiting, it does not die and miss the switch); new permission
`ACCESS_NETWORK_STATE`; App Manager sheet scope selector pills (All /
Wi-Fi / Cellular), Firewall screen shows active network + effective
"blocked right now". VERIFIED END-TO-END: binary probes 9/9 (incl.
143 pkts/8.5 KB REJECTed live on the wifi rule; rescope sweep; a
cell-scoped rule passes wifi traffic untouched), then module
v26.12.9/versionCode 9 + app 26.12.9/20261209 rolled to redfin,
REBOOT, relay tunnel re-established on its own, and the APP-DRIVEN
scoped block through the real UI (sheet pill Wi-Fi → block → kernel
`-o wlan+` rules + module state `network:"wifi"` → unblock → clean).
VPN tier scope logic is jest-covered but not hand-driven (root tier
owns the display on rooted phones by design). Versions: app 26.12.9 +
changelog `20261209.txt`; rootzd module.prop v26.12.9/9 AND
`apps/rootzd/Cargo.toml` 26.12.9 — **the module zip NAME tracks the
Crate.toml version (scripts/package-rootzd-module.sh), which my first
bump missed: module.prop alone left the prerelease asset named
v26.12.3 while carrying v26.12.9 content; fixed in 35ce29d** (lock
synced via blackhost `cargo check --locked`).

(2) **Tracker scanner — designed, built, verified in ONE session**
(owner order: "YES! start the tracker scanner"). Data source: the api
lane's mirror `GET /v1/trackers` (reviewed + accepted —
docs/HANDOFF-2026-12-10-trackers-api-reply.md; `version` = sha256 of
the exact source bytes, verified byte-exact live). MATCHING RULE
VERIFIED against Exodus's own matcher source (exodus-core
`static_analysis.py`, never from field shape): code_signature is a
REGEX compiled as-is and searched UNANCHORED over each class name in
SLASH form; signatures with len <= 3 are skipped by their own guard;
the dot-form DB sigs match slash-form classes because the regex dot
eats the separator; `network_signature` is NEVER used in static
detection; live-DB survey: only `.` and `|` metachars, 4 empty sigs.
The dex reader was BYTE-VERIFIED before writing it (real 13 MB dex on
redfin: header layout, five region-contiguity checks, the
class_defs→type_ids→string_ids walk resolving class_defs[0] to
"L_COROUTINE/ArtificialStackFrames;"). Defined-classes-only is a
deliberate refinement (their dexdump-text regex also leaks referenced
classes; a real SDK must define classes in the app's dex).
IMPLEMENTATION: pure TS spec twin in apps.ts (`parseTrackersJson`,
`matchTrackers`, `parseTrackerScanResult` — jest-pinned 70/70) +
Kotlin TrackersScannerModule (reads every `classes*.dex` of base+
splits via ZipFile entry streams — never a whole APK into memory —
walks the dex, matches per-sig 1:1, per-app errors recorded never
fatal) + a SOUND literal-run corpus prefilter (every match must
contain the sig's longest dot-free run verbatim; indexOf intrinsics
over the joined corpus; exotic-metachar sigs fall back to full scan —
turns ~200M regex calls into a ~30 s scan of 23 apps) + useTrackers
hook + TrackersScreen + Device hub tile. AGPL attribution: rows in the
database panel + a results footer in the app, and the SITWIDE WEB
FOOTER credit in Base.astro (there is NO /about page — footer-bottom
next to the copyright line is the attribution home; live in
production). VERIFIED LIVE: 23 user apps scanned on redfin — DashPay
mainnet+testnet (AppsFlyer, Google CrashLytics, Google Firebase
Analytics), F-Droid (ACRA), DropSauce (ACRA), 19 clean — and **PARITY
CONFIRMED against Exodus's own reports**: F-Droid report 798882 =
ACRA; DashPay report 800487 = the same three trackers, exact match.
Follow-ups recorded in docs/HANDOFF-2026-12-10-tracker-scanner-
design.md: cross-session DB cache keyed on `version`, embedded-APK
recursion, and the legal check with etip@exodus-privacy.eu.org
(owner-gated) before blessing the first production sync.

(3) **Build-lane lessons (2026-12-10):** android.yml has
`cancel-in-progress: true` on its concurrency group — a second
dispatch on the same ref CANCELS the running build (my step-2 compile
gate died that way; the next dispatch then covers everything). After
a reboot the phone sits at a SECURE keyguard with user 0
RUNNING_LOCKED — adb can do root work but apps will not launch until
the owner unlocks (CE storage). Smoke-build pipeline (all proven):
CI assets → blackhost curl → scp to the workstation → USB
`adb push` + `pm install -r` (sha256 verified at every hop).
Gates at session end: jest 70/70, tsc clean, eslint 0 errors, gate-10
68/0, android.yml green at c6a3d85, web CI green (footer credit
verified in production HTML).

(4) **Queue after 2026-12-10:** v26.12.9 release tag — HELD by owner
("no release yet"; the train carries per-network firewall + tracker
scan); GA owner eyeball → version bump per rule 10; Rootz logo rounds
(NanoGPT top-up pending + WHERE the key lives — rule 11 wants two
copies; `gen-image.py` is not on this host); F-Droid bot watch for
the 26.12.3 append (metadata still shows 26.11.30 as of 2026-12-10;
MR lane is the escalation path).

**NEXT SESSION — owner order 2026-12-09 (verbatim): "in the next
session, we need to start managing our Support Chat emails in
Admin."** First steps (all read-only): map the support-chat data flow
in `rootmyandroid-api` (`POST /v1/support/conversations/{id}/guru` +
`…/guru/quote` — GURU-billed AI support; D1 storage), read
`rootmyadmin` (admin.rootmyandroid.com, SIWE, PRIVATE repo) for the
current dashboard surface, and pin down what "emails" concretely means
(email field in conversations / outbound notifications / inbound
support mail) — rule 3, verify, don't guess. RULE 9: both are sibling
repos — at session start CONFIRM with the owner whether this order
authorizes direct writes to `rootmyadmin` (an explicit same-task
suspension) or whether the deliverable is a design + API-team handoff
doc in THIS repo's docs/. Full brief: `docs/HANDOFF-2026-12-09-SESSION-END.md`.

**STATUS 2026-12-09 (evening UTC) — mission HANDED OFF.** Owner ruled the
`rootmyandroid-admin` team owns the session (rule 9 upheld: this repo's
agent wrote only `docs/HANDOFF-2026-12-09-support-emails-admin.md` — the
full design brief with sourced citations; since moved 2026-12-10 by owner
order to the private `rootmyandroid-admin` repo, same filename at its
root, admin commit `271b1d0`). Ruled in: IMAP→D1 sync poller
on blackhost; `support_emails` table in the `rootmyandroid-support` D1;
Chat | Email tabs in the Admin Support Center; `[RMA Support]` mirror
labels; email client scope read/move/archive/trash-move (no expunge in
v1); mailbox credentials mirrored to apecsdev (rule-11 pair verified,
see rule 11). Measured mailbox state at handoff: 111 INBOX / 62 unseen /
30 `[RMA Support]` mirrors / 81 ops mails / 0 direct user mail. P1
design-first feature for the NEXT session: visitor reply visibility
(verify-email → notify-on-team-reply with magic resume link — api+web
lanes; owner returns for the apps/web FRONTEND session).

**SESSION 2026-12-09 (apps/web — Feature A, lanes A0+A3): A0 SHIPPED +
LIVE.** The owner's design review ruled: (a) NO new page — the A3 magic
link resumes DIRECTLY IN THE CHAT WINDOW (email links will use
`https://rootmyandroid.com/?resume=<token>` — the homepage ships the
widget; the handler lives in support.ts on every widget page); (b) the
unread badge PULSES while a response waits. A0 is LIVE (commit ab11f9a,
CI run 48417615783 fully green incl. the Cloudflare Pages deploy;
verified in the deployed bundle `support.C4B600lL.js` + the
`badge-pulse` keyframes in Base.css): save-your-code card at creation +
a persistent copy-code row under the composer; the resume code is **id
++ token (96 hex)** — the poll route is id-addressed, so a token alone
can never resume (pure helpers `src/lib/support-code.ts`,
fixture-tested); the greeting state offers "Resume a previous chat"
recovery with neutral uniform rendering for 401/404 (the API answers
those DISTINCTLY — `rootmyandroid-api` src/lib/support.js:304-322 — the
distinction never reaches the visitor); analytics: support_code_copy /
support_resume / support_resume_fail; web version 26.12.9. A3 stays
DESIGN-ONLY until the api lane's A2 lands; the contract corrections +
rulings went to them as
`docs/HANDOFF-2026-12-09-support-emails-api-reply.md` (their §3
uniform-404 premise was wrong — today's conversation routes answer
400/401/404 distinctly). The web handoff itself was corrected in place
(`docs/HANDOFF-2026-12-09-support-emails-web.md`: §2 recovery code
carries id+token, §3 homepage URL). INCIDENT (13e/13g,
docs/VIOLATIONS.md): the first A0 push (42e3db2) went CI-red from a
blackhost DISK-FULL (listener IOException, zero step records, log
blobs 404) — NOT the code; reverted first per rule 13e, exonerated by
full blackhost reproduction (check + test:coverage + build all green
on the runner's node 22.23.3), re-landed green. blackhost was 86% full
(38G disk, ~7.2G of pnpm stores across seven lanes; the other team's
34d86819 died the same way at 18:51) — owner should consider
runner-disk cleanup/monitoring. Standing gate: pre-push blackhost
preflight of the CI-only web steps + `df -h` first.

**PROGRESS 2026-12-01 → 2026-12-09 — M3 MAKEOVER + COMPONENTS MANAGER
+ F-DROID PUBLIC, ALL SHIPPED.** (1) M3 makeover COMPLETE across all
three surfaces: hand-rolled M3 tokens (schemes seeded from Android
green #3DDC84 via @material/material-color-utilities@0.4.0, zero new
runtime deps — the F-Droid recipe/scanignore surface untouched), main
app restyled (shared.tsx useM3/Panel/ConfirmSheet, all screens, native
colors), Guardian Angel M3 (fixed dark), Rootz M3
(Theme.Material3.Dark.NoActionBar). Rootz header rounds 1–10: gradient
band + grass strip + robot logo; owner verdict round 9: "Rootz is
PERFECT!", logo round 10 "looks good, for now". (2) Components Manager
SHIPPED + VERIFIED END-TO-END LIVE on redfin 2026-12-04: rootzd comp
ops (`comp.rs`, module v26.12.3 versionCode 8, audit-logged, family
never toggleable, enable never refused) + native compsList +
ComponentsScreen (picker with search, browser, ConfirmSheet toggles);
full UI roundtrip live: disable → receipt → row persists → re-enable →
state restored (third-party briefing activity, state left clean).
LESSONS: component toggles are ROOT-ONLY (shell tier gets hard
SecurityException, measured redfin); `MATCH_DISABLED_COMPONENTS` is
load-bearing — without it a disabled component VANISHES from the
listing and takes its re-enable row with it (live-caught, fixed);
Kotlin Java-array invariance (PackageManager arrays need
`Array<out ComponentInfo>` — CI compile gate caught it); the runner
pnpm store can hold corrupt 0-byte files hardlinked into the store
(purge the store copy, not just node_modules). Rule-13e applied once:
first comp.rs landing was CI-red (missing `use crate::audit;`),
reverted, re-landed fixed, logged in docs/VIOLATIONS.md. (3) F-Droid:
PUBLIC 2026-12-07 (26.11.30), v26.12.3 tagged 2026-12-09 — see the
F-Droid section above for the full state incl. the keep-old-releases
standing rule. Gates at session end: jest 63/63, tsc clean, eslint 0
errors, gate-10 64/0, android.yml green at the tag.
REMAINING queue at the time (ALL RESOLVED 2026-12-10 — see the session
state above): per-network firewall rules — SHIPPED + VERIFIED; tracker
scanner — the DB SOURCE was RULED 2026-12-09 (MIRROR Exodus Privacy's
tracker DB on our infra; owner picked it from bundle/fetch/mirror/
hybrid after the Exodus explanation; api-lane request
docs/HANDOFF-2026-12-09-tracker-scanner-db.md; measured facts: 432
trackers, 572 KB, no conditional-request headers, AGPL-3.0
platform/ETIP, domain exodus-privacy.eu.org) and the scanner itself
SHIPPED + PARITY-VERIFIED 2026-12-10. Still open after that: GA owner
eyeball → version bump per rule 10, Rootz logo possibly further
rounds, fdroid bot watch for the 26.12.3 bump (MR lane is the
escalation path if the bot stalls — both lanes are sanctioned by
fdroiddata's own template).

**SESSION STATE 2026-12-01:** the NOWPayments payout API key is
stored two-copy per rule 11 (blackhost `/root/.nowpayments/api-key`,
apecsdev `~/.config/nowpayments/api_key`, mode 600, byte-identical);
operational record for its use lives with the key (OPERATIONS.md on
the same paths, both hosts) — details stay off the public repo
(rule 3a). The apecsdev host is a LOCAL VirtualBox VM (name
"APECS", headless, ssh alias `apecsdev` → 127.0.0.1:2222; it was
powered on 2026-12-01 and may still be running). The redfin window
closed after the hub-shell + Files verification — treat the device
as busy until the owner says otherwise.

**PROGRESS 2026-11-30 (night):** the HUB SHELL + ROOT FILE EXPLORER are
SHIPPED. (1) Hub shell (commit 2584b84): the fixed 4-tab layout Scan ·
Device · Files · Account; new features land as Device-hub tiles, never
new tabs; App.tsx split into shared.tsx (design system + module casts +
the useFirewallLane hook — one implementation of the firewall reads/
writer shared by the App Manager sheet and the Firewall screen) +
screens/* (9 screen files); gate-10 invocation now takes the file list:
`node apps/android/tools/check-dead-controls.mjs App.tsx shared.tsx
screens/*.tsx` from apps/android). (2) Files v1 (commit 9b1f885 + the
compile fixes 7cf9259/2d69357): rootzd `fs list`/`fs read` (fsbrowse.rs
— lstat semantics, symlinks listed never followed, '..' rejected,
/proc/1/root map only for the measured /data/user|user_de|app
prefixes, 256 KiB read cap), rootzd ops VERIFIED LIVE on redfin before
the freeze; app side = AppsModule fs bridge with a strict fs-path
charset gate (the su -c injection defense), SafFilesModule (the SAF
non-root lane, androidx.documentfile pinned 1.0.0, tree picker via
ACTION_OPEN_DOCUMENT_TREE + persistable grant), FilesScreen (lane
toggle, quick-jumps, hardware-back pops the stack, detail sheet,
pure fixture-tested decodeBase64/utf8Decode/looksBinary — WHATWG
replacement chars); NEVER relay-wired (owner confirmation). jest 46/46,
cargo 83 tests, rootzd CI green. **LIVE-VERIFIED on redfin 2026-11-30 (post-freeze window):** APK
sha `d9d4608f8dc81053fa90` installed; 4-tab bar renders (Scan ·
Device · Files · Account); Device hub chips live (317 apps · root
via rootzd · 90.5 GB free · battery 100%) and every tile opens
(App Manager with root-tier sizes; Firewall root-tier status;
Disk cleanup 123.5 MB; CorpseFinder 3 · 78.3 MB; Root & ROM);
Files ROOT lane end-to-end: /, /data, /data/local/tmp listings
with mode + owner:group, detail sheet (all facts), text preview
renders the full rootzd audit.log, ↑ Up works, hardware back pops
directories (/data/local/tmp → /data/local). NOT yet exercised:
the SAF lane's tree-picker grant (needs the holder's finger on
the system dialog — Android's own UI, per the OS-dialog ruling).

**ADB freeze 2026-11-30 — LIFTED by the owner (30-minute window,
used for the hub-shell + Files verification above; the window is
now over — treat the device as busy again until the owner says
otherwise). The rootzd daemon there is healthy (relay up,
heartbeat, identity 4a53a0d1262d…).**

**PROGRESS 2026-11-29 (evening):** App Manager, Firewall and Package
Control (BOTH tiers, incl. the full VPN-consent forensic chain —
see `docs/HANDOFF-2026-11-29-vpn-consent-forensics.md`: three real
bugs found — dialog-spam retry loop, missing `BIND_VPN_SERVICE` on
the service manifest entry, missing `prepare()` re-arm at service
start — all fixed; tunnel + enforcement + BOOT PERSISTENCE verified
live on redfin with zero interaction), Disk Cleanup (incl. force
stop, `-w 2`, external caches) — ALL SHIPPED + VERIFIED. CorpseFinder
SHIPPED + LIVE (rootzd `corpses` read-only walk of five measured
scopes, first-dash package split for /data/app inner dirs, family
never listed; app panel rendering the real redfin Trichrome corpse;
cargo 77/77, jest 37/37, gate-10 40/0). Version 26.12.2 + changelog
committed (release tag pending). Owner UI rulings this session:
`Alert.alert` banned forever (ConfirmSheet house pattern); async
buttons disable AND dim (opacity 0.5) with Working…/Clearing…
feedback. REMAINING of the big four AT THE TIME: components manager
(next), per-network rules, tracker scanner — ALL THREE since shipped
(components 2026-12-04; firewall + scanner 2026-12-10, see the
session state at the top of this section; the scanner's DB-sourcing
call was ruled 2026-12-09: mirror Exodus on our infra).

Three product features ordered at session end (full brief in
  `docs/HANDOFF-2026-11-28-SESSION-END.md`); SCOPING RULED 2026-11-28
  (owner, same-session — rulings below the constraints):

1. **App Manager** — installed-app inventory (names, sizes, versions,
   permissions). Constraints: `pm uninstall` is DESTRUCTIVE in
   CommandGuard (never approvable on the relay lane) and
   `pm disable-user` is DANGEROUS — destructive actions, if the design
   wants them at all, live in the LOCAL app UI with the holder's tap,
   never through the relay lane; repo rule 6 (never wipe third-party
   app data) applies unconditionally.
2. **Firewall and Package Control** — per-app network control + package
   state management. Root tier = iptables via rootzd (verify on-device
   behavior first — rule 3); non-root tier = VpnService-based.
   [STATUS: the base firewall SHIPPED 2026-11-29; the PER-NETWORK v1
   (All/Wi-Fi/Cellular scoping, design doc
   docs/HANDOFF-2026-12-09-per-network-firewall-design.md) SHIPPED +
   live-verified 2026-12-10 — see the session state at the top of the
   Next builds section. SSID profiles are v2 (needs location
   permission — owner deferral).] Constraints:
   `iptables` IS a gated verb since 2026-11-28 (DANGEROUS, always/deny
   only — added to all three guard mirrors + tests; ships in the next
   daemon release; `ip6tables`/`nft` NOT yet ruled — ask before
   extending); the firewall must NEVER be able to cut the device's
   own relay/heartbeat routes (relay.rootmyandroid.com +
   rootmyandroid.com) — a self-lockout would brick remote support.
   **Guard ruling 2026-12-18:** the `cmd`-family radio/sensor toggles
   are gated verbs — `cmd sensor_privacy enable/disable` (camera/mic
   privacy switch), `cmd nfc` (incl. the legacy `enable-nfc`/
   `disable-nfc` forms), `cmd power set-mode` (battery saver),
   `cmd connectivity airplane-mode` — all Risk.CAUTION (`svc`-class
   reversible toggles), added to all three guard mirrors + tests.
   Unrelated `cmd` subcommands stay SAFE by the fall-through; bare
   `am broadcast` remains unruled — ask before extending.
3. **Disk Cleanup Utility** — cache/redundant-file analysis and
   cleanup. Constraints: `pm clear` is DESTRUCTIVE (rule 6 — never);
   `pm trim-caches` is CAUTION (approvable); a cleanup UI that offers
   per-app CACHE clearing must stay strictly on the cache side of the
   cache/data line, with the boundary stated in the UI copy.

Scoping rulings 2026-11-28 (owner, verbatim in effect):
  - Order stands: App Manager → Firewall → Disk Cleanup.
  - ALL features build into the MAIN app (`com.rootmyandroid`); the
    Rootz app stays MINIMAL UI/UX (daemon/terminal only) — the main
    app communicates with the Rootz app or `rootzd`; web endpoints
    TBD.
  - BOTH root and non-root supported; tiers vary by capability (the
    proposed split was accepted: inventory = app + root tiers,
    firewall = root/iptables via rootzd + non-root VpnService,
    cleanup = `pm trim-caches` + per-app cache root-only).
  - NOTHING paywalled yet — integrate the services first;
    monetization is a later discussion.
  - Local-UI actions allowed in App Manager (holder's tap; see the
    constraint in item 1 — never through the relay lane).
  - COMPONENTS MANAGER ruled 2026-12-04 (owner): per-app component
    browser (activities, services, receivers, providers, with enabled/
    disabled state) + enable/disable toggles. RELAY ACCESS IS REQUIRED —
    "i definitely want relay access for MOST things": component toggles
    ride the relay lane through the interactive-approval system (v26.12.1
    architecture: gated lines HELD PENDING, the DEVICE HOLDER decides on
    the phone; CAUTION = once/always/deny, DANGEROUS = always/deny only,
    DESTRUCTIVE never approvable). Proposed guard classification
    (accepted in principle, mirror to all three guard tables + tests
    before any UI): `pm enable` = CAUTION, `pm disable`/
    `pm disable-user` = DANGEROUS (the latter already in the table since
    2026-11-28). Listing is read-only and relay-safe (PackageManager
    public API on-device). Critical-package warning list for v1 = the
    LAUNCHER + SYSTEMUI (owner: sufficient) — those packages get an
    explicit consequence warning before any toggle; every toggle hits the
    rootzd audit log. Rule-3 discipline: verify the shell-tier command
    surface on redfin FIRST (does `pm disable` work without root; what
    `dumpsys package` shows for component state), then fixtures, jest,
    then UI.
  - OPEN (ruling pending): the per-app cache-clear MECHANICS for the
    cleanup utility — raw `rm -r` is DESTRUCTIVE and never
    approvable on the relay, so it cannot be a raw shell line; a
    purpose-built, audited rootzd operation is the working proposal
    (re-asked in plain terms 2026-11-28, owner asked for the
    explanation first).

Each rides the existing patterns: pure logic in fixture-tested
  functions, the tier model (root/rootzd vs shell/app), CommandGuard +
  the interactive approval for any gated verb, and the audit log.

  - **Privacy Lockdown — CODE LANDED 2026-12-18, commit
    `28f9d51` (design ruled + verified + implemented the same day).**
    A new Device-hub feature: on screen lock, disable selected
    radios/sensors; on unlock, restore them — per-radio/per-sensor
    control complementing the shipped per-app firewall. Rulings
    (owner, 2026-12-18):
    - Builds into the MAIN app (`com.rootmyandroid`) as a Device-hub
      tile; native lock/unlock trigger (broadcast receiver +
      KeyguardManager), no new tab (hub-shell rule).
    - Transports: our own only — rootzd purpose-built ops (root tier)
      + the wireless-ADB lane (shell tier). Clean-room case of rule
      15: features replicated, sources never referenced or copied.
    - Guard: the toggle commands are CAUTION-class gated verbs on the
      relay lane (Guard ruling 2026-12-18, item 2 above) — holder-
      approved via the interactive-approval system, audit-logged.
    - v1 SCOPE: ALL tiers — the full candidate set (Wi-Fi, Bluetooth,
      mobile data, location, NFC, camera/mic sensor privacy Android
      12+, airplane mode, battery saver), with the relay-cut warning
      + direct override (below) for the route-cutting combos.
    - PLACEMENT: v1 ships FREE (the 2026-11-28 integrate-first rule
      holds for the integration itself) — and feature PAYWALLING
      begins as soon as Privacy Lockdown is integrated (owner ruling
      2026-12-18). WHICH features and at what prices = separate owner
      rulings; the price table + its pinned API test govern.
    - RELAY: relay-operable FROM v1 (owner ruling 2026-12-18) —
      remote toggle requests ride the CAUTION class through the
      interactive-approval system; the device holder's
      once/always/deny tap IS the direct override. The lock/unlock
      automation trigger itself stays local-only (it fires on the
      device's own screen state).
    - RELAY-CUT WARNING: any configuration that would take the device's
      own relay/heartbeat routes down at lock (both Wi-Fi and mobile
      data off, or airplane mode on) must WARN the user of the danger
      — the SSH-port-22 analogy: like disabling SSH, it can lock the
      operator out — and then REQUIRE A DIRECT OVERRIDE. Never a
      silent exemption, never a hard block.
    Design brief:
    `docs/HANDOFF-2026-12-18-lock-state-privacy-toggles.md`. Rule-3
    verification pass DONE on redfin 2026-12-18 (owner-granted
    window; full matrix + observables in the brief §4; device
    restored to baseline). All three findings RULED same day
    (brief §4b): (1) camera/mic ships as a MANUAL STANDING toggle —
    holder tap or relay CAUTION while unlocked; the state persists
    through locks (locked-time writes are a platform no-op, stated
    in the UI); (2) battery-saver UI reads the TRUE state and shows
    "not engaged — charging" honestly; (3) mobile data ships
    interface-verified — radio-level verification DEFERRED to a
    SIM-bearing session (an ACTIVE eSIM serves: the telephony stack
    treats eUICC like UICC; pre-flight gsm.sim.state=LOADED +
    mServiceState IN_SERVICE). All other toggles verified at both
    tiers, locked AND unlocked; rootzd's relay self-heals through
    Wi-Fi cuts; USB adb survives airplane mode (the recovery path
    for the warn + direct-override ruling). IMPLEMENTATION (all
    verified pre-push, namecheap): rootzd `privacy status|set` op
    (`privacy.rs` — the comp.rs local-writer posture; audit-logged;
    fixture tests from the redfin captures; cargo 96/96); the
    `rootzd privacy set` wrapper gated CAUTION on all three guard
    mirrors (status stays SAFE) so the op cannot bypass the relay
    ruling through its own binary; app side: PrivacyModule.kt (su
    lane + profile/last-run prefs), PrivacyLockdownReceiver.kt
    (screen-off/user-present, registered at MainApplication — the
    boot receiver keeps it alive across reboots; camera/mic never
    written by the receiver, enforced in depth), privacy.ts (the
    jest-pinned pure spec: status parser, profile validation, the
    relay-cut matrix, the saver honest-state label) +
    PrivacyLockdownScreen.tsx (status, manual toggles behind
    ConfirmSheet, the profile editor with the SSH-22 warn + direct
    override, last-run display) + the Device-hub tile. Gates: jest
    98/98, tsc clean, eslint 0 errors, gate-10 82/0, rootz gradle
    tests + main-app compileFdroidDebugKotlin green on namecheap,
    CI rootzd + web lanes green at the commit. REMAINING: the
    android.yml full build + the on-device live verification on
    redfin (owner window).

## External evaluations (2026-11-28)

- **Google AI Edge Gallery:** `docs/AI-EDGE-GALLERY-EVAL-2026-11-28.md`
  — no direct feature adoption (their stack: MediaPipe/LiteRT GPU,
  HF-OAuth downloads, public-URL MCP — all against our rules); two
  shelved ideas (MediaPipe GPU small-model lane; prefill/decode TPS
  split in the harness snapshot); their tool-permission UX
  independently validates CommandGuard's approval semantics.
- **AppFunctions (Android MCP):** `docs/APPFUNCTIONS-EVAL-2026-11-28.md`
  — Rootz ruled OUT (never on Play; owner ruling 2026-11-28);
  com.rootmyandroid will implement a read-only trio
  (getDeviceStatus / checkRootReadiness / getBackupAuditStatus)
  FOLDED INTO THE PLAY-PUSH TRAIN — trigger: Play push scheduled OR a
  v16 device in hand; androidx.appfunctions is 1.0.0-stable (2026-11-18),
  needs KSP wiring (Kotlin 2.2.0); live registration verify
  (`cmd app_function list-app-functions`) gates any Play/preview
  submission, not the dark code landing. Never expose account
  numbers/backup upload/QR pairing as functions.

## On-device LLM agent harness (Lane B — demo stage, 2026-11-12)

`apps/rootzd/tools/agent-demo.mjs` drives llama-server on-device
(redfin, port-forwarded 127.0.0.1:8399) through a guard MIRRORED 1:1
from the Rootz app's `CommandGuard.kt` (fail-closed: SAFE-only with
empty approval stores). Flags: `--serial --url --turns --temp --mode
loopguard|orchestrate|prune`. Every run writes a transcript to
`apps/rootzd/tools/results/agent-demo-<stamp>.log` from a `finally`
block; logs are force-added over the `results/` ignore.

Seven logged runs (all committed; the profile page carries the table):
greedy decoding CANNOT be rescued by any tested driver-side mechanism
— checklist prompt (made it worse: rigid 3-cycle), repeat-refusal
guard (4/4 refused, loop persisted), orchestrate mode (7 nudges,
cycle survived), prune mode (cycle broke, wandered, never finished).
Only sampling worked: temp 0.6 + repeat guard completed the audit in
6–9 turns at ~1.8–2.2 t/s, but with real variance (one run reported
"no root" on this Magisk device — a false negative is ON RECORD).
Deployment rule: temp ≥ 0.5, repeat guard on, verify every negative
the agent reports (treat "not found" as "unknown" — toybox traps
measured: `grep -E` rejects GNU `\b`; `find` rc=1 on missing first
path; `/system/xbin` absent on redfin).

Thermal aborts were removed from THIS harness only (owner ruling
2026-11-11: test device); bench-phase*/bench-soak keep their thermal
caps — their published numbers depend on them. Full handoff:
`docs/HANDOFF-2026-11-12-on-device-agent-harness.md`.

The web `/harness` registry reads the Rootz harness through Option B
(`POST /v1/harness/agents/list`; LIVE, API `f209b18`, CI `45889707477`) with
the `harness-agents` audit snapshot as fallback. The heartbeat is FREE (owner
ruling 2026-11-26). The first writer is
`apps/rootzd/tools/harness-heartbeat.mjs` (dry-run with the example snapshot;
`--audit-fallback` writes the audit route, which charges the first slot at
the `audit_report` price). Lane A transport is now in
`apps/rootzd/tools/agent-demo.mjs` (`--transport relay --account … --device …`):
each model command runs through the production E2E relay via
`e2e-probe.mjs --json` with the `__ROOTZ_HARNESS_DONE__<code>` marker (the
Rootz app daemon does not emit an exit frame for a one-shot line); the model
loop and guard are unchanged. Live 2026-11-27: Lane A is verified end-to-end
(`id` -> `uid=2000(shell)`, session_info `Pixel 5` / tier=shell / 26.11.26;
6/6 direct marker probes `code 0`). Two full 12-turn runs
(`agent-demo-202611280240.log` / `-0245.log`) executed real commands but did
not complete — the model looped on repeated props and the repeat guard
blocked it. A stale tunnel shows the app's `relay: up` while the relay
returns `503 device_offline` (WsClient has no read timeout); force-stop +
relaunch restores it. The intermittent command failure is the phone's
wireless-ADB mDNS endpoint dropping, not the relay. Negative answers
trigger the pinned canonical probes and a
`NEGATIVE VERIFICATION` log line; a root-negative contradicted by `which su`
is marked UNVERIFIED. The `/harness` chat uses the Rootz app daemon's
`__harness_model__` stdin extension (`e2e-protocol.md` §3.1) to call the
on-device llama-server; the app build with it is `26.11.26` / `20261126`.
The web client shows the Wireless-debugging steps when the relay returns
`wireless adb not ready`. Handoffs:
`docs/HANDOFF-2026-11-26-harness-page.md`,
`docs/HANDOFF-2026-11-26-harness-api.md`, the reviewed reply
`docs/HANDOFF-ACK-2026-11-26-harness-api.md`, and the rate-limit follow-up
`docs/HANDOFF-2026-11-26-harness-rate-limits.md` (APPLIED: 300/h both
heartbeat scopes, API `8172e88`, CI `45898642676`; review
`docs/HANDOFF-ACK-2026-11-26-harness-rate-limits.md`; follow-up ruling: hard
five-device relay cap, oldest drops
(`docs/HANDOFF-2026-11-26-harness-pair-cap.md`)).

## HAZEL OWNS THE FIRST-CONTACT SURFACES (owner orders 2026-12-25)

- **The pill** ("Questions? Chat with us") now FEATURES HAZEL: her
  avatar (media origin /img/brand/hazel.webp, live 200) + the label
  "Questions? Chat with Hazel"; image-failure removes the avatar and
  the text carries the surface (the toggle-icon precedent).
- **The header-right** carries Hazel's avatar on EVERY page (Base.astro
  nav, all widths): static form = a working /resident-gurus link
  (never a dead control on zero-JS pages); support.ts upgrades it
  (data-hazel-launcher) into a direct chat-drawer open wherever the
  widget ships.
- The drawer's own launcher icon stays Sage-for-signed-in per the
  2026-12-21 ruling (bubble for anonymous) — the pill + the header are
  the Hazel surfaces; the owner has not reversed the toggle ruling.

## The support widget — Hazel + the Human-tab removal (2026-12-23, admin-lane session)

Owner rulings 2026-12-23: the "Human support" tab is REMOVED
ENTIRELY (humans monitor ALL chats silently + intervene at their own
discretion — never a visitor-facing path, no fallback anywhere); the
free CS agent **Hazel** (NON-TEE `deepseek/deepseek-v4.1-flash`)
auto-responds on the composer lane (signed-in users get the third
picker card: Hazel · free, no quote). Web-side contract
(apps/web/src/scripts/support.ts + lib/api.js): `agentLane: true` on
EVERY picker-lane create/message post (opts out of the server-side
auto-Hazel); the composer lane passes `agentLane: undefined` (STAYS
OFF the wire — JSON only drops undefined; a `= false` default leaks
`agent_lane: false` onto the wire). The degraded-Guru-lane state has
NO fallback surface (owner order — the "unavailable" note only). The
astro whitespace-collapse LAW still binds: inline elements NEVER
start their own line after prose (the 76-glued-junctions fix,
c4dda2d). Hazel's amber styling: .support-msg-hazel in global.css.
**Hazel's avatar** (2026-12-25): `/img/brand/hazel.webp` live in the
media repo (512×512 webp q88, 30,202 B, md5 `08c46ffa…`) — the picker
card + the chat avatar load it; the `H` monogram stays the onerror
fallback. The three personas' avatars: `sage.webp` / `the-elder.webp`
/ `hazel.webp` (all `https://media.rootmyandroid.com/img/brand/`).
The api-side as-built: rootmyandroid-api/docs/HANDOFF-2026-12-23-hazel-as-built.md.

## THE TOC TEXT-JUNCTION CLASS — the fix the 76-junction sweep missed (2026-12-23, owner-caught)

The guide TOC rendered "1Know exactly what you are holding" — the step
badge (`aria-hidden` span with the number) closes DIRECTLY against the
title anchor with NO whitespace node between the elements. The c4dda2d
sweep (76 junctions) only covered PROSE-AGAINST-INLINE-TAG junctions
(`word<strong`) — a tag-against-tag adjacency with no text node is
INVISIBLE to those patterns, and so was every verification built on
them. The comprehensive detector (run it after any layout change):
scan the built HTML for `>TEXT</tag><tag…>TEXT2` sibling chains where
TEXT ends alnum and TEXT2 starts alnum — block-level junctions
(h1→p, h2→p, a→p) are CORRECT semantics (every text view breaks
blocks); the defects are INLINE sibling chains. Fix shape: the space
rides INSIDE the decorative element (`{stepNumberOf(h.text) + ' '}` —
aria-hidden, fixed-size absolute badge absorbs it; zero visual
change), or `{' '}` between flex-adjacent anchors (flex containers
ignore whitespace-only nodes visually — free hygiene). Shipped
55b7da8 + 8fb60ff: the guide TOC (both procedure guides share the
layout), the desktop header nav, the footer-bottom spans, and the
narrow-screen details menu. Live-verified: `>1 </span><a` on the
universal guide, zero inline sibling chains remaining.

## THE UNIVERSAL GUIDE'S MISSING HERO CARD — the guide-shipping checklist law (2026-12-23, owner console-caught)

The universal guide shipped WITHOUT its og/hero card — the layout
builds `ogImage = /img/guides/<id>.png` for every guide, the batch
manifest (tools/assets/og-batch-guides.txt) predates the guide, so
the hero <img> 404'd visibly on the page. THE LAW: **a new guide is
NOT shipped until its manifest line exists AND the batch renders +
OCR-verifies its card** (resumable — existing finals skip; the card
lands in public/img/guides/, the raw in og-guides-raw/ per the
source-asset law). Fixed d5a9d0f: the universal card rendered on the
Media account (the VM batch; tesseract lives on the WORKSTATION — the
OCR QA step runs there when the VM lacks it), OCR-verified headline +
"rootmyandroid.com", live HTTP 200. Third verification blind spot of
the day banked: **asset-reference audits** — a page audit greps every
src/href the HTML emits and curl-checks each (text + junction scans
never see a 404 image). NOTE for console triage:
`static.cloudflareinsights.com … ERR_BLOCKED_BY_CLIENT` is the
visitor's own ad-blocker eating the CF Web Analytics beacon —
client-side by design, NOT a site defect.

## GUIDE CALLOUTS — the design of record (owner orders 2026-12-23)

The two universal panels on every procedure guide are CALLOUTS, not
plain panels (d2e16fc): "Cable or wireless?" = the INFO card
(callout-info: solid cyan gradient tertiary-container → raise, ℹ️
info-circle icon, "Good to know!" kicker, body text-on-tertiary-
container); "Match the build — no updates mid-journey" = the WARNING
twin (callout-warn: solid amber gradient warn-container → raise,
⚠️ triangle-alert icon, "Warning!" kicker, body text-on-warn-
container). SOLID-GRADIENT is the owner ruling — translucent tints
(bg-x/12) show the page background and are NOT the callout look. The
warn family gained its M3 container pair (--color-warn-container +
--color-on-warn-container, theme-swapped: dark #524100/#ffe08c,
light #ffe08c/#524100) — the pattern for any future semantic
callout family (ok/error would follow the same shape). Live-verified
both cards + both theme token values in the served CSS.

## SPACING STANDARD + THE SEVENTH REASON (2026-12-23, session end)

- **The inter-section spacing standard is sitewide** (9fe16ce): the
  guide section gaps tripled per owner order (mb-2 → mb-6 on every
  section boundary — hero, TOC, callouts; inside-card rhythm
  untouched), AND the global `.panel + .panel` fallback rose
  1.25rem → 1.5rem so ANY adjacent stacked panels anywhere meet the
  same standard. The `.steps-grid`/`.tier-grid`/`.dl-grid` structural
  exemption (grid cards, flush by design) stays. Device/app-detail/profile
  layouts already breathed at mb-6/7/8 — the guide layout was the
  outlier.
- **The seventh reason to root** (0d96baa, owner order: "we should
  add this as a REASON to root, 'updated patches, well past
  expiration date'"): why.astro's benefits grid gained "Patches well
  past expiration date" — the fully-orphaned-kernel facts (vendor
  quits first, upstream LTS dies next; the Pixel 5's last kernel
  Nov 2023, Linux 4.19's final patch 4.19.325 on 2024-12-05), heading
  now "Seven benefits". Pairs with the /KernelSU page handoff
  language (admin repo, HANDOFF-2026-12-23-web-kernelsu-page.md).
- **/KernelSU page**: exists as a Profile-family SEO mock
  ("full version in a future session"); the upgrade spec with all
  verified KernelSU/GKI facts + the orphaned-device language is the
  admin-repo handoff above — the web lane's build.
