[English](../en/security.md) · [Français](../fr/security.md) · [Español](../es/security.md) · [Português (Brasil)](../pt-BR/security.md) · [Deutsch](security.md)

> Automatisch mit Argos Translate übersetzt. Die französische Fassung ist die redaktionelle Quelle. Die Anwendung startet auf Englisch; die Sprache lässt sich in den Einstellungen ändern.

<a id="sécurité"></a>

# Sicherheit

<a id="versions-prises-en-charge"></a>

## Unterstützte Versionen

Galeata ist in aktiver Entwicklung. Sicherheitskorrekturen werden vorgenommen
zum branch `main` und die letzte veröffentlichte Version. Die alten Versionen
Sie erhalten keine separaten Patches.

<a id="signaler-une-vulnérabilité"></a>

## Meldung einer Schwachstelle

Verwenden Sie es [Private Vulnerability Reporting GitHub](https://github.com/OlivierLB/Galeata/security/advisories/new).
Veröffentlichen Sie keine Fehler oder Geheimnisse in einem issue oder pull request öffentlich.

Version oder commit, Fortpflanzungsstadien, mögliche Auswirkungen
und gegebenenfalls ein Mindestbeispiel ohne Identifikatoren oder personenbezogene Daten.
Der Maintainer wird sich mit Ihnen in dieser privaten Warnung austauschen und koordinieren
Veröffentlichung der Berichtigung. Keine Antwortzeit ist garantiert.

Wenn eine ID ausgestellt wurde, widerrufen Sie sie sofort vom Lieferanten:
Datei oder Datei löschen commit Nicht genug, um ein Geheimnis zu entkräften.

<a id="limites-du-mcp-interne"></a>

## Grenzen von MCP Internes

Die MCP Internal ist ein lokaler Service Stdio und Socket Unix, verbunden mit einem offenen Projekt. Es stellt keine anyAPI Public HTTP- oder OAuth-Verbindung frei. Der Zugriff basiert auf Linux-Berechtigungen: Anwendungsverzeichnis `0700`Steckdose `0600`Ein unter demselben Konto ausgeführter Prozess verbleibt in diesem Vertrauensbereich; ein anderer Benutzer mit administrativen Privilegien kann diese Berechtigungen ebenfalls umgehen.

Die veröffentlichten Werkzeuge und ihre Auswirkungen werden in der [Vertrag MCP](mcp.md). Dateien und Diffs bleiben auf das Projekt beschränkt, wobei übergeordnete Pfade, absolute Pfade, Metadaten abgelehnt werden `.git` und symbolische Links, die aus dem Projekt hervorgehen. Die Suchwerkzeuge und Git können starten `rg` und `git` mit strukturierten Argumenten, begrenzter Dauer und Output. Lesewerkzeuge bieten keine willkürliche Kontrolle. Mission-Tools starten jedoch einen Darsteller in eine private Kopie und ermöglichen es dem Fahrer, eine automatische Integration in das Original mit Pufferschutz und Versionskontrolle auszulösen. Diese Kopie stellt keine Systemeindämmung von Befehlen oder Netzwerk dar. Siehe [Missionsführer](missions.md) für Limits und Recovery. Werkzeuge `code.*` kann auch benutzerkonfigurierte Sprachserver ausführen, wenn der Benutzer für dieses Projekt autorisiert hat; Diese Prozesse sind nicht durch die MCP und behalten ihren eigenen Zugang. Die MCP gewährt keinen Zugang zum Safe tokens.

Plan-Tools können das Ziel, die Schritte oder die Bedingung ersetzen; Revisionen verhindern den stillen Absturz einer konkurrierenden Modifikation. Andere Einträge fügen Anweisungen hinzu oder präsentieren eine Datei in der Benutzeroberfläche. Diese Funktionen beweisen nicht die Richtigkeit der Aussagen eines Agenten: ein gemeldetes Audit bleibt `agent_reported`.

Diese Einschränkung gilt für den Server MCP von Galeata. Die CLI Codex und Claude CodeDas Terminal, die Steuerungen und Sprachserver, die vom Benutzer gestartet werden, sind separate Prozesse, die ihren eigenen Berechtigungen und Einstellungen unterliegen. Der Inhalt von Dateien, Projektanweisungen und Werkzeugergebnissen bleibt ein potenziell unzuverlässiger Eintrag für einen Agenten.

Die [Crashrelais](crash-relay.md) ist ein separater Dienst, unter `services/crash-relay/`seine Einsatzvariablen ()`GITHUB_TOKEN`, `GITHUB_TOKEN_FILE`, `GITHUB_REPOSITORY`, `LISTEN_HOST`, `PORT`) sind keine Parameter, die dem Kunden zur Verfügung gestellt werden müssen MCPSchall token Kontakt GitHub für Berichte; es wird nicht mit der Anwendung verteilt oder von den Tools gelesen MCPEine Analyse des Ganzen repository können diese beiden Komponenten im selben Inventar kombinieren: Ihr Zugang muss separat bewertet werden.

