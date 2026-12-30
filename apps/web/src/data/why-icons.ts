// src/data/why-icons.ts — placeholder glyphs + generated-art map for the 15
// Gallery of Solutions tiles (owner order 2026-12-29: custom graphic per
// solution, one generated sample at a time — the rest keep placeholder
// glyphs until their turn). 24x24 viewBox inner markup, stroke currentColor
// — same hand-drawn stroke family as Base.astro's footerIcons. Swapping a
// glyph for the generated art later touches ONLY this map.
export const whyIcons: Record<string, string> = {
  'ai-harness':
    '<rect x="4" y="7" width="16" height="12" rx="2"/><path d="M8 3v4M16 3v4M8 12h8M8 15h5"/>',
  'de-googled-os':
    '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.5 2.5 14.5 0 17M12 3.5c-2.5 2.5-2.5 14.5 0 17"/>',
  'custom-roms':
    '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 12l9 5 9-5M3 16l9 5 9-5"/>',
  'remove-bloatware':
    '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>',
  'block-ads-everywhere':
    '<circle cx="12" cy="12" r="8.5"/><path d="M6.5 6.5l11 11"/>',
  'app-firewall':
    '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M9 12h6M12 9v6"/>',
  'complete-backups':
    '<path d="M4 7l8-4 8 4v10l-8 4-8-4z"/><path d="M4 7l8 4 8-4M12 11v10"/>',
  'deep-customization':
    '<path d="M4 7h16M4 12h16M4 17h16"/><circle cx="9" cy="7" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="8" cy="17" r="2"/>',
  'maintained-kernels':
    '<rect x="8" y="8" width="8" height="8" rx="1.5"/><path d="M12 3v5M12 16v5M3 12h5M16 12h5M5.5 5.5l3.5 3.5M15 15l3.5 3.5M5.5 18.5L9 15M15 9l3.5-3.5"/>',
  'tracker-scanner':
    '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/>',
  'privacy-lockdown':
    '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  'disk-cleanup':
    '<path d="M15 4l5 5-8 8-5-5z"/><path d="M7 12l5 5M4 20l3-3"/>',
  'parental-controls':
    '<path d="M12 20s-7-4.5-7-9a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 4.5-7 9-7 9z"/>',
  'secure-device-sync':
    '<path d="M4 9a8 8 0 0 1 14-4M20 15a8 8 0 0 1-14 4"/><path d="M18 3v4h-4M6 21v-4h4"/>',
  'root-management':
    '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M14 9l3 3"/>',
}

// Generated solution-card art on the media host (one sample at a time,
// owner order 2026-12-29). A slug is added here the moment its sample
// ships; slugs not yet present fall back to the placeholder glyph.
export const whyArt: Record<string, string> = {
  'ai-harness': 'https://media.rootmyandroid.com/img/why/ai-harness.webp',
  'app-firewall': 'https://media.rootmyandroid.com/img/why/app-firewall.webp',
  'block-ads-everywhere': 'https://media.rootmyandroid.com/img/why/block-ads-everywhere.webp',
  'complete-backups': 'https://media.rootmyandroid.com/img/why/complete-backups.webp',
  'custom-roms': 'https://media.rootmyandroid.com/img/why/custom-roms.webp',
  'de-googled-os': 'https://media.rootmyandroid.com/img/why/de-googled-os.webp',
  'deep-customization': 'https://media.rootmyandroid.com/img/why/deep-customization.webp',
  'disk-cleanup': 'https://media.rootmyandroid.com/img/why/disk-cleanup.webp',
  'maintained-kernels': 'https://media.rootmyandroid.com/img/why/maintained-kernels.webp',
  'parental-controls': 'https://media.rootmyandroid.com/img/why/parental-controls.webp',
  'privacy-lockdown': 'https://media.rootmyandroid.com/img/why/privacy-lockdown.webp',
  'remove-bloatware': 'https://media.rootmyandroid.com/img/why/remove-bloatware-16x9.webp',
  'root-management': 'https://media.rootmyandroid.com/img/why/root-management.webp',
  'secure-device-sync': 'https://media.rootmyandroid.com/img/why/secure-device-sync.webp',
  'tracker-scanner': 'https://media.rootmyandroid.com/img/why/tracker-scanner.webp',
}
