[English](../en/validation.md) · [Français](../fr/validation.md) · [Español](../es/validation.md) · [Português (Brasil)](../pt-BR/validation.md) · [Deutsch](validation.md)

> Automatisch mit Argos Translate übersetzt. Die französische Fassung ist die redaktionelle Quelle. Die Anwendung startet auf Englisch; die Sprache lässt sich in den Einstellungen ändern.

<a id="état-de-validation--galeata-010"></a>

# Validierungsstatus — Galeata 0.1.0

Die [CI Linux der konsolidierten Version](https://github.com/OlivierLB/Galeata/actions/runs/45378956521) hat es getan. Die folgenden Ergebnisse unterscheiden die automatische Steuerung von den übrigen interaktiven Tests.

<a id="vérifications-réussies"></a>

## Erfolgreiche Kontrollen

Für native auf Ubuntu 22.04 und Interface auf Ubuntu 24.04, mit Node 24 und Rust stabil:

- Überprüfung TypeScript und Quick Compilation mit offiziellen Abhängigkeiten und Monaco.
- **7 Prüfungen JavaScript** : Domain, Vorschaulimits, Browsen zu einem Puffer, Revisionskonflikte und Isolation von Planänderungen.
- **3 Kurse Playwright Chrom** : Exploration/Forschung, nicht verfügbare Lieferanten im Überblick, Änderung und Fortdauer des Plans, Tastaturpalette und faltbare Platte.
- **10 Rostprüfungen** : Persistenz- und Atomitätsplan/-ereignis, Revisionskonflikt, Planvalidierung, Eindämmung von Pfaden und symbolischen Verbindungen, Konflikt mit externen Modifikationen.
- Diese Tests umfassen auch Transport MCPdie unbekannten Argumente, die repository Temporäre Git mit Unicode Pfad und Raum, die staging, diffs, Unindexieren und Löschen eines Ordners.
- Ein Test überprüft, dass ein Teilprozess, der eine offene Ausgabe führt, einen Befehl nicht auf unbestimmte Zeit blockiert.
- **5 Python-Tests des Installers** : Launcher, gültiger Menüeintrag, Unicode-Argumente und Pfade mit Leerzeichen, Neuinstallation der Datenpflege und Ablehnung falscher Pakete.
- Clippy, optimierte Linux Compilation und Debian Package Generation.
- Paketextraktion: Ausführbares Vorhandensein und Berechtigungen von Galeata und seine Brücke MCP ; tatsächliche Brückenausführung und JSON-RPC-Antwort, die das Fehlen von IDE anzeigen.

Die Lockfiles npm und Cargo stammen aus dieser Ausführung. Der Rust-Code wurde vor dem Testen mit rustfmt formatiert und dann wieder in die repository. Die CI Verwendet nun gesperrte Abhängigkeiten und steuert das Rust-Format.

<a id="vérifications-locales-complémentaires"></a>

## Zusätzliche lokale Audits

- 2026-11-30, Erweiterungen MCP : 27 veröffentlichte Tools, mit 102 Rust-Tests insgesamt (101 im Arbeitsbereich und ein zusätzlicher nativer Kurs unter Xvfb/D-Bus), Formatierung und Clippy mit abgelehnten Warnungen. Der native Pfad übt die 27 Tools über den realen Socket aus, einschließlich der vier semantischen Abfragen mit einem Server LSP Halterung. Die Tests umfassen auch Planlose ohne teilweises Schreiben, handoffs nach mehr als 100 Veranstaltungen, Isolation von Gesprächen und zwei konkurrierenden Reservierungen mit einem Eigentümer. Die anderen drei ignorierten Tests bleiben außerhalb dieser Kontrolle. Die 90 Node-Tests, 29 Komponententests und 76 Playwright-Kurse bestehen sowie TypeScript und Eile. Der Sharing-Pfad prüft die Standardverweigerung, die Veröffentlichung eines nicht registrierten Puffers und den Widerruf. Die erste Browser-Suite mit sechs Mitarbeitern hatte zwei Ladeverzögerungen und eine Spur Kollision durch einen parallelen Start; die komplette Passage mit zwei Mitarbeitern isoliert gelingt ohne Ausfall. Diese Ergebnisse bleiben vom Agenten gemeldet.

- 2026-11-30: Formatierung, Clippy mit abgelehnten Warnungen und 96 Rust Workspace Tests wurden in Docker bestanden. Der zusätzliche native Test `native_mcp_socket_exercises_all_tools_and_access_boundaries` Erfolgreich unter Xvfb und D-Bus isoliert: JSON-RPC ruft den echten Unix-Sockel auf, Effekte der 14 Tools auf ein Git-Projekt und eine Basis SQLite Temporär, Persistenz, Revisionskonflikt ohne zusätzliches Ereignis, Socket-Berechtigungen und Ablehnung verbotener Operationen oder Routen. Die anderen drei ignorierten Tests (echte Sprachserver, native WebKit-Wiederherstellung und Flussmessung) werden von dieser Steuerung nicht durchgeführt. Die neun Tests der dokumentarischen Links und des Wiki-Generators sind erfolgreich. Diese Ergebnisse werden vom Agenten gemeldet; sie stellen keine unabhängige Überprüfung von M8ven dar.

- Firefox kopflos bis 1.500 × 950, visuell inspiziert.
- Vereinfachter Editor wird explizit angezeigt, wenn Monaco nicht verfügbar ist.
- Knotentests und Zusammenstellung der Schnittstelle mit lokal verfügbaren Tools.
- Geschichte und lokale Git Bäume synchronisiert mit der commits durch die Kontrolle ihrer SHAs.
- 2026-11-24: 14 Python Installationstests bestehen. Die `.deb` real wurden in Docker (Ubuntu 22.04) gebaut und von `check-package.mjs`, dann wurde das AppImage lokal mit `install.sh`. `smoke-release.sh` Ubuntu 22.04 und 24.04: Installation ohne Administratorrechte, Gateway MCP Embedded, Bibliotheksauflösung und -anwendung 15 Sekunden unter dem virtuellen Bildschirm geöffnet. Container bieten die grundlegenden Grafikbibliotheken eines Linux-Desktops; GTK, WebKit und FUSE sind nicht vorinstalliert.
- 2026-11-24: Bibliothek `galeata-agent-protocol` 31 Rust-Tests bestehen (Sitzungen geplant) Claude Code 2.1.331 und Codex 0.172.0 erfasst, transportiert von Ende zu Ende mit falsch CLI, Prozessgruppenabschaltung und Startfehler einer Wende CodexRustfmt, Clippy mit abgelehnten Warnungen und vollständigen Workspace-Tests durchlaufen Docker. Prüfungen JavaScript, validierte Front Compilation und Playwright Suite, einschließlich des Konservierens von Entwürfen zwischen Tabs und freigegebener Ansicht; Claude Lebenslauf wurde mit einem benutzerdefinierten Konfigurationsordner getestet.

Das lokale Shell-Netzwerk erlaubte weder das Klonen von Git noch den Zugriff auf die npm-Registrierung; Rust-, Cargo- und GTK/WebKitGTK-Entwicklungstools wurden nicht installiert; für die Ausführung notwendige Bibliotheken sind vorhanden. Der Steckverbinder GitHub veröffentlichte den Code und überprüfte seine Zusammenstellung auf Linux-Läufern. Die Office-Anwendung wurde daher nicht interaktiv auf diesem Posten gestartet.

<a id="essais-restant-à-effectuer"></a>

## Noch durchzuführende Prüfungen

- Native Interactive Path: Öffnen, Bearbeiten, Terminal, Backup, Schließen mit modifizierten Puffern und Tab-Wiederherstellung.
- Echter Start und Wiederherstellung von Codex und Claude Code ; Plan Update über die Verbindung MCPmehrere Mittel und handoffs.
- Secret Service Box und Account-Verbindungen GitHub/GitLabeinschließlich tokens Zugangsverweigerung und Nichtverfügbarkeit des Netzes.
- Großladung repositoriesSpeicher und Start- / Suchbudgets. Die Werte des Plans bleiben Ziele, nicht die erzielten Maßnahmen.
- Interaktiver Launch auf Pop!_OS 22.04 und andere Linux-Distributionen; für diese Version wird keine macOS- oder Windows-Unterstützung angekündigt.
- Erste Remote Passage aus dem Workflow `release.yml` und Veröffentlichung von GitHub Freigabe. Die AppImage-Steuerelemente wurden lokal in Docker ausgeführt.

<a id="reproduire-les-contrôles"></a>

## Reproduktionskontrollen

Am 2026-11-25 wurde die Auswahl des Modells ohne Rückschlussanforderung überprüft: Claude Code gibt seinen Katalog bei Initialisierung zurück und bestätigt `set_model` ; Codex gibt seinen Katalog zurück via `model/list`. Die Protokolltests umfassen die Bestätigungs- oder Ablehnungsseite Claude, Seitenseiten der Paginierung Codexund Übermittlung des gewählten Modells an `turn/start`Die Playwright-Kurse überprüfen die spezifischen Listen jedes Anbieters und die Beibehaltung der Wahl durch Konversation.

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

Die Linux-Voraussetzungen sind in README detailliert beschrieben. Das Paket ist in Workflow-Artefakten verfügbar, ohne eine stabile Veröffentlichung zu bilden.


<a id="composants-react"></a>

### Reaktionskomponenten

`npm run test:components` Führen Sie Vitest mit jsdom and Testing Library aus; diese Suite ist auch in `npm test`.
`ChoicePicker` und `ChoiceGroup` werden zwischen Modellen, Modi und Präferenzen geteilt.
Einzelne Tests umfassen Auswahl, deaktivierter Zustand, Schließen, Fokus und Tastaturnavigation.
Die playwright-tests behalten die kontrollen der verbindung zu gesprächen, beharrlichkeit und verlauf.
Ein Komponententest ersetzt keine native visuelle Validierung oder Karrierewege.
