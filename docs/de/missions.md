[English](../en/missions.md) · [Français](../fr/missions.md) · [Español](../es/missions.md) · [Português (Brasil)](../pt-BR/missions.md) · [Deutsch](missions.md)

> Automatisch mit Argos Translate übersetzt. Die französische Fassung ist die redaktionelle Quelle. Die Anwendung startet auf Englisch; die Sprache lässt sich in den Einstellungen ändern.

<a id="travail-isolé-dans-les-conversations"></a>

# Isolierte Arbeit in Gesprächen

Schreiben Sie **Agenten** Wie üblich. Es gibt keine Missionsform, zweites Ziel oder zweiten Agenten zu wählen. Die Anweisungen zur Vorlage fordern ihn auf, die Änderungen mit den Tools zu delegieren MCP Mission. Einfache Fragen bereiten keine Kopien vor.

<a id="un-travail-continu"></a>

## Dauerarbeiten

Eine konversation hat derzeit nur einen sequentiellen performer. Der Pilot organisiert die Korrekturen und sammelt die Ergebnisse; Diese Route ist kein Orchestrator von Parallelarbeitern.

Das Gespräch bleibt der Pilot. Wenn der Agent anruft `mission.ensure`, Galeata Bereiten Sie eine private Kopie aus dem Projekt vor und verknüpfen Sie die Mission mit diesem Gespräch. Wiederholte Anrufe verwenden diese Mission wieder. `mission.send` Startet einen darsteller mit dem gleichen anbieter, modell und konversationsberechtigungsmodus und übermittelt ihm dann die anweisung. Die folgenden Korrekturen werden in derselben Kopie und Sitzung fortgesetzt, wenn der Lieferant seine Wiederaufnahme zulässt.

die verfügbaren Nachrichten vom Piloten, subagents und Ausführende direkt im globalen Draht lesen, in einer stabilen chronologischen Reihenfolge, ohne ein dediziertes Fenster zu öffnen. Der Auftraggeber bleibt ungenannter. Die Teilnehmer haben stabile visuelle Namen, `Agent Alpha` bis `Agent Omega`, dann gegebenenfalls ein deterministisches Suffix; ihre Rolle bleibt sichtbar. Diese Namen ändern nicht die Bezeichner oder die Funktionsweise der Agenten. Wiederholte Ergebnisse von Warteanrufen erzeugen keine neuen Blasen. Der direkte Fluss und die verfügbaren historischen Seiten teilen sich diese Präsentation mit einer begrenzten Belastung pro Teilnehmer. Die Zulassungsanträge führen ihre Kontrollen und ihren Empfänger. Technische Details und Missionsaktionen bleiben unter **Einzelarbeit**Es erscheint nicht als zweite Registerkarte zur Verwaltung. Am Ende seines Zuges, Galeata warnt das Gespräch mit dem Piloten, damit sie das Ergebnis untersuchen und präsentieren kann. Eine abgeschlossene Runde integriert oder löscht keine Dateien.

Managed Performer können keine anderen Missionen starten MCP oder den Plan des Pilotengesprächs ändern. Dateiänderungen bleiben in der Kopie durch diesen Pfad; Dies stellt keine vollständige Eindämmung von Befehlen oder Netzwerkzugriff dar. Ein Modell kann seine Anweisungen ignorieren: Die Rechte und Genehmigungsanträge des Lieferanten bleiben wichtig. Gewöhnliche Projektkontrollen beweisen nicht die Gültigkeit der Kopie; die Berichte des Agenten behalten ihre Herkunft deklariert.

Die durchführende Mission erscheint in einem einzigen Eintrag von Sub-Agenten. Aktivitätsankündigungen und das Tracking dieses Darstellers teilen die gleiche Identität und verdoppeln den Meter nicht. Ausstehende Berechtigungen bleiben sichtbar, wenn die Ansicht geschlossen ist. Dieser Eintrag bietet sekundären Zugang zu Aktivität, Unterbrechung, optionalen Änderungen und Reinigungsdetails; Keine autonome Änderungskarte wiederholt diese Arbeit. Die subagents regelmäßige Lieferanten bleiben ohne Mission zugänglich. Aktivität und Sekundäraktien sind faltbar; das Diff bleibt eine optionale Beratung. Eine Mission ist eine private Kopie und ihre Ausführung wird von Galeata. Die subagents Der Anbieter ist eine interne Delegation in seiner Sitzung: Ihre Anzeige zeigt nicht mehrere parallele Missionen oder eine vollständige Aggregation ihrer Ergebnisse. Der Pilot hat eine begrenzte Zusammenfassung und muss die verfügbaren Ergebnisse überprüfen.

