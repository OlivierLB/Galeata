[English](../en/webview-recovery.md) · [Français](../fr/webview-recovery.md) · [Español](../es/webview-recovery.md) · [Português (Brasil)](../pt-BR/webview-recovery.md) · [Deutsch](webview-recovery.md)

> Automatisch mit Argos Translate übersetzt. Die französische Fassung ist die redaktionelle Quelle. Die Anwendung startet auf Englisch; die Sprache lässt sich in den Einstellungen ändern.

<a id="écran-noir-et-arrêt-du-moteur-daffichage"></a>

# Schwarzer Bildschirm und Ausfall der Anzeige-Engine

Galeata überwacht nativ anormale Beendigungen des WebKitGTK-Prozesses. Ein von der Oberfläche unabhängiger Dialog ermöglicht es, das Fenster geöffnet zu lassen oder laufende Aktivitäten (Agenten, Terminals und Prüfungen) zu beenden und die Oberfläche mit Software-Rendering neu zu laden.

Das Neuladen erfordert eine Bestätigung: Gespeicherte Dateien und Konversationen bleiben erhalten, nicht gespeicherte Elemente können jedoch verloren gehen. Galeata öffnet das aktuelle Projekt erneut und nimmt gespeicherte Sitzungen wieder auf. Es gibt kein automatisches Neuladen.

Wenn die Darstellung weiterhin nicht verfügbar ist, erfordert das Schließen des Fensters eine native Bestätigung. Beim Abbrechen laufen die Aktivitäten weiter; eine Bestätigung beendet sie und schließt die Anwendung. Ungespeicherte Änderungen können verloren gehen.

Im automatischen Modus ist Grafikbeschleunigung zugelassen, bis eine Wiederherstellung akzeptiert wurde. Nach der Wiederherstellung Galeata speichert die Wahl des Software-Renderings in der Datei `software-rendering` in seinem Datenverzeichnis und wendet sie bei späteren Fenstern und Starts erneut an, auch nach Aktualisierungen. Ein Absturz allein oder eine Ablehnung des Neuladens ändert diese Einstellung nicht. Software-Rendering kann die CPU-Auslastung erhöhen. Es umgeht beschleunigtes Compositing, garantiert jedoch keine Lösung sämtlicher WebKit-Fehler.

Um die Grafikbeschleunigung nach einer WebKit- oder Treiberkorrektur erneut zu versuchen, öffnen Sie Ressourcen in der Statusleiste, wählen Hardware-Rendering, schließen und starten Sie anschließend Galeata neu. Der Softwaremodus kann auch ausdrücklich gewählt werden. Die Einstellung wird gespeichert in der Datei `rendering-mode` im Anwendungsdatenverzeichnis. Die Rückkehr zum automatischen Modus erhält die bisherige Wiederherstellungsmarkierung; die Bestätigung einer neuen Wiederherstellung schaltet wieder auf automatisches Software-Rendering als Ausweichlösung. Zum manuellen Zurücksetzen schließen Sie Galeata und löschen Sie die Dateien `rendering-mode` und `software-rendering` am `${XDG_DATA_HOME:-$HOME/.local/share}/dev.olivierlb.galeata` vor dem erneuten Start. Projektdateien und Sitzungen der CLI bleiben erhalten.

Beim nächsten Start im Softwaremodus Galeata setzt `WEBKIT_SKIA_ENABLE_CPU_RENDERING=1` vor dem Erstellen der Tauri- und WebKit-Prozesse. Dadurch wird auch das GPU-Painting von Skia deaktiviert, unabhängig vom beim Neuladen deaktivierten beschleunigten Compositing. Ein Neustart von Galeata ist erforderlich, damit dieser Schutz nach der ersten Wiederherstellung für Skia greift. Das `webview.software_rendering` -Ereignis bestätigt diesen Start. Schlägt das Speichern fehl, `webview.rendering_save_failed` wird protokolliert: Software-Rendering bleibt für die wiederhergestellte Ansicht aktiv, aber die Speicherung für den nächsten Start ist nicht garantiert.

Die lokalen Diagnosen protokollieren `webview.crashed`, `webview.memory_limit` oder `webview.terminated`, anschließend `webview.recovery_started` wenn WebKit zum Neuladen aufgefordert wurde. Dieses Ereignis belegt nicht, dass die Seite fertig geladen wurde. Auch ein Absturz oder eine Speicherlimitüberschreitung im Webprozess erzeugt unmittelbar einen `webview_crash`-Bericht, noch vor der Wiederherstellung. Diese technischen Ereignisse enthalten keine Konversationsinhalte.

Für die issue #44 verzeichnet das Kernelprotokoll vom 27. November 2026 um 17:00:39 einen `invalid opcode` -Fehler im Thread `eadedCompositor`, in `libwebkit2gtk-4.1.so.0`. Der Server antwortete weiterhin auf MCP -Werkzeuge, nachdem die Anzeige verschwunden war. Der Benutzer beendete anschließend den Hauptprozess, wodurch der `abnormal_exit`-Bericht entstand. Die Ursache des WebKit-Fehlers bleibt ungeklärt; die Wiederherstellung macht es unnötig, Galeata nicht beendet werden, um diesen Zustand zu verlassen.

Die vier Vorfälle am 30. November und 1. Dezember 2026 erreichen den Offset `0x733648` in WebKitGTK `2.50.4-0ubuntu0.22.04.1`, Build-ID `5453dc26598bc698bee8376a0266f979a653dac7`. Offizielle Ubuntu-Symbole weisen auf einen absichtlichen `ud2` -Trap bei einer Bereichsprüfung in `GrResourceCache::notifyARefCntReachedZero`über `removeFromNonpurgeableArray` und `SkTDArray` hin: Beim Freigeben einer Ressource ist Skias GPU-Ressourcencache inkonsistent. Der Zustand, durch den dieser Cache beschädigt wurde, konnte nicht reproduziert werden; anhand dieser Traces allein lässt sich der Fehler weder dem NVIDIA-Treiber noch einer bestimmten Benutzeraktion zuordnen. Die CPU-Einstellung umgeht diesen GPU-Pfad. Ihre Wirkung ist beschrieben im [WebKitGTK-2.50.4-Quellcode](https://github.com/WebKit/WebKit/blob/webkitgtk-2.50.4/Source/WebKit/WebProcess/glib/WebProcessGLib.cpp) und [Skia-Painting-Engine dieser Version](https://github.com/WebKit/WebKit/blob/webkitgtk-2.50.4/Source/WebCore/platform/graphics/skia/SkiaPaintingEngine.cpp).

Ein standardmäßig übersprungener nativer Test beendet tatsächlich einen WebKit-Prozess über dessen API, lädt die Seite mit Software-Rendering erneut und wartet auf den Abschluss des Ladevorgangs. Führen Sie den Test auf einem isolierten virtuellen Bildschirm mit verfügbarem GTK und WebKitGTK aus:

```sh
xvfb-run -a dbus-run-session -- cargo test --locked --manifest-path src-tauri/Cargo.toml --lib native_webkit -- --ignored --test-threads=1
```

Dieser Test validiert das Signal und das Neuladen einer echten WebKit-Seite. Er reproduziert weder den Treiber- oder Compositor-Fehler auf dem Benutzerrechner noch klickt er auf den nativen Dialog.
