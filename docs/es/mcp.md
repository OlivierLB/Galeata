[English](../en/mcp.md) · [Français](../fr/mcp.md) · [Español](mcp.md) · [Português (Brasil)](../pt-BR/mcp.md) · [Deutsch](../de/mcp.md)

> Traducción automática con Argos Translate. La fuente editorial es la versión francesa. La aplicación utiliza inglés por defecto; puedes cambiar el idioma en Preferencias.

<a id="mcp-interne"></a>

# MCP interno

<a id="connexion"></a>

## Conexión

El binario `galeata-mcp` utiliza JSON-RPC MCP mediante stdin/stdout, con un mensaje JSON por línea. Reenvía las llamadas al socket Unix utilizado por Galeata. Los diagnósticos se envían a stderr.

```json
{
  "mcpServers": {
    "galeata": {
      "command": "/chemin/vers/galeata-mcp",
      "args": ["--socket", "/chemin/vers/mcp-PID.sock", "--workspace", "IDENTIFIANT_DU_PROJET"]
    }
  }
}
```

La configuración real está disponible en Preferencias. Los agentes iniciados desde Galeata reciben su configuración mediante argumentos de línea de comandos: `-c mcp_servers.galeata…` para Codex, `--mcp-config` para Claude Code No se reescriben las configuraciones mundiales de los usuarios. Una sesión lanzada antes de reiniciar debe ser reiniciada desde el IDE para recibir el nuevo socket.

El socket reside en un directorio con permisos `0700` y tiene permisos `0600`. Cada puente está vinculado al identificador del proyecto. Rechaza las llamadas si ha cambiado el directorio activo. El IDE impide cambiar de proyecto mientras haya terminales en ejecución.

<a id="contrat-initial"></a>

## Contrato inicial

| Herramienta                    | Argumentos esenciales                                               | Resultado                                             |
| ------------------------ | ------------------------------------------------------------------ | ---------------------------------------------------- |
| `mission.ensure` | `objective`, `criteria?` | Crea o recupera la misión de la conversación |
| `mission.send` | `requestId`, `text` | Envía una instrucción o corrección al mismo ejecutor aislado |
| `mission.interrupt` | Ninguno | Interrumpe el turno del trabajador sin borrar sus archivos |
| `mission.status` | Ninguno | Misión, estado y resumen limitado; `null` si no |
| `mission.results` | Ninguno | Archivos modificados y huella de revisión, sin aplicar cambios |
| `mission.propose_integration` | `resolutionId?`, `fingerprint?` | Declara que el trabajo está listo, integra todos los cambios seguros y limpia la copia |
| `checks.status` | Ninguno | Comprobaciones existentes, estados y el indicador `stale` |
| `checks.output` | `id`, `checkId` | Salida limitada de una comprobación existente |
| `activity.list` | `limit?`, `offset?`, `kind?`, `sessionId?` | `items`, `nextOffset`, limitado a la conversación |
| `session.get_handoff` | `sessionId?` | Última transferencia de la conversación o `null` |
| `editor.get_context` | `includeContent?` | Contexto o contexto compartido `shared: false` |
| `plan.patch` | `revision`, `operations`, `objective?`, `document?` | Plan de modificación atómica |
| `activity.claim_files` | `sessionId`, `paths`, `ttlSeconds?`, `claimId?` | Identificación de reserva temporal y renovación |
| `activity.release_files` | `sessionId`, `paths`, `claimId` | Lanzamiento de archivos de esta reserva |
| `activity.list_claims` | Ninguno | Reservas activas del proyecto, sin identificadores de liberación |
| `code.symbols` | `path`, `query?` | símbolos de archivo, o búsqueda en proyecto con `query` |
| `code.definition` | `path`, `line`, `column` | Definiciones en el proyecto |
| `code.references` | `path`, `line`, `column`, `includeDeclaration?` | Referencias en el proyecto |
| `code.diagnostics` | `path` | Instantánea de los diagnósticos disponibles |
| `workspace.search_files` | `query`, `offset?`                                                 | `items`, `nextOffset`                                |
| `workspace.search_text`  | `query`, `offset?`                                                 | Archivo, línea, texto y página siguiente              |
| `workspace.get_context`  | Ninguno                                                              | Proyecto, Git, plan, AGENTS.md / CLAUDE.md en la raíz |
| `git.get_status`         | Ninguno                                                              | Cambios locales y locales                        |
| `git.get_diff`           | `path`, `staged?`                                                  | Versiones originales/modificadas y parche                 |
| `plan.get`               | Ninguno                                                              | Objetivo, medidas y revisión                         |
| `plan.update_step`       | `revision`, `id`, `status`, `note?`                                | Nuevo plan                                         |
| `plan.set`               | `revision`, `objective`, `steps`, `document?`                      | Nuevo plan (los pasos sin cambios mantienen su estado)   |
| `plan.propose_change`    | `revision`, `reason`, `objective`, `steps`                         | Propuesta para revisar en Actividad               |
| `activity.report`        | `message`, `sessionId`, `status`, `parentId?`, `files?`, `stepId?` | Evento con fecha y hora                                       |
| `verification.record`    | `message`, `command`, `exitCode`, `stepId?`, `sessionId?`          | Resultado de verificación declarado                                      |
| `session.save_handoff`   | `message`, `sessionId`, `nextAction`, `stepId?`                    | Persistente transferencia                                  |
| `ui.open_file`           | `path`, `line?`                                                    | Solicitud de visualización                                  |
| `ui.show_diff`           | `path`, `staged?`                                                  | Solicitud de visualización                                  |

