[English](../en/missions.md) · [Français](../fr/missions.md) · [Español](../es/missions.md) · [Português (Brasil)](../pt-BR/missions.md) · [Deutsch](missions.md)

> Automatisch mit Argos Translate übersetzt. Die französische Fassung ist die redaktionelle Quelle. Die Anwendung startet auf Englisch; die Sprache lässt sich in den Einstellungen ändern.

<a id="travail-isolé-dans-les-conversations"></a>

# Isoliertes Arbeiten in Gesprächen

Schreiben Sie wie gewohnt in **Agenten** wie gewohnt. Es gibt weder ein Missionsformular noch ein zweites Ziel einzugeben oder einen zweiten Agenten auszuwählen. Die Anweisungen des Modells fordern es auf, Änderungen zu delegieren über die MCP Missionswerkzeugen zu delegieren. Bei einfachen Fragen wird keine Kopie erstellt.

<a id="un-travail-continu"></a>

## Fortlaufende Arbeit

Pro Gespräch gibt es derzeit nur einen sequenziell arbeitenden ausführenden Agenten. Der Pilot koordiniert Korrekturen und sammelt Ergebnisse; dieser Ablauf ist keine Orchestrierung paralleler Agenten.

Das Gespräch bleibt der Pilot. Beim Aufruf von `mission.ensure`, Galeata wird eine private Kopie außerhalb des Projekts vorbereitet und dem Gespräch zugeordnet. Wiederholte Aufrufe verwenden dieselbe Mission. `mission.send` startet einen ausführenden Agenten mit demselben Anbieter, Modell und Berechtigungsmodus wie das Gespräch und übermittelt ihm die Anweisung. Weitere Korrekturen erfolgen in derselben Kopie und Sitzung, sofern der Anbieter deren Wiederaufnahme unterstützt.

Die verfügbaren Nachrichten des Piloten, Unteragenten und des ausführenden Agenten werden direkt im gemeinsamen Gesprächsverlauf angezeigt, in stabiler chronologischer Reihenfolge und ohne ein separates Fenster zu öffnen. Der Hauptagent bleibt namenlos. Teilnehmer haben feste Anzeigenamen, von `Agent Alpha` bis `Agent Omega`, bei Bedarf mit einem deterministischen Suffix; ihre Rolle bleibt sichtbar. Diese Namen ändern weder die Kennungen noch die Funktionsweise der Agenten. Wiederholte Ergebnisse von Warteaufrufen erzeugen keine neuen Nachrichtenblasen. Live-Verlauf und verfügbare Verlaufsseiten nutzen dieselbe Darstellung mit begrenzter Last pro Teilnehmer. Berechtigungsanfragen behalten ihre Bedienelemente und den empfangenden Agenten. Technische Details und Missionsaktionen bleiben erreichbar unter **Isolierte Arbeit**. Es gibt keinen zweiten zu verwaltenden Tab. Am Ende seines Durchgangs Galeata benachrichtigt das Pilotgespräch, damit es das Ergebnis prüfen und präsentieren kann. Ein abgeschlossener Durchgang führt weder zur Integration noch zur Löschung von Dateien.

Verwaltete ausführende Agenten können keine weiteren Missionen starten über MCP oder den Plan des Pilotgesprächs ändern. Dateiänderungen bleiben bei diesem Ablauf in der Kopie; dadurch entsteht keine vollständige Isolation von Befehlen oder Netzwerkzugriffen. Ein Modell kann seine Anweisungen ignorieren: Berechtigungen und Autorisierungsanfragen des Anbieters bleiben wichtig. Normale Prüfungen des Originalprojekts belegen nicht die Gültigkeit der Kopie; Prüfberichte eines Agenten behalten ihre deklarierte Herkunft.

