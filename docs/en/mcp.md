[English](mcp.md) · [Français](../fr/mcp.md) · [Español](../es/mcp.md) · [Português (Brasil)](../pt-BR/mcp.md) · [Deutsch](../de/mcp.md)

> Automatically translated from French with Argos Translate. The French version is the editorial source. The application defaults to English; French is available in Preferences.

<a id="mcp-interne"></a>

# MCP Internal

<a id="connexion"></a>

## Connection

The binary `galeata-mcp` speaks JSON-RPC MCP on stdin/stdout, with one JSON message per line. It sends calls to the Unix socket of the process Galeata. Diagnostics go on stderr.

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

The actual configuration is visible in the preferences. Agents launched since Galeata receive their argument configuration: `-c mcp_servers.galeata…` for Codex, `--mcp-config` for Claude Code. Global user configurations are not rewritten. A session launched before a restart must be restarted from the IDE to receive the new socket.

The socket is in a fashion directory `0700` and has the mode `0600`. A gateway is linked to the project identifier. She refuses calls if the active file has changed. IDE prohibits project change as long as terminals remain in progress.

<a id="contrat-initial"></a>

## Initial contract

| Tool                    | Essential arguments                                               | Result                                             |
| ------------------------ | ------------------------------------------------------------------ | ---------------------------------------------------- |
| `mission.ensure` | `objective`, `criteria?` | Create or regain the mission of the conversation |
| `mission.send` | `requestId`, `text` | Send an instruction or correction to the same single performer |
| `mission.interrupt` | None | Stops running trick without deleting its files |
| `mission.status` | None | Mission, status and limited summary; `null` if absent |
| `mission.results` | None | Modified files and journal footprint, without application |
| `mission.propose_integration` | `resolutionId?`, `fingerprint?` | Declares ready work, integrates all safe changes and cleans the copy |
| `checks.status` | None | Existing controls, statements and indicators `stale` |
| `checks.output` | `id`, `checkId` | Limited output of an existing control |
| `activity.list` | `limit?`, `offset?`, `kind?`, `sessionId?` | `items`, `nextOffset`, limited to conversation |
| `session.get_handoff` | `sessionId?` | Last handoff conversation or `null` |
| `editor.get_context` | `includeContent?` | Shared context or `shared: false` |
| `plan.patch` | `revision`, `operations`, `objective?`, `document?` | Atomically modified plan |
| `activity.claim_files` | `sessionId`, `paths`, `ttlSeconds?`, `claimId?` | Temporary reservation and renewal ID |
| `activity.release_files` | `sessionId`, `paths`, `claimId` | Release of files from this reservation |
| `activity.list_claims` | None | Active bookings of the project, without release ID |
| `code.symbols` | `path`, `query?` | File symbols, or search in project with `query` |
| `code.definition` | `path`, `line`, `column` | Definitions in the project |
| `code.references` | `path`, `line`, `column`, `includeDeclaration?` | References in the project |
| `code.diagnostics` | `path` | Instant diagnosis available |
| `workspace.search_files` | `query`, `offset?`                                                 | `items`, `nextOffset`                                |
| `workspace.search_text`  | `query`, `offset?`                                                 | File, line, text and next page              |
| `workspace.get_context`  | None                                                              | Project, Git, plan, AGENTS.md / CLAUDE.md at the root |
| `git.get_status`         | None                                                              | Branch and local changes                        |
| `git.get_diff`           | `path`, `staged?`                                                  | Original/modified versions and patch                 |
| `plan.get`               | None                                                              | Objective, steps and revision                         |
| `plan.update_step`       | `revision`, `id`, `status`, `note?`                                | New plan                                         |
| `plan.set`               | `revision`, `objective`, `steps`, `document?`                      | New plan (unchanged steps keep their state)   |
| `plan.propose_change`    | `revision`, `reason`, `objective`, `steps`                         | Proposal to be considered in the activity               |
| `activity.report`        | `message`, `sessionId`, `status`, `parentId?`, `files?`, `stepId?` | Dated Event                                       |
| `verification.record`    | `message`, `command`, `exitCode`, `stepId?`, `sessionId?`          | Report declared                                      |
| `session.save_handoff`   | `message`, `sessionId`, `nextAction`, `stepId?`                    | Continued transition                                  |
| `ui.open_file`           | `path`, `line?`                                                    | Display request                                  |
| `ui.show_diff`           | `path`, `staged?`                                                  | Display request                                  |

