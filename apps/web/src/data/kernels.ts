// src/data/kernels.ts — the shipped-kernel index. The /kernels page and
// the Device.astro cross-link panel read this; the TWRP-generated
// device-collection files (src/content/devices/*.md, "do not edit by
// hand" — frontmatter edits DIE on the next re-sync) are NEVER the
// source for kernel state. This file is the tracked source: one row per
// shipped release, future devices = one row, zero layout edits.
// Artifact facts verified live 2026-12-25 (release asset fetched:
// byte-exact size + sha256).
export interface KernelRelease {
  device: string // marketing name, e.g. "Pixel 5"
  codename: string // the Device.astro frontmatter match key
  version: string // e.g. "v0.1.0"
  releaseUrl: string // GitHub release (asset + notes) — the trust surface
  repoUrl: string // the public build book (sources, pins, patches)
  plainDocUrl: string // the plain-English flash + troubleshooting doc
  sha256: string // the release asset hash — must match the asset byte-for-byte
  sizeBytes: number
  requirements: string // one technical line (release notes carry the detail)
  live: boolean
}

export const KERNELS: KernelRelease[] = [
  {
    device: 'Pixel 5',
    codename: 'redfin',
    version: 'v0.1.0',
    releaseUrl:
      'https://github.com/nyusternie/rootmyandroid-kernels/releases/tag/rootmyandroid-redfin-v0.1.0',
    repoUrl: 'https://github.com/nyusternie/rootmyandroid-kernels',
    plainDocUrl:
      'https://github.com/nyusternie/rootmyandroid-kernels/blob/main/docs/flashing-plain-english.md',
    sha256: 'caadff4c622e324518c92cc971d196c74a9480e7e6d022d23e99c692d8de6b8b',
    sizeBytes: 100663296,
    requirements: 'Unlocked bootloader · firmware UP1A.231105.001.B2 · active slot b',
    live: true,
  },
]

export function kernelFor(codename: string): KernelRelease | undefined {
  return KERNELS.find((k) => k.live && k.codename === codename)
}
