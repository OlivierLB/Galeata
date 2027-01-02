[English](../en/editor.md) · [Français](../fr/editor.md) · [Español](../es/editor.md) · [Português (Brasil)](../pt-BR/editor.md) · [Deutsch](editor.md)

> Automatisch mit Argos Translate übersetzt. Die französische Fassung ist die redaktionelle Quelle. Die Anwendung startet auf Englisch; die Sprache lässt sich in den Einstellungen ändern.

<a id="écrire-et-naviguer-dans-le-code"></a>

# Code schreiben und durchsuchen

Der Bereich Dateien erweitert Monaco um automatisches Speichern, semantische Navigation, kontrollierte Refaktorierung und projektspezifische Einstellungen. Git, Starten von Anwendungen, Projekttests und Debugging gehören nicht zu diesem Bereich.

<a id="préserver-le-travail"></a>

## Erhaltung der Arbeit

Die automatische Speicherung erfolgt nach einer Sekunde ohne Eingabe und lässt sich pro Projekt deaktivieren. Ctrl+S speichert sofort. Schreibvorgänge werden pro Datei serialisiert und durch den Dateistand auf dem Datenträger abgesichert. Eine ältere Antwort kennzeichnet neuere Änderungen niemals als gespeichert. Ein fehlgeschlagener Schreibvorgang bewahrt den Text und führt nicht zu ständig wiederholten Versuchen mit demselben Inhalt.

In der Browservorschau wird nicht versucht, auf den Datenträger zu schreiben: Die Oberfläche zeigt « Brouillon local conservé » an und deaktiviert die Schaltfläche Speichern.

Entwürfe werden nach 300 ms ohne Eingabe, beim Verlassen der Seite und vor dem Öffnen eines anderen Projekts lokal gespeichert. Beim erneuten Öffnen werden sie wiederhergestellt. Hat sich die Datei auf dem Datenträger geändert, pausiert die automatische Speicherung. Vergleichen zeigt beide Versionen an; Eigene Änderungen behalten übernimmt ausdrücklich die neue Dateiversion als Basis; Neu laden verwirft lokale Änderungen nach Bestätigung. Entwürfe zu fehlenden Dateien bleiben erhalten und können nach deren Wiederherstellung abgerufen werden.

Der lokale Speicher muss verfügbar sein. Bei einer abrupten Unterbrechung können die letzten Eingaben vor der nächsten Entwurfsspeicherung verloren gehen. Die Browservorschau bewahrt Entwürfe, kann aber nicht auf den Arbeitsplatzrechner schreiben.

Geöffnete Dateien behalten beim Wechsel zwischen Tabs ihr Modell, den Rückgängig-Verlauf, die Auswahl und Scrollposition. Nebeneinander angeordnete Ansichten teilen ein Modell. Die Anwendung stellt Tabs, angeheftete Dateien, die zweite Ansicht und Sprachzuordnungen wieder her. Beim Schließen von Dateien werden Modelle und Serverdokumente freigegeben.

<a id="comprendre-et-modifier"></a>

## Code verstehen und bearbeiten

Ctrl + Click und F12 öffnen eine Definition. In JavaScript/TypeScript öffnet Ctrl+Klick auf einen Importpfad die Datei an der Deklaration des ersten importierten Symbols (oder des Standardimports). Die relative Auflösung lädt das Modul bei Bedarf und nutzt die integrierte TypeScript -Engine, falls der externe Server nicht verfügbar ist; lokale Aliase, ausgelassene Dateierweiterungen und Indexdateien werden unterstützt. Importe ohne Symbol öffnen den Dateianfang. Das Kontextmenü bietet Vorschau und Referenzsuche. Ergebnismodelle werden bei Bedarf geladen, um ihren Inhalt anzuzeigen. Alt+Links/Alt+Rechts führen zu zuvor besuchten Positionen. Ctrl+Shift+O sucht Symbole in der Datei und Ctrl+T im Projekt, jeweils in der bestehenden temporären Palette. Diese Befehle sind auch über das Kontextmenü und die Ctrl+P-Palette erreichbar. Keine zusätzliche Symbolleiste belegt den Editor.

