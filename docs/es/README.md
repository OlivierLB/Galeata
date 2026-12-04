[English](../en/README.md) · [Français](../fr/README.md) · [Español](README.md) · [Português (Brasil)](../pt-BR/README.md) · [Deutsch](../de/README.md)

> Traducción automática con Argos Translate. La fuente editorial es la versión francesa. La aplicación utiliza inglés por defecto; puedes cambiar el idioma en Preferencias.

<a id="galeata"></a>

# Galeata

Un IDE local para desarrollar con sus agentes: archivos, código, terminal, Git, plan en vivo y reanudar sesiones en el mismo espacio.

**Liberación `0.2.0`. Linux x86_Sólo 64.** El paquete de compilación, pruebas y Debian se valida en el CI. Se requieren pruebas interactivas y conexiones de cuenta; véase [Estado de verificación](validation.md).

La interfaz comienza en inglés. Las preferencias están disponibles en francés, español, portugués brasileño, alemán y excepciones de dominio. README y wiki presentan primero documentación en inglés; la versión francesa sigue siendo accesible por enlaces de idiomas.

Paquetes y notas de lanzamiento se publican en el [página de lanzamiento `0.2.0`](https://github.com/OlivierLB/Galeata/releases/tag/v0.2.0) después del exitoso gasoducto de publicación.

La versión `0.2.0` agrega misiones locales en copia privada con integración explícita por el piloto, la memoria del proyecto, la vista previa de Markdown y el hilo compartido de intercambios entre agentes. Las misiones aceptan grandes archivos preexistentes sin reescribirlos cuando no se cambian. El sitio público presenta la documentación en los cinco idiomas.

<a id="documentation"></a>

## Documentación

- [Instala Galeata](installation.md)
- [Elaboración y compilación](development.md)
- [Editor](editor.md)
- [Git](git.md)
- [Configuración de la herramienta AI](tool-configuration.md)
- [Pruebas y cheques](checks.md)
- [Misiones locales](missions.md)
- [Contrato MCP](mcp.md)
- [Estado de verificación](validation.md)
- [Mascotas](mascot.md)
- [Relés de accidentes](crash-relay.md)
- [Recuperación de pantalla negra y pantalla](webview-recovery.md)
- [Mantenimiento de dependencias](dependabot.md)
- [Gentileza](contributing.md)
- [Seguridad](security.md)
- [Política de privacidad](privacy.md)
- [Traducción de la documentación](translation.md)
- [Sitio web público y publicación automática](publication.md)

<a id="fonctions-de-cette-version"></a>

## Características en esta versión

- Carpetas, árbol progresivo, pestañas, edición de Mónaco y búsqueda de ripgrep paginado.
- Páginas dedicadas Archivos, Búsqueda, Git y Agentes: hospedaje de archivos, resultados agrupados con visión general y Vista general de Git con comparación.
- Crear archivos y carpetas, renombrar y borrar archivos; detectar cambios externos y negarse a estrellarse en silencio.
- Terminal PTY con la cáscara local; varias pestañas persistentes mientras la aplicación permanece abierta.
- Diff local e indexado, staging, sin indexar, commit, branches, worktrees, fetch, pull dentro fast-forward y push.
- [Simplified Git Management](git.md) desde entonces branch inferior izquierdo: branches local/distant, change, merger, resolution/cancellation of merger, stash y primero push.
- Plan SQLite con historia de transacción, revisión, pasos, bloqueos y propuestas para cambiar perímetro.
- Lanzamiento y reanudación de Codex / Claude Code ; descubrimiento local de sus sesiones asociadas con el archivo.
- Elección del modelo por conversación AI, entre los modelos referidos por CLI el proveedor; la elección se aplica al siguiente mensaje, después del final de la ronda actual.
- Agentes del Compositor: `/` Abre los controles, `@` buscar un archivo de proyecto y `$` Buscando una habilidad instalada. Las referencias se insertan en el borrador para releer antes de enviar. La habilidad es llamada por una instrucción explícita con su camino `SKILL.md`.
- Modo de Plan para Claude y Codex (modo nativo de colaboración) Codex, aplicado en la siguiente ronda). `Maj+Tab` Pasa por modos; `Ctrl+Alt+P` Plan alternativo y Auto. `/compact` o indicador « Contexte » usa la compactación nativa de la conversación en reposo.
- En el compositor: `Ctrl+Alt+F` archivos, `Ctrl+Alt+S` habilidades, `Ctrl+Alt+C` compactación y `Ctrl+Alt+/` órdenes. Flechas para navegar por sugerencias, Entrar para elegir y Escapar para cerrar ; `Maj+Entrée` agrega una línea.
- `Tab` colocar el borrador en la línea de conversación, Codex Como Claude. Los mensajes comienzan uno por uno después del final completo de la ronda anterior, incluso en otra pestaña; si el agente ya está en reposo, la primera parte inmediatamente. Una autorización o pregunta pendiente bloquea el envío. El fracaso o la interrupción detiene la línea; puede tomarla de vuelta o quitar un mensaje. `Entrée` Mantenga el envío inmediato. La línea permanece en memoria mientras la conversación esté abierta.
- [Mascotas de tortuga](mascot.md) animado en la parte inferior de la barra de navegación: reflexión, escritura, herramientas, espera y celebraciones, con pausa y respeto por la reducción de animaciones.
- Button « Texte uniquement » ocultar y re-display comandos, herramientas y razonamiento; la elección se almacena y las aplicaciones de autorización siguen siendo accesibles.
- MCP : consulta de controles y handoffs, contexto de editor basado en permisos, operaciones orientadas a planes, reservas de archivos cooperativos y navegación semántica autorizada por proyectos. See [contrato MCP](mcp.md).
- Actividad y subagents notificados MCP ; metadatos históricos cuando estén disponibles; handoffs y reporte de archivos reclamados por varios agentes.
- Restaurar archivos abiertos, paleta `Ctrl P`, respaldo `Ctrl S`, panel terminal con Ctrl y clave de acento serio.

