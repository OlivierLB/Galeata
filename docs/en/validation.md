[English](validation.md) · [Français](../fr/validation.md) · [Español](../es/validation.md) · [Português (Brasil)](../pt-BR/validation.md) · [Deutsch](../de/validation.md)

> Automatically translated from French with Argos Translate. The French version is the editorial source. The application defaults to English; French is available in Preferences.

<a id="état-de-validation--galeata-010"></a>

# Validation status — Galeata 0.1.0

The [CI run for Linux for the consolidated version](https://github.com/OlivierLB/Galeata/actions/runs/45378956521) succeeded. The results below distinguish automated checks from interactive tests still to be performed.

<a id="vérifications-réussies"></a>

## Successful checks

For the native application on Ubuntu 22.04 and the interface on Ubuntu 24.04, using Node 24 and stable Rust:

- Type checking using TypeScript and Vite compilation with official dependencies and Monaco.
- **7 tests written in JavaScript** : domain logic, preview limitations, navigation to a buffer, revision conflicts and isolation of plan mutations.
- **3 Chromium Playwright scenarios** : browsing/search, unavailable providers in preview, plan editing and persistence, keyboard palette and collapsible panel.
- **10 Rust tests** : persistence and atomicity of plan updates and events, revision conflicts, plan validation, confinement of paths and symlinks, and conflicts with external changes.
- These tests also cover transport via MCP, unknown arguments, a temporary repository using Git with Unicode and spaces in its path, staging, diffs, unstaging and directory deletion.
- One test verifies that a subprocess keeping an output stream open cannot block a command indefinitely.
- **5 Python installer tests** : launcher, valid menu entry, Unicode arguments and paths with spaces, reinstallation preserving data and rejection of incorrect packages.
- Clippy, optimized Linux build and Debian package generation.
- Package extraction: presence and executable permissions of Galeata and its bridge MCP ; actual bridge execution with a JSON-RPC response indicating that the IDE is not running.

The npm and Cargo lockfiles come from this run. Rust code was formatted with rustfmt before testing, then reintegrated into the repository. The CI now uses locked dependencies and checks Rust formatting.

<a id="vérifications-locales-complémentaires"></a>

## Additional local checks

- 2026-11-30, extensions MCP : 27 published tools; 102 Rust tests passed in total (101 workspace tests and an additional native scenario under Xvfb/D-Bus), plus formatting and Clippy with warnings denied. The native scenario exercises all 27 tools through the real socket, including four semantic queries using a fixture LSP server. Tests also cover atomic plan batches, handoffs after more than 100 events, conversation isolation and two competing reservations with a single owner. The three other ignored tests remain outside this check's scope. All 90 Node tests, 29 component tests and 76 Playwright scenarios passed, along with TypeScript and Vite. The sharing scenario verifies default denial, publication of an unsaved buffer and revocation. The first browser suite with six workers had two load timeouts and a trace collision due to a parallel launch; the full isolated run with two workers passed without failures. These results remain agent-reported.

- 2026-11-30: formatting, Clippy with warnings denied and 96 Rust workspace tests passed in Docker. The additional native test `native_mcp_socket_exercises_all_tools_and_access_boundaries` passed under isolated Xvfb and D-Bus: JSON-RPC calls over the real Unix socket, effects of all 14 tools on a temporary Git project and SQLite database, persistence, revision conflict without an added event, socket permissions and rejection of prohibited operations or paths. The other three ignored tests (real language servers, native WebKit recovery and throughput measurement) are not part of this check. All nine documentation-link and wiki-generator tests passed. These results are agent-reported, not independently verified by M8ven.

- Headless Firefox rendering at 1,500 × 950, visually inspected.
- The simplified editor is explicitly displayed when Monaco is unavailable.
- Node tests and interface build using locally available tools.
- Local Git history and trees synchronized with the commits published, with SHA verification.
- 2026-11-24: all 14 Python installation tests passed. The actual AppImage and `.deb` were built in Docker (Ubuntu 22.04) and verified by `check-package.mjs`, then the AppImage was installed locally using `install.sh`. `smoke-release.sh` passed on Ubuntu 22.04 and 24.04: installation without administrator privileges, embedded MCP bridge, library resolution and application kept open for 15 seconds on a virtual display. Containers supply basic Linux desktop graphics libraries; GTK, WebKit and FUSE are not preinstalled.
- 2026-11-24: library `galeata-agent-protocol` : 31 Rust tests passed (replaying captured sessions from Claude Code 2.1.331 and Codex 0.172.0, end-to-end transport with a mock CLI, process-group shutdown and failure to start a turn in Codex). Rustfmt, Clippy with warnings denied and the complete workspace test suite passed in Docker. Tests written in JavaScript, frontend compilation and Playwright suite passed, including preserving drafts across tabs and shared view. Resuming Claude was tested with a custom configuration directory.

The local shell network did not allow Git cloning or access to the npm registry. Rust, Cargo and GTK/WebKitGTK development tools were not installed there; runtime libraries were present. The GitHub connector allowed the code to be published and its compilation verified on Linux runners. The desktop application was therefore not launched interactively on this workstation.

<a id="essais-restant-à-effectuer"></a>

## Remaining tests

- Native interactive scenario: open a folder, edit, use the terminal, save, close with modified buffers and restore tabs.
- Actual launch and resumption of Codex and Claude Code ; updating the plan using their connection through MCP, multiple agents and handoffs.
- Secret Service keyring and account connections for GitHub/GitLab, including tokens that have expired, denied access and network outages.
- Workload on large repositories, memory use and startup/search budgets. Planned values remain targets, not measured results.
- Interactive launch on Pop!_OS 22.04 and other Linux distributions; macOS or Windows support is not announced for this release.
- First remote run of the `release.yml` workflow and publication of a GitHub Release. AppImage checks ran locally in Docker.

<a id="reproduire-les-contrôles"></a>

## Reproducing the checks

On 2026-11-25, model selection was verified without an inference request: Claude Code returns its catalog during initialization and confirms `set_model` ; Codex returns its catalog via `model/list`. Protocol tests cover confirmation or rejection on Claude’s side, pagination on Codex, and passing the selected model to `turn/start`. Playwright scenarios verify provider-specific lists and preservation of each conversation's selection.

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

Linux prerequisites are detailed in the README. The package is available in workflow artifacts; this does not constitute a stable release.


<a id="composants-react"></a>

### React components

`npm run test:components` runs Vitest with jsdom and Testing Library. This suite is also included in `npm test`.
`ChoicePicker` and `ChoiceGroup` are shared across models, modes and preferences.
Isolated tests cover selection, disabled state, closing, focus and keyboard navigation.
Playwright tests retain the checks for conversation connections, persistence and workflows.
A component test does not replace native visual validation or end-to-end functional scenarios.

<a id="parcours-des-missions"></a>

## Mission workflow

The [mission guide](missions.md) describes the current workflow, explicit completion by the pilot, automatic integration, conflicts and bounded recovery. One sequential executor per conversation is available. The historical test results above do not by themselves validate this workflow in an installed app. Checks reported by agents remain `agent_reported`.


<a id="signaux-locaux-bilan-et-mémoire-projet"></a>

## Local signals, verification summary and project memory

The conversation displays a signal after three explicit failures of a command with the same label among the last 64 loaded items of the current request, resetting after an observed change. A successful run resets that command's counter. After these failures, six reads or searches with the same label and matching output ending also trigger an indicative signal; an observed file change resets that counter. This signal does not establish a lack of functional progress. It does not detect semantic loops or renamed commands. Dismissing it only affects the current view. At most one bounded diagnostic request can be sent from this view, on explicit action and when the agent is available. Normal tasks do not require additional model calls.

The optional summary shows only recognized test, build or check commands from the current request with available output. It includes neither the assistant's response nor overall project artifacts. Output remains agent-reported, with no independent verification. If no check is recognized, no summary is shown. No integration state is inferred.


Project memory works in the background. The Memory button, to the right of the count of subagents, opens a read-only view and loads notes when opened. The pilot can record a durable decision during a normal turn. Galeata selects up to four relevant notes and limits their combined size. The repository instructions and the current request take precedence. Older notes remain stored with their original status.

<a id="diagnostic-de-latence-des-missions"></a>

### Mission latency analysis

Code inspection shows four scans during preparation (initial source, two copies and final source), including content hashing. They preserve consistency despite concurrent changes. Incremental text events are excluded from runtime persistence. The mission view batches notifications for 150 ms. Incremental content fragments alone no longer trigger status notifications or associated status rereads; they remain displayed through the conversation stream. Startup and model switches await provider confirmations with bounded timeouts. The available catalog of a reused executor now avoids another request and its maximum two-second wait. A Python proxy scan and hash of this copy (929 files, 23.2 MB) took 767, 292 and 81 ms, affected by disk caching; it measures neither Rust preparation nor end-to-end latency. No real time savings have been measured yet. Pricing and capability do not establish latency: a cost policy can change overall duration and must be evaluated using comparable tasks. Pilot/executor handoffs and context duplication remain possible costs, without comparative measurements here. Integration checks and permissions are preserved.

Local installation from private copy without Git metadata uses ID `snapshot` calculated from the fingerprint of the `.deb`. This identifier describes the built package and does not claim to identify its source commit .