Der ausführende Agent der Mission erscheint als einzelner Eintrag unter Unteragenten. Aktivitätsmeldungen und die Verfolgung des ausführenden Agenten verwenden dieselbe Identität und erhöhen die Anzahl nicht künstlich. Ausstehende Berechtigungsanfragen bleiben sichtbar, wenn die Ansicht geschlossen wird. Der Eintrag bietet zusätzlichen Zugriff auf Aktivität, Unterbrechung, optionale Prüfung der Änderungen und Bereinigungsdetails. Keine separate Änderungskarte wiederholt diese Funktionen. Die Unteragenten des Agentenanbieters bleiben ohne Mission verfügbar. Aktivität und sekundäre Aktionen lassen sich einklappen; die Diff-Ansicht ist optional. Eine Mission besteht aus einer privaten Kopie und ihrem ausführenden Agenten, verwaltet durch Galeata. Die Unteragenten des Anbieters sind interne Delegationen innerhalb seiner Sitzung: Ihre Anzeige belegt weder mehrere parallele Missionen noch eine vollständige Zusammenführung ihrer Ergebnisse. Der Pilot erhält eine begrenzte Zusammenfassung und muss die verfügbaren Ergebnisse prüfen.

<a id="intégration-automatique"></a>

## Automatische Integration

Wenn die gesamte angeforderte Arbeit abgeschlossen und geprüft ist, erklärt der Pilot dies ausdrücklich mit `mission.propose_integration`. Galeata beendet den nicht mehr aktiven ausführenden Agenten, prüft die Fingerabdrücke von Kopie und Original, integriert alle Änderungen und bereinigt anschließend die Kopie. Weder Dateiauswahl noch Bestätigung in der Anwendung sind erforderlich. Ein lediglich abgeschlossener Durchgang löst diesen Vorgang niemals aus.

Diffs können optional eingesehen werden über **Änderungen überprüfen**. Nicht überlappende Textänderungen werden per Drei-Wege-Merge zusammengeführt. Bei anderen Konflikten bewahrt der Server die Basis-, Original- und Ergebnisversionen in der `.galeata-resolution` Kopie auf und gibt `resolution_required` mit einem `resolutionId`. Der Pilot übermittelt diese Versionen dem ausführenden Agenten mit `mission.send`, fordert eine begründete Konfliktlösung und Prüfungen an, liest dann `mission.results` und erklärt die Arbeit mit dieser ID und dem aktuellen Fingerabdruck erneut für bereit (`fingerprint`). Eine veraltete Kennung, ein alter Ergebnisfingerabdruck oder eine gleichzeitige Änderung des Originals verhindert die Anwendung dieser Lösung. Dem Benutzer wird keine technische Zusammenführung übertragen. Das Original wird vor jedem Schreibvorgang erneut geprüft. Die Versuche sind auf drei Erklärungen begrenzt; wiederholte konkurrierende Änderungen erfordern eine Untersuchung, ohne die Ergebnisse zu löschen. Ungespeicherte Puffer führen zum Warten; beim Speichern erfolgt ein erneuter nativer Versuch der bereits registrierten Erklärung. Das dauerhafte Journal speichert Fingerabdrücke sowie Basis- und Ergebnisversionen. Eine erneute Erklärung des Piloten nimmt die unterbrochene Integration automatisch nach erneuter Prüfung der Originale wieder auf, ohne erneute Benutzerbestätigung. Bereits ausgeführte Schreibvorgänge werden erkannt und nicht wiederholt. Hat sich das Original geändert, Galeata archiviert das Journal, bewahrt die Versionen auf und kehrt zur Drei-Wege-Zusammenführung oder delegierten Konfliktlösung zurück. Die Umwandlung zur Wiederherstellung ist persistent und ändert keine Originaldateien; sie kann nach Unterbrechung wiederholt werden. Der dauerhafte Zähler der drei Versuche gilt auch bei Wiederaufnahme. Ein Fehler rechtfertigt niemals das Löschen der Ergebnisse.

<a id="nettoyage-et-reprise"></a>

## Bereinigung und Wiederherstellung

Nach vollständiger Anwendung werden private Kopien bereinigt und der Integrationsbeleg aufbewahrt. Ein Abbruch erfordert eine Bestätigung und vernichtet noch nicht integrierte Änderungen. Beim Löschen des Gesprächs werden seine ausführenden Agenten beendet; ihre Kopien werden nicht automatisch gelöscht. Durch Wiederaufnahme der Gesprächssitzung wird die Mission anhand ihres persistenten Kontexts wiederhergestellt.

