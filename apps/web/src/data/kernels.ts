// src/data/kernels.ts — the shipped-kernel index. The /kernels page, the
// /kernel/<codename> detail pages and the Device.astro cross-link panel
// read this; the TWRP-generated
// device-collection files (src/content/devices/*.md, "do not edit by
// hand" — frontmatter edits DIE on the next re-sync) are NEVER the
// source for kernel state. This file is the tracked source: one row per
// shipped release, future devices = one row, zero layout edits.
// Artifact facts verified live 2026-12-27 (the admin handoff
// HANDOFF-2026-12-27-web-kernels-cards.md + the release assets fetched:
// boot-image sha256 byte-exact on both devices).
// 2026-12-31: the /kernels UI rework (admin handoff
// HANDOFF-2026-12-31-web-kernels-ui.md) — the card grid + the per-kernel
// detail pages read `banner` + `highlights`; the bluejay row (Pixel 6a,
// the second EXPERIMENTAL kernel — HANDOFF-2026-12-31-web-bluejay-card.md)
// landed in the same wave; `bootImage` names the GKI-class boot-image
// asset (boot-<codename>-<version>.img — the pre-GKI convention carries
// the boot-rootmyandroid- infix; verified against the release assets).
export interface KernelRelease {
  device: string // marketing name, e.g. "Pixel 5"
  codename: string // the Device.astro frontmatter match key
  version: string // date-based, e.g. "v26.12.27"
  releaseUrl: string // GitHub release (both assets + notes) — the trust surface
  repoUrl: string // the public build book (sources, pins, patches)
  plainDocUrl: string // the plain-English flash + troubleshooting doc
  sha256: string // the BOOT-IMAGE asset hash — must match byte-for-byte
  sizeBytes: number // the boot-image asset size
  moduleZipSha256?: string // the boot-animation MODULE zip hash (the GKI-class
  // releases ship no module zip — the stock vendor modules stay in place)
  moduleZipBytes?: number
  requirements: string // one technical line (release notes carry the detail)
  blurb: string // the per-device card paragraph
  live: boolean
  banner: string // the card banner / detail-page hero poster (1200x630 PNG on the media host)
  highlights: string[] // the 2-3 card chips (minimal card verbiage — no paragraphs)
  bootImage?: string // the boot-image asset filename when it differs from the
  // pre-GKI convention (boot-rootmyandroid-<codename>-<version>.img); the
  // GKI-class releases ship boot-<codename>-<version>.img
  // The KEEP-ALL-GENERATIONS policy (owner order 2026-12-30): every kernel
  // generation we build stays published — an OTA that moves the fleet never
  // retires the kernel that pairs with the firmware a phone still runs. A
  // device CAN carry multiple rows (one per generation); this field names the
  // firmware era the kernel pairs with, rendered on the card.
  firmwareEra?: string // e.g. "Pairs with the Android 17 firmware (kernel 6.18 class)"
  experimental?: boolean // EXPERIMENTAL LABEL LAW (owner order 2026-12-30):
  // true until the kernel is PHYSICALLY TESTED ON-DEVICE by the team —
  // the /kernels card then shows the amber EXPERIMENTAL chip + the polite
  // disclaimer (never red, never warnings — rootmyandroid-kernels
  // docs/RELEASE-LABELS.md). Flip to false/omit the day the proof lands.
}

