// src/i18n/de/why.ts — deutsches Wörterbuch: /why (Galerie der Lösungen) und die Seiten /why/<slug>. Vertrag und Glossar siehe en/why.ts.
import type en from '../en/why'

const why: typeof en = {
  metaTitle: 'Warum dein Android rooten? Die echten Vorteile, ehrlich erklärt',
  metaDescription:
    'Die Vorteile, dein Android-Smartphone oder -Tablet zu rooten: Bloatware endgültig entfernen, Werbung systemweit blockieren, kontrollieren, welche Apps ins Internet dürfen, vollständige Backups machen, ein Custom-ROM installieren und dein Gerät jahrelang länger auf einem aktuellen Android halten.',
  h1Before: 'Warum dein Android rooten? ',
  h1Highlight: 'Die Vorteile!',
  h1After: '',
  lede:
    'Dein Telefon kommt mit Grenzen, denen du nie zugestimmt hast: Apps, die du nicht deinstallieren kannst, Werbung überall, Backups, die das Wichtige auslassen, und Updates, die enden, während die Hardware noch völlig in Ordnung ist. Root-Zugriff hebt diese Grenzen auf — hier steht genau, was du gewinnst.',
  ctaScan: 'Scanne dein Gerät — GRATIS!',
  ctaWhy: 'Warum rooten? — Lerne die Vorteile kennen!',
  heroAlt:
    'Illustration des modernen grünen Android-Roboters, der auf einem leuchtenden Smartphone steht und einen goldenen Schlüssel hochhält, während Schlösser aufspringen und App-Kacheln aufsteigen — mit Root-Zugriff das volle Potenzial deines Telefons entfesseln',
  galleryH2: 'Galerie der Lösungen',
  galleryP:
    'Fünfzehn Dinge, die Root-Zugriff freischaltet — tippe auf eine Karte, um zu sehen, was sie tut und wie wir sie liefern.',
  solutions: [
    {
      slug: 'ai-harness',
      title: 'AI Harness',
      problem: 'Du willst echte KI-Leistung auf deinem Telefon — ohne dass deine Fragen das Gerät verlassen.',
      solution: 'Der Rootz-Harness betreibt Offene-Modell-KI vollständig auf deinem Telefon — enthalten in Rootz LITE oder PRO.',
      blurb:
        'Rootz präsentiert sich als Android AI Harness — offene Modelle, KI auf dem Gerät. Nichts, was du sagst oder fragst, verlässt dein Gerät.',
      body:
        'Der Rootz-Harness betreibt echte KI-Leistung vollständig auf deinem Telefon. Er ist in Rootz LITE oder PRO enthalten — für den Harness gibt es keinen kostenlosen Tarif. Der kostenlose Tarif ist die Rootz-Toolbox.',
      points: [
        'Offene-Modell-KI auf deinem Telefon',
        'Nichts verlässt dein Gerät',
        'Enthalten in Rootz LITE oder PRO',
      ],
    },
    {
      slug: 'de-googled-os',
      title: 'Entgoogeltes OS',
      problem: 'Stock Android kommt mit eingebauten Google-Diensten.',
      solution: 'Ersetze das ganze System durch einen entgoogelten Community-Build wie GrapheneOS.',
      blurb:
        'Ersetze das ganze Betriebssystem durch einen entgoogelten Community-Build wie GrapheneOS.',
      body:
        'Ein entgoogeltes ROM ersetzt das System des Herstellers durch einen Community-Build ohne Google-Dienste. Lies unseren GrapheneOS-Guide und durchsuche den ROM-Katalog, um einen Build für dein Gerät zu finden.',
      points: [
        'Community-System ohne Google-Dienste',
        'GrapheneOS- und LineageOS-Builds',
        'ROM-Katalog für dein Gerät durchsuchen',
      ],
    },
    {
      slug: 'parental-controls',
      title: 'Elternkontrolle',
      problem: 'Auf das Telefon eines Kindes aufzupassen sollte nicht heißen, alles zu sehen.',
      solution: 'Guardian Angel ist datenschutzorientierte elterliche Geräteverwaltung — clientseitig verschlüsselt, mit LITE- und PRO-Tarifen.',
      blurb:
        'Guardian Angel ist elterliche Geräteverwaltung für deine Familie — Nutzungsstatistiken, Werbeblocken und Nachrichten-/Anruflisten-Überwachung, clientseitig verschlüsselt.',
      body:
        'Installiere und konfiguriere Guardian Angel auf dem Gerät deines Kindes; es meldet an dein privates Konto. LITE ($5.00 / 30 Tage, 2 Geräte) und PRO ($30.00 / 365 Tage, 5 Geräte) ergänzen Nachrichten-, App-, Anruflisten- und Medien-Sichtbarkeit.',
      points: [
        'Clientseitig verschlüsselt',
        'LITE deckt 2 Geräte ab, PRO 5',
        'KI-Aktivitätszusammenfassungen in Entwicklung',
      ],
    },
    {
      slug: 'custom-roms',
      title: 'Custom-ROMs',
      problem: 'Hersteller stellen Updates ein, während die Hardware noch völlig in Ordnung ist.',
      solution: 'Ein Custom-ROM wie LineageOS ersetzt das System — sauberer, oder ein neueres Android auf einem aufgegebenen Telefon.',
      blurb:
        'Ersetze das ganze Betriebssystem durch einen Community-Build wie LineageOS — ein saubereres System oder ein komplett entgoogeltes. Durchsuche unseren ROM-Katalog.',
      body:
        'Ein Custom-ROM ersetzt das System deines Herstellers — ein saubererer Build oder ein neueres Android auf einem Telefon, das der Hersteller aufgegeben hat. Unser ROMs-Bereich listet geprüfte, gerätespezifische Builds mit ihren offiziellen Quellen.',
      points: [
        'LineageOS und Community-Builds',
        'Neueres Android auf aufgegebenen Telefonen',
        'Geprüfte gerätespezifische Builds mit offiziellen Quellen',
      ],
    },
    {
      slug: 'remove-bloatware',
      title: 'Bloatware entfernen',
      problem: 'Stock Android lässt dich vorinstallierte Apps nur „deaktivieren" — sie bleiben auf dem Gerät und belegen Speicher.',
      solution: 'Root-Zugriff deinstalliert sie richtig und holt dir den Speicher zurück.',
      blurb:
        'Stock Android lässt dich vorinstallierte Apps nur „deaktivieren" — sie bleiben auf dem Gerät und belegen Speicher. Mit Root deinstallierst du sie richtig und holst dir den Speicher zurück.',
      body:
        'Vorinstallierte Apps, um die du nie gebeten hast, belegen Speicher und Hintergrundressourcen. Root-Zugriff lässt dich sie komplett deinstallieren, statt sie zu verstecken — unser App-Manager listet jede App mit ihrer echten Größe, damit du siehst, was sich zu entfernen lohnt.',
      points: [
        'Vorinstallierte Apps deinstallieren statt deaktivieren',
        'Speicher und Hintergrundressourcen zurückgewinnen',
        'Echte App-Größen im App-Manager sehen',
      ],
    },
    {
      slug: 'maintained-kernels',
      title: 'Gepflegte Kernel',
      problem: 'End-of-Life-Telefone verlieren Sicherheitsfixes zweimal: erst der Hersteller, dann die Kernel-Linie.',
      solution: 'Wir bauen und liefern gepflegte Kernel — KernelSU-Root eingebaut, gebrandete Boot-Animation, kostenlose Downloads und echte Hashes.',
      blurb:
        'End-of-Life-Telefone verlieren Sicherheitsfixes zweimal: Erst gibt der Hersteller auf, dann stirbt auch die Upstream-Kernel-Linie. Rooten öffnet den Weg zu einem gepflegten Custom-Kernel.',
      body:
        'Der letzte Kernel des Pixel 5 erschien im November 2023, und der finale Patch von Linux 4.19 kam im Dezember 2024. Wir bauen und liefern gepflegte Kernel selbst — mit eingebautem KernelSU-Root, gebrandeter Boot-Animation, kostenlosen Downloads und echten Hashes.',
      points: [
        'Gepflegte Kernel für verwaiste Telefone',
        'KernelSU-Root eingebaut',
        'Kostenlose Downloads mit echten Hashes',
      ],
    },
    {
      slug: 'block-ads-everywhere',
      title: 'Werbung überall blockieren',
      problem: 'Werbung und Tracker stecken in jeder App und jedem Browser — und Stock Android hat keinen systemweiten Schalter.',
      solution: 'Root blockiert Werbung und Tracker auf hosts-Datei-Ebene — eine Liste deckt jede App und jeden Browser ab.',
      blurb:
        'Root ermöglicht Werbe- und Tracker-Blocken auf hosts-Datei-Ebene: Eine Blockliste deckt jede App und jeden Browser auf dem Gerät ab, nicht nur einen Browser-Tab.',
      body:
        'Eine Blockliste in der hosts-Datei wirkt geräteweit — jede App, jeder Browser. Stock Android gibt dir keinen systemweiten Schalter; Root schon. Ohne Root deckt ein DNS-basierter Werbeblocker in unserem kostenlosen Guardian Angel-Tarif Werbung in Apps und Browsern ab.',
      points: [
        'Systemweites Blocken auf hosts-Datei-Ebene',
        'Deckt jede App und jeden Browser ab',
        'Teilweise Alternative ohne Root: Guardian Angel DNS-Werbeblocker',
      ],
    },
    {
      slug: 'app-firewall',
      title: 'App-Firewall',
      problem: 'Firewall-Kontrolle pro App geht über die Stock-Einstellungen hinaus.',
      solution: 'Eine Root-Firewall bestimmt, welche Apps ins Internet dürfen, App für App — alle Netze, nur WLAN oder nur Mobilfunk.',
      blurb:
        'Eine Root-Firewall gibt dir die Kontrolle darüber, welche Apps ins Internet dürfen, App für App — Rechteverwaltung weit über die Stock-Einstellungen hinaus.',
      body:
        'Bestimme genau, welche Apps ins Internet dürfen. Der Rootz-Firewall-Manager blockiert eine App nach Netzwerk — alle Netze, nur WLAN oder nur Mobilfunk — und ist Teil der kostenlosen Rootz-Toolbox.',
      points: [
        'Internet-Kontrolle pro App',
        'Regeln pro Netzwerk: Alle, WLAN, Mobilfunk',
        'Firewall-Manager in der kostenlosen Rootz-Toolbox',
      ],
    },
    {
      slug: 'disk-cleanup',
      title: 'Festplattenbereinigung',
      problem: 'Caches wachsen und fressen Speicher — und Aufräumen darf deine Daten nie berühren.',
      solution: 'Die Festplattenbereinigung schafft Platz aus Caches, strikt auf der Cache-Seite — deine App-Daten werden nie berührt.',
      blurb:
        'Räume Caches auf und gib Speicher frei — strikt auf der Cache-Seite der Cache/Daten-Grenze, niemals deine Daten.',
      body:
        'Die Festplattenbereinigung schafft Platz durch Cache-Löschen und bleibt strikt auf der Cache-Seite der Cache/Daten-Grenze. Deine App-Daten werden nie berührt — pm clear niemals.',
      points: [
        'Schafft Platz aus Caches',
        'Löscht niemals App-Daten',
        'Eingebaut in die Haupt-App',
      ],
    },
    {
      slug: 'complete-backups',
      title: 'Vollständige Backups',
      problem: 'Stock-Backups lassen App-Daten aus.',
      solution: 'Root-Backups enthalten App-Daten — vor dem Upload mit AES-256-GCM verschlüsselt, Schlüssel im Android Keystore.',
      blurb:
        'Stock-Backups lassen App-Daten aus. Root-Backups enthalten sie — deine Einstellungen, Spielstände und Logins kommen genau so zurück, wie sie waren.',
      body:
        'Root-Backups enthalten App-Daten, nicht nur die teilweise Cloud-Variante. Unsere App lädt Backups hoch, verschlüsselt mit AES-256-GCM, mit Schlüsseln im Android Keystore.',
      points: [
        'App-Daten in Backups enthalten',
        'Vor dem Upload mit AES-256-GCM verschlüsselt',
        'Schlüssel bleiben im Android Keystore',
      ],
    },
    {
      slug: 'deep-customization',
      title: 'Tiefe Anpassung',
      problem: 'Systemweite Themes, Custom-Kernels und Automatisierung — Dinge, die Stock Android verweigert.',
      solution: 'Root öffnet tiefe Anpassung — mit Magisk, KernelSU oder APatch, die den Root-Zugriff selbst verwalten.',
      blurb:
        'Systemweite Themes, Custom-Kernels und Automatisierung, die Stock Android verweigert — Funktionen, die dein Hersteller nie geliefert hat, mit Tools wie Magisk.',
      body:
        'Systemweite Themes, Custom-Kernels und Automatisierung, die Stock Android verweigert. Root-Manager wie Magisk, KernelSU und APatch verwalten den Root-Zugriff selbst, und unsere Kernel fügen Funktionen hinzu, die dein Hersteller nie geliefert hat.',
      points: [
        'Systemweite Themes',
        'Custom-Kernels und Automatisierung',
        'Root verwaltet von Magisk, KernelSU oder APatch',
      ],
    },
    {
      slug: 'tracker-scanner',
      title: 'Tracker-Scanner',
      problem: 'Du siehst nicht, welche Tracker eine App trägt, bevor du entscheidest, sie zu behalten.',
      solution: 'Der Tracker-Scanner gleicht eingebettete Signaturen mit dem Exodus-Spiegel ab — Exodus-Parität.',
      blurb:
        'Sieh, wer über dich berichtet — der Tracker-Scanner zeigt, welche Tracker Apps einbetten, mit Exodus-Parität.',
      body:
        'Der Tracker-Scanner gleicht die in Apps eingebetteten Tracker-Signaturen mit dem Exodus-Spiegel ab, mit Attribution an Exodus unter AGPL. Die Ergebnisse zeigen dir, welche Tracker eine App trägt, bevor du entscheidest, sie zu behalten.',
      points: [
        'Apps auf eingebettete Tracker scannen',
        'Abgleich mit Exodus-Parität',
        'Attribution an Exodus (AGPL)',
      ],
    },
    {
      slug: 'privacy-lockdown',
      title: 'Privacy-Lockdown',
      problem: 'Datenschutz-Kontrollen sind verstreut und schwer zu erreichen.',
      solution: 'Privacy-Lockdown bringt die Datenschutz-Kontrollen in die Haupt-App — auf Root- und Nicht-Root-Ebenen, und über das genehmigungsgeschützte Relay erreichbar.',
      blurb:
        'Übernimm die Kontrolle über die Datenschutzeinstellungen deines Telefons mit Privacy-Lockdown — eingebaut in die Haupt-App.',
      body:
        'Privacy-Lockdown bringt die Datenschutz-Kontrollen des Geräts in die Haupt-App, verfügbar sowohl auf Root- als auch auf Nicht-Root-Ebenen. Der Rootzd-Daemon stellt privacy status und set über das genehmigungsgeschützte Relay bereit.',
      points: [
        'Datenschutz-Kontrollen in der Haupt-App',
        'Verfügbar auf Root- und Nicht-Root-Ebenen',
        'Über das Relay erreichbar, genehmigungspflichtig',
      ],
    },
    {
      slug: 'secure-device-sync',
      title: 'Sichere Geräte-Synchronisierung',
      problem: 'Jeder Remote-Client ist eine Tür in dein Telefon.',
      solution: 'Sichere Geräte-Synchronisierung schließt (fail-closed) jede Brücke ohne Freigabe auf dem Gerät — der Speicher bekannter Clients ist gerätelokal, der Kill-Switch widerruft sofort.',
      blurb:
        'Verbinde Browser- und Geräte-Clients mit deinem Telefon — jeder neue Client braucht deine Freigabe auf dem Gerät.',
      body:
        'Der Knoten schließt (fail-closed) jede Brücke ohne Freigabe auf dem Gerät. Der Speicher bekannter Clients ist gerätelokal, und Forget-all plus Kill-Switch widerrufen den Zugriff sofort. Die Registrierung ist Rootz-tarifgebunden.',
      points: [
        'Freigabe auf dem Gerät für jeden neuen Client',
        'Gerätelokaler Speicher bekannter Clients',
        'Kill-Switch widerruft sofort',
      ],
    },
    {
      slug: 'root-management',
      title: 'Root-Verwaltung',
      problem: 'Root-Zugriff ist das Fundament — und braucht einen Manager, dem du vertraust.',
      solution: 'Magisk, KernelSU und APatch verwalten den Root-Zugriff selbst; unsere gepflegten Kernel enthalten KernelSU-Root eingebaut.',
      blurb:
        'Magisk, KernelSU und APatch verwalten den Root-Zugriff selbst — das Fundament, auf dem alle anderen Lösungen aufbauen.',
      body:
        'Root-Manager wie Magisk, KernelSU und APatch verwalten den Superuser-Zugriff auf deinem Gerät. Unsere gepflegten Kernel enthalten KernelSU-Root eingebaut, und der Rooting-Guide begleitet dich durch Entsperren und Rooten.',
      points: [
        'Magisk, KernelSU oder APatch verwalten Root selbst',
        'KernelSU-Root in unseren gepflegten Kerneln eingebaut',
        'Das Fundament aller anderen Lösungen',
      ],
    },
  ],
  problemLabel: 'Das Problem des Nutzers',
  solutionLabel: 'Unsere RMA-Lösung',
  backToGallery: 'Alle Lösungen',
  aliveH2: 'Halte ein gutes Telefon jahrelang länger am Leben',
  aliveP1:
    'Hersteller stellen Updates ein, während die Hardware noch völlig nutzbar ist. Ein Custom-ROM wie ',
  aliveLinkLineage: 'LineageOS',
  aliveP2:
    ' hält ein Gerät auf einer aktuellen Android-Version, nachdem sein Hersteller aufgehört hat — Rooten geht also nicht nur um mehr Funktionen, sondern darum, ein funktionierendes Telefon nicht wegzuwerfen. Unser ',
  aliveLinkRoms: 'ROMs-Bereich',
  aliveP3: ' listet geprüfte, gerätespezifische Builds mit ihren offiziellen Quellen.',
  rootedH2: 'Was du tun kannst, sobald du gerootet bist',
  rootedP1Before: 'Rooten ist das Fundament; die Tools sind die Auszahlung. ',
  rootedLinkMagisk: 'Magisk',
  rootedP1Mid: ' und ',
  rootedLinkKernelSU: 'KernelSU',
  rootedP1Mid2: ' verwalten den Root-Zugriff selbst, und unsere eigene ',
  rootedLinkRootz: 'Rootz',
  rootedP1After:
    '-App setzt diese Macht ein — Profiling, Automatisierung, Logs, Firewall, Dateien und ein echtes Terminal auf deinem eigenen Gerät. Für die Familie ergänzt ',
  rootedLinkGa: 'Guardian Angel',
  rootedP1End:
    ' elterliche Geräteverwaltung, bei der alles auf dem Gerät verschlüsselt wird, bevor es es verlässt.',
  tradeoffsH2: 'Die ehrlichen Kompromisse',
  tradeoffsPBefore:
    'So große Vorteile haben echte Folgen, und wir sagen sie dir lieber selbst: Das Entsperren des Bootloaders setzt das Gerät auf Werkseinstellungen zurück, Rooten kann deine Garantie verwirken, und Banking- und Zahlungs-Apps können den Betrieb verweigern. Lies die vollständige ',
  tradeoffsLinkTerms: 'Risiko-Erklärung zu Rooting & Entsperren',
  tradeoffsP1: ' und unseren ',
  tradeoffsLinkHowTo: 'Rooting-Guide',
  tradeoffsP2: ' bevor du beginnst — dann lass den kostenlosen ',
  tradeoffsLinkScan: 'Scanner',
  tradeoffsPEnd: ' bestätigen, was dein genaues Gerät unterstützt.',
  faqH2: 'Häufige Fragen',
  faq: [
    {
      q: 'Was ist der Hauptvorteil des Rootens von Android?',
      a: 'Volle Kontrolle über dein eigenes Gerät. Root-Zugriff entfernt die Grenzen, die der Hersteller mitgeliefert hat: Du kannst Bloatware deinstallieren statt deaktivieren, Werbung und Tracker systemweit blockieren, vollständige Backups inklusive App-Daten machen, ein Custom-ROM installieren und das System weit über die Stock-Einstellungen hinaus anpassen.',
    },
    {
      q: 'Macht Rooten ein Telefon schneller?',
      a: 'Root-Zugriff allein ändert die Geschwindigkeit nicht — er schaltet die Tools frei, die das können. Vorinstallierte Apps zu entfernen befreit Speicher und Hintergrundressourcen, und Custom-Kernels können Leistung und Akkuverhalten abstimmen. Die Ergebnisse hängen vom Gerät ab, deshalb baut unser Scanner zuerst einen Plan für dein genaues Modell.',
    },
    {
      q: 'Lohnt sich Rooten 2026 noch?',
      a: 'Ja, wenn du willst, was Stock Android dir noch immer verweigert: vollständige Backups von Apps und ihren Daten, systemweites Werbe- und Tracker-Blocken, Firewall-Kontrolle pro App und eine neuere Android-Version auf Telefonen, die der Hersteller aufgegeben hat. Der Kompromiss: Banking- und Zahlungs-Apps prüfen Root über Play Integrity — die meisten lassen sich umgehen, aber es bleibt ein ständiges Katz-und-Maus-Spiel.',
    },
    {
      q: 'Kann ich einige dieser Vorteile ohne Root bekommen?',
      a: 'Einige, teilweise. Ein DNS-basierter Werbeblocker — wie der in unserem kostenlosen Guardian Angel-Tarif — funktioniert ohne Root und deckt Werbung in Apps und Browsern ab. Vollständige App-Daten-Backups, Bloatware-Deinstallation, Firewall-Regeln pro App und Custom-ROMs erfordern tatsächlich das Entsperren und Rooten des Geräts.',
    },
  ],
  bottomCta: 'Scanne dein Gerät — kostenlos',
}

export default why
