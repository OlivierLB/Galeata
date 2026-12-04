[English](../en/privacy.md) · [Français](../fr/privacy.md) · [Español](../es/privacy.md) · [Português (Brasil)](../pt-BR/privacy.md) · [Deutsch](privacy.md)

> Automatisch mit Argos Translate übersetzt. Die französische Fassung ist die redaktionelle Quelle. Die Anwendung startet auf Englisch; die Sprache lässt sich in den Einstellungen ändern.

<a id="politique-de-confidentialité"></a>

# Datenschutzpolitik

Diese Seite beschreibt die Behandlungen im Code des Galeata 0.1.0 am 1. Dezember 2026. Galeata ist eine lokale Linux-Anwendung, die in der repository [OlivierLB/Galeata](https://github.com/OlivierLB/Galeata)Sie fragt nicht nach einem Konto. GaleataSeine Funktionen können Programme initiieren und die unten beschriebenen Dienste kontaktieren.

<a id="données-conservées-sur-votre-machine"></a>

## Daten auf Ihrer Maschine gespeichert

Pläne, Aktivitäten, handoffsVorlieben und Kontrollergebnisse werden in SQLite, im Tauri-Anwendungsverzeichnis: normalerweise `$XDG_DATA_HOME/dev.olivierlb.galeata`, oder `~/.local/share/dev.olivierlb.galeata`Metadaten können Projektpfade und Texte enthalten, die Sie oder Ihre Agenten gemeldet haben. Sie werden nicht mit einem Konto synchronisiert Galeata.

Die alten elemente der gespräche werden auch in dieser datenbank archiviert, um den ram zu begrenzen. Dieser Cache kann Nachrichten, Bilder, Eingabe und Ausgabe von Tools, Diffs und Entscheidungen enthalten. Es ist durch Projekt und Konversation isoliert. Ausdrückliches Schließen einer Konversation entfernt ihren Cache nach den aktuellen Schriften; Caches, die durch einen Anwendungsstopp hinterlassen wurden, bleiben ohne automatischen Ablauf erhalten. Sie werden nicht durch die Werkzeuge ausgesetzt MCP und in der Diagnostik übertragen.

Ressourcen-Panel liest kurze Namen, Identifikatoren, CPU-Meter, Resident-Speicher und GPU-Meter aus Prozessen Galeata und seine Nachkommen unter Linux. Er liest ihre Befehlsargumente nicht. Die Messungen und das Diagramm bleiben mit nicht mehr als 30 Proben im Speicher und werden nicht an eine externe Abteilung gesendet. Der gewählte Rendermodus wird im Anwendungsverzeichnis gespeichert.

Der Editor liest und schreibt Dateien in Projekten, die Sie öffnen. Sitzungen Codex und Claude Code werden aus ihren lokalen Verzeichnissen gelesen, um ihre Entdeckung und Wiederherstellung zu ermöglichen; ihre Dateien und Aufbewahrung bleiben von diesen Tools verwaltet. Benutzerselektierte Sprachtool- und Serverkonfigurationen können auch lokal gelesen oder geändert werden.

Die tokens Anschlüsse GitHub und GitLab eingebettet in den Linux Secret Service Safe, unter dem Dienst `dev.olivierlb.galeata`, mit einem Eintrag im Zusammenhang mit dem Projekt. Sie sind nicht registriert in SQLiteDie Trennfunktion löscht diesen Eintrag. Git verwendet Ihre vorhandenen Git-Authentifizierungsmechanismen separat.

Die [Dienstreisen](missions.md) Bewahren Sie auch eine private Kopie, Anweisungen, Abstracts und Metadaten zur Wiedererfassung auf. Integrations- und Auflösungsprotokolle können die erforderlichen Versionen für die Wiederherstellung speichern. Nach der vollständigen integration wird die kopie bereinigt und eine quittung bleibt erhalten; das schließen einer konversation löscht ihre kopie nicht automatisch. Der sensible Dateifilter der Kopie erkennt nicht alle Geheimnisse.

<a id="services-que-vous-utilisez-depuis-galeata"></a>

## Dienste, die Sie seit Galeata

| Funktion | Daten, die wahrscheinlich die Maschine verlassen | Empfänger |
| --- | --- | --- |
| Codex oder Claude Code | Nachrichten, Dateireferenzen, Kontext und Operationen, die von der CLI je nach Konfiguration und Zulassungen | Anbieter und Tools, die in diesem CLI |
| Anschluss GitHub oder GitLab | TokenAPI, Identifikation von repository und Konsultationsersuchen | HTTPS-Ursprung für diese Verbindung konfiguriert |
| Abrufen, pull oder push Gips | Referenzen und Objekte Git für den Betrieb notwendig | Fernbedienungen in Ihrem repository |
| Terminal, Steuerungen, Sprachserver und andere Programme gestartet | Daten, auf die diese Programme zugreifen, abhängig von ihrem Betrieb | Von diesen Programmen genutzte Dienste |
| Pflanzberichte, wenn ein Relais in die Zusammenstellung integriert ist | Gefilterter technischer Bericht, wie unten beschrieben | Pflanzrelais und GitHub |

Die Richtlinien des Anbieters gelten für seine Dienste. Das Containment von MCP intern ist keine Sandbox für Programme, CLI oder andere Server MCP Sie starten.

<a id="mcp-interne"></a>

## MCP Internes

Die Brücke `galeata-mcp` verwendet stdin/stdout und dann einen lokalen Unix-Socket. Es stellt keinen öffentlichen HTTP-Dienst zur Verfügung. Tools können Anweisungen, Suchergebnisse und Projektdiffs lesen oder Aussagen aus dem Plan und den Agenten aufzeichnen. Ihre Antworten werden für den Kunden zugänglich MCP und seinen Lieferanten gemäß der Konfiguration dieses Kunden. Der Server konsultiert nicht den Stamm tokens durch diese Werkzeuge. Das Bearbeiten von Kontextfreigabe, standardmäßig deaktiviert und in Präferenzen projektfähig, kann auch nicht aufgezeichnete Auswahl und Puffer an den Client übertragen. MCPDiese Snapshots werden gespeichert, verfallen nach 30 Sekunden und werden bei Deaktivierung gelöscht. Separate Berechtigung ermöglicht semantische Abfragen: Konfigurierte Sprachserver können gestartet werden und Inhalte auf Festplatten oder vollständig freigegebenen Puffern empfangen. Ihre eigenen Behandlungen und der Netzwerkzugang bleiben gültig.

Das Anwendungsverzeichnis ist im Modus `0700` und die Modesteckdose `0600`Diese Berechtigungen schützen den Zugriff zwischen Linux-Benutzern; sie blockieren keinen anderen Prozess, der unter Ihrem eigenen Konto ausgeführt wird. Siehe [Vertrag MCP](mcp.md).

<a id="diagnostics-locaux-et-rapports-de-plantage"></a>

## Lokale Diagnosen und Unfallberichte

Lokale technische Zeitschriften enthalten autorisierte Transaktionsnamen, Daten, Dauern, Ergebnisse und generische Fehlercodes. Rohargumente, Dateiinhalte und Fehlermeldungen werden nicht in diese Protokolle kopiert. Jede Zeitung ist auf etwa 512 Kio begrenzt und die Start-up-Reinigung hält bis zu acht vorherige Zeitungen.

Die Crash-Snapshots enthalten eine zufällige Kennung in Bezug auf die Version und die commit Compilation, Linux und seine Architektur, die digitale Version des Kernels, die Art der Anzeige, Daten, Sitzungsdauer, verwendeter Speicher und höchstens 32 technische Ereignisse. Abhängig von der Aufschlüsselung können sie eine Panikkategorie, Quellenpfade im Zusammenhang mit der repository Galeata, Linien und Symbole Galeataa fatal signal oder native Bibliothek Identifikatoren. Recovery kann einen begrenzten Teil des Prozesssystemprotokolls lesen; nur die ausgewählten technischen Identifikatoren sind im Bericht enthalten.

Gespräche, Inhalte von Projekten, tokens, Befehlsargumente, Benutzernamen, Maschinennamen, absolute Pfade und rohe Panikmeldungen sind von diesen Berichten ausgeschlossen. Die vom Relais empfangenen Daten werden erneut validiert und gefiltert. Die Details des Diagramms und seine Grenzen sind in der [Relaisführung](crash-relay.md).

**Das Senden erfolgt automatisch, wenn eine HTTPS-Relay-Adresse in die Binärdatei in der Compilation integriert wurde.** Ausstehende Berichte werden beim nächsten Start überprüft; WebKit-Abstürze können sofort übertragen werden. Die aktuelle Version bietet keine Präferenz, um diese Lieferung zu deaktivieren. Eine Compilation ohne `GALEATA_CRASH_ENDPOINT` Führt Berichte lokal. Die als solche identifizierten erbetenen Urteile bleiben lokal.

Das Cloudflare-Relay erhält notwendigerweise die IP-Adresse der Verbindung, um Abfragen zu verarbeiten und zu begrenzen. Der Relay-Anwendungscode fügt ihn nicht zu den Berichten hinzu und speichert ihn nicht in seinem Speicher; Dies beschreibt nicht die spezifische Verarbeitung der Cloudflare-Infrastruktur. Der technische Bericht wird verwendet, um eine **issue öffentlich** am repository GitHub des Projekts. Die token GitHub dafür verwendet wird, bleibt auf der Relaisseite, niemals in der verteilten Anwendung.

<a id="conservation-et-suppression"></a>

## Aufbewahrung und Löschung

Pläne, Präferenzen und Veranstaltungen SQLite keine automatische Ablaufzeit haben. Kooperative Dateireservierungen fügen Pfad- und Sitzungsbezeichner in SQLite, mit einem Ablauf von 30 bis 3600 Sekunden; die abgelaufenen Linien werden bei den nächsten Mutationen gereinigt. Aktive Buchungen sind für andere Agenten desselben Projekts sichtbar, um Kollisionen zu vermeiden. Schließen Galeata und speichern Sie, was Sie behalten möchten, bevor Sie das Anwendungsverzeichnis löschen. Diese Entfernung entfernt keine Dateien aus Ihren Projekten oder Sitzungen aus CLIund auch die Einträge der system keyring Trennen Sie Dienste, bevor Sie lokale Daten löschen.

Die Wiederherstellung begrenzt die ausstehenden Gänge auf 16 Gänge von bis zu 32 Kio und hält bis zu acht angehaltene Gänge bereit. Ein erfolgreicher Bericht wird aus der lokalen Zeile entfernt. Das Cloudflare-Relay speichert keine vollständigen Berichte in seinem Durable Object; es behält die Signaturen und Anzahl der Ausgaben ohne automatischen Ablauf bis zu einem Limit von 10.000 Signaturen, Deduplizierungskennungen und Metern. Diagramm-2-Berichtskennungen werden für 30 Tage dedupliziert. Die Details und das Verhalten des alten Node-Relays unterscheiden sich: siehe [Relaisführung](crash-relay.md).

Die issues GitHub nicht automatisch gelöscht werden. Um die Rücknahme eines veröffentlichten Berichts zu beantragen, wenden Sie sich an den Maintainer des [repository Galeata](https://github.com/OlivierLB/Galeata), mit Angabe der Nummer der Ausgabe oder der Identifizierung des Berichts und ohne Hinzufügung sensibler Daten. Die Rücknahme eines issue garantiert keine Kopien, die bereits von Dritten erstellt wurden. Sitzungsdateien und externe Servicedaten sollten mit diesen Tools oder Anbietern verwaltet werden.

<a id="contact-et-modifications"></a>

## Kontakt und Änderungen

Für eine Frage zu diesen Behandlungen verwenden Sie die Kontaktmittel [repository Projekt](https://github.com/OlivierLB/Galeata)Für eine Schwachstelle oder ein geheimes Leck verwenden Sie die [privater Sicherheitsalarm](https://github.com/OlivierLB/Galeata/security/advisories/new)ohne Veröffentlichung in issue öffentlich.

Diese Seite ist mit dem Code versioniert. Eine Änderung der Datenströme muss mit einer Aktualisierung dieser Beschreibung einhergehen.
