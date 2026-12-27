// src/data/oem-hubs.ts — the manufacturer hub index (the SEO wave,
// 2026-12-27, admin handoff
// rootmyandroid-admin/docs/HANDOFF-2026-12-27-web-manufacturer-hubs.md —
// owner order: "i want to create INDIVIDUAL PAGES FOR EVERY
// MANUFACTURER — THIS IS PRIMARILY FOR SEO"). The priority order is the
// live device_audits data (their handoff §"The why"): Samsung → Xiaomi →
// Google → Motorola → the budget hub; the top-4 = 73% of the named
// audit rows. The chips are the SEED data from that handoff — real
// first-party audit counts, refreshed by the admin lane on cadence (the
// live table is the source; this static file is the ONLY channel — the
// site is static, no server call). Copy laws: shipped facts only, all
// substance facts source from the admin handoff; no model-family names;
// NO future-tense teases (other devices = the request CTA, per the
// NEW-DEVICE ADD LAW); no pricing around kernels; the audit counts are
// the trust surface — never round them.
//
// The corpus `oem:` frontmatter values are imported VERBATIM (casing
// variants exist: 'OnePlus'/'Oneplus', 'TECNO'/'Tecno',
// 'Motorola'/'motorola', 'ZUK'/'Zuk'/'ZUK / Lenovo' — measured
// 2026-12-27), so hub membership is a CASE-INSENSITIVE match (the
// audit-triad law: no silent filter misses from casing mismatches). The
// budget hub is the FALLBACK: every corpus device whose oem is not in
// the big-4 set lands there — the handoff's internal-link structure
// ("every /device/<codename> page gains its manufacturer-hub link" =
// "the strongest internal-link move available to us") and its own
// framing ("the query space the big sites ignore") both read strongest
// with full coverage; the hub says so honestly (budget & whitebox PLUS
// every other manufacturer, one index).

export interface OemChip {
  /** The audited device, as its owner typed/model-detected it. */
  model: string
  /** First-party audit rows for this model (the live device_audits table). */
  audits: number
}

export interface OemHub {
  /** URL slug: /manufacturers/<slug>/ */
  slug: string
  /** Short hub name used in headings and panels. */
  name: string
  /** The HTML <title>. */
  title: string
  /** The meta description (also renders nowhere — mirrors the lede). */
  description: string
  /** Hero eyebrow line. */
  eyebrow: string
  /** H1. */
  h1: string
  /** Hero lede paragraph. */
  lede: string
  /** The bootloader-unlock policy substance (the thin-content law). */
  policy: string[]
  /** The OEM's typical root blockers. */
  blockers: string[]
  /** "Most audited on our platform" chips (first-party audit counts). */
  chips: OemChip[]
  /** Optional also-sighted line rendered under the chips. */
  sighted?: string
  /** Case-insensitive frontmatter oem values belonging to this hub. */
  oemMatch: string[]
  /** The fallback hub takes every corpus device not matched above. */
  fallback?: boolean
  /** The device-page panel CTA label. */
  panelCta: string
}