<a id="intégration-automatique"></a>

## Automatische Integration

Wenn alle angeforderten Arbeiten abgeschlossen und verifiziert sind, erklärt der Pilot dies ausdrücklich mit `mission.propose_integration`. Galeata Hören Sie auf, in Ruhe zu arbeiten, überprüfen Sie die Drucke der Kopie und des Originals, integrieren Sie alle Änderungen und reinigen Sie dann die Kopie. Es ist keine Dateiauswahl oder Antragsbestätigung erforderlich. Eine einfache abgeschlossene Runde löst diese Operation niemals aus.

Die Konsultation von Differenzen bleibt optional mit **Änderungen überprüfen**Nicht duplizierende Textänderungen werden in drei Versionen zusammengefasst. Für andere Konflikte behält der Server Base, Original und resultieren in `.galeata-resolution` Kopie und Rückgabe `resolution_required` mit einem `resolutionId`Der Fahrer überträgt diese Versionen an den Betrieb mit `mission.send`, fragt ihn eine begründete Auflösung und prüft, dann liest `mission.results` und erklärt erneut die bereite Arbeit mit dieser ID und dem aktuellen Footprint ()`fingerprint`. Eine veraltete Kennung, ein altes Ergebniszeichen oder eine gleichzeitige Änderung des Originals verbietet die Anwendung dieser Entschließung. Dem Benutzer wird keine technische Fusion anvertraut. Das Original wird vor jedem Schreiben überprüft. Versuche sind auf drei Aussagen beschränkt; ein wiederholtes Rennen erlegt eine Untersuchung auf, ohne die Ergebnisse zu löschen. Nicht registrierte Puffer legen eine Erwartung fest; ihr Backup löst einen neuen nativen Versuch der bereits registrierten Deklaration aus. Das langlebige Journal bewahrt die Drucke sowie die Basis- und Ergebnisversionen auf. Eine neue proprietäre Erklärung nimmt die unterbrochene Integration automatisch wieder auf, indem die Originale revalidiert werden, ohne dass eine neue Benutzervalidierung erforderlich ist. Die bereits gemachten Einträge werden erkannt und nicht wiederholt. Wenn sich das Original geändert hat, Galeata Archivieren Sie das Journal, bewahren Sie die Versionen auf und kehren Sie durch Fusion oder Beschluss zurück, der an drei Versionen delegiert wurde. Die Wiederherstellungskonvertierung ist persistent und ändert keine Originaldateien; sie kann nach einer Unterbrechung wiederholt werden. Der persistente Drei-Versuche-Zähler gilt auch für Wiederholungen. Ein Fehler rechtfertigt niemals das Löschen der Ergebnisse.

<a id="nettoyage-et-reprise"></a>

## Reinigung und Verwertung

Nach vollständiger Anwendung werden Privatkopien gereinigt und die Quittung aufbewahrt. Ein Verzicht erfordert eine Bestätigung und zerstört nicht implementierte Änderungen. Das löschen der konversation stoppt ihre darsteller; ihre kopien werden nicht automatisch gelöscht. Durch die Wiederaufnahme der Gesprächssitzung wird die Mission dank ihres anhaltenden Kontexts wiederhergestellt.

Eine unterbrochene Integration bewahrt ihr Protokoll; der Pilot kann die Integrationserklärung wiederholen, um sie wieder aufzunehmen. Eine in der Zwischenzeit geänderte Datei verursacht einen Konflikt; Wiederaufnahme erzwingt niemals ein Überschreiben. Eine unvollständige Integration kann von der Schnittstelle nicht bereinigt werden.

