[English](security.md) · [Français](../fr/security.md) · [Español](../es/security.md) · [Português (Brasil)](../pt-BR/security.md) · [Deutsch](../de/security.md)

> Automatically translated from French with Argos Translate. The French version is the editorial source. The application defaults to English; French is available in Preferences.

<a id="sécurité"></a>

# Security

<a id="versions-prises-en-charge"></a>

## Supported versions

Galeata is in active development. Security corrections are applied
to the branch `main` and the latest published version. The old versions
do not receive separate patches.

<a id="signaler-une-vulnérabilité"></a>

## Reporting a vulnerability

Use it [private vulnerability reporting GitHub](https://github.com/OlivierLB/Galeata/security/advisories/new).
Do not publish any flaws or secrets in a issue or pull request public.

Indicate version or commit, reproductive stages, possible impact
and, if necessary, a minimum example without identifiers or personal data.
The maintainer will be able to exchange with you in this private alert and coordinate
publication of the correction. No response period is guaranteed.

If an identifier has been exposed, immediately revoke it from the supplier:
delete file or file commit not enough to invalidate a secret.

<a id="limites-du-mcp-interne"></a>

## Limits of MCP Internal

The MCP internal is a local service stdio and socket Unix, linked to an open project. It does not expose anyAPI Public HTTP or OAuth connection. Access is based on Linux permissions: Application directory `0700`, socket `0600`. A process carried out under the same account remains within this confidence area; another user with administrative privileges may also circumvent these permissions.

The published tools and their effects are described in the [contract MCP](mcp.md). Files and diffs remain confined to the project, with refusal of parent paths, absolute paths, metadata `.git` and symbolic links emerging from the project. The search tools and Git can launch `rg` and `git` with structured arguments, limited duration and output. Reading tools do not provide arbitrary control. Mission tools, however, launch a performer into a private copy and allow the driver to trigger automatic integration into the original, with buffer protection and version control. This copy does not constitute a system containment of commands or network. See [mission guide](missions.md) for limits and recovery. Tools `code.*` can also run user-configured language servers when the user has authorized for this project; These processes are not confined by the MCP and keep their own access. The MCP does not give access to the safe tokens.

Plan tools can replace the objective, steps or condition; revisions prevent silent crashing of a competing modification. Other entries add statements or present a file in the interface. These functions do not prove the veracity of an agent's statements: a reported audit remains `agent_reported`.

This restriction applies to the server MCP of the Galeata. The CLI Codex and Claude Code, the terminal, controls and language servers launched by the user are separate processes, subject to their own permissions and settings. The content of files, project instructions and tool results remains a potentially unreliable entry for an agent.

The [crash relays](crash-relay.md) is a separate service, under `services/crash-relay/`. Its deployment variables (`GITHUB_TOKEN`, `GITHUB_TOKEN_FILE`, `GITHUB_REPOSITORY`, `LISTEN_HOST`, `PORT`) are not parameters to be provided to the customer MCP. Sound token to contact GitHub for reports; it is not distributed with the application or read by the tools MCP. An analysis of the whole repository can combine these two components in the same inventory: their access must be assessed separately.

To find the handlers: [`mcp.rs`](../../src-tauri/src/mcp.rs) publishes schematics, validates calls and serves socket; [`State::dispatch` in `lib.rs`](../../src-tauri/src/lib.rs) receives calls with `agent=true`, applies the clearance guards and calls [`store.rs`](../../src-tauri/src/store.rs), [`workspace.rs`](../../src-tauri/src/workspace.rs) or [`git.rs`](../../src-tauri/src/git.rs). New views, reservations and targeted operations are in [`agent_tools.rs`](../../src-tauri/src/agent_tools.rs). [`galeata-mcp.rs`](../../src-tauri/src/bin/galeata-mcp.rs) only transport stdio to this socket. The [native test](../../src-tauri/src/mcp_native_tests.rs) uses this production path without replacing the handlers.

<a id="reproduire-les-vérifications-mcp"></a>

## Reproduce audits MCP

The unit tests check the four annotations, the arguments required and the routing of the 27 published names. The native test `native_mcp_socket_exercises_all_tools_and_access_boundaries` through the real Unix socket, the JSON-RPC protocol and `State::dispatch` with a Git project and a base SQLite temporary. It monitors the effects of the 27 tools, the persistence of plans and events, revision conflicts, socket permissions, forbidden paths and interface operations. It does not launch a supplier AI and does not use a remote account. A server LSP fixture checks the actual transport of the four semantic queries without third-party server installation.

```sh
sh scripts/build-linux-docker.sh check
```

This script also runs the native test under a virtual screen and an isolated D-Bus session. The [CI](../../.github/workflows/ci.yml) So do I. A success of these tests does not amount to an external audit or independent observation of M8ven. The Privacy Policy describes the [data and recipients](privacy.md), including automatic crash reports.

<a id="contexte-éditeur-et-réservations"></a>

## Context editor and reservations

Buffer sharing and semantic access are two separate local permissions, deactivated by default and activated only by the interface for the current project. Unrecorded selection and changes are only available if the editor sharing is active; the snapshots expire after 30 seconds. File reservations are cooperative, temporary and limited to the project: they are not a lock on the file system. Liberation and renewal call for token reservation, session owner and conversation original. The readings of activity and handoff filter the conversation before limiting the results.
