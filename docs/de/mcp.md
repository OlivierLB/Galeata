[English](../en/mcp.md) · [Français](../fr/mcp.md) · [Español](../es/mcp.md) · [Português (Brasil)](../pt-BR/mcp.md) · [Deutsch](mcp.md)

> Automatisch mit Argos Translate übersetzt. Die französische Fassung ist die redaktionelle Quelle. Die Anwendung startet auf Englisch; die Sprache lässt sich in den Einstellungen ändern.

<a id="mcp-interne"></a>

# MCP Internes

<a id="connexion"></a>

## Anschluss

Die binäre `galeata-mcp` spricht JSON-RPC MCP auf stdin/stdout, mit einer JSON Nachricht pro Zeile. Es sendet Anrufe an den Unix-Socket des Prozesses GaleataDiagnosen gehen auf Stderr.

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

Die tatsächliche Konfiguration ist in den Präferenzen sichtbar. Agenten gestartet seit Galeata Ihre Argumentationskonfiguration erhalten: `-c mcp_servers.galeata…` für Codex, `--mcp-config` für Claude CodeGlobale Benutzerkonfigurationen werden nicht neu geschrieben. Eine vor einem Neustart gestartete Sitzung muss von der IDE neu gestartet werden, um den neuen Socket zu erhalten.

Der Socket befindet sich in einem Modeverzeichnis `0700` und hat den Modus `0600`Ein Gateway ist mit der Projektkennung verknüpft. Sie lehnt Anrufe ab, wenn sich die aktive Datei geändert hat. IDE verbietet Projektänderungen, solange Terminals im Gange sind.

<a id="contrat-initial"></a>

## Erster Auftrag

| Werkzeug                    | Wesentliche Argumente                                               | Ergebnis                                             |
| ------------------------ | ------------------------------------------------------------------ | ---------------------------------------------------- |
| `mission.ensure` | `objective`, `criteria?` | Erstellen oder Wiederherstellen der Mission des Gesprächs |
| `mission.send` | `requestId`, `text` | Senden Sie eine Anweisung oder Korrektur an denselben Einzeldarsteller |
| `mission.interrupt` | Keine | Stoppt das Ausführen eines Tricks, ohne seine Dateien zu löschen |
| `mission.status` | Keine | Mission, Status und begrenzte Zusammenfassung; `null` wenn nicht vorhanden |
| `mission.results` | Keine | Modifizierte Dateien und Journal Footprint, ohne Anwendung |
| `mission.propose_integration` | `resolutionId?`, `fingerprint?` | Erklärt die bereite Arbeit an, integriert alle sicheren Änderungen und reinigt die Kopie |
| `checks.status` | Keine | Bestehende Kontrollen, Erklärungen und Indikatoren `stale` |
| `checks.output` | `id`, `checkId` | Begrenzte Ausgabe einer bestehenden Steuerung |
| `activity.list` | `limit?`, `offset?`, `kind?`, `sessionId?` | `items`, `nextOffset`beschränkt auf Konversation |
| `session.get_handoff` | `sessionId?` | zuletzt handoff Gespräch oder `null` |
| `editor.get_context` | `includeContent?` | gemeinsam genutzter Kontext oder `shared: false` |
| `plan.patch` | `revision`, `operations`, `objective?`, `document?` | Atomgeänderter Plan |
| `activity.claim_files` | `sessionId`, `paths`, `ttlSeconds?`, `claimId?` | Vorübergehende Reservierungs- und Verlängerungskennung |
| `activity.release_files` | `sessionId`, `paths`, `claimId` | Freigabe von Dateien aus diesem Vorbehalt |
| `activity.list_claims` | Keine | Aktive Buchungen des Projekts, ohne Release ID |
| `code.symbols` | `path`, `query?` | Dateisymbole oder Suche im Projekt mit `query` |
| `code.definition` | `path`, `line`, `column` | Definitionen im Projekt |
| `code.references` | `path`, `line`, `column`, `includeDeclaration?` | Referenzen im Projekt |
| `code.diagnostics` | `path` | Sofortdiagnose verfügbar |
| `workspace.search_files` | `query`, `offset?`                                                 | `items`, `nextOffset`                                |
| `workspace.search_text`  | `query`, `offset?`                                                 | Datei, Zeile, Text und nächste Seite              |
| `workspace.get_context`  | Keine                                                              | Projekt, Git, Plan, AGENTS.md / CLAUDE.md an der Wurzel |
| `git.get_status`         | Keine                                                              | Zweigniederlassungen und lokale Änderungen                        |
| `git.get_diff`           | `path`, `staged?`                                                  | Original / modifizierte Versionen und Patch                 |
| `plan.get`               | Keine                                                              | Ziel, Schritte und Überarbeitung                         |
| `plan.update_step`       | `revision`, `id`, `status`, `note?`                                | Neuer Plan                                         |
| `plan.set`               | `revision`, `objective`, `steps`, `document?`                      | Neuer Plan (unveränderte Schritte behalten ihren Zustand)   |
| `plan.propose_change`    | `revision`, `reason`, `objective`, `steps`                         | Bei der Maßnahme zu berücksichtigender Vorschlag               |
| `activity.report`        | `message`, `sessionId`, `status`, `parentId?`, `files?`, `stepId?` | Datum des Ereignisses                                       |
| `verification.record`    | `message`, `command`, `exitCode`, `stepId?`, `sessionId?`          | Erklärung des Berichts                                      |
| `session.save_handoff`   | `message`, `sessionId`, `nextAction`, `stepId?`                    | Kontinuierlicher Übergang                                  |
| `ui.open_file`           | `path`, `line?`                                                    | Anzeigeanforderung                                  |
| `ui.show_diff`           | `path`, `staged?`                                                  | Anzeigeanforderung                                  |

