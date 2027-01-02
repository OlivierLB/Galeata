[English](../en/README.md) · [Français](../fr/README.md) · [Español](../es/README.md) · [Português (Brasil)](../pt-BR/README.md) · [Deutsch](README.md)

> Automatisch mit Argos Translate übersetzt. Die französische Fassung ist die redaktionelle Quelle. Die Anwendung startet auf Englisch; die Sprache lässt sich in den Einstellungen ändern.

<a id="galeata"></a>

# Galeata

Eine lokale IDE für Claude Code und Codex. Delegiere Aufgaben in privaten Projektkopien und integriere anschließend die Änderungen, ohne ungespeicherte Eingaben oder widersprüchliche Änderungen zu überschreiben.

**Release `0.2.0`. Nur Linux x86_64.** Build, Tests und Debian-Paket werden validiert durch die CI. Interaktive Tests und die Anbindung von Konten stehen noch aus; siehe [Prüfstatus](validation.md).

Die Oberfläche startet auf Englisch. In den Einstellungen stehen Französisch, Spanisch, brasilianisches Portugiesisch und Deutsch sowie bereichsspezifische Ausnahmen zur Verfügung. README und Wiki zeigen zuerst die englische Dokumentation; die französische Fassung bleibt über die Sprachlinks erreichbar.

