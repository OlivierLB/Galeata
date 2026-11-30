[English](../en/webview-recovery.md) · [Français](../fr/webview-recovery.md) · [Español](../es/webview-recovery.md) · [Português (Brasil)](../pt-BR/webview-recovery.md) · [Deutsch](webview-recovery.md)

> Automatisch mit Argos Translate übersetzt. Die französische Fassung ist die redaktionelle Quelle. Die Anwendung startet auf Englisch; die Sprache lässt sich in den Einstellungen ändern.

<a id="écran-noir-et-arrêt-du-moteur-daffichage"></a>

# Schwarzer Bildschirm und Motorabschaltung

Galeata Überwachen Sie nativ das abnormale Ende des WebKitGTK-Prozesses. Ein schnittstellenunabhängiges Dialogfeld ermöglicht es Ihnen, das Fenster offen zu lassen oder die aktuellen Aktivitäten (Agenten, Terminals und Steuerungen) zu stoppen und die Schnittstelle im Software-Rendering neu zu laden.

Das Neuladen erfordert eine Bestätigung: Bereits gespeicherte Dateien und Gespräche werden aufbewahrt, aber nicht aufgezeichnete Elemente können verloren gehen. Galeata öffnet das aktuelle Projekt wieder und nimmt seine aufgezeichneten Sitzungen wieder auf. Es erfolgt kein automatisches Nachladen.

Die grafische Beschleunigung bleibt im Normalbetrieb aktiv. Nach der Wiederherstellung wird es nur für die betreffende Ansicht deaktiviert und bis der Antrag geschlossen ist. Software-Rendering kann den CPU-Verbrauch erhöhen. Es umgeht den Weg der beschleunigten Komposition; es garantiert nicht die Auflösung aller WebKit-Ausfälle.

Lokale Diagnosedaten `webview.crashed`, `webview.memory_limit` oder `webview.terminated`dann `webview.recovery_started` wenn das Nachladen von WebKit angefordert wurde. Dieses letzte Ereignis beweist nicht, dass die Seite das Laden beendet hat. Ein Absturz oder Speicherüberschreitung des Web-Prozesses erzeugt auch sofort einen Bericht `webview_crash`vor der Erholung. Diese technischen Ereignisse bleiben unübersichtlich.

Ausgabe #44, die Kernelzeitung vom 27. November 2026 zeigt um 17:00:39 einen Fehler an `invalid opcode` Gewinde `eadedCompositor`, in `libwebkit2gtk-4.1.so.0`Der Server reagierte immer noch auf die Tools MCP wenn das Display verschwindet. Der Benutzer tötete dann den Hauptprozess, der den Bericht erzeugte `abnormal_exit`Die interne Ursache des WebKit-Fehlers bleibt unbestimmt; Recovery vermeidet das Töten Galeata um aus diesem Zustand herauszukommen.

Ein nativer Test, der standardmäßig ignoriert wird, beendet tatsächlich einen WebKit-Prozess über seine APILaden Sie die Seite im Software-Rendering neu und warten Sie auf das Ende des Ladens. Es muss auf einem isolierten virtuellen Bildschirm ausgeführt werden, wobei GTK und WebKitGTK verfügbar sind:

```sh
xvfb-run -a dbus-run-session -- cargo test --locked --manifest-path src-tauri/Cargo.toml --lib native_webkit -- --ignored --test-threads=1
```

Dieser Test validiert das Signal und das erneute Laden einer echten Seite in WebKit; er reproduziert nicht den Fehler des Treibers oder Komponisten auf dem Post des Benutzers und klickt nicht in das native Dialogfeld.
