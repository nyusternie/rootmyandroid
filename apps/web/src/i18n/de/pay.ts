// src/i18n/de/pay.ts — deutsches Wörterbuch für die Zahlungsseite (die
// /pay-Shell, auch unter /account/payment/<id> über die Pages-Rewrite
// erreichbar) samt dem DepositPanel-Markup. Vertrag: en/pay.ts. HTML-
// Entities (&hellip;, &#8599;) leben im Markup — die Werte tragen nur
// Wörter. st*/step*/msg*-Keys sind die Laufzeit-Strings des Deposit-
// Scripts (src/scripts/deposit.ts liest sie auf nicht-englischen Locales
// aus data-*-Attributen); err*-Keys gehören zu payment.ts.
import type en from '../en/pay'

const pay: typeof en = {
  metaTitle: 'Zahlung',
  metaDescription:
    'Schließe deine Root-My-Android-Zahlung ab: Einzahlungsadresse, QR-Code und Live-Bestätigungsstatus.',
  h1: 'Zahlung',
  lead:
    'Sende den exakten Betrag an die unten angezeigte Adresse. Deine Zahlung wird automatisch gutgeschrieben, sobald das Netzwerk sie bestätigt.',
  loading: 'Zahlung wird geladen',
  back: 'Zurück zu deinem Konto',
  panelH2: 'Schließe deine Zahlung ab',
  refundKicker: 'Rückerstattung',
  refundLink: 'Rückerstattungsrichtlinie',
  refundNote:
    'Krypto-Zahlungen sind ihrem Wesen nach endgültig — unsere engen Ausnahmen stehen in unserer ',
  copyBtn: 'Kopieren',
  copied: 'Kopiert',
  qrAlt: 'Zahlungs-QR-Code',
  statusWaiting: 'Warte auf Zahlung',
  checkNow: 'Jetzt prüfen',
  explorer: 'Adresse im Block-Explorer ansehen',
  close: 'Schließen',
  stWaiting:
    'Warte darauf, dass deine Transaktion das Netzwerk erreicht — nach dem Broadcast dauert die Erkennung meist ein paar Minuten.',
  stConfirming: 'Zahlung im Netzwerk erkannt — warte auf Bestätigungen…',
  stPartiallyPaid:
    'Teilzahlung eingegangen — sende den Restbetrag an dieselbe Adresse.',
  stSending: 'Bestätigt — dein Konto wird gerade gutgeschrieben…',
  step1: 'Schritt 1 von 3 — warte auf die Erkennung deiner Transaktion',
  step2: 'Schritt 2 von 3 — Transaktion erkannt, wird bestätigt',
  step3: 'Schritt 3 von 3 — abgeschlossen',
  msgConfirmed: 'Zahlung bestätigt — deinem Konto gutgeschrieben.',
  msgCredited: 'Zahlung eingegangen — dein Guthaben wurde gutgeschrieben.',
  errInvalidId: 'Das sieht nicht nach einer gültigen Zahlungs-ID aus.',
  errExpired:
    'Diese Zahlung konnte nicht geladen werden. Sie ist möglicherweise abgelaufen.',
  errNetwork: 'Netzwerkfehler. Ist die API erreichbar?',
}

export default pay
