[English](missions.md) · [Français](../fr/missions.md) · [Español](../es/missions.md) · [Português (Brasil)](../pt-BR/missions.md) · [Deutsch](../de/missions.md)

> Automatically translated from French with Argos Translate. The French version is the editorial source. The application defaults to English; French is available in Preferences.

<a id="travail-isolé-dans-les-conversations"></a>

# Isolated work in conversations

Write in **Agents** as usual. There is no mission form, second objective to enter, or second agent to choose. The model's instructions tell it to delegate changes using the MCP mission tools. Simple questions do not create a copy.

<a id="un-travail-continu"></a>

## Continuous work

Each conversation currently has a single sequential executor. The pilot coordinates corrections and gathers results; this workflow does not orchestrate parallel workers.

The conversation remains the pilot. When the agent calls `mission.ensure`, Galeata prepares a private copy outside the project and associates the mission with this conversation. Repeated calls reuse the same mission. `mission.send` starts an executor using the conversation's provider, model and permission mode, then passes it the instruction. Subsequent corrections use the same copy and session if the provider supports resuming it.

The available messages from the pilot, subagents and executor appear directly in the unified thread in a stable chronological order, without opening a separate window. The main agent remains unnamed. Participants have stable display names, from `Agent Alpha` to `Agent Omega`, followed by a deterministic suffix if necessary. Their roles remain visible. These names do not affect agent identifiers or behavior. Results repeated by wait calls do not create duplicate message bubbles. The live stream and available history pages use the same presentation, with bounded loading per participant. Permission requests retain their controls and target agent. Technical details and mission actions remain available under **Isolated work**. It does not appear as a second tab to manage. At the end of its turn, Galeata notifies the pilot conversation so that it can inspect and present the result. A completed turn neither integrates nor deletes files.

Managed executors cannot start other missions through MCP or modify the pilot conversation's plan. This workflow keeps file changes in the copy; it does not fully sandbox commands or network access. A model can ignore its instructions, so provider permissions and authorization requests still matter. Ordinary project checks do not prove the validity of the copy; agent reports retain their declared provenance.

The mission executor appears as a single entry in Subagents. Activity announcements and executor tracking use the same identity and do not inflate the count. Pending permission requests remain visible when the view is closed. This entry provides secondary access to activity, interruption, optional change review and cleanup details. No separate Changes card duplicates these features. The subagents provided by the agent provider remain accessible without a mission. Activity and secondary actions can be collapsed; viewing the diff is optional. A mission consists of a private copy and its executor, managed by Galeata. The subagents created by the provider are delegations within its own session. Displaying them does not establish that multiple missions run in parallel or that all their results have been collected. The pilot has a bounded summary and must verify the available results.

<a id="intégration-automatique"></a>

## Automatic integration

When all the requested work is completed and verified, the pilot explicitly declares it with `mission.propose_integration`. Galeata stops the idle executor, checks the fingerprints of the copy and original, integrates all changes and cleans up the copy. No file selection or confirmation is required to apply the changes. Simply completing a turn never triggers this operation.

Viewing the diff remains optional through **Review changes**. Non-overlapping text changes are merged with a three-way merge. For other conflicts, the server retains the base, original and result in `.galeata-resolution` within the copy and returns `resolution_required` with a `resolutionId`. The pilot passes these versions to the executor using `mission.send`, asks it to resolve the conflict with reasoning and verification, then reads `mission.results` and declares the work ready again using this identifier and the current fingerprint (`fingerprint`). An expired identifier, a stale result fingerprint or a concurrent change to the original prevents this resolution from being applied. The user is not responsible for the technical merge. The original is checked again before each write. Attempts are limited to three declarations; repeated races require investigation without discarding results. Unsaved buffers pause integration. Saving them triggers a native retry of the recorded declaration. A durable journal retains fingerprints and the base and result versions. A new declaration by the owner automatically resumes interrupted integration, revalidating originals without further user approval. Completed writes are recognized and not repeated. If the original has changed, Galeata archives the journal, preserves the versions and returns to a three-way merge or delegated conflict resolution. Recovery conversion is persistent and does not change original files; it may be repeated after an interruption. The persistent three-attempt limit also applies to recovery. An error never justifies deleting results.

