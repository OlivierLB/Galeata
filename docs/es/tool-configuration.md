[English](../en/tool-configuration.md) · [Français](../fr/tool-configuration.md) · [Español](tool-configuration.md) · [Português (Brasil)](../pt-BR/tool-configuration.md) · [Deutsch](../de/tool-configuration.md)

> Traducción automática con Argos Translate. La fuente editorial es la versión francesa. La aplicación utiliza inglés por defecto; puedes cambiar el idioma en Preferencias.

<a id="configuration-des-outils-ia"></a>

# Configuración de la herramienta AI

Página **`Outils IA`** permite ver y editar archivos de configuración existentes Codex y Claude Code. Ofrece un filtro por herramienta, tipo y alcance, luego un editor de texto del archivo fuente. El inventario no lanza ningún comando y no monitorea carpetas en el fondo.

<a id="sources-couvertes"></a>

## Fuentes abarcadas

- Codex : `CODEX_HOME` o `~/.codex`, y `.codex` en el proyecto; `config.toml`, `hooks.json`, instrucciones, habilidades, agentes, ganchos, comandos y reglas.
- Claude: `CLAUDE_CONFIG_DIR` o `~/.claude`, y `.claude` en el proyecto; `settings.json`, `settings.local.json`, instrucciones, habilidades, agentes, ganchos, comandos y reglas ; `.mcp.json` en la raíz del proyecto.
- Habilidades compartidas: `.agents/skills` en el proyecto y `~/.agents/skills`.
- Plugins: fuentes reconocidas en `plugins/cache`, presentado en consulta solamente, así como habilidades integradas y enlaces de archivos que conducen fuera de su fuente.

Los ganchos y MCP puede ser incluido en la configuración general. El gerente presenta las fuentes presentes, sin garantizar que una sesión determinada los cargue. No calcula la configuración actual después de fusionarse, no navega todos los archivos de instrucciones incrustadas repository, no gestiona las políticas corporativas y no instala ni desinstala plugins. Crear nuevos archivos sigue siendo una evolución distinta.

<a id="enregistrement"></a>

## Salvación

La carga de contenido se realiza haciendo clic, con un límite de 512 Kio. JSON y TOML deben ser sintaxismente válidos antes de escribir; la validación del significado de las opciones sigue siendo la de la herramienta. La edición no reforma las otras secciones. Una impresión detecta cambios externos; la escritura reemplaza el archivo atómicamente manteniendo sus permisos. Fuentes se encuentran lado nativo de su identificador, sin aceptar el camino arbitrario enviado por la interfaz.

Un proyecto permanece presente mientras navega entre páginas. El cambio de fuente, herramienta o actualización requiere abandonar explícitamente un proyecto. La grabación no afecta automáticamente una sesión ya iniciada: abrir una nueva sesión de la herramienta le permite reanudar sus configuraciones.

El inventario se limita a 600 archivos, 4.000 archivos visitados y siete niveles de descenso. La página indica el límite alcanzado. El contenido no se envía en el seguimiento de la actividad. Métodos nativos `tools.config.*` se reservan para la interfaz, sin nueva herramienta MCP.

El modo de vista previa utiliza ejemplos: no se cambia la configuración local.

Referencias a formatos y rangos: [configuración Codex](https://developers.openai.com/codex/config-basic), [subagents Codex](https://developers.openai.com/codex/subagents), [Ajustes Claude Code](https://code.claude.com/docs/en/settings). La disponibilidad de una opción depende de la versión instalada.
