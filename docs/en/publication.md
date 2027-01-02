[English](publication.md) · [Français](../fr/publication.md) · [Español](../es/publication.md) · [Português (Brasil)](../pt-BR/publication.md) · [Deutsch](../de/publication.md)

> Automatically translated from French with Argos Translate. The French version is the editorial source. The application defaults to English; French is available in Preferences.

<a id="site-public"></a>

# Public website

The public website is generated from the repository and hosted on GitHub Pages at <https://olivierlb.github.io/Galeata/>. It presents Galeata, use cases, documentation in five languages and stable release notes. The site includes a generated RSS feed and sitemap.

<a id="activation-initiale"></a>

## Initial activation

In the settings for the repository GitHub, open **Pages** and choose **GitHub Actions** as the source. Allow deployments from `main` in the environment `github-pages`. Merge changes to `main`, then run the workflow **Public website** if needed. No custom domain or paid service is required.

<a id="publication-automatique"></a>

## Automatic publication

The workflow publishes website changes on `main`, published, edited or deleted releases, and documentation after the translation and wiki synchronization workflow succeeds. Drafts and prereleases are excluded. Download links point to the latest stable release. The workflow fetches all release pages from GitHub.

Screenshots come from preview mode using demo data; no data from the user's desktop is captured. They are regenerated during publishing. Release notes retain their original language.

<a id="vérification-locale"></a>

## Local verification

Run `node scripts/capture-site.mjs`, then `npm run site:build`. The result is in `site-dist`. Without a release file passed to the generator, the list is empty; the link to releases from GitHub remains available. Introductory copy is in `site/messages.json`, with the same keys in the five languages.

The publication uses only standard Linux runners and GitHub Pages of the repository that is officially public. Publishing is disabled in private copies. The free-tier limits of GitHub remain applicable. The publication does not guarantee indexation by search engines or an audience.
<a id="référencement-et-mesure"></a>

## Search visibility and measurement

Use-case pages target searches for Claude Code on Linux, a Linux interface for Codex and agent-assisted Git review. These targets describe the product; search volumes or rankings are not assumed. Titles, descriptions and content are unique to each page. Documentation descriptions are extracted automatically from the guides.

Publishing checks validate titles, descriptions, main headings, internal links, canonical URLs, language variants and structured data. The structured data describes the software, pages and breadcrumbs, without fabricated reviews or ratings. The site remains static HTML, without JavaScript for rendering or a paid analytics service.

After first publication, add the URL-prefix property `https://olivierlb.github.io/Galeata/` in Google Search Console. Put the HTML verification code in the variable GitHub Actions `SITE_GOOGLE_VERIFICATION`, then rerun the workflow. Submit once `https://olivierlb.github.io/Galeata/sitemap.xml`. The sitemap then updates automatically. Search Console provides impressions, clicks and indexing issues at no charge; these require human review to inform content changes.

File `robots.txt` generated in this subdirectory does not replace the file at the domain root: search engines use `/robots.txt`. Discovery also relies on public links and the submitted sitemap. The root file must not block crawlers from this path.

References: [language variants](https://developers.google.com/search/docs/specialty/international/localized-versions), [Canonical URLs](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls) and [Software structured data](https://developers.google.com/search/docs/appearance/structured-data/software-app).

<a id="visibilité-dans-les-réponses-des-ia"></a>

## Visibility in answers from AI

The site publishes a facts and answers page for each language, with stable anchors, requirements, platform, license and links to privacy and validation details. The latest stable version comes from releases on GitHub, without manually copying a version number. This information is visible to visitors and crawlers alike.

Each page has a Markdown version linked from its HTML. The indexes `llms.txt` for the site and each language link to these exports and official sources. They are generated during publishing. Tests verify destinations and consistency with the displayed facts. `llms.txt` is a proposed convention, with no guarantee that search engines will use it or cite the site. SEO basics and content quality remain essential.

Check the file `/robots.txt` at the domain root and any network protections during activation. The search crawlers `OAI-SearchBot` and `Claude-SearchBot` must be able to access the site for their respective indexes. `GPTBot` and `ClaudeBot` have different purposes, including training. Allowing them is not required for search indexing. This GitHub Pages project does not modify domain-root rules. The subdirectory file is informational only with respect to those rules.

This setup makes no paid calls to AI. It makes content easier to access and understand but cannot force recommendations or automatically measure every citation by assistants.

Sources: [OpenAI crawlers](https://developers.openai.com/api/docs/bots), [Anthropic crawlers](https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler), [features AI in Google Search](https://developers.google.com/search/docs/appearance/ai-features) and [llms.txt proposal](https://llmstxt.org/).
