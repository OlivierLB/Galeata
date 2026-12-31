[English](../en/security.md) · [Français](../fr/security.md) · [Español](security.md) · [Português (Brasil)](../pt-BR/security.md) · [Deutsch](../de/security.md)

> Traducción automática con Argos Translate. La fuente editorial es la versión francesa. La aplicación utiliza inglés por defecto; puedes cambiar el idioma en Preferencias.

<a id="sécurité"></a>

# Seguridad

<a id="versions-prises-en-charge"></a>

## Versiones compatibles

Galeata está en desarrollo activo. Se aplican correcciones de seguridad
a la branch `main` y la última versión publicada. Las versiones anteriores
no reciben parches separados.

<a id="signaler-une-vulnérabilité"></a>

## Reporting a vulnerability

Úsalo. [informes sobre vulnerabilidad privada GitHub](https://github.com/OlivierLB/Galeata/security/advisories/new).
No publique ningún defecto o secreto en un issue o pull request público.

Indicar versión o commit, etapas reproductivas, posible impacto
y, si es necesario, un ejemplo mínimo sin identificadores o datos personales.
El encargado podrá intercambiar con usted en esta alerta privada y coordinar
publicación de la corrección. No se garantiza ningún período de respuesta.

Si un identificador ha sido expuesto, revoque inmediatamente del proveedor:
borrar archivo o archivo commit no lo suficiente para invalidar un secreto.

<a id="limites-du-mcp-interne"></a>

## Limits of MCP Internos

El MCP interior es un tóxico de servicio local y unix, vinculado a un proyecto abierto. No expone ninguna conexión API Public HTTP o OAuth. El acceso se basa en permisos de Linux: Directorio de aplicaciones `0700`, toma `0600`. Un proceso llevado a cabo bajo la misma cuenta permanece dentro de esta esfera de confianza; otro usuario con privilegios administrativos también puede eludir estos permisos.

Las herramientas publicadas y sus efectos se describen en los [contrato MCP](mcp.md). Los archivos y diffs permanecen limitados al proyecto, con la negativa de los caminos de los padres, caminos absolutos, metadatos `.git` y enlaces simbólicos emergentes del proyecto. Las herramientas de búsqueda y Git pueden lanzar `rg` y `git` con argumentos estructurados, duración limitada y salida. Las herramientas de lectura no proporcionan control arbitrario. Las herramientas de la Misión, sin embargo, lanzan un ejecutante en una copia privada y permiten al conductor activar la integración automática en el original, con protección de amortiguadores y control de versiones. Esta copia no constituye un sistema de contención de comandos o red. See [Guía de misión](missions.md) para límites y recuperación. Herramientas `code.*` también puede ejecutar servidores de lenguaje configurados por el usuario cuando el usuario ha autorizado para este proyecto; Estos procesos no están limitados por los MCP y mantener su propio acceso. El MCP no da acceso a la caja fuerte tokens.

Las herramientas del plan pueden reemplazar el objetivo, pasos o condición; las revisiones evitan que se estreche silencioso una modificación concurrente. Otras entradas añaden declaraciones o presentan un archivo en la interfaz. Estas funciones no prueban la veracidad de las declaraciones de un agente: una auditoría reportada sigue siendo `agent_reported`.

Esta restricción se aplica al servidor MCP de la GaleataEl CLI Codex y Claude Code, el terminal, los controles y los servidores de idiomas lanzados por el usuario son procesos separados, sujetos a sus propios permisos y configuraciones. El contenido de archivos, instrucciones de proyecto y resultados de la herramienta sigue siendo una entrada potencialmente no confiable para un agente.

El [relés de choque](crash-relay.md) es un servicio separado, bajo `services/crash-relay/`. Sus variables de despliegue (`GITHUB_TOKEN`, `GITHUB_TOKEN_FILE`, `GITHUB_REPOSITORY`, `LISTEN_HOST`, `PORT`) no son parámetros para ser proporcionados al cliente MCP. Suena token para contactar GitHub para los informes; no se distribuye con la aplicación o se lee por los instrumentos MCP. Un análisis del conjunto repository puede combinar estos dos componentes en el mismo inventario: su acceso debe ser evaluado por separado.

Para encontrar a los manipuladores: [`mcp.rs`](../../src-tauri/src/mcp.rs) publica esquemas, valida llamadas y sirve enchufe; [`State::dispatch` dentro `lib.rs`](../../src-tauri/src/lib.rs) recibe llamadas con `agent=true`, aplica los guardias de limpieza y llamadas [`store.rs`](../../src-tauri/src/store.rs), [`workspace.rs`](../../src-tauri/src/workspace.rs) o [`git.rs`](../../src-tauri/src/git.rs)Nuevas opiniones, reservas y operaciones específicas [`agent_tools.rs`](../../src-tauri/src/agent_tools.rs). [`galeata-mcp.rs`](../../src-tauri/src/bin/galeata-mcp.rs) Sólo transporta tóxico a esta toma. El [prueba nativa](../../src-tauri/src/mcp_native_tests.rs) utiliza esta ruta de producción sin reemplazar a los manipuladores.

<a id="reproduire-les-vérifications-mcp"></a>

## Auditorías de reproducción MCP

Las pruebas de la unidad verifican las cuatro anotaciones, los argumentos requeridos y el enrutamiento de los 27 nombres publicados. La prueba nativa `native_mcp_socket_exercises_all_tools_and_access_boundaries` a través del verdadero socket Unix, el protocolo JSON-RPC y `State::dispatch` con un proyecto Git y una base SQLite temporal. Supervisa los efectos de las 27 herramientas, la persistencia de planes y eventos, conflictos de revisión, permisos de toma, caminos prohibidos y operaciones de interfaz. No lanza un proveedor AI y no utiliza una cuenta remota. Un servidor LSP La fijación verifica el transporte real de las cuatro consultas semánticas sin instalación del servidor de terceros.

```sh
sh scripts/build-linux-docker.sh check
```

Este script también ejecuta la prueba nativa bajo una pantalla virtual y una sesión de D-Bus aislada. El [CI](../../.github/workflows/ci.yml) Yo también. Un éxito de estas pruebas no equivale a una auditoría externa o observación independiente de M8ven. La Política de Privacidad describe [datos y receptores](privacy.md), incluyendo informes de choque automáticos.

<a id="contexte-éditeur-et-réservations"></a>

## Context editor y reservas

El intercambio de amortiguadores y el acceso semántico son dos permisos locales separados, desactivados por defecto y activados sólo por la interfaz para el proyecto actual. La selección y los cambios no registrados sólo están disponibles si el compartir editor está activo; las instantáneas expiran después de 30 segundos. Las reservas de archivos son cooperativas, temporales y limitadas al proyecto: no son un bloqueo en el sistema de archivos. Llamamiento de liberación y renovación token reserva, propietario de sesión y conversación original. Las lecturas de la actividad y handoff filtrar la conversación antes de limitar los resultados.