<a id="limites"></a>

## Grenzwerte

- Linux, mit Claude Code oder Codex installiert. Keine repository Git- oder Remote-Account erforderlich; keine branch oder Metadaten Git wird zum Original hinzugefügt.
- Nicht registrierte Puffer blockieren die anfängliche Kopiervorbereitung und schützen die Integration; speichern Sie sie, um die Wiederherstellung zu ermöglichen.
- Nicht mehr als zwei aktiv ausgeführte Performer pro Projekt. Pilotgespräche bleiben unabhängig.
- Kopie beschränkt auf 50.000 Einträge, 256 Mio und 2 Mio pro Datei. Symbolische Links und spezielle Dateien werden abgelehnt. Git-Metadaten, Abhängigkeiten, Caches und Namen von Umgebungsdateien oder bekannte Schlüssel sind ausgeschlossen. Dieser Filter ist keine erschöpfende Erkennung von Geheimnissen.
- Beratung beschränkt auf die ersten 500 Dateien; die automatische Integration umfasst alle Änderungen. Textvorschau begrenzt auf 128 Kio; binär hat keine Textvorschau.
- Eine delegierte Anweisung darf nicht mehr als 32 Kio enthalten; eine Mission akzeptiert nicht mehr als 256 anweisende Identifikatoren. Die Zusammenfassung, die an den Piloten zurückgegeben wird, ist begrenzt. Detaillierte Outputs bleiben in der Performance-Aktivität durchsuchbar, solange ihre Historie verfügbar ist.
- Kopien werden aus dem Thread-Interface vorbereitet, aber ihr detaillierter Fortschritt und ihre Löschung müssen noch hinzugefügt werden. Leere Ordner, Submodule und pfadabhängige Konfigurationen haben keine spezielle Verarbeitung.
- Ein alter von der manuellen experimentellen Schnittstelle erstellter Raum wird nicht willkürlich einer Konversation zugeschrieben und nicht automatisch gelöscht.
- Die Beamten bleiben nach der Schließung des GaleataDer ständige Dienst, wiederkehrende Aufgaben und die Fernausführung bleiben geplante Entwicklungen.


<a id="modèle-des-exécutants"></a>

## Modell der ausübenden Künstler

Der Pilot behält sein Modell. Für eine einfache Aufgabe verwendet der Vollstrecker nur dann ein wirtschaftliches Modell, wenn der Katalog des gleichen Lieferanten eines explizit und eindeutig identifiziert. Ansonsten behält er das Elternmodell, ohne Einsparungen anzukündigen. Der Fahrer kann ein verfügbares Modell oder das Elternprofil aus der ersten Sendung auswählen. Komplexe Aufgaben verwenden das übergeordnete Modell; Nach einer gemeldeten Prüfungsschwierigkeit oder einem Fehler erfordert ein Übergang eine Rechtfertigung. Pro Mission ist nur ein Übergang erlaubt, um Oszillationen zu vermeiden.

Die Änderungen finden zwischen den Runden statt, in derselben privaten Kopie, mit wieder aufgenommener Sitzung, wenn die CLI Erlaubt es. Der Katalog und die Bestätigung der Änderung werden für einen begrenzten Zeitraum erwartet, ohne dass die Agenten gesperrt bleiben. Keine unbestätigte Änderung löst das Senden von Arbeit aus. Das tatsächliche Modell und der Grund erscheinen im vorhandenen Subagent-Eintrag. Permissions und Bilder folgen dem üblichen Weg. Es wird keine Tarif- oder Wirtschaftsklassifikation pro Familie erfunden; Beschreibungen und Namen nehmen nie am Ranking teil.


<a id="catalogue-économique-local-versionné"></a>

## Lokaler Wirtschaftskatalog versioniert

