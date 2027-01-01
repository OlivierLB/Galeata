[English](../en/development.md) · [Français](../fr/development.md) · [Español](../es/development.md) · [Português (Brasil)](../pt-BR/development.md) · [Deutsch](development.md)

> Automatisch mit Argos Translate übersetzt. Die französische Fassung ist die redaktionelle Quelle. Die Anwendung startet auf Englisch; die Sprache lässt sich in den Einstellungen ändern.

<a id="développer-et-compiler"></a>

# Entwickeln und Kompilieren

Voraussetzungen: Node.js 24+, Rust stabil mit Cargo, Git, ripgrep und den Linux-Abhängigkeiten von Tauri 2. Unter Ubuntu/Debian:

```sh
sudo apt-get update
sudo apt-get install build-essential pkg-config libwebkit2gtk-4.1-dev libgtk-3-dev libssl-dev libdbus-1-dev libayatana-appindicator3-dev librsvg2-dev ripgrep
```

Installieren Sie Rust von seinem offiziellen Installer, wenn nötig, dann:

```sh
git clone https://github.com/OlivierLB/Galeata.git
cd Galeata
npm ci
npm run doctor
npm run desktop
```

`npm run desktop` Compiliert Schnittstelle und Gateway MCPThen starten Tauri mit Quick. Kein Konto Galeata ist notwendig. Codex und Claude Code sind optional: installieren Sie sie und authentifizieren Sie sie separat, um sie hier zu verwenden.

```sh
npm run dev       # Aperçu navigateur, données d’exemple explicitement identifiées
npm run build     # Vérification TypeScript et compilation de l’interface
npm test          # Tests du domaine et de l’aperçu (Node 24)
npm run test:ui   # Parcours Playwright, après npx playwright install chromium
cargo test --locked --manifest-path src-tauri/Cargo.toml
npm run package  # Compilation et paquets Linux .deb / AppImage
```

<a id="macos-apple-silicon-développement"></a>

## macOS Apple Silicon (Entwicklung)

Entwicklungs-Port nur auf Apple Silicon. Voraussetzungen: macOS 13 minimum, Xcode tools, Homebrew, Node.js 24+, Rust stable, Git und ripgrep.

```sh
xcode-select --install
brew install node@24 ripgrep
export PATH="/opt/homebrew/opt/node@24/bin:$HOME/.cargo/bin:$PATH"
rustup target add aarch64-apple-darwin
npm ci
npm run doctor
npm run package -- --target aarch64-apple-darwin --bundles app
open src-tauri/target/aarch64-apple-darwin/release/bundle/macos/Galeata.app
```

Installieren und Authentifizieren Codex und Claude Code getrennt. Die Binärdateien werden im `PATH` und die üblichen Standorte der Benutzer-Tools und Homebrew. Lagerung von tokens : `Apple Keychain` Nur.

Die CI muss die Anwendung und die Brücke überprüfen `MCP` Eingeborener`arm64`. Auf der M2 beginnt der Test von Finder und Terminal. Überprüfen Sie den Editor, Git, Terminal, Agenten, isolierte Integration und Wiederaufnahme von Sitzungen. Öffentliche Verteilung, Unterschrift und Beglaubigung Apple: Abseits des Umfangs.

Linux-GPU-Zähler und die Wahl des Software-Renderings sind unter macOS nicht verfügbar. Prozesszähler sind teilweise. Nach dem Stoppen von WKWebView erfordert die Wiederherstellung eine Bestätigung, bevor Aktivitäten gestoppt und die Benutzeroberfläche neu geladen werden.

<a id="cycle-de-publication"></a>

## Veröffentlichungszyklus

