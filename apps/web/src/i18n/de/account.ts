// src/i18n/de/account.ts — deutsches Wörterbuch für die Konto-Seite.
// Vertrag: en/account.ts. Kontonummern und Produktnamen (Root My
// Android, Guardian Angel, Rootz, Rootz PRO) werden nie übersetzt
// (AGENTS.md-Glossar). Split-Segment-Keys (leadPre/Is/Post, devFup*,
// timeNote*) existieren, weil Inline-Links und das <em> im Markup
// bleiben — dasselbe Split-Key-Muster wie home.ts. msg*-Keys sind die
// Laufzeit-Meldungen des /account-Scripts (src/scripts/account.ts liest
// sie auf nicht-englischen Locales aus data-msg-*-Attributen).
import type en from '../en/account'

const account: typeof en = {
  metaTitle: 'Konto',
  metaDescription:
    'Dein Root-My-Android-Konto: erstelle eine Kontonummer und füge Zeit hinzu. Keine E-Mail, kein Passwort.',
  h1: 'Dein Konto',
  leadPre: 'Keine E-Mail. Kein Passwort. Deine 16-stellige Kontonummer ',
  leadIs: 'ist',
  leadPost: ' dein Konto — bewahre sie sicher auf.',
  numH2: 'Kontonummer',
  numPlaceholder: '1234 5678 9012 3456',
  lookupBtn: 'Nachschlagen',
  createBtn: 'Neues Konto erstellen',
  balanceLabel: 'Guthaben',
  daysUnit: 'Tage',
  actH: 'Letzte GURU-Aktivität',
  actTopup: 'GURU-Aufladung',
  actSage: 'Sage-Zug',
  actElder: 'The-Elder-Zug',
  actReferral: 'Empfehlungsprämie',
  actVoucher: 'Gutschein eingelöst',
  actOther: 'GURU-Aktivität',
  actAfter: 'Guthaben {balance}',
  devicesH2: 'Deine Geräte',
  devicesNote:
    'Die Telefone, mit denen dieses Konto gekoppelt ist. Beide Seiten fragen nach derselben 16-stelligen Nummer — die Kontonummer ist der Zugang, und hier wird nichts gespeichert.',
  devicesGuardian: 'Guardian-Angel-Geräte',
  devicesRootz: 'Rootz-Terminal',
  devLinkGuardian: 'Guardian Angel',
  devFupMid: ' öffnet eine Ende-zu-Ende-verschlüsselte Shell auf einem gekoppelten Rootz-Gerät. ',
  devLinkTerminal: 'Terminal',
  devFupEnd: ' listet die verwalteten Telefone und wann jedes gekoppelt wurde; die Geräte-Einstellungen bleiben in der App.',
  timeH2: 'Füge Zeit zu deinem Plan hinzu',
  timeNoteA:
    'Jeder Plan ist ein befristetes Upgrade: füge jederzeit Zeit hinzu — keine automatische Verlängerung, keine hinterlegte Karte. Sieh ',
  timeLinkPricing: 'die Preise',
  timeNoteB: ' für die aktuelle Palette. Checkout unten — Kartenzahlungen laufen über PayPal.',
  planLabel: 'Wähle einen Plan',
  pendingH2: 'Offene Bestellung',
  pendingText: 'Deine {plan}-Bestellung wartet noch — schließe sie hier ab.',
  pendingBtn: 'Mit PayPal bezahlen',
  plans: [
    { id: 'rootz_lite', name: 'Rootz LITE', sub: '$2.00 · 30 Tage' },
    { id: 'rootz_pro', name: 'Rootz PRO', sub: '$15.00 · 365 Tage' },
    { id: 'guardian_lite', name: 'Guardian Angel LITE', sub: '$5.00 · 30 Tage' },
    { id: 'guardian_pro', name: 'Guardian Angel PRO', sub: '$30.00 · 365 Tage' },
  ],
  refundKicker: 'Rückerstattung',
  cardNote: 'Zahle mit PayPal oder Kredit-/Debitkarte — für Karten ist kein PayPal-Konto nötig.',
  payeeNote: 'Zahlungen werden von House of SDOT, LLC empfangen',
  refundLink: 'Rückerstattungsrichtlinie',
  refundNote:
    'PayPal-Käufe tragen unsere 14-tägige Geld-zurück-Garantie; Krypto-Zahlungen sind mit engen Ausnahmen endgültig — sieh ',
  checkoutNote:
    'Der exakte Plan-Betrag und die Laufzeit werden beim Erstellen der Bestellung serverseitig festgelegt — Kartendaten berühren unsere Server nie.',
  errNoAccountCheckout: 'Gib zuerst oben deine Kontonummer ein — wähle dann einen Plan.',
  errCheckoutStart: 'Checkout konnte nicht gestartet werden. Bitte versuche es in einem Moment erneut.',
  errCapture:
    'Zahlung genehmigt, aber die Erfassung schlug fehl — dein Konto wird automatisch vom Zahlungsanbieter gutgeschrieben; nichts nachzuholen.',
  errSdkLoad: 'Der Karten-Checkout konnte nicht geladen werden. Bitte versuche es in einem Moment erneut.',
  errCheckoutWorking: 'PayPal wird geöffnet…',
  errCancelledCheckout: 'Checkout abgebrochen. Es wurde nichts abgebucht.',
  payUnavailable: 'Der Karten-Checkout ist für dieses Konto gerade nicht verfügbar.',
  msgCaptured: 'Zahlung bestätigt — deinem Konto wurde Plan-Zeit hinzugefügt.',
  auditH2: 'Geräte-Audit',
  auditNote:
    'Scanne jedes Gerät in Echtzeit — und sieh, welche Apps auf einem Android-Gerät wirklich vom Backup abgedeckt sind und welche beim Verlust des Telefons verloren wären.',
  auditBtn: 'Geräte-Audit öffnen',
  inviteH2: 'Lade Freund:innen ein',
  inviteNote:
    'Teile deinen Einladungslink — wenn jemand deinen Code verknüpft, werden beim Erreichen der Meilensteine (erster Scan, Plan-Upgrades) Empfehlungsprämien beiden Konten gutgeschrieben.',
  inviteCodeLabel: 'Dein Einladungscode',
  inviteEarnedLabel: 'Verdiente Empfehlungsprämien:',
  inviteEarnedUnit: 'GURU',
  inviteTrackBtn: 'Prämien verfolgen',
  inviteCopyBtn: 'Einladungslink kopieren',
  msgInviteLinked:
    'Einladung verknüpft — Prämien werden beiden Konten gutgeschrieben, sobald die Meilensteine erreicht sind.',
  msgInviteBad: 'Dieser Einladungscode wird nicht erkannt — er wurde nicht verknüpft.',
  msgInviteSelf: 'Dieser Einladungscode gehört bereits diesem Konto.',
  msgInviteTaken:
    'Dieses Konto ist bereits mit einer Einladung verknüpft — eine Einladung pro Konto, lebenslang.',
  msgInviteFail:
    'Die Einladung konnte nicht verknüpft werden. Bitte versuche es in einem Moment erneut.',
  msgInviteCopied: 'Einladungslink kopiert.',
  cryptoNote:
    'Zahle mit Krypto — BTC, LTC, XRP, TON und 14 weitere Coins. Wähle einen Plan, dann eine Coin; der exakte Betrag wird serverseitig festgelegt.',
  coinChips: [
    { ticker: 'btc', label: 'Bitcoin (BTC)' },
    { ticker: 'xmr', label: 'Monero (XMR)' },
    { ticker: 'zec', label: 'Zcash (ZEC)' },
    { ticker: 'bch', label: 'Bitcoin Cash (BCH)' },
    { ticker: 'ltc', label: 'Litecoin (LTC)' },
  ],
  coinPlaceholder: 'weitere Coin suchen, z. B. usdttrc20',
  coinSearchLabel: 'Nach einer anderen Coin suchen',
  cryptoBtn: 'Mit Krypto bezahlen',
  errNoPlan:
    'Wähle zuerst einen Plan — tippe auf eine der Plan-Karten oben (das ✓ markiert deine Wahl) und zahle dann mit PayPal oder Karte.',
  errCryptoPickPlan:
    'Wähle zuerst einen Plan — tippe auf eine der Plan-Karten oben (das ✓ markiert deine Wahl) und wähle dann unten eine Coin.',
  errCryptoCoin: 'Gib einen Coin-Ticker ein, z. B. btc oder usdttrc20.',
  errCryptoWorking: 'Die Zahlung wird erstellt…',
  errCryptoInvalid: 'Prüfe den Plan und den Coin-Ticker — z. B. btc oder usdttrc20.',
  errCryptoDown: 'Der Krypto-Checkout ist gerade nicht verfügbar. Bitte versuche es in einem Moment erneut.',
  errCryptoFail:
    'Die Zahlung konnte nicht erstellt werden — diese Coin ist möglicherweise vorübergehend nicht verfügbar. Versuche eine andere Coin.',
  msgCryptoCredited: 'Zahlung eingegangen — deinem Konto wurde Plan-Zeit hinzugefügt.',
  msgSaved: 'Speichere diese Nummer — sie ist der einzige Zugang zu deinem Konto.',
  msgCreateFail: 'Das Konto konnte nicht erstellt werden. Bitte versuche es erneut.',
  msgNetwork: 'Netzwerkfehler. Ist die API erreichbar?',
  msgNotFound: 'Konto nicht gefunden. Prüfe die Nummer und versuche es erneut.',
  msgInvalidNumber: 'Das sieht nicht nach einer gültigen 16-stelligen Kontonummer aus.',
  msgLookupFail: 'Abfrage fehlgeschlagen.',
  msgPaid: 'Zahlung eingegangen — dein Guthaben aktualisiert sich in Kürze.',
  msgPaidConfirming: 'Deine Zahlung wird bestätigt…',
  msgCancelled: 'Checkout abgebrochen. Es wurde nichts abgebucht.',
}

export default account
