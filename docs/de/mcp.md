[English](../en/mcp.md) · [Français](../fr/mcp.md) · [Español](../es/mcp.md) · [Português (Brasil)](../pt-BR/mcp.md) · [Deutsch](mcp.md)

> Automatisch mit Argos Translate übersetzt. Die französische Fassung ist die redaktionelle Quelle. Die Anwendung startet auf Englisch; die Sprache lässt sich in den Einstellungen ändern.

<a id="mcp-interne"></a>

# MCP Internes

<a id="connexion"></a>

## Anschluss

Die binäre `galeata-mcp` verwendet JSON-RPC MCP über stdin/stdout, mit einer JSON-Nachricht pro Zeile. Aufrufe werden an den Unix-Socket weitergeleitet, den Galeata weitergeleitet. Diagnosedaten werden an stderr gesendet.

```json
{
  "mcpServers": {
    "galeata": {
      "command": "/chemin/vers/galeata-mcp",
      "args": ["--socket", "/chemin/vers/mcp-PID.sock", "--workspace", "IDENTIFIANT_DU_PROJET"]
    }
  }
}
```

Die tatsächliche Konfiguration steht in den Einstellungen zur Verfügung. Aus Galeata gestartete Agenten erhalten ihre Konfiguration über Kommandozeilenargumente: `-c mcp_servers.galeata…` für Codex, `--mcp-config` für Claude Code Globale Benutzerkonfigurationen werden nicht neu geschrieben. Eine vor einem Neustart gestartete Sitzung muss von der IDE neu gestartet werden, um den neuen Socket zu erhalten.

Der Socket befindet sich in einem Verzeichnis mit dem Modus `0700` und hat den Modus `0600`. Jede Bridge ist an die Projektkennung gebunden. Aufrufe werden abgelehnt, wenn sich das aktive Verzeichnis geändert hat. Die IDE verhindert Projektwechsel, solange Terminals laufen.

<a id="contrat-initial"></a>

## Erster Auftrag