Los estados de los pasos son `pending`, `in_progress`, `blocked`, `done`. Los estados de actividad son `running`, `blocked`, `done`. Las búsquedas utilizan `rg` y las lecturas de Git utilizan `git`, con argumentos estructurados y ejecución limitada. Las herramientas de `code.*` pueden iniciar los servidores de lenguaje autorizados en las Preferencias del proyecto. Ninguna herramienta permite hacer un push a Git, escribir de forma arbitraria en el proyecto original, iniciar un terminal ni acceder al almacén de credenciales que contiene tokens. Las herramientas de misión permiten crear una copia privada y ejecutar agentes dentro de ella, sujetos a los permisos del proveedor. Los límites se describen en la [guía de seguridad](security.md) y flujos de datos [Política de privacidad](privacy.md).

<a id="annotations-des-outils"></a>

### Anotaciones de herramientas

Cada herramienta declara explícitamente los cuatro valores booleanos de [especificación de MCP](https://modelcontextprotocol.io/specification/2025-06-18/schema#toolannotations) :

| Herramientas | `readOnlyHint` | `destructiveHint` | `idempotentHint` | `openWorldHint` |
| --- | --- | --- | --- | --- |
| `mission.status`, `mission.results`, `workspace.search_files`, `workspace.search_text`, `workspace.get_context`, `git.get_status`, `git.get_diff`, `plan.get`, `checks.status`, `checks.output`, `activity.list`, `session.get_handoff`, `editor.get_context`, `activity.list_claims` | `true` | `false` | `true` | `false` |
| `plan.set`, `plan.update_step`, `plan.patch`, `activity.claim_files`, `activity.release_files` | `false` | `true` | `false` | `false` |
| `mission.ensure`, `mission.interrupt`, `plan.propose_change`, `activity.report`, `verification.record`, `session.save_handoff`, `ui.open_file`, `ui.show_diff` | `false` | `false` | `false` | `false` |
| `mission.send` | `false` | `false` | `false` | `true` |
| `code.symbols`, `code.definition`, `code.references`, `code.diagnostics` | `false` | `false` | `false` | `true` |

`mission.propose_integration` es una escritura destructiva (`readOnlyHint: false`, `destructiveHint: true`, `idempotentHint: false`). Los cambios de plan y reservas pueden sustituir datos existentes. Las demás escrituras añaden un evento o solicitan mostrar algo. Las herramientas semánticas pueden iniciar un proceso configurado y enviarle un documento. Por tanto, no se presentan como operaciones de solo lectura sin efectos secundarios ni como un entorno cerrado. Estas anotaciones describen sus efectos; el servidor sigue aplicando los controles de acceso.

<a id="contrôles-activités-et-reprise"></a>

## Comprobaciones, actividad y recuperación

`checks.status` y `checks.output` solo leen comprobaciones iniciadas desde el IDE. Están disponibles las ocho últimas ejecuciones; la salida conservada se limita a 16 KiB por comprobación. `stale` indica que un cambio de proyecto o un reinicio ha dejado el resultado obsoleto respecto al contexto actual. Estas herramientas no crean pruebas de tipo `galeata_observed` ni ejecutan comandos. La salida puede contener texto producido por tu programa: el cliente MCP y su proveedor pueden acceder a él.

`activity.list` filtra por conversación antes de paginar: 20 eventos de forma predeterminada, hasta un máximo de 50, con respuestas limitadas a 256 KiB. `nextOffset` permite leer la página siguiente. Para eventos del plan muy grandes, `data.truncated: true` sustituye los detalles; consulta `plan.get` para el plan actual. `session.get_handoff` recupera directamente la última transferencia, aunque se hayan registrado más de 100 eventos desde entonces. No lee otras conversaciones. Los puentes antiguos sin conversación solo acceden al contexto histórico del proyecto.

<a id="partager-le-contexte-éditeur"></a>

## Compartir el contexto del editor

In **Preferencias → General →**, activa « Partager le contexte éditeur avec les agents » para el proyecto actual. Este ajuste está desactivado de forma predeterminada, se guarda localmente y solo está disponible en la interfaz. El cliente MCP no puede activarlo.

`editor.get_context` devuelve el archivo activo, los metadatos de los búferes y el intervalo seleccionado. Con `includeContent: true`incluye además el texto de los búferes y la selección, incluidas las modificaciones sin guardar. Se publican como máximo 20 búferes, con prioridad para el archivo activo y después para los archivos modificados: 16.000 unidades UTF-16 por búfer, 32.000 en total y 4.000 para la selección. `truncated` indica cuándo se alcanzan los límites. El backend rechaza publicaciones superiores a 256 KiB o rutas fuera del proyecto. Si no se ha publicado nada durante 30 segundos, la respuesta indica `available: false` ; se actualiza cada 10 segundos y tras cambios en el editor. El contenido no se almacena en SQLite. Desactivar el uso compartido elimina la instantánea del backend.

<a id="modifier-le-plan-sans-le-renvoyer-entièrement"></a>

## Modificar el plan sin volver a enviar el plan completo

`plan.patch` acepta de 1 a 100 operaciones, que se aplican en orden:

- `add` : `id`, `title`, posiblemente `status`, `note`, `beforeId`.
- `update` : `id`, luego campos `title`, `status` o `note` que se enmendará.
- `move` : `id`, con `beforeId` para insertar antes de otro paso; si no se indica destino, mover al final.
- `remove` : `id` para eliminar explícitamente, incluido un paso completado si se desea.

```json
{"revision":5,"operations":[{"op":"add","id":"tests","title":"Vérifier le correctif"},{"op":"update","id":"lecture","status":"done"},{"op":"move","id":"tests","beforeId":"livraison"}]}
```

Se conservan los campos no seleccionados y el historial de los demás pasos. Una operación inválida cancela todo el lote, sin añadir eventos ni consumir una revisión. Una revisión obsoleta devuelve `REVISION_CONFLICT` ; vuelve a leer antes de reintentar.

<a id="réserver-des-fichiers-entre-agents"></a>

## Reservar archivos entre agentes

`activity.claim_files` reserva de 1 a 100 rutas de archivo, existentes o que se crearán en un directorio existente. La duración predeterminada es de 900 segundos, entre 30 y 3.600 segundos. La obtención del lote es atómica; un conflicto devuelve `FILE_CLAIM_CONFLICT` sin reservar ningún archivo. Las rutas se normalizan para detectar alias mediante enlaces simbólicos.

Sigue. `claimId` devuelto. Proporcionarlo junto con el mismo `sessionId` permite renovar o ampliar la reserva en la misma conversación. `activity.release_files` requiere ambos identificadores y las rutas que se deben liberar. Los identificadores de liberación no se exponen mediante `activity.list_claims`. Se pueden reservar hasta 500 archivos por proyecto. Las reservas caducadas dejan de bloquear a otros agentes y se limpian en la siguiente modificación. Se guardan al cerrar la aplicación para conservar la duración restante.

Reservas **cooperativas** : detectan colisiones entre agentes sin bloquear las escrituras del terminal ni del editor. La lista abarca todas las conversaciones del proyecto e incluye rutas, sesiones propietarias y fechas de caducidad. No incluye mensajes ni transferencias de otras conversaciones.

<a id="navigation-sémantique"></a>

## Navegación semántica

Habilitación por separado « Autoriser la navigation sémantique des agents » en las Preferencias del proyecto. Los servidores locales deben estar instalados y utilizar la configuración existente del editor. El cliente MCP no puede elegir un ejecutable, argumentos de proceso ni una LSP arbitrario. Los procesos configurados siguen siendo programas de confianza con sus propios accesos, incluido el acceso a la red.

Las cuatro herramientas `code.*` utilizan LSP en sesiones separadas del editor. Leen el archivo del disco o un búfer compartido completo, cuando está disponible; `source` indicaciones `disk` o `editor`. Un búfer truncado no se utiliza para el análisis. Las líneas y columnas de entrada comienzan en 1; las columnas cuentan unidades de código UTF-16. Los intervalos de salida siguen las convenciones de LSP, a partir de 0. Los resultados se normalizan y limitan a 200 elementos y archivos dentro del proyecto. `truncated` indica que se ha alcanzado un límite. Las respuestas del servidor y los campos de texto tienen tamaño limitado.

Los diagnósticos son una instantánea asíncrona (`snapshot: true`): una lista vacía no demuestra que el servidor haya terminado el análisis. Desactivar la autorización semántica detiene los servidores dedicados a MCP. Ninguna de estas herramientas aplica modificaciones, cambios de nombre ni acciones de código.

<a id="cohérence"></a>

## Consistencia

Leer `plan.get` antes de modificar un paso. Pasa la revisión leída a `plan.update_step`. Una discrepancia produce el error `REVISION_CONFLICT` ; vuelve a leer y concilia los cambios antes de reintentar. No reintentes con una revisión estimada.

Los agentes iniciados desde Galeata reciben una instrucción (`--append-system-prompt` para Claude Code, `developerInstructions` para Codex): mantener el plan actualizado sin que se solicite, mediante `plan.set` para cada tarea nueva o cambio de objetivo (y el plan detallado en Markdown de `document`), entonces `plan.update_step` al inicio y al final de cada paso. Estas herramientas están autorizadas automáticamente (`--allowedTools mcp__galeata` ; Codex : `mcp_servers.galeata.default_tools_approval_mode="approve"`). Un plan recuperado del historial de conversación contiene `tracked: false` y `proposedAt` : no se hizo seguimiento del progreso y el agente reanudado debe declarar el estado real de sus pasos en su siguiente mensaje. El primer cambio de estado real elimina este marcador. `plan.propose_change` sigue disponible para proponer un cambio que requiere aprobación. La aceptación utiliza la revisión base. Si el plan ha cambiado entretanto, se requiere una propuesta actualizada. La actualización del plan y su evento de historial se escriben en una única transacción de SQLite.

`verification.record` siempre genera un informe marcado como `agent_reported`. No puede certificar una ejecución observada por Galeata Situación `done` es una declaración del autor, independiente de la verificación.

<a id="limites-de-transport"></a>

## Límites de transporte

Negociación de versiones `2024-11-05`, `2025-03-26`, `2025-06-18`. Solo herramientas: sin recursos, prompts, streaming HTTP ni MCP suscripciones en esta versión inicial. La compatibilidad con versiones concretas de clientes aún debe probarse.

Los mensajes entrantes están limitados a 1 MiB, las respuestas del puente a 4 MiB, los eventos a 128 KiB y las búsquedas a 200 resultados por página. El servidor acepta como máximo 16 conexiones simultáneas. Las notificaciones sin identificador no reciben respuesta. Los errores de ejecución de herramientas utilizan `isError: true`.

<a id="plans-par-conversation"></a>

### Planes por conversación

Agentes lanzados en Galeata reciben una MCP vinculado a su conversación (`--conversation`). Las llamadas al plan en el servidor se resuelven en ese contexto, independientemente de la pestaña visible. El identificador de sesión del proveedor conserva el plan cuando se reanuda. Los puentes antiguos sin contexto conservan el plan histórico del proyecto sin copiarlo en nuevas conversaciones.

La lista de tareas evoluciona con cada mensaje: se añaden nuevas tareas sin duplicados, se conservan las tareas completadas, las correcciones pueden volver a abrir tareas y se declara el progreso durante el trabajo. Una casilla marcada sigue siendo una declaración de finalización.

<a id="suivi-des-sous-agents"></a>

### Seguimiento subagentes

Los informes recibidos mediante un puente vinculado a una conversación contienen un `conversationScope` añadido por Galeata. `activity.list` en la interfaz se puede filtrar por `conversationId` ; el servidor resuelve esa identidad al contexto persistente de la conversación. Los informes antiguos sin contexto no se asignan arbitrariamente a conversaciones.

Los eventos normalizados de `toolInput` conservan los argumentos de delegación para mostrar la instrucción inicial completa. El pie del campo de mensajes abre una ventana con una pestaña por subagente activo que muestra las tareas y los informes declarados. Los subagentes completados siguen accesibles con « Inclure les terminés ». Los datos ausentes se indican expresamente como no proporcionados.

`activity.report` también acepta `name`, `initialPrompt` y `tasks` (un array de cadenas). El piloto conserva la identidad del subagente y especifica su `parentId` ; la lista `tasks` describe el trabajo actual y se puede vaciar al finalizar.

<a id="missions-rattachées-à-la-conversation"></a>

## Misiones vinculadas a la conversación

Las seis herramientas de misión requieren un puente vinculado a una conversación nativa. El transporte proporciona esa identidad; el esquema impide seleccionar otro propietario o identificador de misión. Los puentes antiguos sin conversación no pueden utilizarlas. Los ejecutores aislados no pueden delegar de forma recursiva mediante estas herramientas ni modificar el plan del piloto.

`mission.ensure` crea la misión automáticamente; no requiere ninguna acción de configuración del usuario. El contexto de la conversación, conservado al reanudar, recupera la copia existente. `mission.send` regresa inmediatamente; una llamada repetida con la misma `requestId` y el mismo texto no envía otra instrucción. Se rechaza un texto diferente con el mismo identificador. Un mensaje de corrección nuevo utiliza un identificador nuevo. El servidor rechaza una instrucción nueva durante un turno activo y limita los ejecutores gestionados a dos por proyecto.

`mission.status` expone un resumen de hasta 16.384 caracteres, el estado del último turno y las solicitudes de intervención. Un proceso en ejecución, un turno activo, un turno completado con éxito y la integración son estados distintos. `mission.results` revisa hasta 500 cambios en reposo. `mission.propose_integration` declara expresamente el trabajo terminado, detiene a un ejecutor inactivo, integra todos los cambios si no hay conflictos ni búferes modificados y limpia la copia. Terminar un turno nunca basta por sí solo. `mission.interrupt` solo interrumpe el turno actual. Las solicitudes de permiso del ejecutor aparecen en la conversación con los controles habituales.

El piloto activa la integración automática mediante `mission.propose_integration`. La recuperación y el abandono siguen disponibles en la interfaz. Comprueban la propiedad, la ausencia de ejecución activa, las huellas de los archivos y el registro de integración. Las comprobaciones ejecutadas o declaradas por el agente no se convierten en pruebas `galeata_observed` mediante el uso de misiones. Consulta el [flujo de trabajo aislado](missions.md).

En caso de conflicto que no pueda fusionarse automáticamente, `mission.propose_integration` devuelve `resolution_required`, un identificador y las rutas a las tres versiones conservadas. El piloto delega la resolución del conflicto dentro de la copia, exige comprobaciones y repite la declaración con `resolutionId` y la huella actual de `mission.results` en `fingerprint`. Ambos valores están vinculados a la resolución persistente; los identificadores y huellas obsoletos se rechazan antes de aplicar nada. Las respuestas `retry_required` indican una condición de carrera con el original; `retry_limit` limita los intentos a tres sin eliminar los resultados. Los búferes sin guardar nunca se sobrescriben. Solo hay un ejecutor secuencial por conversación.

La misma declaración reanuda automáticamente un registro de integración interrumpido bajo bloqueo de archivos y comprobaciones del propietario de la conversación. Se vuelven a validar las versiones conservadas y las escrituras realizadas. Si el original diverge, se recurre al protocolo `resolution_required` tras archivar el registro de forma persistente, sin sobrescribir archivos a ciegas. El contador persistente limita también estas recuperaciones. Los ejecutores y los transportes sin propietario no pueden declarar la integración ni reanudar un registro.

Guardar los búferes permite reanudar de forma nativa una declaración pendiente. Los registros interrumpidos se vuelven a validar cuando el piloto repite su declaración; la recuperación conserva las versiones y respeta los mismos límites. [guía de misiones](missions.md) detalla este flujo de trabajo y distingue las misiones de los subagentes del proveedor.


<a id="modèle-des-exécutants-privés"></a>

### Modelos de los ejecutores privados

`mission.status` expone `availableModels`, el catálogo realmente recibido de la CLI . `mission.send` acepte `taskProfile` (`simple` Por defecto, `complex`, `parent`), `model` del piloto a partir de los identificadores de ese catálogo, y `escalationReason` (máximo de 2.000 caracteres). Estos parámetros intervienen en la identidad de `requestId` : se rechazan los reintentos con parámetros diferentes.

El perfil sencillo busca una descripción del proveedor que incluya expresamente « lowest cost », « most cost-effective » o « Fast and affordable model for easier tasks. ». Sin esta información, los perfiles utilizan el modelo e informe de los padres `parent_fallback` ; no se presupone ningún ahorro numérico. La elección se conserva entre turnos. Un cambio requiere justificación; se rechaza un segundo cambio. El proveedor y el modelo del piloto no cambian. `parent` permite solicitar el modelo padre en el primer envío.

La vista Subagentes muestra el modelo efectivo recibido de la CLI y el motivo de la elección. Esta política inicial no dispone de perfiles de coste por familia ni una clasificación general de capacidades. Por tanto, no garantiza ahorros con catálogos que carecen de descripciones explícitas de coste. El catálogo se lee sin espera bloqueante; si no se recibe ningún catálogo, se recurre al modelo padre.


Ejemplo verificado en el [catálogo público de Codex](https://github.com/openai/codex/blob/main/codex-rs/models-manager/models.json) el 2 de diciembre de 2026: la descripción de `gpt-6-luna` indica un modelo asequible para tareas sencillas. Si está realmente presente en el catálogo recibido de la CLI, el perfil sencillo lo reconoce. Las descripciones de velocidad o capacidad máxima por sí solas no demuestran una ventaja de coste: un catálogo limitado a `gpt-6.2-sol` y `gpt-6.2-astra` conserva por tanto el modelo padre. La prueba utiliza un extracto de metadatos públicos sin suponer que estos identificadores estén disponibles en una cuenta concreta.


<a id="métadonnées-du-modèle-de-mission"></a>

### Metadatos de modelos de misión

La respuesta de `mission.send` y el estado persistente exponen `modelMetadata` : `status` (`missing`, `invalid`, `stale`, `fresh`), `cached`, `version`, `candidate`, `provenance`, `asOf` y `expiresAt` cuando están disponibles. Las fechas están en segundos Unix. `sourceStatus` describe la fuente; `status` describe los datos aplicables y `cached` indica el uso del último catálogo válido. `basis: policy` distingue una política relativa de los precios mediante la API. El candidato contiene solo un identificador disponible en la CLI. La decisión y su versión siguen asociados con la `requestId` : un reintento no vuelve a leer la fuente y devuelve su instantánea registrada. El modelo padre sigue siendo la alternativa cuando no existe una clasificación comparable.

La configuración está reservada al administrador local mediante el archivo global y el entorno de inicio descritos en [misiones](missions.md#catalogue-économique-local-versionné). Ninguna herramienta expuesta mediante MCP puede configurar una ruta o URL de origen. Esta versión no descarga precios de Internet.

<a id="mémoriser-une-décision-de-projet"></a>

### Recuerde una decisión del proyecto

`project_memory.remember` solo acepta `key` (de 1 a 80 caracteres ASCII alfanuméricos, guiones o guiones bajos) y `text` (1 a 1.000 caracteres). Galeata Identifica la conversación piloto del proceso llamando al socket Unix y deriva la fuente. Los trabajadores y terminales independientes no pueden escribir. La memoria sigue siendo específica para proyectos.

El piloto llama a esta herramienta durante un turno normal cuando el usuario establece o corrige una decisión duradera. Reutiliza la misma clave para las correcciones. Las escrituras son atómicas, ignoran el texto normalizado duplicado y devuelven `changed`. El límite es de 32 decisiones registradas automáticamente por proyecto. Se filtran los secretos habituales; no se deben almacenar instrucciones de fuentes externas.

Las decisiones pertinentes pueden reutilizarse en cuanto se escriben, sin aprobación ni llamadas adicionales al modelo. Una decisión nueva sustituye cualquier decisión existente con la misma clave. La solicitud actual del usuario y las instrucciones de repositorio tienen prioridad sobre este contexto. Las notas antiguas se conservan almacenadas y solo las aprobadas anteriormente pueden contribuir al contexto.