Der Zyklus wird angewendet durch `branch-policy.yml`gemäß den Entscheidungen der [PR #66](https://github.com/OlivierLB/Galeata/pull/66), [#68](https://github.com/OlivierLB/Galeata/pull/68) und [#69](https://github.com/OlivierLB/Galeata/pull/69)Das Vorhandensein des Tags definiert die Version, auch wenn die Binärdateien noch nicht veröffentlicht sind.

1. Vor dem ersten Tag `vX.Y.Z`PR-Ziele `main`Die Beiträge zielen dann auf die branch `release/X.Y.Z` kleinere Version höher als das letzte Tag. Die branches Aus diesem branch Zubereitung. Nur das branch von repository Ein Beamter kann gezielt `main`.
2. Alle geplanten Beiträge in die branch Vorbereitung, einschließlich der Ergebnisse von Privatkopien über den Missionspiloten. Anpassen der Version in `package.json`Die Wurzel von `package-lock.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml` und Eingabe des Antrags in `src-tauri/Cargo.lock`Die interne Bibliothek behält ihre eigene Versionsnummer.
3. Regeneration der vier Sprachen seit `docs/fr/`und dann die `CLAUDE.md`, einschließlich lokaler Installation. Open PR Vorbereitung auf `main` Mit dem Modell der repository und warten, bis die erforderlichen Kontrollen bestanden sind. Schutzmaßnahmen umfassen: `frontend`, `native` und `branch-policy` Umgehen Sie sie nicht.
4. Fügen Sie diese PR zusammen und überprüfen Sie dann, ob die commit zu veröffentlichen ist am `main`enthält alle erwarteten Beiträge und die erwartete Version. Erschaffen und push Tag `vX.Y.Z` am commit integriert, niemals auf einer privaten Kopie oder unvollständigen Status. Verschieben Sie keinen bestehenden Tag.
5. Workflow `release.yml` prüft Version und Mitgliedschaft `main`, baute die AppImage und die `.deb` auf Ubuntu 22.04, dann testen Sie die Installation und starten Sie auf Ubuntu 22.04 und 24.04. Das Crashrelais muss für eine Tag-Publikation konfiguriert sein. Nach diesen Prüfungen veröffentlicht er die Pakete, `VERSION`, `SHA256SUMS` und Herkunftsbescheinigungen. Überprüfen Sie den Workflow-Erfolg und die vier Release-Dateien; das Erstellen des Tags allein beweist keine erfolgreiche Veröffentlichung.
6. Workflow `release-branch-cleanup.yml` Entfernen der branch dem Tag nur entspricht, wenn alle commits werden im Tag gehalten und wenn dieser Tag gehört `main`Er lehnt eine branch während der Überprüfung geändert. Das Löschen wird unabhängig vom Erfolg der Veröffentlichung per Tag ausgelöst; im Falle eines Fehlers behalten Sie das Tag und diagnostizieren den Workflow vor dem Neustart.
7. Wählen Sie für den nächsten Zyklus explizit die nächste Version aus, erstellen Sie branch Zubereitung seit `main` Aktualisierung der vier `.github/dependabot.yml` zu diesem branch durch eine PR. Die nächste Zahl wird nicht automatisch abgezogen. Suchen Sie nach neuen Beiträgen und Abhängigkeiten Updates.

Wiederholung ohne Veröffentlichung ist möglich mit `gh workflow run release.yml --ref release/X.Y.Z` Compilation- und Boot-Tests laufen, ohne Release zu erstellen. Überprüfen Sie nach der Veröffentlichung auch die Workflows des Wikis und der öffentlichen Website; siehe [Veröffentlichungsleitfaden](publication.md).

Protokollabbindungen von Agenten ()`tests/fixtures/agents/*.jsonl`) werden mit dem CLI installiert und authentifiziert. Das Skript verbraucht ein wenig Kontingent, behält vorhandene Fixtures außer `--force` und entfernt persönliche Pfade, E-Mails, Tools und private Konfiguration:

```sh
node scripts/capture-agent-protocol.mjs --provider claude|codex|all [--scenario basic|plan|question|auto|todo] [--force] [--codex-bin CHEMIN]
```

`scripts/probe/` zu prüfen, wie die CLI Sehen Sie die Werkzeuge MCP von Galeata, mit einem gefälschten Server, der Anrufe protokolliert, ohne die Anwendung zu berühren. Zum Beispiel, ob Codex ruft die Werkzeuge auf, ohne um Erlaubnis zu bitten, und folgt den Anweisungen zur Einhaltung des Plans:

```sh
python3 -I scripts/probe/codex_mcp_probe.py DOSSIER JOURNAL -c 'mcp_servers.galeata.default_tools_approval_mode="approve"' [--task TEXTE] [--instructions TEXTE]
```

Die Browserversion kann nicht auf lokale Dateien zugreifen, ein Terminal ausführen oder einen Dienst verbinden. Es stellt die Schnittstelle mit einem Beispielprojekt vor. Sein Demonstrationsplan wird im Browserspeicher gespeichert, unabhängig von SQLite.

