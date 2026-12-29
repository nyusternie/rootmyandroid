// apps/android/build-flavor.ts — build-flavor flag, BASE module
// (appstore flavor, dev server, Jest).
//
// metro.config.js redirects the './build-flavor' specifier to
// ./build-flavor.fdroid.ts ONLY while bundling the `fdroid` Android flavor
// (Gradle exposes the flavor to Metro no other way than the bundle task
// name). Every other context — appstore, `react-native start`, Jest —
// resolves this base file, so the default below MUST stay false.
//
// Consumed by App.tsx to gate the billing UI and paid-tier copy: the
// fdroid build ships no billing surface at all (r.14) — the state is
// real, not free, with plain-text web direction only (r.15/r.16,
// superseding the 2026-11-13 everything-free posture now that billing is
// live; F-Droid policy — see docs/FDROID-SUBMISSION-PLAN.md and the
// the reference app fdroiddata!50457 precedent).

export const IS_FDROID_BUILD = false;
