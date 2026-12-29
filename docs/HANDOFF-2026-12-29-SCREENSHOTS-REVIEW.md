# HANDOFF — the 10 store screenshots, for the monorepo lanes to REVIEW

**From:** the media lane (the capture wave the release lane handed off on 2026-12-29)
**To:** the monorepo's web + release lanes — **review, then accept or send back**
**Status:** delivered and live in the tree; nothing is blocked on this review except
the Play upload and the F-Droid merge, which are the release lane's to time.

## 1. What landed

| where | reference |
|---|---|
| `apps/android/metadata/com.rootmyandroid/en-US/phoneScreenshots/` | commits **`068e737`** + **`7f56edf`** on `master` — **a MIRROR, not the delivery** (see §1a) |
| fdroiddata, screenshots-only MR | **!64791** — **CLOSED by `linsui`, "Don't add screenshots here."** — the wrong venue; do not repeat |
| the capture tooling + the record | the media repo, `021668f` (+ `9e3d3cc` for the owner's balance ruling) |

### 1a. CORRECTION — the delivery tree is `fastlane/`, not the mirror

`fdroid update` reads the app repo's `fastlane/metadata/android/<locale>/
phoneScreenshots/` out of the build checkout (fdroidserver `update.py`,
`insert_localized_app_metadata` + `SCREENSHOT_DIRS`), and the Play listing is
uploaded by hand from the same files. `apps/android/metadata/` is the recipe
mirror (the `.yml` the F-Droid gate reads) — **no store reads its screenshots**.

So the 10 finals still have to land in
`fastlane/metadata/android/en-US/phoneScreenshots/`; until they do, the F-Droid
page and any Play upload keep the previous set. fdroiddata carries the recipe
only, and screenshots are never an MR.

Ten PNGs: the 8 existing surfaces re-shot, plus `09-concierge.png` and
`10-guru-history.png`. `07-tools-fdroid.png` is replaced in place (see §3.1).

## 2. The build the shots come from — and the proof it carries the bust

The release lane's rule was "capture on the RC". **No RC existed** (no tag past
`v26.12.28`, `versionName` still `26.12.28`), so the captures ride the rolling
iteration build of `usb-host-engine` **`37b4e57`** — fdroid flavor, sha256
**`06a277c8…`**, installed over the existing app (data kept: the demo account, its
GURU balance, its two backups).

That build already carries the bust, proven by asset hash rather than by eye:

| asset at `37b4e57` | md5 | pre-bust (`7b57155^`) |
|---|---|---|
| `apps/android/assets/brand-mark.png` (the header mark, `App.tsx:217`) | `a4650a2b…` | `b750e275…` |
| `mipmap-xxxhdpi/ic_launcher.png` | `5491897b…` | — |

No frame shows a version string (the About row's version line falls below the 9:16
crop), so the coming version bump cannot stale them.

## 3. The set, and the two judgement calls

| file | screen |
|---|---|
| `01-scan-results.png` | the free on-device scan — model, Android, build, bootloader, root, integrity |
| `02-backup-audit.png` | the backup audit — 248 covered / 83 not covered / the opted-out list |
| `04-qr-scanner.png` | scan-to-sync QR scanner |
| `05-devices.png` | paired devices |
| `06-backups.png` | the backups panel — device storage, account storage, both entries |
| `06b-backups-stored.png` | the stored list with the pairing panel below it |
| `07-tools-fdroid.png` | the Root & ROM tool screen |
| `08-account.png` | the account panel (number blurred) |
| `09-concierge.png` | **new** — Concierge: GURU energy, a real thread, the guru selector |
| `10-guru-history.png` | **new** — GURU History: balance, USD value, the recent-activity ledger |

**3.1 Why `07` keeps the name `07-tools-fdroid.png` although the screen is now
titled "Root & ROM":** F-Droid's repo directory never deletes a file the recipe
stops naming. A rename would leave the stale pre-refresh frame served on the page
forever, next to the new one. Filenames are internal; the page orders by them.

**3.2 Why `06` and `06b` both exist:** the old `06` was the "No backups yet" empty
state. The demo account now holds two real backups, so the empty state is not
reproducible without deleting them. `06` is the panel, `06b` the list. **If you
would rather ship nine, drop `06b`** — it is the only pair that overlaps.

## 4. The masking law, as executed

The 16-digit account number renders on **two** surfaces: the Account panel
(`08`) and the Scan tab's "Sync this audit to your account" row (`02`). Both are
Gaussian-blurred at their own uiautomator rect **before** the PNG is written.

Proof it is destroyed, not merely hard to read — the unmasked capture is the
control:

| frame | raw control OCR | delivered OCR | edge energy |
|---|---|---|---|
| 08 | `2610 4953 9541 0159` | nothing (3× upscale, psm 7 + psm 6) | 14.69 → 2.08 |
| 02 | `2610 4953 9541 0159` | nothing | 6.46 → 0.91 |

Full-frame sweep at 2× upscale on all ten: **no 16-digit sequence** in either the
grouped or the unspaced form. The unmasked raw captures exist only on the capture
workstation (`tools/capture/raw/`, gitignored, never committed, not deployed).

**The owner ruled the GURU balance FINE** (2026-12-29): the header chip's
`1.33` + `0457` trips a naive 4-digit sweep but is not an account fragment and
unlocks nothing. It stays visible. Recorded in the media repo `AGENTS.md §8.5`.

## 5. What the review should check

1. **The selection** — is 10 the right count, and is the 06/06b pair worth its
   slot (§3.2)?
2. **The framing** — 1080×1920 (9:16). Play accepts 16:9…9:16; the native
   1080×2340 is 2.17 and is rejected, hence the crop. Confirm the 9:16 frame is
   what the Play listing should get.
3. **The content** — the real demo account's data is in frame: the GURU balance,
   the two backups, and one real Concierge thread. The invite code (`MMJKE7`,
   a share code, not a credential) was checked and is **absent from all ten
   frames** (OCR sweep). Confirm that the balance + the thread are acceptable on
   a public listing.
4. **`07`'s filename** (§3.1) and **`06b`'s existence** (§3.2) — both are reversible
   with one commit each.

## 6. What is NOT done — and none of it is the media lane's to do

- **The fastlane tree is not updated yet** (§1a) — that is the one outstanding
  delivery, and it is the media lane's.
- **The release cut, the tag and the version bump belong to the release lane.**
  The media lane never tags, never bumps, never dispatches a release workflow, and
  does not propose the cut as a next step (media repo `AGENTS.md` §8.15, owner
  order 2026-12-29).
- **The Play Console upload is manual** (no `supply` step in any workflow).
- **No binary was rebuilt here** (standing rule: no builds on the workstation), and
  the capture build is the branch tip, not the tagged cut — §2 explains why that is
  equivalent for these frames.

## 7. Device collision, recorded

Another lane installed a different APK on the Pixel 5 at **23:33:38 EST**,
mid-capture (`installerPackageName com.android.shell`). The fdroid build was
reinstalled (same sha256) and the affected frames re-shot; every final in the set
came from an install of `06a277c8…`. If captures become routine, that phone needs
an ownership rule.

## 8. Reproducing a re-shot

The tooling lives in the media repo: `tools/capture/ui.py` (uiautomator dump /
tap by label — the device is read as XML, never by looking at a PNG) and
`tools/capture/shot.py <slug>` (screencap → top 1080×1920 crop → account-number
blur at its own rect → RGB, ICC/EXIF stripped). The run artifacts (`raw/`, `out/`)
are gitignored; the delivered PNGs live only in the tree above.
