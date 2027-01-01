# HANDOFF — WEB + ANDROID — the Rootz feature listing + pricing overhaul — 2027-01-01

> **STATUS (2027-01-01): RELEASED in v27.1.2** (tag `v27.1.2` @ `5f619ba`, `docs/HANDOFF-2027-01-01-v27.1.2-release-cut.md`); the §4 open items were closed in the same wave (the /rootz copy updated, BYO AI Provider implemented, the mobile Plans screen overhauled).

**From:** the web + android lane · **To:** the next session
**Branch:** `rootz-feature-listing` @ `1c2aba5` (off `origin/master`
`94fd625`; AWAITS REVIEW/MERGE — master pushes are release events only)
**Owner orders (2027-01-01):**
- "i want to add a NEW ROOTZ PRO feature: Bring Your Own AI Provider"
- "i feel like we're missing a lot from https://rootmyandroid.com/pricing/
  which ALSO needs a lot of work — let's try to get EVERYTHING listed in
  both locations"
- "let's also mention that everything in LITE is included in PRO"
- "BOTTOM LINE IS THAT ROOTZ IS VERY LITE IN LISTING FEATURES,
  ESPECIALLY ON MOBILE"

## §1 — The new feature lists

**Rootz LITE** ($2.00 / 30 days) — 7 features:
1. On-device AI — the AI Harness (included, never GURU)
2. Relay tunnel + remote terminal — end-to-end encrypted
3. Secure-sync clients — approve every new client on the phone
4. Metered Log Analysis — 10 runs per rolling 30 days
5. Root health check
6. Encrypted cloud backups — 72-hour ephemeral, 5 GB
7. 30-day term — add time anytime

**Rootz PRO** ($15.00 / 365 days) — 7 features:
1. **Everything in Rootz LITE** (the "everything in LITE is included in
   PRO" order)
2. Unmetered Log Analysis
3. Terminal Editor
4. **Bring Your Own AI Provider** (NEW — the owner's order; listing only,
   no client implementation in this branch)
5. Encrypted cloud backups — 365-day retention, 5 GB
6. Independent 1-year term
7. Combines with any Guardian Angel plan — or stands alone

**Guardian Angel LITE/PRO** — the two cloud-backup lines REMOVED (the
api's r.105 ruling: cloud backups are ROOTZ-ONLY; the Rootz tiers now
carry the backup lines — LITE 72-hour ephemeral 5 GB, PRO 365-day
retention 5 GB):
- LITE (4): Read installed apps · Read messages · Cover up to 2 devices ·
  30-day term — add time anytime
- PRO (7): Everything in Guardian Angel LITE · Read call logs · View
  photos & media · View camera & video · Cover up to 5 devices · 365-day
  term — add time anytime · Switch between LITE and PRO anytime

## §2 — Where the lists live

- **Web**: `apps/web/src/i18n/<locale>/pricing.ts` ×7 — the
  `guardianTiers` / `rootzTiers` `features` arrays (the `/pricing` page
  renders them; the Offer JSON-LD description joins them).
- **Android**: `apps/android/i18n/<locale>.ts` ×7 — the `plan_*_f*` keys
  (`plan_rootz_lite_f1..f7`, `plan_rootz_pro_f1..f7`,
  `plan_guardian_lite_f1..f4`, `plan_guardian_pro_f1..f7`) +
  `apps/android/shared.tsx` `planCatalog()` (rootz 2+2 → 7+7, guardian
  pro 6 → 7). The Plans screen (`PricingScreen.tsx`) renders
  `plan.features` as the ▸ rows.

## §3 — Gates

- Android (apecsdev-namecheap): tsc only the pre-existing
  `usb-host.ts(264,47)`; jest **13 suites / 290 tests**; lint only the
  pre-existing `RootDeviceScreen.tsx:113`; gate-10 **174 controls / 0
  dead**.
- Web (apecsdev VM): astro check **0 errors**; build **1072 pages**.

## §4 — Open (not in this branch)

- The `/rootz` product-page copy (`apps/web/src/i18n/<locale>/rootz.ts`)
  was not touched — it still describes the old PRO list (Log Analysis,
  archive manager, VNC, RDP).
- The `/pricing` page layout was not touched — this branch changes the
  feature lists only.
- No `build_only` / Pixel 5 install for this branch yet.
- "Bring Your Own AI Provider" is a listing item only — no client code
  implements it yet.
