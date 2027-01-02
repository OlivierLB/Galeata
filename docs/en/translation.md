[English](translation.md) · [Français](../fr/translation.md) · [Español](../es/translation.md) · [Português (Brasil)](../pt-BR/translation.md) · [Deutsch](../de/translation.md)

> Automatically translated from French with Argos Translate. The French version is the editorial source. The application defaults to English; French is available in Preferences.

<a id="traduction-de-la-documentation"></a>

# Documentation translation

French in `docs/fr/` is the editable source. Pages in `docs/en/` are generated automatically with Argos Translate. Spanish versions (`docs/es/`), Brazilian Portuguese (`docs/pt-BR/`) and German (`docs/de/`) are then generated from English. All versions are published in the wiki. The README and wiki prioritize English, with a link to French. Documentation language is independent of the application setting.

<a id="langue-de-lapplication"></a>

## Application language

The interface defaults to English. In General Preferences, Language lets you select English, Français, Español, Português (Brasil) or Deutsch for all projects on the device, with overrides for each domain. For example: French globally, English for Git. A domain follows the global language unless it has an override. Changing the global language preserves overrides. Two buttons allow you to clear overrides or reset everything to English.

Changes apply immediately and synchronize across windows. Open files, drafts, conversations and dialog input are preserved. Monaco's internal menus remain in English. User content, agent responses, command output and external diagnostics are not translated. Older recorded events remain readable in their original language.

The interface catalogs are maintained in `src/i18n/en/`, `src/i18n/fr/`, `src/i18n/es/`, `src/i18n/pt-BR/` and `src/i18n/de/`, organized into ten domains: general, preferences, files, editor, Git, agents, plans, checks, pages and integrations. English defines typed keys; French uses the same keys and parameters. Use complete sentences, parameters for variable data, and locale-aware formatting for dates, numbers and plurals. Shared components follow the calling domain.

For a message persisted in state or an event, store a translation reference and an English fallback, then translate at render time. Native errors use a stable code and parameters in `src/i18n/errors.json` ; responses from MCP keep an English text envelope. Legacy strings and user text are never translation keys. Preferences are stored in `galeata:i18n`, including a version, the global language and overrides. Saving failures are reported; the selected language remains active in the window.

Check keys, parameters and JSX text with `npm run i18n:check`, followed by unit tests and browser scenarios. The scenario `tests/ui/language.spec.ts` covers default English, mixed languages, persistence, synchronization and preservation of editor content. Historical scenarios explicitly select French.

<a id="fonctionnement-automatique"></a>

## Automated workflow

On `main`, any change to French sources, the glossary or the generator triggers the workflow `Documentation and wiki`. You can also run it manually from `main`. The workflow translates only fragments missing from the cache, validates the documents, commits English and its cache to the repository, then publishes the wiki in the same run. No second workflow triggered by the commit by the bot is required.

This workflow uses free standard Linux runners for repositories that are public. It does not need a translation key for an API , a subscription or a personal computer left running. The token issued temporarily by GitHub Actions is used only to commit files and publish the wiki. A branch protection rule for `main` prohibiting commits by the bot can block the write. The failure appears in Actions without publishing a partially translated version.

The French–English 1.9, English–Spanish 1.0, English–Portuguese 1.9 and English–German 1.3 models are downloaded from Argos and verified by SHA-256 before installation in an isolated cache. Automatic Portuguese translations are adapted to Brazilian terminology in the interface catalogs. Dependencies are pinned in `scripts/requirements-docs.txt`. The model runs on the CPU. Text is not sent to a API that is remote; only the initial download of dependencies and the model needs network access.

<a id="modifier-ou-ajouter-une-page"></a>

## Edit or add a page

1. Edit the page in `docs/fr/`. For a new page, choose a stable technical filename and add links to the table of contents.
2. Start each page with the language navigation, replacing the file name:

```md
[English](../en/example.md) · [Français](example.md) · [Español](../es/example.md) · [Português (Brasil)](../pt-BR/example.md) · [Deutsch](../de/example.md)
```

3. Preserve commands, paths, identifiers and exact button labels using backticks. Text enclosed in French quotation marks is also preserved.
4. Check sources with `npm run docs:check`. Before the commit, regenerate the four languages with `npm run docs:translate` and include guides and their caches. The CI of the pull requests checks all translations using `npm run docs:check-translations`, without downloading a model. Stale translations block contributions. The publishing workflow checks generation again after integration.

To correct a translated term, edit the glossary in `docs/translation.json`, then regenerate the guides. To correct a phrase, add the exact source fragment and its translation to `docs/reviewed-translations.json` under the target language. Reviewed corrections override automatic translations. If the source text changes, the correction no longer applies. Do not edit generated guides or caches directly.

<a id="générer-et-vérifier-en-local"></a>

## Generate and verify locally

With Python 3.11 and curl, create a dedicated environment:

```sh
python3.11 -m venv .venv-docs
. .venv-docs/bin/activate
python -m pip install --no-deps -r scripts/requirements-docs.txt
npm run docs:translate
npm run docs:check
npm run docs:check-translations
python -m unittest discover -s tests -p 'test_translate_docs.py' -v
```

`scripts/requirements-docs.txt` pins all dependencies, including indirect dependencies. The option `--no-deps` installs exactly these versions. It is necessary, because `argostranslate` 1.11.0 requires `stanza` 1.10.1, which is vulnerable (CVE-2026-54499). See [Dependabot](dependabot.md#écarts-de-dépendances-imposés).

The first generation installs a model of around 67 MB. Its cache is in `~/.cache/galeata-docs`, configurable with `GALEATA_DOCS_CACHE`. The Python environment and models are not tracked in version control. The translated fragment cache is tracked to avoid retranslating unchanged text across machines or runs. Removing a source removes its translation on the next generation.

`docs:check-translations` works without Argos or network access when translations are up to date. It compares expected documents and their cache against the sources, detecting manual edits to English.

<a id="contrôles-et-limites"></a>

## Checks and limitations

The generator protects code blocks, inline code, link destinations, images and HTML tags. Checks verify linked files, local anchors and page correspondence. English pages retain explicit French anchors for links between guides. The wiki receives two distinct sets of pages, language navigation and redirects from the old French pages. Manually maintained wiki pages are preserved.

Machine translation does not guarantee semantic accuracy. Review security instructions and license summaries carefully before relying on them; the official text of [LICENSE](../../LICENSE) governs. Fragments separated by technical elements may lack context. Images and any embedded text are not translated.

<a id="attribution-du-modèle"></a>

## Model attribution

Argos Translate is MIT-licensed software. The packaged French–English model derives from the OPUS-MT model under CC BY 4.0: Jörg Tiedemann and Santhosh Thottingal, « OPUS-MT — Building open translation services for the World », EAMT 2020. Translations are generated from the French sources of Galeata ; the model is used without modification.

Sources: [Argos Translate](https://github.com/argosopentech/argos-translate), [OPUS-MT](https://github.com/Helsinki-NLP/OPUS-MT), [CC BY 4.0 license](https://creativecommons.org/licenses/by/4.0/), [billing GitHub Actions](https://docs.github.com/en/actions/concepts/billing-and-usage).
