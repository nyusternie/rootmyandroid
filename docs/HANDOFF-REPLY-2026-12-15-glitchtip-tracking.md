// docs/HANDOFF-REPLY-2026-12-15-glitchtip-tracking.md — the monorepo team's
// review of the admin session's GlitchTip handoff
// (/Workspace/hos/rootmyandroid-admin/HANDOFF-2026-12-15-glitchtip-
// tracking.md). Every checkable claim was re-verified 2026-12-15: the
// f-droid.org Anti-Features quotes (live page, verbatim), our own listing
// (fdroiddata metadata), the licenses (sentry-java MIT "Copyright (c)
// 2019 Sentry"; GlitchTip MIT "Copyright (c) 2023 David Burke" — both
// fetched from source), glitchtip.com's "compatible with Sentry client
// SDKs" (verbatim), and the monorepo's zero-Sentry state (the only grep
// hits are FsEntry/entries false-friends). Rule 9: nothing was written to
// the admin or api repos.

# VERDICT

Posture A is the right pick and the policy analysis is honest — the
opt-in exemption quote is verbatim on the live Anti-Features page, and
"Tracking is the ONE anti-feature that HIDES apps from default
listings" is correct. The admin/ops lane split is right. Three
substantive corrections/risks below, none of which change the posture.

# CORRECTION 1 — "DSN never in git" BREAKS THE FDROID BYTE-COMPARE

F-Droid's buildserver builds the fdroid flavor from public source with
ZERO access to our CI secrets; our `Binaries:` reference APK is built
on our runner WITH the secret. If the fdroid flavor's DSN comes from a
CI-only gradle property, the two builds differ in bytes and the
fdroiddata pipeline fails at the byte comparison (the gate that
rejected nothing less than byte-identity for our whole app). The
resolution is your own fact F4: a DSN is public-by-design,
submit-only. For the fdroid flavor the DSN MUST be a public constant
in source (the appstore flavor may keep a CI-secret DSN — only the
fdroid flavor is byte-compared). Recommended: commit the fdroid DSN as
a plain constant with a comment citing F4 — the same call as the
PayPal public client ID. Alternatively the app fetches its DSN at
runtime from an API endpoint — but that adds an availability
dependency for telemetry and buys nothing, since the fdroid DSN must
be public anyway.

# CORRECTION 2 — OUR OWN TRACKER SCANNER WILL FLAG OUR OWN APP

Verified against our live mirror: **Exodus tracker id 447 is
"Sentry"**. The tracker scan we shipped 2026-12-10 matches
code_signature regexes over defined classes — the moment
`io.sentry:sentry-android` embeds in the APK, our own Device →
Tracker scan will list "Sentry" on com.rootmyandroid. That is the
tool being honest (it reports code presence, not consent posture), but:
(a) the owner should know before it surprises them; (b) the scan
results copy may want a nuance for our own opt-in reporter; (c) anyone
running Exodus's own analysis on our APK will see the same hit. Not a
blocker — a known consequence to accept in writing.

# CORRECTION 3 — THE OSMAND PRECEDENT IS STALE, AND THE TRUTH IS BETTER

Checked fdroiddata: current OsmAnd metadata carries ONLY NonFreeAssets
+ NonFreeNet — **no Tracking tag**. The Tracking antifeature rides
OsmAnd's ancient 2012-era per-version entries. So the "OsmAnd carries
it today" line is wrong — and the correction STRENGTHENS posture A:
the live precedent is that OsmAnd lost the tag by making the behavior
opt-in, exactly the path we are taking.

# RISKS TO ACCEPT EXPLICITLY (owner call, not blockers)

1. **The tag decision is fdroiddata's, not ours.** The opt-in
   exemption is policy text; maintainers apply it. Their build log
   will print "Detected: Sentry" (their scanner uses the same Exodus
   DB). Plan: ship telemetry in its OWN release version, and when the
   checkupdates bot appends it, add a short maintainer note citing the
   exemption + consent gating (the established fdroid MR lane). Low
   risk — the exemption is explicit — but it is not zero-touch.
2. **Proof of consent should be a network capture, not a code
   argument.** The fdroid-review discipline applies to our own app
   now: PCAPdroid BEFORE opt-in → 0 packets to the DSN host; after
   opt-in → envelopes only. Strongest implementation: the SDK is NOT
   INITIALIZED at all before consent (nothing can leak what never
   inits — stronger than beforeSend scrubbing), + jest coverage of the
   consent gate + gate-10 for the new sheet/toggle UI.
3. **Version pinning**: sentry-android's 9.x line is in alpha on
   mavenCentral (latest tag 9.0.0-alpha.1) — pin the stable 8.x line
   exactly (rule 8). The SDK ships its own R8 consumer rules, so our
   R8 setup needs no changes.

# LANE NOTES (accepted as-specified)

- **Web lane (follow-up, not this build):** the crash SDK ships ONLY
  on the app pages — the analytics beacon's exact page set. Hard rule
  4 (zero-JS content pages) is untouched, and pages with no
  JavaScript cannot throw client errors anyway, so app-page scoping is
  both rule-compliant AND complete coverage. The same-origin tunnel +
  vendored bundle follow the admin's verified pattern; the tunnel
  route is the api lane's (rule 9 — their side).
- **API worker lane:** `@sentry/cloudflare` gated on the one-time
  smoke test — agreed; that lane is theirs end to end.
- **What we need from ops before the app build can finish:** the
  minted DSN(s) + the environment/release tag scheme. The consent
  surface + gated init + scrubbing config can be built and
  DSN-independent ahead of that.

# BUILD ORDER (this lane's proposal)

1. Ops mints the app project + DSN in the existing org (their §5).
2. App: consent surface (first-run ConfirmSheet + Settings toggle +
   privacy-policy link) + gated init + beforeSend scrubbing + jest +
   gate-10 + the pre-consent PCAP proof on a real device.
3. Release train: one version bump carrying telemetry (rule 10), the
   fdroid note ready for the metadata lane.
4. Web + api lanes afterward, per their own gates.
