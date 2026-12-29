# HANDOFF — the 2026-12-29 late continuation: the username sweep, the never-fail deliveries, the homepage wave, the SET-21311 delivery

**Lane:** web + app (this repo) · **Date:** 2026-12-29 (late) ·
**Master at close:** 268e331 · **Prior session record:**
docs/HANDOFF-2026-12-29-SESSION-END.md + docs/HANDOFF-2026-12-29-GATES-AND-RAIL-REFINEMENTS.md

---

## 1. The username sweep (owner order, rule 15a now standing law)

The owner's order: NO USERNAMES on the public record — handles in
committed files can trigger platform alerts/mentions when pushed.

- **The maintainer handle** → "the maintainer" across 22 files (AGENTS,
  the Play metadata yml comment, the archive, 12 handoffs, VIOLATIONS,
  the four F-Droid gate tools). Roles, rulings, quotes, timestamps,
  and facts stay; only the handle goes.
- **The reference-app handle** → "the reference app" / `app.reference`
  across 37 files (the F-Droid plan/checklist/handoffs, the recipe +
  gradle + metro + workflow comments, the device-capture du fixtures,
  the audit-page demo chip → "Edge", the stale fork name in the
  submission skill → neutralized).
- **Rule 15a** registered in AGENTS Hard rules: third-party
  people-handles never appear in tracked files OR commit messages —
  grep the tree before any push that quotes platform activity.
- Honest caveat (on record): ONE pre-order commit message carries the
  maintainer handle; pushed messages are immutable without a history
  rewrite (not done — no force-push on master). It was plain text,
  never an @-mention.

## 2. The never-fail handoff — reviewed, our halves shipped

**Source:** the admin lane's
`docs/HANDOFF-2026-12-28-guru-lane-never-fail.md` (in THEIR repo —
five owner rulings from the 24h conversation review). Review verdict:
sound, consistent with our standing laws (never-no-CTA, register-safe
copy, the no-payment-links ruling all hold).

**Shipped on us (both CI green, live-verified):**

- **§3.1 the ticking timer** (`6701ad6`): the pending Guru row shows a
  VISIBLE per-second count on both surfaces — the widget's ticking
  span inside `.support-thinking` (a bare span inheriting the
  existing token pair, zero new CSS) and the app Concierge's
  `tickTs`-driven "… Ns" row. The web interval self-limits
  (isConnected check) and clears on every row teardown + the
  startNewChat kill — never a bare-interval zombie (the support.test
  flake class). New test: count appears → advances → dies with the
  kill.
