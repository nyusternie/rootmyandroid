# The 2026-12-21 verbiage review — the draft AS RULED (preserved from /tmp)

> The owner's editing surface was `/tmp/RMA-VERBIAGE-DRAFT.md`; every
> ruling below is EXECUTED (commit chain in
> `docs/HANDOFF-2026-12-21-LOCALIZATION-CONTRIBUTOR-SESSION.md` §1).
> This copy preserves the record — the rulings, the copy laws, and the
> §G review with its outcome — for future sessions.

# ROOT MY ANDROID — CURRENT VERBIAGE (rulings applied 2026-12-21 evening)

> **Status:** rulings 1–7 from your review are APPLIED (§A, §B, §D, §F).
> §G is MY review of the store description — recommendations + one fully
> composed rebalanced listing, NONE of it applied to the shipped files
> until you rule. §B below is the live, shipped text (already corrected
> per your rulings 6+7; 3996/4000 chars).

---

## §A — COPY LAWS (ruled; enforced in reviews + CONTRIBUTING.md)

1. **Money:** explicit decimals, always — `$5.00`, never `$5`. GURU
   amounts in caps with decimals: `5.00 GURU`. Rate line:
   **`1.00 GURU = $1.00`** *(ruled this session — the web dicts already
   obey; the app rate-line literal was updated in the same wave).*
2. **Plan tiers:** LITE / PRO in ALL CAPS everywhere (Rootz LITE,
   Guardian Angel PRO). Product names never translated: Rootz, Guardian
   Angel, Sage, The Elder, GURU, Root My Android.
3. **Dead words (never appear):** subscription / Subscribe, discount,
   Nitro, Halo, and the inspiration-source name (never in the record).
   Plans are "upgrades with term limits"; the CTA is "Upgrade".
4. **Tone:** plain, technical, honest — **warm and direct, no emoji**
   *(ruled — also the contributor-acceptance voice)*. No future-tense
   teases for unshipped things.
5. **Numbers:** account numbers in 4-4-4-4 groups in prose; bare
   16-digit strings in code contexts.
6. **The cape line STAYS** — *"Every Android deserves a cape"* *(ruled:
   "I LOVE THIS, IT STAYS AS-IS")*.

---

## §B — STORE LISTING (fastlane en-US, SHIPPED — your rulings 6+7 applied)

### title.txt
```
Root My Android
```

### short_description.txt (70/80)
```
Every Android deserves a cape — learn how to release its FULL power.
```

### full_description.txt (3996/4000 chars — live in the repo, syncs to
### F-Droid on their next append cycle)

Every Android deserves a cape — learn how to release its FULL power.

Most Android "root checker" apps guess. This one shows you the evidence, teaches you what it means, and links the guides that take you the rest of the way.

Root My Android reads your device's real state — bootloader, verification, root-side facts — straight from the system, grades what it finds, and shows the raw properties behind every line. Nothing is sent anywhere unless you choose to sync. The scan is free and needs no account.

WHAT IT DOES

■ Device scan
One tap collects your device's real properties (build fingerprint, bootloader and verification state, SELinux mode and more, read from the system) and the root-side facts that matter: where <b>su</b> exists on the device and which root-management packages are installed. The rules engine grades what it finds — bootloader state, root present or absent, integrity — and shows the raw evidence behind every line, so you can see exactly what a rooting decision rests on. Values your device does not report are shown as "unknown" — the app never guesses. Every property it reads is browsable in a searchable list.

■ Backup audit
A second, equally read-only audit reads, from the operating system itself, whether each installed app allows its data to be included in Android's auto-backup — and summarizes how much of your backup set is actually participating, with the excluded apps listed. Backup clouds silently skipping your messenger or your authenticator is the classic data-loss surprise; this audit makes it visible before you need the backup.

■ Encrypted backups
Store a snapshot on your account, encrypted on the device first with an AES-256-GCM key that lives in the Android Keystore and never leaves it. The server only ever receives ciphertext. Lose the key and the backup is gone — we cannot read it, and we cannot recover it for you. Your backups and the account's storage usage are listed in the app.

■ Device pairing by QR
Scan a pairing code with the camera; the code is stored on this phone and listed under Devices, where you can remove it again. Decoding runs locally with the Apache-licensed ZXing library — the camera image never leaves the device.

