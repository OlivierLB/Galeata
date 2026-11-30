[English](../en/tool-configuration.md) · [Français](../fr/tool-configuration.md) · [Español](../es/tool-configuration.md) · [Português (Brasil)](../pt-BR/tool-configuration.md) · [Deutsch](tool-configuration.md)

> Automatisch mit Argos Translate übersetzt. Die französische Fassung ist die redaktionelle Quelle. Die Anwendung startet auf Englisch; die Sprache lässt sich in den Einstellungen ändern.

<a id="configuration-des-outils-ia"></a>

# Werkzeugkonfiguration AI

Seite **`Outils IA`** ermöglicht das Anzeigen und Bearbeiten vorhandener Konfigurationsdateien von Codex und Claude CodeEs bietet einen Filter nach Werkzeug, Typ und Umfang, dann einen Texteditor der Quelldatei. Das Inventar führt keine Befehle aus und überwacht keine Ordner im Hintergrund.

<a id="sources-couvertes"></a>

## Erfasste Quellen

- Codex : `CODEX_HOME` oder `~/.codex`, und `.codex` im Projekt; `config.toml`, `hooks.json`, Anweisungen, Fähigkeiten, Agenten, Haken, Befehle und Regeln.
- Claude: `CLAUDE_CONFIG_DIR` oder `~/.claude`, und `.claude` im Projekt; `settings.json`, `settings.local.json`, Anweisungen, Fähigkeiten, Agenten, Haken, Befehle und Regeln; `.mcp.json` an der Wurzel des Projekts.
- Geteilte Fähigkeiten: `.agents/skills` im Projekt und `~/.agents/skills`.
- Plugins: anerkannte Quellen in `plugins/cache`, nur in Konsultation vorgestellt, sowie integrierte Fähigkeiten und Dateilinks, die aus ihrer Quelle führen.

Die Haken und MCP kann in die allgemeinen Einstellungen einbezogen werden. Der Manager präsentiert die vorhandenen Quellen, ohne sicherzustellen, dass eine bestimmte Sitzung sie lädt. Es berechnet nicht die tatsächliche Konfiguration nach dem Zusammenführen, durchsucht nicht alle eingebetteten Anweisungen von repositoryverwaltet keine Unternehmensrichtlinien und installiert oder deinstalliert keine Plugins. Das Erstellen neuer Dateien bleibt eine deutliche Entwicklung.

<a id="enregistrement"></a>

## Sparen

Das Laden von Inhalten erfolgt durch Klicken mit einem Limit von 512 Kio. JSON und TOML müssen vor dem Schreiben syntaxisch gültig sein; die Validierung der Bedeutung der Optionen bleibt die des Tools. Die Ausgabe nicht reformat die anderen Abschnitte. Ein Druck erkennt externe Änderungen; Schreiben ersetzt die Datei atomar, indem es seine Berechtigungen behält. Quellen werden von ihrer kennung auf nativer seite gefunden, ohne einen willkürlichen pfad zu akzeptieren, der von der schnittstelle gesendet wird.

Ein Entwurf bleibt beim Browsen zwischen den Seiten vorhanden. Das Ändern von Quelle, Tool oder Aktualisierung erfordert ausdrücklich das Verlassen eines Entwurfs. Die Aufzeichnung wirkt sich nicht automatisch auf eine bereits begonnene Sitzung aus: Das Öffnen einer neuen Sitzung des Tools ermöglicht es Ihnen, die Konfigurationen wieder aufzunehmen.

Das Inventar ist auf 600 Dateien, 4.000 besuchte Dateien und sieben Abstiegsstufen begrenzt. Die Seite zeigt das erreichte Limit an. Inhalte werden nicht im Aktivitäts-Tracking gesendet. Native Methoden `tools.config.*` sind für die Schnittstelle reserviert, ohne neues Tool MCP.

Der Vorschaumodus verwendet Beispiele: Es wird keine lokale Konfiguration geändert.

Verweise auf Formate und Bereiche: [Konfiguration Codex](https://developers.openai.com/codex/config-basic), [subagents Codex](https://developers.openai.com/codex/subagents), [Einstellungen Claude Code](https://code.claude.com/docs/en/settings)Die Verfügbarkeit einer Option hängt von der installierten Version ab.
