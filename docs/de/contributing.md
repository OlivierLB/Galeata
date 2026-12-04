[English](../en/contributing.md) · [Français](../fr/contributing.md) · [Español](../es/contributing.md) · [Português (Brasil)](../pt-BR/contributing.md) · [Deutsch](contributing.md)

> Automatisch mit Argos Translate übersetzt. Die französische Fassung ist die redaktionelle Quelle. Die Anwendung startet auf Englisch; die Sprache lässt sich in den Einstellungen ändern.

<a id="contribuer-à-galeata"></a>

# Beitrag zur Galeata

Fixes und Verbesserungen des offiziellen Projekts sind willkommen. Für eine signifikante Änderung öffnen Sie zuerst eine issue die Anforderungen zu diskutieren.

1. Erstellen Sie eine Gabel und eine branch widmet sich Ihrer Veränderung.
2. Befolgen Sie die Anweisungen [Entwicklung](development.md) und die [CLAUDE.md](../../CLAUDE.md).
3. Überprüfen Sie die Änderungen mit den entsprechenden Befehlen, die in der [Entwicklungsleitfaden](development.md).
4. Öffnen a pull request Nächster Artikel branch `release/X.Y.Z` mit dem unten beschriebenen angepassten Modell. Vor dem ersten Versions-Tag ist das Ziel `main`. Nur die nächste branch Herstellung der repository Der Beamte kann dann eine PR für `main` ; siehe [Veröffentlichungsprozess](development.md#cycle-de-publication).

<a id="traductions-obligatoires"></a>

## Verpflichtende Übersetzungen

Jede Evolution muss in Englisch verwendbar sein ()`en`), Französisch (`fr`), Spanisch (`es`), Portugiesisch (`pt-BR`) und Deutsch (`de`. Englisch bleibt die Standard- und Notfallsprache.

Jeder hinzugefügte oder geänderte Text muss seine fünf Übersetzungen im entsprechenden Feld von `src/i18n/`mit den gleichen Schlüsseln und Parametern. Dazu gehören Fehler, persistente Nachrichten, Validierungen, Bulletins und Accessibility Labels. Die englische Falte dient der Robustheit und ersetzt keine fehlende Übersetzung. Benutzerinhalte, technische Namen und externe Ausgaben bleiben unverändert.

Überprüfen Sie lange deutsche Etiketten und schmale Fenster: Kein Button oder Feld darf überlaufen, und ein Sprachwechsel muss die Einträge behalten. Verwenden Sie vorhandene visuelle Variablen.

Für die Dokumentation ändern Sie die Quellen von `docs/fr/`, regenerieren Sie dann die vier Übersetzungen mit `npm run docs:translate`Fügen Sie die generierten Leitfäden und ihre Caches in den gleichen Beitrag ein. Generationsanweisungen sind in der [Übersetzungsführer](translation.md).

Vor dir commit, Lauf `npm run i18n:check`, `npm test` und `npm run docs:check-translations`sowie änderungsspezifische Kontrollen. Die CI prüft Kataloge und Dokumentübersetzungen, ohne eine Vorlage herunterzuladen. Füllen Sie die mehrsprachige Checkliste des MR/PR-Modells aus.

<a id="format-des-mrpr"></a>

## Format der MR/PR

Jede MRGitLab) oder PR (GitHub) verwendet eines dieser drei Modelle. Der Titel folgt zum Beispiel konventionellen Commits `feat: add session search` oder `fix: preserve terminal selection` Die Beschreibung ist auf Französisch.

| Typ | Wann man es benutzt | GitHub | GitLab |
| --- | --- | --- | --- |
| Standard | Gemischte Funktionalität, Verbesserung oder Änderung | [Standardmodell](../../.github/pull_request_template.md) | [Ausfall](../../.gitlab/merge_request_templates/Default.md) |
| Berichtigung | Bug mit Verhalten erwartet, sich zu erholen | [Berichtigung](../../.github/PULL_REQUEST_TEMPLATE/correction.md) | [Berichtigung](../../.gitlab/merge_request_templates/Correction.md) |
| Instandhaltung | Dokumentation, Abhängigkeiten, CITests allein oder Refactoring ohne Funktionsänderung | [Instandhaltung](../../.github/PULL_REQUEST_TEMPLATE/maintenance.md) | [Instandhaltung](../../.gitlab/merge_request_templates/Maintenance.md) |

am GitHubDas Standardmodell dient als Standardbeschreibung; für einen anderen Typ kopieren Sie den Inhalt der entsprechenden Datei. am GitLab, wählen Sie die Vorlage aus der Liste der Beschreibungsvorlagen aus. Diese Modelle werden von der Plattform vorgeschlagen, sobald sie in die branch Ausfall.

Die drei Modelle halten die gleichen Überschriften in der gleichen Reihenfolge: **Hintergrund**, **Änderungen**, **Überprüfungen**, **Risiken und Einsatz**, **Referenzen**Behalten Sie diese Überschriften bei, ersetzen Sie die Angaben durch Fakten und entfernen Sie die Hilfekommentare. Ein Satz pro Eintrag genügt für einen kleinen MR. Eine Überschrift ohne Anwendung « Sans objet » Mit einem kurzen Grund.

Geben Sie in den Prüfungen die tatsächlich ausgeführten Befehle und ihre Ergebnisse an, dann die nicht ausgeführten Steuerelemente mit ihrem Grund. Fügen Sie nützliche manuelle Beobachtungen hinzu, einschließlich visueller Änderungen. Beschreiben Sie für eine Korrektur die Reproduktion und das Verhalten davor/nachher. Erwähnen Sie Migrations-, Kompatibilitäts- oder Bereitstellungsmaßnahmen nur wenn zutreffend.

Agenten müssen die Vorlage lesen und ausfüllen, auch wenn sie von CLI oder MCPAktualisieren Sie dann die Beschreibung, wenn sich der Umfang ändert. Nachhaltige Regeln sind in [CLAUDE.md](../../CLAUDE.md#merge-requests-et-pull-requests) und [PERSONAL](../../AGENTS.md).

<a id="licence-des-contributions"></a>

## Lizenzierung von Beiträgen

Durch Vorlage eines zu integrierenden Beitrags Galeata, stimmen Sie zu, es unter der Lizenz vorzuschlagen [PolyForm Shield 1.0.0](../../LICENSE)Sie müssen die erforderlichen Rechte haben, um sie einzureichen. Sie behalten Ihr Urheberrecht; es wird keine Eigentumsübertragung beantragt.

Melden Sie Drittgegenstände und deren Lizenzen. Geben Sie keinen vertraulichen Code, Geheimnisse oder Inhalte ein, deren Lizenz inkompatibel wäre.

<a id="utilisation-et-forks"></a>

## Gebrauch und Gabeln

Persönliche und berufliche Nutzung und Änderungen sind unter den Bedingungen der Lizenz zulässig. Forks zur Vorbereitung eines Beitrags sind willkommen. Die Lizenz ist nicht verpflichtet, einen Beitrag zu leisten; sie beschränkt die Lieferung von Konkurrenzprodukten, auch kostenlos, gemäß ihrem offiziellen Text und den Ausnahmen. Es stellt keine technische Sperrung von Kopien oder ein allgemeines Verbot von Gabeln dar. GitHub.
