<!-- docs/HANDOFF-2027-01-01-navbar-float-guru-topup-path.md -->
# HANDOFF — 2027-01-01 — the floating Concierge nav button (navbar back to normal) + the GURU History → GURU Energy top-up path

**Branch:** `concierge-guru-lock` @ `1887ce23` (NOT merged — the pending branch).
**Build:** build_only `53201737539` green → APK sha256 `4a1905b5d110e9ab0429c4bcfac8768755ba696da0ea9e997d6eee895b98da7f` (16,526,511 B), installed on the Pixel 3 (`8CHX1PEQ1`), sha256 verified on device.
**Gates (apecsdev-namecheap VM, /tmp/gate-harness @ 1887ce2):** jest 23 suites / 421 tests green; gate-10 253 controls / 0 dead; tsc only the pre-existing `usb-host.ts(264,47)` TS2345; eslint 0 errors (1 pre-existing `RootDeviceScreen.tsx:113` warning-class error) + 277 warnings.

## Owner orders (verbatim)

1. "the navbar is stretched tall, because of the CENTER (Concierge) button — i want you to reduce the height of the navbar (back to normal) while letting the center button 'float' over — i would also like the CENTER to be solid color"
2. "when i click on the `GURU` balance, it brings up my GURU HISTORY, but there is no path to get to the TOP-UP SCREEN FROM HERE"

## 1. The floating Concierge button (navbar back to normal)

**Was:** the featured TabButton lived in the dock row with `featuredCell: { flex: 1.8, marginBottom: 8 }` and `className="items-center py-1.5"` — the 44dp featured wrap + 12dp padding + 8dp lift margin made the cell 64dp vs the regular 44dp, stretching the whole bar to ~76dp.

**Now (`apps/android/shared.tsx` + `apps/android/App.tsx`):**
- The bar is back to the normal tab height: the featured button is no longer a row child. The dock is wrapped in a column wrapper (`<View className="mx-3 mb-2" style={{ paddingTop: 16 }}>`): the bar (`flex-row items-end ... px-1 py-1.5`, elevation 6) holds the 4 regular tabs + a `flex: 1.8` spacer (the ring's horizontal clearance); the featured TabButton is a direct child of the wrapper with `featuredCell: { position: 'absolute', top: 0, alignSelf: 'center', width: 84, height: 44, alignItems: 'center', justifyContent: 'center', elevation: 8 }` — a sibling of the bar with elevation 8 (draws over the bar's 6), centered horizontally by the column wrapper's `alignSelf: 'center'`.
- The wrapper's `paddingTop: 16` is the transparent band above the bar — it makes the protruding part of the button TOUCHABLE (Android only dispatches touches inside the parent's bounds; a transform lift inside the row would have made the top 16dp dead).
- **Solid color:** the featured pill is now always solid yellow `#fcee0a` (was `opacity: active ? 1 : pressed ? 0.4 : 0`), the icon is always dark `#05070a` (was `active ? '#05070a' : '#00f0ff'`), press feedback = opacity 0.85. The permanent cyan ring is unchanged.
- Measured on the Pixel 3 (1080×2160, 2.75 density): the Concierge Pressable `[425,1814][656,1935]` = 231×121px = 84×44dp; the regular tabs `[41,1875][213,1992]`; the bar spans ~1861..2005 (~144–150px ≈ 52–55dp, the normal height — the pre-fix bar carried the 20dp featured stretch). The pill protrudes ~16dp above the bar's top edge. Pixel-sampled: (540,1828) = (252,238,10) yellow (Scan tab active, so the center is solid even when NOT active); (540,1905) = (5,7,10) the dark icon. Tap at (540,1825) — in the protruding band above the bar — opened CONCIERGE ✓ (touch works in the overflow).

## 2. The GURU History → top-up path

**Was:** `GuruStatementScreen` (the header GURU chip's GURU History modal) carried only the plain standing note — no way to reach the in-app GURU Energy top-up screen.

**Now:**
- `apps/android/screens/GuruStatementScreen.tsx`: new optional prop `onOpenTopUp?: () => void`; the balance panel carries `{onOpenTopUp ? <PrimaryButton label={t('concierge_topup_btn')} onPress={onOpenTopUp} /> : null}` (the same `concierge_topup_btn` 'Top Up GURU Energy' button the Account GURU panel uses); the header comment updated (the old "v1 web-only payments — no tappable payment links" line is gone).
- `apps/android/App.tsx`: `<GuruStatementScreen ... onOpenTopUp={() => { setStatementOpen(false); setGuruTopUpOpen(true); }} />` (the same close-one-open-the-other pattern as the Account modal's `onOpenGuruTopUp`).
- Verified on the Pixel 3: GURU chip → GURU History modal shows `TOP UP GURU ENERGY` `[74,710][1006,828]` → tap → the GURU ENERGY screen (CURRENT BALANCE / AMOUNT (USD) / CHOOSE A COIN) opens ✓.

## Files changed

- `apps/android/shared.tsx` — TabButton featured (comment, Pressable className, solid pill/icon colors, `featuredCell` absolute floating style).
- `apps/android/App.tsx` — the dock wrapper + spacer + floating TabButton; the `onOpenTopUp` prop pass.
- `apps/android/screens/GuruStatementScreen.tsx` — the `onOpenTopUp` prop + the TOP UP GURU ENERGY button + the comment.

## Next

- Awaits the owner's review of the branch (the pending `concierge-guru-lock` work: GURU lock, Terminal 402, Hazel GUEST SERVICES, GURU Energy screen, text size, Master Key wire fix, this wave) → merge → next release cut (the release-cut sign-off law applies: no version bump/tag/release without the owner's explicit GO in the same session).

## Follow-up (owner order, same day): the icon bigger + the button pushed downward

Owner: "i would like the icon to be bigger and push DOWNWARD" (on the
`featuredCell` snippet). Branch `concierge-guru-lock` @ `3c8dce12`:
- the featured icon size 36 -> 44 (fills the 44dp pill);
- `featuredCell` top 0 -> 10 (the pill sits 10dp lower — ~6dp above the
  bar's top edge instead of 16).

Measured on the Pixel 3 (1080×2160): the Concierge Pressable
`[425,1842][656,1963]` (was `[425,1814][656,1935]` — 28px = 10dp lower);
the yellow pill bbox 231×121px = 84×44dp; the dark icon glyph bbox
100×100px (was ~82px at 36dp); the bar bg top unchanged at 1861; tap at
(540,1846) — above the bar — still opens CONCIERGE ✓. build_only
`53203795100` green, APK sha256
`328793784585b689c4d4b143b9ff03d98895be363f0526f8fd8dca76cab00a42`
(16,526,511 B) installed on the Pixel 3 (sha256 verified on device).
