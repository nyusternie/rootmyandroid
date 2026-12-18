# fdroid-review tools

The executable half of the published review skill:
**https://droidskills.dev/fdroid-review/SKILL.md**

| script | published phase |
|---|---|
| `pool.sh` | pick a candidate — rank `review-requested` by note count |
| `vet.sh` | pick a candidate — state, pipeline, outsider-review check |
| `mr-apk.sh` | the artifact — fetch the build, identify the reference binary, verify its signer |
| `codequality.sh` | static pass — the pipeline's codequality entries |
| `virustotal.sh` | the Security Scan row — lookup, upload on 404, poll |

`virustotal.sh` here is the **store-host variant**: the API key stays in the
credential stores (AGENTS rule 11) and only the hash travels. The published
companion skill (`fdroid-review-tools`) carries the generic variant that
reads `VT_API_KEY` / `VT_KEY_FILE` from the environment.

Both halves are MIT. The skill text is canonical on Droid Skills; a change
to a published step goes there as an MR first.
