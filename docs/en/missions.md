[English](missions.md) · [Français](../fr/missions.md) · [Español](../es/missions.md) · [Português (Brasil)](../pt-BR/missions.md) · [Deutsch](../de/missions.md)

> Automatically translated from French with Argos Translate. The French version is the editorial source. The application defaults to English; French is available in Preferences.

<a id="travail-isolé-dans-les-conversations"></a>

# Isolated work in conversations

Write in **Agents** As usual. There is no mission form, second objective or second agent to choose. The instructions provided to the template ask him to delegate the changes with the tools MCP mission. Simple questions do not prepare any copies.

<a id="un-travail-continu"></a>

## Continuous work

A conversation currently has only one sequential performer. The pilot organizes the corrections and gathers the results; This route is not an orchestrator of parallel workers.

The conversation remains the pilot. When the agent calls `mission.ensure`, Galeata prepare a private copy out of the project and link the mission to this conversation. Repeated calls are reusing this mission. `mission.send` launches a performer with the same provider, model and conversation permission mode, and then transmits the instruction to him. The following corrections continue in the same copy and session when the supplier allows its resumption.

The available messages from the pilot, subagents and executers read directly in the global wire, in a stable chronological order, without opening a dedicated window. The principal remains unnamed. The participants have stable visual names, `Agent Alpha` to `Agent Omega`, then a deterministic suffix if necessary ; their role remains visible. These names do not change the identifiers or the functioning of the agents. Repeated results from wait calls do not create new bubbles. The direct flow and available historical pages share this presentation, with a limited load per participant. Applications for authorisation shall keep their controls and their receiving agent. The technical details and mission actions remain accessible under **Isolated work**. It does not appear as a second tab to administer. At the end of his turn, Galeata warns the pilot conversation so that she can examine and present the result. A completed turn does not integrate or delete files.

Managed performers cannot launch other missions MCP or modify the plan of the pilot conversation. File changes remain in the copy by this path; This does not constitute a complete containment of commands or network access. A model can ignore its instructions: the supplier's rights and requests for authorization remain important. Ordinary project controls do not prove the validity of the copy; the agent's reports keep their provenance declared.

The performing mission appears in a single entry of Sub-Agents. Activity announcements and tracking of this performer share the same identity and do not double the meter. Pending authorizations remain visible when the view is closed. This entry gives secondary access to activity, interruption, optional changes and cleaning details; No autonomous change card repeats this work. The subagents regular suppliers remain accessible without mission. Activity and secondary shares are foldable; the diff remains an optional consultation. A mission is a private copy and its execution is managed by Galeata. The subagents The vendor is an internal delegation at its session: their display does not demonstrate multiple parallel missions or a complete aggregation of their results. The pilot has a limited summary and must check the available results.

<a id="intégration-automatique"></a>

## Automatic integration

When all the requested work is completed and verified, the pilot explicitly declares it with `mission.propose_integration`. Galeata stop performing at rest, check the prints of the copy and the original, integrate all changes and then clean the copy. No file selection or application confirmation is required. A simple completed turn never triggers this operation.

Consultation of differences remains optional with **Review changes**. Non-duplicating text changes are merged into three versions. For other conflicts, the server keeps base, original and result in `.galeata-resolution` copy and return `resolution_required` with a `resolutionId`. The driver transmits these versions to running with `mission.send`, asks him a reasoned resolution and checks, then reads `mission.results` and re-declares ready work with this ID and current footprint (`fingerprint`). An outdated identifier, an old result mark or a concurrent change to the original prohibits the application of this resolution. No technical merger is entrusted to the user. The original is reverified before each writing. Attempts are limited to three statements; a repeated race imposes an investigation, without erasing the results. Unregistered buffers impose an expectation; their backup triggers a new native attempt at the already registered declaration. The durable journal keeps the prints and the basic and result versions. A new proprietary declaration automatically resumes the interrupted integration by revalidating the originals, without new user validation. The entries already made are recognized and are not repeated. If the original has changed, Galeata archive the journal, keep the versions and return by merger or resolution delegated to three versions. Recovery conversion is persistent and does not change any original files; it may be repeated after interruption. The persistent three attempts counter also applies to repeats. An error never justifies deleting the results.

