[English](../en/translation.md) · [Français](../fr/translation.md) · [Español](../es/translation.md) · [Português (Brasil)](../pt-BR/translation.md) · [Deutsch](translation.md)

> Automatisch mit Argos Translate übersetzt. Die französische Fassung ist die redaktionelle Quelle. Die Anwendung startet auf Englisch; die Sprache lässt sich in den Einstellungen ändern.

<a id="traduction-de-la-documentation"></a>

# Übersetzung der Unterlagen

Französisch in `docs/fr/` ist die editierbare Quelle. Seiten von `docs/en/` werden automatisch mit Argos TranslateSpanische Fassungen (`docs/es/`), Portugiesisch von Brasilien (`docs/pt-BR/`) und Deutsch (`docs/de/`Diese werden dann aus dem Englischen generiert. Alle sind im Wiki veröffentlicht. Die README und das Wiki präsentieren Englisch als Priorität, mit einem Link zu Französisch. Die Sprache der Dokumentation ist unabhängig von der Anwendungseinstellung.

<a id="langue-de-lapplication"></a>

## Sprache des Antrags

Das Interface beginnt auf Englisch. In allgemeinen Präferenzen können Sie im Sprachbereich Englisch, Französisch, Español, Português (Brasilien) oder Deutsch für alle Postprojekte auswählen, dann eine Ausnahme für jedes Feld. Zum Beispiel: globales Französisch, Git in Englisch. Eine Domain folgt der globalen Sprache, solange keine Ausnahmen definiert sind. Ändern der Gesamtsprache behält die Ausnahmen bei; Zwei Buttons entfernen die Ausnahmen oder stellen alles auf Englisch wieder her.

Die Änderungen gelten sofort und synchronisieren sich zwischen Fenstern. Offene Dateien, Entwürfe, Gespräche und Dialogeinträge werden aufbewahrt. Monacos interne Menüs bleiben Englisch. Benutzerinhalte, Agentenantworten, Bestellausgaben und externe Diagnosen werden nicht übersetzt. Frühere aufgezeichnete Ereignisse bleiben in ihrer Originalsprache lesbar.

Die Schnittstellenkataloge werden in `src/i18n/en/`, `src/i18n/fr/`, `src/i18n/es/`, `src/i18n/pt-BR/` und `src/i18n/de/`, unterteilt in zehn Domänen: allgemeine, Präferenzen, Dateien, Editor, Git, Agenten, Pläne, Kontrollen, Seiten und Integrationen. Englisch definiert die typisierten Schlüssel; Französisch verwendet die gleichen Schlüssel und Parameter. Verwenden Sie vollständige Sätze, Parameter für variable Daten und Sprachtrainer für Daten, Zahlen und Plurale. Gemeinsame Komponenten folgen der aufrufenden Domain.

Für eine Nachricht, die in einem Zustand oder Ereignis gespeichert ist, speichern Sie eine Übersetzungsreferenz und einen Backup-Englischen Text und übersetzen Sie dann in das Rendering. Native Errors verwenden stabilen Code und Parameter in `src/i18n/errors.json` ; die Antworten MCP Halten Sie einen Textumschlag in Englisch. Alte Strings und Benutzertexte werden niemals als Übersetzungsschlüssel verwendet. Präferenzen werden gespeichert in `galeata:i18n`mit einer Version, Gesamtsprache und Ausnahmen. Ein unmögliches Backup wird gemeldet; die Auswahl bleibt im Fenster aktiv.

Überprüfen Sie JSX-Schlüssel, Einstellungen und Texte mit `npm run i18n:check`, dann Unit-Tests und Browserpfade. Das Szenario `tests/ui/language.spec.ts` umfasst standardmäßig Englisch, gemischte Sprachen, Persistenz, Synchronisierung und Erhaltung von Publisher-Inhalten. Historische Szenarien verwenden explizit eine französische Konfiguration.

<a id="fonctionnement-automatique"></a>

## Automatischer Betrieb

am `main`, jede Änderung der französischen Quellen, Glossar oder Generator startet Workflow `Documentation and wiki`Manuelles Starten ist auch möglich, da `main`. Workflow übersetzt nur Fragmente, die im Cache fehlen, kontrolliert Dokumente, zeichnet Englisch und seinen Cache im Cache auf repositoryVeröffentlichen Sie dann das Wiki in derselben Ausführung. Kein zweiter Workflow, der durch die commit Der Bot ist notwendig.

Diese Operation verwendet freie Standard-Linux-Läufer für repositories öffentlich. Es erfordert keinen Schlüssel toAPI Kein Abonnement, kein PC an. Die token Vorübergehend GitHub Bestehende Aktionen werden nur verwendet, um Dateien zu speichern und das Wiki zu veröffentlichen. Eine Regel des Schutzes `main` Einrichtung eines commits des Bots kann dieses Schreiben blockieren: Fehler werden in Aktionen sichtbar, ohne eine teilweise übersetzte Version zu veröffentlichen.

Die Französisch-Englisch 1.9, Englisch-Spanisch 1.0, Englisch-Portugiesisch 1.9 und Englisch-Deutsch 1.3 Modelle werden von Argos heruntergeladen und von SHA-256 vor der Installation in einem isolierten Cache überprüft. Automatic Portugiesisch ist in den Schnittstellenkatalogen an brasilianische Begriffe angepasst. Abhängigkeiten werden in `scripts/requirements-docs.txt`Das Modell verwendet die CPU. Texte werden nicht an API remote; nur der erste download von abhängigkeiten und modell erfordert das netzwerk.

<a id="modifier-ou-ajouter-une-page"></a>

## Bearbeiten oder Hinzufügen einer Seite

1. Seite bearbeiten in `docs/fr/`Wählen Sie für eine neue Seite einen stabilen technischen Namen und fügen Sie die Links in der Zusammenfassung hinzu.
2. Beginnen Sie jede Seite mit der Sprachnavigation und ersetzen Sie den Dateinamen:

```md
[English](../en/example.md) · [Français](example.md) · [Español](../es/example.md) · [Português (Brasil)](../pt-BR/example.md) · [Deutsch](../de/example.md)
```

3. Behalten Sie die Befehle, Pfade, Bezeichner und genauen Namen der Buttons zwischen ernsten Akzenten. Auch die Texte in französischen Anführungszeichen bleiben erhalten.
4. Quellen prüfen mit `npm run docs:check`Vorher commitRegeneration der vier Sprachen mit `npm run docs:translate` Dazu gehören Guides und deren Caches. Die CI von pull requests prüft alle Übersetzungen mit `npm run docs:check-translations`, ohne ein Modell herunterzuladen; eine veraltete Übersetzung blockiert den Beitrag. Der Publikationsworkflow überprüft erneut die Generation nach der Integration.

Um einen übersetzten Begriff zu korrigieren, ändern Sie das Glossar in `docs/translation.json`dann regenerieren. Die Einträge `terms` genaue Begriffe ersetzen; Einträge `phrases` vollständige Fragmente korrigieren. Ändern Sie die englischen Seiten nicht direkt oder `docs/translation-cache.json`.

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

`scripts/requirements-docs.txt` Einfrieren aller Abhängigkeiten, einschließlich indirekter Abhängigkeiten. Option `--no-deps` Installiert genau diese Versionen. Es ist notwendig, weil `argostranslate` 1.11.0 erfordert `stanza` 1.10.1, die anfällig ist (CVE-2026-54499). Siehe [Dependabot](dependabot.md#écarts-de-dépendances-imposés).

Die erste Generation installiert ein Modell von etwa 67 MB. Sein Cache ist in `~/.cache/galeata-docs`editierbar mit `GALEATA_DOCS_CACHE`Python-Umgebung und Vorlagen bleiben außerhalb der verfolgten Dateien. Der Cache der übersetzten Fragmente wird befolgt, um zu vermeiden, dass der unveränderte Text zwischen zwei Maschinen oder Ausführungsvarianten zurückverfolgt wird. Löschen einer Quelle entfernt seine Übersetzung in der nächsten Generation.

`docs:check-translations` funktioniert ohne Argos oder Netzwerk, wenn Übersetzungen auf dem neuesten Stand sind. Es vergleicht die von den Quellen erwarteten Dokumente und den Cache; Eine manuelle Änderung des Englischen wird erkannt.

<a id="contrôles-et-limites"></a>

## Kontrollen und Grenzwerte

Der Generator schützt Codeblöcke, Online-Code, Linkziele, Bilder und HTML-Tags. Prüft gezielte Dateien, lokale Anker und Seitenkorrespondenz. Die englischen Seiten behalten explizite französische Anker für Links zwischen Guides. Das Wiki erhält zwei Sätze von separaten Seiten, eine Sprachnavigation und Referenzen von den alten französischen Seiten. Manuelle Wiki-Seiten werden beibehalten.

Maschinelle Übersetzung garantiert keine Bedeutungstreue. Überprüfen Sie insbesondere die Sicherheitsanweisungen und Lizenzzusammenfassungen, bevor Sie stolz sind; der offizielle Text von [LIZENZ](../../LICENSE) Das stimmt. Fragmente, die durch technische Elemente getrennt sind, haben möglicherweise keinen Kontext. Bilder und deren möglicher Text werden nicht übersetzt.

<a id="attribution-du-modèle"></a>

## Zuweisung des Modells

Argos Translate ist MIT lizenzierte Software. Das englisch-französische Paketmodell leitet sich vom CC BY 4.0 Lizenzmodell OPUS-MT ab: Jörg Tiedemann und Santhosh Shottingal, « OPUS-MT — Building open translation services for the World »EAMT 2020. Übersetzungen werden aus französischen Quellen generiert Galeata Das Modell wird ohne Änderung verwendet.

Quellen: [Argos Translate](https://github.com/argosopentech/argos-translate), [OPUS-MT](https://github.com/Helsinki-NLP/OPUS-MT), [CC BY 4.0 Lizenz](https://creativecommons.org/licenses/by/4.0/), [Abrechnung GitHub Aktionen](https://docs.github.com/en/actions/concepts/billing-and-usage).
