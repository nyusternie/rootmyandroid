// src/i18n/de/common.ts — deutsches Chrome-Wörterbuch: Header, Footer,
// Sprachumschalter, sitewide Standard-Meta. Vertrag: en/common.ts.
// GLOSSAR — nie übersetzen: Marken- und Produktnamen (Root My Android,
// Guardian Angel, Rootz, Gurus), Plan-Namen (Free / LITE / PRO),
// Drittanbieter-Namen (Magisk, TWRP, GrapheneOS…), technische Befehle/
// Pfade und alle Preise ($5.00 / $15.00 / $30.00 — AGENTS.md-Preistabelle).
// Link-Anker und Funktionsbeschreibungen WERDEN übersetzt.
import type en from '../en/common'

const common: typeof en = {
  metaDescription:
    'Root My Android — scanne dein Android-Gerät und erhalte einen Root-/Upgrade-Plan. Keine E-Mail, kein Passwort. Einfache befristete Upgrades.',
  navGuides: 'Guides',
  navRoms: 'ROMs',
  navGurus: 'Gurus',
  navPricing: 'Preise',
  modalDismiss: 'Verstanden',
  modalWarn: 'Achtung',
  modalOk: 'Bestätigt',
  navScan: 'Jetzt scannen!',
  navAccount: 'Mein Konto',
  langLabel: 'Sprache',
  footerTagline:
    'Scanne dein Android-Gerät und erhalte einen Root-/Upgrade-Plan. Keine E-Mail, kein Passwort.',
  navExplore: 'Entdecken',
  footerAbout: 'Über uns',
  themeLight: 'Hell',
  themeDark: 'Dunkel',
  themeSystem: 'System',
  footerProduct: 'Produkt',
  footerResources: 'Ressourcen',
  footerModels: 'Modelle',
  footerLegal: 'Rechtliches',
  footerAccount: 'Mein Konto',
  footerScan: 'Scan',
  footerGuides: 'Guides',
  footerCommandGuard: 'CommandGuard',
  footerMasterKey: 'Master Key',
  footerWhy: 'Warum rooten?',
  footerRoms: 'ROMs',
  footerDevices: 'Geräte',
  footerKernels: 'Kernels',
  footerRootz: 'Rootz',
  footerGa: 'Guardian Angel',
  footerGurus: 'Gurus',
  footerPricing: 'Preise',
  footerHarness: 'Harness',
  footerParents: 'Für Eltern',
  footerAgents: 'Für Agenten',
  footerMcp: 'MCP',
  footerTerms: 'Nutzungsbedingungen',
  footerPrivacy: 'Datenschutz',
  footerRefunds: 'Rückerstattungen',
  bannerText:
    'Google wird verlangen, dass jede App auf zertifizierten Android-Geräten von einem von Google verifizierten Entwicklern stammt — der globale Rollout beginnt 2027. Dein Telefon hört bald auf, deins zu sein.',
  bannerDismiss: 'Banner ausblenden',
  bannerCountdown:
    '<strong>{n}</strong> Tage bis zur App-Sperre — der globale Rollout beginnt 2027. Dein Telefon hört bald auf, deins zu sein.',
  bannerPostDeadline: 'Der Rollout der App-Sperre hat begonnen — halte Android offen.',
  // The plans-vs-GURU plain-English box (owner ruling 2026-12-26,
  // verbatim): plans lead, GURU is the secondary purchase — the
  // two-currency system legible in one read.
  plansBox: 'Pläne kaufen Werkzeug-Zeit. GURU kauft KI-Denken. Beides prepaid, nichts verlängert sich.',

  // The "Shipped in the open" trust strip (owner ruling 2026-12-26, the
  // marketing review): the four VERIFIABLE trust facts at every money
  // moment — facts only; testimonials are never quoted without a source.
  trustStripTitle: 'Offen und überprüfbar',
  trustOpen: 'Open Source',
  trustOpenSub: 'Die komplette App und diese Website — Code öffentlich auf GitHub',
  trustFdroid: 'Bei F-Droid gelistet',
  trustFdroidSub: 'Verifizierte, reproduzierbare Builds im F-Droid-Repo',
  trustNoTrack: 'Keine Tracker von Drittanbietern',
  trustNoTrackSub: 'Nur First-Party, nur mit Zustimmung — nichts telefoniert heimlich nach Hause',
  trustRefund: '14 Tage Geld-zurück',
  trustRefundSub: 'Bei PayPal-Plan-Käufen — VOLLER Betrag zurück, OHNE Angabe von Gründen',

}

export default common
