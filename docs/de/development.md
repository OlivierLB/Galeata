[English](../en/development.md) · [Français](../fr/development.md) · [Español](../es/development.md) · [Português (Brasil)](../pt-BR/development.md) · [Deutsch](development.md)

> Automatisch mit Argos Translate übersetzt. Die französische Fassung ist die redaktionelle Quelle. Die Anwendung startet auf Englisch; die Sprache lässt sich in den Einstellungen ändern.

<a id="développer-et-compiler"></a>

# Entwicklung und Build

Voraussetzungen: Node.js 24+, stabiles Rust mit Cargo, Git, ripgrep und die Linux-Abhängigkeiten von Tauri 2. Unter Ubuntu/Debian:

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

`npm run desktop` erstellt die Oberfläche und die Bridge für MCP und startet dann Tauri mit Vite. Ein Konto bei Galeata ist nicht erforderlich. Codex und Claude Code sind optional: Installieren Sie diese separat und authentifizieren Sie sich, um sie hier zu nutzen.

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

Entwicklungsport ausschließlich für Apple Silicon. Erfordert macOS 13 oder neuer, Xcode-Kommandozeilenwerkzeuge, Homebrew, Node.js 24+, stabiles Rust, Git und ripgrep.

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

Installiere und authentifiziere Codex und Claude Code getrennt. Galeata sucht die ausführbaren Dateien im `PATH` und an den üblichen Speicherorten der Benutzerwerkzeuge und von Homebrew. Tokens werden ausschließlich im Systemschlüsselbund gespeichert (`Apple Keychain`).

Die CI muss die Architektur der Anwendung und der `MCP` Bridge prüfen: `arm64`. Teste auf dem M2 den Start über Finder und Terminal. Prüfe Editor, Git, Terminal, Agenten, isolierte Integration und Wiederaufnahme von Sitzungen. Öffentliche Verteilung, Apple-Codesignierung und Notarisierung gehören nicht zum Umfang.

Linux-GPU-Zähler und die Auswahl des Software-Renderings sind unter macOS nicht verfügbar. Prozesszähler sind teilweise verfügbar. Wenn WKWebView stoppt, ist vor dem Stoppen von Aktivitäten und Neuladen der Oberfläche eine Bestätigung erforderlich.

<a id="cycle-de-publication"></a>

## Veröffentlichungszyklus

