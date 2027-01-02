[English](../en/privacy.md) · [Français](../fr/privacy.md) · [Español](privacy.md) · [Português (Brasil)](../pt-BR/privacy.md) · [Deutsch](../de/privacy.md)

> Traducción automática con Argos Translate. La fuente editorial es la versión francesa. La aplicación utiliza inglés por defecto; puedes cambiar el idioma en Preferencias.

<a id="politique-de-confidentialité"></a>

# Política de privacidad

Esta página describe el tratamiento de datos implementado en Galeata 0.1.0 a fecha del 1 de diciembre de 2026. Galeata es una aplicación local de Linux mantenida en el repositorio [OlivierLB/Galeata](https://github.com/OlivierLB/Galeata). No necesitas una cuenta de Galeata. Sus funciones pueden iniciar programas y contactar con los servicios descritos a continuación.

<a id="données-conservées-sur-votre-machine"></a>

## Datos almacenados en su máquina

Planes, eventos de actividad, transferencias, preferencias y resultados de las comprobaciones se guardan en SQLite, en el directorio de aplicaciones de Tauri: normalmente `$XDG_DATA_HOME/dev.olivierlb.galeata`o `~/.local/share/dev.olivierlb.galeata`. Los metadatos pueden contener rutas de proyectos y textos declarados por ti o tus agentes. No se sincronizan con una cuenta de Galeata.

El contenido anterior de las conversaciones también se archiva en esta base de datos para limitar el uso de RAM. Esta caché puede contener mensajes, imágenes, entradas y salidas de herramientas, diferencias y decisiones. Está aislada por proyecto y conversación. Al cerrar expresamente una conversación, se elimina su caché una vez completadas las escrituras pendientes. Las cachés que quedan al detener la aplicación se conservan sin caducidad automática. No se exponen mediante las herramientas MCP internas ni se incluyen en los diagnósticos.

El panel Recursos lee los nombres abreviados, identificadores, contadores de CPU, memoria residente y contadores de GPU disponibles de los procesos de Galeata y sus descendientes en Linux. No lee los argumentos de sus comandos. Las mediciones y el gráfico permanecen en memoria, con un máximo de treinta muestras, y no se envían a ningún servicio externo. El modo de renderizado elegido se guarda en el directorio de datos de la aplicación.

El editor lee y escribe archivos en los proyectos que abres. Codex y Claude Code se leen desde sus directorios locales para poder descubrirlas y reanudarlas; estas herramientas siguen gestionando sus propios archivos y su conservación. Las configuraciones de herramientas y servidores de lenguaje seleccionadas por el usuario también pueden leerse o modificarse localmente.

El tokens de las conexiones integradas con GitHub y GitLab se guardan en el almacén de credenciales Linux Secret Service, bajo el servicio `dev.olivierlb.galeata`, con una entrada asociada al proyecto. No se guardan en SQLite. Al desconectar el servicio se elimina esa entrada. Git utiliza de forma independiente tus mecanismos de autenticación de Git existentes.

El [misiones](missions.md) también conservan una copia privada, instrucciones, resúmenes y metadatos de reanudación. Los registros de integración y resolución de conflictos pueden conservar las versiones necesarias para la recuperación. Tras la integración completa se limpia la copia y se conserva un comprobante. Cerrar una conversación no elimina automáticamente su copia. El filtro de archivos sensibles de la copia no detecta todos los secretos.

<a id="services-que-vous-utilisez-depuis-galeata"></a>

## Servicios utilizados desde Galeata

| Función | Datos que pueden salir de tu equipo | Recipiente |
| --- | --- | --- |
| Codex o Claude Code | Mensajes, referencias a archivos, contexto y operaciones transmitidos por los CLI según su configuración y autorizaciones | Proveedor y herramientas configuradas en esta CLI |
| Conexión GitHub o GitLab | Token para el API, identificador del repositorio y solicitudes de lectura | Origen HTTPS configurado para esta conexión |
| Atrapa, pull o push Git | Referencias y objetos Git necesarios para la operación | Remotos configurados en su repositorio |
| Terminal, comprobaciones, servidores de lenguaje y otros programas iniciados | Datos a los que acceden estos programas, según su funcionamiento | Servicios utilizados por estos programas |
| Informes de fallos, si se ha integrado un servicio de retransmisión en la compilación | Informe técnico filtrado que se describe a continuación | Servicio de retransmisión de informes de fallos y GitHub |

Las políticas de los proveedores se aplican a sus servicios. Las restricciones del servidor interno MCP no aíslan los programas, CLI u otros servidores MCP que inicies.

<a id="mcp-interne"></a>

## MCP interno

La pasarela `galeata-mcp` utiliza stdin/stdout seguido de un socket Unix local. No expone ningún servicio HTTP público. Las herramientas pueden leer instrucciones, resultados de búsqueda y diferencias del proyecto, o registrar declaraciones de los planes y los agentes. Las respuestas quedan disponibles para el MCP cliente y su proveedor según la configuración de ese cliente. El servidor no accede al tokens de credenciales mediante estas herramientas. Compartir el contexto del editor, desactivado de forma predeterminada y activable por proyecto en Preferencias, permite también enviar la selección y los búferes sin guardar al MCP cliente. Las instantáneas se guardan en memoria, caducan tras 30 segundos y se eliminan al desactivar el uso compartido. Un permiso separado permite las consultas semánticas: los servidores de lenguaje configurados pueden iniciarse y recibir contenido del disco o búferes compartidos completos. Sus propios tratamientos de datos y accesos de red siguen siendo aplicables.

El directorio de aplicación está en modo `0700` y el socket tiene el modo `0600`. Estos permisos protegen el acceso entre usuarios de Linux; no bloquean otros procesos ejecutados bajo tu propia cuenta. Consulta el [contrato MCP](mcp.md).

<a id="diagnostics-locaux-et-rapports-de-plantage"></a>

## Diagnóstico local e informes de choque

Los registros técnicos locales contienen nombres de operaciones permitidas, fechas, duraciones, resultados y códigos de error genéricos. Los argumentos, contenidos de archivos y mensajes de error sin procesar no se copian en estos registros. Cada registro está limitado a unos 512 KiB y la limpieza al inicio conserva como máximo ocho registros anteriores.

Las instantáneas de fallos contienen un identificador aleatorio por informe, la versión y el commit utilizado para la compilación, Linux y su arquitectura, la versión numérica del kernel, el tipo de pantalla, fechas, duración de sesión, memoria utilizada y hasta 32 eventos técnicos. Según el fallo, pueden incluir una categoría de pánico y rutas de código fuente relativas al repositorio Galeata, líneas y símbolos de Galeata, una señal fatal o identificadores de bibliotecas nativas. La recuperación puede leer una parte limitada del registro del sistema del proceso; solo los identificadores técnicos seleccionados se incluyen en el informe.

Las conversaciones, contenidos de proyectos, tokens, argumentos de comandos, nombres de usuario, nombres de equipos, rutas absolutas y mensajes de pánico sin procesar se excluyen de estos informes. Los datos recibidos por el servicio de retransmisión se validan y filtran de nuevo. El esquema y sus límites se describen en la [guía de relés](crash-relay.md).

**Los informes se envían automáticamente cuando se incorpora al binario una dirección HTTPS del servicio de retransmisión.** Se reintenta el envío de los informes pendientes en el siguiente inicio; los fallos de WebKit pueden enviarse de inmediato. La versión actual no ofrece una opción para desactivar el envío. Una compilación sin `GALEATA_CRASH_ENDPOINT` conserva los informes localmente. Los cierres identificados como solicitados permanecen en el equipo.

El servicio de retransmisión de Cloudflare recibe necesariamente la dirección IP de la conexión para procesar y limitar las solicitudes. El código de la aplicación del servicio no la añade a los informes ni la conserva en su almacenamiento; esto no describe los tratamientos de datos propios de la infraestructura de Cloudflare. El informe técnico se utiliza para crear o actualizar una **issue pública** en el repositorio de GitHub del proyecto. El token de GitHub utilizado para ello permanece en el servicio de retransmisión, nunca en la aplicación distribuida.

<a id="conservation-et-suppression"></a>

## Retención y supresión

Planes, preferencias y eventos SQLite no caducan automáticamente. Las reservas cooperativas de archivos añaden rutas e identificadores de sesión a SQLite, con una caducidad de 30 a 3 600 segundos; las filas caducadas se eliminan en las siguientes escrituras. Otros agentes del mismo proyecto pueden ver las reservas activas para evitar colisiones. Cierra Galeata y guarda una copia de lo que quieras conservar antes de eliminar su directorio de datos. Esto no elimina los archivos del proyecto, las sesiones de las CLI, ni las entradas de llavero del sistema : desconecta los servicios antes de eliminar los datos locales.

La recuperación limita los informes pendientes a 16 de hasta 32 KiB cada uno y conserva hasta ocho informes de cierre solicitado. Un informe enviado correctamente se retira de la cola local. El relé Cloudflare no guarda informes completos en su Durable Object; conserva las firmas y números de issues sin caducidad automática, hasta 10.000 firmas, junto con identificadores de deduplicación y contadores. Los identificadores de informes del esquema 2 se deduplican durante 30 días. El relé antiguo de Node difiere en sus detalles y comportamiento; consulta la [guía de relés](crash-relay.md).

El issues GitHub no se eliminan automáticamente. Para solicitar la retirada de un informe publicado, contacta con el responsable a través del [repositorio Galeata](https://github.com/OlivierLB/Galeata), indicando el número de la issue o del informe sin añadir datos sensibles. Eliminar una issue no garantiza que se eliminen las copias ya realizadas por terceros. Los archivos de sesión y los datos de servicios externos deben gestionarse a través de esas herramientas o proveedores.

<a id="contact-et-modifications"></a>

## Contacto y cambios

Para preguntas sobre estos tratamientos de datos, utiliza los canales de contacto del [repositorio del proyecto](https://github.com/OlivierLB/Galeata). Para una vulnerabilidad o una filtración de secretos, usa el [canal privado de notificación de seguridad](https://github.com/OlivierLB/Galeata/security/advisories/new)en lugar de publicar en una issue pública.

Esta página se versiona junto con el código. Los cambios en los flujos de datos deben ir acompañados de una actualización de esta descripción.
