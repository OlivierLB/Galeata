[English](../en/webview-recovery.md) · [Français](../fr/webview-recovery.md) · [Español](../es/webview-recovery.md) · [Português (Brasil)](../pt-BR/webview-recovery.md) · [Deutsch](webview-recovery.md)

> Automatisch mit Argos Translate übersetzt. Die französische Fassung ist die redaktionelle Quelle. Die Anwendung startet auf Englisch; die Sprache lässt sich in den Einstellungen ändern.

<a id="écran-noir-et-arrêt-du-moteur-daffichage"></a>

# Schwarzer Bildschirm und Motorabschaltung

Galeata Überwachen Sie nativ das abnormale Ende des WebKitGTK-Prozesses. Ein schnittstellenunabhängiges Dialogfeld ermöglicht es Ihnen, das Fenster offen zu lassen oder die aktuellen Aktivitäten (Agenten, Terminals und Steuerungen) zu stoppen und die Schnittstelle im Software-Rendering neu zu laden.

Das Neuladen erfordert eine Bestätigung: Bereits gespeicherte Dateien und Gespräche werden aufbewahrt, aber nicht aufgezeichnete Elemente können verloren gehen. Galeata öffnet das aktuelle Projekt wieder und nimmt seine aufgezeichneten Sitzungen wieder auf. Es erfolgt kein automatisches Nachladen.

Im automatischen Modus ist die grafische Beschleunigung erlaubt, solange keine Wiederherstellung akzeptiert wurde. nach Rückgewinnung, Galeata behält die Wahl der Software-Rendering in der Datei `software-rendering` und wenden Sie es erneut auf zukünftige Fenster und Starts an, auch nach einem Update. Ein Absturz allein oder die Verweigerung des Nachladens ändert nichts an dieser Wahl. Software-Rendering kann den CPU-Verbrauch erhöhen. Es umgeht den Weg der beschleunigten Komposition; es garantiert nicht die Auflösung aller WebKit-Ausfälle.

Um die grafische Beschleunigung nach einer WebKit- oder Treiberkorrektur erneut zu versuchen, öffnen Sie Ressourcen in der Statusleiste, wählen Sie Hardware-Rendering aus, schließen und starten Sie neu GaleataDer Softwaremodus kann auch explizit gewählt werden. Die Auswahl wird in der Datei gespeichert `rendering-mode` das Anwendungsverzeichnis. Die Rückkehr in den automatischen Modus behält den vorherigen Wiederherstellungsmarker bei; eine neue akzeptierte Wiederherstellung stellt die automatische Softwarefaltung wieder her. Um diese Optionen manuell zurückzusetzen, schließen Galeata, dann Dateien löschen `rendering-mode` und `software-rendering` von `${XDG_DATA_HOME:-$HOME/.local/share}/dev.olivierlb.galeata` Bevor wir wieder anfangen. Projektdateien und Sitzungen CLI zurückgehalten werden.

Beim nächsten Software-Launch, Galeata definiert `WEBKIT_SKIA_ENABLE_CPU_RENDERING=1` bevor Tauri und WebKit Prozesse erstellt werden. Dies deaktiviert auch die GPU-Farbe von Skia, die sich von der beim Nachladen deaktivierten grafischen Komposition unterscheidet. Neustart von Galeata ist notwendig, um diesen Schutz nach der ersten Erholung auf Skia anzuwenden. Veranstaltung `webview.software_rendering` Bestätige diesen Start. Wenn die Aufzeichnung fehlschlägt, `webview.rendering_save_failed` wird aktualisiert: Das Software-Rendering bleibt für die wiederhergestellte Ansicht aktiv, aber seine Aufbewahrung beim nächsten Start ist nicht garantiert.

Lokale Diagnosedaten `webview.crashed`, `webview.memory_limit` oder `webview.terminated`dann `webview.recovery_started` wenn das Nachladen von WebKit angefordert wurde. Dieses letzte Ereignis beweist nicht, dass die Seite das Laden beendet hat. Ein Absturz oder Speicherüberschreitung des Web-Prozesses erzeugt auch sofort einen Bericht `webview_crash`vor der Erholung. Diese technischen Ereignisse bleiben unübersichtlich.

Ausgabe #44, die Kernelzeitung vom 27. November 2026 zeigt um 17:00:39 einen Fehler an `invalid opcode` Gewinde `eadedCompositor`, in `libwebkit2gtk-4.1.so.0`Der Server reagierte immer noch auf die Tools MCP wenn das Display verschwindet. Der Benutzer tötete dann den Hauptprozess, der den Bericht erzeugte `abnormal_exit`Die interne Ursache des WebKit-Fehlers bleibt unbestimmt; Recovery vermeidet das Töten Galeata um aus diesem Zustand herauszukommen.

Die vier Ereignisse vom 30. November und 1. Dezember 2026 erreichten den Ausgleich `0x733648` WebKitGTK `2.50.4-0ubuntu0.22.04.1`, Build-ID `5453dc26598bc698bee8376a0266f979a653dac7`Offizielle Ubuntu-Symbole identifizieren freiwilligen Stopp `ud2` an einer Terminalsteuerung in `GrResourceCache::notifyARefCntReachedZero`über `removeFromNonpurgeableArray` und `SkTDArray` Skias GPU-Ressourcen-Cache ist inkonsistent, wenn eine Ressource freigegeben wird. Der Zustand, der diesen Cache beschädigt hat, wurde nicht reproduziert; Diese Spuren allein erlauben es nicht, den Fehler dem NVIDIA-Treiber oder einer bestimmten Benutzeraktion zuzuschreiben. Die CPU-Einstellung umgeht diesen GPU-Pfad. Seine Wirkung wird in der [WebKitGTK-Code 2.50.4](https://github.com/WebKit/WebKit/blob/webkitgtk-2.50.4/Source/WebKit/WebProcess/glib/WebProcessGLib.cpp) und [Skia Lackmaschine dieser Version](https://github.com/WebKit/WebKit/blob/webkitgtk-2.50.4/Source/WebCore/platform/graphics/skia/SkiaPaintingEngine.cpp).

Ein nativer Test, der standardmäßig ignoriert wird, beendet tatsächlich einen WebKit-Prozess über seine APILaden Sie die Seite im Software-Rendering neu und warten Sie auf das Ende des Ladens. Es muss auf einem isolierten virtuellen Bildschirm ausgeführt werden, wobei GTK und WebKitGTK verfügbar sind:

```sh
xvfb-run -a dbus-run-session -- cargo test --locked --manifest-path src-tauri/Cargo.toml --lib native_webkit -- --ignored --test-threads=1
```

Dieser Test validiert das Signal und das erneute Laden einer echten Seite in WebKit; er reproduziert nicht den Fehler des Treibers oder Komponisten auf dem Post des Benutzers und klickt nicht in das native Dialogfeld.