export const OEM_HUBS: OemHub[] = [
  {
    slug: 'samsung',
    name: 'Samsung',
    title: 'Samsung bootloader unlock & root — every model we catalog | Root My Android',
    description:
      'Samsung bootloader unlocking explained honestly: the Knox e-fuse, the OEM-unlock toggle, the US-carrier-model lock reality, the root blockers — plus every Samsung Galaxy model we catalog and a free device scan.',
    eyebrow: 'Samsung · the Galaxy catalog',
    h1: 'Samsung Android, unlocked properly',
    lede:
      'Samsung is the most-audited manufacturer on our platform — and the one with the sharpest teeth around unlocking. The Knox e-fuse trips the moment the bootloader unlocks, US carrier models ship with the toggle dead, and banking apps check every step of the way. Here is the honest map, plus every Samsung phone we catalog.',
    policy: [
      'Samsung unlocks through Settings → Developer options → OEM unlocking, then fastboot. The Knox e-fuse trips PERMANENTLY when you do — the warranty bit never resets, on any official path.',
      'The US-carrier reality: carrier-locked US models ship with the OEM-unlock toggle greyed out or absent. No tool, no trick, no waiting period unlocks them — the lock is in the carrier firmware.',
      'Exynos and Snapdragon international models unlock freely with the toggle. Know which model you hold before you plan — the free scan tells you.',
    ],
    blockers: [
      'The Knox warranty bit: tripped by unlock, by root, by custom recovery — one-way, forever.',
      'Play Integrity and hardware attestation: banking and payment apps can refuse a rooted Galaxy even when everything else works.',
    ],
    chips: [
      { model: 'SM-F976B (Galaxy Z Fold 4)', audits: 3 },
      { model: 'SM-S908E (Galaxy S22 Ultra)', audits: 3 },
      { model: 'SM-A176U (Galaxy A17)', audits: 2 },
      { model: 'SM-S901B (Galaxy S21)', audits: 2 },
      { model: 'SM-S938W (Galaxy S25 Ultra)', audits: 2 },
    ],
    oemMatch: ['samsung'],
    panelCta: 'Open the Samsung hub',
  },
  {
    slug: 'xiaomi',
    name: 'Xiaomi',
    title: 'Xiaomi & Redmi bootloader unlock & root — every model we catalog | Root My Android',
    description:
      'Xiaomi and Redmi bootloader unlocking explained honestly: the Mi Unlock community account, the wait timers, anti-rollback, the root blockers — plus every Xiaomi and Redmi model we catalog and a free device scan.',
    eyebrow: 'Xiaomi · Redmi · POCO',
    h1: 'Xiaomi and Redmi, unlocked properly',
    lede:
      'Xiaomi sells unlockable phones behind a deliberate speed bump: the Mi Unlock tool, a community account, and a waiting period measured in days. Here is the honest map — the wait timers, the anti-rollback tripwires, and every Xiaomi, Redmi, and POCO model we catalog.',
    policy: [
      'Xiaomi unlocks through the Mi Unlock tool with a bound community account. The account must match the phone, and the tool enforces a wait timer before it unlocks — Xiaomi lengthens it for newer models. Plan for the wait; nothing speeds it up.',
      'Anti-rollback (ARB) protects the bootloader on newer Redmi and POCO models: flashing an older firmware can brick the phone permanently. The free scan reads what you hold before you touch it.',
    ],
    blockers: [
      'Anti-rollback: downgrading past the ARB index hard-bricks the device — no recovery, no rescue.',
      'Play Integrity: banking apps can refuse a rooted Xiaomi the same as any other rooted phone.',
    ],
    chips: [
      { model: 'Redmi 2409BRN2CY', audits: 3 },
      { model: 'Redmi 23117RA68G', audits: 3 },
      { model: 'Redmi 22081283G', audits: 2 },
      { model: 'Redmi 23078PND5G', audits: 2 },
    ],
    oemMatch: ['xiaomi'],
    panelCta: 'Open the Xiaomi hub',
  },
  {
    slug: 'google',
    name: 'Google',
    title: 'Google Pixel bootloader unlock & root — every model we catalog | Root My Android',
    description:
      'Pixel bootloader unlocking explained honestly: fastboot flashing unlock, the friendliest OEM unlock in Android, factory images, the root blockers — plus every Pixel model we catalog and a free device scan.',
    eyebrow: 'Google · the Pixel catalog',
    h1: 'Google Pixels, unlocked properly',
    lede:
      'Google builds the friendliest unlock in Android: one toggle, one fastboot command, factory images published for every model. The wipe is the only surprise. Here is the honest map, plus every Pixel we catalog.',
    policy: [
      'Pixels unlock through Settings → Developer options → OEM unlocking, then fastboot flashing unlock. No account, no tool, no wait timer — Google is the friendliest OEM unlock in Android.',
      'The unlock wipes the phone — every time, in both directions. Factory images for every Pixel are published openly, so unrooting and returning to stock is a documented, repeatable path.',
    ],
    blockers: [
      'The unlock-and-relock wipe: back up before you start — the unlock erases everything.',
      'Play Integrity: Pixels pass hardware attestation only on unmodified boot; rooted Pixels fall back to the weaker signal and some banking apps notice.',
    ],
    chips: [
      { model: 'Pixel 6a', audits: 3 },
      { model: 'Pixel 4a', audits: 2 },
      { model: 'Pixel 5', audits: 2 },
    ],
    sighted: 'Also sighted: Pixel 10 Pro, Pixel 10a, Pixel 7a.',
    oemMatch: ['google'],
    panelCta: 'Open the Google hub',
  },
  {
    slug: 'motorola',
    name: 'Motorola',
    title: 'Motorola bootloader unlock & root — every model we catalog | Root My Android',
    description:
      'Motorola bootloader unlocking explained honestly: the per-device unlock-portal key flow, the root blockers — plus every Motorola model we catalog, our Motorola rooting guide, and a free device scan.',
    eyebrow: 'Motorola · moto & edge',
    h1: 'Motorola, unlocked properly',
    lede:
      'Motorola unlocks through a per-device key from their unlock portal: you ask, the portal answers, fastboot consumes the key. No e-fuse, no wait timer — just the paperwork. Here is the honest map, plus every Motorola phone we catalog.',
    policy: [
      'Motorola unlocks through the manufacturer unlock portal: request a key for YOUR device identifier, receive it, and feed it to fastboot. The key is per-device — it works on exactly one phone.',
      'No Knox-style e-fuse and no multi-day wait. The unlock still wipes the phone — back up first.',
    ],
    blockers: [
      'Carrier variants: some carrier-sold Motorola models are excluded from the portal entirely — the request refuses them.',
      'Play Integrity: banking apps can refuse a rooted Motorola the same as any other rooted phone.',
    ],
    chips: [
      { model: 'moto g stylus 2025', audits: 3 },
      { model: 'edge 50', audits: 2 },
    ],
    sighted: 'Also sighted: edge 60 pro.',
    oemMatch: ['motorola'],
    panelCta: 'Open the Motorola hub',
  },
  {
    slug: 'budget',
    name: 'Budget & Whitebox',
    title: 'Budget & whitebox Android — TECNO, DOOGEE, Blackview, nubia & every other maker | Root My Android',
    description:
      'Budget and whitebox Android rooting explained honestly: the no-portal unlock reality, the MediaTek SP-flash world, TECNO, DOOGEE, Blackview, nubia and every other manufacturer we catalog — plus a free device scan.',
    eyebrow: 'Budget · whitebox · every other maker',
    h1: 'Budget & whitebox Android — the phones the big sites ignore',
    lede:
      'TECNO, DOOGEE, Blackview, nubia, Umidigi — the phones the big root sites never document, plus every other manufacturer we catalog, one index. The unlock reality here is different: no portal, no tool, no published images. Here is the honest map anyway.',
    policy: [
      'The no-portal reality: budget brands ship with no manufacturer unlock portal, no published factory images, and often no documentation at all. Some carry a working OEM-unlock toggle and unlock through plain fastboot; some ship locked with no official path.',
      'The MediaTek SP-flash world: most budget phones are MediaTek, and the community unlocks them with SP Flash Tool — a lower-level path than fastboot, with brick risk the big-brand flows never touch. Read what your phone holds before you flash anything.',
      'Whitebox phones (no-name and rebadged hardware) vary unit by unit: two phones with the same label can hold different boards. Never flash by model name alone — scan first.',
    ],
    blockers: [
      'No factory images: un-rooting a budget phone usually means finding a full stock ROM on a forum, if one exists.',
      'Play Integrity: budget phones already sit at the weaker attestation tier; root changes little there, but banking apps can still refuse.',
    ],
    chips: [
      { model: 'nubia Z2464N', audits: 5 },
      { model: 'DOOGEE Blade10 Pro', audits: 3 },
      { model: 'TECNO LI6', audits: 3 },
      { model: 'TECNO KN3', audits: 2 },
      { model: 'Nothing A069P', audits: 2 },
      { model: 'Blackview WAVE 8', audits: 8 },
    ],
    oemMatch: [],
    fallback: true,
    panelCta: 'Open the manufacturer index',
  },
]

/**
 * Hub lookup for a device-page `oem` frontmatter value. Case-insensitive
 * (the corpus carries 'OnePlus' AND 'Oneplus', 'TECNO' AND 'Tecno',
 * 'Motorola' AND 'motorola' — measured 2026-12-27). Unmatched values
 * fall through to the fallback hub (the budget/whitebox index) — the
 * admin handoff's internal-link structure gives EVERY device page its
 * hub link.
 */
export function hubFor(oem: string): OemHub {
  const key = oem.toLowerCase()
  for (const hub of OEM_HUBS) {
    if (hub.fallback) continue
    if (hub.oemMatch.includes(key)) return hub
  }
  return OEM_HUBS.find((h) => h.fallback)!
}

/** True when the device belongs to the named (non-fallback) hub. */
export function oemInHub(oem: string, hub: OemHub): boolean {
  if (hub.fallback) {
    // Fallback membership = NOT a member of any named hub.
    return !OEM_HUBS.some((h) => !h.fallback && h.oemMatch.includes(oem.toLowerCase()))
  }
  return hub.oemMatch.includes(oem.toLowerCase())
}