Der Release-Zyklus wird durch `branch-policy.yml`entsprechend [PR #66](https://github.com/OlivierLB/Galeata/pull/66), [#68](https://github.com/OlivierLB/Galeata/pull/68) und [#69](https://github.com/OlivierLB/Galeata/pull/69)durchgesetzt. Der Tag legt die Version fest, auch wenn Binärdateien noch nicht veröffentlicht sind.

1. Vor dem ersten Tag `vX.Y.Z`, PRs richten sich an `main`. Danach zielen Beiträge auf den Branch `release/X.Y.Z` mit der niedrigsten Version oberhalb des letzten Tags. Die Branches für die Entwicklung gehen von diesem Branch zur Release-Vorbereitung aus. Nur dieser Branch von Repository des offiziellen Projekts darf auf `main`.
2. Führen Sie alle geplanten Beiträge in den Branch zur Release-Vorbereitung zusammen, einschließlich vom Missionspiloten integrierter Ergebnisse privater Kopien. Gleichen Sie die Version in `package.json`Die Wurzel von `package-lock.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml` und den Anwendungseintrag in `src-tauri/Cargo.lock`Die interne Bibliothek behält ihre eigene Versionsnummer.
3. Erzeugen Sie die vier Übersetzungen aus `docs/fr/`neu und führen die Prüfungen in `CLAUDE.md`durch, einschließlich lokaler Installation. Öffnen Sie den PR zur Release-Vorbereitung gegen `main` mit der Vorlage aus dem Repository und warten Sie auf erfolgreiche Pflichtprüfungen. Der Branch-Schutz umfasst `frontend`, `native` und `branch-policy` ; umgehen Sie diese nicht.
4. Führen Sie diesen PR zusammen und prüfen Sie, dass der commit zu veröffentlichen ist am `main`alle geplanten Beiträge und die erwartete Version enthält. Erstellen und push den Tag `vX.Y.Z` auf diesem commit nach der Integration, niemals auf einer privaten Kopie oder in einem unvollständigen Zustand. Verschieben Sie keinen vorhandenen Tag.
5. Der Workflow `release.yml` prüft die Version und ob der commit zu `main`gehört, erstellt AppImage und `.deb` unter Ubuntu 22.04 und testet Installation und Start unter Ubuntu 22.04 und 24.04. Für Tag-basierte Veröffentlichungen muss das Absturzbericht-Relay konfiguriert sein. Nach den Prüfungen veröffentlicht der Workflow die Pakete, `VERSION`, `SHA256SUMS` und Herkunftsnachweise. Prüfen Sie den Erfolg des Workflows und das Vorhandensein aller vier Release-Dateien. Ein Tag allein belegt kein erfolgreiches Release.
6. Der Workflow `release-branch-cleanup.yml` entfernt den Branch dem Tag nur entspricht, wenn alle commits bleiben im Tag und dem markierten commit zu `main`erhalten. Er lehnt einen Branch ab, der während der Prüfung geändert wurde. Die Löschung wird vom Tag ausgelöst, unabhängig vom Veröffentlichungserfolg. Falls die Veröffentlichung scheitert, behalten Sie den Tag und untersuchen den Workflow vor einem neuen Versuch.
7. Wählen Sie für den nächsten Zyklus ausdrücklich die nächste Version und erstellen Sie ihren Branch zur Release-Vorbereitung aus `main` und aktualisieren Sie alle vier Ziele in `.github/dependabot.yml` auf diesen Branch über einen PR. Die nächste Version wird nicht automatisch abgeleitet. Prüfen Sie die Zielzweige neuer Beiträge und Abhängigkeitsupdates.

Ein Probelauf ohne Veröffentlichung ist möglich über `gh workflow run release.yml --ref release/X.Y.Z` : Build und Starttests laufen ohne Erstellung eines Releases. Prüfen Sie nach der Veröffentlichung auch die Workflows für Wiki und öffentliche Website; siehe [Veröffentlichungsleitfaden](publication.md).

Agentenprotokoll-Fixtures (`tests/fixtures/agents/*.jsonl`) können mit den CLI neu erzeugt werden, wenn diese installiert und authentifiziert sind. Das Skript verbraucht etwas Kontingent, behält bestehende Fixtures außer bei Aufruf mit `--force` und entfernt persönliche Pfade, E-Mail-Adressen, Werkzeuge und private Konfiguration:

```sh
node scripts/capture-agent-protocol.mjs --provider claude|codex|all [--scenario basic|plan|question|auto|todo] [--force] [--codex-bin CHEMIN]
```

`scripts/probe/` prüft, wie die CLI Werkzeuge von MCP am Galeata sehen, mit einem Mock-Server, der Aufrufe protokolliert, ohne mit der Anwendung zu interagieren. Um beispielsweise festzustellen, ob Codex Werkzeuge ohne Berechtigungsanfrage aufruft und die Anweisung zur Planpflege befolgt:

```sh
python3 -I scripts/probe/codex_mcp_probe.py DOSSIER JOURNAL -c 'mcp_servers.galeata.default_tools_approval_mode="approve"' [--task TEXTE] [--instructions TEXTE]
```

Die Browserversion kann weder lokale Dateien lesen noch ein Terminal starten oder einen Dienst verbinden. Sie zeigt die Oberfläche anhand eines Beispielprojekts. Der Demo-Plan wird unabhängig von SQLite.

<a id="ressources-et-budgets-mémoire"></a>

## Ressourcenüberwachung und Speicherbudgets

Der Ressourcen-Button in der Statusleiste öffnet die Überwachung von RAM, CPU und GPU. Er misst den Prozess von Galeata und seine aktuellen Nachfolger einschließlich WebKit, Agenten, Terminals und Sprachservern. Die Messwerte werden bei sichtbarem Bereich alle zwei Sekunden aktualisiert und pausieren bei ausgeblendetem Fenster oder geschlossenem Bereich. Das Diagramm speichert höchstens 30 Messungen.

RAM ist die Summe des RSS (resident set size); gemeinsam genutzte Seiten können mehrfach gezählt werden. Die CPU-Nutzung wird aus Änderungen von Linux-Zählern berechnet, wobei 100 % einem Kern entsprechen. Der erste Messwert ist nicht verfügbar. Die Tabelle zeigt bis zu 100 Prozesse, nach RAM sortiert. Abgelöste Prozesse und Prozesse, die einem anderen Prozess zugeordnet wurden, werden nicht mehr erfasst.

GPU-Messungen nutzen DRM-Zähler aus Linux-Dateien `fdinfo`. Doppelte Deskriptoren desselben Clients und Geräts werden dedupliziert. Aktivität ist die Summe der Laufzeiten der GPU-Engines und kann 100 % überschreiten; sie steht nicht für die Gesamtauslastung der GPU. VRAM-Messwerte können unvollständig sein; manche Treiber liefern keine kompatiblen Zähler. Nicht verfügbare Werte werden ausdrücklich als solche angezeigt, niemals als Null. Es werden weder externe Befehle ausgeführt noch Treiber installiert.

Pro Gespräch wird ein Speicherbudget von 200 Elementen oder geschätzten 4 MiB angestrebt. Ältere abgeschlossene Elemente werden in SQLite gespeichert, bevor sie aus dem Speicher entfernt werden, und sind dann seitenweise mit je 50 Elementen verfügbar. Laufende Nachrichten, aktive Werkzeuge und ausstehende Anfragen bleiben erhalten; die Grenze ist daher flexibel. Bei Speicherfehlern bleiben die Originale im RAM und eine Warnung erscheint. Eine Verlaufsseite ersetzt die vorherige, um den Speicherbedarf zu begrenzen. Der lokale Cache kann Texte und Bilder enthalten. Beim expliziten Schließen eines Gesprächs wird dessen Cache nach Abschluss ausstehender Schreibvorgänge gelöscht. Archive, die nach Beenden der Anwendung zurückbleiben, verbleiben in der lokalen Datenbank.

Jedes Terminal erlaubt höchstens 64 KiB ausstehende Ausgabe an xterm. Bytes werden nach Verarbeitung bestätigt, dann werden native Lesevorgänge fortgesetzt. Ein Befehl mit viel Ausgabe kann dadurch langsamer werden, statt Ausgabe im Speicher anzuhäufen. Terminals bleiben in versteckten Tabs aktiv; der Cursor blinkt nicht mehr. Versteckte Gesprächsansichten erhalten keine visuellen Aktualisierungen mehr, ohne Agenten oder Nachrichtenwarteschlangen zu unterbrechen.

Derselbe Bereich bietet automatisches, Hardware- oder Software-Rendering. Software-Rendering kann die CPU-Last erhöhen. Skia-Einstellungen gelten beim Start; folgen Sie der Aufforderung zum Neustart von Galeata. Der automatische Modus behält den bei Absturzwiederherstellung akzeptierten Software-Fallback bei. Diese Grenzen sind keine Messungen von RAM- oder GPU-Einsparungen bei einem bestimmten Treiber. Vergleichen Sie identische Szenarien vor und nach der Änderung.

<a id="parcours-des-missions"></a>

## Missionsablauf

Die [Missionsleitfaden](missions.md) beschreibt den aktuellen Ablauf, die ausdrückliche Abschlusserklärung des Piloten, automatische Integration, Konflikte und begrenzte Wiederaufnahme. Pro Gespräch steht ein sequenziell arbeitender ausführender Agent zur Verfügung. Die historischen Testergebnisse oben belegen diesen Ablauf in einer installierten Anwendung nicht; von Agenten gemeldete Prüfungen bleiben `agent_reported`.