<a id="ressources-et-budgets-mémoire"></a>

## Speicherressourcen und Budgets

Die Schaltfläche Ressourcen in der Statusleiste öffnet das RAM-, CPU- und GPU-Tracking. Die Maßnahme betrifft das Verfahren Galeata und seine derzeitigen Nachkommen, einschließlich WebKit, Agenten, Terminals und Sprachserver. Es wird alle zwei Sekunden während der Panel-Anzeige aktualisiert und dann ausgesetzt, wenn das Fenster ausgeblendet oder das Panel geschlossen ist. Die grafische Historie behält maximal 30 Messungen bei.

RAM ist die Summe der RSS Resident Memoranda: freigegebene Seiten können mehrmals gezählt werden. Die CPU wird durch Differenz von Linux-Metern berechnet, mit 100% für einen Kern; die erste Maßnahme ist nicht verfügbar. Die Tabelle zeigt nicht mehr als hundert Prozesse an, sortiert nach RAM. Losgelöste Prozesse und solche, die Kinder eines anderen Prozesses werden, sind nicht mehr Teil des Perimeters.

GPU-Messungen verwenden DRM-Messgeräte, die in Linux-Dateien verfügbar sind `fdinfo`Duplizierte Deskriptoren desselben Kunden und Peripheriegerätes werden dedupliziert. Aktivität ist eine Summe der GPU-Motorzeiten und kann 100% überschreiten; sie stellt keinen Gesamtprozentsatz der Auslastung der Karte dar. VRAM kann teilweise sein und einige Piloten veröffentlichen keine kompatiblen Zähler. Ein nicht verfügbarer Wert wird explizit angezeigt, niemals durch Null ersetzt. Es wird keine externe Steuerung oder Pilotinstallation ausgelöst.

Jedes Gespräch zielt auf ein Budget von zweihundert Elementen oder vier Millionen im Gedächtnis. Vergangene abgeschlossene Artikel werden erfasst in SQLite vor ihrer Entfernung, dann in Seiten von fünfzig Artikeln durchsuchbar. Laufende Nachrichten, aktive Tools und zu bearbeitende Anfragen werden gespeichert; Dieser Haushalt ist daher flexibel. Ein Speicherfehler hält Originale im Speicher und zeigt eine Warnung an. Eine historische Seite ersetzt die vorherige, um das Konsultationsgedächtnis zu begrenzen. Der lokale Cache kann Text und Bilder enthalten; ein Gespräch explizit schließen löscht seinen Cache nach den aktuellen Schriften. Archive, die durch einen Anwendungsstopp hinterlassen wurden, bleiben in seiner lokalen Basis.

Jedes Terminal erlaubt maximal 64 Kio Ausgabe intransit zu xterm. Bytes werden nach der Verarbeitung bezahlt, dann wird das native Lesen fortgesetzt: Ein gesprächiger Befehl kann sich verlangsamen, anstatt seine Ausgabe im Speicher zu akkumulieren. Terminals bleiben in versteckten Tabs aktiv; der Cursor blinkt nicht mehr. Die ansichten von versteckten gesprächen erhalten keine visuellen updates mehr, ohne agenten oder nachrichtenwarteschlangen zu unterbrechen.

Mit dem gleichen Panel können Sie das automatische Rendering, die Hardware oder die Software auswählen. Software-Rendering kann die CPU-Kosten erhöhen. Skia-Einstellungen werden beim Start angewendet: Folgen Sie der Nachricht zum Neustart Galeata. Der automatische Modus behält die akzeptierte Softwarefalte bei der Wiederherstellung nach dem Absturz. Diese Grenzwerte stellen kein RAM- oder GPU-Gewinnmaß für einen bestimmten Treiber dar; vergleichen Sie die gleichen Szenarien vor und nach der Änderung.

<a id="parcours-des-missions"></a>

## Feldbesichtigungen

Die [Missionsführer](missions.md) beschreibt den aktuellen Kurs, die Endaussage des Piloten, automatische Integration, Konflikte und begrenzte Wiederherstellung. Ein sequentieller pro Conversation Performer ist verfügbar. Die historischen Ergebnisse der oben genannten Tests beweisen nicht allein diese Route installiert; Kontrollen von einem Agenten gemeldet bleiben `agent_reported`.