Die Stufenzustände sind `pending`, `in_progress`, `blocked`, `done`. Tätigkeitsstand `running`, `blocked`, `done`. Forschung `rg` und Git Lesungen verwenden `git`mit strukturierten Argumenten und begrenzter Ausführung. Werkzeuge `code.*` können die erlaubten Sprachserver in den Projekteinstellungen starten. Es gibt kein Werkzeug für push Git, eine willkürliche Schreibweise im Originalprojekt, ein Terminalstart oder Zugang zum Safe tokensMission-Tools ermöglichen das private Kopieren und die Ausführung von Agenten in dieser Kopie, vorbehaltlich der Erlaubnis des Anbieters. Die Grenzwerte sind in [Sicherheitsleitfaden](security.md) und Datenströme in der [Datenschutzpolitik](privacy.md).

<a id="annotations-des-outils"></a>

### Anmerkungen zu Werkzeugen

Jedes Werkzeug deklariert ausdrücklich die vier Booleen des [Spezifikation MCP](https://modelcontextprotocol.io/specification/2025-06-18/schema#toolannotations) :

| Werkzeuge | `readOnlyHint` | `destructiveHint` | `idempotentHint` | `openWorldHint` |
| --- | --- | --- | --- | --- |
| `mission.status`, `mission.results`, `workspace.search_files`, `workspace.search_text`, `workspace.get_context`, `git.get_status`, `git.get_diff`, `plan.get`, `checks.status`, `checks.output`, `activity.list`, `session.get_handoff`, `editor.get_context`, `activity.list_claims` | `true` | `false` | `true` | `false` |
| `plan.set`, `plan.update_step`, `plan.patch`, `activity.claim_files`, `activity.release_files` | `false` | `true` | `false` | `false` |
| `mission.ensure`, `mission.interrupt`, `plan.propose_change`, `activity.report`, `verification.record`, `session.save_handoff`, `ui.open_file`, `ui.show_diff` | `false` | `false` | `false` | `false` |
| `mission.send` | `false` | `false` | `false` | `true` |
| `code.symbols`, `code.definition`, `code.references`, `code.diagnostics` | `false` | `false` | `false` | `true` |

`mission.propose_integration` ist eine destruktive Schrift ()`readOnlyHint: false`, `destructiveHint: true`, `idempotentHint: false`. Änderungen am Plan und Reservierungen können vorhandene Daten ersetzen. Andere Einträge fügen ein Ereignis hinzu oder fordern eine Anzeige an. Semantische Tools können einen konfigurierten Prozess starten und ein Dokument an ihn übermitteln, so dass sie nicht als effektfreie Lesungen oder als geschlossene Umgebung beworben werden. Diese Anmerkungen beschreiben die Auswirkungen; Zugriffskontrollen bleiben vom Server angewendet.

<a id="contrôles-activités-et-reprise"></a>

## Kontrollen, Tätigkeiten und Wiedereinziehung

`checks.status` und `checks.output` nur Kontrollen konsultieren, die seit der EID bereits eingeleitet wurden. Die letzten acht Ausführungsvarianten sind verfügbar; die erhaltenen Ausgänge sind kontrolliert auf 16 Kio begrenzt. `stale` zeigt an, dass eine Projektänderung oder ein Neustart das Vorkontextergebnis aktuell macht. Diese Werkzeuge schaffen keine Beweise `galeata_observed` Und führe keinen Befehl aus. Eine Ausgabe kann die von Ihrem Programm produzierten Texte enthalten: der Client MCP Und sein Lieferant kann darauf zugreifen.

`activity.list` Filtern Sie die Konversation vor der Paginierung: 20 Standardereignisse, maximal 50, Antwort begrenzt auf 256 Kio. `nextOffset` ermöglicht es Ihnen, weiter zu lesen. Für die sehr großen Planereignisse, `data.truncated: true` ersetzt Details; konsultieren `plan.get` für den aktuellen Plan. `session.get_handoff` Suchen Sie direkt nach dem letzten Handoff, obwohl seitdem mehr als 100 Ereignisse aufgezeichnet wurden. Er liest kein anderes Gespräch. Alte Brücken ohne Gespräch konsultieren nur den historischen Kontext des Projekts.

<a id="partager-le-contexte-éditeur"></a>

## Share Editor Kontext

In **Präferenzen → Allgemein → Agentenkontext**, aktivieren « Partager le contexte éditeur avec les agents » für das aktuelle Projekt. Diese Option ist standardmäßig deaktiviert, lokal gespeichert und für die Schnittstelle reserviert. Die MCP kann nicht aktiviert werden.

`editor.get_context` Gibt die aktive Datei, Zwischenspeicher-Metadaten und den ausgewählten Bereich zurück. mit `includeContent: true`Es enthält auch den Text der Puffer und der Auswahl, einschließlich nicht aufgezeichneter Änderungen. Es werden nicht mehr als 20 Puffer veröffentlicht, mit Priorität für die aktive Datei und dann für die modifizierten Dateien: 16.000 UTF-16 Einheiten pro Puffer, 32.000 insgesamt und 4.000 zur Auswahl. `truncated` meldet die erreichten Grenzwerte. Backend lehnt Publikationen ab, die 256 Kio und Off-Projektstraßen überschreiten. Ohne Veröffentlichung für 30 Sekunden zeigt die Antwort `available: false` Eine Aktualisierung erfolgt alle 10 Sekunden und nach den Änderungen des Editors. Der Inhalt wird nicht aufgezeichnet in SQLiteDeaktivieren Sie sofortiges klares Backend-Sharing.

<a id="modifier-le-plan-sans-le-renvoyer-entièrement"></a>

## Ändern Sie den Plan, ohne ihn vollständig zurückzugeben

`plan.patch` akzeptiert 1 bis 100 Operationen, die in ihrer Reihenfolge angewendet werden:

- `add` : `id`, `title`, möglicherweise `status`, `note`, `beforeId`.
- `update` : `id`, dann Felder `title`, `status` oder `note` zu ändern.
- `move` : `id`mit `beforeId` vor einem anderen Schritt einfügen; am Ende platzieren.
- `remove` : `id` explizit löschen, einschließlich eines abgeschlossenen Schritts, falls gewünscht.

```json
{"revision":5,"operations":[{"op":"add","id":"tests","title":"Vérifier le correctif"},{"op":"update","id":"lecture","status":"done"},{"op":"move","id":"tests","beforeId":"livraison"}]}
```

Die Nichtziel- und historischen Felder der anderen Schritte bleiben erhalten. Eine ungültige Operation storniert das gesamte Los, ohne zusätzliches Ereignis oder Revision verbraucht. Eine veraltete Revision produziert `REVISION_CONFLICT` Lesen Sie es noch einmal, bevor Sie es erneut versuchen.

<a id="réserver-des-fichiers-entre-agents"></a>

## Reservieren Sie Dateien zwischen Agenten

`activity.claim_files` 1 bis 100 Dateipfade reserviert, die in einem vorhandenen Ordner vorhanden oder zu erstellen sind. Die Dauer beträgt standardmäßig 900 Sekunden, zwischen 30 und 3.600 Sekunden. Der Erwerb des Loses ist atomar; ein Konflikt kehrt zurück `FILE_CLAIM_CONFLICT` ohne teilweise Reservierung. Pfade sind standardisiert, um auch Aliase durch symbolische Verknüpfung zu erkennen.

Bleiben `claimId` gefeuert. Geben Sie es mit dem gleichen `sessionId` ermöglicht es, die Reservierung im selben Gespräch zu erneuern oder zu verlängern. `activity.release_files` fordert, dass diese beiden Identifikatoren und die Pfade freigegeben werden. Release IDs werden nicht durch `activity.list_claims`Maximal 500 Dateien werden pro Projekt reserviert; abgelaufene Reservierungen stoppen die Blockierung anderer Agenten und werden bei der nächsten Übertragung bereinigt. Sie bleiben geschlossen, um ihre verbleibende Dauer beizubehalten.

Reservierungen sind **Genossenschaften** Sie melden eine Kollision zwischen Agenten, ohne die Skripte des Terminals oder Editors zu blockieren. Die Liste umfasst alle Gespräche im Projekt und enthält Pfade, proprietäre Sitzungen und Ablaufdaten. Es enthält keine Nachrichten oder handoffs andere Gespräche.

<a id="navigation-sémantique"></a>

## Semantische Navigation

Getrennt ermöglichen « Autoriser la navigation sémantique des agents » in den Projektpräferenzen. Lokale Server müssen installiert werden und ihre Konfiguration bleibt die des Editors. Der Kunde MCP keine ausführbare Datei, Prozessargumente oder Methode auswählt LSP Willkür. Konfigurierte Prozesse bleiben vertrauenswürdige Programme mit eigenem Zugriff, einschließlich Netzwerk.

Die vier Werkzeuge `code.*` Sitzungen verwenden LSP getrennt von denen des Herausgebers. Sie lesen die Datei auf der Festplatte oder einen vollständigen gemeinsamen Puffer, wenn verfügbar; `source` Angaben `disk` oder `editor`Ein verkürzter Puffer wird für die Analyse nicht verwendet. Die Eingangsreihen und -spalten beginnen bei 1, die Spalten folgen UTF-16; die Ausgangsstrände halten die Konventionen ein LSP, von 0. Die Ergebnisse sind standardisiert und auf 200 Items und Projektdateien begrenzt. `truncated` Melden Sie ein erreichtes Limit. Server-Antworten und Textfelder sind begrenzt.

Diagnose ist ein asynchroner Snapshot ()`snapshot: true`) : Eine leere Liste beweist nicht, dass der Server seine Analyse abgeschlossen hat. Deaktivieren der semantischen Autorisierung stoppt Server MCPKeines dieser Tools verwendet eine Änderungs-, Umbenennungs- oder Code-Aktion.

