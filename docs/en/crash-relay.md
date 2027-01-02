[English](crash-relay.md) · [Français](../fr/crash-relay.md) · [Español](../es/crash-relay.md) · [Português (Brasil)](../pt-BR/crash-relay.md) · [Deutsch](../de/crash-relay.md)

> Automatically translated from French with Argos Translate. The French version is the editorial source. The application defaults to English; French is available in Preferences.

<a id="relais-de-plantages--signalement-sans-compte-github"></a>

# Crash relay: account-free reporting to GitHub

Code: [`services/crash-relay/`](../../services/crash-relay/).

<a id="hébergement-retenu--cloudflare-workers-free"></a>

## Selected hosting: Cloudflare Workers Free

The preferred relay is now in [`services/crash-relay/cloudflare/`](../../services/crash-relay/cloudflare/). It uses a free HTTPS subdomain `galeata-crashes.<compte>.workers.dev` No server or domain purchased is required. Keep the account on **Workers Free** ; free Worker and Durable Object quotas block operations above the limits. Do not subscribe to a paid plan for this service.

The Worker uses the same validator and ticket format as the Node relay. A Durable Object with storage **SQLite** stores up to 10,000 signatures indefinitely, including across restarts, and caps total write attempts to GitHub (issue creation and counter updates) at **25 per UTC day**, including errors. Once the storage limit is reached, new signatures are rejected with HTTP 429 without deleting existing groups. Additional requests receive HTTP 429 and stay on the device for a later retry. Previously submitted signatures receive HTTP 204 without a new issue. The store contains only signatures, numbers of issues, random report IDs, states and counters; complete reports go directly to GitHub.

A Cloudflare rate limit of five requests per minute per IP protects the endpoint (approximate counter per point of presence). The relay code neither adds IP addresses to reports nor stores them. Request bodies are limited to 32 KiB. Worker application observability is disabled. A quota breach never produces a false delivery confirmation.

<a id="ce-qui-remonte-rapports-schéma-3"></a>

### What is reported (schema 3)

- **Rust panic** : category, file and line in Galeata, with a call stack limited to symbols in Galeata.
- **Fatal signal** (`SIGSEGV`, `SIGABRT`, `SIGBUS`, `SIGILL`, `SIGFPE`, `SIGQUIT`): recorded by a safe signal handler, after which the original behavior resumes.
- **WebKit display crash** : the web process ends while the window survives (blank page). The report is sent immediately, without waiting for a restart.
- **Native GTK/GLib error** : on restart, the system log for the terminated process is read again (`journalctl --user _PID=…`, limited to 200 lines and 3 s). Only identifiers are kept: domain (`Gtk`), level, C file and line, function, library names (`libpixbufloader-svg.so`) and indices (`missing_library`, `gtk_assertion`, `x_io_error`…). No raw messages or paths.
- A requested shutdown (`SIGTERM`, `SIGHUP`, `SIGINT` : logout, `kill`, Ctrl+C) is **not** a crash: it is recorded locally (`local-*.json`) and never transmitted.

Schema 2 reports are still accepted, with the same grouping signatures.

<a id="vérifications-locales-sans-compte-cloudflare"></a>

### Local checks without Cloudflare account

```sh
npm ci --prefix services/crash-relay/cloudflare
npm test --prefix services/crash-relay/cloudflare
```

The test builds with a pinned Wrangler version, then uses the actual `workerd` runtime through Miniflare. The API GitHub is mocked: validation, oversized-body rejection, failure and retry, deduplication across restarts, concurrency, per-client rate limits and daily caps. No real issue is created.

<a id="activation-dans-ton-compte"></a>

### Enable in your account

