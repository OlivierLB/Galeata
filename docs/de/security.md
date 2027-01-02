[English](../en/security.md) · [Français](../fr/security.md) · [Español](../es/security.md) · [Português (Brasil)](../pt-BR/security.md) · [Deutsch](security.md)

> Automatisch mit Argos Translate übersetzt. Die französische Fassung ist die redaktionelle Quelle. Die Anwendung startet auf Englisch; die Sprache lässt sich in den Einstellungen ändern.

<a id="sécurité"></a>

# Sicherheit

<a id="versions-prises-en-charge"></a>

## Unterstützte Versionen

Galeata befindet sich in aktiver Entwicklung. Sicherheitskorrekturen erfolgen
zum Branch `main` und auf die aktuell veröffentlichte Version. Ältere Versionen
erhalten keine separaten Patches.

<a id="signaler-une-vulnérabilité"></a>

## Meldung einer Schwachstelle

Nutzen Sie den [private Schwachstellenmeldung GitHub](https://github.com/OlivierLB/Galeata/security/advisories/new).
Veröffentlichen Sie Sicherheitslücken oder Geheimnisse nicht in einem issue oder pull request in öffentlicher Form.

Geben Sie die Version oder den commit, die Schritte zur Reproduktion und mögliche Auswirkungen an
und bei Bedarf ein minimales Beispiel ohne Zugangsdaten oder personenbezogene Daten.
Der Projektbetreuer kann den issue privat mit Ihnen über die Meldung besprechen und
die Veröffentlichung der Korrektur koordinieren. Eine Antwortfrist wird nicht garantiert.

Wurden Zugangsdaten offengelegt, widerrufen Sie diese sofort beim Anbieter:
Das Löschen der Datei oder des commit reicht nicht aus, um ein Geheimnis ungültig zu machen.

<a id="limites-du-mcp-interne"></a>

## Grenzen von MCP Internes

Die MCP -Server ist ein lokaler Dienst über stdio und Unix-Socket, einem geöffneten Projekt zugeordnet. Er stellt keine öffentliche HTTP- API oder OAuth-Verbindung bereit. Der Zugriff basiert auf Linux-Berechtigungen: Anwendungsdatenverzeichnis `0700`, Socket `0600`. Ein Prozess desselben Benutzerkontos liegt innerhalb dieser Vertrauensgrenze; ein anderer Benutzer mit Administratorrechten kann diese Berechtigungen ebenfalls umgehen.

Die veröffentlichten Werkzeuge und ihre Auswirkungen sind im [Schnittstellenvertrag MCP](mcp.md). Dateien und Diffs sind auf das Projekt beschränkt. Übergeordnete und absolute Pfade, `.git` -Metadaten und symbolische Links außerhalb des Projekts werden abgewiesen. Such- und Git-Werkzeuge können `rg` und `git` mit strukturierten Argumenten, Zeit- und Ausgabelimits ausführen. Nur-Lese-Werkzeuge erlauben es Aufrufern nicht, beliebige Befehle vorzugeben. Missionswerkzeuge starten einen ausführenden Agenten in einer privaten Kopie und erlauben dem Piloten, die automatische Integration in das Original mit Pufferschutz und Versionsprüfung auszulösen. Diese Kopie ist keine Betriebssystem-Sandbox für Befehle oder Netzwerkzugriffe. Siehe den [Missionsleitfaden](missions.md) für Einschränkungen und Wiederherstellung. Die `code.*` -Werkzeuge können auch benutzerkonfigurierte Sprachserver starten, wenn der Benutzer dies für das Projekt erlaubt hat. Diese Prozesse werden nicht isoliert durch den MCP beschränkt und behalten ihre eigenen Zugriffsrechte. Der MCP gewährt keinen Zugriff auf den Schlüsselspeicher für Tokens.

Planwerkzeuge können Ziel, Schritte oder Status ersetzen; Revisionen verhindern das unbemerkte Überschreiben gleichzeitiger Änderungen. Andere Schreibvorgänge fügen Meldungen hinzu oder zeigen eine Datei in der Oberfläche an. Diese Funktionen belegen die Wahrheit der Agentenaussagen nicht: Eine gemeldete Prüfung bleibt `agent_reported`.

Diese Einschränkung gilt für den Server MCP am Galeata. Die CLI Codex und Claude Code, Terminals, Prüfungen und vom Benutzer gestartete Sprachserver sind separate Prozesse und unterliegen ihren eigenen Berechtigungen und Einstellungen. Dateiinhalte, Projektanweisungen und Werkzeugergebnisse bleiben potenziell nicht vertrauenswürdige Eingaben für einen Agenten.

Die [Absturz-Relay](crash-relay.md) ist ein separater Dienst, unter `services/crash-relay/`. Seine Bereitstellungsvariablen (`GITHUB_TOKEN`, `GITHUB_TOKEN_FILE`, `GITHUB_REPOSITORY`, `LISTEN_HOST`, `PORT`) sind keine Einstellungen für den MCP -Client. Sein Token wird für den Kontakt mit GitHub für Berichte; es ist weder Bestandteil der verteilten Anwendung noch lesbar durch MCP. Eine Analyse des gesamten Repository kann beide Komponenten in einem Inventar aufführen; ihre Zugriffe müssen getrennt beurteilt werden.

Um die Handler zu finden: [`mcp.rs`](../../src-tauri/src/mcp.rs) veröffentlicht Schemata, validiert Aufrufe und stellt den Socket bereit; [`State::dispatch` in `lib.rs`](../../src-tauri/src/lib.rs) empfängt Aufrufe mit `agent=true`, wendet Berechtigungskontrollen an und ruft [`store.rs`](../../src-tauri/src/store.rs), [`workspace.rs`](../../src-tauri/src/workspace.rs) oder [`git.rs`](../../src-tauri/src/git.rs)auf. Neue Ansichten, Reservierungen und gezielte Operationen befinden sich in [`agent_tools.rs`](../../src-tauri/src/agent_tools.rs). [`galeata-mcp.rs`](../../src-tauri/src/bin/galeata-mcp.rs) verarbeitet ausschließlich den stdio-Transport zu diesem Socket. Der [nativer Test](../../src-tauri/src/mcp_native_tests.rs) nutzt diesen Produktionspfad, ohne die Handler zu ersetzen.

<a id="reproduire-les-vérifications-mcp"></a>

## Prüfungen reproduzieren MCP

Unit-Tests prüfen die vier Annotationen, erforderliche Argumente und die Weiterleitung der 27 veröffentlichten Namen. Der native Test `native_mcp_socket_exercises_all_tools_and_access_boundaries` verwendet den tatsächlichen Unix-Socket, das JSON-RPC-Protokoll und eine `State::dispatch` mit einem Git-Projekt und einer Basis SQLite -Datenbank, beide temporär. Er prüft die Auswirkungen aller 27 Werkzeuge, die Persistenz von Plänen und Ereignissen, Revisionskonflikte, Socket-Berechtigungen, verbotene Pfade sowie Vorgänge, die der Oberfläche vorbehalten sind. Er startet keinen AI -Anbieter und verwendet kein Remote-Konto. Ein Test- LSP -Server prüft den tatsächlichen Transport aller vier semantischen Anfragen, ohne einen Server eines Drittanbieters zu installieren.

```sh
sh scripts/build-linux-docker.sh check
```

Dieses Skript führt auch den nativen Test unter einem virtuellen Bildschirm und einer isolierten D-Bus-Sitzung aus. Die [CI](../../.github/workflows/ci.yml) tut dasselbe. Das Bestehen dieser Tests entspricht weder einer externen Prüfung noch einer unabhängigen Beobachtung durch M8ven. Die Datenschutzerklärung beschreibt die [Daten und Empfänger](privacy.md), einschließlich automatischer Crashmeldungen.

<a id="contexte-éditeur-et-réservations"></a>

## Editorkontext und Reservierungen

Pufferfreigabe und semantischer Zugriff sind zwei getrennte lokale Berechtigungen, standardmäßig deaktiviert und nur über die Oberfläche für das aktuelle Projekt aktivierbar. Auswahl und nicht gespeicherte Änderungen sind nur bei aktivierter Editorfreigabe zugänglich; Snapshots laufen nach 30 Sekunden ab. Dateireservierungen sind kooperativ, zeitlich begrenzt und projektbezogen; sie sind keine Dateisystemsperren. Freigabe und Verlängerung erfordern die Token der Reservierung, die besitzende Sitzung und die ursprüngliche Konversation. Beim Lesen von Aktivität und Übergabe wird vor Begrenzung der Ergebnisse nach Konversation gefiltert.
