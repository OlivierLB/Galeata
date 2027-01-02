[English](dependabot.md) · [Français](../fr/dependabot.md) · [Español](../es/dependabot.md) · [Português (Brasil)](../pt-BR/dependabot.md) · [Deutsch](../de/dependabot.md)

> Automatically translated from French with Argos Translate. The French version is the editorial source. The application defaults to English; French is available in Preferences.

<a id="dependabot--traitement-des-retours"></a>

# Dependabot: handling updates and alerts

<a id="mises-à-jour-pr-dependabot"></a>

## Updates (PR Dependabot)

`.github/dependabot.yml` opens weekly PRs for npm, Cargo and GitHub Actions.
The workflow `.github/workflows/dependabot-auto-merge.yml` enables automatic merging
on GitHub on these PRs, only for:

- patch updates (`semver-patch`) ;
- minor updates to a stable version (`>= 1.0`).

Merges occur only after required checks pass on `main`
(`frontend`, `native`). Manual review is still required for major updates and
minor updates to a `0.x` version (incompatible under SemVer).

Prerequisite for the repository : option « Allow auto-merge » enabled.

To limit PR count, patch updates are grouped into one
weekly PR per directory (root npm, crash-relay, Cargo). Minor
and major updates remain one PR per dependency: a minor `0.x` may
break compatibility and should not be merged in a batch.

<a id="mises-à-jour-ignorées"></a>

### Ignored updates

| Package | Ignored updates | Reason | When to remove |
| --- | --- | --- | --- |
| `monaco-editor` | minor (`0.x`) | 0.58 moves the API TypeScript (`typescriptDefaults`, `getTypeScriptWorker`…) used by `EditorSurface.tsx` and `languageClient.ts` ; PR #29 broke the build. | Remove the rule `ignore` on `.github/dependabot.yml` when migrating Monaco. |

<a id="écarts-de-dépendances-imposés"></a>

### Required dependency overrides

| Package | Installed version | Overridden requirement | Reason | When to remove |
| --- | --- | --- | --- | --- |
| `stanza` (documentation translation tool) | 1.12.2 | `argostranslate` 1.11.0 requires `stanza==1.10.1` | 1.10.1 is vulnerable to GHSA-v5jw-96jm-7h2c (CVE-2026-54499): unsafe pickle model loading. `scripts/requirements-docs.txt` is therefore installed with `pip install --no-deps`. | Return to normal installation when a new release of `argostranslate` accepts `stanza >= 1.12.2`. |

<a id="alertes-de-sécurité-acceptées"></a>

## Security alerts accepted

Each rejected alert is listed here with its justification.

| Advisory | Package | Decision | Justification |
| --- | --- | --- | --- |
| GHSA-wrw7-89jp-8q8g (RUSTSEC-2024-0429) | `glib` 0.18.5 (Rust) | Dismissed: vulnerable code not used | Transitive dependency of Tauri 2 → `gtk` 0.18; no upgrade is possible before Tauri migrates to GTK 4. `VariantStrIter` is called neither by Galeata nor its dependencies. |

An auto-triage rule (Settings → Code security → Dependabot rules) closes
this advisory automatically if it reappears. Do not target the entire package `glib` :
a future advisory that is genuinely reachable would be hidden.
