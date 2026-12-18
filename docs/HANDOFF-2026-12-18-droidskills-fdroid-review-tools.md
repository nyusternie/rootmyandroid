# HANDOFF — Droid Skills: the F-Droid review TOOLS skill

**To:** the Droid Skills team (repo `/Workspace/hos/droid-skills`, site
https://droidskills.dev)
**From:** the Root My Android review workstream (this repo)
**Date:** 2026-12-18
**Follows:** `docs/HANDOFF-2026-12-18-droidskills-fdroid-review.md`
**Ask:** publish a companion skill, `fdroid-review-tools`, carrying the five
shell scripts that execute the review skill. The main skill is the contract;
these are its executable half.

---

## 1. Why a companion and not an appendix

The review skill at https://droidskills.dev/fdroid-review/SKILL.md is 135
lines and reads as one procedure. Appending ~200 lines of shell would bury
it. Your own principle — each skill is standalone, an agent fetches only the
one it needs — argues for a second file: an agent that only wants the
workflow never downloads the scripts, and an agent that runs a review
fetches both.

The main skill gains one line (in §3 below) pointing at the companion; your
CONTRIBUTING explicitly allows cross-references between skills as absolute
own-host URLs.

## 2. The skill file — save verbatim as

`apps/web/src/content/skills/fdroid-review-tools.md`

```markdown
---
name: fdroid-review-tools
description: Use when running an F-Droid review and you need the executable half — shell scripts to rank the review-requested pool, vet a merge request's notes, fetch and verify the built APK, read the pipeline's codequality report, and obtain a VirusTotal scan. Companion to fdroid-review.
summary: The runnable scripts for an F-Droid review — pool ranking, MR vetting, artifact and signer, codequality, VirusTotal.
title: F-Droid review tools — the scripts
published: 2026-12-18
order: 6
---

# F-Droid review tools — the scripts

The review skill (https://droidskills.dev/fdroid-review/SKILL.md) is the
contract; these five scripts execute it. Each is standalone, needs `glab`,
`jq` and the Android build-tools, and prints evidence in the shape the
report needs. Nothing here writes to the MR, the device or the app.

## 1. Rank the pool — `pool.sh`

`review-requested` merge requests, fewest notes first.

```bash
#!/usr/bin/env bash
# Rank the review-requested pool by note count (fewest first).
# usage: pool.sh [limit]
set -euo pipefail
limit=${1:-25}
glab api "projects/fdroid%2Ffdroiddata/merge_requests?labels=review-requested&state=opened&per_page=100" \
  | jq -r --argjson n "$limit" 'sort_by(.user_notes_count)|.[:$n][]|"\(.user_notes_count)\t!\(.iid)\t\(.title[0:64])"'
```

## 2. Vet one MR — `vet.sh`

State, pipeline, and every non-system note author classified MAINTAINER
(project member) versus OUTSIDER (a community tester, meaning the MR has an
outside review already).

```bash
#!/usr/bin/env bash
# usage: vet.sh <iid>
set -euo pipefail
iid=${1:?usage: vet.sh <iid>}
mr=$(glab api "projects/fdroid%2Ffdroiddata/merge_requests/$iid")
jq -r '"MR !\(.iid) \(.title)\n  state=\(.state) sha=\(.sha[0:8]) pipeline=\(.head_pipeline.status // "none") merge=\(.detailed_merge_status)\n  source_project=\(.source_project_id) author=\(.author.username)"' <<<"$mr"
notes=$(glab api "projects/fdroid%2Ffdroiddata/merge_requests/$iid/notes?per_page=100")
author=$(jq -r '.author.username' <<<"$mr")
authors=$(jq -r '[.[]|select(.system==false)|.author.username]|unique|.[]' <<<"$notes")
outside=0
for a in $authors; do
  if [ "$a" = "$author" ]; then echo "  $a: AUTHOR"; continue; fi
  n=$(glab api "projects/36528/members/all?query=$a" | jq 'length' 2>/dev/null || echo 0)
  if [ "${n:-0}" -gt 0 ]; then echo "  $a: MAINTAINER"; else echo "  $a: OUTSIDER"; outside=1; fi
done
[ "$outside" -eq 0 ] && echo "  verdict: no outside review — eligible" || echo "  verdict: OUTSIDE review present — skip"
```

## 3. The artifact and its signer — `mr-apk.sh`

Fetches the MR's own `fdroid build` artifact, finds the reference binary
(`tmp/binaries/`, else the F-Droid-signed `tmp/signed/`), hashes it, and
compares its certificate with the recipe's `AllowedAPKSigningKeys`.

```bash
#!/usr/bin/env bash
# usage: mr-apk.sh <iid>
set -euo pipefail
iid=${1:?usage: mr-apk.sh <iid>}
mr=$(glab api "projects/fdroid%2Ffdroiddata/merge_requests/$iid")
pid=$(jq -r '.head_pipeline.id' <<<"$mr"); proj=$(jq -r '.head_pipeline.project_id' <<<"$mr")
jid=$(glab api "projects/$proj/pipelines/$pid/jobs?per_page=100" | jq -r '.[]|select(.name=="fdroid build")|.id')
out=/tmp/mr-apk-$iid; rm -rf "$out"; mkdir -p "$out/x"
glab api "projects/$proj/jobs/$jid/artifacts" > "$out/art.zip"
unzip -qo "$out/art.zip" -d "$out/x" || { echo "artifact unavailable (expired?) — fall back to job traces"; exit 1; }
ref=$(find "$out/x" -path '*/tmp/binaries/*.apk' | head -1)
# F-Droid-signed builds (no upstream signature / reproducible builds off)
# land in tmp/signed/, never in tmp/binaries/.
[ -n "$ref" ] || ref=$(find "$out/x" -path '*/tmp/signed/*.signed.apk' | head -1)
built=$(find "$out/x" -path '*/tmp/*.apk' ! -path '*/binaries/*' | head -1)
apksigner=${APKSIGNER:-$(command -v apksigner || true)}
[ -n "$apksigner" ] || { echo "apksigner not found — set APKSIGNER to the build-tools binary"; exit 1; }
echo "built (unsigned, for reference): ${built:-none}"
echo "reference (install this):        ${ref:-none}"
[ -n "$ref" ] || exit 1
sha=$(sha256sum "$ref" | cut -d' ' -f1); echo "sha256: $sha"
cert=$("$apksigner" verify --print-certs "$ref" 2>/dev/null | grep -oE 'SHA-256 digest: [a-f0-9]+' | head -1 | awk '{print $3}')
echo "cert:   $cert"
key=$(glab api "projects/fdroid%2Ffdroiddata/merge_requests/$iid/changes" \
      | jq -r '.changes[]|select(.new_path|test("metadata/"))|.diff' \
      | grep -oE '^\+AllowedAPKSigningKeys: [a-f0-9]+' | awk '{print $2}' | head -1)
echo "recipe: ${key:-none}"
if [ -z "$key" ]; then
  echo "VERDICT: no AllowedAPKSigningKeys — F-Droid signs this build; cert recorded above"
else
  [ -n "$cert" ] && [ "$cert" = "$key" ] && echo "VERDICT: certificate matches AllowedAPKSigningKeys" || echo "VERDICT: MISMATCH — do not install"
fi
```

## 4. The codequality report — `codequality.sh`

The pipeline's `check apk` trace carries the report lines; this prints them
as `CATEGORY :: description` and tags anything that is not known-informational.

```bash
#!/usr/bin/env bash
# usage: codequality.sh <project_id> <pipeline_id>
set -euo pipefail
proj=${1:?usage: codequality.sh <project_id> <pipeline_id>}
pid=${2:?usage: codequality.sh <project_id> <pipeline_id>}
jid=$(glab api "projects/$proj/pipelines/$pid/jobs?per_page=100" | jq -r '.[]|select(.name=="check apk")|.id')
[ -n "${jid:-}" ] || { echo "no 'check apk' job in pipeline $pid"; exit 1; }
tmp=$(mktemp)
glab api "projects/$proj/jobs/$jid/trace" | sed -E 's/\x1b\[[0-9;]*m//g' > "$tmp"
grep -oE "generate_report [a-zA-Z0-9_.]+ [0-9]+ '[^']*' [a-z0-9_]+ '[^']*' [a-z]+" "$tmp" \
 | sed -E "s/generate_report [a-zA-Z0-9_.]+ [0-9]+ '([^']*)' ([a-z0-9_]+).*/\2\t\1/" \
 | sort -u | while IFS=$'\t' read -r cat desc; do
     case "$cat" in
       abi_size|application_attribution|permission|signing_key) tag=info ;;
       r8_marker) case "$desc" in *"has no R8 Marker"*) tag=WARN ;; *) tag=info ;; esac ;;
       *) tag=CHECK ;;
     esac
     printf '%-5s %-24s %s\n' "$tag" "$cat" "$desc"
   done