■ Tools
Quick reads you would otherwise need a terminal for: battery level, temperature and health; real storage used/free/total from the system; and direct links to the rooting, bootloader and logcat guides.

■ Your account, your terms
Accounts are a number and nothing else — no email, no name, no tracking identity. Create one at rootmyandroid.com, then enter its 16-digit number to sync an audit report or store a backup. Everything else works fully offline.

DESIGNED FOR SAFETY

The scanner is strictly read-only: it never flashes, never writes, never requests root for itself (the <b>su</b> check is a PATH lookup, not an execution), and never touches other apps' data. There is no advertising and no tracking SDK of any kind. Crash reports and anonymous usage statistics are strictly opt-in and OFF by default: nothing is collected or sent until you enable them (a one-tap consent sheet after a crash, or the Diagnostics settings anytime), they never include account numbers, device identifiers or personal data, and they can be switched off at any time. The only network destination is rootmyandroid.com, and only when you press a sync or backup button — or, with telemetry enabled, for the anonymous reports themselves.

Free and open source (MIT). Every build is the same app — create an account in the app, and your real GURU balance and plan time show there. Buying stays on the web at https://rootmyandroid.com/account — no in-app billing, no store billing, no stored card.

Anti-feature note (NonFreeNet): the app talks to https://rootmyandroid.com/v1 for optional cloud-based services: account sync and backup storage. The cloud services are NOT FREE software (FOSS) and cannot be self-hosted from within the app; the scan, the audit, pairing and the tools work without it.

---

## §C — CHANGELOG STYLE (last two releases, verbatim — unchanged)

### 20261222.txt
```
New: in-app update notices. When a new release is out, a bottom sheet
offers "Upgrade Now" (downloads the update, checks it against our
release signature, and hands it to the phone's own installer — you
confirm on the OS sheet; nothing is ever silent) or "Skip this version"
(that version never asks again). Tapping away just snoozes it. You can
also check manually: Account → About → "Check for updates".

New: switching accounts is now visible — a number field in Account →
Your account is always there; entering a different 16-digit number
asks for confirmation, names the consequence, and never touches the
old account server-side.

Fixed: the Plans section lost its row titles on some builds — every
plan row shows its name, price and term again.
```

### 20261221.txt
```
The F-Droid edition is now identical to the store edition — same
features, same screens, nothing held back. You can create an account
right in the app, and your real GURU balance and plan time show on
every build. (Displaying your own balance is information, not
billing — buying stays on the web, with plain-text links only.)

New account surface: the Account tab is gone — tap your balance chip or
the profile icon for the panel, which now shows your GURU balance with
its exact USD mirror, per-plan time remaining, compact plan rows that
open detail sheets, your invite link, backups, and devices. If you
ever lose your stored account number, there is a direct re-entry field.

Also from this train: the scan no longer shows a table of "unknown"
rows on a silent failure — it says so explicitly with the technical
reason attached, ready to paste into support chat. The share sheet
carries your invite link, so every share can credit your account.
On rooted phones, the Device hub shows which account the rootzd daemon
is married to and warns when it differs from your app account —
switching is one tap, pair-first, audit-logged.
```

---

## §D — CONTRIBUTOR-FACING COPY (rulings applied)

**Tone ruled: warm, direct, no emoji. es-ES ruled: generic Spanish
(covers es-US/es-MX).** `CONTRIBUTING.md` now exists at the repo root
(v1 — we iterate on it over the next sessions, your call).

### The public record so far (issue #21 — verbatim, unchanged)
```
Hi — thank you for the generous offer!

On the store listing: PR #20 is on our roadmap for this week.

On the app UI: **yes.** We will be adding localization support this week, and your translation would be very welcome once it lands. We'll update right here as soon as the structure is in place — at that point we'd love to have you translate the strings to Spanish.

Thanks again for reaching out — contributions like this are exactly what keeps the project moving.
```