Der Postverwalter kann `model-metadata.json` im globalen Datenverzeichnis von Galeata (`$XDG_DATA_HOME/dev.olivierlb.galeata`, oder `~/.local/share/dev.olivierlb.galeata`. Um eine andere lokale Datei auszuwählen, setzen `GALEATA_MODEL_METADATA_SOURCE=/chemin/catalogue.json` in der Startumgebung Galeata. Kein Argument MCP Es erlaubt nicht, diesen Weg zu ändern. Das Bearbeiten dieser Datei erfordert keine Neukompilierung oder Neustart; die Umgebungsvariable erfordert eine Wiederherstellung. Es ist kein zusätzlicher externer Service oder Preisdownload aktiviert.

Der erste Katalog `resources/model-metadata.json` bei der ersten Entscheidung automatisch initialisiert wird, ohne Konfiguration. Revision vom 2. Dezember 2026, gültig 30 Tage: GPT-6 Luna wird Modellen vorgezogen Codex mächtiger bekannt für eine einfache Aufgabe; Claude Haiku 5,5 wird Sonnet 5,5 und Opus 5,5 vorgezogen, wenn der CLI Geben Sie ihre genauen Identifikatoren an. Diese Entscheidungen sind eine Politik Galeata einer gezielten Delegation, basierend auf [OpenAI Empfehlungen](https://developers.openai.com/api/docs/models), [Verwendungen Codex](https://chatgpt.com/codex/pricing/) und [Haiku 5.5 offizielle Präsentation](https://www.anthropic.com/claude-haiku-5-5)Fähigkeiten und Ränge sind redaktionelle politische Entscheidungen; sie beanspruchen nicht, eine Zeichnungsrate zu messen oder den Erfolg einer Aufgabe zu garantieren. Unbekannte Identifikatoren erhalten keinen impliziten Rang.

Die Richtlinie ist unabhängig von binär als JSON-Datei verfügbar. In Preferences → Agents können Sie im Source-Feld der Modellmetadaten den absoluten Pfad wählen; leer lassen stellt den globalen Katalog wieder her. Eine ungültige Datei wird abgelehnt. Diese Konfiguration ist der nativen Schnittstelle vorbehalten. Die lokale Quelle hat Vorrang vor der historischen Umgebungsvariablen. Um eine Revision separat im globalen Verzeichnis zu installieren, starten Sie:

```sh
python3 scripts/update-model-metadata.py --catalog /chemin/politique-revisee.json
# Vérifier aussi l’accessibilité des références officielles, avec délai 10 s et 2 Mio maximum :
python3 scripts/update-model-metadata.py --catalog /chemin/politique-revisee.json --verify-sources
```

ohne `--catalog`, installiert der Befehl die gelieferten Daten in `resources/model-metadata.json`. `--output` ermöglicht es, einen in Präferenzen gewählten Pfad zu zielen. Der Befehl lehnt eine abgelaufene oder zukünftige Revision ab und ersetzt die Datei atomar; er erneuert die Daten nicht künstlich. Der Maintainer muss offizielle Quellen überprüfen, Dateneinträge (Identifikatoren, Profile und Zeilen) ändern, die Überprüfung datieren und den neuen JSON verteilen. HTTP-Check kontrolliert die Zugänglichkeit von Referenzen und leitet keine Klassifizierung aus deren Text ab. Es wird keine autonome Entdeckung zukünftiger Modelle oder ein stilles Online-Update angekündigt. Der Benutzer kann eine neue Revision mit dem gleichen Befehl anwenden, ohne die JSON zu bearbeiten oder neu zu erstellen Galeata.

Jeder Eintrag kann `policy: {"billingScope":"codex-cli-policy","rank":0}`Ein niedrigerer Rang wird nur dann bevorzugt, wenn das Mutterunternehmen einen Rang innerhalb desselben Umfangs und desselben Lieferanten hat; Reihen unterschiedlicher Umfange werden niemals verglichen. `basis: policy` und ein übersetzter Grund unterscheidet diese Wahl von einem Tarifvergleich APISätze API vergleichbare strukturierte Strukturen bleiben eine Priorität, wo sie existieren.

Jeder Eintrag erfordert `provider` (Kennzeichen) CLIz.B. `codex` oder `claude`), `modelId` genau, `provenance` (überprüfbare Referenz oder explizite lokale Politik), `asOf` und `expiresAt` (Unix-Sekunden) und `capabilities` (Liste der zertifizierten Profile), `simple` und möglicherweise `images`). `cost: null` stellt unbekannte Kosten dar. Bekannte Kosten enthalten `billing` (`api` oder `subscription`), `currency`, `unit`, `input` und `output` (positive oder Nullbeträge in dieser Einheit). Abonnementpreise werden nie mit Preisen verglichen API oder unter ihnen klassifiziert. für APIEs werden nur identische Währungen und Einheiten verglichen; ein Kandidat muss in beiden Dimensionen so viel kosten wie der Elternteil und alle vergleichbaren Kandidaten dominieren. Es wird kein Wechselkurs oder eine Mischung aus Input-/Output-Preisen angenommen. Komplexe und übergeordnete Profile behalten das übergeordnete Modell bei.

