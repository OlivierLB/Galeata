[English](development.md) · [Français](../fr/development.md) · [Español](../es/development.md) · [Português (Brasil)](../pt-BR/development.md) · [Deutsch](../de/development.md)

> Automatically translated from French with Argos Translate. The French version is the editorial source. The application defaults to English; French is available in Preferences.

<a id="développer-et-compiler"></a>

# Development and build

Prerequisites: Node.js 24+, stable Rust with Cargo, Git, ripgrep and Tauri 2 Linux dependencies. On Ubuntu/Debian:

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

`npm run desktop` builds the interface and bridge for MCP, then launches Tauri with Vite. No account with Galeata is required. Codex and Claude Code are optional: install and authenticate them separately to use them here.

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

Development port for Apple Silicon only. Requires macOS 13 or later, Xcode command-line tools, Homebrew, Node.js 24+, stable Rust, Git and ripgrep.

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

Install and authenticate Codex and Claude Code separately. Galeata discovers their executables in the `PATH` and the usual user tool and Homebrew locations. Tokens are stored only in the system keychain (`Apple Keychain`).

CI must verify that the application and the `MCP` bridge target `arm64`. On the M2, test launching from Finder and Terminal. Verify the editor, Git, terminal, agents, isolated integration and session resumption. Public distribution, Apple code signing and notarization are out of scope.

Linux GPU counters and software-rendering selection are unavailable on macOS. Process counters are partial. If WKWebView stops, recovery requires confirmation before stopping activities and reloading the interface.

<a id="cycle-de-publication"></a>

## Publication cycle

The release cycle is enforced by `branch-policy.yml`, in accordance with [PR #66](https://github.com/OlivierLB/Galeata/pull/66), [#68](https://github.com/OlivierLB/Galeata/pull/68) and [#69](https://github.com/OlivierLB/Galeata/pull/69). The tag defines the version, even if binaries are not yet published.

1. Before the first tag `vX.Y.Z`, PRs target `main`. Afterwards, contributions target the branch `release/X.Y.Z` with the lowest version greater than the latest tag. The branches for development start from that branch for release preparation. Only this branch of the repository official project may target `main`.
2. Merge all planned contributions into the branch for release preparation, including private-copy results integrated by the mission pilot. Align the version in `package.json`, the root of `package-lock.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml` and the application entry in `src-tauri/Cargo.lock`. The internal library keeps its own version number.
3. Regenerate the four languages from `docs/fr/`, then run the checks in `CLAUDE.md`, including local installation. Open the release preparation PR against `main` using the template from the repository and wait for required checks to pass. Branch protections include `frontend`, `native` and `branch-policy` ; do not bypass them.
4. Merge that PR, then verify that the commit to be published is on `main`, includes all planned contributions and has the expected version. Create and push the tag `vX.Y.Z` on that commit after integration, never on a private copy or incomplete state. Do not move an existing tag.
5. The workflow `release.yml` checks the version and whether the commit belongs to `main`, builds the AppImage and the `.deb` on Ubuntu 22.04, then tests installation and startup on Ubuntu 22.04 and 24.04. The crash relay must be configured for tag-based publishing. After the checks, the workflow publishes the packages, `VERSION`, `SHA256SUMS` and provenance attestations. Verify that the workflow succeeded and all four release files exist. A tag alone does not prove a successful release.
6. The workflow `release-branch-cleanup.yml` removes the branch corresponding to the tag only if all its commits are preserved in the tag and the tagged commit belongs to `main`. It rejects a branch modified during verification. Deletion is triggered by the tag, regardless of whether publishing succeeds. If publishing fails, keep the tag and diagnose the workflow before trying again.
7. For the next cycle, explicitly select the next version and create its branch for release preparation from `main` and update all four targets in `.github/dependabot.yml` to that branch through a PR. The next version is not inferred automatically. Verify the targets of new contributions and dependency updates.

A dry run without publishing is possible using `gh workflow run release.yml --ref release/X.Y.Z` : the build and startup tests run without creating a release. After publishing, also check the wiki and public website workflows; see the [publication guide](publication.md).

Agent protocol fixtures (`tests/fixtures/agents/*.jsonl`) can be regenerated with the CLI installed and authenticated. The script uses some quota, preserves existing fixtures unless invoked with `--force` and removes personal paths, email addresses, tools and private configuration:

```sh
node scripts/capture-agent-protocol.mjs --provider claude|codex|all [--scenario basic|plan|question|auto|todo] [--force] [--codex-bin CHEMIN]
```

`scripts/probe/` checks how the CLI see tools from MCP on Galeata, using a mock server that logs calls without interacting with the application. For example, to determine whether Codex calls tools without requesting permission and follows the plan-maintenance instruction:

```sh
python3 -I scripts/probe/codex_mcp_probe.py DOSSIER JOURNAL -c 'mcp_servers.galeata.default_tools_approval_mode="approve"' [--task TEXTE] [--instructions TEXTE]
```

The browser version cannot access local files, run a terminal or connect a service. It shows the interface using an example project. Its demo plan is stored in the browser independently of SQLite.

<a id="ressources-et-budgets-mémoire"></a>

## Resource monitoring and memory budgets

The Resources button in the status bar opens RAM, CPU and GPU monitoring. It measures the process running Galeata and its current descendants, including WebKit, agents, terminals and language servers. Measurements update every two seconds while the panel is visible and pause when the window is hidden or the panel is closed. The chart retains up to 30 measurements.

RAM is the sum of RSS (resident set size); shared pages may be counted multiple times. CPU usage is calculated from changes in Linux counters, with 100% representing one core. The first reading is unavailable. The table shows up to 100 processes, sorted by RAM. Detached processes and processes reparented to another process are no longer included.

GPU measurements use DRM counters available in Linux files `fdinfo`. Duplicate descriptors for the same client and device are deduplicated. Activity is the sum of GPU engine times and may exceed 100%; it does not represent overall GPU utilization. VRAM readings may be partial, and some drivers expose no compatible counters. Unavailable values are shown explicitly, never as zero. No external commands are run and no drivers are installed.

Each conversation targets a memory budget of 200 items or an estimated 4 MiB. Older completed items are stored in SQLite before eviction, then available in pages of 50 items. In-progress messages, active tools and pending requests are retained, making this a soft limit. Storage failures keep the originals in memory and display a warning. A history page replaces the previous one to limit memory use. The local cache may contain text and images. Explicitly closing a conversation deletes its cache after pending writes complete. Archives left after application shutdown remain in the local database.

Each terminal allows at most 64 KiB of output in flight to xterm. Bytes are acknowledged after processing, then native reads resume: a chatty command may slow down rather than accumulate output in memory. Terminals stay active in hidden tabs; the cursor stops blinking. Hidden conversation views stop receiving visual updates without interrupting agents or message queues.

The same panel offers automatic, hardware or software rendering. Software rendering may increase CPU load. Skia settings apply on startup; follow the prompt to restart Galeata. Automatic mode preserves the software fallback accepted during crash recovery. These limits are not measurements of RAM or GPU savings for a given driver. Compare identical scenarios before and after the change.

<a id="parcours-des-missions"></a>

## Mission workflow

The [mission guide](missions.md) describes the current workflow, explicit completion by the pilot, automatic integration, conflicts and bounded recovery. One sequential executor per conversation is available. The historical test results above do not by themselves validate this workflow in an installed app. Checks reported by agents remain `agent_reported`.
