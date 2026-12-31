[English](contributing.md) · [Français](../fr/contributing.md) · [Español](../es/contributing.md) · [Português (Brasil)](../pt-BR/contributing.md) · [Deutsch](../de/contributing.md)

> Automatically translated from French with Argos Translate. The French version is the editorial source. The application defaults to English; French is available in Preferences.

<a id="contribuer-à-galeata"></a>

# Contributing to Galeata

Fixes and improvements to the official project are welcome. For a significant change, first open an issue to discuss the requirements.

1. Create a fork and a branch dedicated to your change.
2. Follow the instructions [development](development.md) and the [CLAUDE.md](../../CLAUDE.md).
3. Check the changes with the appropriate commands described in the [development guide](development.md).
4. Open a pull request Next branch `release/X.Y.Z` with the adapted model described below. Before the first version tag, the target is `main`. Only the next branch preparation of the repository official can then open a PR to `main` ; see [publication process](development.md#cycle-de-publication).

<a id="traductions-obligatoires"></a>

## Compulsory translations

Each evolution must be usable in English (`en`), French (`fr`), Spanish (`es`), Portuguese (`pt-BR`) and German (`de`). English remains the default and emergency language.

Any text added or modified must have its five translations in the corresponding field of `src/i18n/`, with the same keys and parameters. This includes errors, persistent messages, validations, bulletins and accessibility labels. The English fold serves for robustness and does not replace a missing translation. User content, technical names and external outputs remain unchanged.

Check long German labels and narrow windows: no button or field must overflow, and a language change must keep the entries. Use existing visual variables.

For documentation, modify the sources of `docs/fr/`, then regenerate the four translations with `npm run docs:translate`. Include the generated guides and their caches in the same contribution. Generation instructions are in the [translation guide](translation.md).

Before you commit, run `npm run i18n:check`, `npm test` and `npm run docs:check-translations`, as well as change-specific controls. The CI checks catalogues and document translations without downloading a template. Complete the multi-lingual checklist of the MR/PR model.

<a id="format-des-mrpr"></a>

## Format of MR/PR

Each MR (GitLab) or PR (GitHub) uses one of these three templates. The title follows Conventional Commits, for example `feat: add session search` or `fix: preserve terminal selection` ; the description is in French.

| Type | When to use it | GitHub | GitLab |
| --- | --- | --- | --- |
| Standard | Mixed functionality, improvement or change | [Default model](../../.github/pull_request_template.md) | [Default](../../.gitlab/merge_request_templates/Default.md) |
| Correction | Bug with behaviour expected to recover | [Correction](../../.github/PULL_REQUEST_TEMPLATE/correction.md) | [Correction](../../.gitlab/merge_request_templates/Correction.md) |
| Maintenance | Documentation, dependencies, CI, tests alone or refactoring without functional change | [Maintenance](../../.github/PULL_REQUEST_TEMPLATE/maintenance.md) | [Maintenance](../../.gitlab/merge_request_templates/Maintenance.md) |

On GitHub, the standard model serves as the default description ; for another type, copy the contents of the corresponding file. On GitLab, select the template from the description template list. These models will be proposed by the platform once integrated into the branch default.

The three models keep the same headings in the same order: **Background**, **Changes**, **Verifications**, **Risks and deployment**, **References**. Keep these headings, replace the indications with facts and remove the help comments. One sentence per entry is sufficient for a small MR. A heading without application « Sans objet » with a short reason.

In the checks, indicate the commands actually executed and their results, then the controls not executed with their reason. Add useful manual observations, including visual modification. For a correction, describe the reproduction and behaviour before/after. Mention migration, compatibility or deployment actions only when applicable.

Agents must read and fill the template even when creating by CLI or MCP, then update the description if the perimeter changes. Sustainable rules are in [CLAUDE.md](../../CLAUDE.md#merge-requests-et-pull-requests) and [AGENTS.md](../../AGENTS.md).

<a id="licence-des-contributions"></a>

## Licensing of contributions

By submitting a contribution to be integrated Galeata, you agree to propose it under the licence [PolyForm Shield 1.0.0](../../LICENSE). You must have the necessary rights to submit it. You retain your copyright; no transfer of ownership is requested.

Report third party items and their licenses. Do not submit any confidential code, secrets or content whose license would be incompatible.

<a id="utilisation-et-forks"></a>

## Use and forks

Personal and professional use and amendments are permitted under the conditions of the licence. Forks to prepare a contribution are welcome. The license does not oblige to contribute; it restricts the supply of competing products, even free of charge, according to its official text and exceptions. It does not constitute a technical blocking of copies or a general prohibition of forks GitHub.