export const KERNELS: KernelRelease[] = [
  {
    device: 'Pixel 5',
    codename: 'redfin',
    version: 'v26.12.27',
    releaseUrl:
      'https://github.com/nyusternie/rootmyandroid-kernels/releases/tag/rootmyandroid-redfin-v26.12.27',
    repoUrl: 'https://github.com/nyusternie/rootmyandroid-kernels',
    plainDocUrl:
      'https://github.com/nyusternie/rootmyandroid-kernels/blob/main/docs/flashing-plain-english.md',
    sha256: '2d2e2501a3981c75f56b69bfc77e03925e740e6353f687bcde4425b432c0c339',
    sizeBytes: 14079849,
    moduleZipSha256: '21bf519766417c8a8b9cfdaf12d2d8f30811a8eea816f4abec4417ce65edc02c',
    moduleZipBytes: 20359402,
    requirements: 'Unlocked bootloader · the KernelSU Next manager app (v3.4.2+)',
    blurb:
      'Google shipped the Pixel 5\u2019s last kernel in November 2023 — upstream Linux ended that line in December 2024. This kernel is built from the bit-exact public source of the running firmware with the stock\u2019s own toolchain, KernelSU-Next integrated, vermagic matched so the stock vendor modules load unmodified.',
    banner: 'https://media.rootmyandroid.com/img/kernel/redfin.png',
    highlights: ['Kernel 4.19', 'Android 14 firmware', 'Root built in'],
    live: true,
  },
  {
    device: 'Pixel 3',
    codename: 'crosshatch',
    version: 'v26.12.27',
    releaseUrl:
      'https://github.com/nyusternie/rootmyandroid-kernels/releases/tag/rootmyandroid-crosshatch-v26.12.27',
    repoUrl: 'https://github.com/nyusternie/rootmyandroid-kernels',
    plainDocUrl:
      'https://github.com/nyusternie/rootmyandroid-kernels/blob/main/docs/flashing-plain-english.md',
    sha256: '37fd0085723dba81d6959caeb92b6de86ae06f1dc3a8a8ac546949fba9a24701',
    sizeBytes: 31035392,
    moduleZipSha256: 'cf15a7872d6d94bd5fe6670fb258b9a08a554361de1958a72ab38950373bdbe2',
    moduleZipBytes: 20308987,
    requirements: 'Unlocked bootloader · the KernelSU Next manager app (v3.4.2+)',
    blurb:
      'The Pixel 3\u2019s kernel line ended with Android 12 — the 4.9 family, and upstream 4.9 went end-of-life in January 2023. Built from the bit-exact public source of the running firmware, KernelSU-Next integrated, the stock wlan vendor module loading unmodified (the vermagic-matched build).',
    banner: 'https://media.rootmyandroid.com/img/kernel/crosshatch.png',
    highlights: ['Kernel 4.9', 'Android 12 firmware', 'Root built in'],
    live: true,
  },
  {
    device: 'Pixel 7',
    codename: 'panther',
    version: 'v26.12.31',
    releaseUrl:
      'https://github.com/nyusternie/rootmyandroid-kernels/releases/tag/rootmyandroid-panther-v26.12.31',
    repoUrl: 'https://github.com/nyusternie/rootmyandroid-kernels',
    plainDocUrl:
      'https://github.com/nyusternie/rootmyandroid-kernels/blob/main/docs/flashing-plain-english.md',
    sha256: 'ab8d13bc52aac46fe6a7bce4b0a3221fdd76e06d29e6ea65daf5da98c064d387',
    sizeBytes: 67108864,
    requirements: 'Unlocked bootloader · the KernelSU Next manager app (v3.4.2+)',
    blurb:
      'Google deleted the Pixel 7\u2019s kernel sources at end-of-life; this build resurrects them from the GrapheneOS archive — the full 5.10 GKI base compiled from source with KernelSU-Next integrated, the 243 device modules rebuilt against it, composed into the current Android 17 GrapheneOS boot image with the stock AVB footer kept byte-identical.',
    firmwareEra:
      'Pairs with the current GrapheneOS release (Android 17 userspace, December 2026 patch) riding the same 5.10 GKI kernel.',
    banner: 'https://media.rootmyandroid.com/img/kernel/panther.png',
    highlights: ['Kernel 5.10 GKI', 'Android 17 firmware', 'Root built in'],
    bootImage: 'boot-panther-v26.12.31.img',
    experimental: true,
    live: true,
  },
  {
    device: 'Pixel 6a',
    codename: 'bluejay',
    version: 'v26.12.31',
    releaseUrl:
      'https://github.com/nyusternie/rootmyandroid-kernels/releases/tag/rootmyandroid-bluejay-v26.12.31',
    repoUrl: 'https://github.com/nyusternie/rootmyandroid-kernels',
    plainDocUrl:
      'https://github.com/nyusternie/rootmyandroid-kernels/blob/main/docs/flashing-plain-english.md',
    sha256: 'b8373041ca9301fbfb1d190607e6f42b6b75b127d343f7b79780f0a5608c4726',
    sizeBytes: 67108864,
    requirements: 'Unlocked bootloader · the KernelSU Next manager app (v3.4.2+)',
    blurb:
      'The most popular Pixel gets the fleet treatment: the 6.18 GKI kernel of the Android 17 era, built entirely from source with KernelSU-Next integrated, the 336 device modules rebuilt against it, composed into the stock factory boot image with the AVB footer kept byte-identical.',
    firmwareEra:
      'Pairs with the current Android 17 factory firmware (CP4A.261205.008.B2) riding the same 6.18 GKI kernel.',
    banner: 'https://media.rootmyandroid.com/img/kernel/bluejay.png',
    highlights: ['Kernel 6.18 GKI', 'Android 17 firmware', 'Root built in'],
    bootImage: 'boot-bluejay-v26.12.31.img',
    experimental: true,
    live: true,
  },
]

export function kernelFor(codename: string): KernelRelease | undefined {
  return KERNELS.find((k) => k.live && k.codename === codename)
}

/** The boot-image asset filename for a row — the GKI-class releases ship
 *  boot-<codename>-<version>.img (`bootImage`); the pre-GKI convention
 *  carries the boot-rootmyandroid- infix. */
export function bootImageName(k: KernelRelease): string {
  return k.bootImage ?? `boot-rootmyandroid-${k.codename}-${k.version}.img`
}