<a id="nettoyage-et-reprise"></a>

## Cleaning and recovery

After full application, private copies are cleaned and the receipt is kept. A abandonment requires confirmation and destroys unimplemented changes. The deletion of the conversation stops its performers; their copies are not deleted automatically. By resuming the session of the conversation, the mission is restored thanks to its persistent context.

An interrupted integration preserves its log; the pilot can repeat the integration declaration to resume it. A file modified in the meantime causes a conflict; resuming never forces an overwrite. An incomplete integration cannot be cleaned up from the interface.

<a id="limites"></a>

## Limits

- Linux, with Claude Code or Codex installed. None repository Git or remote account required; none branch or metadata Git is added to the original.
- Unregistered buffers block initial copy preparation and protect integration; save them to allow recovery.
- Not more than two active executed performers per project. Pilot conversations remain independent.
- Copy limited to 50,000 entries, 256 Mio and 2 Mio per file. Symbolic links and special files are refused. Git metadata, dependencies, caches and names of environment files or known keys are excluded. This filter is not an exhaustive detection of secrets.
- Consultation limited to the first 500 files; Automatic integration includes all changes. Text previews limited to 128 Kio; binary do not have text preview.
- A delegated instruction shall contain no more than 32 Kio; a mission accepts no more than 256 instructional identifiers. The summary returned to the pilot is limited. Detailed outputs remain searchable in the performance activity as long as its history is available.
- Copies are prepared out of the thread interface, but their detailed progress and cancellation remain to be added. Empty folders, submodules and path-dependent configurations do not have specialized processing.
- An old space created by the manual experimental interface is not arbitrarily attributed to a conversation and is not deleted automatically.
- The officers shall not remain on duty after the closure of Galeata. Permanent service, recurrent tasks and remote execution remain planned developments.


<a id="modèle-des-exécutants"></a>

## Model of performers

The pilot retains his model. For a simple task, the executor uses an economic model only if the catalogue of the same supplier identifies one explicitly and unambiguously. Otherwise, he keeps the parent model without announcing savings. The driver can choose an available model or the parent profile from the first shipment. Complex tasks use the parent model; After a reported audit difficulty or failure, a transition requires justification. Only one transition is allowed per mission to avoid oscillations.

The changes take place between the rounds, in the same private copy, with resumed session when the CLI Allows it. The catalogue and confirmation of the change are expected for a limited period without keeping the agents locked. No unconfirmed change triggers the sending of work. The actual model and reason appear in the existing Subagent entry. Permissions and images follow the usual path. No tariff or economic classification per family is invented; descriptions and names never participate in the ranking.


<a id="catalogue-économique-local-versionné"></a>

## Local economic catalogue versioned

The post administrator may create `model-metadata.json` in the global data directory of Galeata (`$XDG_DATA_HOME/dev.olivierlb.galeata`, or `~/.local/share/dev.olivierlb.galeata`). To choose another local file, set `GALEATA_MODEL_METADATA_SOURCE=/chemin/catalogue.json` in the launch environment Galeata. No argument MCP does not allow to change this path. Editing this file does not require recompilation or restart; the environment variable requires a recovery. No additional external service or price download is enabled.