Um die Handler zu finden: [`mcp.rs`](../../src-tauri/src/mcp.rs) veröffentlicht Schaltpläne, validiert Anrufe und dient Socket; [`State::dispatch` in `lib.rs`](../../src-tauri/src/lib.rs) Anrufe mit `agent=true`, wendet die Clearance Guards und Anrufe [`store.rs`](../../src-tauri/src/store.rs), [`workspace.rs`](../../src-tauri/src/workspace.rs) oder [`git.rs`](../../src-tauri/src/git.rs)Neue Ansichten, Vorbehalte und gezielte Operationen sind in Sicht [`agent_tools.rs`](../../src-tauri/src/agent_tools.rs). [`galeata-mcp.rs`](../../src-tauri/src/bin/galeata-mcp.rs) Nur Stdio zu diesem Socket transportieren. Die [nativer Test](../../src-tauri/src/mcp_native_tests.rs) diesen Produktionspfad verwendet, ohne die Handler zu ersetzen.

<a id="reproduire-les-vérifications-mcp"></a>

## Reproduce Audits MCP

Die Unit-Tests überprüfen die vier Anmerkungen, die erforderlichen Argumente und das Routing der 27 veröffentlichten Namen. Der native Test `native_mcp_socket_exercises_all_tools_and_access_boundaries` durch das echte Unix-Socket, JSON-RPC-Protokoll und `State::dispatch` mit einem Git-Projekt und einer Basis SQLite vorübergehend. Es überwacht die Auswirkungen der 27 Tools, die Persistenz von Plänen und Ereignissen, Revisionskonflikte, Sockelberechtigungen, verbotene Pfade und Schnittstellenoperationen. Es startet keinen Lieferanten AI und verwendet kein Remote-Konto. Ein Server LSP Fixture überprüft den tatsächlichen Transport der vier semantischen Abfragen ohne Serverinstallation von Drittanbietern.

```sh
sh scripts/build-linux-docker.sh check
```

Dieses Skript führt auch den nativen Test unter einem virtuellen Bildschirm und einer isolierten D-Bus-Sitzung aus. Die [CI](../../.github/workflows/ci.yml) So auch ich. Ein Erfolg dieser Tests ist kein externes Audit oder eine unabhängige Beobachtung von M8ven. Die Privacy Policy beschreibt die [Daten und Empfänger](privacy.md), einschließlich automatischer Crashmeldungen.

<a id="contexte-éditeur-et-réservations"></a>

## Kontexteditor und Reservierungen

Buffer-Sharing und semantischer Zugriff sind zwei separate lokale Berechtigungen, die standardmäßig deaktiviert und nur von der Schnittstelle für das aktuelle Projekt aktiviert werden. Nicht aufgezeichnete Auswahl und Änderungen sind nur verfügbar, wenn die Editorfreigabe aktiv ist; die Snapshots laufen nach 30 Sekunden ab. Dateireservierungen sind kooperativ, vorübergehend und auf das Projekt beschränkt: Sie sind keine Sperre für das Dateisystem. Befreiung und Erneuerung fordern token Reservierung, sitzungsbesitzer und konversation original. Die Lesungen der Aktivität und handoff Filtern Sie die Konversation, bevor Sie die Ergebnisse einschränken.
