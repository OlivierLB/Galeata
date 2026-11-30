[English](../en/editor.md) · [Français](../fr/editor.md) · [Español](../es/editor.md) · [Português (Brasil)](../pt-BR/editor.md) · [Deutsch](editor.md)

> Automatisch mit Argos Translate übersetzt. Die französische Fassung ist die redaktionelle Quelle. Die Anwendung startet auf Englisch; die Sprache lässt sich in den Einstellungen ändern.

<a id="écrire-et-naviguer-dans-le-code"></a>

# Schreiben und Navigieren im Code

Der Monaco komplette Dateibereich mit automatischem Backup, semantischer Navigation, kontrolliertem Refactoring und Projekteinstellungen. Git, Launch, Projekttest und Debugging sind von diesem Perimeter unabhängig.

<a id="préserver-le-travail"></a>

## Erhaltung der Arbeit

Das automatische Backup wird nach einer Sekunde ohne Eingabe aktiviert; es wird per Projekt deaktiviert. Ctrl + s registriert sofort. Die Skripte werden per Datei serialisiert und durch den Festplattenstempel geschützt. Eine alte Antwort kennzeichnet die jüngsten Streiks nie als aufgezeichnet. Ein Fehler behält den Text bei und führt nicht zu einer Schleife des erneuten Testens des gleichen Inhalts.

In der Browservorschau wird keine Aufzeichnung auf der Festplatte versucht: Die Schnittstelle zeigt an « Brouillon local conservé » Deaktivieren Sie den Save Button.

Die Entwürfe werden lokal nach 300 ms ohne Eingabe, bei der Seitenveröffentlichung und vor dem Öffnen eines anderen Projekts aufbewahrt. Eine Wiedereröffnung bringt sie zurück. Wenn sich die Festplatte geändert hat, wird das automatische Backup ausgesetzt: Vergleichen ermöglicht das erneute Lesen der Versionen, Meine Änderungen beibehalten nimmt die neue Version der Festplatte explizit als Basis an, Reload lässt lokale Änderungen nach Bestätigung zurück. Entwürfe, deren Datei verschwunden ist, werden nach der Neuerstellung zur Wiederherstellung aufbewahrt.

Lokaler Speicher muss verfügbar sein: Eine plötzliche Unterbrechung kann die letzten Treffer vor der nächsten Aufzeichnung des Entwurfs verlieren. Die Browservorschau behält Entwürfe, kann aber nicht in den Beitrag schreiben.

Offene Dateien behalten ihre Vorlage, Stornierung, Auswahl und Scrollen zwischen Tabs. Die Side by Side Ansichten teilen sich das Modell. Die Anwendung stellt Tabs, Pins, Second View und Sprachzuordnungen wieder her; Servervorlagen und Dokumente werden freigegeben, wenn Dateien geschlossen werden.

<a id="comprendre-et-modifier"></a>

## Verstehen und Ändern

Ctrl + Click und F12 öffnen eine Definition. In JavaScript/TypeScriptCtrl+click auf den Pfad eines Imports öffnet die Datei zur Deklaration des ersten importierten Symbols (oder Standardimport). Relative Auflösung lädt das Modul bei Bedarf und verwendet den Motor TypeScript eingebettet, wenn der externe Server fehlt; lokale Aliase, ausgelassene Erweiterungen und Indexdateien werden berücksichtigt. Importe ohne Symbol öffnen den Anfang der Datei. Der rechte Klick ermöglicht seine Vorschau und Referenzsuche. Die Ergebnisse haben Vorlagen auf Abruf geladen, um ihren Inhalt anzuzeigen. Alt + Links / Alt + Rechts reisen durch die besuchten Positionen. STRG+ Umschaltung + O sucht nach den Symbolen der Datei und Strg+T für das Projekt in der vorhandenen temporären Palette. Diese Befehle sind auch mit dem Rechtsklick und dem Ctrl+ zugänglich P-Palette; Es gibt keine zusätzliche Leiste im Editor.