<a id="nettoyage-et-reprise"></a>

## Cleanup and recovery

After all changes have been applied, private copies are cleaned up and the receipt is retained. Abandoning a mission requires confirmation and destroys unapplied changes. Deleting a conversation stops its executors; their copies are not automatically deleted. Resuming the conversation session recovers the mission through its persistent context.

An interrupted integration preserves its log; the pilot can repeat the integration declaration to resume it. A file modified in the meantime causes a conflict; resuming never forces an overwrite. An incomplete integration cannot be cleaned up from the interface.

<a id="limites"></a>

## Limits

- Linux, with Claude Code or Codex installed. No repository based on Git or remote account is required; no branch or Git metadata is added to the original.
- Unsaved buffers block initial copy preparation and protect integration. Save them to allow the operation to resume.
- At most two managed executors are active per project. Pilot conversations remain independent.
- The copy is limited to 50,000 entries, 256 MiB and 2 MiB per file. Symbolic links and special files are rejected. Git metadata, dependencies, caches, and known environment or key filenames are excluded. This filter does not provide exhaustive secret detection.
- Review is limited to the first 500 files; automatic integration includes all changes. Text previews are limited to 128 KiB; binary files have no text preview.
- A delegated instruction is limited to 32 KiB; a mission accepts at most 256 instruction identifiers. The summary returned to the pilot is bounded. Detailed outputs remain accessible in the executor's activity view while its history is available.
- Copies are prepared off the UI thread, but detailed progress reporting and cancellation are not yet available. Empty directories, submodules and path-dependent configurations receive no special handling.
- An old workspace created through the experimental manual interface is not arbitrarily assigned to a conversation or automatically deleted.
- Agents do not remain active after closing Galeata. Persistent service, recurring tasks and remote execution remain planned features.


<a id="modèle-des-exécutants"></a>

## Executor models

The pilot retains its model. For a simple task, the executor uses a lower-cost model only if the same provider's catalog identifies one explicitly and unambiguously. Otherwise, it retains the parent model without claiming savings. The pilot can choose an available model or the parent profile on the first dispatch. Complex tasks use the parent model. After a reported difficulty or verification failure, switching requires justification. Only one switch per mission is allowed to prevent oscillation.

Switches take place between turns, in the same private copy, with session resumption when the CLI supports it. The catalog and confirmation of the switch are awaited for a bounded duration without holding the agents' lock. Work is not dispatched until the switch is confirmed. The actual model and reason appear in the existing Subagents entry. Permissions and images follow the usual workflow. No prices or cost rankings by family are fabricated; descriptions and names never influence rankings.


<a id="catalogue-économique-local-versionné"></a>

## Versioned local cost catalog

The workstation administrator can create `model-metadata.json` in the global data directory for Galeata (`$XDG_DATA_HOME/dev.olivierlb.galeata`, or `~/.local/share/dev.olivierlb.galeata`). To choose another local file, set `GALEATA_MODEL_METADATA_SOURCE=/chemin/catalogue.json` in the launch environment for Galeata. No MCP argument can change this path. Editing this file requires neither rebuilding nor restarting; changing the environment variable requires a restart. No additional external service or price download is enabled.

The catalog `resources/model-metadata.json` contains its version, review date and expiration date. Galeata prefers `gpt-6-luna` and `claude-haiku-5-5` for simple tasks if the CLI offers them. The ranking is specific to each provider and does not represent subscription pricing. The `claude-fable-5-2` model may use separately paid credits. It is excluded from the cost ranking.