rm -f "$tmp"
```

## 5. The Security Scan row — `virustotal.sh`

Lookup by sha256; on 404 the sample is uploaded and the analysis polled. The
key comes from `VT_API_KEY` or `VT_KEY_FILE` and is never printed. Quote the
counters verbatim in the report; `undetected` is not `harmless`.

```bash
#!/usr/bin/env bash
# usage: virustotal.sh <sha256|apk> [--analysis <id>]
set -euo pipefail
target=${1:?usage: virustotal.sh <sha256|apk> [--analysis <id>]}
mode=${2:-}
isfile=
if [ -f "$target" ]; then
  sha=$(sha256sum "$target" | cut -d' ' -f1); src=$target; isfile=1
else
  sha=$(printf '%s' "$target" | tr 'A-Z' 'a-z'); src="hash"
fi
case "$sha" in *[!0-9a-f]*|"") echo "not a sha256: $sha"; exit 1 ;; esac
[ ${#sha} -eq 64 ] || { echo "not a sha256 (length ${#sha})"; exit 1; }

key=${VT_API_KEY:-}
if [ -z "$key" ] && [ -n "${VT_KEY_FILE:-}" ]; then key=$(cat "$VT_KEY_FILE"); fi
[ -n "$key" ] || { echo "set VT_API_KEY or VT_KEY_FILE"; exit 1; }

vt_get() { curl -s -w '\n%{http_code}' -H "x-apikey: $key" "https://www.virustotal.com/api/v3/$1"; }

print_stats() {
  jq -r '.data.attributes.stats as $s
    | "malicious=\($s.malicious) suspicious=\($s.suspicious) harmless=\($s.harmless) undetected=\($s.undetected) timeout=\($s.timeout)"
    | ., ("verdict: " + ((($s.malicious + $s.suspicious) | tostring)) + " detection(s) of " + ((($s.malicious + $s.suspicious + $s.harmless + $s.undetected + $s.timeout) | tostring)))' <<<"$1" 2>/dev/null || echo "unparsable response"
}

poll_analysis() {
  for i in $(seq 1 10); do
    sleep 5
    r=$(vt_get "analyses/$1"); c=$(printf '%s\n' "$r" | tail -1); b=$(printf '%s\n' "$r" | sed '$d')
    st=$(printf '%s' "$b" | jq -r '.data.attributes.status // empty' 2>/dev/null || true)
    if [ "$st" = "completed" ]; then echo "analysis: $1"; print_stats "$b"; return 0; fi
    [ "$i" = 10 ] && { echo "analysis: $1 status=$st — poll again: virustotal.sh $sha --analysis $1"; return 0; }
  done
}

if [ "$mode" = "--analysis" ] && [ -n "${3:-}" ]; then
  echo "sha256: $sha"; poll_analysis "$3"; exit 0
fi

resp=$(vt_get "files/$sha"); code=$(printf '%s\n' "$resp" | tail -1); body=$(printf '%s\n' "$resp" | sed '$d')
echo "sha256: $sha"; echo "source: $src"
case "$code" in
  200) print_stats "$body" ;;
  401) echo "verdict: KEY REJECTED (401) — check VT_API_KEY" ;;
  429) echo "verdict: RATE LIMITED (429) — free tier allows few lookups per minute" ;;
  404)
    if [ -n "$isfile" ]; then
      echo "verdict: UNKNOWN to VirusTotal — uploading the sample for analysis"
      up=$(curl -s -H "x-apikey: $key" -F "file=@$target" https://www.virustotal.com/api/v3/files)
      aid=$(printf '%s' "$up" | jq -r '.data.id // empty' 2>/dev/null || true)
      if [ -z "$aid" ]; then echo "upload failed: $(printf '%s' "$up" | head -c 300)"; exit 0; fi
      echo "uploaded — analysis $aid"; poll_analysis "$aid"
    else
      echo "verdict: UNKNOWN to VirusTotal — no report for this hash (no sample to upload)"
    fi
    ;;
  *) echo "verdict: HTTP $code"; printf '%s\n' "$body" | head -c 200 ;;
