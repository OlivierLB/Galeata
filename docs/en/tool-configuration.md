[English](tool-configuration.md) · [Français](../fr/tool-configuration.md) · [Español](../es/tool-configuration.md) · [Português (Brasil)](../pt-BR/tool-configuration.md) · [Deutsch](../de/tool-configuration.md)

> Automatically translated from French with Argos Translate. The French version is the editorial source. The application defaults to English; French is available in Preferences.

<a id="configuration-des-outils-ia"></a>

# Configuration for AI

Page **`Outils IA`** lets you view and edit existing configuration files for Codex and Claude Code. It offers filters by tool, type and scope, and a text editor for the source file. Inventory collection runs no commands and does not watch folders in the background.

<a id="sources-couvertes"></a>

## Sources covered

- Codex : `CODEX_HOME` or `~/.codex`, and `.codex` in the project; `config.toml`, `hooks.json`, instructions, skills, agents, hooks, commands and rules.
- Claude: `CLAUDE_CONFIG_DIR` or `~/.claude`, and `.claude` in the project; `settings.json`, `settings.local.json`, instructions, skills, agents, hooks, commands and rules ; `.mcp.json` at the root of the project.
- Shared Skills: `.agents/skills` in the project and `~/.agents/skills`.
- Plugins: recognized sources in `plugins/cache`, are read-only, as are built-in skills and folder links pointing outside their source.

The hooks and MCP may appear in general settings. The manager lists sources that exist without guaranteeing that a given session loads them. It does not compute the effective merged configuration or traverse all nested instruction files in the repository, manage enterprise policies, or install or uninstall plugins. Creating new files remains a separate feature.

<a id="enregistrement"></a>

## Saving

Content loads on click, with a 512 KiB limit. JSON and TOML must be syntactically valid before saving; the tool itself is responsible for validating option semantics. Editing does not reformat other sections. A fingerprint detects external changes; saves replace the file atomically and preserve its permissions. Sources are resolved by ID on the native side; arbitrary paths supplied by the interface are rejected.

Drafts are retained when navigating between pages. Switching source or tool, or refreshing, requires explicitly discarding a draft. Saving does not automatically change an existing session: start a new session of the tool to use its updated configuration.

The inventory is limited to 600 files, 4,000 visited directories and seven levels of nesting. The page indicates when the limit is reached. Contents are not sent to activity tracking. Native methods `tools.config.*` are reserved for the interface, without adding a tool to MCP.

Preview mode uses examples; no local configuration is changed.

Format and scope references: [configuration Codex](https://developers.openai.com/codex/config-basic), [subagents Codex](https://developers.openai.com/codex/subagents), [settings Claude Code](https://code.claude.com/docs/en/settings). The availability of an option depends on the version installed.
