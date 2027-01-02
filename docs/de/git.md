[English](../en/git.md) · [Français](../fr/git.md) · [Español](../es/git.md) · [Português (Brasil)](../pt-BR/git.md) · [Deutsch](git.md)

> Automatisch mit Argos Translate übersetzt. Die französische Fassung ist die redaktionelle Quelle. Die Anwendung startet auf Englisch; die Sprache lässt sich in den Einstellungen ändern.

<a id="gérer-git-dans-galeata"></a>

# Verwalten von Git in Galeata

Klicken Sie auf den Namen des Branch **unten links** um den Quick Selector zu öffnen. Suchen Sie nach einem Branch, verwenden Sie die Pfeiltasten und Enter zum Wechseln oder wählen Sie den Eintrag und nutzen seine Aktivierungsschaltfläche. Favoriten und zuletzt verwendete Branches werden pro Projekt bevorzugt und gespeichert. « Gérer les branches et les stash » öffnet die vollständige Verwaltung. Die Git-Seite behält Verknüpfungen zur Verwaltung.

<a id="branches-et-fusion"></a>

## Zweigstellen und Zusammenschlüsse

- Die Liste trennt die Branches in lokale und entfernte Gruppen. Verwenden Sie den Filter, um einen Branch anhand seines Namens zu finden.
- **`Activer`** Änderungen Branch , der gerade ausgecheckt ist. Bei einem Branch in einem Remote-Repository Galeata verwendet den zugehörigen lokalen Tracking- Branch erneut oder erstellt einen. Ein Branch , der in einem anderen worktree ausgecheckt ist, kann hier nicht aktiviert werden.
- **`Créer et activer`** schafft eine Branch ausgehend von der aktuellen Position und wechselt dorthin.
- **`Fusionner`** öffnet einen Vergleich mit einer lokalen oder entfernten Quelle und einem ausgewählten lokalen Ziel. Die Vorschau zeigt die commits zur Integration (die ersten 100 werden angezeigt), die Dateien und einen Diff der Quelländerungen seit dem gemeinsamen Vorfahren. Konflikte werden nicht vorhergesagt. Der Merge wechselt zum ausgewählten Ziel und bleibt dort. Er erfordert einen sauberen Arbeitsbaum und gespeicherte Tabs. Ein Branch , der in einem anderen worktree kann nicht als Ziel verwendet werden. Hat sich eine Referenz seit der Vorschau geändert, aktualisieren Sie den Vergleich vor der Bestätigung.

Git behält seine Schutzmechanismen gegen das Überschreiben lokaler Änderungen bei. Galeata fordert Sie vor Vorgängen, die Dateien ändern, zum Speichern oder Schließen geänderter Tabs auf. Geöffnete Dateien werden anschließend neu eingelesen. Während des Vorgangs eingegebene Änderungen bleiben erhalten und werden als externe Änderungen gemeldet.

<a id="résoudre-les-conflits"></a>

## Konflikte lösen

Die **`Conflits`** -Tab listet Dateien mit zu lösenden Konflikten auf und bleibt erreichbar über « Suivre la résolution ». Bei einem Merge mit Konflikten wird dieser Tab automatisch geöffnet.

Klicken Sie auf eine Datei, um drei Panels zu öffnen: Ziel, editierbares Ergebnis, Quelle. Die Namen der Branches werden angezeigt, sofern verfügbar. Der gemeinsame Vorfahr kann separat betrachtet werden. Bei einem schmalen Fenster wählt ein Auswahlfeld die neben dem Ergebnis angezeigte Version.

Verwendung « Conflit précédent » und « Conflit suivant »und wählen Sie anschließend den Zielblock, den Quellblock oder beide. Sie können das Ergebnis auch frei bearbeiten. « Enregistrer et marquer résolu » schreibt die Datei und nimmt sie in den Index auf. Die Schaltfläche bleibt deaktiviert, solange Konfliktmarker vorhanden sind. Externe Änderungen an der Datei oder am Konflikt verhindern das Schreiben. Schließen und öffnen Sie den Editor erneut, um mit dem aktuellen Stand weiterzuarbeiten.

Die Schaltflächen für vollständige Versionen ersetzen nach Bestätigung die gesamte Datei; damit kann auch eine Löschung akzeptiert werden. Binärdateien und Dateien ohne UTF-8-Kodierung bieten nur diese vollständigen Auswahlmöglichkeiten und behalten ihre Bytes bei. Symbolische Links, Submodule und Dateien oberhalb der Lesegrenzen erfordern ein geeignetes Werkzeug und anschließend eine manuelle staging. Umbenennungskonflikte werden anhand der von Git gemeldeten, noch nicht zusammengeführten Pfade behandelt.

« Terminer la fusion » ist verfügbar, nachdem die Konfliktlösungen in den Index aufgenommen wurden. « Annuler la fusion » stellt den vorherigen Zustand wieder her. Eine Bestätigung weist darauf hin, dass Merge-Konfliktlösungen verworfen werden. Konflikte aus einem stash werden nicht als abbrechbarer Merge dargestellt. Nicht gespeicherte Änderungen am Ergebnis erfordern vor dem Schließen des Editors eine Bestätigung.

<a id="mettre-des-modifications-de-côté"></a>

## Änderungen zwischenlagern

Die **`Stash`** bietet eine optionale Nachricht an. « Créer le stash » legt die verfolgten Änderungen und nicht verfolgten Dateien beiseite, ohne von Git ignorierte Dateien einzubeziehen.

Nach der Aktivierung des Branch ausgewählt haben, wählen Sie:

- **`Appliquer et conserver`** : stellt die Dateien wieder her und behält die stash.
- **`Restaurer et retirer (pop)`** : stellt Dateien wieder her und entfernt die stash wenn die Operation erfolgreich ist. Git hält die stash im Falle eines Konflikts.

Die Wiederherstellung stellt auch Änderungen aus dem Index wieder her. Die Inhaltskennung wird bei der Aktion erneut geprüft, damit nicht versehentlich ein anderer stash wenn sich die Liste in einem Terminal geändert hat.

<a id="synchroniser"></a>

## Synchronisation

- **`Récupérer (fetch)`** aktualisiert die Referenzen aller Repositories , die als Remotes konfiguriert sind, ohne Arbeitsdateien zu ändern.
- **`Mettre à jour (pull)`** aktualisiert den Branch aus dem zugehörigen Remote-Tracking- Branch, sofern ein fast-forward möglich ist. Abweichungen müssen ausdrücklich behandelt werden.
- **`Publier (push)`** überträgt die commits. Für den ersten push Wählen Sie die Repository zur Verwendung als Remote in « Branches et stash » : Der Remote-Tracking- Branch wird dann eingerichtet.

Die Verwaltung zeigt das Remote-Tracking und die Anzahl der commits bis push zum Übertragen und Abrufen an. Diese Zahlen basieren auf den lokal bekannten Referenzen; fetch aktualisiert sie.

Die Browser-Vorschau simuliert diese Aktionen anhand von Beispielen im Speicher. Sie greift niemals auf das Repository auf Ihrem Rechner zu. Echte Befehle erfordern die Desktop-Anwendung.
