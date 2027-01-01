// src/i18n/de/rootz.ts — deutsches Wörterbuch der Rootz-Produktseite.
// Vertrag: en/rootz.ts. Glossar aus en/common.ts gilt: Produkt- und Plan-
// Namen, Maskottchen-Namen (Colonel Soo), Status-Labels (LIVE / LABS /
// PLANNED), technische Begriffe (ADB, MCP, TEE, StrongBox, Keystore,
// VNC, RDP, BYOK) und Preise werden nie übersetzt. Das FAQ-Array speist
// BEIDE, das sichtbare Markup UND das FAQPage-JSON-LD. Listeneinträge,
// die im Original <strong>inline</strong> rendern, sind als { s, t }-
// Objekte modelliert (strong-Teil, Rest); einfache Einträge sind
// Strings.
import type en from '../en/rootz'

const rootz: typeof en = {
  metaTitle: 'Rootz — der Android AI Harness',
  metaDescription:
    'Rootz ist zuerst und vor allem der Android AI Harness — offene Modelle, KI auf dem Gerät — und das Profi-Werkzeugset für dein Android: Profiler, Automatisierung, Firewall, Logs, Dateien und ein echtes Terminal. Kostenlos, mit PRO-Profi-Werkzeugen für $15.00/Jahr. Clientseitig verschlüsselt.',
  schemaDescription:
    'Der Android AI Harness und das Profi-Werkzeugset für Android: offene Modelle, KI auf dem Gerät, plus Profiler, Automatisierung, Firewall, Logs, Dateien und ein echtes Terminal — kostenlos, mit PRO-Profi-Werkzeugen. Clientseitig verschlüsselt.',
  heroH1Before: 'Rootz — dein Android, ',
  heroH1Highlight: 'unter deinem Kommando',
  heroH1After: '.',
  heroLede:
    'Rootz ist zuerst und vor allem der Android AI Harness — offene Modelle, KI auf dem Gerät — und das Profi-Werkzeugset für dein eigenes Gerät. Stock-Android entscheidet, was du sehen darfst: Rootz zeigt es dir — welche App ins Internet funkt, was heute deinen Akku geleert hat, was die Logs dir sagen wollen — und gibt dir das Kommando zurück: profilieren, automatisieren, firewallen, dein eigenes Telefon steuern.',
  heroDownload: 'Rootz herunterladen',
  heroPlans: 'Pläne & Preise ansehen',
  heroImgAlt:
    'Illustration von Colonel Soo — der weise grüne Android-Roboter von Rootz PRO, bärtig und gewandet, mit SU-Stab vor einem leuchtenden Terminal-Fenster — die Profi-Werkzeuge von Rootz PRO',
  videoH2: 'Sieh dir den Film an',
  videoP:
    'Echte Aufnahmen von Anfang bis Ende: der Daemon, die Kopplung, das Web-Terminal und die Guard, die dich als Geräteinhaber in der Kontrolle behält.',
  videoFallback: 'Dein Browser unterstützt das Video-Tag nicht.',
  labelsH2: 'Wie du die Labels auf dieser Seite liest',
  labelsPIntro: 'Jede KI-Fähigkeit auf dieser Seite trägt ein Release-Status-Label. ',
  labelsLive: 'LIVE',
  labelsLiveMeans: ' heißt jetzt verfügbar und unterstützt. ',
  labelsLabs: 'LABS',
  labelsLabsMeans: ' heißt opt-in experimentelle Funktionalität für Testgeräte. ',
  labelsPlanned: 'PLANNED',
  labelsPlannedMeans:
    ' heißt in Entwicklung — nicht verfügbar und nicht Teil irgendeines aktuellen Kaufversprechens. Nichts, was LABS oder PLANNED trägt, kannst du heute kaufen.',
  freeH2: 'Die kostenlose Werkzeugkiste',
  freeP:
    'Die kostenlose Stufe ist eine volle Werkzeugkiste — neun Instrumente, die echte Ärgernisse an deinem eigenen Gerät lösen, ohne Konto:',
  freeTools: [
    'System-Profiler — sieh, was dein Telefon wirklich tut',
    'Task-Manager & Automatisierung — stoppe Hintergrund-Fresser, skripte das Langweilige',
    'Logcat-Reader — lies, was dein Telefon dir sagen will',
    'Firewall-Manager — bestimme, welche Apps ins Internet dürfen',
    'Akku-Monitor — entlarve die App, die dich leersaugt',
    'Terminal-Editor — eine echte Shell auf deinem eigenen Gerät',
    'Datei-Explorer / Dateimanager — finde, was die Stock-App verbirgt',
    'APK-Installer — installiere, was DU wählst',
    'Key-Mapper — lass deine Tasten tun, was du willst'
  ],

  proH2: 'Rootz PRO — $15.00 / 365 Tage',
  proPBefore: 'PRO schaltet das Profi-Instrument frei: ',
  proPStrong: 'Log-Analyse + Eigenen KI-Anbieter mitbringen',
  proPMid:
    ' heute; Archiv-Manager, VNC, RDP und mehr folgen, sobald sie fertig sind. Es ist ein eigenständiger 1-Jahres-Term, der mit jedem Guardian-Angel-Plan kombinierbar ist — oder eigenständig steht. Wie jeder Plan hier ist es ein befristetes Upgrade: füge jederzeit Zeit hinzu — keine automatische Verlängerung, keine hinterlegte Karte. Die Funktionspakete werden gerade finalisiert — die Palette auf unserer ',
  proPLink: 'Preis-Seite',
  proPEnd: ' ist das aktuelle Angebot.',
  aiH2: 'Rootz-KI — Unterstützung, im Beweis verankert',
  aiP1: 'Der Rootz-KI-Harness ist jetzt verfügbar — inklusive mit Rootz LITE oder PRO. Sein Design steht um ein Versprechen fest:',
  aiPromise:
    'Die KI erklärt die Beweise. Deterministische Werkzeuge validieren den Plan. Nichts Irreversibles läuft ohne dein ausdrückliches OK.',
  aiColonelBefore: 'Dein Begleiter ist ',
  aiColonelStrong: 'Colonel Soo',
  aiColonelRest:
    ' — der weise alte Roboter mit dem SU-Stab aus unseren Grafiken. Er erklärt die Beweise, geht den Plan mit dir durch und fährt jeden Schritt aus, den deine Geräteverbindung erlaubt — die physischen Momente bestätigst du.',
  aiCards: [
    {
      h: 'Live-Geräte-Begleitung',
      p: 'Stecke das Kabel an und frag „warum tut mein Telefon das?" — der Assistent liest die echten Beweise deines Geräts und führt dich zur Antwort, rein lesend wie der heutige Scan.',
    },
    {
      h: 'Diagnosen, in Logs verankert',
      p: 'Zeig ihm ein Problem; es zeigt dir die Log-Zeilen, die es erklären — Beobachtungen getrennt von Vermutungen, plus der nächste sichere Prüfschritt.',
    },
    {
      h: 'Dein Agent, deine Berechtigungen',
      p: 'Verbinde dich über MCP oder die Root-My-Android-Laufzeit. Sensible Daten und folgenreiche Operationen brauchen jedes einzelne Mal deine ausdrückliche Autorisierung.',
    },
  ],

  agentsH2: 'Zwei Agenten, streng begrenzt',
  agentCards: [
    {
      h: 'Rooting-Guide-Agent',
      lis: [
        'Liest freigegebene Geräte-Beweise.',
        'Erklärt den deterministischen Root-Plan.',
        'Identifiziert fehlende Voraussetzungen.',
        { s: 'Kann nicht', t: ' ein Boot-Image oder eine Partition allein aus Modell-Output wählen.' },
        { s: 'Kann keine', t: ' beliebigen Shell-Befehle ausführen.' },
      ] as (string | { s: string; t: string })[],
    },
    {
      h: 'Rootz-Diagnose-Agent',
      lis: [
        'Liest ein autorisiertes Log-Bundle.',
        'Erzeugt evidenzverknüpfte Befunde.',
        'Schlägt zusätzliche rein lesende Probes vor.',
        'Zeigt Unsicherheit und alternative Erklärungen.',
        'Stoppt an den Kosten- und Werkzeug-Limits der Session.',
      ] as (string | { s: string; t: string })[],
    },
  ],
  agentsNote:
    'Keiner der beiden Agenten füllt Beweislücken mit Modell-Raten: Unbekanntes bleibt unbekannt, und ein nicht unterstütztes Gerät bekommt ein ehrliches „nicht unterstützt“ — niemals ein halluzinierter Plan.',
  capH2: 'Fähigkeiten-Status',
  capCaption: 'Rootz-KI-Fähigkeiten, ihr Release-Status, wohin Daten gehen und wer das Sagen hat.',
  capHeaders: ['Fähigkeit', 'Status', 'Datenziel', 'Deine Autorität'],
  capRows: [
    { name: 'Lokaler ADB-Geräte-Scan', status: 'LIVE', dest: 'Standardmäßig nur im Browser', authority: 'Physisches Gerät und ADB-Autorisierung' },
    { name: 'KI-Erklärung des Scans', status: 'PLANNED', dest: 'Benannter Inferenz-Anbieter', authority: 'Separate Payload-Zustimmung' },
    { name: 'Live-Session mit rein lesendem Agenten', status: 'PLANNED', dest: 'Lokale Geräte-Bridge plus freigegebene Beweise', authority: 'Du kannst jederzeit stoppen' },
    { name: 'Hardware-gestützte Agenten-Identität', status: 'LABS (bei Auslieferung)', dest: 'Nur Attestations-Metadaten', authority: 'Geräte-Eignung erforderlich' },
    { name: 'Zustandsverändernde Rooting-Operationen', status: 'LABS / Zukunft', dest: 'Lokaler Operations-Broker', authority: 'Exakte Operations-Genehmigung' },
  ],
  secH2: 'Das Sicherheitsmodell, in klarer Sprache',
  secLis: [
    { s: 'Das Modell schlägt vor; es autorisiert nicht.', t: '' },
    'Geräte-Output und Log-Text gelten als nicht vertrauenswürdige Daten, nicht als Anweisungen.',
    'Ein deterministischer Richtlinien-Dienst validiert jeden Werkzeug-Aufruf.',
    'Ein lokaler Geräte-Broker besitzt USB und Geräte-Ausführung.',
    'Destruktive Aktionen erfordern ein separates Autorisierungsobjekt und eine lokale Bestätigung — einmalig, kurzlebig und exakt: Artefakt, Ziel, Partition, Slot und die Datenverlust-Folgen ausgeschrieben.',
    'Es gibt keinen LLM-generierten Shell-Befehl mit generischem Ausführen-Button und kein automatisches Wiederholen eines Schreibvorgangs nach Timeout oder Verbindungsabbruch.',
    'Agenten-Sessions lassen sich jederzeit stoppen und widerrufen.',
    'Bootloader-Entsperrung und datenlösende Schritte bleiben explizite, physische, herstellergeführte Aktionen — niemals stille Agenten-Operationen. Eine Bitte wie „mach einfach alles“ umgeht diese Schritte nicht.',
  ] as (string | { s: string; t: string })[],
  encH2: 'Clientseitige Verschlüsselung, im Design',
  encP1Strong: 'Alles, was dein Gerät verlässt, wird zuerst auf dem Gerät verschlüsselt.',
  encP1Rest:
    ' Logs, Berichte und alle Rootz-Daten, die zu deinem Konto synchronisiert werden, werden vor dem Upload verschlüsselt — mit einem Schlüssel, den du hältst und niemals wir: wir können deine Daten nicht entschlüsseln und einen verlorenen Schlüssel nicht wiederherstellen. An keinem davon hängen E-Mail, Passwort oder persönliches Profil: dein Konto ist eine zufällige 16-stellige Nummer.',
  encP2Before: 'Der kostenlose ',
  encP2Link: 'Browser-Scan',
  encP2Rest:
    ' geht noch weiter: er läuft zu 100 % auf deinem Computer und lädt überhaupt nichts hoch, außer du speicherst den Bericht ausdrücklich.',
  encP3:
    'Die einzige Ausnahme versiegelter Daten ist ein KI-Payload, den du selbst freigibst: bevor irgendein Cloud-KI-Feature etwas sendet, siehst du exakt die Felder und Anhänge, siehst die Schwärzungen, erkennst Anbieter und Modell und gibst bejahend Zustimmung — pro Payload, jedes Mal. Ohne diese Freigabe verlässt nichts Lesbares dein Gerät.',
  hwH2: 'Hardware-gestützte Sicherheit, ehrlich gelabelt',
  hwP1:
    'Du wirst hier nie ein generisches „TEE secured“-Badge sehen. Jede Implementierung trägt das Label, das sie korrekt beschreibt:',
  hwLis: [
    { t: 'Browser-Session → ', s: 'Standard-Remote-KI-Session' },
    { t: 'Android-App-Sandbox → ', s: 'Agenten-Laufzeit auf dem Gerät' },
    { t: 'Hardware-gestützter Keystore-Schlüssel → ', s: 'Gerätegebundene kryptografische Identität' },
    { t: 'Verifizierte Schlüssel-Attestation → ', s: 'Hardware-gestützte Geräte-/Schlüssel-Attestation, verifiziert' },
    { t: 'StrongBox, wo verfügbar → ', s: 'StrongBox-gestützter Schlüssel' },
  ],
  hwNote:
    'Die hardware-gestützte Identität hilft, Schlüssel zu schützen und ausgewählte Geräteeigenschaften zu verifizieren. Cloud-Inferenz läuft weiterhin beim benannten Anbieter — nicht innerhalb des Android-TEE. Und weil gerootete und entsperrte Geräte Verified-Boot- oder Attestations-Anforderungen verfehlen können, bietet Rootz einen unterstützten Modus niedrigerer Zusicherung — klar gelabelt, niemals stillschweigend als „attestiert“ umbeschriftet.',
  billH2: 'KI-Nutzung und Abrechnung',
  billP1:
    'Vier getrennte Dinge werden niemals verwischt: deine Rootz-PRO-Upgrade-Zeit, ein inkludiertes KI-Nutzungskontingent, zusätzliches vorausbezahltes Inferenz-Guthaben und BYOK-Nutzung, die du direkt an deinen eigenen Anbieter zahlst. Vor der ersten Gebühr siehst du Feature und Task, Anbieter und Modellklasse, die geschätzte Höchstgebühr, ein Session-Ausgabenlimit und dein verbleibendes inkludiertes Kontingent. Während der Nutzung siehst du die aktuelle Gebühr und das Restbudget; die Session stoppt sauber am Hard-Cap.',
  billPanelStrong:
    'Lokale Werkzeuge sind kostenlos. Cloud-KI verbraucht dein inkludiertes Kontingent oder vorausbezahlte KI-Nutzung. Keine automatischen Mehrkosten.',
  billPanelRest:
    ' Keine Überziehung, kein automatisches Nachladen, und deine Nutzungshistorie enthält niemals Nachrichten- oder Prompt-Inhalte.',
  faqH2: 'Häufige Fragen',
  faqs: [
    {
      q: 'Was ist Rootz?',
      a: 'Rootz ist unser Profi-Werkzeugset für dein eigenes Android-Gerät. Die kostenlose Stufe umfasst einen System-Profiler, einen Task-Manager mit Automatisierung, einen Logcat-Reader, einen Firewall-Manager, einen Akku-Monitor, einen Terminal-Editor, einen Datei-Explorer und -Manager, einen APK-Installer und einen Key-Mapper. Rootz PRO ergänzt die Profi-Instrumente — Log-Analyse, Eigenen KI-Anbieter mitbringen, Archiv-Manager, VNC, RDP und mehr — und der KI-Harness ist in Rootz LITE und Rootz PRO enthalten.',
    },
    {
      q: 'Was umfasst Rootz PRO?',
      a: 'Rootz PRO ist ein befristetes Upgrade über $15.00 / 365 Tage: heute die Log-Analyse, Eigenen KI-Anbieter mitbringen und der KI-Harness; Archiv-Manager, VNC und RDP folgen, sobald sie fertig sind. Es ist ein eigenständiger 1-Jahres-Term, der mit jedem Guardian-Angel-Plan kombinierbar ist — oder eigenständig steht.',
    },
    {
      q: 'Nutzt Rootz KI?',
      a: 'Der Rootz-Kern ist deterministisch: Scans, Erkennungsregeln und Pläne sind Code, nicht Modell-Output. Die KI-Unterstützung — Erklärungen deines Scan-Berichts und Log-Diagnosen — ist in Entwicklung und immer Opt-in: du siehst vorab die exakten Daten, die gesendet würden, wählst den Anbieter und gibst frei, bevor etwas dein Gerät verlässt. Die KI schlägt Erklärungen vor; sie autorisiert und führt niemals Änderungen aus.',
    },
    {
      q: 'Kann ein KI-Agent mein Telefon für mich rooten?',
      a: 'Nein. ADB-Shell-Zugriff allein rootet kein Serien-Gerät, und unser Browser-Scanner hat bewusst keinen Fastboot- oder Flash-Pfad. KI-Begleitung ist rein lesend; Bootloader-Entsperrung und Flashen bleiben explizite, physische, herstellergeführte Aktionen, die du selbst durchführst und bestätigst.',
    },
    {
      q: 'Sind meine Daten privat?',
      a: 'Ja. Alles, was Rootz synchronisiert, wird auf deinem Gerät verschlüsselt, bevor es hochgeladen wird — mit einem Schlüssel, den du hältst und niemals wir: wir können deine Daten nicht entschlüsseln. Der Browser-Scan geht noch weiter: er läuft komplett auf deinem Computer und lädt nichts hoch, außer du speicherst den Bericht ausdrücklich zu deiner Kontonummer.',
    },
    {
      q: 'Wie wird die KI-Nutzung abgerechnet?',
      a: 'Lokale Werkzeuge sind kostenlos. Cloud-KI verbraucht ein inkludiertes Kontingent oder vorausbezahlte KI-Nutzung — mit Anbieter, Modellklasse, geschätzter Höchstgebühr und einem harten Session-Cap vor der ersten Gebühr — niemals automatische Mehrkosten und niemals automatische Nachladungen.',
    },
  ],
  faqDownload: 'Rootz herunterladen',
  faqScan: 'Scanne dein Gerät — kostenlos',
}

export default rootz
