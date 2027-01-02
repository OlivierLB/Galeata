[English](../en/privacy.md) · [Français](../fr/privacy.md) · [Español](../es/privacy.md) · [Português (Brasil)](../pt-BR/privacy.md) · [Deutsch](privacy.md)

> Automatisch mit Argos Translate übersetzt. Die französische Fassung ist die redaktionelle Quelle. Die Anwendung startet auf Englisch; die Sprache lässt sich in den Einstellungen ändern.

<a id="politique-de-confidentialité"></a>

# Datenschutzerklärung

Diese Seite beschreibt die Datenverarbeitung im Code von Galeata 0.1.0 mit Stand vom 1. Dezember 2026. Galeata ist eine lokale Linux-Anwendung, die im Repository gepflegt wird [OlivierLB/Galeata](https://github.com/OlivierLB/Galeata). Ein Galeata-Konto ist nicht erforderlich. Die Funktionen können Programme starten und die unten beschriebenen Dienste kontaktieren.

<a id="données-conservées-sur-votre-machine"></a>

## Daten, die auf Ihrer Maschine gespeichert sind

Pläne, Aktivitätsereignisse, Übergaben, Einstellungen und Prüfergebnisse werden gespeichert in SQLite, im Tauri-Anwendungsverzeichnis: normalerweise `$XDG_DATA_HOME/dev.olivierlb.galeata`, oder `~/.local/share/dev.olivierlb.galeata`. Metadaten können Projektpfade und von Ihnen oder Ihren Agenten gemeldete Texte enthalten. Es erfolgt keine Synchronisierung mit einem Konto bei Galeata.

Ältere Konversationsinhalte werden ebenfalls in dieser Datenbank archiviert, um den RAM-Verbrauch zu begrenzen. Dieser Cache kann Nachrichten, Bilder, Werkzeugein- und -ausgaben, Diffs und Entscheidungen enthalten. Er ist nach Projekt und Konversation isoliert. Beim ausdrücklichen Schließen einer Konversation wird ihr Cache gelöscht, sobald ausstehende Schreibvorgänge abgeschlossen sind. Beim Beenden der Anwendung verbleibende Caches bleiben ohne automatisches Ablaufdatum gespeichert. Sie sind weder über interne MCP -Werkzeuge zugänglich noch in Diagnosedaten enthalten.

Der Bereich Ressourcen liest Kurzbezeichnungen, IDs, CPU-Zähler, residenten Speicher und verfügbare GPU-Zähler von Galeata -Prozessen und deren Nachkommen unter Linux. Er liest keine Befehlsargumente. Messwerte und Diagramme bleiben mit höchstens 30 Stichproben im Arbeitsspeicher und werden an keinen externen Dienst gesendet. Der ausgewählte Darstellungsmodus wird im Datenverzeichnis der Anwendung gespeichert.

Der Editor liest und schreibt Dateien in den von Ihnen geöffneten Projekten. Codex und Claude Code -Sitzungen werden aus ihren lokalen Verzeichnissen gelesen, damit sie erkannt und wiederaufgenommen werden können; diese Werkzeuge verwalten ihre eigenen Dateien und deren Aufbewahrung weiterhin selbst. Vom Benutzer ausgewählte Werkzeug- und Sprachserverkonfigurationen können ebenfalls lokal gelesen oder geändert werden.

Die Tokens für integrierte Verbindungen zu GitHub und GitLab werden im Linux Secret Service-Schlüsselbund unter dem Dienst `dev.olivierlb.galeata`, mit einem dem Projekt zugeordneten Eintrag. Keine Speicherung in SQLite. Beim Trennen der Verbindung wird der Eintrag gelöscht. Git nutzt separat Ihre bestehenden Git-Authentifizierungsmechanismen.

Die [Missionen](missions.md) bewahren außerdem eine private Kopie, Anweisungen, Zusammenfassungen und Metadaten zur Wiederaufnahme auf. Integrations- und Konfliktlösungsprotokolle können die zur Wiederherstellung benötigten Versionen aufbewahren. Nach vollständiger Integration wird die Kopie bereinigt und ein Beleg aufbewahrt. Beim Schließen einer Konversation wird ihre Kopie nicht automatisch gelöscht. Der Filter für sensible Dateien kann nicht jedes Geheimnis erkennen.

<a id="services-que-vous-utilisez-depuis-galeata"></a>

## Verwendete Dienste über Galeata

| Funktion | Daten, die Ihren Rechner verlassen können | Empfänger |
| --- | --- | --- |
| Codex oder Claude Code | Übermittelte Nachrichten, Dateiverweise, Kontext und Operationen der CLI gemäß ihrer Konfiguration und Berechtigungen | Anbieter und konfigurierte Werkzeuge dieser CLI |
| Anschluss GitHub oder GitLab | Token für die API, ID des Repository und Leseanfragen | HTTPS-Ursprung für diese Verbindung konfiguriert |
| Abrufen, pull oder push Git | Für den Vorgang erforderliche Git-Referenzen und -Objekte | Konfigurierte Remotes in Ihrem Repository |
| Terminal, Prüfungen, Sprachserver und andere gestartete Programme | Von diesen Programmen verarbeitete Daten, abhängig von ihrer Funktionsweise | Von diesen Programmen genutzte Dienste |
| Absturzberichte, falls ein Relay eingebaut ist | Gefilterter technischer Bericht, wie unten beschrieben | Absturz-Relay und GitHub |

Für die jeweiligen Dienste gelten die Richtlinien ihrer Anbieter. Beschränkungen des internen MCP -Servers isolieren Programme nicht in einer Sandbox, CLI oder andere Server MCP die Sie starten.

<a id="mcp-interne"></a>

## MCP Internes

Die Schnittstelle `galeata-mcp` verwendet stdin/stdout und anschließend einen lokalen Unix-Socket. Sie stellt keinen öffentlichen HTTP-Dienst bereit. Werkzeuge können Projektanweisungen, Suchergebnisse und Diffs lesen oder Plan- und Agentenmeldungen aufzeichnen. Antworten werden dem MCP -Client und seinem Anbieter gemäß der Client-Konfiguration zugänglich. Der Server greift über diese Werkzeuge nicht auf den Tokens -Schlüsselspeicher über diese Werkzeuge zu. Die Freigabe des Editorkontexts ist standardmäßig deaktiviert und pro Projekt in den Einstellungen aktivierbar. Sie kann auch Auswahl und ungespeicherte Puffer an den MCP -Client senden. Schnappschüsse werden im Speicher gehalten, laufen nach 30 Sekunden ab und werden bei Deaktivierung gelöscht. Eine separate Berechtigung erlaubt semantische Abfragen: konfigurierte Sprachserver können gestartet werden und gespeicherte Inhalte oder vollständig freigegebene Puffer erhalten. Ihre eigene Datenverarbeitung und ihr Netzwerkzugriff bleiben davon unberührt.

Das Anwendungsverzeichnis hat den Modus `0700` und der Socket mit Modus `0600`. Diese Berechtigungen schützen den Zugriff zwischen Linux-Benutzern; sie blockieren keinen anderen Prozess, der unter Ihrem eigenen Konto läuft. Siehe den [Schnittstellenvertrag MCP](mcp.md).

<a id="diagnostics-locaux-et-rapports-de-plantage"></a>

## Lokale Diagnosen und Absturzberichte

Lokale technische Protokolle enthalten erlaubte Vorgangsnamen, Zeitstempel, Dauer, Ergebnisse und allgemeine Fehlercodes. Argumente, Dateiinhalte und unverarbeitete Fehlermeldungen werden nicht in diese Protokolle übernommen. Jedes Protokoll ist auf etwa 512 KiB begrenzt; beim Start werden höchstens acht frühere Protokolle aufbewahrt.

Absturz-Snapshots enthalten eine zufällige ID pro Bericht, die Version und den commit , der für den Build verwendet wurde, Linux mit Architektur, numerische Kernel-Version, Anzeigetyp, Zeitstempel, Sitzungsdauer, Speicherverbrauch und bis zu 32 technische Ereignisse. Je nach Fehler können sie die Panikkategorie und Quellpfade relativ zum Repository Galeata, Zeilen und Symbole aus Galeata, ein tödliches Signal oder Kennungen nativer Bibliotheken umfassen. Bei der Wiederherstellung kann ein begrenzter Teil des Systemprotokolls des Prozesses gelesen werden; der Bericht enthält nur ausgewählte technische Kennungen.

Konversationen, Projektinhalte, Tokens, Befehlsargumente, Benutzer- und Rechnernamen, absolute Pfade und unverarbeitete Panikmeldungen sind von diesen Berichten ausgeschlossen. Vom Relay empfangene Daten werden erneut geprüft und gefiltert. Das Schema und seine Grenzen sind beschrieben im [Relay-Leitfaden](crash-relay.md).

**Berichte werden automatisch gesendet, wenn eine HTTPS-Relay-Adresse in die Binärdatei eingebaut ist.** Ausstehende Berichte werden beim nächsten Start erneut gesendet; WebKit-Abstürze können sofort übermittelt werden. Die aktuelle Version bietet keine Einstellung zum Deaktivieren der Übermittlung. Ein Build ohne `GALEATA_CRASH_ENDPOINT` bewahrt Berichte lokal auf. Als angefordert erkannte Beendigungen bleiben lokal.

Das Cloudflare-Relay empfängt zwangsläufig die IP-Adresse der Verbindung, um Anfragen zu verarbeiten und deren Anzahl zu begrenzen. Der Relay-Anwendungscode fügt sie weder Berichten hinzu noch speichert er sie; dies macht keine Aussage über die eigene Datenverarbeitung der Cloudflare-Infrastruktur. Der technische Bericht dient zum Erstellen oder Aktualisieren eines **issue , das öffentlich ist** im GitHub-Repository des Projekts. Das dafür verwendete GitHub-Token verbleibt beim Relay und ist nie in der ausgelieferten Anwendung enthalten.

<a id="conservation-et-suppression"></a>

## Aufbewahrung und Löschung

Pläne, Einstellungen und Ereignisse SQLite haben kein automatisches Ablaufdatum. Kooperative Datei-Reservierungen ergänzen Pfade und Sitzungs-IDs in SQLite mit einer Ablaufzeit von 30 bis 3.600 Sekunden; abgelaufene Einträge werden bei späteren Schreibvorgängen bereinigt. Aktive Reservierungen sind für andere Agenten desselben Projekts sichtbar, um Kollisionen zu vermeiden. Schließen Sie Galeata und sichern Sie alle zu bewahrenden Daten, bevor Sie das Anwendungsdatenverzeichnis löschen. Projektdateien und Sitzungen der CLI und auch die Einträge der Systemschlüsselbund werden dadurch nicht entfernt: Trennen Sie vor dem Löschen lokaler Daten die Dienstverbindungen.

Die Wiederherstellung begrenzt ausstehende Berichte auf 16 mit jeweils höchstens 32 KiB und bewahrt bis zu acht Berichte über angeforderte Beendigungen auf. Ein erfolgreich übermittelter Bericht wird aus der lokalen Warteschlange entfernt. Das Cloudflare-Relay speichert keine vollständigen Berichte in seinem Durable Object; es behält Signaturen und Nummern von issues ohne automatische Ablaufzeit auf, begrenzt auf 10.000 Signaturen, sowie Deduplizierungskennungen und Zähler. Berichtskennungen nach Schema 2 werden 30 Tage lang dedupliziert. Details und Verhalten des älteren Node-Relays unterscheiden sich; siehe den [Relay-Leitfaden](crash-relay.md).

Die issues GitHub werden nicht automatisch gelöscht. Um die Entfernung eines veröffentlichten Berichts zu beantragen, wenden Sie sich über den [Repository Galeata](https://github.com/OlivierLB/Galeata)und geben die Nummer des issue oder die Berichtskennung an, ohne sensible Daten hinzuzufügen. Das Entfernen eines issue garantiert nicht, dass bereits von Dritten erstellte Kopien entfernt werden. Sitzungsdateien und Daten externer Dienste müssen über die betreffenden Werkzeuge oder Anbieter verwaltet werden.

<a id="contact-et-modifications"></a>

## Kontakt und Änderungen

Bei Fragen zu dieser Datenverarbeitung nutzen Sie die Kontaktkanäle im [Repository für das Projekt](https://github.com/OlivierLB/Galeata). Bei einer Sicherheitslücke oder Offenlegung von Geheimnissen nutzen Sie den [privaten Meldekanal für Sicherheitslücken](https://github.com/OlivierLB/Galeata/security/advisories/new), statt dies in einem issue in öffentlicher Form.

Diese Seite wird zusammen mit dem Code versioniert. Änderungen an Datenflüssen müssen mit einer Aktualisierung dieser Beschreibung einhergehen.
