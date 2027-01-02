[English](../en/installation.md) · [Français](../fr/installation.md) · [Español](../es/installation.md) · [Português (Brasil)](../pt-BR/installation.md) · [Deutsch](installation.md)

> Automatisch mit Argos Translate übersetzt. Die französische Fassung ist die redaktionelle Quelle. Die Anwendung startet auf Englisch; die Sprache lässt sich in den Einstellungen ändern.

<a id="installer-galeata"></a>

# Installieren Galeata

Ein Befehl, ohne sudo oder zusätzlich zu installierende Abhängigkeiten (Linux x86_64) :

```sh
curl -fsSL https://raw.githubusercontent.com/OlivierLB/Galeata/main/install.sh | sh
```

Galeata erscheint im Anwendungsmenü, und der Befehl `galeata` wird hinzugefügt zu `~/.local/bin`. Derselbe Befehl aktualisiert Galeata ; `sh install.sh --uninstall` entfernt es, wobei Ihre Projekte, Pläne und Einstellungen erhalten bleiben.

Sie brauchen **Claude Code oder Codex** : Eines von beiden genügt. Galeata erkennt sie und hilft beim ersten Start, wenn keines von beiden gefunden wird.

<details>
<summary>Was das Installationsskript tut</summary>

- Das Skript lädt das AppImage aus dem neuesten [Release](https://github.com/OlivierLB/Galeata/releases) (alle Bibliotheken sind enthalten) herunter und prüft dessen SHA-256-Prüfsumme.
- Es entpackt es nach `~/.local/share/galeata`, ohne FUSE. Das ermöglicht einen schnelleren Start als bei einem eingebundenen AppImage. Die vorherige Version bleibt für ein Rollback erhalten.
- Versionen, die von einem offenen Fenster oder Hilfsprozess verwendet werden, bleiben mitsamt ihren Bibliotheken erhalten. Sie werden bei einer späteren Installation nach dem Beenden dieser Prozesse bereinigt. Starten Sie Galeata um die neue Version zu verwenden.
- Es ersetzt keine Datei, die es nicht selbst erstellt hat, und lässt die Anwendungsdaten unverändert (`~/.local/share/dev.olivierlb.galeata`).
- Variablen: `GALEATA_VERSION=v0.2.0` zur Installation einer bestimmten Version, `GALEATA_BIN_DIR` zur Auswahl eines anderen Verzeichnisses für den Startbefehl.

Erstellt auf Ubuntu 22.04; läuft auf Pop!_OS 22.04 und neueren Distributionen. Jedes Release enthält auch ein Paket `.deb` (`sudo apt install ./galeata-linux-amd64.deb`).
</details>

Für Entwickler, `python3 scripts/install-linux.py` installiert den neuesten Build von CI (erfordert Anmeldung bei GitHub CLI ).
