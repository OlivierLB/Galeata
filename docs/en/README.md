[English](README.md) · [Français](../fr/README.md) · [Español](../es/README.md) · [Português (Brasil)](../pt-BR/README.md) · [Deutsch](../de/README.md)

> Automatically translated from French with Argos Translate. The French version is the editorial source. The application defaults to English; French is available in Preferences.

<a id="galeata"></a>

# Galeata

A local IDE for Claude Code and Codex. Delegate tasks in private project copies, then integrate changes without overwriting unsaved edits or conflicting modifications.

**Release `0.2.0`. Linux x86_64 only.** The build, tests and Debian package are validated in CI. Interactive tests and account connections still need to be verified; see [verification status](validation.md).

The interface defaults to English. French, Spanish, Brazilian Portuguese, German and per-domain language overrides are available in Preferences. The README and wiki show English documentation first, with links to French.

Packages and release notes are published on the [release page `0.2.0`](https://github.com/OlivierLB/Galeata/releases/tag/v0.2.0) once the release pipeline succeeds.

The version `0.2.0` adds local missions in private copies, with explicit integration by the pilot, project memory, Markdown preview and a shared agent conversation. Missions preserve unchanged pre-existing large files. The public website serves documentation in five languages.

<a id="documentation"></a>

## Documentation

- [Install Galeata](installation.md)
- [Development and build](development.md)
- [Editor](editor.md)
- [Git](git.md)
- [Configuration for AI](tool-configuration.md)
- [Tests and checks](checks.md)
- [Local missions](missions.md)
- [Contract MCP](mcp.md)
- [Verification status](validation.md)
- [Mascot](mascot.md)
- [Crash relay](crash-relay.md)
- [Black screen and display recovery](webview-recovery.md)
- [Dependency maintenance](dependabot.md)
- [Contribute](contributing.md)
- [Security](security.md)
- [Privacy Policy](privacy.md)
- [Documentation translation](translation.md)
- [Public website and automatic publication](publication.md)

<a id="fonctions-de-cette-version"></a>

## Features in this version

- Folders, progressive file tree, tabs, Monaco editor and paginated ripgrep search.
- Dedicated Files, Search, Git and Agents pages: file home, grouped results with previews, and a Git overview with diff viewer.
- Create files and folders, rename and delete files, detect external changes and prevent silent overwrites.
- Terminal PTY with the local shell, with multiple tabs persisting while the app remains open.
- Working-tree and staged diffs, staging, unstage, commit, branches, worktrees, fetch, pull with fast-forward and push.
- [Simplified Git Management](git.md) from the branch in the bottom-left corner: branches both local and remote: checkout, merge, merge conflict resolution and abort, stash and first push.
- Plan SQLite with transactional history, revisions, steps, blockers and proposed scope changes.
- Start and resume Codex / Claude Code ; discover local sessions associated with the folder.
- Model selection per conversation using AI, from models returned by the CLI of the provider. The choice applies to the next message after the current turn finishes.
- Agents composer: `/` opens commands, `@` searches project files and `$` searches installed skills. References are inserted into the draft for review before sending. A skill is invoked through an explicit instruction with its path `SKILL.md`.
- Plan Mode for Claude and Codex (native collaboration mode Codex, applied on the next turn). `Maj+Tab` cycles through modes; `Ctrl+Alt+P` toggles Plan and Auto. `/compact` or the « Contexte » uses native compaction when the conversation is idle.
- In the composer: `Ctrl+Alt+F` files, `Ctrl+Alt+S` skills, `Ctrl+Alt+C` compaction and `Ctrl+Alt+/` commands. Use arrow keys to browse suggestions, Enter to select and Escape to close; `Maj+Entrée` inserts a new line.
- `Tab` queues the draft in the conversation, for Codex and Claude alike. Messages are sent one at a time after the preceding turn finishes, even in a different tab. If the agent is idle, the first message is sent immediately. Pending permission requests or questions block sending. A failure or interruption pauses the queue. You can resume it or remove a message. `Entrée` still sends immediately. The queue stays in memory while the conversation is open.
- [Turtle mascot](mascot.md) animated at the bottom of the navigation bar: thinking, writing, tools, waiting and celebrations, with pause and reduced-motion support.
- Button « Texte uniquement » to hide or show commands, tools and reasoning. The choice is saved, and permission requests remain accessible.
- MCP : view checks and handoffs, share editor context with permission, perform targeted plan operations, reserve files cooperatively and use project-authorized semantic navigation. See the [contract MCP](mcp.md).
- Activity and subagents reported through MCP ; historical metadata when available; handoffs and reporting of files claimed by multiple agents.
- Restore open files, open palette `Ctrl P`, save `Ctrl S`, and toggle the terminal panel with Ctrl and backtick.

A step reported complete does not mean its tests passed. Agent-reported checks retain provenance `agent_reported`. Agent status is a timestamped declaration, not an inference from terminal output.

<a id="architecture"></a>

## Architecture

```text
React / TypeScript ── commandes Tauri ──┐
                                      ├── services Rust ── fichiers / Git / SQLite / PTY
Codex / Claude ── MCP stdio ── socket ──┘
```

The desktop process is the source of truth. `galeata-mcp` is a transport bridge to that process. It does not create a second database or maintain another file index. See [the contract MCP](mcp.md).

System commands receive structured arguments without shell concatenation. Searches and commands have bounded duration and output sizes. Remote Git operations use your existing Git authentication. Connections to API use a token reserved for that purpose, stored in the system keyring.

IDE data is stored in Tauri's Linux application data directory, normally `$XDG_DATA_HOME/dev.olivierlb.galeata` or `~/.local/share/dev.olivierlb.galeata`. No session content is sent to a service Galeata. Using a provider of AI retains that provider's network and privacy policies.

<a id="limites-actuelles"></a>

## Current limitations

- Initial integration with the CLI Codex and Claude Code ; local session formats may change. Exact version compatibility still needs native validation.
- Bounded discovery: up to 5,000 session files collected, 3,000 analyzed and 100 sessions returned. The first and last 64 KiB windows are examined. Some summaries may be unavailable.
- UTF-8 files up to 2 MiB. Binary files and other encodings are flagged.
- No LSP with full support, debugger, VS Code extensions, agent hosting or cloud synchronization in this release.
- Agents may fail to report their activity. The MCP does not guarantee complete observation. Terminal output remains accessible.
- Processes are not restored after closing the application. Sessions can still be resumed using tools that support them.
- Remote lists are limited to 50 PRs/MRs, 100 files and 100 results from CI ; remote pagination and write-enabled reviews remain to be added.
- Git conflicts are handled in the editor or terminal. No automatic Git merge is triggered.
- A working Secret Service keyring is required for tokens of API. There is no plaintext storage fallback.

The plan's performance budgets are targets, not measured results. Benchmarks on a repository with 50,000 files and interactive integration tests remain to be completed.

<a id="identité"></a>

## Identity

Original logo provided by OlivierLB, preserved in `public/galeata-logo.svg`. Linux icons derive from its symbol. Palette: midnight blue `#19254B` and lavender `#BFA9F6`.

<a id="licence-et-contributions"></a>

## License and contributions

Galeata is distributed under [PolyForm Shield 1.0.0](../../LICENSE). Its source code is available. The license is not an OSI-approved open source license.

You can use Galeata, including for professional purposes, modify it and contribute to the project. The license prohibits offering a competing product, including a free one, under the terms and exceptions of its official text. It does not prohibit all forks or require that changes be contributed back.

Forks for contributions are welcome: see [CONTRIBUTING.md](contributing.md). The official license text governs; this summary does not modify it. Third-party dependencies and assets retain their respective licenses.