1. Create or use an account **Cloudflare Workers Free** and choose its subdomain `workers.dev`.
2. Allow deployment by a token from Cloudflare limited to Workers and Durable Objects in your account. Keep the token in the system keyring and pass it temporarily to Wrangler via `CLOUDFLARE_API_TOKEN`, with `CLOUDFLARE_ACCOUNT_ID`. Do not create a file containing the token locally, `.env` or `.dev.vars` in plaintext. No token is required for the above local checks.
3. Launch `npm run deploy --prefix services/crash-relay/cloudflare`. The configuration only creates the Worker, its limiter and the Durable Object SQLite available in the free plan.
4. In the Cloudflare dashboard, add the variable **secret** `GITHUB_TOKEN` (encrypted), with Issues write permission on `OlivierLB/Galeata` only. `GITHUB_REPOSITORY` is already configured without secret. Until the token is added, the relay returns HTTP 503.
5. Check `/health` (present configuration), then `/ready` : authenticated read from GitHub without creating an issue, cached for 15 minutes in the Durable Object. A token that is revoked or expires in less than 14 days returns HTTP 503. This read does not prove Issues write permission; verify it once by explicitly creating a test issue. If GitHub does not provide an expiration header, set `GITHUB_TOKEN_EXPIRES_AT` (ISO date) in Cloudflare variables. Without an available date, only the current validity is checked.
6. Save Address `https://galeata-crashes.<compte>.workers.dev/crashes` in secret GitHub `GALEATA_CRASH_ENDPOINT` (releases) and **variable** Actions of the same name: `scripts/install-local.sh` reads it using `gh` for local builds without writing it into the source. It can still be overridden by the build environment variable. The client uses an explicit User-Agent Galeata for automated clients on `workers.dev`.

A local build alone does not deploy the relay. Deployment requires your account and the GitHub secret on Cloudflare. A GitHub response lost after issue creation can exceptionally cause a duplicate on retry; the protocol for creating an issue is not strictly idempotent.