The stage states are `pending`, `in_progress`, `blocked`, `done`. State of activity `running`, `blocked`, `done`. Research uses `rg` and Git readings use `git`, with structured arguments and limited execution. Tools `code.*` can start the allowed language servers in the project preferences. There is no tool for push Git, an arbitrary writing in the original project, a terminal launch or access to the safe tokens. Mission tools allow private copying and agent execution in this copy, subject to vendor permission. The limits are detailed in [safety guide](security.md) and data flows in the [privacy policy](privacy.md).

<a id="annotations-des-outils"></a>

### Annotations of tools

Each tool explicitly declares the four booleans of the [specification MCP](https://modelcontextprotocol.io/specification/2025-06-18/schema#toolannotations) :

| Tools | `readOnlyHint` | `destructiveHint` | `idempotentHint` | `openWorldHint` |
| --- | --- | --- | --- | --- |
| `mission.status`, `mission.results`, `workspace.search_files`, `workspace.search_text`, `workspace.get_context`, `git.get_status`, `git.get_diff`, `plan.get`, `checks.status`, `checks.output`, `activity.list`, `session.get_handoff`, `editor.get_context`, `activity.list_claims` | `true` | `false` | `true` | `false` |
| `plan.set`, `plan.update_step`, `plan.patch`, `activity.claim_files`, `activity.release_files` | `false` | `true` | `false` | `false` |
| `mission.ensure`, `mission.interrupt`, `plan.propose_change`, `activity.report`, `verification.record`, `session.save_handoff`, `ui.open_file`, `ui.show_diff` | `false` | `false` | `false` | `false` |
| `mission.send` | `false` | `false` | `false` | `true` |
| `code.symbols`, `code.definition`, `code.references`, `code.diagnostics` | `false` | `false` | `false` | `true` |

`mission.propose_integration` is a destructive writing (`readOnlyHint: false`, `destructiveHint: true`, `idempotentHint: false`). Changes to the plan and reservations can replace existing data. Other entries add an event or request a display. Semantic tools can start a configured process and transmit a document to it, so they are not advertised as effects-free readings or as a closed environment. These annotations describe the effects; access controls remain applied by the server.

<a id="contrôles-activités-et-reprise"></a>

## Controls, activities and recovery

`checks.status` and `checks.output` consult only controls already launched since the EID. The last eight executions are available; the preserved outputs are limited to 16 Kio by control. `stale` indicates that a project change or restart makes the pre-context result current. These tools do not create evidence `galeata_observed` and do not execute a command. An output can contain the texts produced by your program: the client MCP and its supplier can access it.

`activity.list` filter the conversation before pagination: 20 default events, 50 maximum, response limited to 256 Kio. `nextOffset` allows you to continue reading. For the very big plan events, `data.truncated: true` replaces detail; consult `plan.get` for the current plan. `session.get_handoff` search directly for the last handoffeven though more than 100 events have been recorded since then. He's not reading another conversation. Old bridges without conversation only consult the historical context of the project.

<a id="partager-le-contexte-éditeur"></a>

## Share Editor Context

In **Preferences → General → Agent context**, activate « Partager le contexte éditeur avec les agents » for the current project. This choice is disabled by default, stored locally and reserved for the interface. The MCP cannot activate.

`editor.get_context` Returns the active file, buffer metadata and selected range. With `includeContent: true`it also includes the text of the buffers and selection, including unrecorded changes. No more than 20 buffers are published, with priority to the active file and then to the modified files: 16,000 UTF-16 units per buffer, 32,000 in total and 4,000 for selection. `truncated` reports the limits reached. Backend refuses publications exceeding 256 Kio and off-project roads. Without publication for 30 seconds, the answer indicates `available: false` ; A refresh occurs every 10 seconds and after the changes of the editor. Content is not recorded in SQLite. Disable instant clear backend sharing.

<a id="modifier-le-plan-sans-le-renvoyer-entièrement"></a>

## Modify the plan without returning it entirely

`plan.patch` accepts from 1 to 100 operations, applied in their order:

- `add` : `id`, `title`, possibly `status`, `note`, `beforeId`.
- `update` : `id`, then fields `title`, `status` or `note` to be amended.
- `move` : `id`with `beforeId` to insert before another step; place at the end.
- `remove` : `id` delete explicitly, including a completed step if desired.

```json
{"revision":5,"operations":[{"op":"add","id":"tests","title":"Vérifier le correctif"},{"op":"update","id":"lecture","status":"done"},{"op":"move","id":"tests","beforeId":"livraison"}]}
```

The non-target and historical fields of the other steps are retained. An invalid operation cancels the whole lot, without added event or revision consumed. An outdated revision produces `REVISION_CONFLICT` ; Read it again before you try again.

<a id="réserver-des-fichiers-entre-agents"></a>

## Reserve files between agents

`activity.claim_files` reserves 1 to 100 file paths, existing or to be created in an existing folder. The duration is 900 seconds by default, between 30 and 3,600 seconds. The acquisition of the lot is atomic; a conflict returns `FILE_CLAIM_CONFLICT` without partial reservation. Paths are standardized to also detect aliases by symbolic link.

Keep `claimId` fired. Pass it with the same `sessionId` allows to renew or extend the reservation in the same conversation. `activity.release_files` demands these two identifiers and the paths to be released. Release IDs are not exposed by `activity.list_claims`. A maximum of 500 files are reserved per project; expired reservations stop blocking other agents and are cleaned at the next transfer. They remain closed to maintain their remaining duration.

Reservations are **cooperatives** They report a collision between agents, without blocking the scripts of the terminal or editor. The list covers all conversations in the project and contains paths, proprietary sessions and expiry dates. It contains no messages or handoffs other conversations.

<a id="navigation-sémantique"></a>

## Semantic navigation

Enable separately « Autoriser la navigation sémantique des agents » in project preferences. Local servers must be installed and their configuration remains that of the editor. The client MCP does not select an executable, process arguments, or method LSP Arbitrary. Configured processes remain trusted programs with their own access, including network.

The four tools `code.*` use sessions LSP separate from those of the publisher. They read the file on disk, or a full shared buffer when available; `source` indicates `disk` or `editor`. A truncated buffer is not used for analysis. The entry rows and columns start at 1, the columns follow UTF-16; the exit beaches keep the conventions LSP, from 0. Results are standardized, limited to 200 items and project files. `truncated` Report a limit reached. Server responses and text fields are limited.

Diagnosis is an asynchronous snapshot (`snapshot: true`) : an empty list does not prove that the server has completed its analysis. Disable semantic authorization stops servers dedicated to MCP. None of these tools apply a change, renaming or code action.

<a id="cohérence"></a>

## Coherence

Read `plan.get` before changing a step. Pass the read revision to `plan.update_step`. A deviation produces an error `REVISION_CONFLICT` ; Read and reconcile before trying again. Do not try again with a guessed revision.

Agents launched since Galeata receive instructions (`--append-system-prompt` for Claude Code, `developerInstructions` for Codex) : keep the plan up to date without being asked, with `plan.set` each new task or change of objective (and detailed markdown plan in `document`), then `plan.update_step` at the beginning and end of each stage. These tools are automatically authorised (`--allowedTools mcp__galeata` ; Codex : `mcp_servers.galeata.default_tools_approval_mode="approve"`). A plan taken from the history of a conversation `tracked: false` and `proposedAt` : his progress has not been followed, and the taken agent must indicate the actual status of the steps at his next message. The first real state change removes this marker. `plan.propose_change` remains available to submit a change for validation. Its acceptance uses its basic revision: if the plan has evolved in the meantime, an updated proposal is needed. The plan update and its historical event are written in the same transaction SQLite.

`verification.record` always produces a report `agent_reported`. It cannot certify a performance observed by Galeata. Status `done` is a statement by the author, independent of the checks.

<a id="limites-de-transport"></a>

## Transport limits

Negotiation of versions `2024-11-05`, `2025-03-26`, `2025-06-18`. Tools only: no resources, quick, HTTP streaming or subscriptions MCP in first version. Compatibility with the exact client versions remains to be tested.

Entry messages limited to 1 Mio, gateway responses to 4 Mio, events to 128 Kio, searches to 200 results per page. The server accepts up to 16 simultaneous connections. Notifications without ID are not answered. Tool execution errors use `isError: true`.

<a id="plans-par-conversation"></a>

### Plans by conversation

Agents launched in Galeata receive a bridge MCP related to their conversation (`--conversation`). Plan calls are resolved on the server side to this context, regardless of the tab displayed. The plan is retained on resumption with the vendor's session identifier. The old gateways without context keep the historical plan of the project, without copying it in the new conversations.

The checklist evolves after each message: adding new tasks without duplicates, preserving completed tasks, reopening corrections and progressing declared during work. A check box remains a declaration of achievement.

<a id="suivi-des-sous-agents"></a>

### Follow-up subagents

The statements received via a conversation gateway carry a `conversationScope` added by Galeata. `activity.list` interface side can be filtered by `conversationId` ; this identity is resolved on the server side towards the persistent context of the conversation. Former statements without context are not arbitrarily attributed to a conversation.

Standardised events `toolInput` retain the arguments of the delegations to display the original complete instructions. The foot of the message field opens a window with an active sub-agent tab, its declared tasks and reporting. Finishes remain accessible with « Inclure les terminés ». A missing data remains reported as untransmitted.

`activity.report` also accepts `name`, `initialPrompt` and `tasks` (Table of texts). The pilot retains the sub-agent's identity and indicates its `parentId` ; the list `tasks` describes his work in progress and can be emptied at the end.

<a id="missions-rattachées-à-la-conversation"></a>

## Conversation-related missions

The six mission tools require a bridge linked to a native conversation. Transportation provides this identity: the scheme prohibits the choice of another owner or other mission identifier. Historical gateways without conversation cannot use them. Isolated performers cannot delegate recursively through these tools, nor can they modify the pilot's plan.

`mission.ensure` is the automatic creation point: no preparation action is requested from the user. The context of the conversation, preserved during its resumption, finds its existing copy. `mission.send` returns immediately; a repeated call with the same `requestId` and the same text does not send a second instruction. A different text with this identifier is refused. A new correction message uses a new identifier. The server refuses a new instruction during an active turn and limits the runtime to two per project.

`mission.status` presents a summary of no more than 16,384 characters, the status of the last round and requests for intervention. A distinction must be made between living processes, active turns, successful turns and integration. `mission.results` consult no more than 500 changes to rest. `mission.propose_integration` explicitly declares the end of work, stops a performer at rest, integrates all changes without conflict or modified buffers, and then cleans the copy. A finished trick is never enough. `mission.interrupt` Just stop the current turn. Applications for authorization of the executing party are presented in the conversation with the usual controls.

Automatic integration is triggered by the driver with `mission.propose_integration`. Recovery and abandonment remain available in the interface. They check the owner, the absence of active execution, the fingerprints of the files and the log of integration. Checks performed or reported by the agent do not become evidence `galeata_observed` by the use of missions. See [isolated work path](missions.md).

In the event of a conflict that cannot be merged automatically, `mission.propose_integration` Return `resolution_required`, an identifier and paths of the three versions retained. The pilot delegates their resolution in the copy, requires verifications and renews the statement with `resolutionId` and the current `mission.results` in `fingerprint`. Both values are related to persistent resolution; expired identifiers and fingerprints shall be refused prior to any application. The answers `retry_required` report a race with the original; `retry_limit` limit attempts to three, without deleting results. Unregistered buffers are never crushed. Only one sequential performer is available per conversation.

The same statement automatically resumes an interrupted log, under file lock and conversation owner controls. The saved versions and entries already made are revalidated. An original divergence leads to the protocol `resolution_required` after long-term archiving of the newspaper, without blind replacement. The persistent counter also limits these covers. Performers and transports without owners cannot declare integration or take over a newspaper.

The buffer backup allows the native recovery of a pending declaration. Disrupted newspapers are revalidated in a new pilot statement; the resume retains the versions and respects the same limits. The [mission guide](missions.md) details this journey and distinguishes missions and subagents the supplier.


<a id="modèle-des-exécutants-privés"></a>

### Model of private performers

`mission.status` Exhibit `availableModels`the catalogue actually received from CLI the pilot. `mission.send` accept `taskProfile` (`simple` default, `complex`, `parent`), `model` among the identifiers of this catalogue and `escalationReason` (up to 2,000 characters). These parameters contribute to the identity of `requestId` : a different repetition is refused.

The simple profile seeks a supplier description containing explicitly « lowest cost », « most cost-effective » or « Fast and affordable model for easier tasks. ». Without this information, the profiles use the parent model and report `parent_fallback` ; No quantified savings are assumed. The choice remains between towers. A transition requires justification and a second transition is refused. The supplier and pilot model do not change. `parent` allows to request the parent model at the first shipment.

The Subagent View displays the actual model received from CLI and the reason for the choice. This first policy does not have economic profiles per family or a general ranking of capacity. It therefore does not guarantee an economy with catalogues without explicit economic descriptions. The catalogue is read without blocking waiting; If no catalogue is received, the parent withdrawal is used.


Example verified in the [public catalogue Codex](https://github.com/openai/codex/blob/main/codex-rs/models-manager/models.json) December 2, 2026: the description of `gpt-6-luna` indicates an affordable model for simple tasks. If it is actually present in the catalogue received from CLI, the simple profile recognizes it. Descriptions of speed alone or maximum capacity are not sufficient to establish an economic advantage: a catalogue limited to `gpt-6.2-sol` and `gpt-6.2-astra` So keep the parent. The test uses an extract of public metadata, without assuming the availability of such identifiers in a given account.


<a id="métadonnées-du-modèle-de-mission"></a>

### Metadata of the mission model

The `mission.send` and persistent state `modelMetadata` : `status` (`missing`, `invalid`, `stale`, `fresh`), `cached`, `version`, `candidate`, `provenance`, `asOf` and `expiresAt` where available. Dates are Unix seconds. `sourceStatus` describes the source; `status` describes the applicable data and `cached` indicates the use of the last valid catalogue. `basis: policy` separates a relative tariff policy API. The candidate contains only one ID available in the CLI. The decision and its version remain associated with the `requestId` : a retry does not read the source and returns its snapshot. The parent model remains the decline without comparable ranking.

The configuration is reserved for the local administrator via the global file and launch environment described in [missions](missions.md#catalogue-économique-local-versionné). No tools MCP does not configure a source path or URL. This version does not download any prices online.

<a id="mémoriser-une-décision-de-projet"></a>

### Memorize a project decision

`project_memory.remember` accept only `key` (1 to 80 alphanumeric ASCII characters, dashes or accents) and `text` (1 to 1,000 characters). Galeata identifies the driver conversation from the process calling on the Unix socket and deduces the source. Independent performers and terminals cannot write. The memory remains unique to the project.

The pilot calls this tool for a normal turn when a sustainable decision is made or corrected by the user. He reuses the same key for a correction. Writing is atomic, ignores standard text duplicates and returns `changed`. The limit is 32 automatic decisions per project. Common secrets are filtered and instructions from external sources should not be stored.

The relevant decisions are reusable as soon as they are written, without validation or additional call to the model. A new decision replaces that of the same key. Current user demand and user instructions repository above this context. Old notes are retained and only those already approved can contribute to the context.
