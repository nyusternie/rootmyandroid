// src/i18n/de/home.ts — deutsches Wörterbuch der Startseite.
// Vertrag: en/home.ts. Glossar aus en/common.ts gilt. Plan-Karten-
// Überschriften („Guardian Angel FREE“…) sind Plan-Namen — sie bleiben
// literal im Markup, niemals übersetzt. Fragmente, die mit einem
// Leerzeichen enden/beginnen, sind um Inline-Links geteilt (die hrefs
// leben in der Komponente). BEWUSSTE ABWEICHUNG: videoP ist dauer-
// agnostisch formuliert („echte Aufnahmen von Anfang bis Ende“) statt
// der konkreten Neunzig-Sekunden-Zeile — die Filme werden diese Woche
// neu geschnitten (Media-Handoff 2026-12-26), die neue Zeile kann
// danach nie wieder driften.
import type en from '../en/home'

const home: typeof en = {
  metaTitle: 'Entfessle deine VOLLE Kraft',
  metaDescription:
    'Entfessle die volle Kraft deines Android — kostenloser Root-Scan im Browser, das Rootz-Werkzeugset für Profis und die elterliche Geräteverwaltung Guardian Angel mit Nutzungsstatistiken, Werbeblocker, App- und Nachrichten-Überwachung und mehr.',
  schemaAppDescription:
    'Entfessle die volle Kraft deines Android: ein kostenloser Geräte-Scan im Browser mit Root-Plan, das Rootz-Werkzeugset für Profis und die elterliche Geräteverwaltung Guardian Angel.',
  heroH1Before: 'Warum dein Android rooten? ',
  heroH1Highlight: 'Die Vorteile!',
  heroH1After: '',
  heroLede:
    'Das Rooten deines Android-Telefons schaltet die Kontrolle frei, die sich der Hersteller selbst vorbehalten hat. Scanne dein Gerät direkt im Browser — privat, rein lesend, nichts verlässt deinen Computer — folge einem Root-Plan, der exakt zu deinem Modell passt, und setze diese Kraft mit unseren beiden Apps ein: ',
  heroLedeAnd: ' und ',
  heroLedeEnd: '.',
  heroScanCta: 'Scanne dein Gerät — GRATIS!',
  heroDownloads: 'Download-Galerie',
  heroWhyRoot: 'Warum rooten? — Lerne die Vorteile kennen!',
  heroImgAlt:
    'Illustration des SU-Superhelden — das grüne Android-Roboter-Maskottchen von Root My Android mit rotem Umhang und gelbem SU-Schild, das ein leuchtendes Android-Phone mit grünem Scanstrahl emporhält',
  heroLedeMobile:
    'Das Rooten deines Android schaltet die Kontrolle frei, die sich der Hersteller selbst vorbehalten hat. Installiere die App und scanne dein Telefon direkt darauf — privat, rein lesend — folge dann einem Root-Plan, passend zu deinem exakten Modell, und setze diese Kraft mit Rootz und Guardian Angel ein.',
  heroAppCta: 'App herunterladen',
  heroScanNotePre: 'Am Desktop mit USB-Kabel? ',
  heroScanNoteLink: 'Starte den kostenlosen Scan im Browser',
  heroScanNotePost: ' — keine Installation, kein Konto.',
  videoH2: 'Sieh dir den Film an',
  videoP:
    'Echte Aufnahmen von Anfang bis Ende: der kostenlose Scan, der Geräte-Hub und die Werkzeuge, die das Stock-System verbirgt.',
  videoFallback: 'Dein Browser unterstützt das Video-Tag nicht.',
  step1Title: 'Verbinde dein Gerät',
  step1Text:
    'Stecke das USB-Kabel an und starte einen Scan direkt aus dem Browser — keine Installation, komplett privat.',
  step1Alt: 'Illustration eines Android-Telefons, per USB-Kabel mit einem Laptop verbunden',
  step2Title: 'Lokal scannen',
  step2Text:
    'Der Scan läuft auf deinem Computer über ADB und ist rein lesend: Bootloader-Status, aktueller Build und welche Root-Methoden und ROMs darauf tatsächlich funktionieren. Nichts wird hochgeladen.',
  step2Alt:
    'Illustration einer Lupe, die einen Android-Bildschirm scannt, mit einem kleinen Schloss als Symbol für einen privaten lokalen Scan',
  step3Title: 'Entsperre dein Telefon',
  step3Text:
    'Ein Schritt-für-Schritt-Entsperr- und Upgrade-Plan, passend zu deinem exakten Gerät und deiner Firmware — kein generischer Foren-Thread.',
  step3Alt: 'Illustration einer Checkliste auf einem Klemmbrett, von der eine kleine Rakete startet',
  whyH2: 'Warum dein Android rooten?',
  whyP1:
    'Root-Zugriff — Superuser-Kontrolle über dein eigenes Telefon — entfernt die Grenzen, mit denen es ausgeliefert wurde. Du entscheidest, was läuft, was sich verbindet und was auf deinem Gerät bleibt.',
  whyLi1Strong: 'Firewall-Schutz',
  whyLi1Rest: ' — bestimme genau, welche Apps ins Internet dürfen, App für App.',
  whyLi2Strong: 'Werbeblocker',
  whyLi2Rest: ' — blockiere Werbung systemweit, in jeder App und jedem Browser.',
  whyP2Before:
    'Rooten öffnet auch die Tür zu Custom-ROMs, tiefem Debloating, echten Backups und Automatisierung, die Stock-Android verweigert. Neu beim Rooten? Lies zuerst ',
  whyLinkRooting: 'den Rooting-Guide',
  whyP2And: ' und unsere ',
  whyLinkRisk: 'Risiko-Erklärung zu Rooting & Entsperren',
  whyP2End: '.',
  whyRootH2: 'Warum rooten?',
  whyRootP:
    'Rooten schaltet frei, was Android sperrt: vollständige System-Backups, Custom-ROMs, systemweites Werbeblocken und echte Kontrolle über die Hardware, die dir gehört.',
  whyRootCta: 'Die Vorteile entdecken',
  whyRootImgAlt: 'Der grüne SU-Superheld-Roboter, Umhang wehend',
  howRootH2: 'Wie rooten?',
  howRootP:
    'Starte mit unserem kostenlosen Browser-Scan: schreibgeschützt, direkt am Gerät — er erstellt einen Rooting-Plan für dein genaues Modell, und die Anleitung führt dich Schritt für Schritt.',
  howRootCta: 'Zur Anleitung',
  howRootImgAlt: 'Illustration des modernen grünen Android-Roboters zwischen einem Laptop und einem zweiten Handy, beide mit einem leuchtenden Android-Handy mit geöffnetem Schloss verbunden — zwei Wege zum Rooten',
  howRootWaysKicker: 'Zwei Wege zum Rooten',
  howRootDesktopTitle: 'Mit Desktop oder Laptop',
  howRootDesktopText: 'Verbinde dein Handy per USB mit einem Computer — der kostenlose Browser-Scan liest es aus, und fastboot sowie unsere Anleitungen führen dich durch Entsperren und Rooten.',
  howRootDesktopCta: 'Vom Desktop rooten',
  howRootDeviceTitle: 'Mit einem zweiten Android-Gerät',
  howRootDeviceText: 'Nutze ein zweites Android-Handy als USB-Host — der Tab „Root Another Device“ in der Root-My-Android-App verbindet sich mit dem anderen Handy und prüft dessen Identität und Bootloader-Status.',
  howRootDeviceCta: 'Von einem anderen Gerät rooten',
  whyImgAlt:
    'Illustration des modernen grünen Android-Roboters, der auf einem leuchtenden Smartphone steht und einen goldenen Schlüssel hochhält, während Schlösser aufspringen und App-Kacheln aufsteigen — mit Root-Zugriff das volle Potenzial deines Telefons entfesseln',
  gaH2: 'Guardian Angel',
  gaP1:
    'Elterliche Geräteverwaltung für deine Familie. Du installierst Guardian Angel selbst auf dem Gerät deines Kindes und konfigurierst es — es läuft leise im Hintergrund und meldet sich bei dir zurück. Starte kostenlos und rüste auf, wenn du mehr brauchst.',
  gaExplore: 'Guardian Angel entdecken',
  gaDownload: 'Guardian Angel herunterladen',
  gaImgAlt:
    'Illustration des Guardian Angel — der grüne Android-Roboter mit goldenem Heiligenschein — schützend neben einem Smartphone, das App-Nutzungsstatistiken zeigt',
  gaFreeLi1: 'Kurzzeit-Nutzungsstatistiken jeder App',
  gaFreeLi2: 'DNS-basierter Werbeblocker',
  gaFreeLi3: 'Aufräumen und Wartung',
  gaLiteLi1: 'Installierte Apps lesen',
  gaLiteLi2: 'Nachrichten lesen',
  gaLiteLi3: 'Bis zu 2 Geräte abdecken',
  gaProLi1: 'Alles aus LITE',
  gaProLi2: 'Anrufprotokolle lesen',
  gaProLi3: 'Fotos & Medien ansehen',
  gaProLi4: 'Kamera & Video ansehen',
  rootzH2: 'Rootz',
  rootzP1:
    'Das Werkzeugset für Profis am eigenen Gerät. Alles, was das Stock-System vor dir verbirgt — Profiling, Automatisierung, Logs, Firewall, Dateien und ein echtes Terminal — an einem Ort. Die kostenlose Stufe ist bereits eine vollständige Werkzeugkiste; Rootz PRO ergänzt die Profi-Instrumente.',
  rootzExplore: 'Rootz entdecken',
  rootzDownload: 'Rootz herunterladen',
  rootzNewBefore: 'Neu beim Rooten? Lies zuerst ',
  rootzLinkGuide: 'den Rooting-Guide',
  rootzNewEnd: '.',
  rootzImgAlt:
    'Illustration von Colonel Soo — der weise grüne Android-Roboter von Rootz PRO, bärtig und gewandet, mit SU-Stab vor einem leuchtenden Terminal-Fenster — die Profi-Werkzeuge von Rootz PRO',
  rootzFreeLi1: 'System-Profiler',
  rootzFreeLi2: 'Task-Manager & Automatisierung',
  rootzFreeLi3: 'Logcat-Reader',
  rootzFreeLi4: 'Firewall-Manager',
  rootzFreeLi5: 'Akku-Monitor',
  rootzFreeLi6: 'Terminal-Editor',
  rootzFreeLi7: 'Datei-Explorer / Dateimanager',
  rootzFreeLi8: 'APK-Installer',
  rootzFreeLi9: 'Key-Mapper',
  rootzProLi1: 'Log-Analyse',
  rootzProLi2: 'KI-Harness — inklusive',
  rootzProLi3: 'Archiv-Manager, VNC, RDP — kommt bald',
  faqH2: 'Häufige Fragen',
  faqItems: [
    {
      q: 'Was heißt es, ein Android-Telefon zu rooten?',
      a: 'Rooten gibt dir Superuser-Zugriff auf dein eigenes Android-Gerät — dieselbe Kontrollebene, die das System selbst hat. Mit Root entfernst du vorinstallierte Bloatware, installierst Custom-ROMs, betreibst eine echte Firewall und nutzt mächtige Werkzeuge, die Stock-Android blockiert.',
    },
    {
      q: 'Warum sollte ich mein Android rooten?',
      a: 'Die zwei Vorteile, die unseren Nutzern am meisten bedeuten, sind Firewall-Schutz — du entscheidest exakt, welche Apps ins Internet dürfen — und ein systemweiter Werbeblocker, der in jeder App funktioniert, nicht nur im Browser. Rooten erlaubt dir außerdem Debloating, Performance-Tuning und Sicherung von allem.',
    },
    {
      q: 'Was ist Rootz?',
      a: 'Rootz ist unser Werkzeugset für Profis am eigenen Android-Gerät. Die kostenlose Stufe umfasst einen System-Profiler, Task-Manager und Automatisierung, einen Logcat-Reader, einen Firewall-Manager, einen Akku-Monitor, einen Terminal-Editor, einen Datei-Explorer und -Manager, einen APK-Installer und einen Key-Mapper. Rootz PRO ergänzt heute die Log-Analyse und den KI-Harness; ein Archiv-Manager, VNC und RDP kommen bald.',
    },
    {
      q: 'Was ist Guardian Angel?',
      a: 'Guardian Angel ist unsere App für elterliche Geräteverwaltung: du installierst und konfigurierst sie selbst auf dem Gerät deines Kindes. Die kostenlose Stufe umfasst Kurzzeit-Nutzungsstatistiken jeder App, einen DNS-basierten Werbeblocker sowie Aufräumen und Wartung. Guardian Angel LITE ergänzt das Lesen installierter Apps und Nachrichten; PRO fügt Anrufprotokolle, Fotos & Medien sowie Kamera & Video hinzu — LITE deckt bis zu 2 Geräte pro Konto ab, PRO bis zu 5.',
    },
    {
      q: 'Muss ich etwas installieren, um mein Telefon zu scannen?',
      a: 'Nein. Der Scan läuft komplett in einem WebUSB-fähigen Desktop-Browser: verbinde dein Android-Gerät per USB-Kabel, und der Scan spricht über ADB damit. Nichts muss installiert werden — weder auf deinem Computer noch auf deinem Telefon.',
    },
    {
      q: 'Verändert der Scan etwas auf meinem Telefon?',
      a: 'Nein. Der Scan ist strikt rein lesend: er liest Geräteeigenschaften (Marke, Build, Bootloader- und Root-Anzeichen) über ADB und schreibt, flasht oder verändert niemals etwas. Nichts verlässt deinen Computer, außer du speicherst den Bericht ausdrücklich zu einer Kontonummer.',
    },
    {
      q: 'Brauche ich ein Konto für den Scan?',
      a: 'Nein. Der Geräte-Scan ist kostenlos und funktioniert ohne Konto, ohne E-Mail, ohne Passwort. Eine Kontonummer brauchst du nur, wenn du deinen Scan-Bericht speichern oder ein Upgrade erwerben willst.',
    },
    {
      q: 'Macht Rooten meine Garantie ungültig?',
      a: 'Das kann sein. Das Entsperren des Bootloaders kann die Herstellergarantie je nach Hersteller und Rechtsraum ungültig machen — und das Entsperren setzt das Gerät auf Werkszustand zurück. Sichere also vorher. Unsere Nutzungsbedingungen enthalten die vollständige Risiko-Erklärung zu Rooting & Entsperren.',
    },
  ],
  faqCloseBefore: 'Beide Apps stehen unter unseren ',
  faqLinkTerms: 'Nutzungsbedingungen',
  faqCloseAnd: ', einschließlich der vollständigen ',
  faqLinkRisk: 'Risiko-Erklärung zu Rooting & Entsperren',
  faqCloseEnd: '.',
  agentsH2: 'Baust du einen KI-Agenten?',
  agentsP1:
    'Root My Android ist darauf ausgelegt, von Software gesteuert zu werden — nicht nur von Menschen besucht zu werden. Eine öffentliche REST-API und ein Model-Context-Protocol-Server (MCP) legen Konten, den Plan-Katalog, Krypto-Checkout, Zahlungsstatus und Support-Messaging offen — ohne API-Schlüssel, ohne Registrierung — keine E-Mail und keine klassische Anmelde-Identität nötig.',
  agentsGuide: 'Lies die Agenten-Anleitung',
  agentsMcp: 'Öffne den /mcp-Werkzeugkatalog',
  // The Resident Gurus, pay-per-use (owner ruling 2026-12-26, the
  // marketing review): NEVER called free — Sage + The Elder bill GURU
  // energy per turn; the free lanes (Hazel, human support, scan, guides)
  // stay named free; rooting covered $0.00 on any active plan. The
  // rewards line surfaces the referral credit (ruling: free GURU credit).
  gurusH2: 'Festgefahren? Frag einen hauseigenen Guru',
  gurusP1: 'Sage und The Elder sind unsere hauseigenen Gurus — echte Experten für das Rooten von Android, die deine Fragen direkt im Chat beantworten, Schritt für Schritt. Jede Antwort wird von deiner GURU-Energie abgerechnet — zum Preis, den du siehst, bevor du sendest. Prepaid, keine Verlängerung im Hintergrund.',
  gurusP2: 'Rooting-Fragen sind abgedeckt: mit einem aktiven Plan führen dich die Gurus durch Rooten und Un-Rooten — für $0.00. Und die kostenlosen Wege bleiben kostenlos: Hazel, unsere Kundenbetreuung, der menschliche Support, der Scan und jeder Guide.',
  gurusMeet: 'Triff die Gurus',
  gurusEnergy: 'GURU-Energie aufladen',
  gurusRewardsBefore: 'Freunde mit Android? ',
  gurusRewardsLink: 'Lade sie ein und sammle GURU-Credit',
  gurusRewardsAfter: ' — echter Credit für jeden Meilenstein, direkt auf dein Guthaben.',
  gurusImgAlt: 'Der Root-My-Android-Roboter hält einen leuchtenden Blitz empor — das Symbol der GURU-Energie',

}

export default home
