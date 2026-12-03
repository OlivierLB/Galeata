[English](validation.md) · [Français](../fr/validation.md) · [Español](../es/validation.md) · [Português (Brasil)](../pt-BR/validation.md) · [Deutsch](../de/validation.md)

> Automatically translated from French with Argos Translate. The French version is the editorial source. The application defaults to English; French is available in Preferences.

<a id="état-de-validation--galeata-010"></a>

# Validation status — Galeata 0.1.0

The [CI Linux of the consolidated version](https://github.com/OlivierLB/Galeata/actions/runs/45378956521) did it. The results below distinguish the automatic controls from the remaining interactive tests.

<a id="vérifications-réussies"></a>

## Successful checks

For native on Ubuntu 22.04 and interface on Ubuntu 24.04, with Node 24 and Rust stable:

- Verification TypeScript and Quick compilation with official dependencies and Monaco.
- **7 tests JavaScript** : domain, preview limits, browsing to a buffer, revision conflicts and isolation of plan changes.
- **3 course Playwright Chromium** : exploration/research, suppliers not available in overview, modification and persistence of the plan, keyboard palette and foldable panel.
- **10 Rust tests** : persistence and atomicity plan/event, revision conflict, plan validation, containment of paths and symbolic links, conflict with external modification.
- These tests also cover transport MCPthe unknown arguments, the repository Temporary Git with Unicode path and space, the staging, diffs, unindexing and deleting a folder.
- A test checks that a subprocess keeping an open output does not indefinitely block a command.
- **5 Python tests of installer** : launcher, valid menu entry, Unicode arguments and paths with spaces, reinstallation maintaining data and refusal of incorrect packages.
- Clippy, optimized Linux compilation and Debian package generation.
- Package Extraction: Executable Presence and Permissions of Galeata and its bridge MCP ; actual bridge execution and JSON-RPC response indicating the absence of IDE.

The lockfiles npm and Cargo come from this execution. The Rust code was formatted with rustfmt before testing and then re-integrated into the repository. The CI Now uses locked dependencies and controls the Rust format.

<a id="vérifications-locales-complémentaires"></a>

## Additional local audits

- 2026-11-30, extensions MCP : 27 published tools, with 102 Rust tests passed in total (101 in the workspace and an additional native course under Xvfb/D-Bus), formatting and Clippy with warnings refused. The native path exercises the 27 tools via the real socket, including the four semantic queries with a server LSP fixture. The tests also cover plan lots without partial writing, handoffs after more than 100 events, isolation of conversations and two competing reservations with one owner. The other three ignored tests remain out of this control. The 90 Node tests, 29 component tests and 76 Playwright courses pass, as well as TypeScript and hurry. The sharing path checks the default refusal, the publication of an unregistered buffer and revocation. The first browser suite with six workers had two loading delays and a trace collision due to a parallel launch; the complete passage isolated with two workers succeeds without failure. These results remain reported by the agent.

- 2026-11-30: formatting, Clippy with rejected warnings and 96 Rust workspace tests passed in Docker. The additional native test `native_mcp_socket_exercises_all_tools_and_access_boundaries` succeeds under Xvfb and D-Bus isolated: JSON-RPC calls to the real Unix socket, effects of the 14 tools on a Git project and a base SQLite temporary, persistence, revision conflict without added event, socket permissions and refusal of prohibited operations or routes. The other three ignored tests (real language servers, native WebKit recovery and flow measurement) are not performed by this control. The nine tests of the documentary links and the wiki generator succeed. These results are reported by the agent; they do not constitute an independent verification of M8ven.

- Made Firefox headless to 1,500 × 950, inspected visually.
- Simplified editor explicitly displayed when Monaco is not available.
- Node tests and compilation of interface with locally available tools.
- History and local Git trees synchronized with the commits by controlling their SHAs.
- 2026-11-24: 14 Python installation tests pass. The `.deb` actual were built in Docker (Ubuntu 22.04) and verified by `check-package.mjs`, then the AppImage was installed locally with `install.sh`. `smoke-release.sh` passes on Ubuntu 22.04 and 24.04: installation without administrator rights, gateway MCP embedded, library resolution and application kept open 15 seconds under virtual screen. Containers provide the basic graphics libraries of a Linux desktop; GTK, WebKit and FUSE are not pre-installed.
- 2026-11-24: Library `galeata-agent-protocol` 31 Rust tests pass (sessions scheduled) Claude Code 2.1.331 and Codex 0.172.0 captured, transported from end to end with false CLI, process group shutdown and start failure of a turn Codex). Rustfmt, Clippy with rejected warnings and complete workspace tests go through Docker. Tests JavaScript, validated front compilation and Playwright suite, including conserving drafts between tabs and shared view; Claude resume tested with a custom configuration folder.

