[English](../en/validation.md) · [Français](../fr/validation.md) · [Español](validation.md) · [Português (Brasil)](../pt-BR/validation.md) · [Deutsch](../de/validation.md)

> Traducción automática con Argos Translate. La fuente editorial es la versión francesa. La aplicación utiliza inglés por defecto; puedes cambiar el idioma en Preferencias.

<a id="état-de-validation--galeata-010"></a>

# Estado de validación — Galeata 0.1.0

El [CI Linux de la versión consolidada](https://github.com/OlivierLB/Galeata/actions/runs/45378956521) lo hizo. Los resultados a continuación distinguen los controles automáticos de las pruebas interactivas restantes.

<a id="vérifications-réussies"></a>

## Cheques exitosos

Para nativo en Ubuntu 22.04 e interfaz en Ubuntu 24.04, con Nodo 24 y Rust estable:

- Verificación TypeScript y compilación rápida con dependencias oficiales y Mónaco.
- **7 pruebas JavaScript** : dominio, límites de vista previa, navegación a un búfer, conflictos de revisión y aislamiento de los cambios del plan.
- **3 curso Playwright Chromium** : exploración / investigación, proveedores no disponibles en vista general, modificación y persistencia del plan, paleta de teclado y panel plegable.
- **10 Pruebas de óxido** : persistencia y plan de atomicidad/evento, conflicto de revisión, validación de planes, contención de caminos y enlaces simbólicos, conflicto con la modificación externa.
- Estas pruebas también cubren el transporte MCPthe argumentos desconocidos, los repository Git temporal con camino Unicode y espacio, el staging, diffs, sin indexar y borrar una carpeta.
- Una prueba comprueba que un subproceso manteniendo una salida abierta no bloquea indefinidamente un comando.
- **5 Python pruebas de instalador** : lanzador, entrada válida del menú, argumentos Unicode y caminos con espacios, reinstalación manteniendo datos y rechazo de paquetes incorrectos.
- Clippy, recopilación optimizada de Linux y generación de paquetes Debian.
- Extracción del paquete: Presencia ejecutable y permisos de Galeata y su puente MCP ; la ejecución real de puentes y la respuesta de JSON-RPC indicando la ausencia de IDE.

Los ficheros de bloqueo npm y Cargo vienen de esta ejecución. El código Rust fue formateado con rustfmt antes de la prueba y luego reintegrado en el repositoryEl CI Ahora utiliza dependencias bloqueadas y controla el formato Rust.

<a id="vérifications-locales-complémentaires"></a>

## Auditorías locales adicionales

- 2026-11-30, extensiones MCP : 27 herramientas publicadas, con 102 Pruebas de Rust aprobadas en total (101 en el espacio de trabajo y un curso nativo adicional bajo Xvfb/D-Bus), formato y Clippy con advertencias rechazadas. El camino nativo ejerce las 27 herramientas a través de la toma real, incluyendo las cuatro consultas semánticas con un servidor LSP Aparato. Las pruebas también cubren lotes de plan sin escritura parcial, handoffs después de más de 100 eventos, aislamiento de conversaciones y dos reservas competidoras con un propietario. Las otras tres pruebas ignoradas permanecen fuera de este control. Las pruebas de 90 Nodo, 29 pruebas de componentes y 76 cursos de Playwright pasan, así como TypeScript y date prisa. El camino compartido revisa la negativa predeterminada, la publicación de un búfer no registrado y la revocación. La primera suite del navegador con seis trabajadores tenía dos retrasos de carga y una colisión de traza debido a un lanzamiento paralelo; el pasaje completo aislado con dos trabajadores tiene éxito sin fracaso. Estos resultados siguen siendo reportados por el agente.

- 2026-11-30: formato, Clippy con advertencias rechazadas y 96 Pruebas del espacio de trabajo Rust pasadas en Docker. La prueba nativa adicional `native_mcp_socket_exercises_all_tools_and_access_boundaries` éxitos bajo Xvfb y D-Bus aislados: JSON-RPC llama al verdadero socket Unix, efectos de las 14 herramientas en un proyecto Git y una base SQLite temporal, persistencia, conflicto de revisión sin evento añadido, permisos de toma de corriente y negativa de operaciones o rutas prohibidas. Las otras tres pruebas ignoradas (servidores de lenguaje real, recuperación nativa WebKit y medición de flujo) no se realizan por este control. Las nueve pruebas de los enlaces documentales y el generador wiki tienen éxito. Estos resultados son reportados por el agente; no constituyen una verificación independiente de M8ven.

- Hizo Firefox sin cabeza a 1.500 × 950, inspeccionado visualmente.
- Editor simplificado muestra explícitamente cuando Mónaco no está disponible.
- Pruebas de nodos y compilación de interfaz con herramientas disponibles localmente.
- Historia y árboles Git locales sincronizados con commits controlando sus SHAs.
- 2026-11-24: 14 pruebas de instalación Python pasan. El `.deb` reales fueron construidos en Docker (Ubuntu 22.04) y verificados por `check-package.mjs`, entonces la AppImage fue instalada localmente con `install.sh`. `smoke-release.sh` pasa en Ubuntu 22.04 y 24.04: instalación sin derechos de administrador, puerta de entrada MCP embebido, resolución de la biblioteca y aplicación mantenido abierto 15 segundos bajo pantalla virtual. Los contenedores proporcionan las bibliotecas gráficas básicas de un escritorio Linux; GTK, WebKit y FUSE no están preinstaladas.
- 2026-11-24: Biblioteca `galeata-agent-protocol` 31 Pruebas de óxido pasan (sesiones programadas) Claude Code 2.1.331 y Codex 0.172.0 capturado, transportado de fin a fin con falso CLI, proceso de cierre del grupo y inicio de la falla de un giro Codex). Rustfmt, Clippy con advertencias rechazadas y pruebas completas del espacio de trabajo pasan por Docker. Pruebas JavaScript, compilación frontal validada y suite Playwright, incluyendo la conservación de borradores entre pestañas y vista compartida; Claude reanudar probado con una carpeta de configuración personalizada.

