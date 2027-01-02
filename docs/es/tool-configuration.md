[English](../en/tool-configuration.md) · [Français](../fr/tool-configuration.md) · [Español](tool-configuration.md) · [Português (Brasil)](../pt-BR/tool-configuration.md) · [Deutsch](../de/tool-configuration.md)

> Traducción automática con Argos Translate. La fuente editorial es la versión francesa. La aplicación utiliza inglés por defecto; puedes cambiar el idioma en Preferencias.

<a id="configuration-des-outils-ia"></a>

# Configuración de AI

Página **`Outils IA`** permite consultar y editar los archivos de configuración existentes de Codex y Claude Code. Ofrece filtros por herramienta, tipo y ámbito, y un editor de texto para el archivo fuente. La recopilación del inventario no ejecuta comandos ni supervisa directorios en segundo plano.

<a id="sources-couvertes"></a>

## Fuentes abarcadas

- Codex : `CODEX_HOME` o `~/.codex`, y `.codex` en el proyecto; `config.toml`, `hooks.json`, instrucciones, habilidades, agentes, ganchos, comandos y reglas.
- Claude: `CLAUDE_CONFIG_DIR` o `~/.claude`, y `.claude` en el proyecto; `settings.json`, `settings.local.json`, instrucciones, habilidades, agentes, ganchos, comandos y reglas ; `.mcp.json` en la raíz del proyecto.
- Habilidades compartidas: `.agents/skills` en el proyecto y `~/.agents/skills`.
- Plugins: fuentes reconocidas en `plugins/cache`, son de solo lectura, al igual que las habilidades integradas y los enlaces a carpetas que apuntan fuera de su origen.

Los ganchos y MCP pueden aparecer en la configuración general. El administrador enumera los orígenes existentes sin garantizar que una sesión concreta los cargue. No calcula la configuración efectiva tras la combinación ni recorre todos los archivos de instrucciones anidados del repositorio, no gestiona políticas empresariales ni instala o desinstala plugins. La creación de archivos nuevos sigue siendo una función independiente.

<a id="enregistrement"></a>

## Salvación

El contenido se carga al hacer clic, con un límite de 512 KiB. JSON y TOML deben ser sintácticamente válidos antes de guardar; la herramienta es responsable de validar el significado de las opciones. Editar no reformatea otras secciones. Una huella detecta cambios externos; el guardado sustituye el archivo de forma atómica y conserva sus permisos. Los orígenes se resuelven por identificador en el lado nativo; se rechazan las rutas arbitrarias proporcionadas por la interfaz.

Los borradores se conservan al navegar entre páginas. Cambiar de origen o herramienta, o actualizar, requiere descartar explícitamente el borrador. Guardar no cambia automáticamente una sesión existente: inicia una nueva sesión de la herramienta para utilizar la configuración actualizada.

El inventario se limita a 600 archivos, 4 000 directorios visitados y siete niveles de profundidad. La página indica cuándo se alcanza el límite. El contenido no se envía al seguimiento de actividad. Los métodos nativos `tools.config.*` están reservados a la interfaz, sin añadir una herramienta a MCP.

El modo de vista previa utiliza ejemplos; no se modifica ninguna configuración local.

Referencias de formatos y ámbitos: [configuración Codex](https://developers.openai.com/codex/config-basic), [subagentes Codex](https://developers.openai.com/codex/subagents), [Ajustes Claude Code](https://code.claude.com/docs/en/settings). La disponibilidad de una opción depende de la versión instalada.