Pakete und Versionshinweise erscheinen auf der [Release-Seite `0.2.0`](https://github.com/OlivierLB/Galeata/releases/tag/v0.2.0) nach erfolgreichem Abschluss der Release-Pipeline.

Version `0.2.0` ergänzt lokale Missionen in privaten Projektkopien mit expliziter Integration durch den koordinierenden Agenten (Pilot), Projektspeicher, Markdown-Vorschau und einen gemeinsamen Gesprächsverlauf zwischen Agenten. Große vorhandene Dateien werden von Missionen akzeptiert und bei unverändertem Inhalt nicht neu geschrieben. Die öffentliche Website bietet die Dokumentation in allen fünf Sprachen.

<a id="documentation"></a>

## Dokumentation

- [Installieren Galeata](installation.md)
- [Entwicklung und Build](development.md)
- [Editor](editor.md)
- [Git](git.md)
- [Konfiguration von AI](tool-configuration.md)
- [Prüfungen und Kontrollen](checks.md)
- [Lokale Missionen](missions.md)
- [Schnittstellenvertrag MCP](mcp.md)
- [Stand der Prüfungen](validation.md)
- [Maskottchen](mascot.md)
- [Weiterleitung von Absturzberichten](crash-relay.md)
- [Schwarzer Bildschirm und Wiederherstellung der Anzeige](webview-recovery.md)
- [Abhängigkeiten pflegen](dependabot.md)
- [Mitwirken](contributing.md)
- [Sicherheit](security.md)
- [Datenschutzerklärung](privacy.md)
- [Übersetzung der Dokumentation](translation.md)
- [Öffentliche Website und automatische Veröffentlichung](publication.md)

<a id="fonctions-de-cette-version"></a>

## Funktionen dieser Version

- Ordner, schrittweise geladener Dateibaum, Tabs, Monaco-Editor und seitenweise ripgrep-Suche.
- Eigene Ansichten für Dateien, Suche, Git und Agenten: Dateiübersicht, gruppierte Suchergebnisse mit Vorschau und Git-Übersicht mit Diff-Ansicht.
- Dateien und Ordner erstellen, umbenennen und löschen; externe Änderungen werden erkannt und stilles Überschreiben verhindert.
- Terminal PTY mit der lokalen Shell; mehrere Tabs bleiben erhalten, solange die Anwendung geöffnet ist.
- Diffs des Worktrees und des Index, staging, aus dem Index entfernen, commit, Branches, worktrees, fetch, pull mit fast-forward und push.
- [Vereinfachtes Git Management](git.md) über die Branch links unten: Branches lokal/remote, wechseln, zusammenführen, Zusammenführung auflösen oder abbrechen, stash und erster push.
- Plan SQLite mit transaktionalem Verlauf, Revisionen, Schritten, Blockaden und Vorschlägen zur Änderung des Umfangs.
- Start und Wiederaufnahme von Codex / Claude Code ; lokale Erkennung von Sitzungen, die dem Ordner zugeordnet sind.
- Modellwahl pro Gespräch mit AI, aus den Modellen, die von der CLI des Anbieters gemeldet werden; die Auswahl gilt ab der nächsten Nachricht nach Abschluss des laufenden Durchgangs.
- Agenten-Eingabefeld: `/` öffnet die Befehle, `@` durchsucht die Projektdateien und `$` sucht nach einem installierten Skill. Verweise werden vor dem Senden zur Kontrolle in den Entwurf eingefügt. Ein Skill wird durch eine explizite Anweisung mit seinem Pfad aufgerufen `SKILL.md`.
- Planmodus für Claude und Codex (nativer Kollaborationsmodus von Codex, angewendet beim nächsten Durchgang). `Maj+Tab` wechselt zwischen den Modi; `Ctrl+Alt+P` wechselt zwischen Plan und Auto. `/compact` oder die Anzeige « Contexte » verwendet die native Komprimierung des Gesprächs, wenn kein Durchgang läuft.
- Im Eingabefeld: `Ctrl+Alt+F` Dateien, `Ctrl+Alt+S` Skills, `Ctrl+Alt+C` Komprimierung und `Ctrl+Alt+/` Befehle. Mit den Pfeiltasten durch die Vorschläge navigieren, mit Enter auswählen und mit Escape schließen; `Maj+Entrée` fügt eine Zeile hinzu.
- `Tab` reicht den Entwurf in die Warteschlange des Gesprächs ein, sowohl für Codex als auch für Claude. Nachrichten werden nacheinander nach Abschluss des vorherigen Durchgangs gesendet, auch in einem anderen Tab. Wenn der Agent inaktiv ist, wird die erste Nachricht sofort gesendet. Ausstehende Berechtigungsanfragen oder Fragen blockieren das Senden. Bei einem Fehler oder einer Unterbrechung pausiert die Warteschlange. Sie können sie fortsetzen oder eine Nachricht entfernen. `Entrée` sendet weiterhin sofort. Die Warteschlange bleibt im Speicher, solange das Gespräch geöffnet ist.
- [Schildkrötenmaskottchen](mascot.md) animiert am unteren Rand der Navigationsleiste: Nachdenken, Schreiben, Werkzeuge, Warten und Feiern; pausierbar und mit Unterstützung für reduzierte Animationen.
- Button « Texte uniquement » zum Ein- und Ausblenden von Befehlen, Werkzeugen und Überlegungen; die Auswahl wird gespeichert und Berechtigungsanfragen bleiben zugänglich.
- MCP : Einsicht in Prüfungen und Übergaben, Freigabe des Editorkontexts nach Autorisierung, gezielte Planoperationen, kooperative Dateireservierungen und projektbezogen autorisierte semantische Navigation. Siehe [Schnittstellenvertrag MCP](mcp.md).
- Aktivität und Unteragenten gemeldet über MCP ; historische Metadaten, soweit verfügbar; Übergaben und Hinweise auf Dateien, die mehrere Agenten beanspruchen.
- Offene Dateien wiederherstellen, Palette öffnen mit `Ctrl P`, speichern `Ctrl S`und Terminalbereich mit Strg und der Gravis-Taste umschalten.

Ein als abgeschlossen gemeldeter Schritt bedeutet nicht, dass die Tests erfolgreich waren. Von einem Agenten gemeldete Prüfungen behalten die Kennzeichnung `agent_reported`. Ein Agentenstatus ist eine mit Zeitstempel versehene Meldung und keine Schlussfolgerung aus dem Terminaltext.

<a id="architecture"></a>

## Architektur

```text
React / TypeScript ── commandes Tauri ──┐
                                      ├── services Rust ── fichiers / Git / SQLite / PTY
Codex / Claude ── MCP stdio ── socket ──┘
```

Der Desktop-Prozess ist die maßgebliche Datenquelle. `galeata-mcp` ist eine Transportbrücke zu diesem Prozess; sie erstellt keine zweite Datenbank und verwaltet keinen separaten Dateiindex. Siehe [den Schnittstellenvertrag MCP](mcp.md).

Systembefehle erhalten strukturierte Argumente, ohne Verkettung in einer Shell. Dauer und Ausgabegröße von Suchvorgängen und Befehlen sind begrenzt. Git-Remote-Operationen verwenden Ihre vorhandenen Git-Authentifizierungsmechanismen. Verbindungen zu API verwenden ein Token ausschließlich hierfür vorgesehenes, gespeichert im Systemschlüsselbund.

IDE-Daten werden im Linux-Anwendungsverzeichnis von Tauri gespeichert, normalerweise `$XDG_DATA_HOME/dev.olivierlb.galeata` oder `~/.local/share/dev.olivierlb.galeata`. Sitzungsinhalte werden nicht an einen Dienst von Galeata. Die Verwendung eines Anbieters von AI unterliegt weiterhin dessen Netzwerk- und Datenschutzregeln.

<a id="limites-actuelles"></a>

## Aktuelle Einschränkungen

- Erstintegration mit CLI Codex und Claude Code ; lokale Sitzungsformate können sich ändern. Die genauen kompatiblen Versionen müssen noch nativ getestet werden.
- Begrenzte Sitzungserkennung: 5.000 Sitzungsdateien erfasst, 3.000 analysiert und 100 Sitzungen zurückgegeben. Die ersten und letzten Abschnitte von je 64 KiB werden geprüft; manche Zusammenfassungen sind möglicherweise nicht verfügbar.
- UTF-8-Dateien bis 2 MiB. Binärdateien und Dateien mit anderen Kodierungen werden gemeldet.
- Nein LSP mit vollständiger Unterstützung, kein Debugger, keine VS-Code-Erweiterungen, kein Agenten-Hosting und keine Cloud-Synchronisierung in diesem Release.
- Agenten melden ihre Aktivität möglicherweise nicht vollständig. Die MCP garantiert keine lückenlose Beobachtung; Terminalausgaben bleiben zugänglich.
- Keine Wiederherstellung von Prozessen nach Beenden der Anwendung. Sitzungen können über die Werkzeuge, die dies unterstützen, wieder aufgenommen werden.
- Remote-Listen sind auf 50 PRs/MRs, 100 Dateien und 100 Ergebnisse begrenzt aus CI ; die Paginierung entfernter Ergebnisse und das Verfassen von Reviews stehen noch aus.
- Git-Konflikte werden im Editor oder Terminal gelöst; es wird kein automatischer Merge ausgelöst.
- Ein funktionierender Secret-Service-Schlüsselspeicher ist erforderlich für Tokens of API. Es gibt keine unverschlüsselte Ausweichspeicherung.

Die Leistungsbudgets des Plans sind Zielwerte, keine Messwerte. Benchmarks für ein Repository mit 50.000 Dateien und interaktive Integrationstests stehen noch aus.

<a id="identité"></a>

## Identität

Original-Logo zur Verfügung gestellt von OlivierLB, erhalten in `public/galeata-logo.svg`Linux-Icons leiten sich von seinem Symbol ab. Palette: Nachtblau `#19254B` und Lavendel `#BFA9F6`.

<a id="licence-et-contributions"></a>

## Lizenz und Beiträge

Galeata wird vertrieben unter [PolyForm Shield 1.0.0](../../LICENSE). Der Quellcode ist verfügbar; diese Lizenz ist keine von der OSI anerkannte Open-Source-Lizenz.

Sie dürfen Galeata, auch beruflich, nutzen, ändern und zum Projekt beitragen. Die Lizenz untersagt das Bereitstellen eines Konkurrenzprodukts, auch eines kostenlosen, gemäß den Bedingungen und Ausnahmen ihres offiziellen Wortlauts. Sie verbietet nicht alle Forks und verlangt keine Rückgabe von Änderungen.

Forks für Beiträge sind willkommen: siehe [CONTRIBUTING.md](contributing.md). Der offizielle Lizenztext ist maßgeblich; diese Zusammenfassung ändert ihn nicht. Abhängigkeiten und Ressourcen Dritter behalten ihre jeweiligen Lizenzen.