The local shell network did not allow Git cloning or access to the npm registry; Rust, Cargo and GTK/WebKitGTK development tools were not installed; libraries necessary for execution are present. The connector GitHub published the code and checked its compilation on Linux runners. The office application was therefore not launched interactively on this post.

<a id="essais-restant-à-effectuer"></a>

## Tests still to be carried out

- Native interactive path: folder opening, editing, terminal, backup, closing with modified buffers and tab restoration.
- Real launch and recovery of Codex and Claude Code ; plan update via connection MCP, several agents and handoffs.
- Secret Service Box and Account Connections GitHub/GitLabincluding tokens access denied and network unavailability.
- Charge on bulk repositories, memory and start/search budgets. The values of the plan remain objectives, not measures obtained.
- Interactive launch on Pop!_OS 22.04 and other Linux distributions; no macOS or Windows support announced for this version.
- First remote passage from workflow `release.yml` and publication of GitHub Release. The AppImage controls were executed locally in Docker.

<a id="reproduire-les-contrôles"></a>

## Reproducing controls

On 2026-11-25, the choice of the model was checked without inference request: Claude Code returns its catalog upon initialization and confirms `set_model` ; Codex returns its catalogue via `model/list`. The protocol tests cover confirmation or refusal side Claude, pagination side Codex, and transmission of the chosen model to `turn/start`. The Playwright courses check the specific lists of each provider and the retention of the choice by conversation.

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

The Linux prerequisites are detailed in README. The package is available in workflow artifacts, without constituting a stable release publication.


<a id="composants-react"></a>

### React components

`npm run test:components` Run Vitest with jsdom and Testing Library; this suite is also included in `npm test`.
`ChoicePicker` and `ChoiceGroup` are shared among models, modes and preferences.
Isolated tests cover selection, disabled condition, closure, focus and keyboard navigation.
The Playwright tests retain the checks of connection to conversations, persistence and course.
A component test does not replace native visual validation or career paths.

<a id="parcours-des-missions"></a>

## Field visits

The [mission guide](missions.md) describes the current course, the end statement by the pilot, automatic integration, conflicts and limited recovery. A sequential per conversation performer is available. The historical results of the above tests do not alone prove this route installed; controls reported by an agent remain `agent_reported`.


<a id="signaux-locaux-bilan-et-mémoire-projet"></a>

## Local signs, balance sheet and project memory

The conversation displays a signal after three explicit failures of a command of the same wording among the last 64 items loaded with current demand, with reset to zero after an observed change. A success resets the counter to zero. After these failures, six readings or searches with the same wording and end of output also trigger an indicative signal; an observed file change returns this counter to zero. This signal does not prove a lack of professional progress; It does not detect semantic loops or reputable commands. The masking is local to the sight. Only one limited diagnostic request can be sent from this view, on explicit action and when the agent is available. No additional model calls are imposed on normal tasks.

The optional balance sheet displays only the test, compilation or control commands recognized in the current demand with an available output. It does not include the assistant's response or the overall artifacts of the project. The exits remain reported by the agent, without independent verification. Without recognised control, no balance sheet is displayed. No state of integration is deducted.


Project memory works in the background. The Memory button, right of the counter subagents, opens a read-only consultation and loads notes at the opening. The pilot can record a sustainable decision during a normal lap. Galeata selects up to four relevant notes and limits their total size. The instructions repository and the current demand remains a priority. The old notes remain stored, with their initial status.

<a id="diagnostic-de-latence-des-missions"></a>

### Mission Latency Diagnosis

The code reading shows four scans during preparation (initial source, two copies and final source) with content hashing. They protect consistency in the face of simultaneous changes. Incremental text events are excluded from the persistence of runtime. The mission view gathers notifications for 150 ms. The only fragments of incremental content no longer trigger status notification, thus no longer rereading associated status; their display remains assured by the conversation flow. Starting and changing the model await confirmation from the supplier, with limited deadlines. The already available catalogue of a reused performer now avoids a new request and its maximum wait of two seconds. A Python proxy of scan and hash on this copy (929 files, 23.2 MB) gave 767, 292 and then 81 ms, with effect from disk cache; it does not measure Rust preparation or complete latency. No real gain in time has yet been measured. Tariffs and capacity do not prove latency: an economic policy can change the total time and must be evaluated on comparable tasks. Pilot/executing passages and duplication of context remain possible costs, without comparative measurement here. Integration controls and permissions are retained.

Local installation from a private copy without Git metadata uses an ID `snapshot` calculated on the packet footprint `.deb`. This identifier describes the package built and does not purport to designate a commit source.
