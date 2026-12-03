[English](../en/privacy.md) · [Français](../fr/privacy.md) · [Español](privacy.md) · [Português (Brasil)](../pt-BR/privacy.md) · [Deutsch](../de/privacy.md)

> Traducción automática con Argos Translate. La fuente editorial es la versión francesa. La aplicación utiliza inglés por defecto; puedes cambiar el idioma en Preferencias.

<a id="politique-de-confidentialité"></a>

# Política de privacidad

Esta página describe los tratamientos en el código de Galeata 0,1.0 al 1 de diciembre de 2026. Galeata es una aplicación local Linux que se mantiene en repository [OlivierLB/Galeata](https://github.com/OlivierLB/Galeata)No está pidiendo una cuenta. Galeata. Sus funciones pueden iniciar programas y ponerse en contacto con los servicios descritos a continuación.

<a id="données-conservées-sur-votre-machine"></a>

## Datos almacenados en su máquina

Planes, eventos de actividad, handoffs, preferencias y resultados de control se mantienen en SQLite, en el directorio de aplicaciones de Tauri: normalmente `$XDG_DATA_HOME/dev.olivierlb.galeata`o `~/.local/share/dev.olivierlb.galeata`Los metadatos pueden contener caminos y textos de proyectos que usted o sus agentes han reportado. No se sincronizan con una cuenta Galeata.

Los antiguos elementos de las conversaciones también se archivan en esta base de datos para limitar la RAM. Este caché puede contener mensajes, imágenes, entrada y salida de herramientas, diffs y decisiones. Está aislado por proyecto y conversación. Cierre explícitamente una conversación elimina su caché después de los escritos actuales; los caches dejados por una parada de aplicación permanecen retenidos sin expiración automática. No están expuestos por las herramientas MCP y transmitido en diagnóstico.

Panel de recursos lee nombres cortos, identificadores, metros CPU, memoria residente y metros GPU disponibles a partir de procesos Galeata y sus descendientes en Linux. No lee sus argumentos de mando. Las mediciones y el gráfico permanecen en memoria, sin más de 30 muestras, y no se envían a un departamento externo. El modo de renderización elegido se guarda en el directorio de aplicación.

El editor lee y escribe archivos en proyectos que abre. Período de sesiones Codex y Claude Code son leídos por sus directorios locales para permitir su descubrimiento y recuperación; sus archivos y conservación siguen siendo gestionados por estas herramientas. Las configuraciones de herramientas de lenguaje seleccionadas por el usuario y servidor también se pueden leer o modificar localmente.

El tokens conexiones GitHub y GitLab integrado en el Servicio Secreto de Linux seguro, bajo el servicio `dev.olivierlb.galeata`, con una entrada asociada con el proyecto. No están registrados en SQLite. La función de desconexión elimina esta entrada. Git utiliza sus mecanismos de autenticación Git existentes por separado.

El [Misiones](missions.md) También conserva una copia privada, instrucciones, resúmenes y metadatos de recaptura. Los registros de integración y resolución pueden mantener las versiones necesarias para la recuperación. Después de la integración completa, se limpia la copia y se mantiene un recibo; cerrar una conversación no elimina automáticamente su copia. El filtro de archivo sensible de la copia no detecta todos los secretos.

<a id="services-que-vous-utilisez-depuis-galeata"></a>

## Servicios que utiliza desde entonces Galeata

| Función | Datos que probablemente abandonen la máquina | Recipiente |
| --- | --- | --- |
| Codex o Claude Code | Mensajes, referencias de archivos, contexto y operaciones transmitidas por el CLI según su configuración y autorizaciones | Proveedor y herramientas configuradas en este CLI |
| Conexión GitHub o GitLab | TokenAPI, identificación de repository y solicitudes de consulta | Origen HTTPS configurado para esta conexión |
| Atrapa, pull o push Git | Referencias y objetos Git necesario para la operación | Remotos configurados en su repository |
| Terminal, controles, servidores de idiomas y otros programas lanzados | Datos a los que estos programas tienen acceso, según su funcionamiento | Servicios utilizados por estos programas |
| Planting reports, if a relay is integrated into the compilation | Informe técnico filtrado que se describe a continuación | Planting relays and GitHub |

Las políticas de proveedores se aplican a sus servicios. La contención de MCP interna no es una caja de arena para programas, CLI u otros servidores MCP Estás lanzando.

<a id="mcp-interne"></a>

## MCP Internos

El puente `galeata-mcp` usa stdin/stdout y luego un conector Unix local. No expone un servicio público HTTP. Las herramientas pueden leer instrucciones, resultados de búsqueda y diffs de proyecto, o grabar declaraciones del plan y agentes. Sus respuestas se vuelven accesibles al cliente MCP y su proveedor según la configuración de este cliente. El servidor no consulta el tronco de tokens a través de estas herramientas. Editar el intercambio de contextos, deshabilitado por defecto y habilitado para proyectos en preferencias, también puede transmitir la selección y los amortiguadores sin registro al cliente MCP. Estas instantáneas se almacenan en memoria, caducan después de 30 segundos y se eliminan cuando se desactivan. El permiso separado permite consultas semánticas: se pueden iniciar servidores de lenguaje configurados y recibir contenido en disco o buffers compartidos completos. Sus propios tratamientos y acceso a la red siguen siendo aplicables.

El directorio de aplicación está en modo `0700` y la toma de moda `0600`. Estos permisos protegen el acceso entre los usuarios de Linux; no bloquean otro proceso ejecutado bajo su propia cuenta. See [contrato MCP](mcp.md).

<a id="diagnostics-locaux-et-rapports-de-plantage"></a>

## Diagnóstico local e informes de choque

Las revistas técnicas locales contienen nombres de transacción autorizados, fechas, duración, resultados y códigos de error genéricos. Los argumentos brutos, contenidos de archivos y mensajes de error no se copian en estos registros. Cada periódico se limita a aproximadamente 512 Kio y la limpieza inicial mantiene hasta ocho periódicos anteriores.

Las instantáneas de fallo contienen un identificador aleatorio en relación con la versión y la commit Recopilación, Linux y su arquitectura, la versión digital del núcleo, el tipo de visualización, fechas, duración de sesión, memoria utilizada y en la mayoría de 32 eventos técnicos. Dependiendo del desglose, pueden incluir una categoría de pánico, caminos de origen relacionados con el repository Galeata, líneas y símbolos Galeataa señal fatal o identificadores de biblioteca nativa. La recuperación puede leer una parte limitada del registro del sistema de proceso; sólo los identificadores técnicos seleccionados se incluyen en el informe.

Conversaciones, contenido de proyectos, tokens, argumentos de comandos, nombres de usuario, nombres de máquina, caminos absolutos y mensajes de pánico crudo están excluidos de estos informes. Los datos recibidos por el relé se validan y filtran de nuevo. Los detalles del diagrama y sus límites se describen en el [guía de relés](crash-relay.md).

**El envío es automático cuando una dirección de relé HTTPS se ha integrado en el binario en la compilación.** Los informes pendientes se examinan en el próximo lanzamiento; los fallos de WebKit se pueden transmitir inmediatamente. La versión actual no ofrece preferencia para desactivar este envío. Una compilación sin `GALEATA_CRASH_ENDPOINT` Mantiene informes localmente. The requested judgments identified as such remain local.

El relé Cloudflare recibe necesariamente la dirección IP de la conexión para procesar y limitar las consultas. El código de aplicación de relé no lo añade a los informes y no lo almacena en su almacenamiento; Esto no describe el procesamiento específico de la infraestructura Cloudflare. El informe técnico se utiliza para crear o actualizar un **issue Público** sobre el repository GitHub del proyecto. El token GitHub utilizado para este restos en el lado relé, nunca en la aplicación distribuida.

<a id="conservation-et-suppression"></a>

## Retención y supresión

Planes, preferencias y eventos SQLite no tienen tiempo de caducidad automático. Las reservas de archivos cooperativas agregan identificadores de ruta y sesión en SQLite, con una caducidad de 30 a 3.600 segundos; las líneas vencidas se limpian durante las siguientes mutaciones. Las reservas activas son visibles a otros agentes del mismo proyecto para evitar colisiones. Cerca Galeata y guardar lo que desea guardar antes de eliminar su directorio de aplicación. Esta eliminación no elimina archivos de sus proyectos, o sesiones de CLI, ni las entradas de system keyring : Desconectar los servicios antes de eliminar los datos locales.

La recuperación limita los engranajes pendientes a 16 engranajes de hasta 32 Kio y mantiene hasta ocho equipos de parada solicitados. Se elimina un informe exitoso de la línea local. El relé Cloudflare no mantiene informes completos en su Objeto Durable; mantiene las firmas y números de losissues sin expiración automática, hasta un límite de 10.000 firmas, identificadores de deduplicación y metros. Los identificadores del informe del Diagrama 2 se deduplican durante 30 días. Los detalles y el comportamiento del antiguo relé de Node difieren: ver [guía de relés](crash-relay.md).

El issues GitHub no se eliminan automáticamente. Para solicitar la retirada de un informe publicado, comuníquese con el encargado [repository Galeata](https://github.com/OlivierLB/Galeata), indicando el número de tesis o identificando el informe y sin añadir datos sensibles. The withdrawal of a issue no garantiza copias ya hechas por terceros. Los archivos de sesión y los datos de servicio externo deben gestionarse con estas herramientas o proveedores.

<a id="contact-et-modifications"></a>

## Contacto y cambios

Para una pregunta sobre estos tratamientos, utilice los medios de contacto [repository Proyecto](https://github.com/OlivierLB/Galeata). Para una vulnerabilidad o una fuga secreta, utilice [alerta de seguridad privada](https://github.com/OlivierLB/Galeata/security/advisories/new), sin publicación en issue público.

Esta página está versionada con el código. Un cambio en los flujos de datos debe ir acompañado de una actualización de esta descripción.