Official sources: [Codex — models](https://developers.openai.com/codex/models), [Codex — pricing](https://developers.openai.com/codex/pricing), [Claude — models](https://platform.claude.com/docs/en/models/overview), [Claude Code — configuration](https://code.claude.com/docs/en/model-config).

The policy can be distributed as a JSON file independently of the binary. In Preferences → Agents, the Model metadata source field accepts an absolute path; leave it blank to restore the global catalog. Invalid files are rejected. This setting is only available in the native interface. The local source takes precedence over the legacy environment variable. To install a separately maintained revision in the global directory, run:

```sh
python3 scripts/update-model-metadata.py --catalog /chemin/politique-revisee.json
# Vérifier aussi l’accessibilité des références officielles, avec délai 10 s et 2 Mio maximum :
python3 scripts/update-model-metadata.py --catalog /chemin/politique-revisee.json --verify-sources
```

Without `--catalog`, the command installs the data delivered in `resources/model-metadata.json`. `--output` allows targeting the path selected in Preferences. The command rejects expired or future revisions and replaces the file atomically; it does not artificially extend dates. The maintainer must review official sources, update entries (identifiers, profiles and ranks), date the review and distribute the new JSON. The HTTP check verifies reference accessibility and does not infer rankings from their text. No automatic discovery of future models or silent online updates is claimed. Users can apply a new revision with the same command, without editing JSON or rebuilding Galeata.

Each entry may contain `policy: {"billingScope":"codex-cli-policy","rank":0}`. A lower rank is preferred only if the parent has a rank in the same scope and with the same provider. Ranks from different scopes are never compared. `basis: policy` and a translated reason distinguish this choice from price comparison via the API. Comparable structured API pricing takes precedence when available.

Each entry requires `provider` (identifier supplied by the CLI, for example `codex` or `claude`), `modelId` (exact identifier), `provenance` (a verifiable reference or explicit local policy), `asOf` and `expiresAt` (Unix seconds), and `capabilities` (a list of attested profiles, `simple` and possibly `images`). `cost: null` represents an unknown cost. A known cost includes `billing` (`api` or `subscription`), `currency`, `unit`, `input` and `output` (non-negative amounts in that unit). Subscription prices are never compared with API prices or ranked against each other. For API, only identical currencies and units are compared. A candidate must cost no more than the parent on either dimension and dominate all comparable candidates. No currency conversion or mixing of input and output prices is assumed. The complex and parent profiles retain the parent model.

The catalog CLI is always authoritative for availability. Adding a newly available identifier to JSON requires no code changes. Images also require the `images` capability for cost-based selection. Unknown costs and incompatible units are not ranked as prices, though an explicit policy may guide delegation. Missing capabilities exclude the candidate. Validity is limited to 31 days; files are limited to 256 KiB and 1,024 models, with duplicate entries and unknown fields rejected. The `model-metadata-cache.json` cache is replaced by renaming after complete validation. Missing or invalid sources retain the last valid cache. Expired entries are excluded. `sourceStatus` describes the source read; `status` describes whether the decision is applicable: `missing` if no model is available for the provider or there is no comparable basis, `stale` if the applicable entries are expired or future-dated, and `fresh` only when a current candidate exists. An unreadable cache is reported by `cacheStatus: invalid`. The version and provenance appear in the MCP decision and the Subagents entry. A still-valid cache can be used offline; otherwise the parent fallback applies without claiming savings.

The decision is retained with each `requestId`. A new instruction rereads the source; retrying the same request returns its recorded decision despite a later refresh. Model switching remains limited to one justified transition between turns. Only ordinary local files are read; no network timeout or provider endpoint is used. Data sizes are bounded, but a remote filesystem mounted in place of the local file may block its own operations. Use a file on a local disk.

The API references for models from [Anthropic](https://platform.claude.com/docs/en/api/http/models) and [OpenAI](https://developers.openai.com/api/reference/resources/models) do not provide a common cost/capability contract for subscriptions using the CLI. The current normalized CLI catalogs do not carry structured costs or documented policy ranks. This version therefore uses reviewed policy data without inventing a native pricing adapter. Marketing copy is not analyzed and no task data or secrets are transmitted.


Aliases are matched to a complete identifier only if the CLI explicitly provides `resolvedModel` ; the returned candidate remains the CLI's selectable identifier. No matching by prefix, family or display name is performed. Without a resolved native identity or an exact entry, the model remains unknown.
