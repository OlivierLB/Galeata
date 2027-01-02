# Galeata — Local IDE for Claude Code & Codex

Delegate coding tasks to agents in isolated project copies, then integrate their changes without overwriting your unsaved edits or conflicting changes.

**Linux x86_64 · v0.2.0 · Source available**

[Download release](https://github.com/OlivierLB/Galeata/releases/tag/v0.2.0) · [Website](https://olivierlb.github.io/Galeata/en/) · [Documentation](docs/en/README.md) · [Contribute](CONTRIBUTING.md)

## Why Galeata?

- **Isolated missions:** one executor per conversation works in a private project copy. Your original files remain untouched by the mission until integration.
- **Controlled integration:** the coordinating agent (pilot) explicitly requests integration. Galeata detects conflicts, protects unsaved editor buffers and retains interrupted integration journals for recovery.
- **One workspace:** resume Claude Code and Codex sessions, edit files, use a local terminal and Git, track a live plan and retain project memory.

The isolation is a project-copy mechanism, not a complete OS security sandbox. Agent-reported checks are not independent verification. See the [mission guide](docs/en/missions.md) and [validation status](docs/en/validation.md) for precise limits.

## Install on Linux

Download the package from the [release page](https://github.com/OlivierLB/Galeata/releases/tag/v0.2.0), or download and inspect the user-local installer before running it:

```sh
curl -fsSL https://raw.githubusercontent.com/OlivierLB/Galeata/main/install.sh -o install-galeata.sh
# Review the script before running it.
sh install-galeata.sh
```

The installer requires no sudo. Install Claude Code or Codex separately and sign in to your provider. See the [installation guide](docs/en/installation.md) for requirements, updates and removal.

## Documentation

[English](docs/en/README.md) · [Français](docs/fr/README.md) · [Español](docs/es/README.md) · [Português (Brasil)](docs/pt-BR/README.md) · [Deutsch](docs/de/README.md)

[Local missions](docs/en/missions.md) · [MCP tools](docs/en/mcp.md) · [Security](docs/en/security.md) · [Development](docs/en/development.md)

[![M8ven Score](https://m8ven.ai/badge/mcp/olivierlb-galeata-snaxau)](https://m8ven.ai/mcp/olivierlb-galeata-snaxau?s=readme)

## License

[PolyForm Shield 1.0.0](LICENSE). Source available; not an OSI-approved open source license. The official license text governs.
