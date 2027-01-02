[English](../en/translation.md) · [Français](../fr/translation.md) · [Español](../es/translation.md) · [Português (Brasil)](../pt-BR/translation.md) · [Deutsch](translation.md)

> Automatisch mit Argos Translate übersetzt. Die französische Fassung ist die redaktionelle Quelle. Die Anwendung startet auf Englisch; die Sprache lässt sich in den Einstellungen ändern.

<a id="traduction-de-la-documentation"></a>

# Übersetzung der Dokumentation

Französisch in `docs/fr/` ist die bearbeitbare Quelle. Seiten in `docs/en/` werden automatisch mit Argos Translate Spanische Fassungen (`docs/es/`), brasilianischem Portugiesisch (`docs/pt-BR/`) und Deutsch (`docs/de/`) werden anschließend aus dem Englischen generiert. Alle Versionen werden im Wiki veröffentlicht. README und Wiki stellen Englisch an die erste Stelle und verlinken auf die französische Fassung. Die Dokumentationssprache ist unabhängig von der Anwendungseinstellung.

<a id="langue-de-lapplication"></a>

## Anwendungssprache

Die Oberfläche verwendet standardmäßig Englisch. Unter Allgemeine Einstellungen ermöglicht Sprache die Auswahl von English, Français, Español, Português (Brasil) oder Deutsch für alle Projekte auf dem Gerät, mit Ausnahmen für jeden Bereich. Beispiel: global Französisch, für Git Englisch. Ein Bereich folgt der globalen Sprache, sofern keine Ausnahme festgelegt wurde. Beim Wechsel der globalen Sprache bleiben Ausnahmen bestehen. Zwei Schaltflächen erlauben es, die Ausnahmen zu löschen oder alles auf Englisch zurückzusetzen.

Änderungen werden sofort angewendet und fensterübergreifend synchronisiert. Geöffnete Dateien, Entwürfe, Konversationen und Dialogeingaben bleiben erhalten. Die internen Monaco-Menüs bleiben auf Englisch. Benutzerinhalte, Agentenantworten, Befehlsausgaben und externe Diagnosen werden nicht übersetzt. Ältere aufgezeichnete Ereignisse bleiben in ihrer ursprünglichen Sprache lesbar.

Die Oberflächenkataloge werden gepflegt in `src/i18n/en/`, `src/i18n/fr/`, `src/i18n/es/`, `src/i18n/pt-BR/` und `src/i18n/de/`, gegliedert in zehn Bereiche: Allgemein, Einstellungen, Dateien, Editor, Git, Agenten, Pläne, Prüfungen, Seiten und Integrationen. Englisch definiert typisierte Schlüssel; Französisch verwendet dieselben Schlüssel und Parameter. Verwenden Sie vollständige Sätze, Parameter für variable Daten und sprachabhängige Formatierung für Datum, Zahlen und Pluralformen. Gemeinsame Komponenten folgen dem aufrufenden Bereich.

Speichern Sie für Nachrichten, die in einem Zustand oder Ereignis dauerhaft gespeichert werden, eine Übersetzungsreferenz und einen englischen Ersatztext und übersetzen Sie erst beim Rendern. Native Fehler verwenden einen stabilen Code und Parameter in `src/i18n/errors.json` ; Antworten von MCP behalten eine englische Textrepräsentation. Althergebrachte Zeichenfolgen und Benutzertexte sind niemals Übersetzungsschlüssel. Einstellungen werden gespeichert in `galeata:i18n`, einschließlich einer Version, der globalen Sprache und den bereichsspezifischen Ausnahmen. Speicherfehler werden gemeldet; die ausgewählte Sprache bleibt im Fenster aktiv.

Prüfen Sie Schlüssel, Parameter und JSX-Text mit `npm run i18n:check`, gefolgt von Unit-Tests und Browserszenarien. Das Szenario `tests/ui/language.spec.ts` deckt standardmäßiges Englisch, gemischte Sprachen, Persistenz, Synchronisierung und die Bewahrung von Editorinhalten ab. Historische Szenarien wählen ausdrücklich Französisch.

<a id="fonctionnement-automatique"></a>

## Automatisierter Workflow

Bei `main`, löst jede Änderung der französischen Quellen, des Glossars oder des Generators den Workflow aus `Documentation and wiki`. Sie können ihn auch manuell ausführen über `main`. Der Workflow übersetzt nur Fragmente, die im Cache fehlen, validiert die Dokumente, commits Englisch und seinen Cache in den Repository und veröffentlicht anschließend das Wiki im selben Durchlauf. Kein zweiter Workflow, ausgelöst durch den commit durch den Bot ist erforderlich.

Dieser Workflow verwendet kostenlose Standard-Linux-Runner für Repositories , die öffentlich sind. Es ist kein Übersetzungsschlüssel für eine API , ein Abonnement oder einen eingeschalteten persönlichen Rechner. Das Token vorübergehend ausgegeben von GitHub Actions dient ausschließlich dazu, commit Dateien und veröffentlichen das Wiki. Ein Branch Schutzregel für `main` , die untersagt, commits durch den Bot kann den Schreibvorgang blockieren. Der Fehler wird in Actions angezeigt, ohne eine teilweise übersetzte Version zu veröffentlichen.

Die Modelle Französisch–Englisch 1.9, Englisch–Spanisch 1.0, Englisch–Portugiesisch 1.9 und Englisch–Deutsch 1.3 werden von Argos heruntergeladen und vor ihrer Installation in einem isolierten Cache per SHA-256 geprüft. Automatische portugiesische Übersetzungen werden in den Oberflächenkatalogen an brasilianische Begriffe angepasst. Abhängigkeiten sind festgeschrieben in `scripts/requirements-docs.txt`. Das Modell läuft auf der CPU. Text wird nicht gesendet an einen API , der extern ist; nur das erstmalige Herunterladen der Abhängigkeiten und des Modells benötigt Netzwerkzugriff.

