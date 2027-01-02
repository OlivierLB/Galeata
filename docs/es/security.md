[English](../en/security.md) · [Français](../fr/security.md) · [Español](security.md) · [Português (Brasil)](../pt-BR/security.md) · [Deutsch](../de/security.md)

> Traducción automática con Argos Translate. La fuente editorial es la versión francesa. La aplicación utiliza inglés por defecto; puedes cambiar el idioma en Preferencias.

<a id="sécurité"></a>

# Seguridad

<a id="versions-prises-en-charge"></a>

## Versiones compatibles

Galeata está en desarrollo activo. Las correcciones de seguridad se aplican
a la branch `main` y a la última versión publicada. Las versiones anteriores
no reciben parches separados.

<a id="signaler-une-vulnérabilité"></a>

## Notificar una vulnerabilidad

Utiliza el [canal privado de notificación de vulnerabilidades GitHub](https://github.com/OlivierLB/Galeata/security/advisories/new).
No publiques vulnerabilidades ni secretos en una issue o pull request pública.

Indica la versión o el commit, los pasos para reproducir el problema y su posible impacto
y, si es necesario, un ejemplo mínimo sin credenciales ni datos personales.
El responsable puede comentar la issue contigo en privado a través del informe y coordinar
la publicación de la corrección. No se garantiza ningún plazo de respuesta.

Si una credencial se ha expuesto, revócala de inmediato ante el proveedor:
Eliminar el archivo o el commit no basta para invalidar un secreto.

<a id="limites-du-mcp-interne"></a>

## Límites de MCP interno

El MCP es un servicio local que usa stdio y un socket Unix, vinculado a un proyecto abierto. No expone una interfaz HTTP pública API ni conexión OAuth. El acceso se basa en los permisos de Linux: directorio de datos de la aplicación `0700`, socket `0600`. Un proceso ejecutado bajo la misma cuenta se encuentra dentro de este perímetro de confianza; otro usuario con privilegios de administrador también puede eludir estos permisos.

Las herramientas publicadas y sus efectos se describen en el [contrato MCP](mcp.md). Los archivos y las diferencias se limitan al proyecto; se rechazan las rutas ascendentes, las rutas absolutas, `.git` metadatos y enlaces simbólicos que apuntan fuera del proyecto. Las herramientas de búsqueda y Git pueden ejecutar `rg` y `git` con argumentos estructurados y límites de tiempo y de salida. Las herramientas de solo lectura no permiten proporcionar comandos arbitrarios. Sin embargo, las herramientas de misión inician un ejecutor en una copia privada y permiten al piloto activar la integración automática en el original, con protección de búferes y comprobación de versiones. Esta copia no constituye un aislamiento a nivel del sistema operativo para comandos ni acceso a la red. Consulta la [guía de misiones](missions.md) para conocer las limitaciones y la recuperación. Las herramientas `code.*` también pueden iniciar los servidores de lenguaje configurados por el usuario cuando este lo ha autorizado para el proyecto; estos procesos no están confinados por el MCP y conservan sus propios accesos. MCP no proporciona acceso al almacén de credenciales que contiene tokens.

Las herramientas de planificación pueden sustituir el objetivo, los pasos o sus estados; las revisiones impiden sobrescribir silenciosamente cambios simultáneos. Otras operaciones de escritura añaden declaraciones o muestran un archivo en la interfaz. Estas funciones no demuestran la veracidad de las afirmaciones de los agentes: una comprobación declarada sigue siendo `agent_reported`.

Esta restricción se aplica al servidor MCP on Galeata. La CLI Codex y Claude Code, los terminales, las comprobaciones y los servidores de lenguaje iniciados por el usuario son procesos separados, sujetos a sus propios permisos y ajustes. El contenido de los archivos, las instrucciones del proyecto y los resultados de herramientas siguen siendo entradas potencialmente no fiables para un agente.

El [servicio de retransmisión de informes de fallos](crash-relay.md) es un servicio independiente ubicado en `services/crash-relay/`. Sus variables de despliegue (`GITHUB_TOKEN`, `GITHUB_TOKEN_FILE`, `GITHUB_REPOSITORY`, `LISTEN_HOST`, `PORT`) no son ajustes que deban proporcionarse al MCP cliente. Su token se utiliza para contactar con GitHub para los informes; no se distribuye con la aplicación ni lo leen las herramientas MCP. Un análisis del conjunto repositorio puede incluir ambos componentes en un mismo inventario; sus accesos deben evaluarse por separado.

Para localizar los manejadores: [`mcp.rs`](../../src-tauri/src/mcp.rs) publica los esquemas, valida las llamadas y atiende el socket; [`State::dispatch` en `lib.rs`](../../src-tauri/src/lib.rs) recibe llamadas con `agent=true`, aplica las comprobaciones de autorización y llama a [`store.rs`](../../src-tauri/src/store.rs), [`workspace.rs`](../../src-tauri/src/workspace.rs) o [`git.rs`](../../src-tauri/src/git.rs). Las nuevas vistas, reservas y operaciones específicas están en [`agent_tools.rs`](../../src-tauri/src/agent_tools.rs). [`galeata-mcp.rs`](../../src-tauri/src/bin/galeata-mcp.rs) solo gestiona el transporte stdio hacia este socket. La [prueba nativa](../../src-tauri/src/mcp_native_tests.rs) utiliza esta ruta de producción sin sustituir los manejadores.

<a id="reproduire-les-vérifications-mcp"></a>

## Reproducir las comprobaciones MCP

Las pruebas unitarias comprueban las cuatro anotaciones, los argumentos requeridos y el enrutamiento de los 27 nombres publicados. La prueba nativa `native_mcp_socket_exercises_all_tools_and_access_boundaries` pasa por el socket Unix real, el protocolo JSON-RPC y `State::dispatch` con un proyecto Git y una base SQLite base de datos, ambos temporales. Comprueba los efectos de las 27 herramientas, la persistencia de planes y eventos, los conflictos de revisión, los permisos del socket, las rutas prohibidas y las operaciones reservadas a la interfaz. No inicia ningún AI proveedor ni utiliza una cuenta remota. Un LSP de prueba verifica el transporte real de las cuatro consultas semánticas sin instalar un servidor externo.

```sh
sh scripts/build-linux-docker.sh check
```

Este script también ejecuta la prueba nativa con una pantalla virtual y una sesión aislada de D-Bus. La [CI](../../.github/workflows/ci.yml) hace lo mismo. Superar estas pruebas no equivale a una auditoría externa ni a una observación independiente de M8ven. La política de privacidad describe los [datos y receptores](privacy.md), incluidos los informes automáticos de fallos.

<a id="contexte-éditeur-et-réservations"></a>

## Contexto del editor y reservas

Compartir búferes y acceder a las funciones semánticas son dos permisos locales distintos, desactivados por defecto y habilitables únicamente desde la interfaz para el proyecto actual. La selección y los cambios sin guardar solo son accesibles cuando se comparte el editor; las instantáneas caducan a los 30 segundos. Las reservas de archivos son cooperativas, temporales y limitadas al proyecto; no son bloqueos del sistema de archivos. Liberarlas o renovarlas requiere el token de la reserva, la sesión propietaria y la conversación de origen. Las lecturas de actividad y transferencia filtran por conversación antes de limitar los resultados.
