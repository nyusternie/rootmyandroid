// src/i18n/de/guru.ts — deutsches Wörterbuch für die /guru-Seite
// (r.69): was GURU ist, die OFFENE AUFLADUNG (Eigentümeranordnung
// 2026-12-21: KEINE Pakete — jeder Betrag, mindestens 1.00 GURU /
// $1.00) und der verdrahtete Kauf — NUR KRYPTO (Eigentümeranordnung
// 2026-12-19): die Whitelabel-Einzahlungs-Schiene
// (/v1/billing/guru/payment) rendert Adresse + QR über das gemeinsame
// DepositPanel. Die NOWPayments-Hosted-Invoice-Seite wird nie angezeigt
// (White-Label-Regel); NOWPayments ist reines Krypto — die einzige
// Karten-Schiene ist PayPal auf /account.
// Vertrag: en/guru.ts. Glossar: GURU wird nie übersetzt; Preise werden nie
// übersetzt; „stablecoin“ ist verboten (der Kurs ist eine fixe
// Umrechnungsrate, keine Einlösbarkeit — /resident-gurus + /terms tragen
// die Nicht-Erstattungs-Sprache, der diese Seite nicht widersprechen
// darf).
import type en from '../en/guru'

const guru: typeof en = {
  metaTitle: 'GURU-Token',
  metaDescription:
    'Lade deine GURU-Energie auf — eine offene Aufladung: jeder Betrag, mindestens 1.00 GURU ($1.00), keine automatische Verlängerung, automatisch gutgeschrieben.',
  h1: 'GURU-Token',
  heroImgAlt:
    'Das Root-My-Android-Roboter-Maskottchen mit rotem Umhang, das einen knisternden gelben Blitz emporhält — GURU-Energie.',
  lead:
    'GURU ist die Pay-per-Use-Energie, die die hauseigenen Gurus von Root My Android antreibt. Jeder Guru-Turn wird vor der Ausführung geschätzt — eine geschätzte Gebühr, die du freigibst — und mit aufgeschlüsselter Quittung von diesem Guthaben abgerechnet.',
  pegNote:
    'Der Kurs ist fix: 1.00 GURU = $1.00 USD. GURU ist eine offene Aufladung — jeder Betrag, mindestens 1.00 GURU ($1.00). Keine Stufen, keine Rabatte, keine automatische Verlängerung. Inferenz wird einmal pro Turn abgerechnet.',
  scopeNote:
    'GURU zahlt ausschließlich Turns der hauseigenen Gurus. Es kauft niemals Plan-Zeit und wandelt sich niemals in Plan-Tage um.',
  nonRefundableNote:
    'GURU-Energie-Aufladungen sind nicht erstattungsfähig. Geschätzte Gebühren sind Schätzungen — die Quittung zeigt die tatsächliche Gebühr.',
  topUpH2: 'Wähle deinen Betrag',
  amountLabel: 'Aufladebetrag (USD)',
  amountHint:
    'Jeder Betrag, mindestens $1.00 — du erhältst 1.00 GURU pro $1.00. USD und GURU stehen 1:1.',
  amountPlaceholder: '1.00',
  payH2: 'Mit Krypto bezahlen',
  payNote:
    'GURU wird mit Krypto aus deiner eigenen Wallet gekauft — die Einzahlungsadresse und der QR-Code erscheinen genau hier, und nichts wird abgebucht, bevor das Netzwerk bestätigt. (Eigentümer-Regelung 2026-12-19: Krypto ist der einzige Weg, GURU zu kaufen.)',
  coinLabel: 'Coin',
  coinChips: [
    { ticker: 'btc', label: 'Bitcoin (BTC)' },
    { ticker: 'xmr', label: 'Monero (XMR)' },
    { ticker: 'zec', label: 'Zcash (ZEC)' },
    { ticker: 'bch', label: 'Bitcoin Cash (BCH)' },
    { ticker: 'ltc', label: 'Litecoin (LTC)' },
  ],
  coinHint: 'Der Ticker der Coin, die du senden wirst, z. B. ltc.',
  onRampCashApp: 'Cash App',
  onRampRobinhood: 'Robinhood',
  onRampH2: 'Neu bei Krypto?',
  onRampBody:
    'US-Apps wie diese lassen dich Krypto mit Karte oder Banküberweisung kaufen — sende es dann an die hier angezeigte Einzahlungsadresse.',
  onRampFine:
    'Wir stehen mit ihnen in keiner Verbindung; jede Börse, der du vertraust, funktioniert.',
  refundKicker: 'Rückerstattung',
  refundLink: 'Rückerstattungsrichtlinie',
  refundNote:
    'Krypto-Zahlungen sind ihrem Wesen nach endgültig — unsere engen Ausnahmen stehen in unserer ',
  buyBtn: 'Weiter',
  buyBtnBusy: 'Bitte warten…',
  signInLead: 'Deine GURU-Energie ist an eine Kontonummer gebunden.',
  signInCta:
    'Melde dich zuerst auf der Konto-Seite an — komm dann zum Aufladen zurück.',
  signInLink: 'Dein Konto öffnen',
  errNoAccount:
    'Auf diesem Gerät wurde keine Kontonummer gefunden. Melde dich zuerst auf der Konto-Seite an.',
  errAmount: 'Gib einen Aufladebetrag von mindestens $1.00 ein (z. B. 2.50).',
  errCoin: 'Gib die Coin ein, die du senden wirst, z. B. ltc.',
  errPayment:
    'Die Einzahlungsanfrage konnte nicht erstellt werden. Prüfe den Coin-Ticker und versuche es in einem Moment erneut.',
  errNetwork: 'Netzwerkfehler. Ist die API erreichbar?',
  back: 'Zurück zu den hauseigenen Gurus',
}

export default guru