Der Server kann Vervollständigung, Importe, Dokumentation, Signaturen, Diagnosen, Implementierungen und Formatierung anbieten. F2 und das Kontextmenü öffnen die Umbenennung; Ctrl+. zeigt verfügbare Codeaktionen an. Alt+Shift+O oder das Kontextmenü organisiert Importe. Aktionen, die Textänderungen enthalten, öffnen eine Vorher-Nachher-Vorschau mit Dateiauswahl. Datenträger und Puffer werden vor der Anwendung erneut geprüft. Veraltete Versionen, überlappende Änderungen und Pfade außerhalb des Projekts werden abgewiesen. Änderungen werden mit Rückgängig-Unterstützung auf Puffer angewendet und folgen dann der Einstellung für automatisches Speichern.

Codeaktionen führen weder vom Server vorgeschlagene Dateioperationen zum Erstellen, Verschieben oder Löschen noch beliebige Serverbefehle aus. Definitionen außerhalb des Projekts werden über diese Integration nicht geöffnet.

<a id="recherche-et-confort"></a>

## Suche und Bedienkomfort

Die bestehende Suche bleibt über Ctrl+Shift+F erreichbar. Filter und Ersetzen ergänzt Muster für einzuschließende und auszuschließende Dateien, getrennt durch Semikolons, zum Beispiel **/*.{ts,tsx}; src/**. Das Ersetzen erfolgt wie die Suche wörtlich und unter Berücksichtigung der Groß- und Kleinschreibung. Es lädt alle Seiten und schließt geänderte Puffer ein. Vor der Vorschau wird nichts ersetzt. Ein Vorgang ist auf 100 Dateien und 8 MiB Vorschauinformationen begrenzt; zu breite Suchanfragen erfordern genauere Filter.

Einstellungen → Editor umfasst Speichern, Lesen und Eingeben, Tastenkürzel und Sprachwerkzeuge. Das Dateimenü bietet Anheften, nebeneinander angeordnete Ansichten, Umbenennen und Löschen. Die untere Leiste zeigt den Status der aktiven Datei und bietet die gemeinsame Sprachauswahl. Textfelder werden beim Verlassen des Felds oder mit Enter geprüft; ungültige Werte und Speicherfehler werden gemeldet. Tastenkürzel bestehen aus Ctrl, Alt, Shift und dem Tastennamen (F2, F12, Space oder einem Buchstaben). Die Einstellungen sind projektspezifisch.

Formatieren beim Speichern ist standardmäßig deaktiviert. Ist es aktiviert, endet die Formatierung vor dem Schreibvorgang; während der Eingabe veraltete Ergebnisse werden verworfen. Vorrang hat das ausdrücklich konfigurierte Formatierungswerkzeug, gefolgt vom Server und dann von den nativen Monaco-Werkzeugen für JavaScript/TypeScript JSON, CSS/SCSS/Less und HTML. Die Tools verwenden ihre Projektkonfiguration.

.editorconfig-Dateien werden vom Dateiverzeichnis bis zum Projektstamm gelesen, einschließlich Vererbung, root=true, unset und Pfadmustern. indent_Stil, Einschnitt_size und tab_width konfigurieren das Modell; end_of_Linie, Trimm_nachlaufend_whitespace und insert_final_newline normalisieren den gespeicherten Text. Der Inhalt bleibt entsprechend dem bestehenden Dateizugriff UTF-8-kodiert.

<a id="serveurs-et-formateurs"></a>

## Server und Formatierungswerkzeuge

Das Menü Server und Formatierungswerkzeuge konfigurieren speichert eine JSON-Konfiguration in den lokalen Projekteinstellungen. Die Anwendung installiert keine Werkzeuge automatisch. Befehle verwenden strukturierte Argumente und eine Hostumgebung, aus der AppImage-Variablen entfernt wurden.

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

Jeder Eintrag akzeptiert Befehl, args, rootMarkers, Einstellungen, Initialisierungsoptionen und Formatierer. Formatierer erhalten Text auf stdin und geben nur formatierten Text auf stdout zurück; {Pfad} und {relativePath} ersetzen Pfade ohne Shell-Interpretation. Fehler lassen den Puffer wiederherstellbar.

Der Serverstamm ist das nächstgelegene Verzeichnis mit einer Markierungsdatei, begrenzt durch den Projektstamm. Standardmarkierungen sind je nach Sprache Cargo.toml, go.mod, pyproject.toml, pyrightconfig.json, tsconfig.json, jsconfig.json und package.json. Teilprojekte können eigene Instanzen haben. JavaScript und TypeScript Teilen einer Instanz, wenn ihre Konfigurationen identisch sind.

Voreinstellungen erkennen rust-analyzer, pyright-langserver, typescript-language-server, gopls, clangd, vscode-html-language-server, vscode-css-language-server, vscode-json-language-server, yaml-language-server, bash-language-server, vue-language-server, svelteserver, lua-language-server, zls, solargraph und intelephense. Jede erkannte Sprache kann einen ausdrücklich konfigurierten Server verwenden. Die Verfügbarkeit wird unter Einstellungen → Editor → Sprachwerkzeuge angezeigt; Werkzeug neu starten erzwingt die Neuerstellung bei der nächsten Anfrage.

Die integrierte TypeScript -Engine kennt nur geöffnete Modelle. Ihre Syntaxdiagnosen bleiben aktiv, aber semantische Diagnosen stammen vom projektgebundenen Server. Dadurch werden falsche « module introuvable » aufgrund fehlender tsconfig-Dateien, Ambient Types und node_modules in der isolierten Engine vermieden. Ist kein Server verfügbar, werden semantische Projektfehler nicht ausgewertet. Dieser Zustand wird unter Einstellungen → Editor → Sprachwerkzeuge angezeigt. Die aktiven Funktionen hängen davon ab, was der Server tatsächlich anbietet. Die Grenzen liegen bei acht Instanzen, 128 Dokumenten pro Instanz, 2 MiB pro Dokument und 8 MiB pro Nachricht. Anfragen haben ein Zeitlimit von acht Sekunden, Formatierungswerkzeuge von fünfzehn Sekunden. Prozesse werden beim Projektwechsel oder Schließen der Anwendung beendet. Neue language.* -Routen sind der Oberfläche vorbehalten, außerhalb von MCP.

<a id="couverture-et-vérification"></a>

## Erfassung und Überprüfung

Die ersten fünfzig Sprachen haben ein Erkennungsbeispiel und einen Test der Syntaxhervorhebung in tests/fixtures/language-samples.json. Monaco stellt integrierte Grammatiken bereit; zusätzliche Grammatiken sorgen für grundlegende lexikalische Hervorhebung. Vue und Svelte erkennen Skriptblöcke mit JavaScript/TypeScript, CSS-/SCSS-/Less-Stilblöcke und Template-Ausdrücke; JSX/TSX und HTML verwenden ihre integrierten Grammatiken. Diese Syntaxabdeckung garantiert keine identischen semantischen Funktionen in allen Ökosystemen.

Die Tests umfassen Konflikte, Rückgängigmachen von Vorschauänderungen, gefiltertes Ersetzen, verwaiste Entwürfe, Einstellungen, mehrsprachige Dateien und Virtualisierung einer Datei mit 100.000 Zeilen. Echte TypeScript-, Python- und JSON-Sprachdienste prüfen Navigation, Referenzen, Vervollständigung, Signaturen, Symbole, Umbenennung, Importkorrekturen, Diagnosen und Formatierung. Andere Server hängen von der Installation und den Funktionen ihrer Version ab.

Um Tests mit echten Servern in einem vom Repository :

```sh
rtk npm install --prefix src-tauri/target/lsp-validation --no-audit --no-fund --package-lock=false typescript-language-server@4.3.3 typescript@5.9.3 vscode-langservers-extracted@4.10.0 pyright@1.1.407
rtk sh scripts/build-linux-docker.sh check-languages
```

Diese Abhängigkeiten werden nur zum Testen verwendet; sie werden nicht global installiert oder in die Anwendung eingebettet.

<a id="matrice-des-cinquante-langages-initiaux"></a>

## Übersicht der ersten fünfzig Sprachen

Die Server-Spalte zeigt die vorgeschlagene Voreinstellung, ohne die Installation zu garantieren. « Configurable » verwendet dasselbe Protokoll wie LSP und erfordert eine explizite, an den ausgewählten Server angepasste Konfiguration. Native Formatierung ist verfügbar für JavaScript/TypeScript ; andere Sprachen verwenden ihren Server oder das konfigurierte Formatierungswerkzeug.

| Sprache | Getestetes Beispiel | Syntaxhervorhebung | Standardserver |
|---|---|---|---|
| Javascript | `sample.js` | Monaco | typescript-language-server |
| Typografie | `sample.ts` | Monaco | typescript-language-server |
| Python | `sample.py` | Monaco | pyright-langserver |
| Java | `Sample.java` | Monaco | Konfigurierbar |
| c | `sample.c` | Monaco | Lange |
| cpp | `sample.cpp` | Monaco | Lange |
| Scharfe | `Sample.cs` | Monaco | Konfigurierbar |
| go | `sample.go` | Monaco | Gopls |
| rust | `sample.rs` | Monaco | rust-analyzer |
| php | `sample.php` | Monaco | Intelephense |
| Rubin | `sample.rb` | Monaco | Solargraph |
| schnell | `sample.swift` | Monaco | Konfigurierbar |
| Kotlin | `sample.kt` | Monaco | Konfigurierbar |
| Dart | `sample.dart` | Monaco | Konfigurierbar |
| Saccharidae | `sample.scala` | Monaco | Konfigurierbar |
| r | `sample.r` | Monaco | Konfigurierbar |
| Julia | `sample.jl` | Monaco | Konfigurierbar |
| Matlab | `sample.m` | Zusätzliche lexikalische Hervorhebung | Konfigurierbar |
| Lua | `sample.lua` | Monaco | lua-language-Server |
| Perl | `sample.pl` | Monaco | Konfigurierbar |
| Schale | `sample.sh` | Monaco | bash-language-server |
| Powershell | `sample.ps1` | Monaco | Konfigurierbar |
| sql | `sample.sql` | Monaco | Konfigurierbar |
| Objective-C | `sample.mm` | Monaco | Lange |
| Groovy | `sample.groovy` | Zusätzliche lexikalische Hervorhebung | Konfigurierbar |
| vb | `sample.vb` | Monaco | Konfigurierbar |
| Fschar | `sample.fs` | Monaco | Konfigurierbar |
| clojure | `sample.clj` | Monaco | Konfigurierbar |
| Elixier | `sample.ex` | Monaco | Konfigurierbar |
| Erlang | `sample.erl` | Zusätzliche lexikalische Hervorhebung | Konfigurierbar |
| haskell | `sample.hs` | Zusätzliche lexikalische Hervorhebung | Konfigurierbar |
| Kamm | `sample.ml` | Zusätzliche lexikalische Hervorhebung | Konfigurierbar |
| Lisp | `sample.lisp` | Zusätzliche lexikalische Hervorhebung | Konfigurierbar |
| Regelung | `sample.scm` | Monaco | Konfigurierbar |
| Schläger | `sample.rkt` | Zusätzliche lexikalische Hervorhebung | Konfigurierbar |
| Clojurescript | `sample.cljs` | Zusätzliche lexikalische Hervorhebung | Konfigurierbar |
| Coffeescript | `sample.coffee` | Monaco | Konfigurierbar |
| Kristall | `sample.cr` | Zusätzliche lexikalische Hervorhebung | Konfigurierbar |
| nim | `sample.nim` | Zusätzliche lexikalische Hervorhebung | Konfigurierbar |
| Zick | `sample.zig` | Zusätzliche lexikalische Hervorhebung | zls |
| d | `sample.d` | Zusätzliche lexikalische Hervorhebung | Konfigurierbar |
| fortran | `sample.f90` | Zusätzliche lexikalische Hervorhebung | Konfigurierbar |
| cobol | `sample.cob` | Zusätzliche lexikalische Hervorhebung | Konfigurierbar |
| ada | `sample.adb` | Zusätzliche lexikalische Hervorhebung | Konfigurierbar |
| pascal | `sample.pas` | Monaco | Konfigurierbar |
| asm | `sample.asm` | Zusätzliche lexikalische Hervorhebung | Konfigurierbar |
| Festigkeit | `sample.sol` | Zusätzliche lexikalische Hervorhebung | Konfigurierbar |
| vhdl | `sample.vhd` | Zusätzliche lexikalische Hervorhebung | Konfigurierbar |
| verilog | `sample.v` | Monaco | Konfigurierbar |
| tcl | `sample.tcl` | Monaco | Konfigurierbar |
