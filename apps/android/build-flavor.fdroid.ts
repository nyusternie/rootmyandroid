// apps/android/build-flavor.fdroid.ts — build-flavor flag, FDROID variant.
// metro.config.js maps the './build-flavor' specifier to this file only
// while bundling the fdroid flavor. F-Droid builds ship NO billing UI
// (r.14: no app code ships with the rail) — but the product is NOT
// "everything free": accounts, plans, and GURU balance are real, and
// top-ups happen on the web at rootmyandroid.com/account via plain-text
// direction only (r.15/r.16 — the truthful-fdroid posture superseding
// the 2026-11-13 everything-free ruling now that real billing is live).
// See App.tsx for the gates this drives.

export const IS_FDROID_BUILD = true;
