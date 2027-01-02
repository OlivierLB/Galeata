[English](../en/checks.md) · [Français](../fr/checks.md) · [Español](../es/checks.md) · [Português (Brasil)](../pt-BR/checks.md) · [Deutsch](checks.md)

> Automatisch mit Argos Translate übersetzt. Die französische Fassung ist die redaktionelle Quelle. Die Anwendung startet auf Englisch; die Sprache lässt sich in den Einstellungen ändern.

<a id="tests-et-contrôles"></a>

# Prüfungen und Kontrollen

Der Button **`Tests et contrôles`** öffnet ein Fenster mit der Komponente Präferenzen und dem Styling. Wählen Sie einen oder mehrere Schecks aus und führen Sie dann die Auswahl aus. Befehle verwenden Dateien, die auf der Festplatte gespeichert sind. Das Schließen des Fensters stoppt sie nicht; die Fußzeile zeigt einen aktiven Lauf an.

<a id="catalogue-et-configuration"></a>

## Katalog und Konfiguration

Die Erkennung erfolgt passiv: Sie liest Projektdateien, ohne Befehle auszuführen. Sie erkennt Test-, Build-, Lint- und Typprüfskripte für npm/pnpm/yarn/bun, Cargo, Go, bestimmte Python-Konfigurationen, Composer-Skripte, Maven und .NET. Überwachungsskripte und Skripte für automatische Korrekturen sind ausgeschlossen. Die Verfügbarkeit der ausführbaren Datei wird geprüft; die Projektabhängigkeiten werden erst bei der Ausführung eines Befehls geprüft.

Die Erkennung ist auf drei Ebenen und tausend Einträge begrenzt; Abhängigkeiten und Build-Verzeichnisse sind ausgeschlossen. Prüfungen lassen sich in der Oberfläche hinzufügen oder bearbeiten: ausführbare Datei, ein Argument pro Zeile, relatives Verzeichnis und Zeitlimit. Auswahl und Profile werden pro Projekt gespeichert. Jede Auswahl umfasst höchstens 32 Prüfungen; insgesamt sind bis zu 64 benutzerdefinierte Befehle und 20 Profile möglich.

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

## Ausführung und Ergebnisse

Jeweils nur ein Befehl läuft über alle Galeata Fenster derselben Installation hinweg. Argumente werden direkt an die ausführbare Datei übergeben. Das Standardzeitlimit beträgt 600 Sekunden und ist von 1 bis 3.600 Sekunden einstellbar. Ein Abbruch beendet die Prozessgruppe; beim Beenden der Anwendung werden ihre Prüfungen gestoppt.

Die Ergebnisse zeigen Befehl, Verzeichnis, Dauer, Exitcode und Status: erfolgreich, fehlgeschlagen, blockiert, abgebrochen, Zeitlimit überschritten oder zu viele Ausgaben. Fehler der ausführbaren Datei und bestimmte Python-Ausführungen ohne Tests werden gesondert erkannt. Die Ergebnisse werden pro Befehl angezeigt; eine Ansicht für einzelne Tests oder eine universelle JUnit-/JSON-Auswertung gibt es noch nicht.

Ausgaben werden bei Bedarf geladen und auf die letzten 16 KiB begrenzt. Befehle werden gestoppt, sobald ihre Gesamtausgabe 8 MiB überschreitet. Pro Projekt bleiben acht aktuelle Ausführungen erhalten. Ergebnisse einer früheren Sitzung oder vor einer Projektänderung werden gekennzeichnet. Fehlgeschlagene Prüfungen lassen sich erneut auswählen.

Die Erfassung ist ereignisgesteuert und erfolgt im Leerlauf ohne periodische Abfragen. Die Sperre begrenzt gleichzeitig laufende Befehle; jedes Werkzeug bleibt für seine eigenen parallelen Prozesse verantwortlich. Die Browservorschau unterstützt die Auswahl von Prüfungen und Profilen, führt aber keine Prüfungen aus.

Methoden `checks.*` sind der nativen Oberfläche vorbehalten. Der bisherige Verlauf des alten Prüfmechanismus bleibt separat erhalten.
