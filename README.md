# Galeata

[![M8ven Score](https://m8ven.ai/badge/mcp/olivierlb-galeata-snaxau)](https://m8ven.ai/mcp/olivierlb-galeata-snaxau?s=readme)

[English](docs/en/README.md) · [Français](docs/fr/README.md) · [Español](docs/es/README.md) · [Português (Brasil)](docs/pt-BR/README.md) · [Deutsch](docs/de/README.md)

A local IDE for developing with Codex and Claude Code: files, code, terminal, Git and a live plan in one workspace.

[Website](https://olivierlb.github.io/Galeata/en/) · [Site en français](https://olivierlb.github.io/Galeata/fr/) · [Sitio en español](https://olivierlb.github.io/Galeata/es/) · [Site em português](https://olivierlb.github.io/Galeata/pt-BR/) · [Website auf Deutsch](https://olivierlb.github.io/Galeata/de/)

**Linux x86_64 · Release 0.2.0.**

Version 0.2.0 adds local missions with explicit pilot integration, project memory, Markdown preview and a shared agent conversation. Missions preserve unchanged preexisting large files. The public website presents documentation in all five languages. Packages and release notes are published on the [0.2.0 release page](https://github.com/OlivierLB/Galeata/releases/tag/v0.2.0) after the release pipeline succeeds.

## Installation

```sh
curl -fsSL https://raw.githubusercontent.com/OlivierLB/Galeata/main/install.sh | sh
```

No sudo required. Claude Code or Codex is required to use agents. The interface defaults to English. Choose French, Spanish, Brazilian Portuguese or German globally or by domain in **Preferences → General → Language**.

## Documentation

| | English | Français | Español | Português (Brasil) | Deutsch |
| --- | --- | --- | --- | --- | --- |
| Documentation | [Home](docs/en/README.md) | [Home](docs/fr/README.md) | [Home](docs/es/README.md) | [Home](docs/pt-BR/README.md) | [Home](docs/de/README.md) |
| Installation | [Guide](docs/en/installation.md) | [Guide](docs/fr/installation.md) | [Guide](docs/es/installation.md) | [Guide](docs/pt-BR/installation.md) | [Guide](docs/de/installation.md) |
| Development | [Guide](docs/en/development.md) | [Guide](docs/fr/development.md) | [Guide](docs/es/development.md) | [Guide](docs/pt-BR/development.md) | [Guide](docs/de/development.md) |
| Validation | [Guide](docs/en/validation.md) | [Guide](docs/fr/validation.md) | [Guide](docs/es/validation.md) | [Guide](docs/pt-BR/validation.md) | [Guide](docs/de/validation.md) |
| Contributing | [Guide](docs/en/contributing.md) | [Guide](docs/fr/contributing.md) | [Guide](docs/es/contributing.md) | [Guide](docs/pt-BR/contributing.md) | [Guide](docs/de/contributing.md) |
| Security | [Guide](docs/en/security.md) | [Guide](docs/fr/security.md) | [Guide](docs/es/security.md) | [Guide](docs/pt-BR/security.md) | [Guide](docs/de/security.md) |

Isolated work stays in the agent conversation: the pilot delegates to one sequential executor, verifies the result and explicitly declares completion to trigger automatic integration. Reviewing the diff is optional. See the [mission guide](docs/en/missions.md) ([français](docs/fr/missions.md)) for conflict recovery, unsaved-buffer protection and execution limits.

## License

[PolyForm Shield 1.0.0](LICENSE). Source available; this is not an OSI-approved open source license. The official license text governs.