esac
```

## Sources (plain text, dated)

- f-droid.org/docs/Inclusion_Policy — read 2026-12-18.
- gitlab.com/fdroid/wiki/-/wikis/Tips-for-fdroiddata-contributors/Reviewing-new-apps — read 2026-12-18.
- The commands were exercised in the reviewer's rounds, 2026-11-21 to 2026-12-10.
```

---

## 3. The three companion edits

### 3a. `apps/web/public/SKILL.md` — add after the fdroid-review entry

```markdown
### fdroid-review-tools — [F-Droid review tools — the scripts](https://droidskills.dev/fdroid-review-tools/SKILL.md)

> **Use when** running an F-Droid review and you need the executable half — shell scripts to rank the review-requested pool, vet a merge request's notes, fetch and verify the built APK, read the pipeline's codequality report, and obtain a VirusTotal scan. Companion to fdroid-review.

Pool, vet, artifact and signer, codequality, VirusTotal — five standalone
scripts. Verified 2026-12-18.

Human page: `https://droidskills.dev/fdroid-review-tools/` · Published 2026-12-18.
```

### 3b. `apps/web/public/llms.txt` — add under `## Skills`

```markdown
- [F-Droid review tools](https://droidskills.dev/fdroid-review-tools/SKILL.md): the runnable scripts — pool, vet, artifact, codequality, VirusTotal.
```

