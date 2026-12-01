[English](../en/webview-recovery.md) · [Français](../fr/webview-recovery.md) · [Español](webview-recovery.md) · [Português (Brasil)](../pt-BR/webview-recovery.md) · [Deutsch](../de/webview-recovery.md)

> Traducción automática con Argos Translate. La fuente editorial es la versión francesa. La aplicación utiliza inglés por defecto; puedes cambiar el idioma en Preferencias.

<a id="écran-noir-et-arrêt-du-moteur-daffichage"></a>

# Pantalla negra y pantalla de apagado del motor

Galeata Vigilar de forma nativa el extremo anormal del proceso WebKitGTK. Un cuadro de diálogo independiente de interfaz le permite dejar la ventana abierta o detener las actividades actuales (agentes, terminales y controles) y volver a cargar la interfaz en la renderización de software.

Recargar requiere confirmación: ya se guardan archivos y conversaciones, pero los elementos no registrados pueden perderse. Galeata reabre el proyecto actual y reanuda sus sesiones registradas. No se realiza ninguna recarga automática.

En modo automático, se permite la aceleración gráfica mientras no se haya aceptado la recuperación. Después de la recuperación, Galeata conserva la elección de la renderización de software en el archivo `software-rendering` y volver a aplicarlo a futuras ventanas y lanzamientos, incluso después de una actualización. Un accidente solo o la negativa a recargar no cambia esta opción. La renderización de software puede aumentar el consumo de CPU. Pasee el camino de la composición acelerada; no garantiza la resolución de todos los fallos WebKit.

Para reiniciar la aceleración gráfica después de una corrección WebKit o controlador, abra Recursos en la barra de estado, seleccione renderizado de hardware, luego cierre y reiniciar Galeata. El modo de software también puede ser elegido explícitamente. La elección se mantiene en el archivo `rendering-mode` el directorio de aplicación. Volver al modo automático conserva el marcador de recuperación anterior; una nueva recuperación aceptada restaura el plegamiento automático del software. Para restablecer manualmente estas opciones, cierre Galeata, luego eliminar archivos `rendering-mode` y `software-rendering` de la `${XDG_DATA_HOME:-$HOME/.local/share}/dev.olivierlb.galeata` Antes de empezar de nuevo. Archivos y sesiones del proyecto CLI se mantienen.

En el próximo lanzamiento de software, Galeata definida `WEBKIT_SKIA_ENABLE_CPU_RENDERING=1` antes de crear procesos de Tauri y WebKit. Esto también desactiva la pintura GPU de Skia, distinta de la composición gráfica desactivada al recargar. Un reinicio Galeata es necesario aplicar esta protección a Skia después de la primera recuperación. Evento `webview.software_rendering` confirma este comienzo. Si la grabación falla, `webview.rendering_save_failed` se actualiza: el software que renderiza permanece activo para la vista recuperada, pero su retención en el próximo lanzamiento no está garantizada.

Registro local de diagnóstico `webview.crashed`, `webview.memory_limit` o `webview.terminated`entonces `webview.recovery_started` si la recarga ha sido solicitada desde WebKit. Este último evento no prueba que la página haya terminado de cargar. Un fallo o un sobrecosto de memoria del proceso web también produce inmediatamente un informe `webview_crash`, antes de la recuperación. Estos acontecimientos técnicos siguen siendo inconversos.

Forissue #44, el periódico del núcleo del 27 de noviembre de 2026 indica a las 17:00:39 un error `invalid opcode` Thread `eadedCompositor`, dentro `libwebkit2gtk-4.1.so.0`. El servidor todavía respondió a las herramientas MCP después de la pantalla desaparece. El usuario entonces mató el proceso principal, que produjo el informe `abnormal_exit`. La causa interna del error WebKit sigue siendo indeterminada; La recuperación evita matar Galeata para salir de este estado.

The four incidents of 30 November and 1 December 2026 reached the offset `0x733648` WebKitGTK `2.50.4-0ubuntu0.22.04.1`, Build-ID `5453dc26598bc698bee8376a0266f979a653dac7`. Símbolos oficiales de Ubuntu Identificar el paro voluntario `ud2` en un control terminal en `GrResourceCache::notifyARefCntReachedZero`via `removeFromNonpurgeableArray` y `SkTDArray` El caché de recursos de la GPU de Skia es inconsistente cuando se libera un recurso. El estado que ha corrompido este caché no fue reproducido; Estos rastros por sí solos no permiten atribuir la culpa al conductor de NVIDIA o a una acción de usuario particular. La configuración de la CPU pasa por este camino de la GPU. Su efecto se describe en el [WebKitGTK código 2.50.4](https://github.com/WebKit/WebKit/blob/webkitgtk-2.50.4/Source/WebKit/WebProcess/glib/WebProcessGLib.cpp) y dentro [Motor de pintura Skia de esta versión](https://github.com/WebKit/WebKit/blob/webkitgtk-2.50.4/Source/WebCore/platform/graphics/skia/SkiaPaintingEngine.cpp).

Una prueba nativa ignorada por defecto termina un proceso WebKit a través de su API, recargar la página en la renderización de software y esperar el final de la carga. Debe ejecutarse en una pantalla virtual aislada, con GTK y WebKitGTK disponibles:

```sh
xvfb-run -a dbus-run-session -- cargo test --locked --manifest-path src-tauri/Cargo.toml --lib native_webkit -- --ignored --test-threads=1
```

Esta prueba valida la señal y recarga de una página real en WebKit; no reproduce el error del controlador o compositor en el post del usuario y no hace clic en el cuadro de diálogo nativo.
