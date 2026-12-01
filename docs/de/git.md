[English](../en/git.md) · [Français](../fr/git.md) · [Español](../es/git.md) · [Português (Brasil)](../pt-BR/git.md) · [Deutsch](git.md)

> Automatisch mit Argos Translate übersetzt. Die französische Fassung ist die redaktionelle Quelle. Die Anwendung startet auf Englisch; die Sprache lässt sich in den Einstellungen ändern.

<a id="gérer-git-dans-galeata"></a>

# Verwalten von Git in Galeata

Klick auf den Namen branch **Unten links** um den Quick Selector zu öffnen. Suchen Sie nach einem branchVerwenden Sie die Pfeile dann eingeben, um zu aktivieren, oder wählen Sie es aus und verwenden Sie seine Aktivierungstaste. Favoriten und branches Neu sind Prioritäten und werden vom Projekt beibehalten. « Gérer les branches et les stash » Öffnen Sie den kompletten Manager. Die Git-Seite behält den Zugriff auf den Manager.

<a id="branches-et-fusion"></a>

## Zweigstellen und Zusammenschlüsse

- Die Liste trennt die branches lokal und remote. Der Filter ermöglicht es, eine branch Bei seinem Namen.
- **`Activer`** Änderungen branch gemeinsam. Für a branch fern, Galeata Wiederverwendung seiner branch lokale Überwachung oder erstellen. 1 branch verwendet in einem anderen worktree Kann hier nicht aktiviert werden.
- **`Créer et activer`** schafft eine branch von der aktuellen Position und Umschalten.
- **`Fusionner`** öffnet einen Vergleich mit einer lokalen oder entfernten Quelle und einem lokalen Ziel Ihrer Wahl. Die Übersicht listet die commits Integration (erste 100 angezeigt), Dateien und Diff der Quelländerungen gegenüber dem gemeinsamen Vorfahren; Er sagt keine Konflikte voraus. Die Fusion wendet sich dem gewählten Ziel zu und bleibt dort. Es erfordert einen sauberen Arbeitsbaum und gespeicherte Tabs. 1 branch Besetzt durch einen anderen worktree kann nicht als Ziel dienen. Wenn sich eine Referenz seit der Vorschau geändert hat, aktualisieren Sie den Vergleich, bevor Sie bestätigen.

Git behält seinen Schutz vor Zerkleinerung lokaler Modifikationen. Galeata fordert Sie auf, die geänderten Registerkarten vor einer Operation, die die Dateien ändert, zu speichern oder zu schließen. Offene Dateien werden nach der Operation gelesen; eine während der Operation eingegebene Änderung wird beibehalten und als extern gemeldet.

<a id="résoudre-les-conflits"></a>

## Konfliktlösung

Tab. **`Conflits`** Listen Sie die zu lösenden Dateien auf und bleiben Sie von « Suivre la résolution »Ein Konflikt Merge öffnet diesen Tab automatisch.

Klicken Sie auf eine Datei, um drei Panels zu öffnen: Ziel, editierbares Ergebnis, Quelle. Die Namen der branches werden angezeigt, wenn verfügbar. Der gemeinsame Vorfahr wird separat konsultiert. In einem engen Fenster wählt ein Selektor die neben dem Ergebnis angezeigte Version aus.

Verwendung « Conflit précédent » und « Conflit suivant »Wählen Sie dann einen Zielblock, eine Quelle oder beide Blöcke. Sie können das Ergebnis auch frei bearbeiten. « Enregistrer et marquer résolu » schreibt und indiziert die Datei; sie bleibt deaktiviert, solange Konfliktmarker bestehen bleiben. Eine externe Änderung der Datei oder ihres Konflikts blockiert das Schreiben: Schließen und erneutes Öffnen des Editors, um aus dem aktuellen Zustand zurückzukehren.

Vollversionsschaltflächen ersetzen die gesamte Datei nach der Bestätigung; sie erlauben auch, eine Löschung zu akzeptieren. Die Binärdateien und nicht UTF-8 bieten nur diese vollständige Auswahl, wobei ihre Bytes erhalten bleiben. Symbolische Verknüpfungen, Submodule und Dateien, die die Lesegrenzen überschreiten, erfordern ein geeignetes Werkzeug und dann eine manuelle Indexierung. Umbenennungskonflikte werden nach den ungesicherten Pfaden behandelt, die von Git aufgeworfen werden.

« Terminer la fusion » ist verfügbar, sobald Konflikte indexiert sind. « Annuler la fusion » kehrt in den vorherigen Zustand zurück; die Bestätigung verhindert die Beendigung der Korrekturen dieser Fusion. Konflikte, die aus stash nicht als annullierbare Fusion dargestellt werden. Nicht aufgezeichnete Änderungen am Ergebnis erfordern eine Bestätigung, bevor der Editor geschlossen wird.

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
