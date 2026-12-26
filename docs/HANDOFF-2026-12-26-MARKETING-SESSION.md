# HANDOFF — the 2026-12-26 MARKETING session: the review, the rulings, the ships, the resume point

For the next session after compaction. The owner's mission this session:
"MAXIMIZE OUR MARKETABILITY — we've been so focused on TECHNICAL
CAPABILITY but also need to SELL." Everything below is live state, not
plan. AGENTS.md carries the standing laws; this doc carries the session
record.

## 1. The review (what the platform looked like at session start)

The full review was delivered in-chat and the owner ruled on it
point-by-point. Ten findings: (1) homepage shows no prices (owner then
ruled: NO prices on the homepage — ever); (2) the Rootz page sells
architecture, not outcomes; (3) zero social proof but real, verifiable
proof exists; (4) the EOL/keep-your-phone-alive story is our strongest
emotional hook and buried; (5) 93% of /scan traffic is mobile and the
hero pitched them an impossible scan; (6) the Gurus are our best
engagement tool and invisible in homepage copy (owner corrected: GURUS
ARE NOT FREE — Sage + The Elder bill GURU energy per turn; the free
lanes are Hazel, human support, scans, guides; rooting help is $0.00
covered on ANY active plan); (7) GURU confusion at the money moment
(owner: "MOST PEOPLE WANT A PLAN THAT GETS THEIR DEVICE ROOTED ASAP");
(8) the Qustodio page compares features but not prices; (9) the promo
copy says "Ninety seconds" vs the 1:35–1:52 cuts; (10) DE is the
highest-ROI locale gap.

## 2. The fourteen rulings (all owner-ordered, verbatim where quoted)

1. NO prices on the homepage; /pricing stays header-linked (already
   live ×6) + an ATTRACTIVE media featured section with CUSTOM MEDIA
   links it.
2. Rootz page: outcome-first rewrite — "WE MUST sell SOLUTIONS to
   PROBLEMS"; security content = the trust layer, lower.
3. "Shipped in the open" trust strip at the money moments (open
   source · F-Droid listed · no trackers · 14-day money-back —
   verifiable facts only).
4. The EOL/anti-forced-upgrade story = a NEW homepage section with
   CUSTOM MEDIA — "EVERY NEW SECTION NEEDS CUSTOM MEDIA/GRAPHICS"
   (standing law). Art direction approved: the SU superhero breathing
   new life into an aging phone, shield going up, anti-e-waste.
5. MOBILE FUNNEL — "a phone can't scan itself": the hero adapts; the
   phone visitor's first-touch pitch = the app + Rootz, NEVER a scan
   they cannot run. Owner: "THIS WILL PROBABLY BE OUR BIGGEST WIN FOR
   TODAY."
6. Gurus homepage visibility ONLY with honest pay-per-use framing —
   never "free". The referral program (/rewards, free GURU credit)
   surfaces as a candidate.
7. PLANS LEAD at every money moment; GURU is the secondary purchase;
   every money moment carries the plain-English box: "Plans buy tool
   time. GURU buys AI thinking. Both prepaid, neither renews."
