[English](privacy.md) · [Français](../fr/privacy.md) · [Español](../es/privacy.md) · [Português (Brasil)](../pt-BR/privacy.md) · [Deutsch](../de/privacy.md)

> Automatically translated from French with Argos Translate. The French version is the editorial source. The application defaults to English; French is available in Preferences.

<a id="politique-de-confidentialité"></a>

# Privacy Policy

This page describes the treatments in the code of Galeata 0.1.0 at 1 December 2026. Galeata is a local Linux application maintained in the repository [OlivierLB/Galeata](https://github.com/OlivierLB/Galeata). She's not asking for an account. Galeata. Its functions can initiate programs and contact the services described below.

<a id="données-conservées-sur-votre-machine"></a>

## Data stored on your machine

Plans, events of activity, handoffs, preferences and control results are kept in SQLite, in the Tauri application directory: normally `$XDG_DATA_HOME/dev.olivierlb.galeata`, or `~/.local/share/dev.olivierlb.galeata`. Metadata may contain project paths and texts that you or your agents have reported. They are not synchronized to an account Galeata.

The old elements of the conversations are also archived in this database to limit the RAM. This cache can contain messages, images, input and output of tools, diffs and decisions. It is isolated by project and conversation. Explicitly close a conversation removes its cache after the current writings; caches left by an application stop remain retained without automatic expiry. They are not exposed by the tools MCP and transmitted in diagnostics.

Resources panel reads short names, identifiers, CPU meters, resident memory and GPU meters available from processes Galeata and its descendants in Linux. He doesn't read their command arguments. The measurements and graph remain in memory, with no more than 30 samples, and are not sent to an external department. The chosen rendering mode is saved in the application directory.

The editor reads and writes files in projects you open. Sessions Codex and Claude Code are read from their local directories to allow their discovery and recovery; their files and preservation remain managed by these tools. User-selected language tool and server configurations can also be read or modified locally.

The tokens connections GitHub and GitLab embedded in the Linux Secret Service safe, under the service `dev.olivierlb.galeata`, with an entry associated with the project. They are not registered in SQLite. The disconnect function deletes this entry. Git uses your existing Git authentication mechanisms separately.

The [Missions](missions.md) also retain a private copy, instructions, abstracts, and recapture metadata. Integration and resolution logs can keep the necessary versions for recovery. After full integration, the copy is cleaned and a receipt remains retained; closing a conversation does not automatically delete its copy. The copy's sensitive file filter does not detect all secrets.

<a id="services-que-vous-utilisez-depuis-galeata"></a>

## Services you use since Galeata

| Function | Data likely to leave the machine | Recipient |
| --- | --- | --- |
| Codex or Claude Code | Messages, file references, context and operations transmitted by the CLI according to its configuration and authorisations | Supplier and tools configured in this CLI |
| Connection GitHub or GitLab | TokenAPI, identification of repository and requests for consultation | HTTPS origin configured for this connection |
| Fetch, pull or push Git | References and objects Git necessary for operation | Remotes configured in your repository |
| Terminal, controls, language servers and other programs launched | Data to which these programmes access, depending on their operation | Services used by these programmes |
| Planting reports, if a relay is integrated into the compilation | Filtered technical report described below | Planting relays and GitHub |

Provider policies apply to their services. The containment of MCP internal is not a sandbox for programs, CLI or other servers MCP you're launching.

<a id="mcp-interne"></a>

## MCP Internal

The Bridge `galeata-mcp` uses stdin/stdout and then a local Unix socket. It does not expose a public HTTP service. Tools can read instructions, search results and project diffs, or record statements from the plan and agents. Their answers become accessible to the customer MCP and its supplier according to the configuration of this customer. The server does not consult the trunk of tokens through these tools. Editing context sharing, disabled by default and project-enabled in preferences, can also transmit unrecorded selection and buffers to the client MCP. These snapshots are stored in memory, expire after 30 seconds and are deleted when deactivated. Separate permission allows semantic queries: configured language servers can be started and receive content on disk or full shared buffers. Their own treatments and network access remain applicable.

The application directory is in mode `0700` and the fashion socket `0600`. These permissions protect access between Linux users; they do not block another process run under your own account. See [contract MCP](mcp.md).

<a id="diagnostics-locaux-et-rapports-de-plantage"></a>

## Local diagnostics and crash reports

Local technical journals contain authorized transaction names, dates, durations, results and generic error codes. Raw arguments, file contents and error messages are not copied into these logs. Each newspaper is limited to about 512 Kio and the start-up cleaning keeps up to eight previous newspapers.

The crash snapshots contain a random identifier in relation to the version and the commit Compilation, Linux and its architecture, the digital version of the kernel, the type of display, dates, session duration, memory used and at most 32 technical events. Depending on the breakdown, they may include a panic category, source paths related to the repository Galeata, lines and symbols Galeataa fatal signal or native library identifiers. Recovery can read a limited portion of the process system log; only the technical identifiers selected are included in the report.

Conversations, content of projects, tokens, command arguments, user names, machine names, absolute paths and raw panic messages are excluded from these reports. The data received by the relay is again validated and filtered. The details of the diagram and its limits are described in the [relay guide](crash-relay.md).

**The sending is automatic when an HTTPS relay address has been integrated into the binary in the compilation.** Pending reports are reviewed at the next launch; WebKit crashes can be transmitted immediately. The current version does not offer a preference to disable this shipment. A compilation without `GALEATA_CRASH_ENDPOINT` Keeps reports locally. The requested judgments identified as such remain local.

The Cloudflare relay necessarily receives the IP address of the connection to process and limit queries. The relay application code does not add it to the reports and does not store it in its storage; This does not describe the processing specific to the Cloudflare infrastructure. The technical report is used to create or update a **issue Public** on the repository GitHub of the project. The token GitHub used for this remains on the relay side, never in the distributed application.

<a id="conservation-et-suppression"></a>

## Retention and deletion

Plans, preferences and events SQLite have no automatic expiry time. Co-operative file reservations add path and session identifiers in SQLite, with an expiration of 30 to 3,600 seconds; the expired lines are cleaned during the next mutations. Active bookings are visible to other agents of the same project to avoid collisions. Close Galeata and save what you want to keep before deleting its application directory. This removal does not remove files from your projects, or sessions from CLI, nor the entries of the system keyring : Disconnect services before deleting local data.

The recovery limits the pending gears to 16 gears of up to 32 Kio and keeps up to eight stopping gears requested. A successful report is removed from the local line. The Cloudflare relay does not keep complete reports in its Durable Object; it keeps the signatures and numbers ofissues without automatic expiry, up to a limit of 10,000 signatures, deduplication identifiers and meters. Diagram 2 report identifiers are deduplicated for 30 days. The details and behaviour of the old Node relay differ: see [relay guide](crash-relay.md).

The issues GitHub are not deleted automatically. To request the withdrawal of a published report, contact the maintainer from the [repository Galeata](https://github.com/OlivierLB/Galeata), indicating the number of theissue or identifying the report and without adding sensitive data. The withdrawal of a issue does not guarantee copies already made by third parties. Session files and external service data should be managed with these tools or providers.

<a id="contact-et-modifications"></a>

## Contact and changes

For a question about these treatments, use the contact means [repository Project](https://github.com/OlivierLB/Galeata). For a vulnerability or a secret leak, use the [private security alert](https://github.com/OlivierLB/Galeata/security/advisories/new), without publication in issue public.

This page is versioned with the code. A change in data flows must be accompanied by an update of this description.
