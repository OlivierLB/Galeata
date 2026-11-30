[English](../en/mcp.md) · [Français](../fr/mcp.md) · [Español](mcp.md) · [Português (Brasil)](../pt-BR/mcp.md) · [Deutsch](../de/mcp.md)

> Traducción automática con Argos Translate. La fuente editorial es la versión francesa. La aplicación utiliza inglés por defecto; puedes cambiar el idioma en Preferencias.

<a id="mcp-interne"></a>

# MCP Internos

<a id="connexion"></a>

## Conexión

El binario `galeata-mcp` habla JSON-RPC MCP en stdin/stdout, con un mensaje JSON por línea. Envía llamadas a la toma Unix del proceso Galeata. Los diagnósticos van en stderr.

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

La configuración real es visible en las preferencias. Agentes lanzados desde entonces Galeata recibir su configuración de argumentos: `-c mcp_servers.galeata…` para Codex, `--mcp-config` para Claude CodeNo se reescriben las configuraciones mundiales de los usuarios. Una sesión lanzada antes de reiniciar debe ser reiniciada desde el IDE para recibir el nuevo socket.

El socket está en un directorio de moda `0700` y tiene el modo `0600`Una puerta de entrada está vinculada al identificador del proyecto. Se niega a llamar si el archivo activo ha cambiado. El IDE prohíbe el cambio de proyecto mientras las terminales sigan en curso.

<a id="contrat-initial"></a>

## Contrato inicial

| Herramienta                    | Argumentos esenciales                                               | Resultado                                             |
| ------------------------ | ------------------------------------------------------------------ | ---------------------------------------------------- |
| `checks.status` | Ninguno | Controles, declaraciones e indicadores existentes `stale` |
| `checks.output` | `id`, `checkId` | Producción limitada de un control existente |
| `activity.list` | `limit?`, `offset?`, `kind?`, `sessionId?` | `items`, `nextOffset`, limitado a la conversación |
| `session.get_handoff` | `sessionId?` | Último handoff conversación o `null` |
| `editor.get_context` | `includeContent?` | Contexto o contexto compartido `shared: false` |
| `plan.patch` | `revision`, `operations`, `objective?`, `document?` | Plan de modificación atómica |
| `activity.claim_files` | `sessionId`, `paths`, `ttlSeconds?`, `claimId?` | Identificación de reserva temporal y renovación |
| `activity.release_files` | `sessionId`, `paths`, `claimId` | Lanzamiento de archivos de esta reserva |
| `activity.list_claims` | Ninguno | Reservas activas del proyecto, sin ID de liberación |
| `code.symbols` | `path`, `query?` | símbolos de archivo, o búsqueda en proyecto con `query` |
| `code.definition` | `path`, `line`, `column` | Definiciones en el proyecto |
| `code.references` | `path`, `line`, `column`, `includeDeclaration?` | Referencias en el proyecto |
| `code.diagnostics` | `path` | Diagnostico instantáneo disponible |
| `workspace.search_files` | `query`, `offset?`                                                 | `items`, `nextOffset`                                |
| `workspace.search_text`  | `query`, `offset?`                                                 | Archivo, línea, texto y página siguiente              |
| `workspace.get_context`  | Ninguno                                                              | Proyecto, Git, plan, AGENTS.md / CLAUDE.md en la raíz |
| `git.get_status`         | Ninguno                                                              | Cambios locales y locales                        |
| `git.get_diff`           | `path`, `staged?`                                                  | Versiones originales/modificadas y parche                 |
| `plan.get`               | Ninguno                                                              | Objetivo, medidas y revisión                         |
| `plan.update_step`       | `revision`, `id`, `status`, `note?`                                | Nuevo plan                                         |
| `plan.set`               | `revision`, `objective`, `steps`, `document?`                      | Nuevo plan (los pasos sin cambios mantienen su estado)   |
| `plan.propose_change`    | `revision`, `reason`, `objective`, `steps`                         | Propuesta que se examinará en la actividad               |
| `activity.report`        | `message`, `sessionId`, `status`, `parentId?`, `files?`, `stepId?` | Fecha de celebración                                       |
| `verification.record`    | `message`, `command`, `exitCode`, `stepId?`, `sessionId?`          | Informe declarado                                      |
| `session.save_handoff`   | `message`, `sessionId`, `nextAction`, `stepId?`                    | Transición continuada                                  |
| `ui.open_file`           | `path`, `line?`                                                    | Solicitud de visualización                                  |
| `ui.show_diff`           | `path`, `staged?`                                                  | Solicitud de visualización                                  |

