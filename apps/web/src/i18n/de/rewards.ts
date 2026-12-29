// src/i18n/de/rewards.ts — /rewards, die Empfehlungs-Seite: deutsches
// Wörterbuch (der getippte Vertrag für jede weitere Locale). Glossar:
// GURU wird nie übersetzt; „GURU-Energie“ ist der Anzeige-Begriff.
import type en from '../en/rewards'

export const rewards: typeof en = {
  title: 'Empfehlungsprämien',
  description:
    'Verfolge deinen Einladungscode, deine Empfehlungsprämien und jeden Freund-Meilenstein, sobald er deine GURU-Energie gutschreibt.',
  h2: 'Verfolge deine Empfehlungsprämien',
  accountLine:
    'Deine Prämien folgen dem Konto, mit dem du dich auf der Konto-Seite angemeldet hast.',
  noAccountPre:
    'Noch kein Konto — erstelle eines oder suche deines auf der Konto-Seite.',
  noAccountLink: 'Zur Konto-Seite',
  codeLabel: 'Dein Einladungscode',
  earnedLabel: 'Verdiente Empfehlungsprämien:',
  earnedUnit: 'GURU',
  noCode: 'Dieses Konto hat noch keinen Einladungscode.',
  copyBtn: 'Einladungslink kopieren',
  msgClipboard: 'Zwischenablage nicht verfügbar — der Link steht unten.',
  msgCopied: 'Einladungslink kopiert.',
  msgNotFound: 'Konto nicht gefunden. Prüfe die Nummer und versuche es erneut.',
  msgLookupFail: 'Abfrage fehlgeschlagen.',
  msgNetwork: 'Netzwerkfehler. Ist die API erreichbar?',
  historyH2: 'Deine Empfehlungen',
  historyNote:
    'Freunde, die deinen Einladungscode verknüpft haben — und die Meilensteine, die Prämien gutgeschrieben haben.',
  historyPending:
    'Die Verfolgung je Freund ist auf dem Weg — dein Gesamtbetrag oben ist live.',
  historyEmpty: 'Noch keine Empfehlungen — teile deinen Einladungslink.',
  mScan: 'Erster Scan',
  mMonthly: 'Monatlicher Plan',
  mGuardianPro: 'Guardian Pro Plan',
  mRootzPro: 'Rootz Pro Plan',
  mRootzLite: 'Rootz Lite Plan',
  mPending: 'Gutschrift ausstehend',
  boundLabel: 'verknüpft',
  howH2: 'So funktioniert es',
  howItems: [
    'Teile deinen Einladungslink — eine Freundin oder ein Freund verknüpft deinen Code mit dem eigenen Konto. Eine Einladung pro Konto, lebenslang.',
    'Wenn deren Meilensteine erreicht werden (erster Scan, Plan-Upgrades), werden Empfehlungsprämien BEIDEN Konten gutgeschrieben.',
    'Prämien landen in deiner GURU-Energie — derselben Energie, die die hauseigenen Gurus antreibt.',
  ],
}
export type Rewards = typeof rewards

export default rewards
