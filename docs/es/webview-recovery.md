[English](../en/webview-recovery.md) · [Français](../fr/webview-recovery.md) · [Español](webview-recovery.md) · [Português (Brasil)](../pt-BR/webview-recovery.md) · [Deutsch](../de/webview-recovery.md)

> Traducción automática con Argos Translate. La fuente editorial es la versión francesa. La aplicación utiliza inglés por defecto; puedes cambiar el idioma en Preferencias.

<a id="écran-noir-et-arrêt-du-moteur-daffichage"></a>

# Pantalla negra y fallo del motor de visualización

Galeata supervisa de forma nativa la finalización anómala del proceso WebKitGTK. Un cuadro de diálogo independiente de la interfaz permite dejar la ventana abierta o detener las actividades en curso (agentes, terminales y comprobaciones) y recargar la interfaz mediante renderizado por software.

La recarga requiere confirmación: se conservan los archivos y conversaciones guardados, pero los elementos sin guardar pueden perderse. Galeata vuelve a abrir el proyecto actual y reanuda sus sesiones guardadas. No se realiza ninguna recarga automática.

Si el motor de renderizado sigue sin estar disponible, cerrar la ventana requiere una confirmación nativa. Cancelar mantiene las actividades en curso; confirmar las detiene y cierra la aplicación. Los cambios sin guardar pueden perderse.

En modo automático se permite la aceleración gráfica hasta que se acepta una recuperación. Después de una recuperación, Galeata conserva la elección de la renderización de software en el archivo `software-rendering` en su directorio de datos y la aplica de nuevo a las siguientes ventanas e inicios, incluso tras actualizaciones. Un fallo por sí solo o rechazar la recarga no cambia esta opción. El renderizado por software puede aumentar el uso de CPU. Evita la ruta de composición acelerada; no garantiza la resolución de todos los fallos de WebKit.

Para volver a probar la aceleración gráfica tras una corrección de WebKit o del controlador, abre Recursos en la barra de estado, elige el renderizado por hardware y después cierra y vuelve a iniciar Galeata. También se puede elegir explícitamente el modo por software. El ajuste se guarda en el archivo `rendering-mode` del directorio de datos de la aplicación. Volver al modo automático conserva el marcador de recuperación anterior; aceptar una nueva recuperación restablece el modo automático de respaldo por software. Para restablecer estos ajustes manualmente, cierra Galeata, luego eliminar archivos `rendering-mode` y `software-rendering` on `${XDG_DATA_HOME:-$HOME/.local/share}/dev.olivierlb.galeata` antes de volver a iniciar. Los archivos de proyecto y las sesiones de las CLI se mantienen.

En el siguiente inicio en modo por software, Galeata define `WEBKIT_SKIA_ENABLE_CPU_RENDERING=1` antes de crear Tauri y los procesos de WebKit. Esto desactiva también el dibujo mediante GPU de Skia, que es distinto de la composición acelerada desactivada durante la recarga. Reiniciar Galeata es necesario para aplicar esta protección a Skia después de la primera recuperación. El evento `webview.software_rendering` confirma este inicio. Si el guardado falla, `webview.rendering_save_failed` queda registrado: el renderizado por software permanece activo en la vista recuperada, pero no se garantiza que se conserve en el siguiente inicio.

Registro local de diagnóstico `webview.crashed`, `webview.memory_limit` o `webview.terminated`, luego `webview.recovery_started` si se ha solicitado a WebKit una recarga. Este evento no demuestra que la página haya terminado de cargarse. Un fallo o la superación del límite de memoria del proceso web también genera inmediatamente un `webview_crash`informe, antes de la recuperación. Estos eventos técnicos no contienen contenido de conversaciones.

Para la issue #44, el registro del kernel del 27 de noviembre de 2026 a las 17:00:39 registra un `invalid opcode` error en el hilo `eadedCompositor`, dentro `libwebkit2gtk-4.1.so.0`. El servidor seguía respondiendo a las herramientas MCP después de que desapareciera la imagen. El usuario terminó entonces el proceso principal, lo que produjo el `abnormal_exit`informe. La causa interna del error de WebKit sigue sin determinarse; la recuperación evita tener que terminar Galeata para salir de este estado.

Los cuatro incidentes del 30 de noviembre y 1 de diciembre de 2026 alcanzan el desplazamiento `0x733648` en WebKitGTK `2.50.4-0ubuntu0.22.04.1`, Build-ID `5453dc26598bc698bee8376a0266f979a653dac7`. Los símbolos oficiales de Ubuntu identifican una `ud2` trampa intencionada en una comprobación de límites en `GrResourceCache::notifyARefCntReachedZero`via `removeFromNonpurgeableArray` y `SkTDArray` : la caché de recursos de GPU de Skia es incoherente al liberar un recurso. No se ha reproducido el estado que corrompió esta caché; estas trazas por sí solas no permiten atribuir el fallo al controlador NVIDIA ni a una acción concreta del usuario. La configuración de CPU evita esta ruta de GPU. Su efecto se describe en el [código fuente de WebKitGTK 2.50.4](https://github.com/WebKit/WebKit/blob/webkitgtk-2.50.4/Source/WebKit/WebProcess/glib/WebProcessGLib.cpp) y dentro [motor de dibujo Skia de esta versión](https://github.com/WebKit/WebKit/blob/webkitgtk-2.50.4/Source/WebCore/platform/graphics/skia/SkiaPaintingEngine.cpp).

Una prueba nativa omitida por defecto termina realmente un proceso de WebKit a través de su API, recarga la página mediante renderizado por software y espera a que termine de cargarse. Ejecútala en una pantalla virtual aislada con GTK y WebKitGTK disponibles:

```sh
xvfb-run -a dbus-run-session -- cargo test --locked --manifest-path src-tauri/Cargo.toml --lib native_webkit -- --ignored --test-threads=1
```

Esta prueba valida la señal y la recarga de una página real en WebKit. No reproduce el error del controlador o del compositor en el equipo del usuario ni pulsa el cuadro de diálogo nativo.
