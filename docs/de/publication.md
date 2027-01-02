[English](../en/publication.md) · [Français](../fr/publication.md) · [Español](../es/publication.md) · [Português (Brasil)](../pt-BR/publication.md) · [Deutsch](publication.md)

> Automatisch mit Argos Translate übersetzt. Die französische Fassung ist die redaktionelle Quelle. Die Anwendung startet auf Englisch; die Sprache lässt sich in den Einstellungen ändern.

<a id="site-public"></a>

# Öffentliche Website

Die öffentliche Website wird generiert aus dem Repository und gehostet auf GitHub Pages unter <https://olivierlb.github.io/Galeata/>. Sie präsentiert Galeata, Anwendungsfälle, Dokumentation in fünf Sprachen und Hinweise zu stabilen Releases. Die Website enthält einen generierten RSS-Feed und eine Sitemap.

<a id="activation-initiale"></a>

## Erstaktivierung

In den Einstellungen für das Repository GitHub, offen **Seiten** und wählen **GitHub Aktionen** als Quelle. Erlauben Sie Bereitstellungen von `main` in der Umgebung `github-pages`Zusammenführung von Änderungen `main`Führen Sie dann den Workflow aus **Öffentliche Website** bei Bedarf. Eine eigene Domain oder ein kostenpflichtiger Dienst sind nicht erforderlich.

<a id="publication-automatique"></a>

## Automatische Veröffentlichung

Der Workflow veröffentlicht Website-Änderungen am `main`, veröffentlichte, bearbeitete oder gelöschte Releases sowie Dokumentation nach erfolgreichem Übersetzungs- und Wiki-Synchronisierungsworkflow. Entwürfe und Vorabversionen sind ausgeschlossen. Download-Links verweisen auf die neueste stabile Version. Der Workflow ruft alle Release-Seiten ab von GitHub.

Screenshots stammen aus dem Vorschaumodus mit Demodaten; dabei werden keine Daten vom Desktop des Benutzers erfasst. Sie werden bei der Veröffentlichung neu generiert. Release-Hinweise bleiben in ihrer ursprünglichen Sprache.

<a id="vérification-locale"></a>

## Lokale Überprüfung

Lauf `node scripts/capture-site.mjs`, anschließend `npm run site:build`Das Ergebnis ist in `site-dist`. Wird dem Generator keine Release-Datei übergeben, bleibt die Liste leer; der Link zu den Releases von GitHub bleibt verfügbar. Der Einführungstext befindet sich in `site/messages.json`mit den gleichen Schlüsseln in den fünf Sprachen.

Die Publikation verwendet nur Standard-Linux-Läufer und GitHub Pages des Repository , das offiziell öffentlich ist. Die Veröffentlichung ist in privaten Kopien deaktiviert. Die Limits des kostenlosen Tarifs von GitHub anwendbar bleiben. Die Publikation garantiert keine Indexierung durch Suchmaschinen oder ein Publikum.
<a id="référencement-et-mesure"></a>

## Sichtbarkeit in der Suche und Messung

Die Anwendungsfallseiten richten sich an Suchanfragen nach Claude Code unter Linux, eine Linux-Oberfläche für Codex und agentengestützter Git-Review. Diese Suchziele beschreiben das Produkt; Suchvolumen oder Platzierungen werden nicht vorausgesetzt. Titel, Beschreibungen und Inhalte sind auf jeder Seite einzigartig. Dokumentationsbeschreibungen werden automatisch aus den Leitfäden extrahiert.

Die Veröffentlichungsprüfungen validieren Titel, Beschreibungen, Hauptüberschriften, interne Links, kanonische URLs, Sprachvarianten und strukturierte Daten. Die strukturierten Daten beschreiben die Software, Seiten und Navigationspfade, ohne erfundene Rezensionen oder Bewertungen. Die Website bleibt statisches HTML, ohne JavaScript für das Rendern oder einen kostenpflichtigen Analysedienst.

Fügen Sie nach der ersten Veröffentlichung die URL-Präfix-Property hinzu `https://olivierlb.github.io/Galeata/` in der Google Search Console ein. Tragen Sie den HTML-Bestätigungscode in die Variable GitHub Aktionen `SITE_GOOGLE_VERIFICATION`, und führen Sie anschließend den Workflow erneut aus. Reichen Sie einmalig `https://olivierlb.github.io/Galeata/sitemap.xml`. Die Sitemap wird anschließend automatisch aktualisiert. Die Search Console liefert Impressionen, Klicks und Indexierungsdaten issues kostenlos; sie müssen von Menschen geprüft werden, um Inhaltsänderungen abzuleiten.

Datei `robots.txt` , die in diesem Unterverzeichnis generiert wird, ersetzt die Datei im Domainstamm nicht: Suchmaschinen verwenden `/robots.txt`. Die Erkennung erfolgt außerdem über öffentliche Links und die eingereichte Sitemap. Die Datei im Domainstamm darf Crawler nicht von diesem Pfad ausschließen.

Referenzen: [Sprachvarianten](https://developers.google.com/search/docs/specialty/international/localized-versions), [Kanonische URLs](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls) und [Strukturierte Softwaredaten](https://developers.google.com/search/docs/appearance/structured-data/software-app).

<a id="visibilité-dans-les-réponses-des-ia"></a>

## Sichtbarkeit in Antworten von AI

Die Website veröffentlicht eine Seite mit Fakten und Antworten für jede Sprache, mit stabilen Ankern, Voraussetzungen, Plattform, Lizenz und Links zu Datenschutz- und Validierungsdetails. Die neueste stabile Version stammt aus den Releases auf GitHub, ohne die Versionsnummer manuell zu kopieren. Diese Informationen sind für Besucher und Crawler gleichermaßen sichtbar.

Jede Seite hat eine Markdown-Version, auf die ihr HTML verweist. Die Indizes `llms.txt` für die Website und jede Sprache verweisen auf diese Exporte und offizielle Quellen. Sie werden bei der Veröffentlichung generiert. Tests prüfen Ziele und Übereinstimmung mit den angezeigten Fakten. `llms.txt` ist eine vorgeschlagene Konvention, ohne Garantie, dass Suchmaschinen sie nutzen oder die Website zitieren. SEO-Grundlagen und Inhaltsqualität bleiben entscheidend.

Prüfen Sie die Datei `/robots.txt` im Domainstamm und etwaige Netzwerk-Schutzmechanismen bei der Aktivierung. Die Suchcrawler `OAI-SearchBot` und `Claude-SearchBot` müssen für ihre jeweiligen Indizes auf die Website zugreifen können. `GPTBot` und `ClaudeBot` haben unterschiedliche Zwecke, einschließlich Training. Ihre Zulassung ist für die Suchindexierung nicht erforderlich. Diese GitHub Pages-Projekt verändert keine Regeln im Domainstamm. Die Datei im Unterverzeichnis dient in Bezug auf diese Regeln lediglich zur Information.

Diese Einrichtung tätigt keine kostenpflichtigen Aufrufe an AI. Dadurch werden Inhalte leichter zugänglich und verständlich, aber Empfehlungen lassen sich nicht erzwingen und nicht jede Zitierung durch Assistenten automatisch messen.

Quellen: [OpenAI-Crawler](https://developers.openai.com/api/docs/bots), [Anthropic-Crawler](https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler), [Funktionen AI in Google Search](https://developers.google.com/search/docs/appearance/ai-features) und [llms.txt-Vorschlag](https://llmstxt.org/).