| Werkzeug                    | Wesentliche Argumente                                               | Ergebnis                                             |
| ------------------------ | ------------------------------------------------------------------ | ---------------------------------------------------- |
| `mission.ensure` | `objective`, `criteria?` | Erstellt die Mission des Gesprächs oder ruft sie ab |
| `mission.send` | `requestId`, `text` | Sendet eine Anweisung oder Korrektur an denselben isolierten ausführenden Agenten |
| `mission.interrupt` | Keine | Unterbricht den Zug des Arbeiters, ohne seine Dateien zu löschen |
| `mission.status` | Keine | Mission, Status und begrenzte Zusammenfassung; `null` wenn nicht vorhanden |
| `mission.results` | Keine | Geänderte Dateien und Prüffingerabdruck, ohne Änderungen anzuwenden |
| `mission.propose_integration` | `resolutionId?`, `fingerprint?` | Erklärt die Arbeit als bereit, integriert alle konfliktfreien Änderungen und bereinigt die Kopie |
| `checks.status` | Keine | Vorhandene Prüfungen, Status und die Markierung `stale` |
| `checks.output` | `id`, `checkId` | Begrenzte Ausgabe einer vorhandenen Prüfung |
| `activity.list` | `limit?`, `offset?`, `kind?`, `sessionId?` | `items`, `nextOffset`beschränkt auf Konversation |
| `session.get_handoff` | `sessionId?` | Letzter Übergabe für das Gespräch oder `null` |
| `editor.get_context` | `includeContent?` | gemeinsam genutzter Kontext oder `shared: false` |
| `plan.patch` | `revision`, `operations`, `objective?`, `document?` | Atomgeänderter Plan |
| `activity.claim_files` | `sessionId`, `paths`, `ttlSeconds?`, `claimId?` | Vorübergehende Reservierungs- und Verlängerungskennung |
| `activity.release_files` | `sessionId`, `paths`, `claimId` | Freigabe von Dateien aus diesem Vorbehalt |
| `activity.list_claims` | Keine | Aktive Projektreservierungen ohne Freigabekennungen |
| `code.symbols` | `path`, `query?` | Dateisymbole oder Suche im Projekt mit `query` |
| `code.definition` | `path`, `line`, `column` | Definitionen im Projekt |
| `code.references` | `path`, `line`, `column`, `includeDeclaration?` | Referenzen im Projekt |
| `code.diagnostics` | `path` | Schnappschuss verfügbarer Diagnosedaten |
| `workspace.search_files` | `query`, `offset?`                                                 | `items`, `nextOffset`                                |
| `workspace.search_text`  | `query`, `offset?`                                                 | Datei, Zeile, Text und nächste Seite              |
| `workspace.get_context`  | Keine                                                              | Projekt, Git, Plan, AGENTS.md / CLAUDE.md an der Wurzel |
| `git.get_status`         | Keine                                                              | Zweigniederlassungen und lokale Änderungen                        |
| `git.get_diff`           | `path`, `staged?`                                                  | Original / modifizierte Versionen und Patch                 |
| `plan.get`               | Keine                                                              | Ziel, Schritte und Überarbeitung                         |
| `plan.update_step`       | `revision`, `id`, `status`, `note?`                                | Neuer Plan                                         |
| `plan.set`               | `revision`, `objective`, `steps`, `document?`                      | Neuer Plan (unveränderte Schritte behalten ihren Zustand)   |
| `plan.propose_change`    | `revision`, `reason`, `objective`, `steps`                         | Vorschlag zur Prüfung in Aktivität               |
| `activity.report`        | `message`, `sessionId`, `status`, `parentId?`, `files?`, `stepId?` | Ereignis mit Zeitstempel                                       |
| `verification.record`    | `message`, `command`, `exitCode`, `stepId?`, `sessionId?`          | Gemeldetes Prüfergebnis                                      |
| `session.save_handoff`   | `message`, `sessionId`, `nextAction`, `stepId?`                    | Dauerhaft gespeicherte Übergabe                                  |
| `ui.open_file`           | `path`, `line?`                                                    | Anzeigeanforderung                                  |
| `ui.show_diff`           | `path`, `staged?`                                                  | Anzeigeanforderung                                  |

Schrittstatus sind `pending`, `in_progress`, `blocked`, `done`. Aktivitätsstatus sind `running`, `blocked`, `done`. Suchvorgänge verwenden `rg` und Git-Lesevorgänge verwenden `git`, mit strukturierten Argumenten und begrenzter Ausführung. Die `code.*` -Werkzeuge können in den Projekteinstellungen autorisierte Sprachserver starten. Kein Werkzeug erlaubt einen push in Git, beliebige Schreibvorgänge am Originalprojekt, das Starten eines Terminals oder Zugriff auf den Schlüsselspeicher mit Tokens. Missionswerkzeuge erlauben eine private Kopie und Agentenausführung darin, vorbehaltlich der Berechtigungen des Anbieters. Die Grenzen sind beschrieben im [Sicherheitsleitfaden](security.md) und Datenströme in der [Datenschutzpolitik](privacy.md).

<a id="annotations-des-outils"></a>

### Werkzeugannotationen

