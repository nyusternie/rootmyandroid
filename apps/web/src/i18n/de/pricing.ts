// src/i18n/de/pricing.ts — deutsches Wörterbuch für die Preis-Seite.
// Vertrag: en/pricing.ts. Glossar aus en/common.ts: Produkt- und Plan-Namen
// (Guardian Angel LITE / PRO, Rootz LITE / PRO) und PREISE werden nie
// übersetzt — der Preis bleibt '$5.00'/'$15.00'/'$30.00'/'$2.00' mit
// priceCurrency USD in jeder Locale (AGENTS.md-Preistabelle; Rabatte
// werden nie im Client codiert). Eigentümer-Regelungen 2026-12-21:
// Rootz LITE neu $2.00 (ersetzt $2.50); Geld mit expliziten Dezimalstellen
// ($2.00, nie $2); Level-Namen GROSS (LITE/PRO); Rootz präsentiert sich
// zuerst als der Android AI Harness (offene Modelle, auf dem Gerät — keine
// Modell-Familiennamen). r.41-Katalogwechsel (2026-12-19): Guardian Angel
// PRO jetzt $30/365 Tage — der Rahmen LITE=monatlich, PRO=jährlich.
// r.25-Sprach-Barrido: „Abo“/„Abonnement“ sind VERBOTENE Wörter — das
// sind „befristete Upgrades“, der CTA lautet „Upgrade“. Die Guardian-Alt-
// Strings sind die aria-labels der SVG-Marken; das badge-Feld bleibt
// (bei Guardian-Karten ignoriert, Colonel Soo rendert es für Rootz).
import type en from '../en/pricing'