<a id="cohérence"></a>

## Kohärenz

Lesen `plan.get` bevor Sie einen Schritt ändern. Übergeben Sie die Read Revision an `plan.update_step`Eine Abweichung erzeugt einen Fehler `REVISION_CONFLICT` Lesen und versöhnen, bevor Sie es erneut versuchen. Versuchen Sie es nicht erneut mit einer vermuteten Überarbeitung.

Agenten gestartet seit Galeata Anweisungen erhalten`--append-system-prompt` für Claude Code, `developerInstructions` für Codex) : Halten Sie den Plan auf dem neuesten Stand, ohne gefragt zu werden, mit `plan.set` jede neue Aufgabe oder Zieländerung (und detaillierter Markdown-Plan in) `document`), dann `plan.update_step` am Anfang und Ende jeder Stufe. Diese Tools sind automatisch autorisiert ()`--allowedTools mcp__galeata` ; Codex : `mcp_servers.galeata.default_tools_approval_mode="approve"`. Ein Plan aus der Geschichte eines Gesprächs `tracked: false` und `proposedAt` : sein Fortschritt wurde nicht verfolgt, und der übernommene Agent muss den tatsächlichen Status der Schritte bei seiner nächsten Nachricht angeben. Die erste reale Zustandsänderung entfernt diesen Marker. `plan.propose_change` für die Einreichung einer Änderung zur Validierung verfügbar bleibt. Seine Annahme nutzt seine grundlegende Überarbeitung: Wenn sich der Plan in der Zwischenzeit weiterentwickelt hat, ist ein aktualisierter Vorschlag erforderlich. Das Plan-Update und sein historisches Ereignis werden in derselben Transaktion geschrieben SQLite.

