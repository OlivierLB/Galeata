[English](../en/validation.md) · [Français](../fr/validation.md) · [Español](../es/validation.md) · [Português (Brasil)](../pt-BR/validation.md) · [Deutsch](validation.md)

> Automatisch mit Argos Translate übersetzt. Die französische Fassung ist die redaktionelle Quelle. Die Anwendung startet auf Englisch; die Sprache lässt sich in den Einstellungen ändern.

<a id="état-de-validation--galeata-010"></a>

# Validierungsstatus — Galeata 0.1.0

Die [CI -Lauf unter Linux für die konsolidierte Version](https://github.com/OlivierLB/Galeata/actions/runs/45378956521) war erfolgreich. Die folgenden Ergebnisse unterscheiden automatisierte Prüfungen von noch durchzuführenden interaktiven Tests.

<a id="vérifications-réussies"></a>

## Erfolgreiche Kontrollen

Für die native Anwendung unter Ubuntu 22.04 und die Oberfläche unter Ubuntu 24.04, mit Node 24 und stabilem Rust:

- Typprüfung mit TypeScript und Vite-Kompilierung mit offiziellen Abhängigkeiten und Monaco.
- **7 Tests geschrieben in JavaScript** : Domänenlogik, Einschränkungen der Vorschau, Navigation zu einem Puffer, Revisionskonflikte und Isolation von Planänderungen.
- **3 Chromium-Playwright-Szenarien** : Durchsuchen und Suchen, nicht verfügbare Anbieter in der Vorschau, Planänderung und Persistenz, Tastaturpalette und einklappbares Panel.
- **10 Rostprüfungen** : Persistenz und Atomarität von Planaktualisierungen und Ereignissen, Revisionskonflikte, Planvalidierung, Beschränkung von Pfaden und symbolischen Links sowie Konflikte mit externen Änderungen.
- Diese Tests decken auch den Transport über MCP, unbekannte Argumente, einen temporären Repository mit Git, mit Unicode und Leerzeichen im Pfad, staging, Diffs, Entfernen aus dem Index und Löschen eines Verzeichnisses.
- Ein Test prüft, dass ein Unterprozess mit offen gehaltenem Ausgabestrom einen Befehl nicht unbegrenzt blockieren kann.
- **5 Python-Installertests** : Programmstarter, gültiger Menüeintrag, Unicode-Argumente und Pfade mit Leerzeichen, Neuinstallation unter Erhalt der Daten und Ablehnung ungültiger Pakete.
- Clippy, optimierter Linux-Build und Erstellung des Debian-Pakets.
- Paketextraktion: Vorhandensein und Ausführungsberechtigungen von Galeata und seine Brücke MCP ; tatsächliche Ausführung der Schnittstelle mit einer JSON-RPC-Antwort, dass die IDE nicht läuft.

Die npm- und Cargo-Lockfiles stammen aus dieser Ausführung. Der Rust-Code wurde vor den Tests mit rustfmt formatiert und anschließend wieder integriert in das Repository. Die CI verwendet jetzt festgeschriebene Abhängigkeiten und prüft die Rust-Formatierung.

<a id="vérifications-locales-complémentaires"></a>

## Zusätzliche lokale Prüfungen

- 2026-11-30, Erweiterungen MCP : 27 veröffentlichte Werkzeuge; insgesamt bestanden 102 Rust-Tests (101 Workspace-Tests und ein zusätzliches natives Szenario unter Xvfb/D-Bus), außerdem Formatierung und Clippy mit als Fehler behandelten Warnungen. Das native Szenario führt alle 27 Werkzeuge über den echten Socket aus, darunter vier semantische Anfragen mit einem Test- LSP -Server. Die Tests umfassen auch atomare Planänderungsgruppen, Übergaben nach über 100 Ereignissen, Konversationsisolation und zwei konkurrierende Reservierungen mit einem einzigen Besitzer. Die drei anderen übersprungenen Tests bleiben außerhalb dieser Prüfung. Alle 90 Node-Tests, 29 Komponententests und 76 Playwright-Szenarien bestanden ebenso wie TypeScript und Vite. Das Freigabeszenario prüft die standardmäßige Verweigerung, die Veröffentlichung eines nicht gespeicherten Puffers und den Widerruf. Beim ersten Browser-Testlauf mit sechs Workern gab es zwei Ladezeitüberschreitungen und eine Trace-Kollision aufgrund eines gleichzeitigen Starts; der vollständige isolierte Durchlauf mit zwei Workern war fehlerfrei. Diese Ergebnisse bleiben vom Agenten gemeldet.

- 2026-11-30: Formatierung, Clippy mit als Fehler behandelten Warnungen und 96 Rust-Workspace-Tests waren in Docker erfolgreich. Der zusätzliche native Test `native_mcp_socket_exercises_all_tools_and_access_boundaries` bestand unter isoliertem Xvfb und D-Bus: JSON-RPC-Aufrufe über den echten Unix-Socket, Auswirkungen aller 14 Werkzeuge auf ein temporäres Git-Projekt und eine SQLite -Datenbank, Persistenz, Revisionskonflikt ohne hinzugefügtes Ereignis, Socket-Berechtigungen und Ablehnung verbotener Vorgänge oder Pfade. Die drei anderen übersprungenen Tests (echte Sprachserver, native WebKit-Wiederherstellung und Durchsatzmessung) gehören nicht zu dieser Prüfung. Alle neun Tests der Dokumentationslinks und des Wiki-Generators bestanden. Diese Ergebnisse wurden vom Agenten gemeldet und nicht unabhängig von M8ven verifiziert.

- Headless-Firefox-Rendering mit 1.500 × 950 Pixeln, visuell geprüft.
- Der vereinfachte Editor wird explizit angezeigt, wenn Monaco nicht verfügbar ist.
- Node-Tests und Build der Oberfläche mit lokal verfügbaren Werkzeugen.
- Lokaler Git-Verlauf und lokale Git-Bäume wurden abgeglichen mit den commits , die veröffentlicht wurden; die SHA-Werte wurden geprüft.
- 2026-11-24: Alle 14 Python-Installationstests bestanden. Das tatsächliche AppImage und das `.deb` wurden in Docker (Ubuntu 22.04) erstellt und geprüft mit `check-package.mjs`; anschließend wurde das AppImage lokal installiert mit `install.sh`. `smoke-release.sh` bestand unter Ubuntu 22.04 und 24.04: Installation ohne Administratorrechte, integrierte MCP -Schnittstelle, Auflösen der Bibliotheken und eine 15 Sekunden lang geöffnete Anwendung auf einem virtuellen Bildschirm. Die Container enthalten die grundlegenden Grafikbibliotheken eines Linux-Desktops; GTK, WebKit und FUSE sind nicht vorinstalliert.
- 2026-11-24: Bibliothek `galeata-agent-protocol` : 31 Rust-Tests bestanden (Wiedergabe aufgezeichneter Sitzungen von Claude Code 2.1.331 und Codex 0.172.0, Ende-zu-Ende-Transport mit einer simulierten CLI, Beenden der Prozessgruppe und fehlgeschlagener Start eines Durchgangs in Codex). Rustfmt, Clippy mit als Fehler behandelten Warnungen und die gesamte Workspace-Testsuite waren in Docker erfolgreich. Die in JavaScript geschriebenen Tests, der Frontend-Build und die Playwright-Suite waren erfolgreich, einschließlich Erhalt der Entwürfe über Tabs und gemeinsame Ansicht hinweg. Die Wiederaufnahme von Claude wurde mit einem benutzerdefinierten Konfigurationsverzeichnis getestet.

Das Netzwerk der lokalen Shell erlaubte weder das Klonen per Git noch den Zugriff auf die npm-Registry. Rust, Cargo und die Entwicklungswerkzeuge für GTK/WebKitGTK waren dort nicht installiert; Laufzeitbibliotheken waren vorhanden. Der GitHub -Connector ermöglichte die Veröffentlichung des Codes und die Prüfung der Kompilierung auf Linux-Runnern. Die Desktopanwendung wurde daher auf diesem Arbeitsplatzrechner nicht interaktiv gestartet.

<a id="essais-restant-à-effectuer"></a>

## Ausstehende Tests

- Natives interaktives Szenario: Verzeichnis öffnen, bearbeiten, Terminal verwenden, speichern, mit geänderten Puffern schließen und Tabs wiederherstellen.
- Tatsächlicher Start und Wiederaufnahme von Codex und Claude Code ; Planaktualisierung über ihre Verbindung via MCP, mehrere Agenten und Übergaben.
- Secret Service-Schlüsselbund und Kontoverbindungen für GitHub/GitLab, einschließlich Tokens , wenn sie abgelaufen sind, der Zugriff verweigert wird oder das Netzwerk ausfällt.
- Arbeitslast bei großen Repositories, Speicherverbrauch und Budgets für Start und Suche. Geplante Werte bleiben Ziele und sind keine Messergebnisse.
- Interaktiver Launch auf Pop!_OS 22.04 und andere Linux-Distributionen; Unterstützung für macOS oder Windows ist für diese Version nicht angekündigt.
- Erste Remote-Ausführung des `release.yml` -Workflows und Veröffentlichung eines GitHub -Releases. Die AppImage-Prüfungen liefen lokal in Docker.

<a id="reproduire-les-contrôles"></a>

## Prüfungen reproduzieren

Am 25.11.2026 wurde die Modellauswahl ohne Inferenzanfrage geprüft: Claude Code liefert seinen Katalog bei der Initialisierung und bestätigt `set_model` ; Codex liefert seinen Katalog über `model/list`. Protokolltests decken Bestätigung oder Ablehnung durch Claude und Paginierung bei Codex und die Weitergabe des gewählten Modells an `turn/start`. Playwright-Szenarien prüfen anbieterspezifische Listen und die Speicherung der Auswahl pro Konversation.

```sh
npm ci
npm test
npm run build
npx playwright install chromium
npm run test:ui
python3 -m unittest discover -s tests -p 'test_install_*.py' -v
cargo fmt --manifest-path src-tauri/Cargo.toml --all -- --check
cargo test --locked --manifest-path src-tauri/Cargo.toml --workspace
cargo clippy --locked --manifest-path src-tauri/Cargo.toml --workspace --all-targets
npm run package -- --bundles deb
node scripts/check-package.mjs
```

Die Linux-Voraussetzungen sind in der README beschrieben. Das Paket ist in den Workflow-Artefakten verfügbar; es stellt keine veröffentlichte stabile Version dar.


<a id="composants-react"></a>

### Reaktionskomponenten

`npm run test:components` führt Vitest mit jsdom und Testing Library aus. Diese Suite ist ebenfalls enthalten in `npm test`.
`ChoicePicker` und `ChoiceGroup` werden für Modelle, Modi und Einstellungen gemeinsam verwendet.
Isolierte Tests umfassen Auswahl, deaktivierten Zustand, Schließen, Fokus und Tastaturnavigation.
Playwright-Tests behalten die Prüfungen für Konversationsanbindung, Persistenz und Abläufe bei.
Ein Komponententest ersetzt weder eine native visuelle Validierung noch funktionale Ende-zu-Ende-Szenarien.

<a id="parcours-des-missions"></a>

## Missionsablauf

Die [Missionsleitfaden](missions.md) beschreibt den aktuellen Ablauf, die ausdrückliche Abschlusserklärung des Piloten, automatische Integration, Konflikte und begrenzte Wiederaufnahme. Pro Gespräch steht ein sequenziell arbeitender ausführender Agent zur Verfügung. Die historischen Testergebnisse oben belegen diesen Ablauf in einer installierten Anwendung nicht; von Agenten gemeldete Prüfungen bleiben `agent_reported`.


<a id="signaux-locaux-bilan-et-mémoire-projet"></a>

## Lokale Signale, Prüfzusammenfassung und Projektgedächtnis

Die Konversation zeigt ein Signal nach drei ausdrücklichen Fehlschlägen eines gleich bezeichneten Befehls in den letzten 64 geladenen Elementen der aktuellen Anfrage; nach einer beobachteten Änderung wird der Zähler zurückgesetzt. Eine erfolgreiche Ausführung setzt den Zähler dieses Befehls zurück. Nach diesen Fehlschlägen lösen auch sechs Lese- oder Suchvorgänge mit derselben Bezeichnung und demselben Ausgabeende ein Hinweissignal aus; eine beobachtete Dateiänderung setzt diesen Zähler zurück. Das Signal belegt keinen fehlenden fachlichen Fortschritt. Semantische Schleifen oder umbenannte Befehle erkennt es nicht. Das Ausblenden betrifft nur die aktuelle Ansicht. Von dieser Ansicht aus kann höchstens eine begrenzte Diagnoseanfrage gesendet werden, auf ausdrückliche Aktion und wenn der Agent verfügbar ist. Normale Aufgaben benötigen keine zusätzlichen Modellaufrufe.

Die optionale Zusammenfassung zeigt ausschließlich erkannte Test-, Build- oder Prüfbefehle der aktuellen Anfrage mit verfügbarer Ausgabe. Weder die Antwort des Assistenten noch allgemeine Projektartefakte sind enthalten. Ausgaben bleiben vom Agenten gemeldet und sind nicht unabhängig verifiziert. Wird keine Prüfung erkannt, erscheint keine Zusammenfassung. Ein Integrationsstatus wird daraus nicht abgeleitet.


Der Projektspeicher arbeitet im Hintergrund. Der Button Speicher rechts neben der Anzahl der Unteragenten, öffnet eine schreibgeschützte Ansicht und lädt beim Öffnen die Notizen. Der Pilot kann während eines normalen Turns eine dauerhafte Entscheidung speichern. Galeata wählt bis zu vier relevante Notizen aus und begrenzt ihre Gesamtgröße. Die Repository -Anweisungen und die aktuelle Anfrage haben Vorrang. Ältere Notizen bleiben mit ihrem ursprünglichen Status gespeichert.

<a id="diagnostic-de-latence-des-missions"></a>

### Analyse der Missionslatenz

Eine Codeprüfung zeigt vier Scans während der Vorbereitung (ursprüngliche Quelle, zwei Kopien und abschließende Quelle), einschließlich Inhalts-Hashing. Sie sichern Konsistenz trotz gleichzeitiger Änderungen. Inkrementelle Textereignisse sind von der Laufzeitpersistenz ausgeschlossen. Die Missionsansicht bündelt Benachrichtigungen für 150 ms. Inkrementelle Inhaltsfragmente allein lösen keine Statusbenachrichtigungen oder damit verbundenen erneuten Statusabfragen mehr aus; sie bleiben im Konversationsstrom sichtbar. Start und Modellwechsel warten mit begrenzten Zeitlimits auf Anbieterbestätigungen. Der verfügbare Katalog eines wiederverwendeten ausführenden Agenten macht eine weitere Anfrage mit maximal zwei Sekunden Wartezeit überflüssig. Ein Python-Proxy für das Scannen und Hashing dieser Kopie (929 Dateien, 23,2 MB) benötigte 767, 292 und 81 ms, beeinflusst durch den Datenträgercache; er misst weder die Rust-Vorbereitung noch die Ende-zu-Ende-Latenz. Tatsächliche Zeiteinsparungen wurden noch nicht gemessen. Preise und Fähigkeiten belegen keine Latenz: Eine Kostenrichtlinie kann die Gesamtdauer ändern und muss anhand vergleichbarer Aufgaben bewertet werden. Zwischen Pilot und ausführendem Agenten ausgetauschte Übergaben und doppelter Kontext bleiben mögliche Kostenfaktoren, für die hier keine Vergleichsmessungen vorliegen. Integrationsprüfungen und Berechtigungen bleiben erhalten.

Lokale Installation aus privater Kopie ohne Git-Metadaten verwendet ID `snapshot` berechnet aus dem Fingerabdruck des `.deb`. Diese Kennung beschreibt das gebaute Paket und behauptet nicht, dessen Quell- commit .