Der Katalog CLI Hat immer die Autorität für die Verfügbarkeit. Das Hinzufügen einer neuen in JSON verfügbaren ID reicht aus, ohne den Code zu ändern. Bilder erfordern auch Kapazität `images` zur wirtschaftlichen Auswahl. Unbekannte Kosten und inkompatible Einheiten werden nicht als Tarife eingestuft; Eine explizite Politik kann jedoch die Delegation leiten. Die fehlenden Fähigkeiten schließen den Kandidaten aus. Die maximale Gültigkeitsdauer beträgt 31 Tage; Dateien sind auf 256 Kio und 1.024 Modelle begrenzt, wobei Duplikate und unbekannte Felder abgelehnt werden. Der Cache `model-metadata-cache.json` wird durch Umbenennung nach vollständiger Validierung ersetzt; eine abwesende oder ungültige Quelle behält den letzten gültigen Cache. Ein abgelaufener Eintrag ist ausgeschlossen. `sourceStatus` beschreibt den Quellwert; `status` beschreibt die Anwendbarkeit der Entscheidung: `missing` wenn kein vom Lieferanten verfügbares Modell oder keine vergleichbare Grundlage vorliegt, `stale` wenn die betreffenden Einträge abgelaufen sind oder künftig sind und `fresh` Nur mit einem aktuellen Kandidaten. Ein unlesbarer Cache wird von `cacheStatus: invalid`Fassung und Ursprung sind in der Entscheidung aufgeführt MCP und Entry Subagents. Ein gültiger Cache kann offline verwendet werden; Andernfalls gilt der Elternentzug ohne Ankündigung von Einsparungen.

Die Entscheidung wird mit jedem `requestId`Eine neue Anweisung wiederholt die Quelle; eine Wiederbelebung derselben Anforderung gibt ihre registrierte Entscheidung trotz einer Aktualisierung zurück. Der Modellwechsel bleibt auf einen motivierten Übergang zwischen Türmen beschränkt. Lesen bezieht sich nur auf lokale gewöhnliche Dateien; es wird keine Netzwerkverzögerung oder kein Lieferantenendpunkt verwendet. Volumes sind begrenzt, aber ein entferntes Dateisystem, das anstelle der lokalen Datei installiert ist, kann seine eigenen Operationen blockieren: Verwenden Sie eine Datei auf einer lokalen Festplatte.

Die API amtliche Modelle [Anthropisch](https://platform.claude.com/docs/en/api/http/models) und [OpenAI](https://developers.openai.com/api/reference/resources/models) keinen gemeinsamen Kosten-/Kapazitätsvertrag für Abonnements vorsehen CLI. Kataloge CLI Aktuelle standardisierte Richtlinien tragen keinen strukturierten Kosten- oder dokumentierten Richtlinienrang, daher verwendet diese Version überarbeitete Richtliniendaten, ohne einen nativen Tarifadapter zu erfinden. Es wird kein Marketingtext analysiert und es werden keine Aufgaben- oder Geheimdaten übertragen.


Die Aliase werden nur mit einer vollständigen Kennung abgeglichen, wenn CLI ausdrücklich zur Verfügung stellt `resolvedModel` Der zurückgegebene Kandidat bleibt die wählbare Kennung des CLIEs werden keine Präfix-, Familien- oder Namensübereinstimmungen angezeigt. Ohne eine entschlossene native Identität oder einen genauen Eintrag bleibt das Modell unbekannt.