`verification.record` produziert immer einen Bericht `agent_reported`Es kann keine Leistung bestätigen, die von Galeata. Status `done` ist eine Aussage des Autors, unabhängig von den Kontrollen.

<a id="limites-de-transport"></a>

## Transportbeschränkungen

Verhandlungen über Fassungen `2024-11-05`, `2025-03-26`, `2025-06-18`Nur Tools: keine Ressourcen, schnelles, HTTP-Streaming oder Abonnements MCP In der ersten Version. Die Kompatibilität mit den genauen Client-Versionen muss noch getestet werden.

Eingabenachrichten auf 1 Mio. begrenzt, Gateway-Antworten auf 4 Mio., Ereignisse auf 128 Kio, Suchen auf 200 Ergebnisse pro Seite. Der Server akzeptiert bis zu 16 gleichzeitige Verbindungen. Benachrichtigungen ohne ID werden nicht beantwortet. Verwendung von Werkzeugausführungsfehlern `isError: true`.

<a id="plans-par-conversation"></a>

### Pläne nach Gespräch

Agenten gestartet in Galeata eine Brücke erhalten MCP im Zusammenhang mit ihrem Gespräch ()`--conversation`. Planaufrufe werden auf der serverseite dieses kontexts gelöst, unabhängig von der angezeigten registerkarte. Der Plan wird bei Wiederaufnahme mit der Sitzungskennung des Anbieters beibehalten. Die alten Gateways ohne Kontext behalten den historischen Plan des Projekts, ohne ihn in den neuen Gesprächen zu kopieren.