- **§5 the GURU activity surface on /account** (`d6a4071`): the
  balance card gains the activity panel — `POST /v1/guru` (the same
  statement wire the app's GURU History screen consumes) renders the
  20 most recent ledger rows: localized label + signed 6-decimal
  delta + locale-neutral stamp + balance after; µGURU strings
  verbatim, never `Number()`. Parser = `src/lib/guru-statement.ts`
  (the app parser's web twin, 5-case mirrored suite). Row labels ×7
  locale dicts reusing the app's canonical translations
  (platform-consistency law). Fail-closed. This is the KB #13
  "view their activity history on the appropriate screen" pointer's
  landing — the riding ask is CLOSED on web.
- **Already shipped earlier (verified during the review):** the §1/§4
  render halves were ALREADY built — the widget's choices wire
  (`kind 'nav'|'reply'|'guru'` + route, support.ts:106) renders the
  api's CTA buttons the day the api emits them, and the app's
  `navTargetOf` routing table (concierge.ts:431, owner-confirmed
  2026-12-28) maps nav choices to native intents with the website
  guidance sheet for payment surfaces — the v1 no-payment-links law
  held while satisfying "native intents, never a URL."

**Still the API LANE's (the owner is following up):** §1's failure-row
emission with both acquisition CTAs, §2's account-state injection,
§3.2's 90-second hard cap + provider fallback + the retry copy, §4's
choice-catalog expansion + KB prompt teaching.

**Reply delivered:** docs/HANDOFF-2026-12-29-REPLY-never-fail-halves.md
(the admin lane's verification pass covers our two builds).

## 3. The homepage wave (`82ab71d`, CI green after the known-flake rerun)

- **/rooting → /how-to** (owner order): the page file renamed with its
  history preserved; one-way 301s added to `_redirects` for /rooting +
  the spoken aliases **/howto** and **/how** (both slash forms; the
  /rooted→/rootz pattern); every internal link retargeted (the
  homepage why-section CTA, the /why page, llms.txt, the app-detail
  related links). The page's title/description/schema unchanged (it
  keeps the rooting-explainer job).
- **Two new sections right after the hero** (owner-named): "Why Root?"
  → /why (art: the canon Superman-cape render,
  media /img/brand/hero-superman.webp — previously unused) and
  "How to Root?" → /how-to (art: the rooted-android hero,
  media /img/hero.webp — the target page's own art; the section
  previews the guide it links to). NEW-SECTION law satisfied — custom
  media on both, zero new repo bytes. Both sections ship complete in
  all seven locales (LOCKSTEP; dict keys `whyRoot*`/`howRoot*`).
- **The promo film moved** to sit just before the FAQ — `data-rma-video`
  rides the mount itself, so the five funnel beacons
  (play/25/50/75/complete) are position-independent.
- Live-verified: both H2s render, the film precedes the FAQ,
  /how-to serves 200 (the 308 = Pages' trailing-slash normalization),
  all three aliases 301.

## 4. The SET-21311 screenshots — reviewed + delivered (`268e331`)

**Source:** the media lane's handoff
(their repo, commit 9d8c7f4) — the owner-approved captioned 8
("THAT'S ALL 100% PERFECT").

**Review (every claim verified from the staging copies):**

| check | result |
|---|---|
| 8/8 md5s vs the approved table | byte-identical |
| dims + profile | 1080×1920 RGB, no ICC/EXIF (PIL metadata) |
| captions (headline + subline) | OCR-read |
| the 1.330457 GURU balance (frame 06) | OCR-visible |
| account-number/invite sweep | 0 hits across all 8 |
| the banned QR frame / 06b | absent from the set |

**Delivery:** the fastlane tree (the F-Droid buildserver's import
source AND the Play hand-upload source) now carries exactly the
approved 8 — whole-directory replace per their §5; nothing else
touched (no icon, no descriptions, no changelogs). **CI-silent by
design:** `fastlane/**` rides web.yml's paths-ignore and all five
workflows were verified silent pre-push — the push triggered no run.

**Deviation reported:** their handoff said the delivery goes "on the
release branch the release lane is preparing" — no release branch
exists; delivered to master instead (correct-before-the-next-tag).
The `apps/android/metadata` mirror LEFT AS-IS (it holds the raw SSOT;
their handoff allows "leave it").

**Their §5.2 caveat (the release lane's duty):** F-Droid's repo dir
never deletes a screenshot it already serves — the six de-named old
frames (incl. the banned QR one) may persist on the f-droid.org page
until their NEXT BUILD imports this tree; re-check the page after
the next tag.

## 5. CI state at close

- The homepage wave's first run (52617422196) went red on the KNOWN
  guided-install create-never-observed flake (our local suite was
  473/473 green; the test untouched by the wave) — the documented
  interim (rerun) cleared it green in 3m34s. The fresh-Window
  refactor stays THE queued real fix.
- Full suite: **473/473** (+7 tonight: the §3.1 timer test, the §5
  activity test, the 5 parser cases) · astro check 0 errors ·
  styling + pinned gates green.
- One push rejection handled mid-session: the owner's own rules
  commits (7e77437 + revert) moved master; rebased clean, the
  handle-law verified intact post-rebase.

## 6. Open items registered in the queue

The API lane's never-fail halves · the F-Droid old-frame re-check
after the next build · the media repo's capture-wave handoff
correction (its fdroiddata "verified live" + "owner-ruled exception
class" claims are pre-incident FALSE — owner-ruled delivery) · the
release cut (awaits the ADMIN team + the owner's GO — the
screenshots piece is DONE on our side).
