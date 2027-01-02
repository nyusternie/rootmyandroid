# AGENTS.md — Root My Android (operational core)

> COMPRESSED 2026-12-26 by owner order: OPERATIONAL law only. The complete
> pre-compression record (5,041 lines — every session state, ship chronicle,
> incident narrative, F-Droid release history, and superseded ruling) lives
> VERBATIM in docs/AGENTS-ARCHIVE-2026-12-26.md. Per-session detail:
> docs/HANDOFF-*.md. Incident log: docs/VIOLATIONS.md. Where this file and
> the archive disagree, this file wins.

## Mission

rootmyandroid.com — a paid service on a Mullvad-style account model: no
email, no password, the random 16-digit account number IS the credential.
The free core: an **ADB device scan** (browser, read-only) that produces a
rooting / upgrade plan. Two paid products:

| product        | plan | price | period    | device cap |
| -------------- | ---- | ----- | --------- | ---------- |
| — (free core)  | Free | $0    | —         | —          |
| Guardian Angel | LITE | $5.00 | 30 days   | 2 devices  |
| Guardian Angel | PRO  | $30.00| 365 days  | 5 devices  |
| Rootz          | LITE | $2.00 | 30 days   | —          |
| Rootz          | PRO  | $15.00| 365 days  | 5-relay-cap|

Top-ups are prepaid: add time anytime, no auto-renewal, no stored card.
Rootz presents first and foremost as **the Android AI Harness** —
open-model, on-device AI (category framing only; model family names never
in public copy).

## Repository layout (pnpm workspace)

```
apps/web            Astro 7 static site (content pages zero-JS; vanilla TS
                    modules on app pages call the API at /v1)
apps/android        RN 0.88 main app (com.rootmyandroid), jest
apps/ios            RN 0.88 monitoring shell (bundle id com.rootmyandroid;
                    apps/android is com.rootmyandroid.preview)
apps/guardian-angel RN 0.88 (com.rootmyandroid.guardian_angel), jest
apps/rootz          Plain Gradle/Kotlin (com.rootmyandroid.rootz); the APK is
                    ALSO the relay daemon on non-rooted phones
apps/rootzd        Rust daemon for rooted devices
apps/desktop        Tauri v2 SCAFFOLD ONLY (see its README), not in CI
packages/shared     theme + typed /v1 API client (TS source, no build step)
.agents/skills/     brand-image (brand canon), build, device-unlock,
                    fdroid-submission
.github/workflows/  web.yml, android.yml, android-preview.yml, rootz.yml,
                    rootzd.yml
```

- pnpm 11.x (`packageManager`); Node ≥ 18.17 (CI: 22). Never commit
  node_modules/yarn.lock/package-lock.json.
- `nodeLinker: hoisted` in pnpm-workspace.yaml is REQUIRED by RN tooling —
  never remove.
- The API Worker (`rootmyandroid-api`, serves /v1), `rootmyandroid-admin`
  (admin dashboard), and `rootmyandroid-relay` live in SIBLING repos.
  Keep their contracts in sync deliberately (beacon wire contract in
  src/scripts/analytics.ts + src/lib/api.js).

## Commands + CI + runners

| Task            | Command                    |
| --------------- | -------------------------- |
| Install         | `pnpm install`             |
| Dev server      | `pnpm dev`                 |
| Type-check      | `pnpm check`               |
| Test (all pkgs) | `pnpm test`                |
| Build (static)  | `pnpm build`               |

CI on master: check → test:coverage → build → deploy apps/web/dist to
Cloudflare Pages (web.yml).

**THE APK SIGNING LAW (owner order 2026-12-26, the rootz debug-key
incident — full law in .agents/skills/build/SKILL.md, incident in
docs/VIOLATIONS.md (o)):** every published APK carries a STABLE pinned
signer — the upload key (cert SHA-256 1c59c433…, the same identity the
F-Droid recipe pins) for the main app, Guardian, AND Rootz — never a
per-machine debug key. All four APK-publishing workflows (android,
guardian, rootz, android-preview) carry the CERT GATE: `apksigner
verify --print-certs` against the pinned hash, publish refuses on
mismatch (negative-test-proven). No cert → FAIL, never grab-and-publish.
After ANY infrastructure move, verify the served artifact's cert.

