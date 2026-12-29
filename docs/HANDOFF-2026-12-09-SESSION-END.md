# HANDOFF — 2026-12-09 SESSION END (fresh session starts here)

> Read `AGENTS.md` FIRST (rules 1–13g + the F-Droid section + the
> "Next builds" section), then this document. Owner verdict at session
> end: "GREAT WORK GETTING US MERGED AND PUBLISHED!!"

## 0. NEXT SESSION MISSION — Support Chat emails in Admin

Owner order, verbatim (2026-12-09): *"in the next session, we need to
start managing our Support Chat emails in Admin."*

What is known (all sourced):

- The site carries a first-party support widget on the JS-shipping app
  pages (owner request 2026-11-04; `apps/web/src/scripts/`, surfaced via
  Base.astro). `apps/web/src/lib/api.js:196,207` calls
  `POST /v1/support/conversations/{id}/guru` and `…/guru/quote` — the
  GURU-billed AI support chat (quote before spend, per the GURU
  contract in AGENTS.md).
- The API Worker `rootmyandroid-api` implements the support
  conversations (D1-backed) and the GURU re-peg/billing
  (shipped `9bc6e0a`, 2026-11-26: µGURU columns, nine String GraphQL
  fields, `ceil(nano/1000)`).
- The admin dashboard is `rootmyadmin` at admin.rootmyandroid.com
  (SIWE sign-in; PRIVATE repo; bearer-token snapshot reads for trusted
  agents per AGENTS.md Analytics section).

What is NOT known (rule 3 — verify in-session, do not guess):

1. What "emails" concretely means here: (a) an email field captured
   with support conversations, (b) outbound notification emails the
   support flow generates, or (c) inbound support email that should be
   surfaced/managed in Admin. Map the support module in
   `rootmyandroid-api` (grep `support`/`conversation`/`mail`) and the
   D1 schema first.
2. What `rootmyadmin` currently renders beyond analytics snapshots.

RULE 9 IS THE GATE: `rootmyandroid-api` and `rootmyadmin` are sibling
repos — the agent may READ them and run read-only verification only.
The owner's order names "Admin" as the surface, but it does not yet
name the deliverable. AT SESSION START, ask the owner to choose:

- (a) direct implementation in `rootmyadmin` — an explicit same-task
  rule-9 suspension (the owner's order above is the candidate
  authorization; confirm it explicitly before any write), or
- (b) design + an API/admin-team handoff doc in THIS repo's `docs/`
  (the default rule-9 path).

Do not assume (a). GURU context that will matter: GURU is
inference-only, balances are integer µGURU typed String, support chat
is GURU-billed with a published quote before each spend, and the
15% crypto discount never applies to GURU top-ups.

## 1. What this session arc shipped (2026-12-01 → 12-09)

### Material 3 makeover — COMPLETE, all three surfaces
- Hand-rolled M3 tokens (zero new runtime deps; F-Droid recipe and
  scanignore surface untouched). Schemes seeded from Android green
  `#3DDC84` via `@material/material-color-utilities@0.4.0` (light
  primary `#2E6A44`, dark `#96D5A6`, custom warn role). Token layers:
  `packages/shared/src/theme.ts`, `apps/android/global.css`,
  `apps/android/tailwind.config.js`.
- Main app: `shared.tsx` useM3/Panel/ConfirmSheet + all screens
  restyled; native colors day+night. Commits `4c2a0bf`, `075e9f8`.
- Guardian Angel: M3 (fixed dark); jest 4/4, tsc clean
  (`586ec2b` fixed the two test-file tsc errors). **OWNER EYEBALL
  STILL PENDING** — GA holds `26.11.40` until ruled; bump per rule 10
  after the eyeball.
- Rootz: `Theme.Material3.Dark.NoActionBar` (`d4f7eda`). Header rounds
  1–10: pinned card → strip → dot dashboard → full-width → gradient
  (`095c236`) → grass strip `rootz_grass.xml` (`f95ab03`) → robot logo
  `rootz_icon.xml` (`c52e454`) → white header text (`2a786c8`, owner:
  **"Rootz is PERFECT!"** — makeover closed) → trunk widened
  (`380faeb`, owner: "looks good, for now" — more rounds possible).

