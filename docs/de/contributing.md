[English](../en/contributing.md) · [Français](../fr/contributing.md) · [Español](../es/contributing.md) · [Português (Brasil)](../pt-BR/contributing.md) · [Deutsch](contributing.md)

> Automatisch mit Argos Translate übersetzt. Die französische Fassung ist die redaktionelle Quelle. Die Anwendung startet auf Englisch; die Sprache lässt sich in den Einstellungen ändern.

<a id="contribuer-à-galeata"></a>

# Mitwirken an Galeata

Korrekturen und Verbesserungen am offiziellen Projekt sind willkommen. Öffnen Sie bei größeren Änderungen zunächst ein issue , um den Bedarf zu besprechen.

1. Erstellen Sie einen Fork und einen Branch für Ihre Änderung.
2. Befolgen Sie die Anweisungen zur [Entwicklung](development.md) und die Konventionen in [CLAUDE.md](../../CLAUDE.md).
3. Prüfen Sie die Änderungen mit den entsprechenden Befehlen aus dem [Entwicklungsleitfaden](development.md).
4. Öffnen Sie einen pull request für die nächste Branch `release/X.Y.Z` mit der passenden unten beschriebenen Vorlage. Vor dem ersten Versions-Tag ist das Ziel `main`. Nur der nächste Branch für das Repository offizielle Projekt darf anschließend einen PR gegen `main` ; siehe [Veröffentlichungsprozess](development.md#cycle-de-publication).

<a id="traductions-obligatoires"></a>

## Verpflichtende Übersetzungen

Jede Änderung muss auf Englisch (`en`), Französisch (`fr`), Spanisch (`es`), brasilianischem Portugiesisch (`pt-BR`) und Deutsch (`de`). Englisch bleibt Standard- und Ausweichsprache.

Alle hinzugefügten oder geänderten Texte müssen in allen fünf Sprachen im entsprechenden Bereich von `src/i18n/`, mit denselben Schlüsseln und Parametern, vorhanden sein. Dazu gehören Fehler, gespeicherte Meldungen, Validierungen, Tooltips und Barrierefreiheitsbeschriftungen. Der englische Fallback dient der Robustheit und ersetzt keine fehlende Übersetzung. Benutzerinhalte, technische Namen und externe Ausgaben bleiben unverändert.

Prüfen Sie lange deutsche Beschriftungen und schmale Fenster: Buttons und Felder dürfen nicht überlaufen, und beim Sprachwechsel müssen Eingaben erhalten bleiben. Verwenden Sie die bestehenden Gestaltungsvariablen.

Ändern Sie für die Dokumentation die Quellen in `docs/fr/`, und erzeugen Sie dann die vier Übersetzungen erneut mit `npm run docs:translate`. Fügen Sie die generierten Leitfäden und ihre Caches demselben Beitrag hinzu. Die Anweisungen zur Generierung stehen im [Übersetzungsleitfaden](translation.md).

Vor dem commit ausführen: `npm run i18n:check`, `npm test` und `npm run docs:check-translations`sowie die für die Änderung relevanten Prüfungen. Die CI prüft Kataloge und Übersetzungen der Dokumentation, ohne ein Modell herunterzuladen. Füllen Sie die mehrsprachige Checkliste der MR-/PR-Vorlage aus.

<a id="format-des-mrpr"></a>

## Format der MR/PR

Jede MR (GitLab) oder PR (GitHub) verwendet eine dieser drei Vorlagen. Der Titel folgt der Konvention Conventional Commits, zum Beispiel `feat: add session search` oder `fix: preserve terminal selection` ; verfasse die Beschreibung auf Englisch oder Französisch.

| Typ | Wann sie zu verwenden ist | GitHub | GitLab |
| --- | --- | --- | --- |
| Standard | Funktion, Verbesserung oder gemischte Änderung | [Standardvorlage](../../.github/pull_request_template.md) | [Default](../../.gitlab/merge_request_templates/Default.md) |
| Korrektur | Fehler, bei dem das erwartete Verhalten wiederherzustellen ist | [Korrektur](../../.github/PULL_REQUEST_TEMPLATE/correction.md) | [Korrektur](../../.gitlab/merge_request_templates/Correction.md) |
| Wartung | Dokumentation, Abhängigkeiten, CI, reine Tests oder Refactoring ohne Funktionsänderung | [Wartung](../../.github/PULL_REQUEST_TEMPLATE/maintenance.md) | [Wartung](../../.gitlab/merge_request_templates/Maintenance.md) |

Auf GitHub dient die Standardvorlage als voreingestellte Beschreibung. Kopiere für einen anderen Typ die entsprechende Datei. Wähle auf GitLab die gewünschte Vorlage aus der Liste der Beschreibungsvorlagen. Die Plattformen bieten diese Vorlagen an, sobald sie in den Standardbranch integriert wurden.

Die drei Vorlagen verwenden dieselben Überschriften in derselben Reihenfolge: `Context`, `Changes`, `Verification`, `Risks and deployment`, `References`. Behalten Sie diese Überschriften bei, ersetzen Sie Hinweise durch Fakten und entfernen Sie Hilfekommentare. Ein Satz pro Abschnitt genügt für einen kleinen MR. Kennzeichnen Sie nicht zutreffende Abschnitte mit « N/A » oder « Sans objet » mit einer kurzen Begründung.

Geben Sie unter Prüfungen die tatsächlich ausgeführten Befehle und ihre Ergebnisse sowie nicht ausgeführte Prüfungen mit Begründung an. Ergänzen Sie nützliche manuelle Beobachtungen, insbesondere zu visuellen Änderungen. Beschreiben Sie bei Fehlerkorrekturen die Reproduktion und das Verhalten vorher und nachher. Erwähnen Sie Migration, Kompatibilität und Bereitstellung nur soweit relevant.

Agenten müssen auch beim Erstellen eines PR über CLI oder MCP die Vorlage lesen und ausfüllen und die Beschreibung bei geändertem Umfang aktualisieren. Die dauerhaften Regeln stehen in [CLAUDE.md](../../CLAUDE.md#merge-requests-et-pull-requests) und [AGENTS.md](../../AGENTS.md).

<a id="licence-des-contributions"></a>

## Lizenzierung von Beiträgen

Wenn Sie einen Beitrag zur Integration in Galeata einreichen, erklären Sie sich damit einverstanden, ihn unter der Lizenz [PolyForm Shield 1.0.0](../../LICENSE)anzubieten. Sie müssen die erforderlichen Rechte besitzen, um ihn einzureichen. Sie behalten Ihr Urheberrecht; eine Übertragung ist nicht erforderlich.

Geben Sie Bestandteile Dritter und deren Lizenzen an. Reichen Sie keinen vertraulichen Code, keine Geheimnisse oder Inhalte mit inkompatiblen Lizenzen ein.

<a id="utilisation-et-forks"></a>

## Nutzung und Forks

Persönliche und berufliche Nutzung sowie Änderungen sind unter den Bedingungen der Lizenz erlaubt. Forks zur Vorbereitung eines Beitrags sind willkommen. Die Lizenz verpflichtet nicht zu Beiträgen; sie beschränkt die Bereitstellung von Konkurrenzprodukten, auch kostenlosen, gemäß ihrem offiziellen Text und dessen Ausnahmen. Sie ist keine technische Kopiersperre und kein allgemeines Verbot von Forks auf GitHub.
