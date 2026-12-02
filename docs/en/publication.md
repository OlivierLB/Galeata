[English](publication.md) · [Français](../fr/publication.md) · [Español](../es/publication.md) · [Português (Brasil)](../pt-BR/publication.md) · [Deutsch](../de/publication.md)

> Automatically translated from French with Argos Translate. The French version is the editorial source. The application defaults to English; French is available in Preferences.

<a id="site-public"></a>

# Public website

The public site is generated since the repository and hosted on GitHub Pages at Address <https://olivierlb.github.io/Galeata/>. It presents Galeata, use cases, documentation in five languages and notes of stable versions. An RSS feed and a sitemap are generated with the site.

<a id="activation-initiale"></a>

## Initial activation

In the parameters of repository GitHub, open **Pages** and choose **GitHub Actions** as a source. Allow deployments since `main` Environment `github-pages`. Merge changes to `main`, then run the workflow **Public website** If necessary. No custom domain or paid service is required.

<a id="publication-automatique"></a>

## Automatic publication

Workflow publishes site changes on `main`, releases published, modified or deleted and documentation after successful wiki translation and synchronization workflow. Drafts and preversions are excluded. Download links point to the latest stable version. Workflow recovers all release pages GitHub.

The catches come from the preview mode with its demonstration data; no user office data is captured. They are regenerated during publication. Version notes keep their original language.

<a id="vérification-locale"></a>

## Local verification

Run `node scripts/capture-site.mjs`then `npm run site:build`. The result is in `site-dist`. Without the release file provided as an argument to the generator, the list is empty; the link to releases GitHub remain available. Presentation texts are in `site/messages.json`, with the same keys in the five languages.

The publication uses only standard Linux runners and GitHub Pages repository Official public. It is disabled on private copies. Free limits of GitHub remain applicable. The publication does not guarantee indexing by search engines or an audience.
<a id="référencement-et-mesure"></a>

## Reference and measurement

The usual case pages target searches related to Claude Code on Linux, at a Linux interface for Codex and Git magazine with an agent. These targets describe the product; No research volume or ranking is assumed. The titles, descriptions and contents are specific to each page. Documentary descriptions are automatically extracted from guides.

Publication controls check titles, descriptions, main titles, internal links, canonical URLs, language variants and structured data. The data describe the software, the pages and their Ariane thread, without notices or notes invented. The site remains static HTML without JavaScript d) display or pay analysis service.

After the first publication, add the property with prefix of URL `https://olivierlb.github.io/Galeata/` in Google Search Console. Place HTML validation code in variable GitHub Actions `SITE_GOOGLE_VERIFICATION`then restart the workflow. Submit once `https://olivierlb.github.io/Galeata/sitemap.xml`. The Sitemap is then updated automatically. Search Console allows you to view impressions, clicks and indexing problems for free; These data require human consultation to decide on editorial developments.

File `robots.txt` generated in this subdirectory does not replace that of the domain root: the engines consult `/robots.txt`. The discovery is also based on public links and the sitemap submitted. No robot should be blocked in the root file for this path.

References: [language variants](https://developers.google.com/search/docs/specialty/international/localized-versions), [Canon URL](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls) and [structured software data](https://developers.google.com/search/docs/appearance/structured-data/software-app).

<a id="visibilité-dans-les-réponses-des-ia"></a>

## Visibility in the responses of AI

The site publishes a page of facts and answers by language, with stable anchors, prerequisites, platform, license and links to privacy and verification. The latest stable version comes from releases GitHub, without manually copied number. This information is visible to visitors and robots alike.

Each page has a Markdown version linked in its HTML. Indexes `llms.txt` the site and each language point to these exports and official sources. They are generated during publication; the tests verify their destinations and consistency with the facts displayed. `llms.txt` is a proposed convention, without warranty of use by an engine or citation. SEO fundamentals and content quality remain essential.

Check File `/robots.txt` at the root of the domain and possible network protections during activation. Research robots `OAI-SearchBot` and `Claude-SearchBot` must be able to access the site for their respective indexing. `GPTBot` and `ClaudeBot` are used for other purposes, such as training: their authorization is not a condition to be added for referencing. This project GitHub Pages does not change the rules of the domain root. The subdirectory file is only informative for these rules.

This introduction does not make any calls paying to the AI. It facilitates access and understanding of content; It does not force a recommendation or automatically measure all quotes in assistants.

Sources: [OpenAI robots](https://developers.openai.com/api/docs/bots), [Anthropic robots](https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler), [functions AI Google Search](https://developers.google.com/search/docs/appearance/ai-features) and [proposal](https://llmstxt.org/).
