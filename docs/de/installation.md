[English](../en/installation.md) · [Français](../fr/installation.md) · [Español](../es/installation.md) · [Português (Brasil)](../pt-BR/installation.md) · [Deutsch](installation.md)

> Automatisch mit Argos Translate übersetzt. Die französische Fassung ist die redaktionelle Quelle. Die Anwendung startet auf Englisch; die Sprache lässt sich in den Einstellungen ändern.

<a id="installer-galeata"></a>

# Installieren Galeata

Nur ein Befehl, ohne sudo oder Abhängigkeit zu installieren (Linux x86)_64) :

```sh
curl -fsSL https://raw.githubusercontent.com/OlivierLB/Galeata/main/install.sh | sh
```

Galeata erscheint im Anwendungsmenü und Befehl `galeata` zugesetzt wird in `~/.local/bin`. Gleiche Befehlssätze neu starten Galeata auf dem neuesten Stand; `sh install.sh --uninstall` entfernt es, während Sie Ihre Projekte, Pläne und Präferenzen beibehalten.

Sie brauchen **Claude Code oder Codex** Nur eine davon reicht aus. Galeata erkennt sie und führt Sie zum ersten Start, wenn er keinen findet.

<details>
<summary>Was der Installateur macht</summary>

- Es lädt das AppImage von der letzten [Freigabe](https://github.com/OlivierLB/Galeata/releases) (Alle Bibliotheken sind enthalten) SHA-256 checksum.
- Es extrahiert in `~/.local/share/galeata`, ohne FUSE, was auch einen schnelleren Start als ein montiertes AppImage ermöglicht. Es behält die vorherige Version, so dass es zurückgehen kann.
- Es hält auch die von einem Fenster oder einem Hilfsprozess verwendeten Versionen noch offen, um ihre Bibliotheken zu erhalten. Sie werden bei einer späteren Installation nach dem Schließen gereinigt. Relaunch Galeata um die neue Version zu verwenden.
- Es ersetzt niemals eine Datei, die es nicht erstellt hat, und berührt nicht die Anwendungsdaten.`~/.local/share/dev.olivierlb.galeata`).
- Variablen: `GALEATA_VERSION=v0.2.0` eine genaue Version zu installieren, `GALEATA_BIN_DIR` für einen anderen Befehlsordner.

Aufbauend auf Ubuntu 22.04: funktioniert auf Pop!_OS 22.04 und neuere Distributionen. Jedes Release enthält auch ein Paket `.deb` (`sudo apt install ./galeata-linux-amd64.deb`).
</details>

Für Entwickler, `python3 scripts/install-linux.py` die letzte Zusammenstellung des CI (Bedarf) GitHub CLI verbunden.
