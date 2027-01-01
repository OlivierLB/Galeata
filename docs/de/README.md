[English](../en/README.md) · [Français](../fr/README.md) · [Español](../es/README.md) · [Português (Brasil)](../pt-BR/README.md) · [Deutsch](README.md)

> Automatisch mit Argos Translate übersetzt. Die französische Fassung ist die redaktionelle Quelle. Die Anwendung startet auf Englisch; die Sprache lässt sich in den Einstellungen ändern.

<a id="galeata"></a>

# Galeata

Eine lokale IDE, die Sie mit Ihren Agenten entwickeln können: Dateien, Code, Terminal, Git, Live-Planung und Wiederaufnahme von Sitzungen im selben Bereich.

**Freigabe `0.2.0`Linux x86_nur 64.** Das Compilation-, Test- und Debian-Paket wird im CIInteraktives Testen und Kontoverbindungen sind weiterhin erforderlich; siehe [Prüfstatus](validation.md).

Das Interface beginnt auf Englisch. Französische, spanische, brasilianische portugiesische, deutsche und Domain-Ausnahmen sind in den Präferenzen verfügbar. README und Wiki präsentieren zuerst die englische Dokumentation; die französische Version bleibt über Sprachlinks zugänglich.

Packages und Release Notes werden auf der [Freigabeseite `0.2.0`](https://github.com/OlivierLB/Galeata/releases/tag/v0.2.0) Nach der erfolgreichen Publikationspipeline.

Die Fassung `0.2.0` fügt lokale Missionen in privater Kopie mit expliziter Integration durch den Piloten, dem Projektspeicher, der Markdown-Vorschau und dem gemeinsamen Austausch zwischen Agenten hinzu. Missionen akzeptieren große bereits vorhandene Dateien, ohne sie neu zu schreiben, wenn sie unverändert sind. Die öffentliche Website präsentiert die Dokumentation in allen fünf Sprachen.

<a id="documentation"></a>

## Dokumentation

- [Installieren Galeata](installation.md)
- [Entwickeln und Kompilieren](development.md)
- [Herausgeber](editor.md)
- [Gips](git.md)
- [Werkzeugkonfiguration AI](tool-configuration.md)
- [Prüfungen und Kontrollen](checks.md)
- [Lokale Missionen](missions.md)
- [Vertrag MCP](mcp.md)
- [Überprüfungsstatus](validation.md)
- [Maskottchen](mascot.md)
- [Relais von Unfällen](crash-relay.md)
- [Black Screen und Display Recovery](webview-recovery.md)
- [Aufrechterhaltung von Abhängigkeiten](dependabot.md)
- [Beitrag](contributing.md)
- [Sicherheit](security.md)
- [Datenschutzpolitik](privacy.md)
- [Übersetzung der Unterlagen](translation.md)
- [Öffentliche Website und automatische Veröffentlichung](publication.md)

<a id="fonctions-de-cette-version"></a>

## Features in dieser Version

- Ordner, progressiver Baum, Registerkarten, Monaco Edition und fortlaufende Ripprep-Suche.
- Dedizierte Seiten Dateien, Suche, Git und Agenten: Datei-Hosting, Ergebnisse gebündelt mit Übersicht und Git-Übersicht mit Vergleich.
- Erstellen, Umbenennen und Löschen von Dateien und Ordnern; externe Änderungen erkennen und stille Überschreiben ablehnen.
- Terminal PTY mit der lokalen Shell; mehrere persistente Tabs, solange die Anwendung geöffnet bleibt.
- Lokales und indexiertes Diff, staging, nicht indexiert, commit, branches, worktrees, fetch, pull in fast-forward und push.
- [Vereinfachtes Git Management](git.md) seit branch links unten: branches lokal/fern, Änderung, Fusion, Abwicklung/Auflösung der Fusion, stash und zuerst push.
- Plan SQLite mit Transaktionshistorie, Revision, Schritten, Blockaden und Vorschlägen zur Änderung des Umfangs.
- Start und Wiederaufnahme von Codex / Claude Code ; lokale Entdeckung ihrer Sitzungen, die mit der Datei verbunden sind.
- Wahl des Modells nach Gespräch AIUnter den von der CLI der Lieferant; die Wahl gilt für die nächste Nachricht, nach dem Ende der aktuellen Runde.
- Composer Agents: `/` Öffnen Sie die Kontrollen, `@` Suche nach einer Projektdatei und `$` Suche nach einer installierten Fertigkeit. Referenzen werden in den Entwurf zum erneuten Lesen vor dem Senden eingefügt. Die Fertigkeit wird durch eine explizite Anweisung mit ihrem Weg aufgerufen `SKILL.md`.
- Planmodus für Claude und Codex (native Art der Zusammenarbeit) CodexIn der nächsten Runde angewendet. `Maj+Tab` Durchläuft Modi; `Ctrl+Alt+P` alternativer Plan und Auto. `/compact` oder Indikator « Contexte » verwendet die native Verdichtung des Gesprächs in Ruhe.
- Im Komponisten: `Ctrl+Alt+F` Akten, `Ctrl+Alt+S` Qualifikationen, `Ctrl+Alt+C` Verdichtung und `Ctrl+Alt+/` Bestellungen. Pfeile zum Durchsuchen von Vorschlägen, Enter zum Wählen und Escape zum Schließen; `Maj+Entrée` Füge eine Zeile hinzu.
- `Tab` den Entwurf in die Gesprächslinie stellen, Codex Wie Claude. Nachrichten beginnen nacheinander nach dem vollständigen Ende der vorherigen Runde, einschließlich in einem anderen Tab; wenn der Agent bereits in Ruhe ist, sofort den ersten Teil. Eine ausstehende Genehmigung oder Frage blockiert die Sendung. Ausfall oder Unterbrechung pausiert die Zeile; Sie können es zurücknehmen oder eine Nachricht entfernen. `Entrée` die sofortige Verbringung aufbewahren. Die Zeile bleibt im Gedächtnis, solange das Gespräch offen ist.
- [Schildkrötenmaskottchen](mascot.md) animiert am unteren Rand der Navigationsleiste: Reflexion, Schreiben, Werkzeuge, Warten und Feiern, mit Pause und Respekt für die Reduzierung von Animationen.
- Button « Texte uniquement » Befehle, Werkzeuge und Argumentation auszublenden und erneut anzuzeigen; die Auswahl wird gespeichert und Genehmigungsanträge bleiben zugänglich.
- MCP : Konsultation der Kontrollen und handoffs, permission-shared Editorkontext, planorientierte Operationen, kooperative Dateireservierungen und projektautorisierte semantische Navigation. Siehe [Vertrag MCP](mcp.md).
- Tätigkeit und subagents berichtet via MCP ; historische Metadaten, soweit verfügbar; handoffs und die Berichterstattung über Dateien, die von mehreren Agenten beansprucht werden.
- Offene Dateien wiederherstellen, Palette `Ctrl P`, Backup `Ctrl S`, Terminal-Panel mit Strg und ernsthafte Akzent-Taste.

Ein angekündigter Abschluss bedeutet nicht, dass seine Tests bestanden haben. Von einem Agenten gemeldete Kontrollen behalten die Herkunft `agent_reported`Ein Agent-Status ist eine datierte Erklärung, kein Abzug vom Text des Terminals.

<a id="architecture"></a>

## Architektur

```text
React / TypeScript ── commandes Tauri ──┐
                                      ├── services Rust ── fichiers / Git / SQLite / PTY
Codex / Claude ── MCP stdio ── socket ──┘
```

Der Büroprozess ist die Quelle der Wahrheit. `galeata-mcp` ist eine Transportbrücke zu diesem Prozess; es erstellt keine zweite Datenbank und verwaltet keinen anderen Dateiindex. Siehe [Vertrag MCP](mcp.md).

Systembefehle erhalten strukturierte Argumente, ohne Verkettung in einer Shell. Suchen und Befehle haben eine begrenzte Dauer und Ausgabegröße. Remote Git-Operationen verwenden Ihre vorhandenen Git-Authentifizierungsmechanismen. Verbindungen zu API Verwendung a token Separat, gespeichert im system keyring.

IDE-Daten befinden sich im Linux-Anwendungsverzeichnis von Tauri, normalerweise `$XDG_DATA_HOME/dev.olivierlb.galeata` oder `~/.local/share/dev.olivierlb.galeata`Kein Sitzungsinhalt wird an einen Dienst gesendet Galeata. Einführung eines Lieferanten AI Aufrechterhaltung der Netzwerk- und Vertraulichkeitsregeln dieses Anbieters.

<a id="limites-actuelles"></a>

## Aktuelle Grenzwerte

- Erstintegration mit CLI Codex und Claude Code Lokale Sitzungsformate können sich entwickeln. Die genauen Kompatibilitätsversionen müssen noch als native validiert werden.
- Begrenzte Entdeckung: 5.000 gesammelte Sitzungsdateien, 3.000 analysierte und 100 zurückgegebene Sitzungen. Die ersten und letzten Fenster von 64 Kio werden untersucht; Einige Zusammenfassungen sind möglicherweise nicht verfügbar.
- UTF-8 Dateien bis zu 2 Mio. Verschiedene binäre Dateien und Codierungen werden gemeldet.
- Nein LSP vollständige, Debugger-, VS-Code-Erweiterungen, Agent-Hosting oder Cloud-Synchronisierung in dieser Version.
- Agenten können ihre aktivitäten nicht melden. Die MCP garantiert keine erschöpfende Beobachtung; Terminalausgänge bleiben zugänglich.
- Keine Prozesswiederherstellung nach Abschaltung der Anwendung. Sitzungen können über die Tools repliziert werden, die sie unterstützen.
- Remote-Listen sind auf 50 PR/MR, 100 Dateien und 100 Ergebnisse begrenzt CI ; entfernte Paginierungs- und Schreibzeitschriften müssen noch hinzugefügt werden.
- Git-Konflikte werden im Editor oder Terminal behandelt; es wird kein automatischer Merge ausgelöst.
- Ein Secret Service Safe ist erforderlich für tokens dAPI. Keine Noträumung.

Die Leistungsbudgets des Plans sind Ziele, keine gemessenen Ergebnisse. Maßnahmen betreffend repository 50.000 Dateien und interaktive Integrationstests müssen noch durchgeführt werden.

<a id="identité"></a>

## Identität

Original-Logo zur Verfügung gestellt von OlivierLB, erhalten in `public/galeata-logo.svg`Linux-Icons leiten sich von seinem Symbol ab. Palette: Nachtblau `#19254B` und Lavendel `#BFA9F6`.

<a id="licence-et-contributions"></a>

## Lizenz und Beiträge

Galeata verteilt unter [PolyForm Shield 1.0.0](../../LICENSE)Sein Quellcode ist verfügbar; diese Lizenz ist keine Open-Source-Lizenz im Sinne des OSI.

Sie können verwenden Galeata, insbesondere in Ihrer beruflichen Tätigkeit, ändern Sie es und tragen Sie zum Projekt bei. Die Lizenz verbietet die Lieferung eines Konkurrenzprodukts unter den Bedingungen und mit Ausnahme des offiziellen Wortlauts, einschließlich eines freien Konkurrenzprodukts. Es verbietet nicht alle Gabeln und erfordert nicht, dass Änderungen zurückgegeben werden.

Forks für Beiträge sind willkommen: siehe [BEITRAG.md](contributing.md)Die Lizenz ist authentisch; diese Zusammenfassung ändert sie nicht. Abhängigkeiten und Ressourcen Dritter behalten ihre jeweiligen Lizenzen.