<a id="modifier-ou-ajouter-une-page"></a>

## Bearbeiten oder Hinzufügen einer Seite

1. Bearbeiten Sie die Seite in `docs/fr/`. Wählen Sie für eine neue Seite einen stabilen technischen Dateinamen und fügen Sie Verweise im Inhaltsverzeichnis hinzu.
2. Beginnen Sie jede Seite mit der Sprachnavigation und ersetzen Sie den Dateinamen:

```md
[English](../en/example.md) · [Français](example.md) · [Español](../es/example.md) · [Português (Brasil)](../pt-BR/example.md) · [Deutsch](../de/example.md)
```

3. Erhalten Sie Befehle, Pfade, Kennungen und genaue Schaltflächenbeschriftungen mit Backticks. Auch Text in französischen Anführungszeichen wird unverändert übernommen.
4. Quellen prüfen mit `npm run docs:check`. Vor dem commit Regeneration der vier Sprachen mit `npm run docs:translate` Dazu gehören Guides und deren Caches. Die CI von pull requests prüft alle Übersetzungen mit `npm run docs:check-translations`, ohne ein Modell herunterzuladen. Veraltete Übersetzungen blockieren Beiträge. Der Veröffentlichungsworkflow prüft die Generierung nach der Integration erneut.

Um einen übersetzten Begriff zu korrigieren, bearbeiten Sie das Glossar in `docs/translation.json`, und generiere anschließend die Anleitungen neu. Um einen Satz zu korrigieren, füge die exakte Textpassage und ihre Übersetzung zu `docs/reviewed-translations.json` unter der Zielsprache hinzu. Geprüfte Korrekturen haben Vorrang vor automatischen Übersetzungen. Ändert sich der Ausgangstext, gilt die Korrektur nicht mehr. Bearbeite generierte Anleitungen und Caches nicht direkt.

<a id="générer-et-vérifier-en-local"></a>

## Generieren und Verifizieren lokal

Erstellen Sie mit Python 3.11 und Curl eine dedizierte Umgebung:

```sh
python3.11 -m venv .venv-docs
. .venv-docs/bin/activate
python -m pip install --no-deps -r scripts/requirements-docs.txt
npm run docs:translate
npm run docs:check
npm run docs:check-translations
python -m unittest discover -s tests -p 'test_translate_docs.py' -v
```

`scripts/requirements-docs.txt` schreibt alle Abhängigkeiten fest, auch indirekte. Die Option `--no-deps` Installiert genau diese Versionen. Es ist notwendig, weil `argostranslate` 1.11.0 erfordert `stanza` 1.10.1, die anfällig ist (CVE-2026-54499). Siehe [Dependabot](dependabot.md#écarts-de-dépendances-imposés).

Bei der ersten Generierung wird ein ungefähr 67 MB großes Modell installiert. Sein Cache befindet sich in `~/.cache/galeata-docs`, konfigurierbar über `GALEATA_DOCS_CACHE`. Die Python-Umgebung und Modelle werden nicht versioniert. Der Cache übersetzter Fragmente wird versioniert, damit unveränderte Texte nicht auf verschiedenen Rechnern oder bei wiederholter Ausführung erneut übersetzt werden. Wird eine Quelle entfernt, entfällt ihre Übersetzung bei der nächsten Generierung.

`docs:check-translations` funktioniert ohne Argos und ohne Netzwerkzugriff, wenn die Übersetzungen aktuell sind. Es vergleicht erwartete Dokumente und ihren Cache mit den Quellen und erkennt manuelle Änderungen der englischen Version.

<a id="contrôles-et-limites"></a>

## Prüfungen und Einschränkungen

Der Generator schützt Codeblöcke, Inline-Code, Linkziele, Bilder und HTML-Tags. Prüfungen vergleichen verlinkte Dateien, lokale Anker und die Zuordnung der Seiten. Englische Seiten behalten ausdrückliche französische Anker für Links zwischen den Leitfäden. Das Wiki erhält zwei getrennte Seitengruppen, eine Sprachnavigation und Weiterleitungen von den alten französischen Seiten. Manuell gepflegte Wiki-Seiten bleiben erhalten.

Maschinelle Übersetzung garantiert keine semantische Genauigkeit. Prüfen Sie Sicherheitsanweisungen und Lizenzzusammenfassungen sorgfältig, bevor Sie sich darauf verlassen; der offizielle Text von [LIZENZ](../../LICENSE) ist maßgebend. Durch technische Elemente getrennten Fragmenten kann Kontext fehlen. Bilder und darin enthaltener Text werden nicht übersetzt.

<a id="attribution-du-modèle"></a>

## Modellnachweise

Argos Translate ist MIT-lizenzierte Software. Das paketierte Französisch–Englisch-Modell basiert auf dem OPUS-MT-Modell unter CC BY 4.0: Jörg Tiedemann und Santhosh Thottingal, « OPUS-MT — Building open translation services for the World », EAMT 2020. Die Übersetzungen werden aus den französischen Quellen von Galeata Das Modell wird ohne Änderung verwendet.

Quellen: [Argos Translate](https://github.com/argosopentech/argos-translate), [OPUS-MT](https://github.com/Helsinki-NLP/OPUS-MT), [CC BY 4.0 Lizenz](https://creativecommons.org/licenses/by/4.0/), [Abrechnung GitHub Aktionen](https://docs.github.com/en/actions/concepts/billing-and-usage).
