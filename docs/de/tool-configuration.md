[English](../en/tool-configuration.md) · [Français](../fr/tool-configuration.md) · [Español](../es/tool-configuration.md) · [Português (Brasil)](../pt-BR/tool-configuration.md) · [Deutsch](tool-configuration.md)

> Automatisch mit Argos Translate übersetzt. Die französische Fassung ist die redaktionelle Quelle. Die Anwendung startet auf Englisch; die Sprache lässt sich in den Einstellungen ändern.

<a id="configuration-des-outils-ia"></a>

# Konfiguration von AI

Seite **`Outils IA`** ermöglicht das Anzeigen und Bearbeiten bestehender Konfigurationsdateien für Codex und Claude Code. Es bietet Filter nach Werkzeug, Typ und Geltungsbereich sowie einen Texteditor für die Quelldatei. Die Inventarisierung führt keine Befehle aus und überwacht im Hintergrund keine Verzeichnisse.

<a id="sources-couvertes"></a>

## Erfasste Quellen

- Codex : `CODEX_HOME` oder `~/.codex`, und `.codex` im Projekt; `config.toml`, `hooks.json`, Anweisungen, Fähigkeiten, Agenten, Haken, Befehle und Regeln.
- Claude: `CLAUDE_CONFIG_DIR` oder `~/.claude`, und `.claude` im Projekt; `settings.json`, `settings.local.json`Anweisungen, Fähigkeiten, Agenten, Haken, Befehle und Regeln; `.mcp.json` an der Wurzel des Projekts.
- Geteilte Fähigkeiten: `.agents/skills` im Projekt und `~/.agents/skills`.
- Plugins: anerkannte Quellen in `plugins/cache`, sind schreibgeschützt, ebenso integrierte Skills und Verzeichnisverknüpfungen, die außerhalb ihrer Quelle liegen.

Die Haken und MCP können in allgemeinen Einstellungen erscheinen. Die Verwaltung listet vorhandene Quellen auf, ohne zu garantieren, dass eine bestimmte Sitzung sie lädt. Sie berechnet weder die effektiv zusammengeführte Konfiguration noch durchsucht sie alle verschachtelten Anweisungsdateien im Repository, verwaltet Unternehmensrichtlinien oder installiert beziehungsweise deinstalliert Plugins. Das Erstellen neuer Dateien bleibt eine separate Funktion.

<a id="enregistrement"></a>

## Sparen

Inhalte werden beim Anklicken geladen, bis zu einer Grenze von 512 KiB. JSON und TOML müssen vor dem Speichern syntaktisch gültig sein; das Werkzeug ist selbst für die semantische Prüfung seiner Optionen verantwortlich. Beim Bearbeiten werden andere Abschnitte nicht neu formatiert. Ein Fingerabdruck erkennt externe Änderungen; Speichervorgänge ersetzen die Datei atomar und erhalten ihre Berechtigungen. Die native Seite löst Quellen anhand ihrer ID auf; von der Oberfläche gelieferte beliebige Pfade werden abgewiesen.

Entwürfe bleiben bei der Navigation zwischen Seiten erhalten. Der Wechsel der Quelle oder des Werkzeugs sowie eine Aktualisierung erfordern ausdrückliches Verwerfen des Entwurfs. Speichern ändert eine bestehende Sitzung nicht automatisch: Starten Sie eine neue Sitzung des Werkzeugs, um die aktualisierte Konfiguration zu verwenden.

Das Inventar ist auf 600 Dateien, 4.000 besuchte Verzeichnisse und sieben Verschachtelungsebenen begrenzt. Die Seite kennzeichnet das Erreichen der Grenze. Inhalte werden nicht an die Aktivitätserfassung gesendet. Native Methoden `tools.config.*` sind der Oberfläche vorbehalten, ohne ein Werkzeug hinzuzufügen zu MCP.

Der Vorschaumodus verwendet Beispiele; lokale Konfigurationen werden nicht verändert.

Referenzen zu Format und Geltungsbereich: [Konfiguration Codex](https://developers.openai.com/codex/config-basic), [Unteragenten Codex](https://developers.openai.com/codex/subagents), [Einstellungen Claude Code](https://code.claude.com/docs/en/settings)Die Verfügbarkeit einer Option hängt von der installierten Version ab.
