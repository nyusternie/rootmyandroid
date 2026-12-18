# HANDOFF — Droid Skills: the F-Droid review skill

**To:** the Droid Skills team (repo `/Workspace/hos/droid-skills`, site
https://droidskills.dev)
**From:** the Root My Android review workstream (this repo)
**Date:** 2026-12-18
**Ask:** publish one new skill, `fdroid-review`, as the fifth entry on the
shelf. Everything needed is in this document: the complete skill file, the
three companion edits, the compliance notes, and the verification record.

---

## 1. Why this skill belongs on droidskills.dev

The site's product is "verified, dated corrections to stale model knowledge"
for Android agents. An F-Droid review is exactly a place where an agent's
model knowledge is stale and the cost is public: a confident sentence about
an anti-feature label, a green pipeline mistaken for acceptance, or a
"clean" VirusTotal row that was never a verdict, and the review is retracted
by a maintainer in front of everyone.

This skill is that knowledge, written as procedure plus corrections. It is
standalone: an agent that fetches only this file can review an MR end to end.
It names no project of ours (your CONTRIBUTING rule), links nothing (sources
are plain text), and every time-sensitive claim carries its date.

The underlying workstream has run this procedure on real submissions
between 2026-11-21 and 2026-12-10: one was merged by the maintainers 52
minutes after the review, and the workstream's own app was merged 56
minutes after a test-request note. The precedents below are those rounds,
not theory.

---

## 2. The skill file — save verbatim as

`apps/web/src/content/skills/fdroid-review.md`

```markdown
---
name: fdroid-review
description: Use when a task involves reviewing an F-Droid app submission or an fdroiddata merge request — choosing a candidate, verifying the built artifact and its signer, testing on a device, checking permissions and network use, obtaining a VirusTotal scan, and writing the official review report. Corrects the assumptions that turn a review into a retraction, with dated precedents.
summary: Review an F-Droid app submission end to end — artifact, signer, permissions, network, device test, VirusTotal, and the official report template.
title: F-Droid review — testing a submitted app
published: 2026-12-18
order: 5
---

# F-Droid review — testing a submitted app

An F-Droid review is evidence for the maintainer, not a verdict. The
reviewer installs the exact binary the merge request built, exercises the
described features, reads the permissions and the network use, scans the
file, and answers the official template row by row. The maintainer decides
labels and merges. Everything below is in service of that division of
labour.

## What you might be wrong about

1. **"A green pipeline means the MR will be accepted."** No. The pipeline
   gates the build; the merge-request template gates acceptance. A new-app
   MR with all nine jobs green was closed with "Merge Request template is
   not followed" (2026-11-21, fdroiddata MR 58356). Read the template
   before writing anything.
2. **"`INFO: Ignoring gzip file archive at <path>` means fdroidserver skips
   it by itself."** That line is the scanignore match being logged. Remove
   the entry and it becomes `ERROR: Found gzip file archive at <path>` —
   reproduced 2026-11-23: 0 `ERROR:` lines with the entries, 2 without.
3. **"`undetected` on VirusTotal means clean."** It means no verdict. Quote
   the counters verbatim — `malicious=0 suspicious=0 harmless=0
   undetected=N timeout=N` — and say "N detections of M engines". The
   `undetected` engines returned no verdict, not an explicit `harmless`.
4. **"The APK in the pipeline is the one to test."** There can be several.
   `tmp/binaries/*.binary.apk` is the reference build. When the recipe has
   no `AllowedAPKSigningKeys`, the F-Droid-signed build lands in
   `tmp/signed/*.signed.apk` — test the reference binary and compare its
   signer with the recipe (2026-12-03, P15).
5. **"One artifact, one APK."** ABI splits are common. Match the device's
   `ro.product.cpu.abilist` against each APK's `native-code` before
   installing (2026-12-03, P17: three signed APKs, one per ABI).
6. **"`uiautomator` bounds are tap targets."** For canvas and WebView apps
   the accessibility bounds collapse or lie — nodes reported at
   `[136,77][136,77]`, taps at the listed coordinates do nothing. Drive
   with keyboard events (DPAD/ENTER) and read the app's own key bindings
   from the upstream source at the recipe's commit (2026-12-09, P20).
7. **"If I cannot reproduce it, it is a bug."** Not until a person confirms
   it. Hand the flow to the owner, then verify the output yourself
   (2026-12-10, P21: an injected swipe lost the stroke, a hand-drawn one
   saved — 14,973 of 76,800 sampled pixels changed).
8. **"The export is missing."** System document pickers can expose no
   file-name field and no Save button to accessibility. Ask the owner to
   save, then pull the file and read its bytes (2026-12-10, P22: the owner
   wrote both the CSV and the JSON in one minute).
9. **"`TetheredNet` applies to a self-hosted server."** It does not — a
   user-configured endpoint is not, by itself, a finding (2026-11-22,
   maintainer note 4294629299, after a retraction).
10. **"No `INTERNET` permission still needs a capture."** Without the
    permission the app cannot open a connection; say so and skip the
    capture. With it, start PCAPdroid before the first launch — `ss`
    samples and `strings` on the binary are not a network check.

## Pick a candidate

- Pool: merge requests labelled `review-requested`, fewest notes first.
- "No outside review" means no non-maintainer comment: check the authors'
  project membership, not the note count alone.
- Prefer apps you can exercise offline: no server sign-in on first launch,
  no companion hardware, no external account. A green pipeline is not a
  candidate filter — the device test is. A candidate that demands a server
  account on its welcome screen cannot be reviewed for offline behaviour.

## The artifact

- Fetch the exact binary from the MR's `fdroid build` job (pipeline
  artifacts, `tmp/binaries/`, else `tmp/signed/`).
- `sha256sum` it; `apksigner verify --print-certs` and compare the SHA-256
  with the recipe's `AllowedAPKSigningKeys`.
- Record: package, versionName and versionCode, minSdk, targetSdk, size,
  locale count, `native-code`.

## Static pass

`aapt2 dump badging` (or `apkanalyzer`) for permissions and features. Flag
`INTERNET`, `QUERY_ALL_PACKAGES`, `REQUEST_INSTALL_PACKAGES`, storage,
`MANAGE_MEDIA`, `SYSTEM_ALERT_WINDOW` — quote what the manifest declares,
never a memory of what an app "usually" asks. Read the MR's Reports tab
(the codequality artifact): every warning is fixed or explicitly deferred
with a reason.

## Device test

- Install the reference binary. Grant or deny runtime permissions
  deliberately — the Permissions row asks whether the app works without
  them.
- Exercise every function the description promises. Where an output leaves
  the app (a file, an export, a saved image), pull it and read the bytes:
  the saved artifact is the evidence, not the screen.
- Long presses: `input motionevent DOWN/UP`, not `input swipe` with
  identical coordinates. Canvas and WebView apps: keyboard events, or
  screenshots hashed between steps.
- Crash sweep: `logcat -d`, filter `FATAL EXCEPTION` and `ANR in` by
  package — one unrelated app's crash in the same buffer is not this app's.
- Network (only when `INTERNET` is declared): PCAPdroid started before the
  first launch, capture filtered by the app; "No matches" is reported as
  zero connections, not as a failure.

## VirusTotal

Look up the sha256. On 404, upload the sample and poll the analysis. Quote
the counters verbatim. An "unknown to VirusTotal" row is acceptable only
when there is no sample (hash-only input).

## The report

Use the official tester template verbatim — Basic Function, Policy
Compliance, Permissions, Network Connections, Language Support, Security
Scan — and answer every row. Evidence only: file paths, hashes, screen
text, capture rows, note numbers. Never a policy verdict, never a label,
never meta-commentary about the reviewer. Close with the tested binary's
sha256, its signer, the version, the device, and what was not exercised.

## When you cannot drive it

Hand the step to the owner: numbered single actions, the highest-value step
first, and what to report back. Verify the result yourself — the file
bytes, the QR decode, the saved image — and record both the observation
and the resolution. A review note never contains a request: it discusses
the app and nothing else.

## Sources (plain text, dated)

- f-droid.org/docs/Inclusion_Policy — read 2026-12-18.
- f-droid.org/docs/Submitting_to_F-Droid_Quick_Start_Guide — read 2026-12-18.
- gitlab.com/fdroid/wiki/-/wikis/Tips-for-fdroiddata-contributors/Reviewing-new-apps — read 2026-12-18.
- gitlab.com/fdroid/fdroiddata/-/blob/master/.gitlab/merge_request_templates/Default.md — read 2026-12-18.
- The dated precedents above are the reviewer's own rounds, 2026-11-21 to
  2026-12-10; each names its public note or MR number so it can be checked.
```

---

## 3. The three companion edits

### 3a. `apps/web/public/SKILL.md` — add to the directory (after security-audit)

```markdown
### fdroid-review — [F-Droid review — testing a submitted app](https://droidskills.dev/fdroid-review/SKILL.md)

> **Use when** a task involves reviewing an F-Droid app submission or an fdroiddata merge request — choosing a candidate, verifying the built artifact and its signer, testing on a device, checking permissions and network use, obtaining a VirusTotal scan, and writing the official review report. Corrects the assumptions that turn a review into a retraction, with dated precedents.

Artifact, signer, permissions, device test, VirusTotal, and the official
template. Evidence only — no verdicts, no requests. Verified 2026-12-18.

Human page: `https://droidskills.dev/fdroid-review/` · Published 2026-12-18.
```

### 3b. `apps/web/public/llms.txt` — add under `## Skills`

```markdown
- [F-Droid review](https://droidskills.dev/fdroid-review/SKILL.md): review an app submission — artifact, signer, permissions, device test, VirusTotal, the official report.
```

### 3c. `apps/web/public/_headers` — add the content-type line

```
/fdroid-review/SKILL.md
  content-type: text/markdown; charset=utf-8
```

---

## 4. Compliance with your CONTRIBUTING rules

| rule | how this file complies |
|---|---|
| No external links in site content | every source is plain text; the only URLs in the skill body are the F-Droid docs and GitLab paths, unlinked |
| No sibling naming | the skill names no project of ours; it speaks only about F-Droid and its own precedents |
| Versions by number | no dessert codenames; Android versions appear only as `minSdk`/`targetSdk` integers |
| Dated facts | each correction carries a date; the sources block carries retrieval dates (2026-12-18) |
| Corrections first | the first section is "What you might be wrong about", ten dated corrections |
| Standalone | an agent that fetches only this file can run a review; nothing links to another skill |
| MIT | the text is offered under your repository's MIT terms (see §6) |

One deviation to note: your existing skills are 40–76 lines; this one is
longer because a review is a procedure with a report format. If you prefer
it split, the natural seam is "corrections" (a short skill) and "the
review workflow" (a second), but the single file is what an agent needs at
the moment it is asked to review.

---

## 5. Verification record

The four governing sources were fetched on 2026-12-18 and returned HTTP 200:

- https://f-droid.org/docs/Inclusion_Policy/
- https://f-droid.org/docs/Submitting_to_F-Droid_Quick_Start_Guide/
- https://gitlab.com/fdroid/wiki/-/wikis/Tips-for-fdroiddata-contributors/Reviewing-new-apps
- https://gitlab.com/fdroid/fdroiddata/-/blob/master/.gitlab/merge_request_templates/Default.md

The dated precedents are public and checkable:

| date | precedent | public reference |
|---|---|---|
| 2026-11-21 | green pipeline, closed for the template | fdroiddata MR 58356 |
| 2026-11-22 | TetheredNet retraction | note 4294629299 |
| 2026-11-23 | scanignore `INFO:` line is the match | local reproduction, 0 vs 2 `ERROR:` |
| 2026-12-03 | signed-build fallback (P15), ABI splits (P17) | review rounds |
| 2026-12-09 | canvas/WebView bounds (P20) | review round |
| 2026-12-10 | owner-confirmed behaviour (P21), picker save (P22) | review rounds |

What is deliberately **not** in the file: any claim about a specific app's
policies, any anti-feature label, any review verdict, and any request to an
author. Those are the failure modes the skill exists to prevent.

---

## 6. License and attribution

The skill text is contributed under the Droid Skills repository's MIT
license, "Copyright (c) 2026 APECS Dev", matching every other skill file in
the repo. No attribution line is required in the skill body; if you want
one in `HANDOFF.md` or the commit, "contributed from the Root My Android
review workstream" is accurate and sufficient.

---

## 7. Maintenance after publication

- **Canonical for agents:** `https://droidskills.dev/fdroid-review/SKILL.md`.
  Once it is live, the workstream here will point its own skill suite at
  that URL and pull it when a review starts — the published file becomes
  the reference, this repo keeps the operational detail (rounds, pitfalls,
  tool scripts).
- **Updates:** corrections arrive as normal MRs against your repo, each
  carrying a new date and its evidence. A correction that changes a
  precedent's meaning should update the date on that item only; facts not
  re-checked keep their old dates.
- **No drift:** the two copies diverge only in detail the published file
  deliberately omits (device-specific tricks, local tooling). If a
  divergence ever changes a published claim, the MR comes first and the
  local copy follows.

---

## 8. What we ask for

1. Publish `fdroid-review` with the four files above.
2. Reply with the live URL; we will verify the served SKILL.md matches the
   file in §2 byte-for-byte (frontmatter included) and start pulling it.
3. If the scope decision goes the other way, say which seam you prefer and
   we will resubmit in that shape.
