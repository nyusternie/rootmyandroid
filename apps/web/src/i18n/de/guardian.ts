// src/i18n/de/guardian.ts — deutsches Wörterbuch der Guardian-Angel-
// Produktseite. Vertrag: en/guardian.ts. Glossar aus en/common.ts gilt;
// Plan-Namen („Guardian Angel FREE“…) und Preise werden nie übersetzt.
// Die Tier- und FAQ-Arrays speisen BEIDE, das sichtbare Markup UND das
// JSON-LD — strukturierte Daten spiegeln das Copy, pro Locale.
import type en from '../en/guardian'

const guardian: typeof en = {
  metaTitle: 'Guardian Angel — elterliche Geräteverwaltung für Android',
  metaDescription:
    'Guardian Angel ist die Privatsphäre-zuerst-App für elterliche Geräteverwaltung: Nutzungsstatistiken, Werbeblocker sowie Nachrichten- und Anrufprotokoll-Monitoring auf LITE ($5.00/30 Tage) und PRO ($30.00/365 Tage). Clientseitig verschlüsselt; KI-Zusammenfassungen in Entwicklung.',
  schemaDescription:
    'Elterliche Geräteverwaltung für deine Familie: Nutzungsstatistiken, Werbeblocker sowie Nachrichten-, Anrufprotokoll- und Medien-Monitoring für bis zu 5 Geräte auf PRO (2 auf LITE) — clientseitig verschlüsselt, mit KI-Aktivitäts-Zusammenfassungen in Entwicklung.',
  heroH1Before: 'Guardian Angel — ',
  heroH1Highlight: 'wache über sie',
  heroH1After: ', ohne alles zu überwachen.',
  heroLede:
    'Guardian Angel ist elterliche Geräteverwaltung für deine Familie. Du installierst und konfigurierst die App selbst auf dem Gerät deines Kindes, und sie meldet sich zu deinem privaten Konto zurück — keine E-Mail, kein Passwort, und alles wird auf dem Gerät verschlüsselt, bevor es es verlässt. KI-Unterstützung wird gebaut, um diese Aktivität in ruhige, lesbare Zusammenfassungen zu verwandeln.',
  heroDownload: 'Guardian Angel herunterladen',
  heroPlans: 'Pläne & Preise ansehen',
  heroImgAlt:
    'Illustration des Guardian Angel — der grüne Android-Roboter mit goldenem Heiligenschein — schützend neben einem Smartphone, das App-Nutzungsstatistiken zeigt',
  videoH2: 'Sieh dir den Film an',
  videoP:
    'Echte Aufnahmen von Anfang bis Ende: der Sync, der Schutz und die Konto-Ansicht jedes verwalteten Telefons.',
  videoFallback: 'Dein Browser unterstützt das Video-Tag nicht.',
  plansH2: 'Pläne, die deine Familie respektieren',
  plansP:
    'Starte kostenlos und rüste auf, wenn du mehr brauchst. Jeder Plan ist ein befristetes Upgrade: füge jederzeit Zeit hinzu — keine automatische Verlängerung, keine hinterlegte Karte.',
  tiers: [
    {
      name: 'Guardian Angel FREE',
      price: '$0.00',
      per: 'für immer',
      features: [
        'Kurzzeit-Nutzungsstatistiken jeder App',
        'DNS-basierter Werbeblocker',
        'Aufräumen & Wartung',
      ],
    },
    {
      name: 'Guardian Angel LITE',
      price: '$5.00',
      per: '30 Tage',
      features: [
        'Installierte Apps lesen',
        'Nachrichten lesen',
        'Verschlüsselte Cloud-Backups mit 72 Stunden Haltbarkeit (5 GB)',
        'Bis zu 2 Geräte abdecken',
        '30 Tage pro Aufladung — jederzeit Zeit hinzufügen',
      ],
    },
    {
      name: 'Guardian Angel PRO',
      price: '$30.00',
      per: '365 Tage',
      features: [
        'Alles aus Guardian Angel LITE',
        'Anrufprotokolle lesen',
        'Fotos & Medien ansehen',
        'Kamera & Video ansehen',
        'Permanente verschlüsselte Cloud-Backups (5 GB)',
        '365 Tage pro Aufladung — jederzeit Zeit hinzufügen',
        'Jederzeit zwischen LITE und PRO wechseln',
      ],
    },
  ],
  plansNoteBefore: 'Die Funktionspakete werden gerade finalisiert — die Palette auf unserer ',
  plansNoteLink: 'Preis-Seite',
  plansNoteEnd: ' ist das aktuelle Angebot.',
  encH2: 'Clientseitige Verschlüsselung — keine Privatsphäre-Bedenken, im Design',
  encPStrong:
    'Alles, was Guardian Angel synchronisiert, wird auf dem Gerät deines Kindes verschlüsselt, bevor es es verlässt — mit einem Schlüssel, den du hältst und niemals wir.',
  encPRest:
    ' Nutzungsstatistiken, Nachrichten, Anrufprotokolle, Fotos — was auch immer dein Plan abdeckt: es erreicht unsere Server als Geheimtext, den wir nicht entschlüsseln können, gebunden an eine Kontonummer, die niemanden identifiziert. Wir können die Daten deines Kindes nicht lesen, wir können einen verlorenen Schlüssel nicht wiederherstellen, und es gibt kein persönliches Profil deines Kindes — die einzigen Aufzeichnungen sind deine Kontonummer und die verschlüsselten Daten des verwalteten Geräts.',
  encFoss:
    'Open Source unter der MIT-Lizenz — jeder kann die Verschlüsselung selbst prüfen unter github.com/nyusternie/rootmyandroid.',
  encLi1:
    'Keine E-Mail, kein Passwort, kein Name, keine Telefonnummer — es gibt kein Feld, sie einzugeben.',
  encLi2: 'Keine Werbe-IDs und keinerlei Cross-Site-Tracking.',
  encLi3: 'Kein Verkauf, keine Vermietung und keine Weitergabe deiner Daten an niemanden.',
  encLi4: 'Du installierst und konfigurierst die App selbst; sie synchronisiert zu deiner Kontonummer und zu niemandes sonstiger.',
  encNoteBefore: 'Die vollständigen Details stehen in unserer ',
  encNoteLink: 'Datenschutzerklärung',
  encNoteEnd: ', einschließlich dessen, was genau gespeichert wird und warum.',
  aiH2: 'Guardian-Angel-KI',
  aiBadge: 'PLANNED',
  aiP:
    'Die Guardian-Angel-KI ist auf unserer Roadmap und in Entwicklung — sie ist Teil keines Plans, den du heute kaufen kannst. Ihre Aufgabe ist es, Rauschen zu reduzieren, nicht härter zu überwachen: sie verwandelt lokal gefilterte Aktivität in Zusammenfassungen, die ein Elternteil tatsächlich lesen kann, und erklärt sich dabei selbst. Dein Begleiter ist der Guardian Angel selbst — der grüne Roboter mit dem goldenen Heiligenschein aus unseren Grafiken: er wacht still und erklärt dann.',
  aiLi1Strong: 'App- und Nutzungskategorisierung',
  aiLi1Rest: ' — welche Art von Apps den Tag deines Kindes füllen.',
  aiLi2Strong: 'Zusammenfassung von Doppel-Alarmen',
  aiLi2Rest: ' — ein Befund statt fünfzig Benachrichtigungen.',
  aiLi3Strong: 'Aktivitäts-Zusammenfassungen',
  aiLi3Rest: ' — ein leserlicher Eltern-Digest, nach deinem Zeitplan.',
  aiLi4Strong: 'Erklärungen',
  aiLi4Rest: ' — warum eine Regel einen Alarm ausgelöst hat, in klarer Sprache.',
  aiLi5Strong: 'Empfehlungen zur Alarm-Empfindlichkeit',
  aiLi5Rest: ' — Regeln mit Begründungen justieren, nicht ratend.',
  aiLi6Strong: 'Deine Feedback-Schleife',
  aiLi6Rest: ' — markiere alles als nützlich, als falsch positiv, oder ignoriere Ähnliches.',
  aiWhereH3: 'Wo die Verarbeitung passiert — auf jedem Bildschirm gelabelt',
  aiWhereP:
    'Jedes KI-Ergebnis trägt ein sichtbares Verarbeitungs-Label, damit du immer weißt, wohin die Daten deiner Familie gegangen sind:',
  aiWhereLi1Strong: 'Auf dem Gerät',
  aiWhereLi1Rest: ' — Filterung und Kategorisierung, die das Telefon nie verlassen.',
  aiWhereLi2Strong: 'Cloud-KI — minimierte Aktivitätsdaten',
  aiWhereLi2Rest: ' — nur Aggregate und Kategorien, mit deiner Zustimmung gesendet.',
  aiWhereLi3Strong: 'Cloud-KI — sensible Inhalte',
  aiWhereLi3Rest:
    ' — nur falls eine solche Verarbeitung jemals freigegeben wird, und nur mit einer separaten, exakten Autorisierung für diese Kategorie.',
  aiWhereLi4Strong: 'Externer Anbieter — Anbietername',
  aiWhereLi4Rest:
    ' — wenn ein Drittanbieter-Modell genutzt wird, steht sein Name auf dem Label.',
  aiMediaP:
    'Medien-Verarbeitung ist standardmäßig deaktiviert und außerhalb des ersten Releases. Rohe Nachrichten und Medien werden niemals standardmäßig hochgeladen — KI-Zusammenfassungen arbeiten mit lokal gefilterten, minimierten Aktivitätsdaten.',
  aiChooseH3: 'Du entscheidest, Kategorie für Kategorie',
  aiChooseP:
    'Getrennte Regler für getrennte Entscheidungen: lokale Filterung; Cloud-KI-Zusammenfassungen; Nachrichten-Verarbeitung, falls je unterstützt; Medien-Verarbeitung; Anbieter- und Modellwahl, wo erlaubt; Aufbewahrung und Löschung. Widerrufst du die Cloud-Verarbeitung, bleiben deine lokalen Regeln unangetastet — das Monitoring läuft auf dem Gerät unverändert weiter.',
  aiNeverH3: 'Was die Guardian-Angel-KI niemals tun wird',
  aiNeverLi1:
    'Autonome Erziehungs-Entscheidungen treffen — bestrafen, blockieren oder jemanden kontaktieren.',
  aiNeverLi2: 'Psychische Gesundheit diagnostizieren oder Inhalte als „sicher“ erklären.',
  aiNeverLi3: 'Stillschweigend ausweiten, was überwacht wird.',
  aiNeverLi4:
    'Sicherheits-Ergebnisse garantieren — sie informiert Eltern; sie ersetzt sie nicht.',
  billH2: 'Wie die KI-Nutzung abgerechnet wird',
  billP1:
    'Deine Guardian-Angel-Upgrade-Zeit und deine KI-Nutzung sind zwei getrennte Dinge und bleiben es: der Plan, ein inkludiertes KI-Kontingent, zusätzliches vorausbezahltes Inferenz-Guthaben und BYOK-Nutzung, die du direkt an deinen eigenen Anbieter zahlst. Vor der ersten Gebühr siehst du Feature und Task, Anbieter und Modell, die geschätzte Höchstgebühr und ein hartes Session-Ausgabenlimit — und die Session stoppt sauber an diesem Limit.',
  billPanelStrong:
    'Lokale Werkzeuge sind kostenlos. Cloud-KI verbraucht dein inkludiertes Kontingent oder vorausbezahlte KI-Nutzung. Keine automatischen Mehrkosten.',
  billPanelRest:
    ' Keine Überziehung, kein automatisches Nachladen, und die Abrechnungshistorie enthält niemals Nachrichten- oder Prompt-Inhalte.',
  builtinH2: 'Nutzt du bereits die integrierten Kontrollen?',
  builtinPBefore:
    'Guardian Angel ergänzt die Monitoring-Schicht über Androids eingebauten Kontrollen und Google Family Link — es ersetzt sie nicht. Unser ',
  builtinLink: 'Guide zu Eltern-Kontrollen',
  builtinPEnd:
    ' geht alle drei Schichten durch und enthält einen Direktvergleich, damit du entscheiden kannst, was deine Familie wirklich braucht.',
  faqH2: 'Häufige Fragen',
  faqs: [
    {
      q: 'Was ist Guardian Angel?',
      a: 'Guardian Angel ist unsere App für elterliche Geräteverwaltung: du installierst und konfigurierst sie selbst auf dem Gerät deines Kindes, und sie meldet sich zu deinem privaten Konto zurück. Die kostenlose Stufe umfasst Kurzzeit-Nutzungsstatistiken jeder App, einen DNS-basierten Werbeblocker sowie Aufräumen und Wartung; LITE und PRO ergänzen die Sicht auf Nachrichten, Apps, Anrufprotokolle und Medien — bis zu 2 Geräte auf LITE, 5 auf PRO.',
    },
    {
      q: 'Brauche ich eine E-Mail oder ein Konto?',
      a: 'Keine E-Mail und kein Passwort — Konten sind zufällige 16-stellige Nummern, und die Nummer selbst ist der Zugang. Nichts über dich oder dein Kind ist an einen Namen, eine Adresse oder eine Telefonnummer gebunden.',
    },
    {
      q: 'Was umfassen die LITE- und PRO-Pläne?',
      a: 'LITE ($5.00 / 30 Tage) liest installierte Apps und Nachrichten und deckt bis zu 2 Geräte pro Konto ab. PRO ($30.00 / 365 Tage) ergänzt Anrufprotokolle, Fotos & Medien, Kamera & Video und bis zu 5 Geräte pro Konto. Beides sind befristete Upgrades — keine automatische Verlängerung, keine hinterlegte Karte — und du kannst jederzeit zwischen LITE und PRO wechseln.',
    },
    {
      q: 'Wer kann die Nachrichten und Fotos meines Kindes lesen?',
      a: 'Nur du. Alles, was Guardian Angel synchronisiert, wird auf dem Gerät verschlüsselt, bevor es hochgeladen wird — mit einem Schlüssel, den du hältst und niemals wir: wir können deine Monitoring-Daten nicht entschlüsseln. KI-Zusammenfassungen, wenn sie ausgeliefert werden, nutzen lokal gefilterte und minimierte Aktivitätsdaten; Nachrichteninhalte werden nur verarbeitet, wenn genau diese Kategorie von dir separat autorisiert wurde.',
    },
    {
      q: 'Trifft die Guardian-Angel-KI Entscheidungen über mein Kind?',
      a: 'Nein. Die Guardian-Angel-KI wird gebaut, um zusammenzufassen und zu erklären — Doppel-Alarme gruppieren, App-Nutzung kategorisieren und begründen, warum eine Regel ausgelöst hat — niemals, um autonom zu bestrafen, zu blockieren, zu diagnostizieren oder jemanden zu kontaktieren. Sie ist eine geplante Funktion und Teil keines aktuellen Plans.',
    },
  ],
  faqDownload: 'Guardian Angel herunterladen',
  faqPlans: 'Pläne & Preise',
}

export default guardian