### ACCEPTANCE MESSAGE (draft — releases with your verbiage sign-off)
```
Thank you again — the localization structure is in place and the store
listing is merged/merging. Two small notes: the English listing changed
in two paragraphs (the F-Droid build description and the NonFreeNet
note) after your translation — a quick sync pass on those two in the
es-ES files keeps the listings 1:1, and we're happy to walk through
it. For the app strings: apps/android/i18n/ — en.ts is the source of
truth; an es.ts typed `typeof en` makes the compiler refuse an
incomplete translation. CONTRIBUTING.md at the repo root has the copy
laws (GURU amounts carry two decimals, LITE/PRO caps, product names
never translated, no "subscription/discount" vocabulary). Post-merge,
the changes reach F-Droid on their next update cycle. We'd love to have
you translate the app UI to Spanish — contributions like yours are
exactly what keeps the project moving.
```

---

## §E — IN-APP VOICE (updated rate line per ruling)

Full source: `apps/android/i18n/en.ts` (585 keys). Samples:

- Update sheet: `Version {version} — {mb} MB` · `Upgrade Now` · the
  Play Protect pre-warn as shipped
- GURU: `GURU balance` · **`AI agent turns — Sage & The Elder
  (1.00 GURU = $1.00)`** (updated this wave) · the wallet balance
  itself keeps its exact 6-decimal ledger display (`12.400000 GURU`)
  — that is the balance, not a price; say the word if you want the
  wallet display at 2 decimals too (it changes pinned tests + the USD
  mirror)
- Plans: `Rootz LITE — $2.00 / 30 days` · `Rootz PRO — $15.00 / 365
  days` · `Guardian Angel LITE — $5.00 / 30 days` · `Guardian Angel
  PRO — $30.00 / 365 days`

---

## §F — YOUR RULINGS, RECORDED

1. GURU values carry 2 decimals (law amended) — ✅ applied (app rate
   line updated; web already obeyed).
2. Cape line: **STAYS** — ✅ recorded.
3. Acceptance tone: **warm/direct/no emoji** — ✅ recorded (CONTRIBUTING.md
   + §D draft).
4. es-ES = **generic Spanish** covering es-US/es-MX — ✅ recorded
   (CONTRIBUTING.md).
