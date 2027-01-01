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

<a id="macos-apple-silicon-développement"></a>

## macOS Apple Silicon (development)

Development port on Apple Silicon only. Prerequisites: macOS 13 minimum, Xcode tools, Homebrew, Node.js 24+, Rust stable, Git and ripgrep.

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

Install and authenticate Codex and Claude Code separately. The binaries are searched in the `PATH` and the usual locations of the user tools and Homebrew. Storage of tokens : `Apple Keychain` Only.

The CI must check the application and the bridge `MCP` native (`arm64`). On the M2, test start from Finder and Terminal. Check the editor, Git, terminal, agents, isolated integration and resuming sessions. Public distribution, signature and notarization Apple: Off the perimeter.

Linux GPU counters and the choice of software rendering are not available under macOS. Process meters are partial. After stopping WKWebView, recovery requires confirmation before stopping activities and reloading the interface.

<a id="cycle-de-publication"></a>

## Publication cycle

The cycle is applied by `branch-policy.yml`, according to the decisions of [PR #66](https://github.com/OlivierLB/Galeata/pull/66), [#68](https://github.com/OlivierLB/Galeata/pull/68) and [#69](https://github.com/OlivierLB/Galeata/pull/69). The presence of the tag defines the version, even if the binaries are not yet published.

1. Before the first tag `vX.Y.Z`, PR targets `main`. The contributions then target the branch `release/X.Y.Z` smaller version higher than the last tag. The branches from this branch preparation. Only this branch of the repository official may target `main`.
2. Integrate all planned contributions into the branch preparation, including results of private copies via the mission pilot. Align the version in `package.json`, the root of `package-lock.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml` and entry of the application in `src-tauri/Cargo.lock`. The internal library keeps its own version number.
3. Regenerating the four languages since `docs/fr/`, and then perform the `CLAUDE.md`, including local installation. Open PR preparation to `main` with the model of the repository and wait until the required controls are passed. Protections include: `frontend`, `native` and `branch-policy` ; Don't bypass them.
4. Merge this PR, then check that the commit to be published is on `main`contains all expected contributions and the expected version. Create and push tag `vX.Y.Z` on commit integrated, never on a private copy or incomplete status. Do not move an existing tag.
5. Workflow `release.yml` checks version and membership to `main`, built the AppImage and the `.deb` on Ubuntu 22.04, then test the installation and start on Ubuntu 22.04 and 24.04. The crash relay must be configured for a tag publication. After these checks, he publishes the packages, `VERSION`, `SHA256SUMS` and certificates of provenance. Check the workflow success and the four Release files; creating the tag alone does not prove a successful publication.
6. Workflow `release-branch-cleanup.yml` remove the branch corresponding to the tag only if all its commits are kept in the tag and if this tag belongs to `main`. He refuses a branch modified during verification. The deletion is triggered by tag, regardless of the success of the publication; in case of failure, keep the tag and diagnose the workflow before restarting.
7. For the next cycle, explicitly choose the next version, create its branch of preparation since `main` and update the four `.github/dependabot.yml` to this branch by a PR. The next number is not automatically deducted. Check for new contributions and dependencies updates.

Repetition without publication is possible with `gh workflow run release.yml --ref release/X.Y.Z` : compilation and boot tests run, without creating Release. After publication, check also the workflows of the wiki and public website; see [publication guide](publication.md).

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

The same panel allows you to choose the automatic rendering, hardware or software. Software rendering can increase the CPU cost. Skia settings are applied at startup: follow the message to restart Galeata. The automatic mode retains the accepted software fold when recovering after crashing. These limits do not constitute a RAM or GPU gain measure on a given driver; compare the same scenarios before and after modification.

<a id="parcours-des-missions"></a>

## Field visits

The [mission guide](missions.md) describes the current course, the end statement by the pilot, automatic integration, conflicts and limited recovery. A sequential per conversation performer is available. The historical results of the above tests do not alone prove this route installed; controls reported by an agent remain `agent_reported`.