Bei einer unterbrochenen Integration bleibt das Journal erhalten; der Pilot kann seine Erklärung wiederholen, um die Integration fortzusetzen. Eine zwischenzeitlich geänderte Datei löst einen Konflikt aus; die Wiederaufnahme erzwingt niemals ein Überschreiben. Eine unvollständige Integration kann nicht über die Oberfläche bereinigt werden.

<a id="limites"></a>

## Grenzen

- Linux, mit Claude Code oder Codex installiert. Weder ein Repository auf Git-Basis noch ein Remote-Konto sind erforderlich; weder ein Branch noch Git-Metadaten werden dem Original hinzugefügt.
- Ungespeicherte Puffer blockieren die anfängliche Erstellung der Kopie und schützen die Integration; speichern Sie sie, um den Ablauf fortzusetzen.
- Höchstens zwei aktive verwaltete ausführende Agenten pro Projekt. Pilotgespräche bleiben unabhängig.
- Kopien sind auf 50.000 Einträge, 256 MiB und 2 MiB pro Datei begrenzt. Symbolische Links und Spezialdateien werden abgelehnt. Git-Metadaten, Abhängigkeiten, Caches und bekannte Namen von Umgebungs- oder Schlüsseldateien sind ausgeschlossen. Dieser Filter erkennt nicht sämtliche Geheimnisse.
- Die Einsicht ist auf die ersten 500 Dateien begrenzt; die automatische Integration umfasst alle Änderungen. Textvorschauen sind auf 128 KiB begrenzt; Binärdateien haben keine Textvorschau.
- Eine delegierte Anweisung darf höchstens 32 KiB umfassen; eine Mission akzeptiert höchstens 256 Anweisungskennungen. Die an den Piloten zurückgegebene Zusammenfassung ist begrenzt. Detaillierte Ausgaben bleiben in der Aktivität des ausführenden Agenten einsehbar, solange der Verlauf verfügbar ist.
- Kopien werden außerhalb des UI-Threads vorbereitet; eine detaillierte Fortschrittsanzeige und ein Abbruch stehen noch aus. Leere Ordner, Submodule und pfadabhängige Konfigurationen werden nicht speziell behandelt.
- Ein alter Arbeitsbereich, der mit der experimentellen manuellen Oberfläche erstellt wurde, wird nicht willkürlich einem Gespräch zugeordnet und nicht automatisch gelöscht.
- Agenten bleiben nach dem Beenden von Galeata nicht aktiv. Ein dauerhaft laufender Dienst, wiederkehrende Aufgaben und Remote-Ausführung sind geplante Weiterentwicklungen.


<a id="modèle-des-exécutants"></a>

## Modelle der ausführenden Agenten

Der Pilot behält sein Modell. Bei einer einfachen Aufgabe nutzt der ausführende Agent nur dann ein kostengünstigeres Modell, wenn der Katalog desselben Anbieters eines ausdrücklich und eindeutig ausweist. Andernfalls behält er das Modell des übergeordneten Agenten, ohne Einsparungen anzukündigen. Der Pilot kann beim ersten Senden ein verfügbares Modell oder das übergeordnete Profil wählen. Komplexe Aufgaben nutzen das übergeordnete Modell; nach gemeldeten Schwierigkeiten oder einer fehlgeschlagenen Prüfung muss ein Wechsel begründet werden. Pro Mission ist nur ein Wechsel zulässig, um Hin und Her zu vermeiden.

Modellwechsel erfolgen zwischen den Durchgängen in derselben privaten Kopie, mit Wiederaufnahme der Sitzung, sofern die CLI dies erlaubt. Auf den Katalog und die Bestätigung des Wechsels wird nur begrenzte Zeit gewartet, ohne die Agentensperre aufrechtzuerhalten. Ein unbestätigter Wechsel löst kein Senden von Arbeit aus. Das tatsächlich verwendete Modell und die Begründung erscheinen im bestehenden Eintrag unter Unteragenten. Berechtigungen und Bilder durchlaufen den gewohnten Ablauf. Preise oder wirtschaftliche Einstufungen nach Modellfamilien werden nicht erfunden; Beschreibungen und Namen fließen nie in die Rangfolge ein.


<a id="catalogue-économique-local-versionné"></a>

## Versionierter lokaler Kostenkatalog