const pricing: typeof en = {
  metaTitle: 'Preise',
  metaDescription:
    'Guardian-Angel-Monitoring (LITE $5.00/Monat, PRO $30.00/Jahr) und Rootz — der Android AI Harness (LITE $2.00/Monat, PRO $15.00/Jahr). Befristete Upgrades — keine E-Mail, kein Passwort, keine automatische Verlängerung.',
  h1Before: 'Zwei Produkte. ',
  h1Highlight: 'Befristete Upgrades.',
  ledeLines: [
    'Guardian Angel wacht über deine Geräte — monatliche und jährliche Monitoring-Laufzeiten.',
    'Rootz — der Android AI Harness, offene Modelle, alles auf dem Gerät — schaltet mit einem monatlichen LITE-Term und einem jährlichen PRO-Term professionelles Werkzeug frei.',
    'Beide laufen auf demselben Konto ohne persönliche Daten: keine E-Mail, kein Passwort, nur deine Kontonummer. Füge jederzeit Zeit hinzu — keine automatische Verlängerung, keine hinterlegte Karte.',
  ],
  freeH2Name: 'Free',
  freeH2PriceSuffix: ' für immer',
  freeText:
    'Geräte-Scan im Browser (schreibgeschütztes ADB), Bootloader- und Unlock-Erkennung, Auswahl der Root-Methode und die komplette Guide-Bibliothek — ohne Konto.',
  freeCta: 'Kostenlos starten',
  // The mobile Plans screen details mirrored on /pricing (owner
  // order 2027-01-01): the prepaid line, the guarantee wording and
  // the payment note.
  prepaidLine: 'ALLE Pläne sind vorausbezahlt - ZEIT hinzufügen wann du willst, KEINE automatische Verlängerung, KEINE gespeicherten Zahlungsdaten.',
  guaranteeTitle: '14-Tage-Geld-zurück-Garantie',
  guaranteeNote: 'Bei PayPal-Plan-Käufen — VOLLER Betrag zurück, OHNE Angabe von Gründen.',
  payNote: 'Zahle mit PayPal oder Kredit-/Debitkarte — für Bank-/Debitkarten ist KEIN PayPal-Konto nötig.',
  guardianTiers: [
    {
      badge: 'https://media.rootmyandroid.com/img/brand/guardian-card-lite.webp',
      alt: 'Guardian Angel LITE — grüner Roboter mit einem goldenen Heiligenschein',
      name: 'Guardian Angel LITE',
      price: '$5.00',
      per: 'Monat',
      features: [
        'Installierte Apps lesen',
        'Nachrichten lesen',
        'Bis zu 2 Geräte abdecken',
        '30-Tage-Term — jederzeit Zeit hinzufügen',
      ],
      ctaLabel: 'Upgrade auf LITE',
      tag: null as string | null,
      featured: false,
    },
    {
      badge: 'https://media.rootmyandroid.com/img/brand/guardian-card-pro.webp',
      alt: 'Guardian Angel PRO — grüner Roboter mit zwei goldenen Heiligenscheinen',
      name: 'Guardian Angel PRO',
      price: '$30.00',
      per: 'Jahr',
      features: [
        'Alles aus Guardian Angel LITE',
        'Anrufprotokolle lesen',
        'Fotos & Medien ansehen',
        'Kamera & Video ansehen',
        'Bis zu 5 Geräte abdecken',
        '365-Tage-Term — jederzeit Zeit hinzufügen',
        'Jederzeit zwischen LITE und PRO wechseln',
      ],
      ctaLabel: 'Upgrade auf PRO',
      tag: 'Empfohlen' as string | null,
      featured: true,
    },
  ],
  rootzTiers: [
    {
      badge: 'https://media.rootmyandroid.com/img/brand/colonel-soo-staff.webp',
      alt: 'Colonel Soo — weiser alter Android-Roboter, Stab mit dem SU-Emblem',
      name: 'Rootz LITE',
      price: '$2.00',
      per: 'Monat',
      features: [
        'KI auf dem Gerät — der Harness (inklusive, niemals GURU)',
        'Relay-Tunnel + Remote-Terminal — Ende-zu-Ende-verschlüsselt',
        'Secure-Sync-Clients — jeden neuen Client am Telefon freigeben',
        'Nutzungsbasierte Log-Analyse — 10 Läufe pro rollierendem 30-Tage-Fenster',
        'Root-Gesundheitscheck',
        'Verschlüsselte Cloud-Backups — 72 Stunden flüchtig, 5 GB',
        '30-Tage-Term — jederzeit Zeit hinzufügen',
      ],
      ctaLabel: 'Upgrade auf LITE',
      tag: null as string | null,
      featured: false,
    },
    {
      badge: 'https://media.rootmyandroid.com/img/brand/colonel-soo-staff.webp',
      alt: 'Colonel Soo — weiser alter Android-Roboter, Stab mit dem SU-Emblem',
      name: 'Rootz PRO',
      price: '$15.00',
      per: 'Jahr',
      features: [
        'Alles aus Rootz LITE',
        'Unbegrenzte Log-Analyse',
        'Terminal-Editor',
        'Eigenen KI-Anbieter mitbringen',
        'Verschlüsselte Cloud-Backups — 365 Tage Aufbewahrung, 5 GB',
        'Eigenständiger 1-Jahres-Term',
        'Kombinierbar mit jedem Guardian-Angel-Plan — oder eigenständig',
      ],
      ctaLabel: 'Upgrade auf PRO',
      tag: 'Empfohlen' as string | null,
      featured: true,
    },
  ],
  offerSuffix:
    'Einmaliges Upgrade mit Term — keine automatische Verlängerung, keine hinterlegte Karte.',
  footnotePoints: [
    'Alle Upgrades sind befristet — füge jederzeit Zeit hinzu. Keine automatische Verlängerung, keine hinterlegte Karte.',
    'Guardian-Angel-Nutzer können jederzeit zwischen LITE und PRO wechseln; Rootz PRO läuft über einen 1-Jahres-Term und funktioniert mit oder ohne Guardian-Angel-Plan.',
    'Zahle mit PayPal oder Kredit-/Debitkarte — für Bank-/Debitkarten ist KEIN PayPal-Konto nötig.',
    'GURU ist ausschließlich die Inferenz-Einheit: 1.00 GURU = $1.00 USD, Pay-per-Use bei den Gurus — niemals für Plan-Zeit.',
    'Die Funktionspakete werden gerade finalisiert — die Palette oben ist das aktuelle Angebot.',
  ],
  refundKicker: 'Rückerstattung',
  refundNote:
    'PayPal-Käufe tragen unsere 14-tägige Geld-zurück-Garantie; Krypto-Zahlungen sind mit engen Ausnahmen endgültig — sieh ',
  refundLink: 'Rückerstattungsrichtlinie',
  faqTitle: 'Fragen zu den Preisen',
  faq: [
    {
      q: 'Was ist für immer kostenlos?',
      a: 'Scans — im Web und am Gerät — sind für immer kostenlos. Auch die Rooting-Guides sind kostenlos, und der menschliche Support bleibt kostenlos.',
    },
    {
      q: 'Was passiert, wenn mein Plan ausläuft?',
      a: 'Mit Rootz Gemachtes bleibt gemacht — nur die plan-gebundenen Dienste stoppen. Backups laufen normal weiter: Rootz LITE behält jedes Backup 72 Stunden, Rootz PRO 365 Tage — gezählt ab der Erstellung des Backups, mit oder ohne aktiven Plan.',
    },
    {
      q: 'Wie hoch ist die Krypto-Mindestzahlung?',
      a: '$1.00 ist die Produkt-Mindestsumme — akzeptiert auf BTC, LTC, XRP, TON und mehr. Pro-Coin-Mindestbeträge legt der Zahlungsanbieter fest; sie werden beim Checkout erneut geprüft.',
    },
    {
      q: 'Kann ich mit PayPal zahlen?',
      a: 'Ja — PayPal ist live auf der Konto-, der Rootz- und der Guardian-Angel-Seite, Seite an Seite mit Krypto.',
    },
    {
      q: 'Wie funktioniert die GURU-Abrechnung?',
      a: 'GURU ist ausschließlich die Inferenz-Einheit: offene Aufladung, jeder Betrag, mindestens 1.00 GURU = $1.00 USD — keine Pakete. Inferenz wird einmal pro Turn abgerechnet, und GURU kauft niemals Plan-Zeit.',
    },
    {
      q: 'Wie lautet die Rückerstattungsrichtlinie?',
      a: 'PayPal-Käufe tragen unsere 14-tägige Geld-zurück-Garantie — voller Preis, ohne Begründung, einmal pro Kauf. Krypto-Zahlungen sind mit engen Ausnahmen endgültig, und GURU-Energie ist nicht erstattungsfähig. Die vollständige Richtlinie steht auf unserer Rückerstattungs-Seite.',
    },
    {
      q: 'Gibt es Rabatte?',
      a: 'Nein. Die Preise sind die Preise.',
    },
  ],
}

export default pricing