The initial catalogue `resources/model-metadata.json` is automatically initialized at the first decision, without configuration. Revision of December 2, 2026, valid 30 days: GPT-6 Luna is preferred to models Codex more powerful known for a simple task; Claude Haiku 5.5 is preferred to Sonnet 5.5 and Opus 5.5 when the CLI state their exact identifiers. These choices are a policy Galeata of targeted delegation, based on [OpenAI recommendations](https://developers.openai.com/api/docs/models), [Uses Codex](https://chatgpt.com/codex/pricing/) and [Haiku 5.5 official presentation](https://www.anthropic.com/claude-haiku-5-5). Capabilities and ranks are editorial policy decisions; they do not claim to measure a subscription rate or guarantee the success of a task. Unknown identifiers do not receive any implicit rank.

The policy is available independently of binary as JSON file. In Preferences → Agents, the Source field of model metadata allows you to choose its absolute path; leaving empty restores the global catalogue. An invalid file is refused. This configuration is reserved for the native interface. The local source is given priority over the historical environment variable. To install a revision kept separately in the global directory, launch:

```sh
python3 scripts/update-model-metadata.py --catalog /chemin/politique-revisee.json
# Vérifier aussi l’accessibilité des références officielles, avec délai 10 s et 2 Mio maximum :
python3 scripts/update-model-metadata.py --catalog /chemin/politique-revisee.json --verify-sources
```

Without `--catalog`, the command installs the data delivered in `resources/model-metadata.json`. `--output` allows to aim a path chosen in preferences. The command refuses an expired or future revision and replaces the file atomicly; it does not artificially renew the dates. The maintainer must review official sources, modify data entries (identifiers, profiles and rows), date the review and distribute the new JSON. HTTP check controls the accessibility of references and does not deduce any classification from their text. No autonomous discovery of future models nor silent online update is announced. The user can apply a new revision with the same command, without editing the JSON or rebuilding Galeata.

Each entry may contain `policy: {"billingScope":"codex-cli-policy","rank":0}`. A lower rank is preferred only if the parent has a rank within the same perimeter and the same supplier; rows of different perimeters are never compared. `basis: policy` and a translated reason distinguish this choice from a tariff comparison API. Rates API comparable structured structures remain a priority where they exist.

Each entry requires `provider` (identifier CLI, for example `codex` or `claude`), `modelId` exact, `provenance` (verifiable reference or explicit local policy), `asOf` and `expiresAt` (Unix seconds), and `capabilities` (list of certified profiles, `simple` and possibly `images`). `cost: null` represents an unknown cost. A known cost contains `billing` (`api` or `subscription`), `currency`, `unit`, `input` and `output` (positive or zero amounts in this unit). Subscription rates are never compared to rates API or classified among them. For API, only identical currencies and units are compared ; a candidate must cost as much as the parent on both dimensions and dominate all comparable candidates. No exchange rate or mix of input/output prices is assumed. Complex and parent profiles retain the parent model.

The catalogue CLI always has authority for availability. Adding a new ID available in JSON is enough without changing the code. Images also require capacity `images` for economic selection. Unknown costs and incompatible units are not classified as tariffs; However, an explicit policy can guide the delegation. The absent abilities exclude the candidate. The maximum period of validity is 31 days; files are limited to 256 Kio and 1,024 models, with rejection of duplicates and unknown fields. The cache `model-metadata-cache.json` is replaced by renaming after complete validation; an absent or invalid source retains the last valid cache. An expired entry is excluded. `sourceStatus` describes the source reading; `status` describes the applicability of the decision: `missing` if no model available from the supplier or no comparable basis, `stale` if the applicable entries have expired or future, and `fresh` only with a current candidate. An unreadable cache is reported by `cacheStatus: invalid`. The version and origin are set out in the decision MCP and entry Subagents. A valid cache can be used offline; Otherwise the parent withdrawal applies without announcing savings.

The decision is retained with each `requestId`. A new instruction repeats the source; a revival of the same request returns its registered decision despite an update. The model change remains limited to a motivated transition between towers. Reading only refers to local ordinary files; no network delay or supplier endpoint is used. Volumes are limited, but a remote file system mounted instead of the local file can block its own operations: use a file on local disk.

The API official models [Anthropic](https://platform.claude.com/docs/en/api/http/models) and [OpenAI](https://developers.openai.com/api/reference/resources/models) do not provide a common cost/capacity contract for subscriptions CLI. Catalogues CLI Current standardized policies do not carry a structured cost or documented policy rank, so this version uses revised policy data without inventing a native tariff adapter. No marketing text is analyzed and no task or secret data is transmitted.


The aliases are only reconciled with a complete identifier if the CLI explicitly provides `resolvedModel` ; the returned candidate remains the selectable identifier of the CLI. No prefix, family or name matches displayed are applied. Without a resolute native identity or exact entry, the model remains unknown.
