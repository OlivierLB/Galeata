[English](checks.md) · [Français](../fr/checks.md) · [Español](../es/checks.md) · [Português (Brasil)](../pt-BR/checks.md) · [Deutsch](../de/checks.md)

> Automatically translated from French with Argos Translate. The French version is the editorial source. The application defaults to English; French is available in Preferences.

<a id="tests-et-contrôles"></a>

# Tests and checks

The button **`Tests et contrôles`** opens a window using the Preferences component and styling. Select one or more checks, then run the selection. Commands use files saved on disk. Closing the window does not stop them; the footer button indicates an active run.

<a id="catalogue-et-configuration"></a>

## Catalog and configuration

Discovery is passive: it reads project files without executing commands. It recognizes npm/pnpm/yarn/bun test, build, lint and type-check scripts, Cargo, Go, certain Python configurations, Composer scripts, Maven and .NET. Watch scripts and scripts that automatically apply fixes are excluded. Executable availability is checked; project dependencies are actually checked when a command runs.

Discovery is limited to three levels and a thousand entries, excluding dependencies and build directories. Checks can be added or edited in the interface: executable, one argument per line, relative directory and timeout. Selections and profiles are saved per project. Each selection is limited to 32 checks, with at most 64 custom commands and 20 profiles.

A project may also provide `.galeata/checks.json` :

```json
{
  "custom": [{
    "id": "unit-tests",
    "name": "Tests unitaires",
    "program": "npm",
    "args": ["run", "test:unit"],
    "cwd": "",
    "timeout": 600,
    "origin": "Projet",
    "category": "test"
  }]
}
```

The paths remain confined to the project. A local change with the same identifier replaces the project definition.

<a id="exécution-et-résultats"></a>

## Execution and results

Only one command runs at a time across Galeata windows of the same installation. Arguments are passed directly to the executable. The default timeout is 600 seconds, configurable from 1 to 3,600 seconds. Canceling terminates the process group; quitting the application stops its checks.

Results show the command, directory, duration, exit code and status: success, failure, blocked, canceled, timed out or excessive output. Executable errors and certain Python runs with no tests are distinguished. Results are shown by command; there is not yet a per-test explorer or universal JUnit/JSON parser.

Output is loaded on demand, limited to the last 16 KiB. Commands exceeding 8 MiB of total output are stopped. Eight recent runs are retained per project. Results from a prior session or predating a project change are flagged. Failed checks can be selected again.

Tracking is event-driven, without polling while idle. The lock limits concurrent commands; each tool remains responsible for its own parallel processes. Browser preview supports check selection and profiles but runs no checks.

Methods `checks.*` are reserved for the native interface. The old verification mechanism's history is retained separately.