La red local de shell no permitió la clonación de Git ni el acceso al registro de npm; no se instalaron herramientas de desarrollo de Rust, Cargo y GTK/WebKitGTK; existen bibliotecas necesarias para la ejecución. El conector GitHub publicó el código y comprobó su compilación en Linux runners. Por lo tanto, la solicitud de oficina no se puso en marcha de forma interactiva en este puesto.

<a id="essais-restant-à-effectuer"></a>

## Aún no se han realizado ensayos

- Ruta interactiva nativa: apertura de carpetas, edición, terminal, respaldo, cierre con amortiguadores modificados y restauración de pestañas.
- Real lanzamiento y recuperación de Codex y Claude Code ; actualización del plan por conexión MCP, varios agentes y handoffs.
- Caja de Servicio Secreto y Conexiones de Cuenta GitHub/GitLabincluding tokens acceso negado y falta de disponibilidad de la red.
- Carga a granel repositories, memoria y presupuestos de inicio/búsqueda. Los valores del plan siguen siendo objetivos, no medidas obtenidas.
- ¡El lanzamiento interactivo en Pop!_OS 22.04 y otras distribuciones de Linux; ningún soporte de macOS o Windows anunciado para esta versión.
- Primer pasaje remoto del flujo de trabajo `release.yml` y publicación de GitHub Libera. Los controles AppImage fueron ejecutados localmente en Docker.

<a id="reproduire-les-contrôles"></a>

## Controles de reproducción

El 2026-11-25, la elección del modelo fue verificada sin petición de inferencia: Claude Code devuelve su catálogo sobre inicialización y confirma `set_model` ; Codex devuelve su catálogo a través `model/list`. Las pruebas del protocolo cubren la confirmación o la negativa lado Claude, paginación lateral Codex, y la transmisión del modelo elegido `turn/start`. Los cursos de Playwright verifican las listas específicas de cada proveedor y la retención de la opción por conversación.

```sh
npm ci
npm test
npm run build
npx playwright install chromium
npm run test:ui
python3 -m unittest discover -s tests -p 'test_install_*.py' -v
cargo fmt --manifest-path src-tauri/Cargo.toml --all -- --check
cargo test --locked --manifest-path src-tauri/Cargo.toml --workspace
cargo clippy --locked --manifest-path src-tauri/Cargo.toml --workspace --all-targets
npm run package -- --bundles deb
node scripts/check-package.mjs
```