Una conclusión anunciada no significa que sus pruebas hayan pasado. Los cheques reportados por un agente conservan la procedencia `agent_reported`. Un estado de agente es una declaración fechada, no una deducción del texto de la terminal.

<a id="architecture"></a>

## Arquitectura

```text
React / TypeScript ── commandes Tauri ──┐
                                      ├── services Rust ── fichiers / Git / SQLite / PTY
Codex / Claude ── MCP stdio ── socket ──┘
```

El proceso de oficina es la fuente de la verdad. `galeata-mcp` es un puente de transporte a este proceso; no crea una segunda base de datos y no gestiona otro índice de archivos. See [el contrato MCP](mcp.md).

Los comandos del sistema reciben argumentos estructurados, sin concatenación en una concha. Las búsquedas y comandos tienen una duración limitada y tamaño de salida. Las operaciones remotas de Git usan sus mecanismos de autenticación Git existentes. Conexiones API use a token separado, almacenado en system keyring.

Los datos IDE residen en el directorio de aplicaciones Linux de Tauri, normalmente `$XDG_DATA_HOME/dev.olivierlb.galeata` o `~/.local/share/dev.olivierlb.galeata`. No se envía ningún contenido de sesión a un servicio Galeata. Inicie un proveedor AI mantener la red y reglas de confidencialidad de este proveedor.

<a id="limites-actuelles"></a>

## Límites actuales

- Integración inicial con CLI Codex y Claude Code ; los formatos locales de sesión pueden evolucionar. Las versiones exactas de compatibilidad todavía necesitan ser validadas como nativas.
- Un descubrimiento limitado: 5.000 archivos de sesión recogidos, 3.000 analizados y 100 sesiones devueltas. Se examinan las ventanas primera y última de 64 kio; Es posible que algunos resúmenes no estén disponibles.
- UTF-8 archivos hasta 2 Mio. Se reportan diferentes archivos binarios y codificación.
- No LSP completa, depuradora, extensiones de código VS, hosting de agentes o sincronización de nubes en esta versión.
- Los agentes pueden no informar de su actividad. El MCP no garantiza la observación exhaustiva; las salidas terminales siguen siendo accesibles.
- No hay restauración del proceso después de la cancelación de la aplicación. Las sesiones pueden reproducirse a través de las herramientas que las apoyan.
- Las listas remotas se limitan a 50 PR/MR, 100 archivos y 100 resultados CI ; la paginación remota y las revistas de escritura quedan por añadir.
- Los conflictos de Git se tratan en el editor o terminal; no se activa la fusión automática.
- Se requiere una caja fuerte del Servicio Secreto tokens DAPI. No hay aclaración de emergencia.

Los presupuestos de ejecución del plan son objetivos, no resultados medidos. Medidas adoptadas repository Aún quedan por realizar 50.000 archivos y pruebas de integración interactiva.

<a id="identité"></a>

## Identidad

Logo original proporcionado por OlivierLB, conservado en `public/galeata-logo.svg`. Los iconos de Linux derivan de su símbolo. Paleta : noche azul `#19254B` and lavender `#BFA9F6`.

<a id="licence-et-contributions"></a>

## Licencias y contribuciones

Galeata se distribuye en [PolyForm Shield 1.0.0](../../LICENSE). Su código fuente está disponible; esta licencia no es una licencia de código abierto dentro del significado de la OSI.

Puedes usar Galeata, especialmente en su actividad profesional, modificarlo y contribuir al proyecto. La licencia prohíbe el suministro de un producto competidor en las condiciones y con las excepciones de su texto oficial, incluido un producto competidor libre. No prohíbe todos los tenedores y no exige que se devuelvan los cambios.

Se aceptan las solicitudes de contribuciones: véase [CONTRIBUCIÓN.md](contributing.md). La licencia será auténtica; este resumen no lo cambia. Las dependencias y los recursos de terceros conservan sus respectivas licencias.
