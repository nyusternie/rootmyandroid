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
  navMenu: 'Menü',
  langLabel: 'Sprache',
  footerTagline:
    'Scanne dein Android-Gerät und erhalte einen Root-/Upgrade-Plan. Keine E-Mail, kein Passwort.',
  footerProduct: 'Produkt',
  footerResources: 'Ressourcen',
  footerModels: 'Modelle',
  footerLegal: 'Rechtliches',
  footerAccount: 'Mein Konto',
  footerScan: 'Scan',
  footerGuides: 'Guides',
  footerCommandGuard: 'CommandGuard',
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
}

export default common