Jedes Werkzeug deklariert die vier booleschen Werte ausdrücklich in den [Spezifikation für MCP](https://modelcontextprotocol.io/specification/2025-06-18/schema#toolannotations) :

| Werkzeuge | `readOnlyHint` | `destructiveHint` | `idempotentHint` | `openWorldHint` |
| --- | --- | --- | --- | --- |
| `mission.status`, `mission.results`, `workspace.search_files`, `workspace.search_text`, `workspace.get_context`, `git.get_status`, `git.get_diff`, `plan.get`, `checks.status`, `checks.output`, `activity.list`, `session.get_handoff`, `editor.get_context`, `activity.list_claims` | `true` | `false` | `true` | `false` |
| `plan.set`, `plan.update_step`, `plan.patch`, `activity.claim_files`, `activity.release_files` | `false` | `true` | `false` | `false` |
| `mission.ensure`, `mission.interrupt`, `plan.propose_change`, `activity.report`, `verification.record`, `session.save_handoff`, `ui.open_file`, `ui.show_diff` | `false` | `false` | `false` | `false` |
| `mission.send` | `false` | `false` | `false` | `true` |
| `code.symbols`, `code.definition`, `code.references`, `code.diagnostics` | `false` | `false` | `false` | `true` |

`mission.propose_integration` ist ein destruktiver Schreibvorgang (`readOnlyHint: false`, `destructiveHint: true`, `idempotentHint: false`). Plan- und Reservierungsänderungen können vorhandene Daten ersetzen. Andere Schreibvorgänge fügen ein Ereignis hinzu oder fordern die Anzeige von etwas an. Semantische Werkzeuge können einen konfigurierten Prozess starten und ein Dokument an ihn senden. Sie werden daher weder als nebenwirkungsfreie Leseoperationen noch als geschlossene Umgebung ausgewiesen. Diese Annotationen beschreiben ihre Auswirkungen; der Server setzt weiterhin Zugriffskontrollen durch.

<a id="contrôles-activités-et-reprise"></a>

## Prüfungen, Aktivität und Wiederaufnahme

`checks.status` und `checks.output` lesen nur Prüfungen, die bereits über die IDE gestartet wurden. Die letzten acht Läufe sind verfügbar; die gespeicherte Ausgabe ist auf 16 KiB pro Prüfung begrenzt. `stale` zeigt an, dass eine Projektänderung oder ein Neustart das Ergebnis gegenüber dem aktuellen Kontext veraltet hat. Diese Werkzeuge erzeugen keine `galeata_observed` -Nachweise und führen keine Befehle aus. Die Ausgabe kann Text Ihres Programms enthalten; der MCP -Client und dessen Anbieter können darauf zugreifen.

`activity.list` filtert vor der Paginierung nach dem Gespräch: standardmäßig 20 Ereignisse, höchstens 50, Antworten sind auf 256 KiB begrenzt. `nextOffset` ermöglicht das Lesen der nächsten Seite. Bei sehr großen Planereignissen `data.truncated: true` ersetzt die Details; siehe `plan.get` für den aktuellen Plan. `session.get_handoff` ruft direkt den letzten Übergabe ab, selbst wenn seither mehr als 100 Ereignisse protokolliert wurden. Andere Gespräche werden nicht gelesen. Ältere Bridges ohne Gespräch greifen nur auf den historischen Projektkontext zu.

<a id="partager-le-contexte-éditeur"></a>

## Editorkontext freigeben

In **Präferenzen → Allgemein → Agentenkontext**, aktivieren « Partager le contexte éditeur avec les agents » für das aktuelle Projekt. Die Einstellung ist standardmäßig deaktiviert, wird lokal gespeichert und ist nur über die Oberfläche verfügbar. Der MCP kann sie nicht aktivieren.

`editor.get_context` gibt die aktive Datei, Puffermetadaten und den ausgewählten Bereich zurück. Mit `includeContent: true`enthält die Antwort auch Puffer- und Auswahltext einschließlich ungespeicherter Änderungen. Höchstens 20 Puffer werden veröffentlicht, vorrangig die aktive Datei, dann geänderte Dateien: 16.000 UTF-16-Codeeinheiten je Puffer, 32.000 insgesamt und 4.000 für die Auswahl. `truncated` zeigt erreichte Grenzen an. Das Backend lehnt Veröffentlichungen über 256 KiB oder Pfade außerhalb des Projekts ab. Wenn 30 Sekunden lang nichts veröffentlicht wurde, zeigt die Antwort `available: false` an; Aktualisierung erfolgt alle 10 Sekunden und nach Editoränderungen. Inhalte werden nicht in SQLite gespeichert. Beim Deaktivieren der Freigabe wird der Backend-Schnappschuss gelöscht.

<a id="modifier-le-plan-sans-le-renvoyer-entièrement"></a>

## Plan ändern, ohne ihn vollständig erneut zu senden

`plan.patch` akzeptiert 1 bis 100 Operationen, die der Reihe nach angewendet werden:

- `add` : `id`, `title`, möglicherweise `status`, `note`, `beforeId`.
- `update` : `id`, dann Felder `title`, `status` oder `note` zu ändern.
- `move` : `id`, mit `beforeId` zum Einfügen vor einem anderen Schritt; ohne Zielangabe ans Ende verschieben.
- `remove` : `id` zum expliziten Entfernen, bei Bedarf auch eines abgeschlossenen Schritts.

```json
{"revision":5,"operations":[{"op":"add","id":"tests","title":"Vérifier le correctif"},{"op":"update","id":"lecture","status":"done"},{"op":"move","id":"tests","beforeId":"livraison"}]}
```

Nicht betroffene Felder und die Historie anderer Schritte bleiben erhalten. Eine ungültige Operation bricht die gesamte Gruppe ab, ohne Ereignis hinzuzufügen oder eine Revision zu verbrauchen. Eine veraltete Revision ergibt `REVISION_CONFLICT` ; vor Wiederholung erneut lesen.

<a id="réserver-des-fichiers-entre-agents"></a>

## Dateien agentenübergreifend reservieren

`activity.claim_files` reserviert 1 bis 100 Dateipfade, vorhandene oder neu zu erstellende in einem vorhandenen Verzeichnis. Die Dauer beträgt standardmäßig 900 Sekunden und reicht von 30 bis 3.600 Sekunden. Die Reservierung der Gruppe ist atomar; ein Konflikt gibt `FILE_CLAIM_CONFLICT` zurück, ohne eine Datei zu reservieren. Pfade werden normalisiert, um Aliase über symbolische Links zu erkennen.

Bleiben `claimId` zurückgegeben. Die Übergabe mit demselben `sessionId` ermöglicht die Verlängerung oder Erweiterung der Reservierung im selben Gespräch. `activity.release_files` benötigt beide Kennungen und die freizugebenden Pfade. Freigabekennungen werden nicht offengelegt von `activity.list_claims`. Pro Projekt können bis zu 500 Dateien reserviert werden. Abgelaufene Reservierungen blockieren andere Agenten nicht mehr und werden bei der nächsten Änderung bereinigt. Sie werden beim Beenden gespeichert, um ihre verbleibende Dauer zu erhalten.

Reservierungen sind **kooperativ** : Sie erkennen Kollisionen zwischen Agenten, ohne Schreibvorgänge im Terminal oder Editor zu sperren. Die Liste umfasst alle Projektgespräche und enthält Pfade, besitzende Sitzungen und Ablaufzeiten. Sie enthält weder Nachrichten noch Übergaben aus anderen Gesprächen.

<a id="navigation-sémantique"></a>

## Semantische Navigation

Getrennt ermöglichen « Autoriser la navigation sémantique des agents » in den Projekteinstellungen. Lokale Server müssen installiert sein und verwenden die vorhandene Konfiguration des Editors. Der MCP -Client kann weder ausführbares Programm noch Prozessargumente oder eine beliebige LSP -Methode wählen. Konfigurierte Prozesse bleiben vertrauenswürdige Programme mit eigenen Zugriffsrechten einschließlich Netzwerkzugriff.

Die vier Werkzeuge `code.*` verwenden LSP -Sitzungen getrennt von denen des Editors. Sie lesen die Datei vom Datenträger oder einen vollständig freigegebenen Puffer, falls verfügbar; `source` Angaben `disk` oder `editor`. Ein gekürzter Puffer wird nicht zur Analyse verwendet. Eingabezeilen und -spalten beginnen bei 1; Spalten zählen UTF-16-Codeeinheiten. Ausgabebereiche folgen den Konventionen von LSP, beginnend bei 0. Die Ergebnisse werden normalisiert und auf 200 Einträge sowie Dateien innerhalb des Projekts begrenzt. `truncated` zeigt an, dass eine Grenze erreicht wurde. Serverantworten und Textfelder sind begrenzt.

Diagnosen sind ein asynchroner Schnappschuss (`snapshot: true`): Eine leere Liste belegt nicht, dass der Server seine Analyse abgeschlossen hat. Die Deaktivierung der semantischen Berechtigung beendet die eigens zum MCP gestarteten Server. Keines dieser Werkzeuge wendet Änderungen, Umbenennungen oder Code-Aktionen an.

<a id="cohérence"></a>

## Konsistenz

Lesen `plan.get` vor Änderung eines Schritts. Übergeben Sie die gelesene Revision an `plan.update_step`. Eine Abweichung erzeugt den Fehler `REVISION_CONFLICT` ; vor Wiederholung erneut lesen und abgleichen. Wiederholen Sie den Aufruf nicht mit einer geratenen Revision.

Agenten, die aus Galeata gestartet werden, erhalten eine Anweisung (`--append-system-prompt` für Claude Code, `developerInstructions` für Codex): Halten Sie den Plan ohne Aufforderung auf dem aktuellen Stand mit `plan.set` für jede neue Aufgabe oder Zieländerung (und den detaillierten Markdown-Plan in `document`), dann `plan.update_step` zu Beginn und Ende jedes Schritts. Diese Werkzeuge sind automatisch autorisiert (`--allowedTools mcp__galeata` ; Codex : `mcp_servers.galeata.default_tools_approval_mode="approve"`). Ein aus dem Gesprächsverlauf wiederaufgenommener Plan trägt `tracked: false` und `proposedAt` : Der Fortschritt wurde nicht verfolgt und der wiederaufgenommene Agent muss in seiner nächsten Nachricht den tatsächlichen Status seiner Schritte melden. Die erste tatsächliche Statusänderung entfernt diese Markierung. `plan.propose_change` ist weiterhin verfügbar, um eine Änderung zur Genehmigung vorzuschlagen. Die Annahme verwendet die Basisrevision. Hat sich der Plan zwischenzeitlich geändert, ist ein aktualisierter Vorschlag erforderlich. Planaktualisierung und zugehöriges Verlaufsereignis werden in einer Transaktion gespeichert in SQLite.

`verification.record` erzeugt stets einen Bericht mit der Kennzeichnung `agent_reported`. Es kann keine von Galeata. Status `done` beobachtete Ausführung bescheinigen. Es handelt sich um die Meldung des Autors, unabhängig von einer Prüfung.

<a id="limites-de-transport"></a>

## Transportbeschränkungen

Verhandlungen über Fassungen `2024-11-05`, `2025-03-26`, `2025-06-18`. Nur Werkzeuge: keine Ressourcen, Prompts, HTTP-Streams oder MCP -Abonnements in dieser ersten Version. Die Kompatibilität mit genauen Client-Versionen muss noch geprüft werden.

Eingehende Nachrichten sind auf 1 MiB begrenzt, Bridge-Antworten auf 4 MiB, Ereignisse auf 128 KiB und Suchergebnisse auf 200 pro Seite. Der Server akzeptiert höchstens 16 gleichzeitige Verbindungen. Benachrichtigungen ohne Kennung erhalten keine Antwort. Fehler bei der Werkzeugausführung verwenden `isError: true`.

<a id="plans-par-conversation"></a>

### Pläne nach Gespräch

Agenten gestartet in Galeata erhalten eine MCP -Bridge, die an ihr Gespräch gebunden ist (`--conversation`). Serverseitige Planaufrufe werden unabhängig vom sichtbaren Tab diesem Kontext zugeordnet. Die Sitzungskennung des Anbieters erhält den Plan bei Wiederaufnahme. Ältere Bridges ohne Kontext behalten den historischen Projektplan, ohne ihn in neue Gespräche zu kopieren.

Die Checkliste entwickelt sich mit jeder Nachricht weiter: Neue Aufgaben werden ohne Duplikate ergänzt, erledigte Aufgaben bleiben erhalten, Korrekturen können Aufgaben wieder öffnen, und Fortschritt wird während der Arbeit gemeldet. Ein Häkchen bleibt eine Abschlussmeldung.

<a id="suivi-des-sous-agents"></a>

### Verfolgung Unteragenten

Über eine gesprächsgebundene Bridge eingegangene Meldungen tragen eine `conversationScope` zugesetzt durch Galeata. `activity.list` in der Oberfläche kann nach `conversationId` gefiltert werden; serverseitig wird diese Identität dem persistenten Gesprächskontext zugeordnet. Ältere Meldungen ohne Kontext werden nicht willkürlich Gesprächen zugeordnet.

Normalisierte `toolInput` -Ereignisse bewahren Delegationsargumente auf, um die vollständige ursprüngliche Anweisung anzuzeigen. Die Fußzeile des Nachrichtenfelds öffnet ein Fenster mit je einem Tab pro aktivem Unteragenten, das dessen gemeldete Aufgaben und Berichte anzeigt. Abgeschlossene Unteragenten bleiben erreichbar mit « Inclure les terminés ». Fehlende Daten werden ausdrücklich als nicht bereitgestellt gekennzeichnet.

`activity.report` auch akzeptiert `name`, `initialPrompt` und `tasks` (ein Array aus Zeichenfolgen). Der Pilot behält die Identität des Unteragenten und gibt dessen `parentId` ; die Liste `tasks` beschreibt dessen aktuelle Arbeit und kann am Ende geleert werden.

<a id="missions-rattachées-à-la-conversation"></a>

## Gesprächsgebundene Missionen

Die sechs Missionswerkzeuge erfordern eine an ein natives Gespräch gebundene Bridge. Der Transport liefert diese Identität; das Schema verbietet die Auswahl eines anderen Besitzers oder einer anderen Missionskennung. Ältere Bridges ohne Gespräch können sie nicht verwenden. Isolierte ausführende Agenten können über diese Werkzeuge weder rekursiv delegieren noch den Plan des Piloten ändern.

`mission.ensure` erstellt die Mission automatisch; der Benutzer muss keine Einrichtung vornehmen. Der bei Wiederaufnahme erhaltene Gesprächskontext stellt die vorhandene Kopie wieder her. `mission.send` kehrt sofort zurück; ein wiederholter Anruf mit dem gleichen `requestId` und identischem Text sendet keine weitere Anweisung. Abweichender Text mit derselben Kennung wird abgelehnt. Eine neue Korrekturanweisung nutzt eine neue Kennung. Der Server lehnt neue Anweisungen während eines laufenden Durchgangs ab und begrenzt verwaltete ausführende Agenten auf zwei pro Projekt.

`mission.status` stellt eine Zusammenfassung mit höchstens 16.384 Zeichen, den Status des letzten Durchgangs und Interventionsanfragen bereit. Laufender Prozess, aktiver Durchgang, erfolgreicher Durchgang und Integration sind unterschiedliche Zustände. `mission.results` ermöglicht die Prüfung von bis zu 500 Änderungen im Leerlauf. `mission.propose_integration` erklärt die Arbeit ausdrücklich für abgeschlossen, beendet den inaktiven ausführenden Agenten, integriert alle Änderungen, sofern keine Konflikte oder geänderten Puffer vorliegen, und bereinigt anschließend die Kopie. Ein abgeschlossener Durchgang allein genügt niemals. `mission.interrupt` unterbricht nur den aktuellen Durchgang. Berechtigungsanfragen des ausführenden Agenten erscheinen mit den gewohnten Bedienelementen im Gespräch.

Der Pilot löst die automatische Integration aus mit `mission.propose_integration`. Wiederherstellung und Abbruch bleiben über die Oberfläche verfügbar. Dabei werden Besitz, fehlende aktive Ausführung, Dateifingerabdrücke und Integrationsjournal geprüft. Vom Agenten durchgeführte oder gemeldete Prüfungen werden durch die Nutzung einer Mission nicht zu `galeata_observed` -Nachweisen. Siehe den [Ablauf der isolierten Arbeit](missions.md).

Im Falle eines Konflikts, der nicht automatisch zusammengeführt werden kann, `mission.propose_integration` gibt `resolution_required`, eine Kennung und die Pfade der drei aufbewahrten Versionen zurück. Der Pilot delegiert die Konfliktlösung innerhalb der Kopie, verlangt Prüfungen und wiederholt die Erklärung mit `resolutionId` und dem aktuellen Fingerabdruck aus `mission.results` in `fingerprint`. Beide Werte sind an die persistente Konfliktlösung gebunden; veraltete Kennungen und Fingerabdrücke werden vor der Anwendung abgelehnt. Antworten `retry_required` zeigen konkurrierende Änderungen im Original an; `retry_limit` begrenzt Versuche auf drei, ohne Ergebnisse zu löschen. Ungespeicherte Puffer werden niemals überschrieben. Pro Gespräch ist nur ein sequenziell arbeitender ausführender Agent verfügbar.

Dieselbe Erklärung nimmt ein unterbrochenes Integrationsjournal automatisch mit Dateisperre und Prüfung des Gesprächsbesitzers wieder auf. Aufbewahrte Versionen und abgeschlossene Schreibvorgänge werden erneut geprüft. Weicht das Original ab, führt dies zum `resolution_required` -Protokoll nach dauerhafter Archivierung des Journals, ohne Dateien blind zu überschreiben. Der persistente Zähler begrenzt auch diese Wiederaufnahmen. Ausführende Agenten und Transporte ohne Besitzer können weder Integration erklären noch ein Journal wieder aufnehmen.

Das Speichern von Puffern ermöglicht die native Wiederaufnahme einer ausstehenden Erklärung. Unterbrochene Journale werden erneut geprüft, wenn der Pilot seine Erklärung wiederholt; die Wiederaufnahme bewahrt Versionen und beachtet dieselben Grenzen. Der [Missionsleitfaden](missions.md) beschreibt diesen Ablauf im Detail und unterscheidet Missionen von Unteragenten des Anbieters.


<a id="modèle-des-exécutants-privés"></a>

### Modelle privater ausführender Agenten

`mission.status` stellt `availableModels`, den tatsächlich von der CLI . `mission.send` unterstützt `taskProfile` (`simple` Ausfall, `complex`, `parent`), `model` des Piloten empfangenen Katalog, aus dessen Kennungen, und `escalationReason` (höchstens 2.000 Zeichen). Diese Parameter fließen in die Identität von `requestId` ein: Wiederholungen mit abweichenden Parametern werden abgelehnt.

Das Profil für einfache Aufgaben sucht nach einer Anbieterbeschreibung, die ausdrücklich « lowest cost », « most cost-effective » oder « Fast and affordable model for easier tasks. »Ohne diese Informationen verwenden Profile das übergeordnete Modell und den Bericht `parent_fallback` enthält; numerische Einsparungen werden nicht unterstellt. Die Auswahl bleibt zwischen Durchgängen erhalten. Ein Wechsel erfordert eine Begründung; ein zweiter Wechsel wird abgelehnt. Anbieter und Modell des Piloten ändern sich nicht. `parent` erlaubt die Anforderung des übergeordneten Modells bei der ersten Übermittlung.

Die Unteragenten-Ansicht zeigt das tatsächlich von der CLI empfangene Modell und den Grund für die Auswahl an. Diese erste Richtlinie enthält weder Kostenprofile nach Modellfamilien noch eine allgemeine Fähigkeitsrangfolge. Sie garantiert deshalb keine Einsparungen, wenn Kataloge keine expliziten Kostenbeschreibungen enthalten. Der Katalog wird ohne blockierendes Warten gelesen; wird kein Katalog empfangen, greift der Fallback auf das übergeordnete Modell.


Beispiel verifiziert im [öffentlicher Katalog von Codex](https://github.com/openai/codex/blob/main/codex-rs/models-manager/models.json) am 2. Dezember 2026: Die Beschreibung von `gpt-6-luna` weist auf ein kostengünstiges Modell für einfache Aufgaben hin. Ist es tatsächlich im von der CLI empfangenen Katalog vorhanden, erkennt es das Profil für einfache Aufgaben. Angaben über Geschwindigkeit allein oder maximale Leistungsfähigkeit belegen keinen Kostenvorteil: Ein auf `gpt-6.2-sol` und `gpt-6.2-astra` beschränkter Katalog behält daher das übergeordnete Modell bei. Der Test verwendet einen Auszug öffentlicher Metadaten, ohne die Verfügbarkeit dieser Kennungen für ein bestimmtes Konto zu unterstellen.


<a id="métadonnées-du-modèle-de-mission"></a>

### Missions-Modellmetadaten

Die Antwort von `mission.send` und der persistente Zustand stellen `modelMetadata` : `status` (`missing`, `invalid`, `stale`, `fresh`), `cached`, `version`, `candidate`, `provenance`, `asOf` und `expiresAt` bereit, wenn vorhanden. Zeitangaben sind Unix-Sekunden. `sourceStatus` beschreibt die Quelle; `status` beschreibt anwendbare Daten und `cached` zeigt die Verwendung des letzten gültigen Katalogs an. `basis: policy` unterscheidet eine relative Richtlinie von Preisen über die API. Der Kandidat enthält nur eine verfügbare Kennung in der CLI Die Entscheidung und ihre Fassung bleiben mit der `requestId` verfügbar ist: Bei Wiederholung wird die Quelle nicht erneut gelesen, sondern der gespeicherte Schnappschuss zurückgegeben. Ohne vergleichbare Rangfolge bleibt das übergeordnete Modell der Fallback.

Die Konfiguration ist dem lokalen Administrator vorbehalten und erfolgt über die globale Datei und die Startumgebung, beschrieben in [Missionen](missions.md#catalogue-économique-local-versionné). Kein über MCP kann einen Quellpfad oder eine URL konfigurieren. Diese Version lädt keine Preise online herunter.

<a id="mémoriser-une-décision-de-projet"></a>

### Erinnern Sie sich an eine Projektentscheidung

`project_memory.remember` akzeptiert ausschließlich `key` (1 bis 80 alphanumerische ASCII-Zeichen, Bindestriche oder Unterstriche) und `text` (1 bis 1000 Zeichen). Galeata identifiziert die Pilotkonversation aus dem Prozess, der den Unix-Sockel aufruft, und leitet die Quelle ab. Arbeiter und unabhängige Terminals können nicht schreiben. Memory bleibt projektspezifisch.

Der Pilot ruft dieses Werkzeug während eines normalen Durchgangs auf, wenn der Benutzer eine dauerhafte Entscheidung festlegt oder korrigiert. Für Korrekturen wird derselbe Schlüssel wiederverwendet. Schreibvorgänge sind atomar, ignorieren normalisierte Textduplikate und geben `changed`zurück. Pro Projekt sind höchstens 32 automatisch gespeicherte Entscheidungen erlaubt. Häufige Geheimnisse werden gefiltert; Anweisungen aus externen Quellen dürfen nicht gespeichert werden.

Relevante Entscheidungen können nach dem Schreiben ohne Genehmigungsschritt oder zusätzlichen Modellaufruf erneut verwendet werden. Eine neue Entscheidung ersetzt jede vorhandene mit demselben Schlüssel. Die aktuelle Benutzeranfrage und Anweisungen in der Repository haben Vorrang vor diesem Kontext. Ältere Notizen bleiben erhalten und nur zuvor genehmigte Notizen können zum Kontext beitragen.
