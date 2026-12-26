// src/i18n/de/download.ts — deutsches Wörterbuch für die Download-Seite.
// Vertrag: en/download.ts. APK-Dateinamen, Paketnamen, URLs, Store-Namen
// und Versions-Strings werden nie übersetzt. Die Play-Protect-Dialog-
// Labels bleiben ENGLISCH (System-UI-Text — die Referenz-Screenshots sind
// englische Pixel-5-Aufnahmen; Eigentümer-Regel 2026-12-23).
import type en from '../en/download'

const download: typeof en = {
  metaTitle: 'Die Apps herunterladen',
  metaDescription:
    'Lade Root My Android herunter — der empfohlene Client als direktes APK. Apple App Store und Google Play kommen bald. Die Rootz- und Guardian-Angel-APKs bleiben verfügbar.',
  h1: 'Die Apps herunterladen',
  tagline: 'Direkte APK-Downloads — jedes Build installiert direkt von dieser Seite.',
  heroCta: 'Neuestes Build herunterladen',
  heroInstall: 'Zur Installation',
  heroArtAlt:
    'Der Root-My-Android-SU-Superheld — ein grüner Android-Roboter mit rotem Umhang, der eine leuchtende gelbe Raute hält, drei App-Kacheln schweben um ihn',
  trustAndroid: 'Android 7.0+',
  trustSigned: 'Signierte APKs',
  trustFree: 'Kostenloser Scan-Kern, ohne Konto',
  featuredEyebrow: 'Empfohlener Client',
  featuredStatus: 'Rolling Build von master — ein frisches APK bei jedem CI-Lauf',
  featuredArtAlt:
    'Der Root-My-Android-SU-Superheld — ein grüner Android-Roboter mit rotem Umhang und gelbem SU-Brustschild',
  appStoreName: 'Apple App Store',
  playStoreName: 'Google Play',
  comingSoon: 'Kommt bald',
  appsH2: 'Drei Apps, eine Download-Seite',
  appsNote: 'Jedes APK installiert direkt — kein Store-Konto nötig.',
  downloadCta: 'Herunterladen',
  packageLabel: 'Paket',
  featuredBadge: 'Neuestes Build',
  rootzBadge: 'Rolling Preview',
  guardianBadge: 'Rolling Build',
  featuredPoint1: 'Nur lesender Geräte-Scan über ADB',
  featuredPoint2: 'Verschlüsselte Backups zu deinem Konto',
  featuredPoint3: 'Gekoppelte Guardian-Geräte und Werkzeuge',
  rootzPoint1: 'Wireless-ADB-Kopplung und Shell',
  rootzPoint2: 'Relay-Daemon auf nicht gerooteten Telefonen',
  rootzPoint3: 'Terminal-Editor und Log-Analyse (Pro)',
  guardianPoint1: 'Nutzungsstatistiken und Werbeblocker',
  guardianPoint2: 'Nachrichten- und Anrufprotokoll-Überwachung',
  guardianPoint3: '2 Geräte auf Lite, 5 auf Pro je Konto',
  rootzH2: 'Rootz',
  rootzArtAlt:
    'Colonel Soo — ein betagter grüner Android-Roboter mit weißem Bart, runder Brille und dunkler Robe, der einen Stab mit dem gelben SU-Diamanten hält',
  guardianH2: 'Guardian Angel',
  guardianArtAlt: 'Der Guardian Angel — ein grüner Android-Roboter mit dünnem goldenen Heiligenschein',
  startH2: 'Unsicher, welches Build?',
  startP: 'Starte mit dem kostenlosen Scan im Browser — keine Installation, kein Konto.',
  startCta: 'Kostenlosen Scan öffnen',
  installH2: 'Installation',
  installStep1: 'Lade das APK auf deinem Android-Gerät herunter.',
  installStep2Before: 'Öffne es und erlaube ',
  installStep2Strong: 'die Installation unbekannter Apps',
  installStep2After: ' für deinen Browser, wenn Android dich fragt.',
  installStep3Before: 'Tippe auf ',
  installStep3Strong: 'Installieren',
  installStep3After: '.',
  scanH3: 'Die Google-Sicherheitsprüfung',
  scanP:
    'Bei der Installation des APKs bietet Google Play Protect an, es zu prüfen. Diese Meldung ist bei jeder App normal, die außerhalb des Play Store installiert wird: Tippe auf „Send this time“ und Play Protect bestätigt, dass das Build sauber ist.',
  scanStep1: 'Tippe auf „Send this time“, wenn Play Protect fragt.',
  scanStep2: 'Play Protect meldet „No harmful apps found“.',
  scanStep1Alt:
    'Google-Play-Protect-Dialog: „Send app for a security check?“ mit der Schaltfläche Send this time',
  scanStep2Alt: 'Play-Protect-Ergebnis: „No harmful apps found“',
  verifyH3: 'Prüfe deinen Download',
  verifyP:
    'Das empfohlene Build und Guardian Angel sind mit unserem aktuellen Upload-Schlüssel signiert. Die Rootz-Preview trägt einen öffentlichen Debug-Schlüssel — nur Preview.',
  verifyCurrent: 'Aktueller Upload-Schlüssel (SHA-256)',
  verifyNote:
    'Vergleiche das Signaturzertifikat mit diesem Fingerabdruck — mit apksigner oder deinem Dateimanager.',
  requiresBefore:
    'Erfordert Android 7.0 (API 24) oder neuer. Vergleiche das empfohlene und das Guardian-APK mit dem Fingerabdruck oben oder sieh in die ',
  requiresLink: 'Release-Notizen',
  requiresAfter: '.',
  previewNote:
    'Dies sind Preview-Builds — die Produktfunktionen rollen nach und nach aus. Die kostenlose Stufe deckt Basis-Scans und Dokumentation ab.',
  sideloadTitle: 'Bevor du sideloadest',
  sideloadApp: 'Wird heruntergeladen',
  sideloadStep1: 'Tippe auf „Mit dem Download fortfahren“ — das APK landet in deinem Downloads-Ordner.',
  sideloadStep2:
    'Android fragt nach unbekannten Apps: erlaube Installationen für deinen Browser (einmalig).',
  sideloadStep3:
    'Öffne das APK aus der Benachrichtigung oder deiner Downloads-App und tippe auf „Installieren“.',
  sideloadNote:
    'Das empfohlene APK und Guardian Angel sind mit unserem aktuellen Upload-Schlüssel signiert; die Rootz-Preview ist debug-signiert. Android verweigert Updates über einen Signaturwechsel hinweg — deinstalliere zuerst ein älteres Build.',
  sideloadContinue: 'Mit dem Download fortfahren',
  sideloadCancel: 'Abbrechen',
  kernelH2: 'Kernels',
  kernelBlurb: 'kostenloser Download, KernelSU-Root eingebaut, von uns gepflegt.',
  kernelCta: 'Sieh dir unsere Kernels an',
}

export default download