Der Administrator des Rechners kann `model-metadata.json` im globalen Datenverzeichnis von Galeata (`$XDG_DATA_HOME/dev.olivierlb.galeata`, oder `~/.local/share/dev.olivierlb.galeata`). Um eine andere lokale Datei zu wählen, setzen Sie `GALEATA_MODEL_METADATA_SOURCE=/chemin/catalogue.json` in der Startumgebung von Galeata. Kein MCP -Argument erlaubt die Änderung dieses Pfads. Eine Änderung der Datei erfordert weder Neukompilierung noch Neustart; die Umgebungsvariable erfordert einen Neustart. Es wird kein zusätzlicher externer Dienst oder Preisdownload aktiviert.

Der Katalog `resources/model-metadata.json` enthält seine Version, das Überprüfungsdatum und das Ablaufdatum. Galeata bevorzugt `gpt-6-luna` und `claude-haiku-5-5` für einfache Aufgaben, wenn die CLI sie anbietet. Die Rangfolge bleibt anbieterspezifisch. Sie stellt keinen Abonnementpreis dar. Das Modell `claude-fable-5-2` kann separate kostenpflichtige Credits verwenden. Dieses Modell ist von der Kostenrangfolge ausgeschlossen.

Offizielle Quellen: [Codex — Modelle](https://developers.openai.com/codex/models), [Codex — Tarife](https://developers.openai.com/codex/pricing), [Claude — Modelle](https://platform.claude.com/docs/en/models/overview), [Claude Code — Konfiguration](https://code.claude.com/docs/en/model-config).

Die Richtlinie kann unabhängig von der Binärdatei als JSON-Datei verteilt werden. Unter Einstellungen → Agenten akzeptiert das Feld Modellmetadatenquelle einen absoluten Pfad; leer lassen stellt den globalen Katalog wieder her. Ungültige Dateien werden abgelehnt. Diese Einstellung ist nur in der nativen Oberfläche verfügbar. Die lokale Quelle hat Vorrang vor der früheren Umgebungsvariable. Zur Installation einer separat gepflegten Revision im globalen Verzeichnis führen Sie aus:

```sh
python3 scripts/update-model-metadata.py --catalog /chemin/politique-revisee.json
# Vérifier aussi l’accessibilité des références officielles, avec délai 10 s et 2 Mio maximum :
python3 scripts/update-model-metadata.py --catalog /chemin/politique-revisee.json --verify-sources
```

ohne `--catalog`, installiert der Befehl die gelieferten Daten in `resources/model-metadata.json`. `--output` erlaubt die Angabe des in den Einstellungen gewählten Pfads. Der Befehl lehnt abgelaufene oder zukünftige Revisionen ab und ersetzt die Datei atomar; er verlängert Daten nicht künstlich. Der Maintainer muss offizielle Quellen prüfen, Einträge (Kennungen, Profile und Ränge) aktualisieren, die Prüfung datieren und die neue JSON-Datei verteilen. Die HTTP-Prüfung prüft die Erreichbarkeit der Referenzen und leitet keine Rangfolge aus deren Text ab. Weder eine automatische Erkennung künftiger Modelle noch stille Online-Updates werden zugesichert. Benutzer können neue Revisionen mit demselben Befehl anwenden, ohne JSON bearbeiten oder Galeata.

Jeder Eintrag kann `policy: {"billingScope":"codex-cli-policy","rank":0}`. Ein niedrigerer Rang wird nur bevorzugt, wenn das übergeordnete Modell einen Rang im selben Geltungsbereich und beim selben Anbieter hat. Ränge verschiedener Geltungsbereiche werden niemals verglichen. `basis: policy` und eine übersetzte Begründung unterscheiden diese Auswahl vom Preisvergleich über die API. Vergleichbare strukturierte API -Preise haben Vorrang, falls vorhanden.

Jeder Eintrag erfordert `provider` (von der CLI z.B. `codex` oder `claude`), `modelId` (genaue Kennung), `provenance` (eine überprüfbare Referenz oder explizite lokale Richtlinie), `asOf` und `expiresAt` (Unix-Sekunden) und `capabilities` (Liste belegter Profile, `simple` und möglicherweise `images`). `cost: null` steht für unbekannte Kosten. Bekannte Kosten enthalten `billing` (`api` oder `subscription`), `currency`, `unit`, `input` und `output` (nicht negative Beträge in dieser Einheit). Abonnementpreise werden niemals mit API -Preisen verglichen oder untereinander eingestuft. Für API werden nur identische Währungen und Einheiten verglichen. Ein Kandidat darf in keiner der beiden Dimensionen mehr kosten als das übergeordnete Modell und muss alle vergleichbaren Kandidaten dominieren. Es werden weder Währungsumrechnung noch vermischte Ein- und Ausgabepreise unterstellt. Die Profile complex und parent behalten das übergeordnete Modell.

Der Katalog CLI ist für die Verfügbarkeit stets maßgeblich. Eine neu verfügbare Kennung kann ohne Codeänderungen der JSON-Datei hinzugefügt werden. Bilder erfordern ebenfalls die `images` -Fähigkeit für eine kostenbasierte Auswahl. Unbekannte Kosten und inkompatible Einheiten werden nicht als Preise eingestuft; eine explizite Richtlinie kann jedoch die Delegation leiten. Fehlende Fähigkeiten schließen einen Kandidaten aus. Die Gültigkeit ist auf 31 Tage begrenzt; Dateien sind auf 256 KiB und 1.024 Modelle begrenzt, doppelte Einträge und unbekannte Felder werden abgelehnt. Der `model-metadata-cache.json` -Cache wird nach vollständiger Validierung durch Umbenennung ersetzt. Fehlende oder ungültige Quellen behalten den letzten gültigen Cache bei. Abgelaufene Einträge sind ausgeschlossen. `sourceStatus` beschreibt das Lesen der Quelle; `status` beschreibt die Anwendbarkeit der Entscheidung: `missing` wenn kein Modell für den Anbieter verfügbar ist oder keine vergleichbare Grundlage besteht, `stale` wenn die zutreffenden Einträge abgelaufen sind oder in der Zukunft datiert sind, und `fresh` nur wenn ein aktueller Kandidat vorhanden ist. Ein unlesbarer Cache wird gemeldet durch `cacheStatus: invalid`. Version und Herkunft erscheinen in der MCP -Entscheidung und im Eintrag unter Unteragenten. Ein noch gültiger Cache kann offline genutzt werden; andernfalls wird ohne Einsparungsversprechen auf das übergeordnete Modell zurückgegriffen.

Die Entscheidung wird mit jedem `requestId`. Eine neue Anweisung liest die Quelle erneut; bei Wiederholung derselben Anfrage wird trotz späterer Aktualisierung die gespeicherte Entscheidung zurückgegeben. Modellwechsel bleiben auf einen begründeten Wechsel zwischen Durchgängen begrenzt. Es werden nur gewöhnliche lokale Dateien gelesen, ohne Netzwerkzeitlimit oder Anbieter-Endpunkt. Datenmengen sind begrenzt, ein an Stelle der lokalen Datei eingebundenes entferntes Dateisystem kann seine eigenen Operationen jedoch blockieren. Verwenden Sie eine Datei auf einem lokalen Datenträger.

Die API Referenzen für Modelle von [Anthropisch](https://platform.claude.com/docs/en/api/http/models) und [OpenAI](https://developers.openai.com/api/reference/resources/models) liefern keinen gemeinsamen Vertrag für Kosten und Fähigkeiten von Abonnements, die die CLI verwenden. Die aktuellen normalisierten CLI -Kataloge enthalten keine strukturierten Kosten oder dokumentierten Richtlinienränge. Diese Version nutzt daher geprüfte Richtliniendaten, ohne einen nativen Preisadapter zu erfinden. Marketingtexte werden nicht analysiert und weder Aufgabendaten noch Geheimnisse übermittelt.


Aliase werden nur dann einer vollständigen Kennung zugeordnet, wenn die CLI ausdrücklich zur Verfügung stellt `resolvedModel` ; der zurückgegebene Kandidat bleibt die auswählbare Kennung der CLI. Es erfolgt kein Abgleich nach Präfix, Familie oder Anzeigename. Ohne aufgelöste native Identität oder exakten Eintrag bleibt das Modell unbekannt.