### 3c. `apps/web/public/_headers` — add the content-type line

```
/fdroid-review-tools/SKILL.md
  content-type: text/markdown; charset=utf-8
```

### 3d. The main skill — one line added to its "The artifact" section

```markdown
The five steps above are runnable as shell scripts — see the companion skill
https://droidskills.dev/fdroid-review-tools/SKILL.md.
```

---

## 4. What changed from our internal copies

Only what publication requires:

- `mr-apk.sh` resolves `apksigner` from `PATH` (or `APKSIGNER`) instead of a
  workstation path.
- `virustotal.sh` reads `VT_API_KEY` / `VT_KEY_FILE` and calls the API
  directly instead of running the request on a credential store host. The
  internal variant (the key never leaves the store) stays in our repo at
  `tools/fdroid-review/virustotal.sh`.
- `pool.sh`, `vet.sh`, `codequality.sh` are unchanged.

Logic is otherwise 1:1 with the scripts we ran in the rounds above.

---

## 5. Verification

- The scripts were exercised on the rounds listed in the main skill; the
  VirusTotal variant here is the same request sequence (`files/<sha>` →
  `files` upload → `analyses/<id>` poll) with the key source changed.
- `glab`, `jq`, `unzip`, `sha256sum` and the Android build-tools are the
  only dependencies; no script writes to the MR or the device.
