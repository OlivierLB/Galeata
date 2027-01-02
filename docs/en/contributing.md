[English](contributing.md) · [Français](../fr/contributing.md) · [Español](../es/contributing.md) · [Português (Brasil)](../pt-BR/contributing.md) · [Deutsch](../de/contributing.md)

> Automatically translated from French with Argos Translate. The French version is the editorial source. The application defaults to English; French is available in Preferences.

<a id="contribuer-à-galeata"></a>

# Contributing to Galeata

Fixes and improvements to the official project are welcome. For a significant change, first open an issue to discuss the requirements.

1. Create a fork and a branch dedicated to your change.
2. Follow the instructions for [development](development.md) and the conventions in [CLAUDE.md](../../CLAUDE.md).
3. Check the changes with the appropriate commands described in the [development guide](development.md).
4. Open a pull request targeting the next branch `release/X.Y.Z` using the appropriate template below. Before the first version tag, target `main`. Only the next branch for the repository official project may then open a PR against `main` ; see [publication process](development.md#cycle-de-publication).

<a id="traductions-obligatoires"></a>

## Required translations

Every change must be usable in English (`en`), French (`fr`), Spanish (`es`), Brazilian Portuguese (`pt-BR`) and German (`de`). English remains the default and fallback language.

All added or changed text must have five translations in the corresponding domain of `src/i18n/`, using identical keys and parameters. This includes errors, persisted messages, validations, tooltips and accessibility labels. The English fallback provides resilience but does not replace missing translations. User content, technical names and external output remain unchanged.

Check long German labels and narrow windows: buttons and fields must not overflow, and switching languages must preserve input. Use existing visual variables.

For documentation, edit the source files in `docs/fr/`, then regenerate the four translations with `npm run docs:translate`. Include the generated guides and their caches in the same contribution. Generation instructions are in the [translation guide](translation.md).

Before you commit, run `npm run i18n:check`, `npm test` and `npm run docs:check-translations`, as well as change-specific controls. The CI checks catalogs and documentation translations without downloading a model. Complete the multilingual checklist in the MR/PR template.

<a id="format-des-mrpr"></a>

## MR/PR format

Each MR (GitLab) or PR (GitHub) uses one of these three templates. The title follows Conventional Commits, for example `feat: add session search` or `fix: preserve terminal selection` ; write the description in English or French.

| Type | When to use it | GitHub | GitLab |
| --- | --- | --- | --- |
| Standard | Feature, enhancement or mixed change | [Default template](../../.github/pull_request_template.md) | [Default](../../.gitlab/merge_request_templates/Default.md) |
| Correction | Bug with expected behavior to restore | [Correction](../../.github/PULL_REQUEST_TEMPLATE/correction.md) | [Correction](../../.gitlab/merge_request_templates/Correction.md) |
| Maintenance | Documentation, dependencies, CI, standalone tests or refactoring without functional changes | [Maintenance](../../.github/PULL_REQUEST_TEMPLATE/maintenance.md) | [Maintenance](../../.gitlab/merge_request_templates/Maintenance.md) |

On GitHub, the standard template is the default description. For another type, copy the corresponding file. On GitLab, select the template from the description template list. The platform will offer these templates once they are merged into the branch by default.

The three models keep the same headings in the same order: `Context`, `Changes`, `Verification`, `Risks and deployment`, `References`. Keep these headings, replace instructions with facts and remove help comments. One sentence per section is enough for a small MR. Mark any inapplicable section as « N/A » or « Sans objet » with a short reason.

In the checks, list commands actually run and their results, then any checks not run and why. Include useful manual observations, particularly for visual changes. For fixes, describe reproduction steps and behavior before and after the change. Mention migrations, compatibility or deployment actions only where applicable.

Agents must read and fill out the template, even when creating a PR through CLI or MCP, then update the description if the scope changes. Standing rules are in [CLAUDE.md](../../CLAUDE.md#merge-requests-et-pull-requests) and [AGENTS.md](../../AGENTS.md).

<a id="licence-des-contributions"></a>

## Licensing of contributions

By submitting a contribution for integration into Galeata, you agree to submit it under the [PolyForm Shield 1.0.0](../../LICENSE). You must have the necessary rights to submit it. You retain your copyright; no transfer of ownership is requested.

Identify third-party materials and their licenses. Do not submit confidential code, secrets or incompatible licensed content.

<a id="utilisation-et-forks"></a>

## Use and forks

Personal and professional use and modification are permitted under the license terms. Forks intended for contributions are welcome. The license does not require contributions. It restricts offering competing products, including free ones, under its official text and exceptions. It does not technically block copies or generally prohibit forks on GitHub.
