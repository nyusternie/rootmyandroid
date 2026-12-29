# HANDOFF 2026-12-28 (evening) — the engagement bar wave + the harness console + the /models hero

The post-release session record: everything shipped after the v26.12.28
cut (that release's record: docs/HANDOFF-2026-12-28-concierge-tab-release.md).
All of this is LIVE (CI green + deployed + live-verified per section).

## 1. /harness — finalized + console-only

- **The PREVIEW banner fix (owner catch)**: "The registry below is a
  labeled sample until the Rootz harness writes a heartbeat" was static
  2026-11-26 copy — literally true when written, false once Rootz PRO
  devices write heartbeats (the dedicated route + the api heartbeat are
  LIVE; grep-verified `POST /v1/harness/agents/list` in
  rootmyandroid-api). Banner deleted; the FAQ answer + the sample notes
  reworded to the sync framing; the sync panel no longer says "Enter"
  the account number (the field is the account-entry-ruled readonly
  prefill). Commit 5386748.
- **Console-only rework (owner order: "everything AFTER 'The 8 GB
  reality' MUST be MOVED — the primary use of this page is as a UI/UX
  for interfacing with the connected/sync'd device")**: the quant
  explainers, the sample-fit table, "How sync works", the snapshot v1
  spec, the privacy trio, and the FAQ all MOVED to /models (the
  on-device AI reference page — adapted deixis, no duplication with its
  existing FAQ answers; the FAQPage JSON-LD rides the same array).
  /harness keeps: the registry + chat + relay check + the "8 GB reality"
  paragraph + the LIVE Resident budget panel + the closing CTA. The
  page shrank 57KB → 44.6KB. Commit aaf4863.
- **The harness diagnosis (live-verified)**: the owner's frozen registry
  = the phone was OFF (owner-confirmed); the app does NOT auto-start on
  boot or after a package replace (measured twice in one day: the APK
  replace at the release smoke killed the service at 02:51 UTC; the
  power cycle left it dead). RECOMMENDED, awaiting the android-lane GO:
  BOOT_COMPLETED + MY_PACKAGE_REPLACED receivers starting the existing
  foreground RelayService (apps/rootz). Web-lane honesty upgrades also
  queued: the stale-heartbeat panel, the chat pre-gate when the agent
  reads STOPPED, the corrected force-stop-and-relaunch recovery copy.
  The Sage-turn failure (~21:22, honestly uncharged) = the api lane's
  NanoGPT rail — a handoff note is owed there.

## 2. /models — the new hero, through the STANDARD MEDIA PROCESS

`https://media.rootmyandroid.com/img/hero-models.webp` — the SU superhero
presenting a holographic constellation of graded AI model cards (the
RAM-tier catalog visualized; distinct from the landing's hero-scan).
Process (the b235be3 hero-scan precedent, replicated exactly): the canon
prompt committed to the media repo (tools/assets/hero-models.txt) →
rendered on the MEDIA team's dedicated NanoGPT account ($0.0359, key
piped from the VM, guarded against the drained web-lane key) → OCR
text-free → 880×880 webp q84 → manifest row 116 → Pages Direct Upload
(07b74514) + zone purge → live md5 byte-match → the media repo pushed
(8ba9d59, merged the remote's disjoint boot-anim wave first) → the site
wired (models.astro src + alt). hero-su.webp stays live for its other
consumers (Base layout, Downloads).

## 3. THE ENGAGEMENT BAR (owner orders, quoted) — the night's main build

"EVERY PAGE **MUST ENCOURAGE USER ENGAGEMENT**" → the support widget
mounts on EVERY page (Base.astro imports support.ts site-wide — rule 4's
zero-JS exception list amended; the per-page imports dedupe harmlessly).
Then six refinement rounds, all live (each live-verified in the compiled
CSS + the JS bundle from the edge):

1. **The bar**: full window height, pinned flush right, always visible,
   minimized by default = the 3 agents (Hazel free / Sage GURU / The
   Elder GURU). Click = the drawer opens DIRECTLY on that agent.
   NO tabs or picker cards within the chat — the tab row, picker cards,
   text pill, and bubble toggle are all dead (support.ts surgery: the
   rail build + selectAgent/refreshAgentPick/showAgentPickHint
   retargeted; the guard test rewritten around the real ?supportid
   emailed-resume unpicked entry — the rail era's one signed-in
   unpicked path; RESUME_TOKEN_RE is 64-hex, test tokens must match).
2. **The refinement wave**: top-aligned agents + 1.75rem top padding +
   wider gaps + labels beneath each avatar; the RMA CONCIERGE wordmark
   (UPRIGHT stacked letters, top-down, never rotated); HIGH CONTRAST —
   the bar wears the brand green.
3. **Two default-state bugs the owner caught ("THAT IS WRONG!!")**: the
   drawer's closed translate left a 52px panel sliver on-screen (my
   right-offset math — translate must clear the bar offset) AND the
   latent `motion-reduce:translate-x-0` (from the 12-22 wave) pinned the
   panel OPEN for reduced-motion users. Both fixed: the drawer then
   went back to the FULL right edge because —
4. **"the sidebar must DISAPPEAR when the full panel opens"** (it was
   resting against the panel edge + the page scrollbar): rail.hidden on
   open, restored on close; the drawer reclaims right-0 +
   min(24rem,100vw); the body push matches.
5. **The drawer makeover**: the title ("24x7 Concierge" — "too boring")
   → the 24x7 badge + CONCIERGE wordmark; the ACTIVE-AGENT chip → 48px
   avatar on its own row, the NAME below it (smaller, NOT bold) + the
   agent's DESCRIPTION ("free support"/"GURU energy"); the × enlarged
   (2.1rem); the GURU balance "bland" → the tertiary-container energy
   pill (⚡ + GURU ENERGY + the verbatim balance, linking /guru).
6. **The green panel + WELLS AND PILLS** (owner: "use the same
   background color for the full panel that you used for the bar" +
   "use wells and pills appropriately to keep text visible"): the panel
   carries bg-accent; every direct-on-green surface re-themed — the
   status line/links/metas/guard-hint as on-accent pills; the notes/
   system messages/nudge/recovery/error/agent-state as dark page-bg
   wells; the panel's btn-primary as dark wells. The GURU pill keeps
   the tertiary-container PAIR (the owner's dark-mode illegibility
   catch — never on-tertiary ink over a translucent tint; the M3
   container pair flips correctly per theme).

AGENTS.md carries the full standing law (the HAZEL PERSONA LAW
supersession block, rewritten to the final form).

**Verification-methodology notes (measured)**: the support module builds
its DOM at runtime — curl never sees the widget; verify via the page's
script stub → the support chunk (the stub import is RELATIVE:
`./support.<hash>.js`, no `_astro/` prefix — extraction bugs bite) and
the compiled CSS in the page's stylesheet. The site's 404 handler
serves the homepage HTML with HTTP 200 — a "chunk" that greps as HTML is
a failed fetch, not the asset.

## 4. The parallel lane rode along

The ogImageAlt wave (a concurrent session: kernels/pricing/downloads/
terminal/account/audit/harness/guardian banner rewrites + the OG copy
rulings now in AGENTS.md's Web standing rules) pushed to master mid-wave;
web.yml's concurrency group cancelled my in-flight runs twice — the
combined tree deployed green on their runs. Always `git fetch` + check
`origin/master` before pushing during concurrent sessions.

## 5. Incidents + the new gate

- The support.test.ts create-never-observed flake hit TWICE more (the
  release-cut CI + the green-panel CI) — both the documented
  expected-undefined class, both cleared by rerun-failed-job. Count is
  now ~7 reds; the fresh-Window refactor stays THE queued real fix.
- **VIOLATIONS (w)**: three owner-caught UI defects shipped in one night
  (the default-open drawer sliver; the bar overlapping the ×; the
  illegible dark-mode GURU text) — the gate: verify the COMPUTED default
  states (closed / open / motion-reduce / dark-mode) before push, never
  just the class list.

## 6. Open items / next-session queue

1. **The app auto-start fix** (the harness diagnosis above) —
   BOOT_COMPLETED + MY_PACKAGE_REPLACED receivers in apps/rootz; needs
   the android-lane GO (a release-cut lane).
2. **The web harness honesty upgrades**: the stale-heartbeat panel, the
   chat pre-gate on STOPPED, the corrected relay recovery copy.
3. **The Sage-turn api handoff** (the NanoGPT failure evidence).
4. **The beacon-coverage decision**: the widget's engagement beacons
   (support_start, guru picks) ride window.rmaEvent — analytics.ts is
   NOT loaded on content pages, so the bar's engagement is unmeasured
   there. Shipping analytics.ts site-wide would close it — an owner
   call (it changes content-page analytics posture).
5. **The per-agent custom UI/UX** (owner note: "each agent will
   eventually get their own custom UI/UX") — the bar buttons are the
   seam; no design ruled yet.
6. The F-Droid bot append watch (26.12.25/26/27/28 all pending; index
   last deployed 2026-12-26T17:10Z), the 2027-01-07 analytics re-read,
   the support.test.ts fresh-Window refactor, the local-currency ruling.