### Components Manager (5th Device-hub tool) — SHIPPED + VERIFIED LIVE
- Pure layer `apps/android/apps.ts`: `COMPONENT_NEVER_DISABLE` (family +
  `android` + `com.android.phone`; SystemUI NOT on it — warned instead),
  `compActionFor`, `isCriticalComponentPkg` (launcher + SystemUI v1),
  `compShort` (abbreviates only in-package classes), `disableCompCmd`/
  `enableCompCmd`, `parseCompReceipt` (null on unparseable — never
  guesses), `isShellComponentDenial`. 17 jest tests on measured redfin
  fixtures (`__tests__/fixtures/components/*-20261204.json`).
- rootzd: `apps/rootzd/src/comp.rs` — `rootzd comp disable|enable
  <pkg> <comp>`, mirrors pkg.rs semantics (charset gate, audit-logged,
  enable never refused, family never toggleable). Module v26.12.3,
  versionCode 8, installed on redfin, rebooted, lane verified live.
- Native: `AppsModule.kt` `compsList` +
  `rootzdCompDisable`/`rootzdCompEnable`. UI:
  `screens/ComponentsScreen.tsx` (searchable picker → browser →
  ConfirmSheet with consequence copy, busy states).
- **End-to-end live roundtrip on redfin (2026-12-04)**: browse →
  disable (third-party briefing activity) → verbatim pm receipt → row
  persists → re-enable → state restored clean. Every probe component
  re-enabled; device state clean.
- Measured facts: component toggles are ROOT-ONLY (shell tier gets
  hard `SecurityException: Shell cannot change component state`);
  `MATCH_DISABLED_COMPONENTS` is load-bearing — without it the
  disabled component VANISHES from the listing, taking the re-enable
  row with it (live-caught; fixed in `e563032`); Kotlin Java-array
  invariance needs `Array<out ComponentInfo>` (CI caught it,
  `10272d1`).
- CI lessons: first comp.rs landing was red (missing
  `use crate::audit;`) — rule-13e revert `79d4abd`, re-landed `b3bc727`,
  logged in `docs/VIOLATIONS.md` (`118fcbc`). The blackhost runner's
  pnpm store held a corrupt 0-byte `package.json` hardlinked into the
  store — purge the STORE copy (`find … -type f -size 0`), not just
  `node_modules`, or the reinstall re-links the same empty file.
- Gates at session end: **jest 63/63, tsc clean, eslint 0 errors,
  gate-10 64/0, android.yml green at the tag.**

### F-Droid — MERGED, PUBLIC, v26.12.3 CUT
- **26.11.30 is PUBLIC on f-droid.org** since the 2026-12-07 19:47 UTC
  index deploy. Package page:
  https://f-droid.org/en/packages/com.rootmyandroid/
- **Tag `v26.12.3` cut 2026-12-09** at `e7ed345` (zero commits after
  the tag point — a same-bytes 26.12.9 was considered and rejected).
  Release carries both flavors; `app-fdroid-release.apk` 14,245,818 B,
  sha256 `8bb3a972fd7e3ef24ce1f84f60d6d3f95919fb920db11bc56b5753e8141f7c2b`,
  verified 200 at the recipe's Binaries URL. versionCode `20261203` /
  versionName `26.12.3`.
- **Their checkupdates bot (`UpdateCheckMode: Tags` +
  `AutoUpdateMode: Version`) has NOT bumped the recipe yet** (still
  `CurrentVersion 26.11.30` at session end). Watch: if it still says
  26.11.30 after their NEXT publish cycle, escalate via the MANUAL MR
  LANE — both lanes are sanctioned (fdroiddata's MR template first
  line: "For updates or other types of MRs replace the text below");
  the reference app's update MR !60403 proved the lane end-to-end (merged,
  26.12.3 live, old Builds block kept, old APK still in /repo/).
