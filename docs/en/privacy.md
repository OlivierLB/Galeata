[English](privacy.md) · [Français](../fr/privacy.md) · [Español](../es/privacy.md) · [Português (Brasil)](../pt-BR/privacy.md) · [Deutsch](../de/privacy.md)

> Automatically translated from French with Argos Translate. The French version is the editorial source. The application defaults to English; French is available in Preferences.

<a id="politique-de-confidentialité"></a>

# Privacy Policy

This page describes the data processing implemented in the code of Galeata 0.1.0 as of December 1, 2026. Galeata is a local Linux application maintained in the repository [OlivierLB/Galeata](https://github.com/OlivierLB/Galeata). No account with Galeata is required. Its features can launch programs and contact the services described below.

<a id="données-conservées-sur-votre-machine"></a>

## Data stored on your machine

Plans, activity events, handoffs, preferences and check results are stored in SQLite, in the Tauri application directory: normally `$XDG_DATA_HOME/dev.olivierlb.galeata`, or `~/.local/share/dev.olivierlb.galeata`. Metadata may contain project paths and text declared by you or your agents. It is not synchronized to an account with Galeata.

Older conversation content is also archived in this database to limit RAM use. This cache can contain messages, images, tool inputs and outputs, diffs and decisions. It is isolated by project and conversation. Explicitly closing a conversation deletes its cache after pending writes complete. Caches left when the application stops remain stored without automatic expiration. They are neither exposed through internal MCP tools nor included in diagnostics.

The Resources panel reads short names, IDs, CPU counters, resident memory and available GPU counters for Galeata processes and their descendants on Linux. It does not read their command arguments. Measurements and the graph remain in memory, with at most 30 samples, and are not sent to any external service. The selected rendering mode is saved in the application data directory.

The editor reads and writes files in the projects you open. Codex and Claude Code sessions are read from their local directories to allow discovery and resumption; these tools still manage their own files and retention. User-selected tool and language server configurations can also be read or changed locally.

The tokens for integrated connections to GitHub and GitLab are stored in the Linux Secret Service keyring, under the service `dev.olivierlb.galeata`, with an entry linked to the project. They are not stored in SQLite. Disconnecting deletes this entry. Git separately uses your existing Git authentication mechanisms.

The [missions](missions.md) also retain a private copy, instructions, summaries and resumption metadata. Integration and conflict resolution logs may retain the versions needed for recovery. After complete integration, the copy is cleaned up and a receipt is retained. Closing a conversation does not automatically delete its copy. The sensitive-file filter for the copy cannot detect every secret.

<a id="services-que-vous-utilisez-depuis-galeata"></a>

## Services used through Galeata

| Function | Data that may leave your machine | Recipient |
| --- | --- | --- |
| Codex or Claude Code | Messages, references to files, context and operations transmitted by the CLI according to its configuration and authorisations | Provider and tools configured in this CLI |
| Connection GitHub or GitLab | Token for the API, ID of the repository and read requests | HTTPS origin configured for this connection |
| Fetch, pull or push Git | Git references and objects needed for the operation | Remotes configured in your repository |
| Terminal, checks, language servers and other launched programs | Data accessed by these programs, depending on how they work | Services used by these programmes |
| Crash reports, if a relay is built in | Filtered technical report described below | Crash relay and GitHub |

Provider policies apply to their services. Restrictions on the internal MCP server do not sandbox programs, CLI or other servers MCP that you launch.

<a id="mcp-interne"></a>

## MCP Internal

The gateway `galeata-mcp` uses stdin/stdout followed by a local Unix socket. It exposes no public HTTP service. Tools can read project instructions, search results and diffs, or record plan and agent declarations. Responses become available to the MCP client and its provider depending on that client's configuration. The server does not access the tokens keyring through these tools. Editor context sharing, disabled by default and enabled per project in Preferences, can also send selections and unsaved buffers to the MCP client. Snapshots are kept in memory, expire after 30 seconds and are cleared when sharing is disabled. Separate permission enables semantic requests: configured language servers may be launched and receive on-disk content or complete shared buffers. Their own data processing and network access still apply.

The application directory is in mode `0700` and the socket in mode `0600`. These permissions protect access between Linux users; they do not block another process running under your own account. See the [contract MCP](mcp.md).

<a id="diagnostics-locaux-et-rapports-de-plantage"></a>

## Local diagnostics and crash reports

Local technical logs contain allowed operation names, timestamps, durations, results and generic error codes. Arguments, file contents and raw error messages are not copied into these logs. Each log is capped at about 512 KiB, and startup cleanup keeps at most eight previous logs.

Crash snapshots contain a random ID per report, the version and commit used for the build, Linux and its architecture, numerical kernel version, display type, timestamps, session duration, memory usage and up to 32 technical events. Depending on the failure, they may include a panic category, source paths relative to the repository Galeata, lines and symbols from Galeata, a fatal signal or native library identifiers. Recovery may read a bounded portion of the process's system log; only selected technical identifiers are included in the report.

Conversations, project contents, tokens, command arguments, usernames, machine names, absolute paths and raw panic messages are excluded from these reports. Data received by the relay is validated and filtered again. The schema and its limits are described in the [relay guide](crash-relay.md).

**Reports are sent automatically when an HTTPS relay address is built into the binary.** Pending reports are retried on the next launch; WebKit crashes may be sent immediately. The current version has no setting to disable submission. A build without `GALEATA_CRASH_ENDPOINT` keeps reports local. Shutdowns identified as requested remain local.

The Cloudflare relay necessarily receives the connection's IP address to process and rate-limit requests. The relay application code neither adds it to reports nor retains it in storage; this does not describe Cloudflare infrastructure's own data processing. The technical report is used to create or update a **issue that is public** on the repository GitHub of the project. The token GitHub used for this stays on the relay side and is never in the distributed application.

<a id="conservation-et-suppression"></a>

## Retention and deletion

Plans, preferences and events SQLite have no automatic expiration. Cooperative file reservations add paths and session IDs to SQLite, with an expiration of 30 to 3,600 seconds; expired rows are cleaned up on subsequent writes. Active reservations are visible to other agents in the same project to prevent collisions. Close Galeata and back up anything you want to keep before deleting its application data directory. This does not remove project files, sessions belonging to the CLI, nor the entries of the system keyring : disconnect services before deleting local data.

Recovery caps pending reports at 16 of up to 32 KiB each and keeps up to eight requested-shutdown reports. A successfully submitted report is removed from the local queue. The Cloudflare relay does not store full reports in its Durable Object; it retains signatures and numbers of issues without automatic expiration, up to 10,000 signatures, along with deduplication IDs and counters. Schema 2 report IDs are deduplicated for 30 days. The older Node relay differs in its details and behavior; see the [relay guide](crash-relay.md).

The issues GitHub are not deleted automatically. To request removal of a published report, contact the maintainer via the [repository Galeata](https://github.com/OlivierLB/Galeata), providing the number of the issue or the report ID without adding sensitive data. Removing an issue does not guarantee removal of copies already made by third parties. Session files and external service data must be managed through those tools or providers.

<a id="contact-et-modifications"></a>

## Contact and changes

For questions about this data processing, use the contact channels in the [repository for the project](https://github.com/OlivierLB/Galeata). For a vulnerability or secret leak, use the [private security reporting channel](https://github.com/OlivierLB/Galeata/security/advisories/new)rather than posting in a issue that is public.

This page is versioned with the code. Changes to data flows must be accompanied by an update to this description.
