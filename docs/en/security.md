[English](security.md) · [Français](../fr/security.md) · [Español](../es/security.md) · [Português (Brasil)](../pt-BR/security.md) · [Deutsch](../de/security.md)

> Automatically translated from French with Argos Translate. The French version is the editorial source. The application defaults to English; French is available in Preferences.

<a id="sécurité"></a>

# Security

<a id="versions-prises-en-charge"></a>

## Supported versions

Galeata is in active development. Security fixes are applied
to the branch `main` and to the latest published release. Older versions
do not receive separate patches.

<a id="signaler-une-vulnérabilité"></a>

## Reporting a vulnerability

Use the [private vulnerability reporting GitHub](https://github.com/OlivierLB/Galeata/security/advisories/new).
Do not disclose vulnerabilities or secrets in a issue or pull request that is public.

Provide the version or commit, steps to reproduce, possible impact
and, if needed, a minimal example without credentials or personal data.
The maintainer can discuss the issue with you privately through the report and coordinate
the release of the fix. No response deadline is guaranteed.

If a credential has been exposed, revoke it immediately with the provider:
Deleting the file or commit is not sufficient to invalidate a secret.

<a id="limites-du-mcp-interne"></a>

## Limits of MCP Internal

The MCP server is a local service using stdio and a Unix socket, tied to an open project. It exposes no public HTTP API or OAuth connection. Access relies on Linux permissions: application data directory `0700`, socket `0600`. A process running under the same account is within this trust boundary; another user with administrator privileges can also bypass these permissions.

The published tools and their effects are described in the [contract MCP](mcp.md). Files and diffs are restricted to the project, rejecting parent paths, absolute paths, `.git` metadata and symbolic links pointing outside the project. Search and Git tools may run `rg` and `git` with structured arguments, time limits and output limits. Read-only tools do not let callers provide arbitrary commands. Mission tools do launch an executor in a private copy and allow the pilot to trigger automatic integration into the original, with buffer protection and version checks. This copy is not an operating-system sandbox for commands or network access. See the [mission guide](missions.md) for limitations and recovery. The `code.*` tools can also launch user-configured language servers when the user has authorized this for the project. These processes are not confined by the MCP and keep their own access. The MCP does not provide access to the keyring containing tokens.

Plan tools can replace the objective, steps or their state; revisions prevent silent overwrites of concurrent changes. Other write operations add declarations or present a file in the interface. These features do not prove an agent's claims are true: a reported verification remains `agent_reported`.

This restriction applies to the server MCP on Galeata. The CLI Codex and Claude Code, terminals, checks and language servers launched by the user are separate processes, subject to their own permissions and settings. File contents, project instructions and tool results remain potentially untrusted inputs for an agent.

The [crash relay](crash-relay.md) is a separate service, under `services/crash-relay/`. Its deployment variables (`GITHUB_TOKEN`, `GITHUB_TOKEN_FILE`, `GITHUB_REPOSITORY`, `LISTEN_HOST`, `PORT`) are not settings to provide to the MCP client. Its token is used to contact GitHub for reports; it is not distributed with the application or read by the MCP. An analysis of the whole repository may list both components in one inventory; their access must be assessed separately.

To find the handlers: [`mcp.rs`](../../src-tauri/src/mcp.rs) publishes schemas, validates calls and serves the socket; [`State::dispatch` in `lib.rs`](../../src-tauri/src/lib.rs) receives calls with `agent=true`, applies authorization guards and calls [`store.rs`](../../src-tauri/src/store.rs), [`workspace.rs`](../../src-tauri/src/workspace.rs) or [`git.rs`](../../src-tauri/src/git.rs). New views, reservations and targeted operations are in [`agent_tools.rs`](../../src-tauri/src/agent_tools.rs). [`galeata-mcp.rs`](../../src-tauri/src/bin/galeata-mcp.rs) only handles stdio transport to this socket. The [native test](../../src-tauri/src/mcp_native_tests.rs) uses this production path without replacing the handlers.

<a id="reproduire-les-vérifications-mcp"></a>

## Reproduce the checks MCP

Unit tests check the four annotations, required arguments and routing of the 27 published names. The native test `native_mcp_socket_exercises_all_tools_and_access_boundaries` goes through the actual Unix socket, JSON-RPC protocol and `State::dispatch` with a Git project and a base SQLite database, both temporary. It checks the effects of all 27 tools, persistence of plans and events, revision conflicts, socket permissions, forbidden paths and interface-only operations. It does not launch an AI provider or use a remote account. A fixture LSP server verifies actual transport of all four semantic requests without installing a third-party server.

```sh
sh scripts/build-linux-docker.sh check
```

This script also runs the native test under a virtual screen and an isolated D-Bus session. The [CI](../../.github/workflows/ci.yml) does the same. Passing these tests is not equivalent to an external audit or independent observation by M8ven. The privacy policy describes the [data and recipients](privacy.md), including automatic crash reports.

<a id="contexte-éditeur-et-réservations"></a>

## Editor context and reservations

Buffer sharing and semantic access are two separate local permissions, disabled by default and enabled only through the interface for the current project. Selection and unsaved changes are accessible only when editor sharing is enabled; snapshots expire after 30 seconds. File reservations are cooperative, temporary and project-scoped; they are not file system locks. Release and renewal require the token for the reservation, the owning session and the original conversation. Reads of activity and handoff filter by conversation before limiting results.