- Monitor: `node apps/android/tools/check-fdroid-public.mjs` — when
  watching the 26.12.3 rollout, bump the `VERSION_CODE` const from
  `20261130` to `20261203`. The tool probes site (gate) + repo APK
  (tripwire) + entry.json ledger (deploy timestamps; cadence measured
  43–95h, median ~57h; binaries upload WITH the index; site pages lag
  the repo).
- **STANDING RULE (owner 2026-12-09): never delete old GitHub releases
  or release assets.** In AGENTS.md with the evidence chain
  (fdroiddata appends version entries — org.fdroid.fdroid carries 252;
  superseded APKs stay in /repo/ then /archive/ indefinitely).

## 2. Current state of every surface

| surface | state |
|---|---|
| Main app (`com.rootmyandroid`) | 26.12.3 / 20261203; M3; 4-tab hub (FINAL); Device-hub tiles: App Manager, Firewall, Cleanup, CorpseFinder, **Components (new)**; Files root+SAF lanes; QR scanner; backups; gate-10 64/0 |
| Rootz app (`com.rootmyandroid.rootz`) | M3; header PERFECT (owner, round 9); logo round 10; versionName 26.12.3 |
| rootzd | v26.12.3 module (versionCode 8) on redfin; relay lane + heartbeat + guard + approvals + comp ops all live; binary verified post-reboot |
| redfin (Pixel 5) | all probes state-restored; rootzd healthy (relay up, identity `4a53a0d1262d…`); treat as owner's phone — window discipline applies |
| Guardian Angel | M3 shipped; **owner eyeball pending**; version 26.11.40 until ruled |
| Web | unchanged this arc; zero-JS content rule intact |
| F-Droid | PUBLIC (26.11.30 live); v26.12.3 awaiting bot bump |
| fdroiddata recipe | master: 26.11.30 entry only, bot to append 26.12.3 |

Session commits (all pushed to master): `4c2a0bf 075e9f8 d4f7eda
4f5614a 96d6358 60e12ab a859d89 095c236 f95ab03 c52e454 f1ff9cb
586ec2b 2a786c8 eb5b773 380faeb 619d014 aa292ae 8938e22(red)
79d4abd(revert) b3bc727 118fcbc 416b539 10272d1 e563032 19e7cc5
e7ed345 5d6904d` + tag `v26.12.3`.

## 3. Queue after the Support Chat mission

1. fdroid bot watch → 26.12.3 recipe bump → publish (MR lane if stalled).
2. Per-network firewall rules — needs a redfin window + interface
   measurements (`iptables` verb is DANGEROUS/always-deny on the relay
   lane; never cut the relay/heartbeat routes).
3. Tracker scanner — BLOCKED on the owner's DB-sourcing ruling (Exodus
   Privacy: bundled vs fetched, licensing).
4. GA eyeball → version bump per rule 10.
5. Rootz logo — further rounds possible ("looks good, for now").

## 4. Quick commands for the next session

```
# F-Droid status (bump VERSION_CODE const to 20261203 for the rollout watch)
node apps/android/tools/check-fdroid-public.mjs

# fdroiddata recipe state (bot bump watch)
curl -s https://gitlab.com/fdroid/fdroiddata/-/raw/master/metadata/com.rootmyandroid.yml | grep -E "^CurrentVersion"

# gates (from apps/android)
npx tsc --noEmit && npx jest --silent && npx eslint App.tsx shared.tsx screens/*.tsx
node tools/check-dead-controls.mjs App.tsx shared.tsx screens/*.tsx

# rootzd on redfin
adb shell su -c "grep -ac 'comp' /data/adb/modules/rootzd/rootzd"
adb shell su -c "/data/adb/modules/rootzd/rootzd comp enable <pkg> <comp>"
```

— Session end, 2026-12-09. MERGED AND PUBLISHED. 🎉
