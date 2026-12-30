// src/data/android-generations.ts — the Android-version → kernel-generation
// reference. The /generations page reads this. EVERY ROW VERIFIED against
// the authoritative sources (2026-12-30): AOSP's own common-kernels doc
// ("The KMI is uniquely identified by the kernel version and the Android
// platform release, so the branches are named ANDROID_RELEASE-KERNEL_
// VERSION"; "the 6.1 GKI kernel for Android 14 is named android14-6.1";
// "For Android 15, the GKI kernel android15-6.6 was introduced") + the
// ACK ground truth (the kernel/common branch list on android.googlesource:
// android12-5.10/5.4, android13-5.15/5.10, android14-6.1/5.15,
// android15-6.6, android16-6.12/6.15, android17-6.18 — all live refs).
//
// THE DEVICE NUANCE (stated on the page, verified on our own fleet): the
// table = what each Android VERSION introduces; a specific PHONE'S walk is
// the maker's pairing choice — the Pixel 6a ran its launch 5.10 straight
// through Android 15 and jumped generations at 16 and 17.

export interface AndroidGeneration {
  version: string // "Android 12"
  year: string // "2021"
  gkiClass: string // the NEW kernel class this version introduces
  alsoCarried: string // the carried-forward class(es)
  note: string // one honest line
}

export const GENERATIONS: AndroidGeneration[] = [
  {
    version: 'Android 12',
    year: '2021',
    gkiClass: '5.10',
    alsoCarried: '5.4 (legacy)',
    note: 'The Generic Kernel Image launches — the first Android where kernel and vendor drivers split into a stable, separately-updated pair.',
  },
  {
    version: 'Android 13',
    year: '2022',
    gkiClass: '5.15',
    alsoCarried: '5.10',
    note: 'The second GKI generation. Devices launched on 5.10 (like the Pixel 6a) kept it — the maker chooses the pairing, not the version number alone.',
  },
  {
    version: 'Android 14',
    year: '2023',
    gkiClass: '6.1',
    alsoCarried: '5.15',
    note: 'The android14-6.1 KMI. Long-term-support class — many devices that started on 5.10/5.15 eventually re-paired here.',
  },
  {
    version: 'Android 15',
    year: '2024',
    gkiClass: '6.6',
    alsoCarried: '6.1',
    note: 'The android15-6.6 KMI introduced alongside the carried 6.1 class.',
  },
  {
    version: 'Android 16',
    year: '2025',
    gkiClass: '6.12',
    alsoCarried: '6.6 (+ a 6.15 branch)',
    note: 'The 6.12 LTS becomes the GKI class. This is the generation where the Pixel 6a moved off its launch kernel — to 6.1-era device sources.',
  },
  {
    version: 'Android 17',
    year: '2026',
    gkiClass: '6.18',
    alsoCarried: '6.12',
    note: 'The current generation. The December 2026 Pixel 6a factory build pairs with a 6.18 kernel — the class our newest kernels build against.',
  },
]

export interface FleetWalk {
  device: string // marketing name
  codename: string
  walk: string // the kernel-generation walk in plain language
  status: string // the fleet status line
}

// The fleet walks — OUR OWN verified receipts, not the generic table.
export const FLEET_WALKS: FleetWalk[] = [
  {
    device: 'Pixel 5 (redfin)',
    codename: 'redfin',
    walk: '4.19 for its whole life — the pre-GKI era: kernel and drivers fused in one image.',
    status: 'Orphaned November 2023. Our kernel: built from the bit-exact public source, live today.',
  },
  {
    device: 'Pixel 3 (crosshatch)',
    codename: 'crosshatch',
    walk: '4.9 for its whole life — launched pre-GKI, ended with Android 12.',
    status: 'Orphaned after the 4.9 line ended. Our kernel: live today.',
  },
  {
    device: 'Pixel 6a (bluejay)',
    codename: 'bluejay',
    walk: '5.10 at launch (Android 12) → held 5.10 through Android 15 → 6.1-class sources in the Android 16 era → 6.18 with the December 2026 Android 17 factory build.',
    status: 'The walk in full: one phone, four kernel generations. Our newest kernels build against the 6.18 class.',
  },
  {
    device: 'Pixel 7 (panther)',
    codename: 'panther',
    walk: '5.10 at launch (Android 13) → held 5.10 through its final 2025 updates — then Google deleted the sources.',
    status: 'The most-orphaned phone we cover. Our kernel: building now from the GrapheneOS-archived final sources.',
  },
]