**Standing pre-push gates:**
- **CI DISCIPLINE (owner order 2026-12-27, verbatim: "DO NOT RUN CI ON
  EVERY UI CHANGE — PUSH THE UI CHANGES ONE AT A TIME, THEN BEFORE WE CUT
  THE RELEASE RUN ONE CI AND RESOLVE ANY ISSUES"):** the UI-iteration
  loop runs on NO CI — per change: commit → push the REVIEW BRANCH
  (branch pushes never trigger web.yml — master only) → `gh workflow
  run android.yml --ref <branch> -f build_only=true` (assembles ONLY;
  the apksigner cert gate ALWAYS runs — the signing law is never
  skipped) → adb install on the attached device → owner review.
  Master pushes are RELEASE EVENTS ONLY — the accumulated UI commits
  reach master exactly once. ONE CI before the release cut owns the
  full test suite + every flake rerun; nothing test-related is
  dispatched or rerun outside that point.
- `astro check` runs whenever ANY .ts file changed (it type-checks TEST
  files too — vitest says nothing about types). Verify by grepping the
  `- 0 errors` SUMMARY LINE, never per-line output (ANSI colors false-pass).
- Coverage floor 91 in apps/web/vitest.config.js — never lower it, never
  delete a test to go green. Behavior over lines; no denominator games.
- `tools/check-web-styling.mjs` + `tools/check-pinned-versions.mjs` run in
  `pnpm check` and gate the build.
- New wire-waits in suite-tested scripts take EXPLICIT vi.waitFor timeouts
  ({ timeout: 20000 } convention; the 1s default is a shipped CI-red).
- NO bare vi.waitFor anywhere (the 2026-12-26 sweep hardened all 23
  stragglers in support.test.ts — the storming-VM reds rode exactly
  those; a new bare wait is a regression).
- Support-widget DOM tests END through the New-conversation kill
  (startNewChat → session=null + stopPolling) so the 4s poll chain dies
  with the test window — an un-killed chain is a bare-setTimeout zombie
  that survives happyDOM.close() and starves later long-wait tests
  (bisected 2026-12-26; see VIOLATIONS (p)).
- Every network-guarded waitFor in existing suites carries { timeout: 5000 }.
- Before ANY non-docs push: check the WEBHOST VM uptime (`ssh` the webhost
  VM, `uptime`) — a 15-min load avg above ~2 = WAIT (the storm window reds
  even green bytes; measured twice 2026-12-26 — the ship AND its revert
  both red mid-storm, both green on the calm box).
- Before any push: `git diff --name-only @{push}` — classify files. If every
  changed file is a non-executable artifact (*.md, docs/**, LICENSE,
  workflow config) the push MUST trigger nothing; a started run means the
  filter is wrong: cancel it, fix it, do not poll it.
- Before any android dispatch: check the runner box is calm (two runner
  services share hardware; a PR merge IS a push — wait for its run). A cwd law
  (VIOLATIONS (u), 2026-12-27): every apps/web gate command chains
  `cd …/apps/web &&` INSIDE the single command — the harness resets
  cwd between tool calls, and a gate run from the repo root reads the
  ROOT project (a false pass/fail either way; a root `astro build`
  also writes dist/ + .astro/ junk at the repo root).

**Runner topology (owner ruling 2026-12-18):**
- WEB lane → `[self-hosted, webhost]` = the local webhost runner VM
  (~/actions-runner). No systemd — nohup session process; if a job dies with
  NO step marked red, restart run.sh + rerun. The VM has crash-looped
  before (the hypervisor start-vm recovers it; the runner
  auto-recovers). Post-reboot clock can be ~10h off — verify on next
  touch, never change it mid-job.
- ALL OTHER lanes (gradle, cargo, jest) → the runner-label
  `[self-hosted, blackhost]` = the render-box runner (the label
  string is a legacy config token in the workflow files, not a host;
  user gh-runner, systemd). Its guest CPU has
  no AVX — the web lane SIGILLs there; never point web work at it.
- A runner is READY only after a real green run (never on specs alone).
- Gradle TASK-NAME LAW: this project's AGP registers DEBUG unit-test tasks
  only (`testFdroidReleaseUnitTest` does not exist) — verify task names on
  the runner before writing them into a workflow.
- rootzd lane: cargo/rustc/rustup symlinked /root/.cargo/bin → /usr/local/bin
  on the namecheap box (GITHUB_PATH does not survive step boundaries there).
- web.yml pins the runner's cached node directly (RUNNER_TOOL_CACHE) — the
  setup-node manifest fetch hangs on the VM's egress. Recovery for a wedged
  run: `gh workflow run web.yml --ref master`.
- Known flake: src/lib/e2e.test.ts can exceed vitest's 5s testTimeout on
  the VM under load — raise the timeout when the web lane is next touched;
  rerun-failed-job is the interim recovery.

## Hard rules

1. **Tests gate deploys.** `pnpm test` and `pnpm build` must pass before
   anything deploys. Never deploy with failing/skipped tests.
2. **Minimum diff.** Preserve logic, comments, debug sections, blank-line
   structure. 1:1 parity unless a change is explicitly asked. Treat every
   file as production-critical.
3. **No guessing.** If a fact (device behavior, ADB semantics, payment
   capability) cannot be verified from the repo or an authoritative source,
   say so and ask. Detection rules cite observed sources; unknowns render
   "unknown".
   3a. **Public repo — private matters stay out.** Never put billing
   internals, payment-provider details, business/entity formation, account
   numbers, or wallet addresses into git. Commit messages describe code only.
4. **Static export.** apps/web is Astro static. Client JS = the vanilla TS
   modules on app pages only; content pages ship ZERO JavaScript. Sanctioned
   exceptions (complete list): the landing page `/` (banner-dismiss inline),
   the Base.astro head test-mode arm+badge inline (every page), the
   /guides index search filter (complete static list renders unfiltered
   without JS; individual guides stay zero-JS), and **the support/
   engagement widget on EVERY page** (owner order 2026-12-28 — "EVERY PAGE
   MUST ENCOURAGE USER ENGAGEMENT"; Base.astro imports
   src/scripts/support.ts site-wide — the permanent agent rail + the
   docked chat).
5. **Guides are content collections** (src/content/guides/*.md). URL split:
   index; /guides = searchable index; one-way 301s only
   (never bidirectional — they loop). Every guide ships WITH its hero/og
   card (every card batch-renders + OCR-verifies upstream — no guide
   page ever renders a 404ing image). App detail
   pages /app/<package>: curated only, package name verified upstream, no
   ratings/counts/screenshots; the device block is client-side only (an
   indexed page never reveals who has what). /apps.json is the build-time
   manifest; system apps never link.
6. **Never wipe third-party app data.** No pm clear/uninstall on any package
   other than our own (com.rootmyandroid{,.preview,.guardian_angel,.rootz}).
   Even ours — and ALWAYS for system-level packages — requires a separate,
   explicit same-turn confirmation naming the exact consequence.
7. **Web styling is 100% Tailwind v4** via global.css + @theme. The @theme
   tokens ARE the M3 role set (hexes from packages/shared/src/theme.ts;
   m3Dark default, m3Light under [data-theme='light']); legacy token names
   are aliased; new styling uses canonical M3 names. Utilities in markup;
   shared classes composed with @apply inside @layer base/components; no
   inline style="", no <style> blocks, no other styling systems. ONE
   exception: runtime-computed values may ride a CSS custom property set in
   style={...} and consumed by an arbitrary-value utility; client scripts
   may write .style.* at runtime.
8. **Dependencies are pinned — always.** Every specifier EXACT (workspace:*/
   file: inherently exact). .npmrc save-exact; check-pinned-versions gates
   CI. Pin to the resolved lockfile version, then pnpm install to sync.
9. **Sibling repos are READ-ONLY.** The agent may read/verify in
   rootmyandroid-api, rootmyadmin, rootmyandroid-relay etc., and NEVER
   edit, commit, push, deploy, or provision there — credential possession
   confers NO authority. Requests to owning teams = handoff docs in THIS
   repo's docs/ only. Only a direct, same-task owner instruction suspends.
10. **Date-based versioning, universal:** `YY.M.D` (e.g. v26.12.24);
    Android versionCode increments independently (YYYYMMDD since 26.12.20).
11. **Credentials live only on the build/CI hosts — always two copies,
    never one (byte-identical, sha256 both).** Rotation rewrites BOTH.
    Never on the workstation, never in git. The full verified pair
    inventory (the VT key, runner secrets, CF envs, gh config,
    support-mailbox env, the NanoGPT key, the upload keystore — and
    which host carries each copy) is recorded in the PRIVATE lane
    docs, never in this public repo. Read secrets where they live; do
    not copy them here.
    them here.
12. **Workstation command timeouts ≤ 60 s; poll in bursts; never block on
    long waits; check completion before re-running.** Sustained transfers
    through this host are broken — use the healthy legs (the namecheap
    runner, the
    phone's own HTTPS). Harness rule: never set a tool timeout > 180 s;
    long work runs detached (nohup) + polled.
13. **VERIFY BEFORE PUSHING.** "IF YOU ARE NOT 100% SURE THEN FUCKING TEST."
    Effect claims (no-op/safe/dead/identical) need an evidence token
    [path:line | command+output | job id]. The word "confirms" is banned in
    plans — a step says *tests*. Revert-first on red (revert to last green
    BEFORE diagnosing). One semantic change per recipe commit. Incidents go
    in docs/VIOLATIONS.md — the metric is zero REPEAT violations.
    **13a fdroiddata preflight** (before ANY recipe commit): copy the exact
    recipe to /Workspace/fdroiddata/metadata/<appid>.yml (local fdroidserver
    2.4.4), run `fdroid lint <appid>` then `fdroid scanner <appid> -e >
    /tmp/scan.out 2>&1; grep -c 'ERROR:' /tmp/scan.out` — count MUST be 0
    (exit code lies). sha256 the recipe; tested bytes = committed bytes.
    **13b** fork writes go through one wrapper that refuses to POST content
    without a passing preflight record for that exact sha256 — a direct
    commits POST is itself a violation.
14. **Text readability floor** (owner-ruled): no text at retired grey tiers
    (#9aa3ad/#8b95a3/#6b7280/#5b6673/#ccd4de/#c0cad6/#b1bcc9 banned); dark
    ladder rides on-surface-variant stepped toward on-surface; light theme
    CONFIRMED GOOD — never retune without a fresh ruling. Placeholder text
    is the ONE subtler tier (placeholder:text-faint). Enforced site-wide by
    check-web-styling.mjs, content .md included.
    **Space-swallow gate:** in .astro, a newline directly between an inline
    tag (<a|em|strong|code|span|b|i>) and adjacent text SWALLOWS the
    rendered space (all three shapes incl. prettier's split close). Contact
    must be same-line, or `{' '}`. CI-gated. Also: a tag-against-tag
    adjacency with no text node is invisible to the prose sweep — after any
    layout change, scan built HTML for inline sibling chains (the fix: the
    space rides INSIDE the decorative element, or `{' '}` between
    flex-adjacent anchors).
15. **Inspiration-source hygiene.** A third-party app/service studied as
    inspiration is NEVER named in this repo (docs, commits, comments,
    metadata) and its code/assets are never copied. We take the FEATURES
    and write our own code. The source may be named in chat only.
    **15a. NO USERNAMES on the public record** (owner order 2026-12-29):
    third-party people-handles never appear in tracked files OR commit
    messages — they can trigger platform alerts/mentions when pushed;
    roles, rulings, quotes, and facts stay, handles go ("the
    maintainer", "the reference app"). App/package NAMES of reviewed
    apps follow rule 15: not in OUR docs either. The 2026-12-29 sweep
    cleaned the historical record; grep the tree before any push that
    quotes platform activity.

## Web standing rules

**SEO:** Base.astro owns sitewide meta (OG/Twitter cards, theme-color,
favicons, Organization + WebSite JSON-LD; og-image overridable per page).
Page schema lives in the page and MUST mirror visible copy — never publish
schema for content not on the page, never invent ratings/reviews. robots +
sitemap ship from apps/web; keep every indexable page in the sitemap.
Page-purpose ruling: /resident-gurus = the HUMANS page (Sage, The Elder,
FAQ + schema), /agents = the AI-AGENT platform page — coexist, never merge.
Profile pages (ten third-party + Qustodio) share Profile.astro: brand-cased
paths canonical, case variants 301, facts sourced from the vendor's own
site with fetch date, art on the media host. llms.txt carries our-kernels
and community sections (agent-facing discovery). Media URLs are ABSOLUTE
media.rootmyandroid.com URLs now — local /img paths are a regression.
**OG copy rulings (owner 2026-12-28):** banner/card titles carry NO
periods and TITLE CASE; ogImageAlt never leads with a third-party brand
— KernelSU et al. are mid-copy mentions only (feature-first: "free
downloads, branded boot animation, root built in via KernelSU").
NO PRICING in banners — dollar amounts never appear in banners or
ogImageAlt texts ("free" claims allowed; prices live on /pricing and
in the dictionaries only). Banner copy SELLS — benefits-first,
marketable, never a spec sheet. **The Modern Robot is a STYLE** (owner
2026-12-28: "IT IS A STYLE! NOT LITERALLY!!!"): one character, a
UNIQUE scene per banner page — never the one base cutout pasted
everywhere; the SU superhero render and the persona arts are
hero/persona/page-art only, never banners (the icon surface carries the
Modern Robot bust — next paragraph).
**SCAN glyph (owner order 2026-12-31 — across ALL platforms; AMENDED
2027-01-01 for Android):** the web SCAN icon stays a MAGNIFYING GLASS
(circle + handle) — `Base.astro` `footerIcons.scan` (header CTA,
megamenu, footer CTA, footer link). **The Android nav's SCAN tab is now
a DEVICE PANEL WITH A PULSE LINE** (`apps/android/icons.tsx` `scan`,
owner order 2027-01-01: "replace the magnifying glass for the SCAN tab
into some other alternative"; commit `8c2788fa`). Never the
bracket-corner scan glyph (it read too close to the QR scanner icon).
Web commit `8b58777` (CI `53060058010`), Android `cfb37a6` (the
2026-12-31 magnifying glass) → `8c2788fa` (the 2027-01-01 pulse panel).
**CONCIERGE glyph (owner order 2027-01-01):** the Android Concierge tab
glyph is a CHAT BUBBLE WITH THREE DOTS (`apps/android/icons.tsx`
`concierge`, the 'bell' name retired) — "change the 'notification bell'
icon into something MORE APPROPRIATE for our Concierge" (`b402e42d`).
**/discover.json (2027-01-01, master `d6f4b72`):** the build-time feed
manifest the Android DISCOVER tab reads — `apps/web/src/pages/
discover.json.ts` + `src/lib/discover-feed.ts` (the 4 live kernels, 5
guides, 3 promo films and 15 Why Root? solutions = 27 items; dated
newest first, undated Why solutions after; generated from the live
content so adding a guide/kernel/solution updates the feed with no app
release).
**HOMEPAGE OG VERBIAGE (2026-12-31, media handoff
`docs/HANDOFF-2026-12-31-home-og-verbiage.md` — commit `0501acd`, Web CI
`53052903426` green + deployed):** the homepage title is **"Unlock the
FULL Power of Your Android Phone"** (`en/home.ts` metaTitle; renders as
`<title>` + `og:title` with the Base suffix = 62 chars rendered — 2 over
opengraph.xyz's 60-char target); `metaDescription` shortened 195 → 124
chars (opengraph.xyz: og:description truncates ~125) to "Unlock the FULL
power of your Android phone — on-device AI, a de-Googled OS, and
privacy-first parental controls. Free scan."; `schemaAppDescription`
verb aligned; `Home.astro` ogImageAlt updated; all six locales'
metaTitle/metaDescription/schemaAppDescription translated. Media image
`media.rootmyandroid.com/img/og/home.png` verified live (md5
`ff10295c69cd03f5493e4ec57982521d`, 1200×630, OCR: new title + lede + CTA
"Scan Your Device — FREE!" — opengraph.xyz's missing-CTA flag is its own
detection miss; its "description 20 characters" reading contradicts the
live tag). why.ts order confirms the TOP 3 benefits = AI Harness,
De-Googled OS, Parental Controls.

**Icons (owner orders 2026-12-27 + 2026-12-29 — the circular masks
clipped the right antenna, the right foot and the cape; then the owner
ruled the Modern Robot BUST replaces the SU render and the sizes go to
the LARGEST safe value):** the metric is the SILHOUETTE's max radius
(every content pixel; the bbox diagonal wastes the empty corners) — the
content's farthest pixel at **0.611** of the half-canvas for the Android
adaptive foreground (the 66dp safe zone of the 108dp canvas exactly, the
binding spec), **0.88** for the legacy mipmaps (the round mask's full
circle at 1.0), **0.80** for the Play 512 and the web
icon.svg/apple-touch/brand-mark + the iOS AppIcon set (the maskable 80%
circle's own boundary; the Google SERP favicon circle and the iOS
squircle fit inside). Source art = the media repo's
`tools/assets/icon-modern-bust-v3.png` (an RGBA cutout — the generators
take the mask from the alpha channel). The PNGs are GENERATED, never
hand-tuned: `apps/android/tools/gen-launcher-icons.py` +
`apps/web/tools/gen-brand-icons.py` (both read the shared brand source
art; the brand-image skill's icon safe-zone
law carries the full table). icon.svg is the 128px safe-master PNG
embedded as base64 — NOT a hand-drawn vector.

**i18n:** Astro native; defaultLocale 'en' unprefixed; locales
en/zh/ru/ko/es/ar/de (ar = RTL, dir on <html>); NO fallback configured — an
untranslated page must never emit a locale URL. **PLATFORM-CONSISTENCY LAW
(owner order 2026-12-26): LOCALIZATION IS ALWAYS CONSISTENT ACROSS OUR
PLATFORMS — web and mobile carry the SAME supported locale set (web
en/zh/ru/ko/es/ar/de today; the app en/es/ar — de/zh/ru/ko follow on the
release train; every new web locale obligates the matching app locale and
vice versa).** i18n.ts is the SSOT
(LOCALES, LOCALIZED_ROUTES allowlist, DICTS; helpers localeOf/dictFor/lp/
alternateLinks). Per-page pattern (6 steps, exact): typed en dict →
component with d.<section>.* + lp() hrefs + JSON-LD from the same dict →
route wrappers ×6 → translations typed `typeof en` → register imports +
DICTS + LOCALIZED_ROUTES → build + diff (only hreflang/og:locale/switcher
may change). LOCKSTEP: a route ships COMPLETE in all six locales or not at
all. Glossary: product/plan names, prices, commands, status labels never
translated. Localized today: /, /pricing, /guardian-angel, /rootz,
/downloads, /account, /pay, /guru. Next candidates: /why, /how-to
(the /rooting URL is DEAD — renamed 2026-12-29; /rooting + /howto +
/how 301 to it), /parents. Guides need a separate MD-per-locale strategy. /resident-gurus +
/agents stay English-only deliberately. OPEN: ar physical-utility RTL visual
pass (owner window).

**Promo videos:** three films on media.rootmyandroid.com
({rootz,guardian-angel,app}/promo.mp4 + poster.jpg + captions.vtt; ledger
manifest.json). Element: <video controls preload="metadata" playsinline
poster> + cross-origin <track kind="captions"> (media host sends CORS);
zero JS. No video bytes in this repo. Copy = videoH2/videoP/videoFallback
keys ×6; the owner reviews every cut; updates re-render outside this repo
(URLs stable). KNOWN STALE: "Ninety seconds" in the three en dicts vs the
1:35–1:52 cuts — fix rides the next code push.

**Downloads page:** the Play Protect panel (two real Pixel 5 screenshots on
the media host, lazy, explicit dims, 2-col ≥720px) is trust surface.
GRID LAW (auto-reset + CI gate, 2026-12-30): a .panel that is a cell of a
grid/flex container MUST NEVER take the stacked-panel margin — the global
.panel + .panel margin is auto-reset for any grid/flex container
([class*='grid'] / [class*='flex'] / .row > .panel + .panel in global.css),
and a grid/flex container class whose name lacks 'grid'/'flex' MUST carry
an explicit .panel + .panel reset there (e.g. .howto-choices). Enforced by
the GRID LAW gate in tools/check-web-styling.mjs (born from the /how-to
choice cards staggering: the 2nd .panel sat 1.5rem lower than the first).

**/kernels:** live EN surface; src/data/kernels.ts is the tracked index
(codename-keyed, NEVER the TWRP frontmatter) — NEW-DEVICE ADD LAW: one row,
zero layout edits. The release sha is the download trust surface — re-verify
on every release-row change. Hero art: /img/kernels-hero.webp (cyber two-column
hero, 2026-12-30); OG poster /img/og/kernels.png now rides the same scene.
THE CARD GRID + PER-KERNEL PAGES (owner order 2026-12-31 — admin handoff
HANDOFF-2026-12-31-web-kernels-ui.md): /kernels renders two headed card
groups — Managed Kernels (live && !experimental) and Experimental Kernels
(experimental) — minimal cards (banner image + device + codename + version
+ LIVE/EXPERIMENTAL chip + 2-3 highlight chips) linking to the per-kernel
detail pages /kernel/<codename> (src/pages/kernel/[codename].astro,
getStaticPaths over the live rows; the lifted per-kernel sections verbatim:
blurb, experimental disclaimer, requirements, the trial callout + the
boot-animation module story, sha256 + sizes, the download buttons with
the kernel_download beacons, the plain-English note; ogImage = the
banner). kernels.ts gained `banner`, `highlights` and the optional
`bootImage` (the GKI-class releases ship boot-<codename>-<version>.img —
bootImageName() falls back to boot-rootmyandroid-<codename>-<version>.img
for the pre-GKI rows); the bluejay row (Pixel 6a, v26.12.31, the second
EXPERIMENTAL kernel — HANDOFF-2026-12-31-web-bluejay-card.md) landed in
the same wave. Banner posters live at media.rootmyandroid.com/img/kernel/
{redfin,crosshatch,panther,bluejay}.png (deployed + purged 2026-12-31,
manifest count 194). Device.astro's kernel CTA links /kernel/<codename>.

**Brand identity:** read .agents/skills/brand-image/ before ANY image task.
Characters: SU superhero (default), Guardian Angel (golden halo, no cape),
Colonel Soo (Rootz PRO; FINAL name since 2026-12-24 — never "Colonel Su").
"Guru" belongs to the AI-assistant surface, never the mascot. Hard rules:
- **THE WINGS ARE BANNED FOREVER (owner order 2026-12-27, asked twice):
  the winged robot icon is purged from every platform — web favicon,
  header, footer + the app header. The cape render (hero-su) stays the
  only acceptable HERO/banner character, ever; the icon surfaces carry
  the Modern Robot BUST (next line), never a winged glyph — a winged
  glyph on any surface is a regression.
Android green #3DDC84; no root/plant motifs; the ICON surface is the
Modern Robot BUST — head + chest, both arms down and hands empty, the
cape over both shoulders, the SU chest shield in frame (owner order
2026-12-29, superseding "full body" for icon surfaces ONLY; banner and
hero art stay full-body per the style law);
typography rendered by the image LLM, never composited in post. New art
lands outside this repo — this repo
carries URLs only. Persona avatars (2027-01-01 Cyberpunk 2077 cyborg
makeover): media /img/personas/{sage,the-elder,hazel}.webp; Qwen (local
LLM) = the official Qwen3 logo, ICON ONLY (no words), hosted under
/img/agency/{qwen-icon.webp,qwen-logo.png} — qwen-icon.webp is the app's
avatar URL (cache-busted 2027-01-01: the old qwen.webp URL was first
deployed as the full logo WITH words and is immutable-cached on devices) —
wiring brief docs/HANDOFF-2027-01-01-PERSONA-MAKEOVER.md
(the pre-makeover /img/brand/{sage,the-elder,hazel}.webp files remain live
until the client switch lands).

**UI/UX laws (sitewide):**
- **Scrollbars (owner order 2026-12-29):** the MAIN page scrollbar
  keeps its NATIVE WIDTH — custom colors only, via the standard
  scrollbar-color (accent-dim thumb over the page track; never
  ::-webkit-scrollbar on html — that would change the width). The
  CONVERSATION scrollers (the drawer body + the message view) are VERY
  THIN (0.25rem webkit pseudos; Firefox gets scrollbar-width: thin via
  an @supports-not-webkit block — setting scrollbar-width in Chromium
  DISABLES the pseudos and lands ~8px) in the GURU-energy cyan family
  (tertiary over inset). Raw CSS rules in global.css like the
  ::placeholder precedent — @apply never emits on scrollbar pseudos.
- **Header/footer gradients (owner order 2026-12-29):** the header bar
  rides a VERTICAL gradient whose BOTTOM matches the existing page/88
  background exactly, the top DARKENED one surface step — inset in the
  dark theme, but `raise` in light (inset is a WHITE well there); the
  scoped light stop override lives next to the bar rule. The footer's
  base gradient is HORIZONTAL (the 12-25 page →
  surface-container-lowest pair at 90deg); the primary glow + circuit
  tile + watermark layers unchanged.
- **Header brand wordmark (owner order 2026-12-29):** "Root My Android"
  does NOT fit on small screens — under 560px the header shows the
  brand-mark ICON + the buttons only (the wordmark span hidden
  min-[560px]:inline, the space riding INSIDE the span per the
  whitespace-collapse law; aria-label keeps the link named — the img
  is decorative). Desktop ≥ 560px renders both, unchanged.
- **Cyberpunk 2077 footer + brand chips (owner order 2026-12-29):**
  the footer is a self-contained dark neon console in BOTH themes —
  `.site-footer` re-binds the M3 dark token ladder locally + the neon
  trio (yellow #fcee0a / cyan #00f0ff / magenta #ff2a6d); the CTA band
  is the mobile-harness.com bottom-band reference (full-bleed
  hero-scan.webp cover, min-height 35rem, headline clamp(3rem,8.5vw,
  6.5rem), the accent split on d.home.heroScanCta's ' — '); the footer
  brand block and the header brand are HUD chips (clipped corners,
  yellow/cyan corner ticks, uppercase glitch wordmark). The footer
  watermark is `/brand-mark.png` (the transparent RGBA cutout), NEVER
  `/icon.svg` (its embedded 128px PNG carries the baked #0E0F13 tile;
  the favicon keeps that tile). Every existing footer link/social/
  theme/lang/API item and the header's icon-only-under-560px +
  aria-label are preserved. Full record:
  docs/HANDOFF-2026-12-29-WEB-CYBERPUNK-FOOTER.md.
- NEW-SECTION LAW (owner order 2026-12-26): EVERY new page section
  ships with CUSTOM MEDIA/GRAPHICS — no text-only new sections. The art
  lands through the MEDIA team (they generate what the web lane needs;
  owner ruling 2026-12-26), published at media.rootmyandroid.com — this
  repo carries URLs only.
- Spacing standard: section boundaries mb-6+; global .panel + .panel
  fallback 1.5rem; the grid exemptions stay. Port a panel = port its
  SPACING TOKENS.
- Attention-modal standard: a11y-dialog + src/scripts/modal.ts — any
  STOP/LOOK/ACT surface goes through showModal (labels from body data-*
  ×6). Standing rule for every new flow.
- ::placeholder colors ride an explicit raw `color: var(--color-faint)`
  rule — @apply on pseudo-elements silently vanishes in this Tailwind v4
  setup; do not re-apply-ify.
- hidden toggles: scripts toggle the hidden ATTRIBUTE, never the Tailwind
  class; test fixtures mirror production markup byte-for-byte.
- Toast pattern: .toast snackbar (role=status, aria-live=polite,
  auto-dismiss 2.5s).
- Guide callouts design of record: info = solid cyan gradient
  (tertiary-container→raise, ℹ️, "Good to know!" kicker); warn = solid
  amber gradient (warn-container→raise, ⚠️, "Warning!") — the warn M3
  container pair lives in @theme. Translucent tints are NOT the callout
  look. Any future semantic family follows the same shape.
- KAO countdown banner: our own head-script counter, ceil() to
  Date.UTC(2027,0,1); JS-only swap (static sentence = no-JS fallback);
  post-deadline = zero-state copy, never a negative number. NEVER vendor
  the GPL banner.js. Campaign name + URL never translated. Do not overclaim
  (F-Droid is not in the initial activation list).
- Pricing FAQ: src/components/PricingFaq.astro (self-contained; schema from
  the same dict array) renders on /pricing, /rootz, /guardian-angel, /guru.
  RETENTION CLOCK (OPTION A): from the backup's CREATION, plan active or
  not — never a restart-at-expiry clock.
- App UI: Alert.alert BANNED forever — ConfirmSheet house pattern (bottom
  sheet, Cancel + action, backdrop-tap cancels); OS dialogs only for OS
  actions. Async buttons disable AND dim (opacity 0.5) with Working…
  feedback.
- Equal-height cards: containers stretch for free — balance the CONTENT
  line counts.
- Feature rows: hanging indent (absolute checkmark + pl-[1.6rem]).
- /rewards: referral page live (GET /v1/referrals/{n}: masked rows only —
  the number IS the credential; µGURU strings; unknown milestone keys
  render verbatim; three-state null semantics) + THE BADGE & STARS GRID
  (2026-12-31, released in v27.1.1): 11 badge cards rendered from
  POST /v1/badges (the owner review 2027-01-01: 14 → 11 — scholar,
  hands_free, path_finder removed; scanner ladder 1 / 3 / second device
  / 10 / 15 scans; rooted rung 5 "Rooted for 3 days"; the catalog owns
  names/rungs/
  max_stars; progress is server-derived — never client-attested; non-200
  → the honest pending line, never mock progress); the cards carry ONLY
  the stars (centered ABOVE the art) + the art — every detail lives in
  the badge's bottom sheet (a11y-dialog `#badge-sheet`: the FULL-COLOR
  badge art top-right, name, stars +
  label, unlocked note, the objective ladder with the next objective
  highlighted, and any badge-specific UI — the Follow gate: lock note +
  share-referral action + handle-paste Verify → honest per-step
  outcomes; 503 = "coming soon"); the HYBRID art loads REMOTELY from
  media.rootmyandroid.com/img/badges/<id>.png in one 96px slot (missing
  → locally bundled /img/badge-missing.png, swap once); greyed cards
  until unlocked (CSS filter), the unlock animation + the "+1 GURU"
  toast once per badge per device (`localStorage` `rma.badges.celebrated`);
  beacons badge_view / follow_verify_attempt / follow_verify_pass;
  `orderBadges` pins The Rooted to index 1 and The Follow to index 2;
  list items use a hanging indent.

## Payments (standing law)

- **Buyer-facing vendor:** "House of SDOT, LLC" (payeeNote under every
  PayPal mount; the LLC name is NEVER translated). Eventual rename to
  "ROOTED DROID LLC" is owner-stated, not shipped.
- **PayPal is plan-time, top-level redirect:** the v6 SDK renders the
  button only; the click creates the order and navigates the TOP-LEVEL
  page to the API's approve_url. THE POPUP ERA IS DEAD — never
  reintroduce a popup PayPal flow. Capture fires on RETURN (?paid=1 →
  /account captures + refreshes; the api wires return_url there
  server-side).
- **Card-acceptance signal** (cardNote ×6: "no PayPal account needed for
  cards") is TRUTH-GATED on the merchant guest-checkout setting
  (confirmed ON 2026-12-25) — the promise leaves the line if it turns off.
- **Rails live on all three pay surfaces** (/account, /rootz,
  /guardian-angel via UpgradeRails.astro + plan-rails.ts): PayPal/CC
  PRIMARY, crypto secondary below. Distinct gradient wrappers (PayPal the
  accent-green money family; crypto the tertiary-cyan family). Accepted-
  cards row = six simple-icons glyphs + six name chips (MAESTRO, UNIONPAY,
  ELO, HIPERCARD, EFTPOS, CARTE BANCAIRE — never a fabricated logo).
- **NO PLAN IS EVER PRE-SELECTED** (owner order): every plan radio ships
  unchecked everywhere; no-pick continuation (PayPal button, crypto
  button, chips) fires the attention modal with pick-first guidance
  (errNoPlan + errCryptoPickPlan ×6). No default-checked radios anywhere,
  ever.
- **NO PRICES ON THE HOMEPAGE** (owner ruling 2026-12-26): homepage tier
  cards stay feature-only; /pricing is reachable from the header nav
  (live ×6) and the planned media featured section links it as well.
- **GURU is CRYPTO-ONLY forever** (r.72 — there has never been a card rail
  on NOWPayments; cards are PayPal). /guru = OPEN TOP-UP: any amount,
  minimum 1.00 GURU = $1.00 USD, rate 1.00 GURU = $1.00 USD; wire carries
  integer µGURU strings (amountMicroGuru: $2.50 → '2500000'). NOWPayments is
  WHITE-LABEL ONLY — our deposit panel (DepositPanel.astro + deposit.ts),
  never a hosted page. The DASH pair is dead at every price — never re-add
  the chip. relay_parked is CLOSED — do not re-offer.
  **PEG-FORM LAW (owner order 2026-12-28, final): the peg renders as
  `1.00 GURU = $1.00 USD` — NEVER parenthesized, ALWAYS explicit USD.
  We LOCK IN USD for 1.00 GURU; the `USD Value` display (local-currency
  equivalent) is the UNLOCKED, floatable side — naming the currency in
  the peg line is what separates the two. Swept site-wide 2026-12-28
  (app + web copy + test pins); the api lane's own copy (GURU_TAB_NUDGE
  + the agent prompts) rides docs/HANDOFF-2026-12-28-api-guru-peg-copy.md.**
- A 502's `detail` renders RAW as server diagnostics, never translated.
- Crypto on-ramp links (Cash App + Robinhood, honest not-affiliated copy)
  live on /guru.
- Marketplace + ALL voucher surfaces: DEAD and pulled (never sent a code,
  zero codes). /marketplace 301s to /pricing. Never resurrect.
- **v1 is web-only** (buyers use the responsive web checkout). NO store
  billing anywhere, ever (Play Billing + StoreKit permanently excluded).
  **THE IN-APP PAYMENT-LINK LAW (amended owner order 2026-12-30):** the
  plain-text direction stays in the code for Google Play / Apple Store
  builds (owner: "we cannot afford to remove it, because we'll need it
  later"), but F-Droid + direct APK installs get the tappable
  scan-report funnel (the UPGRADES screen + card/PayPal checkout, opened
  via the native intent). THE GATE IS INSTALL SOURCE, NOT FLAVOR:
  `installerIsPlay()` (com.android.vending) → plain text; everything
  else (F-Droid, direct APK, sideload, unknown) → the funnel
  (`funnel.ts` `funnelEnabledFor`; `UpdateModule.kt` reads the installer
  on API 24-29 too). The direct APK is the appstore flavor — same binary
  as Play — so a flavor split is impossible by construction.
- **FLAVOR CONVERGENCE:** fdroid and appstore builds are feature-identical
  — same account creation, same plan rows, same PRO badges. The only
  surviving differences: build-variant name + analytics flavor label. No
  future change may hide/gate/fork a FEATURE by flavor (the 2026-12-30
  payment-link gate is INSTALL-SOURCE-gated, not flavor-gated — both
  flavors compile the identical funnel code).
- **Refund policy (LIVE, 2026-12-23):** 14-day money-back guarantee,
  PayPal purchases ONLY (full price, no reason required, one per purchase,
  serial abuse declineable). NEVER crypto (final, narrow make-it-right
  exceptions: credit never arrived, duplicate, service failure).
  Wrong-purchase conversion stays within plan time (never GURU↔plans).
  GURU energy non-refundable in all cases. Every payment page (/guru,
  /account, /pay) carries the refund callout linking /refunds. The request
  address is **hello@rootmyandroid.com** — the ONLY address; never invent
  another.
- **ACCOUNT-ENTRY RULING:** /account is THE ONLY account-number input
  anywhere. Every other location DISPLAYS the stored value only (readonly
  disabled input prefilled from the store rma.guardian.account; flows read
  the STORE, never the field; no store → the honest /account note, zero
  fetch). Every future page follows this pattern.
- **Money style laws:** explicit decimals ($2.00, never $2); tier labels
  LITE/PRO ALL CAPS everywhere user-facing; "subscription"/"Subscribe"
  BANNED words — "term-limited upgrade", CTA "Upgrade". Dead words:
  Nitro, discount (all discount language stripped sitewide 2026-12-19 —
  never reintroduce; prices are the prices).
- Plan prices come from the live catalog (MCP list_subscription_plans /
  REST), server-authoritative — never hard-code prices in clients.
- GURU display: "GURU energy" (+ ⚡ in the app-chip form Guru⚡); balances
  keep their exact 6-decimal ledger display; GURU amounts/prices carry 2
  decimals. Wire + DB names UNCHANGED (guruBalance, guru_balance,
  balanceUsd). The /account page carries the GURU ACTIVITY panel
  (never-fail handoff §5, shipped 2026-12-29): POST /v1/guru's 20
  most recent ledger rows — localized label + signed 6-decimal
  delta + locale-neutral stamp + balance after, parsed by
  src/lib/guru-statement.ts (the app parser's twin, 5-case mirrored
  suite), fail-closed; it is the KB #13 activity-history pointer's
  landing.
- Payment crediting is self-healing (status-polling reconciles terminal
  payments server-side; webhooks off the critical path).

## ROOTZ-FIRST standing law (owner order 2026-12-25)

"THE PRIMARY FOCUS MUST ALWAYS BE ROOTZ! 90% OF USERS ARE TARGETING THIS
APPLICATION" + "YOU MUST LIST ROOTZ AHEAD OF GUARDIAN — CORRECTED PLATFORM
WIDE." Rootz leads Guardian EVERYWHERE the two co-appear: plan lists
(rootz_lite + rootz_pro first, ×6 locales; the /account default plan is
Rootz LITE), the /account devices section (Rootz Terminal first), the Home
page (Rootz section above Guardian + hero CTA "Meet Rootz"), llms.txt price
sequences, and the app's planCatalog(). Verified-correct: /pricing tier
order, footer column, downloads cards. New surfaces obey the same law.

## Plans + pricing economy

- **THE PLAN FEATURE LISTS (owner orders 2027-01-01 — the Rootz listing
  overhaul, RELEASED in v27.1.2):**
  "i want to add a NEW ROOTZ PRO feature: Bring Your Own AI Provider" ·
  "get EVERYTHING listed in both locations" (web /pricing + the app's
  planCatalog) · "everything in LITE is included in PRO" · "ROOTZ IS
  VERY LITE IN LISTING FEATURES, ESPECIALLY ON MOBILE".
  - **Rootz LITE** (7): On-device AI — the AI Harness (included, never
    GURU) · Relay tunnel + remote terminal — end-to-end encrypted ·
    Secure-sync clients — approve every new client on the phone · Metered
    Log Analysis — 10 runs per rolling 30 days · Root health check ·
    Encrypted cloud backups — 72-hour ephemeral, 5 GB · 30-day term — add
    time anytime.
  - **Rootz PRO** (7): Everything in Rootz LITE · Unmetered Log Analysis ·
    Terminal Editor · **Bring Your Own AI Provider** (NEW — the mobile
    implementation shipped in v27.1.2: `provider.ts` + the HarnessScreen
    panel + the LocalHarnessChat lane, Rootz PRO gated) · Encrypted
    cloud backups — 365-day
    retention, 5 GB · Independent 1-year term · Combines with any Guardian
    Angel plan — or stands alone.
  - **Guardian Angel LITE/PRO**: the cloud-backup lines REMOVED (r.105:
    backups are Rootz-only — Rootz LITE 72 h ephemeral, Rootz PRO 365-day);
    Guardian PRO gains 'Cover up to 5 devices' + 'Switch between LITE and
    PRO anytime' (web) / '365-day term' (mobile).
  - Where: `apps/web/src/i18n/<locale>/pricing.ts` ×7 (the rootzTiers /
    guardianTiers features arrays) + `apps/android/i18n/<locale>.ts` ×7
    (plan_*_f* keys) + `apps/android/shared.tsx` planCatalog().
  - Gates: android jest 13/290, gate-10 174/0, tsc only the pre-existing
    usb-host.ts:264; web astro check 0 errors, build 1072 pages.
  - Open: the /rootz product page copy was updated with Bring Your Own
    AI Provider (v27.1.2); the /pricing page layout was not reworked
    (the lists only). The mobile Plans screen also gained (v27.1.2):
    the buttons **UPGRADE TO LITE / UPGRADE TO PRO**, the intro
    **"ALL Plans Are Prepaid - ADD time whenever you like, NO
    auto-renewal, NO stored billing info."**, the **14-day money-back
    guarantee + GuaranteeSeal certificate** below the intro (note: "On
    PayPal Plan Purchases — FULL value returned, NO reason needed."),
    the **line break after the em-dash** in every feature line, the
    payment note ("NO PayPal account needed for bank/debit cards"), and
    **no Upgrade button for covered plans** (`planCoverageOf` — Current
    Plan / Included in Your Plan; a PRO tier covers its LITE tier).
- Unit = **GURU**. 1.00 GURU = $1.00 USD fixed peg, 6 decimals. 1 µGURU = one
  micro-dollar — the ledger stores integer µGURU (never floats, never
  cents, never nano). REST + GraphQL carry balances as decimal strings;
  GraphQL types them **String** (Int caps at $2,147.48). Clients format by
  inserting a decimal point six from the right — never Number().
  **In-app usage modal = "GURU History"** (owner order 2026-12-28, was
  "GURU Statement" before it ever shipped — the statement_title i18n key
  name stays, the visible copy changed across all locales).
- Charges round UP to whole µGURU: `ceil(nano/1000)` (1 µGURU = 1000 nUSD).
- **GURU = inference ONLY.** It never buys plan days. Plans are time
  (days) at dollar prices. Never re-merge the two.
- **The Guardian LITE plan id is `guardian_lite`** (owner order
  2027-01-01: "please fix the `guardian_lite` identifier"): the api's
  legacy plan id `monthly` (the pre-r.41 billing term for the $5.00 /
  30-day Guardian Angel LITE plan) is retired from the clients — the
  web plan list ×7 (`apps/web/src/i18n/*/account.ts`), the
  UpgradeRails/Account card checks (`p.id === 'guardian_lite'`), the
  app funnel `API_PLAN_IDS['guardian-lite'] = 'guardian_lite'`. The api
  (api lane, rootmyandroid-api) renames PLANS/PLAN_DAYS/PLAN_POOL/
  PLAN_PRODUCT to `guardian_lite` (the ONE NAME PAIR 2026-12-31 — commit
  `2e6356e`: labels 'Guardian Angel LITE' / 'Guardian Angel PRO' /
  'Rootz LITE' / 'Rootz PRO') and keeps
  `monthly` as an accept-only legacy alias at checkout + settlement
  (old invoices / old client builds); the referral milestone KEY stays
  `monthly` (the r.79 frozen wire slate — `PLAN_MILESTONE.guardian_lite
  = 'monthly'`); the admin dashboard's `planLabel` maps `guardian_lite`
  → 'Guardian LITE' (legacy rows keep 'Guardian LITE (monthly)').
  Deploy order: the api live with `guardian_lite` FIRST, then the web
  master push (record: docs/HANDOFF-2027-01-01-plan-id-guardian-lite.md).
- Peg ≠ redeemability — never publish the word "stablecoin".
- The 15% crypto discount is INFERENCE-ONLY (GURU top-ups), unenforced in
  code, never advertised; discounts never move the peg.
- Guardian LITE ↔ PRO switch anytime. Rootz PRO is a separate lane.
- Pairing caps are TIER-GATED (live): GA LITE 2 devices, PRO 5 (402
  device_limit_reached; no free pairing — 402 plan_required). The Rootz
  relay path: 5-device hard cap with oldest-drop. Device-swap cooldown is
  PROPOSED, not ruled — never state one in user-facing copy.
- Changing any price requires explicit owner approval; a pinned API test
  locks the table. The old per-service burn model (cloud_backup etc.) is
  RETIRED — never present services as purchasable line items.
- AI billing is LIVE (BE-1 NanoGPT rail): quote → consent-free turn with
  receipts in µGURU; per-turn itemized receipts; estimate language only
  (never cap-promises). AGENT-BILLING RULING (final): ANY active plan ×
  rooting/un-rooting topic = $0.00 covered on both surfaces (chat +
  automated rail); everything else GURU-billed (lexicon classifier,
  fail-closed → billed).
- The widget shows the balance verbatim off the quote wire; 402s show
  requiredUsd/balanceUsd + the /guru link.

## Analytics (live, first-party)

- OUR analytics only: beacon (src/scripts/analytics.ts) + noscript pixel
  in Base.astro → /v1/analytics/* same origin. NEVER third-party
  analytics. Wire contract (short names, pv/dur/ev) is documented at the
  top of analytics.ts — change only together with the API collector.
- **Owner Test Mode:** ?rma_test=1 arms the tab (sessionStorage 'rma.test');
  ?rma_test=0 disarms. Armed = the collector DROPS every beacon at the
  send sink AND every api.js request carries X-RMA-Test: 1; the api lane
  TAGS those requests' server funnel events source='owner_test' (live).
  Observable badge bottom-left with an × that disarms. The arm + badge
  ship on EVERY page via the Base.astro head inline (the sanctioned
  exception) — MIRRORED-BUILDER law: keep badge text/id/× identical in
  Base.astro + analytics.ts. Any site-wide functional surface ships with a
  dist-wide presence sweep (938-page gate).
- Dashboard: rootmyandroid-admin (SIWE; bearer-readable snapshots). An
  api-lane monitor alarms if collection stalls.
- **SITE-WIDE, RESOLVED (owner ruling 2026-12-29 — the queued
  beacon-coverage decision): analytics.ts loads on EVERY page**
  (Base.astro, next to support.ts). The engagement bar's beacons
  report everywhere now. **THE VIDEO WATCH FUNNEL (live, same ruling):**
  promo-video.ts self-wires every <video data-rma-video> to the admin
  lane's PINNED 5-event contract (handoff 5db228f in their repo:
  video_play once per load per video, video_progress_25/50/75 once
  each in order, video_complete on ended; detail = app|rootz|
  guardian-angel; optional-chained — a blocked collector stays
  silent). The three promo mounts carry the attribute; the admin
  dashboard's Videos card (their half) builds against it. All site
  videos host at media.rootmyandroid.com and NEVER as third-party
  embeds (their §3 law — consistent with ours).
- Instrument new app pages with existing patterns only (window.rmaEvent,
  data-rma-event; downloads/outbound auto-tracked). APK/download taps are
  classified BEFORE the origin guard (our APKs are cross-origin GitHub) —
  src tags ride ?src=<lane> (hazel_chat/deadend_panel/deadend_guardian).

## /scan mission (the free core)

- **THE HEALTH SCAN REBRAND (owner order 2027-01-01 — IN PROGRESS, not
  universal yet):** "PLEASE CHANGE 'SCAN' TO 'HEALTH SCAN'. YOU DO NOT
  HAVE TO MAKE THE CHANGE UNIVERSALLY NOW ... DOCUMENT IT FOR THE RECORD
  AND MAKE CHANGES ON THE SURFACES YOU COME IN CONTACT WITH. PLEASE
  START WITH THE 1ST SCAN SCREEN" + "PRIMARILY WE ARE STARTING 'SCAN' TO
  'HEALTH SCAN' ON OUR WEB AND MOBILE PLATFORMS" + "MEDIA WILL COME
  LATER". DONE this pass: the Android Scan screen title + tab label
  (`scan_title`/`tab_scan` ×7 locales) and the web /scan page title/h1/
  og:image alt/share text ("Health Scan your Android device"). STILL TO
  DO (later, NOT universal): the rest of the mobile Scan copy (`scan_run`,
  `scan_intro`, `scan_scanning`, `scan_failed`, `scan_runs_note`,
  `scan_other_name`, `scan_cert_stamp`), the web `navScan` ('Scan NOW!'
  ×7) / `footerScan` / home scan copy / guides, the desktop/rootz/rootzd
  labels, and the media/OG art (owner: media comes later). Record:
  docs/HANDOFF-2027-01-01-health-scan-rebrand-and-last-tab.md.
- Transport: ADB over WebUSB, client-side only (yume-chan stack, MIT).
  Flashing is OUT of scope for v1 and never promised — fastboot-over-
  WebUSB is specced (admin-repo PoC, live-verified on redfin) and buildable
  when ruled.
- READ-ONLY on the device: getprop + inspection only. Never write, never
  flash, never request su. Rule 6 applies unconditionally.
- **MOBILE RULING:** a phone CANNOT scan itself. Coarse-pointer/mobile-UA
  detection BEFORE the WebUSB check → the mobile panel ("A phone can't
  scan itself" + desktop/laptop option + Download-the-app primary CTA).
  Beacon scan_unsupported/mobile_notice_view. Cancel path = retry-with-
  hints at the button. The mobile dead-end router panel: direct-APK CTA
  primary; Guardian-intent secondary revealed only on site-internal
  /guardian* referrers; copy-link tertiary + toast; named recovery beacons.
- Privacy: nothing leaves the browser unless the user explicitly saves the
  report (saveAudit — FREE for all accounts, r.46; stable derived device
  id; audit types open-ended slugs).
- No guessing (rule 3): every detection rule cites its source (device +
  date); unknowns render "unknown". Parsing lives in pure fixture-tested
  functions under src/lib/ (fixtures named model + capture date).
- The scan AUTO-MINTS the account at completion (never-empty field, no
  Create button; API returns space-formatted digits — normalize, display
  4-4-4-4, store bare).
- Verdicts: rootReadiness() in src/lib/scan-report.ts (rooted / ready /
  ready_after_unlock / toggle_off / toggle_unknown / unverified — an
  unknown bootloader NEVER gets a root promise). Device-busy = the
  full-screen overlay (🛑 + one-tap-copy adb commands + Ctrl+C fallback).
- Paid tier candidates (flashing, backups, fleet): later, to be defined.

## Android app (live)

- **LAST TAB persistence (owner order 2027-01-01):** "the app saved the
  'last tab' but default would be 'scan', if 1st launched, or that was
  the last tab, otherwise please launch on the last tab used". Pref
  `PREF_LAST_TAB = 'last_tab'` + `launchTabFromPref(raw)` in shared.tsx
  (known tab id → that tab; anything else / null → 'scan'); App.tsx reads
  it after mount (restores only while still on the boot default) and
  persists every tab change once the load settled. Jest-pinned in
  `__tests__/App.test.tsx`.
- RN 0.88, com.rootmyandroid; two flavors fdroid/appstore — see FLAVOR
  CONVERGENCE. gate-10 dead-control checker after ANY UI change:
  `node apps/android/tools/check-dead-controls.mjs App.tsx shared.tsx
  screens/*.tsx` (run from apps/android).
  **Launcher display name (owner order 2026-12-31, mobile app only):**
  **"Root HQ"** — `app_name_short` in `res/values/strings.xml` (was
  "Root MyA"); `app_name` stays "Root My Android"; the web brand unchanged.
- **THE AI HARNESS SCREEN (owner order 2026-12-31, branch `harness-mobile`
  @ `3ebe70d`, released in v27.1.1):** APPS tab → AI Harness tile (DeviceScreen
  `'harness'`) → `screens/HarnessScreen.tsx` + pure `harness.ts`
  (jest-pinned in `__tests__/harness.test.ts`) + shared runtime client
  `harness-client.ts` (probeLlama / requestStartLlama / waitForLlamaHealthy
  / requestCompletion): the on-device model status panel (GET
  `127.0.0.1:8399/health` + `/props`: RUNNING/STOPPED, model/quant,
  runtime build_info, context, threads, device, RAM, battery·thermal),
  REFRESH, START LLAMA-SERVER (`RootzdLaneModule.startLlamaServer()` →
  `su -c` nohup spawn; non-zero su exit rejects → `requestRootzStartLlama()`
  → explicit broadcast to the Rootz app → else the honest no-root message;
  polls /health up to 180 s). **THE CHAT WAS REMOVED (owner order
  2026-12-31: "the AI Harness APP should remove the 'Chat with the Rootz
  Agent' section") — the chat lives in Concierge's Local AI Harness lane
  (screens/LocalHarnessChat.tsx, the Qwen persona in the shared
  screens/PersonaPicker.tsx row).** Native:
  `AuditModule.getHarnessDevice()` (Build/MemoryInfo/Battery/thermal/
  threads) + `RootzdLaneModule.startLlamaServer()/requestRootzStartLlama()`;
  `res/xml/network_security_config.xml` allows cleartext ONLY to
  127.0.0.1/localhost (llama-server); i18n ×7. Gates: tsc clean except
  pre-existing usb-host.ts:264, jest 12 suites / 273, eslint 0 new errors
  (pre-existing RootDeviceScreen hook error), gate-10 pass (165 controls);
  build_only 53054580130 / 53057645888 / 53058875831 / 53061757853 /
  53062862208 / 53077407112 green; Pixel 5 APK sha256 96facea8… (latest,
  3ebe70d).
  **Pixel 5 caveat:** KernelSU Next's allowlist carries only
  com.android.shell — com.rootmyandroid is NOT granted, so START via su
  answers the no-root line until the owner grants it in KernelSU Next.
  Full record: docs/HANDOFF-2026-12-31-mobile-harness-og.md +
  docs/HANDOFF-2026-12-31-mobile-uiux-wave.md.
- **CYBERPUNK 2077 CONSOLE MAKE-OVER (owner orders 2026-12-30):** the
  mobile app adopts the web's NEW theme verbatim — page tokens
  (`--page-*`, apps/android/global.css) follow the OS light/dark
  setting; the console ladder (the `--m3-*` names + `--console-*`)
  re-binds the web CYBERPUNK 2077 CONSOLE block
  (apps/web/src/styles/global.css:505-556) in BOTH themes (neon trio
  #fcee0a/#00f0ff/#ff2a6d); the OLD themes are retired (the
  #3DDC84-seeded M3 defaults, the blue accents, #D29922). JS twin:
  apps/android/cyber-theme.ts (useM3() returns cyberColors in both
  themes); packages/shared/src/theme.ts untouched (guardian-angel + ios
  out of scope). Display face: Orbitron (SIL OFL, static instances
  Orbitron-Bold.ttf + Orbitron-Black.ttf under
  android/app/src/main/assets/fonts/ — the web's --font-display face).
  The 1ST WAVE shipped on branch `mobile-cyberpunk-funnel` @ `4e5c7bf`
  (shared primitives + shell + Scan screen; console cards with the
  yellow→cyan→green top hairline, HUD brackets, cyan hairlines, yellow
  CTA, yellow active dock pill). THE COMPLETE PROCESS (remaining screens
  + the light-mode page-text sweep) awaits the owner's first-wave
  verdict. Full record:
  docs/HANDOFF-2026-12-30-mobile-cyberpunk-funnel.md.
- **THE MOBILE TERMINAL + GUARDIAN CONSOLE (owner order 2027-01-01: "add
  our MOBILE integrations for `/terminal` and `/guardian`"; rulings:
  placement = the DEVICE tab hub's new "Remote" panel; FULL PARITY with
  the web pages; one branch; Pixel 5 review — RELEASED in v27.1.2):**
  - `screens/TerminalScreen.tsx` — the web `/terminal` twin: stored
    account (readonly) → `POST /v1/relay/devices/list` device picker →
    Connect → key-mode handshake (enroll `POST /v1/relay/clients`
    client_name **Android terminal**, challenge `POST
    /v1/relay/client-challenge`, `wss://relay.rootmyandroid.com/connect?device=<id>`
    + `client_auth` → on-device approval → E2E shell) — the full web
    panels (Connect, First-time setup steps, Device, Shell with streaming
    log/command input/Clear), the dial-error + close-code copy, 402 →
    the in-app Plans screen. `e2e.ts` = the web `lib/e2e.ts` port with
    self-contained base64 + UTF-8 codecs (RN has no TextEncoder/
    TextDecoder/btoa); `relay-client.ts` = the web relay-client port
    with async `RelayStorage` (AuditModule prefs).
  - `screens/GuardianScreen.tsx` — the web `/guardian` twin: account →
    `POST /v1/guardian/devices/list` device picker → Device (name/paired/
    device_id) → Installed apps (`POST /v1/device/audit/list`
    guardian-apps; filter, Show-all pref, 20/page pager, curated
    `Details ›` via rootmyandroid.com/apps.json) → Monitoring consent
    (4 scopes, Grant/Revoke `POST /v1/guardian/consent`, state from the
    action response) → Media & camera roll (`POST /v1/guardian/media/list`;
    402 plan_required → the locked state + Plans CTA; photos via
    `/v1/guardian/media/fetch` → data-URI Image; **videos render an honest
    no-preview line** — RN has no built-in video player, a known
    divergence) → Set up a device. Pure module `guardian.ts` + wire calls.
  - The Device hub's **Remote** panel (Terminal + Guardian Angel console
    rows); `DeviceScreen` gains `'terminal' | 'guardian'`; App.tsx wires
    both under `tab === 'device'` (accountNumber, onBack, onOpenPricing,
    onBeacon).
  - **The SecureRandom fix (live-caught)**: RN has no WebCrypto — the
    @stablelib/random default source threw on `newIdentity()` and the
    Connect stage stuck at "Registering…". `AuditModule.kt` gains
    `secureRandom(count)` (`@ReactMethod(isBlockingSynchronousMethod =
    true)`, java.security.SecureRandom → base64); `random.ts`
    (`appRandomSource`); `e2e.ts` `setRandomSource()`/`randomBytes`;
    TerminalScreen wires it + a `.catch` (never a stuck stage).
  - Deps: the six `@stablelib/*` packages pinned exact (the web versions)
    in apps/android/package.json + pnpm-lock.yaml (frozen-lockfile OK);
    jest transformIgnorePatterns gains `@stablelib`.
  - i18n: 186 keys ×7. Tests: +4 suites / +55 tests (e2e incl. the SAME
    cross-implementation fixture via require, relay-client, terminal,
    guardian). Gates on apecsdev-namecheap: jest **17 suites / 345
    tests**, gate-10 **196 controls / 0 dead**, tsc only the pre-existing
    usb-host.ts:264, eslint only the pre-existing RootDeviceScreen:113.
    build_only **53108000507** green; APK sha256 `f9d9d18c…` (15,702,507 B)
    installed on the Pixel 5 (sha256 both hops) — verified live: the
    Remote panel, the Guardian console screen (all panels), the Terminal
    screen (device list loaded from the API), and the Connect ceremony
    reaching "Waiting for approval on the device…" → the 60 s timeout copy
    (the paired device's relay daemon was not running — "no rootzd").
    Full record: docs/HANDOFF-2027-01-01-mobile-terminal-guardian.md.
- **THE PENDING-ORDER CLOSE — WEB + MOBILE (owner rulings 2027-01-01: the
  in-chat PayPal button, the 60-min "Did you forget something?" push, the
  /account pending CTA, the expiry rule "every button re-runs checkout —
  never re-open an old approval URL", EQUAL PRIORITY; admin handoff
  HANDOFF-2027-01-01-api-pending-order-close.md + the api reply
  HANDOFF-REPLY-2027-01-01-api-pending-order-close.md §6; api shipped
  `6bb0b45`, CI `53109533148` green — the client halves, RELEASED in
  v27.1.2):**
  - **WEB** (`pending-order-close-web`): `support.ts` renders the
    `checkout` choice kind (`{ label, kind: 'checkout', plan }` — the
    api's wire) as a PayPal button → `createPaypalCheckout({ accountNumber,
    plan: choice.plan })` → `paypal_order_created` → `approve_url`
    navigate → the `/account?paid=1` return capture (no stored account →
    `/account`; failure → the row re-enables + `sendError`). The
    `/account` page (`Account.astro` + `account.ts`) renders the
    `#pending-cta` panel from the additive `pending_order { plan_id,
    created_at }` on `GET /v1/accounts/{number}` — "Your <plan> order is
    still waiting — finish it here." + a fresh-checkout PayPal button;
    i18n `pendingH2`/`pendingText`/`pendingBtn` ×7; the plan-card name
    spans carry `data-plan-name`. Gates (apecsdev VM): astro check 0
    errors (324 files), 42 files / 533 tests, 91.42% lines, build 1072
    pages.
  - **MOBILE** (`mobile-terminal-guardian`): the Concierge renders the
    `checkout` kind (`concierge.ts` `ConciergeChoice` + `plan`;
    `ConciergeScreen.tsx` → `startPaypalCheckout` → store
    `PREF_PENDING_ORDER` → `Linking.openURL(approve_url)`; Play builds →
    the website guidance sheet). THE EXPIRY-RULE FIX: `funnel.ts`
    `PendingOrder` drops `approveUrl` (legacy records ignored),
    `apiPlanIdForPending` + `startPaypalCheckout` (the one fresh-checkout
    wire); `PricingScreen` + `App.tsx` `PaymentSheet` pending `onFinish`
    re-run checkout for a fresh order (the stored URL is never re-opened).
    **The tappable sync-client approval notification** (owner: "i heard
    the notif bells ringing, but i didn't know what i was supposed to do
    ... clicking on the NOTIF, but NOTHING is happening"): the shell
    `cmd notification post` cannot carry a content intent (getIntentSender
    denied for uid 2000; root posts dropped) — rootzd `clients.rs` now
    broadcasts the pending queue to the app's receiver (EXPLICIT
    component `com.rootmyandroid/.RootzdNoticeReceiver` — implicit
    action-only broadcasts are blocked for manifest receivers on Android
    8+), the app (`RootzdNoticeReceiver.kt`, `POST_NOTIFICATIONS`, channel
    `rootzd_clients`) posts the notification with a content intent
    `rootmyandroid://sync_clients` → `App.tsx` deep link → the Sync
    Clients screen; the Device hub's Remote panel gains **Sync Clients**
    (always reachable — the Relay Lanes panel is rootOk-gated);
    `ensureNotificationPermission()` requested on the Terminal + Sync
    Clients mounts; rootzd's shell fallback gets a title + plain copy.
    Gates: tsc only the pre-existing usb-host.ts:264, jest **17 suites /
    350 tests**, lint only the pre-existing RootDeviceScreen:113, gate-10
    **197/0**, rootzd `cargo test` **122 passed**, build_only
    **53111883706** green, APK sha256 `c8520cc3…` (15,709,099 B) on the
    Pixel 5 — live: the Remote panel (Terminal · Guardian console · Sync
    Clients), the deep link opens SYNC CLIENTS, the explicit broadcast
    posts the notification → tapping it opens SYNC CLIENTS. The screen
    reads "ROOTZD UNREACHABLE — su unavailable" (the KernelSU grant for
    com.rootmyandroid is still missing on the Pixel 5); the device's
    rootzd is the old module build (the new broadcast needs the rootzd
    module rebuild/deploy).
  - Full record: docs/HANDOFF-2027-01-01-pending-order-close-web-mobile.md.
- **THE REWARDS SCREEN (owner orders 2026-12-31, released in v27.1.1):**
  the full-screen modal reached from the
  Account modal (Panel + ToolRow "Badges & Stars"; renders only with a
  signed-in account) — the web /rewards page's twin on the SAME SCREEN:
  the Invite panel (code + rewards earned off GET /v1/accounts/{n} +
  Share), the 11-badge grid from POST /v1/badges (the owner review
  2027-01-01: 14 → 11 — scholar, hands_free, path_finder removed;
  cards carry ONLY the
  stars centered ABOVE the 96×96 HYBRID art — remote from
  media.rootmyandroid.com/img/badges/<id>.png via badgeArtUrl, bundled
  assets/badge-missing.png fallback once on load error; greyed via the
  RN 0.88 filter style grayscale(1) opacity(0.45) until unlocked; the
  Animated pop + the "+1 GURU" toast once per badge per device via the
  AuditModule pref `badges_celebrated`), tapping a badge opens the
  `BadgeSheet` bottom sheet (M3 modal sheet, same chrome as ConfirmSheet
  / HelpSheet: the FULL-COLOR 96px badge art top-right — never the locked
  grey filter — name, stars + label, unlocked note, the catalog ladder
  with the next objective, and the `extra` slot for badge-specific UI —
  the Follow gate: Share.share + handle TextInput + Verify → honest
  outcomes; 503 = coming soon), the per-friend referral history (GET
  /v1/referrals/{n} via the pure `parseReferralHistory` in apps.ts —
  masked rows, the web's milestone null semantics, unknown keys
  verbatim, non-200 = the pending line), and How it works (hanging
  indent). Pure module: apps/android/badges.ts (parseBadges/mergeBadges/
  orderBadges/newlyUnlocked/parseCelebrated/badgeArtUrl/
  BADGE_MEDIA_BASE). Beacons (consent-gated): badge_view /
  follow_verify_attempt / follow_verify_pass. 22 + 15 i18n keys ×7.
  Receipts: build_only runs 52976022208 + 52978654882 + 53011095320 +
  53015013838 + 53018025305 green (cert gate passed), installed +
  verified LIVE on the Pixel 5 (redfin 0C151FDD400648; final APK sha256
  b6735210…), jest 272/272 on the branch worktree, gate-10 164/0, tsc
  clean except the pre-existing usb-host.ts:264 flag, eslint 0 errors.
  Full record: docs/HANDOFF-2026-12-31-webapp-badges-rewards.md.
- **THE SCAN-REPORT FUNNEL (owner orders 2026-12-30, same branch):**
  non-Play installs: auto-create the account after a completed scan
  (POST /v1/accounts, same as web) → the UPGRADE TO ROOTZ block under
  the Root panel (Rootz LITE + Rootz PRO, the r.122 automation line) →
  the UPGRADES screen (all 4 plans, direct "UPGRADE TO <PLAN> — $X"
  buttons; a full-screen modal) → POST /v1/billing/paypal/checkout →
  approve_url opened via the native ACTION_VIEW intent → pending order
  stored in prefs → the return detection on cold start / foreground /
  account-modal open polls GET /v1/billing/paypal/order/{id} + captures
  an APPROVED order idempotently → the UPGRADE WAITING / UPGRADE
  CONFIRMED bottom sheet (PayPal best practices; the webhook is the
  server-side truth). Beacons (consent-gated, coarse details only):
  scan_complete, report_plan_view (detail = app plan id),
  report_checkout_click (plan id), plan_view per plan on Upgrades open,
  payment_confirmed / payment_pending (plan id), choice_click,
  concierge_upgrade_offer_click. COPY LAW: "Plans" → "Upgrades",
  "Order Waiting" → "Upgrade Waiting", all payment copy framed around
  the LITE/PRO upgrade ×7 locales (no "subscription" impression).
  PayPal order-create verified live on the Pixel 5 (approve URL opened;
  not approved/charged). Full record + receipts:
  docs/HANDOFF-2026-12-30-mobile-cyberpunk-funnel.md.
- Ships (all real, no mocks): device scan (getprop read-only, pipe-drain
  ProcessRunner), backup audit, QR scanner (ZXing + manual TextureView
  surface hand-off — CameraX stalls inside RN Modals), encrypted backup
  upload (AES-256-GCM, Keystore), account creation, Tools, audit sync,
  per-network firewall, tracker scanner, components manager, corpse finder,
  disk cleanup, privacy lockdown, Rootzd relay-lanes panel, GURU energy
  chip, in-app updater, share sheet /r/<code>, SyncClientsScreen, i18n.
- i18n: apps/android/i18n/ — en.ts (585 keys) + pure index.ts; es.ts +
  ar.ts live (RTL mirroring proven on-device); every locale typed
  `typeof en` (compiler parity); the app follows the DEVICE language (an
  in-app picker is DEFERRED — do not re-offer). RTL glyph audit PASSED
  (chevrons ‹ › + back arrows). Known mixed-English pockets are the
  documented v1 boundary (pure-module pinned literals in scan.ts,
  privacy.ts, apps.ts). Demo mechanism: `adb shell cmd locale
  set-app-locales com.rootmyandroid --locales <xx>`.
- In-app updater: consent-first sheet on cold start (24h-gated GitHub
  releases/latest check; versionCode via YY.M.D parse); download → verify
  package + pinned signer + newer versionCode → the OS installer's own
  sheet (NEVER silent). "Skip this version" = permanent per versionCode;
  backdrop dismiss = snooze. About panel = manual check home.
  Play-installed builds never prompt (install SOURCE, not flavor).
  The Play Protect pre-warn line ships until the Play Store deployment
  teaches Protect our signature — DELETE it after Play publishing.
- Tools → Install Rootz: downloads the rolling rootz.apk, verifies package
  + pinned preview signer, opens the system installer (user confirms). A
  production Rootz signer needs a new pin.
- APK transfer (the ONLY path): `adb push <apk> /data/local/tmp/` then
  `pm install -r /data/local/tmp/<apk>` (pm cannot read /sdcard — fuse
  AVC; the browser-download path is RETIRED). Both flavors share the same
  applicationId + signature — pm install -r swaps either.
- Versioning: versionCode YYYYMMDD; changelogs in fastlane
  (en-US/es-ES). Release = tag; android.yml builds both APKs; the fdroid
  asset MUST be named app-fdroid-release.apk.
- **CHANGELOG LAW (owner-ratified 2026-12-26; the full rule + the
  permanent sample live in .agents/skills/build/SKILL.md §5):**
  (1) bullet format — `Added:`/`Improved:`/`Fixed:` headers +
  verb-first one-line bullets, one topic per bullet; (2) NEVER
  hard-wrapped — stores render raw newlines and orphan words
  mid-sentence (the F-Droid 26.12.23 display, the defect that
  birthed the rule); (3) HARD CAP **61 characters per line**, target
  ≤ 55 — EMPIRICAL (the exemplar's longest served line, no-wrap
  verified on the Pixel 7; their docs document NO per-line width —
  only a 500-char FILE cap, checked 2026-12-26) — every line
  measured, over-cap = split into two bullets, never wrapped;
  `wc -m` the file against the 500 budget before the cut;
  (4) **THE RELEASE-CUT SIGN-OFF (owner law 2026-12-27, extends the
  12-26 text gate):** NO version bump, NO tag cut, NO GitHub
  release, NO F-Droid delivery without the owner's explicit GO in
  the same session — the review package shows ONLY the ENGLISH
  changelog IN FULL (owner order 2026-12-28) with its line
  measurements; the other locales are LISTED — locale + max-line +
  file-size measurements, never re-rendered (the owner reads one
  text; the parity gates carry the translations) — plus the release
  name/body, the changes the release carries, and the asset list.
  The tag triggers everything downstream (bot append → buildserver →
  index), so the tag IS the gated act. A cut without the sign-off
  is a violation.
- Device smoke pipeline: CI assets → the phone fetches the GitHub
  release URL directly (its own HTTPS is fast) → USB adb push
  (sha256 at every hop). After a reboot the phone sits at a secure
  keyguard until the holder unlocks (CE storage).

## F-Droid (standing)

- The app is PUBLIC (MR !58486 merged 2026-12-03; first release 26.11.30).
  Recipe upstream: metadata/com.rootmyandroid.yml, UpdateCheckMode: Tags +
  AutoUpdateMode: Version.
- **STANDING POLICY (the maintainer's own ruling, owner re-confirmed):** NEVER
  open another version-update MR — the bot appends every tag on its cycle;
  a version bump needs NOTHING from us but the tag. Watch: bot append on
  upstream master → buildserver compare → index deploy; probe with `node
  apps/android/tools/check-fdroid-public.mjs` + the repo-APK 404→200
  tripwire. Publish gate = their buildserver source-build + byte-compare
  (publish.py), then the next index deploy (cadence 43–95h, median ~57h;
  the 26.12.3 precedent ~3.4 days append→index). If our package is absent
  from a deploy's diff, escalate with the diff-file evidence.
- **KEEP-OLD-RELEASES (owner order):** never delete old GitHub releases or
  assets — the recipe's Binaries: URLs point at them forever; F-Droid
  keeps every version.
- Byte-reproducibility facts: JDK 21, never 17 (the buildserver image is
  Debian trixie/openjdk-21; our CI runs the identical `jvmToolchain`/
  `JavaVersion` sed — the Gradle artifact-transform cache key must match);
  R8 enabled with the committed memory caps in
  apps/android/android/gradle.properties; reproducibility flags
  (-ffile-prefix-map + --build-id=none).
- scanignore entries that are load-bearing (each was a red pipeline):
  node_modules/hermes-compiler/hermesc/linux64-bin/hermesc +
  react-native/ReactAndroid/publish.gradle + lottie-react-native +
  react-native-safe-area-context + react-native-svg build.gradle files.
  Enumerate local-maven build.gradle files with
  `grep -rl 'url "$projectDir|$rootDir|node_modules/react-native/android"'
  over node_modules/*/android/build.gradle — never from memory.
- Recipe init: symlink react-native + @react-native/codegen +
  hermes-compiler into apps/android/node_modules/ (nodeLinker: hoisted
  puts them at the workspace root). Autolinking must never shell out to
  npx on the offline build VM (settings.gradle node fallback).
- The fdroiddata copy must be the `rewritemeta` OUTPUT (no comments;
  Binaries: is a block list with a TRAILING SPACE). Local fdroidserver
  formats differently from CI's — the CI diff is the authority.
- Store metadata lives HERE in fastlane/metadata/android/<locale>/:
  title.txt/short_description.txt/full_description.txt (Triple-T names
  rejected), changelogs/<versionCode>.txt, images/. PNGs carry no
  EXIF/ICC (strip). full_description = 4000 chars MAX (wc -m).
- Signing: our upload key only — AllowedAPKSigningKeys pin
  1c59c4331c9c8f1fc0e41578ef47ac404396ba7596f5a4c8e94528d4886bceca.
  With Play App Signing, Play re-signs — sideload/F-Droid and Play builds
  differ (expected; no cross-update without uninstall).
- **MR submission format** (new-app MRs or owner-ruled exceptions): read
  .gitlab/merge_request_templates/Default.md + CONTRIBUTING.md +
  templates/general.yml + templates/build-react-native.yml FIRST. The MR
  contains ONLY metadata/<applicationId>.yml; description follows the
  template (two Abstract sections + every checklist box ticked + justified);
  title `New app: <name>`; /label ~"New App". A green pipeline is NOT
  acceptance.
- **Community reviews** (other apps' MRs): the procedure lives at Droid
  Skills — https://droidskills.dev/fdroid-review/SKILL.md + /fdroid-review-
  tools/SKILL.md (fetch before every review; also over MCP). Six
  non-negotiables: (1) pool = review-requested + fewest notes, no
  non-maintainer comments; (2) INTERNET apps get a PCAPdroid capture
  started BEFORE first open, and "no matches" is written only once the
  capture is SEEN to carry the app's traffic — a filter enabled with an
  empty list hides every app (only system DNS appears; cross-check
  netstats, disable the filter, restart; correction filed in docs/
  HANDOFF-2026-12-18-droidskills-capture-filter.md); (3) reports use the
  official template; (4) ALWAYS obtain a real VirusTotal scan
  (tools/fdroid-review/virustotal.sh; key on the CI hosts — the verified
  pair inventory lives in the private lane docs; re-mirror at the next
  review-lane touch; sample staged there, never here); (5) NO asks —
  review notes discuss the app and nothing else (rule zero-b); (6) NO
  negative public statement — a bug, a defect, an absence, or a
  "not exercised" line that reads as absence — without the owner
  reviewing that exact wording FIRST and saying yes (owner order
  2026-12-27; the rule lives in the skill as "Negative statements need
  the owner's word", live 2026-12-27).
  Round ledger (round detail: docs/AGENTS-ARCHIVE-2026-12-26.md for
  2026-11-21 → 2026-12-18; docs/ROUNDS-2026-12-27-tiwee-and-ccc.md for
  2026-12-27; docs/ROUNDS-2027-01-02-hifz.md for 2027-01-02):
  !53737 Counting Edge 4324021185 (merged 2026-11-25); !58486 ours,
  test-request 4390431010 (merged 2026-12-03; live 2026-12-07); !57505
  DropSauce 4343511730; !59902 Sikka 4390351902; !60386 Misty Cube
  4390613974; !51958 regeventos 4390792453; !61269 Naqbu 4443574427;
  !62314 ImgEdt 4521862756; !62651 Countersink 4522159434; !61456 SPAZ
  Radio 4523581741 (2026-12-18, first run from the Droid Skills source);
  !64322 Tiwee 4583011857 (2026-12-27, 0 of 68 engines); !60913 CCC
  EventVault & Planner 4583110627 (2026-12-27, 0 of 67 engines); !64188
  XHermes 4583407251 (2026-12-27, 0 of 68 engines); !62757 Hifz
  4620235801 (2027-01-02, VT pending — web upload).
  A control missing from the accessibility dump is NOT absent — check the
  upstream source before writing it as not exercised (2026-12-27: the
  download button sat in the talk detail's bottom row; the 19.7 MB audio
  download completed and played offline, and the posted note was corrected
  in place).
  A REVIEWED APP STAYS INSTALLED: the test device is left in the state the
  review produced so the owner can inspect it. A `pm uninstall` is a rule-6
  act needing a same-turn confirmation even for our own packages — the
  2026-12-27 XHermes round broke this unprompted (VIOLATIONS (t); the app
  was reinstalled, its data was not recovered).
  Droid Skills delivery state (2026-12-27): the negative-statement rule is
  live (skill commit 07b6bcf, CI green, body byte-verified); that repo's
  workflow now lists doc paths explicitly instead of '**.md' — its skill
  bodies ARE the product, so skill .md gates and deploys; the
  ds runner was re-registered (stale server-deleted registration)
  and the deploy run 52156244145 is green. PENDING: the capture-filter
  correction (docs/HANDOFF-2026-12-18-droidskills-capture-filter.md) is
  filed but not applied to the skill.
- F-Droid index state at compression: live index serves 26.12.19;
  upstream metadata carries through 26.12.24 (CurrentVersion 26.12.24);
  v26.12.25 awaits the bot append.
- **Screenshots + THE !64791 VIOLATION (2026-12-29, corrected record):
  the false claim once written here — that the MR was "the owner-gated
  exception class, exercised" — is RETRACTED: the owner had NOT reviewed
  the screenshots and NO GO existed. The truth (verified from the
  GitLab API + the fdroiddata git history): the media lane opened MR
  !64791 at 2026-12-29T04:50Z from our fork (10 PNGs at
  metadata/com.rootmyandroid/en-US/phoneScreenshots/ — a path fdroiddata
  has NEVER tracked) following MY capture-wave delivery map; the maintainer
  closed it at 10:45Z — "Don't add screenshots here." — NOTHING merged,
  no store surface changed. THE CHANNEL LAW (now verified, was guessed):
  fdroiddata NEVER carries screenshots (their docs: "screenshots may not
  be added to the fdroiddata repository"); the ONLY real channel is OUR
  repo's fastlane/metadata/android/<locale>/phoneScreenshots/ — F-Droid's
  buildserver imports it at build time (f-droid.org serves re-encoded
  copies from f-droid.org/repo/…). The 10 new shots sit in the Play
  tree (apps/android/metadata/…, 068e737+7f56edf) but NOT yet in the
  fastlane import tree (still the old 8) — the next build serves the old
  set until the owner GOs the fastlane delivery. The incident is
  registered as VIOLATIONS (x); THE GATES BORN FROM IT (below) are the
  machine enforcement. Capture provenance (verified by the release
  lane's own review): the media team shot them on the bust-carrying
  usb-host-engine build 37b4e57, masked the account number (OCR-proof:
  zero 16-digit fragments in the delivered frames), EXIF/ICC stripped;
  review handoff docs/HANDOFF-2026-12-29-SCREENSHOTS-REVIEW.md (media
  lane). SUPERSEDED 2026-12-29 (SET-21311): the owner approved the media
  lane's captioned 8 (2-1-3-1-1 groups) — "THAT'S ALL 100% PERFECT" —
  and the fastlane tree NOW CARRIES EXACTLY THOSE 8 (commit 268e331,
  md5-verified against the approved staging table; OCR-proven captions;
  the account sweep 0/8; the QR-scanner frame + 06b GONE from the tree).
  The 8-of-10 Play pick is MOOT — the manual upload reads these 8.
  CAVEAT (the media handoff §5.2): F-Droid's repo dir never deletes a
  screenshot it already serves — the six de-named old frames (incl. the
  banned QR one) may persist on the f-droid.org page until their NEXT
  BUILD imports this tree; the release lane re-checks the page after
  the next tag.
- **THE FDROIDDATA GATES (owner orders 2026-12-29 — NOTHING PUSHES
  WITHOUT A MACHINE):** (1) the PLACEMENT GATE —
  tools/check-fdroid-media-placement.mjs + 13 tests in root pnpm check:
  F-Droid media (Screenshots dirs, store graphics) is legal ONLY in
  fastlane/metadata/android/<locale>/ and apps/android/metadata/
  com.rootmyandroid/<locale>/; the ten !64791 paths are the pinned
  regression fixtures (asserted to fail forever); the local fdroiddata
  clone is guarded against the incident state (screenshots-named
  checkout or staged dir = red; the dormant shots-20261229 evidence
  branch WARNED, kept, owner-ruled only). (2) THE SUBMISSION WRAPPER —
  tools/fdroid-submit/wrapper.mjs + 15 tests in pnpm check: the ONLY
  sanctioned fork-push path; refuses EVERYTHING without an owner-signed
  GO record (HMAC-SHA256 over the canonical record, sha256-exact byte
  coverage, same-session 48h window, 13a preflight for recipes) and
  BANS THE SCREENSHOTS CHANNEL IN CODE (even a perfectly forged GO
  cannot push F-Droid media to fdroiddata). The gate is FAIL-CLOSED —
  unarmed until the owner places the fdroid-go.key (the 3-command arm
  recipe is in the wrapper header; the key never enters any repo or
  agent context). A direct git push or glab MR POST is itself a
  violation. Protected master (branch protection) is DEFERRED by the
  owner — not this session.

## Tracker scanner (live)

- Source: GET /v1/trackers (the api lane's Exodus mirror; `version` =
  sha256 of the source payload bytes — single-compare cache validation;
  503/network failure keeps the last copy).
- Matching rule (verified against exodus-core static_analysis.py — never
  from field shape): code_signature is a REGEX compiled as-is, searched
  UNANCHORED over class names in SLASH form; sigs len ≤ 3 skipped;
  network_signature NEVER used for detection. Dex walk: header layout
  byte-verified; DEFINED classes only; ZipFile ENTRY streams only — never
  a whole APK into memory. Corpus prefilter: every match must contain the
  sig's longest dot-free run verbatim (exotic-metachar sigs fall back to
  full scan).
- TS spec twin in apps.ts (parseTrackersJson/matchTrackers/
  parseTrackerScanResult — jest-pinned) + Kotlin TrackersScannerModule +
  useTrackers + TrackersScreen + hub tile.
- Attribution (AGPL): app panel rows + results footer + the sitewide web
  footer credit. Parity proven against Exodus's own reports.
- Follow-ups: cross-session DB cache keyed on `version`; embedded-APK
  recursion; legal check with etip@exodus-privacy.eu.org owner-gated.

## App telemetry (live)

- **Posture A — consent-first, EVERY flavor and store.** Default OFF; the
  consent sheet appears at the FIRST CRASH (not before); both boxes render
  UNCHECKED; two independent reversible Settings toggles. The SDK is NOT
  initialized before consent (nothing leaks what never inits) +
  beforeSend PII scrub on top. io.sentry:sentry-android pinned to the
  STABLE 8.x line exactly (9.x is alpha).
- The DSN is a PUBLIC source constant, never a CI secret (F-Droid's
  buildserver builds fdroid from public source — a CI-only DSN breaks the
  byte-compare).
- App analytics rides the SAME consent sheet (second line) and the same
  first-party D1 model: no cookies/localStorage/IPs (identity derived
  server-side), fire-and-forget in-memory queue, batch ≤ 10, no
  persistence, never account numbers/device IDs/PII. Third-party
  analytics SDKs BANNED (F-Droid policy: removal, not a tag).
- Funnel beacons live: plan_view + account_created, carrying the four
  sanitized dimensions; transport via POST /v1/analytics/app.
  **The scan-report funnel beacons (2026-12-30, branch
  `mobile-cyberpunk-funnel`):** scan_complete (coarse verdict
  `<rooted|unrooted>|<bootloader>`), report_plan_view (detail = app plan
  id), report_checkout_click (plan id), plan_view per plan on Upgrades
  screen open, payment_confirmed / payment_pending (plan id), choice_click
  (choice label), concierge_upgrade_offer_click — all through the SAME
  consent-gated sink, coarse details only (no account numbers, no device
  identifiers, no PII — privacy policy §3 `apps/web/src/pages/privacy.astro:85-100`).
- OWN-SCANNER CONSEQUENCE: our scan will list "Sentry" (Exodus id 447) —
  accepted in writing; ship telemetry in its OWN release version with the
  maintainer note ready (opt-in exemption cited).
- Verification gates: consent OFF → ZERO outbound (logcat + PCAPdroid);
  jest/tsc/eslint/gate-10; fdroid byte-compare; fastlane disclosure.

## Rootz app (live) — measured facts

Plain Gradle/Kotlin, com.rootmyandroid.rootz, Material 2 dark
terminal-green identity; CI rootz.yml (manual/mobile builds; preview-apk
prerelease on master).

- Wireless-ADB stack (measured on blueline, Android 12): mDNS discovery
  (retry 4×1s; watchdog restart bounded 6×10s — `settings put global
  adb_wifi_enabled` does NOT stick, SystemUI consent gate), SPAKE2
  pairing, TLS connect.
- Connect-phase protocol: `_adb-tls-connect` speaks plaintext ADB framing
  until the client sends A_STLS (0x534C5453, v1); the client cert is
  presented UNCONDITIONALLY (adbd's CA list carries per-key issuers that
  never match a self-signed cert); after CNXN, ignore the stray A_STLS —
  never echo it.
- Enrollment trap: the framework's mKeyMap (adb_temp_keys.xml) is separate
  from adbd's adb_keys; re-pairing after an adbd restart silently does NOT
  re-enroll. Repair: Revoke USB debugging authorisations → re-allow →
  re-pair.
- Relay DAEMON lane in the APK: pair-once marker (filesDir/relay/paired)
  → POST /v1/relay/challenge → wss tunnel → first-message Ed25519 auth;
  backoff 1s→60s+jitter; 90 frames/s under the 100/s cap; 10-min idle
  reap; 403/4403 revoked park, 409 key-conflict operator-fatal park. Every
  stdin LINE = one-shot uid-2000 through CommandGuard.decisionFor; gated →
  refused with stderr frame + on-device receipt. A line exactly `exit`
  emits exit{0} and closes server-side.
- Pair-loop classification (classifyRelayPost, fixture-tested): 402 parks
  with a needs-plan message; the pair 404 parks with a check-your-number
  message; 429 retries with retry_after floor — PERMANENT refusals never
  loop.
- 5-device cap: eviction labeled evicted_device_name (fallback
  evicted_device_id — JSONObject.optString turns JSON null into "null").
- Harness heartbeat automatic every 60s (POST /v1/harness/heartbeat; free;
  snapshot from Build/MemoryInfo/BatteryManager + llama-server /health
  /props). The snapshot carries `daemon: {name: "rootz-app", version:
  <versionName>}` (2026-12-31 — the /harness page shows it and gates
  rootzd < 26.12.22 on the same field). **On-demand llama-server start
  (2026-12-31, branch `harness-mobile` @ `3ebe70d`, released in v27.1.1):**
  `RelayDaemon.ensureLlamaRunning()` spawns the server over the app's
  shell-tier wireless-ADB lane when `/health` fails (rootzd
  `harness.rs` parity — the same `nohup taskset ff /data/local/tmp/llama/
  llama-server -m … -t 8 -c 4096 --host 127.0.0.1 --port 8399` command,
  uid 2000, log `/data/local/tmp/llama/llama-server-rootz.log`), polls
  `/health` up to 180 s, then POSTs `/completion`. `StartLlamaReceiver`
  (exported, action `com.rootmyandroid.rootz.START_LLAMA`) lets the
  sibling Root My Android app request the same start (explicit broadcast,
  setPackage) — the non-rooted path from the main app's AI Harness
  screen. Without wireless ADB ready the daemon answers the honest
  stderr line.
- Setup UI: STEP #1–#4 cards hide when `wireless adb: ready` + `relay: up`
  (reappear on drop); completed cards show success/failure states; STEP #3
  shows the formatted account number. Log card = FIXED 320dp height in a
  scrolling page. uiautomator dump is the text-only way to inspect the
  app UI — never screenshot into context.
- Secure-sync client ceremony: ClientNotifier + ClientApprovalReceiver
  (exported=false ON PURPOSE) + filesDir/relay/clients.json known-store +
  Forget Sync Clients button + prompt-every-connect pref (default OFF).
- Known flags (not fixed): the parked-403 copy contradicts the
  permanent-revoke ruling; the daemon is app-process-bound (doze suspends
  network with screen off — foreground service is the queued fix); a stale
  tunnel shows relay: up while the relay answers 503 (force-stop +
  relaunch).

## Rootzd (live) — Rust daemon

Tiers: root (uid 0 via su), shell (uid 2000), app (embedded). State dir
/data/local/tmp/rootzd (0600). CI rootzd.yml (cargo tests on every push;
full pipeline on dispatch — always `--ref master`, bare dispatch resolves
a stale head).

- Transports: relay tunnel PRIMARY (wss://relay.rootmyandroid.com/
  tunnel?device=<device_id>); pairing once per account (POST /v1/relay/
  devices) + challenge per dial + Ed25519 first-message auth; backoff
  1s→60s+jitter; 403/4403 revoked park (server-side revoke is PERMANENT —
  an un-pair is impossible); 409 = operator-fatal. LAN listener
  127.0.0.1:7357 is fallback/dev only, NO AUTH.
- Boot lane: the account comes from the state-dir `paired` marker (0600);
  ROOTZD_ACCOUNT is the bootstrap/dev override only. Switching accounts =
  a FRESH identity (archive/clear the state dir, pair once) — never
  re-pair the same identity to a new account.
- E2E crypto: Ed25519 identity (device_id = hex SHA-256(pubkey)) +
  X25519 ephemeral + HKDF-SHA256 + ChaCha20-Poly1305. The cross-implementation
  fixture is MIRRORED: apps/rootzd/tests/fixtures/e2e-vector.json ↔
  apps/web/src/lib/fixtures/e2e-vector.json — regenerate BOTH together
  with apps/rootzd/tools/gen-e2e-vector.mjs, never edit one. Inner d
  payloads chunk at 32 KiB (relay cap 64 KiB).
- Guard + audit (fail-closed): guard.rs is the 1:1 port of
  CommandGuard.kt; every complete stdin line passes it; the first control
  byte degrades the session to raw mode. $STATE_DIR/audit.log (0600,
  5 MiB rollover) records every decision. Gated-verb classes: CAUTION =
  once/always/deny; DANGEROUS = always/deny only; DESTRUCTIVE = never
  approvable on the relay (new shared refusal text). Guarded cmd-family
  (2026-12-18): cmd sensor_privacy enable/disable, cmd nfc (incl. legacy
  enable-nfc/disable-nfc), cmd power set-mode, cmd connectivity
  airplane-mode = CAUTION; iptables = DANGEROUS (always/deny only);
  ip6tables/nft NOT ruled — ask before extending; bare `am broadcast`
  unruled — ask.
- Never-block family invariant: the firewall (and Privacy Lockdown) can
  NEVER cut the device's own relay/heartbeat routes
  (relay.rootmyandroid.com + rootmyandroid.com) — a self-lockout would
  brick remote support. Relay-cutting combos WARN (SSH-port-22 analogy)
  and REQUIRE a direct override — never a silent exemption, never a hard
  block.
- WS keepalive: protocol Ping every 25s; re-dial after 70s inbound
  silence (a half-open tunnel looks "up" locally).
- Interactive approval: unix socket $STATE_DIR/approvals.sock (mode 0600
  — the socket file is the root gate); `rootzd pending | approve <id>
  [always] | deny <id>`; 180s TTL; $STATE_DIR/approvals persists
  always-grants; one fixed-tag self-updating cmd notification (no remove
  subcommand exists — same-tag posts replace). Approval re-feeds the held
  line through the session stdin so the guard stays the single choke
  point.
- Secure-sync clients (clients.rs): KNOWN clients (state-dir `clients`
  0600 = the trust anchor) reconnect SILENT+immediate; NEW clients =
  PENDING with the node's 60s deadline + notification; holder decides over
  the approvals socket: `rootzd clients list | approve | deny | forget`;
  `rootzd clients mode [new|every]` = the re-ask policy (persisted +
  audited); replies ride a dedicated plain-frame channel re-armed per
  dial.
- Notices (2026-12-31): `cmd notification post` run as root (uid 0) is
  DROPPED by the notification service (measured on the Pixel 5: shell
  post -> dumpsys count 1, root post -> count 0) — both notices
  (clients.rs post_notice + approvals.rs post_notice) now spawn the
  command as uid 2000/gid 2000 (CommandExt), the way adb shell runs it.
  Notice text: idle `Rootz Daemon is idle...`, pending `Rootz Daemon: N
  client(s) asking to sync:` / `Rootz Daemon: N gated command(s) awaiting
  YOUR approval:` (TITLE CASE — owner order 2026-12-31).
- Heartbeat snapshot carries `daemon: {name: "rootzd", version:
  env!("CARGO_PKG_VERSION")}` (v27.1.1+) — the /harness page shows it in
  Operator Details and gates the relay/chat when rootzd < 26.12.22
  (cannot approve browsers — told to update instead of waiting 60 s).
  Versions: v26.12.31 (uid-2000 notices) → v27.1.1 (daemon version in
  heartbeat) → v27.1.2 (title case Rootz Daemon) → v27.1.3 (is waiting...)
  → v27.1.4 (is idle...).
- Ops: `account <16 digits>` (pair-first-then-commit, DESTRUCTIVE, never
  relay-approvable, archive-never-delete) · `fs list/read` (lstat
  semantics; symlinks listed never followed; '..' rejected; 256 KiB read
  cap) · `comp` components ops (family never toggleable; enable never
  refused; component toggles are ROOT-ONLY on device) · `corpses`
  (read-only walk; family never listed) · `firewall block <pkg>
  [--network any|wifi|cell]` (stateless -o wlan+/rmnet+ matches;
  rescoping sweeps the old scope; the never-block invariant applies to
  every scope) · `privacy status|set` (the set wrapper is CAUTION-gated
  on all three guard mirrors so the op cannot bypass the relay ruling
  through its own binary; camera/mic = manual standing toggle; locked-time
  writes are a platform no-op, stated in the UI).
- Toolchain facts: the runner's rustc predates std abstract sockets +
  peer_cred (filesystem sockets + inode perms); tungstenite 0.30 Ping
  takes Bytes; version convention after 26.11.30 comes 26.12.1 — never
  26.11.31; the module zip NAME tracks Cargo.toml
  (scripts/package-rootzd-module.sh).
- Verification tooling: apps/rootzd/tools/e2e-probe.mjs (scriptable
  client; --hard-timeout for long protocol commands;
  --idle-before-cmd exercises mid-session DO eviction). The
  __harness_model__ stdin extension (harness.rs) mirrors the app's
  execModel; root-only on-demand llama-server (started by the first model
  request, stays resident).
- Agent-harness deployment rule (measured): greedy decoding cannot be
  rescued driver-side — use temp ≥ 0.5 + repeat guard, and verify every
  reported negative ("not found" = "unknown").

## Secure sync (state + wire contract)

- Wire formats: pubkey = base64 of the RAW 32-byte Ed25519 key;
  client_id = SHA-256 hex of the raw bytes; the signature is over the
  DECODED challenge bytes.
- Server halves LIVE: api worker (relay_clients registry: 10-client cap +
  oldest-eviction + kill switch + the owner transparency list; four
  routes) + relay node key-mode /connect (client_auth handshake over
  single-use challenges, verify-before-consume; ceremony: handshake ok →
  bridge held PENDING → approve_request to the daemon → the phone prompts
  → approved = bridged / denied = 4403 + 60s cooldown / unattended = 4408
  fail-closed 60s). Enrollment is Rootz-plan-gated (r.102) — GA clients
  need their own handoff.
- Client halves SHIPPED: browser (src/lib/relay-client.ts — stablelib
  Ed25519 already in the e2e bundle, zero new deps; terminal.ts +
  harness-relay.ts dial key-mode; honest stage/error copy), rootzd
  26.12.22 (the clients.rs ceremony above), the Rootz app ceremony, and
  the main-app SyncClientsScreen (taps + policy toggle).
- THE GUARANTEE: the node fail-closes every bridge without an on-device
  approve_result; every new client = a physical-device decision; the
  known-store is device-local; Forget-all + the kill switch revoke
  instantly.
- Cutover: the CLIENT_KEY_ENFORCEMENT flip (kills the legacy
  account-number connect everywhere) = the owner's one word, AFTER the
  Guru-driven ceremony proof on real hardware. redfin runs an older
  daemon until the module roll (the webapp + Gurus own device ops —
  below).
- Live-test lessons: cross-account client attach answers the SAME 404 as
  an unknown device (anti-enumeration; browsers see 1006) — drive
  /terminal with the account the device is ACTUALLY paired to.
- RELAY DO EVICTION DROPS THE APPROVED KEY-CLIENT SET (2026-12-31, live
  failure on the Pixel 5 /harness chat): `keyClients` is an in-memory Set
  (rootmyandroid-relay/src/tunnel.js:63); `restoreHibernatedState()`
  rebuilds only the daemon from attachments (590-650) and the approval is
  never written to the client socket attachment — after a DO eviction
  during a long wait (the model cold load) the daemon's stdout/exit
  frames are dropped (forward gate keyClients.has, 193-196) and a client
  frame is treated as a fresh client_auth (198-203). Web guard shipped:
  harness-relay.ts sends a sealed inner `{type:keepalive}` every 5 s
  while a command runs (both daemons ignore unknown inner types) — full
  round-trip verified with the key-mode probe. Relay-team handoff:
  docs/HANDOFF-2026-12-31-relay-keyclients-hibernation.md (persist
  keyApproved in the socket attachment + restore keyClients on wake).

## Product rulings (standing)

- **THE GURUS ARE NEVER "AI" + "RESIDENT GURU" IS TRANSLATED** (owner
  orders 2026-12-29, the api-lane handoff executed estate-wide: the
  Resident Gurus — Sage, The Elder, Hazel — are never "AI", "AI
  agents", "AI assistants", or "AI Gurus" in ANY language; and
  "Resident Guru(s)" is DESCRIPTIVE COPY, fully translated — owner,
  verbatim: "PLEASE TRANSLATE! THERE IS NO REASON NOT TO. THIS HAS
  NOTHING TO DO WITH BRANDING. IT IS MEANT TO BE DESCRIPTIVE.") House
  forms: es Gurús Residentes · ru штатные Гуру · de hauseigene(n)
  Gurus · ko 상주 구루 · zh 常驻导师 · ar الغورو المقيمون. OUT OF
  SCOPE (Rootz IS an AI product): the Android AI Harness positioning,
  models.astro, agents.astro, the GURU-unit inference framing ("GURU
  buys AI thinking" = the energy's purpose, stands). Executed 2026-12-29
  across web + android (27 files); the api half fixed at source
  (docs/HANDOFF-2026-12-29-api-gurus-never-ai-law.md).
- **DEVICE OPS BELONG TO THE WEBAPP + RESIDENT GURUS** (owner, 2026-12-22):
  the agent's manual adb/fastboot device lane is SUPERSEDED. The product
  path (Webapp + trained Gurus) owns device operations. The agent builds
  webapp surfaces when ruled and does NOT touch a physical device without
  a fresh same-task owner order. redfin stays as it is (deliberately
  unrooted, assets staged — the manifest under
  /Workspace/hos/device-backups/redfin/ is the state authority). Training
  runbook: docs/HANDOFF-2026-12-22-GURU-DEVICE-OPS-TRAINING.md.
- **GA IS REQUEST-DRIVEN** (owner, 2026-12-22): guardians REQUEST any and
  all data from the phone — that is the chief purpose. The GA app becomes
  a relay DEVICE (RelayDaemon pattern + client ceremony); the guardian's
  web surface is the CLIENT; ops are a purpose-built READ-ONLY set
  (ga_apps, ga_messages, …), tier-gated. /guardian IS the parental
  console: media/camera-roll viewer (PRO-gated SERVER-authoritative — a
  LITE 402 renders the locked state, never a client tier guess) +
  consent management (grant/revoke; state renders from action RESPONSES —
  the rail has NO read-only route) + the PRO wall mounting UpgradeRails
  family=guardian. OPEN rulings: child-phone approval surface, Pro data
  menu, GA plan gate on client enroll, the /guardian↔/guardian-angel URL
  merge (spec'd, owner GO needed — never delete a live URL without an
  explicit order).
- **App feature scoping (2026-11-28 → shipped):** App Manager / Firewall /
  Disk Cleanup / Components / Privacy Lockdown all build into the MAIN app
  (the Rootz app stays minimal), both root and non-root tiers, nothing
  paywalled until Privacy Lockdown integrated (feature paywalling begins
  there; which features/prices = separate rulings). Destructive actions
  live in the LOCAL UI with the holder's tap, never through the relay;
  component toggles ride the relay via the approval classes; cleanup stays
  strictly on the cache side of the cache/data line (pm clear never);
  SSID profiles = firewall v2 (needs location permission — deferred).
- **AppFunctions (Android MCP):** read-only trio only
  (getDeviceStatus/checkRootReadiness/getBackupAuditStatus), folded into
  the Play-push train. NEVER expose account numbers, backup upload, or QR
  pairing as functions.
- **NO Shizuku, ever.** No SDK, no dependency, no pairing with the Shizuku
  app — capabilities replicated through our own transports.

## Support surface (standing)

- **HAZEL PERSONA LAW (2026-12-26) — SUPERSEDED 2026-12-28 by THE
  PERMANENT BAR (owner order, quoted: "EVERY PAGE MUST ENCOURAGE USER
  ENGAGEMENT") — final form after the same-night refinement wave:** the
  support widget ships on EVERY page (Base.astro imports support.ts
  site-wide) as a FULL-WINDOW-HEIGHT bar pinned flush right, ALWAYS
  visible, minimized by default: the three agents in the owner's list
  order — Hazel (free support), Sage (GURU energy), The Elder (GURU
  energy) — TOP-aligned with generous top padding + spacing, avatar +
  name/tier label BENEATH each, the RMA CONCIERGE wordmark stacked
  UPRIGHT (letters top-down, never rotated) up the bar's lower half.
  ALL THREE AGENTS AT EVERY WIDTH (owner order 2026-12-29): the r.85
  automated-mode tab-hiding is SUPERSEDED — the rail never hides The
  Elder (the old rule fired only in signed-in automated threads, which
  is why desktop lost The Elder while a fresh mobile session kept
  it); the automated no-GURU-burn economics live in the quote wire.
  THE BANNER (final form, owner order 2026-12-29 after the pill
  revert): TEXT-ONLY, NO background ever — "RMA " in on-accent ink +
  "CONCIERGE" in the near-black page token
  (.support-rail-brand-word) — the one-word contrast; the light theme
  scopes the word back to on-accent (its confirmed-good look); the
  divider (.support-rail-divider, on-accent/25 hairline) sits UNDER
  the avatar stack, NOT above the title. THE MOBILE DOCK (owner
  orders 2026-12-29): under 640px the bar becomes a compact VERTICAL
  avatar column pinned flush BOTTOM-right (never a full-height strip
  on the right edge): avatar-only circles with the agent NAMES back
  under each avatar (0.58rem, tier notes hidden, aria-labels intact),
  the same divider, the same compact banner; safe-area inset
  respected (home indicator); the drawer keeps its own phone-safe
  geometry and still hides the dock while open.
  HIGH CONTRAST (owner order: users must be DRAWN to it): the bar wears
  the BRAND GREEN (bg-accent) with dark-on-green labels. A tab click
  expands the docked chat DIRECTLY onto that agent — and the bar
  DISAPPEARS while the drawer is open (the drawer reclaims the FULL
  right edge; the body push matches; nothing rests against the panel
  edge or the page scrollbar). NO tabs or picker cards within the chat
  (the tab row, the picker cards, the text pill, and the bubble toggle
  are all dead). Hazel IS a launcher placement again BY THIS ORDER.
  Anonymous: Hazel opens her free composer lane; Sage/The Elder open the
  honest /account path. The DRAWER carries the bar's green background
  too, with WELLS AND PILLS (owner order: "use wells and pills
  appropriately to keep text visible") — status line/links/metas/
  guard-hint = on-accent pills; notes/system messages/nudge/recovery/
  error/agent-state = dark page-bg wells; the panel's btn-primary = dark
  wells (accent buttons vanish on green). The header (owner orders
  2026-12-28 evening → 2026-12-29: was ~150px of stacked rows — now ONE
  compact ~62px row): the title (24x7 badge + CONCIERGE wordmark,
  on-accent ink) + the status/GURU pills in a tight stack left, the ×
  enlarged (2.1rem) in a reserved right pad, and the ACTIVE-AGENT chip
  INLINE right-aligned — 36px avatar beside its stacked name (small,
  NOT bold) + the agent's description. THE CHIP IS ALWAYS PRESENT
  (owner order 2026-12-29: never a bare header): the picked Guru;
  Sage for signed-in-unpicked (presence, not selection — the tab active
  class still marks only a REAL pick); Hazel for the anonymous lane.
  THE PINNED FOOT (owner order: users must NOT scroll to send): BOTH
  composers — the free-lane input + the GURU agent input — live
  OUTSIDE the scroll body, docked at the drawer's bottom; the body
  scrolls only the conversation + its state cards; the safe-area bottom
  padding rides the foot. The GURU balance pill: the label leads —
  GURU Energy, then the bolt, then the verbatim balance (owner order
  2026-12-29; tertiary-container pair, links /guru — never on-tertiary
  ink over a translucent tint). The dead-air guard
  points at the bar + flashes it; the rail NEVER hides The Elder
  (the r.85 collapse is superseded — see the law above); the sticky
  pick rides the tab active class; the
  unread badge rides the bar; the emailed-resume auto-open is the one
  signed-in UNPICKED entry. EACH AGENT EVENTUALLY GETS ITS OWN CUSTOM
  UI/UX (owner note 2026-12-28 — the bar buttons are the seam those
  surfaces hang from).
- The widget is GURUS-ONLY: NO Human support tab, no fallback surface —
  humans are the silent backstop in the admin queue. Signed-in users get
  the three agents ON THE BAR (Sage + The Elder billed; Hazel free). agentLane
  contract: picker-lane posts carry agentLane: true; the composer lane
  leaves it undefined (never false — JSON drops undefined, a false leaks).
  The degraded-Guru-lane state has NO fallback surface (the honest
  unavailable note only).
- NO confirmation gate (r.56, amended 2026-12-22): Send = the question
  posts + the turn fires, zero interstitials. The GURU balance rides the
  header (verbatim string off the quote wire, refreshed per turn); the
  per-response receipt is the primary transparency; 402s show
  requiredUsd/balanceUsd + the /guru link. A zero balance surfaces the
  /guru top-up CTA.
- Multi-conversation: browser-local registry rma-support-threads; the A0
  resume code = id + token (96 hex — the poll route is id-addressed);
  sticky Guru pick across switches; the picker restore on fresh threads;
  askAgent re-hides per the de-clutter rule.
- TAB 1 is a full chat surface: pick-then-ask ("Pick a Resident Guru,
  then ask your question"); the typed question posts with the confirmed
  turn (fresh threads REQUIRE a body). A cancelled fresh quote says the
  message went to the human team. Anonymous visitors get the real
  /account path on TAB 1 (GURU turns are billed — no bypass; the pick
  survives sign-in).
  **DEAD-AIR AMENDMENT (2026-12-26, the admin board's fix):** the
  unpicked TAB-1 send is NEVER a silent no-op — the button was outright
  disabled before, so typed questions could not even post; now an
  unpicked send POSTS the question (agent_lane: true, no turn) + fires
  the picker guard (hint chip on typing; chip + auto-scroll to the cards
  on send; never blocks, never scroll-jacks a keystroke). The api's
  system-nudge rows (sender: 'system', v2 §2) render as distinct SYSTEM
  bubbles — no avatar, no agent-name head, verbatim api copy — with the
  Sage/Elder pick buttons riding renderChoices; the render half is
  dormant until the api half ships.
- The guru-choice wire: choices kind 'guru' + guru 'sage'|'elder' →
  support_guru_choice beacon → setTab('agent') + selectAgent.
- **HAZEL FUNNEL PRIORITY (owner order 2026-12-30):** Hazel prioritizes
  either the FREE DEVICE SCAN or the LITE/PRO UPGRADE and offers the
  buttons/intents directly in Concierge conversations (most users scan
  from the mobile app). The app half shipped on branch
  `mobile-cyberpunk-funnel`: `navTargetOf(route, {allowPricing})` routes
  /pricing, /rootz, /guardian-angel to the in-app UPGRADES screen on
  non-Play installs (/scan already opens the Scan tab); Play builds keep
  the website guidance sheet; every choice tap fires `choice_click`
  (detail = label); a non-Play "Upgrade to Rootz" quick-action chip
  rides the chips row. The Hazel prompt + choice-catalog reorder (scan
  first, upgrade choices) is the api lane's half
  (rootmyandroid-api/src/lib/choices.js D1 choice_sets; admin handoff
  HANDOFF-2026-12-30-hazel-funneling.md).
- Guaranteed 'Run the free scan' chip on Hazel's lane (visible from TAB
  OPEN, greeting-independent): hazel_scan_offer_click → /scan. The guided-
  install half: the APK tap seeds the conversation + the beacon
  hazel_install_guide; window.rmaOpenHazelInstall is the panel entry.
  Install help = free CS scope; Hazel never roots (the fence). The
  header title reads "24x7 Concierge" (the 24x7 badge + CONCIERGE
  wordmark — 2026-12-28 makeover); the × rides a 2.75rem box at 2.1rem;
  the intro greeting centers vertically and is removed on first message.
- The astro whitespace-collapse law binds widget markup: inline elements
  never start their own line after prose.
- THE NEVER-FAIL TIMER LAW (the admin lane's never-fail handoff §3.1,
  owner order 2026-12-28): while a Guru turn runs, the wait is VISIBLE —
  a per-second count off submitted_ts on BOTH surfaces (the widget's
  ticking span inside .support-thinking, zero new CSS; the app
  Concierge's tickTs-driven '… Ns' row); the 90-second hard cap, the
  provider fallback, and the retry-with-a-new-prompt copy are the API
  lane's half; the web interval self-limits (isConnected check) and is
  cleared on every row teardown + the startNewChat kill — never a
  bare-interval zombie (the support.test flake class).

## Current state + standing queue

**v26.12.28 IS CUT + LIVE (2026-12-28, owner GO + changelog sign-off in
the same session): tag @ 4ff73cb, both APKs on the release (store
14,631,526 B, fdroid 14,631,538 B), web CI green + deployed (one
flake rerun — the KNOWN support.test.ts dead-air red, diagnosed
from the log, rerun-failed-job per the documented interim; the
ONE-CI-at-cut point resolved it exactly as predicted), android full
CI green 6m26s, cert gate green, F-Droid recipe gate green, the
release APK installed + verified on redfin (versionName 26.12.28).
THE RELEASE CARRIES: the Concierge tab (the web chat client ported
1:1 — anonymous bearers, pick-then-ask GURU billing, free Hazel
lane, the scrollable quick-action chips: free scan / help me root /
setup my AI harness, email nudge + A0 resume, multi-conversation
registry; poll ONLY while open — a Pushy push lane may extend it
later), the GURU History screen (the header GURU chip → POST /v1/guru
balance + the 20-row ledger; the chip's Set-up state + the profile
icon keep the Account modal; the reference column NEVER rendered —
the account number is the credential), the peg-form law
site-wide (above), x7 locales. Full record + every ruling:
docs/HANDOFF-2026-12-28-concierge-tab-release.md. THE MEASURED
LESSON #2: the horizontal ScrollView ballooned to 27% of the screen
(RN ScrollView base style carries flexGrow:1 in BOTH orientations)
— fix = style flexGrow:0 flexShrink:0; measured before theorizing,
both times. THE PEG HANDOFF rides to the api lane:
docs/HANDOFF-2026-12-28-api-guru-peg-copy.md (their GURU_TAB_NUDGE
+ prompts still carry the old parenthesized form; the web fixture
flips in the same window they ship). PREVIOUS RELEASE v26.12.27:
tag @ d185b09 — full record
docs/HANDOFF-2026-12-27-UI-ITERATION-SESSION.md §6 (the mount-
frozen pill + the measure-first lesson).**

**v26.12.29 IS CUT + LIVE (2026-12-29/30, owner GO + changelog sign-off in
the same session): tag `v26.12.29` @ `1653cc2` (moved from 2d61355 when the
force-host feature landed), both APKs on the release (store 15,181,590 B,
fdroid 15,181,622 B), android full CI green (`52643244164` — full tests,
both APKs, cert gate verified), F-Droid recipe gate green (`52643244142`),
web CI green (`52643237416`). THE RELEASE CARRIES: the Two-Device Engine
Phase A — the "Root Another Device" tab (read-only: connect a second phone
via USB-C, read identity, guided reboot into the bootloader, read
bootloader facts; no desktop and no root needed on either phone), the
force-host feature (`runAsRoot`, one-tap "Switch to host role" when the
plug landed CLIENT, the screen-scoped `dual` revert on exit/background,
role labels HOST / CLIENT / NOT AVAILABLE ×7, the KB #49
charging-notification tell for non-root), the new Modern Robot BUST app
icon, the Device hub reorder + 48px header robot, and the approved
SET-21311 8-frame screenshots (already in the fastlane tree since 268e331).
F-Droid = THE BOT PROCESS, NEVER AN MR: the tag is the trigger; the bot
appends v26.12.29 on its cycle (watch check-fdroid-public.mjs + the
repo-APK sha; re-check the old screenshot frames after the next build).
Full record: docs/HANDOFF-2026-12-29-why-root-gallery-and-v26.12.29.md.**

**v26.12.31 IS CUT + LIVE (2026-12-31, owner GO + changelog sign-off in
the same session): tag `v26.12.31` @ `73b30e9` (merge `c658ca5` of
`mobile-cyberpunk-funnel` + release-cut prep `73b30e9`: versionCode
20261231 / versionName 26.12.31 + the changelogs x7), both APKs on the
release (app-appstore-release.apk 15,252,319 B sha256 287d3e7c…,
app-fdroid-release.apk 15,252,307 B sha256 28a6fb73…), android tag CI
green (`52878151326` — full tests, both APKs, cert gate verified,
release assets published), web CI green (`52878132359`, attempt 3 on the
calm box after the known support.test.ts flake under load ~9-10 —
deployed). THE RELEASE CARRIES:
the Cyberpunk 2077 console make-over (complete rollout — new token
system: page tokens OS light/dark + the web console ladder fixed dark
neon in both themes + neon trio, Orbitron display face, every screen
migrated: Device hub + sub-screens, Files, Concierge, Account modal,
GURU History, scan leftovers, QR footer), the scan-report upgrade funnel
(F-Droid + direct APK only: auto-create account after scan, UPGRADE TO
ROOTZ block, the Plans screen with all 4 plans + direct card/PayPal
buttons, PayPal approval via the native browser intent, pending-order
return detection → Upgrade Waiting / Upgrade Confirmed sheet, the
install-source gate — Play keeps the plain-text path), the Device
Readiness Certificate (`rootReadiness()`: READY TO ROOT! only for an
UNROOTED device with an unlocked bootloader; ALREADY ROOTED! for a
rooted device — never READY TO ROOT! on a rooted device; the one-step /
one-switch locked-bootloader variants; unverified for an unknown
bootloader) + the Manual Root (guide) / Assisted Root (Our Gurus →
Plans) cards, the /why links (About + scan report), the Concierge
upgrade chip + native pricing intents, the PLANS copy (the 2026-12-30
Plans→Upgrades sweep REVERTED 2026-12-31 by owner order — still PLANS;
"subscription" stays banned; the upgrade-action CTAs and the payment
sheet titles stay), the consent-gated funnel beacons (scan_complete,
report_plan_view, report_checkout_click, plan_view per plan,
payment_confirmed/payment_pending, choice_click,
concierge_upgrade_offer_click), UpdateModule installer source on API
24-29. F-DROID = THE BOT PROCESS (the tag is the trigger; the bot appends
v26.12.31 on its cycle — watch check-fdroid-public.mjs + the repo-APK
sha). Full record: docs/HANDOFF-2026-12-30-mobile-cyberpunk-funnel.md.**

**v27.1.1 IS CUT + LIVE (2027-01-01, owner GO + changelog sign-off in
the same session): tag `v27.1.1` @ `1635592` (merge of `release-next`
— `harness-mobile` @ `3ebe70d` + `badges-rewards` @ `ffe319d` + master
incl. the guardian_lite plan id; release-cut prep `f833ab3`: versionCode
20270101 / versionName 27.1.1 + the changelogs ×7), both APKs on the
release (app-appstore-release.apk 15,468,423 B sha256 `1ab70625…`,
app-fdroid-release.apk 15,468,327 B sha256 `b27f8868…`), android tag CI
`53091161895` green (cert gate passed, release published 05:01:02Z),
F-Droid recipe gate `53091161940` green, web CI `53091156519` green +
deployed, api CI `53090667829` green + deployed (the guardian_lite
rename + the 11-badge catalog). THE RELEASE CARRIES: the mobile AI
harness (AI Harness screen, the Local AI Harness lane in Concierge with
Qwen, the Qwen persona in the shared PersonaPicker row, Rootz on-demand
llama-server start), the mobile UI/UX wave (5-tab icon-only dock with
the featured raised CONCIERGE, Device Details hero + Toolkit, Apps hub,
FILES → Explore, Scan Another Device, Root HQ, the "Scan" title, the
SCAN magnifying glass), the badge & stars rewards (Android Rewards
screen + the badge bottom sheet with full-color art + referral tracking;
web /rewards badge grid), the guardian_lite plan id (web plan list ×7,
UpgradeRails/Account checks, app funnel API_PLAN_IDS; the api keeps the
legacy `monthly` alias at checkout + settlement; the referral milestone
key stays `monthly`). THE BADGE REVIEW (owner, one-at-a-time, same
session): 14 → 11 badges (scholar, hands_free, path_finder REMOVED — no
tracking rail); scanner ladder 1 / 3 / second device / 10 / 15 scans;
rooted rung 5 "Rooted for 3 days" (rootThreeDays, ageDays >= 3). Badge
art at the cut: 4 live (scanner, rooted, follow v2, first_steps),
7 missing (guru_student, backup_believer, bridge, evangelist,
collector, patron, under_hood → bundled fallback) — **2027-01-01
later: the 7 generated + published, 11/11 live, remaining 0** (media
repo 7325b47, deploy 8665f6e0, manifest 216 / 79,379,072; integration
handoff docs/HANDOFF-2027-01-01-BADGE-INTEGRATION.md, commit a6937b7).
Pixel 5: app-fdroid-release.apk
installed (sha256 both hops), version 27.1.1 / 20270101, left on the
REWARDS screen. F-DROID = THE BOT PROCESS (the tag is the trigger; the
bot appends v27.1.1 on its cycle — watch check-fdroid-public.mjs + the
repo-APK sha). Full record:
docs/HANDOFF-2027-01-01-v27.1.1-release-cut.md.**

**v27.1.4 IS CUT + LIVE (2027-01-02, owner GO + changelog sign-off in the
same session): tag `v27.1.4` @ `46332f73` (the release-cut prep commit on
master after the `concierge-guru-lock` rebase + fast-forward; versionCode
`20270104` / versionName `27.1.4`), both APKs on the release
(app-appstore-release.apk 16,592,331 B sha256 `17393027…`,
app-fdroid-release.apk 16,592,275 B sha256 `8a37743f…`), android tag CI
`53258783934` green (7m25s — full tests, both APKs, the cert gate,
release published 2027-01-02T06:21:04Z), F-Droid recipe gate `53258783994`
green (7m53s), web CI `53258341680` green (3m33s). Pre-cut gates on the
VM (`/tmp/gate-harness` @ `46332f73`): jest 32 suites / 511 tests, tsc
only the pre-existing `usb-host.ts(264,47)` TS2345, eslint 1 pre-existing
error (RootDeviceScreen hook) + 180 warnings, gate-10 250 controls / 0
dead. THE RELEASE CARRIES (since v27.1.3): the AI agent tools (local
Phase 1 + web_fetch + guarded shell + the pi.dev-style relay tools; the
GURU tools Phase c — api `6114d09` deployed + the Android executor
`4380642f`, live-verified on the Pixel 3), the thin-client Rootz setup +
the 5 setup gauges (the Rootz app's shell_v2 raw fix), the in-app browser
+ the Integrity Auditor removal (`48fce7a0`), the Concierge lane fixes
(CONCIERGE title, CANCEL, persist-before-unmount, `concierge_lane`), the
tab scroll positions, the in-app GURU Energy top-up + text size, the
floating Concierge nav button, the HEALTH SCAN rebrand start, the LAST
TAB persistence, the Master Key wire fix (F1–F6 both twins), the SmartHub
QR connect, and the Rootz app fixes. THE CHANGELOGS ×7 (20270104) were
owner-edited (2 bullets removed ×7: Health Scan title + GURU tags);
en-US 417 chars / max line 41; es 426 / de 422 / ko 263 / ru 427 / zh
220 / ar 418. F-DROID STATE: the live API serves 20261225; the
checkupdates-bot MR !64435 is OPEN; the tag is the trigger (NO MR from
us). Record: docs/HANDOFF-2027-01-02-v27.1.4-release-cut.md.

**v27.1.3 IS CUT + LIVE (2027-01-01, owner GO + changelog sign-off in the
same session): tag `v27.1.3` @ `690a9030` (the release-cut prep commit,
rebased onto master `78412eb7` and fast-forwarded; versionCode `20270103`
/ versionName `27.1.3`), both APKs on the release (app-appstore-release.apk
16,499,255 B sha256 `dbd7ee8a…`, app-fdroid-release.apk 16,499,343 B
sha256 `e19cf05d…`), android tag CI `53174454961` green (cert gate passed,
release published 17:44:09Z), F-Droid recipe gate `53174455025` green,
web CI `53174438560` green. THE RELEASE CARRIES (the
`discover-devices-wave` branch, 26 commits): the DISCOVER + DEVICES wave
(DEVICES synced-device picker; DISCOVER infinite feed + in-app browser;
Privacy Lockdown + File Manager → APPS; AI & Automation top of APPS; the
`/discover.json` web endpoint), the GUARDIAN wave (Terminal + Guardian
console → APPS; the GUARDIAN section — App Manager, Monitoring Consent,
Media & Camera Roll, Set Up A Device; APPS reclassified; the F-Droid
featureGraphic), the new Concierge/SCAN nav glyphs, the native Master Key,
the crypto rail + BIP-21 OPEN WALLET, voice input, back navigation
history, persona order Hazel → Qwen → Sage, the keyboard IME padding, the
Terminal account display Row, the persona tags FREE SUPPORT / ON-DEVICE /
GURU-BILLED, the DISCOVER Web Browser URL-entry panel REMOVED, and Root &
ROM moved to the DEVICES toolkit. THE CHANGELOGS ×7 (20270103) were
owner-edited (3 bullets removed ×7: Pay with crypto, Persona tags,
Terminal); en-US 382 chars / max line 40; es 375 / de 363 / ko 243 /
ru 374 / zh 208 / ar 384. F-DROID STATE: the live API serves 20261225;
the checkupdates-bot MR !64435 (26.12.26) is OPEN since 2026-12-27 with
failed pipelines; standing owner note — stay up to date with F-Droid
until ALL CORE FEATURES ARE SHIPPED (the tag is the trigger; NO MR from
us). Record: docs/HANDOFF-2027-01-01-v27.1.3-release-cut.md.

**THE MASTER KEY WIRE FIX (F1–F6) — BOTH TWINS (2027-01-01):** the
protocol review found six wire bugs in Master Key (the web twin AND
the Android twin carried them). Fixed against a public third-party
implementation used as a read-only protocol reference (not vendored;
the name is not recorded here per the inspiration-source hygiene law;
the code is ours): ODIN/LOKE handshake before the session; Begin proto 5
`[0x64,0,5]`; PacketSize `[0x64,5,0x100000]`; Session TotalBytes
`[0x64,2,u64]`; PIT Dump(1)+per-slice(2, 500B)+End(3) with the TRUE PIT
layout (count@4, entries@28, 132B stride, name@+36, flashFilename@+68,
device_type/start_block/block_count); Transmit Flash(0)+Slice(2, 128 KiB
aligned)+End(3) with SliceCommit Unified/LegacyModem (slice_size,
binary_type, device_type, partition_id, is_end_of_file); Close(0) then
RebootDevice(1); the PIT size-vs-image check (MMC 512B / UFS 4096B);
Android flash requires the boot PIT entry; settle delay 3 s; chunk
frames ceil(sliceLen/packet_size) (no extra pad frames). Tests re-pinned
to the true layouts. WEB: master `67d805be` — Web CI `53199852719` green
+ deployed (after the reference-name scrub rewrote the recent history). ANDROID: branch `concierge-guru-lock` @ `49efc0a7` —
build_only `53197972889` green, APK `33bfb67d…` on the Pixel 3 (the
screen opens; CONNECT with no Samsung → the honest no-device line; NOT
verified on a real Samsung — BETA stays). Gates: android jest 23/421,
eslint 0 errors, gate-10 252/0; web astro check 0/0, vitest 43/543,
build 1072. Record: docs/HANDOFF-2027-01-01-master-key-wire-fix.md.

**THE GURU ENERGY TOP-UP SCREEN + CONCIERGE TEXT SIZE + HAZEL GUEST
SERVICES (2027-01-01, branch `concierge-guru-lock` @ `e613fc84`, NOT
merged):** owner orders — (1) Hazel's label FREE SUPPORT → GUEST
SERVICES (`32cc2d58`; `concierge_guru_free` ×7: es Servicios para
invitados, de Gästeservice, ar خدمات الضيوف, ko 게스트 서비스, ru
Гостевые услуги, zh 访客服务); (2) the Concierge conversation text a
little larger + adjustable from Account settings — `concierge.ts`
`ConciergeTextSize` small/medium/large (14/20, 16/24 default, 18/26),
pref `concierge_text_size`, Account → SETTINGS panel "Concierge text
size" SMALL/MEDIUM/LARGE, applied to the Concierge bubbles + the Local
AI Harness (MarkdownReply/user bubble); (3) the in-app **GURU Energy**
top-up screen — CRYPTO ONLY, title "GURU Energy"
(`screens/GuruTopUpScreen.tsx`): balance, AMOUNT (USD), coins
BTC/XMR/ZEC/BCH/LTC + ticker, CREATE PAYMENT → `funnel.ts`
`amountMicroGuru` + `startGuruTopUp` (POST /v1/billing/guru/payment,
api index.js:1927-1985) → the deposit sheet (address, crypto+fiat
amount, expiry, OPEN WALLET BIP-21, no-wallet note); entries: Account
GURU ENERGY panel TOP UP GURU ENERGY button, Concierge OPTIONS sheet
button, the `/guru` nav choice (navTargetOf → kind 'guru' with
allowPricing); GURU website redirects removed (acc_guru_note,
concierge_guru_locked_msg, concierge_zero_note reworded;
concierge_topup_line → concierge_topup_btn) ×7. Gates: jest 23/417,
eslint 0 errors, gate-10 252/0 dead, tsc only usb-host.ts(264,47);
build_only `53194041717` green (APK `0f9ebcfc…` on the Pixel 3,
verified live: the GURU Energy screen + LTC deposit sheet 0.06156604
LTC (2.5 USD) + OPEN WALLET note; the text-size switch sampled 55px →
72px bubble; Hazel GUEST SERVICES). The Elder's tag stays PREMIUM.
NEXT (owner order): the Master Key wire fixes F1–F6 (the protocol
review) in apps/android/master-key.ts + the web twin. Record:
docs/HANDOFF-2027-01-01-guru-energy-screen-text-size.md.
SUPERSEDED 2027-01-01 (owner order, final): BOTH Sage and The Elder
display `GURU-BILLED` to the end-user ("I NEED BOTH SAGE AND THE ELDER
TO DISPLAY GURU-BILLED ... I DON'T CARE ABOUT THE (INTERNAL)
IDENTIFIER, BUT THEY MUST BE CONSISTENT TO THE END-USER") — personaTag
+ the Concierge message head use the same `concierge_guru_standard`
key for both; `concierge_guru_premium` stays in the dictionaries
unused; branch `concierge-guru-lock` @ `4d4b6808`; jest 27/482,
eslint 0 errors, gate-10 253/0; build_only `53217767685` green (APK
`743ca173…` on the Pixel 3, verified live: Sage → GURU-BILLED, The
Elder → GURU-BILLED).

**THE PIXEL 3 (NON-ROOTED) TEST + THE CONCIERGE GURU-LOCK ORDER +
TERMINAL 402 FIX + THE AGENT HARNESS EVALUATION (2027-01-01, branch
`concierge-guru-lock` @ `b3aa7c12`, NOT merged):** the Pixel 3
(blueline, `8CHX1PEQ1`, Android 12 / SDK 31, build
SP1A.210812.016.C2) carries KernelSU Next (`com.rifsxd.ksunext`; adb
shell `su -c id` = uid 0, u:r:ksu:s0) with only `com.android.shell`
allowlisted — the APP has no root grant and the app's scan reads
Rooted: No / Integrity: Failing (unlocked bootloader). v27.1.3
installed (sha256 `dbd7ee8a…`); the full walkthrough is in the
handoff. OWNER ORDER: "Sage and The Elder should be GREY'D OUT, when
there is NO `GURU` and NO active plan" + "a BOTTOM SHEET message with
a CTA" + "only when disabled" — implemented: `gurusLockedOf()` in
concierge.ts (jest-pinned, fail-open on null), PersonaPicker
`gurusLocked` (grey: outlineVariant border, surfaceContainerHighest,
opacity 0.55, text-outline), ConciergeScreen props `guruBalance` +
`hasActivePlan` (App.tsx passes `guruBalance` and
`planDays === null ? null : planDays.length > 0`), ConfirmSheet
"GURU ENERGY NEEDED" + SEE PLANS → openPricing(), in BOTH lanes
(LocalHarnessChat too); i18n ×7. Pixel 3 verified (pixel-sampled:
border (44,50,45) vs unlocked cyan (0,240,255)). THE ELDER TAG (owner
ruling 2027-01-01): stays `PREMIUM` ("SO WE DO NOT BREAK THE BILLING
TIERS") — a GURU-BILLED change was made and reverted (`070316bf` →
`5a3dd831`); the tree equals `b3aa7c12`. SUPERSEDED 2027-01-01 (final
order): BOTH Sage and The Elder display `GURU-BILLED` (see the
guru-energy-screen-text-size record above; branch `4d4b6808`).
TERMINAL 402:
`listFailureKey(status)` in terminal.ts — 402 → `term_err_plan_required`
+ the SEE THE PLANS CTA (was the transient "Could not load devices.
Retry in a moment."); verified live. Gates: jest 23/413, gate-10
242/0 dead, tsc only usb-host.ts(264,47); build_only `53186487168` +
`53188499479` green (APK `d54848f3…` on the Pixel 3). AGENT HARNESS
EVALUATION (owner question — a Pi.dev-like on-device Qwen agent): the
current harness is chat-only (ChatML /completion, evidence block,
system prompt forbids claiming actions, ctx 4096, Qwen3-4B); the
measured agent loop exists only as `apps/rootzd/tools/agent-demo.mjs`
(JSON action per turn, CommandGuard mirror, temp 0.6 + repeat guard;
the 2026-11-12 handoff: greedy loops, false negatives → unsupported
negative = unknown). Proposed phases in the handoff: Phase 1 an
in-app agent loop (bounded steps, JSON-action protocol, compact
read-only tool registry over the existing AppsModule/AuditModule
calls, truncation + rolling summary for the 4096 ctx, an agent task
rows + streaming); Phase 2 guarded actions behind ConfirmSheet
approvals (CommandGuard classes); Phase 3 BYO-provider + daemon
parity. Record: docs/HANDOFF-2027-01-01-pixel3-test-guru-lock-harness-eval.md.

**v27.1.2 IS CUT + LIVE (2027-01-01, owner GO + changelog sign-off in the
same session): tag `v27.1.2` @ `5f619ba` (moved from `e826c33` after the
owner's changelog edit — 5 bullets removed ×7), versionCode `20270102` /
versionName `27.1.2` (`e826c33` — the release-cut prep: the version bump
+ the changelogs ×7, en-US 321 chars / max line 47 after the edit; es 335
/ de 323 / ko 189 / ru 353 / zh 161 / ar 292), both APKs on the release
(app-appstore-release.apk 16,356,351 B sha256 `bcfa035e…`,
app-fdroid-release.apk 16,356,263 B sha256 `fe52fe49…`), android tag CI
`53130260897` green (cert gate passed, release published 11:18:23Z),
F-Droid recipe gate `53130261212` green, web CI `53130397798` green +
deployed. THE RELEASE CARRIES (the `ui-iteration` wave — the merged
branches `rootz-feature-listing` + `badge-integration` +
`mobile-terminal-guardian` + `pending-order-close-web` +
`pushy-concierge`, then the rapid UI iteration commits): the in-app
**Terminal** (secure-sync client E2E shell) + **Guardian Angel console**
(the Device hub's Remote panel), the **tappable sync-client approval
notification** (rootzd explicit-component broadcast → RootzdNoticeReceiver
→ Sync Clients), the **Concierge Pushy push lane** (pushy-react-native
1.0.63), the **pending-order close** (web in-chat checkout choice +
`/account` pending CTA; mobile checkout choice + expiry-rule fix +
account push-device registry `POST /v1/account/push-device` +
`data.type: 'pending_order'` → Plans screen), the **doze degradation fix**
(AuditModule battery-optimization exemption + the OPTIONS sheet "Allow
Background Push" row), the **badge 14 → 11 client cleanup**, the
**Concierge button makeover** (solid cyan HUD buttons + chevrons), the
**OPTIONS bottom sheet**, the **Plans screen overhaul** (feature lists
7+7 with "Everything in Rootz LITE" + "Bring Your Own AI Provider",
Guardian cloud-backup lines removed per r.105, **UPGRADE TO LITE /
UPGRADE TO PRO** buttons, **ALL Plans Are Prepaid** intro, the **14-day
money-back guarantee + GuaranteeSeal certificate** below the intro,
line breaks after the em-dash, the payment note "NO PayPal account
needed for bank/debit cards", **no Upgrade button for covered plans** —
Current Plan / Included in Your Plan via `planCoverageOf`), **Bring Your
Own AI Provider** (Rootz PRO: `provider.ts` + `HarnessScreen` panel +
`LocalHarnessChat` provider lane), the web `/rootz` + home copy ×7, and
the **web `/pricing` sync** (the prepaid line, the guarantee callout
title/note, the payment note, ×7). THE CRYPTO RAIL WAS DEFERRED to the
next session (owner order 2027-01-01; the commit `0254dff` reverted in
`29f4135` + the funnel crypto test block removed). Pixel 5: build
`53128453083` (head `d913549`, code-identical to the release) installed,
sha256 `6a995149…`, left on the Plans screen — verified: ALL Plans Are
Prepaid, the seal + 14-DAY MONEY-BACK GUARANTEE + the new note, the
em-dash line breaks, Rootz LITE "INCLUDED IN YOUR PLAN" + Rootz PRO
"CURRENT PLAN" (the Pixel 5's Rootz PRO), Guardian LITE/PRO "UPGRADE TO
LITE/PRO". F-DROID = THE BOT PROCESS (the tag is the trigger; the bot
appends v27.1.2 on its cycle — watch check-fdroid-public.mjs + the
repo-APK sha). Full record:
docs/HANDOFF-2027-01-01-v27.1.2-release-cut.md.**

- **THE DISCOVER + DEVICES WAVE (2027-01-01, owner orders — branch
  `discover-devices-wave` off master `b66fe33`, build_only `53145955127`
  green, Pixel 5 verified):** (1) DEVICE → **DEVICES** — the tab's new
  Your Devices panel selects ANY device synced to the account (this
  device + the audit-sync / Guardian / Rootz-relay rows, merged in
  `devices.ts`; selecting swaps the Device Details hero); (2) Privacy
  Lockdown moved to APPS (new PRIVACY panel); (3) Root & ROM moved to
  DISCOVER; (4) the old Explore (File Explorer) moved to APPS as **File
  Manager** (`files_title` → File Manager, back row APPS); (5) EXPLORE
  renamed **DISCOVER** + the new compass nav icon (`icons.tsx`
  `discover`); (6) DISCOVER = an infinite scrolling social feed reading
  the new website `/discover.json` (27 items: 4 kernels, 5 guides, 3
  promos, 15 Why Root? solutions; `discover.ts` pages 5 at a time and
  loops; live on master `d6f4b72`, Web CI `53145949835` green +
  deployed, 200 / 10,517 B); (7) DISCOVER's **Web Browser** modal
  (`screens/WebBrowser.tsx` + the native `RMAWebView` WebViewManager.kt/
  WebViewPackage.kt + the URL bar) opens external links in-app; (8) AI
  Harness → **AI & Automation** at the TOP of APPS (`hub_harness_name` /
  `hub_panel_harness` / `harness_title` ×7). Gates: android jest 21
  suites / 382 (new devices.test.ts + discover.test.ts), gate-10 216/0,
  tsc only the pre-existing usb-host.ts(264,47), eslint 0 errors; web
  check 0 / vitest 537 / build 1072. APK 16,386,875 B sha256
  `83fb017e…` installed + verified on the Pixel 5 (nav Scan · Devices ·
  Concierge · Discover · Apps; the feed scrolls + loops; the browser
  modal loads the kernel page; the synced-device selector swaps the
  hero; APPS AI & Automation top / Privacy Lockdown / File Manager; Root
  & ROM opens from Discover). Full record:
  docs/HANDOFF-2027-01-01-discover-devices-wave.md. The Android branch
  awaits review/merge + the next release cut; the web `/discover.json`
  is already live.

- **THE GUARDIAN WAVE + THE F-DROID FEATURE GRAPHIC (2027-01-01, owner
  orders — same branch `discover-devices-wave`):** (1) Terminal + Guardian
  Angel console moved from DEVICES to APPS (the Devices Remote panel keeps
  Sync Clients only); (2) the APPS tab gains the **GUARDIAN** section —
  Guardian Angel console (Account + Device panels only), **App Manager**
  (the Guardian Angel Installed Apps migrated to its own screen),
  **Monitoring Consent**, **Media & Camera Roll** and **Set Up A Device**
  (the last four as their own screens via `screens/guardianShared.tsx` —
  `useGuardianDevices` + `GuardianDevicePicker`); (3) NO "APPS" section on
  the APPS tab — reclassified: PACKAGES (App Manager, Components), NETWORK
  (Firewall & Package Control), PRIVACY (Privacy Lockdown, Tracker Scan),
  STORAGE, FILES, GUARDIAN, REMOTE (Terminal); i18n ×7
  (`hub_panel_packages` / `hub_panel_network` / `hub_panel_guardian` /
  `hub_guardian_apps_desc` / `hub_consent_desc` / `hub_media_desc` /
  `hub_setup_desc`); (4) **the F-Droid feature graphic** —
  `fastlane/metadata/android/en-US/images/featureGraphic.png` (1024×500
  PNG RGB, no EXIF/ICC, 402,041 B, md5 `30583f4a…`; the media repo's
  `tools/assets/gen-fdroid-feature-graphic.py` → `fdroid-feature-graphic-v1.png`,
  media `4aeb921`). Also the two nav-icon changes (owner orders
  2027-01-01): the Concierge glyph is a chat bubble with three dots
  (`concierge`, the 'bell' name retired) and the SCAN glyph is a device
  panel with a pulse line (the magnifying glass retired). Gates: jest
  21/382, gate-10 222/0, tsc only the pre-existing usb-host.ts(264,47),
  eslint 0 errors; build_only `53152371453` green, APK `35cb8f16…`
  installed on the Pixel 5 (console = Account + Device only). Full
  record: docs/HANDOFF-2027-01-01-guardian-wave.md.

- **THE WAVE-5 ANDROID ORDERS (2027-01-01, branch `discover-devices-wave`
  — owner orders after the GUARDIAN wave):** (1) **Agent Harness** restored
  under AI & Automation (`hub_harness_name` / `harness_title` ×7 = "Agent
  Harness"), a visible one-line purpose (`harness_lede` ×7) and the REFRESH
  + START LLAMA-SERVER buttons made the same height (min-h 44px, px-4);
  (2) **Master Key is now NATIVE** — `screens/MasterKeyScreen.tsx` +
  `MasterKeyModule.kt`/`MasterKeyPackage.kt` (system document picker +
  chunked image reads) + `master-key.ts` (the Samsung download-mode
  protocol ported 1:1 from the web tool, USB via UsbHostModule bulk
  transfers, jest-pinned `__tests__/master-key.test.ts`); DEVICES → Toolkit
  → Master Key opens it (no web link); (3) **crypto payment option on
  UPGRADE** via a payment-choice bottom sheet (PayPal/Card or Crypto → coin
  sheet → deposit sheet; `funnel.ts` `parseCryptoCheckout`/
  `startCryptoCheckout` + tests) — **blocked on the api lane**: NOWPayments
  answers 404 "Not found" for every coin (handoff
  `docs/HANDOFF-2027-01-01-api-crypto-nowpayments-404.md`; owner: "we're
  waiting on the API team"); (4) **the PayPal button shows the card-brand
  logos** (`card-icons.ts` — the web's six simple-icons paths verbatim);
  (5) **the PAY WITH CRYPTO coin buttons uniformly sized** (equal-width
  2-column grid); (6) **back button / back swipe returns to the last screen**
  (`nav-history.ts` + a hardwareBackPress listener in App.tsx; exits only
  from the Scan root); (7) **persona order Hazel → Qwen → Sage** (The Elder
  after Sage when signed-in non-automated); (8) **nav glyphs 22→26 / 32→36**
  and **active pills 64→48 / 92→84**; (9) **Concierge tab light 10 ms
  vibration** (VIBRATE permission + `Vibration.vibrate(10)` in the featured
  TabButton); (10) **long-press the Concierge tab opens the Voice Input
  bottom sheet** (`VoiceModule.kt`/`VoicePackage.kt` — system speech
  recognizer via RecognizerIntent; `voice.ts`; `screens/VoiceSheet.tsx`;
  `TabButton` `onLongPress`; `ConciergeScreen` `voiceDraft`; i18n `voice_*`
  ×7); (11) **the Qwen avatar cache-bust** — the icon-only tile is now at a
  NEW filename `https://media.rootmyandroid.com/img/agency/qwen-icon.webp`
  (10,508 B, md5 a11612bf…; media 41fa5b1 + 04dc004, deployed 04059ebe,
  purged + live-verified — the old qwen.webp URL was first deployed as the
  full logo with words and is immutable-cached on devices) and PersonaPicker
  points at it. Gates: tsc only the pre-existing usb-host.ts(264,47), jest
  23/406, gate-10 242/0; build_only `53161183799` green (Pixel 5 verified);
  build_only `53163428576` green — APK 16,497,355 B sha256 `157dce7a…`
  installed on the Pixel 5 (persona row Hazel · Qwen · Sage, the Qwen
  image loading — no monogram fallback). Full record:
  docs/HANDOFF-2027-01-01-wave5-master-key-native-payments.md.

- **WAVE-5b ANDROID ORDERS (2027-01-01, branch `discover-devices-wave`):**
  (12) the keyboard no longer covers the inputs — the root SafeAreaView
  takes the IME height as bottom padding (Keyboard keyboardDidShow/Hide;
  edge-to-edge ignores adjustResize) + `keyboardShouldPersistTaps="handled"`
  on the shared ScrollView (Pixel 5 verified: the Concierge composer moved
  from y 1856–2020 to 946–1110 with the keyboard open); (13) the Terminal's
  account field is gone — a display Row (Account → the stored number) or
  the honest `term_no_account_note`, and `term_connect_desc`/`term_setup_4`
  ×7 no longer ask for the 16-digit number; (14) the crypto rail is LIVE
  (the API team's NOWPayments bridge landed) — the deposit sheet verified
  on the Pixel 5 (address + `0.12306656 LTC (5 USD)` + expiry) with the
  **OPEN WALLET** button: `funnel.ts` `paymentUri` builds the BIP-21
  `bitcoin:<addr>?amount=<btc>` URI (+ litecoin:/bitcoincash:/zcash:/
  monero:), `Linking.openURL`, honest no-wallet note; the sheet shows both
  the crypto amount and the fiat price; (15) the Concierge persona tags:
  FREE SUPPORT / ON-DEVICE / GURU-BILLED (×7), the PersonaPicker tag Text
  `text-[10px] uppercase`. Builds `53167643362` / `53168973486` /
  `53170165441` green; APK `7b99449f…` installed on the Pixel 5. Record:
  docs/HANDOFF-2027-01-01-wave5-master-key-native-payments.md (Wave 5b).

- **THE WHY ROOT? GALLERY OF SOLUTIONS WAVE (2026-12-29, all live):** the
  homepage Why Root? section (just below the main hero) gains the
  horizontal 15-tile solutions strip (native scroll + snap, zero JS, HTML
  labels ×7, each tile linking to its localized /why/<slug>); /why becomes
  the localized "Gallery of Solutions" (the Seven benefits grid extended
  to 15 cards, each with a 16:9 graphic area — owner order 2026-12-29
  "the posters, in the cards they should wider", the wider 16:9 rule —
  that animates on mouseover — the `why-bob` keyframe,
  `motion-safe:group-hover:animate-why-bob`); the 15 /why/<slug> pages
  ship ×7 (the problem/solution highlight directly under the title, the
  3-point panel grid, the art slot + og:image, the cross-link strip of
  the other 14). The 15 solutions (owner order): AI Harness, De-Googled
  OS, Custom ROMs, Remove Bloatware, Block Ads Everywhere, App Firewall,
  Complete Backups, Deep Customization, Maintained Kernels, Tracker
  Scanner, Privacy Lockdown, Disk Cleanup, Parental Controls, Secure
  Device Sync, Root Management (the 15th, completing the 3×5 grid).
  Card art = ONE SAMPLE AT A TIME (owner rule), the 16:9 1280×720 webp
  q84 derivative (source 2720×1530, no crop; a CHANGED image takes a new
  filename because the media host is immutable-cached; the wide-roll
  prompt rule: "wide landscape 16:9 horizontal composition:" — the first
  AI Harness roll came back portrait): sample 1/15 = Remove Bloatware
  (media repo `cc881da`, re-derived 16:9 `5bc5d68` —
  /img/why/remove-bloatware-16x9.webp, 75,314 B, $0.054187) and sample
  2/15 = AI Harness (media `5bc5d68` — /img/why/ai-harness.webp,
  90,490 B, $0.05428, the portrait first roll kept as
  contextual-why-ai-harness-v1-portrait.png), sample 3/15 = De-Googled OS
  (media `d71f98e` — /img/why/de-googled-os.webp, 49,854 B, $0.054295,
  md5 2226f5f3b9e5df9190d7e7f10ba7c87d), all three wired via the `whyArt`
  map in apps/web/src/data/why-icons.ts (sample 3 commit `c1755eb`, Web CI
  `52668141958` green), sample 4/15 = Custom ROMs (media `8897ac8` —
  /img/why/custom-roms.webp, 73,506 B, $0.054279, md5
  ada217c05de89cf85d810504e2912722, commit `5fc80ef`, Web CI `52669713885`
  green), sample 5/15 = Parental Controls (media `6f851be` —
  /img/why/parental-controls.webp, 66,700 B, $0.054289, md5
  f0ce6a286164c76e1c5568339fe5654d), sample 6/15 = Maintained Kernels
  (media `a6e3b1b` — 70,184 B, $0.054282, md5
  b2f5981d7d8029ed9e075e90c36f51f7), sample 7/15 = Block Ads Everywhere
  (media `a6e3b1b` — 59,730 B, $0.054259, md5
  b3035f6b175b967bcdbb985b299c03f4), all wired in commit `59176c5` (Web
  CI `52674621168` green). THE RULED ORDER after the 2026-12-30 reorders:
  ai-harness, de-googled-os, parental-controls (#3), custom-roms,
  remove-bloatware, maintained-kernels (#6), block-ads-everywhere,
  app-firewall, disk-cleanup (#9), complete-backups, deep-customization,
  tracker-scanner, privacy-lockdown, secure-device-sync, root-management.
  Sample 8/15 = App Firewall (media `c9d4fd4` — /img/why/app-firewall.webp,
  67,996 B, $0.054272, md5 5d0dced543ea18422429676f49b12e6d, commit
  `d6f92d3`, Web CI `52690187120` green after one known support.test.ts
  flake rerun), sample 9/15 = Disk Cleanup (media `d81782c` —
  /img/why/disk-cleanup.webp, 98,414 B, $0.054262, md5
  9615eec0c3e0c76555076a96b13ab6e6, commit `924bd3f`, Web CI `52691700230`
  green), sample 10/15 = Complete Backups (media `1c91fc5` —
  /img/why/complete-backups.webp, 49,442 B, $0.054255, md5
  c83dd90e16ff3c2e21e7687c9f37122b, commit `ff219fb`, Web CI `52771876173`
  green after the kernels lane's generations fix `1f2a0a4` + one known
  support.test.ts flake rerun), sample 11/15 = Deep Customization (media
  `edb6f14` — /img/why/deep-customization.webp, 82,536 B, $0.054262, md5
  fbcfaf93d0b1f6069667bd7657c54e89, commit `2345ae1`, Web CI `52776855721`
  green — see the labels/layouts entry below), sample 12/15 = Tracker
  Scanner (media `c3520ec` — /img/why/tracker-scanner.webp, 72,980 B,
  $0.054288, md5 a64a2dac49d3d1cd6eb6f06303a7f81b, live-verified 200 +
  CORS + immutable + md5; its OG poster refreshed with the scene, media
  `353e146` — why-tracker-scanner.png 497,545 B md5
  6dd972196510bb1b898225477fdb4b0a; commit `b0b5371`, Web CI `52829357893`
  green), samples 13-15/15 = Privacy Lockdown, Secure Device Sync, Root
  Management (media `fcc1037` — /img/why/{privacy-lockdown,secure-device-sync,
  root-management}.webp, 92,682 B md5 9d15632ff204917b369237ecd982a07d,
  72,136 B md5 840c72a85a2e3e4865b4930c37283b94, 121,566 B md5
  4ed3c3fe20c46d70f6827b7dd4dbc2eb, $0.054282 + $0.054277 + $0.054267;
  OG posters refreshed with the scenes, media `d1f3aaa` — all 15 /why
  posters now ride generated scenes, zero text-only left; commit `0ba8637`,
  Web CI `52833848837`). ALL 15/15 now have generated art (the placeholder
  glyphs stay as the fallback path in whyIcons). The galleryP count says Fifteen ×7
  (fixed 25b7e77). README: the Products & pricing table lists Rootz
  LITE/PRO before Guardian Angel (ROOTZ-FIRST law). Commits `948bb75` +
  `86def70` (+ `25b7e77` count fix + `4bc9b12` 16:9/sample 2); CI
  `52627155355` + `52634020612` + `52646053842` green + deployed. Full
  record: docs/HANDOFF-2026-12-29-why-root-gallery-and-v26.12.29.md.

- **THE CYBERPUNK CONSISTENCY WAVE (2026-12-30, all live — commit
  `1e97ae0`, Web CI `52653473767` green + deployed):** (1) THE
  WHY-ROOT.WEBP REPLACEMENT (owner order: "WHY DO WE STILL HAVE THIS
  https://media.rootmyandroid.com/img/why-root.webp??? CAN WE PLEASE
  CHANGE THIS IMMEDIATELY!!!"): the new Modern Robot 16:9 hero
  /img/why-root-hero.webp (media `088e030` — 1280×720 webp q84, 88,274 B,
  $0.054237) replaces the old SU firewall-shield illustration on the
  /why hero + the landing "Why root?" section; the old file retired; the
  alt texts ×7 updated (why.heroAlt + home.whyImgAlt). (2) THE CONCIERGE
  RAIL WORDMARK (owner order: "REMOVE 'RMA' AND JUST LEAVE 'CONCIERGE' ON
  THE NAVBAR BUT MAKE THE FONT EXTRA BOLD AND LARGER — MAYBE GIVE IT A
  PULSE"): 'RMA' removed; just Concierge in the Orbitron display face,
  0.95rem desktop / 0.62rem mobile, font-black, with the new
  `concierge-pulse` animation (motion-reduce off). (3) THE CYBERPUNK
  WORDMARK FONT (owner order: "I HATE THE 'ROOT MY ANDROID' FONT USED IN
  THE HEADER AND FOOTER — CHANGE IT TO SOMETHING 'INTERESTING' AND
  CYBERPUNK"): self-hosted Orbitron (variable 400-900 latin,
  /fonts/orbitron-latin-var.woff2 11,800 B, preloaded, `--font-display`
  token) on .site-brand-name (1.8rem at ≥1024px) + .footer-brand-name
  (clamp(1.3rem,2vw,1.75rem)) + the CONCIERGE rail wordmark. (4) THE
  HEADER CYBERPUNK CONSOLE (owner order: "MATCH THE HEADER BUTTONS AND
  OBJECT WITH THE CYBERPUNK THEME. EVERYTHING REALLY NEEDS TO BE 100%
  CONSISTENT"): .site-header re-binds the M3 dark token ladder locally
  (same console as the footer, both themes), the bar gets the 2077 neon
  bottom hairline + scanlines + corner glows, the nav buttons become HUD
  chips (mono uppercase, clipped corners, cyan hairline) with the angular
  yellow Scan CTA, ThemeToggle + LangSwitcher become the shared
  `.theme-toggle`/`.lang-switch`/`.lang-menu` HUD chips, and the megamenu
  panel matches the footer (neon hairline, scanlines, yellow `// ` mono
  headers, cyan-accent rows). Full record:
  docs/HANDOFF-2026-12-29-why-root-gallery-and-v26.12.29.md §1.5-1.8.

- **THE FULL CYBERPUNK MAKEOVER WAVE (2026-12-30, live — commit `23827da`,
  Web CI `52656198566` green after ONE known support.test.ts flake rerun,
  deployed):** owner order "update the button on the pages and the cards
  themselves to so the STYLE IS 100% CONSISTENT ACROSS THE ENTIRE WEB
  PLATFORM". (1) ONE shared console token block (`.site-header`,
  `.site-footer`, `.btn`, `.theme-toggle`/`.lang-switch`/`.lang-menu`,
  `.panel`, `.callout-info`/`.callout-warn`, `.why-tile`,
  `.why-highlight`, `.why-detail-art`, `.plan`, `.plan-card`, `.notice`,
  `.balance`, `.termlog`, `.dl-step`, `.dl-trust li`, `.cyber-box`,
  `.prose pre`, `.audit .stat`/`.coverage`, `.scan-alert`) re-binds the
  COMPLETE M3 dark token ladder locally (both page themes); the neon trio
  lives globally in `:root` (`--cyber-yellow/#fcee0a`,
  `--cyber-cyan/#00f0ff`, `--cyber-magenta/#ff2a6d`). (2) `.btn` = the
  HUD chip (mono uppercase, clipped corner, cyan hairline on the dark
  console), `.btn-primary` = the angular yellow 2077 CTA (header Scan /
  footer CTA twin); the green support drawer keeps its dark well
  (`filter: none`). (3) The card family = the same dark neon console:
  2077 top hairline (yellow→cyan→green), scanlines, corner glows, clipped
  corners, HUD corner brackets (yellow TL / cyan BR), cyan hover; the
  owner's solid-gradient callouts preserved (cyan/amber container → raise
  over the console). (4) The compact inline cards take `.cyber-box`
  (TrustStrip, PlansBox, OEM audit rows, the pay boxes in UpgradeRails +
  Account + the mirrored plan-rails fixture, harness chat log, models/
  AppDetail code blocks, rewards box, scan.ts tiles); plan cards
  (UpgradeRails + Account) become `.plan-card` with the yellow selected
  state; the four ad-hoc FAQ details become `panel faq-item mt-3`.
  Full record: docs/HANDOFF-2026-12-29-why-root-gallery-and-v26.12.29.md
  §1.9.

- **THE /how-to CYBERPUNK MAKEOVER + THE TWO WAYS TO ROOT WAVE (2026-12-30,
  live — commit `8d46a8f`, Web CI `52672214712` green after ONE known
  support.test.ts flake rerun, deployed):** owner order "give /how-to the
  same Cyberpunk MAKEOVER ... OFFER TWO WAYS TO ROOT — USING A DESKTOP OR
  LAPTOP / USING ANOTHER ANDROID DEVICE ... HIGHLIGHTED AS THE TWO MAIN
  CHOICES, DIRECTLY AFTER THE HERO: /how-to/rooting-by-desktop /
  /how-to/rooting-by-device ... COMPLETE MAKEOVER ON THE EXISTING AND THE
  TWO NEW PAGES ... THIS HOW-TO SECTION WILL IMMEDIATELY FOLLOW WHY ROOT?
  ON THE MAIN HOMEPAGE". (1) /how-to rebuilt: cyber console classes
  (.howto-kicker/.howto-num/.howto-art), the TWO WAYS TO ROOT choice cards
  (.howto-choices + .panel.howto-choice, each with its own 16:9 Modern
  Robot art) DIRECTLY AFTER THE HERO, the content sections as panels /
  callouts / FAQ panels, a 5th FAQ covering the two routes (schema
  mirrors the visible FAQ). (2) The two NEW English-only pages (like
  /how-to — not in LOCALIZED_ROUTES): /how-to/rooting-by-desktop (what you
  need, the 4-step procedure: connect & scan → unlock bootloader → patch &
  flash → verify; guides & tools; risk callout; FAQ + schema; cross-link
  to the device route) and /how-to/rooting-by-device (the Root My Android
  app's Device hub → Root Another Device tab — v26.12.29 Phase A,
  READ-ONLY: connect over USB-C, read identity, check bootloader state;
  the host-role tip; what ships next; risk callout; FAQ + schema;
  cross-link to the desktop route). (3) The homepage How-to section
  (which immediately follows Why Root?) gains the TWO WAYS TO ROOT cards,
  copy ×7 via 7 new home keys (howRootWaysKicker, howRootDesktop{Title,
  Text,Cta}, howRootDevice{Title,Text,Cta}). (4) Media: two new 16:9
  Modern Robot scenes — /img/howto-desktop.webp (63,874 B, md5
  a1c527d2e2c25edcf47b60f156e8d0c4) + /img/howto-device.webp (56,842 B,
  md5 31b56862d84eb1ed55b2476975ed009e), media commit `63f812a`; manifest
  count 133, bytes 58,561,347. (5) global.css: the .howto-* class block
  (howto-choices, howto-choice + icon/kicker/title/text/cta/art,
  howto-kicker, howto-num, howto-art + --square). Full record:
  docs/HANDOFF-2026-12-29-why-root-gallery-and-v26.12.29.md §1.10.

- **THE /why LABELS + LAYOUTS REFACTOR + CYBER TITLE FONT + SAMPLE 11/15
  (2026-12-30, live — commit `2345ae1`, Web CI `52776855721` green after
  the kernels lane's generations fix `1f2a0a4` + one known support.test.ts
  flake rerun):** owner order "change 'The problem' to 'The User's
  Problem' and then change 'The solution' to 'Our RMA Solution' ... if
  not, please refactor our WHY pages into a standard /layouts template
  ... then proceed with the next card" + "update the TITLE FONT, e.g.
  'Complete Backups' so that we stick with our Cyberpunk theme (could be
  same as 'Root My Android' title)". (1) problemLabel/solutionLabel ×7
  ('The User's Problem' / 'Our RMA Solution' + localized). (2) NEW
  `src/layouts/Why.astro` — the shared /why-section layout layered on
  Base.astro (the Device/Profile/AppDetail pattern): the hero shell
  (copy + art columns), the problem/solution highlight (kickers read
  from the why dict), named slots (back, title, lede, body, actions,
  art); components/pages/Why.astro + WhySolution.astro now render
  through it. (3) The Orbitron display face (the wordmark font) on the
  section titles: `.why-title` (layout h1, uppercase + cyan/magenta
  glitch shadow), `.why-card h3`, `.why-tile-label`. (4) Sample 11/15 =
  Deep Customization (media `edb6f14` — /img/why/deep-customization.webp,
  82,536 B, $0.054262, md5 fbcfaf93d0b1f6069667bd7657c54e89, wired in
  `whyArt`). Full record: docs/HANDOFF-2026-12-29-why-root-gallery-and-v26.12.29.md
  §1.11.

- **THE /how-to CARD MIS-ALIGNMENT FIX + THE GRID LAW GATE (2026-12-30,
  live — commit `c8cdd45`, Web CI `52804967345` green + deployed):** owner
  report "the how-to cards are the same height now, but they are NOT
  aligned vertically — the left one is higher up than the 2nd. THIS IS A
  VERY CONSISTENT BUG ON OUR PLATFORM". ROOT CAUSE: the global stacked-panel
  standard `.panel + .panel { margin-top: 1.5rem }` applied to the second
  `.howto-choice` card inside the `.howto-choices` grid (the reset list only
  named steps-grid/tier-grid/dl-grid/why-grid). FIX: `.howto-choices .panel
  + .panel` added to the explicit resets + the automatic reset
  `[class*='grid'] > .panel + .panel, [class*='flex'] > .panel + .panel,
  .row > .panel + .panel { @apply mt-0 }` (specificity 0,3,0 beats 0,2,0).
  PREVENTION: the GRID LAW gate in tools/check-web-styling.mjs (requires the
  automatic reset; scans every .astro template — any grid/flex container
  with two or more direct .panel children must be covered: class contains
  grid/flex or an explicit reset exists; verified it flags the /how-to +
  homepage howto-choices grids when the reset is removed). AGENTS.md GRID
  LAW rewritten (see the Web standing rules section); handoff §1.13.

- **THE /generations ORDER REVERSAL (2026-12-30, live — commit `eb0ca20`,
  Web CI `52802593534` green + deployed):** owner order "reverse the order
  from latest to oldest on BOTH the Android versions and the Pixel
  devices" — GENERATIONS now runs Android 17 → Android 10 (the kernels
  lane added the Android 10 foundation row after Android 11 in `2ccbba9`,
  the latest-first order respected) and FLEET_WALKS
  now runs Pixel 7 (panther) → Pixel 6a (bluejay) → Pixel 5 (redfin) →
  Pixel 3 (crosshatch); live-verified on /generations.

- **THE /how-to COPY + CARD-HEIGHT FIXES + OG POSTER REFRESH (2026-12-30,
  live — commit `593af96`, Web CI `52801243312` green + deployed; media
  `0163e43`):** owner orders: "/how-to" page title → "How-to Root
  Android"; hero title → "How-to Root Android — Make It Fully Yours!"
  (accent span on "Make It Fully Yours!"); "Pick your route" → "Pick
  Your Route" (TITLE CASE); the two .howto-choice cards had uneven
  heights (card 2's title wraps to 2 lines and its text to 3) → fixed
  with .howto-choices items-stretch + .howto-choice h-full +
  .howto-choice-title min-height 2.1em (2 lines at leading 1.05) +
  .howto-choice-text min-height 4.8em (3 lines at line-height 1.6), so
  the title baseline, description start and bottom-pinned CTA line up
  across both cards (live-verified in the built CSS). OG posters
  refreshed with the latest hero makeovers: howto.png (new title +
  contextual-howto-hero), kernels.png (contextual-kernels-hero — the
  cutout retired), generations.png (contextual-generations-hero), all
  live-verified md5 == local.

- **THE HERO ART WAVE (2026-12-30, live — commit `61ba6f9`, Web CI
  `52798010609` green + deployed):** owner order "update the HERO image on
  /how-to" + "MAKEOVER THE HERO SECTIONS FOR /kernels, /generations" +
  "this https://media.rootmyandroid.com/img/hero.webp GENERIC HERO needs
  an update too — i'm not sure how many places it's currently linked to".
  (1) The generic hero.webp was linked in EXACTLY 2 places — the /how-to
  hero (pages/how-to.astro) + the homepage How-to section art
  (components/pages/Home.astro); both now use the new Modern Robot 16:9
  /img/howto-hero.webp (media `c8baf3e`, 69,072 B, md5
  689636cc5d4660cccca6f7170e268c0d; the /how-to hero frame is now the
  16:9 .howto-art, 1280×720; home.howRootImgAlt ×7 updated to the new
  scene). (2) /kernels hero makeover — the cyber two-column hero
  (.howto-kicker, .cyber-title Orbitron, .lede, CTA row "Get the kernels
  — free" → #fleet + "The generations map", the new
  /img/kernels-hero.webp in .hero-frame, the "New to the pairing?" line
  kept). (3) /generations hero makeover — same cyber hero with
  /img/generations-hero.webp + CTAs "The kernels we maintain" → /kernels
  and "Scan your device — free" → /scan. (4) global.css: .cyber-title
  aliases .why-title (the Orbitron display face) and .hero-frame aliases
  .howto-art (the clipped 16:9 art frame). Live-verified: /how-to +
  homepage use howto-hero.webp (alt en + de), /kernels carries
  kernels-hero.webp + cyber-title + hero-frame + #fleet, /generations
  carries generations-hero.webp + cyber-title + hero-frame.

- **THE CUSTOM OG POSTER SWEEP (2026-12-30, live — commit `5d120cf`, Web
  CI `52794623430` green + deployed):** owner order "/kernels and ALL
  the NEW /why/... pages have their own CUSTOM OG POSTER. IDEALLY, EVERY
  PAGE/LAYOUT WOULD OFFER IT'S OWN CUSTOM OG POSTER". Media `b5a9be7`
  (new `tools/assets/gen-og-more.py`, 41 designed 1200×630 posters, zero
  AI, the gen-og-banners.py pipeline; manifest count 181, bytes
  68,208,248): /img/og/why.png + why-<slug>.png ×15 (the 11 with a
  generated scene ride it, the 4 without one yet are text-only) +
  howto.png + howto-rooting-by-desktop.png + howto-rooting-by-device.png
  + generations.png + the remaining static pages (about, terms, privacy,
  refunds, parents, roms, apps, guides, models, resident-gurus, agents,
  rootzd, command-guard, guardian-angel, guru, rewards) + the 5
  manufacturer hubs (manufacturer-<slug>.png). Wired: Why.astro (gallery)
  → why.png, WhySolution.astro → why-<slug>.png, /how-to + the two route
  pages → howto*.png (dims 1200×630 default), /generations →
  generations.png (/kernels keeps its approved kernels.png poster —
  verified live), every listed page → its own poster, manufacturers →
  manufacturer-<slug>.png, AppDetail layout → apps.png, model pages →
  models.png. Live-verified: every route's og:image = its own poster
  (incl. the localized /de/why, /de/why/complete-backups, /zh/why/...),
  og:image:width/height 1200/630.

- **The icon safe-zone wave (2026-12-27, done):** every launcher/favicon
  PNG regenerated — the antenna/cape/foot inside the masks (verified:
  the legacy 0.883 of the round radius, the adaptive 0.599 of the 66dp
  safe 0.611, the web/iOS 0.781 of the 0.80 — the owner's "could be a
  bit larger" re-cut; the bbox metric was replaced by the silhouette
  max radius). Follow-up: the admin app's favicon mirrors the web
  icon.svg (their lane). **BOTH icon cuts are ON THE PIXEL 5** (the
  build_only dispatches d51fe1e1 → a751911f; v2 measured on-device:
  +16.5% robot width, 0 ghost bg pixels — owner verdict "FLAWLESS!").

- **THE WEB HEADER/FOOTER + LANDING WAVE (2026-12-27 evening, all
  live):** the megamenu (zero-JS checkbox slide, the root cause = the
  `.site-header .container` selector catching the panel's inner
  container — now `>`; Tailwind v4 animates the `translate` PROPERTY,
  never `transform`); the Explore button (navExplore ×7, inline-flex —
  the .btn class has NO flex of its own); the footer watermark = the
  official favicon /icon.svg at 22rem/0.1 (SUPERSEDED 2026-12-29:
  /icon.svg's embedded PNG carries the baked #0E0F13 tile — the
  watermark now uses /brand-mark.png, the transparent RGBA cutout, and
  the footer was redesigned in the Cyberpunk 2077 style; see
  docs/HANDOFF-2026-12-29-WEB-CYBERPUNK-FOOTER.md); /about LIVE (the Exodus
  AGPL credit moved there); featured socials; the REAL 3-mode theme
  (light|dark|system prefs + labels ×7 on the footer toggle); the
  header LangSwitcher flag-only. THE LANDING PAGE: the H1 "Why Root
  Your Android? The Benefits!" ×7, "Scan Your Device — FREE!",
  "Why Root? — Learn the Benefits!" → /why, DOWNLOADS GALLERY replaces
  Meet Rootz (the data: /downloads 864 pv vs /rootz 24), the NEW hero
  art /img/hero-scan.webp (the guru-hero family, the media account).
  THE KERNELS PAGE: both cards at v26.12.27 per the admin handoff
  (redfin + the NEW crosshatch; all 4 shas live-verified byte-exact;
  the module package + fail-open contract; /downloads gains the row
  free). Full record:
  docs/HANDOFF-2026-12-27-WEB-HEADER-FOOTER-LANDING-WAVE.md.
  **STANDING LAWS born here: GATES RUN BARE, NEVER PIPED
  (VIOLATIONS (s)); the media-deploy env extraction = sed off the
  `export ` prefixes + quotes, and VERIFY the account in the deploy
  output (a tokenless run silently rode the workstation's own OAuth
  onto the WRONG account).**
- **THE ENGAGEMENT BAR WAVE (2026-12-28 evening, all live):** the
  permanent green agent bar on EVERY page + the green drawer with
  wells/pills (the full law in the Support surface section above;
  the build chronicle + the verification-methodology notes + the
  six-round refinement history:
  docs/HANDOFF-2026-12-28-engagement-bar-wave.md). Same session, also
  live: /harness finalized (the PREVIEW banner kill + the
  console-only move — the education landed on /models) and the new
  /models hero through the standard media process (hero-models.webp,
  $0.0359, OCR text-free, md5-verified live). The motion-reduce
  pinned-open drawer bug (latent since the 12-22 wave) was found +
  fixed. VIOLATIONS (w) registers the three owner-caught UI defects +
  the computed-states gate born from them.
- **THE 2026-12-29 EVENING WAVE (all live, CI green on the calm box):**
  (1) the compact Concierge header (~150px → ~62px — the
  wasted-space order) + THE PINNED FOOT (both composers docked outside
  the scroll body; users never scroll to send) + the ALWAYS-ON agent
  chip (never a bare header: picked / Sage for signed-in-unpicked /
  Hazel anonymous — commit 9731d77; the 4 CI reds it rode were the
  BOX STORM, measured 15-min load up to 9.21 with the parallel
  session churning — zero behavioral delta in the failing tests'
  state space + green-in-one on the calm box; the (v) gate held every
  push until 15-min < 2). (2) THE GURUS-NEVER-AI LAW executed
  estate-wide + the TRANSLATION order (9ed614b — 27 files, the house
  forms registered in Product rulings). (3) the icon BUST wave
  reviewed + adopted (7b57155/61eb7f8/8df3a67 — verified: law files
  consistent, generators alpha-patched, live icons md5-matched;
  12-27 fractions superseded). (4) the release-cut prep: the admin
  team = the timing gate; the graphics inventory (bust-current vs
  stale); the capture plan handed to the MEDIA TEAM (dbc2163 in THEIR
  repo — owner order: the media team's handoffs live in THEIR repo);
  the media team DELIVERED AHEAD of the cut (the 10 screenshots +
  fdroiddata MR !64791) and the release lane ACCEPTED after
  independent verification (dims/ICC/EXIF clean, the masking re-proven
  by its own OCR sweep — zero account-number/invite-code hits, content
  spot-checks pass, MR = 10 PNGs only; copies staged for the owner in
  ~/Downloads/rma-store-screenshots-2026-12-29/). Play caps phone
  screenshots at 8 — the cut's manual upload selects 8 of 10.
  (5) the GURU pill reorder (GURU Energy ⚡ then the balance — 093e316)
  + the custom scrollbars + the header/footer gradients (f7303ec) —
  the standing UI laws registered above. Full record:
  docs/HANDOFF-2026-12-29-SESSION-END.md.

- **THE 2026-12-29 LATE CONTINUATION (all live, CI green):** (1) THE
  USERNAME SWEEP (owner order: handles can trigger platform alerts
  when committed/pushed) — rule 15a is standing law: third-party
  people-handles never appear in tracked files OR commit messages;
  the maintainer handle is now "the maintainer" (22 files), the
  reference-app handle "the reference app"/"app.reference" (37 files,
  incl. the device-capture fixtures + the audit demo chip). (2) THE
  NEVER-FAIL HANDOFF (the admin lane's
  docs/HANDOFF-2026-12-28-guru-lane-never-fail.md, in THEIR repo —
  reviewed in full, verdict: sound, consistent with our standing
  laws): OUR halves shipped — §3.1 the ticking timer on both surfaces
  + §5 the /account GURU activity panel (registered in the Support
  surface + economy sections above); the API LANE still owes §1 (the
  failure CTA row with both acquisition CTAs), §2 (account-state
  injection), §3.2 (the 90s cap + provider fallback), §4 (the choice
  catalog + KB prompts) — the owner is following up. (3) THE HOMEPAGE
  WAVE: /rooting → /how-to (one-way 301s for /rooting + the spoken
  aliases /howto + /how; every internal link retargeted — homepage,
  /why, llms.txt, the app-detail related links), the two owner-named
  sections right after the hero — "Why Root?" → /why (the canon
  Superman-cape render) + "How to Root?" → /how-to (the rooted-android
  hero, the target page's own art) — both ×7 locales LOCKSTEP, and
  the promo film moved to sit just before the FAQ (data-rma-video
  rides the mount — the funnel beacons are position-independent).
  (4) THE SET-21311 DELIVERY: reviewed (8/8 md5s byte-identical to
  the approved table, 1080×1920 RGB no-ICC/EXIF, OCR-read captions,
  the 1.330457 visible, the account sweep 0/8, no QR frame, no 06b)
  + delivered to the fastlane tree (268e331, CI-silent by design —
  fastlane/** rides web.yml's paths-ignore, all five workflows
  verified silent, no run started). Full record:
  docs/HANDOFF-2026-12-29-LATE-CONTINUATION.md.

- **THE CYBERPUNK 2077 WEB FOOTER + BRAND WAVE (2026-12-29, all
  live):** (1) THE WATERMARK FIX (853e328): the footer watermark read
  as a black box in light mode — /icon.svg embeds a 128×128 RGB PNG
  with the baked #0E0F13 tile; .site-footer::after now loads
  /brand-mark.png (the 192×192 RGBA transparent cutout the header
  uses); the favicon keeps its tile. (2) THE FOOTER REDESIGN (5bc3265,
  owner orders: mobile-harness.com reference + Cyberpunk 2077 +
  "how large the background graphic is and how large the text is"):
  a self-contained dark neon console in BOTH themes (local M3-dark
  token rebind + yellow #fcee0a / cyan #00f0ff / magenta #ff2a6d), the
  horizontal base gradient + circuit tile + watermark layers kept; the
  .footer-cta band is the mobile-harness .scale-cta look (full-bleed
  media-host hero-scan.webp cover, min-height 35rem, the reference's
  dark top/bottom/left shade + scanlines, headline clamp(3rem,8.5vw,
  6.5rem) uppercase glitch with the accent span split from
  d.home.heroScanCta's ' — ', glass pills, angular yellow Scan CTA +
  cyan ghost Pricing, HUD corner brackets); all existing links,
  socials, theme/lang controls and the API link preserved; zero new
  dictionary keys. (3) THE BRAND CHIPS (3f26096 footer brand block +
  f199232 header brand): clipped-corner dark HUD cards with yellow/cyan
  corner brackets/ticks, glowing brand-mark.png (56px footer / 48px
  header), uppercase glitch wordmark, the footer tagline as a terminal
  readout (cyan rule + yellow '>' prompt); the header keeps the
  icon-only-under-560px + aria-label behavior. Verified: styling gate
  OK, astro check 0 errors, 1,057-page build exit 0 on the webhost; CI
  52625697377 / 52629180522 / 52631981406 green + deployed (the
  documented support.test.ts flake cost 3 reruns); live CSS
  Base.B9CiQAMK.css carries the header/footer brand rules + hero-scan.
  Full record: docs/HANDOFF-2026-12-29-WEB-CYBERPUNK-FOOTER.md.

- **THE MANUFACTURER HUBS (2026-12-27 night, admin handoff executed —
  LIVE + triad-verified):** five SEO hubs at /manufacturers/{samsung,
  xiaomi, google, motorola,budget} from the live device_audits priority
  (owner order: "INDIVIDUAL PAGES FOR EVERY MANUFACTURER — PRIMARILY
  FOR SEO"). The thin-content substance blocks (the OEM unlock policy
  + blockers), the first-party "Most audited on our platform" chips
  (the admin seed data, src/data/oem-hubs.ts = the static refresh
  channel), the manufacturer_hub_view beacon (+4 tests). THE CASING
  LAW: corpus oem values are matched CASE-INSENSITIVELY (the corpus
  carries OnePlus/Oneplus, TECNO/Tecno, Motorola/motorola, 69 distinct
  values) — coverage proven 260/81/45/58/393 = ALL 837, zero misses.
  The budget hub is the FALLBACK (every non-big-4 device lands there —
  the handoff's "strongest internal-link move"; the page says "plus
  every other manufacturer" honestly). 837/837 device pages carry the
  OEM-hub panel. Reply doc:
  docs/HANDOFF-REPLY-2026-12-27-manufacturer-hubs.md. Follow-ups: the
  og-cards (the media pipeline render), the admin chip-refresh cadence.

- **THE /terminal FRONT (owner: "MUST GET INTO THIS ASAP" — direction
  PENDING):** #3 traffic (342 pv) + #1 engagement (324 s dwell); the
  known gaps = the manual device_id (no list endpoint — an API-lane
  ask) + the Rootz-plan 402. Lanes offered: the device list, the
  first-time path, or the owner's own call.

- **The media lane's 2026-12-27:** the hero art (`/img/hero-scan.webp`)
  + the EOL section art (`/img/eol-hero.webp`, the owner-picked eol-3 —
  the new homepage section's asset) are live on the media host; the
  three promo re-records + the EOL fourth film ride
  `docs/HANDOFF-2026-12-26-MEDIA-FILM-RERECORD-IDEAS.md` (the owner
  reviews every cut; the final runtime per film comes to this lane at
  publish).
- **The support.test.ts flake — FIXED 2026-12-31 (5f0e975):** the
  guided-install create under the full parallel suite + coverage was
  root-caused: poll chains armed by an earlier test survived on the
  shared environment timer (happyDOM.close() cancels nothing) and fired
  into the NEXT test, writing their saved session into that test's
  localStorage (a pre-seeded session → the guided-install test posted a
  message instead of a create → the create-never-observed 20s waitFor
  timeouts). The fix: mount() binds the timer globals (setTimeout/
  clearTimeout/setInterval/clearInterval) + sessionStorage to the fresh
  Window, so every armed timer dies at the test boundary. VM full suite
  476/476 green (was 474/476); Web CI 52995620810 green + deployed. No
  more rerun-the-flake interim — the 20s waits + retry stay as defense.

- **THE LAWS THIS SESSION (all standing, all registered):** (1) CI
  DISCIPLINE — UI iterations run on NO CI (review branch, silent; the
  android.yml `build_only` dispatch assembles APKs with the cert gate
  but no tests, ~5 min); master pushes are release events; ONE CI
  before the release cut owns the full suite + all flake reruns. (2)
  THE RELEASE-CUT SIGN-OFF — no tag/release/F-Droid delivery without
  the owner's explicit GO; the package = changelogs ×7 with line
  measurements + the content + assets. (3) TITLE-CASE for all titles
  (en fully swept; es/de/ru keep native conventions). (4) NO
  DOCUMENTATION EMBEDDED IN UI — long explainers live in HelpSheets
  behind a compact Learn-more chip (17 sites converted; the InfoRow +
  HelpSheet components in shared.tsx). (5) THE WINGS BAN (see brand
  rules). (6) The GURU display: the chip never shows a dead dash
  (billingChipState: balance | setup | pending; foreground refetch
  heals); My GURU + USD Value labels.
- **THE APP UI STATE (ui-review, on redfin, owner-approved through
  the whole review):** Account screen — intro only when no account;
  Switch Account button → bottom sheet (the raw input hidden);
  CreateTopUpBlock POSITIONAL (first with no account, LAST after
  About when signed in); GURU Energy title + My GURU row + the spent
  line broken before the paren (small faded caption); the Compare/
  pairing notes line-broken. SPACING FINAL: 16dp vertical M3 rhythm
  (Panel mb-4) + 12dp horizontal GUTTER — the owner's complaints
  were ALWAYS the gutter; the vertical was compliant from the start.
  BACKGROUND: flat deep base + the cypherpunk ghost-hex-dump pattern
  tile (~10% ink, REPEAT) — NO body gradient; the ONE gradient = the
  modal header bands, HORIZONTAL fade (Account + QR consistent). NAV:
  the floating dock (rounded-m3xl, margined, elevated, the pattern
  flows beneath) + the square press ripple DEAD (Pressable, no
  android_ripple; the feedback = the rounded ghost pill @40%). BRAND:
  the winged robot PURGED everywhere (web favicon/header/footer
  deployed cape; the app BrandIcon DELETED — the cape brand-mark.png
  floats on the header, black tile flood-filled away); About expanded
  (updates + Open Source + Website + Discord + X).
- **THE LOCALE WAVE (platform-consistency law satisfied):** the app
  speaks SEVEN (en/es/ar/de/ko/ru/zh — 4 new dictionaries ×585 keys,
  typeof-en compiler-gated, 16 new jest gates, registered in i18n);
  the store carries SEVEN (4 new listings, all caps measured: titles
  15/50, shorts ≤80, fulls ≤4000; + the 20261227 changelogs ×7 in the
  ruled bullet format, all lines ≤61/CJK ≤30, totals ≤500).
- **THE v26.12.27 SIGN-OFF PACKAGE (ready, awaiting the owner's GO):**
  carries the locale wave + the GURU chip + the UI wave + the changelog
  texts (shown, measured). Cut mechanics: the ui-review branch merges
  to master → versionCode 20261227 → tag → CI (the ONE full run) →
  both APKs → the bot appends (never an MR).
- **OPEN RULING (the owner owes):** the LOCAL CURRENCY display — GURU
  is USD-pegged; a user-settable currency needs an FX source (the api
  lane serves rates, or a bundled offline table) + which currencies
  first. ASKED, unanswered.
- **STREAMING REPLIES — THE WEB HALF SHIPPED (2026-12-30, commit `bb46ab5`,
  Web CI `52840510550` green first-try on the calm box + deployed;
  live-verified: the deployed support.DlPpMVW2.js bundle carries the new
  lastElementChild re-pin + the partial reads):** pending_guru.partial
  renders as the live answer — 1s pending poll (POLL_PENDING_MS),
  in-place body growth (the SAME node, pinned-only auto-scroll, the §3.1
  timer line kept), the `|| 0` scheduled-poll flicker fix (an undefined
  after = the FULL re-render trigger — every scheduled poll tore the
  pending row down while a thread had no rendered messages), the pending
  row re-pinned LAST on new messages. The STREAMING test's mock is
  STAGE-GATED, never call-count-gated (under full-suite contention the
  1s poll chain coalesces whole lifecycle phases inside one waitFor DOM
  sample — the test's own full-file red, diagnosed from the log pre-ship
  — the code was correct; the payload now freezes at each stage until
  the test observed it, restoring the strict toBe phase asserts). The
  ANDROID Concierge half (pending-row partial rendering + the 1s pending
  cadence) is NOT started — review-branch + build_only flow, owner
  device review; handoff §3 holds the touchpoints. The 3 api asks stay
  filed in docs/HANDOFF-REPLY-2026-12-30-api-streaming-replies.md.
- **THE MOBILE CYBERPUNK + SCAN-REPORT FUNNEL WAVE (2026-12-30/31,
  SHIPPED in v26.12.31 — branch `mobile-cyberpunk-funnel` merged to
  master `c658ca5`, release cut `73b30e9`, see the v26.12.31 record
  above):** (1) the Cyberpunk 2077 console make-over — COMPLETE
  rollout: the new token system (page tokens OS light/dark + the web
  console ladder fixed dark neon in both themes + neon trio), Orbitron
  bundled, every screen migrated (shared primitives, shell, Scan, Device
  hub + sub-screens, Files, Concierge, Account modal, GURU History, QR
  footer) + the light-mode page-text sweep (pixel-sampled on the Pixel
  3: page #f6fbf3, console panel #080d11); (2) the scan-report funnel —
  auto-create account after the scan, the UPGRADE TO ROOTZ block, the
  PLANS screen (all 4 plans, direct card/PayPal buttons), the PayPal
  order-create verified live on the Pixel 5 (approve URL opened; not
  approved), pending-order return detection on cold start / foreground /
  account-modal open → UPGRADE WAITING / UPGRADE CONFIRMED bottom sheet;
  (3) the install-source gate (F-Droid + direct APK get the funnel; Play
  keeps the plain-text path; UpdateModule reads the installer on API
  24-29 too); (4) the consent-gated funnel analytics (scan_complete,
  report_plan_view, report_checkout_click, plan_view per plan,
  payment_confirmed/payment_pending, choice_click,
  concierge_upgrade_offer_click — coarse details only, privacy policy §3
  respected); (5) the copy: Plans→Upgrades sweep REVERTED 2026-12-31 by
  owner order — the plans are still called PLANS, "subscription" stays
  banned; "Order Waiting" → "Upgrade Waiting" kept; (6) Concierge native
  intents to the Plans screen + the upgrade chip + Hazel's priority
  ruling; (7) the Device Readiness Certificate (`rootReadiness()` —
  READY TO ROOT! only for an UNROOTED unlocked device, ALREADY ROOTED!
  for a rooted device; the locked-bootloader one-step / one-switch
  variants; unverified for unknown) + the Manual Root (guide) /
  Assisted Root (Our Gurus → Plans) cards; (8) the /why links in About
  and the scan report. Gates: jest 255/255, tsc clean except the
  pre-existing usb-host.ts:264 flag, eslint 0 errors (the pre-existing
  RootDeviceScreen hook lint error remains), gate-10 155/0 dead. Full
  record + receipts: docs/HANDOFF-2026-12-30-mobile-cyberpunk-funnel.md.
  OPEN: the crypto rail on the Plans screen; the v26.12.31 F-Droid bot
  append watch (the tag is the trigger); the admin handoff docs stay in
  the admin repo (not copied into this repo's docs/).
- **THE BADGE & STARS REWARDS WAVE (2026-12-31, Web + app — branch
  `badges-rewards` @ `ef6f9f0`, released in v27.1.1):** the admin
  lane's badge program's client half, built against
  the api lane's deployed engine (POST /v1/badges → { catalog: [{ id,
  name, max_stars, rungs }], progress: [{ badge_id, stars, unlocked,
  unlock_ts }] }; POST /v1/badges/follow/verify { account_number, handle }
  → 503 follow_verification_disabled / follow_verification_not_ready
  until the X cost probe clears). WEB: /rewards gains the badge grid
  (11 badges after the owner review 2027-01-01: 14 → 11 — scholar,
  hands_free, path_finder removed; scanner ladder 1/3/2nd device/10/15;
  rooted "Rooted for 3 days") — lib/badges.ts + api.js
  getBadges/verifyFollowBadge + Rewards.astro
  #badges-panel + scripts/rewards.ts + global.css .badge-* +
  --animate-badge-unlock; 16 new i18n keys ×7). ANDROID: the new
  RewardsScreen (screens/RewardsScreen.tsx + badges.ts) with the same
  grid + the referral tracking (the same screen as web /rewards) +
  App.tsx wiring (rewardsOpen, the Account-modal row, the modal). THE
  OWNER FOLLOW-UPS: the mobile Rewards screen made the SAME SCREEN as
  web /rewards (invite summary + per-friend history + how-it-works);
  then the UI review (f696ea7 + 09e72a9): orderBadges pins The Rooted to
  the 2nd spot (index 1) and The Follow to the 2nd row (index 2 — under
  The Scanner and The Rooted) on BOTH surfaces; ALL list items use a
  HANGING indent — the mark/bullet sits at the left margin and a WRAPPED
  2nd line aligns under the text (never the whole list shifted; owner
  correction 09e72a9): android rows = fixed w-4 mark column + flex-1
  text (ladder, referral history, How It Works); web .badge-step =
  padding-left 1.1em + text-indent -1.1em, How It Works + referral lists
  = list-none pl-0 + li relative pl-[1.1em] before:absolute before:left-0
  before:content-['•'] (How It Works) / ['✓'] (referral rows); then the media
  team's HYBRID badge art (media handoff
  docs/HANDOFF-2026-12-31-BADGE-ART-HYBRID-REMOTE.md, media repo
  8edf2c4): the PNGs load REMOTELY from
  https://media.rootmyandroid.com/img/badges/<id>.png (badgeArtUrl +
  BADGE_MEDIA_BASE / BADGE_FALLBACK_SRC; the placeholder glyph/tint map
  retired) in one fixed 96×96 slot (boxed frame + tint classes gone;
  android: 96×96 art centered on top, name + pips + ladder below), any
  load error swaps ONCE to the locally bundled badge-missing.png (web
  /img/badge-missing.png, android assets/badge-missing.png, md5
  31d1caa0…; no retry loop), mobile locked art = the RN 0.88 filter
  style grayscale(1) opacity(0.45) (web keeps the CSS filter). At the
  f696ea7 capture only rooted + scanner existed remotely; the other 12
  returned the media host's SPA fallback (content-length 2626) → the img
  decode fails → the missing graphic shows until each badge's art lands
  (zero code change when it does — **2027-01-01: all 11 live, art
  COMPLETE, remaining 0**; catalog 14 → 11 — scholar, hands_free,
  path_finder removed; media repo 7325b47, deploy 8665f6e0, manifest 216
  / 79,379,072; integration handoff
  docs/HANDOFF-2027-01-01-BADGE-INTEGRATION.md, commit a6937b7). Gates: web astro check 0 errors, 40 files / 496
  tests, build Complete (apecsdev VM); android jest 12 suites / 272
  tests on the branch worktree, gate-10 161/0, tsc clean except
  usb-host.ts:264, eslint 0 errors; build_only 52976022208 + 52978654882
  + 53011095320 (f696ea7) + 53015013838 (09e72a9) green; installed +
  verified LIVE on the Pixel 5 (09e72a9, sha256 be8273dd…): order
  Scanner → Rooted → Follow, 96 dp art slot, remote loads with the
  one-attempt missing fallback (logcat), greyscale filter pixel-sampled,
  hanging-indent bounds verified (How It Works bullet at x=74, text +
  wrapped line at x=112). Then the owner order (b489661): the grid cards
  carry ONLY the stars (centered ABOVE the art) + the art — ALL details
  removed from the cards (name, unlocked note, ladder, Follow form);
  tapping a badge opens a BOTTOM SHEET with the full UI/UX per badge:
  Android `BadgeSheet` (M3 bottom sheet, same chrome as ConfirmSheet /
  HelpSheet — title, stars + label, unlocked note, ladder, and an
  `extra` slot for badge-specific UI = the Follow verification form
  today) + web a11y-dialog `#badge-sheet` (same content, re-renders on
  refetch/verify; CSS `#badge-sheet[aria-hidden='true'] { display:none }`
  in the unlayered block — the same cascade law as #rma-modal); new i18n
  key `badges_sheet_close` / `badgeSheetClose` ('Close' ×7). Then the
  owner order (ef6f9f0): the sheet shows the FULL-COLOR badge art
  top-right (never the locked grey filter) — Android BadgeSheet adds
  the 96px remote Image (badgeArtUrl + bundled badge-missing fallback)
  in a flex-row header with the name/stars left; web badgeSheetHtml
  wraps the title/stars/unlocked note in a flex row with the .badge-art
  img at the right; tests assert the sheet art URL + layout; VM gate
  check 0 / build 1071 / 40 files 496 tests; build_only 53027548165
  green; Pixel 5 sha256 61e5927c…: The Rooted sheet art at
  [768,1556][1032,1820] matches rooted.png full-color (MAD 4.91 vs
  locked simulation 32.12), The Follow sheet matches follow v2 (MAD
  5.17 vs v1 48.6). The Follow
  badge art is LIVE (media repo eff4439, deploy d0f5833a —
  https://media.rootmyandroid.com/img/badges/follow.png; v2 border-fix
  re-bake 2026-12-31: 367,746 B, md5 999a53bff134464ca556562af3ce7565,
  media repo f25fde8, deploy 3d20b40f — the v1 scene baked a light
  silver single frame vs the first two's dark double-frame medallion;
  First Steps also LIVE: first_steps.png (the catalog id — the media
  lane first published first-steps.png with a hyphen, which hit the
  media host's 2626-byte SPA fallback; renamed + manifest + redeployed
  b5703fa0 + by-URL purge, media repo 56ecd48, manifest md5
  a2614d41ec28e11f393e164df5757cca; naming law: exact catalog id,
  underscores preserved), 352,472 B, md5
  16567a159415500efa4576b557ea7b5f; zero client change — same URL
  pattern); **2027-01-01 later: the remaining 7 (guru_student,
  backup_believer, bridge, evangelist, collector, patron, under_hood)
  generated + published — 11/11 live, remaining 0** (media repo 7325b47,
  deploy 8665f6e0, manifest 216 / 79,379,072; integration handoff
  docs/HANDOFF-2027-01-01-BADGE-INTEGRATION.md, commit a6937b7;
  scholar, hands_free, path_finder removed). Pixel 5
  cache-clear verify (the Settings Clear-cache route — `pm clear
  --cache-only` hangs on this device): Follow v2 + first_steps load and
  match by locked-filter pixel comparison (MAD: scanner 1.58, rooted
  1.44, follow v2 1.52 vs v1 22.01, first_steps 1.27 vs missing 16.09);
  decode errors only the 10 ids remaining at that capture. (The owner review 2027-01-01
  cut the catalog 14 → 11 — scholar, hands_free, path_finder removed;
  at that capture 4 art live (scanner, rooted, follow v2, first_steps) +
  7 missing; **2027-01-01 later: all 7 generated + published — 11/11
  live, remaining 0**.) Gates: web check 0 / build 1071 / 40 files 496 tests (VM);
  android jest 12 suites / 272, gate-10 164/0; build_only 53018025305
  (b489661) green; Pixel 5 verified (sha256 b6735210…): cards = stars
  above art only, follow.png loads real art (no decode error), tapping
  The Rooted / The Follow opens the sheets with the ladder + the Follow
  gate. Open: the Follow X wiring stays feature-flagged off (the cost
  probe); the branch awaits the owner review → merge → release cut.
  Full record: docs/HANDOFF-2026-12-31-webapp-badges-rewards.md (branch
  copy carries §4 — the UI review + HYBRID art, §5 — the slim cards +
  the badge bottom sheet).
- **THE GUIDE TITLE + WHY-CARDS + CTA WAVE (2026-12-31, master —
  commits 268cacd + e8d56d6 + c91a454, each VM-gated + Web CI green):
  (1) TITLE-CASE sweep of the guide titles + every guide H2/H3 heading
  (owner order — title case, marketable, no periods): what-is-rooting →
  "Root Your Android — What You Gain, What You Risk",
  check-bootloader-status → "Check Your Bootloader Status",
  root-any-android-universal → "How To Root Any Android Phone — The
  Universal Procedure", root-motorola-edge-60-fusion → "How To Root The
  Motorola Edge 60 Fusion", what-is-logcat → "What Is Logcat? Reading
  Android's System Log"; cross-link labels + the guides-index fixture
  updated; anchors stable. (2) The 15 /why cards scattered through the
  what-is-rooting guide (new src/components/WhyCards.astro; the guide's
  compiled markdown HTML split at its h2 ids — "Benefits of Rooting"
  (6 cards) after What You Gain, "More Benefits of Rooting" (9) after
  What Changed in Modern Android; the same why-grid/why-card markup +
  whyArt + the scan CTA with the phone app swap). (3) Every guide gains
  the end-of-body "Ready? Run The Free Scan" panel after the article;
  every guide scan/app CTA carries data-rma-event guide_scan_cta /
  guide_app_cta + data-rma-event-detail = the guide id (the
  analytics.ts declarative binding); the above-the-fold CTA row on every
  guide (desktop: Scan Your Device — FREE! + Download the app; phone:
  Download the app primary + the scan note). (4) GUIDE_OG_POSTERS in
  guide/[...id].astro: what-is-rooting, check-bootloader-status,
  root-any-android-universal (e8d56d6) → media
  /img/og/guide-<id>.png; the last two (what-is-logcat,
  root-motorola-edge-60-fusion) remain queued (media live, handoff
  docs/HANDOFF-2026-12-31-GUIDE-REMAINING-TWO-ART.md). Gates per commit:
  check 0 errors, build 1071 pages, tests 476/476; Web CI 53003887787
  (268cacd), 53004632035 (e8d56d6), 53008198129 (c91a454) green +
  deployed; live-verified order: What You Gain → Benefits of Rooting →
  What You Risk → What Changed in Modern Android → More Benefits of
  Rooting → Next Step → Ready? Run The Free Scan → Recommended guides →
  Root with Rootz behind you; 15 panel why-card + 4 scan + 5 app
  beacons on what-is-rooting. The support.test.ts flake fix (5f0e975)
  unblocked the deploys (CI 52995620810 green first-try). Full record:
  docs/HANDOFF-2026-12-31-guide-waves.md.
- **THE /kernels CARD-GRID + PER-KERNEL PAGES WAVE (2026-12-31, one
  branch `kernels-ui-rework`, VM-gated + one CI):** the admin handoffs
  HANDOFF-2026-12-31-web-kernels-ui.md + HANDOFF-2026-12-31-web-bluejay-card.md
  executed end-to-end: kernels.ts gains `banner` + `highlights` + the
  optional `bootImage` (the GKI-class rows ship boot-<codename>-<version>.img
  — the lifted fastboot trial command now prints the real asset, fixing the
  live boot-rootmyandroid-panther-v26.12.31.img mismatch); the bluejay row
  (Pixel 6a, v26.12.31, the second EXPERIMENTAL kernel) landed in the same
  wave; /kernels now renders the two headed card groups (Managed /
  Experimental) linking to the new /kernel/<codename> detail pages
  (src/pages/kernel/[codename].astro — the lifted per-kernel markup
  verbatim, ogImage = the banner); Device.astro's kernel CTA points at the
  detail page; the four kernel posters deployed on media (commit d5b332c,
  deployment 020682e3, manifest 194 / 73,037,977 B, purged + live-verified);
  VM gate: check 0 errors, build 1071 pages Complete, tests 476/476. Full
  record: docs/HANDOFF-2026-12-31-web-kernels-ui.md. The next experimental
  kernel = one kernels.ts row + its deployed banner, zero layout edits.
- **THE /harness UX + CHAT WAVE (2026-12-31, all live):** the owner
  review of the AI-harness setup ("too complicated") → P1–P6 + B + C +
  chat UX, all deployed: (1) /harness is one state machine (no account →
  /account, no device → setup steps, no snapshot → retry, synced →
  refresh, 402 → /pricing — `#setup-action`, `SetupState`/`setSetupAction`
  in scripts/harness.ts); (2) the phone setup block lives ON the page
  (the four pairing steps + the llama-server start command — /rootzd is
  informational only, owner ruling); (3) operator vocabulary behind
  Operator Details (routes/schema/quant/params/context/resident/endpoint,
  runtime/backend/collected/last sync/daemon); (4) the default registry is
  the empty NOT SYNCED state — the sample loads only from Load sample
  snapshot; (5) relay errors: one plain line + raw stderr behind Details
  (4408 → `approval_timeout` → "No one approved this browser on the phone
  within 60 s…"; 4401 → `challenge_failed`; 4402/4401 mappings in
  harness-relay.ts + relayErrorMessage); (6) status truth: Rootz AI badge
  LIVE + aiP1/FAQ + home Rootz PRO list/FAQ now say the harness is
  included (×7 locales, i18n/*/rootz.ts + home.ts); (7) chat feedback: a
  `.support-thinking` bubble + per-second elapsed ticker on the status +
  live `Phone: <stderr line>` progress (the daemon's llama-server
  cold-load notice); (8) persistent chat: per-device localStorage
  `rma.harness.chat.<device_id>` (last 40 messages, saved on every
  user/assistant message, restored on load + device switch; Clear Chat
  removes it; the copy says "saved in this browser only"); (9) Copy Chat
  button (role-prefixed transcript + .toast) + Clear Chat (title case);
  (10) TITLE-CASE owner order: "Rootz Daemon" notices + /harness headings
  (Sync With a Device, First Time? Set Up the Phone (Once), Agent
  Registry, Relay Check, Operator Details, The 8 GB Reality: 4-Bit, One
  Big Model at a Time, Resident Budget, If the Relay Says “Wireless ADB
  Not Ready”); (11) rootzd v26.12.31 → v27.1.4 rolled to the Pixel 5
  (uid-2000 notices, daemon version in heartbeat, idle notice `Rootz
  Daemon is idle...`); (12) the relay DO eviction fix (web keepalive 5 s +
  handoff docs/HANDOFF-2026-12-31-relay-keyclients-hibernation.md); (13)
  the Pixel 5 chat verified end-to-end (rootzd on-demand llama-server,
  reply received — the conversation review flagged FABRICATED evidence:
  the model invents app names/measurements because no device evidence is
  sent; fixed in the same wave, below).
  (14) THE DEVICE-EVIDENCE BLOCK + MARKDOWN RENDER (commit 07b9bfd,
  Web CI 53047869219 green + deployed): `evidenceText(snapshot)` builds
  the block from the last SYNCED snapshot ONLY (never the labeled sample
  — currentSnapshot = source === 'device' ? snapshot : null): device
  name/model/Android, total + free RAM, thermal, battery, runtime name +
  version + backend + threads, agents (name/model/quant/status/resident),
  snapshot collected, + the guardrail line "Device snapshot from this
  phone. Use ONLY this evidence; never invent app names, measurements, or
  evidence — if it is not here, say unknown."; it is prepended as a user
  message to the SENT messages array (chatHistory.slice(-8) stays the
  history; the evidence is never displayed or saved). `appendMarkdown`
  renders assistant bubbles: **bold** -> <strong>, '- ' bullets -> '• ',
  '#' headings -> bold line — DOM nodes, no innerHTML; the raw markdown
  stays in chatHistory so Copy Chat copies the original text. VM gate:
  check 0 errors, 39 files / 488 tests, build 1071 pages; live-verified
  the deployed harness bundle carries the guardrail + fields.
  Commits: 2bb6c8e (P1–P6), c6e0625 (uid 2000), 88afa68 (B+C + daemon
  version), 36e5cf8 (basic notice), ef783f5 (keepalive + title case +
  handoff), eb9a03c (chat feedback + is waiting...), 51b9e92 (persistent
  chat), ce69ef8 (Copy Chat), dd7c966 (is idle...), a450f57 (AGENTS +
  handoff + rootzd README docs push — silent), 07b9bfd (evidence +
  markdown). Receipts: VM gates check 0 errors, 39 files / 487→488 tests,
  1071 pages; rootzd cargo 122 passed; rootzd builds 53036599592 /
  53038942377 / 53040823574 / 53045895007; Web CI 53026356567 /
  53034840334 / 53036582829 / 53038925264 / 53040801540 / 53042740075 /
  53045872647 / 53047869219. Full record:
  docs/HANDOFF-2026-12-31-harness-ux-session.md.
- **THE MOBILE AI HARNESS + HOMEPAGE OG VERBIAGE WAVE (2026-12-31):**
  (1) the Rootz app now starts llama-server on demand over its
  wireless-ADB lane (`RelayDaemon.ensureLlamaRunning`, rootzd parity) +
  `StartLlamaReceiver` (explicit broadcast from the sibling app) — the
  unrooted path; (2) the Root My Android app gets the AI Harness screen
  (Device hub tile → HarnessScreen: status panel, rooted start via su,
  Rootz-app broadcast fallback, local chat with the on-device Rootz Agent
  — POST 127.0.0.1:8399/completion, evidence block + guardrail, markdown
  render, thinking ticker, Clear Chat; loopback-only cleartext config;
  i18n ×7); (3) the homepage OG verbiage wave: "Unlock the FULL Power of
  Your Android Phone" + 124-char description + alt + six locales
  (commit 0501acd, live). Branch `harness-mobile` (released in v27.1.1 —
  android build_only 53051580161 + 53054580130 green, Rootz build
  53051587320 green). Full record:
  docs/HANDOFF-2026-12-31-mobile-harness-og.md.
- **THE MOBILE UI/UX WAVE (owner orders 2026-12-31, branch
  `harness-mobile` @ `3ebe70d`, released in v27.1.1):**
  (1) **5 tabs** — SCAN · DEVICE · CONCIERGE · EXPLORE · APPS (APPS +
  CONCIERGE swapped by owner order); **the dock is ICON-ONLY** (owner:
  "please remove all text from the NAVBAR, it look TERRIBLE NOW";
  accessibilityLabel carries each tab name); **CONCIERGE is the featured
  button** (owner: "make CONCIERGE LARGER, SO IT BECOMES THE FEATURED
  BUTTON OF THE NAV UI" + "it should ALSO BE VERTICAL HIGHER UP THAN THE
  OTHER BUTTONS" + "ADD MORE HORIZONTAL PADDING AROUND CONCIERGE SO THAT
  THE HIGHLIGHTS DONT OVERLAP FROM THE OTHER BUTTONS"): pill 92×44
  (vs 64×32), icon 32 (vs 22), permanent cyan ring, cell flex 1.8
  (~112dp wide — the 98dp ring clears the neighbours), raised via the
  bottom-aligned row (`items-end`) + `featuredCell` marginBottom 8
  (measured on the Pixel 5: ring top 2072 vs active pill 2135 = ~23dp
  higher; ring 405–674 vs neighbour cell edges 386/694);
  (2) **APPS tab** (`screens/AppsHubScreen.tsx`) — App Manager,
  Components, Firewall & Package Control, Tracker Scan, Disk Cleanup,
  CorpseFinder, AI Harness ("move everything that is NOT DEVICE, over to
  this tab"); **DEVICE tab** (`DeviceHubScreen.tsx`) — the **Device
  Details hero** (model, Android, RAM, storage, battery·thermal, root,
  apps, VPN firewall) + the **Toolkit** panel (Privacy Lockdown, Root &
  ROM, Integrity Auditor → Scan tab, Root Another Device) + the Relay
  Lanes panel (root only);
  (3) **FILES → EXPLORE** (tab label + files_title ×7 locales — the full
  rebrand comes later);
  (4) **Concierge Local AI Harness** (`screens/LocalHarnessChat.tsx` +
  the card in the composer stack): full local chat with the on-device
  model — default model **Qwen** (`concierge_local_model`), status
  line "Qwen · RUNNING/STOPPED", POST `127.0.0.1:8399/completion` with
  the evidence block + ChatML prompt, markdown replies, thinking ticker,
  Start llama-server, Clear Chat, thread persisted in prefs
  (`concierge_local_chat`, cap 40, `parseLocalChat`/`serializeLocalChat`
  in harness.ts + tests); the AI Harness screen loses the chat (item 5);
  (5) **Scan Another Device** on the SCAN screen (`ScanDeviceScreen.tsx`):
  USB-host scan of a second phone over ADB (getprop + `command -v su` +
  the root package → `analyzeScan`; the same Device Readiness
  Certificate; read-only; the RootDeviceScreen connect/role flow);
  (6) **SCAN icon → magnifying glass across ALL platforms** (owner order:
  "change the SCAN navbar icon to a magnifying glass, it is currently
  too close to the QR code scanner icon" + "make sure that change is
  ACROSS ALL OF OUR PLATFORMS"): Android `icons.tsx` `scan` glyph +
  web `apps/web/src/layouts/Base.astro` `footerIcons.scan` (4 usages:
  header CTA, megamenu, footer CTA, footer link) — web commit `8b58777`,
  Web CI `53060058010` green + deployed (live: 4× the magnifying glass,
  0× the old bracket glyph; the iOS/Guardian/Rootz apps have no scan
  icon);
  (7) **Root HQ** — the Android launcher display name
  (`app_name_short` in strings.xml; owner: "OFFICIALLY CHANGE THE DISPLAY
  NAME FROM 'Root MyA' to 'Root HQ' — SHOULD ONLY APPLY TO OUR MOBILE
  APP"): `app_name` stays "Root My Android"; the web brand unchanged;
  verified in the Pixel 5 app drawer ("Root HQ");
  (8) **Master Key handoff reviewed + the nav/footer link SHIPPED**
  (owner GO: "YES!"): admin lane `40e4ead` (Web CI `53056551144`) —
  /master-key live (200, title "Master Key — the Universal Device
  Unlocker — Root My Android"); the web lane's link commit `f2a9389`
  (Web CI `53077091967` green + deployed): `footerIcons.masterKey` key
  glyph + the footer Resources row + the megamenu Resources row at
  `lp(locale, '/master-key')` (English-only page — lp falls back to the
  bare route) + `footerMasterKey` i18n key ×7 ('Master Key', the product
  name untranslated); live-verified: 2× `href="/master-key"` per page on
  `/`, `/de/`, `/ar/`;
  (9) **"Device Scan" → "Scan"** (owner order: "please change 'Device
  Scan' to just 'Scan'"): `scan_title` ×7 (en Scan / es Escaneo / ar
  فحص / de Scan / ko 스캔 / ru Скан / zh 扫描) — commit `6317691`;
  (10) **Qwen is a PERSONA** (owner order: "under Concierge, 'Local AI
  Harness' should be a Persona like the others — in our case, we are
  using 'Qwen' — and it should be easy to switch between Personas"):
  `screens/PersonaPicker.tsx` (new) — the persona row Sage / The Elder /
  Hazel (signed-in cloud lane, AUTOMATED collapses The Elder) + Qwen
  (everyone — on-device, free, no account; monogram Q avatar;
  `concierge_guru_local` ×7 'on-device' + `concierge_pick_qwen_a11y` ×7)
  rendered in BOTH lanes — tapping Qwen opens the local lane, tapping a
  Guru in the local lane returns to the cloud lane with that pick
  (commit `3ebe70d`); the separate Local AI Harness card is gone.
  Receipts: harness-mobile `be7f095` → `35284e5` → `cfb37a6` → `c862f17`
  → `48c563e` → `2f59970` → `45397bf` → `6317691` → `3ebe70d`; android
  build_only 53057645888 / 53058875831 / 53061757853 / 53062862208 /
  53077407112; gates: tsc only pre-existing usb-host.ts:264, jest 12
  suites / 273, eslint only pre-existing RootDeviceScreen error, gate-10
  165/0; Pixel 5 APK sha256
  `96facea81aa54e30a6181b24b1a0efa054a3b86ad1c83d62a7f97137eac222c7`
  installed (verified: Scan title, the persona row Sage/Hazel/Qwen, the
  Qwen→local→Sage switch). Full record:
  docs/HANDOFF-2026-12-31-mobile-uiux-wave.md.
- **THE FLOATING CONCIERGE NAV BUTTON + THE GURU HISTORY TOP-UP PATH
  (2027-01-01, branch `concierge-guru-lock` @ `1887ce23`, NOT merged):**
  owner orders: "the navbar is stretched tall, because of the CENTER
  (Concierge) button — reduce the height of the navbar (back to normal)
  while letting the center button 'float' over" + "the CENTER should be
  solid color" + "when i click on the `GURU` balance, it brings up my GURU
  HISTORY, but there is no path to get to the TOP-UP SCREEN FROM HERE".
  (1) The dock is back to its normal height: the featured TabButton left
  the row — the dock is wrapped in a column wrapper (`paddingTop: 16`, the
  touchable overflow band); the bar holds the 4 regular tabs + a flex 1.8
  spacer; the featured Pressable is a sibling of the bar with
  `position: 'absolute', top: 0, alignSelf: 'center', width: 84,
  height: 44, elevation: 8` (over the bar's 6); the pill is SOLID YELLOW
  `#fcee0a` always (opacity 1; pressed 0.85), the icon dark `#05070a`
  always; the cyan ring unchanged. Measured on the Pixel 3: Concierge
  `[425,1814][656,1935]` = 84×44dp, regular tabs `[41,1875][213,1992]`,
  the bar ~144–150px (normal), the pill protrudes ~16dp; pixel-sampled
  yellow (252,238,10) with the Scan tab active; tap at (540,1825) — above
  the bar — opens CONCIERGE ✓. (2) `GuruStatementScreen` gains
  `onOpenTopUp?: () => void` + the TOP UP GURU ENERGY PrimaryButton
  (`concierge_topup_btn`) in the balance panel; App.tsx wires
  `onOpenTopUp={() => { setStatementOpen(false); setGuruTopUpOpen(true); }}`
  — verified on the Pixel 3: GURU chip → GURU History → TOP UP GURU
  ENERGY → the GURU ENERGY screen ✓. Gates: jest 23/421, gate-10 253/0,
  tsc only the pre-existing usb-host.ts:264, eslint 0 errors; build_only
  `53201737539` green, APK `4a1905b5…` (16,526,511 B) on the Pixel 3.
  Full record: docs/HANDOFF-2027-01-01-navbar-float-guru-topup-path.md.
  FOLLOW-UP (same day, owner: "i would like the icon to be bigger and push
  DOWNWARD"): branch @ `3c8dce12` — the featured icon 36 -> 44, the
  `featuredCell` top 0 -> 10 (pill measured `[425,1842][656,1963]`, icon
  glyph 100×100px, bar top unchanged 1861, tap at (540,1846) opens
  CONCIERGE ✓); build_only `53203795100`, APK `32879378…` on the Pixel 3.
- **THE CONCIERGE AGENT TOOLS — Phase 1 + Phase 2 (2027-01-01, branch
  `concierge-guru-lock` @ `c973ce93`, NOT merged):** owner order: "the
  BIGGER TASK is to enable TOOLS for our AI agents ... within the
  Concierge — so if you want to know disk size, you can run `bash`, if
  you need to query a website, you can do that too ... i need to know
  how to get the LOCAL AGENT and our GURUS to be able to execute tool
  commands" → approved the plan (a) → (b) → (c) ("PERFECT! LET'S
  PROCEED!!"). (a) `apps/android/agent.ts` (pure: the JSON-action
  protocol `{"tool":"<name>","args":{...}}` / `{"done":"<summary>"}`,
  extractJsonObject, parseAgentAction, the sorted-args repeat guard,
  truncateResult 400, toolCatalogText, buildAgentPrompt ChatML with the
  history-then-transcript trim to the 12000-char cap, runAgentLoop
  bounded 8 steps with the error-feedback paths, formatAgentStep) +
  `apps/android/agent-tools.ts` (the read-only registry over EXISTING
  native modules: device_facts, storage, health, apps_list, app_detail,
  components, firewall_state, cleanup_list, corpses, fs_list, fs_read,
  privacy_status, web_fetch, shell) + the LocalHarnessChat local lane
  runs the loop and renders the tool-step rows (the BYO provider lane
  unchanged). (b) `webfetch.ts` (SSRF guard: public http(s) only, no
  loopback/private/link-local/.local; HTML→text; 4000 cap) + the
  `web_fetch` tool; `command-guard.ts` (the app-side CommandGuard
  mirror: splitSegments, stripEnvAssignments, the full rule list,
  decideCommand max-risk) + the `shell` tool (SAFE runs; CAUTION/
  DANGEROUS need the ConfirmSheet approval via setAgentApprovalHandler;
  DESTRUCTIVE refused) + RootzdLaneModule.runShell (su -c "<cmd> 2>&1",
  15 s) + the LocalHarnessChat approval sheet; i18n ×7 (agent_no_answer,
  agent_approve_title, agent_approve_run). Gates: jest 27 suites / 481
  tests, tsc only the pre-existing usb-host.ts:264, eslint 0 errors,
  gate-10 253/0; build_only `53208030024` green, APK `05e7252a…`
  (16,564,111 B) on the Pixel 3 (the app launches, Concierge → Qwen →
  LOCAL AI HARNESS renders). NOT verified on device: the local agent
  run needs llama-server (none on the Pixel 3; the Pixel 5 not
  attached); the shell needs root (the app has no KernelSU grant). The
  two references the owner named are NOT recorded; the earlier
  "Pi-like" wording scrubbed. Full record:
  docs/HANDOFF-2027-01-01-agent-tools-local.md.
- **THE HEALTH SCAN REBRAND + THE LAST TAB PERSISTENCE (2027-01-01):**
  owner orders: "PLEASE CHANGE 'SCAN' TO 'HEALTH SCAN' ... DOCUMENT IT
  FOR THE RECORD AND MAKE CHANGES ON THE SURFACES YOU COME IN CONTACT
  WITH. PLEASE START WITH THE 1ST SCAN SCREEN" + "PRIMARILY WE ARE
  STARTING 'SCAN' TO 'HEALTH SCAN' ON OUR WEB AND MOBILE PLATFORMS" +
  "MEDIA WILL COME LATER" + "IT WOULD BE BETTER IF THE APP SAVED THE
  'LAST TAB' BUT DEFAULT WOULD BE 'SCAN', IF 1ST LAUNCHED, OR THAT WAS
  THE LAST TAB. OTHERWISE, PLEASE LAUNCH ON THE LAST TAB USED".
  (1) Android (`concierge-guru-lock` @ `f8d686d5`): `scan_title` +
  `tab_scan` ×7 locales → Health Scan (es Escaneo de Salud · de
  Gesundheits-Scan · ar فحص الصحة · ko 헬스 스캔 · ru Скан состояния · zh
  健康扫描); the last-tab pref `PREF_LAST_TAB` + `launchTabFromPref` in
  shared.tsx, App.tsx restores after mount + persists every change
  (boot default never overwrites); jest 27/482, tsc pre-existing, eslint
  0 errors, gate-10 253/0; build_only `53211745420` green → APK
  `5683c97d…` (16,565,707 B) installed on the Pixel 3 (sha256 verified
  both hops) — verified live: the Scan screen shows HEALTH SCAN, the tab
  content-desc reads Health Scan; last tab Concierge → relaunch opens
  CONCIERGE; last tab Scan → relaunch opens Scan (HEALTH SCAN). (2) Web
  (master `c8e1aecd`): the /scan page title/h1/og:image alt/share text
  say Health Scan; Web CI `53211710132` GREEN + deployed (Lint, test &
  build 21m29s on the loaded VM + the deploy job). The universal sweep
  is NOT done (the remaining surfaces are listed in the /scan mission
  section above). Record:
  docs/HANDOFF-2027-01-01-health-scan-rebrand-and-last-tab.md.
- **THE THIN-CLIENT + ROOTZ SETUP + SETUP GAUGES + SHARED RELAY TOOLS WAVE
  (2027-01-01, branch `concierge-guru-lock`):** owner orders: "WHY ARE
  YOU RECOMMENDING **DUPLICATING CODE** ... KEEP THE CLIENT MINIMAL ...
  WE HAVE THE WEB CLIENT TOO" + "i just want to use the Rootz app,
  which has already solved this, instead of 'forking' all the code over"
  + "Why not just send them to the Agent Harness screen? YES!" + "we
  should have gadges to track and show the progress of all these
  setups" + "Root My Android should install Rootz for the user" + "NO!
  i want ALL rooting-related tools on DEVICES screen" + "UNDER THE
  DEVICES SCREEN add a NEW section 'Rootz': Rootz App (rootz) + Rootz
  Daemon (rootzd)" + "UNDER DEVICES, 'ROOT & ROM' SHOULD NOT BE IT'S
  OWN SCREEN — MAKE IT INTO ITS OWN SECTION WITH THE LINKS IT HAS ON
  THE SCREEN; 'DEVICE HEALTH' SECTION EITHER GETS MOVED TO SCAN SCREEN
  OR REMOVED; AND MOVE THE 'ROOTZ' SECTION UP TO IT'S PARENT" + "we are
  NOT using `su` until we get non-root working 100%" + the shell/fs
  tools ride the shared relay rail ("the same one the web /terminal
  uses" → GO!).
  (1) THE FORK REVERTED (`3e83c33a`): the ported wireless-ADB stack
  (AdbKey/AdbKeyStore/AdbTls/AdbConnection/PairingSession/PairingCipher/
  Spake2/SpakeTables/Hkdf/Ed25519/AdbWifiDiscovery/AdbWifi +
  AdbWifiModule + PairingNotifier/PairingReplyReceiver +
  LlamaSetupModule + conscrypt + R8 rules + the manifest receiver +
  adb-wifi.ts + WirelessAdbSetup + the 24 i18n keys) is GONE from the
  main app — the Rootz app owns the wireless-ADB stack (the device-side
  agent, shared with the web client via the relay). (2) THE ROOTZ APP
  (the single implementation): `StartLlamaReceiver` + `RelayDaemon` gain
  `LD_LIBRARY_PATH=/data/local/tmp/llama`; `AdbConnection.pushFile`
  (ADB sync protocol) + `MAX_PAYLOAD 262144`; NEW `LlamaSetup.kt` (the
  in-app llama-server + model setup: llama.cpp b13895 android-arm64
  tarball 89.5 MB + Qwen3-4B-Instruct-2507 Q4_K_M GGUF 2.5 GB → the
  external files dir → extract llama-server + *.so → push to
  /data/local/tmp/llama over the wireless-ADB sync connection; the
  model stays in the external files dir; progress prefs `llama_setup` +
  broadcast `com.rootmyandroid.rootz.SETUP_PROGRESS` with the
  `wireless` endpoint) + NEW `SetupReceiver.kt` (exported: SETUP_LLAMA /
  SETUP_STATUS) + the model path follows `LlamaSetup.modelFile` in
  StartLlamaReceiver/RelayDaemon. (3) THE MAIN APP (thin client):
  Concierge OPTIONS sheet → SET UP WIRELESS ADB → navigates to the
  Agent Harness screen; `requestStartLlama` = the Rootz broadcast only
  (no su); NEW `RootzSetupModule.kt` (broadcast bridge →
  `rootzSetupProgress` JS events; startSetup / requestStatus) +
  `RootzSetupPackage`; `rootz-setup.ts` (`phaseIndex`, `gaugePct`,
  `setupPhaseKey`); the Agent Harness **SETUP** panel gauges (Wireless
  ADB / llama-server binary / Model (Qwen3-4B) / Install / llama-server
  + the phase label + the ~2.6 GB Wi-Fi note + the Download + install
  button); 17 new i18n keys ×7 (`setup_*`); the DEVICES hub: the
  **ROOTZ** section (Rootz App (rootz) — the existing
  `useRootzInstaller` install/open flow — + Rootz Daemon (rootzd)
  status), the **Root & ROM** section (its own screen removed:
  Integrity Auditor + Rooting / Bootloader / Logcat guides),
  `RootRomScreen.tsx` deleted, Device Health panel removed,
  `DeviceScreen` loses `'rootrom'`. (4) THE PI.DEV-STYLE TOOLS ON THE
  SHARED RELAY RAIL: NEW `relay-shell.ts` (dialKeyMode → E2E session →
  stdin line → stdout/stderr frames; sentinel `printf '\n__RMA_DONE__\n'`
  + `cleanShellOutput`); `agent-tools.ts` tools = device_facts, storage,
  health, apps_list, app_detail, components, firewall_state,
  cleanup_list, corpses, **read** (path, offset?, limit?), **write**
  (path, content — full-file overwrite, approval-gated), **edit**
  (path, old, new — exact snippet replacement, approval-gated),
  privacy_status, web_fetch, **bash** (cmd — relay shell; the device-side
  CommandGuard gates risky lines); the su-based shell/fs_list/fs_read
  removed. Tests: `relay-shell.test.ts`, `rootz-setup.test.ts`,
  agent-tools.test.ts updated. Receipts: gates at `e222a8c0` — jest 29
  suites / 497 tests, tsc only the pre-existing usb-host.ts(264,47),
  eslint 0 errors, gate-10 251/0; Rootz build `53239907575` SUCCESS
  (rootz.apk `072e759c…` 13,286,413 B), Android build `53240755139`
  SUCCESS (APK `778926c4…` 16,575,443 B), both installed on the Pixel 3;
  Pixel 3 verified live: the DEVICES hub Root & ROM + ROOTZ sections;
  the Concierge OPTIONS → SET UP WIRELESS ADB → the Agent Harness SETUP
  panel (all 5 gauges, the phase label, the ~2.6 GB note, the button).
  NOT YET verified on device: the full Rootz-app setup run (needs the
  Rootz app paired over wireless debugging) and the relay-shell tools
  live (needs a paired relay device + the approved client ceremony).
  Record: docs/HANDOFF-2027-01-01-rootz-thin-client-setup-gauges.md.
- **THE THIN-CLIENT WAVE — RESOLUTION + LOCAL MODEL VERIFIED (2027-01-01
  evening, branch `concierge-guru-lock` @ `e70e83c8`):** the Rootz-app
  setup + the local model now work end-to-end on the Pixel 3 (non-root).
  (a) THE SETUP + GAUGES VERIFIED LIVE: Rootz app paired over wireless
  debugging (`pairing: SUCCESS`, guid `adb-8CHX1PEQ1-BfBEAt`); the setup
  ran (tarball 89.5 MB → extract → 18 files pushed to
  /data/local/tmp/llama at ~25 MB/s; the model in the Rootz app's
  external files dir) and the Agent Harness SETUP gauges filled live —
  Wireless ADB `Connected · 172.20.6.144:42079`, binary 100%, Model
  100%, Install 100%, `Installed · installed`. Fixes found on the way:
  the Rootz `LlamaSetup` progress broadcast self-targeted
  (`setPackage(context.packageName)`) → `com.rootmyandroid` (`ea0e8d9e`);
  the Rootz `AdbKey.restore` `RSAPrivateCrtKey` ClassCastException → cast
  removed (`d4ba1526`); the mDNS discovery quirk — the Rootz app finds
  the `_adb-tls-connect._tcp` endpoint only after a Wireless-debugging
  off/on toggle (the device's mDNS announcement rides state changes; the
  Rootz discovery watchdog restarts every 10 s ×6 — broadcast SETUP_STATUS
  first to start the discovery, THEN toggle, THEN act).
  (b) THE LLAMA-SERVER START FIX (`7a86c98a` + `b28db33e`): llama-server
  started, loaded the model, listened on 8399 — then exited (`cleaning
  up before exit…`) when the ADB shell stream closed. Root cause: the
  Rootz `AdbConnection` opened the old `shell:<cmd>` service (pty) — the
  pty SIGHUP on stream close killed the backgrounded server. `setsid`
  (`0be9df26`) did not help; advertising shell_v2 in the CNXN banner
  alone did not switch the daemon (the SERVICE NAME selects shell_v2).
  FIX: `AdbConnection` advertises `host::shell_v2,cmd` AND opens
  `shell,v2,raw:<cmd>` — raw = pipes, no pty — and parses the shell_v2
  packet stream (1-byte id + 4-byte LE length + payload; stdout/stderr
  collected). VERIFIED: START LLAMA-SERVER via the Rootz app →
  llama-server alive (pid 9631), model loaded, `/health` → `{"status":"ok"}`;
  the Agent Harness screen shows RUNNING (Qwen3-4B-Instruct-2507
  (Q4_K_M), llama.cpp b13895-af9545a50, ctx 4096, threads 8).
  (c) THE LOCAL AGENT LOOP (`f246de0b`, `b34c87ef`): the model emitted
  `{"tool":"device_facts()"}` (mimicking the catalog's `name(args)`
  form) → `unknown tool`; `parseAgentAction` now strips a trailing call
  suffix. VERIFIED: the loop ran the storage tool → the result row
  `← {"total_gib":"51.58","free_gib":"34.73","used_gib":"16.85"}`. The
  Pixel 3 CPU runs Qwen3-4B at ~4 tok/s (466 tokens in 121.8 s) — the
  180 s completion cap cancelled a live step → `LLAMA_COMPLETION_TIMEOUT_MS`
  bumped to 300 s (Android build `53248267066` for the timeout was IN
  PROGRESS at the session pause; the prior build `53246813320` carries
  the parseAgentAction fix).
  (d) THE RELAY-SHELL TOOLS (read/bash/edit/write over the shared relay
  rail): code shipped (relay-shell.ts + agent-tools) — LIVE TEST
  DEFERRED by the owner ("let's NOT test the relay right now"): the
  Pixel 3 account (tail 6491) has NO active plan (`rootz_lite_days=0`,
  `rootz_pro_days=0`, `guru_balance=0`) → `POST /v1/relay/devices/list`
  answers `plan_required` (the relay lane is plan-gated); needs an
  active Rootz LITE/PRO plan + the client-approval ceremony tap.
  Gates at `e70e83c8`: jest 29 suites / 498 tests, tsc only the
  pre-existing usb-host.ts(264,47), eslint 0 errors, gate-10 251/0.
  Record: docs/HANDOFF-2027-01-01-rootz-thin-client-setup-gauges.md.
- **THE CONCIERGE LANE + SCROLL FIXES (2027-01-01 late, branch
  `concierge-guru-lock` @ `d08dbd4a`):** (1) THE LANE TITLE — the Qwen
  lane's header now reads CONCIERGE (same as Hazel / the Gurus), the
  model line below stays (`Qwen · RUNNING`), the old `‹ CONCIERGE` back
  button is gone (the persona row switches back to a Guru). (2) CANCEL —
  while a local (Qwen) or BYO-provider request is in flight the Send slot
  becomes a magenta CANCEL button: `AbortController` → `fetchWithTimeout`
  external signal → the fetch aborts → llama-server cancels the task
  (`stop: cancel task` in the log); the user message stays, no error row.
  The cloud GURU lane has NO cancel (the turn runs server-side and is
  billed when it completes). (3) THE TAB-SWITCH LOSS FIX — the reply now
  persists BEFORE the unmount guard (a tab switch unmounts the Concierge
  — App.tsx renders `{tab === 'concierge' ? ... : ...}` — and the old
  `if (!alive.current) return;` dropped the reply before `persist(done)`);
  the lane selection persists too (`concierge_lane` pref: 'local' |
  'cloud') so returning to the tab reopens the Qwen lane. The local chat
  persists in app prefs (`concierge_local_chat`, cap 40) across restarts.
  (4) TAB SCROLL POSITIONS (owner order: "WHEN CHANGING TABS, THE SCROLL
  DOESN'T RESET — PLEASE RESET TO-THE-TOP FOR ALL FORWARD TAB CHANGES;
  WHEN GOING BACKWARDS, IT WOULD BE NICE TO RESTORE THEIR SCROLL
  POSITION"): the shared ScrollView (App.tsx) stays mounted across tab
  switches, so its offset survived the children swap — now a forward
  change scrolls to the top (0) and a back-restore (navRestoring) returns
  to the saved offset, keyed per `tab:deviceScreen` (`scrollPositions`
  ref; `pendingScroll` + `onContentSizeChange` retry for the
  unmount/remount when the Concierge / Discover lanes swap in).
  (5) THE ROOTZ LAUNCHER-LESS FACT (owner question: "I DO NOT SEE ROOTZ
  IN THE APP DRAWER"): the Rootz app has NO launcher icon BY DESIGN
  (owner order 2026-11-25, option B — the manifest comment at
  apps/rootz/app/src/main/AndroidManifest.xml:29-33; `cmd package
  resolve-activity com.rootmyandroid.rootz` → "No activity found"); it
  is opened from the main app's **Devices → Rootz → Rootz App (rootz)**
  row (`RootzInstallerModule.openRootz` → `am start -n
  com.rootmyandroid.rootz/.MainActivity`) or its notification
  (RootzNotifier "Rootz — Tap to open", posted by MainActivity /
  RelayService / BootReceiver — NOT by the setup broadcasts, so the
  broadcast-started setup leaves no notification). It runs because its
  receivers/process start from the explicit broadcasts (SETUP_STATUS /
  SETUP_LLAMA / START_LLAMA) regardless of a launcher entry.
  (6) THE ADMIN KB HANDOFF — docs/HANDOFF-2027-01-01-admin-kb-wireless-adb-rootz-llama.md
  (the wireless ADB + Rootz → llama-server flow, the UI path, the exact
  error strings, the KB answer templates, the must-not-get-wrong facts).
  Gates at `d08dbd4a`: jest 500 tests (incl. the new
  harness-client.test.ts for the cancel signal), tsc pre-existing only,
  eslint 0 errors, gate-10 251/0.
- **THE GURU AGENT TOOLS + THE ADMIN IN-APP-BROWSER WAVE (2027-01-02):**
  (1) **GURU AGENT TOOLS SHIPPED (Phase c) — api `6114d09` (deployed via
  CI `53255070083`: Test & coverage 12m13s + Deploy to Cloudflare 3m59s,
  SUCCESS) + the Android app-executor bridge `4380642f`:** the
  `providerChat` tool loop (rootmyandroid-api `src/lib/agents.js`) now
  carries the OpenAI `tools` catalog on the answering calls — **Hazel**
  (free lane), the **assisted** agent (Sage/Elder) and the **automated**
  Sage execution leg; `MAX_TOOL_ROUNDS=3` (the last round drops the tools
  so the model must answer in text); a provider 400/422 on the tool
  schema retries once WITHOUT tools (the pre-tools baseline); usage sums
  across every provider call of the turn. The catalog
  (`src/lib/agent-tools.js`): **server tools** `web_fetch` (SSRF-guarded,
  8 s, 4000 chars) + `kb_search` (the guru_knowledge table); **device
  tools** via the app-executor bridge: device_facts, storage, health,
  apps_list, app_detail, components, firewall_state, cleanup_list,
  corpses, read, privacy_status (read-only; `write`/`edit`/`bash` NOT
  exposed to the GURUs). The bridge: the turn parks the call on the
  pending `support_guru_turns` row (`tool_call_json`), the poll exposes
  `pending_guru.tool_call` `{id,name,args}`, the app runs it through its
  own `agent-tools.ts` registry and POSTs the result to
  `POST /v1/support/conversations/{id}/guru/tool-result` (`{id,result}`,
  visitor bearer; 400 missing_call_id / 409 no_pending_turn /
  tool_call_mismatch), the waiting turn feeds it back as a `role:'tool'`
  message (45 s wait; `onActivity` keeps the turn watchdog's movement
  clock alive while a device tool waits). support.js gains the
  `tool_call_json`/`tool_result_json` columns + PRAGMA migration; the
  poll exposes `tool_call` (null when none). New api test file
  `test/agent-tools.test.js` (7 tests; full suite 34 files / 697 tests
  green on the apecsdev VM); api gate + deploy green. The Android
  executor: `concierge.ts` (`PendingGuru.tool_call` +
  `postGuruToolResult`) + `ConciergeScreen.tsx` (the poll runs each call
  id once; a failed POST re-arms the retry). **LIVE-VERIFIED on the
  Pixel 3 (2027-01-02):** asked in the Concierge composer → Hazel: "How
  much storage is free on my phone?" → the turn parked the `storage`
  device tool → the app's poll ran it and posted the result → Hazel
  replied "You've got **34.68 GiB free** out of 51.58 GiB total — about
  16.90 GiB in use." (matching the device's real storage tool output).
  Admin handoff:
  `docs/HANDOFF-2027-01-02-admin-guru-tools-live.md` (the catalog, the
  45 s app-open rule, KB entry #58's "only the Qwen lane runs tools" line
  is now STALE — the GURUs have tools too; the admin lane asked to update it).
  (2) **THE ADMIN WAVE — `48fce7a0` (branch `concierge-guru-lock`):
  "Integrity Auditor" removed from ROOT & ROM (it only opened the Health
  Scan tab — which IS the integrity audit) + its i18n keys ×7 +
  DeviceHubScreen's openTab prop dropped; ALL links → the app's embedded
  browser: new `in-app-browser.ts` (`openInAppBrowser` /
  `setInAppBrowserHost`), the `WebBrowserModal` host mounted ONCE at the
  App root (App.tsx), routed: `openSite` (the guides, /why), the privacy
  links, the About rows (GitHub, rootmyandroid.com, /why, Discord, X),
  GuardianApps app pages, the Discover feed (its local modal removed).
  Payment surfaces stay on the system browser by design (the PayPal
  approve URL + crypto wallet deep-links via Linking.openURL).**
  (3) **MY REVIEW FIXES — `ffa2b76d`:** tsc — the scroll ref types
  `ScrollViewInstance` (RN 0.88's ScrollView is a function component; the
  ref object type has `scrollTo`) + the harness-client test uses
  `globalThis` (no `@types/node` global). Gates at `ffa2b76d`: jest 31
  suites / 503 tests, tsc only the pre-existing usb-host.ts(264,47),
  eslint 1 pre-existing error (RootDeviceScreen hook) + warnings,
  gate-10 250 controls / 0 dead (was 251 — the removed Integrity Auditor
  row). The admin's claimed AGENTS commit `14b13ed` was NOT in the repo
  (never pushed) — this block is the bank.
  (4) **THE ADMIN KB TRAINED (2027-01-02):** 2 entries minted from
  `docs/HANDOFF-2027-01-01-admin-kb-wireless-adb-rootz-llama.md` —
  #58 "The on-device AI model (Qwen) — running it without root"
  (product_truth, 2,032 B) + #59 "On-device model troubleshooting — the
  Agent Harness error strings" (procedures, 1,433 B); library 59 entries /
  43,473 bytes; banked by the admin lane (9f82866).
- **Standing queue:** v27.1.4 IS CUT + LIVE (2027-01-02) — the
  `concierge-guru-lock` branch was rebased onto master and
  fast-forwarded (`46332f73`, the release-cut prep commit; tag `v27.1.4`);
  it carried the Concierge GURU lock (Sage / The Elder grey out when NO
  GURU + NO active plan; the bottom sheet with SEE PLANS), the Terminal
  402 fix (`listFailureKey`), Hazel's GUEST SERVICES label, the in-app
  GURU Energy top-up screen (crypto only), the Concierge text size
  (default medium 16px, Account settings), the Master Key Android wire
  fix (F1–F6), the floating Concierge nav button (bar back to normal,
  solid yellow pill, icon 44, top 10) + the GURU History top-up path,
  the Concierge agent tools Phase 1 + 2 (agent loop + read-only registry
  + web_fetch + guarded shell behind ConfirmSheet approval) + the HEALTH
  SCAN rebrand start + the LAST TAB persistence + (c) the GURU
  server-side tools + the app-executor bridge (api `6114d09` deployed +
  the Android executor `4380642f` — LIVE-VERIFIED on the Pixel 3: Hazel
  answered "How much storage is free on my phone?" with the `storage`
  tool result "34.68 GiB free out of 51.58 GiB total — about 16.90 GiB in
  use") + the thin-client Rootz setup + gauges + the in-app browser +
  the Integrity Auditor removal + the tab scroll positions + the
  Concierge lane fixes (CONCIERGE title, CANCEL, persist-before-unmount,
  `concierge_lane`). The local agent live run is verified too
  (llama-server via the Rootz app — see the thin-client wave block); the
  relay-shell tools' live test stays deferred (the Pixel 3 account has no
  plan).
  The web Master Key wire fix is LIVE on master `67d805be` (Web CI
  `53197563488` green + deployed). Master Key BETA stays — the wire now
  matches the reference protocol facts; the first
  real Samsung device in download mode flips it. F-Droid: the live index
  serves 26.12.25; the checkupdates-bot MR !64435 (26.12.26) is OPEN since
  2026-12-27 with failed pipelines; the v27.1.4 tag is pushed — the bot
  appends on its cycle (NO MR from us); the push reply-row mystery (the
  admin lane's which-URL question — the Pushy lane shipped in v27.1.2,
  the doze fix wired);
  the rootzd module REBUILD/DEPLOY for the new client-approval
  broadcast (the Pixel 5 runs the old module build at
  /data/adb/modules/rootzd/rootzd — the app half is verified via the
  explicit broadcast); the badge art — **COMPLETE
  11/11 live (2027-01-01), remaining 0** (media repo 7325b47, deploy
  8665f6e0, manifest 216 / 79,379,072; integration handoff
  docs/HANDOFF-2027-01-01-BADGE-INTEGRATION.md, commit a6937b7; catalog
  11 after the owner review — scholar, hands_free, path_finder
  removed); the Pixel 5
  KernelSU grant (com.rootmyandroid is not in the KernelSU Next
  allowlist — the rooted START shows the no-root line until granted);
  the relay DO keyClients fix (handoff
  docs/HANDOFF-2026-12-31-relay-keyclients-hibernation.md — relay team);
  the Why Root?
  card art is COMPLETE 15/15 (samples 12–15 shipped 2026-12-30 —
  tracker-scanner, privacy-lockdown, secure-device-sync, root-management;
  all 15 whyArt entries wired, commit `0ba8637`; all 15 /why OG posters
  ride their generated scenes — media `353e146` + `d1f3aaa`; the section
  hero is live — /img/why-root-hero.webp); the
  fdroid-go.key ARM (the owner's hands — the 3-command recipe in the
  wrapper header; until armed the submission gate refuses everything
  by design); the closed-MR artifacts (the fork's shots-20261229
  branch + the local evidence ref — owner-ruled only); the api-lane peg
  handoff (flip the web nudge fixture in the same window they ship);
  the Sage-turn NanoGPT failure handoff (the api lane's logs hold the
  why — evidence in the bar-wave handoff §6.3); the app AUTO-START
  fix (the harness diagnosis: BOOT_COMPLETED +
  MY_PACKAGE_REPLACED receivers starting the foreground RelayService —
  the app goes dark on every reboot/update until this lands; needs
  the android-lane GO); the web harness honesty upgrades (the
  stale-heartbeat panel, the chat pre-gate on STOPPED, the corrected
  force-stop-and-relaunch copy); the admin Videos card (their half of
  the now-live video funnel — beacons flowing since 2026-12-29); the
  Pixel 5 lane-ownership rule (if captures become routine — a
  parallel lane installed mid-capture once); the 2027-01-07 analytics
  re-read (plus the NEW video-funnel events + the Concierge beacons:
  concierge_root_guide, concierge_harness_guide, the Concierge
  screen_view); the EOL/media/device-page blocked
  items; Rootz pass 2 (owner review); the web support.test.ts
  dead-air flake — FIXED 5f0e975 (timer + sessionStorage bound to the
  fresh Window in mount(); VM 476/476; CI 52995620810 green; the
  fresh-Window refactor is done); GUIDE_OG_POSTERS COMPLETE — the last two
  entries (what-is-logcat + root-motorola-edge-60-fusion) wired in
  `ba4d05d` (Web CI 53093593871 green + deployed; live-verified: both
  guides' og:image = their Modern Robot OG posters) + the /harness
  megamenu row (`4790ac7`, the Resources column, footerIcons.harness +
  footerHarness ×7; live-verified 2× href="/harness" on / and /de/); the
  /harness page stays English-only (LOCALIZED_ROUTES + ×7 still open);
  the Concierge Pushy push lane — RELEASED in v27.1.2 (pushy-react-native
  1.0.63 pinned, Apache-2.0; me.pushy:sdk 1.0.126 from Maven — NOT in the
  Exodus tracker database, the own-scanner check clean; the entry-scope
  headless listener + the Concierge lazy registration; the pending-order
  push `data.type: 'pending_order'` → the Plans screen + the account
  push-device registry `POST /v1/account/push-device`; the doze
  degradation fix wired — the AuditModule battery-optimization exemption
  + the OPTIONS sheet "Allow Background Push" row; FULL handoff:
  docs/HANDOFF-2026-12-30-pushy-concierge-mobile.md). ONE OPEN ITEM: THE
  REPLY-ROW MYSTERY — the 2026-12-30 test reply's MESSAGE ROW never
  reached production's conversation (the thread ended at Hazel's id 295;
  the push firing proves production registration + the hook targeted the
  conversation; the admin lane fires the hook only AFTER its row commits)
  — awaiting the owner's which-URL answer (admin.rootmyandroid.com vs a
  preview URL) + whether the dashboard still shows the reply row; if it
  WAS production, the deployed admin worker's SUPPORT_DB binding drifted
  from the checked-in wrangler.jsonc (an admin-lane handoff);
  API LANE's never-fail halves (§1 CTA row, §2 injection, §3.2 cap +
  fallback, §4 catalog/KB — the owner following up); the F-Droid
  old-frame re-check after the NEXT BUILD imports the SET-21311
  tree (six de-named frames may persist on their page, incl. the
  banned QR one); the media repo's capture-wave handoff correction
  (its fdroiddata "verified live" + "owner-ruled exception class"
  claims are pre-incident FALSE — owner-ruled delivery); the PRE-EXISTING
  master-side tsc error at apps/android/usb-host.ts:264 (verified
  byte-identical on `d752af5` through `8a1274e` — never gated because
  android CI runs jest +
  assemble only, never tsc; the usb-host lane owns the fix).
