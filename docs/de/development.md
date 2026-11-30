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

Version veröffentlichen: align `version` in `package.json`, `src-tauri/tauri.conf.json` und `src-tauri/Cargo.toml`, dann push ein Tag `vX.Y.Z`Workflow `release.yml` Die AppImage und die `.deb` Ubuntu 22.04, teste `install.sh` und der Beginn der Anwendung in den Containern Ubuntu 22.04 und 24.04 Leerzeichen, dann veröffentlichen Sie das Release. von Hand gestartet ()`gh workflow run release.yml`Er tut alles, außer zu veröffentlichen.

Protokollabbindungen von Agenten ()`tests/fixtures/agents/*.jsonl`) werden mit dem CLI installiert und authentifiziert. Das Skript verbraucht ein wenig Kontingent, behält vorhandene Fixtures außer `--force` und entfernt persönliche Pfade, E-Mails, Tools und private Konfiguration:

```sh
node scripts/capture-agent-protocol.mjs --provider claude|codex|all [--scenario basic|plan|question|auto|todo] [--force] [--codex-bin CHEMIN]
```

`scripts/probe/` zu prüfen, wie die CLI Sehen Sie die Werkzeuge MCP von Galeata, mit einem gefälschten Server, der Anrufe protokolliert, ohne die Anwendung zu berühren. Zum Beispiel, ob Codex ruft die Werkzeuge auf, ohne um Erlaubnis zu bitten, und folgt den Anweisungen zur Einhaltung des Plans:

```sh
python3 -I scripts/probe/codex_mcp_probe.py DOSSIER JOURNAL -c 'mcp_servers.galeata.default_tools_approval_mode="approve"' [--task TEXTE] [--instructions TEXTE]
```

Die Browserversion kann nicht auf lokale Dateien zugreifen, ein Terminal ausführen oder einen Dienst verbinden. Es stellt die Schnittstelle mit einem Beispielprojekt vor. Sein Demonstrationsplan wird im Browserspeicher gespeichert, unabhängig von SQLite.