References: [Workers Free](https://developers.cloudflare.com/workers/platform/pricing/), [SQLite Durable Objects on the free plan](https://developers.cloudflare.com/durable-objects/platform/pricing/), [address workers.dev and User-Agent](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/).

<a id="exploitation-automatisée-sans-abonnement-supplémentaire"></a>

## Automated operation without additional subscription

The repository is public and uses standard Linux runners from GitHub Actions and the existing Cloudflare account on **Workers Free** . Do not enable Workers Paid, paid runners or any paid product. Free-tier limits still apply.

In GitHub → Settings → Secrets and variables → Actions, configure :

- `GALEATA_CRASH_ENDPOINT` : HTTPS address ending with `/crashes`, passed to release builds (overrides the default address). Publishing a tag fails if it is missing.
- `CLOUDFLARE_ACCOUNT_ID` : ID of the sole deployment account.
- `CLOUDFLARE_API_TOKEN` : token dedicated to this account, with Workers Scripts Edit and Account Settings Read permissions. Restrict it to this account and set an expiration. Do not reuse a global key or share the token in a conversation.

These values are not stored in tracked files. The relay address is necessarily visible in the distributed binary. `GITHUB_TOKEN` remains exclusively in the Worker's secrets; the deployment workflow does not replace it.

The workflow `Crash relay` tests PRs without secrets, then deploys relay changes to `main` only after passing its tests. A manual run from `main` allows redeployment. The daily check calls `/ready` and fails if the relay is unavailable, the token is invalid or expiration is approaching. Enable personal GitHub Actions failure notifications: GitHub → Settings → Notifications → Actions. Scheduled runs depend on GitHub ; they can be delayed or disabled after long periods of inactivity in the repository public.

Occurrences update the same issue even if closed, without reopening it automatically. An alarm batches counter updates hourly and retries after a failure or quota breach. It preserves the text of the issue and replaces only the counter block. Schema 2 reports are deduplicated by ID for 30 days (up to 100,000 IDs). Older reports without IDs can count retries. The counter therefore represents reports received, not a guaranteed number of distinct crashes. No complete report is stored in the Durable Object.

During migration, old signatures without an issue number remain deduplicated for their one-hour validity period; the associated issue is not imported automatically. A GitHub response lost after creation can still exceptionally cause a duplicate.

References: [deployment GitHub Actions](https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/), [Workers quotas](https://developers.cloudflare.com/workers/platform/limits/), [notifications Actions](https://docs.github.com/en/account-and-profile/managing-subscriptions-and-notifications-on-github/setting-up-notifications/configuring-notifications).

<a id="rapports-et-détection"></a>

## Reporting and detection

The application leaves a marker for each process and removes it on normal exit. At the next launch, markers for processes that no longer exist are examined. Requested shutdowns identified by their signal stay local; all others become pending reports. Multiple active windows are not considered crashes. A process disappearing without a recoverable signal is classified as an abnormal exit, without claiming to know its cause.

The extended report (schemas 2 and 3) contains:

- A random ID per report, the version and the commit used for the build.
- Linux, architecture, numerical kernel version and display type (Wayland/X11/unknown).
- Startup and latest snapshot timestamps, session duration and RSS memory in KiB.
- The last 32 technical events: allowed operation name, timestamp, duration, result and generic error code.
- For a Rust panic: category (assertion, unwrap, index, overflow or other), source file **on Galeata** relative to the repository, line, column and at most 32 call symbols from Galeata.

Raw panic messages, absolute paths, usernames, machine names, command arguments, file contents and conversations are excluded. The token for distinguishing reused PIDs stays only in the local marker and is removed from the submitted report.

An atomic snapshot is saved every 15 seconds and on every technical error. A panic triggers an immediate capture. The call stack depends on symbols available in the binary and may be empty in an optimized build. Schema 3 adds the fatal signal or available native identifiers to the snapshot. For SIGKILL or an interruption without recoverable diagnostics, only the last available snapshot can be recovered; the report does not claim to know the exact cause. A panic caught by the application is also retained on normal exit.

Failed submissions remain pending until the next launch (no more than 16 reports, 32 KiB per report). Relay validation reconstructs an allowlisted object and rejects arbitrary technical fields. Older minimal reports are still accepted.

Only an HTTP 204 response from the relay allows the client to delete a pending report. Local diagnostics distinguish `crash.report_sent`, `crash.report_rejected` (HTTP 400 or 413), `crash.report_deferred` (HTTP 429 or 5xx) and `crash.report_failed` (transport or unexpected response), without logging the address or response body. Tests compare allowed native operations with the relay validator and send a representative WebKit report to the real Worker runtime with GitHub mocked. The `/ready` check verifies access to GitHub ; it does not by itself verify compatibility with reports emitted by the application.

Deploy [`services/crash-relay/server.mjs`](../../services/crash-relay/server.mjs) with Node 24 behind an HTTPS proxy that limits request rate and size. Provide `GITHUB_TOKEN_FILE` through the server secret store and `GITHUB_REPOSITORY=OlivierLB/Galeata`. The token must have Issues write permission only for this repository. It is never included in the distributed application. The relay groups reports with the same version, build and panic signature (source, line and call stack) for one hour. Two different causes in the same version therefore create two issues. Deduplication is in memory and resets if the relay restarts.

The default relay only listens on `127.0.0.1:8787`. `GET /health` returns 204 if its configuration is present (this does not check the rights of token on GitHub). Users need no account. Tests send no actual report: the API GitHub is mocked.

<a id="déploiement-préparé"></a>

## Deployment templates

Files [`galeata-crash-relay.service`](../../services/crash-relay/galeata-crash-relay.service) and [`nginx.conf.example`](../../services/crash-relay/nginx.conf.example) on `services/crash-relay/` provide a starting point for a Linux server with Node 24, nginx and systemd supporting `LoadCredentialEncrypted` and `%d` (systemd 252 or later).

1. Copy `services/crash-relay/server.mjs` and `services/crash-relay/core.mjs` under `/opt/galeata-crash-relay/`, accessible for reading by the service.
2. Create encrypted secret in `/etc/credstore.encrypted/galeata-github-token` with `systemd-creds encrypt --name=github-token - /etc/credstore.encrypted/galeata-github-token`, providing the token on standard input from the server secret store. Do not put it in shell history or the repository.
3. Install the systemd unit, then run `systemctl daemon-reload` and `systemctl enable --now galeata-crash-relay`.
4. Adapt the domain and HTTPS certificates in the nginx template, then check `nginx -t` before reloading. The template limits request rate and report size; HTTP access is not logged.
5. Check `curl --fail http://127.0.0.1:8787/health`, then set the public build endpoint below. Creating the first real test issue must be an explicit check on the repository chosen.

These templates are not run automatically on the development machine. You must provide hosting, a domain and a server secret store to enable the service.

Compile the application with `GALEATA_CRASH_ENDPOINT=https://votre-service/crashes` set in the Rust build environment. Also pass the variable to the container if building with Docker. Without this configuration, reports stay local; no submission is reported as successful. The relay is provided but is not deployed by this change.

Contract GitHub : https://docs.github.com/en/rest/issues/issues#create-an-issue

Deployment References: [systemd credentials](https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html#Credentials), [nginx rate limiting](https://nginx.org/en/docs/http/ngx_http_limit_req_module.html).