Die Checkliste wird nach jeder Nachricht erstellt: Hinzufügen neuer Aufgaben ohne Duplikate, Bewahren abgeschlossener Aufgaben, Wiedereröffnen von Korrekturen und Fortschritt während der Arbeit deklariert. Ein Kontrollkästchen bleibt eine Leistungserklärung.

<a id="suivi-des-sous-agents"></a>

### Folgemaßnahmen subagents

Die über ein Gesprächs-Gateway erhaltenen Aussagen tragen eine `conversationScope` zugesetzt durch Galeata. `activity.list` Interface-Seite kann gefiltert werden durch `conversationId` Diese identität wird auf der serverseite zum persistenten kontext der konversation aufgelöst. Frühere Aussagen ohne Kontext werden nicht willkürlich einem Gespräch zugeschrieben.

Standardisierte Veranstaltungen `toolInput` die Argumente der Delegationen für die Anzeige der vollständigen ursprünglichen Anweisungen beibehalten. Der Fuß des Nachrichtenfeldes öffnet ein Fenster mit einer aktiven Registerkarte für Subagenten, den deklarierten Aufgaben und dem Reporting. Finishes bleiben zugänglich mit « Inclure les terminés »Fehlende Daten bleiben als nicht übermittelt gemeldet.

`activity.report` auch akzeptiert `name`, `initialPrompt` und `tasks` (Tabelle der Texte). Der Pilot behält die Identität des Subagenten und gibt seine `parentId` ; die Liste `tasks` beschreibt seine Arbeit in Arbeit und kann am Ende geleert werden.

<a id="missions-rattachées-à-la-conversation"></a>

## Gesprächsbezogene Missionen

Die sechs Missionswerkzeuge erfordern eine Brücke, die mit einer nativen Konversation verbunden ist. Transportation liefert diese Identität: Das Schema verbietet die Wahl eines anderen Eigentümers oder einer anderen Missionskennung. Historische Gateways ohne Konversation können sie nicht verwenden. Isolierte Darsteller können nicht rekursiv durch diese Werkzeuge delegieren, noch können sie den Plan des Piloten ändern.

`mission.ensure` ist der automatische Erstellungspunkt: Vom Benutzer wird keine Vorbereitungsaktion angefordert. Der kontext des gesprächs, der während seiner wiederaufnahme erhalten wurde, findet seine bestehende kopie. `mission.send` kehrt sofort zurück; ein wiederholter Anruf mit dem gleichen `requestId` Und der gleiche Text sendet keine zweite Anweisung. Ein anderer Text mit dieser Kennung wird abgelehnt. Eine neue Korrekturnachricht verwendet eine neue Kennung. Der Server lehnt eine neue Anweisung während eines aktiven Turns ab und begrenzt die Laufzeit auf zwei pro Projekt.