Los estados del escenario son `pending`, `in_progress`, `blocked`, `done`Estado de actividad `running`, `blocked`, `done`. Usos de la investigación `rg` y uso de lecturas de Git `git`, con argumentos estructurados y ejecución limitada. Herramientas `code.*` puede iniciar los servidores de idiomas permitidos en las preferencias del proyecto. No hay ninguna herramienta para push Git, escritura directa de archivos, lanzamiento terminal o acceso al maletero tokens. Los límites se detallan [guía de seguridad](security.md) y flujos de datos [Política de privacidad](privacy.md).

<a id="annotations-des-outils"></a>

### Anotaciones de herramientas

Cada herramienta declara explícitamente los cuatro booleanos de los [especificación MCP](https://modelcontextprotocol.io/specification/2025-06-18/schema#toolannotations) :

| Herramientas | `readOnlyHint` | `destructiveHint` | `idempotentHint` | `openWorldHint` |
| --- | --- | --- | --- | --- |
| `workspace.search_files`, `workspace.search_text`, `workspace.get_context`, `git.get_status`, `git.get_diff`, `plan.get`, `checks.status`, `checks.output`, `activity.list`, `session.get_handoff`, `editor.get_context`, `activity.list_claims` | `true` | `false` | `true` | `false` |
| `plan.set`, `plan.update_step`, `plan.patch`, `activity.claim_files`, `activity.release_files` | `false` | `true` | `false` | `false` |
| `plan.propose_change`, `activity.report`, `verification.record`, `session.save_handoff`, `ui.open_file`, `ui.show_diff` | `false` | `false` | `false` | `false` |
| `code.symbols`, `code.definition`, `code.references`, `code.diagnostics` | `false` | `false` | `false` | `true` |

Los cambios en el plan y las reservas pueden sustituir los datos existentes. Otras entradas añaden un evento o solicitan una pantalla. Las herramientas semánticas pueden iniciar un proceso configurado y transmitir un documento a él, por lo que no se anuncian como lecturas libres de efectos o como un entorno cerrado. Estas anotaciones describen los efectos; los controles de acceso siguen siendo aplicados por el servidor.

<a id="contrôles-activités-et-reprise"></a>

## Controles, actividades y recuperación

`checks.status` y `checks.output` consultar sólo controles ya lanzados desde el EID. Las últimas ocho ejecuciones están disponibles; las salidas conservadas se limitan a 16 Kio por control. `stale` indica que un cambio de proyecto o reinicio hace que el resultado de precontexto actual. Estas herramientas no crean evidencia `galeata_observed` y no ejecutar un comando. Una salida puede contener los textos producidos por su programa: el cliente MCP y su proveedor puede acceder a él.

`activity.list` filtrar la conversación antes de la paginación: 20 eventos predeterminados, 50 máximo, respuesta limitada a 256 Kio. `nextOffset` permite seguir leyendo. Para los grandes eventos del plan, `data.truncated: true` reemplaza los detalles; consulta `plan.get` para el plan actual. `session.get_handoff` buscar directamente el último paso, aunque desde entonces se han registrado más de 100 eventos. No está leyendo otra conversación. Los puentes antiguos sin conversación sólo consultan el contexto histórico del proyecto.

<a id="partager-le-contexte-éditeur"></a>

## Share Editor Context

In **Preferencias → General →**, activa « Partager le contexte éditeur avec les agents » para el proyecto actual. Esta opción está deshabilitada por defecto, almacenada localmente y reservada para la interfaz. El MCP no puede activarse.

`editor.get_context` Devuelve el archivo activo, metadatos de amortiguación y el rango seleccionado. Con `includeContent: true`También incluye el texto de los búferes y la selección, incluyendo cambios no registrados. No se publican más de 20 buffers, con prioridad al archivo activo y luego a los archivos modificados: 16.000 unidades UTF-16 por buffer, 32.000 en total y 4.000 en selección. `truncated` reporta los límites alcanzados. Backend rechaza publicaciones superiores a 256 Kio y carreteras fuera del proyecto. Sin publicación durante 30 segundos, la respuesta indica `available: false` ; Un refresco ocurre cada 10 segundos y después de los cambios del editor. El contenido no se registra en SQLiteDesactivar el backend instantáneo.

<a id="modifier-le-plan-sans-le-renvoyer-entièrement"></a>

## Modificar el plan sin devolverlo por completo

`plan.patch` acepta de 1 a 100 operaciones, aplicadas en su orden:

- `add` : `id`, `title`, posiblemente `status`, `note`, `beforeId`.
- `update` : `id`, luego campos `title`, `status` o `note` que se enmendará.
- `move` : `id`con `beforeId` insertar antes de otro paso; colocar al final.
- `remove` : `id` Borrar explícitamente, incluyendo un paso completo si se desea.

```json
{"revision":5,"operations":[{"op":"add","id":"tests","title":"Vérifier le correctif"},{"op":"update","id":"lecture","status":"done"},{"op":"move","id":"tests","beforeId":"livraison"}]}
```

Se mantienen los campos no objetivos e históricos de los otros pasos. Una operación inválida cancela todo el lote, sin evento añadido o revisión consumida. Una revisión obsoleta produce `REVISION_CONFLICT` ; Léelo de nuevo antes de intentarlo de nuevo.

<a id="réserver-des-fichiers-entre-agents"></a>

## Archivos de reserva entre agentes

`activity.claim_files` reservas 1 a 100 rutas de archivos, existentes o que se crearán en una carpeta existente. La duración es de 900 segundos por defecto, entre 30 y 3.600 segundos. La adquisición del lote es atómica; un conflicto regresa `FILE_CLAIM_CONFLICT` sin reserva parcial. Los caminos están estandarizados para detectar también alias por enlace simbólico.

Sigue. `claimId` despedido. Pásalo con el mismo `sessionId` permite renovar o extender la reserva en la misma conversación. `activity.release_files` exige estos dos identificadores y los caminos a ser liberados. Los ID de liberación no están expuestos por `activity.list_claims`. Un máximo de 500 archivos se reservan por proyecto; las reservas caducadas dejan de bloquear a otros agentes y se limpian en la próxima transferencia. Quedan cerrados para mantener su duración restante.

Reservas **cooperativas** Informan de una colisión entre agentes, sin bloquear los scripts del terminal o editor. La lista cubre todas las conversaciones del proyecto y contiene caminos, sesiones de propiedad y fechas de expiración. No contiene mensajes ni handoffs otras conversaciones.

<a id="navigation-sémantique"></a>

## Navegación semántica

Habilitación por separado « Autoriser la navigation sémantique des agents » en preferencias de proyectos. Los servidores locales deben instalarse y su configuración sigue siendo la del editor. El cliente MCP no selecciona un argumento ejecutable, de proceso, o método LSP Arbitrario. Los procesos configurados siguen siendo programas de confianza con su propio acceso, incluyendo la red.

Las cuatro herramientas `code.*` sesiones de uso LSP separados de los del editor. Leen el archivo en el disco, o un buffer compartido completo cuando esté disponible; `source` indicaciones `disk` o `editor`Un búfer truncado no se utiliza para el análisis. Las filas de entrada y columnas comienzan en 1, las columnas siguen UTF-16; las playas de salida mantienen las convenciones LSPDe 0. Los resultados están estandarizados, limitados a 200 artículos y archivos de proyectos. `truncated` Informe un límite alcanzado. Las respuestas del servidor y los campos de texto son limitados.

El diagnóstico es una instantánea asincrónica (`snapshot: true`) : una lista vacía no prueba que el servidor ha completado su análisis. La autorización semántica desactiva servidores dedicados a MCP. Ninguna de estas herramientas aplica un cambio, renombre o acción de código.

<a id="cohérence"></a>

## Coherencia

Leer `plan.get` antes de cambiar un paso. Pase la revisión de la lectura `plan.update_step`. Una desviación produce un error `REVISION_CONFLICT` ; Leer y reconciliarse antes de intentarlo de nuevo. No intente de nuevo con una revisión conjeturada.

Agentes lanzados desde entonces Galeata recibir instrucciones (`--append-system-prompt` para Claude Code, `developerInstructions` para Codex) : mantener el plan actualizado sin ser preguntado, con `plan.set` cada nueva tarea o cambio de objetivo (y plan de marcado detallado en `document`), entonces `plan.update_step` al principio y al final de cada etapa. Estas herramientas se autorizan automáticamente (`--allowedTools mcp__galeata` ; Codex : `mcp_servers.galeata.default_tools_approval_mode="approve"`). Un plan tomado de la historia de una conversación `tracked: false` y `proposedAt` : su progreso no ha sido seguido, y el agente adoptado debe indicar el estado real de los pasos en su próximo mensaje. El primer cambio de estado real elimina este marcador. `plan.propose_change` permanece disponible para presentar un cambio de validación. Su aceptación utiliza su revisión básica: si el plan ha evolucionado mientras tanto, se necesita una propuesta actualizada. La actualización del plan y su evento histórico están escritos en la misma transacción SQLite.

`verification.record` siempre produce un informe `agent_reported`. No puede certificar un rendimiento observado por GaleataSituación `done` es una declaración del autor, independiente de los cheques.

<a id="limites-de-transport"></a>

## Límites de transporte

Negociación de versiones `2024-11-05`, `2025-03-26`, `2025-06-18`. Herramientas solamente: sin recursos, rápido, transmisión de HTTP o suscripciones MCP en primera versión. La compatibilidad con las versiones exactas del cliente queda por probar.

Mensajes de entrada limitados a 1 Mio, respuestas de puerta a 4 Mio, eventos a 128 Kio, búsquedas a 200 resultados por página. El servidor acepta hasta 16 conexiones simultáneas. No se contestan las notificaciones sin identificación. Errores de ejecución de herramientas usan `isError: true`.

<a id="plans-par-conversation"></a>

### Planes por conversación

Agentes lanzados en Galeata recibir un puente MCP relacionado con su conversación (`--conversation`). Las llamadas del plan se resuelven en el lado del servidor a este contexto, independientemente de la pestaña mostrada. El plan se mantiene en la reanudación con el identificador de sesión del proveedor. Las viejas puertas sin contexto mantienen el plan histórico del proyecto, sin copiarlo en las nuevas conversaciones.

La lista de verificación evoluciona después de cada mensaje: añadiendo nuevas tareas sin duplicados, preservando tareas completas, reabrindo correcciones y progresando declarados durante el trabajo. Una casilla de verificación sigue siendo una declaración de progreso.

<a id="suivi-des-sous-agents"></a>

### Seguimiento subagents

Las declaraciones recibidas a través de una puerta de conversación llevan una `conversationScope` añadido por Galeata. `activity.list` lado de interfaz se puede filtrar por `conversationId` ; esta identidad se resuelve en el lado servidor hacia el contexto persistente de la conversación. Las declaraciones anteriores sin contexto no se atribuyen arbitrariamente a una conversación.

Eventos normalizados `toolInput` mantener los argumentos de las delegaciones para mostrar las instrucciones completas originales. El pie del campo del mensaje abre una ventana con una pestaña subagente activa, sus tareas declaradas y la presentación de informes. Los acabados siguen siendo accesibles « Inclure les terminés ». Los datos faltantes no se transmiten.

`activity.report` también acepta `name`, `initialPrompt` y `tasks` (Tabla de textos). El piloto conserva la identidad del subagente e indica su `parentId` ; la lista `tasks` describe su trabajo en progreso y puede ser vaciado al final.