Los requisitos de Linux son detallados en README. El paquete está disponible en artefactos de flujo de trabajo, sin constituir una publicación de publicación estable.


<a id="composants-react"></a>

### Componentes de reacción

`npm run test:components` Ejecutar Vitest con jsdom y Testing Library; esta suite también está incluida en `npm test`.
`ChoicePicker` y `ChoiceGroup` se comparten entre modelos, modos y preferencias.
Pruebas aisladas cubren la selección, condición discapacitada, cierre, enfoque y navegación del teclado.
Las pruebas de Playwright conservan los cheques de conexión a conversaciones, persistencia y curso.
Una prueba de componente no reemplaza la validación visual nativa o las trayectorias de carrera.

<a id="parcours-des-missions"></a>

## Visitas sobre el terreno

El [Guía de misión](missions.md) describe el curso actual, la declaración final del piloto, la integración automática, los conflictos y la recuperación limitada. Un secuencial por intérprete de conversación está disponible. Los resultados históricos de las pruebas anteriores no prueban solo esta ruta instalada; los controles reportados por un agente permanecen `agent_reported`.


<a id="signaux-locaux-bilan-et-mémoire-projet"></a>

## Signos locales, balance y memoria del proyecto

La conversación muestra una señal después de tres fallos explícitos de un comando de la misma redacción entre los últimos 64 artículos cargados con demanda actual, con reajuste a cero después de un cambio observado. Un éxito restablece el contador a cero. Después de estos fallos, seis lecturas o búsquedas con la misma redacción y final de salida también activan una señal indicativa; un cambio de archivo observado devuelve este contador a cero. Esta señal no demuestra una falta de progreso profesional; No detecta bucles semánticos o comandos reputables. El enmascaramiento es local a la vista. Sólo una solicitud de diagnóstico limitada se puede enviar desde esta vista, sobre acción explícita y cuando el agente está disponible. No se imponen llamadas modelo adicionales a tareas normales.

El balance opcional muestra sólo los comandos de prueba, compilación o control reconocidos en la demanda actual con una salida disponible. No incluye la respuesta del asistente ni los artefactos generales del proyecto. The exits remain reported by the agent, without independent verification. Sin control reconocido, no se muestra ningún balance. No se deduce ningún estado de integración.


La memoria del proyecto funciona en el fondo. El botón de memoria, derecho del contador subagents, abre una consulta de sólo lectura y carga notas en la apertura. El piloto puede registrar una decisión sostenible durante una vuelta normal. Galeata selecciona hasta cuatro notas relevantes y limita su tamaño total. Las instrucciones repository y la demanda actual sigue siendo una prioridad. Las viejas notas permanecen almacenadas, con su estado inicial.

<a id="diagnostic-de-latence-des-missions"></a>

### Diagnóstico de latencia Misión

La lectura de código muestra cuatro escaneos durante la preparación (fuente inicial, dos copias y fuente final) con la piratería de contenido. Protegen la consistencia ante cambios simultáneos. Se excluyen los acontecimientos de texto agravante de la persistencia del tiempo de ejecución. La vista de la misión reúne notificaciones para 150 ms. Los únicos fragmentos de contenido incremental ya no activan la notificación de estado, por lo que ya no releen el estado asociado; su pantalla permanece asegurada por el flujo de conversación. Iniciar y cambiar el modelo espera la confirmación del proveedor, con plazos limitados. El catálogo ya disponible de un intérprete reutilizado ahora evita una nueva solicitud y su espera máxima de dos segundos. Un Python proxy de escaneo y hash en esta copia (929 archivos, 23.2 MB) dio 767, 292 y luego 81 ms, con efecto desde el caché de disco; no mide la preparación de Rust o latencia completa. Todavía no se ha medido ninguna ganancia real en el tiempo. Los aranceles y la capacidad no prueban latencia: una política económica puede cambiar el tiempo total y debe evaluarse en tareas comparables. Los pasajes piloto/ejecutivos y la duplicación de contexto siguen siendo costos posibles, sin medición comparativa aquí. Se mantienen controles de integración y permisos.

Instalación local desde una copia privada sin metadatos Git utiliza un ID `snapshot` calculado sobre la huella del paquete `.deb`. Este identificador describe el paquete construido y no pretende designar un commit fuente.