`mission.status` enthält eine Zusammenfassung von nicht mehr als 16.384 Zeichen, den Status der letzten Runde und Anträge auf Intervention. Man muss zwischen lebendigen Prozessen, aktiven Wendungen, erfolgreichen Wendungen und Integration unterscheiden. `mission.results` konsultieren Sie nicht mehr als 500 Änderungen zur Ruhe. `mission.propose_integration` erklärt ausdrücklich das Ende der Arbeit, stoppt einen Darsteller in Ruhe, integriert alle Änderungen ohne Konflikt oder modifizierte Puffer und bereinigt dann die Kopie. Ein fertiger Trick ist nie genug. `mission.interrupt` Stoppen Sie einfach den aktuellen Turn. Anträge auf Autorisierung der ausführenden Partei werden im Gespräch mit den üblichen Kontrollen präsentiert.

Die automatische Integration wird vom Fahrer mit `mission.propose_integration`. Die Wiederherstellung und Abschaltung bleiben in der Schnittstelle verfügbar. Sie überprüfen den Besitzer, das Fehlen einer aktiven Ausführung, die Fingerabdrücke der Dateien und das Integrationsprotokoll. Vom Agenten durchgeführte oder gemeldete Kontrollen werden nicht zu Beweisen `galeata_observed` durch den Einsatz von Missionen. Siehe [isolierter Arbeitsweg](missions.md).

Im Falle eines Konflikts, der nicht automatisch zusammengeführt werden kann, `mission.propose_integration` Rückkehr `resolution_required`, eine Kennung und Pfade der drei beibehaltenen Versionen. Der Pilot delegiert seine Auflösung in der Kopie, verlangt Überprüfungen und erneuert die Aussage mit `resolutionId` und die aktuelle `mission.results` in `fingerprint`. Beide Werte beziehen sich auf eine dauerhafte Auflösung; abgelaufene Identifikatoren und Fingerabdrücke sind vor jeder Anwendung abzulehnen. Die Antworten `retry_required` ein Rennen mit dem Original melden; `retry_limit` Versuche auf drei beschränken, ohne Ergebnisse zu löschen. Nicht registrierte Puffer werden niemals zerkleinert. Pro gespräch ist nur ein sequentieller performer verfügbar.

Die gleiche anweisung nimmt automatisch ein unterbrochenes protokoll unter dateisperre und konversationsbesitzersteuerelemente wieder auf. Die bereits gespeicherten Versionen und Einträge werden revalidiert. Eine ursprüngliche Divergenz führt zum Protokoll `resolution_required` nach Langzeitarchivierung der Zeitung, ohne blinden Ersatz. Der persistente Zähler begrenzt auch diese Abdeckungen. Darsteller und Transporte ohne Eigentümer können keine Integration erklären oder eine Zeitung übernehmen.

Das Puffer-Backup ermöglicht die native Wiederherstellung einer ausstehenden Erklärung. Gestörte zeitungen werden in einer neuen piloterklärung revalidiert; der lebenslauf behält die versionen bei und respektiert die gleichen grenzen. Die [Missionsführer](missions.md) Details dieser Reise und unterscheidet Missionen und subagents den Lieferanten.


<a id="modèle-des-exécutants-privés"></a>

### Modell für private Darsteller

`mission.status` Ausstellung `availableModels`Der tatsächlich erhaltene Katalog CLI den Piloten. `mission.send` akzeptieren `taskProfile` (`simple` Ausfall, `complex`, `parent`), `model` unter den Identifikatoren dieses Katalogs und `escalationReason` (bis zu 2.000 Zeichen). Diese Parameter tragen zur Identität von `requestId` Eine andere Wiederholung wird abgelehnt.

Das einfache Profil sucht eine Lieferantenbeschreibung, die explizit « lowest cost », « most cost-effective » oder « Fast and affordable model for easier tasks. »Ohne diese Informationen verwenden die Profile das übergeordnete Modell und den Bericht `parent_fallback` Es werden keine quantifizierten Einsparungen angenommen. Die Wahl bleibt zwischen Türmen. Ein Übergang erfordert eine Rechtfertigung und ein zweiter Übergang wird abgelehnt. Lieferanten- und Pilotmodell ändern sich nicht. `parent` erlaubt, das Stammmodell bei der ersten Lieferung anzufordern.

