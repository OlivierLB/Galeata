[English](../en/checks.md) · [Français](../fr/checks.md) · [Español](../es/checks.md) · [Português (Brasil)](../pt-BR/checks.md) · [Deutsch](checks.md)

> Automatisch mit Argos Translate übersetzt. Die französische Fassung ist die redaktionelle Quelle. Die Anwendung startet auf Englisch; die Sprache lässt sich in den Einstellungen ändern.

<a id="tests-et-contrôles"></a>

# Prüfungen und Kontrollen

Der Button **`Tests et contrôles`** öffnet ein Fenster mit der Komponente Präferenzen und dem Styling. Wählen Sie einen oder mehrere Schecks aus und führen Sie dann die Auswahl aus. Befehle verwenden Dateien, die auf der Festplatte gespeichert sind. Das Schließen des Fensters stoppt sie nicht; die Fußzeile zeigt einen aktiven Lauf an.

<a id="catalogue-et-configuration"></a>

## Katalog und Konfiguration

Die Entdeckung ist passiv: Sie liest die Projektdateien, ohne einen Befehl zu starten. Es erkennt npm/pnpm/yarn/bun Skripte zum Testen, Builden, Flusen und Tippen, Cargo, Go, bestimmte Python-Konfigurationen, Composer, Maven und .NET Skripte. Automatische Überwachungs- oder Korrekturskripte sind ausgeschlossen. Das Vorhandensein der ausführbaren Datei wird überprüft; die Projektabhängigkeiten werden beim Start tatsächlich überprüft.

Die Suche ist auf drei Ebenen und tausend Einträge beschränkt, wobei Abhängigkeiten und Zusammenstellungsordner ausgeschlossen sind. Ein Steuerelement kann in der Schnittstelle hinzugefügt oder geändert werden: Programm, separate Argumente Zeile für Zeile, relativer Ordner und maximale Verzögerung. Auswahlen und Profile werden nach Projekt aufgezeichnet. Eine Auswahl enthält nicht mehr als 32 Steuerelemente mit 64 benutzerdefinierten Befehlen und 20 maximalen Profilen.

Ein Projekt kann auch `.galeata/checks.json` :

```json
{
  "custom": [{
    "id": "unit-tests",
    "name": "Tests unitaires",
    "program": "npm",
    "args": ["run", "test:unit"],
    "cwd": "",
    "timeout": 600,
    "origin": "Projet",
    "category": "test"
  }]
}
```

Die Wege bleiben auf das Projekt beschränkt. Eine lokale Änderung mit dem gleichen Bezeichner ersetzt die Projektdefinition.

<a id="exécution-et-résultats"></a>

## Durchführung und Ergebnisse

Nur ein Befehl läuft zwischen Fenstern Galeata die gleiche Anlage. Die Argumente werden direkt an das Programm weitergeleitet. Die Standardzeit beträgt 600 Sekunden, konfigurierbar zwischen 1 und 3.600 Sekunden. Die Stornierung beendet die Prozessgruppe; das Verlassen der Anwendung unterbricht ihre Überprüfungen.

Die Ergebnisse geben den Befehl, den Ordner, die Dauer, den Ausgabecode und den Status an: Erfolg, Misserfolg, Blockierung, Stornierung, Ablauf oder übermäßige Ausgabe. Ausführbare Fehler und einige Python-Fälle ohne Tests werden unterschieden. Die Ergebnisse werden auf Bestellung präsentiert; Es gibt noch keinen Explorer für jeden Test oder JUnit/JSON Universalanalysator.

Die Ausgänge werden bei Bedarf geladen, begrenzt auf die letzten 16 Kio. Ein Befehl über 8 Mio Gesamtausgabe wird gestoppt. Acht kürzliche Hinrichtungen werden pro Projekt beibehalten. Ein Ergebnis einer vorherigen Sitzung oder vor einer Änderung des Projekts wird gemeldet. Fehler können wiedergewählt werden.

Follow-up basiert auf Ereignissen, ohne periodische Befragung in Ruhe. Das Schloss begrenzt die Anzahl der gleichzeitigen Befehle; jedes Werkzeug bleibt für seine eigenen parallelen Prozesse verantwortlich. Der Browser-Vorschau-Modus ermöglicht es Ihnen, die Auswahl und Profile zu entdecken, führt jedoch keine Steuerung aus.

Methoden `checks.*` sind für die native Schnittstelle reserviert. Die Geschichte des alten Verifikationsmechanismus bleibt getrennt.
