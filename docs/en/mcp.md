[English](mcp.md) · [Français](../fr/mcp.md) · [Español](../es/mcp.md) · [Português (Brasil)](../pt-BR/mcp.md) · [Deutsch](../de/mcp.md)

> Automatically translated from French with Argos Translate. The French version is the editorial source. The application defaults to English; French is available in Preferences.

<a id="mcp-interne"></a>

# MCP Internal

<a id="connexion"></a>

## Connection

The binary `galeata-mcp` uses JSON-RPC MCP over stdin/stdout, with one JSON message per line. It forwards calls to the Unix socket used by Galeata. Diagnostics are sent to stderr.

```json
{
  "mcpServers": {
    "galeata": {
      "command": "/chemin/vers/galeata-mcp",
      "args": ["--socket", "/chemin/vers/mcp-PID.sock", "--workspace", "IDENTIFIANT_DU_PROJET"]
    }
  }
}
```

The actual configuration is available in Preferences. Agents launched from Galeata receive their configuration through command-line arguments: `-c mcp_servers.galeata…` for Codex, `--mcp-config` for Claude Code. Global user configurations are not rewritten. A session launched before a restart must be restarted from the IDE to receive the new socket.

The socket resides in a directory with mode `0700` and has mode `0600`. Each bridge is bound to the project identifier. It rejects calls if the active directory has changed. The IDE prevents switching projects while terminals are still running.

<a id="contrat-initial"></a>

## Initial contract

| Tool                    | Essential arguments                                               | Result                                             |
| ------------------------ | ------------------------------------------------------------------ | ---------------------------------------------------- |
| `mission.ensure` | `objective`, `criteria?` | Creates or retrieves the conversation's mission |
| `mission.send` | `requestId`, `text` | Sends an instruction or correction to the same isolated executor |
| `mission.interrupt` | None | Interrupts the worker's turn without deleting its files |
| `mission.status` | None | Mission, status and bounded summary; `null` if absent |
| `mission.results` | None | Changed files and review fingerprint, without applying changes |
| `mission.propose_integration` | `resolutionId?`, `fingerprint?` | Declares work ready, integrates all safe changes and cleans up the copy |
| `checks.status` | None | Existing checks, states and the flag `stale` |
| `checks.output` | `id`, `checkId` | Bounded output of an existing check |
| `activity.list` | `limit?`, `offset?`, `kind?`, `sessionId?` | `items`, `nextOffset`, limited to conversation |
| `session.get_handoff` | `sessionId?` | Latest handoff for the conversation or `null` |
| `editor.get_context` | `includeContent?` | Shared context or `shared: false` |
| `plan.patch` | `revision`, `operations`, `objective?`, `document?` | Atomically modified plan |
| `activity.claim_files` | `sessionId`, `paths`, `ttlSeconds?`, `claimId?` | Temporary reservation and renewal ID |
| `activity.release_files` | `sessionId`, `paths`, `claimId` | Release of files from this reservation |
| `activity.list_claims` | None | Active project reservations, without release identifiers |
| `code.symbols` | `path`, `query?` | File symbols, or search in project with `query` |
| `code.definition` | `path`, `line`, `column` | Definitions in the project |
| `code.references` | `path`, `line`, `column`, `includeDeclaration?` | References in the project |
| `code.diagnostics` | `path` | Snapshot of available diagnostics |
| `workspace.search_files` | `query`, `offset?`                                                 | `items`, `nextOffset`                                |
| `workspace.search_text`  | `query`, `offset?`                                                 | File, line, text and next page              |
| `workspace.get_context`  | None                                                              | Project, Git, plan, AGENTS.md / CLAUDE.md at the root |
| `git.get_status`         | None                                                              | Branch and local changes                        |
| `git.get_diff`           | `path`, `staged?`                                                  | Original/modified versions and patch                 |
| `plan.get`               | None                                                              | Objective, steps and revision                         |
| `plan.update_step`       | `revision`, `id`, `status`, `note?`                                | New plan                                         |
| `plan.set`               | `revision`, `objective`, `steps`, `document?`                      | New plan (unchanged steps keep their state)   |
| `plan.propose_change`    | `revision`, `reason`, `objective`, `steps`                         | Proposal to review in Activity               |
| `activity.report`        | `message`, `sessionId`, `status`, `parentId?`, `files?`, `stepId?` | Timestamped event                                       |
| `verification.record`    | `message`, `command`, `exitCode`, `stepId?`, `sessionId?`          | Reported verification result                                      |
| `session.save_handoff`   | `message`, `sessionId`, `nextAction`, `stepId?`                    | Persisted handoff                                  |
| `ui.open_file`           | `path`, `line?`                                                    | Display request                                  |
| `ui.show_diff`           | `path`, `staged?`                                                  | Display request                                  |

