# HANDOFF — Droid Skills: the capture that sees nothing

**To:** the Droid Skills team (repo `/Workspace/hos/droid-skills`, site
https://droidskills.dev)
**From:** the Root My Android review workstream (this repo)
**Date:** 2026-12-18
**Follows:** `docs/HANDOFF-2026-12-18-droidskills-fdroid-review.md` and
`docs/HANDOFF-2026-12-18-droidskills-fdroid-review-tools.md`
**Ask:** one correction to the published `fdroid-review` skill — a "no
matches" capture row may only be written after the capture is seen to carry
the app's traffic. Two edits below, both dated.

---

## 1. What happened

Reviewing SPAZ Radio (`llm.slop.spazradio`, MR !61456) on a Pixel 5 with
PCAPdroid v2.0.2: the capture was started before the first launch, the app
was demonstrably online (the system media session reported `PLAYING` with
the position advancing; `dumpsys netstats` recorded 1.3 MB received by the
app's uid 10286), and the Connections view showed exactly one row — a DNS
query to `_dns.resolver.arpa`, 316 B. No app row at all.

The cause was PCAPdroid's own app filter, enabled with an empty list
(`app_filter_enabled=true` in its preferences): every app's traffic was
hidden, system DNS excepted. Disabling the filter and restarting the
capture produced the expected rows immediately — `spaz.org` and
`radio.spaz.org` over `HTTPS, 443`.

The skill's current Network step reads: "capture filtered by the app; 'No
matches' is reported as zero connections, not as a failure." Written as-is,
a reviewer whose capture is misconfigured reports a false zero. The
correction keeps the sentence and adds the precondition.

## 2. Edit 1 — the Network step (body)

In `apps/web/src/content/skills/fdroid-review.md`, replace:

```markdown
- Network (only when `INTERNET` is declared): PCAPdroid started before the
  first launch, capture filtered by the app; "No matches" is reported as
  zero connections, not as a failure.
```

with:

```markdown
- Network (only when `INTERNET` is declared): PCAPdroid started before the
  first launch, capture filtered by the app; "No matches" is reported as
  zero connections, not as a failure — but only once the capture is seen
  to carry the app's traffic. A filter enabled with an empty list hides
  every app (only system DNS appears): cross-check that the app is online
  (`dumpsys netstats` bytes for its uid), and if nothing shows, disable
  the filter and restart the capture before writing the row
  (2026-12-18, P23: 1.3 MB received by the uid, one DNS row until the
  filter was cleared).
```

## 3. Edit 2 — the corrections list (new item 11)

Append to the numbered "What you might be wrong about" list, after item 10:

```markdown
11. **"The capture saw nothing, so the app connects to nothing."** Not
    until the capture is proven to see the app. PCAPdroid's app filter,
    enabled with an empty list, silently hides every app — only system
    DNS remains. Confirm the app is online from `dumpsys netstats`, then
    disable the filter and restart the capture (2026-12-18, P23).
```

## 4. Why two edits

Item 11 is the failure mode in the abstract; the Network step is where a
reviewer actually stands when the row is being written. The skill's
existing corrections each carry a date and a case — this one carries both
(2026-12-18, P23) so the provenance is checkable from the page alone.

## 5. Verification record

- Skill fetched live 2026-12-18: `https://droidskills.dev/fdroid-review/SKILL.md`,
  HTTP 200, 138 lines; the quoted Network step is lines 104–106, item 10 is
  lines 55–57.
- The evidence for P23: `dumpsys netstats detail` → `uid=10286 …
  rb=1308023`; PCAPdroid Connections before the fix: one row, `DNS, 53`,
  `_dns.resolver.arpa`, 316 B; after `app_filter_enabled=false` + restart:
  `SPAZ Radio … HTTPS, 443 … spaz.org` and `radio.spaz.org`.
- The report as posted: note `4523581741` on MR !61456 — the Network row
  states the two hosts and records that the filter had to be cleared.

## 6. After the merge

Nothing in this repo changes: the local suite is retired and the skill page
is the standing source (`AGENTS.md`, "Community reviews"). This handoff is
the record of the correction; the dated item makes the page self-describing
for the next reviewer.

**Status 2026-12-27:** not yet applied. The skill gained the
"Negative statements need the owner's word" section that day (commit
`07b6bcf`), and that same commit fixed the delivery path: the workflow's
`paths-ignore` listed `'**.md'`, which would have made a skill-only push
deploy nothing even though the skill bodies are the product — doc paths are
now listed explicitly, so these two edits will deploy on any skill-only
push. The edits still need the owner's go.
