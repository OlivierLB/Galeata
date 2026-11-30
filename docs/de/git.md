[English](../en/git.md) · [Français](../fr/git.md) · [Español](../es/git.md) · [Português (Brasil)](../pt-BR/git.md) · [Deutsch](git.md)

> Automatisch mit Argos Translate übersetzt. Die französische Fassung ist die redaktionelle Quelle. Die Anwendung startet auf Englisch; die Sprache lässt sich in den Einstellungen ändern.

<a id="gérer-git-dans-galeata"></a>

# Verwalten von Git in Galeata

Klick auf den Namen branch **Unten links** zu öffnen « Branches et stash »von jeder Seite. Die Git-Seite bietet den gleichen Zugriff oberhalb der Übersicht und des Vergleichers.

<a id="branches-et-fusion"></a>

## Zweigstellen und Zusammenschlüsse

- Die Liste trennt die branches lokal und remote. Der Filter ermöglicht es, eine branch Bei seinem Namen.
- **`Activer`** Änderungen branch gemeinsam. Für a branch fern, Galeata Wiederverwendung seiner branch lokale Überwachung oder erstellen. 1 branch verwendet in einem anderen worktree Kann hier nicht aktiviert werden.
- **`Créer et activer`** schafft eine branch von der aktuellen Position und Umschalten.
- **`Fusionner`** integriert branch ausgewählt in der branch aktiv. Die Bestätigung zeigt explizit Quelle und Ziel an. Um das Ziel zu ändern, aktivieren Sie zuerst diese branch.

Git behält seinen Schutz vor Zerkleinerung lokaler Modifikationen. Galeata fordert Sie auf, die geänderten Registerkarten vor einer Operation, die die Dateien ändert, zu speichern oder zu schließen. Offene Dateien werden nach der Operation gelesen; eine während der Operation eingegebene Änderung wird beibehalten und als extern gemeldet.

Im Falle eines Konflikts öffnen Sie die entsprechenden Dateien, korrigieren Sie sie und indizieren Sie sie. « Terminer la fusion » ist verfügbar, sobald Konflikte indexiert sind. « Annuler la fusion » kehrt in den vorherigen Zustand zurück; die Bestätigung verhindert die Beendigung der Korrekturen dieser Fusion. Konflikte, die aus stash nicht als annullierbare Fusion dargestellt werden.

<a id="mettre-des-modifications-de-côté"></a>

## Außerhalb gesetzte Änderungen

Tab. **`Stash`** schlägt eine fakultative Nachricht vor. « Créer le stash » legt die verfolgten Änderungen und nicht verfolgten Dateien beiseite, ohne von Git ignorierte Dateien einzubeziehen.

Nach der Aktivierung des branch wählen:

- **`Appliquer et conserver`** : stellt die Dateien wieder her und behält die stash.
- **`Restaurer et retirer (pop)`** : stellt Dateien wieder her und entfernt dann die stash wenn die Operation erfolgreich ist. Git hält die stash im Falle eines Konflikts.

Die Wiederherstellung stellt auch indexierte Änderungen wieder her. Der Inhaltsbezeichner wird zum Zeitpunkt der Aktion überprüft, um eine Wiederherstellung eines anderen zu vermeiden stash wenn sich die Liste in einem Terminal geändert hat.

<a id="synchroniser"></a>

## Synchronisation

- **`Récupérer (fetch)`** aktualisiert die Referenzen aller repositories Remote, ohne Arbeitsdateien zu ändern.
- **`Mettre à jour (pull)`** vorwärts branch aus seiner Fernverfolgung, nur wenn ein fast-forward ist möglich. Eine Divergenz muss noch explizit angesprochen werden.
- **`Publier (push)`** Senden commits. Für den ersten pushWählen Sie die repository Fernbedienung « Branches et stash » : Das Remote-Tracking wird dann konfiguriert.

Manager zeigt Remote-Tracking und Anzahl der commits Veröffentlichen und Wiederherstellen. Diese Zahlen spiegeln lokal bekannte Referenzen wider; fetch sie zu aktualisieren.

Die Browservorschau simuliert diese Aktionen an ihren Speicherbeispielen. Er greift nie zu repository Örtlich. Tatsächliche Befehle erfordern eine Desktop-Anwendung.
