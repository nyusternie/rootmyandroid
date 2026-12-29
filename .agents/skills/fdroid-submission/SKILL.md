---
name: fdroid-submission
description: Pushing OUR version-bump update MR to fdroiddata (fork topology, the 13a preflight, recipe composition, and every operational trap — stale remotes, stale fork master, index.lock, the fork-vs-upstream MR endpoint 403). Use for ANY "push the MR" / "submit the update to F-Droid" task. NOT for community review of other apps' MRs (that is the fdroid-review skill).
---

# F-Droid version-update submission — our MR lane

The SUBMISSION lane: pushing our own app's version bump to fdroiddata.
Distinct from `fdroid-review` (community review of other people's MRs).
Every trap below was hit live on 2026-12-18 while opening
<https://gitlab.com/fdroid/fdroiddata/-/merge_requests/62803>; none of
them are visible from the recipe bytes alone — all are operational state.

## When the MR lane is legitimate

`UpdateCheckMode: Tags` + `AutoUpdateMode: Version` means the checkupdates
bot normally appends the newest tag's entry by itself (measured: the bot
caught 26.12.3 on 2026-12-10, commit `22fb7ea977`, on its ~daily cycle).
The MR lane is the owner-ordered escalation — sanctioned by fdroiddata's
own template — used when the owner orders the MR instead of waiting out
the bot.

## Topology (memorize these four values)

| thing | value |
|---|---|
| upstream | `fdroid/fdroiddata`, project ID **36528** |
| our fork | `nyusternie/fdroiddata`, project ID **89251913** |
| local checkout | `/Workspace/fdroiddata` (fdroidserver 2.4.4 on PATH as `fdroid`) |
| auth | `glab` CLI, logged in as `nyusternie` (keyring); git over SSH |
| **THE GATE** | **ALL fork pushes go through `tools/fdroid-submit/wrapper.mjs`** (owner order 2026-12-29, the !64791 incident law) — it refuses everything without an owner-signed GO record (HMAC, sha256-exact, same-session) and hard-bans the screenshots channel in code. There is NO sanctioned push path that bypasses the wrapper; a direct `git push`/`glab` MR POST is itself a violation. Tests: `tools/fdroid-submit/wrapper.test.mjs`, wired into root `pnpm check`. |

## The flow, in order — no step skipped

1. **Fetch upstream**: `cd /Workspace/fdroiddata && git fetch origin`.
   `origin/master` tip = the exact base for the branch.
2. **Compose the entry**: read the bot's own previous entry
   (`git show 22fb7ea977 -- metadata/com.rootmyandroid.yml` is the
   canonical 26.12.3 format) and copy it verbatim, swapping ONLY
   `versionName`, `versionCode`, and `commit` (= the **tag-point sha**,
   full 40 chars, never the short one). Bump
   `CurrentVersion`/`CurrentVersionCode` at the bottom. The build recipe
   (sudo/init/gradle/scanignore/scandelete/ndk) does not change between
   versions unless a build fact moved.
3. **Preflight (repo rule 13a — MANDATORY; the tested bytes are the
   committed bytes)**:
   - copy the exact new file to `metadata/com.rootmyandroid.yml`,
   - `sha256sum` it and record the hash,
   - `fdroid lint com.rootmyandroid` — the pre-existing
     `trailing-spaces` warning on the upstream `Binaries:` line (~line
     18) is the deliberate rewritemeta format, NOT ours to fix;
   - `fdroid scanner com.rootmyandroid -e > /tmp/scan.out 2>&1;
     grep -c 'ERROR:' /tmp/scan.out` — **the count MUST be 0**. The
     scanner's exit code is 0 even with ERRORs (measured 2026-11-23);
     the grep count is the gate.
4. **Branch + commit LOCALLY, never via the fork API**: GitLab forks do
   not auto-sync (our fork master measured at 2026-11-20 while upstream
   had moved weeks past it), so the API's create-branch-from-upstream-sha
   fails with `invalid reference name`. Instead:
   `git checkout -b <branch> <origin/master-sha>` locally, `cp` the
   preflighted file in, `git add`, commit. The SSH **push** transmits
   the missing objects to the fork — that is the supported update path.
5. **Verify the remote before pushing**:
   `git remote get-url fork` MUST be
   `git@gitlab.com:nyusternie/fdroiddata.git`. TRAP (live 2026-12-18):
   the checkout's `fork` remote was a stale pointer at
   `nyusternie/fdroiddata-sidecoin.git` from another app's session.
   Fix with `git remote set-url fork …` — then push.
6. **Aborted command? Clear the lock**: an interrupted `git add`/`commit`
   leaves `.git/index.lock`; verify no live git process
   (`pgrep -fa "git (add|commit)"`), then `rm -f .git/index.lock`.
   Symptom: `fatal: Unable to create …/index.lock': File exists.`
7. **Open the MR THROUGH THE FORK'S API** — calling the upstream
   project's endpoint (`projects/fdroid%2Ffdroiddata/merge_requests`)
   returns **403 Forbidden** for fork contributors (that endpoint
   requires upstream membership). Fork flow:
   ```
   UPID=$(glab api "projects/fdroid%2Ffdroiddata" | jq -r .id)   # 36528
   glab api "projects/89251913/merge_requests" --method POST \
     -f source_branch=<branch> -f target_branch=master \
     -f target_project_id=$UPID \
     -f title="Update Root My Android to <version>" \
     -f description="$(cat /tmp/mr-desc.md)"
   ```
8. **Description**: update MRs do NOT use the New-App template (that
   rule cost !58356 a rejection — for a NEW app; updates are
   different). Keep it: what's new in the version, privacy posture for
   any telemetry-ish feature (proactive disclosure is anti-Tracking-tag
   defense), exhibit links HOSTED IN-REPO (never MR attachments — the
   template's own rule), the Binaries URL note, and
   `AllowedAPKSigningKeys` unchanged.
9. **After**: record the MR iid in the repo (AGENTS/rounds); fdroiddata's
   CI is the authority (fdroid build byte-compare + check apk run on the
   MR); never edit the description after the fact, never touch labels,
   never merge.

## Exhibit + recipe hygiene (from the !58486 discipline)

- Exhibits live in-repo
  (`apps/android/metadata/fdroiddata-submission/img/`), links in the
  description; `convert -strip` (0 EXIF/ICC), content-check every frame
  for account numbers via the uiautomator text dump, crop to element
  bounds.
- The fdroiddata copy must be the `rewritemeta` OUTPUT format: no
  comments, `Binaries:` a block list WITH the trailing space.
- One semantic change per recipe commit (rule 13f).

## Known traps, one line each (symptom → fix)

- `git push` about to go to the wrong fork: `git remote get-url fork`
  first — stale remotes from other apps' sessions persist in shared
  checkouts.
- API branch-from-sha → `invalid reference name`: stale fork master;
  branch locally, push by SSH.
- `index.lock` after an abort: prove no live process, remove the lock.
- `403 Forbidden` opening the MR: wrong endpoint — the FORK project's
  API with `target_project_id`, never the upstream project's.