Der Server kann Vervollständigung, Import, Dokumentation, Signaturen, Diagnosen, Implementierungen und Formatierung bereitstellen. F2 und Rechtsklick öffnen den Umnamen; Ctrl+. zeigt die verfügbaren Korrekturen in der Nähe des Codes an. Alt+Shift+ O oder Rechtsklick organisiert Importe. Aktionen, die Textänderungen enthalten, durchlaufen eine Vorher/Nachher-Vorschau mit Dateiauswahl. Die Disc und die Puffer werden vor der Anwendung erneut überprüft. Veraltete Versionen, Überlappungen und Off-Projektpfade werden abgelehnt. Die Änderungen werden auf Puffer mit Stornierung angewendet und folgen dann der automatischen Backup-Einstellung.

Das Erstellen, Verschieben oder Löschen von Dateien, die von einem Server vorgeschlagen werden, und beliebige Serverbefehle werden durch die Korrekturen nicht ausgeführt. Definitionen außerhalb des Projekts werden durch diese Verbindung nicht geöffnet.

<a id="recherche-et-confort"></a>

## Forschung und Komfort

Bestehende Forschung bleibt zugänglich durch Ctrl + Shift + F. Filter und Ersatz fügen Dateimuster hinzu, um einzuschließen oder auszuschließen, getrennt durch Semikolon, zum Beispiel **/*.{ts,tsx} ; src/**Der Ersatz ist wörtlich und fallsensibel, wie die Forschung; er lädt alle Seiten und enthält modifizierte Puffer. Vor der Vorschau wird kein Ersatz angewendet. Eine Operation ist auf 100 Dateien und 8 Mio Vorschau begrenzt; eine zu breite Suche erfordert genauere Filter.

Preferences → Editor vereint die Abschnitte Recording, Reading und Entering, Shortcuts und Language Tools. Das Dateimenü enthält Pinning, Side-by-Side-Ansicht, Umbenennen und Löschen. Die untere Leiste zeigt den Status der aktiven Datei an und bietet die Sprachauswahl, die der Anwendung gemeinsam ist. Textfelder werden am Ausgang des Feldes oder mit Enter validiert; ungültige Werte und Speicherfehler werden gemeldet. Shortcuts verwenden Strg, Alt, Shift und Keyname (F2, F12, Space oder Letter). Die Einstellungen gehören zum Projekt.

Die Backup-Formatierung ist standardmäßig deaktiviert. Einmal aktiviert, endet es vor dem Schreiben und verlässt ein Ergebnis, das während des Eintrags abgelaufen ist. Der explizit konfigurierte Trainer ist eine Priorität, gefolgt vom Server, dann native Monaco Tools für JavaScript/TypeScriptJSON, CSS/SCSS/Less und HTML. Die Tools verwenden ihre Projektkonfiguration.

Die .editorconfig-Dateien werden aus dem Dateiordner in die Projektwurzel mit Legacy, root=true, unset und Pfadmustern gelesen. Einschnitt_Stil, Einschnitt_Größe und Tab_Breite das Modell anpassen; Ende_von_Linie, Trimm_nachlaufend_Wittspace und Insert_Endgültig_newline normalisiert den gespeicherten Text. Der Inhalt bleibt UTF-8, je nach vorhandenem Dateizugriff.

<a id="serveurs-et-formateurs"></a>

## Server und Trainer

Das Menü Server und Trainer konfigurieren behält eine JSON-Konfiguration in den lokalen Einstellungen des Projekts bei. Es werden keine Tools automatisch von der Anwendung installiert. Befehle werden mit strukturierten Argumenten ausgeführt und eine Hostumgebung von AppImage-Variablen bereinigt.

Beispiel:

```json
{
  "python": {
    "command": "pyright-langserver",
    "args": ["--stdio"],
    "rootMarkers": ["pyproject.toml", "pyrightconfig.json"],
    "settings": { "python": { "analysis": { "typeCheckingMode": "basic" } } },
    "formatter": { "command": "black", "args": ["--stdin-filename", "{path}", "-"] }
  }
}
```

Jeder Eintrag akzeptiert Befehl, args, rootMarkers, Einstellungen, Initialisierungsoptionen und Formatierer. Die Trainer erhalten den Text auf stdin und geben nur den auf stdout formatierten Text zurück; {Pfad} und {relativePath} ersetzen uninterpretierte Pfade durch Shell. Fehler lassen den Puffer wiederherstellbar.

Der Root des Servers ist der nächste Ordner mit einem Marker, der auf das Projekt beschränkt ist. Die Standardmarkierungen umfassen Cargo.toml, go.mod, pyproject.toml, pyrightconfig.json, tsconfig.json, jsconfig.json und package.json je nach Sprache. Unterprojekte können ihre eigenen Foren haben. JavaScript und TypeScript Teilen einer Instanz, wenn ihre Konfigurationen identisch sind.

Presets erkennen Rost-Analyzer, Pyright-Langserver, Typescript-Sprachen-Server, Gopls, Clangd, vscode-html-language-Server, vscode-css-language-Server, vscode-json-language-Server, yaml-language-Server, bash-language-Server, view-language-Server, svelteserver, lua-language-server, zls, Solargraph und Intelephense. Jede anerkannte Sprache kann einen explizit konfigurierten Server verwenden. Die Verfügbarkeit wird in Preferences → Publisher → Language Tools angezeigt; Der Neustart des Tools erzwingt seine Neuerstellung zur nächsten Anforderung.

Der Motor TypeScript Es kennt nur offene Modelle: Seine Syntax-Diagnostik bleibt aktiv, aber semantische Diagnosen werden von dem mit dem Projekt verbundenen Server bereitgestellt. Das vermeidet Fälschungen « module introuvable » aufgrund des Fehlens von tsconfig, ambient und Node-Typen_Module im isolierten Motor. Wenn kein Server verfügbar ist, werden die semantischen Fehler des Projekts nicht ausgewertet; Dieser Status wird in Preferences → Editor → Language Tools angezeigt. Die vom Server tatsächlich angekündigten Funktionen bestimmen die aktiven Fähigkeiten. Bis zu acht Instanzen, 128 Dokumente pro Verfahren, 2 Mio. Dokumente und 8 Mio. Nachrichten. Der Austausch hat eine Verzögerung von acht Sekunden, die Trainer fünfzehn Sekunden. Prozesse werden gestoppt, wenn das Projekt geändert oder die Anwendung geschlossen wird. Neue Sprachstraßen.* sind für die Schnittstelle reserviert, außerhalb MCP.

<a id="couverture-et-vérification"></a>

## Erfassung und Überprüfung

Die ersten fünfzig Sprachen haben ein Beispiel für die Erkennung und einen Farbtest in tests/fixtures/language-samples.json. Monaco bietet integrierte Grammatik; komplementäre Grammatiken sorgen für eine grundlegende lexikalische Färbung. View und Svelte erkennen Skriptblöcke JavaScript/TypeScript, CSS/SCSS/Weniger Stil- und Vorlagenausdrücke; JSX/TSX und HTML verwenden ihre eingebaute Grammatik. Diese syntaktische Abdeckung verspricht nicht die gleichen semantischen Fähigkeiten in allen Ökosystemen.

Die Tests umfassen Konflikte, das Abbrechen von Vorschauänderungen, gefilterten Ersatz, verwaiste Entwürfe, Präferenzen, gemischte Dateien und die Virtualisierung von hunderttausend Zeilendateien. Reale Dienstleistungen TypeScriptPython und JSON bestätigen Navigation, Referenzen, Vervollständigung, Signaturen, Symbole, Umbenennung, Importkorrektur, Diagnose und Formatierung. Andere Server bleiben durch ihre Anwesenheit und Versionsfähigkeiten konditioniert.

Um echte Servertests in einem ignorierten Ordner wiederzugeben repository :

```sh
rtk npm install --prefix src-tauri/target/lsp-validation --no-audit --no-fund --package-lock=false typescript-language-server@4.3.3 typescript@5.9.3 vscode-langservers-extracted@4.10.0 pyright@1.1.407
rtk sh scripts/build-linux-docker.sh check-languages
```

Diese Abhängigkeiten werden nur zum Testen verwendet; sie werden nicht global installiert oder in die Anwendung eingebettet.

<a id="matrice-des-cinquante-langages-initiaux"></a>

## Matrix der ursprünglichen fünfzig Sprachen

Die Serverspalte zeigt das vorgeschlagene Preset an, ohne dessen Anwesenheit zu garantieren. « Configurable » verwendet denselben Vertrag LSP und erfordert eine explizite, an den ausgewählten Server angepasste Konfiguration. Native Formatierung ist verfügbar für JavaScript/TypeScript Andere nutzen ihren Server oder den konfigurierten Trainer.

| Sprache | Beispiel getestet | Färbung | Erster Server |
|---|---|---|---|
| Javascript | `sample.js` | Monaco | typescript-language-server |
| Typografie | `sample.ts` | Monaco | typescript-language-server |
| Python | `sample.py` | Monaco | pyright-langserver |
| Java | `Sample.java` | Monaco | Konfigurierbar |
| c | `sample.c` | Monaco | Lange |
| cpp | `sample.cpp` | Monaco | Lange |
| Scharfe | `Sample.cs` | Monaco | Konfigurierbar |
| Go | `sample.go` | Monaco | Gopls |
| grob | `sample.rs` | Monaco | Rohanalysator |
| php | `sample.php` | Monaco | Intelephense |
| Rubin | `sample.rb` | Monaco | Solargraph |
| schnell | `sample.swift` | Monaco | Konfigurierbar |
| Kotlin | `sample.kt` | Monaco | Konfigurierbar |
| Dart | `sample.dart` | Monaco | Konfigurierbar |
| Saccharidae | `sample.scala` | Monaco | Konfigurierbar |
| r | `sample.r` | Monaco | Konfigurierbar |
| Julia | `sample.jl` | Monaco | Konfigurierbar |
| Matlab | `sample.m` | Ergänzende lexikalische | Konfigurierbar |
| Lua | `sample.lua` | Monaco | lua-language-Server |
| Perl | `sample.pl` | Monaco | Konfigurierbar |
| Schale | `sample.sh` | Monaco | bash-language-server |
| Powershell | `sample.ps1` | Monaco | Konfigurierbar |
| sql | `sample.sql` | Monaco | Konfigurierbar |
| Objective-C | `sample.mm` | Monaco | Lange |
| Groovy | `sample.groovy` | Ergänzende lexikalische | Konfigurierbar |
| vb | `sample.vb` | Monaco | Konfigurierbar |
| Fschar | `sample.fs` | Monaco | Konfigurierbar |
| Clojur | `sample.clj` | Monaco | Konfigurierbar |
| Elixier | `sample.ex` | Monaco | Konfigurierbar |
| Erlang | `sample.erl` | Ergänzende lexikalische | Konfigurierbar |
| Haskell | `sample.hs` | Ergänzende lexikalische | Konfigurierbar |
| Kamm | `sample.ml` | Ergänzende lexikalische | Konfigurierbar |
| Lisp | `sample.lisp` | Ergänzende lexikalische | Konfigurierbar |
| Regelung | `sample.scm` | Monaco | Konfigurierbar |
| Schläger | `sample.rkt` | Ergänzende lexikalische | Konfigurierbar |
| Clojurescript | `sample.cljs` | Ergänzende lexikalische | Konfigurierbar |
| Coffeescript | `sample.coffee` | Monaco | Konfigurierbar |
| Kristall | `sample.cr` | Ergänzende lexikalische | Konfigurierbar |
| nim | `sample.nim` | Ergänzende lexikalische | Konfigurierbar |
| Zick | `sample.zig` | Ergänzende lexikalische | zls |
| d | `sample.d` | Ergänzende lexikalische | Konfigurierbar |
| Fortran | `sample.f90` | Ergänzende lexikalische | Konfigurierbar |
| Cobol | `sample.cob` | Ergänzende lexikalische | Konfigurierbar |
| ada | `sample.adb` | Ergänzende lexikalische | Konfigurierbar |
| Paschal | `sample.pas` | Monaco | Konfigurierbar |
| Ast | `sample.asm` | Ergänzende lexikalische | Konfigurierbar |
| Festigkeit | `sample.sol` | Ergänzende lexikalische | Konfigurierbar |
| vhdl | `sample.vhd` | Ergänzende lexikalische | Konfigurierbar |
| verilog | `sample.v` | Monaco | Konfigurierbar |
| tcl | `sample.tcl` | Monaco | Konfigurierbar |