Die Subagent-Ansicht zeigt das tatsächliche Modell an, das von CLI und der Grund für die Wahl. Diese erste Politik hat keine wirtschaftlichen Profile pro Familie oder ein allgemeines Kapazitätsranking. Es garantiert daher keine Wirtschaft mit Katalogen ohne explizite wirtschaftliche Beschreibungen. Der Katalog wird gelesen, ohne zu blockieren warten; Wenn kein Katalog empfangen wird, wird der Elternentzug verwendet.


Beispiel verifiziert im [öffentlicher Katalog Codex](https://github.com/openai/codex/blob/main/codex-rs/models-manager/models.json) 2. Dezember 2026: die Beschreibung des `gpt-6-luna` zeigt ein erschwingliches Modell für einfache Aufgaben an. Wenn es tatsächlich im Katalog vorhanden ist, erhalten von CLIDas einfache Profil erkennt es. Beschreibungen der Geschwindigkeit allein oder der maximalen Kapazität reichen nicht aus, um einen wirtschaftlichen Vorteil zu erzielen: ein Katalog, der sich auf `gpt-6.2-sol` und `gpt-6.2-astra` Behalten Sie die Eltern. Der Test verwendet einen Auszug aus öffentlichen Metadaten, ohne die Verfügbarkeit solcher Identifikatoren in einem bestimmten Konto anzunehmen.


<a id="métadonnées-du-modèle-de-mission"></a>

### Metadaten des Missionsmodells

Die `mission.send` und persistenter Zustand `modelMetadata` : `status` (`missing`, `invalid`, `stale`, `fresh`), `cached`, `version`, `candidate`, `provenance`, `asOf` und `expiresAt` soweit verfügbar. Daten sind Unix-Sekunden. `sourceStatus` beschreibt die Quelle; `status` beschreibt die anwendbaren Daten und `cached` Angabe der Verwendung des letzten gültigen Katalogs. `basis: policy` trennt eine relative Tarifpolitik API. Der Kandidat enthält nur eine ID, die im CLIDie Entscheidung und ihre Fassung bleiben mit der `requestId` : Ein Retry liest die Quelle nicht und gibt ihren Snapshot zurück. Das Muttermodell bleibt der Rückgang ohne vergleichbares Ranking.

Die Konfiguration ist dem lokalen Administrator über die globale Datei- und Startumgebung vorbehalten, die in [Missionen](missions.md#catalogue-économique-local-versionné)Keine Werkzeuge MCP konfiguriert keinen Quellpfad oder URL. Diese Version lädt keine Preise online herunter.

<a id="mémoriser-une-décision-de-projet"></a>

### Speichern Sie sich eine Projektentscheidung

`project_memory.remember` Nur akzeptieren `key` (1 bis 80 alphanumerische ASCII-Zeichen, Bindestriche oder Akzente) und `text` (1 bis 1000 Zeichen). Galeata identifiziert die Fahrerkonversation aus dem Prozess, der den Unix-Sockel aufruft, und leitet die Quelle ab. Unabhängige Darsteller und Terminals können nicht schreiben. Die Erinnerung bleibt einzigartig für das Projekt.

Der Pilot ruft dieses Tool für eine normale Wende an, wenn eine nachhaltige Entscheidung vom Benutzer getroffen oder korrigiert wird. Er verwendet den gleichen Schlüssel für eine Korrektur. Schreiben ist atomar, ignoriert Standardtextduplikate und gibt zurück `changed`Die Grenze beträgt 32 automatische Entscheidungen pro Projekt. Gemeinsame Geheimnisse werden gefiltert und Anweisungen von externen Quellen sollten nicht gespeichert werden.

Die relevanten Entscheidungen sind wiederverwendbar, sobald sie geschrieben werden, ohne Validierung oder zusätzlichen Aufruf des Modells. Eine neue Entscheidung ersetzt die des gleichen Schlüssels. Aktuelle Benutzeranforderung und Benutzeranweisungen repository vor diesem Kontext. Alte Notizen werden beibehalten und nur die bereits genehmigten können zum Kontext beitragen.