8. Qustodio price-comparison table (their prices fetched live,
   fetch-dated — the page's established sourcing pattern).
9. Social proof: real X posts + F-Droid reviews MAY be quoted with
   visible source attribution (never invented).
10. Rootz makeover = a LIVE ITERATION (build → owner review → refine).
11. Films re-record THIS WEEK — media team briefed
    (docs/HANDOFF-2026-12-26-MEDIA-FILM-RERECORD-IDEAS.md); they also
    own ALL graphics generation going forward ("when you need graphics,
    just utilize the MEDIA team").
12. DE localization IMMEDIATE ("we cannot be cheap or stingy — support
    as many locales as we show visitors for"); locale waves beyond DE
    are traffic-ordered (admin ask delivered).
13. Dedicated pages for the MOST POPULAR devices (Xiaomi/HyperOS
    named) — enrich top /device URLs + OS-family landing pages, full
    sitemap + sitewide interlinks; "our SEO better than anyone else —
    analyze our analytics and act accordingly."
14. LOCALIZATION IS ALWAYS CONSISTENT ACROSS OUR PLATFORMS (standing
    law, in AGENTS.md i18n section): the app gains de/zh/ru/ko to
    match the web set.

## 3. The ships (all CI-green + deployed + live-verified)

| commit | ship |
| ------ | ---- |
| 2ed34ad | AGENTS.md compressed 5,041→927 lines (operational core only); the complete verbatim archive at docs/AGENTS-ARCHIVE-2026-12-26.md |
| 382afe2 | the film re-record handoff to the media team |
| 5c36774 | the 14-ruling mission block synced into AGENTS.md |
| f9d8fb7 | the handoff completed for immediate media start (EOL art direction + commissions) |
| 8acdde2 | **DE localization live**: 11 dict sections typed `typeof en` (informal du, mirroring the es-tú precedent), 8 route wrappers, i18n.ts + astro.config.mjs registration; /de/ + all 8 routes 200 with German copy; hreflang="de" emitted on en |
| 36b5f98 | the banned word "subscribe" out of the en home FAQ ("buy a plan"); the admin handoff (locale + device demand + GSC asks) |
| 0378fe8 | **THE MOBILE-ADAPTIVE HERO live**: phone visitors get "Download the app" + Meet Rootz as the primary pitch; the browser scan demoted to an honest "On a desktop?" secondary; CSS-only `[@media(hover:none)_and_(pointer:coarse)]` variant swap (zero new JS — compiled rules verified in the deployed CSS); mobile_hero_view beacon (+4 tests; 451/451); new hero keys ×7 locales |
| b663528 | **ROOTZ PASS 1 live**: outcome-first hero lede ("Stock Android decides what you may see: Rootz shows you…"), the nine free tools each name the annoyance they kill, the AI cards lead with what you can ask; security material intact below as the trust layer; ×7 locales |

## 4. The handoffs delivered this session

- **MEDIA team** (docs/HANDOFF-2026-12-26-MEDIA-FILM-RERECORD-IDEAS.md):
  the film-by-film outcome-first reframes, the EOL fourth-film idea, the
  mobile-funnel end-card, the copy-exit options for the "Ninety
  seconds" line (recommend duration-agnostic), the approved EOL art
  direction, and the standing art pipeline (they generate; everything
  at media.rootmyandroid.com; zero media bytes in the open-source repo).
- **ADMIN lane** (docs/HANDOFF-2026-12-26-ADMIN-locale-device-demand.md):
  the visitor-locale distribution (orders the locale waves beyond DE),
  the device-page demand table (orders the dedicated device pages), and
  the GSC wiring coordination (owner provides the property + token;
  admin places the DNS TXT).

## 5. The resume point (exactly where we left off)

**ROOTZ PASS 1 IS LIVE AND AWAITING THE OWNER'S LIVE REVIEW.** Collect
their reaction to https://rootmyandroid.com/rootz (and /de/rootz etc.)
— pass 2 refines per their feedback (candidates: the PRO section copy,
the two-agents + capability-status sections possibly condensing, the
labels explainer placement). Then the remaining marketing wave, in
order:

1. Trust strip at the money moments (verifiable facts only).
2. Qustodio price-comparison table (live fetch of their pricing,
   fetch-dated).
3. EOL homepage section — BLOCKED on the media team's art (direction
   approved; the same visual story pairs with their fourth film).
4. Media featured section (custom art via the media team; section
   design = web lane + owner review).
5. Gurus pay-per-use visibility + the /rewards referral surfacing.
6. Dedicated device pages + OS-family landing pages — BLOCKED on the
   admin demand tables (HyperOS first per the owner).
7. App locales de/zh/ru/ko (the platform-consistency law) — 585 keys
   each, jest gates, riding the app release train.

Standing constraints that bind all of it: no prices on the homepage;
every new section ships custom media; Gurus never "free"; plans lead;
the money-style laws (explicit decimals, LITE/PRO caps, banned words);
zero-JS content pages; the space-swallow + readability + styling gates;
one task = one commit + push; zero-code pushes stay CI-silent.

## 6. Gates + verification receipts (this session's law re-lessons)

- astro check is verified by the ANSI-STRIPPED summary line ("0 errors")
  — a raw grep for "error ts" false-negatives through ANSI codes, and
  an exit code behind a `| tail` pipe reads tail's status, not the
  check's (both traps hit and caught this session).
- Run gates from apps/web — a root-directory `astro check` produces a
  bogus 90-error summary (wrong context).
- The dict-swap scripts: values ending in double quotes (apostrophe
  content) terminate at `",` not `',` — a quote-blind terminator regex
  eats the NEXT key (cost: two heroDownload restorations, both caught
  by the typeof-en gate before any push).
- Live probes need `curl -L` (the canonical 301) and the compiled-CSS
  grep needs minified spacing (`pointer:coarse`, no space).

## 7. CONTINUATION (same day, post-compaction) — the wave completed + THE ROOTZ SIGNING INCIDENT + v26.12.26

Read §5 first — everything queued there SHIPPED this session, all
CI-green + deployed + live-verified:

| commit | ship |
| ------ | ---- |
| 3dfd4a4 | the "Shipped in the open" TRUST STRIP — open source / F-Droid listed / no third-party trackers / 14-day money-back, verifiable facts only, zero-JS component on all 5 money moments (/pricing, /rootz, /guardian-angel, /guru, /account) ×7 locales |
| 60dd5e9 | the QUSTODIO PRICE TABLE on /Qustodio — Basic $59.95/yr + Complete $104.95/yr (US rates fetched live from qustodio.com/en/premium/ on 2026-12-26 via the namecheap runner — the workstation's CDN geo serves CA$; fetch-dated in the fine print) beside GA LITE $5.00/30d + PRO $30.00/365d |
| 5b2b7d1 | the RESIDENT GURUS homepage section — pay-per-use framing (NEVER "free"), rooting covered $0.00 on any active plan, the free lanes named free + the /rewards referral-credit line; canon GURU bolt art (existing commission — the new-section media law satisfied) |
| ea00681 | the PLANS-vs-GURU box, owner verbatim: "Plans buy tool time. GURU buys AI thinking. Both prepaid, neither renews." — all 5 money moments ×7 locales |

**THE ROOTZ DEBUG-KEY INCIDENT (owner-caught; closed end-to-end same
day):** the rolling rootz.apk had been per-machine debug-signed by
workflow design since 11-11; the installer (11-27) pinned the machine's
debug cert instead of minting a real signer; the 12-18 runner move
minted a fresh debug key (12-21 03:12 GMT) and the button refused every
download for 5 days — through both first sales (one $2.00 LITE refunded,
receipt in the admin handoff). THE AUDIT: every main-app APK (17/19/22/
25, rolling, Guardian) + the namecheap upload keystore verified
1c59c433… (the F-Droid identity — the key DID ride the migration as a
12-19 copy; only rootz was ever wrong). THE FIX (all owner-ordered):
rootz signs with the SAME upload key (8ebeae9 — no new keystore, no
re-pin-to-debug); the served APK republished + cert-verified; THE CERT
GATE on 4-of-4 APK workflows, falsifiably proven by a deliberate
wrong-pin dispatch that DIED at the gate (52001261873 — publish never
executed); VIOLATIONS (o) + the build-skill law ("no cert → FAIL, never
grab-and-publish"); the admin handoff + reconciliation
(docs/HANDOFF-2026-12-26-ADMIN-rootz-installer-incident.md — user
briefing, the uninstall+re-pair truth table, the Hazel rider). **App
release v26.12.26 CUT + LIVE (01bb1dd → run 52002884483 green, both
APKs gate-verified in-pipeline) — carries the pin bump; the one-tap
button heals on this build.** F-Droid: the tag is the whole delivery
(bot watch, tripwire check-fdroid-public.mjs).

Operational rulings this segment: **the original first-leg credential
store is DEAD AND GONE (owner, verbatim — never mention it again); the
credential pair is apecsdev + the namecheap runner** (rule 11 updated;
the VT key pair needs re-mirroring at the next review-lane touch). The
upload keystore's verified copies: runner secrets + apecsdev.

RESUME POINT (updated): Rootz pass 1 live — collect the owner's review,
run pass 2. Then the blocked items: EOL section + media featured
(media team's art), device pages (admin demand tables), app locales
de/zh/ru/ko (the platform-consistency law). Watch: the F-Droid bot
append for 26.12.26 → buildserver compare → index tripwire; the
2027-01-07 analytics re-read (mobile_hero_view before/after + the
funnel beacons).

## 8. The dead-air fix, web half (late continuation — the admin board split executed)

The admin lane's handoffs (their repo: HANDOFF-2026-12-26-web-dead-air-fix.md
+ api-web-dead-air-v2.md; the board: API builds the nudge · WEB the guard +
rendering · ADMIN the Support Center chip): our half SHIPPED as f763530
(re-landed after the storm-window revert cycle, see VIOLATIONS (p)) + the
test-hardening rider 517feba — CI 52016311768 green, deployed, live-verified
in support.BnQXlxdB.js + the CSS rule. The build: the unpicked TAB-1 send
posts the question (agent_lane both paths, no turn — the button was
previously outright DISABLED unpicked, so typed questions could not even
post); the picker guard (chip on typing, chip+scroll on send, never blocks);
the system-nudge rendering (sender:'system' author class, no avatar/name,
verbatim api copy, pick buttons via renderChoices, support-msg-nudge marker);
sender union + 'system'. DORMANT until the api half ships — contract-locked
to v2 §2. Test lessons logged: the poll-chain zombie kill (new widget tests
end through startNewChat) + the 23-wait hardening sweep (every bare
vi.waitFor → explicit 20 s). The reply doc:
docs/HANDOFF-REPLY-2026-12-26-dead-air-web-half.md.