Step states are `pending`, `in_progress`, `blocked`, `done`. Activity states are `running`, `blocked`, `done`. Searches use `rg` and Git reads use `git`, with structured arguments and bounded execution. The `code.*` tools can start language servers authorized in project Preferences. No tool allows a push to Git, arbitrary writes to the original project, starting a terminal or accessing the keyring containing tokens. Mission tools allow a private copy and agent execution within that copy, subject to provider permissions. Limits are described in the [security guide](security.md) and data flows in the [privacy policy](privacy.md).

<a id="annotations-des-outils"></a>

### Tool annotations

Each tool explicitly declares the four booleans in the [specification for MCP](https://modelcontextprotocol.io/specification/2025-06-18/schema#toolannotations) :

| Tools | `readOnlyHint` | `destructiveHint` | `idempotentHint` | `openWorldHint` |
| --- | --- | --- | --- | --- |
| `mission.status`, `mission.results`, `workspace.search_files`, `workspace.search_text`, `workspace.get_context`, `git.get_status`, `git.get_diff`, `plan.get`, `checks.status`, `checks.output`, `activity.list`, `session.get_handoff`, `editor.get_context`, `activity.list_claims` | `true` | `false` | `true` | `false` |
| `plan.set`, `plan.update_step`, `plan.patch`, `activity.claim_files`, `activity.release_files` | `false` | `true` | `false` | `false` |
| `mission.ensure`, `mission.interrupt`, `plan.propose_change`, `activity.report`, `verification.record`, `session.save_handoff`, `ui.open_file`, `ui.show_diff` | `false` | `false` | `false` | `false` |
| `mission.send` | `false` | `false` | `false` | `true` |
| `code.symbols`, `code.definition`, `code.references`, `code.diagnostics` | `false` | `false` | `false` | `true` |

`mission.propose_integration` is a destructive write (`readOnlyHint: false`, `destructiveHint: true`, `idempotentHint: false`). Plan and reservation changes can replace existing data. Other writes add an event or request that something be displayed. Semantic tools can start a configured process and send a document to it. They are therefore not advertised as read-only operations without side effects or as a closed environment. These annotations describe their effects; the server still enforces access controls.

<a id="contrôles-activités-et-reprise"></a>

## Checks, activity and recovery

`checks.status` and `checks.output` only read checks already started from the IDE. The last eight runs are available; retained output is limited to 16 KiB per check. `stale` indicates that a project change or restart has made the result stale relative to the current context. These tools do not create `galeata_observed` evidence or run commands. Output may contain text produced by your program: the MCP client and its provider can access it.

`activity.list` filters by conversation before pagination: 20 events by default, at most 50, with responses limited to 256 KiB. `nextOffset` enables reading the next page. For very large plan events, `data.truncated: true` replaces the details; see `plan.get` for the current plan. `session.get_handoff` directly retrieves the latest handoff, even if over 100 events have been recorded since. It does not read other conversations. Legacy bridges without a conversation only access the project's historical context.

<a id="partager-le-contexte-éditeur"></a>

## Share editor context

In **Preferences → General → Agent context**, activate « Partager le contexte éditeur avec les agents » for the current project. This setting is disabled by default, stored locally and only available in the interface. The MCP cannot enable it.

`editor.get_context` returns the active file, buffer metadata and selected range. With `includeContent: true`, it also includes buffer and selection text, including unsaved edits. At most 20 buffers are published, prioritizing the active file and then modified files: 16,000 UTF-16 code units per buffer, 32,000 total and 4,000 for the selection. `truncated` indicates when limits are reached. The backend rejects publications larger than 256 KiB or paths outside the project. If nothing has been published for 30 seconds, the response indicates `available: false` ; refresh occurs every 10 seconds and after editor changes. Content is not stored in SQLite. Disabling sharing clears the backend snapshot.

<a id="modifier-le-plan-sans-le-renvoyer-entièrement"></a>

## Modify the plan without resending the entire plan

`plan.patch` accepts 1 to 100 operations, applied in order:

- `add` : `id`, `title`, possibly `status`, `note`, `beforeId`.
- `update` : `id`, then fields `title`, `status` or `note` to be amended.
- `move` : `id`, with `beforeId` to insert before another step; if no destination is specified, move to the end.
- `remove` : `id` to remove explicitly, including a completed step if desired.

```json
{"revision":5,"operations":[{"op":"add","id":"tests","title":"Vérifier le correctif"},{"op":"update","id":"lecture","status":"done"},{"op":"move","id":"tests","beforeId":"livraison"}]}
```

Fields not targeted and other steps' history are preserved. An invalid operation cancels the entire batch, without adding an event or consuming a revision. A stale revision yields `REVISION_CONFLICT` ; reread before retrying.

<a id="réserver-des-fichiers-entre-agents"></a>

## Reserve files across agents

`activity.claim_files` reserves 1 to 100 file paths, existing or to be created in an existing directory. Duration defaults to 900 seconds, ranging from 30 to 3,600 seconds. Acquiring the batch is atomic; a conflict returns `FILE_CLAIM_CONFLICT` without reserving any files. Paths are normalized to detect aliases via symbolic links.

Keep `claimId` returned. Passing it with the same `sessionId` allows renewing or extending the reservation in the same conversation. `activity.release_files` requires both identifiers and the paths to release. Release identifiers are not exposed by `activity.list_claims`. Up to 500 files may be reserved per project. Expired reservations stop blocking other agents and are cleaned up on the next mutation. They are persisted at shutdown to preserve their remaining duration.

Reservations are **cooperative** : they identify collisions between agents without blocking terminal or editor writes. The list covers all project conversations and contains paths, owning sessions and expiration dates. It includes neither messages nor handoffs from other conversations.

<a id="navigation-sémantique"></a>

## Semantic navigation

Enable separately « Autoriser la navigation sémantique des agents » in project Preferences. Local servers must be installed and use the editor's existing configuration. The MCP client cannot choose an executable, process arguments or an arbitrary LSP method. Configured processes remain trusted programs with their own access, including network access.

The four tools `code.*` use LSP sessions separate from the editor's. They read the file from disk or a complete shared buffer when available; `source` indicates `disk` or `editor`. A truncated buffer is not used for analysis. Input lines and columns start at 1; columns count UTF-16 code units. Output ranges use the conventions of LSP, starting at 0. Results are normalized and limited to 200 items and files within the project. `truncated` indicates that a limit has been reached. Server responses and text fields are bounded.

Diagnostics are an asynchronous snapshot (`snapshot: true`): an empty list does not prove that the server has finished its analysis. Disabling semantic authorization stops servers dedicated to MCP. None of these tools applies edits, renames or code actions.

<a id="cohérence"></a>

## Consistency

Read `plan.get` before modifying a step. Pass the revision you read to `plan.update_step`. A mismatch produces the `REVISION_CONFLICT` error; reread and reconcile before retrying. Do not retry with a guessed revision.

Agents launched from Galeata receive an instruction (`--append-system-prompt` for Claude Code, `developerInstructions` for Codex): keep the plan updated without being asked, using `plan.set` for each new task or change of objective (and the detailed Markdown plan in `document`), then `plan.update_step` at the start and end of each step. These tools are automatically authorized (`--allowedTools mcp__galeata` ; Codex : `mcp_servers.galeata.default_tools_approval_mode="approve"`). A plan resumed from conversation history carries `tracked: false` and `proposedAt` : progress was not tracked, and the resumed agent must report the actual status of its steps in its next message. The first actual status change removes this marker. `plan.propose_change` remains available to submit a change for approval. Acceptance uses the base revision. If the plan has changed in the meantime, an updated proposal is required. The plan update and its history event are written as one transaction in SQLite.

`verification.record` always produces a report marked `agent_reported`. It cannot certify execution observed by Galeata. Status `done` is the author's declaration, independent of verification.

<a id="limites-de-transport"></a>

## Transport limits

Negotiation of versions `2024-11-05`, `2025-03-26`, `2025-06-18`. Tools only: no resources, prompts, HTTP streaming or MCP subscriptions in this initial version. Compatibility with exact client versions remains to be tested.

Incoming messages are limited to 1 MiB, bridge responses to 4 MiB, events to 128 KiB and searches to 200 results per page. The server accepts at most 16 simultaneous connections. Notifications without an identifier receive no response. Tool execution errors use `isError: true`.

<a id="plans-par-conversation"></a>

### Plans by conversation

Agents launched in Galeata receive an MCP bridge bound to their conversation (`--conversation`). Server-side plan calls resolve to that context regardless of the visible tab. The provider's session identifier preserves the plan when resuming. Legacy bridges without context retain the project's historical plan without copying it into new conversations.

The checklist evolves after each message: new tasks are added without duplicates, completed tasks are retained, corrections can reopen tasks and progress is declared while work is in progress. A checked box remains a declaration of completion.

<a id="suivi-des-sous-agents"></a>

### Tracking subagents

Reports received via a conversation-bound bridge carry a `conversationScope` added by Galeata. `activity.list` in the interface can be filtered by `conversationId` ; the server resolves this identity to the conversation's persistent context. Legacy reports without context are not arbitrarily assigned to conversations.

Normalized `toolInput` events retain delegation arguments to display the complete initial instruction. The message field footer opens a window with one tab per active subagent, showing its declared tasks and reports. Completed subagents remain accessible with « Inclure les terminés ». Missing data is explicitly marked as not provided.

`activity.report` also accepts `name`, `initialPrompt` and `tasks` (an array of strings). The pilot retains the subagent's identity and specifies its `parentId` ; the list `tasks` describes its current work and can be cleared at the end.

<a id="missions-rattachées-à-la-conversation"></a>

## Conversation-bound missions

The six mission tools require a bridge bound to a native conversation. The transport supplies this identity; the schema prohibits selecting another owner or mission identifier. Legacy bridges without a conversation cannot use them. Isolated executors cannot delegate recursively through these tools or modify the pilot's plan.

`mission.ensure` automatically creates the mission; no setup action is required from the user. Conversation context, preserved when resuming, recovers the existing copy. `mission.send` returns immediately; a repeated call with the same `requestId` and the same text does not send another instruction. Different text using the same identifier is rejected. A new corrective message uses a new identifier. The server rejects a new instruction during an active turn and limits managed executors to two per project.

`mission.status` exposes a summary of at most 16,384 characters, the last turn's status and intervention requests. A running process, an active turn, a successful turn and integration are distinct states. `mission.results` reviews up to 500 changes while idle. `mission.propose_integration` explicitly declares work complete, stops an idle executor, integrates all changes when no conflicts or modified buffers exist, then cleans up the copy. A completed turn alone is never enough. `mission.interrupt` only interrupts the current turn. Executor permission requests appear in the conversation with the usual controls.

The pilot triggers automatic integration with `mission.propose_integration`. Recovery and abandonment remain available in the interface. They check ownership, absence of active execution, file fingerprints and the integration journal. Checks performed or reported by the agent do not become `galeata_observed` evidence through mission use. See the [isolated work workflow](missions.md).

In the event of a conflict that cannot be merged automatically, `mission.propose_integration` returns `resolution_required`, an identifier and the paths to the three retained versions. The pilot delegates conflict resolution within the copy, requires verification and repeats the declaration with `resolutionId` and the current fingerprint from `mission.results` in `fingerprint`. Both values are bound to the persistent resolution; stale identifiers and fingerprints are rejected before anything is applied. Responses `retry_required` indicate a race with the original; `retry_limit` limits attempts to three without deleting results. Unsaved buffers are never overwritten. Only one sequential executor is available per conversation.

The same declaration automatically resumes an interrupted integration journal under the file lock and conversation-owner checks. Retained versions and completed writes are revalidated. If the original diverges, this leads to the `resolution_required` protocol after durably archiving the journal, without blindly overwriting files. The persistent counter also limits these recoveries. Executors and transports without an owner cannot declare integration or resume a journal.

Saving buffers enables native resumption of a pending declaration. Interrupted journals are revalidated when the pilot repeats its declaration; recovery retains versions and respects the same limits. The [mission guide](missions.md) details this workflow and distinguishes missions from subagents belonging to the provider.


<a id="modèle-des-exécutants-privés"></a>

### Private executor models

`mission.status` exposes `availableModels`, the catalog actually received from the pilot's CLI . `mission.send` accepts `taskProfile` (`simple` default, `complex`, `parent`), `model` from the identifiers in that catalog, and `escalationReason` (maximum 2,000 characters). These parameters contribute to the identity of `requestId` : retries with different parameters are rejected.

The simple profile looks for a provider description explicitly containing « lowest cost », « most cost-effective » or « Fast and affordable model for easier tasks. ». Without this information, profiles use the parent model and report `parent_fallback` ; no numerical savings are assumed. The choice is retained between turns. A switch requires justification; a second switch is rejected. The pilot's provider and model do not change. `parent` allows requesting the parent model on the first dispatch.

The Subagents view displays the actual model received from the CLI and the reason for the choice. This initial policy has neither cost profiles by family nor a general capability ranking. It therefore does not guarantee savings with catalogs lacking explicit cost descriptions. The catalog is read without a blocking wait; if no catalog is received, the parent fallback is used.


Example verified in the [public catalog from Codex](https://github.com/openai/codex/blob/main/codex-rs/models-manager/models.json) on December 2, 2026: the description of `gpt-6-luna` indicates an affordable model for simple tasks. If actually present in the catalog received from the CLI, the simple profile recognizes it. Descriptions of speed alone or maximum capability do not establish a cost advantage: a catalog limited to `gpt-6.2-sol` and `gpt-6.2-astra` therefore retains the parent. The test uses an excerpt of public metadata without assuming these identifiers are available to a particular account.


<a id="métadonnées-du-modèle-de-mission"></a>

### Mission model metadata

The response from `mission.send` and the persistent state expose `modelMetadata` : `status` (`missing`, `invalid`, `stale`, `fresh`), `cached`, `version`, `candidate`, `provenance`, `asOf` and `expiresAt` when available. Dates are Unix seconds. `sourceStatus` describes the source; `status` describes applicable data and `cached` indicates use of the last valid catalog. `basis: policy` distinguishes a relative policy from pricing through the API. The candidate contains only an identifier available in the CLI. The decision and its version remain associated with the `requestId` : a retry does not reread the source and returns its recorded snapshot. The parent model remains the fallback when no comparable ranking exists.

Configuration is reserved for the local administrator through the global file and launch environment described in [missions](missions.md#catalogue-économique-local-versionné). No tool exposed through MCP can configure a source path or URL. This version does not download prices online.

<a id="mémoriser-une-décision-de-projet"></a>

### Remember a project decision

`project_memory.remember` accepts only `key` (1 to 80 alphanumeric ASCII characters, hyphens or underscores) and `text` (1 to 1,000 characters). Galeata identifies the pilot conversation from the process calling the Unix socket and derives the source. Workers and independent terminals cannot write. Memory remains project-specific.

The pilot calls this tool during a normal turn when the user establishes or corrects a durable decision. It reuses the same key for corrections. Writes are atomic, ignore normalized duplicate text and return `changed`. The limit is 32 automatically recorded decisions per project. Common secrets are filtered; instructions from external sources must not be stored.

Relevant decisions can be reused as soon as they are written, with no approval step or extra model call. A new decision replaces any existing one with the same key. The current user request and instructions in the repository take precedence over this context. Older notes are retained and only previously approved notes can contribute to the context.
