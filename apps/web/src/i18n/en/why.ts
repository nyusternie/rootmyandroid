// src/i18n/en/why.ts — English (default locale) dictionary for /why (the
// Gallery of Solutions) and the /why/<slug> detail pages. This file's shape
// is the contract for the other six locales (typed `typeof en` there).
// Every claim is restricted to what this repo already publishes (the
// sources live in the components/commit); glossary from en/common.ts
// applies (brand/product names, plan names, third-party names, prices
// never translated).
const why = {
  metaTitle: 'Why Root Your Android? The Real Benefits, Honestly Explained',
  metaDescription:
    'The benefits of rooting your Android phone or tablet: remove bloatware for good, block ads system-wide, control which apps reach the internet, take complete backups, install a custom ROM, and keep your device on a current Android for years longer.',
  h1Before: 'Why Root Your Android? ',
  h1Highlight: 'The Benefits!',
  h1After: '',
  lede:
    'Your phone ships with limits you never agreed to: apps you cannot uninstall, ads in everything, backups that skip what matters, and updates that end while the hardware is still fine. Root access removes those limits — here is exactly what you gain.',
  ctaScan: 'Scan Your Device — FREE!',
  ctaWhy: 'Why Root? — Learn the BENEFITS!',
  heroAlt:
    'Illustration of the green SU superhero Android robot projecting a glowing energy shield that blocks sparks from a brick wall — firewall protection and ad blocking with root access',
  galleryH2: 'Gallery of Solutions',
  galleryP:
    'Fourteen things root access unlocks — tap any card to see what it does and how we ship it.',
  solutions: [
    {
      slug: 'remove-bloatware',
      title: 'Remove Bloatware',
      blurb:
        'Stock Android lets you "disable" pre-installed apps — they stay on the device, occupying storage. With root you uninstall them properly and get that space back.',
      body:
        'Pre-installed apps you never asked for take up storage and background capacity. Root access lets you uninstall them completely instead of hiding them — our App Manager lists every app with its real size so you can see what is worth removing.',
      points: [
        'Uninstall pre-installed apps instead of disabling them',
        'Reclaim storage and background capacity',
        'See real app sizes in App Manager',
      ],
    },
    {
      slug: 'block-ads-everywhere',
      title: 'Block Ads Everywhere',
      blurb:
        'Root enables ad and tracker blocking at the hosts-file level: one blocklist covers every app and every browser on the device, not just a single browser tab.',
      body:
        'A hosts-file blocklist works across the whole device — every app, every browser. Stock Android gives you no system-wide switch; root does. Without root, a DNS-based ad blocker in our free Guardian Angel tier covers ads in apps and browsers.',
      points: [
        'System-wide blocking at the hosts-file level',
        'Covers every app and every browser',
        'No-root partial option: Guardian Angel DNS ad blocker',
      ],
    },
    {
      slug: 'app-firewall',
      title: 'App Firewall',
      blurb:
        'A root firewall puts you in charge of which apps may reach the internet, app by app — permission control far beyond anything in the stock settings.',
      body:
        'Decide exactly which apps may reach the internet. The Rootz firewall manager blocks an app by network — all networks, Wi-Fi only, or cell only — and it is part of the Rootz free toolbox.',
      points: [
        'Per-app internet control',
        'Per-network rules: All, Wi-Fi, Cell',
        'Firewall manager in the Rootz free toolbox',
      ],
    },
    {
      slug: 'complete-backups',
      title: 'Complete Backups',
      blurb:
        'Stock backups skip app data. Root backups include it — your settings, saves, and logins come back exactly as they were.',
      body:
        'Root backups include app data, not just the partial cloud kind. Our app uploads backups encrypted with AES-256-GCM, with keys held in the Android Keystore.',
      points: [
        'App data included in backups',
        'Encrypted with AES-256-GCM before upload',
        'Keys stay in the Android Keystore',
      ],
    },
    {
      slug: 'custom-roms',
      title: 'Custom ROMs',
      blurb:
        'Replace the whole operating system with a community build like LineageOS — a cleaner system, or a de-Googled one entirely. Browse our ROM catalog.',
      body:
        'A custom ROM replaces the system your manufacturer shipped — a cleaner build, or a newer Android on a phone the maker abandoned. Our ROMs section lists vetted, device-specific builds with their official sources.',
      points: [
        'LineageOS and community builds',
        'Newer Android on abandoned phones',
        'Vetted device-specific builds with official sources',
      ],
    },
    {
      slug: 'deep-customization',
      title: 'Deep Customization',
      blurb:
        'System-wide theming, custom kernels, and automation that stock Android refuses to run — features your manufacturer never shipped, powered by tools like Magisk.',
      body:
        'System-wide theming, custom kernels, and automation that stock Android refuses to run. Root managers like Magisk, KernelSU, and APatch handle root access itself, and our kernels add features your manufacturer never shipped.',
      points: [
        'System-wide theming',
        'Custom kernels and automation',
        'Root managed by Magisk, KernelSU, or APatch',
      ],
    },
    {
      slug: 'maintained-kernels',
      title: 'Maintained Kernels',
      blurb:
        'End-of-life phones stop getting security fixes twice: the vendor quits first, then the upstream kernel line dies too. Rooting opens the path to a maintained custom kernel.',
      body:
        "The Pixel 5's last kernel shipped in November 2023, and Linux 4.19's final patch landed December 2024. We build and ship maintained kernels ourselves — with KernelSU root built in, a branded boot animation, free downloads, and real hashes.",
      points: [
        'Maintained kernels for orphaned phones',
        'KernelSU root built in',
        'Free downloads with real hashes',
      ],
    },
    {
      slug: 'ai-harness',
      title: 'AI Harness',
      blurb:
        'Rootz presents as the Android AI Harness — open-model, on-device AI. Nothing you say or ask leaves your device.',
      body:
        'The Rootz harness runs real AI power entirely on your phone. It is included with Rootz LITE or PRO — there is no free tier for the harness. The free tier is the Rootz toolbox.',
      points: [
        'Open-model AI on your phone',
        'Nothing leaves your device',
        'Included with Rootz LITE or PRO',
      ],
    },
    {
      slug: 'de-googled-os',
      title: 'De-Googled OS',
      blurb:
        'Replace the whole operating system with a de-Googled community build like GrapheneOS.',
      body:
        "A de-Googled ROM replaces the manufacturer's system with a community build that leaves Google services out. Read our GrapheneOS guide and browse the ROM catalog to find a build for your device.",
      points: [
        'Community-built system without Google services',
        'GrapheneOS and LineageOS builds',
        'Browse the ROM catalog for your device',
      ],
    },
    {
      slug: 'tracker-scanner',
      title: 'Tracker Scanner',
      blurb:
        'See who reports on you — the tracker scanner shows which trackers apps embed, with Exodus parity.',
      body:
        'The tracker scanner matches the tracker signatures embedded in apps against the Exodus mirror, with attribution to Exodus under AGPL. Results tell you which trackers an app carries before you decide to keep it.',
      points: [
        'Scan apps for embedded trackers',
        'Exodus-parity matching',
        'Attribution to Exodus (AGPL)',
      ],
    },
    {
      slug: 'privacy-lockdown',
      title: 'Privacy Lockdown',
      blurb:
        "Take control of your phone's privacy settings with privacy lockdown — built into the main app.",
      body:
        'Privacy lockdown brings the device privacy controls into the main app, available on both root and non-root tiers. The Rootzd daemon exposes privacy status and set through the approval-guarded relay.',
      points: [
        'Privacy controls built into the main app',
        'Available on root and non-root tiers',
        'Reachable over the relay, approval-gated',
      ],
    },
    {
      slug: 'disk-cleanup',
      title: 'Disk Cleanup',
      blurb:
        'Clean up caches and free storage — strictly on the cache side of the cache/data line, never your data.',
      body:
        'Disk cleanup frees space by clearing caches, staying strictly on the cache side of the cache/data line. Your app data is never touched — pm clear never.',
      points: [
        'Frees space from caches',
        'Never clears app data',
        'Built into the main app',
      ],
    },
    {
      slug: 'parental-controls',
      title: 'Parental Controls',
      blurb:
        'Guardian Angel is parental device management for your family — usage stats, ad blocking, and message/call-log monitoring, client-side encrypted.',
      body:
        "Install and configure Guardian Angel on your child's device; it reports back to your private account. LITE ($5.00 / 30 days, 2 devices) and PRO ($30.00 / 365 days, 5 devices) add message, app, call-log, and media visibility.",
      points: [
        'Client-side encrypted',
        'LITE covers 2 devices, PRO covers 5',
        'AI activity summaries in development',
      ],
    },
    {
      slug: 'secure-device-sync',
      title: 'Secure Device Sync',
      blurb:
        'Connect browser and device clients to your phone — every new client needs your on-device approval.',
      body:
        'The node fail-closes every bridge without an on-device approval. The known-store is device-local, and Forget-all plus the kill switch revoke access instantly. Enrollment is Rootz-plan-gated.',
      points: [
        'On-device approval for every new client',
        'Device-local known-store',
        'Kill switch revokes instantly',
      ],
    },
  ],
  backToGallery: 'All solutions',
  aliveH2: 'Keep a good phone alive for years longer',
  aliveP1:
    'Manufacturers stop shipping updates while the hardware is still perfectly usable. A custom ROM like ',
  aliveLinkLineage: 'LineageOS',
  aliveP2:
    ' keeps a device on a current Android version after its maker has stopped — so rooting is not just about more features, it is about not throwing away a working phone. Our ',
  aliveLinkRoms: 'ROMs section',
  aliveP3: ' lists vetted, device-specific builds with their official sources.',
  rootedH2: 'What you can do once you are rooted',
  rootedP1Before: 'Rooting is the foundation; the tools are the payoff. ',
  rootedLinkMagisk: 'Magisk',
  rootedP1Mid: ' and ',
  rootedLinkKernelSU: 'KernelSU',
  rootedP1Mid2: ' manage root access itself, and our own ',
  rootedLinkRootz: 'Rootz',
  rootedP1After:
    ' app puts that power to work — profiling, automation, logs, firewall, files, and a real terminal on your own device. For the family, ',
  rootedLinkGa: 'Guardian Angel',
  rootedP1End:
    ' adds parental device management with everything encrypted on the device before it leaves.',
  tradeoffsH2: 'The honest trade-offs',
  tradeoffsPBefore:
    'Benefits this big come with real consequences, and we would rather you hear them from us: unlocking the bootloader factory-resets the device, rooting can void your warranty, and banking and payment apps may refuse to run. Read the full ',
  tradeoffsLinkTerms: 'rooting & unlocking risk disclosure',
  tradeoffsP1: ' and our ',
  tradeoffsLinkHowTo: 'rooting guide',
  tradeoffsP2: ' before you begin — then let the free ',
  tradeoffsLinkScan: 'scanner',
  tradeoffsPEnd: ' confirm what your exact device supports.',
  faqH2: 'Frequently asked questions',
  // FAQ entries render visibly in the <details> list below AND feed the
  // FAQPage JSON-LD — the two must stay text-identical (structured data
  // mirrors copy, same pattern as the landing page).
  faq: [
    {
      q: 'What is the main benefit of rooting Android?',
      a: 'Full control over your own device. Root access removes the limits the manufacturer shipped: you can uninstall bloatware instead of disabling it, block ads and trackers system-wide, take complete backups including app data, install a custom ROM, and customize the system far beyond stock settings.',
    },
    {
      q: 'Does rooting make a phone faster?',
      a: 'Root access by itself does not change speed — it unlocks the tools that can. Removing pre-installed apps frees storage and background capacity, and custom kernels can tune performance and battery behavior. Results depend on the device, which is why our scanner builds a plan for your exact model first.',
    },
    {
      q: 'Is rooting still worth it in 2026?',
      a: 'Yes, when you want what stock Android still refuses to give you: complete backups of apps and their data, system-wide ad and tracker blocking, per-app firewall control, and a newer Android version on phones the manufacturer abandoned. The trade-off is that banking and payment apps check for root via Play Integrity — most can be worked around, but it is an ongoing cat-and-mouse game.',
    },
    {
      q: 'Can I get any of these benefits without root?',
      a: 'Some, partially. A DNS-based ad blocker — like the one in our free Guardian Angel tier — works without root and covers ads in apps and browsers. Complete app-data backups, bloatware uninstalls, per-app firewall rules, and custom ROMs all genuinely require unlocking and rooting the device.',
    },
  ],
  bottomCta: 'Scan your device — free',
}

export default why
