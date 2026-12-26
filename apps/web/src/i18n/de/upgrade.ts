// src/i18n/de/upgrade.ts — die gemeinsamen Rails-Texte der Produktseiten
// (Eigentümeranordnung 2026-12-22 #5: „/rootz und /guardian bekommen
// dieselben Upgrade-Rails — PayPal UND Krypto — wie die Konto-Seite").
// 1:1 gegen den englischen Vertrag getippt; die Rails selbst (Plan-Karten,
// PayPal-Mount, Coin-Chips, DepositPanel) übernehmen die Strings des
// Konto-Wörterbuchs (de) unverändert — gleiche Rails, gleiche Texte,
// keine Drift. Dieser Abschnitt trägt NUR die drei neuen Strings der
// Produktseiten (Überschrift, Konto-Label, ehrliche Zeile ohne Konto —
// die Konto-Eingabe-Regel 2026-12-22: /account ist die EINZIGE
// Kontonummer-Eingabe; diese Seiten ZEIGEN den gespeicherten Wert).
import type en from '../en/upgrade'

const upgrade: typeof en = {
  h2: 'Upgrade in Sekunden',
  accountLabel: 'Konto',
  noAccountPre: 'Zum Bezahlen brauchst du ein Konto — in Sekunden erstellt auf ',
  noAccountLink: 'der Konto-Seite',
  noAccountPost: '. Keine E-Mail, kein Passwort.',
  errNoAccount:
    'Zuerst brauchst du ein Konto — erstelle eines oder melde dich auf der Konto-Seite an und wähle dann einen Plan.',
}

export default upgrade
