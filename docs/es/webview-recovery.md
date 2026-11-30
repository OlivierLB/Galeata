[English](../en/webview-recovery.md) · [Français](../fr/webview-recovery.md) · [Español](webview-recovery.md) · [Português (Brasil)](../pt-BR/webview-recovery.md) · [Deutsch](../de/webview-recovery.md)

> Traducción automática con Argos Translate. La fuente editorial es la versión francesa. La aplicación utiliza inglés por defecto; puedes cambiar el idioma en Preferencias.

<a id="écran-noir-et-arrêt-du-moteur-daffichage"></a>

# Pantalla negra y pantalla de apagado del motor

Galeata Vigilar de forma nativa el extremo anormal del proceso WebKitGTK. Un cuadro de diálogo independiente de interfaz le permite dejar la ventana abierta o detener las actividades actuales (agentes, terminales y controles) y volver a cargar la interfaz en la renderización de software.

Recargar requiere confirmación: ya se guardan archivos y conversaciones, pero los elementos no registrados pueden perderse. Galeata reabre el proyecto actual y reanuda sus sesiones registradas. No se realiza ninguna recarga automática.

La aceleración gráfica sigue activa en el funcionamiento normal. Después de la recuperación, sólo se discapacita para la opinión interesada y hasta que la solicitud esté cerrada. La renderización de software puede aumentar el consumo de CPU. Pasee el camino de la composición acelerada; no garantiza la resolución de todos los fallos WebKit.

Registro local de diagnóstico `webview.crashed`, `webview.memory_limit` o `webview.terminated`entonces `webview.recovery_started` si la recarga ha sido solicitada desde WebKit. Este último evento no prueba que la página haya terminado de cargar. Un fallo o un sobrecosto de memoria del proceso web también produce inmediatamente un informe `webview_crash`, antes de la recuperación. Estos acontecimientos técnicos siguen siendo inconversos.

Forissue #44, el periódico del núcleo del 27 de noviembre de 2026 indica a las 17:00:39 un error `invalid opcode` Thread `eadedCompositor`, dentro `libwebkit2gtk-4.1.so.0`. El servidor todavía respondió a las herramientas MCP después de la pantalla desaparece. El usuario entonces mató el proceso principal, que produjo el informe `abnormal_exit`. La causa interna del error WebKit sigue siendo indeterminada; La recuperación evita matar Galeata para salir de este estado.

Una prueba nativa ignorada por defecto termina un proceso WebKit a través de su API, recargar la página en la renderización de software y esperar el final de la carga. Debe ejecutarse en una pantalla virtual aislada, con GTK y WebKitGTK disponibles:

```sh
xvfb-run -a dbus-run-session -- cargo test --locked --manifest-path src-tauri/Cargo.toml --lib native_webkit -- --ignored --test-threads=1
```

Esta prueba valida la señal y recarga de una página real en WebKit; no reproduce el error del controlador o compositor en el post del usuario y no hace clic en el cuadro de diálogo nativo.
