[English](../en/publication.md) · [Français](../fr/publication.md) · [Español](../es/publication.md) · [Português (Brasil)](../pt-BR/publication.md) · [Deutsch](publication.md)

> Automatisch mit Argos Translate übersetzt. Die französische Fassung ist die redaktionelle Quelle. Die Anwendung startet auf Englisch; die Sprache lässt sich in den Einstellungen ändern.

<a id="site-public"></a>

# Öffentliche Website

Die öffentliche Website wird seit der repository und gehostet auf GitHub Seiten unter Adresse <https://olivierlb.github.io/Galeata/>. Sie präsentiert Galeata, Use Cases, Dokumentation in fünf Sprachen und Notizen von stabilen Versionen. Ein RSS-Feed und eine Sitemap werden mit der Site generiert.

<a id="activation-initiale"></a>

## Erstaktivierung

In den Parametern von repository GitHub, offen **Seiten** und wählen **GitHub Aktionen** als Quelle. Deployments erlauben seit `main` Umwelt `github-pages`Zusammenführung von Änderungen `main`Führen Sie dann den Workflow aus **Öffentliche Website** Gegebenenfalls. Es ist keine benutzerdefinierte Domain oder kostenpflichtiger Service erforderlich.

<a id="publication-automatique"></a>

## Automatische Veröffentlichung

Workflow veröffentlicht Änderungen der Website auf `main`, Veröffentlichungen veröffentlicht, geändert oder gelöscht und Dokumentation nach erfolgreichem Wiki-Übersetzungs- und Synchronisationsworkflow. Entwürfe und Preversionen sind ausgeschlossen. Download-Links verweisen auf die neueste stabile Version. Workflow stellt alle Release-Seiten wieder her GitHub.

Die Fänge stammen aus dem Vorschaumodus mit seinen Demonstrationsdaten; es werden keine Benutzerbürodaten erfasst. Sie werden während der Veröffentlichung regeneriert. Versionsnotizen behalten ihre Originalsprache.

<a id="vérification-locale"></a>

## Lokale Überprüfung

Lauf `node scripts/capture-site.mjs`dann `npm run site:build`Das Ergebnis ist in `site-dist`Ohne die Release-Datei, die dem Generator als Argument zur Verfügung gestellt wird, ist die Liste leer; der Link zu Releases GitHub verfügbar bleiben. Präsentationstexte sind in `site/messages.json`mit den gleichen Schlüsseln in den fünf Sprachen.

Die Publikation verwendet nur Standard-Linux-Läufer und GitHub Seiten repository Offizielle Öffentlichkeit. Es ist auf privaten Kopien deaktiviert. Freie Grenzen von GitHub anwendbar bleiben. Die Veröffentlichung garantiert keine Indexierung durch Suchmaschinen oder ein Publikum.
<a id="référencement-et-mesure"></a>

## Referenz und Messung

Die üblichen Fallseiten zielen auf Suchen im Zusammenhang mit Claude Code auf Linux, an einer Linux-Schnittstelle für Codex und Git Magazin mit einem Agenten. Diese Ziele beschreiben das Produkt; Es wird kein Forschungsvolumen oder Ranking angenommen. Die Titel, Beschreibungen und Inhalte sind für jede Seite spezifisch. Dokumentarische Beschreibungen werden automatisch aus Guides extrahiert.

Publikationskontrollen prüfen Titel, Beschreibungen, Haupttitel, interne Links, kanonische URLs, Sprachvarianten und strukturierte Daten. Die Daten beschreiben die Software, die Seiten und ihren Ariane-Thread, ohne dass Notizen oder Notizen erfunden wurden. Die Website bleibt statisches HTML ohne JavaScript d) Anzeige- oder Pay-Analyse-Service.

Nach der ersten Veröffentlichung, fügen Sie die Eigenschaft mit Präfix der URL `https://olivierlb.github.io/Galeata/` In der Google Search Console. HTML-Validierungscode in Variable einfügen GitHub Aktionen `SITE_GOOGLE_VERIFICATION`Dann starten Sie den Workflow neu. Einmal einreichen `https://olivierlb.github.io/Galeata/sitemap.xml`Die Sitemap wird dann automatisch aktualisiert. Search Console ermöglicht es Ihnen, Impressionen, Klicks und Indexierungsprobleme kostenlos anzuzeigen; Diese Daten erfordern eine menschliche Konsultation, um über redaktionelle Entwicklungen zu entscheiden.

Datei `robots.txt` generiert in diesem Unterverzeichnis ersetzt nicht die Domänenwurzel: die Engines konsultieren `/robots.txt`Die Entdeckung basiert auch auf öffentlichen Links und der eingereichten Sitemap. Kein Roboter sollte in der Root-Datei für diesen Pfad blockiert werden.

Referenzen: [Sprachvarianten](https://developers.google.com/search/docs/specialty/international/localized-versions), [Canon URL](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls) und [strukturierte Softwaredaten](https://developers.google.com/search/docs/appearance/structured-data/software-app).

<a id="visibilité-dans-les-réponses-des-ia"></a>

## Sichtbarkeit in den Antworten von AI

Die Website veröffentlicht eine Seite mit Fakten und Antworten nach Sprache, mit stabilen Ankern, Voraussetzungen, Plattform, Lizenz und Links zu Privatsphäre und Verifizierung. Die neueste stabile Version stammt aus Releases GitHubohne manuell kopierte Nummer. Diese Informationen sind für Besucher und Roboter gleichermaßen sichtbar.

Jede Seite hat eine Markdown-Version, die in ihrem HTML verlinkt ist. Indizes `llms.txt` die Website und jede Sprache verweisen auf diese Exporte und offiziellen Quellen. Sie werden während der Veröffentlichung generiert; die Tests überprüfen ihre Ziele und die Konsistenz mit den angezeigten Fakten. `llms.txt` ist eine vorgeschlagene Konvention, ohne Gewährleistung der Verwendung durch einen Motor oder Zitat. SEO-Grundlagen und Inhaltsqualität bleiben unerlässlich.

Kontrolldatei `/robots.txt` an der Wurzel der Domäne und mögliche Netzwerkschutzmaßnahmen während der Aktivierung. Forschungsroboter `OAI-SearchBot` und `Claude-SearchBot` muss in der Lage sein, die Website für ihre jeweilige Indexierung zugreifen. `GPTBot` und `ClaudeBot` für andere Zwecke verwendet werden, wie z. B. Schulungen: Ihre Autorisierung ist keine Bedingung, die für die Referenzierung hinzugefügt werden muss. Dieses Projekt GitHub Pages ändert die Regeln des Domain-Roots nicht. Die Unterverzeichnisdatei ist nur informativ für diese Regeln.

Diese Einführung macht keine Anrufe zahlen an die AI. Sie erleichtert den Zugang und das Verständnis von Inhalten; Es erzwingt keine Empfehlung oder misst automatisch alle Zitate in Assistenten.

Quellen: [OpenAI Roboter](https://developers.openai.com/api/docs/bots), [Anthropische Roboter](https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler), [Funktionen AI Google Suche](https://developers.google.com/search/docs/appearance/ai-features) und [Vorschlag](https://llmstxt.org/).