5. **CONTRIBUTING.md** — ✅ created (v1, iterate over sessions).
6. F-Droid-build paragraph — ✅ corrected in the shipped listing.
7. NonFreeNet note — ✅ corrected in the shipped listing ("optional
   cloud-based services: account sync and backup storage" / "The cloud
   services are NOT FREE software (FOSS)").

---

## §G — MY REVIEW OF THE STORE DESCRIPTION — RULED 2026-12-21 evening

> **OUTCOME:** G1 **YES** (Device-control section in — shipped, commit
> d084b46, en-US 3788/4000). G2 **REVERSED into a correction order** —
> the updater must ride OUR API, not api.github.com; no technical
> blockage (it was a zero-backend convenience); handoff delivered to
> the api lane (docs/HANDOFF-2026-12-21-api-release-endpoint.md);
> the 'only network destination' sentence is restored in the listing
> and becomes truthful again once the correction ships. G3 **YES**
> as approved (with the G2 sentence removed). The proposed listing
> below is superseded by the shipped text (the G2 sentence removed,
> everything else as composed).

### Original recommendations, for the record

### G1 — The Device hub is completely missing from the listing
Months of shipped features have zero listing presence: App Manager
(inventory + root-tier sizes), Firewall & Package Control (root
uid-scoped + local VPN tier), the tracker scan (Exodus Privacy DB),
disk cleanup, CorpseFinder, Privacy Lockdown, the read-only file
explorer, the components manager. **This is the biggest gap** — the
listing sells the 2026-11 app, not the current one.

### G2 — The updater makes a shipped sentence inaccurate
"The only network destination is rootmyandroid.com" is no longer true:
since 26.12.22 the app auto-checks `api.github.com` **once per 24h**
(never on Play installs — measured in App.tsx:445, the check is
install-source-gated), and downloads the APK from GitHub release
assets after your consent. F-Droid's audience is exactly the audience
this applies to. **Honesty demands the listing say it.**

### G3 — The char budget is the binding constraint
F-Droid's full_description limit is 4000 chars. The ruled corrections
alone pushed us to 4104 — I had to tighten the convergence paragraph
to land at 3996. G1 + G2 need ~700 chars freed. So the right move is
**one rebalanced listing, not piecemeal patches**. Below is the full
composed proposal (measured 3994/4000 — verified after trim). Trim
choices I made, all
reversible by you: backup-audit/encrypted-backups/QR paragraphs
tightened without losing facts; the intro's third paragraph folded
into the safety section; the updater disclosed in DESIGNED FOR SAFETY.

### THE PROPOSED REBALANCED LISTING (for your review — not shipped)

Every Android deserves a cape — learn how to release its FULL power.

Most Android "root checker" apps guess. This one shows you the evidence, teaches you what it means, and links the guides for the rest of the way.

It reads your device's real state straight from the system, grades what it finds, and shows the raw properties behind every line. Free, no account.

WHAT IT DOES

■ Device scan
One tap collects your device's real properties (build fingerprint, bootloader and verification state, SELinux mode and more, read from the system) and the root-side facts: where <b>su</b> exists and which root-management packages are installed. The rules engine grades bootloader state, root presence and integrity — and shows the raw evidence behind every line. Values your device does not report show as "unknown" — the app never guesses. Every property it reads is browsable in a searchable list.

■ Backup audit
A second read-only audit reads, from the OS itself, whether each installed app allows its data in Android's auto-backup — and shows how much of your backup set participates, excluded apps listed. A backup cloud silently skipping your messenger or authenticator is the classic data-loss surprise; this makes it visible before you need the backup.

■ Encrypted backups
Store a snapshot on your account, encrypted on the device with an AES-256-GCM key that lives in the Android Keystore and never leaves it — the server only receives ciphertext. Lose the key and the backup is gone: we cannot read or recover it.

■ Device control
A whole hub beyond the scan: every installed app with real sizes (root tier), per-app network control — a firewall that survives reboots on rooted phones, or a local VPN tier without root — a tracker scan matching installed apps against the public Exodus Privacy database, cache-side cleanup, leftover data of uninstalled apps, lock-state privacy automation (radios off at lock, back on at unlock), a component browser, and a read-only file explorer with full file facts on root.

■ Device pairing by QR
Scan a pairing code with the camera; it is stored on this phone, listed under Devices, removable anytime. Decoding runs locally with the Apache-licensed ZXing library — the camera image never leaves the device.

■ Tools
Quick reads you would otherwise need a terminal for: battery, storage, and direct links to the rooting, bootloader and logcat guides.

■ Your account, your terms
Accounts are a number and nothing else — no email, no name, no tracking identity. Create one in the app, then sync an audit or store a backup. Everything else works fully offline.

DESIGNED FOR SAFETY

The scanner is strictly read-only: it never flashes, never writes, never requests root for itself (the <b>su</b> check is a PATH lookup, not an execution), and never touches other apps' data. There is no advertising and no tracking SDK of any kind. Crash reports and anonymous usage statistics are strictly opt-in and OFF by default, never include account numbers, device identifiers or personal data, and can be switched off anytime. Update checks hit api.github.com at most once per 24 hours (never on Play installs), and an APK is only downloaded after you tap Upgrade — signature-verified, then handed to the phone's own installer. All other network destinations are rootmyandroid.com, and only when you press a sync or backup button — or, with telemetry enabled, for the anonymous reports themselves.

Free and open source (MIT). Every build is the same app — create an account in the app, and your real GURU balance and plan time show there. Buying stays on the web at https://rootmyandroid.com/account — no in-app billing, no store billing, no stored card.

Anti-feature note (NonFreeNet): the app talks to https://rootmyandroid.com/v1 for optional cloud-based services: account sync and backup storage. The cloud services are NOT FREE software (FOSS) and cannot be self-hosted from within the app; the scan, the audit, pairing and the tools work without it.

### Two smaller observations (no copy proposed)

- **The in-app updater + F-Droid culture:** their community prefers
  updates delivered through their repo. Our updater is consent-first,
  signature-pinned, and install-source-gated — but a maintainer may
  still ask. Options: keep + disclose (my lean — the listing text
  above does), or flavor-gate the updater off in a future fdroid
  release. Your call; no action today.
- **The es-ES PR translates the two paragraphs you just changed.**
  After the verbiage sign-off, the contributor gets a two-paragraph
  sync note (drafted in §D) — no retranslation needed.
