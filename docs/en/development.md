[English](development.md) · [Français](../fr/development.md) · [Español](../es/development.md) · [Português (Brasil)](../pt-BR/development.md) · [Deutsch](../de/development.md)

> Automatically translated from French with Argos Translate. The French version is the editorial source. The application defaults to English; French is available in Preferences.

<a id="développer-et-compiler"></a>

# Develop and compile

Prerequisites: Node.js 24+, Rust stable with Cargo, Git, ripgrep and the Linux dependencies of Tauri 2. Under Ubuntu/Debian:

```sh
sudo apt-get update
sudo apt-get install build-essential pkg-config libwebkit2gtk-4.1-dev libgtk-3-dev libssl-dev libdbus-1-dev libayatana-appindicator3-dev librsvg2-dev ripgrep
```

Install Rust from its official installer if necessary, then:

```sh
git clone https://github.com/OlivierLB/Galeata.git
cd Galeata
npm ci
npm run doctor
npm run desktop
```

`npm run desktop` compiles interface and gateway MCPThen launch Tauri with Quick. No account Galeata is necessary. Codex and Claude Code are optional: install them and authenticate them separately to use here.

```sh
npm run dev       # Aperçu navigateur, données d’exemple explicitement identifiées
npm run build     # Vérification TypeScript et compilation de l’interface
npm test          # Tests du domaine et de l’aperçu (Node 24)
npm run test:ui   # Parcours Playwright, après npx playwright install chromium
cargo test --locked --manifest-path src-tauri/Cargo.toml
npm run package  # Compilation et paquets Linux .deb / AppImage
```

Publish version: align `version` in `package.json`, `src-tauri/tauri.conf.json` and `src-tauri/Cargo.toml`, then push a tag `vX.Y.Z`. Workflow `release.yml` built the AppImage and the `.deb` on Ubuntu 22.04, teste `install.sh` and the start of application in containers Ubuntu 22.04 and 24.04 blanks, then publish the Release. Hand-launched (`gh workflow run release.yml`), he does everything but publish.

Protocol fixings of agents (`tests/fixtures/agents/*.jsonl`) are regenerated with the CLI installed and authenticated. The script consumes a bit of quota, retains existing fixtures except `--force` and removes personal paths, emails, tools and private configuration:

```sh
node scripts/capture-agent-protocol.mjs --provider claude|codex|all [--scenario basic|plan|question|auto|todo] [--force] [--codex-bin CHEMIN]
```

`scripts/probe/` check how the CLI see the tools MCP of the Galeata, with a fake server that logs calls, without touching the application. For example, whether Codex calls the tools without requesting permission and follows the instructions for keeping the plan:

```sh
python3 -I scripts/probe/codex_mcp_probe.py DOSSIER JOURNAL -c 'mcp_servers.galeata.default_tools_approval_mode="approve"' [--task TEXTE] [--instructions TEXTE]
```

The browser version cannot access local files, run a terminal, or connect a service. It presents the interface with an example project. Its demonstration plan is kept in the browser storage, regardless of SQLite.

<a id="ressources-et-budgets-mémoire"></a>

## Memory resources and budgets

The Resources button in the status bar opens the RAM, CPU and GPU tracking. The measure concerns the process Galeata and its current descendants, including WebKit, agents, terminals and language servers. It is updated every two seconds during the panel display and then suspended when the window is hidden or the panel closed. The graphic history retains a maximum of 30 measurements.

RAM is the sum of the RSS Resident Memoranda: shared pages can be counted several times. The CPU is calculated by difference of Linux meters, with 100% for a core; the first measure is unavailable. The table displays no more than one hundred processes, sorted by RAM. Detached processes and those that become children of another process are no longer part of the perimeter.

GPU measurements use DRM meters available in Linux files `fdinfo`. Duplicated descriptors of the same customer and peripheral are deduplicated. Activity is a sum of GPU engine times and may exceed 100%; it does not represent an overall percentage of occupancy of the map. VRAM may be partial and some pilots do not publish compatible meters. An unavailable value is displayed explicitly, never replaced by zero. No external control or pilot installation is triggered.

Each conversation targets a budget of two hundred items or four Mio estimated in memory. Past completed items are recorded in SQLite before their removal, then searchable in pages of fifty items. Ongoing messages, active tools and requests to be processed are retained; This budget is therefore flexible. A storage failure keeps originals in memory and displays a warning. A historical page replaces the previous one to limit the consultation memory. The local cache may contain text and images; explicitly close a conversation deletes its cache after the current writings. Archives left by an application stop remain in its local base.

Each terminal allows a maximum of 64 Kio of output in transit to xterm. Bytes are paid after processing, then the native reading resumes: a chatty command can slow down rather than accumulate its output in memory. Terminals remain active in hidden tabs; the cursor stops flashing. The views of hidden conversations cease to receive visual updates, without interrupting agents or message queues.

The same panel allows you to choose the automatic rendering, hardware or software. Software rendering can increase the CPU cost. Skia settings are applied on startup: follow the message to restart Galeata. The automatic mode retains the accepted software fold when recovering after crashing. These limits do not constitute a RAM or GPU gain measure on a given driver; compare the same scenarios before and after modification.

<a id="parcours-des-missions"></a>

## Field visits

The [mission guide](missions.md) describes the current course, the end statement by the pilot, automatic integration, conflicts and limited recovery. A sequential per conversation performer is available. The historical results of the above tests do not alone prove this route installed; controls reported by an agent remain `agent_reported`.
