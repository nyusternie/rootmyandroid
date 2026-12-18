---
name: fdroid-review
description: F-Droid community review of other people's fdroiddata merge requests — pool selection, MR artifact verification, device testing with PCAPdroid, the official report template, and the policy rules that must never be asserted. Use for ANY "review an F-Droid MR" task.
---

# F-Droid community review — skill suite

Source of truth, re-fetched every round:
<https://gitlab.com/fdroid/wiki/-/wikis/Tips-for-fdroiddata-contributors/Reviewing-new-apps>
(`glab api "projects/fdroid%2Fwiki/wikis/Tips-for-fdroiddata-contributors%2FReviewing-new-apps" | jq -r .content`)

This directory is the operational version of that page plus every rule we paid for.
SKILL.md is the map; the rest is loaded on demand.

| file | load when |
|---|---|
| `procedure.md` | always — the phases, with exact commands |
| `policy.md` | before writing Policy / Permissions rows, and before ANY anti-feature sentence |
| `report-template.md` | when composing the comment (verbatim official HTML) |
| `pitfalls.md` | before posting — the checklist of every mistake made so far |
| `rounds/` | read the latest before starting; append one file per round |
| `tools/vet.sh <iid>` | candidate vetting (pipeline, notes, membership) |
| `tools/pool.sh` | ranking the `review-requested` pool |
| `tools/codequality.sh <project> <pipeline>` | reading the Reports-tab codequality data |
| `tools/mr-apk.sh <iid>` | getting the exact APK to install |
| `tools/virustotal.sh <apk\|sha256>` | the Security Scan row (hash lookup; key stays on blackhost/apecsdev) |

## Non-negotiables

1. Pool is `review-requested` + **fewest notes**. "No outside review" means no
   **non-maintainer** comment — test membership, never the count alone.
2. `INTERNET` ⇒ PCAPdroid started **before** the app opens. `ss` samples and
   `strings` on the binary are not a network check.
3. The official template, every row answered. Freeform prose is not a review.
4. **No policy verdicts.** Present evidence (hosts, `file:line`) and leave the
   label decision to the maintainer. linsui, note 4294629299: "TetheredNet
   doesn't apply to self-host servers."
5. No meta-commentary. The report discusses the app, never the reviewer.
6. Nothing is claimed without a `file:line`, a capture entry, or a job-trace
   line. Counts are computed, never eyeballed.
7. Never edit the MR description, never touch labels, never merge.
8. No device wipes; restore every setting you toggled (stop the capture,
   `adb uninstall` only the test package if you uninstall at all).
9. **Ask the owner for help when the device cannot settle a question.** Some
   flows are not driveable by the agent — a canvas gesture the app ignores, a
   hardware path, an OS dialog, a system picker with no save control, a screen
   that needs a finger. Ask the owner to perform that one step and report what
   happened. Do not write a hedged sentence and do not fill the gap with an
   inference. The owner is a first-class test instrument (2026-12-10, verbatim:
   "JUST ASK ME FOR HELP!"). `procedure.md` Phase 5.5 has the asking pattern:
   numbered single actions, the highest-value step first, and your own
   verification of whatever the owner produces.
10. **No negative finding without 100% certainty.** A review note records
   what happened, with numbers and hashes. "Bug", "broken", "defect" are
   allowed only when the evidence is conclusive — reproduced, and the
   mechanism understood. When a behaviour is unexplained, the note says
   exactly what was done and what was seen, and the owner is asked for help
   before anything stronger is written. (Owner ruling 2026-12-10: not a
   blanket ban on the words — a ban on publishing a negative claim you are
   not sure of.)

## Round protocol — what makes the suite improve

- **Before:** read `rounds/` (latest file) and re-fetch the wiki.
- **During:** follow `procedure.md`; when reality differs from the suite, write
  the difference down instead of working around it silently. When a flow cannot
  be driven, go to Phase 5.5 and ask the owner — a round does not end with a
  gap in a described feature if a person can close it.
- **After:** append `rounds/YYYY-MM-DD.md` — pool snapshot, picks, findings,
  maintainer verdicts, and **deltas** (what changed in this suite because of
  the round). A dismissed claim becomes a `pitfalls.md` entry in the same
  commit.

## Status

- v2 — 2026-11-23. Restructured from a single 93-line snapshot into this suite
  after round 3 exposed four gaps (P5, P6, P10, P11 in `pitfalls.md`).
- v2.1 — 2026-11-23. VirusTotal wired in: `tools/virustotal.sh` (hash
  lookups, key stays on blackhost/apecsdev), phase 7.5, the
  `undetected`-is-not-`clean` rule (P13).
- v2.2 — 2026-11-24. Upload policy (owner ruling): an unknown hash is no
  longer a final row — the tool uploads the APK on `404` and polls the
  analysis, so every review carries real engine counters. Key isolation is
  unchanged: the file is staged on the store host, the key never leaves it.
- Rounds recorded: `2026-11-21` (3 reviews, rewritten in place), `2026-11-22`
  (2 reviews + the TetheredNet ruling), `2026-11-23` (2 reviews posted).
