[English](../en/README.md) · [Français](../fr/README.md) · [Español](README.md) · [Português (Brasil)](../pt-BR/README.md) · [Deutsch](../de/README.md)

> Traducción automática con Argos Translate. La fuente editorial es la versión francesa. La aplicación utiliza inglés por defecto; puedes cambiar el idioma en Preferencias.

<a id="galeata"></a>

# Galeata

Un IDE local para Claude Code y Codex. Delega tareas en copias privadas del proyecto e integra los cambios sin sobrescribir las ediciones sin guardar ni las modificaciones en conflicto.

**Liberación `0.2.0`. Linux x86_Sólo 64.** La compilación, las pruebas y el paquete Debian están validados en CI. Aún hay que verificar las pruebas interactivas y las conexiones a las cuentas; consulta [Estado de verificación](validation.md).

La interfaz se muestra en inglés de forma predeterminada. En Preferencias se puede elegir francés, español, portugués de Brasil y alemán, así como excepciones de idioma por ámbito. El README y el wiki muestran primero la documentación en inglés, con enlaces a la versión francesa.

Paquetes y notas de lanzamiento se publican en el [página de lanzamiento `0.2.0`](https://github.com/OlivierLB/Galeata/releases/tag/v0.2.0) cuando finaliza correctamente el flujo de publicación.

La versión `0.2.0` añade misiones locales en copias privadas, con integración explícita por el piloto, memoria del proyecto, vista previa de Markdown y una conversación compartida entre agentes. Las misiones conservan los archivos grandes existentes que no han cambiado. El sitio público ofrece documentación en cinco idiomas.

<a id="documentation"></a>

## Documentación

- [Instala Galeata](installation.md)
- [Desarrollo y compilación](development.md)
- [Editor](editor.md)
- [Git](git.md)
- [Configuración de AI](tool-configuration.md)
- [Pruebas y cheques](checks.md)
- [Misiones locales](missions.md)
- [Contrato MCP](mcp.md)
- [Estado de verificación](validation.md)
- [Mascotas](mascot.md)
- [Relé de informes de fallos](crash-relay.md)
- [Recuperación de pantalla negra y pantalla](webview-recovery.md)
- [Mantenimiento de dependencias](dependabot.md)
- [Gentileza](contributing.md)
- [Seguridad](security.md)
- [Política de privacidad](privacy.md)
- [Traducción de documentación](translation.md)
- [Sitio web público y publicación automática](publication.md)

<a id="fonctions-de-cette-version"></a>

## Características en esta versión

- Carpetas, árbol de archivos progresivo, pestañas, editor Monaco y búsqueda paginada con ripgrep.
- Páginas específicas de Archivos, Búsqueda, Git y Agentes: inicio de archivos, resultados agrupados con vista previa y vista general de Git con visor de diferencias.
- Crear archivos y carpetas, cambiar nombres y eliminar archivos, detectar cambios externos y evitar sobrescrituras silenciosas.
- Terminal PTY con el shell local y varias pestañas que se mantienen mientras la aplicación sigue abierta.
- Diferencias del árbol de trabajo y del área de preparación, staging, retirar del área de preparación, commit, branches, worktrees, fetch, pull con fast-forward y push.
- [Simplified Git Management](git.md) desde la branch en la esquina inferior izquierda: branches locales y remotas: cambiar de rama, fusionar, resolver y cancelar conflictos de fusión, stash y primero push.
- Plan SQLite con historial transaccional, revisiones, pasos, bloqueos y propuestas de cambios de alcance.
- Iniciar y reanudar Codex / Claude Code ; detectar las sesiones locales asociadas a la carpeta.
- Selección de modelo por conversación de AI, entre los modelos devueltos por la CLI del proveedor. La elección se aplica al siguiente mensaje, una vez terminado el turno actual.
- Campo de redacción de Agentes: `/` abre los comandos, `@` busca archivos del proyecto y `$` busca skills instaladas. Las referencias se insertan en el borrador para revisarlas antes de enviar. Una skill se invoca mediante una instrucción explícita con su ruta `SKILL.md`.
- Modo de Plan para Claude y Codex (modo de colaboración nativo de Codex, aplicado en el siguiente turno). `Maj+Tab` recorre los modos; `Ctrl+Alt+P` alterna entre Plan y Auto. `/compact` o el « Contexte » utiliza la compactación nativa cuando la conversación está inactiva.
- En el compositor: `Ctrl+Alt+F` archivos, `Ctrl+Alt+S` habilidades, `Ctrl+Alt+C` compactación y `Ctrl+Alt+/` comandos. Usa las flechas para recorrer las sugerencias, Intro para seleccionar y Esc para cerrar; `Maj+Entrée` inserta una nueva línea.
- `Tab` pone en cola el borrador de la conversación, tanto para Codex como para Claude. Los mensajes se envían uno a uno cuando termina el turno anterior, incluso en otra pestaña. Si el agente está inactivo, el primer mensaje se envía de inmediato. Las solicitudes de permiso o preguntas pendientes impiden el envío. Un fallo o una interrupción pausa la cola. Puedes reanudarla o retirar un mensaje. `Entrée` sigue enviando de inmediato. La cola permanece en memoria mientras la conversación está abierta.
- [Mascotas de tortuga](mascot.md) animada al pie de la barra de navegación: reflexión, escritura, herramientas, espera y celebraciones, con pausa y compatibilidad con movimiento reducido.
- Button « Texte uniquement » para ocultar o mostrar comandos, herramientas y razonamientos. La elección se guarda y las solicitudes de permiso siguen accesibles.
- MCP : consultar comprobaciones y transferencias, compartir el contexto del editor con autorización, realizar operaciones específicas en el plan, reservar archivos de forma cooperativa y utilizar la navegación semántica autorizada por proyecto. Consulta el [contrato MCP](mcp.md).
- Actividad y subagentes declarados mediante MCP ; metadatos históricos cuando estén disponibles; transferencias y aviso de archivos reclamados por varios agentes.
- Restaurar archivos abiertos, abrir la paleta con `Ctrl P`, guardar con `Ctrl S`y alternar el panel de terminal con Ctrl y la tecla de acento grave.

Que se declare un paso terminado no significa que se hayan superado sus pruebas. Las comprobaciones declaradas por el agente conservan la procedencia `agent_reported`. El estado del agente es una declaración fechada, no una deducción de la salida del terminal.

<a id="architecture"></a>

## Arquitectura

```text
React / TypeScript ── commandes Tauri ──┐
                                      ├── services Rust ── fichiers / Git / SQLite / PTY
Codex / Claude ── MCP stdio ── socket ──┘
```

El proceso de escritorio es la fuente de verdad. `galeata-mcp` es un puente de transporte a ese proceso. No crea una segunda base de datos ni mantiene otro índice de archivos. Consulta [el contrato MCP](mcp.md).

Los comandos del sistema reciben argumentos estructurados sin concatenarlos en un shell. Las búsquedas y los comandos tienen límites de duración y tamaño de salida. Las operaciones Git remotas utilizan tu autenticación Git existente. Las conexiones a API use a token reservado para ese fin, almacenado en el llavero del sistema.

Los datos del IDE se guardan en el directorio de datos de la aplicación Tauri en Linux, normalmente `$XDG_DATA_HOME/dev.olivierlb.galeata` o `~/.local/share/dev.olivierlb.galeata`. No se envía ningún contenido de sesión a un servicio Galeata. Utilizar un proveedor de AI mantiene las políticas de red y privacidad de ese proveedor.

<a id="limites-actuelles"></a>

## Limitaciones actuales

- Integración inicial con las CLI Codex y Claude Code ; los formatos de sesiones locales pueden cambiar. La compatibilidad con versiones concretas aún requiere validación nativa.
- Detección limitada: se recopilan hasta 5.000 archivos de sesión, se analizan 3.000 y se devuelven 100 sesiones. Se examinan los primeros y últimos 64 KiB de cada archivo. Algunos resúmenes pueden no estar disponibles.
- Archivos UTF-8 de hasta 2 MiB. Se indican los archivos binarios y otras codificaciones.
- No LSP con compatibilidad completa, depurador, extensiones de VS Code, alojamiento de agentes ni sincronización en la nube en esta versión.
- Los agentes pueden no informar de su actividad. El MCP no garantiza una observación completa. La salida del terminal sigue disponible.
- Los procesos no se restauran al cerrar la aplicación. Todavía se pueden reanudar las sesiones con las herramientas compatibles.
- Las listas remotas están limitadas a 50 PR/MR, 100 archivos y 100 resultados de CI ; la paginación remota y las revisiones con escritura quedan pendientes.
- Los conflictos de Git se gestionan en el editor o el terminal. No se activa ninguna fusión Git automática.
- Se requiere un almacén de credenciales Secret Service operativo para los tokens of API. No existe almacenamiento alternativo en texto plano.

Los presupuestos de rendimiento del plan son objetivos, no resultados medidos. Las mediciones en un repositorio de 50.000 archivos y las pruebas interactivas de integración siguen pendientes.

<a id="identité"></a>

## Identidad

Logo original proporcionado por OlivierLB, conservado en `public/galeata-logo.svg`. Los iconos de Linux derivan de su símbolo. Paleta: azul medianoche `#19254B` and lavender `#BFA9F6`.

<a id="licence-et-contributions"></a>

## Licencia y contribuciones

Galeata se distribuye en [PolyForm Shield 1.0.0](../../LICENSE). Su código fuente está disponible. La licencia no está aprobada por la OSI como licencia de código abierto.

Puedes usar Galeata, incluso con fines profesionales, modificarlo y contribuir al proyecto. La licencia prohíbe ofrecer un producto competidor, incluso gratuito, según las condiciones y excepciones de su texto oficial. No prohíbe todos los forks ni obliga a contribuir los cambios.

Se aceptan las solicitudes de contribuciones: véase [CONTRIBUCIÓN.md](contributing.md). Prevalece el texto oficial de la licencia; este resumen no lo modifica. Las dependencias y recursos de terceros conservan sus respectivas licencias.
